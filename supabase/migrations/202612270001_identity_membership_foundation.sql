-- NOVARA initial identity and membership schema
-- Proposed PostgreSQL migration. Synthetic/development use only.
-- RLS is enabled with NO client policies: anon/authenticated access is denied
-- until separately reviewed policy migrations are added.
-- No passwords, tokens or authentication secrets are stored here.

begin;

create table if not exists public.novara_identities (
  id uuid primary key default gen_random_uuid(),
  provider text not null check (length(trim(provider)) between 1 and 80),
  provider_subject text not null check (length(trim(provider_subject)) between 1 and 200),
  email text,
  email_verified_at timestamptz,
  status text not null default 'active'
    check (status in ('active', 'disabled', 'pending_deletion')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (provider, provider_subject)
);

create table if not exists public.novara_profiles (
  identity_id uuid primary key references public.novara_identities(id) on delete restrict,
  display_name text not null check (length(trim(display_name)) between 1 and 120),
  preferred_language text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.novara_platform_tenants (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) between 1 and 160),
  status text not null default 'pilot'
    check (status in ('pilot', 'active', 'suspended', 'closed')),
  created_at timestamptz not null default now()
);

create table if not exists public.novara_governance_units (
  id uuid primary key default gen_random_uuid(),
  platform_tenant_id uuid not null
    references public.novara_platform_tenants(id) on delete restrict,
  parent_id uuid,
  name text not null check (length(trim(name)) between 1 and 160),
  unit_type text not null check (length(trim(unit_type)) between 1 and 60),
  created_at timestamptz not null default now(),
  unique (id, platform_tenant_id),
  foreign key (parent_id, platform_tenant_id)
    references public.novara_governance_units(id, platform_tenant_id)
    on delete restrict
);

create table if not exists public.novara_congregations (
  id uuid primary key default gen_random_uuid(),
  platform_tenant_id uuid not null
    references public.novara_platform_tenants(id) on delete restrict,
  governance_unit_id uuid,
  name text not null check (length(trim(name)) between 1 and 160),
  status text not null default 'pilot'
    check (status in ('pilot', 'active', 'suspended', 'closed')),
  created_at timestamptz not null default now(),
  unique (id, platform_tenant_id),
  foreign key (governance_unit_id, platform_tenant_id)
    references public.novara_governance_units(id, platform_tenant_id)
    on delete restrict
);

create table if not exists public.novara_memberships (
  id uuid primary key default gen_random_uuid(),
  identity_id uuid not null
    references public.novara_identities(id) on delete restrict,
  congregation_id uuid not null
    references public.novara_congregations(id) on delete restrict,
  status text not null default 'pending'
    check (status in ('pending', 'active', 'suspended', 'revoked')),
  verified_by_identity_id uuid
    references public.novara_identities(id) on delete restrict,
  verified_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, congregation_id),
  unique (identity_id, congregation_id),
  check (
    (status = 'active' and verified_by_identity_id is not null and verified_at is not null)
    or status <> 'active'
  )
);

create table if not exists public.novara_roles (
  id uuid primary key default gen_random_uuid(),
  congregation_id uuid not null
    references public.novara_congregations(id) on delete restrict,
  role_key text not null check (role_key ~ '^[a-z][a-z0-9_]{1,59}$'),
  display_name text not null check (length(trim(display_name)) between 1 and 100),
  description text,
  is_system_role boolean not null default false,
  created_at timestamptz not null default now(),
  unique (id, congregation_id),
  unique (congregation_id, role_key)
);

create table if not exists public.novara_permissions (
  permission_key text primary key
    check (permission_key ~ '^[a-z][a-z0-9]*([.][a-z][a-z0-9_]*){1,3}$'),
  description text not null
);

create table if not exists public.novara_role_permissions (
  congregation_id uuid not null,
  role_id uuid not null,
  permission_key text not null
    references public.novara_permissions(permission_key) on delete restrict,
  created_at timestamptz not null default now(),
  primary key (role_id, permission_key),
  foreign key (role_id, congregation_id)
    references public.novara_roles(id, congregation_id) on delete cascade
);

create table if not exists public.novara_membership_roles (
  congregation_id uuid not null,
  membership_id uuid not null,
  role_id uuid not null,
  assigned_by_identity_id uuid
    references public.novara_identities(id) on delete restrict,
  created_at timestamptz not null default now(),
  primary key (membership_id, role_id),
  foreign key (membership_id, congregation_id)
    references public.novara_memberships(id, congregation_id) on delete cascade,
  foreign key (role_id, congregation_id)
    references public.novara_roles(id, congregation_id) on delete cascade
);

create table if not exists public.novara_audit_events (
  id uuid primary key default gen_random_uuid(),
  platform_tenant_id uuid
    references public.novara_platform_tenants(id) on delete restrict,
  congregation_id uuid,
  actor_identity_id uuid
    references public.novara_identities(id) on delete restrict,
  action text not null check (length(trim(action)) between 1 and 120),
  target_type text not null check (length(trim(target_type)) between 1 and 80),
  target_id text,
  outcome text not null check (outcome in ('success', 'denied', 'failure')),
  occurred_at timestamptz not null default now(),
  metadata jsonb not null default '{}'::jsonb
    check (jsonb_typeof(metadata) = 'object'),
  foreign key (congregation_id, platform_tenant_id)
    references public.novara_congregations(id, platform_tenant_id)
    on delete restrict
);

create index if not exists novara_memberships_identity_status_idx
  on public.novara_memberships(identity_id, status);
create index if not exists novara_memberships_congregation_status_idx
  on public.novara_memberships(congregation_id, status);
create index if not exists novara_membership_roles_congregation_idx
  on public.novara_membership_roles(congregation_id, membership_id);
create index if not exists novara_audit_events_scope_time_idx
  on public.novara_audit_events(platform_tenant_id, congregation_id, occurred_at desc);

alter table public.novara_identities enable row level security;
alter table public.novara_profiles enable row level security;
alter table public.novara_platform_tenants enable row level security;
alter table public.novara_governance_units enable row level security;
alter table public.novara_congregations enable row level security;
alter table public.novara_memberships enable row level security;
alter table public.novara_roles enable row level security;
alter table public.novara_permissions enable row level security;
alter table public.novara_role_permissions enable row level security;
alter table public.novara_membership_roles enable row level security;
alter table public.novara_audit_events enable row level security;

commit;
