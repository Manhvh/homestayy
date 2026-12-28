import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { calculateBookingPrice, validateSeasonalPricing } from "../utils/pricingUtils.js";
import { buildLast6MonthsRevenue, calcCommission, PLATFORM_COMMISSION_RATE, aggregateRevenueByHotel, parseYearMonth } from "../utils/statsUtils.js";

describe("pricingUtils - Seasonal Pricing & Nightly Breakdown", () => {
    const sampleRoom = {
        pricePerNight: 300000,
        seasonalPricing: [
            { name: "Giáng Sinh", startDate: "2026-12-24", endDate: "2026-12-25", pricePerNight: 500000 },
            { name: "Đêm Giao Thừa", startDate: "2026-12-31", endDate: "2026-12-31", pricePerNight: 700000 },
        ],
    };

    it("calculates standard pricing when dates do not match any season", () => {
        const res = calculateBookingPrice(sampleRoom, "2026-12-10", "2026-12-13");
        assert.equal(res.nights, 3);
        assert.equal(res.totalPrice, 900000);
        assert.equal(res.averagePricePerNight, 300000);
    });

    it("applies seasonal pricing per night accurately across mixed standard + seasonal dates", () => {
        // Nights: 2026-12-23 (300k), 2026-12-24 (500k), 2026-12-25 (500k), 2026-12-26 (300k)
        const res = calculateBookingPrice(sampleRoom, "2026-12-23", "2026-12-27");
        assert.equal(res.nights, 4);
        assert.equal(res.totalPrice, 1600000);
        assert.equal(res.breakdown[0].nightRate, 300000);
        assert.equal(res.breakdown[1].nightRate, 500000);
        assert.equal(res.breakdown[1].seasonName, "Giáng Sinh");
        assert.equal(res.breakdown[2].nightRate, 500000);
        assert.equal(res.breakdown[3].nightRate, 300000);
    });

    it("supports single-day holiday seasonal pricing (startDate === endDate)", () => {
        // Nights: 2026-12-31 (700k), 2027-01-01 (300k)
        const res = calculateBookingPrice(sampleRoom, "2026-12-31", "2027-01-02");
        assert.equal(res.nights, 2);
        assert.equal(res.totalPrice, 1000000);
        assert.equal(res.breakdown[0].dateStr, "2026-12-31");
        assert.equal(res.breakdown[0].nightRate, 700000);
        assert.equal(res.breakdown[1].dateStr, "2027-01-01");
        assert.equal(res.breakdown[1].nightRate, 300000);
    });

    it("validates seasonal pricing rules: allows single-day, rejects reversed or overlapping ranges", () => {
        const okSingleDay = validateSeasonalPricing([
            { name: "Quốc Khánh", startDate: "2026-09-02", endDate: "2026-09-02", pricePerNight: 600000 },
        ]);
        assert.equal(okSingleDay.valid, true);

        const reversed = validateSeasonalPricing([
            { name: "Sai ngày", startDate: "2026-09-05", endDate: "2026-09-02", pricePerNight: 600000 },
        ]);
        assert.equal(reversed.valid, false);

        const overlapping = validateSeasonalPricing([
            { name: "Đợt 1", startDate: "2026-07-01", endDate: "2026-07-10", pricePerNight: 450000 },
            { name: "Đợt 2", startDate: "2026-07-10", endDate: "2026-07-15", pricePerNight: 550000 },
        ]);
        assert.equal(overlapping.valid, false);
    });

    it("aggregates 6-month revenue strictly from confirmed bookings only", () => {
        const now = new Date();
        const buckets = buildLast6MonthsRevenue([
            { status: "confirmed", isPaid: true, totalPrice: 1000000, createdAt: now },
            { status: "confirmed", isPaid: false, totalPrice: 500000, createdAt: now },
            { status: "pending", isPaid: false, totalPrice: 900000, createdAt: now },
            { status: "cancelled", isPaid: true, totalPrice: 800000, createdAt: now },
        ]);
        assert.equal(buckets.length, 6);
        const currentBucket = buckets[5];
        assert.equal(currentBucket.totalBookings, 4);
        assert.equal(currentBucket.confirmedBookings, 2);
        assert.equal(currentBucket.cancelledBookings, 1);
        assert.equal(currentBucket.revenue, 1500000);
        assert.equal(currentBucket.paidRevenue, 1000000);
        assert.equal(currentBucket.commission, 450000);
        assert.equal(currentBucket.ownerRevenue, 1050000);
    });

    it("calculates 30% platform commission with VND rounding", () => {
        assert.equal(PLATFORM_COMMISSION_RATE, 0.3);
        assert.equal(calcCommission(1000000), 300000);
        assert.equal(calcCommission(333335), 100001);
        assert.equal(calcCommission(333333), 100000);
        assert.equal(calcCommission(undefined), 0);
    });

    it("aggregates per-homestay revenue, 30% commission, 70% owner payout, and includes zero-booking homestays", () => {
        const now = new Date();
        const sampleHotels = [
            { id: 1, name: "Pine Villa", city: "Da Lat", address: "10 Tran Phu", contact: "0901234567", status: "approved", owner: { id: "u1", username: "Owner One" } },
            { id: 2, name: "Sea Breeze", city: "Da Nang", address: "20 Vo Nguyen Giap", contact: "0907654321", status: "pending", owner: { id: "u2", username: "Owner Two" } },
        ];
        const sampleBookings = [
            { id: 10, hotelId: 1, status: "confirmed", isPaid: true, totalPrice: 1000000, createdAt: now },
            { id: 11, hotelId: 1, status: "confirmed", isPaid: false, totalPrice: 333333, createdAt: now },
            { id: 12, hotelId: 1, status: "pending", isPaid: false, totalPrice: 500000, createdAt: now },
            { id: 13, hotelId: 1, status: "cancelled", isPaid: true, totalPrice: 400000, createdAt: now },
        ];
        const roomCountMap = new Map([[1, 3]]);

        const { summary, hotels } = aggregateRevenueByHotel(sampleHotels, sampleBookings, roomCountMap);

        assert.equal(hotels.length, 2);
        assert.equal(hotels[0].id, 1);
        assert.equal(hotels[0].totalBookings, 4);
        assert.equal(hotels[0].confirmedBookings, 2);
        assert.equal(hotels[0].pendingBookings, 1);
        assert.equal(hotels[0].cancelledBookings, 1);
        assert.equal(hotels[0].grossRevenue, 1333333);
        assert.equal(hotels[0].onlineRevenue, 1000000);
        assert.equal(hotels[0].payAtHotelRevenue, 333333);
        assert.equal(hotels[0].platformCommission, 400000);
        assert.equal(hotels[0].ownerPayout, 933333);
        assert.equal(hotels[0].roomCount, 3);
        assert.equal(hotels[0].monthlyRevenue.length, 6);

        assert.equal(hotels[1].id, 2);
        assert.equal(hotels[1].totalBookings, 0);
        assert.equal(hotels[1].grossRevenue, 0);
        assert.equal(hotels[1].platformCommission, 0);
        assert.equal(hotels[1].ownerPayout, 0);
        assert.equal(hotels[1].roomCount, 0);

        assert.equal(summary.commissionRate, 0.3);
        assert.equal(summary.totalHotels, 2);
        assert.equal(summary.hotelsWithRevenue, 1);
        assert.equal(summary.grossRevenue, 1333333);
        assert.equal(summary.platformCommission, 400000);
        assert.equal(summary.ownerPayout, 933333);
    });

    it("filters per-homestay revenue by date range while preserving all registered homestays", () => {
        const sampleHotels = [
            { id: 1, name: "Pine Villa", city: "Da Lat", status: "approved" },
            { id: 2, name: "Sea Breeze", city: "Da Nang", status: "approved" },
        ];
        const sampleBookings = [
            { id: 20, hotelId: 1, status: "confirmed", isPaid: true, totalPrice: 800000, createdAt: "2026-11-15T10:00:00" },
            { id: 21, hotelId: 1, status: "confirmed", isPaid: true, totalPrice: 1200000, createdAt: "2026-12-20T10:00:00" },
        ];

        const { summary, hotels } = aggregateRevenueByHotel(sampleHotels, sampleBookings, new Map(), {
            fromDate: "2026-12-01",
            toDate: "2026-12-31",
        });

        assert.equal(hotels.length, 2);
        assert.equal(hotels[0].grossRevenue, 1200000);
        assert.equal(hotels[0].platformCommission, 360000);
        assert.equal(hotels[0].ownerPayout, 840000);
        assert.equal(hotels[1].grossRevenue, 0);
        assert.equal(summary.grossRevenue, 1200000);
        assert.equal(summary.totalHotels, 2);
    });

    it("computes both monthly revenue (YYYY-MM) and cumulative all-time revenue per homestay", () => {
        assert.equal(parseYearMonth("2026-12")?.key, "2026-12");
        assert.equal(parseYearMonth("2026-13"), null);

        const sampleHotels = [
            { id: 1, name: "Pine Villa", city: "Da Lat", status: "approved" },
            { id: 2, name: "Sea Breeze", city: "Da Nang", status: "approved" },
        ];
        const sampleBookings = [
            { id: 30, hotelId: 1, status: "confirmed", isPaid: true, totalPrice: 800000, createdAt: "2026-11-15T10:00:00" },
            { id: 31, hotelId: 1, status: "confirmed", isPaid: false, totalPrice: 1200000, createdAt: "2026-12-20T10:00:00" },
        ];

        const { summary, hotels } = aggregateRevenueByHotel(sampleHotels, sampleBookings, new Map(), {
            month: "2026-12",
        });

        assert.equal(summary.selectedMonth, "2026-12");
        assert.equal(hotels[0].monthly.grossRevenue, 1200000);
        assert.equal(hotels[0].monthly.platformCommission, 360000);
        assert.equal(hotels[0].monthly.ownerPayout, 840000);
        assert.equal(hotels[0].allTime.grossRevenue, 2000000);
        assert.equal(hotels[0].allTime.platformCommission, 600000);
        assert.equal(hotels[0].allTime.ownerPayout, 1400000);
        assert.equal(summary.monthly.grossRevenue, 1200000);
        assert.equal(summary.allTime.grossRevenue, 2000000);
        assert.equal(hotels[1].allTime.grossRevenue, 0);
    });
});
