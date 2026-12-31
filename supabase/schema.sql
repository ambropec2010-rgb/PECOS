-- ULTRON Control · schema Supabase (Postgres)
-- Da eseguire nel SQL Editor del progetto Supabase Free (una volta).
-- Tutte le tabelle hanno RLS: ogni riga appartiene a un solo utente (auth.uid()).
-- L'agente PC usa un token dispositivo + Edge Function, mai la chiave segreta nel codice.

-- ---------- Dispositivi ----------
create table if not exists public.devices (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  kind text not null check (kind in ('pc','phone')),
  token_hash text not null unique,
  revoked_at timestamptz,
  last_seen_at timestamptz,
  created_at timestamptz not null default now()
);

-- ---------- Azioni consentite (whitelist: nessun comando shell libero) ----------
create table if not exists public.allowed_actions (
  name text primary key,
  description text not null,
  risk text not null check (risk in ('low','medium','high')),
  requires_approval boolean not null default false
);
insert into public.allowed_actions(name, description, risk, requires_approval) values
  ('save_datetime', 'Salva data e ora del lavoro nel database', 'low', false),
  ('report_activity', 'Invia il riepilogo attivita giornaliero', 'low', false),
  ('morning_page', 'Genera la pagina del mattino', 'low', false),
  ('file_search', 'Cerca file sul PC (solo lettura)', 'low', false),
  ('file_organize', 'Sposta o rinomina file (solo nel Cestino)', 'high', true)
on conflict (name) do nothing;

-- ---------- Coda lavori ----------
create table if not exists public.jobs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  kind text not null,
  payload jsonb not null default '{}',
  status text not null default 'queued'
    check (status in ('queued','waiting_approval','approved','running','done','failed','cancelled')),
  needs_pc boolean not null default true,
  requires_approval boolean not null default false,
  idempotency_key text unique,
  attempts int not null default 0,
  claimed_by uuid references public.devices(id),
  claimed_at timestamptz,
  started_at timestamptz,
  finished_at timestamptz,
  result jsonb,
  error text,
  created_at timestamptz not null default now()
);

-- ---------- Approvazioni (senza risposta = no) ----------
create table if not exists public.approvals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  job_id uuid not null references public.jobs(id) on delete cascade,
  action text not null,
  summary text not null,
  status text not null default 'pending' check (status in ('pending','approved','denied','expired')),
  expires_at timestamptz not null default (now() + interval '24 hours'),
  decided_at timestamptz,
  created_at timestamptz not null default now()
);

-- ---------- Report ----------
create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  kind text not null check (kind in ('daily','weekly')),
  day date not null,
  data jsonb not null,
  created_at timestamptz not null default now(),
  unique (user_id, kind, day)
);

-- ---------- Registro azioni ----------
create table if not exists public.action_log (
  id bigserial primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  device_id uuid references public.devices(id),
  action text not null,
  job_id uuid references public.jobs(id),
  ok boolean not null,
  detail jsonb,
  created_at timestamptz not null default now()
);

-- ---------- Pagine del mattino (specchio cloud) ----------
create table if not exists public.morning_pages (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  day date not null,
  data jsonb not null,
  created_at timestamptz not null default now(),
  unique (user_id, day)
);

-- ---------- RLS ----------
alter table public.devices enable row level security;
alter table public.jobs enable row level security;
alter table public.approvals enable row level security;
alter table public.reports enable row level security;
alter table public.action_log enable row level security;
alter table public.morning_pages enable row level security;
alter table public.allowed_actions enable row level security;

drop policy if exists "own devices" on public.devices;
create policy "own devices" on public.devices for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "own jobs read" on public.jobs;
create policy "own jobs read" on public.jobs for select using (auth.uid() = user_id);
drop policy if exists "own jobs insert" on public.jobs;
create policy "own jobs insert" on public.jobs for insert with check (auth.uid() = user_id);
drop policy if exists "own jobs update" on public.jobs;
create policy "own jobs update" on public.jobs for update using (auth.uid() = user_id);
drop policy if exists "own approvals" on public.approvals;
create policy "own approvals" on public.approvals for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "own reports" on public.reports;
create policy "own reports" on public.reports for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "own action_log read" on public.action_log;
create policy "own action_log read" on public.action_log for select using (auth.uid() = user_id);
drop policy if exists "own action_log insert" on public.action_log;
create policy "own action_log insert" on public.action_log for insert with check (auth.uid() = user_id);
drop policy if exists "own morning" on public.morning_pages;
create policy "own morning" on public.morning_pages for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "allowed_actions read" on public.allowed_actions;
create policy "allowed_actions read" on public.allowed_actions for select to authenticated using (true);

-- ---------- Coda atomica: un solo lavoro alla volta per PC, senza doppie esecuzioni ----------
create or replace function public.claim_next_job(p_device uuid)
returns setof public.jobs language sql security definer set search_path = public as $$
  update public.jobs
     set status = 'running', claimed_by = p_device, claimed_at = now(), started_at = now(), attempts = attempts + 1
   where id = (
     select j.id from public.jobs j
      where j.status = 'approved' and j.needs_pc
        and (j.claimed_by is null or j.claimed_at < now() - interval '10 minutes')
      order by j.created_at
      limit 1
      for update skip locked
   )
  returning *;
$$;

-- Lavoro "salva data e ora": non richiede il PC, si completa con il PC spento.
create or replace function public.run_save_datetime(p_job uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_user uuid;
begin
  select user_id into v_user from public.jobs where id = p_job;
  update public.jobs
     set status = 'done', finished_at = now(),
         result = jsonb_build_object('saved_at', now(), 'saved_by', 'supabase')
   where id = p_job and user_id = v_user;
  return jsonb_build_object('ok', true, 'job', p_job, 'saved_at', now());
end;
$$;

-- ---------- Cron (Supabase Cron, UTC) ----------
-- Eseguire dopo aver attivato Integrations -> Cron e creato la Edge Function "tick".
-- Le 08:00 Europe/Rome sono decise dentro "tick" (UTC+1 inverno, UTC+2 estate).
-- select cron.schedule('ultron-tick', '*/15 * * * *', $$
--   select net.http_post(
--     url := 'https://<progetto>.supabase.co/functions/v1/tick',
--     headers := jsonb_build_object('Authorization', 'Bearer ' || current_setting('app.service_key')),
--     body := '{}'::jsonb
--   );
-- $$);
