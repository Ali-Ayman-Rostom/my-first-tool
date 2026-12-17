create table if not exists public.registrations (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  student_name text not null,
  student_email text not null,
  created_at timestamptz not null default now(),
  constraint registrations_event_email_unique unique (event_id, student_email)
);

create index if not exists registrations_event_id_idx
  on public.registrations (event_id);

create or replace function public.enforce_event_registration_rules()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_capacity integer;
  v_date_time timestamptz;
  v_registered_count integer;
begin
  -- Lock the event row to serialize concurrent registrations for the same event.
  select capacity, date_time
    into v_capacity, v_date_time
  from public.events
  where id = new.event_id
  for update;

  if not found then
    raise exception 'Event not found' using errcode = 'P0002';
  end if;

  if v_date_time <= now() then
    raise exception 'Event has already ended'
      using errcode = 'P0001', hint = 'EVENT_ENDED';
  end if;

  select count(*)
    into v_registered_count
  from public.registrations
  where event_id = new.event_id;

  if v_registered_count >= v_capacity then
    raise exception 'Event is full'
      using errcode = 'P0001', hint = 'EVENT_FULL';
  end if;

  return new;
end;
$$;

drop trigger if exists trg_enforce_event_registration_rules on public.registrations;

create trigger trg_enforce_event_registration_rules
before insert on public.registrations
for each row
execute function public.enforce_event_registration_rules();

-- Slice 2 runs without Auth/RLS (deferred to Session 3).
-- Grant the anon/authenticated API roles access to read counts and insert registrations.
alter table public.registrations disable row level security;
grant usage on schema public to anon, authenticated;
grant select, insert on table public.registrations to anon, authenticated;
