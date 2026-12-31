import { Op } from "sequelize";
import { Booking, Hotel, Room, User, Review, sequelize } from "../models/index.js";
import {
    sendBookingCreatedEmail,
    sendBookingConfirmedEmail,
    sendBookingDetailsEmail,
} from "../utils/mailService.js";
import { parseLocalDateOnly, formatDateYMD, buildLast6MonthsRevenue, calcCommission, PLATFORM_COMMISSION_RATE } from "../utils/statsUtils.js";
import { calculateBookingPrice } from "../utils/pricingUtils.js";
import { getTomorrowStart, validateBookingStatusTransition } from "../utils/bookingUtils.js";

export const VNPAY_PENDING_TTL_MS = 15 * 60 * 1000; // 15 minutes matching VNPay vnp_ExpireDate
export const PAY_AT_HOTEL_PENDING_TTL_MS =
    (Number(process.env.PAY_AT_HOTEL_PENDING_TTL_HOURS) || 24) * 60 * 60 * 1000; // 24 hours holding TTL for unapproved Pay At Hotel orders
export const MAX_PENDING_BOOKINGS_PER_USER =
    Number(process.env.MAX_PENDING_BOOKINGS_PER_USER) || 3;

/**
 * Automatically cancel stale unpaid pending bookings:
 * 1. Abandoned unpaid VNPay bookings older than 15 minutes (matching VNPay vnp_ExpireDate)
 *    so rooms are never locked indefinitely when customers abandon the payment gateway.
 * 2. Unapproved "Pay At Hotel" pending bookings older than 24 hours (holding TTL)
 *    so unconfirmed reservations do not hold calendar slots until check-out.
 * 3. Unpaid pending bookings whose check-out date has arrived or passed (today >= checkOutDate)
 *    so expired orders cannot remain pending in the past.
 *
 * Passing `{ roomId }` inside a booking transaction scopes the UPDATE strictly to that room,
 * preventing InnoDB cross-room gap/row lock deadlocks between concurrent bookings on different rooms.
 */
let lastGlobalExpireAt = 0;
const EXPIRE_THROTTLE_MS = 60 * 1000; // Avoid running global UPDATE on every read API call in production

export const expireStaleBookings = async (transaction = undefined, { roomId = undefined, force = false } = {}) => {
    try {
        const now = Date.now();
        // Always run immediately inside transactions, room-scoped checks, tests, or forced calls
        const isScopedOrTest = Boolean(transaction) || roomId !== undefined || force || process.env.NODE_ENV === "test";
        if (!isScopedOrTest && now - lastGlobalExpireAt < EXPIRE_THROTTLE_MS) {
            return 0;
        }
        if (!isScopedOrTest) {
            lastGlobalExpireAt = now;
        }
        const vnpayCutoff = new Date(now - VNPAY_PENDING_TTL_MS);
        const payAtHotelCutoff = new Date(now - PAY_AT_HOTEL_PENDING_TTL_MS);
        const tomorrow = getTomorrowStart(new Date(now));
        const whereClause = {
            status: "pending",
            isPaid: false,
            [Op.or]: [
                {
                    paymentMethod: "VNPay",
                    createdAt: { [Op.lt]: vnpayCutoff },
                },
                {
                    paymentMethod: "Pay At Hotel",
                    createdAt: { [Op.lt]: payAtHotelCutoff },
                },
                {
                    checkOutDate: { [Op.lt]: tomorrow },
                },
            ],
        };
        if (roomId !== undefined && roomId !== null) {
            whereClause.roomId = roomId;
        }
        const [affected] = await Booking.update(
            { status: "cancelled" },
            {
                where: whereClause,
                ...(transaction ? { transaction } : {}),
            }
        );
        return affected;
    } catch (error) {
        console.warn("Expire stale bookings warning:", error.message);
        return 0;
    }
};

// Backward-compatible alias
export const expireStaleVnpayBookings = expireStaleBookings;

// Function to check availability of the room
const checkAvailability = async ({ checkInDate, checkOutDate, room }) => {
    try {
        await expireStaleBookings();
        const start = parseLocalDateOnly(checkInDate);
        const end = parseLocalDateOnly(checkOutDate);
        if (!start || !end || end <= start) {
            return false;
        }

        const roomDoc = await Room.findByPk(room, {
            include: [{ model: Hotel, as: "hotel" }],
        });
        if (!roomDoc || !roomDoc.isAvailable || !roomDoc.hotel || roomDoc.hotel.status !== "approved") {
            return false;
        }

        const count = await Booking.count({
            where: {
                roomId: room,
                status: { [Op.ne]: "cancelled" },
                checkInDate: { [Op.lt]: end },
                checkOutDate: { [Op.gt]: start },
            }
        });

        return count === 0;
    } catch (error) {
        console.error("Availability check failed:", error.message);
        throw new Error("Không thể kiểm tra trạng thái phòng trống.");
    }
};

// API to get booked date ranges for a specific room (upcoming & active non-cancelled bookings)
export const getRoomBookedDates = async (req, res) => {
    try {
        const { roomId } = req.params;
        if (!roomId) {
            return res.status(400).json({ success: false, message: "Thiếu mã phòng." });
        }

        await expireStaleBookings();
        const today = parseLocalDateOnly(new Date());

        const bookings = await Booking.findAll({
            where: {
                roomId,
                status: { [Op.ne]: "cancelled" },
                checkOutDate: { [Op.gte]: today },
            },
            attributes: ["id", "checkInDate", "checkOutDate", "status"],
            order: [["checkInDate", "ASC"]],
        });

        const bookedDates = bookings.map((b) => ({
            checkInDate: formatDateYMD(b.checkInDate),
            checkOutDate: formatDateYMD(b.checkOutDate),
            status: b.status,
        }));

        res.json({ success: true, bookedDates });
    } catch (error) {
        console.error("Get room booked dates error:", error);
        res.status(500).json({ success: false, message: "Không thể tải danh sách ngày đã đặt." });
    }
};

// API to check availability of room
export const checkAvailabilityAPI = async (req, res) => {
    try {
        const { room, checkInDate, checkOutDate } = req.body;
        const isAvailable = await checkAvailability({ checkInDate, checkOutDate, room });
        res.json({ success: true, isAvailable });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// API to create a new booking
export const createBookings = async (req, res) => {
    const { room, checkInDate, checkOutDate, guests, paymentMethod } = req.body;
    const userId = req.user.id;

    if (!room || !checkInDate || !checkOutDate) {
        return res.status(400).json({ success: false, message: "Vui lòng chọn phòng, ngày nhận phòng và ngày trả phòng." });
    }

    const checkIn = new Date(checkInDate);
    const checkOut = new Date(checkOutDate);

    if (isNaN(checkIn.getTime()) || isNaN(checkOut.getTime())) {
        return res.status(400).json({ success: false, message: "Định dạng ngày nhận/trả phòng không hợp lệ." });
    }

    const today = parseLocalDateOnly(new Date());
    const checkInDay = parseLocalDateOnly(checkInDate);
    const checkOutDay = parseLocalDateOnly(checkOutDate);

    if (!checkInDay || !checkOutDay) {
        return res.status(400).json({ success: false, message: "Định dạng ngày nhận/trả phòng không hợp lệ." });
    }

    if (checkInDay < today) {
        return res.status(400).json({ success: false, message: "Ngày nhận phòng không được nằm trong quá khứ." });
    }

    if (checkOutDay <= checkInDay) {
        return res.status(400).json({ success: false, message: "Ngày trả phòng phải sau ngày nhận phòng ít nhất 1 đêm." });
    }

    const totalNights = Math.round((checkOutDay - checkInDay) / (1000 * 60 * 60 * 24));
    if (totalNights < 1) {
        return res.status(400).json({ success: false, message: "Thời gian lưu trú tối thiểu là 1 đêm." });
    }

    const guestCount = guests !== undefined && guests !== null ? parseInt(guests, 10) : 1;
    if (isNaN(guestCount) || guestCount < 1) {
        return res.status(400).json({ success: false, message: "Số lượng khách lưu trú tối thiểu là 1 người." });
    }

    const t = await sequelize.transaction();
    try {
        // Lock the room row exclusively to prevent concurrent overbooking (race condition)
        const roomData = await Room.findByPk(room, {
            transaction: t,
            lock: t.LOCK.UPDATE,
        });

        if (!roomData) {
            await t.rollback();
            return res.status(404).json({ success: false, message: "Không tìm thấy thông tin phòng." });
        }

        if (!roomData.isAvailable) {
            await t.rollback();
            return res.status(400).json({ success: false, message: "Phòng này hiện đang tạm ngưng phục vụ, không thể đặt." });
        }

        const hotelData = await Hotel.findByPk(roomData.hotelId, { transaction: t });
        if (!hotelData || hotelData.status !== "approved") {
            await t.rollback();
            return res.status(400).json({ success: false, message: "Homestay này hiện chưa được phê duyệt hoặc không hoạt động." });
        }

        const maxCapacity = roomData.maxGuests || 2;
        if (guestCount > maxCapacity) {
            await t.rollback();
            return res.status(400).json({
                success: false,
                message: `Phòng này chỉ phục vụ tối đa ${maxCapacity} khách. Vui lòng giảm số lượng khách hoặc đặt thêm phòng.`
            });
        }

        // Expire stale unpaid bookings strictly for THIS locked room to prevent cross-room deadlocks
        await expireStaleBookings(t, { roomId: roomData.id });

        // Anti-hoarding guard: cap concurrent unapproved pending bookings per user
        const activePendingCount = await Booking.count({
            where: { userId, status: "pending", isPaid: false },
            transaction: t,
        });
        if (activePendingCount >= MAX_PENDING_BOOKINGS_PER_USER) {
            await t.rollback();
            return res.status(429).json({
                success: false,
                message: `Bạn đang có ${activePendingCount} đơn chờ xác nhận/thanh toán. Vui lòng hoàn tất hoặc hủy bớt đơn cũ trước khi đặt thêm (tối đa ${MAX_PENDING_BOOKINGS_PER_USER} đơn chờ cùng lúc).`,
            });
        }

        // Perform a locking read on bookings to check conflicts against latest committed state
        const conflictingBooking = await Booking.findOne({
            where: {
                roomId: roomData.id,
                status: { [Op.ne]: "cancelled" },
                checkInDate: { [Op.lt]: checkOutDay },
                checkOutDate: { [Op.gt]: checkInDay },
            },
            transaction: t,
            lock: t.LOCK.UPDATE,
        });

        if (conflictingBooking) {
            await t.rollback();
            return res.status(400).json({
                success: false,
                message: "Phòng này đã có khách đặt trong khoảng thời gian đã chọn!"
            });
        }

        const { totalPrice } = calculateBookingPrice(roomData, checkInDay, checkOutDay);

        const bookingCode = Math.random().toString(36).substring(2, 10);
        const normalizedPaymentMethod = paymentMethod === "VNPay" ? "VNPay" : "Pay At Hotel";

        const booking = await Booking.create({
            userId,
            roomId: roomData.id,
            hotelId: hotelData.id,
            guests: guestCount,
            checkInDate: checkInDay,
            checkOutDate: checkOutDay,
            totalPrice,
            status: "pending",
            paymentMethod: normalizedPaymentMethod,
            isPaid: false,
            paidAt: null,
            transactionRef: null,
            refundStatus: "none",
            isSendMail: false,
            bookingCode,
        }, { transaction: t });

        await t.commit();

        const mailSent = await sendBookingCreatedEmail({
            user: req.user,
            booking,
            hotel: hotelData,
            totalPrice,
        });
        if (mailSent) {
            booking.isSendMail = true;
            await booking.save();
        }

        res.json({ success: true, message: "Đặt phòng thành công!", booking });
    } catch (error) {
        if (!t.finished) {
            await t.rollback();
        }
        console.error("Create booking error:", error);
        res.status(500).json({ success: false, message: "Không thể tạo đơn đặt phòng: " + error.message });
    }
};

// API to get all bookings for a user
export const getUserBookings = async (req, res) => {
    try {
        await expireStaleBookings();
        const userId = req.user.id;
        const [bookings, userReviews] = await Promise.all([
            Booking.findAll({
                where: { userId },
                include: [
                    { model: Room, as: "room" },
                    { model: Hotel, as: "hotel" },
                    { model: Review, as: "review" }
                ],
                order: [["createdAt", "DESC"]]
            }),
            Review.findAll({
                where: { userId },
                order: [["createdAt", "DESC"]]
            })
        ]);

        const bookingsWithReview = bookings.map((b) => {
            const plain = b.toJSON();
            if (!plain.review) {
                const matched = userReviews.find(
                    (r) =>
                        (r.bookingId && Number(r.bookingId) === Number(plain.id)) ||
                        (!r.bookingId && Number(r.hotelId) === Number(plain.hotelId))
                );
                if (matched) {
                    plain.review = matched.toJSON();
                }
            }
            return plain;
        });

        res.json({ success: true, bookings: bookingsWithReview });
    } catch (error) {
        console.error("Get user bookings error:", error);
        res.status(500).json({ success: false, message: "Không thể tải danh sách đơn đặt phòng." });
    }
};

// API for Partner / Owner to get all bookings of their homestay
export const getHotelBookings = async (req, res) => {
    try {
        await expireStaleBookings();
        const hotel = await Hotel.findOne({ where: { ownerId: req.user.id } });

        if (!hotel) {
            return res.json({
                success: true,
                dashboardData: {
                    totalBookings: 0,
                    confirmedBookings: 0,
                    totalRevenue: 0,
                    commissionRate: PLATFORM_COMMISSION_RATE,
                    platformCommission: 0,
                    ownerRevenue: 0,
                    paidRevenue: 0,
                    monthlyRevenue: buildLast6MonthsRevenue([]),
                    bookings: [],
                },
            });
        }

        const bookings = await Booking.findAll({
            where: { hotelId: hotel.id },
            include: [
                { model: Room, as: "room" },
                { model: Hotel, as: "hotel" },
                { model: User, as: "user", attributes: ["id", "username", "email", "phone", "image"] }
            ],
            order: [["createdAt", "DESC"]]
        });

        const totalBookings = bookings.length;
        const confirmedBookingsList = bookings.filter((b) => b.status === "confirmed");
        const confirmedBookings = confirmedBookingsList.length;
        const totalRevenue = confirmedBookingsList.reduce(
            (acc, booking) => acc + (Number(booking.totalPrice) || 0),
            0
        );
        const platformCommission = confirmedBookingsList.reduce(
            (acc, booking) => acc + calcCommission(booking.totalPrice),
            0
        );
        const ownerRevenue = totalRevenue - platformCommission;
        const paidRevenue = confirmedBookingsList
            .filter((b) => b.isPaid)
            .reduce((acc, booking) => acc + (Number(booking.totalPrice) || 0), 0);
        const monthlyRevenue = buildLast6MonthsRevenue(bookings);

        res.json({
            success: true,
            dashboardData: {
                totalBookings,
                confirmedBookings,
                totalRevenue,
                commissionRate: PLATFORM_COMMISSION_RATE,
                platformCommission,
                ownerRevenue,
                paidRevenue,
                monthlyRevenue,
                bookings,
            },
        });
    } catch (error) {
        console.error("Get hotel bookings error:", error);
        res.status(500).json({ success: false, message: "Không thể tải danh sách đơn đặt phòng của homestay." });
    }
};

// API to approve / cancel booking status
export const updateBookingStatus = async (req, res) => {
    const t = await sequelize.transaction();
    try {
        const { id } = req.params;
        const { status } = req.body;

        if (!["pending", "confirmed", "cancelled"].includes(status)) {
            await t.rollback();
            return res.status(400).json({ success: false, message: "Trạng thái không hợp lệ." });
        }

        const booking = await Booking.findByPk(id, {
            include: [
                { model: Hotel, as: "hotel" },
                { model: User, as: "user", attributes: ["id", "username", "email"] }
            ],
            transaction: t,
            lock: t.LOCK.UPDATE,
        });

        if (!booking) {
            await t.rollback();
            return res.status(404).json({ success: false, message: "Không tìm thấy đơn đặt phòng." });
        }

        if (booking.hotel.ownerId !== req.user.id && req.user.role !== "admin") {
            await t.rollback();
            return res.status(403).json({ success: false, message: "Bạn không có quyền cập nhật đơn đặt phòng này." });
        }

        const transitionCheck = validateBookingStatusTransition(booking, status);
        if (!transitionCheck.valid) {
            await t.rollback();
            return res.status(400).json({
                success: false,
                message: transitionCheck.message,
            });
        }

        // Prevent double-booking if reopening a cancelled booking
        if (booking.status === "cancelled" && status !== "cancelled") {
            const conflicting = await Booking.findOne({
                where: {
                    id: { [Op.ne]: booking.id },
                    roomId: booking.roomId,
                    status: { [Op.ne]: "cancelled" },
                    checkInDate: { [Op.lt]: booking.checkOutDate },
                    checkOutDate: { [Op.gt]: booking.checkInDate },
                },
                transaction: t,
                lock: t.LOCK.UPDATE,
            });
            if (conflicting) {
                await t.rollback();
                return res.status(400).json({
                    success: false,
                    message: "Không thể khôi phục/duyệt lại đơn vì phòng đã có khách khác đặt trùng lịch!",
                });
            }
        }

        booking.status = status;
        if (status === "cancelled" && booking.isPaid && booking.refundStatus === "none") {
            booking.refundStatus = "pending";
        }
        await booking.save({ transaction: t });
        await t.commit();

        const codeDisplay = booking.bookingCode || booking.id;
        if (status === "confirmed") {
            const mailSent = await sendBookingConfirmedEmail({
                user: booking.user,
                hotel: booking.hotel,
                codeDisplay,
            });
            if (mailSent) {
                booking.isSendMail = true;
                await booking.save();
            }
        }

        const cancelMsg =
            booking.isPaid && booking.refundStatus === "pending"
                ? "Đã hủy đơn đặt phòng. Yêu cầu hoàn tiền VNPay đã được chuyển sang trạng thái chờ xử lý."
                : "Đã hủy đơn đặt phòng.";

        res.json({
            success: true,
            message: status === "confirmed" ? "Đã xác nhận duyệt đơn và gửi thông báo tới khách hàng!" : cancelMsg,
            booking
        });
    } catch (error) {
        if (!t.finished) {
            await t.rollback();
        }
        console.error("Update booking status error:", error);
        res.status(500).json({ success: false, message: error.message });
    }
};

// API for Partner / Admin to mark a cancelled paid VNPay booking as refunded
export const markBookingRefunded = async (req, res) => {
    try {
        const { id } = req.params;
        const booking = await Booking.findByPk(id, {
            include: [{ model: Hotel, as: "hotel" }],
        });

        if (!booking) {
            return res.status(404).json({ success: false, message: "Không tìm thấy đơn đặt phòng." });
        }

        if (booking.hotel.ownerId !== req.user.id && req.user.role !== "admin") {
            return res.status(403).json({ success: false, message: "Bạn không có quyền thực hiện thao tác này." });
        }

        if (!booking.isPaid || booking.status !== "cancelled") {
            return res.status(400).json({
                success: false,
                message: "Chỉ có thể xác nhận hoàn tiền cho đơn đã thanh toán và đã bị hủy.",
            });
        }

        booking.refundStatus = "refunded";
        await booking.save();

        res.json({
            success: true,
            message: "Đã xác nhận hoàn tiền VNPay cho khách hàng!",
            booking,
        });
    } catch (error) {
        console.error("Mark booking refunded error:", error);
        res.status(500).json({ success: false, message: error.message });
    }
};

// API to send / mark confirmation email as sent to customer
export const sendBookingMail = async (req, res) => {
    try {
        const { id } = req.params;
        const booking = await Booking.findByPk(id, {
            include: [
                { model: Hotel, as: "hotel" },
                { model: Room, as: "room" },
                { model: User, as: "user", attributes: ["id", "username", "email", "phone"] }
            ]
        });

        if (!booking) {
            return res.status(404).json({ success: false, message: "Không tìm thấy đơn đặt phòng." });
        }

        if (booking.hotel.ownerId !== req.user.id && req.user.role !== "admin") {
            return res.status(403).json({ success: false, message: "Bạn không có quyền thực hiện thao tác này." });
        }

        const codeDisplay = booking.bookingCode || booking.id;
        await sendBookingDetailsEmail({ booking, codeDisplay });

        booking.isSendMail = true;
        await booking.save();

        res.json({
            success: true,
            message: `Đã gửi email xác nhận đơn #${codeDisplay} tới khách hàng!`,
            booking,
        });
    } catch (error) {
        console.error("Send booking mail error:", error);
        res.status(500).json({ success: false, message: error.message });
    }
};

// API for Customer to cancel their own booking
export const cancelUserBooking = async (req, res) => {
    try {
        const { id } = req.params;
        const booking = await Booking.findOne({ where: { id, userId: req.user.id } });

        if (!booking) {
            return res.status(404).json({ success: false, message: "Không tìm thấy đơn đặt phòng." });
        }

        if (booking.status === "cancelled") {
            return res.status(400).json({ success: false, message: "Đơn này đã được hủy trước đó." });
        }

        const today = parseLocalDateOnly(new Date());
        const checkInDay = parseLocalDateOnly(booking.checkInDate);
        if (checkInDay && today >= checkInDay) {
            return res.status(400).json({
                success: false,
                message: "Không thể hủy đơn đặt phòng khi đã đến hoặc qua ngày nhận phòng.",
            });
        }

        booking.status = "cancelled";
        if (booking.isPaid && booking.refundStatus === "none") {
            booking.refundStatus = "pending";
        }
        await booking.save();

        res.json({
            success: true,
            message:
                booking.isPaid
                    ? "Đã hủy đơn đặt phòng! Yêu cầu hoàn tiền VNPay đang được ghi nhận và chờ xử lý."
                    : "Đã hủy đơn đặt phòng thành công!",
            booking,
        });
    } catch (error) {
        console.error("Cancel user booking error:", error);
        res.status(500).json({ success: false, message: error.message });
    }
};
