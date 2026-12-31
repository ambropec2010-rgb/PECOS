// Memoria semantica locale tramite embeddings di Ollama (es. nomic-embed-text).
// Se Ollama o il modello di embedding non e' disponibile, degrada in silenzio a [] senza mai bloccare il turno.
// Indice persistito atomicamente in <profileDir>/embeddings.json (uno per profilo).
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { writeJsonAtomicSync } from './atomic.js';

const DEFAULT_MODEL = () => process.env.ULTRON_EMBED_MODEL || 'nomic-embed-text';
const DEFAULT_OLLAMA = () => (process.env.ULTRON_OLLAMA_URL || 'http://127.0.0.1:11434').replace(/\/$/, '');
const MAX_ITEMS = 600;
const COOLDOWN_MS = 5 * 60 * 1000; // se Ollama non ha il modello, evita di riprovare ad ogni turno

let unavailableUntil = 0;
let lastError = '';

export const textHash = text => crypto.createHash('sha1').update(String(text || '').trim().toLowerCase()).digest('hex').slice(0, 16);

export function cosine(a, b) {
  if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length || !a.length) return 0;
  let dot = 0, na = 0, nb = 0;
  for (let i = 0; i < a.length; i++) {
    const x = a[i], y = b[i];
    dot += x * y;
    na += x * x;
    nb += y * y;
  }
  const denom = Math.sqrt(na) * Math.sqrt(nb);
  return denom > 0 ? dot / denom : 0;
}

// Richiede un embedding a Ollama (prima /api/embed, poi fallback /api/embeddings).
export async function embedText(text, { ollamaUrl = DEFAULT_OLLAMA(), model = DEFAULT_MODEL(), fetchFn = fetch, timeoutMs = 4000, force = false } = {}) {
  const clean = String(text || '').trim().slice(0, 2000);
  if (!clean) return null;
  if (!force && Date.now() < unavailableUntil) return null;
  try {
    const r = await fetchFn(`${ollamaUrl}/api/embed`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ model, input: clean }),
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (r.ok) {
      const j = await r.json();
      const vec = Array.isArray(j.embeddings?.[0]) ? j.embeddings[0] : (Array.isArray(j.embedding) ? j.embedding : null);
      if (vec && vec.length) { lastError = ''; return vec; }
    }
    // Fallback per versioni Ollama piu' vecchie (/api/embeddings).
    const r2 = await fetchFn(`${ollamaUrl}/api/embeddings`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ model, prompt: clean }),
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (r2.ok) {
      const j2 = await r2.json();
      if (Array.isArray(j2.embedding) && j2.embedding.length) { lastError = ''; return j2.embedding; }
    }
    lastError = `Ollama embed HTTP ${r.status}/${r2.status}`;
    unavailableUntil = Date.now() + COOLDOWN_MS;
    return null;
  } catch (e) {
    lastError = e.message || 'embed unavailable';
    unavailableUntil = Date.now() + COOLDOWN_MS;
    return null;
  }
}

export class SemanticStore {
  constructor(dir, opts = {}) {
    this.dir = dir;
    this.file = path.join(dir, 'embeddings.json');
    this.model = opts.model || DEFAULT_MODEL();
    this.ollamaUrl = opts.ollamaUrl || DEFAULT_OLLAMA();
    this.fetchFn = opts.fetchFn || fetch;
    this.items = new Map(); // id -> { id, kind, text, hash, vec, t }
    this.dirty = false;
    this.saveTimer = null;
    this.load();
  }

  load() {
    try {
      const j = JSON.parse(fs.readFileSync(this.file, 'utf8'));
      if (j && j.model === this.model && Array.isArray(j.items)) {
        for (const it of j.items) {
          if (it && it.id && Array.isArray(it.vec)) this.items.set(it.id, it);
        }
      }
    } catch { /* primo avvio o modello cambiato */ }
  }

  scheduleSave() {
    this.dirty = true;
    clearTimeout(this.saveTimer);
    this.saveTimer = setTimeout(() => this.flush(), 400);
    if (this.saveTimer.unref) this.saveTimer.unref();
  }

  flush() {
    if (!this.dirty) return;
    this.dirty = false;
    const arr = [...this.items.values()].slice(-MAX_ITEMS);
    try { writeJsonAtomicSync(this.file, { model: this.model, items: arr }, { space: 0 }); } catch {}
  }

  async upsert(id, kind, text, t = Date.now()) {
    const clean = String(text || '').trim();
    if (!clean) return false;
    const hash = textHash(clean);
    const prev = this.items.get(id);
    if (prev && prev.hash === hash) return true;
    const vec = await embedText(clean, { ollamaUrl: this.ollamaUrl, model: this.model, fetchFn: this.fetchFn });
    if (!vec) return false;
    this.items.set(id, { id, kind, text: clean.slice(0, 600), hash, vec, t });
    if (this.items.size > MAX_ITEMS) {
      const firstKey = this.items.keys().next().value;
      if (firstKey) this.items.delete(firstKey);
    }
    this.scheduleSave();
    return true;
  }

  remove(id) {
    if (this.items.delete(id)) this.scheduleSave();
  }

  // Sincronizza in background fatti e diario non ancora indicizzati.
  async sync(facts = [], journal = []) {
    for (const f of facts.slice(-120)) {
      if (!f || !f.text) continue;
      const ok = await this.upsert(`fact:${f.id}`, 'fact', f.text, f.time || Date.now());
      if (!ok) return false;
    }
    for (const j of journal.slice(-80)) {
      if (!j || !j.summary) continue;
      const ok = await this.upsert(`journal:${j.t || j.from}`, 'journal', j.summary, j.from || j.t || Date.now());
      if (!ok) return false;
    }
    return true;
  }

  async search(query, { limit = 4, minScore = 0.45 } = {}) {
    if (!this.items.size) return [];
    const qVec = await embedText(query, { ollamaUrl: this.ollamaUrl, model: this.model, fetchFn: this.fetchFn });
    if (!qVec) return [];
    const scored = [];
    for (const it of this.items.values()) {
      const score = cosine(qVec, it.vec);
      if (score >= minScore) scored.push({ ...it, score });
    }
    return scored.sort((a, b) => b.score - a.score).slice(0, limit);
  }

  stats() {
    return { model: this.model, count: this.items.size, available: Date.now() >= unavailableUntil, lastError: lastError || null };
  }
}

export function _resetAvailability() {
  unavailableUntil = 0;
  lastError = '';
}
