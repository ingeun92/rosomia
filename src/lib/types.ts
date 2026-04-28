export type ApprovalStatus = "candidate" | "approved" | "paused" | "rejected";

export type FreshnessStatus = "fresh" | "needs_review" | "stale" | "incomplete";

export interface Organizer {
  id: string;
  name: string;
  canonicalUrl: string | null;
  contactUrl: string | null;
  notes: string | null;
}

export interface EventCheckLog {
  id: string;
  eventId: string;
  checkedAt: string;
  result: FreshnessStatus;
  notes: string | null;
  checkedBy: string | null;
}

export interface RotationEvent {
  id: string;
  organizerId: string | null;
  title: string;
  date: string | null;
  region: string | null;
  applicationUrl: string | null;
  sourceUrl: string | null;
  priceText: string | null;
  priceMan: number | null;
  priceWoman: number | null;
  priceCommon: number | null;
  priceMin: number | null;
  priceMax: number | null;
  ageRangeText: string | null;
  ageMin: number | null;
  ageMax: number | null;
  ageManMin: number | null;
  ageManMax: number | null;
  ageWomanMin: number | null;
  ageWomanMax: number | null;
  capacity: number | null;
  concept: string | null;
  genderPriceNotes: string | null;
  freshnessStatus: FreshnessStatus;
  approvalStatus: ApprovalStatus;
  approvedAt: string | null;
  lastCheckedAt: string | null;
  nextCheckAt: string | null;
  isActive: boolean;
  organizer?: Organizer | null;
}

export interface AdminDashboardData {
  events: RotationEvent[];
  pendingEvents: RotationEvent[];
  approvedEvents: RotationEvent[];
  hiddenEvents: RotationEvent[];
  dueEvents: RotationEvent[];
  incompleteEvents: RotationEvent[];
}

export type MissingRequiredField = "date" | "region" | "applicationUrl" | "priceText" | "ageRangeText";

export type PublicEventSort = "date_asc" | "price_asc" | "price_desc" | "age_asc";

export interface PublicEventFilters {
  region?: string;
  maxPrice?: number;
  minAge?: number;
  maxAge?: number;
  sort?: PublicEventSort;
}
