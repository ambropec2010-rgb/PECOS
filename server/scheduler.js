// Scheduler proattivo di ULTRON (promemoria, compiti ricorrenti e monitoraggio URL).
// Estratto da server.js per mantenere il server principale snello e manutenibile.
import fs from 'node:fs';
import fsp from 'node:fs/promises';

export function createScheduler({ file, parseWhen, onNotify, onRunPrompt, onBroadcast }) {
  let jobs = [];
  try { jobs = JSON.parse(fs.readFileSync(file, 'utf8')); } catch {}
  if (!Array.isArray(jobs)) jobs = [];
  let seq = jobs.reduce((m, j) => Math.max(m, j.id || 0), 0);

  function snapshot() {
    return jobs.map(({ handle, lastValue, ...j }) => j);
  }

  function broadcastJobs() {
    try { onBroadcast?.(snapshot()); } catch {}
  }

  function saveJobs() {
    fsp.writeFile(file, JSON.stringify(jobs, null, 2)).catch(() => {});
    broadcastJobs();
  }

  function nextFire({ in_minutes, at, when, iso }) {
    if (iso) { const t = Date.parse(iso); return Number.isNaN(t) ? null : t; }
    if (in_minutes != null && Number.isFinite(Number(in_minutes))) return Date.now() + Number(in_minutes) * 60000;
    for (const s of [when, at]) {
      if (s == null || !String(s).trim()) continue;
      const t = parseWhen(String(s));
      if (t) return t;
    }
    return null;
  }

  function addJob(job) {
    job.id = ++seq;
    jobs.push(job);
    saveJobs();
    return job;
  }

  function cancelJobs(match) {
    const before = jobs.length;
    jobs = jobs.filter(j => !match(j));
    const n = before - jobs.length;
    if (n) saveJobs();
    return n;
  }

  async function checkWatcher(job) {
    try {
      const html = await (await fetch(job.url, { headers: { 'user-agent': 'Mozilla/5.0' }, signal: AbortSignal.timeout(15000) })).text();
      const text = html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
      if (job.keyword) {
        const present = text.toLowerCase().includes(job.keyword.toLowerCase());
        if (present && !job.lastValue) { job.lastValue = 'seen'; saveJobs(); return `"${job.keyword}" è apparso.`; }
        if (!present) job.lastValue = '';
        return null;
      }
      const sig = String(text.length);
      if (job.lastValue && job.lastValue !== sig) { job.lastValue = sig; saveJobs(); return 'la pagina è cambiata.'; }
      job.lastValue = sig;
      saveJobs();
      return null;
    } catch { return null; }
  }

  async function fireJob(job) {
    try {
      if (job.type === 'reminder') {
        await onNotify(`Promemoria: ${job.text}`);
      } else if (job.type === 'task') {
        const ran = await onRunPrompt(job.prompt);
        if (!ran) await onNotify(`Avevo un compito programmato (${job.prompt}) ma non c'era nessuna finestra aperta.`);
      } else if (job.type === 'watch') {
        const changed = await checkWatcher(job);
        if (changed) await onNotify(`Attenzione: ${job.label || job.url} ${changed}`);
      }
    } catch {}
  }

  const timer = setInterval(() => {
    const now = Date.now();
    let changed = false;
    for (const job of jobs) {
      if (job.type === 'watch') {
        if (now >= (job.next || 0)) {
          job.next = now + (job.every_minutes || 5) * 60000;
          changed = true;
          fireJob(job);
        }
        continue;
      }
      if (now >= job.fire) {
        fireJob(job);
        if (job.daily) {
          job.fire += (Math.floor((now - job.fire) / 86400000) + 1) * 86400000;
          changed = true;
        } else {
          jobs = jobs.filter(j => j !== job);
          changed = true;
        }
      }
    }
    if (changed) saveJobs();
  }, 15000);
  timer.unref?.();

  return {
    get list() { return jobs; },
    snapshot,
    saveJobs,
    broadcastJobs,
    nextFire,
    addJob,
    cancelJobs,
    fireJob,
  };
}
