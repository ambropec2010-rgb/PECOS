-- ULTRON Control · funzioni cloud (eseguire dopo schema.sql, nel SQL Editor)
-- Si può rieseguire: usa create or replace.
--
-- 1) Funzioni per l'agente PC: usano un token dispositivo (in devices c'è solo l'hash SHA-256).
--    Nessuna password, nessuna chiave segreta nel PC.
-- 2) Funzione tick(): cron ogni 15 minuti (pg_cron). Non richiede Edge Function.

-- Dispositivo dal token. Uso interno: non va esposta via API.
create or replace function public._device(p_token text)
returns public.devices language sql security definer set search_path = public as $$
  select * from public.devices
   where token_hash = encode(sha256(convert_to(coalesce(p_token, ''), 'UTF8')), 'hex')
     and revoked_at is null
   limit 1;
$$;
revoke all on function public._device(text) from public, anon, authenticated;

-- Battito del PC: aggiorna last_seen_at.
create or replace function public.device_heartbeat(p_token text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_dev public.devices;
begin
  select * into v_dev from public._device(p_token);
  if v_dev.id is null then return jsonb_build_object('ok', false, 'error', 'bad_token'); end if;
  update public.devices set last_seen_at = now() where id = v_dev.id;
  return jsonb_build_object('ok', true, 'server_time', now());
end;
$$;

-- Prende un solo lavoro approvato per il PC, in modo atomico.
create or replace function public.device_claim(p_token text)
returns setof public.jobs language plpgsql security definer set search_path = public as $$
declare v_dev public.devices;
begin
  select * into v_dev from public._device(p_token);
  if v_dev.id is null then return; end if;
  update public.devices set last_seen_at = now() where id = v_dev.id;
  return query
  update public.jobs
     set status = 'running', claimed_by = v_dev.id, claimed_at = now(), started_at = now(), attempts = attempts + 1
   where id = (
     select j.id from public.jobs j
      where j.user_id = v_dev.user_id
        and j.status = 'approved' and j.needs_pc
        and (j.claimed_by is null or j.claimed_at < now() - interval '10 minutes')
      order by j.created_at
      limit 1
      for update skip locked
   )
  returning *;
end;
$$;

-- Chiude un lavoro preso dal PC e lo annota nel registro azioni.
create or replace function public.device_complete(p_token text, p_job uuid, p_ok boolean, p_result jsonb default null, p_error text default null)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_dev public.devices; v_kind text; v_user uuid;
begin
  select * into v_dev from public._device(p_token);
  if v_dev.id is null then return jsonb_build_object('ok', false, 'error', 'bad_token'); end if;

  update public.jobs
     set status = case when p_ok then 'done' else 'failed' end,
         finished_at = now(),
         result = p_result,
         error = case when p_ok then null else coalesce(p_error, 'errore sul PC') end
   where id = p_job and claimed_by = v_dev.id and status = 'running'
  returning kind, user_id into v_kind, v_user;

  if v_user is null then return jsonb_build_object('ok', false, 'error', 'job_not_found'); end if;

  insert into public.action_log(user_id, device_id, action, job_id, ok, detail)
  values (v_user, v_dev.id, v_kind, p_job, p_ok, p_result);

  return jsonb_build_object('ok', true);
end;
$$;

-- Tick periodico: scade le approvazioni, completa i lavori senza PC,
-- crea la pagina del mattino alle 08:00 di Roma (finestra 08:00-08:14) e il report settimanale la domenica.
create or replace function public.tick()
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_expired int := 0;
  v_no_pc int := 0;
  v_morning int := 0;
  v_weekly int := 0;
  v_rome timestamp := (now() at time zone 'Europe/Rome');
begin
  -- 1. Senza risposta entro la scadenza = no: l'approvazione scade e il lavoro si annulla.
  with e as (
    update public.approvals set status = 'expired', decided_at = now()
     where status = 'pending' and expires_at < now()
     returning job_id
  )
  update public.jobs j set status = 'cancelled', finished_at = now(), error = 'approval_expired'
    from e where j.id = e.job_id and j.status in ('waiting_approval', 'queued', 'approved');
  get diagnostics v_expired = row_count;

  -- 2. Lavori "salva data e ora": non richiedono il PC.
  update public.jobs
     set status = 'done', finished_at = now(),
         result = jsonb_build_object('saved_at', now(), 'saved_by', 'supabase')
   where kind = 'save_datetime' and needs_pc = false and status in ('queued', 'approved');
  get diagnostics v_no_pc = row_count;

  -- 3. Pagina del mattino alle 08:00 di Roma.
  if v_rome::time >= time '08:00' and v_rome::time < time '08:15' then
    insert into public.morning_pages(user_id, day, data)
    select u.id, v_rome::date, jsonb_build_object(
      'generated_at', now(),
      'done_24h', (select count(*) from public.jobs j where j.user_id = u.id and j.status = 'done' and j.finished_at > now() - interval '24 hours'),
      'waiting_approval', (select count(*) from public.approvals a where a.user_id = u.id and a.status = 'pending'))
      from auth.users u
    on conflict (user_id, day) do nothing;
    get diagnostics v_morning = row_count;

    -- 4. Report settimanale la domenica alle 08:00 di Roma.
    if extract(dow from v_rome) = 0 then
      insert into public.reports(user_id, kind, day, data)
      select u.id, 'weekly', v_rome::date, jsonb_build_object(
        'generated_at', now(),
        'done_7d', (select count(*) from public.jobs j where j.user_id = u.id and j.status = 'done' and j.finished_at > now() - interval '7 days'))
        from auth.users u
      on conflict (user_id, kind, day) do nothing;
      get diagnostics v_weekly = row_count;
    end if;
  end if;

  return jsonb_build_object('ok', true, 'at', now(), 'expired', v_expired, 'done_without_pc', v_no_pc, 'morning', v_morning, 'weekly', v_weekly);
end;
$$;

-- L'agente PC usa solo queste funzioni (chiave pubblicabile).
grant execute on function public.device_heartbeat(text) to anon, authenticated;
grant execute on function public.device_claim(text) to anon, authenticated;
grant execute on function public.device_complete(text, uuid, boolean, jsonb, text) to anon, authenticated;

-- Cron ogni 15 minuti. pg_cron va prima attivato: Dashboard -> Integrations -> Cron (oppure Database -> Extensions -> pg_cron).
do $do$
begin
  if exists (select 1 from pg_namespace where nspname = 'cron') then
    perform cron.schedule('ultron-tick', '*/15 * * * *', 'select public.tick();');
    raise notice 'Cron ultron-tick programmato (ogni 15 minuti).';
  else
    raise notice 'pg_cron non attivo: attiva Integrations -> Cron e poi esegui di nuovo questo blocco.';
  end if;
end $do$;
