
-- Prewise RequestFlow Database Schema
-- Run once in Supabase SQL Editor.

-- 1. Extensions and enums

create extension if not exists pgcrypto;

do $$
begin
  create type public.app_role as enum ('Creator', 'Reviewer');
exception
  when duplicate_object then null;
end $$;

do $$
begin
  create type public.request_status as enum (
    'Draft',
    'Submitted',
    'Approved',
    'Rejected',
    'Cancelled'
  );
exception
  when duplicate_object then null;
end $$;


-- 2. Profiles table

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  role public.app_role not null default 'Creator',
  created_at timestamptz not null default now()
);


-- 3. Requests table

create table if not exists public.requests (
  id uuid primary key default gen_random_uuid(),
  title varchar(120) not null
    check (char_length(trim(title)) >= 3),
  description text not null
    check (char_length(trim(description)) >= 10),
  status public.request_status not null default 'Draft',
  created_by uuid not null references public.profiles(id),
  reviewer_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);


-- 4. Indexes

create index if not exists requests_created_by_idx
  on public.requests(created_by);

create index if not exists requests_status_idx
  on public.requests(status);


-- 5. Automatically create profiles for new users

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, role)
  values (
    new.id,
    coalesce(new.email, ''),
    'Creator'
  )
  on conflict (id)
  do update set email = excluded.email;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;

create trigger on_auth_user_created
after insert on auth.users
for each row
execute function public.handle_new_user();


-- 6. Atomic request status transition function

drop function if exists public.transition_request(
  uuid, text, uuid, text, text
);

drop function if exists public.transition_request(
  uuid, text, uuid, text
);

create or replace function public.transition_request(
  p_request_id uuid,
  p_action text,
  p_actor_id uuid,
  p_reviewer_note text default null
)
returns public.requests
language plpgsql
security definer
set search_path = public
as $$
declare
  current_request public.requests%rowtype;
  target_status public.request_status;
  actor_role public.app_role;

begin
  -- Verify actor role from the database.
  select role
  into actor_role
  from public.profiles
  where id = p_actor_id;

  if not found then
    raise exception 'FORBIDDEN';
  end if;

  -- Lock the request to prevent concurrent invalid transitions.
  select *
  into current_request
  from public.requests
  where id = p_request_id
  for update;

  if not found then
    raise exception 'NOT_FOUND';
  end if;

  -- Creators can only operate on their own requests.
  if actor_role = 'Creator'
     and current_request.created_by <> p_actor_id then
    raise exception 'FORBIDDEN';
  end if;

  -- Submit
  if p_action = 'submit' then

    if actor_role <> 'Creator' then
      raise exception 'FORBIDDEN';
    end if;

    if current_request.status <> 'Draft' then
      raise exception 'INVALID_TRANSITION';
    end if;

    target_status := 'Submitted';

  -- Approve or reject
  elsif p_action in ('approve', 'reject') then

    if actor_role <> 'Reviewer' then
      raise exception 'FORBIDDEN';
    end if;

    if current_request.status <> 'Submitted' then
      raise exception 'INVALID_TRANSITION';
    end if;

    if p_action = 'approve' then
      target_status := 'Approved';
    else
      target_status := 'Rejected';
    end if;

  -- Cancel
  elsif p_action = 'cancel' then

    if actor_role <> 'Creator' then
      raise exception 'FORBIDDEN';
    end if;

    if current_request.created_by <> p_actor_id then
      raise exception 'FORBIDDEN';
    end if;

    if current_request.status not in ('Draft', 'Submitted') then
      raise exception 'INVALID_TRANSITION';
    end if;

    target_status := 'Cancelled';

  else
    raise exception 'INVALID_TRANSITION';
  end if;

  -- Save the transition.
  update public.requests
  set
    status = target_status,
    reviewer_note = case
      when p_reviewer_note is null then reviewer_note
      else p_reviewer_note
    end,
    updated_at = now()
  where id = p_request_id
  returning * into current_request;

  return current_request;
end;
$$;


-- 7. Restrict transition function execution

revoke all on function public.transition_request(
  uuid, text, uuid, text
) from public, anon, authenticated;

grant execute on function public.transition_request(
  uuid, text, uuid, text
) to service_role;


-- 8. Enable Row Level Security

alter table public.profiles enable row level security;
alter table public.requests enable row level security;


-- 9. Profiles read policy

drop policy if exists "Users read own profile"
on public.profiles;

create policy "Users read own profile"
on public.profiles
for select
to authenticated
using (auth.uid() = id);


-- 10. Requests read policy

drop policy if exists "Users read own requests;reviewers read all"
on public.requests;

create policy "Users read own requests; reviewers read all"
on public.requests
for select
to authenticated
using (
  created_by = auth.uid()
  or exists (
    select 1
    from public.profiles p
    where p.id = auth.uid()
      and p.role = 'Reviewer'
  )
);

-- API writes use the server-only service role
-- after validating the authenticated user's profile role.
