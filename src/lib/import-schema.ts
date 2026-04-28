import { deriveAgeMinMax, derivePriceMinMax, formatAgeRange, formatPrice } from "./event-format";
import type { MissingRequiredField } from "./types";

export interface LlmEventImportPayload {
  events: LlmImportedEvent[];
}

export interface LlmImportedEvent {
  title: string;
  date: string | null;
  region: string | null;
  applicationUrl: string | null;
  sourceUrl?: string | null;
  priceMan?: number | null;
  priceWoman?: number | null;
  priceCommon?: number | null;
  priceText?: string | null;
  ageMin?: number | null;
  ageMax?: number | null;
  ageManMin?: number | null;
  ageManMax?: number | null;
  ageWomanMin?: number | null;
  ageWomanMax?: number | null;
  ageRangeText?: string | null;
  capacity?: number | null;
  concept?: string | null;
  genderPriceNotes?: string | null;
}

export interface NormalizedImportedEvent extends LlmImportedEvent {
  priceMan: number | null;
  priceWoman: number | null;
  priceCommon: number | null;
  priceText: string | null;
  priceMin: number | null;
  priceMax: number | null;
  ageMin: number | null;
  ageMax: number | null;
  ageManMin: number | null;
  ageManMax: number | null;
  ageWomanMin: number | null;
  ageWomanMax: number | null;
  ageRangeText: string | null;
  sourceUrl: string | null;
  capacity: number | null;
  concept: string | null;
  genderPriceNotes: string | null;
  missingRequiredFields: MissingRequiredField[];
  freshnessStatus: "needs_review" | "incomplete";
}

export function parseLlmEventImportPayload(rawJson: string): NormalizedImportedEvent[] {
  let parsed: unknown;

  try {
    parsed = JSON.parse(rawJson);
  } catch {
    throw new Error("invalid-json");
  }

  if (!isRecord(parsed) || !Array.isArray(parsed.events)) {
    throw new Error("events-array-required");
  }

  return parsed.events.map(normalizeImportedEvent);
}

export function normalizeImportedEvent(value: unknown): NormalizedImportedEvent {
  if (!isRecord(value)) {
    throw new Error("event-object-required");
  }

  const title = getRequiredString(value, "title");
  const date = getNullableString(value, "date");
  const region = getNullableString(value, "region");
  const applicationUrl = getNullableString(value, "applicationUrl");
  const sourceUrl = getNullableString(value, "sourceUrl");
  const priceMan = getNullableNumber(value, "priceMan");
  const priceWoman = getNullableNumber(value, "priceWoman");
  const priceCommon = getNullableNumber(value, "priceCommon");
  const legacyPriceText = getNullableString(value, "priceText");
  const ageManMin = getNullableNumber(value, "ageManMin");
  const ageManMax = getNullableNumber(value, "ageManMax");
  const ageWomanMin = getNullableNumber(value, "ageWomanMin");
  const ageWomanMax = getNullableNumber(value, "ageWomanMax");
  const rawAgeMin = getNullableNumber(value, "ageMin");
  const rawAgeMax = getNullableNumber(value, "ageMax");
  const legacyAgeRangeText = getNullableString(value, "ageRangeText");
  const capacity = getNullableNumber(value, "capacity");
  const concept = getNullableString(value, "concept");
  const genderPriceNotes = getNullableString(value, "genderPriceNotes");
  const priceText = formatPrice({ priceMan, priceWoman, priceCommon, priceText: legacyPriceText });
  const { priceMin, priceMax } = derivePriceMinMax({ priceMan, priceWoman, priceCommon, priceMin: null, priceMax: null });
  const { ageMin, ageMax } = deriveAgeMinMax({
    ageMin: rawAgeMin,
    ageMax: rawAgeMax,
    ageManMin,
    ageManMax,
    ageWomanMin,
    ageWomanMax
  });
  const ageRangeText = formatAgeRange({
    ageMin,
    ageMax,
    ageManMin,
    ageManMax,
    ageWomanMin,
    ageWomanMax,
    ageRangeText: legacyAgeRangeText
  });
  const missingRequiredFields = getMissingImportedFields({
    date,
    region,
    applicationUrl,
    priceText,
    ageRangeText
  });

  return {
    title,
    date,
    region,
    applicationUrl,
    sourceUrl,
    priceMan,
    priceWoman,
    priceCommon,
    priceText,
    priceMin,
    priceMax,
    ageMin,
    ageMax,
    ageManMin,
    ageManMax,
    ageWomanMin,
    ageWomanMax,
    ageRangeText,
    capacity,
    concept,
    genderPriceNotes,
    missingRequiredFields,
    freshnessStatus: missingRequiredFields.length > 0 ? "incomplete" : "needs_review"
  };
}

export function getMissingImportedFields(event: {
  date: string | null;
  region: string | null;
  applicationUrl: string | null;
  priceText: string | null;
  ageRangeText: string | null;
}): MissingRequiredField[] {
  const missing: MissingRequiredField[] = [];

  if (!event.date) missing.push("date");
  if (!event.region) missing.push("region");
  if (!event.applicationUrl) missing.push("applicationUrl");
  if (!event.priceText) missing.push("priceText");
  if (!event.ageRangeText) missing.push("ageRangeText");

  return missing;
}

function getRequiredString(record: Record<string, unknown>, key: string): string {
  const value = getNullableString(record, key);
  if (!value) {
    throw new Error(`${key}-required`);
  }
  return value;
}

function getNullableString(record: Record<string, unknown>, key: string): string | null {
  const value = record[key];
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

function getNullableNumber(record: Record<string, unknown>, key: string): number | null {
  const value = record[key];
  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }
  if (typeof value === "string" && value.trim()) {
    const parsed = Number(value.replaceAll(",", ""));
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
