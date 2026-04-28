-- 002 event-centric approval
-- Removes the source_channels concept and moves approval_status onto events directly.
-- Existing events from approved channels become 'approved'; others become 'candidate'.

-- Drop dependent view first
drop view if exists public.public_events;

-- Drop old policies that reference source_channels
drop policy if exists "public can read approved active complete events" on public.events;
drop policy if exists "approved source channels are publicly readable" on public.source_channels;
drop policy if exists "admins can read all source channels" on public.source_channels;
drop policy if exists "admins can mutate source channels" on public.source_channels;
drop policy if exists "admins can read source channel check logs" on public.source_channel_check_logs;
drop policy if exists "admins can insert source channel check logs" on public.source_channel_check_logs;

-- Add approval_status to events with safe default
alter table public.events
  add column approval_status public.source_approval_status not null default 'candidate',
  add column approved_at timestamptz;

-- Backfill: events from approved channels become approved with approved_at = now()
update public.events e
set
  approval_status = sc.approval_status,
  approved_at = case when sc.approval_status = 'approved' then now() else null end
from public.source_channels sc
where e.source_channel_id = sc.id;

-- Mirror the approved_at constraint that lived on source_channels
alter table public.events
  add constraint events_approved_at_check check (
    (approval_status = 'approved' and approved_at is not null)
    or (approval_status <> 'approved')
  );

-- Drop source_channel_id from event_check_logs (event lineage is sufficient)
alter table public.event_check_logs drop column source_channel_id;

-- Drop the source_channel_id column from events
drop index if exists events_public_listing_idx;
alter table public.events drop column source_channel_id;

-- Drop tables that are no longer used
drop table if exists public.source_channel_check_logs;
drop table if exists public.source_channels;

-- Recreate public RLS using events.approval_status
create policy "public can read approved active complete events"
on public.events for select
to anon, authenticated
using (
  is_active
  and approval_status = 'approved'
  and public.event_has_required_fields(events)
  and coalesce(date >= current_date, true)
);

-- Recreate the public_events view without the source_channels join
create view public.public_events as
select e.*
from public.events e
where e.is_active
  and e.approval_status = 'approved'
  and public.event_has_required_fields(e)
  and coalesce(e.date >= current_date, true);

-- New indexes that match the event-centric query patterns
create index events_public_listing_idx on public.events(is_active, approval_status, date);
create index events_approval_status_idx on public.events(approval_status);
