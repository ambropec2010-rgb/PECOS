// Cartella dei video da caricare su YouTube (shorts) e registro dei video gia usati.
// I file stanno in shorts/ nella cartella del progetto; lo stato in memory/youtube-videos.json.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
export const DIR = path.join(ROOT, 'shorts');
const STATE_FILE = path.join(ROOT, 'memory', 'youtube-videos.json');
const EXTS = new Set(['.mp4', '.mov', '.webm', '.m4v', '.mkv', '.avi', '.mpeg', '.mpg', '.3gp']);
fs.mkdirSync(DIR, { recursive: true });
fs.mkdirSync(path.dirname(STATE_FILE), { recursive: true });

function load() {
  try {
    const j = JSON.parse(fs.readFileSync(STATE_FILE, 'utf8'));
    return j && typeof j === 'object' ? j : {};
  } catch { return {}; }
}
function save(s) {
  try { fs.writeFileSync(STATE_FILE, JSON.stringify(s, null, 2), 'utf8'); } catch {}
}
const isVideo = n => EXTS.has(path.extname(n).toLowerCase());

// Nome file pulito per un video caricato dal pannello.
export function cleanName(raw) {
  const name = path.basename(String(raw || '')).replace(/[\0:<>|?"*]/g, '_').trim();
  return name && name !== '.' && name !== '..' ? name : '';
}
// Se esiste gia un file con lo stesso nome, aggiunge " (2)", " (3)"...
export function uniqueName(name) {
  const ext = path.extname(name), stem = path.basename(name, ext);
  for (let i = 1, n = name; ; i++, n = `${stem} (${i})${ext}`) if (!fs.existsSync(path.join(DIR, n))) return n;
}

// Tutti i video nella cartella, in ordine di nome, con usato/non usato.
export function list() {
  const state = load();
  let files = [];
  try { files = fs.readdirSync(DIR); } catch {}
  return files.filter(isVideo)
    .sort((a, b) => a.localeCompare(b, 'it', { numeric: true }))
    .map(name => {
      const full = path.join(DIR, name);
      let st = null;
      try { st = fs.statSync(full); } catch {}
      if (!st || !st.isFile()) return null;
      const s = state[name] || {};
      return {
        name, path: full, size: st.size, mtime: st.mtimeMs,
        used: !!s.used, usedAt: s.usedAt || null, title: s.title || '', description: s.description || '', url: s.url || '',
      };
    })
    .filter(Boolean);
}

// Prossimo video non ancora usato (il primo in ordine di nome).
export function next() {
  return list().find(v => !v.used) || null;
}

// Segna un video come usato (dopo un caricamento riuscito). Accetta il nome anche parziale.
export function mark(name, info = {}) {
  const all = list();
  const want = path.basename(String(name || '')).toLowerCase();
  if (!want) return null;
  const v = all.find(x => x.name.toLowerCase() === want) || all.find(x => x.name.toLowerCase().includes(want));
  if (!v) return null;
  const state = load();
  state[v.name] = {
    ...(state[v.name] || {}),
    used: true, usedAt: Date.now(),
    title: info.title || state[v.name]?.title || '',
    description: info.description || state[v.name]?.description || '',
    url: info.url || state[v.name]?.url || '',
  };
  save(state);
  return { ...v, ...state[v.name] };
}

// Salva titolo e descrizione di un video (per esempio uno generato dallo Studio video AI) senza segnarlo come usato.
export function setMeta(name, info = {}) {
  const all = list();
  const want = path.basename(String(name || '')).toLowerCase();
  const v = all.find(x => x.name.toLowerCase() === want) || all.find(x => x.name.toLowerCase().includes(want));
  if (!v) return null;
  const state = load();
  const cur = state[v.name] || {};
  if (info.title) cur.title = String(info.title).slice(0, 200);
  if (info.description) cur.description = String(info.description).slice(0, 2000);
  state[v.name] = cur;
  save(state);
  return { ...v, ...cur };
}

// Toglie il segno di usato: il video torna disponibile.
export function unmark(name) {
  const state = load();
  const key = Object.keys(state).find(k => k.toLowerCase() === String(name || '').toLowerCase());
  if (!key) return null;
  delete state[key];
  save(state);
  return key;
}

export function info() {
  const all = list();
  return { dir: DIR, videos: all, unused: all.filter(v => !v.used).length, used: all.filter(v => v.used).length };
}
