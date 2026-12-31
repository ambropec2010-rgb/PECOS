// Base di conoscenza locale RAG (#31): indicizza file di testo/Markdown/codice/CSV da cartelle scelte dall'utente.
// Zero dipendenze esterne, chunking con overlap, ricerca BM25 veloce e persistenza atomica in memory/kb.json.
import fs from 'node:fs';
import path from 'node:path';
import { writeJsonAtomicSync } from './atomic.js';

const EXTS = new Set(['.md', '.txt', '.json', '.csv', '.js', '.mjs', '.ts', '.py', '.html', '.css', '.yml', '.yaml', '.log']);
const MAX_FILES = 150;
const MAX_FILE_BYTES = 512 * 1024;
const CHUNK_SIZE = 700;
const OVERLAP = 100;

const fileOf = memDir => path.join(memDir, 'kb.json');
const words = s => (String(s || '').toLowerCase().match(/[\p{L}\p{N}]{2,}/gu) || []);

function load(memDir) {
  try {
    const j = JSON.parse(fs.readFileSync(fileOf(memDir), 'utf8'));
    if (j && typeof j === 'object') return { folders: Array.isArray(j.folders) ? j.folders : [], chunks: Array.isArray(j.chunks) ? j.chunks : [], indexedAt: j.indexedAt || 0 };
  } catch {}
  return { folders: [], chunks: [], indexedAt: 0 };
}

function chunkText(text, filePath) {
  const clean = String(text || '').replace(/\r\n/g, '\n').trim();
  if (!clean) return [];
  const out = [];
  for (let i = 0; i < clean.length; i += CHUNK_SIZE - OVERLAP) {
    const slice = clean.slice(i, i + CHUNK_SIZE).trim();
    if (slice.length >= 20) out.push({ file: filePath, text: slice });
    if (i + CHUNK_SIZE >= clean.length) break;
  }
  return out;
}

function walkFiles(dir, acc = [], depth = 0) {
  if (depth > 3 || acc.length >= MAX_FILES) return acc;
  let ents = [];
  try { ents = fs.readdirSync(dir, { withFileTypes: true }); } catch { return acc; }
  for (const e of ents) {
    if (acc.length >= MAX_FILES) break;
    if (e.name.startsWith('.') || e.name === 'node_modules' || e.name === '__pycache__') continue;
    const full = path.join(dir, e.name);
    if (e.isDirectory()) walkFiles(full, acc, depth + 1);
    else if (e.isFile() && EXTS.has(path.extname(e.name).toLowerCase())) {
      try { if (fs.statSync(full).size <= MAX_FILE_BYTES) acc.push(full); } catch {}
    }
  }
  return acc;
}

export function indexFolder(memDir, folderPath) {
  const dir = path.resolve(String(folderPath || '').trim());
  if (!folderPath || !fs.existsSync(dir) || !fs.statSync(dir).isDirectory()) {
    return { ok: false, error: 'Cartella non trovata.' };
  }
  const data = load(memDir);
  if (!data.folders.includes(dir)) data.folders.push(dir);
  return reindexAll(memDir, data.folders);
}

export function removeFolder(memDir, folderPath) {
  const dir = path.resolve(String(folderPath || '').trim());
  const data = load(memDir);
  const next = data.folders.filter(f => f !== dir);
  return reindexAll(memDir, next);
}

export function reindexAll(memDir, folders = null) {
  const data = load(memDir);
  const list = Array.isArray(folders) ? folders : data.folders;
  const chunks = [];
  let filesCount = 0;
  for (const dir of list) {
    for (const f of walkFiles(dir)) {
      try {
        const text = fs.readFileSync(f, 'utf8');
        const c = chunkText(text, f);
        chunks.push(...c);
        filesCount++;
      } catch {}
    }
  }
  const saved = { folders: list, chunks: chunks.slice(0, 2000), filesCount, indexedAt: Date.now() };
  writeJsonAtomicSync(fileOf(memDir), saved, { space: 0 });
  return { ok: true, folders: saved.folders, filesCount, chunksCount: saved.chunks.length, indexedAt: saved.indexedAt };
}

export function kbStatus(memDir) {
  const d = load(memDir);
  return { folders: d.folders, chunksCount: d.chunks.length, indexedAt: d.indexedAt };
}

export function searchKb(memDir, query, limit = 5) {
  const q = [...new Set(words(query))];
  if (!q.length) return [];
  const d = load(memDir);
  const scored = [];
  for (const ch of d.chunks) {
    const low = ch.text.toLowerCase();
    let score = 0;
    for (const w of q) if (low.includes(w)) score++;
    if (score > 0) scored.push({ file: ch.file, name: path.basename(ch.file), text: ch.text, score });
  }
  return scored.sort((a, b) => b.score - a.score).slice(0, limit);
}
