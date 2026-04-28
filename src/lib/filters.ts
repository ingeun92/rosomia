import type { PublicEventFilters, PublicEventSort, RotationEvent } from "./types";

export const publicEventSortOptions: { value: PublicEventSort; label: string }[] = [
  { value: "date_asc", label: "날짜 빠른순" },
  { value: "price_asc", label: "가격 낮은순" },
  { value: "price_desc", label: "가격 높은순" },
  { value: "age_asc", label: "연령대 낮은순" }
];

export function filterAndSortEvents(events: RotationEvent[], filters: PublicEventFilters): RotationEvent[] {
  const filtered = events.filter((event) => {
    if (filters.region && event.region !== filters.region) {
      return false;
    }

    if (typeof filters.maxPrice === "number" && typeof event.priceMin === "number" && event.priceMin > filters.maxPrice) {
      return false;
    }

    if (typeof filters.minAge === "number" && typeof event.ageMax === "number" && event.ageMax < filters.minAge) {
      return false;
    }

    if (typeof filters.maxAge === "number" && typeof event.ageMin === "number" && event.ageMin > filters.maxAge) {
      return false;
    }

    return true;
  });

  return [...filtered].sort((a, b) => compareEvents(a, b, filters.sort ?? "date_asc"));
}

function compareEvents(a: RotationEvent, b: RotationEvent, sort: PublicEventSort): number {
  switch (sort) {
    case "price_asc":
      return compareNullableNumbers(a.priceMin, b.priceMin);
    case "price_desc":
      return compareNullableNumbers(b.priceMax, a.priceMax);
    case "age_asc":
      return compareNullableNumbers(a.ageMin, b.ageMin);
    case "date_asc":
    default:
      return compareNullableStrings(a.date, b.date);
  }
}

function compareNullableNumbers(a: number | null, b: number | null): number {
  if (a === null && b === null) return 0;
  if (a === null) return 1;
  if (b === null) return -1;
  return a - b;
}

function compareNullableStrings(a: string | null, b: string | null): number {
  if (a === null && b === null) return 0;
  if (a === null) return 1;
  if (b === null) return -1;
  return a.localeCompare(b);
}
