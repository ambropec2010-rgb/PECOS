// Estensioni Studio Video AI: libreria musica locale (#61), preset personaggi ricorrenti (#62),
// generatore 3 varianti miniature YouTube (#64) e coda Batch multi-video (#66).
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { writeJsonAtomicSync } from './atomic.js';

const fileOf = memDir => path.join(memDir, 'studio-ext.json');

function load(memDir) {
  try {
    const j = JSON.parse(fs.readFileSync(fileOf(memDir), 'utf8'));
    if (j && typeof j === 'object') {
      return {
        presets: Array.isArray(j.presets) ? j.presets : [],
        batch: Array.isArray(j.batch) ? j.batch : [],
      };
    }
  } catch {}
  return { presets: [], batch: [] };
}

function save(memDir, data) {
  writeJsonAtomicSync(fileOf(memDir), {
    presets: data.presets.slice(0, 25),
    batch: data.batch.slice(0, 30),
  });
}

// #61: Tracce audio locali in shorts/music/
export function listLocalMusic(shortsDir) {
  const dir = path.join(shortsDir, 'music');
  try {
    fs.mkdirSync(dir, { recursive: true });
    return fs.readdirSync(dir)
      .filter(f => /\.(mp3|wav|m4a|ogg|flac)$/i.test(f))
      .map(name => ({ name, path: path.join(dir, name) }));
  } catch { return []; }
}

// #62: Preset di stile e personaggi ricorrenti
export function saveCharacterPreset(memDir, { name, style = 'cute 3D cartoon', characters = [] } = {}) {
  const cleanName = String(name || '').trim().slice(0, 60);
  if (!cleanName) return { ok: false, error: 'Dai un nome al preset.' };
  const data = load(memDir);
  const preset = {
    id: crypto.randomBytes(4).toString('hex'),
    name: cleanName,
    style: String(style || 'cute 3D cartoon').slice(0, 120),
    characters: Array.isArray(characters) ? characters.slice(0, 3) : [],
    createdAt: Date.now(),
  };
  data.presets.unshift(preset);
  save(memDir, data);
  return { ok: true, preset, presets: data.presets };
}

export function removeCharacterPreset(memDir, id) {
  const data = load(memDir);
  data.presets = data.presets.filter(p => p.id !== String(id || ''));
  save(memDir, data);
  return { ok: true, presets: data.presets };
}

// #66: Coda Batch multi-video
export function enqueueBatch(memDir, items = []) {
  const data = load(memDir);
  const added = [];
  for (const raw of (Array.isArray(items) ? items : []).slice(0, 10)) {
    const prompt = String(typeof raw === 'string' ? raw : raw?.prompt || '').trim().slice(0, 1000);
    if (!prompt) continue;
    const job = {
      id: crypto.randomBytes(4).toString('hex'),
      prompt,
      ratio: raw?.ratio === '16:9' ? '16:9' : '9:16',
      duration: Math.max(4, Math.min(60, Math.round(Number(raw?.duration) || 10))),
      lang: ['it', 'en', 'es'].includes(raw?.lang) ? raw.lang : 'it',
      status: 'queued',
      createdAt: Date.now(),
    };
    data.batch.push(job);
    added.push(job);
  }
  if (!added.length) return { ok: false, error: 'Inserisci almeno un\'idea per la coda batch.' };
  save(memDir, data);
  return { ok: true, added, batch: data.batch };
}

export function popNextBatch(memDir) {
  const data = load(memDir);
  const next = data.batch.find(x => x.status === 'queued');
  if (!next) return null;
  next.status = 'started';
  next.startedAt = Date.now();
  save(memDir, data);
  return next;
}

export function clearDoneBatch(memDir) {
  const data = load(memDir);
  data.batch = data.batch.filter(x => x.status === 'queued');
  save(memDir, data);
  return { ok: true, batch: data.batch };
}

// #64: Genera 3 varianti strutturate di concetti per miniature YouTube ad alto CTR
export function buildThumbnailIdeas(topic) {
  const t = String(topic || '').trim() || 'Il tuo video';
  const short = t.split(/\s+/).slice(0, 4).join(' ').toUpperCase();
  return [
    { variant: 'Curiosità / Shock', headline: `NON CI CREDI!`, sub: short, palette: ['#ff2d2d', '#ffcf4d'], visual: `Primo piano espressivo + freccia rossa verso ${t}` },
    { variant: 'Prima vs Dopo', headline: `PRIMA → DOPO`, sub: short, palette: ['#3fcf8e', '#0b1018'], visual: `Schermo diviso a metà con confronto netto su ${t}` },
    { variant: 'Segreto / Numero', headline: `3 SEGRETI`, sub: short, palette: ['#5ef2ff', '#1a0b2e'], visual: `Sfondo scuro ad alto contrasto con soggetto illuminato al neon: ${t}` },
  ];
}

export function studioExtStatus(memDir, shortsDir) {
  const d = load(memDir);
  return {
    presets: d.presets,
    batch: d.batch,
    music: shortsDir ? listLocalMusic(shortsDir) : [],
  };
}
