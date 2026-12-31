// Registro azioni delle skill (append-only JSONL) e percorsi condivisi.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

// La cartella dati e' memory/ (ignorata da Git). I test possono deviarla con ULTRON_SKILLS_DIR.
export const memDir = () => process.env.ULTRON_SKILLS_DIR || path.join(ROOT, 'memory');

const LOG_FILE = () => path.join(memDir(), 'actions.jsonl');

export function logAction(entry) {
  try {
    fs.mkdirSync(memDir(), { recursive: true });
    fs.appendFileSync(LOG_FILE(), JSON.stringify({ t: Date.now(), ...entry }) + '\n', 'utf8');
  } catch { /* il registro non deve mai bloccare l'azione */ }
}

export function readLog(limit = 100) {
  try {
    const lines = fs.readFileSync(LOG_FILE(), 'utf8').split('\n').filter(Boolean);
    return lines.slice(-limit).map(l => { try { return JSON.parse(l); } catch { return null; } }).filter(Boolean);
  } catch { return []; }
}

// Non scrivere mai segreti nel registro.
const SECRET = /(pass(word)?|token|secret|api[_-]?key|chiave|code|codice)/i;
export function redact(value, depth = 0) {
  if (value == null) return value;
  if (typeof value === 'string') return value.length > 300 ? value.slice(0, 300) + '…' : value;
  if (depth > 3) return '[…]';
  if (Array.isArray(value)) return value.slice(0, 20).map(v => redact(v, depth + 1));
  if (typeof value === 'object') {
    const out = {};
    for (const [k, v] of Object.entries(value)) out[k] = SECRET.test(k) ? '***' : redact(v, depth + 1);
    return out;
  }
  return value;
}
