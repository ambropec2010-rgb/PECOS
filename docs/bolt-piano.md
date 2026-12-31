# Piano Bolt / Supabase per il pannello ULTRON

Stato: proposta. Nessun codice di Ultron è stato toccato per questa parte.

## 1. Scelta del servizio (tutto gratis)

Ho verificato le offerte gratuite attuali:

- **Bolt Cloud** (Bolt.new, piano Free): database illimitati come numero, server functions (edge), secret, autenticazione, hosting su `*.bolt.host`, 10 GB di banda e 333.333 richieste al mese. **Non** documenta un modo per eseguire funzioni a orario (cron). Il piano Free pubblica i siti come pubblici e mostra il badge Bolt.
- **Supabase** (piano Free): database Postgres 500 MB, 5 GB di egress, 50.000 utenti al mese, 1 GB di storage, RLS (Row Level Security), Edge Functions e **Supabase Cron** (`pg_cron` + `pg_net`) per eseguire SQL, funzioni o Edge Function a orario, fino a ogni secondo. Limiti: i progetti Free vanno in pausa dopo 1 settimana di inattività; niente timeout per singolo progetto; funzioni max 150 s sul piano Free.

Secondo il megaprompt: "Se Bolt Database non supporta la programmazione, usa un mio progetto Supabase con Cron." Quindi:

- **Pannello web, database, accesso, coda, approvazioni, report** → **Supabase** (Postgres + RLS + Auth + Edge Functions + Supabase Cron).
- **Bolt** resta un'opzione solo per pubblicare il pannello (hosting), ma richiederebbe chiavi anonime di Supabase nel front-end e il piano Free rende il sito pubblico. Meglio usare Supabase anche per l'hosting del pannello (Supabase Storage/Edge Function o un hosting statico gratuito).
- Se non vuoi Supabase: **mi fermo**, come chiede il megaprompt. Dimmi tu.

Rischi da verificare con il test "salva data e ora":
1. La pausa dei progetti Free dopo 1 settimana di inattività. Il cron di per sé scrive nel database, quindi conta come attività, ma va verificato sul campo.
2. L'ora dei cron di Supabase è in **UTC** (niente fuso per singolo job). Le 08:00 Europe/Rome sono `0 6 * * *` UTC in estate e `0 7 * * *` UTC in inverno. Il piano usa un cron ogni 15 minuti e decide lui se sono le 08:00 di Roma, così l'ora legale non rompe nulla.

## 2. Schema dati (Postgres)

Tutte le tabelle hanno RLS attivo. Solo l'utente autenticato (`auth.uid()`) vede i propri dati. L'agente PC usa un token dispositivo revocabile (tabella `devices`), non la chiave segreta nel codice.

```sql
-- Dispositivi (PC e telefono) autorizzati
create table devices (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  kind text not null check (kind in ('pc','phone')),
  token_hash text not null unique,
  revoked_at timestamptz,
  last_seen_at timestamptz,
  created_at timestamptz not null default now()
);

-- Coda dei lavori (uno per richiesta; mai eseguito due volte)
create table jobs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  kind text not null,                       -- es. 'save_datetime', 'file_search'
  payload jsonb not null default '{}',
  status text not null default 'queued'
    check (status in ('queued','waiting_approval','approved','running','done','failed','cancelled')),
  needs_pc boolean not null default true,
  requires_approval boolean not null default false,
  idempotency_key text unique,              -- evita doppioni
  attempts int not null default 0,
  claimed_by uuid references devices(id),
  claimed_at timestamptz,
  started_at timestamptz,
  finished_at timestamptz,
  result jsonb,
  error text,
  created_at timestamptz not null default now()
);

-- Azioni consentite (whitelist lato server: l'agente non accetta comandi shell liberi)
create table allowed_actions (
  name text primary key,                    -- es. 'save_datetime'
  description text not null,
  risk text not null check (risk in ('low','medium','high')),
  requires_approval boolean not null default false
);

insert into allowed_actions(name, description, risk, requires_approval) values
  ('save_datetime', 'Salva data e ora del lavoro nel database', 'low', false),
  ('report_activity', 'Invia il riepilogo attività giornaliero', 'low', false),
  ('file_search', 'Cerca file sul PC (solo lettura)', 'low', false),
  ('file_organize', 'Sposta o rinomina file (solo nel Cestino)', 'high', true);

-- Approvazioni (nessuna risposta = no)
create table approvals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  job_id uuid not null references jobs(id) on delete cascade,
  action text not null,
  summary text not null,
  status text not null default 'pending' check (status in ('pending','approved','denied','expired')),
  expires_at timestamptz not null default (now() + interval '24 hours'),
  decided_at timestamptz,
  created_at timestamptz not null default now()
);

-- Report giornalieri e settimanali
create table reports (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  kind text not null check (kind in ('daily','weekly')),
  day date not null,
  data jsonb not null,                      -- {done, failed, views, subs, costs, revenue, missing:[...]}
  created_at timestamptz not null default now(),
  unique (user_id, kind, day)
);

-- Registro azioni (specchio cloud di quello locale)
create table action_log (
  id bigserial primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  device_id uuid references devices(id),
  action text not null,
  job_id uuid references jobs(id),
  ok boolean not null,
  detail jsonb,
  created_at timestamptz not null default now()
);

-- Indicatori "PC offline": ultimo contatto dell'agente
-- (basta devices.last_seen_at; il pannello mostra "PC offline" se più vecchio di 30 s)
```

### RLS (esempio, da ripetere su ogni tabella)

```sql
alter table jobs enable row level security;

create policy "own jobs read"  on jobs for select using (auth.uid() = user_id);
create policy "own jobs write" on jobs for insert with check (auth.uid() = user_id);
create policy "own jobs update" on jobs for update using (auth.uid() = user_id);

-- L'agente PC non usa l'utente direttamente: usa una Edge Function con token dispositivo.
-- La Edge Function verifica sha256(token) in devices (non revocato) e lavora con service role
-- solo dentro azioni della whitelist.
```

### Coda senza doppie esecuzioni

```sql
-- Una Edge Function "claim_job" prende UN lavoro in modo atomico:
create or replace function claim_next_job(p_device uuid)
returns setof jobs language sql security definer as $$
  update jobs
     set status = 'running', claimed_by = p_device, claimed_at = now(),
         started_at = now(), attempts = attempts + 1
   where id = (
     select j.id from jobs j
      where j.status = 'approved' and j.needs_pc
        and (j.claimed_by is null or j.claimed_at < now() - interval '10 minutes')
      order by j.created_at
      limit 1
      for update skip locked
   )
  returning *;
$$;
```

- Se l'agente cade, il lavoro torna disponibile dopo 10 minuti (claim scaduto).
- `idempotency_key` univoca impedisce di accodare due volte lo stesso lavoro.
- Lo stato `waiting_approval` → `approved` solo dopo un `approvals.status = 'approved'`. Alla scadenza diventa `denied`.
- Se il PC è offline: i lavori con `needs_pc = true` restano `approved`/`queued`; il pannello mostra "PC offline" da `devices.last_seen_at`.

### Cron ogni 15 minuti (Supabase Cron)

```sql
-- Registrato in Supabase Cron (UTC). Ogni 15 minuti:
select cron.schedule('ultron-tick', '*/15 * * * *', $$
  select net.http_post(
    url := 'https://<progetto>.supabase.co/functions/v1/tick',
    headers := jsonb_build_object('Authorization', 'Bearer ' || current_setting('app.service_key')),
    body := '{}'::jsonb
  );
$$);
```

La Edge Function `tick`:
1. scade le approvazioni oltre `expires_at`;
2. se a Roma sono le 08:00 (calcolo lato server con `Europe/Rome`), crea il report giornaliero e lo prepara per il pannello/notifica;
3. la domenica alle 08:00 crea anche il report settimanale;
4. inoltra eventuali azioni programmate.

## 3. Collegamento agente PC → Supabase (nessuna porta aperta)

- Il PC apre solo connessioni in uscita HTTPS verso `https://<progetto>.supabase.co`.
- Token per dispositivo: generato dal pannello, salvato solo come hash in `devices`; il PC tiene il token in `memory/cloud.json` (ignorato da Git) o in una variabile d'ambiente.
- Il PC fa polling ogni pochi secondi (o WebSocket) di `claim_next_job` e aggiorna `last_seen_at`.
- Il server NON invia comandi shell: l'agente esegue solo azioni della tabella `allowed_actions`, con i parametri controllati (niente stringhe di comando).
- Azioni `high` richiedono `approvals.status = 'approved'`; senza risposta l'azione non parte.
- Chiavi (service role, token) solo nei Secrets di Supabase, mai nel codice né in Git.
- `devices` revocabile: `revoked_at` valorizzato = token rifiutato subito.

## 4. Primo test: "salva data e ora"

Obiettivo: verificare che il lavoro parta anche a PC spento.

1. Il pannello crea un lavoro `kind = 'save_datetime'`, `needs_pc = false`, `payload = {}`.
2. Il cron ogni 15 minuti chiama `tick`, che esegue il lavoro lato server e scrive `result = { saved_at: now() }`, `status = 'done'`.
3. **Come verificarlo a PC spento**:
   - spegni il PC e chiudi ULTRON;
   - apri il pannello dal telefono;
   - crea un lavoro "salva data e ora" e attendi il tick successivo (max 15 minuti);
   - nel pannello il lavoro passa a "done" e mostra data e ora salvata;
   - controlla anche nella tabella `jobs` (Supabase Dashboard → Table Editor) che la riga abbia `finished_at` valorizzato;
   - controlla in `Cron → Jobs → History` che l'esecuzione del tick sia avvenuta.
   Il lavoro "salva data e ora" ha `needs_pc = false`, quindi si completa con il PC spento. Un lavoro "cerca un file" ha `needs_pc = true` e resta in coda con il pannello su "PC offline".

## 5. Prompt da incollare in Bolt (se vuoi pubblicare il pannello con Bolt)

Nota: Bolt non ha cron. Il prompt serve solo per l'interfaccia; la parte a orario resta su Supabase.

```
Crea un pannello web per ULTRON chiamato "ULTRON Control" in React + TypeScript + Supabase.
Usa lo schema dati esistente del progetto Supabase:
- jobs(id, user_id, kind, payload, status, needs_pc, requires_approval, idempotency_key, attempts, claimed_by, claimed_at, started_at, finished_at, result, error, created_at)
- approvals(id, user_id, job_id, action, summary, status, expires_at, decided_at, created_at)
- reports(id, user_id, kind, day, data, created_at)
- action_log(id, user_id, device_id, action, job_id, ok, detail, created_at)
- devices(id, user_id, name, kind, token_hash, revoked_at, last_seen_at, created_at)
- allowed_actions(name, description, risk, requires_approval)

Funzioni del pannello:
1. Accesso con Supabase Auth (solo l'account del proprietario; nessuna registrazione pubblica).
2. Elenco lavori con stato, filtro per stato, creazione di un nuovo lavoro scegliendo SOLO tra le azioni in allowed_actions (mai campo di comando libero).
3. Sezione Approvazioni: mostra le richieste pending con dettaglio; pulsanti Approva e Rifiuta; una richiesta senza risposta scade e diventa negata.
4. Stato PC: "PC online" se devices.last_seen_at è più recente di 30 secondi, altrimenti "PC offline" con l'ora dell'ultimo contatto.
5. Report giornaliero e settimanale con attività fatte, errori, visualizzazioni, iscritti, costi e ricavi; se un dato manca, mostra "non disponibile" invece di stimarlo.
6. Dispositivi: elenco e pulsante Revoca (imposta revoked_at).
7. Tutte le query usano Supabase con RLS; nessuna chiave segreta nel front-end; le chiavi si leggono dalle variabili d'ambiente.
Non aggiungere timer o cron nel browser.
```

## 6. Cosa serve da te

1. Conferma di usare **Supabase Free** (invece di Bolt per il database) per avere il cron.
2. Creare tu il progetto Supabase (o darmi il tuo OK esplicito per crearlo con la tua email) e fornire URL del progetto + chiave pubblicabile; la service role va solo nei Secret, non in chat.
3. Scegliere il primo test e confermare che i costi restano zero.

## Fonti verificate (dicembre 2026)

- Supabase Pricing: piano Free 500 MB database, 5 GB egress, 50.000 MAU, pausa dopo 1 settimana di inattività.
- Supabase Docs — Cron: `pg_cron` + `pg_net`, schedule da 1 secondo a 1 anno, raccomandazione max 8 job e 10 minuti per run.
- Supabase Docs — Edge Functions limits: 150 s sul piano Free.
- Bolt Support — Bolt Cloud: database, server functions, secret, hosting; support.bolt.new NON documenta job a orario (cron) al 14/12/2026.
- Bolt Pricing: piano Free 1M token/mese, 300K token/giorno, hosting 10 GB banda e 333.333 richieste/mese, siti pubblici, badge Bolt.
