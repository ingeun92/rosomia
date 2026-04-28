"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import {
  ADMIN_COOKIE_NAME,
  createAdminSessionValue,
  isAdminSession,
  isValidAdminPassword
} from "@/lib/admin-auth";
import { parseLlmEventImportPayload } from "@/lib/import-schema";
import { createServiceSupabaseClient } from "@/lib/supabase/client";
import type { ApprovalStatus, FreshnessStatus } from "@/lib/types";

const APPROVAL_STATUSES: ApprovalStatus[] = ["candidate", "approved", "paused", "rejected"];
const FRESHNESS_RESULTS: FreshnessStatus[] = ["fresh", "needs_review", "stale", "incomplete"];

export async function loginAdmin(formData: FormData) {
  const password = String(formData.get("password") ?? "");

  if (!isValidAdminPassword(password)) {
    redirect("/admin?error=invalid-password");
  }

  const sessionValue = createAdminSessionValue();
  if (!sessionValue) {
    redirect("/admin?error=admin-not-configured");
  }

  const cookieStore = await cookies();
  cookieStore.set(ADMIN_COOKIE_NAME, sessionValue, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/admin",
    maxAge: 60 * 60 * 8
  });

  redirect("/admin");
}

export async function logoutAdmin() {
  const cookieStore = await cookies();
  cookieStore.delete(ADMIN_COOKIE_NAME);
  redirect("/admin");
}

export async function setEventApproval(formData: FormData) {
  await assertAdmin();

  const eventId = String(formData.get("eventId") ?? "");
  const approvalStatus = String(formData.get("approvalStatus") ?? "") as ApprovalStatus;

  if (!eventId || !APPROVAL_STATUSES.includes(approvalStatus)) {
    redirect("/admin?error=invalid-approval");
  }

  const supabase = createServiceSupabaseClient();
  if (!supabase) {
    redirect("/admin?notice=supabase-not-configured");
  }

  const now = new Date().toISOString();
  const { error } = await supabase
    .from("events")
    .update({
      approval_status: approvalStatus,
      approved_at: approvalStatus === "approved" ? now : null,
      updated_at: now
    })
    .eq("id", eventId);

  if (error) {
    redirect(`/admin?error=${encodeURIComponent(error.message)}`);
  }

  revalidatePath("/");
  revalidatePath("/admin");
  redirect(`/admin?notice=event-${approvalStatus}`);
}

export async function createEvent(formData: FormData) {
  await assertAdmin();

  const title = String(formData.get("title") ?? "").trim();
  const date = nullableString(formData.get("date"));
  const region = nullableString(formData.get("region"));
  const applicationUrl = nullableString(formData.get("applicationUrl"));
  const sourceUrl = nullableString(formData.get("sourceUrl"));
  const priceText = nullableString(formData.get("priceText"));
  const ageRangeText = nullableString(formData.get("ageRangeText"));
  const concept = nullableString(formData.get("concept"));
  const capacity = nullableNumber(formData.get("capacity"));

  if (!title) {
    redirect("/admin?error=event-title-required");
  }

  const supabase = createServiceSupabaseClient();
  if (!supabase) {
    redirect("/admin?notice=supabase-not-configured");
  }

  const complete = Boolean(date && region && applicationUrl && priceText && ageRangeText);
  const now = new Date().toISOString();
  const { error } = await supabase.from("events").insert({
    title,
    date,
    region,
    application_url: applicationUrl,
    source_url: sourceUrl,
    price_text: priceText,
    age_range_text: ageRangeText,
    concept,
    capacity,
    freshness_status: complete ? "needs_review" : "incomplete",
    approval_status: "approved",
    approved_at: now,
    is_active: true
  });

  if (error) {
    redirect(`/admin?error=${encodeURIComponent(error.message)}`);
  }

  revalidatePath("/");
  revalidatePath("/admin");
  redirect("/admin?notice=event-created");
}

export async function importEventsFromJson(formData: FormData) {
  await assertAdmin();

  const jsonPayload = await getImportJsonPayload(formData);

  if (!jsonPayload) {
    redirect("/admin?error=import-json-required");
  }

  const importedEvents = parseLlmEventImportPayload(jsonPayload);

  if (importedEvents.length === 0) {
    redirect("/admin?error=import-empty-events");
  }

  const supabase = createServiceSupabaseClient();
  if (!supabase) {
    redirect("/admin?notice=supabase-not-configured");
  }

  const { error } = await supabase.from("events").insert(
    importedEvents.map((event) => ({
      title: event.title,
      date: event.date,
      region: event.region,
      application_url: event.applicationUrl,
      source_url: event.sourceUrl,
      price_text: event.priceText,
      price_man: event.priceMan,
      price_woman: event.priceWoman,
      price_common: event.priceCommon,
      price_min: event.priceMin,
      price_max: event.priceMax,
      age_range_text: event.ageRangeText,
      age_min: event.ageMin,
      age_max: event.ageMax,
      age_man_min: event.ageManMin,
      age_man_max: event.ageManMax,
      age_woman_min: event.ageWomanMin,
      age_woman_max: event.ageWomanMax,
      capacity: event.capacity,
      concept: event.concept,
      gender_price_notes: event.genderPriceNotes,
      freshness_status: event.freshnessStatus,
      approval_status: "candidate" as ApprovalStatus,
      approved_at: null,
      is_active: true
    }))
  );

  if (error) {
    redirect(`/admin?error=${encodeURIComponent(error.message)}`);
  }

  revalidatePath("/");
  revalidatePath("/admin");
  redirect(`/admin?notice=imported-${importedEvents.length}-pending`);
}

export async function updateEvent(formData: FormData) {
  await assertAdmin();

  const eventId = String(formData.get("eventId") ?? "");
  const title = String(formData.get("title") ?? "").trim();
  const date = nullableString(formData.get("date"));
  const region = nullableString(formData.get("region"));
  const applicationUrl = nullableString(formData.get("applicationUrl"));
  const sourceUrl = nullableString(formData.get("sourceUrl"));
  const priceText = nullableString(formData.get("priceText"));
  const ageRangeText = nullableString(formData.get("ageRangeText"));
  const concept = nullableString(formData.get("concept"));
  const capacity = nullableNumber(formData.get("capacity"));

  if (!eventId || !title) {
    redirect("/admin?error=event-id-title-required");
  }

  const supabase = createServiceSupabaseClient();
  if (!supabase) {
    redirect("/admin?notice=supabase-not-configured");
  }

  const complete = Boolean(date && region && applicationUrl && priceText && ageRangeText);
  const { error } = await supabase
    .from("events")
    .update({
      title,
      date,
      region,
      application_url: applicationUrl,
      source_url: sourceUrl,
      price_text: priceText,
      age_range_text: ageRangeText,
      concept,
      capacity,
      freshness_status: complete ? "needs_review" : "incomplete",
      updated_at: new Date().toISOString()
    })
    .eq("id", eventId);

  if (error) {
    redirect(`/admin?error=${encodeURIComponent(error.message)}`);
  }

  revalidatePath("/");
  revalidatePath("/admin");
  redirect("/admin?notice=event-updated");
}

export async function deactivateEvent(formData: FormData) {
  await assertAdmin();

  const eventId = String(formData.get("eventId") ?? "");

  if (!eventId) {
    redirect("/admin?error=event-id-required");
  }

  const supabase = createServiceSupabaseClient();
  if (!supabase) {
    redirect("/admin?notice=supabase-not-configured");
  }

  const { error } = await supabase
    .from("events")
    .update({
      is_active: false,
      freshness_status: "stale",
      updated_at: new Date().toISOString()
    })
    .eq("id", eventId);

  if (error) {
    redirect(`/admin?error=${encodeURIComponent(error.message)}`);
  }

  revalidatePath("/");
  revalidatePath("/admin");
  redirect("/admin?notice=event-deactivated");
}

export async function markEventChecked(formData: FormData) {
  await assertAdmin();

  const eventId = String(formData.get("eventId") ?? "");
  const result = String(formData.get("result") ?? "fresh") as FreshnessStatus;
  const notes = String(formData.get("notes") ?? "");

  if (!eventId || !FRESHNESS_RESULTS.includes(result)) {
    redirect("/admin?error=invalid-event-check");
  }

  const supabase = createServiceSupabaseClient();
  if (!supabase) {
    redirect("/admin?notice=supabase-not-configured");
  }

  const now = new Date();
  const nextCheckAt = new Date(now.getTime() + 24 * 60 * 60 * 1000).toISOString();

  const { error: updateError } = await supabase
    .from("events")
    .update({
      freshness_status: result,
      last_checked_at: now.toISOString(),
      next_check_at: nextCheckAt,
      updated_at: now.toISOString()
    })
    .eq("id", eventId);

  if (updateError) {
    redirect(`/admin?error=${encodeURIComponent(updateError.message)}`);
  }

  const { error: logError } = await supabase.from("event_check_logs").insert({
    event_id: eventId,
    checked_at: now.toISOString(),
    result,
    notes: notes || null,
    checked_by: "admin_operator"
  });

  if (logError) {
    redirect(`/admin?error=${encodeURIComponent(logError.message)}`);
  }

  revalidatePath("/");
  revalidatePath("/admin");
  redirect("/admin?notice=event-checked");
}

async function assertAdmin() {
  if (!(await isAdminSession())) {
    redirect("/admin?error=admin-required");
  }
}

function nullableString(value: FormDataEntryValue | null): string | null {
  const text = String(value ?? "").trim();
  return text || null;
}

function nullableNumber(value: FormDataEntryValue | null): number | null {
  const text = String(value ?? "").trim();
  if (!text) return null;
  const parsed = Number(text);
  return Number.isFinite(parsed) ? parsed : null;
}

async function getImportJsonPayload(formData: FormData): Promise<string> {
  const pastedJson = String(formData.get("jsonPayload") ?? "").trim();
  if (pastedJson) {
    return pastedJson;
  }

  const file = formData.get("jsonFile");
  if (file instanceof File && file.size > 0) {
    return file.text();
  }

  return "";
}
