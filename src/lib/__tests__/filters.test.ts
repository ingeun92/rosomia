import { describe, expect, it } from "vitest";
import { filterAndSortEvents } from "../filters";
import type { RotationEvent } from "../types";

function event(overrides: Partial<RotationEvent>): RotationEvent {
  return {
    id: "event",
    organizerId: null,
    title: "event",
    date: "2026-05-10",
    region: "서울 강남",
    applicationUrl: "https://example.com",
    sourceUrl: "https://example.com",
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
    capacity: null,
    concept: null,
    genderPriceNotes: null,
    freshnessStatus: "fresh",
    approvalStatus: "approved",
    approvedAt: "2026-04-20T00:00:00.000Z",
    lastCheckedAt: null,
    nextCheckAt: null,
    isActive: true,
    ...overrides
  };
}

describe("public event filters", () => {
  const events = [
    event({ id: "late-expensive", date: "2026-05-20", region: "서울 홍대", priceMin: 70000, priceMax: 70000, ageMin: 30, ageMax: 36 }),
    event({ id: "early-cheap", date: "2026-05-01", region: "서울 강남", priceMin: 30000, priceMax: 30000, ageMin: 24, ageMax: 27 }),
    event({ id: "middle", date: "2026-05-10", region: "서울 강남", priceMin: 50000, priceMax: 50000, ageMin: 28, ageMax: 34 })
  ];

  it("filters by region and max price", () => {
    expect(filterAndSortEvents(events, { region: "서울 강남", maxPrice: 40000 }).map((item) => item.id)).toEqual([
      "early-cheap"
    ]);
  });

  it("sorts by date and price", () => {
    expect(filterAndSortEvents(events, { sort: "date_asc" }).map((item) => item.id)).toEqual([
      "early-cheap",
      "middle",
      "late-expensive"
    ]);
    expect(filterAndSortEvents(events, { sort: "price_desc" }).map((item) => item.id)).toEqual([
      "late-expensive",
      "middle",
      "early-cheap"
    ]);
  });

  it("filters by overlapping age range", () => {
    expect(filterAndSortEvents(events, { minAge: 29, maxAge: 35 }).map((item) => item.id)).toEqual([
      "middle",
      "late-expensive"
    ]);
  });
});
