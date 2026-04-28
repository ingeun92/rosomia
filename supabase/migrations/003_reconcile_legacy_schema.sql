-- 003 reconcile legacy schema (idempotent, defensive)
-- Bring any older Supabase deployment up to the current event-centric shape.
-- Safe to run multiple times AND in any starting state:
--   (a) original 001 without gender-split price/age columns
--   (b) original 001 with gender-split but no approval_status on events
--   (c) intermediate state where 002 ran partially or fully
--   (d) modern state where source_channels is already gone
--
-- Statements that reference source_channels are wrapped in DO blocks with
-- EXECUTE so the SQL is only parsed at runtime, after the existence check.

-- ---------- 1. Ensure modern columns on events ----------

alter table public.events add column if not exists price_man integer;
alter table public.events add column if not exists price_woman integer;
alter table public.events add column if not exists price_common integer;
alter table public.events add column if not exists price_min integer;
alter table public.events add column if not exists price_max integer;
alter table public.events add column if not exists age_min integer;
alter table public.events add column if not exists age_max integer;
alter table public.events add column if not exists age_man_min integer;
alter table public.events add column if not exists age_man_max integer;
alter table public.events add column if not exists age_woman_min integer;
alter table public.events add column if not exists age_woman_max integer;
alter table public.events add column if not exists gender_price_notes text;
alter table public.events add column if not exists approval_status public.source_approval_status not null default 'candidate';
alter table public.events add column if not exists approved_at timestamptz;

-- ---------- 2. Backfill approval_status from source_channels (only if both still exist) ----------

do $$
begin
  if exists (
    select 1
    from information_schema.columns
    where table_schema = 'public'
      and table_name = 'events'
      and column_name = 'source_channel_id'
  )
  and exists (
    select 1
    from information_schema.tables
    where table_schema = 'public'
      and table_name = 'source_channels'
  ) then
    execute $sql$
      update public.events e
      set
        approval_status = coalesce(sc.approval_status, e.approval_status),
        approved_at = case
          when sc.approval_status = 'approved' and e.approved_at is null then now()
          else e.approved_at
        end
      from public.source_channels sc
      where e.source_channel_id = sc.id
    $sql$;
  end if;
end
$$;

-- ---------- 3. Add events_approved_at_check constraint (only if missing) ----------

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'events_approved_at_check'
      and conrelid = 'public.events'::regclass
  ) then
    alter table public.events
      add constraint events_approved_at_check check (
        (approval_status = 'approved' and approved_at is not null)
        or (approval_status <> 'approved')
      );
  end if;
end
$$;

-- ---------- 4. Drop legacy view + RLS policy on events ----------

drop view if exists public.public_events;
drop policy if exists "public can read approved active complete events" on public.events;

-- ---------- 5. Drop legacy policies on source_channels (only if table exists) ----------

do $$
begin
  if exists (
    select 1 from information_schema.tables
    where table_schema = 'public' and table_name = 'source_channels'
  ) then
    execute 'drop policy if exists "approved source channels are publicly readable" on public.source_channels';
    execute 'drop policy if exists "admins can read all source channels" on public.source_channels';
    execute 'drop policy if exists "admins can mutate source channels" on public.source_channels';
  end if;

  if exists (
    select 1 from information_schema.tables
    where table_schema = 'public' and table_name = 'source_channel_check_logs'
  ) then
    execute 'drop policy if exists "admins can read source channel check logs" on public.source_channel_check_logs';
    execute 'drop policy if exists "admins can insert source channel check logs" on public.source_channel_check_logs';
  end if;
end
$$;

-- ---------- 6. Drop legacy index, source_channel_id columns, dependent tables ----------

drop index if exists public.events_public_listing_idx;

alter table public.event_check_logs drop column if exists source_channel_id;
alter table public.events drop column if exists source_channel_id;

drop table if exists public.source_channel_check_logs;
drop table if exists public.source_channels;

-- ---------- 7. Recreate the public RLS policy & view on events.approval_status ----------

create policy "public can read approved active complete events"
on public.events for select
to anon, authenticated
using (
  is_active
  and approval_status = 'approved'
  and public.event_has_required_fields(events)
  and coalesce(date >= current_date, true)
);

create view public.public_events as
select e.*
from public.events e
where e.is_active
  and e.approval_status = 'approved'
  and public.event_has_required_fields(e)
  and coalesce(e.date >= current_date, true);

-- ---------- 8. Recreate indexes ----------

create index if not exists events_public_listing_idx on public.events(is_active, approval_status, date);
create index if not exists events_approval_status_idx on public.events(approval_status);

-- ---------- 9. Force PostgREST to reload its schema cache ----------

notify pgrst, 'reload schema';
