// Categoria File: 10 oggetti x 5 azioni (cerca, organizza, rinomina, archivia, riassumi).
// Un solo modulo: l'oggetto e' un parametro. Nessuna cancellazione: solo spostamenti e rinomine,
// sempre con anteprima e conferma dell'utente quando si esegue davvero.
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import crypto from 'node:crypto';
import { memDir } from './log.js';
import { pushUndo } from '../lib/undo.js';

export const HOME = () => process.env.ULTRON_SKILLS_HOME || os.homedir();

const SKIP_DIRS = new Set(['node_modules', 'appdata', '$recycle.bin', 'system volume information', 'windows', 'program files', 'program files (x86)', 'programdata', '.git', '.cache', '__pycache__', 'venv', '.venv', 'library', 'onedrivetemp']);
const TEXT_EXTS = new Set(['.txt', '.md', '.csv', '.json', '.log', '.js', '.mjs', '.ts', '.html', '.css', '.xml', '.yml', '.yaml', '.py', '.cs', '.sql', '.ini', '.bat', '.ps1', '.sh']);
const CODE_EXTS = ['.py', '.js', '.mjs', '.ts', '.tsx', '.jsx', '.cs', '.java', '.c', '.cpp', '.h', '.go', '.rs', '.php', '.rb', '.html', '.css', '.sql', '.swift', '.sln', '.csproj'];
const ARCHIVE_EXTS = ['.zip', '.rar', '.7z', '.tar', '.gz'];
const EXE_EXTS = ['.exe', '.msi'];

const IMG_EXT = ['.jpg', '.jpeg', '.png', '.gif', '.bmp', '.webp', '.heic', '.tiff', '.tif', '.raw'];
const VID_EXT = ['.mp4', '.mkv', '.avi', '.mov', '.wmv', '.webm', '.flv', '.m4v'];
const DOC_EXT = ['.doc', '.docx', '.odt', '.rtf', '.txt', '.md'];
const PDF_EXT = ['.pdf'];
const SHEET_EXT = ['.xls', '.xlsx', '.ods', '.csv'];
const AUDIO_EXT = ['.mp3', '.wav', '.flac', '.aac', '.ogg', '.m4a', '.wma', '.opus'];

// folders: cartelle standard in cui cercare. base: cartella predefinita per le azioni.
const OBJECTS = {
  documenti: { label: 'documenti', folders: ['Documents'], exts: DOC_EXT, base: 'Documents', folder: 'Documenti' },
  foto: { label: 'foto', folders: ['Pictures'], exts: IMG_EXT, base: 'Pictures', folder: 'Immagini' },
  video: { label: 'video', folders: ['Videos'], exts: VID_EXT, base: 'Videos', folder: 'Video' },
  download: { label: 'download', folders: ['Downloads'], all: true, base: 'Downloads' },
  pdf: { label: 'PDF', folders: ['Documents', 'Downloads', 'Desktop'], exts: PDF_EXT, base: 'Documents', folder: 'PDF' },
  fogli_calcolo: { label: 'fogli di calcolo', folders: ['Documents', 'Downloads', 'Desktop'], exts: SHEET_EXT, base: 'Documents', folder: 'Fogli di calcolo' },
  file_audio: { label: 'file audio', folders: ['Music', 'Downloads'], exts: AUDIO_EXT, base: 'Music', folder: 'Audio' },
  progetti: { label: 'progetti', folders: ['Documents', 'Desktop', 'Projects'], project: true, base: 'Documents', folder: 'Progetti' },
  file_duplicati: { label: 'file duplicati', folders: ['Downloads', 'Documents', 'Desktop', 'Pictures', 'Videos', 'Music'], duplicate: true, base: '' },
  file_vecchi: { label: 'file vecchi', folders: ['Documents', 'Downloads', 'Desktop', 'Pictures', 'Videos', 'Music'], old: true, base: '' },
};

const ALIAS = {
  download: 'Downloads', downloads: 'Downloads', documenti: 'Documents', documents: 'Documents', foto: 'Pictures', pictures: 'Pictures',
  immagini: 'Pictures', video: 'Videos', videos: 'Videos', musica: 'Music', music: 'Music', desktop: 'Desktop', home: '',
};

export function resolveDir(input) {
  if (!input) return null;
  let s = String(input).trim();
  if (s === '~' || s.startsWith('~/') || s.startsWith('~\\')) s = path.join(HOME(), s.slice(1));
  if (!path.isAbsolute(s)) {
    const key = s.toLowerCase().replace(/[\\/\s]+/g, '');
    if (key in ALIAS) s = ALIAS[key] ? path.join(HOME(), ALIAS[key]) : HOME();
    else s = path.resolve(HOME(), s);
  }
  try { if (fs.statSync(s).isDirectory()) return s; } catch { /* non esiste */ }
  return null;
}

const extOf = p => path.extname(p).toLowerCase();
const fmtDate = ms => new Date(ms).toISOString().slice(0, 10);
const fmtSize = n => n >= 2 ** 30 ? (n / 2 ** 30).toFixed(2) + ' GB' : n >= 2 ** 20 ? (n / 2 ** 20).toFixed(1) + ' MB' : n >= 1024 ? Math.round(n / 1024) + ' KB' : n + ' B';
const sanitizeName = s => String(s || '').replace(/[<>:"/\\|?*\x00-\x1f]/g, '_').replace(/[. ]+$/, '').trim();

const kindFolder = file => {
  const e = extOf(file);
  if (IMG_EXT.includes(e)) return 'Immagini';
  if (VID_EXT.includes(e)) return 'Video';
  if (DOC_EXT.includes(e)) return 'Documenti';
  if (PDF_EXT.includes(e)) return 'PDF';
  if (SHEET_EXT.includes(e)) return 'Fogli di calcolo';
  if (AUDIO_EXT.includes(e)) return 'Audio';
  if (ARCHIVE_EXTS.includes(e)) return 'Archivi';
  if (EXE_EXTS.includes(e)) return 'Programmi';
  if (TEXT_EXTS.has(e)) return 'Documenti';
  return 'Altro';
};

// Cartelle standard esistenti per un oggetto.
function searchDirs(obj, args) {
  if (args && args.cartella) {
    const d = resolveDir(args.cartella);
    if (d) return [d];
  }
  const def = OBJECTS[obj];
  return def.folders.map(f => path.join(HOME(), f)).filter(d => { try { return fs.statSync(d).isDirectory(); } catch { return false; } });
}
function baseDir(obj, args) {
  if (args && args.cartella) return resolveDir(args.cartella);
  const def = OBJECTS[obj];
  const d = def.base ? path.join(HOME(), def.base) : HOME();
  try { return fs.statSync(d).isDirectory() ? d : HOME(); } catch { return HOME(); }
}

// Scansione ricorsiva con limiti di profondita', numero file e tempo.
function walk(dir, { maxDepth = 4, limit = 4000, budgetMs = 6000 } = {}) {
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
        if (depth + 1 > maxDepth) continue;
        if (e.name.startsWith('.') || SKIP_DIRS.has(e.name.toLowerCase())) continue;
        stack.push({ dir: full, depth: depth + 1 });
      } else if (e.isFile()) {
        try { const st = fs.statSync(full); out.push({ path: full, name: e.name, ext: extOf(e.name), size: st.size, mtimeMs: st.mtimeMs }); } catch { /* saltato */ }
      }
    }
  }
  return out;
}

function matches(obj, file) {
  const def = OBJECTS[obj];
  if (def.all) return true;
  if (def.project) return CODE_EXTS.includes(file.ext) || ['.json', '.toml', '.txt'].includes(file.ext) && /^(package\.json|requirements\.txt|pyproject\.toml)$/i.test(file.name);
  return def.exts.includes(file.ext);
}

const insideGenerated = (base, p) => {
  const rel = path.relative(base, p).split(path.sep);
  return rel.length > 1 && ['Organizzati', 'Archivio', 'Duplicati'].includes(rel[0]);
};

function collect(obj, args, dirs) {
  const def = OBJECTS[obj];
  const list = [];
  for (const dir of dirs) {
    for (const f of walk(dir, { maxDepth: 4, limit: 3000 })) {
      if (insideGenerated(dir, f.path)) continue;
      if (def.duplicate || def.old) { if (f.size > 0) list.push(f); continue; }
      if (!matches(obj, f)) continue;
      if (args && args.testo) {
        const q = String(args.testo).toLowerCase();
        if (!f.name.toLowerCase().includes(q)) continue;
      }
      list.push(f);
    }
  }
  const seen = new Set();
  return list.filter(f => (seen.has(f.path) ? false : (seen.add(f.path), true)));
}

const hashFile = p => new Promise(resolve => {
  const h = crypto.createHash('sha256');
  const s = fs.createReadStream(p);
  s.on('data', d => h.update(d));
  s.on('error', () => resolve(null));
  s.on('end', () => resolve(h.digest('hex')));
});

async function findDuplicates(files) {
  const bySize = new Map();
  for (const f of files) {
    if (f.size > 300 * 2 ** 20) continue;
    if (!bySize.has(f.size)) bySize.set(f.size, []);
    bySize.get(f.size).push(f);
  }
  const groups = [];
  for (const same of bySize.values()) {
    if (same.length < 2) continue;
    const byHash = new Map();
    for (const f of same) {
      const h = await hashFile(f.path);
      if (!h) continue;
      if (!byHash.has(h)) byHash.set(h, []);
      byHash.get(h).push(f);
    }
    for (const g of byHash.values()) if (g.length > 1) groups.push(g);
  }
  return groups;
}

function oldFiles(files, giorni) {
  const cut = Date.now() - (Number.isFinite(Number(giorni)) ? Number(giorni) : 365) * 86400e3;
  return files.filter(f => f.mtimeMs < cut);
}

function uniqueDest(to) {
  if (!fs.existsSync(to)) return to;
  const dir = path.dirname(to), ext = path.extname(to), stem = path.basename(to, ext);
  for (let i = 2; ; i++) {
    const p = path.join(dir, `${stem} (${i})${ext}`);
    if (!fs.existsSync(p)) return p;
  }
}

async function confirm(s, text) {
  if (!s || typeof s.request !== 'function') return false;
  const ok = await s.request({ type: 'confirm_request', command: text }, 120000);
  return !!ok;
}

const rowOf = f => ({ path: f.path, name: f.name, size: f.size, sizeText: fmtSize(f.size), modified: fmtDate(f.mtimeMs) });

// --- Azioni ---

async function cerca(obj, { args }) {
  const def = OBJECTS[obj];
  const dirs = searchDirs(obj, args);
  if (!dirs.length) return { ok: false, error: `Nessuna cartella trovata per ${def.label}. Indica "cartella".` };
  let files = collect(obj, args, dirs);
  let groups = null;
  if (def.duplicate) {
    groups = await findDuplicates(files);
    const copies = groups.reduce((n, g) => n + g.length - 1, 0);
    const wasted = groups.reduce((n, g) => n + (g.length - 1) * g[0].size, 0);
    return {
      ok: true, count: groups.length, copies, wasted, wastedText: fmtSize(wasted),
      message: groups.length ? `${groups.length} gruppi di duplicati (${copies} copie in più, ${fmtSize(wasted)}).` : 'Nessun file duplicato trovato.',
      groups: groups.slice(0, 15).map(g => g.map(rowOf)),
    };
  }
  if (def.old) {
    files = oldFiles(files, args && args.giorni);
    files.sort((a, b) => a.mtimeMs - b.mtimeMs);
    return {
      ok: true, count: files.length,
      message: files.length ? `${files.length} file più vecchi di ${Number(args && args.giorni) || 365} giorni.` : 'Nessun file vecchio trovato.',
      files: files.slice(0, Math.min(Number(args && args.limite) || 30, 60)).map(rowOf),
    };
  }
  const testo = args && args.contenuto ? String(args.contenuto).toLowerCase() : '';
  if (testo) {
    const found = [];
    let read = 0;
    for (const f of files) {
      if (found.length >= 30 || read >= 400) break;
      const e = extOf(f.name);
      if (!TEXT_EXTS.has(e) || f.size > 1024 * 1024) continue;
      read++;
      try {
        const text = fs.readFileSync(f.path, 'utf8');
        if (text.toLowerCase().includes(testo)) found.push(f);
      } catch { /* non leggibile */ }
    }
    return {
      ok: true, count: found.length,
      message: found.length ? `${found.length} file contengono "${args.contenuto}".` : `Nessun file ${def.label} con il testo "${args.contenuto}".`,
      files: found.slice(0, Math.min(Number(args && args.limite) || 30, 60)).map(rowOf),
    };
  }
  const total = files.reduce((n, f) => n + f.size, 0);
  files.sort((a, b) => b.mtimeMs - a.mtimeMs);
  return {
    ok: true, count: files.length, totalBytes: total, totalText: fmtSize(total),
    message: files.length ? `${files.length} ${def.label} trovati (${fmtSize(total)}) in ${dirs.map(d => path.basename(d)).join(', ')}.` : `Nessun file ${def.label} trovato.`,
    files: files.slice(0, Math.min(Number(args && args.limite) || 25, 60)).map(rowOf),
  };
}

async function eseguiSpostamenti(s, plan, azione) {
  if (!plan.length) return { ok: false, error: 'Nessun file da spostare' };
  const preview = plan.slice(0, 12).map(p => `${p.from} -> ${p.to}`).join('\n');
  const ok = await confirm(s, `${azione} ${plan.length} file?\n${preview}${plan.length > 12 ? `\n… e altri ${plan.length - 12}` : ''}`);
  if (!ok) return { ok: false, error: 'The user did not authorize this change' };
  const done = [];
  const failed = [];
  for (const p of plan) {
    try {
      await fsp.mkdir(path.dirname(p.to), { recursive: true });
      const dest = uniqueDest(p.to);
      await fsp.rename(p.from, dest);
      done.push({ from: p.from, to: dest });
    } catch (e) { failed.push({ from: p.from, error: e.message }); }
  }
  if (done.length) pushUndo(memDir(), { kind: 'moves', label: azione, moves: done });
  return {
    ok: done.length > 0, moved: done.length, failed: failed.length, undo: done.length > 0,
    message: `${azione}: ${done.length} file spostati${failed.length ? `, ${failed.length} non riusciti` : ''}.`,
    ...(failed.length ? { errors: failed.slice(0, 10) } : {}),
    preview: done.slice(0, 20).map(p => `${p.from} -> ${p.to}`),
  };
}

async function organizza(obj, { s, args }) {
  const def = OBJECTS[obj];
  const dirs = searchDirs(obj, args);
  if (!dirs.length) return { ok: false, error: `Nessuna cartella trovata per ${def.label}. Indica "cartella".` };
  const base = baseDir(obj, args);
  let files = collect(obj, args, dirs);
  if (!files.length) return { ok: true, count: 0, message: `Nessun file ${def.label} da organizzare.` };
  const perAnno = args && args.per === 'anno';
  const targets = [];
  if (def.duplicate) {
    const groups = await findDuplicates(files);
    for (const g of groups) for (const f of g.slice(1)) targets.push({ f, to: path.join(base, 'Duplicati', f.name) });
  } else if (def.old) {
    for (const f of oldFiles(files, args && args.giorni)) targets.push({ f, to: path.join(base, 'Archivio', 'File vecchi', f.name) });
  } else {
    for (const f of files) {
      const sub = perAnno ? String(new Date(f.mtimeMs).getFullYear()) : (obj === 'download' ? kindFolder(f.name) : def.folder);
      targets.push({ f, to: path.join(base, 'Organizzati', sub, f.name) });
    }
  }
  const plan = targets.filter(t => t.f.path !== path.resolve(t.to)).map(t => ({ from: t.f.path, to: t.to }));
  if (!plan.length) return { ok: true, count: 0, message: 'I file sono già organizzati.' };
  if (!(args && args.esegui === true)) {
    return {
      ok: true, dryRun: true, count: plan.length,
      message: `Anteprima: ${plan.length} file verrebbero spostati in ${path.join(base, 'Organizzati')}. Per eseguire aggiungi "esegui": true.`,
      preview: plan.slice(0, 20).map(p => `${p.from} -> ${p.to}`),
    };
  }
  return eseguiSpostamenti(s, plan, 'Organizza');
}

async function archivia(obj, { s, args }) {
  const def = OBJECTS[obj];
  const dirs = searchDirs(obj, args);
  if (!dirs.length) return { ok: false, error: `Nessuna cartella trovata per ${def.label}. Indica "cartella".` };
  const base = baseDir(obj, args);
  const destInput = args && args.destinazione ? resolveDir(args.destinazione) : null;
  const dest = destInput || path.join(base, 'Archivio', def.folder || def.label.replace(/^./, c => c.toUpperCase()));
  let files = collect(obj, args, dirs);
  if (def.duplicate) {
    const groups = await findDuplicates(files);
    files = groups.flatMap(g => g.slice(1));
  } else if (def.old) {
    files = oldFiles(files, args && args.giorni);
  }
  if (!files.length) return { ok: true, count: 0, message: `Nessun file ${def.label} da archiviare.` };
  const perAnno = args && args.per === 'anno';
  const plan = files.map(f => ({ from: f.path, to: path.join(dest, perAnno ? String(new Date(f.mtimeMs).getFullYear()) : '', f.name) }))
    .filter(p => p.from !== path.resolve(p.to));
  if (!plan.length) return { ok: true, count: 0, message: 'I file sono già in archivio.' };
  if (!(args && args.esegui === true)) {
    return {
      ok: true, dryRun: true, count: plan.length,
      message: `Anteprima: ${plan.length} file verrebbero spostati in ${dest}. Per eseguire aggiungi "esegui": true.`,
      preview: plan.slice(0, 20).map(p => `${p.from} -> ${p.to}`),
    };
  }
  return eseguiSpostamenti(s, plan, 'Archivia');
}

async function rinomina(obj, { s, args }) {
  const def = OBJECTS[obj];
  const plan = [];
  if (args && args.file) {
    const from = resolveDir(args.cartella) ? path.resolve(resolveDir(args.cartella), args.file) : path.resolve(expandFile(args.file));
    if (!fs.existsSync(from)) return { ok: false, error: `File non trovato: ${args.file}` };
    if (!args.nuovo_nome) return { ok: false, error: 'Indica "nuovo_nome"' };
    const nn = sanitizeName(path.basename(String(args.nuovo_nome)));
    if (!nn) return { ok: false, error: 'Nome non valido' };
    const to = path.join(path.dirname(from), path.extname(nn) ? nn : nn + path.extname(from));
    if (from === to) return { ok: true, count: 0, message: 'Il nome è già quello richiesto.' };
    plan.push({ from, to });
  } else {
    const dirs = searchDirs(obj, args);
    if (!dirs.length) return { ok: false, error: `Nessuna cartella trovata per ${def.label}. Indica "cartella".` };
    const files = collect(obj, args, dirs).sort((a, b) => a.mtimeMs - b.mtimeMs);
    if (!files.length) return { ok: true, count: 0, message: `Nessun file ${def.label} da rinominare.` };
    const schema = String((args && args.schema) || '{data}-{nome}');
    files.forEach((f, i) => {
      const ext = path.extname(f.name);
      const stem = path.basename(f.name, ext);
      const nn = sanitizeName(schema
        .replace(/\{n\}/g, String(i + 1).padStart(2, '0'))
        .replace(/\{data\}/g, fmtDate(f.mtimeMs))
        .replace(/\{nome\}/g, stem));
      if (!nn) return;
      plan.push({ from: f.path, to: path.join(path.dirname(f.path), nn + ext) });
    });
  }
  const real = plan.filter(p => p.from !== p.to);
  if (!real.length) return { ok: true, count: 0, message: 'Nessun file da rinominare.' };
  if (!(args && args.esegui === true)) {
    return {
      ok: true, dryRun: true, count: real.length,
      message: `Anteprima: ${real.length} file verrebbero rinominati. Per eseguire aggiungi "esegui": true.`,
      preview: real.slice(0, 20).map(p => `${p.from} -> ${p.to}`),
    };
  }
  const ok = await confirm(s, `Rinominare ${real.length} file?\n${real.slice(0, 12).map(p => `${path.basename(p.from)} -> ${path.basename(p.to)}`).join('\n')}`);
  if (!ok) return { ok: false, error: 'The user did not authorize this change' };
  const done = [];
  const failed = [];
  for (const p of real) {
    try { const dest = uniqueDest(p.to); await fsp.rename(p.from, dest); done.push({ from: p.from, to: dest }); }
    catch (e) { failed.push({ from: p.from, error: e.message }); }
  }
  if (done.length) pushUndo(memDir(), { kind: 'moves', label: 'Rinomina', moves: done });
  return {
    ok: done.length > 0, renamed: done.length, failed: failed.length, undo: done.length > 0,
    message: `Rinominati ${done.length} file${failed.length ? `, ${failed.length} non riusciti` : ''}.`,
    ...(failed.length ? { errors: failed.slice(0, 10) } : {}),
    preview: done.slice(0, 20).map(p => `${p.from} -> ${p.to}`),
  };
}

function expandFile(p) {
  let s = String(p || '').trim();
  if (s === '~' || s.startsWith('~/') || s.startsWith('~\\')) s = path.join(HOME(), s.slice(1));
  return path.isAbsolute(s) ? s : path.resolve(HOME(), s);
}

const NOT_TEXT_SUMMARY = {
  foto: 'Solo elenco e metadati: il contenuto delle immagini non viene analizzato.',
  video: 'Solo elenco e metadati: serve la trascrizione per il contenuto.',
  pdf: 'Solo elenco e metadati: il testo dei PDF non viene estratto.',
  fogli_calcolo: 'Solo elenco e metadati: i file Excel/ODS non vengono letti (CSV sì per il testo).',
  file_audio: 'Solo elenco e metadati: serve la trascrizione per il contenuto.',
};

async function riassumi(obj, { args }) {
  const def = OBJECTS[obj];
  const dirs = searchDirs(obj, args);
  if (!dirs.length) return { ok: false, error: `Nessuna cartella trovata per ${def.label}. Indica "cartella".` };
  const files = collect(obj, args, dirs);
  const total = files.reduce((n, f) => n + f.size, 0);
  const base = { ok: true, count: files.length, totalBytes: total, totalText: fmtSize(total), folders: dirs.map(d => path.basename(d)) };
  if (def.duplicate) {
    const groups = await findDuplicates(files);
    const copies = groups.reduce((n, g) => n + g.length - 1, 0);
    const wasted = groups.reduce((n, g) => n + (g.length - 1) * g[0].size, 0);
    return { ...base, groups: groups.length, copies, wasted, wastedText: fmtSize(wasted),
      message: `${files.length} file esaminati: ${groups.length} gruppi di duplicati, ${copies} copie in più, ${fmtSize(wasted)} occupati inutilmente.` };
  }
  if (def.old) {
    const old = oldFiles(files, args && args.giorni);
    const oldBytes = old.reduce((n, f) => n + f.size, 0);
    return { ...base, oldCount: old.length, oldBytes, oldText: fmtSize(oldBytes),
      message: `${old.length} file più vecchi di ${Number(args && args.giorni) || 365} giorni, per ${fmtSize(oldBytes)}.`,
      files: old.slice(0, 25).map(rowOf) };
  }
  const byExt = {};
  for (const f of files) byExt[f.ext || '(senza estensione)'] = (byExt[f.ext || '(senza estensione)'] || 0) + 1;
  const sorted = [...files].sort((a, b) => b.mtimeMs - a.mtimeMs);
  const out = { ...base, byExt, newest: sorted.slice(0, 10).map(rowOf), oldest: sorted.slice(-5).map(rowOf) };
  // Estratti dei file di testo piccoli, cosi' il modello puo' riassumere il contenuto.
  const excerpts = [];
  for (const f of sorted) {
    if (excerpts.length >= 3) break;
    if (!TEXT_EXTS.has(f.ext) || f.size > 256 * 1024) continue;
    try { excerpts.push({ name: f.name, text: fs.readFileSync(f.path, 'utf8').slice(0, 2000) }); } catch { /* non leggibile */ }
  }
  if (excerpts.length) out.excerpts = excerpts;
  out.note = NOT_TEXT_SUMMARY[obj] || (obj === 'download' ? 'Elenco dei download per tipo e dimensione.' : obj === 'progetti' ? 'Elenco dei file di progetto ed estratti dei file di testo.' : undefined);
  out.message = `${files.length} ${def.label} (${fmtSize(total)}), ${Object.keys(byExt).length} tipi di file.${out.note ? ' ' + out.note : ''}`;
  return out;
}

// --- Mappa id -> handler ---
export const handlers = {};
for (const obj of Object.keys(OBJECTS)) {
  handlers[`file.cerca.${obj}`] = ctx => cerca(obj, ctx);
  handlers[`file.organizza.${obj}`] = ctx => organizza(obj, ctx);
  handlers[`file.rinomina.${obj}`] = ctx => rinomina(obj, ctx);
  handlers[`file.archivia.${obj}`] = ctx => archivia(obj, ctx);
  handlers[`file.riassumi.${obj}`] = ctx => riassumi(obj, ctx);
}
