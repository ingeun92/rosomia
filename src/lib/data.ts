import {
  getApprovedEvents,
  getEventsDueForReview,
  getHiddenEvents,
  getIncompleteEvents,
  getPendingApprovalEvents,
  getPublicEvents
} from "./domain";
import { sampleEvents } from "./sample-data";
import { createPublicSupabaseClient, createServiceSupabaseClient } from "./supabase/client";
import { mapEvent } from "./supabase/mappers";
import type { AdminDashboardData, RotationEvent } from "./types";

export async function getPublicRotationEvents(): Promise<RotationEvent[]> {
  const supabase = createPublicSupabaseClient();

  if (!supabase) {
    return getPublicEvents(sampleEvents);
  }

  const { data, error } = await supabase
    .from("events")
    .select("*")
    .eq("is_active", true)
    .eq("approval_status", "approved")
    .order("date", { ascending: true });

  if (error) {
    console.warn("Supabase public events unavailable; falling back to sample data", {
      code: error.code,
      message: error.message,
      hint: error.hint,
      details: error.details
    });
    return getPublicEvents(sampleEvents);
  }

  return getPublicEvents((data ?? []).map(mapEvent));
}

export async function getPublicRotationEventById(id: string): Promise<RotationEvent | null> {
  const events = await getPublicRotationEvents();
  return events.find((event) => event.id === id) ?? null;
}

export async function getAdminDashboardData(): Promise<AdminDashboardData> {
  const supabase = createServiceSupabaseClient();

  if (!supabase) {
    const events = sampleEvents;
    return buildAdminDashboard(events);
  }

  const { data, error } = await supabase
    .from("events")
    .select("*")
    .order("date", { ascending: true });

  if (error) {
    throw new Error(`Failed to load admin dashboard data: ${error.message}`);
  }

  const events = (data ?? []).map(mapEvent);
  return buildAdminDashboard(events);
}

function buildAdminDashboard(events: RotationEvent[]): AdminDashboardData {
  return {
    events,
    pendingEvents: getPendingApprovalEvents(events),
    approvedEvents: getApprovedEvents(events),
    hiddenEvents: getHiddenEvents(events),
    dueEvents: getEventsDueForReview(events),
    incompleteEvents: getIncompleteEvents(events)
  };
}
