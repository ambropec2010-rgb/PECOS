// Categoria File: riassunto del contenuto di video e file audio tramite Whisper (se installato).
// Senza Whisper restituisce l'elenco dei file e spiega come installarlo.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFile, execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { HOME } from './file.js';
import * as edge from '../tts/edge.js';

const IS_WIN = process.platform === 'win32';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const WC_DIR = path.join(ROOT, 'tts', 'whisper');
const WC_BIN = IS_WIN ? path.join(WC_DIR, 'Release', 'whisper-cli.exe') : path.join(WC_DIR, 'whisper-cli');
const WC_MODELS = ['ggml-small-q5_1.bin', 'ggml-base.bin', 'ggml-small.bin'].map(n => path.join(WC_DIR, 'models', n));
export function whisperCpp() {
  const model = WC_MODELS.find(f => { try { return fs.statSync(f).size > 1024 * 1024; } catch { return false; } });
  return fs.existsSync(WC_BIN) && model ? { bin: WC_BIN, model } : null;
}

const VID = ['.mp4', '.mkv', '.avi', '.mov', '.wmv', '.webm', '.flv', '.m4v'];
const AUD = ['.mp3', '.wav', '.flac', '.aac', '.ogg', '.m4a', '.wma', '.opus'];
const MAX_FILES = 40;

const run = (cmd, args, timeout = 180000) => new Promise(res => {
  execFile(cmd, args, { timeout, windowsHide: true, maxBuffer: 8 * 1024 * 1024 }, (e, out, err) => res({ ok: !e, out: String(out || ''), err: String(err || '') }));
});

let whisperCache;
export function whisperAvailable() {
  if (whisperCache !== undefined) return whisperCache;
  if (whisperCpp()) return (whisperCache = 'whisper_cpp');
  try { execFileSync('whisper', ['--help'], { stdio: 'ignore', windowsHide: true, timeout: 5000 }); return (whisperCache = 'whisper'); } catch {}
  try { execFileSync(edge.PY, ['-c', 'import faster_whisper'], { stdio: 'ignore', windowsHide: true, timeout: 8000 }); return (whisperCache = 'faster_whisper'); } catch {}
  return (whisperCache = null);
}

function dirsFor(kind) {
  const names = kind === 'video' ? ['Videos', 'Downloads', 'Desktop'] : ['Music', 'Downloads', 'Desktop', 'Videos'];
  const home = HOME();
  return names.map(n => path.join(home, n)).filter(d => { try { return fs.statSync(d).isDirectory(); } catch { return false; } });
}

function collect(dirs, exts) {
  const out = [];
  const deadline = Date.now() + 4000;
  for (const dir of dirs) {
    const stack = [{ d: dir, depth: 0 }];
    while (stack.length && out.length < MAX_FILES && Date.now() < deadline) {
      const { d, depth } = stack.pop();
      let ents;
      try { ents = fs.readdirSync(d, { withFileTypes: true }); } catch { continue; }
      for (const e of ents) {
        if (out.length >= MAX_FILES) break;
        const full = path.join(d, e.name);
        if (e.isDirectory()) { if (depth < 2 && !e.name.startsWith('.') && e.name !== 'node_modules') stack.push({ d: full, depth: depth + 1 }); continue; }
        if (e.isFile() && exts.includes(path.extname(e.name).toLowerCase())) {
          try { const st = fs.statSync(full); out.push({ path: full, name: e.name, size: st.size, modified: new Date(st.mtimeMs).toISOString().slice(0, 10) }); } catch {}
        }
      }
    }
  }
  return out;
}

export async function transcribe(file, { lang = 'it' } = {}) {
  const safeLang = ['it', 'en', 'es'].includes(String(lang)) ? String(lang) : 'it';
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ultron-trascr-'));
  try {
    const wav = path.join(tmp, 'audio.wav');
    const cut = await run('ffmpeg', ['-y', '-i', file, '-vn', '-t', '1800', '-ac', '1', '-ar', '16000', wav], 180000);
    if (!cut.ok || !fs.existsSync(wav)) return { ok: false, error: 'ffmpeg non è riuscito a leggere l audio (è installato?)' };
    const engine = whisperAvailable();
    if (engine === 'whisper_cpp') {
      const wc = whisperCpp();
      const outBase = path.join(tmp, 'trascr');
      const w = await run(wc.bin, ['-m', wc.model, '-f', wav, '-l', safeLang, '-nt', '-otxt', '-of', outBase], 600000);
      const txt = `${outBase}.txt`;
      if (!w.ok || !fs.existsSync(txt)) return { ok: false, error: (w.err || 'Whisper non è riuscito a trascrivere').slice(-200) };
      return { ok: true, text: fs.readFileSync(txt, 'utf8').trim(), engine };
    }
    if (engine === 'whisper') {
      const outDir = path.join(tmp, 'txt');
      fs.mkdirSync(outDir, { recursive: true });
      const w = await run('whisper', [wav, '--model', 'base', '--language', safeLang, '--output_format', 'txt', '--output_dir', outDir], 600000);
      const txt = path.join(outDir, 'audio.txt');
      if (!w.ok || !fs.existsSync(txt)) return { ok: false, error: (w.err || 'Whisper non è riuscito a trascrivere').slice(-200) };
      return { ok: true, text: fs.readFileSync(txt, 'utf8').trim(), engine };
    }
    // faster-whisper: script Python breve in un file temporaneo.
    const py = path.join(tmp, 'trascrivi.py');
    fs.writeFileSync(py, [
      'import sys',
      'from faster_whisper import WhisperModel',
      'model = WhisperModel("base", device="cpu")',
      `segments, _ = model.transcribe(sys.argv[1], language="${safeLang}")`,
      'print(" ".join(s.text.strip() for s in segments))',
    ].join('\n'), 'utf8');
    const w = await run(edge.PY, [py, wav], 600000);
    if (!w.ok) return { ok: false, error: (w.err || 'faster-whisper non è riuscito a trascrivere').slice(-200) };
    return { ok: true, text: w.out.trim() };
  } finally {
    try { fs.rmSync(tmp, { recursive: true, force: true }); } catch {}
  }
}

async function riassumi(kind, { args }) {
  const exts = kind === 'video' ? VID : AUD;
  const label = kind === 'video' ? 'video' : 'file audio';
  let files;
  if (args && args.file) {
    const full = path.isAbsolute(String(args.file)) ? String(args.file) : path.resolve(HOME(), String(args.file));
    if (!fs.existsSync(full)) return { ok: false, error: `File non trovato: ${args.file}` };
    const st = fs.statSync(full);
    files = [{ path: full, name: path.basename(full), size: st.size, modified: new Date(st.mtimeMs).toISOString().slice(0, 10) }];
  } else {
    const dirs = dirsFor(kind);
    if (!dirs.length) return { ok: false, error: `Nessuna cartella standard trovata per i ${label}.` };
    files = collect(dirs, exts);
  }
  if (!files.length) return { ok: true, count: 0, message: `Nessun ${label} trovato in Documenti, Download, Desktop${kind === 'video' ? ', Video' : ', Musica'}.`, files: [] };
  const sorted = files.slice().sort((a, b) => b.size - a.size);
  const engine = whisperAvailable();
  const base = { ok: true, count: files.length, files: sorted.slice(0, 15), filesText: sorted.slice(0, 15).map(f => f.name).join(', ') };
  if (!engine) {
    return {
      ...base,
      transcribed: false,
      message: `${files.length} ${label} trovati (${sorted.slice(0, 5).map(f => f.name).join(', ')}${files.length > 5 ? '…' : ''}). Per il contenuto serve Whisper: installalo con "${edge.PY} -m pip install --user openai-whisper" (oppure faster-whisper) e riprova.`,
    };
  }
  // Trascrive i file indicati, oppure il piu grande (fino a 2 file).
  const want = args && args.limit ? Math.max(1, Math.min(3, Number(args.limit) || 1)) : (args && args.file ? 1 : 1);
  const transcripts = [];
  for (const f of sorted.slice(0, want)) {
    const t = await transcribe(f.path);
    if (t.ok) transcripts.push({ name: f.name, text: t.text.slice(0, 4000) });
    else transcripts.push({ name: f.name, error: t.error });
  }
  const first = transcripts.find(t => t.text);
  return {
    ...base,
    transcribed: !!first,
    transcripts,
    message: first
      ? `Trascrizione di ${first.name} (${first.text.length} caratteri): ${first.text.slice(0, 600)}${first.text.length > 600 ? '…' : ''}`
      : `Trascrizione non riuscita: ${transcripts.map(t => t.error).filter(Boolean).join('; ') || 'nessun testo'}.`,
  };
}

export const handlers = {
  'file.riassumi.video': ctx => riassumi('video', ctx),
  'file.riassumi.file_audio': ctx => riassumi('audio', ctx),
};
