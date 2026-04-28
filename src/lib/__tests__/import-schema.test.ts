import { describe, expect, it } from "vitest";
import { parseLlmEventImportPayload } from "../import-schema";

describe("LLM event import schema", () => {
  it("normalizes LLM JSON into event rows", () => {
    const events = parseLlmEventImportPayload(
      JSON.stringify({
        events: [
          {
            title: "강남 로테이션",
            date: "2026-05-20",
            region: "서울 강남",
            applicationUrl: "https://example.com/apply",
            sourceUrl: "https://example.com/source",
            priceMan: 55000,
            priceWoman: 35000,
            ageManMin: 28,
            ageManMax: 34,
            ageWomanMin: 26,
            ageWomanMax: 32,
            capacity: "16",
            concept: "직장인"
          }
        ]
      })
    );

    expect(events).toEqual([
      expect.objectContaining({
        title: "강남 로테이션",
        priceMan: 55000,
        priceWoman: 35000,
        priceText: "남성 55,000원 / 여성 35,000원",
        priceMin: 35000,
        priceMax: 55000,
        ageRangeText: "남 28-34세 / 여 26-32세",
        ageMin: 26,
        ageMax: 34,
        capacity: 16,
        missingRequiredFields: [],
        freshnessStatus: "needs_review"
      })
    ]);
  });

  it("marks rows incomplete when required fields are missing", () => {
    const [event] = parseLlmEventImportPayload(
      JSON.stringify({
        events: [
          {
            title: "정보 부족 이벤트",
            date: null,
            region: "서울",
            applicationUrl: null,
            priceCommon: 50000,
            ageRangeText: null
          }
        ]
      })
    );

    expect(event.missingRequiredFields).toEqual(["date", "applicationUrl", "ageRangeText"]);
    expect(event.freshnessStatus).toBe("incomplete");
  });

  it("rejects invalid JSON shape", () => {
    expect(() => parseLlmEventImportPayload("{}")).toThrow("events-array-required");
    expect(() => parseLlmEventImportPayload("not-json")).toThrow("invalid-json");
  });
});
