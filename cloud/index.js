// Agente PC in uscita verso Supabase: solo HTTPS in uscita, niente porte aperte.
// Il token dispositivo sta in memory/cloud.json (ignorato da Git); nel database c'e solo l'hash.
import fs from 'node:fs';
import path from 'node:path';
import { memDir, logAction, redact } from '../skills/log.js';

const CFG_FILE = () => path.join(memDir(), 'cloud.json');

export function loadConfig() {
  let f = {};
  try { f = JSON.parse(fs.readFileSync(CFG_FILE(), 'utf8')); } catch { /* non configurato */ }
  const url = String(process.env.SUPABASE_URL || f.url || '').replace(/\/+$/, '');
  const publishableKey = String(process.env.SUPABASE_PUBLISHABLE_KEY || process.env.SUPABASE_ANON_KEY || f.publishableKey || '');
  const deviceToken = String(process.env.SUPABASE_DEVICE_TOKEN || f.deviceToken || '');
  if (!url || !publishableKey || !deviceToken) return null;
  return { url, publishableKey, deviceToken };
}
export function configured() { return !!loadConfig(); }

export async function rpc(cfg, name, args = {}) {
  const r = await fetch(`${cfg.url}/rest/v1/rpc/${name}`, {
    method: 'POST',
    headers: {
      apikey: cfg.publishableKey,
      authorization: `Bearer ${cfg.publishableKey}`,
      'content-type': 'application/json',
    },
    body: JSON.stringify(args),
  });
  const text = await r.text();
  let data = null;
  try { data = text ? JSON.parse(text) : null; } catch { data = text; }
  if (!r.ok) {
    const msg = (data && (data.message || data.error || data.hint)) || `HTTP ${r.status}`;
    throw new Error(String(msg));
  }
  return data;
}

const STATE = { on: false, url: '', lastBeat: 0, lastError: '', done: 0, failed: 0, lastJob: null };
export function status() {
  const cfg = loadConfig();
  return { configured: !!cfg, on: STATE.on, url: cfg ? cfg.url : '', lastBeat: STATE.lastBeat, lastError: STATE.lastError, done: STATE.done, failed: STATE.failed, lastJob: STATE.lastJob };
}

// Azioni che il PC sa eseguire quando il pannello cloud le assegna (solo whitelist).
export function defaultHandlers({ runModel } = {}) {
  return {
    async save_datetime() {
      return { ok: true, result: { saved_at: new Date().toISOString(), saved_by: 'pc' } };
    },
    async morning_page() {
      const company = await import('../company/index.js');
      const m = await company.buildMorning(runModel);
      return { ok: true, result: { date: m.date, yesterday: m.yesterday } };
    },
    async report_activity() {
      const company = await import('../company/index.js');
      const s = company.snapshot();
      return { ok: true, result: { generated_at: new Date().toISOString(), agents: s.totals.agents, tasks: s.totals.tasks, pending: s.totals.pending } };
    },
  };
}

export function startAgent({ handlers = {}, intervalMs = Number(process.env.ULTRON_CLOUD_INTERVAL_MS) || 10000, onJob } = {}) {
  const cfg = loadConfig();
  if (!cfg || process.env.ULTRON_CLOUD === '0') return { stop() {}, poll: () => {} };
  STATE.on = true; STATE.url = cfg.url;
  const h = { ...defaultHandlers(), ...handlers };
  let busy = false;
  let stopped = false;

  async function poll() {
    if (busy || stopped) return;
    busy = true;
    try {
      const hb = await rpc(cfg, 'device_heartbeat', { p_token: cfg.deviceToken });
      if (hb && hb.ok === false) throw new Error(String(hb.error || 'token dispositivo non valido'));
      STATE.lastBeat = Date.now();
      const jobs = await rpc(cfg, 'device_claim', { p_token: cfg.deviceToken });
      const job = Array.isArray(jobs) ? jobs[0] : (jobs && jobs.id ? jobs : null);
      if (!job) { STATE.lastError = ''; return; }
      let out;
      const fn = h[job.kind];
      if (!fn) out = { ok: false, error: `azione non collegata su questo PC: ${job.kind}` };
      else {
        try { out = await fn(job.payload || {}, job); }
        catch (e) { out = { ok: false, error: e.message }; }
      }
      const ok = !!(out && out.ok);
      const res = ok ? (out.result ?? {}) : null;
      const err = ok ? null : String((out && out.error) || 'errore');
      await rpc(cfg, 'device_complete', { p_token: cfg.deviceToken, p_job: job.id, p_ok: ok, p_result: res, p_error: err });
      if (ok) STATE.done++; else STATE.failed++;
      STATE.lastJob = { id: job.id, kind: job.kind, ok, at: Date.now() };
      STATE.lastError = ok ? '' : err;
      logAction({ skill: `cloud.${job.kind}`, ok, message: ok ? 'lavoro cloud completato' : err, detail: ok ? redact(res) : undefined });
      if (onJob) { try { onJob(job, out); } catch { /* non bloccare il giro */ } }
    } catch (e) {
      STATE.lastError = e.message;
    } finally {
      busy = false;
    }
  }

  const timer = setInterval(() => { poll(); }, intervalMs);
  if (timer.unref) timer.unref();
  poll();
  return { stop() { stopped = true; clearInterval(timer); STATE.on = false; }, poll };
}
