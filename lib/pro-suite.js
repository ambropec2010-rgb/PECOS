// Suite Pro locale per ULTRON:
// #17 Valutazioni agenti (1-5 stelle), #19 CEO Boardroom, #27 Verbale Riunioni,
// #34 Benchmark Ollama, #37 Avvocato del Diavolo, #39 Cache risposte rapide,
// #43 Calendario mensile Diario, #55 Organizzatore cartelle con anteprima,
// #67 Character Bible Studio, #74 Monitor prezzi, #96 Rate Limit & Lockout brute-force.
import fs from 'node:fs';
import path from 'node:path';
import { writeJsonAtomicSync } from './atomic.js';

const readJsonSafe = (f, fb) => {
  try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return fb; }
};

// --- #17 Valutazioni qualità agenti (1-5 stelle) ---
export function rateAgent(memDir, { agentKey, stars, note = '' } = {}) {
  const key = String(agentKey || '').trim();
  const s = Math.max(1, Math.min(5, Math.round(Number(stars) || 0)));
  if (!key || !s) return { ok: false, error: 'Specifica agente e voto da 1 a 5.' };
  const file = path.join(memDir, 'agent-ratings.json');
  const db = readJsonSafe(file, { items: [] });
  db.items.unshift({ agentKey: key, stars: s, note: String(note || '').slice(0, 160), at: Date.now() });
  db.items = db.items.slice(0, 300);
  writeJsonAtomicSync(file, db);
  return { ok: true, summary: ratingSummary(memDir) };
}

export function ratingSummary(memDir) {
  const db = readJsonSafe(path.join(memDir, 'agent-ratings.json'), { items: [] });
  const by = {};
  for (const it of db.items || []) {
    by[it.agentKey] ??= { count: 0, sum: 0 };
    by[it.agentKey].count++;
    by[it.agentKey].sum += it.stars;
  }
  const averages = Object.fromEntries(Object.entries(by).map(([k, v]) => [k, Math.round((v.sum / v.count) * 10) / 10]));
  return { total: (db.items || []).length, averages, recent: (db.items || []).slice(0, 12) };
}

// --- #19 CEO Boardroom (4 Direttori discutono un problema + Sintesi CEO) ---
export async function runBoardroom(topic, runPrompt) {
  const q = String(topic || '').trim();
  if (!q) return { ok: false, error: 'Scrivi un tema o decisione da sottoporre al Consiglio.' };
  const roles = [
    { role: 'CFO · Finanza', prompt: `Come CFO pragmatico, valuta costi, ROI e rischi finanziari in massimo 2 frasi brevi in italiano per: "${q}"` },
    { role: 'CMO · Marketing', prompt: `Come CMO orientato alla crescita, valuta posizionamento, pubblico e gancio in massimo 2 frasi brevi in italiano per: "${q}"` },
    { role: 'CTO · Tecnologia', prompt: `Come CTO esperto, valuta fattibilità tecnica, tempi e architettura in massimo 2 frasi brevi in italiano per: "${q}"` },
    { role: 'Direttore Creativo', prompt: `Come Direttore Creativo, proponi un angolo originale e memorabile in massimo 2 frasi brevi in italiano per: "${q}"` },
  ];
  const opinions = [];
  for (const r of roles) {
    const res = await runPrompt(r.prompt).catch(() => ({ ok: false, text: '' }));
    opinions.push({ role: r.role, text: res?.ok ? String(res.text || '').trim().slice(0, 320) : 'Nessun parere disponibile.' });
  }
  const synthPrompt = `Sei il CEO AI. Sintetizza questi 4 pareri in UNA decisione operativa chiara (3 punti max) in italiano per "${q}":\n` +
    opinions.map(o => `- ${o.role}: ${o.text}`).join('\n');
  const ceo = await runPrompt(synthPrompt).catch(() => ({ ok: false, text: '' }));
  return { ok: true, topic: q, opinions, decision: ceo?.ok ? String(ceo.text || '').trim() : opinions.map(o => o.text).join(' ') };
}

// --- #27 Verbale Riunioni / Lezioni ---
export async function summarizeMeeting(transcript, runPrompt) {
  const raw = String(transcript || '').trim();
  if (raw.length < 20) return { ok: false, error: 'Incolla o trascrivi almeno qualche riga della riunione.' };
  const prompt = `Trasforma questa trascrizione in un VERBALE chiaro in italiano con 3 sezioni brevi: 1) Sintesi (3 righe), 2) Decisioni prese, 3) Action Items con responsabile/scadenza.\n\nTrascrizione:\n${raw.slice(0, 7000)}`;
  const r = await runPrompt(prompt).catch(() => ({ ok: false, error: 'Modello non raggiungibile' }));
  if (!r?.ok) return { ok: false, error: r?.error || 'Errore nella generazione del verbale' };
  return { ok: true, minutes: String(r.text || '').trim() };
}

// --- #37 Avvocato del Diavolo ---
export async function runDevilsAdvocate(idea, runPrompt) {
  const text = String(idea || '').trim();
  if (!text) return { ok: false, error: 'Scrivi un\'idea o decisione da mettere alla prova.' };
  const prompt = `Fai l'Avvocato del Diavolo in italiano su questa idea: "${text}". Elenca esattamente: 3 rischi o punti deboli concreti e 2 contromisure pratiche per blindarla. Sii diretto e costruttivo.`;
  const r = await runPrompt(prompt).catch(() => ({ ok: false, error: 'Errore AI' }));
  return r?.ok ? { ok: true, analysis: String(r.text || '').trim() } : { ok: false, error: r?.error || 'Errore analisi' };
}

// --- #34 Benchmark locale modelli Ollama ---
export async function benchmarkOllama(ollamaUrl, models = []) {
  const list = Array.isArray(models) && models.length ? models.slice(0, 4) : [];
  if (!list.length) {
    try {
      const tags = await (await fetch(`${ollamaUrl}/api/tags`, { signal: AbortSignal.timeout(4000) })).json();
      for (const m of (tags.models || []).slice(0, 3)) list.push(m.name);
    } catch (e) {
      return { ok: false, error: `Ollama non raggiungibile: ${e.message}` };
    }
  }
  const results = [];
  for (const name of list) {
    const t0 = Date.now();
    try {
      const r = await fetch(`${ollamaUrl}/api/generate`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ model: name, prompt: 'Rispondi in una frase: cos\'è la fotosintesi?', stream: false, options: { num_predict: 45 } }),
        signal: AbortSignal.timeout(25000),
      });
      const j = await r.json();
      const ms = Date.now() - t0;
      const evalCount = Number(j.eval_count || 0);
      const evalSec = Number(j.eval_duration || 0) / 1e9;
      const tps = evalSec > 0 ? Math.round((evalCount / evalSec) * 10) / 10 : Math.round((evalCount / Math.max(0.2, ms / 1000)) * 10) / 10;
      results.push({ model: name, ok: !!r.ok, ms, tps, tokens: evalCount });
    } catch (e) {
      results.push({ model: name, ok: false, ms: Date.now() - t0, tps: 0, error: e.message });
    }
  }
  results.sort((a, b) => (b.tps || 0) - (a.tps || 0));
  return { ok: true, results };
}

// --- #39 Cache veloce risposte frequenti (in-memory con TTL) ---
const FAST_CACHE = new Map();
export function cacheGet(key) {
  const hit = FAST_CACHE.get(key);
  if (!hit) return null;
  if (Date.now() > hit.exp) { FAST_CACHE.delete(key); return null; }
  return hit.val;
}
export function cacheSet(key, val, ttlMs = 10 * 60e3) {
  if (FAST_CACHE.size > 120) FAST_CACHE.delete(FAST_CACHE.keys().next().value);
  FAST_CACHE.set(key, { val, exp: Date.now() + ttlMs });
}

// --- #43 Calendario mensile del Diario ---
export function buildJournalCalendar(journal = [], log = [], year, month) {
  const now = new Date();
  const y = Number(year) || now.getFullYear();
  const m = Number(month) || (now.getMonth() + 1); // 1..12
  const daysInMonth = new Date(y, m, 0).getDate();
  const days = {};
  for (let d = 1; d <= daysInMonth; d++) days[d] = { messages: 0, summaries: [] };
  for (const e of log || []) {
    const dt = new Date(e.t || 0);
    if (dt.getFullYear() === y && dt.getMonth() + 1 === m) days[dt.getDate()].messages++;
  }
  for (const j of journal || []) {
    const dt = new Date(j.t || j.to_t || 0);
    if (dt.getFullYear() === y && dt.getMonth() + 1 === m) {
      days[dt.getDate()].summaries.push(String(j.summary || '').slice(0, 180));
    }
  }
  return { ok: true, year: y, month: m, daysInMonth, days };
}

// --- #55 Organizzatore intelligente cartelle con anteprima + apply sicuro ---
const EXT_GROUPS = [
  { dir: 'Immagini', re: /\.(png|jpe?g|webp|gif|svg|bmp|heic)$/i },
  { dir: 'Video', re: /\.(mp4|mov|mkv|webm|avi)$/i },
  { dir: 'Audio', re: /\.(mp3|wav|m4a|ogg|flac)$/i },
  { dir: 'Documenti', re: /\.(pdf|docx?|xlsx?|pptx?|txt|md|csv)$/i },
  { dir: 'Archivi', re: /\.(zip|rar|7z|tar|gz)$/i },
  { dir: 'Codice', re: /\.(js|mjs|ts|py|html|css|json|sql|cs|swift)$/i },
];

export function organizeFolder(targetDir, { apply = false } = {}) {
  const abs = path.resolve(String(targetDir || ''));
  if (!fs.existsSync(abs) || !fs.statSync(abs).isDirectory()) {
    return { ok: false, error: `Cartella non trovata: ${abs}` };
  }
  const entries = fs.readdirSync(abs, { withFileTypes: true }).filter(d => d.isFile());
  const plan = [];
  for (const f of entries) {
    const grp = EXT_GROUPS.find(g => g.re.test(f.name));
    if (!grp) continue;
    const from = path.join(abs, f.name);
    const destDir = path.join(abs, grp.dir);
    const to = path.join(destDir, f.name);
    plan.push({ name: f.name, group: grp.dir, from, to });
  }
  let moved = 0;
  if (apply) {
    for (const p of plan) {
      fs.mkdirSync(path.dirname(p.to), { recursive: true });
      if (!fs.existsSync(p.to)) {
        fs.renameSync(p.from, p.to);
        moved++;
      }
    }
  }
  return { ok: true, dir: abs, apply: !!apply, planned: plan.length, moved, items: plan.slice(0, 60) };
}

// --- #67 Character Bible (personaggi ricorrenti per Studio Video AI) ---
export function listCharacters(memDir) {
  return readJsonSafe(path.join(memDir, 'studio-characters.json'), { characters: [] }).characters || [];
}
export function saveCharacter(memDir, ch = {}) {
  const name = String(ch.name || '').trim().slice(0, 40);
  if (!name) return { ok: false, error: 'Inserisci il nome del personaggio.' };
  const file = path.join(memDir, 'studio-characters.json');
  const db = readJsonSafe(file, { characters: [] });
  const item = {
    id: ch.id || `ch_${Date.now().toString(36)}`,
    name,
    kind: String(ch.kind || 'cartoon').slice(0, 24),
    color: /^#[0-9a-f]{6}$/i.test(ch.color || '') ? ch.color : '#3b82d6',
    bio: String(ch.bio || '').slice(0, 200),
    createdAt: Date.now(),
  };
  db.characters = [item, ...(db.characters || []).filter(x => x.id !== item.id && x.name.toLowerCase() !== name.toLowerCase())].slice(0, 40);
  writeJsonAtomicSync(file, db);
  return { ok: true, character: item, characters: db.characters };
}
export function removeCharacter(memDir, id) {
  const file = path.join(memDir, 'studio-characters.json');
  const db = readJsonSafe(file, { characters: [] });
  db.characters = (db.characters || []).filter(x => x.id !== id);
  writeJsonAtomicSync(file, db);
  return { ok: true, characters: db.characters };
}

// --- #74 Monitor prezzi prodotti ---
export function listPrices(memDir) {
  return readJsonSafe(path.join(memDir, 'price-watch.json'), { items: [] }).items || [];
}
export function addPriceWatch(memDir, { name, url, targetEur } = {}) {
  const n = String(name || '').trim().slice(0, 80);
  const u = String(url || '').trim().slice(0, 300);
  const t = Number(targetEur);
  if (!n || !u) return { ok: false, error: 'Inserisci nome prodotto e URL.' };
  const file = path.join(memDir, 'price-watch.json');
  const db = readJsonSafe(file, { items: [] });
  const item = { id: `pw_${Date.now().toString(36)}`, name: n, url: u, targetEur: Number.isFinite(t) ? t : null, addedAt: Date.now() };
  db.items = [item, ...(db.items || [])].slice(0, 40);
  writeJsonAtomicSync(file, db);
  return { ok: true, item, items: db.items };
}
export function removePriceWatch(memDir, id) {
  const file = path.join(memDir, 'price-watch.json');
  const db = readJsonSafe(file, { items: [] });
  db.items = (db.items || []).filter(x => x.id !== id);
  writeJsonAtomicSync(file, db);
  return { ok: true, items: db.items };
}

// --- #96 Rate Limiting + Lockout anti brute-force PIN/Pairing ---
const RATE_BUCKETS = new Map();
const AUTH_FAILS = new Map();

export function checkRateLimit(ip, { limit = 160, windowMs = 60000 } = {}) {
  const key = String(ip || 'local');
  const now = Date.now();
  let b = RATE_BUCKETS.get(key);
  if (!b || now - b.start > windowMs) {
    b = { start: now, count: 0 };
    RATE_BUCKETS.set(key, b);
  }
  b.count++;
  return b.count <= limit;
}

export function isAuthLocked(ip) {
  const rec = AUTH_FAILS.get(String(ip || 'local'));
  if (!rec) return false;
  if (rec.until && Date.now() < rec.until) return true;
  if (rec.until && Date.now() >= rec.until) AUTH_FAILS.delete(String(ip || 'local'));
  return false;
}

export function recordAuthFailure(ip, { maxFails = 6, lockMs = 5 * 60e3 } = {}) {
  const key = String(ip || 'local');
  const rec = AUTH_FAILS.get(key) || { count: 0, until: 0 };
  rec.count++;
  if (rec.count >= maxFails) rec.until = Date.now() + lockMs;
  AUTH_FAILS.set(key, rec);
  return rec;
}

export function clearAuthFailures(ip) {
  AUTH_FAILS.delete(String(ip || 'local'));
}
