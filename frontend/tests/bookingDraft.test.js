import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  getNextDayYMD,
  applyBookingDraftToSearchParams,
  clearBookingDraftFromSearchParams,
} from "../src/utils/formatters.js";

describe("bookingDraft & date helpers", () => {
  it("computes the next local calendar day accurately across month and year boundaries", () => {
    assert.equal(getNextDayYMD("2026-12-27"), "2026-12-28");
    assert.equal(getNextDayYMD("2026-12-31"), "2027-01-01");
    assert.equal(getNextDayYMD(""), "");
  });

  it("updates checkIn and removes cleared checkOut in URLSearchParams without reverting to stale values", () => {
    const initial = new URLSearchParams("checkIn=2026-12-26&checkOut=2026-12-31&guests=2");
    const updated = applyBookingDraftToSearchParams(initial, {
      checkIn: "2026-12-27",
      checkOut: "2026-12-31",
    });

    assert.equal(updated.get("checkIn"), "2026-12-27");
    assert.equal(updated.get("checkOut"), "2026-12-31");
    assert.equal(updated.get("guests"), "2");

    const clearedCheckout = applyBookingDraftToSearchParams(updated, {
      checkIn: "2027-01-02",
      checkOut: "",
    });
    assert.equal(clearedCheckout.get("checkIn"), "2027-01-02");
    assert.equal(clearedCheckout.get("checkOut"), null);
  });

  it("clears booking draft query params on modal close while preserving unrelated params", () => {
    const initial = new URLSearchParams("destination=Da+Lat&checkIn=2026-12-26&checkOut=2026-12-31&guests=2");
    const cleared = clearBookingDraftFromSearchParams(initial);

    assert.equal(cleared.get("checkIn"), null);
    assert.equal(cleared.get("checkOut"), null);
    assert.equal(cleared.get("guests"), null);
    assert.equal(cleared.get("destination"), "Da Lat");
  });
});
