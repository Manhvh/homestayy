import { parseLocalDateOnly } from "./statsUtils.js";

export const VALID_BOOKING_STATUSES = ["pending", "confirmed", "cancelled"];

/**
 * Returns true when today's local date is on or after the booking's check-out date
 * (all booked nights [checkInDate, checkOutDate - 1] have ended).
 */
export const isBookingPastCheckOut = (booking, referenceDate = new Date()) => {
    const today = parseLocalDateOnly(referenceDate);
    const checkOutDay = parseLocalDateOnly(booking?.checkOutDate);
    return Boolean(today && checkOutDay && today >= checkOutDay);
};

/**
 * Returns local midnight of the next calendar day (today + 1 day),
 * used for SQL queries matching checkOutDate <= today (regardless of time-of-day).
 */
export const getTomorrowStart = (referenceDate = new Date()) => {
    const today = parseLocalDateOnly(referenceDate) || parseLocalDateOnly(new Date());
    return new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1);
};

/**
 * Validate whether a host/admin can transition a booking to `nextStatus`
 * given its current status and check-out date.
 */
export const validateBookingStatusTransition = (
    booking,
    nextStatus,
    referenceDate = new Date()
) => {
    if (!VALID_BOOKING_STATUSES.includes(nextStatus)) {
        return { valid: false, message: "Trạng thái không hợp lệ." };
    }

    if (!booking) {
        return { valid: false, message: "Không tìm thấy đơn đặt phòng." };
    }

    const pastCheckOut = isBookingPastCheckOut(booking, referenceDate);

    if (pastCheckOut) {
        if (nextStatus === "confirmed" || nextStatus === "pending") {
            return {
                valid: false,
                message: "Không thể duyệt hoặc mở lại đơn đặt phòng đã đến hoặc quá ngày trả phòng.",
            };
        }

        if (nextStatus === "cancelled" && booking.status === "confirmed") {
            return {
                valid: false,
                message: "Không thể hủy đơn đặt phòng đã xác nhận khi đã đến hoặc quá ngày trả phòng.",
            };
        }
    }

    if (booking.status === "cancelled" && nextStatus === "cancelled") {
        return {
            valid: false,
            message: "Đơn đặt phòng này đã bị hủy trước đó.",
        };
    }

    return { valid: true };
};

/**
 * Validate whether a booking is eligible to initiate or settle a VNPay payment.
 */
export const validateBookingPaymentEligibility = (
    booking,
    referenceDate = new Date()
) => {
    if (!booking) {
        return { valid: false, message: "Không tìm thấy đơn đặt phòng." };
    }

    if (booking.status === "cancelled") {
        return {
            valid: false,
            message: "Đơn đặt phòng đã bị hủy, không thể tiến hành thanh toán.",
        };
    }

    if (booking.isPaid) {
        return {
            valid: false,
            message: "Đơn đặt phòng này đã được thanh toán trước đó.",
        };
    }

    if (isBookingPastCheckOut(booking, referenceDate)) {
        return {
            valid: false,
            message: "Đơn đặt phòng đã đến hoặc quá ngày trả phòng, không thể tiến hành thanh toán.",
        };
    }

    return { valid: true };
};
