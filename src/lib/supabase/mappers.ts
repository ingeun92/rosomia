import type { Database } from "./database.types";
import type { RotationEvent } from "../types";

type EventRow = Database["public"]["Tables"]["events"]["Row"];

export function mapEvent(row: EventRow): RotationEvent {
  return {
    id: row.id,
    organizerId: row.organizer_id,
    title: row.title,
    date: row.date,
    region: row.region,
    applicationUrl: row.application_url,
    sourceUrl: row.source_url,
    priceText: row.price_text,
    priceMan: row.price_man,
    priceWoman: row.price_woman,
    priceCommon: row.price_common,
    priceMin: row.price_min,
    priceMax: row.price_max,
    ageRangeText: row.age_range_text,
    ageMin: row.age_min,
    ageMax: row.age_max,
    ageManMin: row.age_man_min,
    ageManMax: row.age_man_max,
    ageWomanMin: row.age_woman_min,
    ageWomanMax: row.age_woman_max,
    capacity: row.capacity,
    concept: row.concept,
    genderPriceNotes: row.gender_price_notes,
    freshnessStatus: row.freshness_status,
    approvalStatus: row.approval_status,
    approvedAt: row.approved_at,
    lastCheckedAt: row.last_checked_at,
    nextCheckAt: row.next_check_at,
    isActive: row.is_active
  };
}
