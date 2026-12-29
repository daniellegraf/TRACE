-- Additive, service-only account deletion queue. Review against staging and
-- apply before enabling TRACE_ACCOUNT_DELETION_ENABLED. No existing records
-- or proof registry rows are altered or deleted by this migration.
begin;
create table if not exists public.trace_account_deletion_requests (
  user_id uuid primary key,
  request_id uuid not null unique,
  requested_at timestamptz not null default now(),
  status text not null default 'pending' check (status in ('pending','completed')),
  completed_at timestamptz,
  check ((status='completed') = (completed_at is not null))
);
alter table public.trace_account_deletion_requests enable row level security;
revoke all on public.trace_account_deletion_requests from public, anon, authenticated;
grant select,insert,update on public.trace_account_deletion_requests to service_role;
commit;
