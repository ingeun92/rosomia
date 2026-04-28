import { describe, expect, it } from "vitest";
import {
  canPublishEvent,
  deriveFreshnessStatus,
  getApprovedEvents,
  getEventsDueForReview,
  getHiddenEvents,
  getMissingRequiredFields,
  getPendingApprovalEvents,
  getPublicEvents
} from "../domain";
import type { RotationEvent } from "../types";

function makeEvent(overrides: Partial<RotationEvent> = {}): RotationEvent {
  return {
    id: "event",
    organizerId: null,
    title: "강남 로테이션",
    date: "2026-05-20",
    region: "서울 강남",
    applicationUrl: "https://example.com/apply",
    sourceUrl: "https://example.com/source",
    priceText: "50,000원",
    priceMan: null,
    priceWoman: null,
    priceCommon: 50000,
    priceMin: 50000,
    priceMax: 50000,
    ageRangeText: "28-34세",
    ageMin: 28,
    ageMax: 34,
    ageManMin: null,
    ageManMax: null,
    ageWomanMin: null,
    ageWomanMax: null,
    capacity: 16,
    concept: "직장인",
    genderPriceNotes: null,
    freshnessStatus: "fresh",
    approvalStatus: "approved",
    approvedAt: "2026-04-20T00:00:00.000Z",
    lastCheckedAt: "2026-04-27T00:00:00.000Z",
    nextCheckAt: "2026-04-28T00:00:00.000Z",
    isActive: true,
    organizer: null,
    ...overrides
  };
}

describe("domain rules", () => {
  it("requires date, region, link, price, and age range", () => {
    expect(getMissingRequiredFields(makeEvent())).toEqual([]);
    expect(
      getMissingRequiredFields(
        makeEvent({
          priceText: null,
          priceCommon: null,
          ageRangeText: null,
          ageMin: null,
          ageMax: null
        })
      )
    ).toEqual(["priceText", "ageRangeText"]);
  });

  it("publishes only active, complete, approved events", () => {
    const now = new Date("2026-04-27T09:00:00.000Z");
    const approved = makeEvent();
    const candidate = makeEvent({ id: "candidate", approvalStatus: "candidate", approvedAt: null });
    const paused = makeEvent({ id: "paused", approvalStatus: "paused", approvedAt: null });
    const rejected = makeEvent({ id: "rejected", approvalStatus: "rejected", approvedAt: null });
    const incomplete = makeEvent({ id: "incomplete", applicationUrl: null });
    const inactive = makeEvent({ id: "inactive", isActive: false });

    expect(canPublishEvent(approved, now)).toBe(true);
    expect(canPublishEvent(candidate, now)).toBe(false);
    expect(canPublishEvent(paused, now)).toBe(false);
    expect(canPublishEvent(rejected, now)).toBe(false);
    expect(canPublishEvent(incomplete, now)).toBe(false);
    expect(canPublishEvent(inactive, now)).toBe(false);

    expect(
      getPublicEvents([approved, candidate, paused, rejected, incomplete, inactive], now).map((e) => e.id)
    ).toEqual(["event"]);
  });

  it("derives freshness status from required fields and daily check cadence", () => {
    const now = new Date("2026-04-27T09:00:00.000Z");

    expect(
      deriveFreshnessStatus(
        makeEvent({
          lastCheckedAt: "2026-04-27T08:00:00.000Z",
          nextCheckAt: "2026-04-28T08:00:00.000Z"
        }),
        now
      )
    ).toBe("fresh");

    expect(
      deriveFreshnessStatus(
        makeEvent({
          lastCheckedAt: "2026-04-26T08:00:00.000Z",
          nextCheckAt: "2026-04-27T08:00:00.000Z"
        }),
        now
      )
    ).toBe("needs_review");

    expect(deriveFreshnessStatus(makeEvent({ date: "2026-04-20" }), now)).toBe("stale");
    expect(deriveFreshnessStatus(makeEvent({ date: null }), now)).toBe("incomplete");
  });

  it("returns due events only from approved active events", () => {
    const now = new Date("2026-04-27T09:00:00.000Z");
    const dueApproved = makeEvent({
      id: "due-approved",
      nextCheckAt: "2026-04-27T08:00:00.000Z",
      lastCheckedAt: "2026-04-26T08:00:00.000Z"
    });
    const dueCandidate = makeEvent({
      id: "due-candidate",
      approvalStatus: "candidate",
      approvedAt: null,
      nextCheckAt: "2026-04-27T08:00:00.000Z",
      lastCheckedAt: "2026-04-26T08:00:00.000Z"
    });

    expect(getEventsDueForReview([dueApproved, dueCandidate], now).map((e) => e.id)).toEqual(["due-approved"]);
  });

  it("partitions events by approval status", () => {
    const approved = makeEvent({ id: "a", approvalStatus: "approved" });
    const candidate = makeEvent({ id: "c", approvalStatus: "candidate", approvedAt: null });
    const paused = makeEvent({ id: "p", approvalStatus: "paused", approvedAt: null });
    const rejected = makeEvent({ id: "r", approvalStatus: "rejected", approvedAt: null });
    const inactive = makeEvent({ id: "i", isActive: false });

    expect(getPendingApprovalEvents([approved, candidate, paused, rejected, inactive]).map((e) => e.id)).toEqual([
      "c"
    ]);
    expect(getApprovedEvents([approved, candidate, paused, rejected, inactive]).map((e) => e.id)).toEqual(["a"]);
    expect(getHiddenEvents([approved, candidate, paused, rejected, inactive]).map((e) => e.id)).toEqual([
      "p",
      "r",
      "i"
    ]);
  });
});
