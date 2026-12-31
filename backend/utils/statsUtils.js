// Platform commission (admin) taken from each confirmed booking; owner keeps the rest.
export const PLATFORM_COMMISSION_RATE = 0.08;
export const calcCommission = (amount) => Math.round((Number(amount) || 0) * PLATFORM_COMMISSION_RATE);

/**
 * Parse a date string or Date object into a local-timezone midnight Date (YYYY-MM-DD)
 * avoiding UTC offset shift bugs on YYYY-MM-DD / MySQL DATETIME strings.
 */
export const parseLocalDateOnly = (value) => {
    if (!value) return null;
    if (value instanceof Date) {
        if (isNaN(value.getTime())) return null;
        return new Date(value.getFullYear(), value.getMonth(), value.getDate());
    }
    const str = String(value).trim();
    const match = str.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (match) {
        return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
    }
    const d = new Date(str);
    if (isNaN(d.getTime())) return null;
    return new Date(d.getFullYear(), d.getMonth(), d.getDate());
};

export const formatDateYMD = (value) => {
    const d = parseLocalDateOnly(value);
    if (!d) return "";
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
};

/**
 * Aggregate revenue and booking metrics for the last 6 months (inclusive of current month).
 * Only bookings with status === "confirmed" count toward revenue.
 */
export const buildLast6MonthsRevenue = (bookings = []) => {
    const now = new Date();
    const buckets = [];
    const bucketMap = new Map();

    for (let i = 5; i >= 0; i--) {
        const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
        const year = d.getFullYear();
        const monthNum = d.getMonth() + 1;
        const key = `${year}-${String(monthNum).padStart(2, "0")}`;
        const bucket = {
            key,
            month: `${String(monthNum).padStart(2, "0")}/${year}`,
            label: `Th${monthNum}/${String(year).slice(-2)}`,
            revenue: 0,
            paidRevenue: 0,
            commission: 0,
            ownerRevenue: 0,
            totalBookings: 0,
            confirmedBookings: 0,
            cancelledBookings: 0,
        };
        buckets.push(bucket);
        bucketMap.set(key, bucket);
    }

    for (const b of bookings) {
        const refDate = b.createdAt
            ? new Date(b.createdAt)
            : b.checkInDate
            ? new Date(b.checkInDate)
            : null;
        if (!refDate || isNaN(refDate.getTime())) continue;

        const key = `${refDate.getFullYear()}-${String(refDate.getMonth() + 1).padStart(2, "0")}`;
        const bucket = bucketMap.get(key);
        if (!bucket) continue;

        bucket.totalBookings += 1;
        const amount = Number(b.totalPrice) || 0;
        if (b.status === "confirmed") {
            bucket.confirmedBookings += 1;
            bucket.revenue += amount;
            bucket.commission += calcCommission(amount);
            if (b.isPaid) {
                bucket.paidRevenue += amount;
            }
        } else if (b.status === "cancelled") {
            bucket.cancelledBookings += 1;
        }
    }

    for (const bucket of buckets) {
        bucket.ownerRevenue = bucket.revenue - bucket.commission;
    }

    return buckets;
};

export const parseYearMonth = (value) => {
    if (!value) return null;
    const match = String(value).trim().match(/^(\d{4})-(0[1-9]|1[0-2])$/);
    if (!match) return null;
    return {
        year: Number(match[1]),
        month: Number(match[2]),
        key: `${match[1]}-${match[2]}`,
    };
};

const computeBookingMetrics = (bookingList = []) => {
    let confirmedBookings = 0;
    let pendingBookings = 0;
    let cancelledBookings = 0;
    let grossRevenue = 0;
    let onlineRevenue = 0;
    let platformCommission = 0;

    for (const b of bookingList) {
        if (b.status === "confirmed") {
            confirmedBookings += 1;
            const amount = Number(b.totalPrice) || 0;
            grossRevenue += amount;
            platformCommission += calcCommission(amount);
            if (b.isPaid) {
                onlineRevenue += amount;
            }
        } else if (b.status === "pending") {
            pendingBookings += 1;
        } else if (b.status === "cancelled") {
            cancelledBookings += 1;
        }
    }

    return {
        totalBookings: bookingList.length,
        confirmedBookings,
        pendingBookings,
        cancelledBookings,
        grossRevenue,
        onlineRevenue,
        payAtHotelRevenue: grossRevenue - onlineRevenue,
        platformCommission,
        ownerPayout: grossRevenue - platformCommission,
    };
};

const summarizeHotelMetrics = (hotelRevenues, pick) => {
    return hotelRevenues.reduce(
        (acc, item) => {
            const m = pick(item);
            acc.totalBookings += m.totalBookings;
            acc.confirmedBookings += m.confirmedBookings;
            acc.grossRevenue += m.grossRevenue;
            acc.onlineRevenue += m.onlineRevenue;
            acc.payAtHotelRevenue += m.payAtHotelRevenue;
            acc.platformCommission += m.platformCommission;
            acc.ownerPayout += m.ownerPayout;
            if (m.grossRevenue > 0) acc.hotelsWithRevenue += 1;
            return acc;
        },
        {
            hotelsWithRevenue: 0,
            totalBookings: 0,
            confirmedBookings: 0,
            grossRevenue: 0,
            onlineRevenue: 0,
            payAtHotelRevenue: 0,
            platformCommission: 0,
            ownerPayout: 0,
        }
    );
};

/**
 * Aggregate revenue, platform commission (8%), and owner payout (92%) per registered homestay.
 * Computes both selected-month (YYYY-MM) metrics and cumulative all-time metrics.
 * Includes every registered homestay (even those with 0 bookings or pending/rejected status).
 * Only bookings with status === "confirmed" count toward revenue metrics.
 */
export const aggregateRevenueByHotel = (
    hotels = [],
    bookings = [],
    roomCountMap = new Map(),
    { month = null, fromDate = null, toDate = null } = {}
) => {
    const now = new Date();
    const defaultMonthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
    const selectedMonth = parseYearMonth(month)?.key || defaultMonthKey;

    const start = fromDate ? parseLocalDateOnly(fromDate) : null;
    const endDay = toDate ? parseLocalDateOnly(toDate) : null;
    const end = endDay
        ? new Date(endDay.getFullYear(), endDay.getMonth(), endDay.getDate(), 23, 59, 59, 999)
        : null;
    const hasDateFilter = Boolean(start || end);

    const allByHotel = new Map();
    const monthByHotel = new Map();
    const filteredByHotel = new Map();

    for (const b of bookings) {
        const hid = Number(b.hotelId);
        if (!Number.isFinite(hid)) continue;

        if (!allByHotel.has(hid)) allByHotel.set(hid, []);
        allByHotel.get(hid).push(b);

        const refDate = b.createdAt
            ? new Date(b.createdAt)
            : b.checkInDate
            ? new Date(b.checkInDate)
            : null;
        const validDate = Boolean(refDate && !isNaN(refDate.getTime()));

        if (validDate) {
            const key = `${refDate.getFullYear()}-${String(refDate.getMonth() + 1).padStart(2, "0")}`;
            if (key === selectedMonth) {
                if (!monthByHotel.has(hid)) monthByHotel.set(hid, []);
                monthByHotel.get(hid).push(b);
            }
        }

        if (hasDateFilter) {
            if (!validDate) continue;
            if (start && refDate < start) continue;
            if (end && refDate > end) continue;
        }

        if (!filteredByHotel.has(hid)) filteredByHotel.set(hid, []);
        filteredByHotel.get(hid).push(b);
    }

    const hotelRevenues = hotels.map((h) => {
        const plain = typeof h?.toJSON === "function" ? h.toJSON() : h;
        const hid = Number(plain.id);
        const allHotelBookings = allByHotel.get(hid) || [];
        const allTime = computeBookingMetrics(allHotelBookings);
        const monthly = computeBookingMetrics(monthByHotel.get(hid) || []);
        const primary = hasDateFilter
            ? computeBookingMetrics(filteredByHotel.get(hid) || [])
            : allTime;

        return {
            id: plain.id,
            _id: plain._id ?? plain.id,
            name: plain.name,
            city: plain.city,
            address: plain.address,
            contact: plain.contact,
            image: plain.image,
            status: plain.status,
            createdAt: plain.createdAt,
            owner: plain.owner || null,
            roomCount: Number(roomCountMap.get(hid)) || 0,
            ...primary,
            allTime,
            monthly,
            monthlyRevenue: buildLast6MonthsRevenue(allHotelBookings),
        };
    });

    hotelRevenues.sort(
        (a, b) =>
            b.grossRevenue - a.grossRevenue ||
            b.confirmedBookings - a.confirmedBookings ||
            (Number(b.id) || 0) - (Number(a.id) || 0)
    );

    const primarySummary = summarizeHotelMetrics(hotelRevenues, (item) => item);
    const allTimeSummary = summarizeHotelMetrics(hotelRevenues, (item) => item.allTime);
    const monthlySummary = summarizeHotelMetrics(hotelRevenues, (item) => item.monthly);

    const summary = {
        commissionRate: PLATFORM_COMMISSION_RATE,
        selectedMonth,
        totalHotels: hotelRevenues.length,
        ...primarySummary,
        allTime: allTimeSummary,
        monthly: monthlySummary,
    };

    return { summary, hotels: hotelRevenues };
};
