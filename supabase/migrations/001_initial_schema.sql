-- rosomia MVP schema
-- Public readers can browse approved, active, complete events without login.
-- Admin/operator mutations should run through protected server-side routes or future Supabase auth roles.

create extension if not exists "pgcrypto";

create type public.source_approval_status as enum ('candidate', 'approved', 'paused', 'rejected');
create type public.freshness_status as enum ('fresh', 'needs_review', 'stale', 'incomplete');
create type public.user_role as enum ('authenticated_user', 'admin_operator');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role public.user_role not null default 'authenticated_user',
  display_name text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.source_channels (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  platform text not null,
  url text not null,
  approval_status public.source_approval_status not null default 'candidate',
  approved_at timestamptz,
  last_checked_at timestamptz,
  next_check_at timestamptz,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint source_channels_approved_at_check check (
    (approval_status = 'approved' and approved_at is not null)
    or (approval_status <> 'approved')
  )
);

create table public.organizers (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  canonical_url text,
  contact_url text,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.events (
  id uuid primary key default gen_random_uuid(),
  organizer_id uuid references public.organizers(id) on delete set null,
  source_channel_id uuid not null references public.source_channels(id) on delete restrict,
  title text not null,
  date date,
  region text,
  application_url text,
  source_url text,
  price_text text,
  price_man integer,
  price_woman integer,
  price_common integer,
  price_min integer,
  price_max integer,
  age_range_text text,
  age_min integer,
  age_max integer,
  age_man_min integer,
  age_man_max integer,
  age_woman_min integer,
  age_woman_max integer,
  capacity integer,
  concept text,
  gender_price_notes text,
  freshness_status public.freshness_status not null default 'incomplete',
  last_checked_at timestamptz,
  next_check_at timestamptz,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint events_price_range_check check (
    price_min is null or price_max is null or price_min <= price_max
  ),
  constraint events_age_range_check check (
    age_min is null or age_max is null or age_min <= age_max
  )
);

create table public.event_check_logs (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  source_channel_id uuid not null references public.source_channels(id) on delete restrict,
  checked_at timestamptz not null default now(),
  result public.freshness_status not null,
  notes text,
  checked_by text,
  created_at timestamptz not null default now()
);

create table public.source_channel_check_logs (
  id uuid primary key default gen_random_uuid(),
  source_channel_id uuid not null references public.source_channels(id) on delete cascade,
  checked_at timestamptz not null default now(),
  result public.freshness_status not null,
  notes text,
  checked_by text,
  created_at timestamptz not null default now()
);

create index source_channels_status_idx on public.source_channels(approval_status);
create index events_public_listing_idx on public.events(is_active, date, source_channel_id);
create index events_freshness_idx on public.events(freshness_status, next_check_at);
create index event_check_logs_event_checked_idx on public.event_check_logs(event_id, checked_at desc);
create index source_channel_check_logs_source_checked_idx on public.source_channel_check_logs(source_channel_id, checked_at desc);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger set_profiles_updated_at
before update on public.profiles
for each row execute function public.set_updated_at();

create trigger set_source_channels_updated_at
before update on public.source_channels
for each row execute function public.set_updated_at();

create trigger set_organizers_updated_at
before update on public.organizers
for each row execute function public.set_updated_at();

create trigger set_events_updated_at
before update on public.events
for each row execute function public.set_updated_at();

create or replace function public.event_has_required_fields(event public.events)
returns boolean
language sql
stable
as $$
  select event.date is not null
    and nullif(btrim(event.region), '') is not null
    and nullif(btrim(event.application_url), '') is not null
    and (
      nullif(btrim(event.price_text), '') is not null
      or event.price_common is not null
      or event.price_man is not null
      or event.price_woman is not null
    )
    and (
      nullif(btrim(event.age_range_text), '') is not null
      or (event.age_min is not null and event.age_max is not null)
      or event.age_man_min is not null
      or event.age_man_max is not null
      or event.age_woman_min is not null
      or event.age_woman_max is not null
    );
$$;

create or replace function public.is_admin_operator()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and role = 'admin_operator'
  );
$$;

alter table public.profiles enable row level security;
alter table public.source_channels enable row level security;
alter table public.organizers enable row level security;
alter table public.events enable row level security;
alter table public.event_check_logs enable row level security;
alter table public.source_channel_check_logs enable row level security;

create policy "profiles self read"
on public.profiles for select
to authenticated
using (id = auth.uid() or public.is_admin_operator());

create policy "approved source channels are publicly readable"
on public.source_channels for select
to anon, authenticated
using (approval_status = 'approved');

create policy "admins can read all source channels"
on public.source_channels for select
to authenticated
using (public.is_admin_operator());

create policy "admins can mutate source channels"
on public.source_channels for all
to authenticated
using (public.is_admin_operator())
with check (public.is_admin_operator());

create policy "organizers are publicly readable"
on public.organizers for select
to anon, authenticated
using (true);

create policy "admins can mutate organizers"
on public.organizers for all
to authenticated
using (public.is_admin_operator())
with check (public.is_admin_operator());

create policy "public can read approved active complete events"
on public.events for select
to anon, authenticated
using (
  is_active
  and public.event_has_required_fields(events)
  and coalesce(date >= current_date, true)
  and exists (
    select 1
    from public.source_channels sc
    where sc.id = events.source_channel_id
      and sc.approval_status = 'approved'
  )
);

create policy "admins can mutate events"
on public.events for all
to authenticated
using (public.is_admin_operator())
with check (public.is_admin_operator());

create policy "admins can read check logs"
on public.event_check_logs for select
to authenticated
using (public.is_admin_operator());

create policy "admins can insert check logs"
on public.event_check_logs for insert
to authenticated
with check (public.is_admin_operator());

create policy "admins can read source channel check logs"
on public.source_channel_check_logs for select
to authenticated
using (public.is_admin_operator());

create policy "admins can insert source channel check logs"
on public.source_channel_check_logs for insert
to authenticated
with check (public.is_admin_operator());

create view public.public_events as
select
  e.*
from public.events e
join public.source_channels sc on sc.id = e.source_channel_id
where e.is_active
  and public.event_has_required_fields(e)
  and coalesce(e.date >= current_date, true)
  and sc.approval_status = 'approved';
