/**
 * Integration, Concurrency & Data Integrity Verification Script
 * (requires running MySQL + seeded database).
 * Run with: npm run test:integration
 *
 * Verifies:
 * 1. DECIMAL(12,0) monetary columns and ON DELETE RESTRICT foreign keys on bookings.
 * 2. RBAC enforcement and single-use Reset Password OTP guard.
 * 3. Row-level Locking (SELECT ... FOR UPDATE): 20 concurrent booking requests for the same room & dates -> strictly 1 succeeds, 19 fail.
 * 4. Cross-room concurrent bookings (Room A + Room B simultaneously) -> both succeed with zero deadlocks.
 * 5. Delete-room guard: API rejects hard-deleting a room with existing bookings (409) and DB enforces ON DELETE RESTRICT.
 * 6. Pay At Hotel 24-hour holding TTL auto-expiration & anti-hoarding max pending bookings cap (429).
 * 7. Late VNPay IPN arriving after 15-minute auto-cancel -> preserves cancelled status, sets isPaid=true & refundStatus='pending'.
 * 8. Overdue booking lifecycle guards (approve/cancel/VNPay past check-out).
 */
import assert from "node:assert/strict";
import { performance } from "node:perf_hooks";
import connectDB from "../configs/db.js";
import { syncDatabase, sequelize, Booking, Room, Hotel } from "../models/index.js";
import {
    sortAndEncodeVnpParams,
    buildSignData,
    signHmacSha512,
} from "../controllers/paymentController.js";
import app from "../server.js";

const CONCURRENCY_REQUESTS = 20;

const run = async () => {
    await connectDB();
    await syncDatabase();

    const server = await new Promise((resolve) => {
        const s = app.listen(0, () => resolve(s));
    });
    const { port } = server.address();
    const baseUrl = `http://127.0.0.1:${port}`;

    try {
        // 0. Verify DECIMAL(12,0) column types and ON DELETE RESTRICT FKs in MySQL metadata
        const [colRows] = await sequelize.query(`
            SELECT TABLE_NAME, COLUMN_NAME, COLUMN_TYPE
            FROM INFORMATION_SCHEMA.COLUMNS
            WHERE TABLE_SCHEMA = DATABASE()
              AND ((TABLE_NAME = 'rooms' AND COLUMN_NAME = 'pricePerNight')
                OR (TABLE_NAME = 'bookings' AND COLUMN_NAME = 'totalPrice'))
        `);
        const colMap = Object.fromEntries(colRows.map((r) => [`${r.TABLE_NAME}.${r.COLUMN_NAME}`, r.COLUMN_TYPE.toLowerCase()]));
        assert.equal(colMap["rooms.pricePerNight"], "decimal(12,0)", "rooms.pricePerNight must be DECIMAL(12,0)");
        assert.equal(colMap["bookings.totalPrice"], "decimal(12,0)", "bookings.totalPrice must be DECIMAL(12,0)");

        const [fkRows] = await sequelize.query(`
            SELECT CONSTRAINT_NAME, DELETE_RULE
            FROM INFORMATION_SCHEMA.REFERENTIAL_CONSTRAINTS
            WHERE CONSTRAINT_SCHEMA = DATABASE()
              AND TABLE_NAME = 'bookings'
        `);
        assert.ok(fkRows.length >= 3, "bookings table must have 3 foreign keys");
        for (const fk of fkRows) {
            assert.equal(fk.DELETE_RULE, "RESTRICT", `Foreign key ${fk.CONSTRAINT_NAME} must use ON DELETE RESTRICT`);
        }

        // 1. Login as seeded customer
        const loginRes = await fetch(`${baseUrl}/api/auth/login`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email: "khachhang@homestay.vn", password: "password123" }),
        });
        const loginBody = await loginRes.json();
        assert.equal(loginRes.status, 200, "Customer login must succeed");
        const userToken = loginBody.token;

        // 2. Verify RBAC blocks customer from Admin & Partner endpoints
        const adminStatsRes = await fetch(`${baseUrl}/api/reviews/stats`, {
            headers: { Authorization: `Bearer ${userToken}` },
        });
        assert.equal(adminStatsRes.status, 403, "Customer must get 403 on /api/reviews/stats");

        const ownerRoomsRes = await fetch(`${baseUrl}/api/rooms/owner`, {
            headers: { Authorization: `Bearer ${userToken}` },
        });
        assert.equal(ownerRoomsRes.status, 403, "Customer must get 403 on /api/rooms/owner");

        // 3. Verify Reset Password cannot be bypassed without requesting a fresh OTP
        const bypassRes = await fetch(`${baseUrl}/api/auth/reset-password`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                email: "admin@homestay.vn",
                codeVerify: "111111",
                newPassword: "Hacked@Password1",
            }),
        });
        assert.equal(bypassRes.status, 400, "Reset password bypass with fake/old code must fail with 400");

        // 4. High-concurrency test: 20 simultaneous booking requests for the same room & dates
        const approvedRooms = await Room.findAll({
            where: { isAvailable: true },
            include: [{ model: Hotel, as: "hotel", where: { status: "approved" } }],
            limit: 2,
            order: [["id", "ASC"]],
        });
        assert.ok(approvedRooms.length >= 2, "At least two approved available rooms must exist in DB");
        const [roomA, roomB] = approvedRooms;
        assert.equal(typeof roomA.pricePerNight, "number", "Room pricePerNight getter must return JS number");

        const checkInDate = "2028-08-10";
        const checkOutDate = "2028-08-12";

        const bookRoom = (roomId, inDate, outDate) => {
            const t0 = performance.now();
            return fetch(`${baseUrl}/api/bookings/book`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${userToken}`,
                },
                body: JSON.stringify({
                    room: roomId,
                    checkInDate: inDate,
                    checkOutDate: outDate,
                    guests: 1,
                    paymentMethod: "Pay At Hotel",
                }),
            }).then(async (r) => ({
                status: r.status,
                body: await r.json(),
                elapsedMs: performance.now() - t0,
            }));
        };

        const batchStart = performance.now();
        const concurrentResults = await Promise.all(
            Array.from({ length: CONCURRENCY_REQUESTS }, () => bookRoom(roomA.id, checkInDate, checkOutDate))
        );
        const batchTotalMs = performance.now() - batchStart;

        const successes = concurrentResults.filter((r) => r.body.success);
        const rejected = concurrentResults.filter((r) => !r.body.success && r.status === 400);
        const serverErrors = concurrentResults.filter((r) => r.status >= 500);

        assert.equal(serverErrors.length, 0, "Zero 5xx/deadlock errors allowed under 20 concurrent requests");
        assert.equal(successes.length, 1, "Exactly 1 of 20 concurrent bookings must succeed");
        assert.equal(rejected.length, CONCURRENCY_REQUESTS - 1, "Remaining 19 concurrent bookings must be rejected with 400");
        assert.equal(typeof successes[0].body.booking.totalPrice, "number", "Booking totalPrice must serialize as number");

        const avgLatency = concurrentResults.reduce((s, r) => s + r.elapsedMs, 0) / concurrentResults.length;
        console.log(
            `📊 Concurrency test (${CONCURRENCY_REQUESTS} reqs): 1 succeeded, ${rejected.length} rejected, 0 deadlocks | total=${batchTotalMs.toFixed(1)}ms, avg=${avgLatency.toFixed(1)}ms`
        );

        if (successes[0].body.booking?.id) {
            await Booking.destroy({ where: { id: successes[0].body.booking.id } });
        }

        // 5. Cross-room concurrent booking test (Room A & Room B simultaneously -> both succeed, zero deadlocks)
        const [crossA, crossB] = await Promise.all([
            bookRoom(roomA.id, "2028-09-10", "2028-09-12"),
            bookRoom(roomB.id, "2028-09-10", "2028-09-12"),
        ]);
        assert.equal(crossA.body.success, true, "Cross-room booking A must succeed");
        assert.equal(crossB.body.success, true, "Cross-room booking B must succeed");

        // 6. Anti-hoarding guard: user now has 3 pending bookings (1 seeded + crossA + crossB) -> 4th must return 429
        const hoardRes = await bookRoom(roomA.id, "2028-10-01", "2028-10-03");
        assert.equal(hoardRes.status, 429, "4th simultaneous pending booking for the same user must be blocked with 429");

        // Cleanup cross-room bookings
        await Booking.destroy({
            where: { id: [crossA.body.booking.id, crossB.body.booking.id] },
        });

        // 7. Login as seeded owner & verify deleteRoom protection (409) + ON DELETE RESTRICT
        const ownerLoginRes = await fetch(`${baseUrl}/api/auth/login`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email: "chubay@homestay.vn", password: "password123" }),
        });
        const ownerLoginBody = await ownerLoginRes.json();
        assert.equal(ownerLoginRes.status, 200, "Owner login must succeed");
        const ownerToken = ownerLoginBody.token;

        const ownerHotel = await Hotel.findOne({ where: { ownerId: ownerLoginBody.user.id } });
        assert.ok(ownerHotel, "Seeded owner hotel must exist");
        const ownerRoom = await Room.findOne({ where: { hotelId: ownerHotel.id } });
        assert.ok(ownerRoom, "Seeded owner room must exist");

        const deleteBookedRoomRes = await fetch(`${baseUrl}/api/rooms/${ownerRoom.id}`, {
            method: "DELETE",
            headers: { Authorization: `Bearer ${ownerToken}` },
        });
        assert.equal(deleteBookedRoomRes.status, 409, "Deleting a room with existing bookings must be blocked with 409");

        // Verify DB-level ON DELETE RESTRICT also rejects direct SQL/ORM deletion
        await assert.rejects(
            () => Room.destroy({ where: { id: ownerRoom.id } }),
            /foreign key constraint fails/i,
            "Database ON DELETE RESTRICT must reject deleting a referenced room"
        );

        // 8. Pay At Hotel 24h holding TTL + Late VNPay IPN at minute 16 + Overdue lifecycle guards
        const daysAgo = (n) => {
            const d = new Date();
            d.setDate(d.getDate() - n);
            return new Date(d.getFullYear(), d.getMonth(), d.getDate());
        };
        const daysAhead = (n) => {
            const d = new Date();
            d.setDate(d.getDate() + n);
            return new Date(d.getFullYear(), d.getMonth(), d.getDate());
        };

        const stalePayAtHotel = await Booking.create({
            userId: loginBody.user.id,
            roomId: ownerRoom.id,
            hotelId: ownerHotel.id,
            checkInDate: daysAhead(25),
            checkOutDate: daysAhead(27),
            totalPrice: 560000,
            guests: 2,
            status: "pending",
            paymentMethod: "Pay At Hotel",
            isPaid: false,
            refundStatus: "none",
            isSendMail: false,
            bookingCode: `tstttl${Date.now().toString().slice(-4)}`,
            createdAt: new Date(Date.now() - 25 * 60 * 60 * 1000), // 25 hours ago (> 24h TTL)
        });

        const lateTxnRef = `HSLATE${Date.now()}`;
        const cancelledLateVnpay = await Booking.create({
            userId: loginBody.user.id,
            roomId: ownerRoom.id,
            hotelId: ownerHotel.id,
            checkInDate: daysAhead(30),
            checkOutDate: daysAhead(32),
            totalPrice: 840000,
            guests: 2,
            status: "cancelled",
            paymentMethod: "VNPay",
            isPaid: false,
            transactionRef: lateTxnRef,
            refundStatus: "none",
            isSendMail: false,
            bookingCode: `tstl16${Date.now().toString().slice(-4)}`,
        });

        const overduePending = await Booking.create({
            userId: loginBody.user.id,
            roomId: ownerRoom.id,
            hotelId: ownerHotel.id,
            checkInDate: daysAgo(5),
            checkOutDate: daysAgo(2),
            totalPrice: 560000,
            guests: 2,
            status: "pending",
            paymentMethod: "Pay At Hotel",
            isPaid: false,
            refundStatus: "none",
            isSendMail: false,
            bookingCode: `testp${Date.now().toString().slice(-6)}`,
        });

        const pastConfirmed = await Booking.create({
            userId: loginBody.user.id,
            roomId: ownerRoom.id,
            hotelId: ownerHotel.id,
            checkInDate: daysAgo(6),
            checkOutDate: daysAgo(3),
            totalPrice: 560000,
            guests: 2,
            status: "confirmed",
            paymentMethod: "Pay At Hotel",
            isPaid: false,
            refundStatus: "none",
            isSendMail: true,
            bookingCode: `testc${Date.now().toString().slice(-6)}`,
        });

        try {
            // Late VNPay IPN arriving after auto-cancel (minute 16)
            const secret =
                (process.env.VNP_HASH_SECRET && !process.env.VNP_HASH_SECRET.startsWith("your_")
                    ? process.env.VNP_HASH_SECRET.trim()
                    : process.env.JWT_SECRET) || "homestay_vnpay_sandbox_demo_secret_2026";
            const ipnParams = {
                vnp_Amount: String(840000 * 100),
                vnp_BankCode: "NCB",
                vnp_OrderInfo: "Late VNPay IPN test",
                vnp_ResponseCode: "00",
                vnp_TmnCode: "HOMESTAY_SANDBOX",
                vnp_TransactionStatus: "00",
                vnp_TxnRef: lateTxnRef,
            };
            const ipnSignData = buildSignData(sortAndEncodeVnpParams(ipnParams));
            const ipnHash = signHmacSha512(ipnSignData, secret);
            const lateIpnRes = await fetch(`${baseUrl}/api/payments/vnpay/ipn?${ipnSignData}&vnp_SecureHash=${ipnHash}`);
            const lateIpnBody = await lateIpnRes.json();
            assert.equal(lateIpnBody.RspCode, "00", "Late VNPay IPN must acknowledge receipt with RspCode 00");

            await cancelledLateVnpay.reload();
            assert.equal(cancelledLateVnpay.status, "cancelled", "Late-paid cancelled booking must stay cancelled to prevent double-booking");
            assert.equal(cancelledLateVnpay.isPaid, true, "Late-paid booking must record isPaid=true");
            assert.equal(cancelledLateVnpay.refundStatus, "pending", "Late-paid booking must automatically transition to refundStatus='pending'");

            // Owner cannot approve an overdue pending booking
            const approveOverdueRes = await fetch(`${baseUrl}/api/bookings/${overduePending.id}/status`, {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${ownerToken}`,
                },
                body: JSON.stringify({ status: "confirmed" }),
            });
            assert.equal(approveOverdueRes.status, 400, "Approving past-checkout booking must fail with 400");

            // Owner cannot cancel a confirmed booking past check-out date
            const cancelPastConfirmedRes = await fetch(`${baseUrl}/api/bookings/${pastConfirmed.id}/status`, {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${ownerToken}`,
                },
                body: JSON.stringify({ status: "cancelled" }),
            });
            assert.equal(cancelPastConfirmedRes.status, 400, "Cancelling past-checkout confirmed booking must fail with 400");

            // Customer cannot initiate VNPay payment for a past-checkout booking
            const payPastRes = await fetch(`${baseUrl}/api/payments/vnpay/create`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${userToken}`,
                },
                body: JSON.stringify({ bookingId: pastConfirmed.id }),
            });
            assert.equal(payPastRes.status, 400, "Creating VNPay payment for past-checkout booking must fail with 400");

            // Auto-expiration cancels both overdue pending AND >24h Pay At Hotel pending bookings while preserving confirmed
            const hotelBookingsRes = await fetch(`${baseUrl}/api/bookings/hotel`, {
                headers: { Authorization: `Bearer ${ownerToken}` },
            });
            assert.equal(hotelBookingsRes.status, 200, "Fetching owner bookings must succeed");

            await stalePayAtHotel.reload();
            await overduePending.reload();
            await pastConfirmed.reload();
            assert.equal(stalePayAtHotel.status, "cancelled", "Pay At Hotel pending booking older than 24h must auto-cancel");
            assert.equal(overduePending.status, "cancelled", "Overdue pending booking must be auto-cancelled");
            assert.equal(pastConfirmed.status, "confirmed", "Past confirmed booking must remain confirmed");
        } finally {
            await Booking.destroy({
                where: {
                    id: [stalePayAtHotel.id, cancelledLateVnpay.id, overduePending.id, pastConfirmed.id],
                },
            });
        }

        console.log("✅ All integration, concurrency (20x), FK/DECIMAL, TTL, and late-IPN tests passed!");
    } finally {
        await new Promise((resolve) => server.close(resolve));
    }
};

run()
    .then(() => process.exit(0))
    .catch((err) => {
        console.error("❌ Integration test failed:", err);
        process.exit(1);
    });
