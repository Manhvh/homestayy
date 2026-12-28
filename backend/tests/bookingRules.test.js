import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
    isBookingPastCheckOut,
    getTomorrowStart,
    validateBookingStatusTransition,
    validateBookingPaymentEligibility,
} from "../utils/bookingUtils.js";

describe("bookingUtils - Date Lifecycle, Approval Guard & Payment Eligibility", () => {
    const TODAY = new Date(2026, 11, 10, 17, 15, 0); // 2026-12-10 17:15 local

    it("detects bookings whose check-out date has arrived or passed (today >= checkOutDate)", () => {
        assert.equal(isBookingPastCheckOut({ checkOutDate: "2026-12-09" }, TODAY), true);
        assert.equal(isBookingPastCheckOut({ checkOutDate: "2026-12-09 14:30:00" }, TODAY), true);
        assert.equal(isBookingPastCheckOut({ checkOutDate: "2026-12-10" }, TODAY), true);
        assert.equal(isBookingPastCheckOut({ checkOutDate: "2026-12-10 23:59:59" }, TODAY), true);
        assert.equal(isBookingPastCheckOut({ checkOutDate: "2026-12-11" }, TODAY), false);
        assert.equal(isBookingPastCheckOut({ checkOutDate: "2026-12-15 00:00:00" }, TODAY), false);
    });

    it("computes tomorrow local midnight accurately across year boundaries", () => {
        const nextDay = getTomorrowStart(new Date(2026, 11, 31, 22, 0, 0));
        assert.equal(nextDay.getFullYear(), 2027);
        assert.equal(nextDay.getMonth(), 0);
        assert.equal(nextDay.getDate(), 1);
        assert.equal(nextDay.getHours(), 0);
    });

    it("blocks approving or reopening bookings on or past check-out date", () => {
        const pastPending = { status: "pending", checkInDate: "2026-12-05", checkOutDate: "2026-12-08" };
        const sameDayCheckOutPending = { status: "pending", checkInDate: "2026-12-08", checkOutDate: "2026-12-10" };
        const pastCancelled = { status: "cancelled", checkInDate: "2026-12-01", checkOutDate: "2026-12-03" };

        assert.equal(validateBookingStatusTransition(pastPending, "confirmed", TODAY).valid, false);
        assert.equal(validateBookingStatusTransition(sameDayCheckOutPending, "confirmed", TODAY).valid, false);
        assert.equal(validateBookingStatusTransition(pastCancelled, "confirmed", TODAY).valid, false);
        assert.equal(validateBookingStatusTransition(pastCancelled, "pending", TODAY).valid, false);

        // Still allows manually cancelling a stale pending order if not yet auto-expired
        assert.equal(validateBookingStatusTransition(pastPending, "cancelled", TODAY).valid, true);
    });

    it("blocks cancelling confirmed bookings once check-out date has arrived or passed", () => {
        const pastConfirmed = { status: "confirmed", checkInDate: "2026-12-05", checkOutDate: "2026-12-08" };
        const todayCheckOutConfirmed = { status: "confirmed", checkInDate: "2026-12-08", checkOutDate: "2026-12-10" };
        const activeConfirmed = { status: "confirmed", checkInDate: "2026-12-09", checkOutDate: "2026-12-12" };

        assert.equal(validateBookingStatusTransition(pastConfirmed, "cancelled", TODAY).valid, false);
        assert.equal(validateBookingStatusTransition(todayCheckOutConfirmed, "cancelled", TODAY).valid, false);
        assert.equal(validateBookingStatusTransition(activeConfirmed, "cancelled", TODAY).valid, true);
    });

    it("allows approving and cancelling active or upcoming bookings before check-out date", () => {
        const sameDayCheckIn = { status: "pending", checkInDate: "2026-12-10", checkOutDate: "2026-12-11" };
        const upcomingPending = { status: "pending", checkInDate: "2026-12-15", checkOutDate: "2026-12-18" };
        const cancelledBooking = { status: "cancelled", checkInDate: "2026-12-15", checkOutDate: "2026-12-18" };

        assert.equal(validateBookingStatusTransition(sameDayCheckIn, "confirmed", TODAY).valid, true);
        assert.equal(validateBookingStatusTransition(upcomingPending, "confirmed", TODAY).valid, true);
        assert.equal(validateBookingStatusTransition(upcomingPending, "cancelled", TODAY).valid, true);
        assert.equal(validateBookingStatusTransition(cancelledBooking, "cancelled", TODAY).valid, false);
        assert.equal(validateBookingStatusTransition(upcomingPending, "invalid", TODAY).valid, false);
    });

    it("blocks VNPay payment for cancelled, already-paid, or past-checkout bookings", () => {
        const pastUnpaidConfirmed = {
            status: "confirmed",
            isPaid: false,
            checkOutDate: "2026-12-09",
        };
        const pastUnpaidPending = {
            status: "pending",
            isPaid: false,
            checkOutDate: "2026-12-10",
        };
        const upcomingUnpaid = {
            status: "pending",
            isPaid: false,
            checkOutDate: "2026-12-12",
        };
        const alreadyPaid = {
            status: "confirmed",
            isPaid: true,
            checkOutDate: "2026-12-12",
        };
        const cancelled = {
            status: "cancelled",
            isPaid: false,
            checkOutDate: "2026-12-12",
        };

        assert.equal(validateBookingPaymentEligibility(pastUnpaidConfirmed, TODAY).valid, false);
        assert.equal(validateBookingPaymentEligibility(pastUnpaidPending, TODAY).valid, false);
        assert.equal(validateBookingPaymentEligibility(alreadyPaid, TODAY).valid, false);
        assert.equal(validateBookingPaymentEligibility(cancelled, TODAY).valid, false);
        assert.equal(validateBookingPaymentEligibility(upcomingUnpaid, TODAY).valid, true);
    });
});
