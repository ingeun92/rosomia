import type { RotationEvent } from "./types";

type PriceParts = Pick<RotationEvent, "priceCommon" | "priceMan" | "priceWoman" | "priceText">;
type AgeParts = Pick<
  RotationEvent,
  "ageMin" | "ageMax" | "ageManMin" | "ageManMax" | "ageWomanMin" | "ageWomanMax" | "ageRangeText"
>;

export function formatPrice(parts: PriceParts): string | null {
  if (typeof parts.priceCommon === "number") {
    return formatWon(parts.priceCommon);
  }

  const genderPrices = [
    typeof parts.priceMan === "number" ? `남성 ${formatWon(parts.priceMan)}` : null,
    typeof parts.priceWoman === "number" ? `여성 ${formatWon(parts.priceWoman)}` : null
  ].filter(Boolean);

  if (genderPrices.length > 0) {
    return genderPrices.join(" / ");
  }

  return parts.priceText;
}

export function formatAgeRange(parts: AgeParts): string | null {
  const genderAges = [
    formatRange("남", parts.ageManMin, parts.ageManMax),
    formatRange("여", parts.ageWomanMin, parts.ageWomanMax)
  ].filter(Boolean);

  if (genderAges.length > 0) {
    return genderAges.join(" / ");
  }

  const overall = formatRange("", parts.ageMin, parts.ageMax);
  if (overall) {
    return overall;
  }

  return parts.ageRangeText;
}

export function derivePriceMinMax(parts: Pick<RotationEvent, "priceCommon" | "priceMan" | "priceWoman" | "priceMin" | "priceMax">): {
  priceMin: number | null;
  priceMax: number | null;
} {
  const prices = [parts.priceCommon, parts.priceMan, parts.priceWoman].filter(isNumber);

  if (prices.length > 0) {
    return {
      priceMin: Math.min(...prices),
      priceMax: Math.max(...prices)
    };
  }

  return {
    priceMin: parts.priceMin,
    priceMax: parts.priceMax
  };
}

export function deriveAgeMinMax(parts: Pick<
  RotationEvent,
  "ageMin" | "ageMax" | "ageManMin" | "ageManMax" | "ageWomanMin" | "ageWomanMax"
>): { ageMin: number | null; ageMax: number | null } {
  const ages = [parts.ageMin, parts.ageMax, parts.ageManMin, parts.ageManMax, parts.ageWomanMin, parts.ageWomanMax].filter(isNumber);

  if (ages.length > 0) {
    return {
      ageMin: Math.min(...ages),
      ageMax: Math.max(...ages)
    };
  }

  return {
    ageMin: parts.ageMin,
    ageMax: parts.ageMax
  };
}

function formatWon(value: number): string {
  return `${value.toLocaleString("ko-KR")}원`;
}

function formatRange(label: string, min: number | null, max: number | null): string | null {
  if (typeof min !== "number" && typeof max !== "number") {
    return null;
  }

  const prefix = label ? `${label} ` : "";

  if (typeof min === "number" && typeof max === "number") {
    return `${prefix}${min}-${max}세`;
  }

  if (typeof min === "number") {
    return `${prefix}${min}세 이상`;
  }

  return `${prefix}${max}세 이하`;
}

function isNumber(value: number | null): value is number {
  return typeof value === "number" && Number.isFinite(value);
}
