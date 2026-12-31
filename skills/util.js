// Helper condivisi per le categorie extra delle skill.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { memDir } from './log.js';

const pexec = promisify(execFile);

export const DATA = () => path.join(memDir(), 'skill-data');
export const OUT = () => path.join(DATA(), 'output');
export const HOME = () => process.env.ULTRON_SKILLS_HOME || os.homedir();
export const storeFile = name => path.join(DATA(), `${name}.json`);

export const ensureDir = d => { fs.mkdirSync(d, { recursive: true }); return d; };
export function readJson(file, def) { try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return def; } }
export function writeJson(file, value) { ensureDir(path.dirname(file)); fs.writeFileSync(file, JSON.stringify(value, null, 2), 'utf8'); return file; }
export function listStore(name) { const v = readJson(storeFile(name), []); return Array.isArray(v) ? v : []; }
export function append(name, item) { const a = listStore(name); a.push(item); writeJson(storeFile(name), a); return a; }
export function saveStore(name, value) { return writeJson(storeFile(name), value); }

export const stamp = () => new Date().toISOString().replace(/[:.]/g, '-');
export const nowIso = () => new Date().toISOString();
export const today = () => new Date().toISOString().slice(0, 10);
export const textOf = (args = {}) => String(args.testo ?? args.contenuto ?? args.codice ?? args.idea ?? args.descrizione ?? args.note ?? '').trim();
export const fmtBytes = n => n >= 2 ** 30 ? (n / 2 ** 30).toFixed(2) + ' GB' : n >= 2 ** 20 ? (n / 2 ** 20).toFixed(1) + ' MB' : n >= 1024 ? Math.round(n / 1024) + ' KB' : n + ' B';
export const safeName = s => String(s || '').replace(/[<>:"/\\|?*\x00-\x1f]/g, '_').replace(/[. ]+$/, '').trim() || 'file';
export function outFile(name, content) { ensureDir(OUT()); const f = path.join(OUT(), safeName(name)); fs.writeFileSync(f, content, 'utf8'); return f; }
export const q = s => "'" + String(s ?? '').replace(/'/g, "''") + "'";

// Comando PowerShell (solo Windows). Restituisce stdout come testo.
export async function shell(command, timeout = 30000) {
  if (process.platform !== 'win32') throw new Error('Funzione disponibile solo su Windows');
  const { stdout } = await pexec('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', command], { timeout, maxBuffer: 8 << 20, windowsHide: true });
  return String(stdout || '').trim();
}
export async function shellJson(command, timeout = 30000) {
  const raw = await shell(command, timeout);
  if (!raw) return null;
  try { return JSON.parse(raw); } catch { return null; }
}

// Chiede il permesso all'utente (stessa richiesta di conferma del server). Senza sessione = no.
export async function confirm(s, command) {
  if (!s || typeof s.request !== 'function') return false;
  try { return !!(await s.request({ type: 'confirm_request', command }, 120000)); } catch { return false; }
}

const SKIP = new Set(['node_modules', 'appdata', '$recycle.bin', 'system volume information', 'windows', 'program files', 'program files (x86)', 'programdata', '.git', '.cache', '__pycache__', 'venv', '.venv', 'onedrivetemp']);

// Scansione ricorsiva con limiti di profondita', numero file e tempo.
export function walk(dir, { exts = null, maxDepth = 4, limit = 3000, budgetMs = 5000 } = {}) {
  const out = [];
  const deadline = Date.now() + budgetMs;
  const stack = [{ dir, depth: 0 }];
  while (stack.length && out.length < limit && Date.now() < deadline) {
    const { dir: cur, depth } = stack.pop();
    let ents;
    try { ents = fs.readdirSync(cur, { withFileTypes: true }); } catch { continue; }
    for (const e of ents) {
      if (out.length >= limit || Date.now() >= deadline) break;
      const full = path.join(cur, e.name);
      if (e.isDirectory()) {
        if (depth + 1 > maxDepth || e.name.startsWith('.') || SKIP.has(e.name.toLowerCase())) continue;
        stack.push({ dir: full, depth: depth + 1 });
      } else if (e.isFile()) {
        const ext = path.extname(e.name).toLowerCase();
        if (exts && !exts.includes(ext)) continue;
        try { const st = fs.statSync(full); out.push({ path: full, name: e.name, ext, size: st.size, mtimeMs: st.mtimeMs }); } catch { /* saltato */ }
      }
    }
  }
  return out;
}

export function hashFile(file) { return crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex'); }
export const lines = text => String(text || '').split(/\r?\n/).map(s => s.trim()).filter(Boolean);
export function existsDir(d) { try { return fs.statSync(d).isDirectory(); } catch { return false; } }
export function srtTime(sec) {
  const ms = Math.max(0, Math.round(sec * 1000));
  const h = String(Math.floor(ms / 3600000)).padStart(2, '0');
  const m = String(Math.floor((ms % 3600000) / 60000)).padStart(2, '0');
  const s = String(Math.floor((ms % 60000) / 1000)).padStart(2, '0');
  const x = String(ms % 1000).padStart(3, '0');
  return `${h}:${m}:${s},${x}`;
}
export function htmlToText(html) {
  return String(html || '')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"')
    .replace(/\s+/g, ' ').trim();
}

// Salva un promemoria locale (usato da piu' categorie).
export function addReminder(source, args = {}) {
  const testo = String(args.testo || args.promemoria || args.titolo || args.descrizione || '').trim();
  const quando = String(args.quando || args.data || args.orario || args.inizio || '').trim();
  if (!testo) return null;
  const entry = { t: nowIso(), source, testo, quando };
  append('reminders', entry);
  return entry;
}
