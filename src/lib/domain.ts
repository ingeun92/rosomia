import type { FreshnessStatus, MissingRequiredField, RotationEvent } from "./types";

const ONE_DAY_IN_MS = 24 * 60 * 60 * 1000;

type EventRequiredFields = Pick<
  RotationEvent,
  | "date"
  | "region"
  | "applicationUrl"
  | "priceText"
  | "priceMan"
  | "priceWoman"
  | "priceCommon"
  | "ageRangeText"
  | "ageMin"
  | "ageMax"
  | "ageManMin"
  | "ageManMax"
  | "ageWomanMin"
  | "ageWomanMax"
>;

export function getMissingRequiredFields(event: EventRequiredFields): MissingRequiredField[] {
  const missing: MissingRequiredField[] = [];

  if (!event.date) missing.push("date");
  if (!event.region) missing.push("region");
  if (!event.applicationUrl) missing.push("applicationUrl");
  if (!hasPrice(event)) missing.push("priceText");
  if (!hasAgeRange(event)) missing.push("ageRangeText");

  return missing;
}

export function isCompleteEvent(event: EventRequiredFields): boolean {
  return getMissingRequiredFields(event).length === 0;
}

export function isApprovedEvent(event: Pick<RotationEvent, "approvalStatus">): boolean {
  return event.approvalStatus === "approved";
}

export function isPastEvent(event: Pick<RotationEvent, "date">, now = new Date()): boolean {
  if (!event.date) return false;

  const eventDate = new Date(`${event.date}T23:59:59+09:00`);
  return Number.isFinite(eventDate.getTime()) && eventDate.getTime() < now.getTime();
}

export function deriveFreshnessStatus(
  event: EventRequiredFields & Pick<RotationEvent, "lastCheckedAt" | "nextCheckAt">,
  now = new Date()
): FreshnessStatus {
  if (!isCompleteEvent(event)) {
    return "incomplete";
  }

  if (isPastEvent(event, now)) {
    return "stale";
  }

  const nextCheckAt = event.nextCheckAt ? new Date(event.nextCheckAt) : null;
  if (nextCheckAt && Number.isFinite(nextCheckAt.getTime()) && nextCheckAt.getTime() <= now.getTime()) {
    return "needs_review";
  }

  const lastCheckedAt = event.lastCheckedAt ? new Date(event.lastCheckedAt) : null;
  if (!lastCheckedAt || !Number.isFinite(lastCheckedAt.getTime())) {
    return "needs_review";
  }

  const ageMs = now.getTime() - lastCheckedAt.getTime();
  if (ageMs <= ONE_DAY_IN_MS) {
    return "fresh";
  }

  return ageMs <= ONE_DAY_IN_MS * 2 ? "needs_review" : "stale";
}

export function canPublishEvent(event: RotationEvent, now = new Date()): boolean {
  return (
    event.isActive &&
    isCompleteEvent(event) &&
    isApprovedEvent(event) &&
    !isPastEvent(event, now)
  );
}

export function getPublicEvents(events: RotationEvent[], now = new Date()): RotationEvent[] {
  return events.filter((event) => canPublishEvent(event, now));
}

export function getPendingApprovalEvents(events: RotationEvent[]): RotationEvent[] {
  return events.filter((event) => event.approvalStatus === "candidate" && event.isActive);
}

export function getApprovedEvents(events: RotationEvent[]): RotationEvent[] {
  return events.filter((event) => event.approvalStatus === "approved" && event.isActive);
}

export function getHiddenEvents(events: RotationEvent[]): RotationEvent[] {
  return events.filter(
    (event) => event.approvalStatus === "paused" || event.approvalStatus === "rejected" || !event.isActive
  );
}

export function getEventsDueForReview(events: RotationEvent[], now = new Date()): RotationEvent[] {
  return events.filter((event) => {
    if (!event.isActive || !isApprovedEvent(event)) {
      return false;
    }

    const status = deriveFreshnessStatus(event, now);
    return status === "needs_review" || status === "stale";
  });
}

export function getIncompleteEvents(events: RotationEvent[]): RotationEvent[] {
  return events.filter((event) => !isCompleteEvent(event));
}

function hasPrice(event: Pick<RotationEvent, "priceText" | "priceMan" | "priceWoman" | "priceCommon">): boolean {
  return Boolean(event.priceText || event.priceMan !== null || event.priceWoman !== null || event.priceCommon !== null);
}

function hasAgeRange(event: Pick<
  RotationEvent,
  "ageRangeText" | "ageMin" | "ageMax" | "ageManMin" | "ageManMax" | "ageWomanMin" | "ageWomanMax"
>): boolean {
  return Boolean(
    event.ageRangeText ||
      (event.ageMin !== null && event.ageMax !== null) ||
      event.ageManMin !== null ||
      event.ageManMax !== null ||
      event.ageWomanMin !== null ||
      event.ageWomanMax !== null
  );
}
