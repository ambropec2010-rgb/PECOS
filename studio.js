// Studio Video AI Cinematografico Locale (RTX 5070 Ti):
// Ollama (Regista AI) scrive lo storyboard fotorealistico 3D con il vocabolario cinematografico
// completo (camera, lenti, luci, atmosfera, fisica, texture PBR, negative prompt).
// ComfyUI + Wan 2.2 T2V-A14B (GGUF Q4_K_M + LightX2V 4-step) genera veri clip video 3D
// fotorealistici sulla GPU locale, gratis e senza chiavi API.
// Edge TTS + ffmpeg completano doppiaggio opzionale, sound design, color grading HD e montaggio.
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFile, execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import * as shorts from './shorts.js';
import * as edge from './tts/edge.js';
import { writeJsonAtomicSync } from './lib/atomic.js';
import * as director from './lib/cinema-director.js';
import * as comfy from './lib/comfyui.js';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const JOBS_FILE = path.join(ROOT, 'memory', 'studio-jobs.json');
const WORK = path.join(ROOT, 'workspace', 'studio');
const MAX_JOBS = 12;
const MAX_SECONDS = 60;
const OLLAMA = (process.env.ULTRON_OLLAMA_URL || 'http://127.0.0.1:11434').replace(/\/$/, '');
const ACTIONS = new Set(['wave', 'jump', 'dance', 'point', 'walk', 'run', 'drive', 'action', 'none']);
const LANG_INFO = {
  it: { name: 'italiano', female: 'it-IT-IsabellaNeural', male: 'it-IT-DiegoNeural' },
  en: { name: 'English', female: 'en-US-AriaNeural', male: 'en-US-GuyNeural' },
  es: { name: 'español', female: 'es-ES-ElviraNeural', male: 'es-ES-AlvaroNeural' },
};

let notifier = null;
export function setNotifier(fn) { notifier = typeof fn === 'function' ? fn : null; }

let JOBS = [];
try {
  const saved = JSON.parse(fs.readFileSync(JOBS_FILE, 'utf8'));
  if (Array.isArray(saved)) JOBS = saved.slice(0, MAX_JOBS);
  for (const j of JOBS) if (j.status === 'running') { j.status = 'error'; j.error = 'Interrotto dal riavvio di ULTRON.'; }
} catch { /* primo avvio */ }

function save() {
  try { writeJsonAtomicSync(JOBS_FILE, JOBS.slice(0, MAX_JOBS)); } catch {}
}

let ffCache = null;
function ffmpegOk() {
  if (ffCache != null) return ffCache;
  try { execFileSync('ffmpeg', ['-version'], { stdio: 'ignore', windowsHide: true, timeout: 8000 }); ffCache = true; }
  catch { ffCache = false; }
  return ffCache;
}

export function cinemaPresets() {
  return director.listPresets();
}

export async function ensureEngine() {
  return comfy.ensureComfyRunning();
}

// Stato per il pannello YouTube / Studio.
export function status() {
  const setup = comfy.inspectLocalSetup();
  return {
    tools: {
      script: 'Ollama Regista AI',
      video: setup.modelsReady ? 'Wan 2.2 14B (RTX 5070 Ti)' : (setup.installed ? 'Wan 2.2 (modelli in preparazione)' : 'ComfyUI non installato'),
      voice: edge.available() ? 'Edge TTS' : 'non disponibile',
      cut: ffmpegOk() ? 'ffmpeg HD 24fps' : 'non disponibile',
    },
    engine: {
      name: 'Wan 2.2 T2V-A14B Local Cinema',
      ...setup,
      presets: director.listPresets(),
    },
    active: JOBS.some(j => j.status === 'running'),
    jobs: JOBS.slice(0, 6).map(j => ({
      ...j,
      steps: (j.steps || []).map(s => ({ ...s, text: String(s.text || '').slice(0, 2200) })),
    })),
    history: JOBS.filter(j => j.status === 'done' && j.video).map(j => ({
      id: j.id, title: j.title, prompt: j.prompt, date: j.finishedAt || j.createdAt,
      duration: j.duration || null, ratio: j.ratio, music: !!j.music, video: j.video,
      thumb: j.video.thumb || null, lang: j.lang || 'it', subs: !!j.subs,
      preset: j.preset || 'auto', voiceover: j.voiceover !== false,
    })),
  };
}

function parseJson(text) {
  const s = String(text || '');
  const a = s.indexOf('{'), b = s.lastIndexOf('}');
  if (a < 0 || b <= a) return null;
  try { const j = JSON.parse(s.slice(a, b + 1)); return j && typeof j === 'object' ? j : null; } catch { return null; }
}
const slug = s => String(s || '').toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 28) || 'video';
const cleanLine = s => String(s || '').replace(/[\r\n]+/g, ' ').replace(/\s+/g, ' ').trim();

function run(cmd, args, opts = {}) {
  return new Promise(resolve => {
    execFile(cmd, args, { windowsHide: true, timeout: 300000, maxBuffer: 12 * 1024 * 1024, ...opts }, (err, stdout, stderr) => {
      resolve({ ok: !err, stdout: String(stdout || ''), stderr: String(stderr || ''), error: err ? err.message : '' });
    });
  });
}

function modelName() {
  try {
    const p = JSON.parse(fs.readFileSync(path.join(ROOT, 'memory', 'prefs.json'), 'utf8'));
    if (p.model && !/^gemini-/.test(p.model)) return p.model;
  } catch {}
  return process.env.ULTRON_MODEL || 'gemma3:12b';
}

async function ollamaJson(system, user, numPredict = 1400) {
  const ac = new AbortController();
  const timer = setTimeout(() => ac.abort(), 240000);
  try {
    const res = await fetch(`${OLLAMA}/api/chat`, {
      method: 'POST', headers: { 'content-type': 'application/json' }, signal: ac.signal,
      body: JSON.stringify({
        model: modelName(), stream: false, format: 'json',
        options: { temperature: 0.78, num_predict: numPredict },
        messages: [{ role: 'system', content: system }, { role: 'user', content: user }],
      }),
    });
    if (!res.ok) throw new Error(`Ollama HTTP ${res.status}`);
    const j = await res.json();
    return String(j?.message?.content || '').trim();
  } finally { clearTimeout(timer); }
}

async function pollinationsText(prompt) {
  const res = await fetch(`https://text.pollinations.ai/${encodeURIComponent(prompt)}`, { signal: AbortSignal.timeout(120000) });
  if (!res.ok) throw new Error(`Pollinations testo HTTP ${res.status}`);
  return (await res.text()).trim();
}

async function askJson(sys, user, numPredict = 1400) {
  try { return await ollamaJson(sys, user, numPredict); }
  catch (e) {
    try { return await pollinationsText(`${sys}\n\n${user}`); }
    catch { throw new Error(`Ollama e Pollinations non rispondono (${e.message}).`); }
  }
}

const CHAR_DEFAULTS = [
  { name: 'Marco', gender: 'male', kind: 'human' },
  { name: 'Elena', gender: 'female', kind: 'human' },
  { name: 'Alex', gender: 'male', kind: 'human' },
];

function normChars(list, lang = 'it') {
  const LV = LANG_INFO[lang] || LANG_INFO.it;
  const src = Array.isArray(list) ? list.slice(0, 3) : [];
  const count = Math.max(1, src.length);
  const chars = [];
  const used = new Set();
  for (let i = 0; i < count; i++) {
    const s = src[i] || {}, d = CHAR_DEFAULTS[i] || CHAR_DEFAULTS[0];
    let name = cleanLine(s.name).slice(0, 20) || d.name;
    if (used.has(name.toLowerCase())) name = d.name;
    used.add(name.toLowerCase());
    const gender = /fem|donna|ragazza|femmina|\bf\b/i.test(String(s.gender || '')) ? 'female' : 'male';
    const extra = cleanLine(s.extra || s.look || s.appearance).slice(0, 140);
    const kind = cleanLine(s.kind || 'human').toLowerCase() || 'human';
    chars.push({
      name, gender, kind, extra,
      voice: gender === 'female' ? LV.female : LV.male,
      pitch: gender === 'female' ? 1.0 : 0.94 + (i % 2) * 0.04,
      speed: 0.98,
    });
  }
  return chars;
}

function normStory(data, prompt, n, lang = 'it', opts = {}) {
  const preset = director.pickPreset(opts.preset || data?.style, prompt);
  const chars = normChars(data?.characters, lang);
  const byName = new Map(chars.map(c => [c.name.toLowerCase(), c]));
  const rawScenes = Array.isArray(data?.scenes) ? data.scenes : [];
  const continuity = cleanLine(data?.continuity || '').slice(0, 320);
  const scenes = [];
  for (let i = 0; i < n; i++) {
    const s = rawScenes[i] || {};
    let speaker = byName.get(cleanLine(s.speaker).toLowerCase());
    if (!speaker) speaker = chars[i % chars.length];
    const line = opts.voiceover === false ? '' : cleanLine(s.line || s.narration || '').slice(0, 140);
    let action = String(s.action || 'action').toLowerCase();
    if (!ACTIONS.has(action)) action = 'action';
    const rawVisual = cleanLine(s.prompt || s.background || s.image || `${prompt}, dynamic cinematic shot ${i + 1}`);
    const camera = cleanLine(s.camera || opts.camera || preset.cameraDeck[i % preset.cameraDeck.length]).slice(0, 160);
    const lighting = cleanLine(s.lighting || opts.lighting || '').slice(0, 160);
    const sfx = Array.isArray(s.sfx) && s.sfx.length
      ? s.sfx.map(x => cleanLine(x).toLowerCase()).filter(Boolean).slice(0, 4)
      : director.detectSfxFromText(`${prompt} ${rawVisual}`);
    scenes.push({
      prompt: rawVisual.slice(0, 800),
      background: rawVisual.slice(0, 800),
      camera,
      lighting,
      speaker: speaker.name,
      line,
      action,
      sfx,
    });
  }
  const title = cleanLine(data?.title).slice(0, 90) || prompt.slice(0, 70);
  const description = cleanLine(data?.description).slice(0, 1500) || `${prompt}\n#cinema #ai #3d #film`;
  const style = cleanLine(data?.style).slice(0, 140) || preset.id;
  return { title, description, style, preset: preset.id, continuity, characters: chars, scenes };
}

async function writeStory(prompt, n, ratio, lang = 'it', opts = {}) {
  const LV = LANG_INFO[lang] || LANG_INFO.it;
  const preset = director.pickPreset(opts.preset, prompt);
  const sys = director.buildDirectorSystemPrompt({
    scenesCount: n,
    langName: LV.name,
    preset,
    ratio,
    voiceover: opts.voiceover !== false,
  });
  const extraDirs = [
    opts.camera && opts.camera !== 'auto' ? `Camera preferita: ${opts.camera}` : '',
    opts.lighting && opts.lighting !== 'auto' ? `Illuminazione preferita: ${opts.lighting}` : '',
  ].filter(Boolean).join('\n');
  const user = `Idea del film: ${prompt}\nFormato: ${ratio === '16:9' ? 'orizzontale 16:9 cinema' : 'verticale 9:16 cinema'}.\nNumero di scene: ${n}.${extraDirs ? '\n' + extraDirs : ''}`;
  const maxTok = Math.min(3800, 900 + n * 240);
  const raw = await askJson(sys, user, maxTok);
  return normStory(parseJson(raw), prompt, n, lang, { ...opts, preset: preset.id });
}

function stepOf(job, key, label) {
  let st = job.steps.find(s => s.key === key);
  if (!st) { st = { key, label, status: 'running', text: '' }; job.steps.push(st); }
  st.status = 'running';
  return st;
}

function assTime(sec) {
  const s = Math.max(0, Number(sec) || 0);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = s % 60;
  const whole = Math.floor(r);
  const cs = Math.min(99, Math.round((r - whole) * 100));
  return `${h}:${String(m).padStart(2, '0')}:${String(whole).padStart(2, '0')}.${String(cs).padStart(2, '0')}`;
}

function assEscape(text) {
  return String(text || '').replace(/\\/g, '\\\\').replace(/\{/g, '\\{').replace(/\}/g, '\\}').replace(/\r?\n/g, '\\N');
}

function writeCinemaSubtitles(assPath, timeline, W, H) {
  const fontSize = W >= H ? 36 : 38;
  const marginV = W >= H ? 44 : 110;
  const header = [
    '[Script Info]',
    'ScriptType: v4.00+',
    `PlayResX: ${W}`,
    `PlayResY: ${H}`,
    'ScaledBorderAndShadow: yes',
    '',
    '[V4+ Styles]',
    'Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding',
    `Style: Cinema,Segoe UI,${fontSize},&H00FFFFFF,&H0000D4FF,&H00080A12,&H96000000,1,0,0,0,100,100,0.4,0,1,2.4,1.6,2,36,36,${marginV},1`,
    '',
    '[Events]',
    'Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text',
  ];
  const events = [];
  for (const seg of timeline) {
    const line = cleanLine(seg.line);
    if (!line) continue;
    const t0 = seg.start + 0.12;
    const t1 = Math.max(t0 + 0.5, seg.end - 0.12);
    events.push(`Dialogue: 0,${assTime(t0)},${assTime(t1)},Cinema,,0,0,0,,${assEscape(line)}`);
  }
  if (!events.length) return false;
  fs.writeFileSync(assPath, header.concat(events).join('\n'), 'utf8');
  return true;
}

async function probeDuration(filePath) {
  const r = await run('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', filePath], { timeout: 20000 });
  const v = parseFloat(r.stdout);
  return Number.isFinite(v) && v > 0 ? v : 0;
}

// Normalizza un singolo clip Wan 2.2 a HD 24fps con upscale Lanczos nitido + color grade cinema.
async function processClip(rawClip, outClip, { W, H, targetDur }) {
  const srcDur = (await probeDuration(rawClip)) || 4.0;
  const speedRatio = Math.max(0.70, Math.min(1.45, targetDur / srcDur));
  const vf = [
    `setpts=${speedRatio.toFixed(4)}*PTS`,
    `scale=${W}:${H}:flags=lanczos:force_original_aspect_ratio=increase`,
    `crop=${W}:${H}`,
    'fps=24',
    'unsharp=5:5:0.45:3:3:0.15',
    'eq=contrast=1.05:saturation=1.08:brightness=0.006',
    'vignette=angle=PI/6',
    'noise=alls=2:allf=t',
    'format=yuv420p',
  ].join(',');
  const r = await run('ffmpeg', [
    '-y', '-loglevel', 'error',
    '-i', rawClip,
    '-vf', vf,
    '-t', targetDur.toFixed(3),
    '-an',
    '-c:v', 'libx264', '-preset', 'medium', '-crf', '17', '-pix_fmt', 'yuv420p',
    outClip,
  ], { timeout: 240000 });
  if (!r.ok || !fs.existsSync(outClip)) {
    throw new Error(`Post-produzione clip fallita: ${r.stderr.slice(-220)}`);
  }
  return (await probeDuration(outClip)) || targetDur;
}

// Unisce tutti i clip HD con transizioni cinematografiche xfade (o copia diretta se 1 solo clip).
async function stitchClips(clips, outVideo, dir, { assFile = null } = {}) {
  if (clips.length === 1) {
    if (!assFile) {
      await fsp.copyFile(clips[0].path, outVideo);
      return clips[0].dur;
    }
    const r = await run('ffmpeg', [
      '-y', '-loglevel', 'error',
      '-i', clips[0].path,
      '-vf', `ass=${path.basename(assFile)}`,
      '-c:v', 'libx264', '-preset', 'medium', '-crf', '17', '-pix_fmt', 'yuv420p',
      outVideo,
    ], { cwd: dir, timeout: 240000 });
    if (!r.ok || !fs.existsSync(outVideo)) throw new Error(`Sottotitoli falliti: ${r.stderr.slice(-220)}`);
    return clips[0].dur;
  }

  const fadeDur = 0.35;
  const inputs = [];
  for (const c of clips) inputs.push('-i', c.path);
  const filters = [];
  let prev = '0:v';
  let accDur = clips[0].dur;
  for (let i = 1; i < clips.length; i++) {
    const offset = Math.max(0.1, accDur - fadeDur);
    const outTag = i === clips.length - 1 ? (assFile ? 'vxf' : 'vout') : `v${i}`;
    filters.push(`[${prev}][${i}:v]xfade=transition=fade:duration=${fadeDur.toFixed(2)}:offset=${offset.toFixed(3)}[${outTag}]`);
    prev = outTag;
    accDur = offset + clips[i].dur;
  }
  if (assFile) {
    filters.push(`[vxf]ass=${path.basename(assFile)}[vout]`);
  }
  const r = await run('ffmpeg', [
    '-y', '-loglevel', 'error',
    ...inputs,
    '-filter_complex', filters.join(';'),
    '-map', '[vout]',
    '-c:v', 'libx264', '-preset', 'medium', '-crf', '17', '-pix_fmt', 'yuv420p',
    outVideo,
  ], { cwd: dir, timeout: 300000 });
  if (!r.ok || !fs.existsSync(outVideo)) {
    throw new Error(`Montaggio xfade fallito: ${r.stderr.slice(-260)}`);
  }
  return (await probeDuration(outVideo)) || accDur;
}

// Costruisce la colonna sonora cinematografica: voci sincronizzate + sound design ambientale + musica locale opzionale.
async function buildCinemaAudio({ videoPath, outPath, totalDur, timeline, sfxTags, dir }) {
  const dur = Math.max(1.0, Number(totalDur) || 4.0);
  const d = dur.toFixed(2);
  const tags = new Set(sfxTags || []);
  const inputs = ['-i', videoPath];
  const filt = [];
  const mix = [];
  let idx = 1;

  // 1. Voci / dialoghi sincronizzati sulle singole scene
  for (const seg of timeline) {
    if (!seg.audio || !fs.existsSync(seg.audio)) continue;
    inputs.push('-i', seg.audio);
    const delayMs = Math.max(0, Math.round((seg.start + 0.15) * 1000));
    filt.push(`[${idx}:a]aresample=44100,aformat=channel_layouts=stereo,volume=1.18,adelay=${delayMs}|${delayMs}[v${idx}];`);
    mix.push(`[v${idx}]`);
    idx++;
  }

  // 2. Sub-bass cinematografico e pulse atmosferico di sottofondo
  inputs.push('-f', 'lavfi', '-i', `sine=frequency=55:duration=${d}`);
  filt.push(`[${idx}:a]volume=0.06,tremolo=f=0.22:d=0.45,afade=t=in:d=0.4,afade=t=out:st=${Math.max(0, dur - 0.6).toFixed(2)}:d=0.6[a${idx}];`);
  mix.push(`[a${idx}]`);
  idx++;

  // 3. Whoosh cinematografico in apertura
  inputs.push('-f', 'lavfi', '-i', `anoisesrc=color=pink:amplitude=0.35:duration=${d}`);
  filt.push(`[${idx}:a]bandpass=f=650:width_type=o:w=1.8,volume='0.24*sin(PI*min(1,t/0.85))':eval=frame,afade=t=out:st=0.9:d=0.4[a${idx}];`);
  mix.push(`[a${idx}]`);
  idx++;

  // 4. Sound design procedurale mirato al genere (motore rally, pioggia, tuoni, citta, vento, fuoco, spazio)
  if (tags.has('rally_engine')) {
    inputs.push('-f', 'lavfi', '-i', `anoisesrc=color=brown:amplitude=0.7:duration=${d}`);
    filt.push(`[${idx}:a]bandpass=f=175:width_type=o:w=1.6,tremolo=f=14:d=0.38,volume=0.14[a${idx}];`);
    mix.push(`[a${idx}]`);
    idx++;
    inputs.push('-f', 'lavfi', '-i', `sine=frequency=92:duration=${d}`);
    filt.push(`[${idx}:a]vibrato=f=6:d=0.35,lowpass=f=320,volume=0.055[a${idx}];`);
    mix.push(`[a${idx}]`);
    idx++;
  }
  if (tags.has('rain')) {
    inputs.push('-f', 'lavfi', '-i', `anoisesrc=color=pink:amplitude=0.55:duration=${d}`);
    filt.push(`[${idx}:a]highpass=f=850,lowpass=f=7200,volume=0.085,tremolo=f=0.3:d=0.15[a${idx}];`);
    mix.push(`[a${idx}]`);
    idx++;
  }
  if (tags.has('thunder') || tags.has('fire')) {
    inputs.push('-f', 'lavfi', '-i', `anoisesrc=color=brown:amplitude=0.6:duration=${d}`);
    filt.push(`[${idx}:a]lowpass=f=180,volume=0.10,tremolo=f=0.4:d=0.5[a${idx}];`);
    mix.push(`[a${idx}]`);
    idx++;
  }
  if (tags.has('wind') || tags.has('city') || tags.has('water')) {
    inputs.push('-f', 'lavfi', '-i', `anoisesrc=color=brown:amplitude=0.45:duration=${d}`);
    filt.push(`[${idx}:a]bandpass=f=420:width_type=o:w=1.5,volume=0.06,tremolo=f=0.18:d=0.35[a${idx}];`);
    mix.push(`[a${idx}]`);
    idx++;
  }
  if (tags.has('space')) {
    inputs.push('-f', 'lavfi', '-i', `sine=frequency=82.41:duration=${d}`);
    filt.push(`[${idx}:a]volume=0.045,tremolo=f=0.12:d=0.6[a${idx}];`);
    mix.push(`[a${idx}]`);
    idx++;
  }

  // 5. Traccia musicale locale da shorts/music/ se l'utente ne ha aggiunta una
  try {
    const musicDir = path.join(shorts.DIR, 'music');
    if (fs.existsSync(musicDir)) {
      const tracks = fs.readdirSync(musicDir).filter(f => /\.(mp3|wav|m4a|ogg|flac)$/i.test(f));
      if (tracks.length) {
        inputs.push('-stream_loop', '-1', '-i', path.join(musicDir, tracks[0]));
        filt.push(`[${idx}:a]atrim=0:${d},volume=0.14,afade=t=in:d=0.6,afade=t=out:st=${Math.max(0, dur - 0.8).toFixed(2)}:d=0.8[a${idx}];`);
        mix.push(`[a${idx}]`);
        idx++;
      }
    }
  } catch {}

  const mixAll = `${mix.join('')}amix=inputs=${mix.length}:duration=longest:dropout_transition=0:normalize=0,atrim=0:${d},alimiter=limit=0.94[aout]`;
  const r = await run('ffmpeg', [
    '-y', '-loglevel', 'error',
    ...inputs,
    '-filter_complex', filt.join('') + mixAll,
    '-map', '0:v', '-map', '[aout]',
    '-c:v', 'copy',
    '-c:a', 'aac', '-b:a', '192k',
    '-shortest', '-movflags', '+faststart',
    outPath,
  ], { cwd: dir, timeout: 240000 });
  if (!r.ok || !fs.existsSync(outPath)) {
    throw new Error(`Mix audio cinema fallito: ${r.stderr.slice(-240)}`);
  }
  return true;
}

async function runJob(job, prebuiltStory = null) {
  const dir = path.join(WORK, job.id);
  await fsp.mkdir(dir, { recursive: true });
  try {
    if (!ffmpegOk()) throw new Error('ffmpeg non trovato: serve per montare il video HD.');
    const setup = comfy.inspectLocalSetup();
    if (!setup.installed) {
      throw new Error(`ComfyUI locale non trovato in ${setup.comfyDir}. Installa ComfyUI per generare i video 3D fotorealistici.`);
    }
    if (!setup.modelsReady) {
      throw new Error(`Modelli Wan 2.2 14B non ancora pronti (mancano: ${setup.missingModels.join(', ')}). Attendi il termine del download e riprova.`);
    }

    const n = job.scenes;
    const vertical = job.ratio !== '16:9';
    const W = vertical ? 720 : 1280;
    const H = vertical ? 1280 : 720;

    // 1. Regista AI (Ollama): storyboard cinematografico fotorealistico 3D.
    const stScript = stepOf(job, 'script', prebuiltStory ? 'Storyboard approvato dall\'utente' : 'Regista AI · sceneggiatura cinematografica 3D');
    stScript.text = prebuiltStory ? 'Uso lo storyboard modificato da te…' : 'Scrivo inquadrature cinematografiche 3D, movimenti camera, lenti, luci e continuità visiva…';
    save();
    let story;
    if (prebuiltStory) {
      story = normStory(prebuiltStory, job.prompt, Math.max(1, Math.min(12, (prebuiltStory.scenes || []).length || n)), job.lang, {
        preset: job.preset, camera: job.camera, lighting: job.lighting, voiceover: job.voiceover,
      });
    } else {
      try {
        story = await writeStory(job.prompt, n, job.ratio, job.lang, {
          preset: job.preset, camera: job.camera, lighting: job.lighting, voiceover: job.voiceover,
        });
      } catch (e) {
        stScript.status = 'error';
        stScript.text = e.message;
        throw e;
      }
    }
    const preset = director.pickPreset(job.preset || story.preset, job.prompt);
    stScript.status = 'done';
    stScript.text = `${story.title}\nStile: ${preset.label}\n${story.continuity ? `Continuità: ${story.continuity}\n` : ''}\n` + story.scenes.map((s, i) => (
      `${i + 1}. [${s.camera}] ${s.prompt.slice(0, 170)}${s.prompt.length > 170 ? '…' : ''}${s.line ? `\n   Voce (${s.speaker}): "${s.line}"` : ''}`
    )).join('\n');
    job.title = story.title;
    job.description = story.description;
    save();

    // 2. Voci opzionali Edge TTS (mentre la GPU è ancora libera).
    const stVoice = stepOf(job, 'voice', 'Edge TTS · voci e tempistiche');
    const LANG = LANG_INFO[job.lang] || LANG_INFO.it;
    const voiceOf = new Map((story.characters || []).map(c => [c.name, c]));
    const scenePlan = [];
    const baseClipDur = Math.max(3.0, Math.min(5.0, job.duration / Math.max(1, story.scenes.length)));
    let plannedTotal = 0;
    for (let i = 0; i < story.scenes.length; i++) {
      const sc = story.scenes[i];
      let audioPath = null;
      let dur = baseClipDur;
      if (job.voiceover !== false && sc.line && edge.available()) {
        stVoice.text = `Sintetizzo voce scena ${i + 1}/${story.scenes.length}…`;
        save();
        const mp3 = path.join(dir, `voice-${i + 1}.mp3`);
        const v = voiceOf.get(sc.speaker) || { voice: LANG.male, pitch: 0.96, speed: 0.98 };
        let ok = await edge.synth(sc.line, v.voice, mp3, { pitch: v.pitch, speed: v.speed });
        if (!ok) ok = await edge.synth(sc.line, v.gender === 'female' ? LANG.female : LANG.male, mp3);
        if (ok) {
          audioPath = mp3;
          const vDur = await probeDuration(mp3);
          if (vDur > 0) dur = Math.max(3.2, Math.min(5.1, vDur + 0.55));
        }
      }
      if (plannedTotal + dur > MAX_SECONDS) {
        const rest = MAX_SECONDS - plannedTotal;
        if (rest >= 2.8) dur = rest;
        else break;
      }
      plannedTotal += dur;
      scenePlan.push({ ...sc, audio: audioPath, targetDur: dur });
    }
    if (!scenePlan.length) throw new Error('Nessuna scena valida da renderizzare.');
    stVoice.status = 'done';
    const voicedCount = scenePlan.filter(s => s.audio).length;
    stVoice.text = voicedCount
      ? `${scenePlan.length} scene pianificate (${voicedCount} con voce Edge TTS, durata ~${Math.round(plannedTotal)}s).`
      : `${scenePlan.length} scene cinema pure senza voce narrante (durata ~${Math.round(plannedTotal)}s).`;
    save();

    // 3. Generazione video fotorealistico 3D locale con ComfyUI + Wan 2.2 14B su RTX 5070 Ti.
    const stVideo = stepOf(job, 'video', 'Wan 2.2 14B · generazione video 3D (RTX 5070 Ti)');
    stVideo.text = 'Libero la VRAM di Ollama e preparo la RTX 5070 Ti per Wan 2.2 14B…';
    save();
    await comfy.unloadOllamaVram();
    const ready = await comfy.ensureComfyRunning({
      onStatus: msg => { stVideo.text = msg; save(); },
    });
    if (!ready.ok) {
      stVideo.status = 'error';
      stVideo.text = ready.error;
      throw new Error(ready.error);
    }

    const negPrompt = director.buildNegativePrompt(preset, job.negativePrompt || '');
    const rawClips = [];
    const clipSummaries = [];
    const baseSeed = Math.floor(Date.now() % 1_000_000_000);
    for (let i = 0; i < scenePlan.length; i++) {
      const sc = scenePlan[i];
      const enhancedPrompt = director.enhanceShotPrompt({
        shotPrompt: sc.prompt,
        sceneIndex: i,
        presetId: preset.id,
        userPrompt: job.prompt,
        cameraOverride: job.camera && job.camera !== 'auto' ? job.camera : sc.camera,
        lightingOverride: job.lighting && job.lighting !== 'auto' ? job.lighting : sc.lighting,
        continuityBible: story.continuity,
      });
      const rawOut = path.join(dir, `wan-raw-${i + 1}.mp4`);
      stVideo.text = `Scena ${i + 1}/${scenePlan.length}: invio a Wan 2.2 14B su RTX 5070 Ti…\nCamera: ${sc.camera}`;
      save();
      const res = await comfy.generateWanClip({
        positivePrompt: enhancedPrompt,
        negativePrompt: negPrompt,
        outPath: rawOut,
        ratio: job.ratio,
        clipSeconds: sc.targetDur,
        seed: baseSeed + i * 7919,
        onProgress: msg => {
          stVideo.text = `Scena ${i + 1}/${scenePlan.length}: ${msg}\n${clipSummaries.join('\n')}`.trim();
          save();
        },
      });
      rawClips.push({ rawPath: rawOut, scene: sc, meta: res });
      clipSummaries.push(`✓ Scena ${i + 1}: ${res.width}x${res.height} (${res.frames} frame) in ${res.seconds}s`);
      await comfy.freeComfyMemory(false);
    }
    // Rilascia i pesi dalla GPU a fine render così Ollama torna subito scattante.
    await comfy.freeComfyMemory(true);
    stVideo.status = 'done';
    stVideo.text = `${rawClips.length} clip fotorealistici 3D generati con Wan 2.2 14B:\n${clipSummaries.join('\n')}`;
    save();

    // 4. Post-produzione Cinema HD 24fps + transizioni + sound design + sottotitoli opzionali.
    const stPost = stepOf(job, 'render', 'Post-produzione Cinema HD 24fps + audio');
    stPost.text = 'Upscale HD 24fps, color grading cinematografico, transizioni e sound design…';
    save();

    const hdClips = [];
    const timeline = [];
    const fadeDur = 0.35;
    let cursor = 0;
    const allSfx = new Set(director.detectSfxFromText(job.prompt));

    for (let i = 0; i < rawClips.length; i++) {
      const item = rawClips[i];
      const hdOut = path.join(dir, `hd-${i + 1}.mp4`);
      const actualDur = await processClip(item.rawPath, hdOut, { W, H, targetDur: item.scene.targetDur });
      hdClips.push({ path: hdOut, dur: actualDur });
      const start = i === 0 ? 0 : Math.max(0, cursor - fadeDur);
      const end = start + actualDur;
      timeline.push({ start, end, audio: item.scene.audio, line: item.scene.line });
      cursor = end;
      for (const s of (item.scene.sfx || [])) allSfx.add(s);
    }

    let assFile = null;
    if (job.subs) {
      const candidate = path.join(dir, 'subs.ass');
      if (writeCinemaSubtitles(candidate, timeline, W, H)) assFile = candidate;
    }

    const stitched = path.join(dir, 'stitched.mp4');
    const totalDur = await stitchClips(hdClips, stitched, dir, { assFile });

    const finalTmp = path.join(dir, 'final.mp4');
    await buildCinemaAudio({
      videoPath: stitched,
      outPath: finalTmp,
      totalDur,
      timeline,
      sfxTags: [...allSfx],
      dir,
    });

    job.duration = Math.round(totalDur * 10) / 10;
    job.music = true;
    const name = shorts.uniqueName(shorts.cleanName(`cinema-${slug(job.title || job.prompt)}.mp4`));
    await fsp.copyFile(finalTmp, path.join(shorts.DIR, name));
    shorts.setMeta(name, { title: job.title, description: job.description });

    let thumb = null;
    try {
      const tName = shorts.uniqueName(shorts.cleanName(`thumb-${slug(job.title || job.prompt)}.jpg`));
      const tSec = Math.min(1.5, Math.max(0.3, totalDur / 3)).toFixed(2);
      const tr = await run('ffmpeg', ['-y', '-loglevel', 'error', '-ss', tSec, '-i', path.join(shorts.DIR, name), '-frames:v', '1', '-q:v', '3', path.join(shorts.DIR, tName)], { timeout: 30000 });
      if (tr.ok && fs.existsSync(path.join(shorts.DIR, tName))) thumb = { name: tName, url: `/shorts/${encodeURIComponent(tName)}` };
    } catch {}

    job.video = { name, url: `/shorts/${encodeURIComponent(name)}`, thumb };
    stPost.status = 'done';
    stPost.text = `Film 3D HD pronto: ${name} (${W}x${H} @ 24fps, ${job.duration}s)`;
    job.status = 'done';
  } catch (e) {
    job.status = 'error';
    job.error = e.message;
  } finally {
    job.finishedAt = Date.now();
    save();
    try { if (notifier) notifier(job); } catch {}
    fsp.rm(dir, { recursive: true, force: true }).catch(() => {});
  }
}

function sceneCountForDuration(dur) {
  // Ogni clip Wan 2.2 dura ~4 secondi (65 frame @ 16fps): 4s=1 scena, 8s=2 scene, 15s=3-4 scene, 30s=7 scene...
  return Math.max(1, Math.min(12, Math.round(dur / 4.2)));
}

// Anteprima storyboard modificabile prima del render GPU.
export async function draft({ prompt, ratio, duration, lang, subs, karaoke, preset, camera, lighting, voiceover } = {}) {
  const text = String(prompt || '').trim();
  if (!text) return { ok: false, error: 'Scrivi cosa deve mostrare il video.' };
  if (text.length > 2000) return { ok: false, error: 'Testo troppo lungo (max 2000 caratteri).' };
  const dur = Math.max(4, Math.min(60, Math.round(Number(duration) || 8)));
  const cleanRatio = ratio === '16:9' ? '16:9' : '9:16';
  const cleanLang = LANG_INFO[lang] ? lang : 'it';
  const n = sceneCountForDuration(dur);
  try {
    const story = await writeStory(text, n, cleanRatio, cleanLang, { preset, camera, lighting, voiceover });
    return {
      ok: true, prompt: text, ratio: cleanRatio, duration: dur, lang: cleanLang,
      subs: !!subs, karaoke: !!karaoke, preset: preset || story.preset,
      camera: camera || 'auto', lighting: lighting || 'auto', voiceover: voiceover !== false,
      story,
    };
  } catch (e) {
    return { ok: false, error: e.message || 'Errore nella creazione dello storyboard' };
  }
}

// Rigenera una singola scena dello storyboard mantenendo stile e continuità coerenti.
export async function regenScene({ prompt, story, index, lang } = {}) {
  const idx = Number(index);
  if (!story || !Array.isArray(story.scenes) || !Number.isInteger(idx) || idx < 0 || idx >= story.scenes.length) {
    return { ok: false, error: 'Indice scena non valido.' };
  }
  const cleanLang = LANG_INFO[lang] ? lang : 'it';
  const li = LANG_INFO[cleanLang] || LANG_INFO.it;
  const old = story.scenes[idx];
  const charNames = (story.characters || []).map(c => c.name).filter(Boolean);
  const sys = `Riscrivi SOLO la scena ${idx + 1} di un film 3D fotorealistico cinematografico. Rispondi SOLO con JSON valido: {"prompt":"detailed 60-100 word English photorealistic 3D video prompt with camera movement, lens, volumetric lighting, realistic characters, full 3D environment and sky","camera":"camera movement","lighting":"lighting style","speaker":"nome personaggio","line":"breve frase da trailer in ${li.name} oppure stringa vuota","sfx":["rally_engine"]}.`;
  const user = `Titolo: ${story.title || prompt || ''}\nStile: ${story.style || 'cinema'}\nContinuità: ${story.continuity || ''}\nPersonaggi: ${charNames.join(', ') || old.speaker || 'Voce'}\nScena precedente da migliorare: ${JSON.stringify(old)}`;
  try {
    const raw = await askJson(sys, user, 700);
    const j = parseJson(raw);
    const vis = cleanLine(j?.prompt || j?.background || old.prompt || old.background).slice(0, 800);
    const scene = {
      prompt: vis,
      background: vis,
      camera: cleanLine(j?.camera || old.camera || 'tracking shot').slice(0, 160),
      lighting: cleanLine(j?.lighting || old.lighting || '').slice(0, 160),
      speaker: charNames.includes(j?.speaker) ? j.speaker : (old.speaker || charNames[0] || 'Voce'),
      line: cleanLine(j?.line ?? old.line ?? '').slice(0, 140),
      action: old.action || 'action',
      sfx: Array.isArray(j?.sfx) ? j.sfx : (old.sfx || []),
    };
    return { ok: true, index: idx, scene };
  } catch (e) {
    return { ok: false, error: e.message || 'Impossibile rigenerare la scena' };
  }
}

// Avvia un nuovo video cinematografico locale (RTX 5070 Ti + Wan 2.2 14B).
export function start({ prompt, ratio, duration, lang, subs, karaoke, story, preset, camera, lighting, voiceover, negativePrompt } = {}) {
  const text = String(prompt || story?.title || '').trim();
  if (!text) return { ok: false, error: 'Scrivi cosa deve mostrare il video.' };
  if (text.length > 2000) return { ok: false, error: 'Testo troppo lungo (max 2000 caratteri).' };
  if (JOBS.some(j => j.status === 'running')) return { ok: false, error: 'Un video AI e gia in lavorazione. Aspetta che finisca.' };
  const dur = Math.max(4, Math.min(60, Math.round(Number(duration) || 8)));
  const sceneCount = Array.isArray(story?.scenes) && story.scenes.length
    ? Math.max(1, Math.min(12, story.scenes.length))
    : sceneCountForDuration(dur);
  const job = {
    id: crypto.randomBytes(4).toString('hex'),
    prompt: text,
    ratio: ratio === '16:9' ? '16:9' : '9:16',
    duration: dur,
    lang: LANG_INFO[lang] ? lang : 'it',
    subs: !!subs,
    karaoke: !!karaoke,
    preset: preset || 'auto',
    camera: camera || 'auto',
    lighting: lighting || 'auto',
    voiceover: voiceover !== false,
    negativePrompt: String(negativePrompt || '').slice(0, 500),
    scenes: sceneCount,
    status: 'running', error: null, title: story?.title ? cleanLine(story.title).slice(0, 90) : '', description: '', video: null,
    steps: [], createdAt: Date.now(), finishedAt: null,
  };
  JOBS.unshift(job);
  if (JOBS.length > MAX_JOBS) JOBS.length = MAX_JOBS;
  save();
  runJob(job, story || null).catch(() => {});
  return { ok: true, job };
}

export const normalizeDraftStory = (story, prompt = '', lang = 'it') => {
  const n = Math.max(1, Math.min(12, Array.isArray(story?.scenes) ? story.scenes.length : 2));
  return normStory(story, prompt || story?.title || 'video', n, LANG_INFO[lang] ? lang : 'it');
};

export function retry(id) {
  const j = JOBS.find(x => x.id === String(id || ''));
  if (!j) return { ok: false, error: 'Video non trovato nello storico.' };
  if (JOBS.some(x => x.status === 'running')) return { ok: false, error: 'Un video AI e gia in lavorazione. Aspetta che finisca.' };
  return start({
    prompt: j.prompt, ratio: j.ratio, duration: j.duration, lang: j.lang,
    subs: !!j.subs, karaoke: !!j.karaoke, preset: j.preset, camera: j.camera,
    lighting: j.lighting, voiceover: j.voiceover !== false, negativePrompt: j.negativePrompt,
  });
}
