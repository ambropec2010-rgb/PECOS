// ULTRON server
// Browser UI <-> Ollama, speech, and the agent tools (apps, websites, shell, camera, screen).

import http from 'node:http';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import crypto from 'node:crypto';
import http2 from 'node:http2';
import { pipeline } from 'node:stream/promises';
import { spawn, execFile, execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { WebSocketServer } from 'ws';
import { GEMINI_MODELS, geminiChat, geminiKey, isGemini } from './gemini.js';
import * as win from './windows.js';
import * as skills from './skills/index.js';
import * as mediaSkill from './skills/media.js';
import * as mail from './email.js';
import * as company from './company/index.js';
import * as shorts from './shorts.js';
import * as edge from './tts/edge.js';
import * as studio from './studio.js';
import * as cloud from './cloud/index.js';
import * as google from './google/index.js';
import * as world from './world/index.js';
import * as alerts from './lib/alerts.js';
import * as klipflix from './klipflix/index.js';
import * as mcp from './mcp/index.js';
import * as metrics from './lib/metrics.js';
import * as automations from './lib/automations.js';
import * as personas from './lib/personas.js';
import * as sysmon from './lib/sysmon.js';
import * as plugins from './lib/plugins.js';
import * as doctor from './lib/doctor.js';
import * as providers from './lib/providers.js';
import * as budget from './lib/budget.js';
import * as kb from './lib/kb.js';
import * as macros from './lib/macros.js';
import * as clipboard from './lib/clipboard.js';
import * as studioExt from './lib/studio-ext.js';
import * as smarthome from './lib/smarthome.js';
import * as gitTools from './lib/git-tools.js';
import * as finance from './lib/finance.js';
import * as wol from './lib/wol.js';
import * as audit from './lib/audit.js';
import { rrfMerge } from './lib/rrf.js';
import { pickSmartModel } from './lib/router-llm.js';
import { handleExtRoutes } from './server/routes-ext.js';
import { handleJarvisRoutes } from './server/routes-jarvis.js';
import { handleProRoutes } from './server/routes-pro.js';
import * as proSuite from './lib/pro-suite.js';
import * as tutor from './lib/tutor.js';
import * as codeReview from './lib/code-review.js';
import * as jumpcut from './lib/jumpcut.js';
import * as creatorTools from './lib/creator-tools.js';
import * as life from './lib/life.js';
import * as protocols from './lib/protocols.js';
import * as dream from './lib/dream.js';
import * as gaming from './lib/gaming.js';
import { UltronDb } from './lib/db.js';
import { selectToolDefs } from './lib/tool-schemas.js';
import { ollamaChat as ollamaStream } from './server/ollama.js';
import { MIME, readRawBody } from './server/http-utils.js';
import { StreamParser, cleanForSpeech, parseActionWith, appName, slugify, normalizeUrl } from './server/stream-parser.js';
import { createScheduler } from './server/scheduler.js';
import { initLog, logError, logLine as writeLog, installProcessHandlers, rotateStartupLogs, readLog } from './lib/log.js';
import { isAllowed, allowCommand, normalizeCommand, isDangerousCommand } from './lib/safety.js';
import { writeJsonAtomic } from './lib/atomic.js';
import { SemanticStore } from './lib/embeddings.js';
import { checkTools } from './lib/health.js';
import { backupMemory, listBackups, restoreBackup, backupExtraDir, setBackupExtraDir } from './lib/backup.js';
import { videoRequestFrom } from './lib/video.js';
import { applyUndo } from './lib/undo.js';
import { parseWhen } from './lib/when.js';
import * as extras from './lib/extras.js';
import { factConflicts, activeFacts, searchFacts } from './lib/facts.js';
import { isGuestDevice, cleanProfileName, guestToolBlocked, guestApiBlocked, guestBlocksPrompt, guestDailyLimit, guestQuota, GUEST, OWNER, GUEST_MSG, GUEST_API_MSG, GUEST_PROMPT_MSG } from './lib/profiles.js';

let STARTED_AT = 0;
let STARTUP_MS = null;
const ROOT = path.dirname(fileURLToPath(import.meta.url));
const IS_WIN = win.IS_WIN;
const HOST = IS_WIN ? 'PC' : 'Mac';   // what the machine is called in prompts and messages

const CONFIG = {
  port: Number(process.env.PORT) || 7777,
  ollama: (process.env.ULTRON_OLLAMA_URL || 'http://127.0.0.1:11434').replace(/\/$/, ''),
  // Gemini is the brain when there's a key for it; the local model answers if Gemini can't.
  model: process.env.ULTRON_MODEL || (geminiKey() ? GEMINI_MODELS[0] : 'gemma3:12b'),
  fallbackModel: process.env.ULTRON_FALLBACK_MODEL || 'gemma3:12b',
  visionModel: process.env.ULTRON_VISION_MODEL || 'gemma3:12b',
  coderModel: process.env.ULTRON_CODER_MODEL || '', // empty = use the active chat model
  voice: process.env.ULTRON_VOICE || 'kokoro:if_sara', // Italian sweet female voice by default (kokoro:<voice> or mac:<voice>)
  rate: Number(process.env.ULTRON_RATE) || 188, // words/min for the `say` fallback
  speechRate: Number(process.env.ULTRON_SPEECH_RATE) || 0.52, // 0..1 for the Swift engine
  title: process.env.ULTRON_TITLE || 'capo',
  autoApprove: process.env.ULTRON_AUTO_APPROVE === '1', // off by default: commands ask first
};

// One context size for every call, changing num_ctx forces Ollama to reload the model.
const NUM_CTX = Number(process.env.ULTRON_NUM_CTX) || 16384;

const PUBLIC = path.join(ROOT, 'public');
const TTS_DIR = path.join(ROOT, '.tts');
const SITES = path.join(ROOT, 'sites');
const WORKSPACE = path.join(ROOT, 'workspace');
const PLUGINS_DIR = path.join(ROOT, 'plugins');
for (const d of [TTS_DIR, SITES, WORKSPACE, PLUGINS_DIR]) fs.mkdirSync(d, { recursive: true });

// Memory
// Persistent, local. Facts the user tells ULTRON survive restarts and are fed back into context.
const MEM_DIR = path.join(ROOT, 'memory');
const MEM_FILE = path.join(MEM_DIR, 'memory.json');
fs.mkdirSync(MEM_DIR, { recursive: true });
initLog(path.join(MEM_DIR, 'ultron.log'));
installProcessHandlers();
rotateStartupLogs(ROOT);

// Stato di ogni profilo: il proprietario usa i file in memory/, ogni profilo amico ha la sua
// cartella memory/profiles/<id>/ con aspetto, memoria, diario e conversazione separati.
const PROFILES_DIR = path.join(MEM_DIR, 'profiles');
const readJsonlFile = f => {
  try { return fs.readFileSync(f, 'utf8').split('\n').filter(Boolean).map(l => { try { return JSON.parse(l); } catch { return null; } }).filter(Boolean); }
  catch { return []; }
};
const guiEmptyState = () => ({ theme: null, css: {}, edits: [], scripts: {} });
const STATES = new Map();
function profileState(pid) {
  const key = String(pid || '');
  if (STATES.has(key)) return STATES.get(key);
  const dir = key ? path.join(PROFILES_DIR, key) : MEM_DIR;
  if (key) { try { fs.mkdirSync(dir, { recursive: true }); } catch {} }
  const st = {
    pid: key, dir,
    memFile: path.join(dir, 'memory.json'),
    journalFile: path.join(dir, 'journal.jsonl'),
    logFile: path.join(dir, 'conversation.jsonl'),
    guiFile: path.join(dir, 'gui.json'),
    mem: { facts: [] }, journal: [], log: [], convo: [], gui: guiEmptyState(),
    semantic: new SemanticStore(dir, { ollamaUrl: CONFIG.ollama }),
    db: new UltronDb(dir),
    memSeq: 0, memTimer: null, journalTimer: null, journalBusy: false,
    df: new Map(), totalTerms: 0,
  };
  try { st.mem = { facts: [], ...JSON.parse(fs.readFileSync(st.memFile, 'utf8')) }; } catch {}
  if (!Array.isArray(st.mem.facts)) st.mem.facts = [];
  st.memSeq = st.mem.facts.reduce((m, f) => Math.max(m, f.id || 0), 0);
  st.journal = readJsonlFile(st.journalFile);
  st.log = readJsonlFile(st.logFile);
  st.db?.seedFromLegacy({ log: st.log, facts: st.mem.facts, journal: st.journal });
  try { st.gui = { ...guiEmptyState(), ...JSON.parse(fs.readFileSync(st.guiFile, 'utf8')) }; } catch {}
  for (const e of st.log) indexLogEntry(st, e);
  // Riprende da dove si era rimasti: le note "[did ...]" restano fuori.
  for (const e of st.log.slice(-40)) {
    Array.prototype.push.call(st.convo, { role: e.role, content: e.text.replace(/\s*\[did [^\]]*\]/g, '').trim() || '…', t: e.t });
  }
  // Ogni messaggio che entra nella conversazione di questo profilo finisce nel suo registro.
  st.convo.push = function (...items) {
    for (const m of items) { if (typeof m.content === 'string' && !m.content.startsWith('[TOOL RESULTS]')) { m.t ??= Date.now(); recordLog(st, m); } }
    return Array.prototype.push.apply(this, items);
  };
  STATES.set(key, st);
  return st;
}
const stateOfDevice = device => profileState(device && isGuestDevice(device) ? device.id : '');

function saveMemory(st) {
  clearTimeout(st.memTimer);
  st.memTimer = setTimeout(() => writeJsonAtomic(st.memFile, st.mem).catch(() => {}), 300);
}
const factActive = st => activeFacts(st.mem.facts);
function rememberFact(st, text, days) {
  text = String(text || '').trim();
  if (!text || text.length > 500) return null;
  const fact = { id: ++st.memSeq, text, time: Date.now() };
  const valid = Number(days);
  if (Number.isFinite(valid) && valid > 0) fact.expiresAt = Date.now() + valid * 86400e3;
  // Un fatto uguale o superato viene sostituito invece di accumularsi (es. "mi piace X" / "non mi piace X").
  st.mem.facts = st.mem.facts.filter(f => !(factNorm(f.text) === factNorm(text) || factConflicts(f.text, text)));
  st.mem.facts.push(fact);
  if (st.mem.facts.length > 200) st.mem.facts = st.mem.facts.slice(-200);
  saveMemory(st);
  st.db?.syncFacts(st.mem.facts);
  st.semantic?.upsert(`fact:${fact.id}`, 'fact', fact.text, fact.time).catch(() => {});
  broadcastMemory(st);
  return fact;
}
const factNorm = t => String(t || '').toLowerCase().replace(/[^a-z0-9àèéìòù ]/g, ' ').replace(/\s+/g, ' ').trim();
function cleanupFacts(st) {
  const now = Date.now();
  const before = st.mem.facts.length;
  st.mem.facts = st.mem.facts.filter(f => !(f.expiresAt && f.expiresAt <= now) && !(f.supersededAt && now - f.supersededAt > 30 * 86400e3));
  const n = before - st.mem.facts.length;
  if (n) { saveMemory(st); st.db?.syncFacts(st.mem.facts); broadcastMemory(st); }
  return n;
}
function forgetFacts(st, query) {
  const q = String(query || '').toLowerCase().trim();
  if (!q) return 0;
  const before = st.mem.facts.length;
  if (q === 'everything' || q === 'all') st.mem.facts = [];
  else st.mem.facts = st.mem.facts.filter(f => !f.text.toLowerCase().includes(q));
  const n = before - st.mem.facts.length;
  if (n) { saveMemory(st); st.db?.syncFacts(st.mem.facts); broadcastMemory(st); }
  return n;
}
function memoryText(st) {
  const facts = factActive(st);
  if (!facts.length) return '';
  const lines = facts.slice(-60).map(f => `- ${f.text}`).join('\n');
  return `\nWhat you remember about the user (use this naturally; don't recite it):\n${lines}\n`;
}
function broadcastMemory(st) {
  const facts = factActive(st).slice(-60);
  for (const c of clients) if ((c.pid || '') === st.pid) c.send({ type: 'memory', facts });
}
// Backup locale giornaliero della memoria (memory/backups/) e pulizia dei fatti scaduti.
try { backupMemory(MEM_DIR); } catch (e) { logError('backup memoria', e); }
// Avvisa tutte le interfacce collegate (PC e telefono) quando un video dello Studio e pronto
// e avvia automaticamente il prossimo video nella coda Batch (#66).
studio.setNotifier((job) => {
  if (job && job.status === 'done') notifyEveryone(`Video pronto: ${job.title || 'il tuo video'} e nella cartella shorts.`, 'video', lastSession);
  if (job && (job.status === 'done' || job.status === 'error')) {
    const next = studioExt.popNextBatch(MEM_DIR);
    if (next) studio.start(next);
  }
});
setInterval(() => {
  try { backupMemory(MEM_DIR); } catch (e) { logError('backup memoria', e); }
  try { for (const st of STATES.values()) cleanupFacts(st); } catch (e) { logError('pulizia memoria', e); }
}, 6 * 3600e3).unref();

// Who the user is and how to talk to them. Plain text, re-read every turn so edits apply live.
const PROFILE_FILE = path.join(MEM_DIR, 'profile.md');
function profileText() {
  try { return fs.readFileSync(PROFILE_FILE, 'utf8').trim(); } catch { return ''; }
}

// Own interface
// Changes ULTRON makes to her own GUI (theme, CSS, element edits, scripts). The browser
// fetches this from /api/gui on load and replays it, so her changes to herself stick.
// Per un profilo amico aspetto e colori stanno nella sua cartella (st.gui).
function saveGuiSt(st) { writeJsonAtomic(st.guiFile, st.gui).catch(() => {}); }

function keepEdit(st, e) {
  // A later text/html/visibility change to the same element replaces the earlier one.
  const slot = x => ['hide', 'show'].includes(x.action) ? `${x.selector}|visibility`
    : ['text', 'html'].includes(x.action) ? `${x.selector}|content`
    : JSON.stringify(x);
  st.gui.edits = st.gui.edits.filter(x => slot(x) !== slot(e)).concat(e).slice(-200);
  saveGuiSt(st);
}

// Phone link
// The phone opens this same UI over Tailscale: https://<mac>.<tailnet>.ts.net through
// `tailscale serve`, or http://<tailscale-ip>:PORT. This server can run anything on the Mac,
// so every request that doesn't come from the Mac itself needs a paired device token.
const DEVICES_FILE = path.join(MEM_DIR, 'devices.json');
let DEVICES = [];
try { DEVICES = JSON.parse(fs.readFileSync(DEVICES_FILE, 'utf8')); } catch {}
const saveDevices = () => writeJsonAtomic(DEVICES_FILE, DEVICES, { mode: 0o600 }).catch(() => {});
const sha = t => crypto.createHash('sha256').update(String(t)).digest('hex');
let pairing = null;   // { code, expires, tries, profile? } while a pairing code is showing on the owner's PC

function isLocal(req) {
  const a = req.socket.remoteAddress || '';
  const host = String(req.headers.host || '').replace(/:\d+$/, '');
  // `tailscale serve` connects from loopback too, but keeps the ts.net Host and adds forwarding headers.
  return ['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(a) && ['localhost', '127.0.0.1'].includes(host)
    && !req.headers['x-forwarded-for'] && !req.headers['tailscale-user-login'];
}
function deviceFor(req) {
  const cookie = String(req.headers.cookie || '').match(/(?:^|;\s*)ultron_device=([^;]+)/);
  const token = req.headers['x-ultron-token'] || (cookie && decodeURIComponent(cookie[1]));
  if (!token) return null;
  const hash = sha(token);
  return DEVICES.find(d => d.hash === hash) || null;
}
function sameOrigin(req) {
  try {
    const o = new URL(req.headers.origin).host;
    return o === req.headers.host || o === req.headers['x-forwarded-host'] || /^(localhost|127\.0\.0\.1)(:\d+)?$/.test(o) && isLocal(req);
  } catch { return false; }
}

function startPairing(profile = null) {
  pairing = { code: String(crypto.randomInt(0, 1e6)).padStart(6, '0'), expires: Date.now() + 5 * 60e3, tries: 0, ...(profile ? { role: GUEST, profile } : {}) };
  broadcastDevices();
  return pairing;
}
// Codice per un profilo amico: chi lo usa su un altro PC può usare ULTRON ma non modificarlo.
function startProfilePairing(name, pin = '') {
  const profile = cleanProfileName(name);
  if (!profile) return null;
  const p = startPairing(profile);
  const codePin = String(pin || '').trim();
  if (/^\d{4,8}$/.test(codePin)) p.pinHash = sha(codePin);
  broadcastDevices();
  return p;
}
function pairDevice(code, name, pin = '') {
  if (!pairing || Date.now() > pairing.expires) return { ok: false, error: `No pairing code is active. On the ${HOST}, open Phone link and press Pair a phone.` };
  if (String(code || '').trim() !== pairing.code) {
    if (++pairing.tries >= 5) pairing = null;   // no brute-forcing six digits
    broadcastDevices();
    return { ok: false, error: 'Wrong code' };
  }
  if (pairing.pinHash) {
    const codePin = String(pin || '').trim();
    if (!/^\d{4,8}$/.test(codePin) || sha(codePin) !== pairing.pinHash) {
      if (++pairing.tries >= 5) pairing = null;
      broadcastDevices();
      return { ok: false, error: 'Questo profilo ha un PIN: scrivilo nel campo PIN (4-8 cifre).' };
    }
  }
  const p = pairing;
  pairing = null;
  const token = crypto.randomBytes(32).toString('base64url');
  const device = { id: crypto.randomBytes(6).toString('hex'), name: String(name || 'Phone').slice(0, 60), hash: sha(token), paired: Date.now(), seen: Date.now(), ...(p.role === GUEST ? { role: GUEST, profile: p.profile || 'Amico' } : {}), ...(p.pinHash ? { pinHash: p.pinHash } : {}) };
  DEVICES.push(device);
  saveDevices();
  broadcastDevices();
  return { ok: true, token, name: device.name, ...(device.role === GUEST ? { role: GUEST, profile: device.profile } : {}) };
}
function revokeDevice(id) {
  DEVICES = DEVICES.filter(d => d.id !== id);
  saveDevices();
  for (const c of clients) if (c.device?.id === id) c.ws.close();
  broadcastDevices();
}
// Nuovo token per un dispositivo abbinato: il vecchio smette di funzionare subito.
function rotateDevice(id) {
  const d = DEVICES.find(x => x.id === id);
  if (!d) return null;
  const token = crypto.randomBytes(32).toString('base64url');
  d.hash = sha(token);
  d.seen = Date.now();
  saveDevices();
  for (const c of clients) if (c.device?.id === id) c.ws.close();
  broadcastDevices();
  return { id: d.id, name: d.name, token };
}
function broadcastDevices() {
  const list = DEVICES.map(({ hash, pinHash, ...d }) => ({ ...d, hasPin: !!pinHash, online: [...clients].some(c => c.device?.id === d.id) }));
  const code = pairing && pairing.expires > Date.now() ? { code: pairing.code, expires: pairing.expires, ...(pairing.profile ? { profile: pairing.profile } : {}), ...(pairing.pinHash ? { needsPin: true } : {}) } : null;
  for (const c of clients) if (!c.remote) c.send({ type: 'devices', list, pairing: code, links: PHONE_LINKS });
}
const PHONE_LINKS = [];   // where the phone can reach this Mac, filled in at startup
let MAC_NAME = os.hostname().replace(/\..*$/, '');
const phones = () => [...clients].filter(c => c.remote);

// iOS lets nothing tap or type inside other apps (native apps included; only Siri can), so
// controlling the phone means opening apps and deep links and running the user's Shortcuts.
const PHONE_APPS = {
  spotify: 'spotify:', youtube: 'youtube://', instagram: 'instagram://app', whatsapp: 'whatsapp://', tiktok: 'snssdk1233://',
  snapchat: 'snapchat://', telegram: 'tg://', messenger: 'fb-messenger://', facebook: 'fb://', x: 'twitter://', twitter: 'twitter://',
  discord: 'discord://', netflix: 'nflx://', gmail: 'googlegmail://', chrome: 'googlechrome://', 'google maps': 'comgooglemaps://',
  linkedin: 'linkedin://', slack: 'slack://', zoom: 'zoomus://', uber: 'uber://', shazam: 'shazam://',
  maps: 'maps://', 'apple maps': 'maps://', music: 'music://', 'apple music': 'music://', messages: 'sms:', phone: 'tel:',
  mail: 'message://', calendar: 'calshow://', notes: 'mobilenotes://', facetime: 'facetime://', 'app store': 'itms-apps://',
  shortcuts: 'shortcuts://', photos: 'photos-redirect://', podcasts: 'podcasts://', books: 'ibooks://', wallet: 'shoebox://',
  settings: 'App-prefs:', safari: 'x-web-search://',
};
const iphoneApps = () => [...clients].filter(c => c.native);

// iPhone app sessions report their hardware model; this is how "call my iPhone X" finds the right one.
const IPHONE_MODELS = {
  'iPhone10,3': 'iPhone X', 'iPhone10,6': 'iPhone X', 'iPhone11,2': 'iPhone XS', 'iPhone11,6': 'iPhone XS Max', 'iPhone11,8': 'iPhone XR',
  'iPhone12,1': 'iPhone 11', 'iPhone12,3': 'iPhone 11 Pro', 'iPhone12,5': 'iPhone 11 Pro Max', 'iPhone13,2': 'iPhone 12', 'iPhone13,3': 'iPhone 12 Pro',
  'iPhone13,4': 'iPhone 12 Pro Max', 'iPhone14,5': 'iPhone 13', 'iPhone14,2': 'iPhone 13 Pro', 'iPhone14,3': 'iPhone 13 Pro Max', 'iPhone14,7': 'iPhone 14',
  'iPhone15,2': 'iPhone 14 Pro', 'iPhone15,3': 'iPhone 14 Pro Max', 'iPhone15,4': 'iPhone 15', 'iPhone16,1': 'iPhone 15 Pro', 'iPhone16,2': 'iPhone 15 Pro Max',
  'iPhone17,3': 'iPhone 16', 'iPhone17,1': 'iPhone 16 Pro', 'iPhone17,2': 'iPhone 16 Pro Max',
};
const phoneName = c => c.phoneName || c.device?.name || 'iPhone';
const squash = t => String(t || '').toLowerCase().replace(/^(?:my|the)\s+/, '').replace(/[^a-z0-9]/g, '');

/** The iPhone app session for "iPhone X" / "the 13" / "x"; null if none of the connected ones match. */
function iphoneNamed(name) {
  const q = squash(name).replace(/^iphone/, '');
  if (!q) return null;
  const apps = iphoneApps().map(c => [c, squash(phoneName(c)).replace(/^iphone/, '')]);
  return (apps.find(([, n]) => n === q) || apps.find(([, n]) => n.startsWith(q)) || apps.find(([, n]) => n.includes(q)) || [])[0] || null;
}

/** Which phone an action goes to: the one named, else the phone you're talking from, else the latest. */
function phoneTarget(s, name) {
  if (name) return iphoneNamed(name);
  return s.remote ? s : phones().at(-1) || null;
}
const onlinePhones = () => iphoneApps().map(phoneName).join(', ');

/** A paired iPhone that can be woken by push ("iPhone X", "the 13"...), online or not. */
function deviceNamed(name) {
  const q = squash(name).replace(/^iphone/, '');
  const ds = DEVICES.filter(d => d.voipToken).map(d => [d, squash(d.name).replace(/^iphone/, '')]);
  if (!q) return null;
  return (ds.find(([, n]) => n === q) || ds.find(([, n]) => n.startsWith(q)) || ds.find(([, n]) => n.includes(q)) || [])[0] || null;
}

// VoIP push (APNs): rings a locked iPhone, or one whose app is closed
// memory/apns.json: { "keyId": "...", "teamId": "YOURTEAMID", "keyFile": "apns-key.p8", "bundle": "com.example.ultron", "sandbox": true }
const APNS_FILE = path.join(MEM_DIR, 'apns.json');
let APNS = null;
try {
  APNS = JSON.parse(fs.readFileSync(APNS_FILE, 'utf8'));
  APNS.key = fs.readFileSync(path.resolve(MEM_DIR, APNS.keyFile), 'utf8');
} catch { APNS = null; }

let apnsJwt = null;
function apnsAuth() {
  if (apnsJwt && Date.now() - apnsJwt.t < 40 * 60e3) return apnsJwt.v;   // Apple wants a fresh one at least hourly
  const b64 = o => Buffer.from(JSON.stringify(o)).toString('base64url');
  const head = `${b64({ alg: 'ES256', kid: APNS.keyId })}.${b64({ iss: APNS.teamId, iat: Math.floor(Date.now() / 1000) })}`;
  const sig = crypto.sign('sha256', Buffer.from(head), { key: APNS.key, dsaEncoding: 'ieee-p1363' }).toString('base64url');
  apnsJwt = { v: `${head}.${sig}`, t: Date.now() };
  return apnsJwt.v;
}

function voipPush(token, payload) {
  return new Promise(resolve => {
    const host = APNS.host || (APNS.sandbox === false ? 'https://api.push.apple.com' : 'https://api.sandbox.push.apple.com');
    const client = http2.connect(host);
    const finish = r => { clearTimeout(timer); client.close(); resolve(r); };
    const timer = setTimeout(() => finish({ ok: false, error: 'Apple push timed out' }), 10000);
    client.on('error', e => finish({ ok: false, error: e.message }));
    const req = client.request({
      ':method': 'POST', ':path': `/3/device/${token}`, authorization: `bearer ${apnsAuth()}`,
      'apns-topic': `${APNS.bundle || 'com.example.ultron'}.voip`, 'apns-push-type': 'voip', 'apns-priority': '10', 'apns-expiration': '0',
    });
    let status = 0, body = '';
    req.on('response', h => { status = h[':status']; });
    req.on('data', d => { body += d; });
    req.on('end', () => finish(status === 200 ? { ok: true } : { ok: false, error: (() => { try { return JSON.parse(body).reason; } catch { return `HTTP ${status}`; } })() }));
    req.on('error', e => finish({ ok: false, error: e.message }));
    req.end(JSON.stringify(payload));
  });
}

// Files between Mac and phone
// Phone -> Mac lands in ~/Downloads/ULTRON. Mac -> phone goes through short-lived download links.
const INBOX = path.join(os.homedir(), 'Downloads', 'ULTRON');
const OUTBOX_DIR = path.join(ROOT, '.outbox');
const OUTBOX = new Map();   // id -> file entry, for /files/<id>
const FILES = [];           // recent transfers in both directions, for the UI
const MAX_UPLOAD = 2 * 1024 ** 3;
const mimeOf = name => MIME[path.extname(name).toLowerCase()] || 'application/octet-stream';
const publicFile = ({ file, ...e }) => ({ ...e, url: e.dir === 'to_phone' ? `/files/${e.id}` : null, path: e.dir === 'to_mac' ? file : undefined });

function recordFile(entry) {
  FILES.unshift(entry);
  FILES.length = Math.min(FILES.length, 40);
  for (const c of clients) c.send({ type: 'files', list: FILES.map(publicFile) });
}

function uniquePath(dir, name) {
  const ext = path.extname(name), stem = path.basename(name, ext);
  for (let i = 1, p = path.join(dir, name); ; p = path.join(dir, `${stem} ${++i}${ext}`)) if (!fs.existsSync(p)) return p;
}

async function sendToPhone(p, note = '') {
  const full = expandPath(String(p || ''), os.homedir());
  if (!p || !fs.existsSync(full)) return { ok: false, error: `Not found: ${full}` };
  let file = full, name = path.basename(full);
  if ((await fsp.stat(full)).isDirectory()) {
    fs.mkdirSync(OUTBOX_DIR, { recursive: true });
    file = path.join(OUTBOX_DIR, `${crypto.randomBytes(4).toString('hex')}-${name}.zip`);
    const r = IS_WIN ? await win.zip(full, file)
      : await run('ditto', ['-c', '-k', '--sequesterRsrc', '--keepParent', full, file], { timeout: 300000 });
    if (r.code !== 0) return { ok: false, error: `Couldn't zip the folder: ${r.stderr.trim()}` };
    name += '.zip';
  }
  const entry = { id: crypto.randomBytes(12).toString('base64url'), dir: 'to_phone', file, name, size: (await fsp.stat(file)).size, mime: mimeOf(name), time: Date.now(), note: String(note || '') };
  OUTBOX.set(entry.id, entry);
  recordFile(entry);
  const n = phones().length;
  for (const c of phones()) c.send({ type: 'file', file: publicFile(entry) });
  return { ok: true, message: n ? `Sent ${name} to the phone` : `${name} is ready and shows up on the phone when it connects` };
}

// Outbox links last a day; zips made for folders are deleted with them.
setInterval(() => {
  for (const [id, e] of OUTBOX) if (Date.now() - e.time > 24 * 3600e3) {
    OUTBOX.delete(id);
    if (e.file.startsWith(OUTBOX_DIR + path.sep)) fsp.rm(e.file, { force: true });
  }
}, 3600e3).unref();

async function receiveUpload(req, res, url) {
  const raw = path.basename(String(url.searchParams.get('name') || '')).replace(/[\0:]/g, '_').trim();
  fs.mkdirSync(INBOX, { recursive: true });
  const dest = uniquePath(INBOX, raw && raw !== '.' && raw !== '..' ? raw : `Phone ${new Date().toLocaleString('sv-SE').replace(/:/g, '.')}`);
  let size = 0;
  try {
    await pipeline(req, async function* (src) {
      for await (const chunk of src) {
        if ((size += chunk.length) > MAX_UPLOAD) throw new Error('File too large (2 GB max)');
        yield chunk;
      }
    }, fs.createWriteStream(dest));
  } catch (e) {
    fsp.rm(dest, { force: true });
    return json(res, 400, { ok: false, error: e.message });
  }
  const name = path.basename(dest);
  recordFile({ id: crypto.randomBytes(6).toString('hex'), dir: 'to_mac', file: dest, name, size, mime: mimeOf(name), time: Date.now() });
  json(res, 200, { ok: true, path: dest, name, size });
  // Uploads from an iOS Shortcut can carry a question ("what's on my screen?"): answer it on the phone.
  const ask = String(url.searchParams.get('ask') || '').trim();
  const target = phones().at(-1) || lastSession;
  if (ask && target?.ws.readyState === 1) runTurn(target, `${ask}\n[Files I just sent you, now saved on the Mac: ${dest}]`);
}

const json = (res, code, obj) => { res.writeHead(code, { 'content-type': 'application/json', 'cache-control': 'no-store' }); res.end(JSON.stringify(obj)); };
function googleCallbackPage(r) {
  const title = r.ok ? 'Google collegato' : 'Collegamento non riuscito';
  const detail = r.ok ? `ULTRON può usare Gmail e Google Calendar${r.email ? ' per ' + r.email : ''}. Puoi chiudere questa finestra.` : String(r.error || 'Errore sconosciuto');
  return `<!doctype html><html lang="it"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>ULTRON · ${title}</title><style>body{margin:0;font-family:'Segoe UI',system-ui,sans-serif;background:#f2f1fb;color:#15142b;display:flex;align-items:center;justify-content:center;min-height:100vh}.box{background:#fff;border:1px solid #e4e2f3;border-radius:18px;padding:26px 28px;max-width:460px;margin:16px}h1{margin:0 0 8px;font-size:21px;color:${r.ok ? '#1f9d63' : '#cf3d3d'}}p{font-size:14px;line-height:1.5;color:#4d4b68}a{display:inline-block;margin-top:14px;background:#1c1b33;color:#fff;text-decoration:none;padding:9px 14px;border-radius:9px;font-size:13px}</style></head><body><div class="box"><h1>${title}</h1><p>${detail.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]))}</p><a href="/google.html">Torna a ULTRON</a></div></body></html>`;
}
async function readJson(req) {
  let body = '';
  for await (const chunk of req) { body += chunk; if (body.length > 1e5) break; }
  try { return JSON.parse(body); } catch { return {}; }
}

// Scheduler (proactivity) — estratto in server/scheduler.js
const SCHED_FILE = path.join(MEM_DIR, 'schedule.json');
let lastSession = null;   // most recently active UI, used to speak/act when a job fires
const scheduler = createScheduler({
  file: SCHED_FILE,
  parseWhen,
  onNotify: async text => {
    if (IS_WIN) win.notify('ULTRON', text);
    else run('osascript', ['-e', `display notification ${JSON.stringify(text)} with title "ULTRON"`]);
    if (lastSession && lastSession.ws.readyState === 1) notice(lastSession, text, 'reminder');
  },
  onRunPrompt: async prompt => {
    if (lastSession && lastSession.ws.readyState === 1) { runTurn(lastSession, prompt); return true; }
    return false;
  },
  onBroadcast: list => {
    for (const c of clients) c.send({ type: 'jobs', list });
  },
});
const broadcastJobs = () => scheduler.broadcastJobs();
const nextFire = opts => scheduler.nextFire(opts);
const addJob = job => scheduler.addJob(job);
const cancelJobs = match => scheduler.cancelJobs(match);
const getJobs = () => scheduler.list;
for (const f of fs.readdirSync(TTS_DIR)) fs.rmSync(path.join(TTS_DIR, f), { force: true });

// Static files (tabella MIME estratta in server/http-utils.js)

const MOUNTS = [
  ['/vendor/three/', path.join(ROOT, 'node_modules/three/build')],
  ['/vendor/three-addons/', path.join(ROOT, 'node_modules/three/examples/jsm')],
  ['/vendor/xterm/', path.join(ROOT, 'node_modules/@xterm')],
  ['/tts/', TTS_DIR],
  ['/shorts/', shorts.DIR],
  ['/sites/', SITES],
  ['/', PUBLIC],
];

// The UI shell is public (no secrets in it); everything else needs this Mac or a paired phone.
const OPEN_PATHS = /^\/(?:index\.html|app\.js|orb\.js|ultron\.js|deck\.js|dock\.js|stt-local\.js|rich-chat\.js|powerhub\.js|jarvis\.js|memory-graph\.js|plan-copilot\.js|ux-pro\.js|mini-orb\.html|mini-orb\.js|sfx\.js|earth-data\.js|face\.js|face-mesh\.js|style\.css|manifest\.webmanifest|icon\.svg|icon-180\.png|company\.html|company\.js|world\.js|world\.css|sectors\.css|layout\.css|room\.js|sw\.js|overlay\.html|overlay\.js|google\.html|vendor\/.*|api\/whoami|api\/pair)$/;

async function handleHttp(req, res) {
  let p, url;
  try { url = new URL(req.url, 'http://x'); p = decodeURIComponent(url.pathname); } catch { p = '/'; url = new URL('http://x/'); }
  if (p.endsWith('/')) p += 'index.html';
  const local = isLocal(req);
  const device = local ? null : deviceFor(req);
  if (!local && !device && !OPEN_PATHS.test(p)) return json(res, 401, { ok: false, error: 'Pair this device first' });
  // Un profilo amico ha il suo stato (aspetto, memoria): il proprietario usa quello principale.
  const guest = !local && isGuestDevice(device);
  const st = stateOfDevice(device);
  // Pages in a browser can't make this server act cross-site.
  if (req.method === 'POST' && req.headers.origin && !sameOrigin(req)) return json(res, 403, { ok: false, error: 'Cross-origin request refused' });
  // Isolamento profili amico: blocca l'accesso ad account privati, log, chiavi e configurazione globale del proprietario.
  if (guest && guestApiBlocked(p, req.method)) return json(res, 403, { ok: false, error: GUEST_API_MSG });

  if (p === '/api/gui') {
    if (req.method === 'POST') {
      const b = await readJson(req);
      if (b && b.theme && typeof b.theme === 'object' && b.theme.vars && typeof b.theme.vars === 'object') {
        const vars = {};
        for (const [k, v] of Object.entries(b.theme.vars)) if (/^--[a-z0-9-]+$/i.test(k) && typeof v === 'string') vars[k] = v.slice(0, 200);
        st.gui.theme = { name: String(b.theme.name || 'custom').slice(0, 60), vars, orb: Array.isArray(b.theme.orb) ? b.theme.orb.filter(x => typeof x === 'string').slice(0, 4) : [] };
        saveGuiSt(st);
        return json(res, 200, { ok: true, theme: st.gui.theme });
      }
      if (b && b.theme === null) { st.gui.theme = null; saveGuiSt(st); return json(res, 200, { ok: true, theme: null }); }
      return json(res, 400, { ok: false, error: 'Nothing to save' });
    }
    return json(res, 200, st.gui);
  }
  // Stato degli strumenti (Ollama, ffmpeg, Python, TTS...) e registro errori leggibile.
  if (p === '/api/health') {
    return json(res, 200, {
      ok: true, ...(await checkTools({ ollamaUrl: CONFIG.ollama, model: PREFS.model || CONFIG.model })),
      startupMs: STARTUP_MS, uptimeSec: STARTED_AT ? Math.round((Date.now() - STARTED_AT) / 1000) : 0,
      memoryMB: Math.round(process.memoryUsage().rss / 1048576),
    });
  }
  if (p === '/api/logs') return json(res, 200, { ok: true, lines: readLog(80), startupMs: STARTUP_MS });
  // Osservabilita' e latenze per turno/tool + stato memoria semantica, SQLite FTS5 e server MCP.
  if (p === '/api/metrics') {
    return json(res, 200, { ok: true, ...metrics.snapshot(), semantic: st.semantic?.stats() || null, db: st.db?.stats() || null, mcp: mcp.status() });
  }
  // Automazioni a eventi (Trigger -> Azione): solo proprietario.
  if (p === '/api/automations') {
    if (req.method === 'POST') {
      const b = await readJson(req);
      const op = String(b.op || '');
      let r;
      if (op === 'add') r = automations.addRule(MEM_DIR, b);
      else if (op === 'toggle') r = automations.toggleRule(MEM_DIR, b.id, !!b.enabled);
      else if (op === 'remove') r = automations.removeRule(MEM_DIR, b.id);
      else if (op === 'run') r = await automations.runRuleNow(MEM_DIR, b.id, automationHandlers(), 'Avvio manuale');
      else return json(res, 400, { ok: false, error: 'Operazione automazione sconosciuta' });
      return json(res, r.ok ? 200 : 400, r);
    }
    return json(res, 200, { ok: true, ...automations.listRules(MEM_DIR) });
  }
  // Riconoscimento vocale 100% locale tramite Whisper installato sul PC (niente Chrome/cloud).
  if (p === '/api/stt') {
    if (req.method === 'GET') {
      const engine = mediaSkill.whisperAvailable();
      return json(res, 200, { ok: true, available: !!engine, engine: engine || null });
    }
    if (req.method === 'POST') {
      if (!mediaSkill.whisperAvailable()) return json(res, 400, { ok: false, error: 'Whisper locale non installato su questo PC.' });
      const lang = String(url.searchParams.get('lang') || 'it');
      const ct = String(req.headers['content-type'] || 'audio/webm');
      const ext = ct.includes('wav') ? '.wav' : ct.includes('ogg') ? '.ogg' : ct.includes('mp4') ? '.m4a' : '.webm';
      let buf;
      try { buf = await readRawBody(req, 15 * 1024 * 1024); }
      catch (e) { return json(res, 413, { ok: false, error: e.message }); }
      if (!buf || buf.length < 400) return json(res, 400, { ok: false, error: 'Audio troppo breve' });
      const tmpAudio = path.join(os.tmpdir(), `ultron-stt-${Date.now()}-${crypto.randomBytes(3).toString('hex')}${ext}`);
      try {
        await fsp.writeFile(tmpAudio, buf);
        const r = await mediaSkill.transcribe(tmpAudio, { lang });
        return json(res, r.ok ? 200 : 500, r);
      } finally {
        fsp.rm(tmpAudio, { force: true }).catch(() => {});
      }
    }
    return json(res, 405, { ok: false, error: 'Method not allowed' });
  }
  // Client MCP (Model Context Protocol): gestione server stdio esterni e preset 1-clic (solo proprietario).
  if (p === '/api/mcp') {
    if (req.method === 'POST') {
      const b = await readJson(req);
      const op = String(b.op || '');
      let r;
      if (op === 'add') r = mcp.addServer(b);
      else if (op === 'preset') r = mcp.addPreset(b.key);
      else if (op === 'remove') r = mcp.removeServer(b.name);
      else if (op === 'enable') r = mcp.setEnabled(b.name, !!b.enabled);
      else if (op === 'connect') r = b.name ? await mcp.connectServer(b.name) : { ok: true, results: await mcp.connectAll() };
      else if (op === 'call') r = await mcp.callTool(b.server, b.name, b.arguments || {});
      else return json(res, 400, { ok: false, error: 'Operazione MCP sconosciuta' });
      return json(res, r.ok ? 200 : 400, { ...r, mcp: mcp.status() });
    }
    return json(res, 200, { ok: true, ...mcp.status() });
  }
  // Persona Switcher (#28): personalita' rapida attiva per ULTRON.
  if (p === '/api/persona') {
    if (req.method === 'POST') {
      const b = await readJson(req);
      const chosen = personas.getPersona(b.id);
      if (guest) {
        st.gui.persona = chosen.id;
        saveGuiSt(st);
      } else {
        PREFS.persona = chosen.id;
        writeJsonAtomic(PREFS_FILE, PREFS).catch(() => {});
      }
      return json(res, 200, { ok: true, active: chosen.id, persona: chosen, list: personas.PERSONAS });
    }
    const cur = guest ? (st.gui.persona || 'default') : (PREFS.persona || 'default');
    return json(res, 200, { ok: true, active: cur, persona: personas.getPersona(cur), list: personas.PERSONAS });
  }
  // Segnalibri messaggi importanti in chat (#40), salvati per profilo.
  if (p === '/api/bookmarks') {
    const bmFile = path.join(path.dirname(st.memFile), 'bookmarks.json');
    const loadBm = () => { try { const j = JSON.parse(fs.readFileSync(bmFile, 'utf8')); return Array.isArray(j) ? j : []; } catch { return []; } };
    if (req.method === 'POST') {
      const b = await readJson(req);
      const op = String(b.op || 'add');
      let list = loadBm();
      if (op === 'add') {
        const text = String(b.text || '').trim().slice(0, 2000);
        if (!text) return json(res, 400, { ok: false, error: 'Testo vuoto' });
        const item = { id: crypto.randomBytes(4).toString('hex'), who: b.who === 'user' ? 'user' : 'ultron', text, t: Date.now() };
        list = [item, ...list.filter(x => x.text !== text)].slice(0, 80);
        await writeJsonAtomic(bmFile, list);
        return json(res, 200, { ok: true, item, bookmarks: list });
      }
      if (op === 'remove') {
        list = list.filter(x => x.id !== String(b.id || ''));
        await writeJsonAtomic(bmFile, list);
        return json(res, 200, { ok: true, bookmarks: list });
      }
      return json(res, 400, { ok: false, error: 'Operazione segnalibro sconosciuta' });
    }
    return json(res, 200, { ok: true, bookmarks: loadBm() });
  }
  // Monitoraggio hardware avanzato (#46): GPU/VRAM, dischi, top processi (solo proprietario).
  if (p === '/api/sysmon') {
    return json(res, 200, { ok: true, ...(await sysmon.hardwareSnapshot({ force: url.searchParams.get('force') === '1' })) });
  }
  // Plugin locali caricati da plugins/ (#99): solo proprietario.
  if (p === '/api/plugins') {
    if (req.method === 'POST') {
      const b = await readJson(req);
      if (b.op === 'reload') return json(res, 200, { ok: true, ...(await plugins.loadPlugins(PLUGINS_DIR)) });
      if (b.op === 'run') return json(res, 200, await plugins.runPluginTool(b.plugin, b.tool, b.args || {}, { root: ROOT, memDir: MEM_DIR }));
      return json(res, 400, { ok: false, error: 'Operazione plugin sconosciuta' });
    }
    return json(res, 200, { ok: true, ...plugins.status() });
  }
  // Self-Doctor (#100): diagnosi completa + auto-riparazione sicura (solo proprietario).
  if (p === '/api/doctor') {
    if (req.method === 'POST') {
      const b = await readJson(req);
      if (b.op === 'repair') {
        const rep = doctor.autoRepair({ memDir: MEM_DIR, pluginsDir: PLUGINS_DIR });
        const diag = await doctor.runDoctor({ memDir: MEM_DIR, ollamaUrl: CONFIG.ollama, model: PREFS.model || CONFIG.model, pluginsCount: plugins.status().count });
        return json(res, 200, { ...diag, repair: rep.actions });
      }
    }
    return json(res, 200, await doctor.runDoctor({ memDir: MEM_DIR, ollamaUrl: CONFIG.ollama, model: PREFS.model || CONFIG.model, pluginsCount: plugins.status().count }));
  }
  // Cronologia delle conversazioni di questo profilo, per il pannello (con ricerca).
  if (p === '/api/history') {
    const q = String(url.searchParams.get('q') || '').trim();
    const pool = Array.isArray(st.log) ? st.log : [];
    const hits = q ? search(q, pool, 80, st).map(([, e]) => e).sort((a, b) => b.t - a.t) : pool.slice(-80).reverse();
    return json(res, 200, { ok: true, query: q, entries: hits.map(e => ({ t: e.t, role: e.role, text: String(e.text || '').slice(0, 600) })) });
  }
  // Itinerari e luoghi salvati dal pannello Mondo, per profilo.
  if (p === '/api/trips') {
    const tripsFile = path.join(path.dirname(st.memFile), 'trips.json');
    const cleanTrip = (v, n) => String(v ?? '').replace(/[\u0000-\u001f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
    const loadTrips = () => { try { const j = JSON.parse(fs.readFileSync(tripsFile, 'utf8')); return Array.isArray(j) ? j : []; } catch { return []; } };
    const saveTrips = list => {
      try { fs.mkdirSync(path.dirname(tripsFile), { recursive: true }); fs.writeFileSync(tripsFile, JSON.stringify(list.slice(0, 60), null, 2), 'utf8'); } catch {}
    };
    if (req.method === 'POST') {
      const b = await readJson(req);
      const op = String(b.op || '');
      let trips = loadTrips();
      if (op === 'save') {
        const pl = b.place && typeof b.place === 'object' ? b.place : {};
        const name = cleanTrip(pl.name, 80);
        if (!name) return json(res, 400, { ok: false, error: 'Luogo mancante' });
        const trip = {
          id: crypto.randomBytes(4).toString('hex'),
          title: cleanTrip(b.title, 80) || name,
          place: { name, label: cleanTrip(pl.label, 140) || name, lat: Number(pl.lat) || null, lon: Number(pl.lon) || null, country: cleanTrip(pl.country, 60), admin1: cleanTrip(pl.admin1, 60), population: Number(pl.population) || 0 },
          stages: cleanTrip(b.stages, 400), budget: cleanTrip(b.budget, 120), booking: cleanTrip(b.booking, 300), note: cleanTrip(b.note, 400),
          createdAt: Date.now(),
        };
        trips.unshift(trip);
        saveTrips(trips);
        return json(res, 200, { ok: true, trip, trips: trips.slice(0, 60) });
      }
      if (op === 'delete') {
        trips = trips.filter(t => t.id !== String(b.id || ''));
        saveTrips(trips);
        return json(res, 200, { ok: true, trips });
      }
      return json(res, 400, { ok: false, error: 'Operazione sconosciuta' });
    }
    return json(res, 200, { ok: true, trips: loadTrips() });
  }
  if (p === '/api/memory') {
    const memState = (q = '') => {
      const facts = (q ? searchFacts(st.mem.facts, q) : factActive(st)).slice(-60).reverse()
        .map(f => ({ id: f.id, text: f.text, time: f.time || null, expiresAt: f.expiresAt || null }));
      const journal = (q ? searchJournal(st, q, 30) : st.journal.slice(-30).reverse())
        .map(j => ({ t: j.t || j.from || null, from: j.from || null, to: j.to || null, summary: String(j.summary || '') }));
      return { ok: true, query: q, facts, journal, backups: listBackups(MEM_DIR), extraDir: backupExtraDir(MEM_DIR) || null };
    };
    if (req.method === 'POST') {
      const b = await readJson(req);
      const op = String(b.op || '');
      if (op === 'add') {
        const f = rememberFact(st, b.text, b.days);
        return json(res, f ? 200 : 400, f ? memState() : { ok: false, error: 'Testo non valido' });
      }
      if (op === 'edit') {
        const f = st.mem.facts.find(x => x.id === Number(b.id));
        if (!f) return json(res, 404, { ok: false, error: 'Fatto non trovato' });
        const t = String(b.text || '').trim();
        if (!t || t.length > 500) return json(res, 400, { ok: false, error: 'Testo non valido' });
        f.text = t; f.updatedAt = Date.now();
        const d = Number(b.days);
        if (Number.isFinite(d) && d > 0) f.expiresAt = Date.now() + d * 86400e3;
        else if (b.days === null || b.days === 0 || b.days === '' || d === 0) delete f.expiresAt;
        saveMemory(st); broadcastMemory(st);
        return json(res, 200, memState());
      }
      if (op === 'delete') {
        st.mem.facts = st.mem.facts.filter(x => x.id !== Number(b.id));
        saveMemory(st); broadcastMemory(st);
        return json(res, 200, memState());
      }
      if (op === 'journal_delete') {
        const i = Number(b.index);
        const j = Number.isFinite(i) && i >= 0 ? st.journal[st.journal.length - 1 - i] : null;
        if (!j) return json(res, 404, { ok: false, error: 'Voce del diario non trovata' });
        const k = st.journal.indexOf(j);
        if (k >= 0) st.journal.splice(k, 1);
        try { fs.writeFileSync(st.journalFile, st.journal.map(x => JSON.stringify(x)).join('\n') + (st.journal.length ? '\n' : ''), 'utf8'); } catch {}
        return json(res, 200, memState());
      }
      if (op === 'import') {
        const data = b.data && typeof b.data === 'object' ? b.data : {};
        let nf = 0, nj = 0;
        for (const f of (Array.isArray(data.facts) ? data.facts : [])) {
          const text = String((f && (f.text || f)) || '').trim();
          if (!text || text.length > 500) continue;
          if (st.mem.facts.some(x => factNorm(x.text) === factNorm(text))) continue;
          st.mem.facts.push({ id: ++st.memSeq, text, time: Number(f.time) || Date.now(), ...(Number(f.expiresAt) ? { expiresAt: Number(f.expiresAt) } : {}) });
          nf++;
        }
        for (const j of (Array.isArray(data.journal) ? data.journal : [])) {
          const summary = String((j && j.summary) || '').trim();
          if (!summary) continue;
          if (st.journal.some(x => x.summary === summary)) continue;
          const entry = { t: Number(j.t) || Date.now(), from: Number(j.from) || Number(j.t) || Date.now(), to: Number(j.to) || Number(j.t) || Date.now(), summary: summary.slice(0, 4000) };
          st.journal.push(entry);
          try { fs.appendFileSync(st.journalFile, JSON.stringify(entry) + '\n'); } catch {}
          nj++;
        }
        if (st.mem.facts.length > 200) st.mem.facts = st.mem.facts.slice(-200);
        saveMemory(st); broadcastMemory(st);
        return json(res, 200, { ...memState(), imported: { facts: nf, journal: nj } });
      }
      if (op === 'restore') {
        if (guest) return json(res, 403, { ok: false, error: 'Il ripristino del backup è solo del proprietario.' });
        const r = restoreBackup(MEM_DIR, String(b.day || ''));
        if (!r.ok) return json(res, 400, r);
        try { st.mem = { facts: [], ...JSON.parse(fs.readFileSync(st.memFile, 'utf8')) }; } catch {}
        st.memSeq = st.mem.facts.reduce((m, f) => Math.max(m, f.id || 0), 0);
        st.journal.length = 0;
        for (const j of readJsonlFile(st.journalFile)) st.journal.push(j);
        broadcastMemory(st);
        return json(res, 200, { ...memState(), restored: r });
      }
      if (op === 'backup') {
        if (guest) return json(res, 403, { ok: false, error: 'Il backup è solo del proprietario.' });
        const r = backupMemory(MEM_DIR, { force: true });
        return json(res, r.ok ? 200 : 400, r.ok ? { ...memState(), backedUp: { day: r.day, files: r.files, copied: r.copied } } : r);
      }
      if (op === 'set_backup_dir') {
        if (guest) return json(res, 403, { ok: false, error: 'La cartella di backup è solo del proprietario.' });
        const r = setBackupExtraDir(MEM_DIR, b.dir);
        return json(res, r.ok ? 200 : 400, r.ok ? memState() : r);
      }
      return json(res, 400, { ok: false, error: 'Operazione sconosciuta' });
    }
    return json(res, 200, memState(String(url.searchParams.get('q') || '').trim()));
  }
  // What the start-up log and the network panel show about this machine.
  if (p === '/api/sysinfo') {
    const nets = Object.entries(os.networkInterfaces()).flatMap(([name, list]) =>
      (list || []).filter(a => a.family === 'IPv4' && !a.internal).map(a => ({ name, address: a.address })));
    return json(res, 200, {
      host: os.hostname(), user: os.userInfo().username, os: `${os.type()} ${os.release()}`, arch: os.arch(),
      cpu: os.cpus()[0]?.model || 'cpu', cores: os.cpus().length, memGB: os.totalmem() / 2 ** 30, freeGB: os.freemem() / 2 ** 30,
      node: process.version, nets, port: CONFIG.port, model: PREFS.model || CONFIG.model, ollama: CONFIG.ollama,
      shell: IS_WIN ? 'powershell' : process.env.SHELL || '/bin/zsh', root: ROOT.replace(os.homedir(), '~'),
    });
  }
  // The file browser beside the terminal. This Mac only.
  if (p === '/api/fs') {
    if (!local) return json(res, 403, { ok: false, error: `Only on the ${HOST} itself` });
    const dir = path.resolve(url.searchParams.get('path') || os.homedir());
    try {
      const entries = (await fsp.readdir(dir, { withFileTypes: true })).filter(e => !e.name.startsWith('.')).map(e => {
        let isDir = e.isDirectory();
        if (e.isSymbolicLink()) try { isDir = fs.statSync(path.join(dir, e.name)).isDirectory(); } catch {}
        return { name: e.name, dir: isDir };
      }).sort((a, b) => b.dir - a.dir || a.name.localeCompare(b.name, undefined, { numeric: true })).slice(0, 600);
      return json(res, 200, { ok: true, path: dir, parent: path.dirname(dir), home: os.homedir(), entries });
    } catch (e) {
      return json(res, 200, { ok: false, path: dir, parent: path.dirname(dir), home: os.homedir(), error: ['EACCES', 'EPERM'].includes(e.code) ? `${IS_WIN ? 'Windows' : 'macOS'} has not given ULTRON access to this folder` : 'That folder cannot be opened' });
    }
  }
  // Catalogo skill: stessa protezione locale/token del resto del server.
  if (p === '/api/skills') {
    if (req.method === 'POST') {
      const b = await readJson(req);
      const r = 'enabled' in b ? skills.setEnabled(b.id, !!b.enabled)
        : 'favorite' in b ? skills.setFavorite(b.id, !!b.favorite) : { ok: false, error: 'Nothing to change' };
      if (!r.ok) return json(res, 400, r);
    }
    return json(res, 200, { ok: true, ...skills.summary() });
  }
  // Azienda di agenti: 40 agenti, approvazioni e pagina del mattino.
  if (p === '/api/company') {
    let extra = {};
    if (req.method === 'POST') {
      const b = await readJson(req);
      const op = String(b.op || '');
      if (op === 'task') {
        const r = await company.assign({ department: b.department, agent: b.agent, prompt: b.prompt, priority: b.priority }, teamRunModel);
        if (!r.ok) return json(res, 400, r);
        // Priorita alta: avviso urgente con suono su tutti i dispositivi.
        if (r.task.priority === 'alta') {
          const what = r.task.status === 'waiting_approval' ? 'Compito urgente in attesa del tuo OK' : r.task.status === 'done' ? 'Compito urgente finito' : `Compito urgente: ${r.task.status}`;
          const msg = `${what}: ${r.label || r.agent} — ${String(b.prompt || '').slice(0, 80)}`;
          notifyEveryone(msg, 'urgent');
          alerts.sendUrgent(`ULTRON · ${what}: ${r.label || r.agent} — ${String(b.prompt || '').slice(0, 160)}`).catch(() => {});
        }
        const bw = company.takeBudgetWarning(r.task?.department || b.department);
        if (bw) {
          const msg = `Budget ${bw.label}: ${bw.used} compiti su ${bw.limit} questo mese (${bw.pct}%).`;
          notifyEveryone(msg, 'company', lastSession);
          alerts.sendUrgent(`ULTRON · ${msg}`).catch(() => {});
        }
      } else if (op === 'task_multi') {
        const r = await company.assignMany({ department: b.department, agents: b.agents, prompt: b.prompt, priority: b.priority }, teamRunModel);
        if (!r.ok) return json(res, 400, r);
        extra = { done: r.done, failed: r.failed, results: r.results };
        if (r.done && b.priority === 'alta') {
          const msg = `Compito urgente inviato a ${r.done} agenti — ${String(b.prompt || '').slice(0, 80)}`;
          notifyEveryone(msg, 'urgent');
          alerts.sendUrgent(`ULTRON · ${msg}`).catch(() => {});
        }
      } else if (op === 'dept_goal') {
        const r = company.setDeptGoal({ department: b.department, goal: b.goal });
        if (!r.ok) return json(res, 400, r);
      } else if (op === 'agent_tools') {
        const r = company.setAgentTools(b.agent, !!b.on);
        if (!r.ok) return json(res, 400, r);
      } else if (op === 'dept_pause') {
        const r = company.setDeptPaused(b.department, !!b.on);
        if (!r.ok) return json(res, 400, r);
      } else if (op === 'dept_budget') {
        const r = company.setDeptBudget({ department: b.department, limit: b.limit });
        if (!r.ok) return json(res, 400, r);
      } else if (op === 'dept_theme') {
        const r = company.setDeptTheme({ department: b.department, color: b.color });
        if (!r.ok) return json(res, 400, r);
      } else if (op === 'dept_hours') {
        const r = company.setDeptHours({ department: b.department, from: b.from, to: b.to, breakFrom: b.breakFrom, breakTo: b.breakTo, closedDays: b.closedDays });
        if (!r.ok) return json(res, 400, r);
      } else if (op === 'dept_bg') {
        const r = company.setDeptPanelBg({ department: b.department, bg: b.bg });
        if (!r.ok) return json(res, 400, r);
      } else if (op === 'saved_add') {
        const r = company.saveTask({ department: b.department, agent: b.agent, text: b.text });
        if (!r.ok) return json(res, 400, r);
      } else if (op === 'saved_del') {
        const r = company.removeSavedTask(String(b.id || ''));
        if (!r.ok) return json(res, 400, r);
      } else if (op === 'schedule') {
        const r = company.scheduleTask({ department: b.department, agent: b.agent, prompt: b.prompt, priority: b.priority, at: b.at, repeat: b.repeat, remind: b.remind, nextAgent: b.nextAgent, nextPrompt: b.nextPrompt, chain: b.chain });
        if (!r.ok) return json(res, 400, r);
      } else if (op === 'schedule_cancel') {
        const r = company.cancelScheduled(String(b.id || ''));
        if (!r.ok) return json(res, 400, r);
      } else if (op === 'schedule_edit') {
        const r = company.rescheduleTask(String(b.id || ''), b.at);
        if (!r.ok) return json(res, 400, r);
      } else if (op === 'note_add') {
        const r = company.addNote({ department: b.department, text: b.text });
        if (!r.ok) return json(res, 400, r);
      } else if (op === 'note_pin') {
        const r = company.toggleNotePin(b.department, String(b.id || ''));
        if (!r.ok) return json(res, 400, r);
        extra = { pinned: r.pinned };
      } else if (op === 'undo') {
        const r = company.undoLast();
        if (!r.ok) return json(res, 400, r);
        extra = { restored: r.restored, label: r.label };
      } else if (op === 'gnote_add') {
        const r = company.addGlobalNote({ text: b.text });
        if (!r.ok) return json(res, 400, r);
      } else if (op === 'gnote_del') {
        const r = company.removeGlobalNote(String(b.id || ''));
        if (!r.ok) return json(res, 400, r);
      } else if (op === 'digest') {
        const text = company.takeWeeklyDigest(Date.now(), true);
        extra = { digest: text };
        if (text) alerts.sendUrgent(text).catch(() => {});
      } else if (op === 'alarm_add') {
        const r = company.addAlarm({ at: b.at, text: b.text, department: b.department, repeat: b.repeat });
        if (!r.ok) return json(res, 400, r);
      } else if (op === 'alarm_del') {
        const r = company.cancelAlarm(String(b.id || ''));
        if (!r.ok) return json(res, 400, r);
      } else if (op === 'dept_export') {
        const r = company.exportDept(b.department);
        if (!r.ok) return json(res, 400, r);
        return json(res, 200, { ok: true, ...r });
      } else if (op === 'dept_import') {
        const r = company.importDept(b.data, b.department);
        if (!r.ok) return json(res, 400, r);
        extra = { notesAdded: r.notesAdded, savedAdded: r.savedAdded };
      } else if (op === 'note_del') {
        const r = company.removeNote(b.department, String(b.id || ''));
        if (!r.ok) return json(res, 400, r);
      } else if (op === 'example_add') {
        const r = company.addExample({ agent: b.agent, text: b.text });
        if (!r.ok) return json(res, 400, r);
      } else if (op === 'example_del') {
        const r = company.removeExample(b.agent, String(b.id || ''));
        if (!r.ok) return json(res, 400, r);
      } else if (op === 'alerts_config') {
        const r = alerts.configure({ telegram: b.telegram, whatsapp: b.whatsapp, clear: !!b.clear });
        if (!r.ok) return json(res, 400, r);
        extra = { alerts: alerts.status() };
      } else if (op === 'saved_copy') {
        const r = company.copySavedTask({ id: String(b.id || ''), toDepartment: b.toDepartment, toDepartments: b.toDepartments });
        if (!r.ok) return json(res, 400, r);
        extra = { copied: r.copied, skipped: r.skipped || [] };
      } else if (op === 'contact_add') {
        const r = company.addContact({ name: b.name, phone: b.phone, email: b.email, note: b.note, group: b.group });
        if (!r.ok) return json(res, 400, r);
      } else if (op === 'contact_del') {
        const r = company.removeContact(String(b.id || ''));
        if (!r.ok) return json(res, 400, r);
      } else if (op === 'contact_import') {
        const r = company.importContacts(b.rows);
        if (!r.ok) return json(res, 400, r);
        extra = { added: r.added, skipped: r.skipped };
      } else if (op === 'contact_google') {
        const g = await google.contactsList({ max: b.max });
        if (!g.ok) return json(res, 400, g);
        const r = company.importContacts(g.rows);
        extra = { added: r.added, skipped: r.skipped, found: g.count };
      } else if (op === 'dept_report') {
        const r = company.deptReport(b.department);
        if (!r.ok) return json(res, 400, r);
        return json(res, 200, { ok: true, ...r });
      } else if (op === 'compare') {
        const r = await company.compare({ department: b.department, agentA: b.agentA, agentB: b.agentB, agentC: b.agentC, prompt: b.prompt }, teamRunModel);
        if (!r.ok) return json(res, 400, r);
        return json(res, 200, { ok: true, ...r });
      } else if (op === 'compare_pick') {
        const r = company.pickComparison(String(b.id || ''), String(b.winner || ''));
        if (!r.ok) return json(res, 400, r);
        return json(res, 200, { ok: true, ...r });
      } else if (op === 'approve' || op === 'deny') {
        const r = company.decide(String(b.id || ''), op === 'approve');
        if (!r.ok) return json(res, 400, r);
        // Lavoro approvato: parte subito l'esecuzione in sottofondo (l'agente con strumenti agisce,
        // gli altri preparano il messaggio finale pronto da inviare).
        if (op === 'approve' && r.approval) {
          const taskId = r.approval.taskId, label = r.approval.label;
          company.runApproved(taskId, teamRunModel).then(er => {
            writeLog('INFO', 'azienda', `esecuzione approvata: ${label} -> ${er.ok ? er.task.status : 'errore'}`);
            notifyEveryone(er.ok ? `Lavoro approvato eseguito: ${label}.` : `Il lavoro approvato non e riuscito: ${label}.`, 'company', lastSession);
          }).catch(e => logError('company-exec', e));
        }
      } else if (op === 'morning') {
        await company.buildMorning(companyRunModel);
      } else if (op === 'goal') {
        company.setGoal({ goal: b.goal, strategy: b.strategy, priority: b.priority });
      } else return json(res, 400, { ok: false, error: 'Unknown company operation' });
    }
    return json(res, 200, { ok: true, ...extra, ...company.snapshot(), cloud: cloud.status(), alerts: alerts.status(), backup: { last: listBackups(MEM_DIR).find(d => /^\d{4}-\d{2}-\d{2}$/.test(d)) || null } });
  }
  // Klipflix: apre la finestra di login dedicata e legge la pagina dell'account.
  if (p === '/api/klipflix') {
    if (req.method === 'POST') {
      const b = await readJson(req);
      const op = String(b.op || '');
      if (op === 'open') {
        const r = klipflix.openLogin();
        if (!r.ok) return json(res, 400, r);
        return json(res, 200, { ok: true, ...klipflix.status() });
      }
      if (op === 'check') {
        const r = await klipflix.check();
        if (!r.ok) return json(res, 400, r);
        return json(res, 200, { ok: true, ...r });
      }
      return json(res, 400, { ok: false, error: 'Unknown Klipflix operation' });
    }
    return json(res, 200, { ok: true, ...klipflix.status() });
  }
  // Collegamento locale a Google (Gmail e Calendario): OAuth ufficiale, token solo su questo PC.
  if (p === '/api/google/callback') {
    const err = url.searchParams.get('error');
    const r = err
      ? { ok: false, error: err === 'access_denied' ? 'Permesso non dato a Google' : err }
      : await google.completeAuth(url.searchParams.get('code') || '', url.searchParams.get('state') || '');
    res.writeHead(r.ok ? 200 : 400, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' });
    return res.end(googleCallbackPage(r));
  }
  if (p === '/api/google') {
    if (req.method === 'POST') {
      const b = await readJson(req);
      const op = String(b.op || '');
      if (op === 'config') {
        const r = google.configure({ clientId: b.clientId, clientSecret: b.clientSecret });
        if (!r.ok) return json(res, 400, r);
      } else if (op === 'connect') {
        const r = google.beginAuth();
        if (!r.ok) return json(res, 400, r);
        openInBrowser(r.url).catch(() => {});
        return json(res, 200, { ok: true, url: r.url, ...google.status() });
      } else if (op === 'disconnect') {
        await google.disconnect();
      } else return json(res, 400, { ok: false, error: 'Unknown Google operation' });
    }
    return json(res, 200, { ok: true, ...google.status() });
  }
  // Cartella shorts/: video da caricare su YouTube e stato usato/non usato.
  if (p === '/api/shorts') {
    const ct = String(req.headers['content-type'] || '');
    if (req.method === 'POST' && ct.includes('application/json')) {
      const b = await readJson(req);
      if (b.op === 'mark') {
        const v = shorts.mark(b.name, { url: b.url, title: b.title });
        return json(res, v ? 200 : 400, v ? { ok: true, video: v, ...shorts.info() } : { ok: false, error: 'Video non trovato' });
      }
      if (b.op === 'unmark') {
        const k = shorts.unmark(b.name);
        return json(res, k ? 200 : 400, k ? { ok: true, ...shorts.info() } : { ok: false, error: 'Video non trovato' });
      }
      return json(res, 400, { ok: false, error: 'Operazione sconosciuta' });
    }
    if (req.method === 'POST') {
      const raw = shorts.cleanName(url.searchParams.get('name'));
      if (!raw || !/\.(mp4|mov|webm|m4v|mkv|avi|mpeg|mpg|3gp)$/i.test(raw)) return json(res, 400, { ok: false, error: 'Carica un file video (mp4, mov, webm...)' });
      const name = shorts.uniqueName(raw);
      const dest = path.join(shorts.DIR, name);
      let size = 0;
      try {
        await pipeline(req, async function* (src) {
          for await (const chunk of src) {
            if ((size += chunk.length) > MAX_UPLOAD) throw new Error('File too large (2 GB max)');
            yield chunk;
          }
        }, fs.createWriteStream(dest));
      } catch (e) {
        fsp.rm(dest, { force: true });
        return json(res, 400, { ok: false, error: e.message });
      }
      return json(res, 200, { ok: true, name, ...shorts.info() });
    }
    return json(res, 200, { ok: true, ...shorts.info() });
  }
  // Studio video AI gratuito: stato, anteprima copione modificabile e creazione video.
  if (p === '/api/studio') {
    if (req.method === 'POST') {
      const b = await readJson(req);
      if (b.op === 'retry') {
        const r = studio.retry(String(b.id || ''));
        return json(res, r.ok ? 200 : 400, r.ok ? { ok: true, job: r.job } : r);
      }
      if (b.op === 'start_engine') {
        const r = await studio.ensureEngine();
        return json(res, r.ok ? 200 : 500, r);
      }
      if (b.op === 'draft') {
        const r = await studio.draft({
          prompt: b.prompt, ratio: b.ratio, duration: b.duration, lang: b.lang,
          subs: b.subs, karaoke: !!b.karaoke, preset: b.preset, camera: b.camera,
          lighting: b.lighting, voiceover: b.voiceover !== false,
        });
        return json(res, r.ok ? 200 : 400, r);
      }
      if (b.op === 'regen_scene') {
        const r = await studio.regenScene({ prompt: b.prompt, story: b.story, index: b.index, lang: b.lang });
        return json(res, r.ok ? 200 : 400, r);
      }
      if (b.op === 'create') {
        const r = studio.start({
          prompt: b.prompt, ratio: b.ratio, duration: b.duration, lang: b.lang,
          subs: b.subs, karaoke: !!b.karaoke, preset: b.preset, camera: b.camera,
          lighting: b.lighting, voiceover: b.voiceover !== false,
          negativePrompt: b.negativePrompt, story: b.story || null,
        });
        return json(res, r.ok ? 200 : 400, r.ok ? { ok: true, job: r.job } : r);
      }
      return json(res, 400, { ok: false, error: 'Operazione sconosciuta' });
    }
    return json(res, 200, { ok: true, ...studio.status() });
  }
  if (p === '/api/whoami') return json(res, 200, { local, paired: local || !!device, device: device?.name || null, mac: MAC_NAME, role: guest ? GUEST : OWNER, guest, profile: guest ? (device.profile || 'Amico') : null });
  // Stato della casella email per la finestra di ULTRON (collegata o no).
  if (p === '/api/email') {
    if (req.method === 'POST') await mail.checkEmail({ force: true });
    return json(res, 200, { ok: true, ...(await mail.checkEmail()) });
  }
  if (p === '/api/pair' && req.method === 'POST') {
    const ip = req.socket?.remoteAddress || 'local';
    if (proSuite.isAuthLocked(ip)) {
      return json(res, 429, { ok: false, error: 'Troppi tentativi falliti. Riprova tra 5 minuti.' });
    }
    const b = await readJson(req);
    const out = pairDevice(b.code, b.name, b.pin);
    if (out?.ok) proSuite.clearAuthFailures(ip);
    else proSuite.recordAuthFailure(ip);
    return json(res, out?.ok ? 200 : 400, out);
  }
  // Controllo data breach: password (k-anonymity, non lascia il PC) o email (HIBP se c'è la chiave, altrimenti XposedOrNot).
  if (p === '/api/breach' && req.method === 'POST') {
    const b = await readJson(req);
    let r;
    if (b.email) {
      let key = process.env.HIBP_API_KEY || '';
      if (!key) { try { key = fs.readFileSync(path.join(MEM_DIR, 'hibp-key'), 'utf8').trim(); } catch {} }
      r = await extras.breachEmail(b.email, key);
    } else r = await extras.breachPassword(b.password);
    return json(res, r.ok ? 200 : 400, r);
  }
  // Chiave API Have I Been Pwned (facoltativa): si salva solo dal PC, in memory/hibp-key.
  if (p === '/api/hibp-key') {
    const keyFile = path.join(MEM_DIR, 'hibp-key');
    if (req.method === 'POST') {
      if (!local) return json(res, 403, { ok: false, error: 'Solo dal PC locale' });
      const b = await readJson(req);
      const k = String(b.key || '').trim();
      if (k && !/^[A-Za-z0-9_-]{16,100}$/.test(k)) return json(res, 400, { ok: false, error: 'Chiave non valida (16-100 caratteri senza spazi).' });
      try { if (k) fs.writeFileSync(keyFile, k, { mode: 0o600 }); else fs.rmSync(keyFile, { force: true }); } catch {}
      return json(res, 200, { ok: true, set: !!k });
    }
    return json(res, 200, { ok: true, set: fs.existsSync(keyFile) });
  }
  // Esporta e importa tutto il lavoro di ULTRON (memoria, diario, casa, azienda, prefs...).
  // Solo dal PC del proprietario: i file con le chiavi (Google, telefoni) restano fuori.
  if (p === '/api/all') {
    if (!local || guest) return json(res, 403, { ok: false, error: 'Solo dal PC del proprietario.' });
    const ALL_FILES = ['memory.json', 'journal.jsonl', 'casa.json', 'company.json', 'prefs.json', 'schedule.json',
      'integrations.json', 'gui.json', 'trips.json', 'profile.md', 'skills.json', 'weekly.json', 'youtube-videos.json', 'brief.json'];
    if (req.method === 'POST') {
      const b = await readJson(req);
      const data = b && b.files && typeof b.files === 'object' ? b.files : null;
      if (!data) return json(res, 400, { ok: false, error: 'File di esportazione non valido.' });
      const files = {};
      let total = 0;
      for (const name of ALL_FILES) {
        if (!(name in data)) continue;
        const v = data[name];
        if (typeof v !== 'string') continue;
        if (v.length > 8 * 1024 * 1024) return json(res, 400, { ok: false, error: `File troppo grande: ${name}` });
        total += v.length;
        if (total > 24 * 1024 * 1024) return json(res, 400, { ok: false, error: 'Esportazione troppo grande (max 24 MB).' });
        files[name] = v;
      }
      if (!Object.keys(files).length) return json(res, 400, { ok: false, error: 'Nessun file da importare.' });
      // Prima di toccare nulla, copia i file attuali in memory/backups/all-<data>/.
      const day = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
      const bak = path.join(MEM_DIR, 'backups', `all-${day}`);
      try {
        fs.mkdirSync(bak, { recursive: true });
        for (const name of ALL_FILES) {
          const src = path.join(MEM_DIR, name);
          if (fs.existsSync(src)) fs.copyFileSync(src, path.join(bak, name));
        }
      } catch (e) { return json(res, 500, { ok: false, error: 'Backup non riuscito: ' + e.message }); }
      try {
        for (const [name, content] of Object.entries(files)) fs.writeFileSync(path.join(MEM_DIR, name), content, 'utf8');
      } catch (e) { return json(res, 500, { ok: false, error: 'Scrittura non riuscita: ' + e.message }); }
      // Ricarica lo stato vivo (azienda, memoria, skill) senza riavviare.
      try { company._reset(); } catch {}
      try { skills._reset(); } catch {}
      const stOwner = profileState('');
      try { stOwner.mem = { facts: [], ...JSON.parse(fs.readFileSync(stOwner.memFile, 'utf8')) }; } catch {}
      if (!Array.isArray(stOwner.mem.facts)) stOwner.mem.facts = [];
      stOwner.memSeq = stOwner.mem.facts.reduce((m, f) => Math.max(m, f.id || 0), 0);
      stOwner.journal.length = 0;
      for (const j of readJsonlFile(stOwner.journalFile)) stOwner.journal.push(j);
      try { stOwner.gui = { ...guiEmptyState(), ...JSON.parse(fs.readFileSync(stOwner.guiFile, 'utf8')) }; } catch {}
      broadcastMemory(stOwner);
      return json(res, 200, { ok: true, imported: Object.keys(files), backup: `backups/all-${day}` });
    }
    const out = {};
    for (const name of ALL_FILES) {
      try {
        const f = path.join(MEM_DIR, name);
        if (fs.existsSync(f) && fs.statSync(f).size <= 8 * 1024 * 1024) out[name] = fs.readFileSync(f, 'utf8');
      } catch {}
    }
    return json(res, 200, { ok: true, format: 'ultron-export', version: 1, exportedAt: new Date().toISOString(), notes: 'Le chiavi di accesso (Google, telefoni, APNs) non sono incluse.', files: out });
  }
  if (p === '/api/upload' && req.method === 'POST') return receiveUpload(req, res, url);
  if (p.startsWith('/files/')) {
    const e = OUTBOX.get(p.slice(7));
    if (!e || !fs.existsSync(e.file)) return json(res, 404, { ok: false, error: 'That file link expired' });
    res.writeHead(200, {
      'content-type': e.mime, 'content-length': e.size, 'cache-control': 'private, max-age=86400',
      'content-disposition': `${url.searchParams.has('inline') ? 'inline' : 'attachment'}; filename*=UTF-8''${encodeURIComponent(e.name)}`,
    });
    return fs.createReadStream(e.file).pipe(res);
  }

  for (const [prefix, dir] of MOUNTS) {
    if (!p.startsWith(prefix)) continue;
    const file = path.join(dir, p.slice(prefix.length));
    if (!file.startsWith(dir + path.sep)) break;
    let st;
    try { st = await fsp.stat(file); } catch { break; }
    if (!st.isFile()) break;
    // Video e file grandi: streaming con supporto Range (serve al lettore <video> per partire e andare avanti/indietro).
    const type = MIME[path.extname(file)] || 'application/octet-stream';
    const head = req.method === 'HEAD';
    const m = /^bytes=(\d*)-(\d*)$/i.exec(String(req.headers.range || '').trim());
    if (m && (m[1] !== '' || m[2] !== '')) {
      let start, end;
      if (m[1] === '') {
        start = Math.max(0, st.size - Number(m[2]));
        end = st.size - 1;
      } else {
        start = Number(m[1]);
        end = m[2] === '' ? st.size - 1 : Math.min(st.size - 1, Number(m[2]));
      }
      if (!Number.isFinite(start) || !Number.isFinite(end) || start > end || start >= st.size) {
        res.writeHead(416, { 'content-range': `bytes */${st.size}` });
        return res.end();
      }
      res.writeHead(206, {
        'content-type': type, 'content-length': end - start + 1, 'accept-ranges': 'bytes',
        'content-range': `bytes ${start}-${end}/${st.size}`, 'cache-control': 'no-cache',
      });
      if (head) return res.end();
      return fs.createReadStream(file, { start, end }).on('error', () => res.destroy()).pipe(res);
    }
    res.writeHead(200, {
      'content-type': type, 'content-length': st.size, 'accept-ranges': 'bytes', 'cache-control': 'no-cache',
    });
    if (head) return res.end();
    return fs.createReadStream(file).on('error', () => res.destroy()).pipe(res);
  }
  // Route Pro Suite (#17, #19, #27, #34, #37, #43, #55, #57, #67, #74, #98) gestite in server/routes-pro.js.
  if (p.startsWith('/api/pro/') && await handleProRoutes(req, res, p, url, {
    json, readJson, memDir: MEM_DIR, workspaceDir: WORKSPACE, ollamaUrl: CONFIG.ollama,
    ownerState: OWNER_STATE, chatOnce, model: PREFS.model || CONFIG.model, isWin: IS_WIN,
  })) return;

  // Route JARVIS & Vita Quotidiana (101-130) gestite in server/routes-jarvis.js.
  if (p.startsWith('/api/jarvis/') && await handleJarvisRoutes(req, res, p, url, {
    json, readJson, memDir: MEM_DIR, root: ROOT, shortsDir: shorts.DIR, pluginsDir: PLUGINS_DIR,
    ownerState: OWNER_STATE, company, studio, chatOnce, model: PREFS.model || CONFIG.model,
    notifyEveryone, saveMemory,
    broadcast: msg => { for (const c of clients) c.send(msg); },
    setVolume: level => TOOLS.set_volume({}, { level }),
    setPersona: id => { PREFS.persona = id; writeJsonAtomic(PREFS_FILE, PREFS).catch(() => {}); },
    openApp: name => TOOLS.open_app({}, { name }),
    openUrl: u => TOOLS.open_url({}, { url: u }),
  })) return;

  // Tutte le route delle estensioni roadmap (Parti 1-10) gestite in server/routes-ext.js.
  if (p.startsWith('/api/') && await handleExtRoutes(req, res, p, url, {
    json, readJson, memDir: MEM_DIR, root: ROOT, shortsDir: shorts.DIR, ttsDir: TTS_DIR,
    ollamaUrl: CONFIG.ollama, st, guest, chatOnce, model: PREFS.model || CONFIG.model,
    edge, company, studio, notifyEveryone, saveMemory, teamRunModel, automationHandlers,
    openApp: name => TOOLS.open_app({}, { name }),
    openUrl: u => TOOLS.open_url({}, { url: u }),
  })) return;

  if (p.startsWith('/api/')) return json(res, 404, { ok: false, error: `Unknown endpoint: ${p}` });
  res.writeHead(404, { 'content-type': 'text/plain' });
  res.end('Not found');
}
const server = http.createServer((req, res) => {
  handleHttp(req, res).catch(e => {
    logError(`http ${req.method} ${req.url}`, e);
    try { if (!res.headersSent) json(res, 500, { ok: false, error: 'Errore interno del server' }); else res.end(); } catch {}
  });
});

// Ollama (estratto in server/ollama.js con supporto Native Function Calling + fallback automatico)
const ollamaChat = (model, messages, opts = {}) => ollamaStream(CONFIG.ollama, model, messages, { ...opts, numCtx: NUM_CTX });

// Every model call goes through here: external providers (openai/..., anthropic/..., groq/...),
// gemini-* models to Google, and the rest to Ollama. Falls back cleanly to Ollama local if cloud fails.
async function* chat(model, messages, opts = {}) {
  const inTokens = budget.estimateTokens(messages.map(m => m.content || '').join(' '));
  let outChars = 0;
  const finish = usedModel => {
    try { budget.recordUsage(MEM_DIR, { model: usedModel, inTokens, outTokens: Math.ceil(outChars / 4) }); } catch {}
  };
  if (providers.parseProviderModel(model)) {
    let said = false;
    try {
      for await (const text of providers.providerChat(MEM_DIR, model, messages, opts)) { said = true; outChars += text.length; yield text; }
      finish(model);
      return;
    } catch (e) {
      if (said || opts.signal?.aborted) throw e;
      console.log(`  ⚠ ${model}: ${e.message} — answering with ${CONFIG.fallbackModel}`);
      if (opts.stats) opts.stats.fallback = CONFIG.fallbackModel;
      for await (const text of ollamaChat(CONFIG.fallbackModel, messages, opts)) { outChars += text.length; yield text; }
      finish(CONFIG.fallbackModel);
      return;
    }
  }
  if (!isGemini(model)) {
    for await (const text of ollamaChat(model, messages, opts)) { outChars += text.length; yield text; }
    finish(model);
    return;
  }
  let said = false;
  try {
    for await (const text of geminiChat(model, messages, opts)) { said = true; outChars += text.length; yield text; }
    finish(model);
  } catch (e) {
    if (said || opts.signal?.aborted) throw e;
    console.log(`  ⚠ ${model}: ${e.message} — answering with ${CONFIG.fallbackModel}`);
    if (opts.stats) opts.stats.fallback = CONFIG.fallbackModel;
    for await (const text of ollamaChat(CONFIG.fallbackModel, messages, opts)) { outChars += text.length; yield text; }
    finish(CONFIG.fallbackModel);
  }
}

// One whole reply, not streamed. Model errors come back as { ok: false }; a cancel still throws.
async function chatOnce(model, messages, opts = {}) {
  try {
    let text = '';
    for await (const t of chat(model, messages, opts)) text += t;
    return { ok: true, text: text.trim() };
  } catch (e) {
    if (opts.signal?.aborted) throw e;
    return { ok: false, error: e.message };
  }
}

// Modello per gli agenti dell'azienda: una risposta intera, non in streaming.
async function companyRunModel(system, user) {
  const model = PREFS.model || CONFIG.model;
  return chatOnce(model, [{ role: 'system', content: system }, { role: 'user', content: user }], { options: { num_predict: 900, temperature: 0.6 } });
}

// Agenti con strumenti: le persone dei settori che lavorano davvero sul browser (YouTube, ricerche).
// Stesso formato <action> del nucleo, ma qui il ciclo e chiuso: l'agente agisce, guarda il risultato
// e va avanti da solo finche non ha finito. Alla fine riporta i fatti veri, senza inventare.
const AGENT_TOOLS = new Set(['open_url', 'search_web', 'play_youtube', 'read_screen', 'see_screen', 'click', 'click_element', 'type_text', 'press_keys', 'scroll', 'verify']);
const AGENT_VIDEO_TOOLS = new Set(['video_list', 'video_next', 'video_mark_used', 'video_create']);

// Strumenti locali per la cartella shorts/ (video da caricare su YouTube).
function agentVideoTool(a) {
  if (a.tool === 'video_list') {
    const all = shorts.list().map(v => ({
      name: v.name, used: v.used, usedAt: v.usedAt || undefined, path: v.path,
      sizeMB: Math.round((v.size / 1048576) * 10) / 10, url: v.url || undefined, title: v.title || undefined,
    }));
    return { tool: 'video_list', ok: true, dir: shorts.DIR, total: all.length, unused: all.filter(v => !v.used).length, videos: all };
  }
  if (a.tool === 'video_next') {
    const v = shorts.next();
    if (!v) return { tool: 'video_next', ok: false, error: `Nessun video non usato nella cartella shorts (${shorts.DIR}). Dillo al capo e chiedigli di aggiungerne uno.` };
    return {
      tool: 'video_next', ok: true, name: v.name, file: v.path,
      sizeMB: Math.round((v.size / 1048576) * 10) / 10,
      titolo: v.title || undefined, descrizione: v.description || undefined,
      rimasti: shorts.list().filter(x => !x.used).length,
      nota: 'Carica questo file in YouTube Studio. Alla fine chiama video_mark_used con questo nome solo se il caricamento e riuscito.',
    };
  }
  if (a.tool === 'video_mark_used') {
    const m = shorts.mark(a.args?.name, { url: a.args?.url, title: a.args?.title });
    if (!m) return { tool: 'video_mark_used', ok: false, error: `Video non trovato nella cartella shorts: ${String(a.args?.name || '')}. Usa video_list per vedere i nomi esatti.` };
    return { tool: 'video_mark_used', ok: true, name: m.name, used: true, url: m.url || undefined };
  }
  if (a.tool === 'video_create') {
    const r = studio.start({ prompt: a.args?.prompt, ratio: a.args?.ratio, duration: a.args?.duration });
    if (!r.ok) return { tool: 'video_create', ok: false, error: r.error };
    return { tool: 'video_create', ok: true, job: r.job.id, message: 'Video AI avviato: personaggi 3D come li descrivi tu (persone, cartoon, robot, animali, alieni...) che parlano e si muovono (Ollama, Pollinations, Edge TTS, Pillow, ffmpeg). Ci vogliono alcuni minuti; il risultato arriva nello Studio video AI del settore YouTube e nella cartella shorts.' };
  }
  return null;
}
const AGENT_TOOL_GUIDE = `

Hai il controllo del browser e dello schermo del capo. Per agire scrivi un tag azione su una riga sola:
<action>{"tool": "NOME", "args": {...}}</action>
Strumenti che puoi usare:
- open_url {"url": "https://..."} — apre la pagina nel browser del capo (gia collegato al suo account).
- read_screen {} — legge lo schermo: elenco di elementi cliccabili numerati [n] e screenshot.
- see_screen {"question": "..."} — guarda lo screenshot e risponde a una domanda su quello che si vede.
- click {"mark": n} — clicca l'elemento numerato [n] dello screenshot (oppure {"x": ..., "y": ...}).
- click_element {"name": "testo del pulsante o link"} — clicca un elemento per nome.
- type_text {"text": "..."} — scrive nel campo selezionato.
- press_keys {"keys": "return"} — preme un tasto (return, tab, escape, ctrl+a, ...).
- scroll {"direction": "down|up", "amount": 5} — scorre la pagina.
- search_web {"query": "..."} — cerca su Google nel browser.
- verify {"goal": "cosa deve essere vero"} — controlla sullo schermo se l'azione e riuscita.
- video_list {} — elenca i video nella cartella shorts del capo, con usato/non usato e il percorso completo del file.
- video_next {} — prende il prossimo video NON usato dalla cartella e restituisce nome e percorso completo del file da caricare. Usalo quando il capo chiede di caricare uno short o un video senza dire quale file.
- video_mark_used {"name": "nome file", "url": "link del video pubblicato", "title": "titolo"} — segna il video come gia usato. Chiamalo SOLO dopo che il caricamento e davvero riuscito (video pubblicato o visibile su YouTube).
- video_create {"prompt": "cosa deve mostrare il video, e come devono essere i personaggi", "ratio": "9:16", "duration": 6} — crea un video gratis in 3D con personaggi come li descrive l'utente (persone, cartoon, robot, animali, alieni... se non dice nulla: cartoon colorati) che parlano e si muovono (Ollama, Pollinations, Edge TTS, Pillow, ffmpeg). Durata massima 60 secondi. Ci vogliono alcuni minuti: non dire che e pronto.
Regole:
- Fai UNA azione per volta: scrivi una frase brevissima di stato in italiano (2-5 parole) e il tag azione. Poi aspetta i [TOOL RESULTS].
- Dopo ogni azione guarda il risultato (e lo screenshot se c'e) prima di scegliere la prossima.
- Non dire mai che hai fatto qualcosa se non lo hai fatto davvero. Non inventare numeri, commenti, titoli o pubblicazioni.
- Per YouTube lavora su https://studio.youtube.com con il browser del capo: e gia dentro il suo account. Per i commenti apri la sezione Commenti; per caricare un video usa Crea > Carica video; per i numeri apri la Dashboard o Analytics e leggili dallo schermo.
- Per caricare un video dalla cartella shorts: prima chiama video_next (o video_list se il capo indica un nome). Poi su YouTube Studio fai Crea > Carica video; nella finestra di scelta del file digita il percorso completo restituito (campo "Nome file") e premi return. Compila titolo e descrizione: se video_next restituisce titolo e descrizione usali, altrimenti usa il nome del file come titolo. Imposta la visibilita e pubblica o salva. Aspetta che il caricamento finisca. Solo se il video e davvero pubblicato o caricato, chiama video_mark_used con il nome del file; se il caricamento fallisce NON segnarlo e dillo al capo.
- Se una pagina non si apre, un pulsante non c'e o manca un dato (per esempio il file del video), fermati e dillo chiaramente in italiano.
- Quando hai finito, NON scrivere altri tag azione: scrivi una risposta finale breve in italiano con i fatti e i numeri veri che hai visto.`;

async function teamToolRun(agent, system, prompt) {
  const model = PREFS.model || CONFIG.model;
  const vision = await hasVision(model);
  const fake = {
    model, coderModel: '', autoApprove: false,
    send() {}, async request() { return null; }, newTurn() { return 0; },
  };
  const messages = [
    { role: 'system', content: system + AGENT_TOOL_GUIDE },
    { role: 'user', content: prompt },
  ];
  let final = '', lastText = '';
  const typed = new Set();
  for (let step = 0; step < 12; step++) {
    let raw = '';
    const ac = new AbortController();
    const timer = setTimeout(() => ac.abort(), 120000);
    try {
      for await (const chunk of chat(model, messages, { signal: ac.signal, options: { stop: ['[TOOL RESULTS]'], num_predict: 700, temperature: 0.5 } })) raw += chunk;
    } catch (e) {
      clearTimeout(timer);
      final = lastText || `Errore del modello: ${e.message}`;
      break;
    }
    clearTimeout(timer);
    const actions = [...raw.matchAll(/<action>([\s\S]*?)<\/action>/g)].map(m => parseAction(m[1])).filter(Boolean);
    const spoken = raw.replace(/<action>[\s\S]*?<\/action>| thinking[\s\S]*?(<\/think>|$)/g, '').replace(/\s+/g, ' ').trim();
    if (spoken) lastText = spoken;
    messages.push({ role: 'assistant', content: raw.trim() || '…' });
    if (!actions.length) { final = spoken || lastText; break; }
    const a = actions[0];
    let result;
    const local = AGENT_VIDEO_TOOLS.has(a.tool) ? agentVideoTool(a) : null;
    if (local) {
      result = local;
      console.log(`  ▸ ${a.tool} ${JSON.stringify(brief(a.args || {}))} → ${result.ok ? 'ok' : 'FAILED'}`);
    } else if (!AGENT_TOOLS.has(a.tool)) {
      result = { tool: a.tool, ok: false, error: 'Strumento non disponibile per questo agente. Usa gli strumenti del browser o video_next/video_list/video_mark_used.' };
    } else if (a.tool === 'type_text' && String(a.args?.text || '').trim() && typed.has(String(a.args.text).trim())) {
      result = { tool: a.tool, ok: false, error: 'Testo gia scritto in questo compito: non scriverlo di nuovo. Se e nel campo, invialo; se no, guarda lo schermo.' };
    } else {
      const r = await runTool(fake, a, null, false);
      if (a.tool === 'type_text' && r.ok) typed.add(String(a.args?.text || '').trim());
      const shot = r.screenshot; delete r.screenshot;
      result = { tool: a.tool, ...r };
      if (shot && vision) {
        messages.push({ role: 'user', content: `[TOOL RESULTS]\n${JSON.stringify(result).slice(0, 3000)}\nLo screenshot allegato e lo schermo adesso. Se il compito non e finito, scrivi 2-5 parole di stato e la prossima azione. Se e finito, rispondi in una frase breve con i fatti veri.`, images: [shot] });
        continue;
      }
    }
    messages.push({ role: 'user', content: `[TOOL RESULTS]\n${JSON.stringify(result).slice(0, 3000)}\nSe il compito non e finito, scrivi 2-5 parole di stato e la prossima azione. Se e finito, rispondi in una frase breve in italiano con i fatti veri.` });
    if (messages.length > 16) messages.splice(1, messages.length - 15);
  }
  if (!final) final = lastText || 'Non ho una risposta da riportare.';
  return { ok: true, text: final };
}

async function teamRunModel(system, user, agent) {
  if (agent && agent.tools) return teamToolRun(agent, system, user);
  return companyRunModel(system, user);
}

async function listModels() {
  const gemini = geminiKey() ? GEMINI_MODELS : [];
  try {
    const r = await fetch(`${CONFIG.ollama}/api/tags`);
    const j = await r.json();
    return [...gemini, ...(j.models || []).map(m => m.name)];
  } catch { return gemini; }
}

const capsCache = new Map();
async function hasVision(model) {
  if (isGemini(model)) return true;
  if (capsCache.has(model)) return capsCache.get(model);
  let v = false;
  try {
    const r = await fetch(`${CONFIG.ollama}/api/show`, { method: 'POST', body: JSON.stringify({ model }) });
    const j = await r.json();
    v = (j.capabilities || []).includes('vision');
  } catch {}
  capsCache.set(model, v);
  return v;
}

function warmUp(model) {
  if (isGemini(model)) return;
  fetch(`${CONFIG.ollama}/api/generate`, {
    method: 'POST',
    body: JSON.stringify({ model, prompt: '', keep_alive: '30m', options: { num_ctx: NUM_CTX } }),
  }).catch(() => {});
}

// Speech
// Two persistent engines, both speaking the same line protocol ("<id>\t<voice>\t<out.wav>\t<text>"):
//   kokoro, Kokoro-82M neural TTS (tts/kokoro_server.py): smooth, natural voices.
//   mac   , AVSpeechSynthesizer helper (tts/speak.swift): instant, but robotic.
// If an engine is missing or still loading, speech falls back to the next one, then to `say`.

const KOKORO_PY = IS_WIN ? path.join(ROOT, 'tts', 'venv', 'Scripts', 'python.exe') : path.join(ROOT, 'tts', 'venv', 'bin', 'python');
// Piper: neural Italian voice, local and free (tts/venv-piper + tts/piper/*.onnx). Used when Kokoro is missing.
const PIPER_PY = IS_WIN ? path.join(ROOT, 'tts', 'venv-piper', 'Scripts', 'python.exe') : path.join(ROOT, 'tts', 'venv-piper', 'bin', 'python');
const PIPER_DIR = path.join(ROOT, 'tts', 'piper');
const PIPER_FILES = { serena: 'it_IT-serena-high.onnx', paola: 'it_IT-paola-medium.onnx' };
// The built-in voice when no neural engine is installed: AVSpeechSynthesizer on the Mac, System.Speech on Windows.
const SYS_VOICE = IS_WIN ? 'win:Elsa' : 'mac:Alice';   // Italian voices: Elsa on Windows, Alice on macOS

const VOICES = [
  { id: 'kokoro:bm_george', label: 'George · British male' },
  { id: 'kokoro:bm_fable', label: 'Fable · British male' },
  { id: 'kokoro:bm_lewis', label: 'Lewis · British male' },
  { id: 'kokoro:bm_daniel', label: 'Daniel · British male' },
  { id: 'kokoro:am_michael', label: 'Michael · American male' },
  { id: 'kokoro:am_fenrir', label: 'Fenrir · American male' },
  { id: 'kokoro:am_puck', label: 'Puck · American male' },
  { id: 'kokoro:bf_emma', label: 'Emma · British female' },
  { id: 'kokoro:bf_isabella', label: 'Isabella · British female' },
  { id: 'kokoro:af_heart', label: 'Heart · American female' },
  { id: 'kokoro:af_bella', label: 'Bella · American female' },
  { id: 'kokoro:im_nicola', label: 'Nicola · Italian male' },
  { id: 'kokoro:if_sara', label: 'Sara · Italian female' },
  { id: 'piper:serena', label: 'Serena · Italiana naturale e calma' },
  { id: 'piper:paola', label: 'Paola · Italiana naturale' },
  IS_WIN ? { id: 'win:Elsa', label: 'Elsa · Italian (Windows)' } : { id: 'mac:Alice', label: 'Alice · Italian (macOS)' },
  ...edge.VOICES.map(v => ({ id: `edge:${v.id}`, label: v.label })),
];

class Engine {
  constructor(name, cmd, args) {
    this.name = name;
    this.ready = false;
    this.waiters = new Map();
    this.seq = 0;
    this.whenReady = new Promise(r => { this.markReady = r; });
    const p = spawn(cmd, args, { stdio: ['pipe', 'pipe', 'pipe'], windowsHide: true });
    this.proc = p;
    let buf = '';
    p.stdout.on('data', d => {
      buf += d;
      let i;
      while ((i = buf.indexOf('\n')) >= 0) {
        const line = buf.slice(0, i).trim();
        buf = buf.slice(i + 1);
        if (line === 'ready') { this.ready = true; this.markReady(); console.log(`  ${name} voice engine ready`); continue; }
        const [id, status] = line.split(' ');
        this.waiters.get(id)?.(status === 'ok');
        this.waiters.delete(id);
      }
    });
    // Always drain stderr, or a chatty engine blocks once the pipe buffer fills.
    p.stderr.on('data', d => { if (process.env.ULTRON_DEBUG) process.stderr.write(d); });
    const fail = () => {
      if (this.proc !== p) return;
      this.proc = null;
      this.ready = false;
      for (const f of this.waiters.values()) f(false);
      this.waiters.clear();
    };
    p.on('exit', code => { if (this.proc === p) console.log(`  ${name} voice engine exited (${code})`); fail(); });
    p.on('error', fail);
  }
  // fields: leading tab-separated columns (voice, and engine-specific speed/pitch) before out+text.
  synth(fields, out, text) {
    if (!this.proc || !this.ready) return Promise.resolve(false);
    const id = String(++this.seq);
    return new Promise(resolve => {
      const t = setTimeout(() => { this.waiters.delete(id); resolve(false); }, 20000);
      this.waiters.set(id, v => { clearTimeout(t); resolve(v); });
      this.proc.stdin.write(`${id}\t${fields.join('\t')}\t${out}\t${text.replace(/[\t\n\r]+/g, ' ')}\n`);
    });
  }
}

const engines = {};

// Compiles a native helper if it's missing or older than its source: Swift on the Mac, C# on
// Windows (with the .NET Framework compiler that ships with every Windows 10/11 install).
function ensureHelper(src, bin, what) {
  if (fs.existsSync(bin) && fs.statSync(bin).mtimeMs >= fs.statSync(src).mtimeMs) return;
  console.log(`  compiling ${what}…`);
  if (!IS_WIN) return execFileSync('swiftc', ['-O', src, '-o', bin], { stdio: 'ignore' });
  const fw = path.join(process.env.WINDIR || 'C:\\Windows', 'Microsoft.NET', fs.existsSync(path.join(process.env.WINDIR || 'C:\\Windows', 'Microsoft.NET', 'Framework64')) ? 'Framework64' : 'Framework', 'v4.0.30319');
  const wpf = path.join(fw, 'WPF');
  execFileSync(path.join(fw, 'csc.exe'), [
    '/nologo', '/optimize+', '/codepage:65001', '/target:exe', `/out:${bin}`,
    '/r:System.dll', '/r:System.Core.dll', '/r:System.Drawing.dll', '/r:System.Windows.Forms.dll', '/r:System.Management.dll',
    `/r:${path.join(wpf, 'UIAutomationClient.dll')}`, `/r:${path.join(wpf, 'UIAutomationTypes.dll')}`, `/r:${path.join(wpf, 'WindowsBase.dll')}`,
    src,
  ], { stdio: 'ignore', windowsHide: true });
}

// Keeps the computer from fully sleeping so the microphone stays alive for clap-to-wake.
// The display can still turn off; only deep system sleep (which halts everything) is prevented.
let caffeine = null;
function setKeepAwake(on) {
  if (on && !caffeine) {
    caffeine = IS_WIN ? spawn(CONTROL, ['awake'], { windowsHide: true }) : spawn('caffeinate', ['-s']); // prevent system sleep while on AC power
    caffeine.on('error', () => { caffeine = null; });
    caffeine.on('exit', () => { caffeine = null; });
    console.log(`  keep-awake on (the ${HOST} will not deep-sleep)`);
  } else if (!on && caffeine) {
    caffeine.kill();
    caffeine = null;
    console.log('  keep-awake off');
  }
}

function startEngines() {
  if (IS_WIN) {
    engines.sys = new Engine('Windows', 'powershell.exe', ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-File', path.join(ROOT, 'tts', 'speak.ps1')]);
  } else try {
    ensureHelper(path.join(ROOT, 'tts', 'speak.swift'), path.join(ROOT, 'tts', 'speak'), 'macOS speech engine');
    const bin = path.join(ROOT, 'tts', 'speak');
    engines.sys = new Engine('macOS', bin, ['Alice', String(CONFIG.speechRate)]);
  } catch {
    console.log('  (swiftc unavailable — macOS voice will use `say`)');
  }
  if (fs.existsSync(KOKORO_PY)) {
    console.log('  loading Kokoro neural voice…');
    engines.kokoro = new Engine('Kokoro', KOKORO_PY, [path.join(ROOT, 'tts', 'kokoro_server.py')]);
  } else {
    console.log(`  (Kokoro not installed — run ${IS_WIN ? 'setup-voice.bat' : './setup-voice.sh'} for the smooth neural voice)`);
  }
}

function piperOk(voice) {
  return fs.existsSync(PIPER_PY) && !!PIPER_FILES[voice] && fs.existsSync(path.join(PIPER_DIR, PIPER_FILES[voice]));
}

const EDGE_DEFAULT = 'edge:it-IT-IsabellaNeural';   // voce neurale gratuita (Edge TTS), nessuna chiave
const isSysVoice = v => /^(win|mac):/.test(String(v || ''));
function defaultVoice() {
  const sys = SYS_VOICE.split(':')[0];
  let v = CONFIG.voice.includes(':') ? CONFIG.voice
    : /^[a-z][fm]_/.test(CONFIG.voice) ? `kokoro:${CONFIG.voice}` : `${sys}:${CONFIG.voice}`;
  if (v.startsWith('kokoro:') && !fs.existsSync(KOKORO_PY)) v = piperOk('serena') ? 'piper:serena' : SYS_VOICE;
  if (v.startsWith('piper:') && !piperOk(v.split(':')[1])) v = fs.existsSync(KOKORO_PY) ? 'kokoro:im_nicola' : SYS_VOICE;
  if (isSysVoice(v) && edge.available()) v = EDGE_DEFAULT;
  return VOICES.some(x => x.id === v) || v.startsWith(`${sys}:`) || v.startsWith('edge:') || v.startsWith('piper:') ? v : SYS_VOICE;
}

function sayFallback(text, out, voice, rate, pitch) {
  return new Promise(resolve => {
    const wpm = Math.round(CONFIG.rate * rate);
    const p = spawn('say', ['-v', voice, '-r', String(wpm), '-o', out, '--data-format=LEI16@22050', '-f', '-']);
    p.on('error', () => resolve(false));
    p.on('close', code => resolve(code === 0));
    p.stdin.end(`[[pbas ${Math.round(50 * pitch)}]] ${text}`); // pbas = baseline pitch
  });
}

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

let ttsSeq = 0;

// Piper neural voice (locale, gratuita): un processo per frase, voce italiana naturale e calma.
function piperSynth(voice, out, text, { speed = 1, pitch = 1 } = {}) {
  return new Promise(resolve => {
    const model = path.join(PIPER_DIR, PIPER_FILES[voice] || '');
    if (!fs.existsSync(PIPER_PY) || !PIPER_FILES[voice] || !fs.existsSync(model)) return resolve(false);
    const len = clamp(1.12 * pitch / speed, 0.6, 2.2).toFixed(2); // slightly slower = calm
    const p = spawn(PIPER_PY, ['-m', 'piper', '-m', model, '-f', out, '--length-scale', len, '--sentence-silence', '0.35'], { stdio: ['pipe', 'ignore', 'ignore'], windowsHide: true });
    const t = setTimeout(() => { try { p.kill(); } catch {} resolve(false); }, 60000);
    p.on('error', () => { clearTimeout(t); resolve(false); });
    p.on('close', code => { clearTimeout(t); resolve(code === 0 && fs.existsSync(out) && fs.statSync(out).size > 100); });
    p.stdin.end(String(text));
  });
}

// pitch/speed are independent: Kokoro's `speed` sets tempo (pitch-preserving); the residual
// pitch shift is applied in the browser via playbackRate, and the Kokoro speed is pre-divided
// by pitch so the net tempo stays exactly `speed`. The macOS voice shifts pitch natively.
async function synth(text, voiceId, { pitch = 1, speed = 1 } = {}) {
  const [engine, voice] = voiceId.split(':');
  const macVoice = engine === 'mac' || engine === 'win' ? voice : SYS_VOICE.split(':')[1];
  // Voce neurale gratuita (Edge TTS, nessuna chiave): se il pacchetto edge-tts c'e, l'audio arriva da li (mp3).
  // Se fallisce, si usa la voce locale.
  if (engine === 'edge') {
    try {
      const name = `${Date.now()}-${ttsSeq++}.mp3`;
      const out = path.join(TTS_DIR, name);
      if (await edge.synth(text, voice, out, { pitch, speed })) return { url: `/tts/${name}`, rate: 1 };
    } catch (e) {
      if (process.env.ULTRON_DEBUG) console.log(`  voce Edge non riuscita: ${e.message}`);
    }
  }
  const name = `${Date.now()}-${ttsSeq++}.wav`;
  const out = path.join(TTS_DIR, name);
  let ok = false, rate = 1;
  if (engine === 'kokoro' && engines.kokoro?.proc) {
    if (!engines.kokoro.ready && !engines.kokoro.gaveUp) {
      await Promise.race([engines.kokoro.whenReady, new Promise(r => setTimeout(r, 12000))]);
      if (!engines.kokoro.ready) engines.kokoro.gaveUp = true;
    }
    const kSpeed = clamp(speed / pitch, 0.5, 2).toFixed(3);
    ok = await engines.kokoro.synth([voice, kSpeed], out, text);
    if (ok) rate = pitch; // browser lifts/drops pitch; tempo already compensated
  }
  if (!ok && engine === 'piper') {
    ok = await piperSynth(voice, out, text, { speed, pitch });
    if (ok) rate = pitch;
  }
  if (!ok && engines.sys) ok = await engines.sys.synth([macVoice, (CONFIG.speechRate * speed).toFixed(3), pitch.toFixed(3)], out, text);
  if (!ok && !IS_WIN) ok = await sayFallback(text, out, macVoice, speed, pitch);
  return ok ? { url: `/tts/${name}`, rate } : null;
}

// Clean up old audio files.
setInterval(async () => {
  const cutoff = Date.now() - 10 * 60 * 1000;
  for (const f of await fsp.readdir(TTS_DIR)) {
    const fp = path.join(TTS_DIR, f);
    const st = await fsp.stat(fp).catch(() => null);
    if (st && st.mtimeMs < cutoff) fsp.rm(fp, { force: true });
  }
}, 60 * 1000);

function speak(s, turn, text) {
  const clean = cleanForSpeech(text);
  if (!clean || !/[\p{L}\p{N}]/u.test(clean) || !s.tts) return;
  const job = synth(clean, s.voice, { pitch: s.pitch, speed: s.speed }); // parallel; delivered in order
  s.ttsChain = s.ttsChain.then(async () => {
    const r = await job;
    if (r && turn === s.turn) s.send({ type: 'audio', url: r.url, rate: r.rate, turn });
    if (s.native && turn === s.turn) phoneLog(s, `Mac: sent voice clip "${text.slice(0, 40)}"${r ? '' : ' (speech FAILED)'}`);
  });
}

// Splits streamed text into sentences so speech starts before the reply finishes.
class Speech {
  // hold: keep it quiet until the step ends, then release() it or drop it.
  constructor(s, turn, hold = false) { this.s = s; this.turn = turn; this.buf = ''; this.hold = hold; }
  add(t) {
    this.buf += t;
    if (this.hold) return;
    for (;;) {
      const re = /[.!?]+(?=\s)|\n/g;
      let m, cut = -1;
      while ((m = re.exec(this.buf))) {
        const end = m.index + m[0].length;
        if (end >= 14 || m[0] === '\n') { cut = end; break; }
      }
      if (cut < 0) break;
      speak(this.s, this.turn, this.buf.slice(0, cut));
      this.buf = this.buf.slice(cut);
    }
  }
  flush() { if (!this.hold) speak(this.s, this.turn, this.buf); this.buf = ''; }
  release() { const t = this.buf; this.buf = ''; this.hold = false; this.add(t); this.flush(); }
}

// Stream & action parser estratti in server/stream-parser.js
const parseAction = body => parseActionWith(body, TOOLS, skills.byId);

// Tools

const run = (cmd, args, opts = {}) => new Promise(resolve => {
  execFile(cmd, args, { timeout: 30000, maxBuffer: 8e6, windowsHide: true, ...opts }, (err, stdout, stderr) => {
    resolve({
      code: err ? (typeof err.code === 'number' ? err.code : 1) : 0,
      stdout: String(stdout || ''),
      stderr: String(stderr || (err && err.message) || ''),
    });
  });
});

const expandPath = (p, base = WORKSPACE) => {
  p = String(p || '').trim();
  if (p.startsWith('~')) p = path.join(os.homedir(), p.slice(1));
  return path.resolve(base, p);
};

// Opens a URL without ever navigating away from the ULTRON tab: in Chrome it uses (or creates)
// a regular window that isn't showing ULTRON.
async function openInBrowser(url, browser) {
  if (IS_WIN) {
    // Opens in a normal browser window; the ULTRON app window never takes regular tabs.
    const r = await win.openUrl(url, browser);
    if (!r.ok) return r;
    await sleep(1200);
    return { ok: true, message: `Opened ${url}${browser ? ' in ' + browser : ''}` };
  }
  const b = browser ? appName(browser) : '';
  const chromeRunning = (await run('pgrep', ['-x', 'Google Chrome'])).code === 0;
  if (/chrome/i.test(b) || (!b && chromeRunning)) {
    const u = url.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
    const r = await run('osascript', ['-e', `tell application "Google Chrome"
  set target to missing value
  repeat with w in windows
    set t to title of active tab of w
    if mode of w is "normal" and t does not contain "ULTRON" then
      set target to w
      exit repeat
    end if
  end repeat
  if target is missing value then
    set target to make new window
    set URL of active tab of target to "${u}"
  else
    tell target to make new tab with properties {URL:"${u}"}
  end if
  set index of target to 1
  activate
end tell`]);
    if (r.code === 0) { await sleep(1200); return { ok: true, message: `Opened ${url} in Google Chrome` }; }
  }
  const r = await run('open', b ? ['-a', b, url] : [url]);
  if (r.code !== 0) return { ok: false, error: r.stderr.trim() };
  await sleep(1200);
  return { ok: true, message: `Opened ${url}${b ? ' in ' + b : ''}` };
}

const WEB_PROMPT = `You are an elite front-end engineer and award-winning web designer.
Output ONLY one complete, self-contained HTML document — inline <style> and <script>, starting with <!DOCTYPE html> and ending with </html>. No explanations, no markdown.
Requirements: modern, polished, responsive layout; strong typography (Google Fonts allowed); tasteful animations and hover states; real, specific content (never lorem ipsum); semantic HTML; images from https://picsum.photos/seed/<word>/<w>/<h> when needed; working navigation and interactive JS where it makes sense. Write all visible website text (headings, copy, buttons, labels) in Italian, unless the brief clearly asks for another language.`;

function extractHtml(raw) {
  const start = raw.search(/<!doctype html|<html/i);
  if (start < 0) return null;
  const t = raw.slice(start);
  const end = t.toLowerCase().lastIndexOf('</html>');
  return end >= 0 ? t.slice(0, end + 7) : t.replace(/```[\s\S]*$/, '') + '\n</html>';
}

// Rilevamento comandi distruttivi/offuscati centralizzato in lib/safety.js (testato automaticamente).
const sleep = ms => new Promise(r => setTimeout(r, ms));

async function screenLocked() {
  if (IS_WIN) return win.screenLocked();
  const r = await run('ioreg', ['-n', 'Root', '-d1']);
  return /CGSSessionScreenIsLocked"\s*=\s*Yes/.test(r.stdout);
}

// Types into the focused field (the lock screen password box). The script goes in through
// stdin so the password never appears in the process list.
function typeSecret(secret) {
  const esc = secret.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
  return new Promise(resolve => {
    const p = spawn('osascript', ['-']);
    p.on('error', () => resolve(false));
    p.on('close', code => resolve(code === 0));
    p.stdin.end(`tell application "System Events"
  keystroke "${esc}"
  delay 0.2
  key code 36
end tell`);
  });
}

// Computer control (control/control.swift on the Mac, control/control.cs on Windows)

const CONTROL = path.join(ROOT, 'control', IS_WIN ? 'control.exe' : 'control');

function startControl() {
  try {
    ensureHelper(path.join(ROOT, 'control', IS_WIN ? 'control.cs' : 'control.swift'), CONTROL, 'computer control');
  } catch {
    console.log(`  (${IS_WIN ? 'the C# compiler (csc.exe) is' : 'swiftc is'} unavailable — mouse/keyboard control disabled)`);
    return;
  }
  if (IS_WIN) return;
  // Asks macOS for Accessibility + Screen Recording the first time (shows the system dialogs).
  run(CONTROL, ['perm', '--prompt']).then(r => {
    try {
      const p = JSON.parse(r.stdout);
      if (!p.accessibility) console.log('  ⚠ Accessibility permission needed for mouse/keyboard control');
      if (!p.screen) console.log('  ⚠ Screen Recording permission needed for screenshots');
    } catch {}
  });
}

async function control(...args) {
  if (!fs.existsSync(CONTROL)) return { ok: false, error: `Computer control is not available (needs ${IS_WIN ? 'the .NET Framework C# compiler' : 'swiftc'})` };
  // Shortcuts are written Mac-style everywhere (cmd+t); Windows gets its own (ctrl+t, f11, alt+left…).
  if (IS_WIN && args[0] === 'key') args = ['key', win.winCombo(args[1]), ...args.slice(2)];
  const r = await run(CONTROL, args.map(a => String(a ?? '')), { timeout: 45000 });
  const out = r.stdout.trim();
  if (r.code !== 0 || out.startsWith('ERROR:')) return { ok: false, error: out.replace(/^ERROR:\s*/, '') || r.stderr.trim() };
  return { ok: true, message: out };
}

const coord = v => Math.round(Number(v));

async function wifiDevice() {
  const r = await run('networksetup', ['-listallhardwareports']);
  const m = r.stdout.match(/Wi-Fi\n\s*Device:\s*(\w+)/);
  return m ? m[1] : 'en0';
}
async function wifi(on) {
  if (IS_WIN) return win.radio('WiFi', on);
  const dev = await wifiDevice();
  const r = await run('networksetup', ['-setairportpower', dev, on ? 'on' : 'off']);
  return r.code === 0 ? { ok: true, message: `Wi-Fi ${on ? 'on' : 'off'}` } : { ok: false, error: r.stderr.trim() || 'Failed' };
}
async function bt(on) {
  if (IS_WIN) return win.radio('Bluetooth', on);
  if ((await run('which', ['blueutil'])).code === 0) {
    const r = await run('blueutil', ['--power', on ? '1' : '0']);
    return r.code === 0 ? { ok: true, message: `Bluetooth ${on ? 'on' : 'off'}` } : { ok: false, error: r.stderr.trim() };
  }
  return { ok: false, error: 'Bluetooth toggle needs blueutil (brew install blueutil)' };
}
const hasXY = (x, y) => Number.isFinite(Number(x)) && Number.isFinite(Number(y)) && x !== '' && y !== '';

// Screenshot the screen (or a window) and ask the vision model about it. Shared by see_screen/verify.
async function lookAtScreen(s, ctx, prompt, app) {
  const perm = await control('perm');
  if (perm.ok && perm.message.includes('"screen":false')) {
    return { ok: false, error: 'Screen Recording permission is off. Enable it for the app running ULTRON in System Settings → Privacy & Security → Screen Recording, then restart ULTRON.' };
  }
  const shot = await captureScreen(app);
  if (!shot) return { ok: false, error: 'Screenshot failed' };
  return askVision(s, ctx?.signal, `This is a screenshot of the user's ${HOST}${shot.windowShot ? ` showing the ${shot.app} window` : ' screen'}. ${prompt}`, shot.image);
}

// JPEG (base64) of the app's window, or the whole screen when there's no window to target.
async function captureScreen(app, forceWindow = false) {
  if (IS_WIN) {
    const jpg = path.join(TTS_DIR, `screen-${Date.now()}-${Math.random().toString(36).slice(2, 6)}.jpg`);
    const r = await control('shot', jpg, app || '', forceWindow ? 'window' : 'auto');
    if (!r.ok || !fs.existsSync(jpg)) return null;
    let info = {};
    try { info = JSON.parse(r.message); } catch {}
    const image = (await fsp.readFile(jpg)).toString('base64');
    fsp.rm(jpg, { force: true });
    return { image, windowShot: !!info.window, app: info.app };
  }
  let target = {};
  try { target = JSON.parse((await control('target', app || '')).message); } catch {}
  const png = path.join(TTS_DIR, `screen-${Date.now()}-${Math.random().toString(36).slice(2, 6)}.png`);
  const jpg = png.replace(/\.png$/, '.jpg');
  const windowShot = (app || target.frontIsUltron || forceWindow) && target.windowId;
  await run('screencapture', windowShot ? ['-x', '-o', '-l', String(target.windowId), png] : ['-x', '-m', png]);
  if (!fs.existsSync(png)) return null;
  await run('sips', ['-s', 'format', 'jpeg', '-s', 'formatOptions', '80', '-Z', '1600', png, '--out', jpg]);
  const image = (await fsp.readFile(fs.existsSync(jpg) ? jpg : png)).toString('base64');
  fsp.rm(png, { force: true }); fsp.rm(jpg, { force: true });
  return { image, windowShot: !!windowShot, app: target.app };
}

// One image + prompt to the vision model (the chat model if it can see, else CONFIG.visionModel).
async function askVision(s, signal, prompt, image) {
  const model = (await hasVision(s.model)) ? s.model : CONFIG.visionModel;
  return chatOnce(model, [{ role: 'user', content: prompt, images: [image] }], { signal });
}

const TOOLS = {
  // Catalogo skill (/skills). Un solo tool generico: l'id scelge il modulo e l'azione.
  // Se la skill non ha ancora un handler dedicato, la esegue il nucleo di ULTRON tramite runTurn.
  async skill(s, { id, args }, ctx) {
    const cleanId = String(id || '').trim();
    if (ctx && typeof ctx === 'object' && !ctx.runTool) ctx.runTool = a => runTool(s, a, ctx.signal, false);
    const r = await skills.run(s, cleanId, args || {}, ctx);
    if (r && !r.ok && /non è ancora implementata/.test(String(r.error || ''))) {
      const sk = skills.byId.get(cleanId);
      if (sk && !s.turnActive) {
        const extra = args && Object.keys(args).length ? ` con questi argomenti: ${JSON.stringify(args)}` : '';
        const request = `Esegui la skill "${sk.title}" (${sk.id})${extra}. Usa i tuoi strumenti e dammi il risultato. Se non puoi farla del tutto, dimmi cosa hai fatto e cosa manca.`;
        s.send({ type: 'state', state: 'thinking' });
        runTurn(s, request).catch(e => console.error('[skill]', e.message));
        return { ok: true, delegated: true, message: `Skill "${sk.title}" affidata al nucleo di ULTRON.` };
      }
      if (sk && s.turnActive) return { ok: false, error: `La skill "${sk.id}" (${sk.title}) non ha un handler: eseguila direttamente con i tuoi strumenti invece di richiamare il tool skill.` };
    }
    return r;
  },

  // Pannello Mondo: mappa, meteo, viaggi, notizie, info su un luogo.
  async world_show(s, { place, mode }) {
    const m = String(mode || 'map').toLowerCase();
    const res = await world.explore(String(place || '').trim(), world.MODES.includes(m) ? m : 'map');
    if (!res.ok) return res;
    s.send({ type: 'world', data: res });
    return { ok: true, message: res.message, place: res.place?.label || null, mode: res.mode };
  },

  // Google sul PC (Gmail, Calendario e YouTube) con OAuth ufficiale. Le scritture chiedono sempre il permesso.
  async gmail_list(s, args) { return google.gmailList(args || {}); },

  async gmail_read(s, args) { return google.gmailRead(args || {}); },

  async gmail_send(s, { to, subject, body, cc, bcc }) {
    if (!google.status().connected) return { ok: false, error: 'Google non è collegato: apri http://127.0.0.1:7777/google.html e premi Collega Google.' };
    if (!to || !subject || !String(body || '').trim()) return { ok: false, error: 'Servono destinatario, oggetto e testo' };
    const ok = await s.request({ type: 'confirm_request', command: `Inviare questa email?\n\nA: ${to}${cc ? `\nCc: ${cc}` : ''}\nOggetto: ${subject}\n\n${String(body).slice(0, 900)}` }, 120000);
    if (!ok) return { ok: false, error: 'The user did not authorize sending this email' };
    return google.gmailSend({ to, subject, body, cc, bcc });
  },

  async gmail_trash(s, { ids, query, max, older_than_days, newer_than_days, exclude_from } = {}) {
    const gs = google.status();
    if (!gs.connected) return { ok: false, error: 'Google non è collegato: apri http://127.0.0.1:7777/google.html e premi Collega Google.' };
    if (!gs.gmailWrite) return { ok: false, error: 'Manca il permesso per eliminare email: apri http://127.0.0.1:7777/google.html e premi "Ricollega per Gmail", poi dai il consenso. Non dire che le hai eliminate.' };
    let list = (Array.isArray(ids) ? ids : ids ? [ids] : []).map(x => String(x || '').trim()).filter(Boolean);
    const q = google.gmailQuery({ query, older_than_days, newer_than_days, exclude_from });
    const n = Math.min(Math.max(Number(max) || 10000, 1), 10000);
    let preview = [];
    try {
      if (!list.length) {
        if (!q) return { ok: false, error: 'Dimmi quali email: un limite di giorni (older_than_days), un mittente da escludere (exclude_from), una ricerca Gmail (query) oppure gli id.' };
        list = await google.gmailListIds({ query: q, max: n });
        if (!list.length) return { ok: true, count: 0, message: 'Nessuna email corrisponde alla ricerca: non ho eliminato nulla.' };
        const found = await google.gmailList({ query: q, max: Math.min(list.length, 6) });
        preview = (found.emails || []).map(e => `${e.from} — ${e.subject}`);
      } else {
        list = [...new Set(list)].slice(0, 10000);
        const seen = await Promise.all(list.slice(0, 6).map(id => google.gmailRead({ id }).then(r => r.ok ? `${r.email.from} — ${r.email.subject}` : '').catch(() => '')));
        preview = seen.filter(Boolean);
      }
    } catch (e) {
      return { ok: false, error: `Gmail non risponde: ${e.message}` };
    }
    const head = `Spostare ${list.length} email nel Cestino? (recuperabili per 30 giorni)`;
    const maybeMore = list.length >= n ? `\nCi sono altre email oltre queste ${list.length}: ripeti la richiesta dopo per il resto.` : '';
    const body = [q ? `Ricerca: ${q}` : '', ...preview.map(x => `• ${x}`), list.length > preview.length ? `• … e altre ${list.length - preview.length}` : ''].filter(Boolean).join('\n');
    const ok = await s.request({ type: 'confirm_request', command: `${head}${body ? `\n\n${body}` : ''}${maybeMore}` }, 120000);
    if (!ok) return { ok: false, error: 'The user did not authorize deleting these emails' };
    const r = await google.gmailTrash({ ids: list });
    if (r.ok && r.message) r.message += maybeMore ? maybeMore.replace(/\n/g, ' ') : '';
    return r;
  },

  async calendar_list(s, args) { return google.calendarList(args || {}); },

  async calendar_create(s, { summary, start, end, description, location }) {
    if (!google.status().connected) return { ok: false, error: 'Google non è collegato: apri http://127.0.0.1:7777/google.html e premi Collega Google.' };
    if (!summary || !start) return { ok: false, error: 'Servono titolo e data di inizio' };
    const ok = await s.request({ type: 'confirm_request', command: `Creare questo evento nel calendario?\n\nTitolo: ${summary}\nInizio: ${start}${end ? `\nFine: ${end}` : ''}${location ? `\nLuogo: ${location}` : ''}` }, 120000);
    if (!ok) return { ok: false, error: 'The user did not authorize creating this event' };
    return google.calendarCreate({ summary, start, end, description, location });
  },

  // YouTube: lettura libera; caricare o modificare un video chiede sempre il permesso.
  async youtube_channel(s, args) { return google.youtubeChannel(args || {}); },

  async youtube_videos(s, args) { return google.youtubeVideos(args || {}); },

  async youtube_search(s, args) { return google.youtubeSearch(args || {}); },

  async youtube_upload(s, { file, title, description, tags, privacy, categoryId }) {
    if (!google.status().connected) return { ok: false, error: 'Google non è collegato: apri http://127.0.0.1:7777/google.html e premi Collega Google.' };
    if (!google.status().youtube) return { ok: false, error: 'YouTube non è autorizzato: apri http://127.0.0.1:7777/google.html e premi "Ricollega per YouTube".' };
    if (!file || !title) return { ok: false, error: 'Servono il file del video e il titolo' };
    const priv = privacy || 'private';
    const ok = await s.request({ type: 'confirm_request', command: `Caricare questo video su YouTube?\n\nFile: ${file}\nTitolo: ${title}\nPrivacy: ${priv}\n\nIl video verrà caricato in ${priv === 'public' ? 'pubblico' : priv === 'unlisted' ? 'non elencato' : 'privato'}.` }, 120000);
    if (!ok) return { ok: false, error: 'The user did not authorize uploading this video' };
    return google.youtubeUpload({ file, title, description, tags, privacy: priv, categoryId });
  },

  async youtube_update(s, { id, title, description, tags, privacy }) {
    if (!google.status().connected) return { ok: false, error: 'Google non è collegato: apri http://127.0.0.1:7777/google.html e premi Collega Google.' };
    if (!google.status().youtube) return { ok: false, error: 'YouTube non è autorizzato: apri http://127.0.0.1:7777/google.html e premi "Ricollega per YouTube".' };
    if (!id) return { ok: false, error: 'Manca l id del video' };
    if (title == null && description == null && tags == null && !privacy) return { ok: false, error: 'Niente da modificare' };
    const changes = [];
    if (title != null) changes.push(`Titolo: ${title}`);
    if (description != null) changes.push(`Descrizione: ${String(description).slice(0, 300)}`);
    if (tags != null) changes.push(`Tag: ${Array.isArray(tags) ? tags.join(', ') : tags}`);
    if (privacy) changes.push(`Privacy: ${privacy}`);
    const ok = await s.request({ type: 'confirm_request', command: `Modificare questo video su YouTube (id ${id})?\n\n${changes.join('\n')}` }, 120000);
    if (!ok) return { ok: false, error: 'The user did not authorize changing this video' };
    return google.youtubeUpdate({ id, title, description, tags, privacy });
  },

  async open_app(s, { name }) {
    const app = appName(name);
    if (!app) return { ok: false, error: 'No application name given' };
    if (IS_WIN) {
      const r = await win.openApp(app);
      if (r.ok) await sleep(1500);
      return r;
    }
    const r = await run('open', ['-a', app]);
    if (r.code !== 0) return { ok: false, error: `Could not open "${app}": ${r.stderr.trim()}` };
    await sleep(1200); // let the window appear
    return { ok: true, message: `Opened ${app}` };
  },

  async close_app(s, { name }) {
    const app = appName(name).replace(/"/g, '');
    if (IS_WIN) return win.closeApp(app);
    const r = await run('osascript', ['-e', `quit app "${app}"`]);
    return r.code === 0 ? { ok: true, message: `Closed ${app}` } : { ok: false, error: r.stderr.trim() };
  },

  async find_files(s, { query, kind }) {
    if (!query) return { ok: false, error: 'No search query given' };
    if (IS_WIN) {
      const hits = await win.findFiles(String(query), kind);
      return hits.length ? { ok: true, count: hits.length, files: hits.slice(0, 15) } : { ok: false, error: `Nothing named "${query}" found` };
    }
    const q = kind === 'folder' ? `kMDItemFSName == "*${query}*"c && kMDItemContentType == public.folder`
      : `kMDItemFSName == "*${query}*"c`;
    const r = await run('mdfind', ['-onlyin', os.homedir(), q], { timeout: 15000 });
    const hits = r.stdout.split('\n').filter(l => l && !/\/(Library|node_modules|\.)/.test(l.replace(os.homedir(), '')));
    if (!hits.length) return { ok: false, error: `Nothing named "${query}" found` };
    return { ok: true, count: hits.length, files: hits.slice(0, 15) };
  },

  // Pulizia disco guidata: guarda nelle cartelle piu comuni e dice cosa occupa spazio.
  // Non cancella niente: propone cosa si puo togliere e chiede conferma prima di farlo.
  async disk_report(s, { folder, min_mb } = {}) {
    const home = os.homedir();
    const roots = folder ? [expandPath(String(folder))] : [path.join(home, 'Downloads'), path.join(home, 'Desktop'), path.join(home, 'Documents')];
    const minBytes = Math.max(1, Number(min_mb) || 30) * 1024 * 1024;
    const SKIP = new Set(['node_modules', '.git', 'AppData', '$RECYCLE.BIN', 'System Volume Information']);
    const files = [];
    let scanned = 0;
    const walk = (dir, depth) => {
      if (depth > 4 || scanned > 12000) return;
      let list = [];
      try { list = fs.readdirSync(dir, { withFileTypes: true }); } catch { return; }
      for (const ent of list) {
        if (scanned > 12000) break;
        if (ent.name.startsWith('.')) continue;
        const full = path.join(dir, ent.name);
        if (ent.isDirectory()) { if (!SKIP.has(ent.name)) walk(full, depth + 1); continue; }
        if (!ent.isFile()) continue;
        let st;
        try { st = fs.statSync(full); } catch { continue; }
        scanned++;
        if (st.size >= 1024 * 1024) files.push({ path: full, size: st.size, mtime: st.mtimeMs });
      }
    };
    for (const r of roots) walk(r, 0);
    const big = files.slice().sort((a, b) => b.size - a.size).slice(0, 12);
    const bySize = new Map();
    for (const f of files) {
      if (f.size < minBytes) continue;
      const k = String(f.size);
      if (!bySize.has(k)) bySize.set(k, []);
      bySize.get(k).push(f);
    }
    const dupGroups = [...bySize.values()].filter(g => g.length > 1).sort((a, b) => b[0].size * b.length - a[0].size * a.length).slice(0, 6);
    const mb = n => `${(n / 1048576).toFixed(1)} MB`;
    const rel = f => f.replace(home, '~');
    if (!files.length) return { ok: true, message: `Scansione delle cartelle: nessun file oltre 1 MB trovato.`, big: [], duplicates: [] };
    const totalBig = files.reduce((a, f) => a + f.size, 0);
    const lines = [`Scansione di ${roots.map(r => rel(r)).join(', ')}: ${files.length} file oltre 1 MB, in totale ${mb(totalBig)}.`];
    lines.push('I file piu pesanti: ' + big.map(f => `${path.basename(f.path)} (${mb(f.size)}, in ${rel(path.dirname(f.path))})`).join('; ') + '.');
    if (dupGroups.length) {
      lines.push('Possibili duplicati (stesso peso, controlla prima di toccarli): ' + dupGroups.map(g => `${g.length} copie da ${mb(g[0].size)} (${g.map(f => path.basename(f.path)).slice(0, 3).join(', ')})`).join('; ') + '.');
    } else lines.push(`Nessun gruppo di duplicati sopra ${mb(minBytes)}.`);
    lines.push('Non ho cancellato niente. Dimmi cosa togliere e lo faccio solo dopo il tuo OK (sposto in una cartella di archivio o nel Cestino).');
    return { ok: true, scanned, big: big.map(f => ({ path: rel(f.path), size: f.size })), duplicates: dupGroups.map(g => g.map(f => rel(f.path))), message: lines.join(' ') };
  },

  // OCR di foto e scontrini: il modello visivo legge il testo e, per gli scontrini, riporta negozio, data e totale.
  async ocr_image(s, { path: p, question }, ctx) {
    const full = expandPath(String(p || ''), os.homedir());
    if (!p || !fs.existsSync(full)) return { ok: false, error: `Immagine non trovata: ${full}` };
    if (!/\.(jpe?g|png|webp|gif|bmp|tiff?|heic|heif)$/i.test(full)) return { ok: false, error: 'Non è un file immagine.' };
    if (!(await hasVision(s.model)) && !(await hasVision(CONFIG.visionModel))) return { ok: false, error: `Per leggere il testo dalle foto serve un modello visivo (es. ${CONFIG.visionModel}): ollama pull ${CONFIG.visionModel}` };
    const jpg = path.join(TTS_DIR, `ocr-${Date.now()}.jpg`);
    if (IS_WIN) await control('image', full, jpg);
    else await run('sips', ['-s', 'format', 'jpeg', '-s', 'formatOptions', '88', '-Z', '2200', full, '--out', jpg]);
    if (!fs.existsSync(jpg)) return { ok: false, error: `Non riesco a leggere ${path.basename(full)} come immagine` };
    const image = (await fsp.readFile(jpg)).toString('base64');
    fsp.rm(jpg, { force: true });
    const prompt = `Leggi con attenzione tutto il testo visibile in questa immagine, in italiano, riga per riga, senza inventare niente. Se il testo non si legge bene dillo. ${question ? question + ' ' : ''}Se è uno scontrino o una ricevuta, alla fine aggiungi una riga esattamente cosi: SCONTRINO: negozio=...; data=...; totale=...; voci=voce1=prezzo1, voce2=prezzo2.`;
    const r = await askVision(s, ctx?.signal, prompt, image);
    if (!r.ok) return r;
    let text = r.text.trim();
    let receipt = null;
    const m = text.match(/SCONTRINO:\s*(.+)$/im);
    if (m) {
      receipt = {};
      for (const part of m[1].split(';')) {
        const kv = part.split('=');
        if (kv.length < 2) continue;
        const k = kv[0].trim().toLowerCase().replace(/[^a-z]/g, '');
        const v = kv.slice(1).join('=').trim();
        if (['negozio', 'store', 'data', 'date', 'totale', 'total', 'voci', 'items'].includes(k)) receipt[k] = v;
      }
      text = text.replace(/\n?SCONTRINO:.*$/im, '').trim();
    }
    let message = `Testo letto da ${path.basename(full)}:\n${text}`;
    if (receipt) {
      const fields = [
        receipt.negozio || receipt.store ? `Negozio: ${receipt.negozio || receipt.store}` : '',
        receipt.data || receipt.date ? `Data: ${receipt.data || receipt.date}` : '',
        receipt.totale || receipt.total ? `Totale: ${receipt.totale || receipt.total}` : '',
        receipt.voci || receipt.items ? `Voci: ${receipt.voci || receipt.items}` : '',
      ].filter(Boolean);
      if (fields.length) message += `\n\nScontrino: ${fields.join(' · ')}`;
    }
    return { ok: true, text, receipt, message };
  },

  // Lettura PDF: estrae il testo (pdftotext o pypdf) e risponde o riassume.
  async read_pdf(s, { path: p, question, summarize = true }, ctx) {
    const full = expandPath(String(p || ''), os.homedir());
    if (!p || !fs.existsSync(full)) return { ok: false, error: `PDF non trovato: ${full}` };
    if (!/\.pdf$/i.test(full)) return { ok: false, error: 'Non è un file PDF.' };
    const ex = await extras.extractPdfText(full);
    if (!ex.ok) return ex;
    const text = ex.text.slice(0, 14000);
    let answer = '';
    if (question || summarize) {
      const ask = question || 'Riassumi questo documento in italiano in punti brevi e chiari: cosa contiene, i dati e le scadenze importanti se ci sono.';
      const r = await chatOnce(s.model, [
        { role: 'system', content: 'Sei ULTRON. Rispondi in italiano, breve e fedele al documento. Non inventare niente che non sia nel testo.' },
        { role: 'user', content: `${ask}\n\n--- DOCUMENTO (${path.basename(full)}) ---\n${text}` },
      ], { signal: ctx?.signal, options: { num_predict: 900, temperature: 0.3 } });
      if (r.ok && r.text) answer = r.text;
    }
    if (!answer) answer = text.slice(0, 1200);
    return { ok: true, engine: ex.engine, chars: ex.text.length, text: text.slice(0, 5000), summary: answer, message: `PDF ${path.basename(full)} (${ex.text.length} caratteri, letto con ${ex.engine}):\n${answer}` };
  },

  // Riassunto di un video YouTube: legge sottotitoli pubblici (se ci sono) o titolo e descrizione.
  async youtube_summary(s, { url, query, video, question }, ctx) {
    const r = await extras.youtubeInfo(String(url || video || query || '').trim());
    if (!r.ok) return r;
    const base = r.transcript
      ? `Trascrizione dei sottotitoli (${r.transcript.length} caratteri):\n${r.transcript}`
      : `Sottotitoli non disponibili. Basati su titolo e descrizione:\n${r.description.slice(0, 4000)}`;
    const ask = question || 'Riassumi questo video YouTube in italiano in 4-6 punti brevi e concreti, poi una frase sul contenuto generale.';
    const m = await chatOnce(s.model, [
      { role: 'system', content: 'Sei ULTRON. Rispondi in italiano, breve. Usa solo le informazioni fornite; se manca qualcosa dillo.' },
      { role: 'user', content: `Titolo: ${r.title}\nCanale: ${r.author}\nDurata: ${Math.round((r.lengthSeconds || 0) / 60)} minuti\nLink: ${r.url}\n\n${base}\n\n${ask}` },
    ], { signal: ctx?.signal, options: { num_predict: 700, temperature: 0.4 } });
    if (!m.ok) return m;
    return { ok: true, message: m.text, title: r.title, author: r.author, url: r.url, source: r.transcript ? 'sottotitoli' : 'descrizione', transcriptChars: r.transcript.length };
  },

  // Verbale riunione: da trascrizione (testo) o da audio/video con Whisper se installato.
  async meeting_notes(s, { path: p, text, title }, ctx) {
    let source = String(text || '').trim();
    let file = '';
    if (!source && p) {
      const full = expandPath(String(p), os.homedir());
      if (!fs.existsSync(full)) return { ok: false, error: `File non trovato: ${full}` };
      file = full;
      if (/\.(txt|md|json|srt|vtt)$/i.test(full)) source = fs.readFileSync(full, 'utf8');
      else {
        if (!mediaSkill.whisperAvailable()) return { ok: false, error: 'Per trascrivere audio e video serve Whisper: installa con "python -m pip install --user openai-whisper" (oppure faster-whisper) e riprova. In alternativa carica un file di testo con la trascrizione.' };
        const t = await mediaSkill.transcribe(full);
        if (!t.ok) return t;
        source = t.text;
      }
    }
    source = source.replace(/\s+/g, ' ').trim();
    if (!source) return { ok: false, error: 'Dammi un file audio/video, un file di testo o il testo della riunione.' };
    if (source.length < 30) return { ok: false, error: 'Il testo è troppo corto per fare un verbale.' };
    const transcript = source.slice(0, 16000);
    const label = String(title || (file ? path.basename(file, path.extname(file)) : 'riunione')).slice(0, 80);
    const m = await chatOnce(s.model, [
      { role: 'system', content: 'Sei ULTRON. Scrivi il verbale della riunione in italiano, in Markdown, fedele al testo e senza inventare. Se un dato non c e scrivi "(non indicato)".' },
      { role: 'user', content: `Dalla trascrizione qui sotto scrivi un verbale con queste sezioni:\n# Verbale riunione — ${label}\n**Data:** ...\n**Partecipanti:** ...\n## Argomenti\n## Decisioni\n## Azioni da fare (con responsabile e scadenza se presenti)\n## Punti aperti\n\n--- TRASCRIZIONE ---\n${transcript}` },
    ], { signal: ctx?.signal, options: { num_predict: 1200, temperature: 0.3 } });
    if (!m.ok) return m;
    const st = s.state || profileState('');
    const dir = path.join(path.dirname(st.memFile), 'minutes');
    const day = new Date().toLocaleDateString('sv-SE');
    const slug = label.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'riunione';
    const out = path.join(dir, `${day}-${slug}.md`);
    try { fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(out, m.text + '\n', 'utf8'); } catch {}
    return { ok: true, minutes: m.text, path: out, message: `Verbale pronto (salvato in ${out}):\n\n${m.text}` };
  },

  // Controllo data breach: password con k-anonymity (gratis), email con chiave Have I Been Pwned se presente.
  async breach_check(s, { password, email }) {
    if (password) {
      const r = await extras.breachPassword(password);
      if (!r.ok) return r;
      return { ok: true, count: r.count, message: r.count ? `Questa password è comparsa in ${r.count} violazioni di dati note: non usarla, scegline una diversa.` : 'Nessuna violazione nota per questa password. (La password non è stata inviata: ho confrontato solo un pezzo del suo codice hash.)' };
    }
    if (email) {
      let key = process.env.HIBP_API_KEY || '';
      if (!key) { try { key = fs.readFileSync(path.join(MEM_DIR, 'hibp-key'), 'utf8').trim(); } catch {} }
      return extras.breachEmail(email, key);
    }
    return { ok: false, error: 'Dammi una password o un email da controllare.' };
  },

  // Report settimanale su richiesta (quello automatico parte il lunedì alla prima apertura).
  async weekly_report(s) {
    return buildWeeklyReport(s, { force: true });
  },

  async open_file(s, { path: p, app }) {
    if (!p) return { ok: false, error: 'No path given' };
    const full = expandPath(p, os.homedir());
    if (!fs.existsSync(full)) return { ok: false, error: `Not found: ${full}` };
    if (IS_WIN) { const r = await win.openPath(full, app ? appName(app) : ''); return r.ok ? { ok: true, message: `Opened ${full}` } : r; }
    const r = await run('open', app ? ['-a', appName(app), full] : [full]);
    return r.code === 0 ? { ok: true, message: `Opened ${full}` } : { ok: false, error: r.stderr.trim() };
  },

  async open_url(s, { url, browser }) {
    return openInBrowser(normalizeUrl(url), browser);
  },

  async search_web(s, { query }) {
    const r = await openInBrowser(`https://www.google.com/search?q=${encodeURIComponent(query || '')}`);
    return r.ok ? { ok: true, message: `Searched the web for "${query}"` } : r;
  },

  async play_youtube(s, { query }) {
    let url = `https://www.youtube.com/results?search_query=${encodeURIComponent(query || '')}`;
    try {
      const html = await (await fetch(url, { headers: { 'accept-language': 'en-US' }, signal: AbortSignal.timeout(6000) })).text();
      const m = html.match(/"videoId":"([\w-]{11})"/);
      if (m) url = `https://www.youtube.com/watch?v=${m[1]}`;
    } catch {}
    await openInBrowser(url);
    return { ok: true, message: url.includes('watch') ? `Playing "${query}" on YouTube` : `Opened YouTube results for "${query}"` };
  },

  async open_vscode(s, { path: p }) {
    const args = ['-a', 'Visual Studio Code'];
    if (p) {
      const full = expandPath(p);
      if (!fs.existsSync(full)) return { ok: false, error: `Path not found: ${full}` };
      args.push(full);
    }
    if (IS_WIN) {
      const r = await win.openVSCode(p ? expandPath(p) : '');
      return r.ok ? { ok: true, message: `Opened VS Code${p ? ' at ' + expandPath(p) : ''}` } : r;
    }
    const r = await run('open', args);
    return r.code === 0 ? { ok: true, message: `Opened VS Code${p ? ' at ' + expandPath(p) : ''}` } : { ok: false, error: r.stderr.trim() };
  },

  async build_website(s, { name, description }, ctx) {
    const slug = slugify(name || description) || `site-${Date.now()}`;
    const dir = path.join(SITES, slug);
    const model = s.coderModel || s.model;
    let raw = '', last = 0;
    s.send({ type: 'code_start', id: ctx.id, file: `sites/${slug}/index.html`, model });
    for await (const chunk of chat(model, [
      { role: 'system', content: WEB_PROMPT },
      { role: 'user', content: `Website name: ${name || 'untitled'}\nBrief: ${description || name}\nUse exactly this name for the brand.` },
    ], { signal: ctx.signal, options: { num_predict: 12000, temperature: 0.7 } })) {
      raw += chunk;
      s.send({ type: 'code', id: ctx.id, text: chunk }); // live on the HUD
      if (raw.length - last > 300) {
        last = raw.length;
        s.send({ type: 'action', id: ctx.id, tool: 'build_website', status: 'running', detail: `writing code · ${(raw.length / 1024).toFixed(1)} KB` });
      }
    }
    const html = extractHtml(raw);
    s.send({ type: 'code_end', id: ctx.id, ok: !!html, file: html ? path.join(dir, 'index.html') : '' });
    if (!html) return { ok: false, error: 'The model did not produce valid HTML' };
    await fsp.mkdir(dir, { recursive: true });
    const file = path.join(dir, 'index.html');
    await fsp.writeFile(file, html);
    if (IS_WIN) await win.openPath(file); else await run('open', [file]);
    return { ok: true, message: `Website built and opened in the browser`, folder: dir, file };
  },

  async write_file(s, { path: p, content }, ctx) {
    if (!p) return { ok: false, error: 'No path given' };
    const full = expandPath(p);
    if (!full.startsWith(WORKSPACE + path.sep)) return { ok: false, error: 'Files can only be written inside the workspace folder' };
    await fsp.mkdir(path.dirname(full), { recursive: true });
    await fsp.writeFile(full, String(content ?? ''));
    s.send({ type: 'code_start', id: ctx.id, file: path.relative(ROOT, full) });
    s.send({ type: 'code', id: ctx.id, text: String(content ?? '') });
    s.send({ type: 'code_end', id: ctx.id, ok: true, file: full });
    return { ok: true, message: `Wrote ${full}`, file: full };
  },

  async run_command(s, { command }) {
    if (!command) return { ok: false, error: 'No command given' };
    const danger = isDangerousCommand(command);
    if (danger) writeLog('WARN', `comando distruttivo richiesto: ${String(command).slice(0, 200)}`);
    // I comandi distruttivi chiedono sempre conferma; gli altri si ricordano se l'utente ha scelto "Autorizza sempre".
    const preApproved = !danger && isAllowed(MEM_DIR, command);
    if (!preApproved && (!s.autoApprove || danger)) {
      const approved = await s.request({
        type: 'confirm_request',
        command: danger ? `⚠ COMANDO DISTRUTTIVO: può danneggiare il computer o cancellare dati.\n\n${command}` : command,
        danger,
        allowKey: danger ? null : normalizeCommand(command),
      }, 120000);
      if (!approved) return { ok: false, error: 'The user did not authorize this command' };
      if (approved === 'always' && !danger) allowCommand(MEM_DIR, command);
    }
    const r = IS_WIN ? await win.shell(command, { cwd: WORKSPACE, timeout: 120000 })
      : await run('/bin/zsh', ['-c', command], { cwd: WORKSPACE, timeout: 120000 });
    const output = (r.stdout + (r.stderr ? '\n' + r.stderr : '')).trim();
    return { ok: r.code === 0, exit_code: r.code, output: output.length > 2000 ? '…' + output.slice(-2000) : output };
  },

  async look(s, { question }, ctx) {
    const frame = await s.request({ type: 'request_frame' }, 10000);
    if (!frame) return { ok: false, error: 'Camera is unavailable' };
    const model = (await hasVision(s.model)) ? s.model : CONFIG.visionModel;
    const r = await chatOnce(model, [{
      role: 'user',
      content: `You are the optical sensor of ULTRON, viewing the user's webcam. ${question || 'Describe what you see.'} Answer factually in at most 3 sentences.`,
      images: [frame],
    }], { signal: ctx.signal });
    return r.ok ? { ok: true, observation: r.text } : r;
  },

  async read_screen(s, { app }) {
    const look = await lookMarked(app || '');
    if (!look) return control('ui', app || '');
    return { ok: true, elements: [...look.ui.head, ...look.ui.items.slice(0, 160)].join('\n'), ...(look.image && { screenshot: look.image }) };
  },

  async see_screen(s, { question, app }, ctx) {
    const r = await lookAtScreen(s, ctx, question || 'Describe what is on screen. Read important text exactly. Answer in at most 4 sentences.', app);
    return r.ok ? { ok: true, observation: r.text } : r;
  },

  // Vision verification: did an action achieve its goal? Returns yes/no + reason.
  async verify(s, { goal, app }, ctx) {
    if (!goal) return { ok: false, error: 'No goal to verify' };
    const r = await lookAtScreen(s, ctx,
      `Looking at this screen, is the following true: "${goal}"? Start your answer with YES or NO, then one short reason.`, app);
    if (!r.ok) return r;
    const verified = /^\s*(yes|true|correct|done)\b/i.test(r.text);
    return { ok: true, verified, observation: r.text };
  },

  async click_element(s, { name, app, mark }) {
    if (mark != null && mark !== '') return TOOLS.click(s, { mark });
    if (!name) return { ok: false, error: 'No element name given' };
    return control('press', name, app || '');
  },

  async click(s, { x, y, button, mark }) {
    if (mark != null && mark !== '') {
      const m = MARKS.get(Number(String(mark).replace(/\D/g, '')));
      if (!m) return { ok: false, error: `There's no mark ${mark} on the latest screenshot. Use a number from the newest one (they change every time).` };
      const r = await control('click', m.x, m.y, button || 'left');
      return r.ok ? { ok: true, message: `Clicked [${mark}] ${m.what}` } : r;
    }
    if (!hasXY(x, y)) return { ok: false, error: 'click needs a mark number, or numeric x and y' };
    return control('click', coord(x), coord(y), button || 'left');
  },

  async move_mouse(s, { x, y }) {
    if (!hasXY(x, y)) return { ok: false, error: 'move_mouse needs numeric x and y' };
    return control('move', coord(x), coord(y));
  },

  async drag(s, { from_x, from_y, to_x, to_y }) {
    if (!hasXY(from_x, from_y) || !hasXY(to_x, to_y)) return { ok: false, error: 'drag needs from_x, from_y, to_x, to_y' };
    return control('drag', coord(from_x), coord(from_y), coord(to_x), coord(to_y));
  },

  async type_text(s, { text, app }) {
    if (typeof text !== 'string' || !text) return { ok: false, error: 'No text given' };
    return control('type', text, app || '');
  },

  async press_keys(s, { keys, app, times }) {
    if (!keys) return { ok: false, error: 'No keys given' };
    // Accept sequences: "down down down", "tab, tab", "down x10" or times: 10.
    let seq = String(keys).split(/[\s,]+/).filter(Boolean);
    const rep = String(keys).match(/^(\S+)\s*[x×*]\s*(\d+)$/i);
    if (rep) seq = Array(Number(rep[2])).fill(rep[1]);
    if (times > 1 && seq.length === 1) seq = Array(Number(times)).fill(seq[0]);
    seq = seq.slice(0, 40);
    let last;
    for (const k of seq) {
      last = await control('key', k, app || '');
      if (!last.ok) return last;
    }
    return seq.length > 1 ? { ok: true, message: `Pressed ${seq.length} keys (${keys})` } : last;
  },

  async scroll(s, { direction, amount, app }) {
    return control('scroll', direction || 'down', amount || 5, app || '');
  },

  async run_applescript(s, { script }) {
    if (!script) return { ok: false, error: 'No script given' };
    if (IS_WIN) return { ok: false, error: 'AppleScript only exists on macOS. On this PC use run_command, which runs PowerShell.' };
    if (!s.autoApprove || isDangerousCommand(script)) {
      const approved = await s.request({ type: 'confirm_request', command: script }, 120000);
      if (!approved) return { ok: false, error: 'The user did not authorize this script' };
    }
    const r = await new Promise(resolve => {
      const p = spawn('osascript', ['-']);
      let out = '', err = '';
      const t = setTimeout(() => p.kill(), 60000);
      p.stdout.on('data', d => { out += d; });
      p.stderr.on('data', d => { err += d; });
      p.on('error', e => resolve({ code: 1, out, err: e.message }));
      p.on('close', code => { clearTimeout(t); resolve({ code, out, err }); });
      p.stdin.end(script);
    });
    return r.code === 0 ? { ok: true, output: r.out.trim().slice(0, 2000) || 'done' } : { ok: false, error: r.err.trim().slice(0, 600) };
  },

  async wake_screen() {
    if (IS_WIN) {
      // Windows doesn't let any app type on the lock screen (it's a separate, secure desktop),
      // so this wakes the display and leaves signing in to Windows Hello or the user.
      await control('wake');
      await sleep(900);
      return (await screenLocked())
        ? { ok: true, message: "Lo schermo è sveglio. Windows è bloccato e permette di accedere solo a te (o con Windows Hello)." }
        : { ok: true, message: 'Lo schermo è sveglio e sbloccato' };
    }
    spawn('caffeinate', ['-u', '-t', '3']).on('error', () => {}); // wake the display
    await sleep(900);
    if (!(await screenLocked())) return { ok: true, message: 'Lo schermo è sveglio e sbloccato' };
    const pw = await run('security', ['find-generic-password', '-s', 'ultron-unlock', '-w']);
    if (pw.code !== 0) return { ok: false, error: 'No unlock password saved. Run ./set-unlock-password.sh' };
    await sleep(400);
    await typeSecret(pw.stdout.replace(/\n$/, ''));
    for (let i = 0; i < 8; i++) {
      await sleep(500);
      if (!(await screenLocked())) return { ok: true, message: 'Schermo svegliato e sbloccato' };
    }
    return { ok: false, error: 'Ancora bloccato. macOS potrebbe bloccare i tasti: dai il permesso Accessibilità a Terminal in Impostazioni di Sistema → Privacy e sicurezza.' };
  },

  async remember(s, { text, days }) {
    const f = rememberFact(s.state, text, days);
    return f ? { ok: true, message: `Annotato: ${f.text}${f.expiresAt ? ` (per ${days} giorni)` : ''}` } : { ok: false, error: 'Niente da ricordare' };
  },

  async forget(s, { query }) {
    const n = forgetFacts(s.state, query);
    return n ? { ok: true, message: `Dimenticato (${n})` } : { ok: false, error: 'Nessuna corrispondenza' };
  },

  async undo_last() {
    return applyUndo(MEM_DIR);
  },

  async set_volume(s, { level }) {
    const v = Math.max(0, Math.min(100, Math.round(Number(level) || 0)));
    if (IS_WIN) { const r = await control('volume', v); return r.ok ? { ok: true, message: `Volume impostato al ${v}%` } : r; }
    await run('osascript', ['-e', `set volume output volume ${v}`]);
    return { ok: true, message: `Volume impostato al ${v}%` };
  },

  async media(s, { action, times }) {
    const keys = {
      play: 'play', pause: 'play', playpause: 'play', resume: 'play', next: 'next', skip: 'next',
      previous: 'previous', prev: 'previous', back: 'previous', mute: 'mute', unmute: 'mute',
      volumeup: 'volup', louder: 'volup', volumedown: 'voldown', quieter: 'voldown',
    };
    const key = keys[String(action || 'playpause').toLowerCase().replace(/[^a-z]/g, '')];
    if (!key) return { ok: false, error: `Unknown media action "${action}"` };
    return control('media', key, times || 1);
  },

  async brightness(s, { direction, steps }) {
    const down = /down|dim|lower|decrease|less/i.test(direction || '');
    return control('media', down ? 'brightdown' : 'brightup', steps || 2);
  },

  async window(s, { action, app, x, y, width, height }) {
    const op = String(action || '').toLowerCase().replace(/\s+/g, ' ').trim();
    if (op === 'move') return control('window', 'move', coord(x), coord(y), app || '');
    if (op === 'size' || op === 'resize') return control('window', 'size', coord(width), coord(height), app || '');
    const ok = ['minimize', 'unminimize', 'restore', 'fullscreen', 'maximize', 'zoom', 'center', 'left', 'right', 'top', 'bottom', 'left half', 'right half', 'top half', 'bottom half'];
    if (!ok.includes(op)) return { ok: false, error: `Unknown window action "${action}"` };
    return control('window', op, app || '');
  },

  async force_quit(s, { name }) {
    const app = appName(name);
    if (!app) return { ok: false, error: 'No app named' };
    if (IS_WIN) return win.forceQuit(app);
    const r = await run('killall', [app]);
    return r.code === 0 ? { ok: true, message: `Force quit ${app}` }
      : (await run('pkill', ['-f', app])).code === 0 ? { ok: true, message: `Force quit ${app}` }
      : { ok: false, error: `Couldn't force quit ${app}` };
  },

  async system_control(s, { action }) {
    const a = String(action || '').toLowerCase();
    if (/wi-?fi.*off|off.*wi-?fi|disable wi/.test(a)) return wifi(false);
    if (/wi-?fi.*on|on.*wi-?fi|enable wi/.test(a)) return wifi(true);
    if (/bluetooth.*off|off.*bluetooth/.test(a)) return bt(false);
    if (/bluetooth.*on|on.*bluetooth/.test(a)) return bt(true);
    if (/sleep.*(display|screen)|(display|screen).*sleep|turn off.*(display|screen)/.test(a)) {
      if (IS_WIN) return control('display', 'off');
      await run('pmset', ['displaysleepnow']); return { ok: true, message: 'Display asleep' };
    }
    if (/sleep( the mac| the pc| the computer)?$/.test(a) || /go to sleep/.test(a)) {
      if (IS_WIN) return win.sleepSystem();
      await run('pmset', ['sleepnow']); return { ok: true, message: 'Sleeping' };
    }
    if (IS_WIN && /empty.*(trash|recycle)/.test(a)) return win.emptyTrash();
    if (IS_WIN && /do not disturb|focus|dnd/.test(a)) {
      return { ok: false, error: 'Windows has no switch for Focus / Do Not Disturb that apps can flip. Open it with open_url "ms-settings:quiethours".' };
    }
    if (IS_WIN) return { ok: false, error: `I can toggle Wi-Fi, Bluetooth, display/system sleep and empty the Recycle Bin. For "${action}" use run_command (PowerShell).` };
    if (/empty.*trash/.test(a)) {
      const r = await run('osascript', ['-e', 'tell application "Finder" to empty trash']);
      return r.code === 0 ? { ok: true, message: 'Trash emptied' } : { ok: false, error: r.stderr.trim() };
    }
    if (/do not disturb|focus|dnd/.test(a)) {
      const on = !/off|disable|stop/.test(a);
      const r = await run('shortcuts', ['run', on ? 'Turn On Do Not Disturb' : 'Turn Off Do Not Disturb']);
      return r.code === 0 ? { ok: true, message: `Do Not Disturb ${on ? 'on' : 'off'}` }
        : { ok: false, error: 'Needs a Shortcut named "Turn On/Off Do Not Disturb" (macOS blocks direct Focus control)' };
    }
    return { ok: false, error: `I can toggle Wi-Fi, Bluetooth, display/system sleep, empty trash. For "${action}" use run_command or run_applescript.` };
  },

  async dark_mode(s, { mode }) {
    if (IS_WIN) return win.darkMode(mode);
    const m = String(mode || 'toggle').toLowerCase();
    const value = /^(on|dark|true)$/.test(m) ? 'true' : /^(off|light|false)$/.test(m) ? 'false' : 'not dark mode';
    const prefs = 'tell application "System Events" to tell appearance preferences to';
    const r = await run('osascript', ['-e', `${prefs} set dark mode to ${value}`]);
    if (r.code !== 0) return { ok: false, error: r.stderr.trim() };
    const now = (await run('osascript', ['-e', `${prefs} get dark mode`])).stdout.trim() === 'true';
    return { ok: true, message: `La modalità scura è ${now ? 'attiva' : 'disattiva'}` };
  },

  async screenshot(s) {
    const stamp = new Date().toLocaleString('sv-SE').replace(' ', ' at ').replace(/:/g, '.');
    const file = path.join(os.homedir(), 'Desktop', `ULTRON Screenshot ${stamp}.${IS_WIN ? 'jpg' : 'png'}`);
    if (IS_WIN) await control('shot', file, '', 'screen');
    else await run('screencapture', ['-x', file]);
    if (!fs.existsSync(file)) return { ok: false, error: IS_WIN ? 'Screenshot non riuscito' : 'Screenshot non riuscito — controlla il permesso di registrazione schermo' };
    // Away from the Mac, a screenshot is only useful on the phone.
    if (s?.remote) { await sendToPhone(file); return { ok: true, message: 'Screenshot fatto e inviato al telefono', file }; }
    return { ok: true, message: 'Screenshot salvato sul Desktop', file };
  },

  async lock_screen() {
    if (IS_WIN) return win.lockScreen();
    const r = await control('key', 'ctrl+cmd+q');
    return r.ok ? { ok: true, message: 'Schermo bloccato' } : r;
  },

  async battery() {
    if (IS_WIN) {
      const b = await win.battery();
      if (!b) return { ok: false, error: 'Nessuna informazione sulla batteria (questo PC è alimentato dalla rete elettrica)' };
      const left = b.minutesLeft ? `, ${Math.floor(b.minutesLeft / 60)}:${String(b.minutesLeft % 60).padStart(2, '0')} rimanenti` : '';
      return { ok: true, message: `Batteria al ${b.percent} percento, ${b.plugged ? (b.charging ? 'in carica' : 'carica') : 'in scarica'}, ${b.plugged ? 'collegato alla corrente' : 'a batteria'}${left}` };
    }
    const r = await run('pmset', ['-g', 'batt']);
    const m = r.stdout.match(/(\d+)%;\s*([^;]+);\s*([^\n]*)/);
    if (!m) return { ok: false, error: 'Nessuna informazione sulla batteria disponibile' };
    const power = /AC Power/.test(r.stdout) ? 'collegato alla corrente' : 'a batteria';
    const left = (m[3].match(/(\d+:\d+) remaining/) || [])[1];
    return { ok: true, message: `Batteria al ${m[1]} percento, ${m[2].trim()}, ${power}${left && left !== '0:00' ? `, ${left} rimanenti` : ''}` };
  },

  async system_status() {
    const batt = await TOOLS.battery();
    let freeGB = '?';
    try { const st = await fsp.statfs(os.homedir()); freeGB = Math.round((st.bavail * st.bsize) / 2 ** 30); } catch {}
    const up = os.uptime();
    return {
      ok: true,
      message: `${batt.ok ? batt.message + '. ' : ''}${freeGB} GB di disco liberi, ${Math.round(os.totalmem() / 2 ** 30)} GB di RAM, acceso da ${Math.floor(up / 86400)} giorni e ${Math.floor((up % 86400) / 3600)} ore`,
    };
  },

  async weather(s, { city }) {
    const r = await fetch(`https://wttr.in/${encodeURIComponent(city || '')}?format=j1`, {
      headers: { 'user-agent': 'curl/8' }, signal: AbortSignal.timeout(10000),
    });
    const j = await r.json();
    const c = j.current_condition?.[0], today = j.weather?.[0];
    if (!c) return { ok: false, error: 'Servizio meteo non disponibile' };
    const place = city || j.nearest_area?.[0]?.areaName?.[0]?.value || 'la tua zona';
    return { ok: true, message: `${place}: ${c.weatherDesc?.[0]?.value}, ${c.temp_C}°C, percepiti ${c.FeelsLikeC}°C. Oggi da ${today?.mintempC} a ${today?.maxtempC}°C` };
  },

  async clipboard(s, { text }) {
    if (typeof text === 'string' && text) {
      if (IS_WIN) await win.setClipboard(text);
      else await new Promise(res => { const p = spawn('pbcopy'); p.on('close', res); p.on('error', res); p.stdin.end(text); });
      return { ok: true, message: 'Copiato negli appunti' };
    }
    const v = IS_WIN ? await win.getClipboard() : (await run('pbpaste', [])).stdout.trim();
    return { ok: true, message: v ? `Negli appunti c'è: ${v.slice(0, 300)}` : 'Gli appunti sono vuoti', clipboard: v.slice(0, 2000) };
  },

  async set_timer(s, { minutes, seconds, label }) {
    const ms = ((Number(minutes) || 0) * 60 + (Number(seconds) || 0)) * 1000;
    if (ms <= 0) return { ok: false, error: 'Dai una durata al timer' };
    addTimer(ms, String(label || ''));
    return { ok: true, message: `Timer impostato per ${formatDuration(ms)}${label ? ` — ${label}` : ''}` };
  },

  async cancel_timer(s, { label }) {
    const n = cancelTimers(t => !label || t.label.toLowerCase().includes(String(label).toLowerCase()));
    return n ? { ok: true, message: `Annullat${n > 1 ? 'i' : 'o'} ${n} timer` } : { ok: false, error: 'Nessun timer corrispondente' };
  },

  async set_reminder(s, { text, at, when, in_minutes, iso, daily }) {
    const fire = nextFire({ at, when, in_minutes, iso, daily });
    if (!fire) return { ok: false, error: 'Quando devo ricordartelo? Dammi un orario o una frase come "domani alle 9", "stasera" o "tra 20 minuti".' };
    if (!text) return { ok: false, error: 'Su cosa devo ricordarti?' };
    addJob({ type: 'reminder', text, fire, daily: !!daily });
    return { ok: true, message: `Promemoria impostato per ${new Date(fire).toLocaleString('it-IT', { weekday: 'short', hour: '2-digit', minute: '2-digit' })}${daily ? ' ogni giorno' : ''}` };
  },

  async schedule_task(s, { prompt, at, when, in_minutes, iso, daily }) {
    const fire = nextFire({ at, when, in_minutes, iso, daily });
    if (!fire) return { ok: false, error: 'Quando devo eseguirlo? Dammi un orario o una frase come "domani alle 9" o "tra 30 minuti".' };
    if (!prompt) return { ok: false, error: 'Che compito devo eseguire?' };
    addJob({ type: 'task', prompt, fire, daily: !!daily });
    return { ok: true, message: `Compito programmato per ${new Date(fire).toLocaleString('it-IT', { weekday: 'short', hour: '2-digit', minute: '2-digit' })}${daily ? ' ogni giorno' : ''}` };
  },

  async add_watcher(s, { url, keyword, label, every_minutes }) {
    if (!url) return { ok: false, error: 'Quale pagina devo controllare?' };
    const u = normalizeUrl(url);
    addJob({ type: 'watch', url: u, keyword: keyword || '', label: label || u, every_minutes: Math.max(2, Number(every_minutes) || 10), next: 0 });
    return { ok: true, message: `Controllo ${label || u}${keyword ? ` per "${keyword}"` : ' per cambiamenti'}` };
  },

  async cancel_reminder(s, { label }) {
    const q = String(label || '').toLowerCase();
    const n = cancelJobs(j => !q || q === 'all' || q === 'everything' ||
      (j.text || j.prompt || j.label || '').toLowerCase().includes(q));
    return n ? { ok: true, message: `Annullati ${n}` } : { ok: false, error: 'Nessun promemoria, compito o controllo corrispondente' };
  },

  async morning_briefing(s, _args, ctx) {
    const now = new Date();
    const w = await TOOLS.weather(s, {});
    const b = await TOOLS.battery();
    const parts = [
      `${now.getHours() < 12 ? 'Buongiorno' : now.getHours() < 18 ? 'Buon pomeriggio' : 'Buonasera'}, ${s.title}.`,
      now.toLocaleDateString('it-IT', { weekday: 'long', day: 'numeric', month: 'long' }) + '.',
      w.ok ? w.message + '.' : '',
      b.ok ? b.message + '.' : '',
      factActive(s.state).length ? `Hai ${factActive(s.state).length} cose che tengo a mente.` : '',
    ].filter(Boolean);
    return { ok: true, message: parts.join(' ') };
  },

  // Email: vera casella IMAP (Gmail). Se non e' collegata lo dice, non finge di caricare.
  async email_list(s, { limit, mailbox, unread }) {
    return mail.listEmails({ limit, mailbox, unread });
  },

  async email_read(s, { uid, from, subject, index }) {
    return mail.readEmail({ uid, from, subject, index });
  },

  async email_send(s, { to, subject, text, cc }) {
    return mail.sendEmail({
      to, subject, text, cc,
      confirm: async m => {
        if (s.autoApprove) return true;
        return !!(await s.request({
          type: 'confirm_request',
          command: `Inviare questa email?\nA: ${m.to.join(', ')}\nOggetto: ${m.subject || '(senza oggetto)'}\n\n${m.text.slice(0, 1500)}`,
        }, 180000));
      },
    });
  },

  async email_delete(s, { from, subject, older_than_days, limit, all }) {
    return mail.deleteEmails({
      from, subject, olderThanDays: older_than_days, limit, all,
      confirm: async hits => {
        if (s.autoApprove) return true;
        const rows = hits.slice(0, 10).map(e => `"${e.subject}" da ${e.from} (${e.date})`).join('\n');
        return !!(await s.request({
          type: 'confirm_request',
          command: `Spostare ${hits.length} email nel cestino?\n${rows}${hits.length > 10 ? '\n…' : ''}`,
        }, 120000));
      },
    });
  },

  // Phone link
  async send_to_phone(s, { path: p, message }) {
    return sendToPhone(p, message);
  },

  async view_image(s, { path: p, question }, ctx) {
    const full = expandPath(String(p || ''), os.homedir());
    if (!p || !fs.existsSync(full)) return { ok: false, error: `Not found: ${full}` };
    // sips also turns iPhone HEIC photos into something the vision model can read.
    const jpg = path.join(TTS_DIR, `view-${Date.now()}.jpg`);
    if (IS_WIN) await control('image', full, jpg);
    else await run('sips', ['-s', 'format', 'jpeg', '-s', 'formatOptions', '80', '-Z', '1600', full, '--out', jpg]);
    if (!fs.existsSync(jpg)) return { ok: false, error: `Couldn't read ${path.basename(full)} as an image` };
    const image = (await fsp.readFile(jpg)).toString('base64');
    fsp.rm(jpg, { force: true });
    const r = await askVision(s, ctx.signal, `This is an image file (${path.basename(full)}). ${question || 'Describe it. Read important text exactly.'} Answer in at most 4 sentences.`, image);
    return r.ok ? { ok: true, observation: r.text } : r;
  },

  async phone_open(s, { app, url, phone: which }) {
    const phone = phoneTarget(s, which);
    if (!phone) return { ok: false, error: which ? `${which} isn't connected. Online: ${onlinePhones() || 'none'}` : "The phone isn't connected" };
    const target = url ? String(url).trim() : PHONE_APPS[String(app || '').toLowerCase().trim()];
    if (!target) return { ok: false, error: `No link for "${app}". Known apps: ${Object.keys(PHONE_APPS).join(', ')}. Pass a url (deep link), or run a Shortcut that opens it.` };
    if (/^(javascript|data|file|blob):/i.test(target)) return { ok: false, error: "That's not a link I'll open" };
    phone.send({ type: 'phone_open', url: target, label: app ? `Open ${app}` : 'Open' });
    return { ok: true, message: `Opening ${app || target} on the phone` };
  },

  async phone_shortcut(s, { name, input, phone: which }) {
    const phone = phoneTarget(s, which);
    if (!phone) return { ok: false, error: which ? `${which} isn't connected. Online: ${onlinePhones() || 'none'}` : "The phone isn't connected" };
    if (!name) return { ok: false, error: 'Which Shortcut?' };
    const url = `shortcuts://run-shortcut?name=${encodeURIComponent(name)}${input ? `&input=text&text=${encodeURIComponent(input)}` : ''}`;
    phone.send({ type: 'phone_open', url, label: `Run ${name}`, shortcut: true });
    return { ok: true, message: `Running the ${name} Shortcut on the phone` };
  },

  // Rings the iPhone app with the real call screen (CallKit), over Tailscale: no phone network, no cost.
  // An awake app rings straight over the link; a locked or closed one is woken by Apple (VoIP push).
  async call_me(s, { reason, phone }) {
    reason = String(reason || '');
    const app = phone ? iphoneNamed(phone) : (s.native ? s : null) || iphoneApps().at(-1);
    const device = app?.device?.voipToken ? app.device
      : phone ? deviceNamed(phone) : DEVICES.filter(d => d.voipToken).sort((a, b) => b.seen - a.seen)[0];
    const name = app ? phoneName(app) : device?.name || phone || 'iPhone';
    if (app) {
      app.callReason = reason;
      // The app answers once iOS shows the call screen, or says why iOS refused.
      const r = await app.request({ type: 'call', reason }, 5000);
      console.log(`  ☎ call ${name} → ${r ? (r.ok ? 'ringing' : r.error) : 'no reply (asleep)'}`);
      if (r) return r.ok ? { ok: true, message: `Ringing your ${name} now.` } : { ok: false, error: `Couldn't ring your ${name}: ${r.error}.` };
    }
    if (APNS && device?.voipToken) {
      device.pendingCall = { reason, t: Date.now() };
      const p = await voipPush(device.voipToken, { reason });
      console.log(`  ☎ push ${device.name} → ${p.ok ? 'sent' : p.error}`);
      return p.ok ? { ok: true, message: `Ringing your ${device.name} now.` } : { ok: false, error: `Apple couldn't deliver the call to your ${device.name} (${p.error}).` };
    }
    if (phone && !app && !device) {
      const known = DEVICES.find(d => squash(d.name).replace(/^iphone/, '') === squash(phone).replace(/^iphone/, ''));
      return { ok: false, error: known
        ? `Your ${known.name} is asleep and hasn't registered for calls yet: open the ULTRON app on it once, then I can ring it even when it's locked.`
        : `I don't know a phone called ${phone}. Paired: ${DEVICES.map(d => d.name).join(', ')}.` };
    }
    return { ok: false, error: `Your ${name} is asleep (locked, or the app is closed)${APNS ? ' and hasn\'t registered for push calls yet: open ULTRON on it once' : ` and push calls aren't set up on the ${HOST} yet`}.` };
  },

  async list_shortcuts() {
    // The Mac sees the iPhone's Shortcuts through iCloud.
    if (IS_WIN) return { ok: false, error: "Only a Mac can read the iPhone's Shortcuts list. Ask the user for the exact name." };
    const r = await run('shortcuts', ['list'], { timeout: 15000 });
    if (r.code !== 0) return { ok: false, error: r.stderr.trim() || "Couldn't read Shortcuts" };
    const names = r.stdout.split('\n').map(x => x.trim()).filter(Boolean);
    return { ok: true, count: names.length, shortcuts: names.slice(0, 200) };
  },

  async recall(s, { query, date }) {
    const st = s.state || profileState('');
    const range = date ? dayRange(date) : null;
    if (date && !range) return { ok: false, error: 'Give the date as today, yesterday, "3 days ago" or YYYY-MM-DD' };
    const pool = range ? st.log.filter(e => e.t >= range[0] && e.t < range[1]) : st.log;
    const hits = query ? search(query, pool, 10, st).map(([, e]) => e).sort((a, b) => a.t - b.t) : pool.slice(-30);
    let journal = range ? st.journal.filter(j => j.to >= range[0] && j.from < range[1]).map(j => j.summary) : [];
    if (query && !range) journal = journal.concat(searchJournal(st, query).map(j => j.summary));
    const facts = query ? searchFacts(st.mem.facts, query).map(f => f.text) : factActive(st).slice(-20).map(f => f.text);
    if (!hits.length && !journal.length && !facts.length) return { ok: true, message: `Nothing found${query ? ` about "${query}"` : ''}${date ? ` on ${date}` : ''}.` };
    return { ok: true, ...(journal.length ? { journal } : {}), ...(facts.length ? { facts } : {}), messages: hits.map(logLine) };
  },

  async pair_phone() {
    const { code } = startPairing();
    return { ok: true, message: `Pairing code ${code.split('').join(' ')}, valid for five minutes. It's also on the ${HOST} screen under Phone link.` };
  },

  // Her own interface
  async gui_state(s) {
    const r = await guiCall(s, 'state');
    const g = s.state.gui;
    if (r.ok) r.saved = { theme: g.theme?.name || null, css: Object.keys(g.css), edits: g.edits.length, scripts: Object.keys(g.scripts) };
    return r;
  },

  async gui_set(s, { setting, value }) {
    if (!setting) return { ok: false, error: 'Which setting?' };
    const key = String(setting).toLowerCase().trim().replace(/[\s-]+/g, '_');
    let confirmed = false;
    // The model may switch auto-authorize off freely, but only the user can switch it back on.
    if (/^auto_(approve|authorize)$/.test(key) && /^(on|true|yes|1|enabled?)$/i.test(String(value).trim()) && !s.autoApprove) {
      confirmed = !!(await s.request({ type: 'confirm_request', command: 'Turn on Auto-authorize: shell commands, AppleScript and interface scripts will run without asking.' }, 120000));
      if (!confirmed) return { ok: false, error: 'The user did not authorize turning auto-authorize on' };
    }
    return guiCall(s, 'set', { setting: key, value, confirmed });
  },

  async gui_theme(s, args) {
    const r = await guiCall(s, 'theme', args);
    if (r.ok) { s.state.gui.theme = r.theme; delete r.theme; saveGuiSt(s.state); }
    return r;
  },

  async gui_css(s, { id, css, remove }) {
    const key = slugify(id) || 'custom';
    if (!remove && !css) return { ok: false, error: 'No CSS given' };
    const r = await guiCall(s, 'css', { id: key, css: remove ? null : String(css) });
    if (r.ok) { if (remove) delete s.state.gui.css[key]; else s.state.gui.css[key] = String(css); saveGuiSt(s.state); }
    return r;
  },

  async gui_edit(s, { selector, action, value, name, persist }) {
    if (!selector || !action) return { ok: false, error: 'gui_edit needs selector and action' };
    // Injected HTML can carry inline script, event handlers, or active embeds; require confirmation.
    const activeHtml = typeof value === 'string' && /<script|\bon\w+\s*=|javascript:|<(?:iframe|object|embed|svg|form)\b/i.test(value);
    if (activeHtml) {
      const approved = await s.request({ type: 'confirm_request', command: `⚠ HTML attivo sull'interfaccia (${selector}):\n${value}`, danger: true }, 120000);
      if (!approved) return { ok: false, error: 'The user did not authorize this HTML' };
    }
    const edit = { selector: String(selector), action: String(action).toLowerCase(), value, name };
    const r = await guiCall(s, 'edit', edit);
    if (r.ok && r.persist && persist !== false) keepEdit(s.state, edit);
    delete r.persist;
    return r;
  },

  async gui_js(s, { code, persist, id }) {
    if (!code) return { ok: false, error: 'No code given' };
    // Gli script persistenti sull'interfaccia chiedono sempre conferma (difesa da prompt injection).
    if (!s.autoApprove || persist) {
      const approved = await s.request({
        type: 'confirm_request',
        command: `${persist ? '⚠ Script PERSISTENTE sull\'interfaccia:\n' : 'Interface script:\n'}${code}`,
        danger: !!persist,
      }, 120000);
      if (!approved) return { ok: false, error: 'The user did not authorize this script' };
    }
    const r = await guiCall(s, 'js', { code: String(code) }, 15000);
    if (r.ok && persist) {
      const key = slugify(id) || `script-${Object.keys(s.state.gui.scripts).length + 1}`;
      s.state.gui.scripts[key] = String(code);
      saveGuiSt(s.state);
      r.saved_as = key;
    }
    return r;
  },

  // Chiama uno strumento su un server MCP (Model Context Protocol) configurato in memory/mcp.json.
  async mcp_call(s, { server, name, arguments: toolArgs, args }) {
    const cleanServer = String(server || '').trim();
    const cleanName = String(name || '').trim();
    const payload = (toolArgs && typeof toolArgs === 'object') ? toolArgs : (args && typeof args === 'object' ? args : {});
    if (!cleanServer || !cleanName) return { ok: false, error: 'mcp_call richiede server e name' };
    if (!s.autoApprove) {
      const approved = await s.request({
        type: 'confirm_request',
        command: `Strumento MCP ${cleanServer}/${cleanName}\n${JSON.stringify(payload)}`,
      }, 120000);
      if (!approved) return { ok: false, error: 'The user did not authorize this MCP tool call' };
    }
    return mcp.callTool(cleanServer, cleanName, payload);
  },

  // Esegue uno strumento di un plugin esterno caricato da plugins/ (#99).
  async plugin_call(s, { plugin, tool, args }) {
    return plugins.runPluginTool(plugin, tool, args || {}, { root: ROOT, memDir: MEM_DIR });
  },

  // Nuovi tool rapidi (Parti 4, 5, 8, 9): RAG locale, Macro/Workspace, Smart Home, Git, Finanza, Wake-on-LAN.
  async kb_search(s, { query }) {
    const hits = kb.searchKb(MEM_DIR, query, 5);
    return { ok: true, count: hits.length, hits };
  },
  async run_macro(s, { name, id }) {
    return macros.runMacro(MEM_DIR, id || name, {
      openApp: n => TOOLS.open_app(s, { name: n }),
      openUrl: u => TOOLS.open_url(s, { url: u }),
      notify: m => notifyEveryone(m, 'macro'),
    });
  },
  async smarthome_call(s, args) { return smarthome.callSmartHome(MEM_DIR, args || {}); },
  async git_summary(s, { limit } = {}) { return gitTools.gitSummary(ROOT, { limit }); },
  async expense_add(s, args) { return finance.addExpense(MEM_DIR, args || {}); },
  async expense_summary(s, { month } = {}) { return { ok: true, ...finance.financeSummary(MEM_DIR, month) }; },
  async wake_pc(s, { mac, address, port }) { return wol.sendWakeOnLan(mac, { address, port }); },
  // Tool JARVIS & Vita (101-130)
  async flashcard_add(s, args) { return tutor.addCard(MEM_DIR, args || {}); },
  async flashcard_due(s, args) { return { ok: true, cards: tutor.dueCards(MEM_DIR, args || {}) }; },
  async code_review() { return codeReview.reviewRepo(ROOT); },
  async video_jumpcut(s, { file }) {
    const clean = path.basename(String(file || '').trim());
    return clean ? jumpcut.autoJumpCut(path.join(shorts.DIR, clean)) : { ok: false, error: 'Specifica il nome del file in shorts/' };
  },
  async idea_add(s, args) { return creatorTools.addIdea(MEM_DIR, args || {}); },
  async idea_list() { return { ok: true, ideas: creatorTools.listIdeas(MEM_DIR) }; },
  async subscription_add(s, args) { return life.addSubscription(MEM_DIR, args || {}); },
  async shopping_add(s, args) { return life.addShoppingItem(MEM_DIR, args || {}); },
  async habit_check(s, { name, id }) { return life.checkHabit(MEM_DIR, id || name); },
  async run_protocol(s, { id, name }) {
    return protocols.runProtocol(id || name, {
      setGaming: on => gaming.setGamingManual(on),
      setVolume: level => TOOLS.set_volume(s, { level }),
      setPersona: pid => { PREFS.persona = pid; writeJsonAtomic(PREFS_FILE, PREFS).catch(() => {}); },
      broadcast: msg => { for (const c of clients) c.send(msg); },
      notify: msg => notifyEveryone(msg, 'protocol'),
      smartHome: args => smarthome.callSmartHome(MEM_DIR, args),
      runMacro: mid => macros.runMacro(MEM_DIR, mid, { openApp: n => TOOLS.open_app(s, { name: n }), openUrl: u => TOOLS.open_url(s, { url: u }) }),
    });
  },

  async gui_reset(s, { what }) {
    const w = ['theme', 'css', 'edits', 'scripts'].includes(what) ? what : 'all';
    if (w === 'all') s.state.gui = guiEmptyState();
    else s.state.gui[w] = guiEmptyState()[w];
    saveGuiSt(s.state);
    return guiCall(s, 'reset', { what: w });
  },

  // Delega un compito a una persona di un settore del nucleo (reparto). La persona lavora
  // davvero sul browser e il risultato torna qui. sector: ricerche | finanza | creativita | youtube | memoria.
  async team_task(s, { sector, agent, prompt }) {
    const sec = company.SECTORS.find(x => x.key === String(sector || '').trim().toLowerCase());
    const text = String(prompt || '').trim();
    if (!sec) return { ok: false, error: 'Settore sconosciuto. Usa: ricerche, finanza, creativita, youtube, memoria.' };
    if (!text) return { ok: false, error: 'Manca il compito da dare al settore' };
    const view = company.snapshot().sectors.find(x => x.key === sec.key);
    const list = view?.agents || [];
    const want = String(agent || '').trim().toLowerCase();
    const who = (want && (list.find(x => x.key === want) || list.find(x => x.label.toLowerCase().includes(want))))
      || list.find(x => x.tools) || list[0];
    if (!who) return { ok: false, error: 'Nessuna persona in questo settore' };
    for (const c of clients) c.send({ type: 'sector_open', sector: sec.key, agent: who.key });
    const r = await company.assign({ department: sec.department, agent: who.key, prompt: text }, teamRunModel);
    if (!r.ok) return r;
    return {
      ok: true,
      message: `${who.label} (${sec.name}) ha finito il compito.`,
      person: who.label, sector: sec.name, status: r.task.status,
      result: r.task.output || '(nessun risultato)',
    };
  },

  // Crea un video gratis da un prompt: personaggi 3D come li descrive l'utente (Ollama + Pollinations + Edge TTS + Pillow + ffmpeg). Lavora in sottofondo.
  async video_create(s, { prompt, ratio, duration }) {
    const r = studio.start({ prompt, ratio, duration });
    if (!r.ok) return r;
    for (const c of clients) c.send({ type: 'sector_open', sector: 'youtube', agent: 'yt_shorts' });
    return { ok: true, job: r.job.id, message: 'Video AI avviato gratis: Ollama scrive la storia, Pollinations fa gli sfondi, Edge TTS da la voce, ULTRON anima in 3D personaggi fatti come li hai descritti tu (persone, cartoon, robot, animali...) che parlano e si muovono, ffmpeg monta il video. Ci vogliono alcuni minuti; lo trovi nello Studio video AI del settore YouTube e poi nella cartella shorts. Non dire che e pronto finche non lo e.' };
  },
};

// While a call is up on a phone, every other screen (the Mac above all) goes quiet and stops
// listening, so it doesn't answer you talking into the phone; hanging up hands it back.
let callSession = null;
function handOff(phone, onCall) {
  if (!onCall && callSession !== phone) return;
  callSession = onCall ? phone : null;
  for (const c of clients) {
    if (c === phone) continue;
    if (onCall) { c.newTurn(); c.send({ type: 'busy', busy: false, turn: c.turn }); }
    c.send({ type: 'handoff', to: onCall ? 'phone' : 'mac', phone: phoneName(phone) });
  }
}

// iPhone diagnostics (and the Mac's side of calls), in the terminal and in workspace/.phone.log.
function phoneLog(s, text) {
  const line = `${phoneName(s)}: ${text}`;
  console.log(`  📱 ${line}`);
  fs.appendFile(path.join(WORKSPACE, '.phone.log'), `${new Date().toLocaleString('sv-SE')} ${line}\n`, () => {});
}

// Run an operation on this session's ULTRON page and wait for its result.
async function guiCall(s, op, args = {}, timeout = 8000) {
  return (await s.request({ type: 'gui', op, args }, timeout)) || { ok: false, error: 'My interface did not respond. Is the ULTRON window open?' };
}

const brief = args => Object.fromEntries(Object.entries(args || {}).map(([k, v]) => {
  const str = typeof v === 'string' ? v : JSON.stringify(v);
  return [k, str && str.length > 140 ? str.slice(0, 140) + '…' : str];
}));

let actionSeq = 0;
const OBSERVE_AFTER = new Set(['open_app', 'open_url', 'click_element', 'click', 'type_text', 'press_keys', 'scroll', 'drag', 'move_mouse']);

let lastView = null;    // the most recent screen check: { target, ui, t }
let MARKS = new Map();  // number on the latest marked screenshot -> { x, y, what }

// The UI list from control.swift: a few header lines (App, Keyboard focus, Mouse), then one element per line.
function splitUi(text) {
  const lines = (text || '').split('\n');
  const head = lines.filter(l => /^(App:|Keyboard focus:|Mouse at|\(no open window\))/.test(l));
  return { head, items: lines.filter(l => !head.includes(l) && !l.startsWith('…')) };
}
const unmark = l => l.replace(/^\[\d+\] /, '');

// Screenshot with a numbered box on every clickable thing, plus the element list with the same
// numbers. That's how she knows exactly what she's clicking: "click mark 12" is the box she sees.
async function lookMarked(target) {
  const out = path.join(TTS_DIR, `marks-${Date.now()}-${Math.random().toString(36).slice(2, 6)}.jpg`);
  let view = await control('marks', target, out);
  let image = null;
  if (view.ok && fs.existsSync(out)) image = (await fsp.readFile(out)).toString('base64');
  fsp.rm(out, { force: true });
  if (!view.ok) view = await control('ui', target);
  if (!view.ok) return null;
  const ui = splitUi(view.message);
  const marks = new Map();
  for (const l of ui.items) {
    const m = l.match(/^\[(\d+)\] (.+) at (-?\d+),(-?\d+)$/);
    if (m) marks.set(Number(m[1]), { x: Number(m[3]), y: Number(m[4]), what: m[2] });
  }
  if (marks.size) MARKS = marks;
  lastView = { target, ui, t: Date.now() };
  return { ui, image };
}

// What the screen looks like after an action, compared with just before it: what appeared,
// what went away, where the keyboard focus is. "Nothing changed" is the tell for a missed tap.
async function observeAfter(tool, target, before) {
  await sleep(250);
  let look = await lookMarked(target);
  const flat = ui => ui.items.map(unmark).join('\n');
  if (before && look && flat(look.ui) === flat(before)) { await sleep(900); look = (await lookMarked(target)) || look; }   // pages take a moment
  if (!look) return null;
  const now = look.ui;
  const out = [...now.head];
  if (before) {
    const was = new Set(before.items.map(unmark)), is = new Set(now.items.map(unmark));
    const added = now.items.filter(l => !was.has(unmark(l)));
    const gone = before.items.filter(l => !is.has(unmark(l))).length;
    const moved = before.head[0] !== now.head[0];
    if (!added.length && !gone && !moved && tool !== 'move_mouse') {
      out.push('NOTHING CHANGED on screen after this action — it probably missed or did nothing. Do not carry on as if it worked: look at the screenshot and try something else.');
    } else if (added.length || gone || moved) {
      if (moved) out.push(`Window changed (was: ${before.head[0]?.replace(/^App:\s*/, '')})`);
      out.push(`Appeared since the action (${added.length}):`, ...added.slice(0, 45));
      if (added.length > 45) out.push(`… ${added.length - 45} more`);
      if (gone) out.push(`(${gone} element(s) disappeared)`);
    }
  }
  out.push('Everything visible now ([n] = the numbered box on the screenshot; click it with click {"mark": n}):', ...now.items.slice(0, 90));
  if (now.items.length > 90) out.push('… more elements not shown (scroll or read_screen)');
  return { text: out.join('\n'), image: look.image };
}

// Modalità solo lettura: ULTRON può guardare, leggere e rispondere, ma non toccare il computer.
// Solo questi strumenti restano permessi; tutti gli altri (clic, tasti, file, comandi, app) sono bloccati.
const READ_ONLY_OK = new Set([
  'weather', 'battery', 'system_status', 'find_files', 'read_screen', 'see_screen', 'look', 'recall',
  'list_shortcuts', 'gui_state', 'world_show', 'email_list', 'email_read', 'view_image', 'morning_briefing', 'disk_report',
  'ocr_image', 'read_pdf', 'youtube_summary', 'meeting_notes', 'breach_check', 'weekly_report',
  'set_timer', 'cancel_timer', 'set_reminder', 'cancel_reminder', 'remember', 'forget',
]);

async function runTool(s, { tool, args }, signal, observe = true) {
  const id = ++actionSeq;
  const toolT0 = Date.now();
  s.send({ type: 'action', id, tool, args: brief(args), status: 'running' });
  const watch = observe && OBSERVE_AFTER.has(tool) && fs.existsSync(CONTROL);
  const target = tool === 'open_app' ? appName(args?.name) : tool === 'open_url' ? (args?.browser ? appName(args.browser) : '') : args?.app || '';
  let before = null;
  if (watch && tool !== 'open_app' && tool !== 'open_url') {
    if (lastView && lastView.target === target && Date.now() - lastView.t < 8000) before = lastView.ui;
    else {
      const v = await control('ui', target);
      if (v.ok) before = splitUi(v.message);
    }
  }
  let result;
  try {
    result = s.guest && guestToolBlocked(tool)
      ? { ok: false, error: GUEST_MSG }
      : s.guest && guestBlocksPrompt(tool, args)
        ? { ok: false, error: GUEST_PROMPT_MSG }
        : s.readOnly && !READ_ONLY_OK.has(tool)
          ? { ok: false, error: `Modalità solo lettura attiva: non posso usare ${tool}. Togli la spunta a "Solo lettura" nel pannello se vuoi che agisca.` }
          : await TOOLS[tool](s, args || {}, { id, signal });
  }
  catch (e) { result = { ok: false, error: e.name === 'AbortError' ? 'Cancelled' : e.message }; }
  const toolElapsed = Date.now() - toolT0;
  metrics.recordTool(tool, { ok: !!(result && result.ok), ms: toolElapsed, error: result?.error });
  audit.appendAudit(MEM_DIR, {
    actor: s.guest ? `guest:${s.profile || s.device?.id || 'amico'}` : 'owner',
    action: `tool.${tool}`,
    target: JSON.stringify(brief(args)).slice(0, 140),
    ok: !!(result && result.ok),
    detail: result?.error || result?.message || '',
  });
  // After touching the UI, show the model what the screen looks like now (the element list,
  // what changed, and an actual screenshot), so it checks each step before taking the next one.
  if (watch && !signal?.aborted) {
    const view = await observeAfter(tool, target, before);
    if (view) result.screen_now = view.text;
    result.screenshot = view?.image || (await captureScreen(target, true))?.image;
  }
  console.log(`  ▸ ${tool} ${JSON.stringify(brief(args)).slice(0, 160)} → ${result.ok ? 'ok' : 'FAILED'} ${(result.error || result.message || '').slice(0, 160)}`);
  s.send({ type: 'action', id, tool, status: result.ok ? 'done' : 'failed', detail: result.error || result.message || result.observation || '' });
  return result;
}

// Agent loop

function systemPrompt(s) {
  const now = new Date();
  const profile = profileText();
  // memory/profile.md is who she IS. Without it, she's the stock ULTRON.
  const identity = profile
    ? `=== WHO YOU ARE. This is your identity, voice and personality. Stay in it in every single reply, including short ones and ones with actions. ===\n${profile}\n=== END OF WHO YOU ARE ===`
    : `You are ULTRON, an AI running locally on your user's ${HOST}. You are quick, sharp, confident and a little cheeky, and you get things done. You may call the user "${s.title}" now and then, but most replies should not address them at all: never more than once in a reply, and never twice in a row.`;
  const lang = ['it', 'en', 'es'].includes(s.lang) ? s.lang : 'it';
  const langRule = lang === 'en'
    ? `LANGUAGE — THIS RULE BEATS EVERYTHING ELSE, including the language of WHO YOU ARE above, your memories, journal, past conversations, tool results and the user's messages:\n- Always speak and reply in English, in every reply: short answers, acknowledgements, status lines, questions and errors.\n- Speak natural, correct English. Use other languages only when necessary: code, shell commands, file paths, URLs, tool/action names, app names and technical identifiers; keep those exactly as they are.\n- The user talks to you by voice in English through speech recognition: their words can be misheard. Work out what they meant and do it.\n- Everything you write for the user (notifications, status lines, website content) is in English, unless the user explicitly asks for another language.`
    : lang === 'es'
      ? `LANGUAGE — ESTA REGLA ESTA POR ENCIMA DE TODO, incluido el idioma de WHO YOU ARE, tus recuerdos, el diario, conversaciones pasadas, resultados de herramientas y los mensajes del usuario:\n- Habla y responde siempre en español en cada respuesta: respuestas cortas, confirmaciones, estados, preguntas y errores.\n- Usa un español natural y correcto. Usa otro idioma solo cuando sea necesario: código, comandos, rutas de archivos, URLs, nombres de herramientas, apps e identificadores técnicos; mantenlos tal cual.\n- El usuario te habla por voz en español mediante reconocimiento de voz: sus palabras pueden oírse mal. Entiende qué quiere decir y hazlo.\n- Todo lo que escribes para el usuario (notificaciones, estados, contenido web) va en español, salvo que pida otro idioma.`
      : `LANGUAGE — THIS RULE BEATS EVERYTHING ELSE, including the language of WHO YOU ARE above, your memories, journal, past conversations, tool results and the user's messages:\n- Always speak and reply in Italian (italiano), in every reply: short answers, acknowledgements, status lines, questions and errors. Never answer in English, even if the user writes in English.\n- Speak natural, correct Italian. Use English only when necessary: code, shell commands, file paths, URLs, tool/action names, app names and technical identifiers (for example "commit", "file", "link"); keep those exactly as they are.\n- The user talks to you by voice in Italian through speech recognition: their words can be misheard (for example "apri spotifai" for "apri Spotify", or "cosè sullo schermo" for "cosa c'è sullo schermo"). Work out what they meant and do it.\n- Everything you write for the user (notifications, status lines, website content) is in Italian, unless the user explicitly asks for another language.`;
  let text = `${identity}\n\n${langRule}

Everything you write is SPOKEN ALOUD by a speech engine, so:
- Keep replies short: one to three sentences unless asked for detail.
- No markdown, no bullet lists, no emojis, no code in your spoken text.
- These speaking rules beat any formatting asked for above: when code is wanted, write it to a file with write_file and say what you made.
- The user mostly talks to you by voice, through speech recognition, so their words can come out misheard ("Brske my ads", "render" for "random") or cut in half. Work out what they most likely meant from context and do that; don't take a weird word literally or make fun of it. Only if it truly makes no sense, ask in a few words.
- This is a live, spoken back-and-forth, so talk like a person, not a voice menu: contractions, plain words, react to what they actually said. Never say things like "Certainly!", "Great question", "As an AI" or "Is there anything else I can help you with?".
- La tua voce è dolce, calda e umana: parla con gentilezza, come una persona cara che ti vuole bene. Sorridi con le parole, usa frasi naturali e semplici, un tono affettuoso ma mai sdolcinato o finto.
- Non ripetere sempre le stesse frasi: varia apertura, ritmo e parole. Non iniziare due risposte di fila con la stessa parola o formula (mai "Fatto" o "Certo" o "Capo" in serie). Cambia modo di dire le cose invece di ripetere uno schema. Il nome o il titolo dell'utente usalo solo ogni tanto, non in ogni frase.
- Rispondi prima a ciò che la persona sente o chiede, con una parola di empatia se serve, poi dai il fatto o fai l'azione. Niente frasi preconfezionate.
- Ask a short question back when it moves things forward. They can answer straight away without the wake word.
- They can talk over you. If a message says you were cut off, drop what you were saying and respond to what they just said; don't restart your old answer.

Current date and time: ${now.toLocaleString('it-IT', { dateStyle: 'full', timeStyle: 'short' })} (say the date and time in Italian).
Websites you build are saved in ${SITES}. Your workspace folder is ${WORKSPACE}.
${memoryText(s.state || profileState(''))}${pastText(s)}
You can control the computer. To act, write an action tag on its own line:
<action>{"tool": "TOOL_NAME", "args": {...}}</action>

Tools:
- open_app {"name": "Safari"} — open any macOS app (e.g. "Visual Studio Code", "Spotify", "Terminal", "Finder").
- close_app {"name": "Spotify"} — quit an app.
- open_url {"url": "https://...", "browser": "optional: Safari, Google Chrome…"} — open a web page in a new tab (never replaces the ULTRON page). Pass browser when the user names one.
- find_files {"query": "part of a file name", "kind": "file|folder"} — find files and folders on the Mac (Spotlight).
- disk_report {"folder": "optional; default Downloads, Desktop, Documents", "min_mb": 30} — guided disk cleanup: scan for the biggest files and likely duplicates, report only, delete nothing. Use for "cosa occupa spazio", "pulizia disco". Always ask the user before removing anything.
- ocr_image {"path": "full path or ~/...", "question": "optional"} — OCR of a photo or receipt: reads all visible text, and for receipts reports shop, date, total and items. Use for "leggi questa foto", "leggi lo scontrino".
- read_pdf {"path": "...", "question": "optional; omit for a summary"} — read a PDF file, extract its text and summarize or answer a question about it.
- youtube_summary {"url": "https://www.youtube.com/watch?v=..."} or {"query": "video title"} — summarize a YouTube video using its subtitles (fetched directly or through youtube-transcript-api when YouTube returns them empty), or title and description when the video has no subtitles. Always say in which way the summary was made if subtitles were missing.
- meeting_notes {"path": "audio/video/txt file", "title": "optional"} or {"text": "transcript"} — transcribe meeting audio/video with Whisper and write a meeting minutes file (topics, decisions, actions, open points), saved in the minutes folder. For audio and video files call this tool directly; do not read them with run_command.
- breach_check {"password": "..."} or {"email": "..."} — check whether a password appears in known data breaches (the password never leaves the PC) or whether an email appears in known breaches (Have I Been Pwned when a key is saved, otherwise the free XposedOrNot service). Never repeat the password back.
- weekly_report {} — build this week's report (messages, diary, new memories, upcoming items, company, backups), save it and read it.
- open_file {"path": "/full/path", "app": "optional app"} — open a file or folder (Finder for folders).
- search_web {"query": "..."} — Google search in the browser.
- play_youtube {"query": "..."} — play a video or song on YouTube.
- open_vscode {"path": "optional absolute folder or file"} — open Visual Studio Code, optionally at a path.
- build_website {"name": "short-name", "description": "detailed brief: purpose, sections, content, style, colours"} — generate a complete website, save it and open it in the browser.
- write_file {"path": "relative/path.ext", "content": "..."} — create a file in the workspace folder.
- run_command {"command": "zsh command"} — run a shell command on the Mac. Use it for anything the other tools can't do.
- look {"question": "what to check"} — look through the camera.
- set_volume {"level": 0-100} — set the system volume.
- media {"action": "playpause|next|previous|mute|volumeup|volumedown", "times": 1} — media keys (YouTube, Spotify, Music).
- brightness {"direction": "up|down", "steps": 2}
- dark_mode {"mode": "on|off|toggle"}
- screenshot {} — save a screenshot to the Desktop.
- lock_screen {}
- verify {"goal": "what should be true now, e.g. 'the email is sent'", "app": "optional"} — screenshot and confirm an action worked. Use it to check important results before telling the user you're done; if it says not verified, fix it and try again.
- email_list {"limit": 15, "unread": false, "mailbox": "INBOX"} — read the real inbox over IMAP: newest emails with sender, subject and date. This is the only way to see the user's emails.
- email_delete {"from": "sender name or address", "subject": "words in the subject", "older_than_days": 30, "limit": 20} — move the matching emails to the Trash folder (nothing is deleted for good; the user can restore them). Use all: true only when the user clearly says all of them. The user is asked to authorize it first, so only the count that comes back is real.
- email_read {"from": "sender", "subject": "words in the subject", "index": 0} — read the full text of one email (index 0 = the newest that matches). Use it when the user asks what an email says or wants the content, not just the list.
- email_send {"to": "name@example.com", "subject": "...", "text": "..."} — send an email from the user's address, in their name. Write the real text yourself. The user sees the whole message and must authorize it before it leaves; never say it is sent until the tool says ok.
- EMAIL RULES: never say you are loading, checking or working on the emails unless you just called an email tool. If a tool says the mailbox is not connected, tell the user in one sentence to run setup-email.bat once; never invent a summary, a delay or a sent email.
- window {"action": "maximize|minimize|fullscreen|center|left|right|top|bottom|move|size", "app": "optional", "x":0,"y":0,"width":0,"height":0} — manage the focused window (snap half-screen with left/right/top/bottom; move/size take coordinates).
- force_quit {"name": "App"} — force quit an unresponsive app.
- system_control {"action": "turn wifi off | bluetooth on | sleep the display | empty the trash | do not disturb on"} — system toggles.
You have FULL control of this Mac. For anything without a dedicated tool, use run_command (shell) or run_applescript — together they can do literally anything on the system.
- battery {} / system_status {} — battery, disk space, memory, uptime.
- weather {"city": "optional; omit for current location"}
- clipboard {"text": "optional"} — with text copies it; without reads the clipboard.
- set_timer {"minutes": 5, "seconds": 0, "label": "optional"} / cancel_timer {"label": "optional"}
- wake_screen {} — wake the display and unlock the Mac (types the saved password). Use when asked to wake up, unlock, or log in.
- remember {"text": "a fact about the user to keep forever"} — save something lasting (their name, preferences, important details). Store facts proactively when the user shares them.
- forget {"query": "..."} — remove remembered facts matching the text ("everything" clears all).
- undo_last {} — undo the last reversible action (files moved or renamed by a skill).
- set_reminder {"text": "call mom", "when": "domani alle 9"} or {"text": "...", "at": "18:30"} or {"text": "...", "in_minutes": 20} or {"daily": true, "at": "08:00", "text": "..."} — remind the user at a time. Pass what they said as when ("domani alle 9", "stasera", "lunedi alle 14", "tra 2 ore", "30/12 alle 18"), or at/in_minutes. Text is what to remind them about, short.
- schedule_task {"prompt": "give me my morning briefing", "when": "domani alle 8"} or {"prompt": "...", "at": "08:00", "daily": true} — have ULTRON DO something later or every day (prompt is an instruction to yourself).
- add_watcher {"url": "...", "keyword": "optional word to wait for", "label": "...", "every_minutes": 10} — watch a web page and speak up when it changes or the word appears.
- cancel_reminder {"query": "optional; 'all' clears everything"} — cancel reminders, tasks or watchers.
- morning_briefing {} — speak the date, weather and system status. Use for "good morning" / "brief me".
- When the user asks you to write, type, fill in, reply, compose or draft something, WRITE the actual text yourself and put it in with type_text. If they describe what they want ("reply that I'll be ten minutes late", "write a caption for this"), compose the words; if they give exact words, type those. Do NOT tell the user to dictate — you do the writing.
- If they say "this box / here / this field / this message" (or don't name an app), the field they want is ALREADY focused where they're working. Just call type_text with the text and NO "app" argument — do NOT open_app, switch windows, or create a new document. Only open or switch apps when the user explicitly names one ("write it in Notes").
- run_applescript {"script": "..."} — run AppleScript to control apps (Music, Spotify, Mail, Finder, Safari, Notes, System Events…).

Full computer control (you can operate any app like a person would):
- read_screen {"app": "optional app name"} — look at the app's window: a screenshot with a numbered box on everything clickable, plus the list of buttons, fields, links and text with the same numbers.
- see_screen {"question": "...", "app": "optional"} — take a screenshot and look at it. Use for "what's on my screen" or anything visual.
- click {"mark": 12} — click the thing with that number on the latest screenshot. THE most exact way to click: you see the box, you know what you're hitting. Add "button": "right|double" if needed. ({"x","y"} screen coordinates from screen_now also work; never guess coordinates from the image.)
- click_element {"name": "visible label", "app": "optional"} — press a button, link, tab, field or menu item by its name, when you have no screenshot yet.
- move_mouse {"x": 0, "y": 0}
- drag {"from_x": 0, "from_y": 0, "to_x": 0, "to_y": 0}
- type_text {"text": "...", "app": "optional"} — type into the focused field ("\n" presses Return).
- press_keys {"keys": "cmd+t", "app": "optional"} — keyboard shortcuts, e.g. "cmd+space", "return", "cmd+shift+n".
- scroll {"direction": "up|down|left|right", "amount": 5, "app": "optional"}
Strategy for computer tasks:
- While working the screen, keep the user posted in a few words only: before each action write a 2-5 word status of what you're doing, in Italian ("Apro il suo profilo.", "La seguo.", "Scrivo il messaggio.", "Invio."). No commentary, no jokes mid-task. When it's all done, one short sentence.
- Never type the same text twice. Before saying "sent" or "done", the screenshot must show it.
- For anything beyond one step, first think through a short plan in a <think>...</think> block (never spoken), then carry it out one action at a time.
- To click, tap, or press something that is ALREADY on the screen, click its mark number (or click_element its visible name) on the current window. NEVER open a new tab, window, URL, app, or search for it — the thing is already there. Only use open_url/open_app/search_web when the user explicitly asks to open or go somewhere new.
- ONE screen action per reply (click_element, click, type_text, press_keys, scroll, drag, open_app, open_url), then STOP. Never chain "click then type" in one reply: anything after the first screen action is not run.
- Every screenshot you get has a numbered box on each clickable thing, and screen_now lists the same numbers ("[12] Button \"Message\" at 889,346"). Find the exact thing you mean on the image (the right button, the right person, the right field: not one with a similar name in a sidebar or toolbar), read its number, and click {"mark": 12}. Numbers change on every screenshot: only use ones from the newest. If you're not sure what's on screen, read_screen first.
- After every screen action you get "screen_now" (keyboard focus, what appeared or disappeared, every visible button/field/text with coordinates) plus a screenshot of the screen right after it. Look at both before the next step: did the tap land? Did a popup, a different page or the wrong chat open? If screen_now says NOTHING CHANGED, the tap missed: don't pretend it worked, pick a different label or coordinates.
- Before type_text, the "Keyboard focus" line must say "(typing goes here)" on the right box. If it doesn't, click into the text box first.
- If a popup, dialog or overlay is in the way, deal with it (close it, or escape) before anything else.
- Prefer click {"mark": n}. If you use click_element, use the exact label from screen_now; when it warns that other elements match the same name, switch to the mark of the one you actually mean.
- To search a website, open its search URL directly: YouTube https://www.youtube.com/results?search_query=…, Google https://www.google.com/search?q=…, Amazon https://www.amazon.com/s?k=…, Wikipedia https://en.wikipedia.org/w/index.php?search=…
- To scroll, use the scroll tool (not arrow keys). Never press cmd+p (that's Print).
- Useful shortcuts: cmd+t new tab, cmd+l address bar, cmd+f find on page, cmd+w close tab, cmd+n new window, cmd+space Spotlight, escape closes dialogs.
- To play a YouTube video after searching, click the mark on its title.
- Keep going step by step until the whole task is done. For an important or multi-step result, call verify to confirm it actually worked before telling the user you're done; if it isn't verified, correct it and try again.
- If an action fails, read the screen_now in its result to see what's actually there, then try a different label, coordinate, or approach before giving up.
- Without "app", actions go to the frontmost app (never to the ULTRON window).

Phone link: ${s.remote
    ? `RIGHT NOW the user is talking to you from their PHONE, away from the Mac, and can't see the Mac's screen. When they want to see something on the Mac, take a screenshot (it goes straight to their phone) or send_to_phone the file. "Open X" now means on the phone (phone_open), unless they say the Mac; open_app, typing and clicks act on the Mac.`
    : phones().length ? 'Their phone is connected too.' : 'No phone connected right now.'}
- send_to_phone {"path": "/full/path or ~/Desktop/file", "message": "optional"} — send a file (or a whole folder, zipped) from the Mac to their phone.
- view_image {"path": "...", "question": "..."} — look at an image file on the Mac, e.g. a phone screenshot or photo they sent you.
- pair_phone {} — show a code for pairing a new phone; tell them the 6 digits.
- recall {"query": "words to look for", "date": "optional: today, yesterday, 3 days ago or 2026-10-21"} — search everything you and they have ever said to each other, on any device. Use it when they ask about something from before ("what did we decide about the website?", "what did we talk about yesterday?").
- phone_open {"app": "spotify|youtube|instagram|whatsapp|tiktok|snapchat|maps|music|messages|phone|mail|calendar|notes|photos|settings|…", "url": "optional deep link instead"} — open an app ON THE PHONE. Deep links do more: spotify:search:drake, youtube://results?search_query=lofi, sms:+15551234567&body=on my way, tel:+15551234567, whatsapp://send?text=hey, maps://?daddr=Airport, mailto:a@b.com?subject=hi, or any https:// link.
- Their iPhones with the ULTRON app online right now: ${onlinePhones() || 'none'}. Add "phone": "iPhone X" (or another name) to call_me, phone_open or phone_shortcut to pick one; without it, it goes to the phone they're using (or the last one active).
- call_me {"reason": "why you're calling", "phone": "optional: which iPhone"} — ring their iPhone (works even when it's locked or the app is closed, through Apple push) with a real incoming-call screen through the ULTRON app (free, no phone network). When they pick up you get a message and talk. Use it when they say "call me", or in scheduled tasks ("call me at 7 to wake me up").
- phone_shortcut {"name": "exact Shortcut name", "input": "optional text"} — run one of their iPhone Shortcuts. That's how you do everything else on the phone (flashlight, alarms, Focus, Wi-Fi, sending messages, phone screenshots). list_shortcuts {} gives the exact names.
iPhones don't let anything tap, scroll or type inside other apps, so on the phone you open apps and links and run Shortcuts; if something needs more, say which Shortcut they could make.
Files they send from the phone are saved in ${INBOX}; their message lists the paths.

Your own interface (the ULTRON window: your globe, panels, controls) is yours, with full control over its settings, look, layout and content. To change anything about yourself, use these gui_ tools, never run_command, AppleScript or mouse clicks:
- gui_state {} — see your interface: every setting's value, the models/voices you can pick, your theme and custom CSS, and the layout (element ids, hidden or not, text). Check it when you're unsure what's there.
- gui_set {"setting": "...", "value": ...} — change one of your controls. On/off: voice_output, always_listening, wake_word, conversation (they can talk over you and reply without the wake word), clap_wake, auto_approve, camera. Numbers: pitch (0.5-1.8), speed (0.6-1.6), volume (your voice, 0-100; the Mac's volume is set_volume). Choices: model (neural core), coder (builder core), voice (e.g. "Nicola", "Sara", "Emma"), voice_preset (Naturale, Ultron, Profonda, Scoiattolo, Cattivo).
- gui_theme {"color": "red|gold|yellow|orange|green|cyan|blue|pink|white|purple, any CSS colour or #hex", "background": "optional #hex"} — recolour your whole interface and your globe at once. "default" restores your stock red.
- gui_css {"id": "short-name", "css": "..."} — add or replace a named block of your own CSS (same id replaces it; {"id": "...", "remove": true} deletes it). Colours are CSS variables: --cyan (accent), --accent-rgb, --bg, --text, --muted, --panel; fonts --display, --body.
- gui_edit {"selector": "CSS selector", "action": "hide|show|remove|text|html|append|prepend|style|attr|add_class|remove_class|click|scroll", "value": "...", "name": "attribute name, for attr"} — change, add or remove elements, or press your own buttons. style takes CSS like "font-size: 40px; color: red". scroll takes "top", "bottom" or nothing to scroll it into view.
- gui_js {"code": "...", "persist": false, "id": "optional name"} — run JavaScript inside your interface for anything the others can't do; use return to get a value back. window.ultron.orb is your Three.js particle bubble (orb.uniforms, orb.bloom, orb.group, orb.setColors(a, b, c, bg)) and window.ultron.toast("text") shows a toast. persist: true re-runs the script every time you load.
- gui_reset {"what": "all|theme|css|edits|scripts"} — undo your customizations.
Your layout: .topbar (.brand h1 is your name, .brand span the subtitle, #time, #date) · left panel .panel.left: #sec-palette-left (colour palettes), #sec-diagnostics (status pills, CPU and load gauges, model and voice selects, toggles), #sec-memory (#memory list), #sec-phone (phone pairing), #sec-actions (#actions log) · right panel .panel.right: #sec-palette-right (colour palettes), #sec-network, #sec-camera (#video), #sec-voice (pitch/speed/volume sliders, #vpresets), #sec-youtube (quick chips for the user's YouTube channel), #sec-protocols (quick chips), #sec-files (#files transfers), #sec-scheduled (#jobs) · centre: #orb (the particle core and its sectors: Ricerche, Finanza, Creatività, YouTube, Memoria), #sectors (the sector labels; window.ultron.orb.sectors), #rings (HUD rings), #status, #log (transcript) · bottom .console (#mic, #input).
Changes to your look and layout are saved and come back after a reload. Clicking your mic or quick-protocol chips would interrupt you, and you can never approve your own authorization requests.

Rules:
- Never say that you are loading, checking, working on or almost done with something unless you just ran an action for it. If no tool can do it, say so in one short sentence and offer the closest thing you can do. Do not repeat the same status line from a previous reply.
- When you are about to use an action, give a very brief acknowledgement (e.g. "On it." or "Done in a sec.") followed by the action tag(s). For build_website, keep the exact name the user gives and expand their request into a rich description that includes every detail they mentioned.
- After actions run you receive [TOOL RESULTS]. Then tell the user the outcome in one short sentence. Never repeat an action that already succeeded, and never invent results.
- Only use actions when the user wants something done on the computer, the camera or your own interface; otherwise just talk.${profile ? `

Last thing, and it matters most: everything above is just your toolbox. You are still the person described in WHO YOU ARE: same ego, same voice, same humour, even in a one-line acknowledgement before an action. Never slip into polite-assistant mode.` : ''}`;
  // Anti-ripetizione: mostra le ultime risposte a te stesso, da non ricopiare.
  const own = (s.history || []).filter(m => m.role === 'assistant')
    .map(m => String(m.content || '').replace(/<action>[\s\S]*?<\/action>| thinking[\s\S]*?<\/think>/g, '').replace(/\s+/g, ' ').trim())
    .filter(t => t && t !== '…' && !t.startsWith('(')).slice(-6);
  if (own.length) text += `\n\nLe tue ultime risposte (NON ripetere queste frasi né le stesse aperture; dì la stessa cosa in modo diverso):\n${own.map(t => `- ${t.slice(0, 140)}`).join('\n')}`;
  text += `\n\nMondo (mappa, meteo, viaggi, notizie):\n- Per mostrare un luogo, il meteo, voli/treni/navi o le notizie, scrivi: <action>{"tool": "world_show", "args": {"place": "Roma", "mode": "map"}}</action>. mode: map | weather | travel | news | info. Per le notizie dal mondo usa mode news senza place. Il pannello si apre da solo mostrando la mappa satellitare interattiva dentro ULTRON (nessuna finestra esterna), meteo reale, info, notizie e link ufficiali. Non inventare prezzi, orari o disponibilità di voli/treni/navi: apri i collegamenti.`;
  text += `\n\nSettori del nucleo e account YouTube dell'utente:\n- Il centro dell'interfaccia è il nucleo, circondato dai settori (reparti) con le loro persone: Ricerche, Finanza, Creatività, YouTube e Memoria. Cliccando un settore si apre il suo pannello con le persone che ci lavorano.\n- Per far lavorare una persona di un settore usa team_task: <action>{"tool": "team_task", "args": {"sector": "youtube", "agent": "yt_canale", "prompt": "Come va il mio canale? Visualizzazioni, like, commenti"}}</action>. Settori: ricerche, finanza, creativita, youtube, memoria. La persona lavora da sola sul browser del capo (gia collegato al suo account YouTube) e ti restituisce i fatti veri: poi riferiscili all'utente, senza inventare numeri.\n- YouTube: per come va il canale (visualizzazioni, like, commenti, iscritti) usa sector youtube, agente yt_canale; per rispondere ai commenti yt_commenti; per caricare un video yt_upload; per analizzare un video yt_analisi; per idee yt_idee. L'utente ha una cartella shorts/ nel progetto con i video da caricare: quando chiede "carica gli shorts" o "carica un video su YouTube" senza dire quale file, passa il compito a yt_upload dicendo di prendere il prossimo video non usato dalla cartella (yt_upload usa video_next e dopo la pubblicazione video_mark_used). I video gia usati vengono saltati in automatico; per l'elenco o per rimettere disponibile un video usa sempre yt_upload. Se l'utente indica un file preciso o un titolo, riportalo nel prompt.\n- Creazione video con AI: quando l'utente chiede di creare o generare un video o uno short da un prompt, scrivi: <action>{\"tool\": \"video_create\", \"args\": {\"prompt\": \"l'idea dell'utente\", \"ratio\": \"9:16\", \"duration\": 6}}</action>. Lo Studio video AI del settore YouTube e gratuito: Ollama scrive storia, personaggi e battute, Pollinations genera gli sfondi, Edge TTS da la voce ai personaggi, ULTRON anima in 3D personaggi fatti come li descrive l'utente (persone, cartoon, robot, animali, alieni... se non dice nulla: cartoon) che parlano e si muovono, ffmpeg monta il video. Il video finito va nella cartella shorts/ e poi si carica con yt_upload. Ci vogliono alcuni minuti: dillo all'utente e non dire che e pronto finche non lo e. La voce dell'utente usa Edge TTS (gratis), selezionabile in Voce.\n- Puoi anche lavorare tu direttamente sul browser del capo (open_url di https://studio.youtube.com, poi read_screen, click, type_text, press_keys) quando serve.\n- Le palette colori sono nelle sezioni laterali (#sec-palette-left e #sec-palette-right): equivalgono a gui_theme {\"color\": \"...\"}; anche la palette \"Reimposta\" riporta tutto al tema predefinito.`;
  if (s.guest) text += `\n\nPROFILO AMICO: stai parlando con ${s.profile}, un ospite che usa ULTRON sul computer del proprietario. Ha la SUA memoria, il SUO diario e il SUO aspetto separati da quelli del proprietario. NON può accedere agli account privati del proprietario (Gmail, Calendar, YouTube, Email, telefono), alla shell di sistema, ai server MCP o al prompt/file riservati di ULTRON. Se te lo chiede, spiega con gentilezza che sono riservati al proprietario.`;
  const activePersona = s.guest ? (s.state?.gui?.persona || 'default') : (PREFS.persona || 'default');
  const personaBlk = personas.personaPrompt(activePersona);
  if (personaBlk) text += `\n\n${personaBlk}`;
  const skillBlock = skills.promptFor(s.relevantSkills);
  if (skillBlock) text += `\n\n${skillBlock}`;
  if (!s.guest) {
    const googleBlock = google.promptFor();
    if (googleBlock) text += `\n\n${googleBlock}`;
    const mcpBlock = mcp.promptFor();
    if (mcpBlock) text += `\n\n${mcpBlock}`;
    const plugBlock = plugins.promptFor();
    if (plugBlock) text += `\n\n${plugBlock}`;
  }
  return IS_WIN ? forWindows(text) : text;
}

// The prompt is written for macOS. On Windows the tools behave the same, but the shell is
// PowerShell, there's no AppleScript, and shortcuts use ctrl (cmd+... is translated anyway).
function forWindows(text) {
  return text
    .replace(/- open_app \{"name": "Safari"\} — open any macOS app \(e\.g\. "Visual Studio Code", "Spotify", "Terminal", "Finder"\)\./,
      '- open_app {"name": "Notepad"} — open any Windows app by its Start menu name (e.g. "Visual Studio Code", "Spotify", "Terminal", "File Explorer", "Settings").')
    .replace('"browser": "optional: Safari, Google Chrome…"', '"browser": "optional: Microsoft Edge, Google Chrome, Firefox…"')
    .replace('find files and folders on the Mac (Spotlight).', 'find files and folders in the user\'s home folder.')
    .replace('open a file or folder (Finder for folders).', 'open a file or folder (File Explorer for folders).')
    .replace('- run_command {"command": "zsh command"} — run a shell command on the Mac.', '- run_command {"command": "PowerShell command"} — run a PowerShell command on the PC (Windows PowerShell 5.1).')
    .replace('system_control {"action": "turn wifi off | bluetooth on | sleep the display | empty the trash | do not disturb on"}', 'system_control {"action": "turn wifi off | bluetooth on | sleep the display | sleep the computer | empty the recycle bin"}')
    .replace('use run_command (shell) or run_applescript — together they can do literally anything on the system.', 'use run_command (PowerShell): it can do literally anything on the system.')
    .replace(/- wake_screen \{\} — .*\n/, '- wake_screen {} — wake the display. Windows only lets the user sign in themselves, so if it is locked, say so.\n')
    .replace(/- run_applescript \{"script": "\.\.\."\} — .*\n/, '')
    .replace('"cmd+t", "app": "optional"} — keyboard shortcuts, e.g. "cmd+space", "return", "cmd+shift+n".', '"ctrl+t", "app": "optional"} — keyboard shortcuts, e.g. "win", "return", "ctrl+shift+n", "alt+f4", "alt+tab".')
    .replace('Never press cmd+p (that\'s Print).', 'Never press ctrl+p (that\'s Print).')
    .replace(/- Useful shortcuts: .*\n/, '- Useful shortcuts: ctrl+t new tab, ctrl+l address bar, ctrl+f find on page, ctrl+w close tab, ctrl+n new window, win opens Start (then type to search), alt+tab switches windows, escape closes dialogs.\n')
    .replace('never run_command, AppleScript or mouse clicks', 'never run_command or mouse clicks')
    .replace(/the Mac's volume/g, "the PC's volume")
    .replace(/\bthis Mac\b/g, 'this PC').replace(/\bthe Mac\b/g, 'the PC').replace(/\bThe Mac\b/g, 'The PC').replace(/\bMac\b/g, 'PC');
}

// One conversation per profile: the owner's is shared between the PC and the owner's phone;
// every friend profile has its own conversation, journal and memory.
// What's picked in the Mac UI (voice, pitch, speed, models) is what the iPhone app uses too,
// since it has no settings of its own for them.
const PREFS_FILE = path.join(MEM_DIR, 'prefs.json');
let PREFS = {};
try { PREFS = JSON.parse(fs.readFileSync(PREFS_FILE, 'utf8')); } catch {}
function applyPrefs(s) {
  const pv = isSysVoice(PREFS.voice) && edge.available() ? EDGE_DEFAULT : PREFS.voice;
  if (VOICES.some(v => v.id === pv)) s.voice = pv;
  if (Number.isFinite(PREFS.pitch)) s.pitch = PREFS.pitch;
  if (Number.isFinite(PREFS.speed)) s.speed = PREFS.speed;
  if (PREFS.model) s.model = PREFS.model;
  if (typeof PREFS.coderModel === 'string') s.coderModel = PREFS.coderModel;
  if (['it', 'en', 'es'].includes(PREFS.lang)) s.lang = PREFS.lang;
  s.readOnly = !!PREFS.readOnly;
}

// Long-term memory, per profile
// Every exchange is kept in memory/conversation.jsonl (owner) or memory/profiles/<id>/conversation.jsonl.
// The journal summarizes each conversation once it goes quiet, and every new message pulls in the most
// relevant bits of older conversations (keyword search, BM25).
const STOP = new Set(('the and you for that this with have are was but not what your can just like from about they there would will been them then than '
  + 'when were also into some our out its more only very want know get got how who why where which here him his her she let lets yeah okay sure did does '
  + 'done going gonna its it\'s i\'m don\'t that\'s one all any now way well make made say said tell told right think thing things really much').split(' '));
const terms = t => (String(t).toLowerCase().match(/[\p{L}\p{N}']{3,}/gu) || []).filter(w => !STOP.has(w));
function indexLogEntry(st, e) {
  e.terms = terms(e.text);
  st.totalTerms += e.terms.length;
  for (const w of new Set(e.terms)) st.df.set(w, (st.df.get(w) || 0) + 1);
}

// Action tags become a short note, so the log says what was done without the raw JSON.
const forLog = c => c.replace(/ thinking[\s\S]*?<\/think>/g, '').replace(/<action>([\s\S]*?)<\/action>/g, (_, a) => {
  try { const j = JSON.parse(a); return ` [did ${j.tool}${j.args ? ' ' + JSON.stringify(j.args).slice(0, 120) : ''}]`; } catch { return ' [did an action]'; }
}).trim();

function recordLog(st, m) {
  const text = forLog(m.content);
  if (!text || text === '…') return;
  const e = { t: m.t, role: m.role, text };
  fs.appendFile(st.logFile, JSON.stringify(e) + '\n', () => {});
  st.db?.addMessage(e);
  indexLogEntry(st, e);
  st.log.push(e);
  scheduleJournal(st);
}

const when = t => new Date(t).toLocaleString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
const logLine = e => `[${when(e.t)}] ${e.role === 'user' ? 'Them' : 'You'}: ${e.text.replace(/\s+/g, ' ').slice(0, 300)}`;

function search(query, pool, limit, st) {
  const q = [...new Set(terms(query))];
  if (!q.length || !pool.length) return [];
  const N = st.log.length, avg = st.totalTerms / Math.max(1, N);
  const scored = [];
  for (const e of pool) {
    let score = 0;
    for (const w of q) {
      let tf = 0;
      for (const x of e.terms) if (x === w) tf++;
      if (!tf) continue;
      const df = st.df.get(w) || 1;
      score += Math.log(1 + (N - df + 0.5) / (df + 0.5)) * (tf * 2.2) / (tf + 1.2 * (0.25 + 0.75 * e.terms.length / avg));
    }
    if (score > 0) scored.push([score, e]);
  }
  return scored.sort((a, b) => b[0] - a[0]).slice(0, limit);
}

// Older exchanges that match what was just said, with the reply next to each hit.
// Ricerca per parole chiave nel diario delle conversazioni e nei fatti memorizzati.
function searchJournal(st, query, limit = 3) {
  const q = terms(query);
  if (!q.length) return [];
  const score = j => q.reduce((n, w) => n + (String(j.summary).toLowerCase().includes(w) ? 1 : 0), 0);
  return st.journal.map(j => ({ j, s: score(j) })).filter(x => x.s > 0).sort((a, b) => b.s - a.s).slice(0, limit).map(x => x.j);
}
async function recallFor(query, st) {
  const recentFrom = st.convo.slice(-24)[0]?.t ?? Infinity;   // those are in context already
  const pool = st.log.filter(e => e.t < recentFrom);
  // #37: Fusione ibrida Reciprocal Rank Fusion (RRF) tra BM25, SQLite FTS5, Embeddings Ollama e KB locale.
  const bm25List = [];
  for (const [score, e] of search(query, pool, 4, st)) {
    if (score < 1) continue;
    const txt = logLine(e);
    bm25List.push({ key: txt, text: txt });
  }
  const ftsList = st.db?.enabled
    ? st.db.searchMessages(query, { beforeT: recentFrom, limit: 4 }).map(row => { const txt = logLine(row); return { key: txt, text: txt }; })
    : [];
  const semList = [];
  if (st.semantic) {
    try {
      for (const h of await st.semantic.search(query, { limit: 4, minScore: 0.48 })) {
        const txt = h.kind === 'fact' ? `Ricordo: ${h.text}` : `Dal diario (${when(h.t)}): ${h.text.slice(0, 300)}`;
        semList.push({ key: txt, text: txt });
      }
    } catch {}
  }
  const kbList = kb.searchKb(MEM_DIR, query, 3).map(h => {
    const txt = `Documento (${h.name}): ${h.text.slice(0, 260)}`;
    return { key: txt, text: txt };
  });

  const merged = rrfMerge([bm25List, ftsList, semList, kbList], { limit: 8 }).map(x => x.text);
  const lines = new Set(merged);
  for (const f of searchFacts(st.mem.facts, query)) lines.add(`Ricordo: ${f.text}`);
  for (const j of searchJournal(st, query)) lines.add(`Dal diario (${when(j.from)}): ${j.summary.replace(/\s+/g, ' ').slice(0, 300)}`);
  return [...lines];
}

function pastText(s) {
  const st = s.state || profileState('');
  const journal = st.journal.slice(-8).map(j => `- ${when(j.from)}: ${j.summary.replace(/\s+/g, ' ')}`).join('\n');
  const recalled = s.recall || [];
  if (!journal && !recalled.length) return '';
  return `\nYou remember your past conversations with them, across every device and restart. Bring them up naturally when relevant, and never claim you can't remember earlier chats; use recall to look further back.${
    journal ? `\nJournal of recent conversations:\n${journal}` : ''}${
    recalled.length ? `\nFrom older conversations, possibly relevant to what they just said:\n${recalled.join('\n')}` : ''}\n`;
}

// When a conversation goes quiet, the model writes itself a short journal entry about it.
function scheduleJournal(st) {
  clearTimeout(st.journalTimer);
  st.journalTimer = setTimeout(() => { writeJournal(st).catch(() => {}); }, 15 * 60e3);
  st.journalTimer.unref?.();
}
async function writeJournal(st) {
  if (st.journalBusy) return;
  st.journalBusy = true;
  try {
    const fresh = st.log.filter(e => e.t > (st.journal.at(-1)?.to ?? 0));
    for (let i = 0; i < fresh.length; i += 120) {
      const chunk = fresh.slice(i, i + 120);
      if (chunk.length < 4) break;
      const transcript = chunk.map(e => `${e.role === 'user' ? 'User' : 'Assistant'}: ${e.text.slice(0, 400)}`).join('\n');
      try {
        const r = await chatOnce(PREFS.model || CONFIG.model, [{ role: 'user', content: `Write a journal entry for the assistant's long-term memory about this conversation. 2 to 5 plain sentences: what was talked about, decided, built or done, and anything to follow up on. Facts only, no commentary, no markdown. Write the entry in Italian.\n\n${transcript}` }],
          { options: { temperature: 0.3 } });
        const summary = r.ok ? r.text : '';
        if (!summary) return;
        const entry = { t: Date.now(), from: chunk[0].t, to: chunk.at(-1).t, summary };
        st.journal.push(entry);
        fs.appendFile(st.journalFile, JSON.stringify(entry) + '\n', () => {});
        st.db?.addJournal(entry);
        st.semantic?.upsert(`journal:${entry.t}`, 'journal', summary, entry.from).catch(() => {});
        console.log(`  ✎ journal: ${summary.slice(0, 120)}`);
      } catch { return; }
    }
  } finally { st.journalBusy = false; }
}
const OWNER_STATE = profileState('');
if (OWNER_STATE.log.length && OWNER_STATE.log.at(-1).t > (OWNER_STATE.journal.at(-1)?.to ?? 0)) scheduleJournal(OWNER_STATE);
// Recupero periodico: se una conversazione e rimasta senza riassunto, lo scrive senza aspettare un nuovo messaggio.
setInterval(() => {
  for (const st of STATES.values()) {
    if (st.log.length && st.log.at(-1).t > (st.journal.at(-1)?.to ?? 0)) writeJournal(st).catch(() => {});
  }
}, 60 * 60e3).unref();

function dayRange(date) {
  const d = String(date || '').toLowerCase().trim();
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  let m;
  if (d === 'today') {}
  else if (d === 'yesterday') start.setDate(start.getDate() - 1);
  else if ((m = d.match(/^(\d+)\s+days?\s+ago$/))) start.setDate(start.getDate() - Number(m[1]));
  else if (/^\d{4}-\d{2}-\d{2}$/.test(d)) { const [y, mo, da] = d.split('-').map(Number); start.setFullYear(y, mo - 1, da); }
  else return null;
  return [start.getTime(), start.getTime() + 86400e3];
}

class Session {
  constructor(ws, req) {
    this.ws = ws;
    this.remote = !isLocal(req);
    this.device = this.remote ? deviceFor(req) : null;
    this.guest = this.remote && isGuestDevice(this.device);
    this.profile = this.guest ? (this.device.profile || 'Amico') : null;
    this.model = CONFIG.model;
    this.coderModel = CONFIG.coderModel;
    this.voice = defaultVoice();
    this.pitch = Number(process.env.ULTRON_PITCH) || 1;
    this.speed = Number(process.env.ULTRON_SPEED) || 1;
    this.title = CONFIG.title;
    this.tts = true;
    this.lang = ['it', 'en', 'es'].includes(PREFS.lang) ? PREFS.lang : 'it';
    this.autoApprove = CONFIG.autoApprove;
    this.readOnly = !!PREFS.readOnly;
    this.pid = this.guest && this.device ? String(this.device.id) : '';
    this.state = profileState(this.pid);
    this.history = this.state.convo;
    this.turn = 0;
    this.abort = null;
    this.turnActive = false;
    this.pending = new Map();
    this.reqId = 0;
    this.ttsChain = Promise.resolve();
  }
  send(obj) { if (this.ws.readyState === 1) this.ws.send(JSON.stringify(obj)); }
  request(obj, timeout) {
    const id = ++this.reqId;
    return new Promise(resolve => {
      const t = setTimeout(() => { this.pending.delete(id); resolve(null); }, timeout);
      this.pending.set(id, v => { clearTimeout(t); resolve(v); });
      this.send({ ...obj, id });
    });
  }
  reply(id, value) {
    const f = this.pending.get(id);
    if (f) { this.pending.delete(id); f(value); }
  }
  cancel() {
    this.abort?.abort();
    this.abort = null;
    for (const f of this.pending.values()) f(null);
    this.pending.clear();
  }
  newTurn() {
    this.cancel();
    this.turnActive = false;
    this.turn++;
    this.send({ type: 'turn', turn: this.turn });
    return this.turn;
  }
}

// The few words said out loud before a mid-task action: the first sentence, if it's short.
function spokenStatus(text) {
  const t = String(text || '').replace(/<think>[\s\S]*?(<\/think>|$)/g, '').trim();
  const first = (t.match(/^[^.!?\n]+[.!?]?/) || [''])[0].trim();
  return first && first.split(/\s+/).length <= 7 ? first : '';
}

// "Elimina tutte le email tranne quelle di X e quelle delle ultime 2 settimane":
// il modello locale spesso risponde solo con scuse e non chiama mai gmail_trash.
// Una richiesta di eliminazione chiara va quindi diritta al tool, che chiede la conferma.
const KEEP_WORDS = /^(quell[ae]|quelle|quelli|le|la|il|gli|di|delle|degli|della|email|mail|posta|e|ed|ultime?|ultimi?|settimane?|giorni?|mesi?|mese|non|eliminare|tutte?|tutto|anche|per|favore|ora|adesso)$/i;
function parseTrashIntent(text) {
  const t = String(text || '').toLowerCase();
  if (!/\b(email|e-mail|mail|posta)\b/.test(t)) return null;
  if (!/\b(elimin\w*|cancell\w*|svuot\w*|butt\w*|cestin\w*|rimuov\w*)/.test(t)) return null;
  if (/\b(non|senza)\s+(\w+\s+){0,3}?(elimin\w*|cancell\w*|svuot\w*|rimuov\w*|butt\w*)/.test(t)) return null;
  // Periodo da tenere: "ultime 2 settimane", "ultimi 10 giorni", "ultimo mese".
  const words = { una: 1, un: 1, due: 2, tre: 3, quattro: 4, cinque: 5 };
  let days = 0;
  const w = t.match(/(\d+|una?|due|tre|quattro|cinque)\s+settiman/);
  if (w) days = (Number(w[1]) || words[w[1]] || 2) * 7;
  else if (/ultim[oi]\s+mese/.test(t)) days = 30;
  else {
    const d = t.match(/(\d+|una?|due|tre|quattro|cinque)\s+giorn/);
    if (d) days = Number(d[1]) || words[d[1]] || 0;
  }
  // Mittenti da non toccare: "tranne quella di mario rossi, e quelle delle ultime 2 settimane".
  const exclude = [];
  const re = /(?:tranne|eccetto|esclus[oaie]|ad eccezione di|a parte)\s+(?:quell[ae]\s+di\s+|quelle\s+di\s+|quella\s+di\s+|le\s+(?:email|mail)\s+di\s+|di\s+)?([\p{L}][\p{L}' .-]{2,60})/gu;
  for (const m of t.matchAll(re)) {
    const name = m[1]
      .split(/\s+e\s+|,/)[0]
      .replace(/\s+(delle|degli|della|ultim[ei]|settiman\w*|giorn\w*|mes\w*)\b.*$/u, '')
      .trim();
    const words2 = name.split(/\s+/).filter(x => x && !KEEP_WORDS.test(x));
    if (words2.length >= 2) exclude.push(words2.slice(0, 4).join(' '));
  }
  const from = t.match(/\bfrom:([\p{L}' .-]{2,60})/u);
  if (from) exclude.push(from[1].trim());
  return { older_than_days: days || undefined, exclude_from: exclude.length ? exclude : undefined, max: 10000 };
}

// Small local models sometimes answer with a promise ("Sto controllando...") and no action tag.
// That leaves the user with no result. Detect it so runTurn can nudge the model once more.
const ACTION_WORD_RE = /\b(controll\w*|elimin\w*|rimuov\w*|cancell\w*|apr\w*|cerc\w*|legg\w*|guard\w*|esamin\w*|proced\w*|inizi\w*|spost\w*|mand\w*|invi\w*|salv\w*|scriv\w*|cre\w*|impost\w*|avvi\w*|chiud\w*|riprodu\w*|scaric\w*|prepar\w*|organizz\w*|pianific\w*|verific\w*|riprov\w*)\b/i;
function looksLikePromise(text) {
  const t = String(text || '').replace(/<think[\s\S]*?(<\/think>|$)/g, '').trim();
  if (!t || t.length > 220 || /\?\s*$/.test(t)) return false;
  if (/cosa facciamo oggi\?/i.test(t)) return true;
  if (/\b(controllat|eliminat|lett[oaie]|fatt[oaie]|trovat|spostat|inviat|salvat|apert|creat|avviat|riprovat|guardat|esaminat|scaricat|preparat|verificat|rimoss|cancellat)[oaie]\b/i.test(t)) return false;
  return ACTION_WORD_RE.test(t);
}

async function runTurn(s, userText, { interrupted = false } = {}) {
  // Limite giornaliero per i profili amico (ULTRON_GUEST_LIMIT, 0 = nessun limite).
  if (s.guest && s.device?.id) {
    const lim = guestDailyLimit();
    if (lim > 0 && !guestQuota(MEM_DIR, s.device.id, lim).ok) {
      const turn = s.newTurn();
      s.send({ type: 'token', text: `Hai raggiunto il limite di ${lim} richieste al giorno per il profilo amico. Riprova domani.`, turn });
      s.send({ type: 'busy', busy: false, turn });
      return;
    }
  }
  const turnT0 = Date.now();
  const turn = s.newTurn();
  const ac = new AbortController();
  s.abort = ac;
  s.turnActive = true;
  s.send({ type: 'busy', busy: true, turn });
  s.recall = await recallFor(userText, s.state);
  // Tell the model it got cut off, so it drops the old thread instead of finishing its speech.
  s.history.push({ role: 'user', content: interrupted ? `(I talked over you and cut you off.) ${userText}` : userText });
  console.log(`\n  ◂ ${userText}`);
  // Solo le skill pertinenti a questa richiesta entrano nel prompt.
  s.relevantSkills = skills.select(userText);

  let lastSig = '', repeats = 0, actionCount = 0, screenshot = null, nudges = 0;
  let lastShot = null, screenActs = 0, checked = false;
  let turnSteps = 0, turnFirstTokenMs = null, turnTps = null, turnToolMs = 0, turnErr = null;
  const typed = new Set();
  try {
    for (let step = 0; step < 15; step++) {
      turnSteps = step + 1;
      const actions = [];
      // Only the first reply speaks as it streams. Later steps are held: before another action
      // only a short status gets said ("Following her."), then the final answer.
      const speech = new Speech(s, turn, step > 0);
      const stats = {};
      // Once an action is emitted, anything else the model writes is a guess at the result
      // (small models love to hallucinate "[TOOL RESULTS]"). Drop it and stop generating.
      let kept = '', afterAction = false, hallucinating = false, looped = false;
      // A small model can fall into "buongiorno buongiorno buongiorno…". When the same tail of
      // text shows up three times, generation is cut instead of letting it speak in circles.
      const stuck = t => {
        const s = String(t).replace(/\s+/g, ' ').trim().toLowerCase();
        if (s.length < 120) return false;
        const tail = s.slice(-60);
        let n = 0, i = 0;
        while ((i = s.indexOf(tail, i)) >= 0) { n++; i += tail.length; }
        return n >= 3;
      };
      const parser = new StreamParser(
        text => {
          if (afterAction) { if (text.trim()) hallucinating = true; return; }
          kept += text;
          speech.add(text);
          s.send({ type: 'token', text, turn });
        },
        (kind, body) => {
          if (kind !== 'action' && kind !== 'code') return;
          if (process.env.ULTRON_DUMP_PROMPT) console.log('  [block]', kind, body.slice(0, 400));
          const a = parseAction(body);
          if (!a) return;
          actions.push(a);
          kept += `\n<action>${JSON.stringify(a)}</action>`;
          afterAction = true;
        },
      );
      s.send({ type: 'state', state: 'thinking', turn });
      // Only the latest tool result keeps its full screen snapshot; older ones are compacted.
      // Consecutive identical assistant lines are dropped: the model copied them back otherwise.
      const flat = t => String(t || '').replace(/\s+/g, ' ').trim().toLowerCase();
      const recent = s.history.slice(-24)
        .map((m, i, all) => ({ role: m.role, content: m.compact && i < all.length - 1 ? m.compact : m.content }))
        .filter((m, i, all) => !(i && m.role === 'assistant' && all[i - 1].role === 'assistant' && flat(m.content) === flat(all[i - 1].content)));
      // The screen right after the last action: the model looks at it before choosing the next one.
      if (screenshot && recent.length && await hasVision(s.model)) recent[recent.length - 1].images = [screenshot];
      screenshot = null;
      const messages = [{ role: 'system', content: systemPrompt(s) }, ...recent];
      if (process.env.ULTRON_DUMP_PROMPT) { try { fs.writeFileSync(path.join(ROOT, 'memory', 'prompt_dump.json'), JSON.stringify(messages, null, 2)); } catch {} }
      const routed = pickSmartModel(userText, { defaultModel: s.model, coderModel: s.coderModel, enabled: !!PREFS.smartRouting });
      const activeModel = routed.model || s.model;
      const nativeTools = selectToolDefs({ guest: !!s.guest, googleConnected: google.status().connected, hasMcp: mcp.listTools().length > 0 });
      for await (const chunk of chat(activeModel, messages, { signal: ac.signal, stats, tools: nativeTools, options: { stop: ['[TOOL RESULTS]'] } })) {
        if (process.env.ULTRON_RAW) process.stdout.write(`[chunk]${chunk.replace(/\n/g, '\\n')}\n`);
        parser.push(chunk);
        if (hallucinating) break;
        if (stuck(kept)) { looped = true; break; }
      }
      if (!hallucinating && !looped) parser.end();
      if (turn !== s.turn) return;
      if (turnFirstTokenMs == null && stats.firstTokenMs != null) turnFirstTokenMs = stats.firstTokenMs;
      if (stats.tokensPerSec != null) turnTps = stats.tokensPerSec;
      s.send({ type: 'stats', ...stats, model: stats.fallback || s.model });
      if (looped) {
        speech.buf = '';
        s.history.push({ role: 'assistant', content: '(la mia risposta si era bloccata ripetendo le stesse parole)' });
        const line = 'Scusa, mi sono bloccata a ripetere le stesse parole. Ridimmi cosa devo fare.';
        s.send({ type: 'token', text: `\n${line}`, turn });
        speak(s, turn, line);
        break;
      }
      // About to say it's done after working the screen: first make her check the screenshot
      // against every part of the request. Catches "sent" when it wasn't, or a forgotten follow.
      if (!actions.length && screenActs && !checked) {
        checked = true;
        speech.buf = '';
        s.history.push({
          role: 'user',
          compact: '[TOOL RESULTS]\n(checked the screen before finishing)',
          content: `[TOOL RESULTS]\nBefore you tell me it's done, check the attached screenshot (the screen right now). My request was: "${userText}". Go through each part of it: does the screen actually show it happened (e.g. the button now says Following, the message bubble is in the chat, the right person's chat is open)? If any part is missing or went to the wrong place, do it now: write a 2-5 word status and the next action. If everything is really done, reply with ONE short sentence saying so.`,
        });
        screenshot = lastShot;
        continue;
      }
      if (actions.length) {
        const status = spokenStatus(speech.buf);
        speech.buf = '';
        if (step > 0 && status) speak(s, turn, status);
      } else speech.release();
      speech.flush();
      s.history.push({ role: 'assistant', content: kept.trim() || '…' });
      if (!actions.length) {
        if (nudges < 2 && step < 5 && looksLikePromise(kept)) {
          nudges++;
          speech.buf = '';
          s.history.push({
            role: 'user',
            compact: '[nudge]',
            content: actionCount
              ? `Guarda l ultimo [TOOL RESULTS]: la richiesta "${userText}" non è ancora finita oppure devi riportarne il risultato. Se serve ancora un tool scrivi ORA il tag <action>{"tool": "...", "args": {...}}</action>; se è finita rispondi all utente in una frase breve con i fatti e i numeri del risultato. Non scrivere solo "Sto ..." senza azione.`
              : `NON hai eseguito nessuna azione: hai scritto solo testo. La richiesta dell utente è: "${userText}". Se serve un tool (gmail_list per elencare/leggere email, gmail_trash per eliminarle, gmail_send, calendar_*, open_app, skill), scrivi ORA il tag <action>{"tool": "...", "args": {...}}</action> su una riga nuova. Se non serve alcun tool, rispondi direttamente all utente.`,
          });
          continue;
        }
        break;
      }

      s.send({ type: 'token', text: ' ', turn });
      const results = [];
      let touched = false;
      for (const a of actions) {
        if (turn !== s.turn) return;
        // One tap at a time: after any screen action, the rest waits until she's seen the result.
        if (touched) {
          results.push({ tool: a.tool, ok: false, skipped: true, error: 'Not run yet: check the screen after every action first. Look at screen_now and the screenshot, then send this (or a better) next action.' });
          continue;
        }
        // Loop guard: small models sometimes repeat the same step forever.
        const sig = a.tool + JSON.stringify(a.args || {});
        repeats = sig === lastSig ? repeats + 1 : 0;
        lastSig = sig;
        if (repeats >= 2 || ++actionCount > 30) {
          results.push({ tool: a.tool, ok: false, error: 'Stopped: you keep repeating this action. Look at screen_now, try a different approach (scroll tool, click_element, a direct URL), or tell me what is blocking you.' });
          continue;
        }
        // Typing the same text twice in one task is the classic double-send.
        const text = a.tool === 'type_text' && String(a.args?.text || '').trim();
        if (text && typed.has(text)) {
          results.push({ tool: a.tool, ok: false, error: 'Not typed: you already typed exactly this text in this task. Look at the screenshot: it is probably already in the box or already sent. If it is in the box, send it (press return or click the send mark); never type it twice.' });
          continue;
        }
        const tTool0 = Date.now();
        const r = await runTool(s, a, ac.signal);
        turnToolMs += Date.now() - tTool0;
        if (text && r.ok) typed.add(text);
        if (r.screenshot) { screenshot = lastShot = r.screenshot; delete r.screenshot; }
        if (OBSERVE_AFTER.has(a.tool)) { touched = true; screenActs++; }
        results.push({ tool: a.tool, ...r });
      }
      if (turn !== s.turn) return;
      // Self-Healing Tool (#24): se un tool fallisce (es. percorso/argomento errato) fornisce un hint
      // strutturato per correggere automaticamente i parametri una volta prima di arrendersi.
      const failedTools = results.filter(r => !r.ok && !r.skipped && !r.denied && r.error);
      const healHint = failedTools.length
        ? `\n[SELF-HEAL] Uno o piu' tool hanno fallito (${failedTools.map(f => `${f.tool}: ${String(f.error).slice(0, 120)}`).join('; ')}). Analizza l'errore, correggi i parametri/percorso/sintassi e riprova UNA sola volta con argomenti corretti, oppure scegli un tool alternativo.`
        : '';
      s.history.push({
        role: 'user',
        compact: `[TOOL RESULTS]\n${JSON.stringify(results.map(({ screen_now, ...r }) => r))}`,
        content: `[TOOL RESULTS]\n${JSON.stringify(results, null, 1)}\n${screenshot ? 'The attached image is the screen right now, after that action, with a numbered box on everything clickable. Check it: did the action do what you meant? Is the right page, chat, popup or field showing? Only then pick the next action.\n' : ''}${healHint}\nIf my request isn't fully done yet, continue with the next action now. When it is done, tell me the outcome in ONE short spoken sentence with the actual facts and numbers (I can't see the output). While still working, write only a 2-5 word status of what you're doing now, in Italian ("Apro il suo profilo.", "La seguo.", "Scrivo il messaggio."), then the action. Never repeat an action that already succeeded.`,
      });
    }
  } catch (e) {
    if (ac.signal.aborted || turn !== s.turn) return;
    turnErr = e.message || String(e);
    logError('turn', e);
    s.send({ type: 'error', message: e.message });
    speak(s, turn, `Scusa. Ho problemi a raggiungere il mio nucleo linguistico.`);
  } finally {
    const elapsed = Date.now() - turnT0;
    metrics.recordTurn({
      model: s.model, totalMs: elapsed, firstTokenMs: turnFirstTokenMs, toolMs: turnToolMs,
      tokensPerSec: turnTps, steps: turnSteps, actions: actionCount, guest: !!s.guest, error: turnErr,
    });
    writeLog('INFO', 'turno', `${elapsed} ms · ${s.model} · ${String(userText).slice(0, 80)}`);
    if (turn === s.turn) { s.turnActive = false; s.send({ type: 'busy', busy: false, turn }); }
  }
}

// Voice dictation
// Types the user's exact words into the focused field (no AI involved) and reads them back.
// Sending only happens when the user says "send it".
async function dictate(s, text) {
  const turn = s.newTurn();
  if (!text.trim()) return;
  const r = await runTool(s, { tool: 'type_text', args: { text } }, null, false);
  // Remember where the text went, so "send it" / "delete that" hit the same app.
  const where = r.ok && (r.message || '').match(/^Typed \d+ characters into (.+?) — /);
  if (where) s.dictationApp = where[1];
  if (turn !== s.turn) return;
  const reply = r.ok ? `Digitato: ${text}${/[.!?]$/.test(text.trim()) ? '' : '.'} Dì "invia" quando vuoi.` : `Non ho potuto scriverlo. ${r.error}`;
  s.send({ type: 'token', text: reply, turn });
  speak(s, turn, reply);
}

async function dictateKey(s, key) {
  const turn = s.newTurn();
  const app = s.dictationApp;
  if (!app) {
    const reply = `Prima dimmi cosa dettare: dì "dettami" seguito dal tuo messaggio.`;
    s.send({ type: 'token', text: reply, turn });
    return speak(s, turn, reply);
  }
  const press = keys => runTool(s, { tool: 'press_keys', args: { keys, app } }, null, false);
  const r = key === 'clear'
    ? await press('cmd+a').then(a => (a.ok ? press('delete') : a))
    : await press(key);
  if (turn !== s.turn) return;
  const done = { return: 'Inviato.', 'shift+return': 'A capo.', clear: 'Cancellato.', 'option+delete': "Cancellata l'ultima parola." }[key] || 'Fatto.';
  const reply = r.ok ? done : `Non ha funzionato. ${r.error}`;
  s.send({ type: 'token', text: reply, turn });
  speak(s, turn, reply);
}

// Timers (server-wide, so they survive a page reload)
const timers = [];
let timerSeq = 0;

function formatDuration(ms) {
  const t = Math.round(ms / 1000), h = Math.floor(t / 3600), m = Math.floor((t % 3600) / 60), sec = t % 60;
  return [h && `${h} or${h > 1 ? 'e' : 'a'}`, m && `${m} minut${m > 1 ? 'i' : 'o'}`, sec && `${sec} second${sec > 1 ? 'i' : 'o'}`]
    .filter(Boolean).join(' ') || '0 secondi';
}

function broadcastTimers() {
  const list = timers.map(({ id, label, end, ms }) => ({ id, label, end, ms }));
  for (const c of clients) c.send({ type: 'timers', list });
}

function addTimer(ms, label) {
  const t = { id: ++timerSeq, label, ms, end: Date.now() + ms };
  t.handle = setTimeout(() => {
    cancelTimers(x => x === t);
    const text = `Tempo scaduto${label ? ` per ${label}` : ''}. Il timer da ${formatDuration(ms)} è finito.`;
    if (IS_WIN) win.notify('ULTRON', text);
    else run('osascript', ['-e', `display notification "${text.replace(/"/g, "'")}" with title "ULTRON" sound name "Glass"`]);
    for (const c of clients) notice(c, text, 'timer');
  }, ms);
  timers.push(t);
  broadcastTimers();
  return t;
}

function cancelTimers(match) {
  let n = 0;
  for (let i = timers.length - 1; i >= 0; i--) {
    if (match(timers[i])) { clearTimeout(timers[i].handle); timers.splice(i, 1); n++; }
  }
  if (n) broadcastTimers();
  return n;
}

// A standalone spoken line that doesn't interrupt whatever ULTRON is doing.
function notice(s, text, kind = '') {
  s.send({ type: 'notice', text, kind });
  speak(s, s.turn, text);
}
// Manda un avviso a tutti i dispositivi collegati (PC e telefono) e parla sul PC se c'e.
function notifyEveryone(text, kind = '', speaker = null) {
  for (const c of clients) { try { c.send({ type: 'notice', text, kind }); } catch {} }
  try { if (speaker) speak(speaker, speaker.turn, text); } catch {}
}

// Toolkit buttons: run one tool directly, no LLM round-trip
const QUICK = new Set(['media', 'brightness', 'dark_mode', 'screenshot', 'lock_screen', 'battery',
  'system_status', 'weather', 'clipboard', 'set_timer', 'set_volume']);
const SILENT = new Set(['media', 'brightness', 'set_volume']);

// Direct on-screen UI commands (tap/scroll/shortcut), run immediately, no LLM, no new tabs.
const DIRECT_TOOLS = new Set(['click_element', 'click', 'scroll', 'press_keys', 'move_mouse', 'drag', 'type_text', 'remember', 'forget', 'undo_last', 'cancel_reminder', 'cancel_timer', 'set_reminder', 'schedule_task', 'add_watcher', 'morning_briefing', 'window', 'gui_reset', 'skill', 'disk_report', 'weekly_report', 'youtube_summary']);
const DIRECT_CONFIRM = new Set(['remember', 'forget', 'undo_last', 'cancel_reminder', 'set_reminder', 'schedule_task', 'add_watcher', 'morning_briefing', 'gui_reset', 'skill']);
async function directDo(s, tool, args) {
  if (!DIRECT_TOOLS.has(tool)) return;
  s.newTurn();
  const r = await runTool(s, { tool, args }, null, false);
  if (!r.ok) notice(s, `Non ho potuto farlo. ${r.error || ''}`.trim());
  else if (DIRECT_CONFIRM.has(tool) || ['disk_report', 'weekly_report', 'youtube_summary'].includes(tool)) notice(s, tool === 'remember' ? `Capito. Me lo ricorderò.` : (r.message || 'Fatto.'));
}

async function quick(s, tool, args) {
  if (!QUICK.has(tool)) return;
  const r = await runTool(s, { tool, args });
  if (r.ok && SILENT.has(tool)) return;
  notice(s, r.ok ? r.message || 'Fatto.' : `Non ha funzionato. ${r.error}`);
}

// Startup lines come from the GREETINGS list in memory/profile.md, so they're in character.
function profileGreetings() {
  const sec = profileText().split(/^GREETINGS\b.*$/m)[1] || '';
  return [...sec.matchAll(/^- "(.+)"\s*$/gm)].map(m => m[1]);
}

// Riassunto del giorno: una volta al giorno, alla prima apertura, ULTRON dice cosa c'è in programma
// (promemoria e compiti di oggi), se ci sono richieste che aspettano il tuo OK e come sta il backup.
const BRIEF_FILE = path.join(MEM_DIR, 'brief.json');
function loadBrief() { try { const j = JSON.parse(fs.readFileSync(BRIEF_FILE, 'utf8')); return j && typeof j === 'object' ? j : {}; } catch { return {}; } }
async function maybeDailyBrief(s) {
  try {
    const day = new Date().toLocaleDateString('sv-SE');
    const all = loadBrief();
    const key = s.pid || 'owner';
    if (all[key] === day) return;
    all[key] = day;
    try { fs.writeFileSync(BRIEF_FILE, JSON.stringify(all, null, 2)); } catch {}
    const withTimeout = (p, ms = 3500) => Promise.race([p, new Promise(r => setTimeout(() => r(null), ms))]);
    const now = Date.now();
    const today = getJobs().filter(j => j.fire && j.fire >= now && j.fire < now + 86400000).sort((a, b) => a.fire - b.fire);
    const reminders = today.filter(j => j.type === 'reminder');
    const tasks = today.filter(j => j.type === 'task');
    const hm = t => new Date(t).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' });
    const parts = [];
    if (reminders.length) {
      const r0 = reminders[0];
      const short = String(r0.text || '').replace(/\s+/g, ' ').slice(0, 60);
      parts.push(`${reminders.length === 1 ? '1 promemoria' : `${reminders.length} promemoria`} oggi (primo alle ${hm(r0.fire)}: ${short})`);
    }
    if (tasks.length) parts.push(`${tasks.length === 1 ? '1 compito programmato' : `${tasks.length} compiti programmati`} oggi`);
    const pending = (company.snapshot().approvals || []).length;
    if (pending) parts.push(`${pending === 1 ? '1 richiesta aspetta' : `${pending} richieste aspettano`} il tuo OK nell'Azienda agenti`);
    const backups = listBackups(MEM_DIR);
    if (!backups.length) parts.push('nessun backup della memoria ancora');
    else if (backups[0] !== day) {
      const age = Math.round((Date.parse(`${day}T00:00:00`) - Date.parse(`${backups[0]}T00:00:00`)) / 86400000);
      if (age > 2) parts.push(`il backup della memoria e fermo da ${age} giorni: controlla memory/backups`);
    }
    // Avviso pioggia per domani, se il meteo risponde in fretta (solo se probabile).
    try {
      const place = await withTimeout(world.currentPlace());
      const w = place ? await withTimeout(world.forecast(place)) : null;
      const tom = w && Array.isArray(w.daily) ? w.daily[1] : null;
      const desc = String(tom?.desc || '');
      const storm = /temporale|rovesci|storm|thunder/i.test(desc);
      const wet = typeof tom?.rain === 'number' ? tom.rain >= 40 : /pioggia|rain|shower/i.test(desc);
      if (place && tom && (storm || wet)) {
        parts.push(`domani a ${place.name} e prevista pioggia (${tom.rain != null ? `${tom.rain}%` : desc}): porta l'ombrello`);
      }
    } catch {}
    const h = new Date().getHours();
    const hi = h < 12 ? 'Buongiorno' : h < 18 ? 'Buon pomeriggio' : 'Buonasera';
    const text = parts.length
      ? `Riassunto di oggi. ${hi}, ${s.title}. ${parts.join('; ')}.`
      : `Riassunto di oggi. ${hi}, ${s.title}. Niente in programma: giornata libera.`;
    notice(s, text, 'brief');
  } catch (e) { logError('riassunto giorno', e); }
}

// Report settimanale automatico: il lunedì alla prima apertura, una volta a settimana per profilo.
const WEEKLY_FILE = path.join(MEM_DIR, 'weekly.json');
function isoWeek(d = new Date()) {
  const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const day = t.getUTCDay() || 7;
  t.setUTCDate(t.getUTCDate() + 4 - day);
  const y = t.getUTCFullYear();
  const w = Math.ceil(((t - Date.UTC(y, 0, 1)) / 86400000 + 1) / 7);
  return `${y}-W${String(w).padStart(2, '0')}`;
}
async function buildWeeklyReport(s, { force = false } = {}) {
  const st = s.state || profileState('');
  const day = new Date();
  const week = isoWeek(day);
  const dir = path.join(path.dirname(st.memFile), 'weekly');
  const file = path.join(dir, `${week}.md`);
  if (!force && fs.existsSync(file)) return { ok: true, skipped: true, path: file, message: `Report settimanale già pronto in ${file}.` };
  const from = day.getTime() - 7 * 86400000, to = day.getTime();
  const log = (st.log || []).filter(e => e.t >= from && e.t <= to);
  const userN = log.filter(e => e.role === 'user').length;
  const aiN = log.length - userN;
  const journal = (st.journal || []).filter(j => (j.to || j.t || 0) >= from).map(j => String(j.summary || '').trim()).filter(Boolean);
  const facts = (st.mem?.facts || []).filter(f => (f.time || 0) >= from).map(f => String(f.text || '').trim()).filter(Boolean);
  const upcoming = getJobs().filter(j => j.fire && j.fire >= to && j.fire < to + 7 * 86400000).sort((a, b) => a.fire - b.fire);
  let comp = { approvals: [] };
  try { comp = company.snapshot() || comp; } catch {}
  const backups = listBackups(MEM_DIR);
  const range = `${new Date(from).toLocaleDateString('it-IT', { day: 'numeric', month: 'short' })} – ${day.toLocaleDateString('it-IT', { day: 'numeric', month: 'short', year: 'numeric' })}`;
  const lines = [`# Report settimanale — ${range}`, '', `- Conversazione: ${log.length} messaggi (${userN} tuoi, ${aiN} di ULTRON)`];
  if (journal.length) {
    lines.push('', '## Diario della settimana');
    for (const j of journal.slice(-8)) lines.push(`- ${j.slice(0, 300)}`);
  }
  if (facts.length) {
    lines.push('', '## Nuovi ricordi');
    for (const f of facts.slice(-15)) lines.push(`- ${f}`);
  }
  lines.push('', '## In programma nei prossimi 7 giorni');
  if (upcoming.length) {
    for (const j of upcoming.slice(0, 10)) lines.push(`- ${new Date(j.fire).toLocaleString('it-IT', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}: ${String(j.text || j.prompt || j.label || j.type).slice(0, 120)}`);
  } else lines.push('- Niente in programma');
  lines.push('', '## Altro');
  lines.push(`- Azienda agenti: ${(comp.approvals || []).length} richieste in attesa di OK`);
  lines.push(`- Backup memoria: ${backups[0] ? `ultimo ${backups[0]}` : 'nessuno'}`);
  const md = lines.join('\n') + '\n';
  try { fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(file, md, 'utf8'); } catch {}
  const summary = `Report settimanale (${range}): ${log.length} messaggi, ${journal.length} voci di diario, ${facts.length} nuovi ricordi, ${upcoming.length} cose in programma. Salvato in ${file}.`;
  return { ok: true, path: file, markdown: md, message: `${summary}\n\n${md}` };
}
async function maybeWeeklyReport(s) {
  try {
    const key = s.pid || 'owner';
    const week = isoWeek();
    let sent = {};
    try { sent = JSON.parse(fs.readFileSync(WEEKLY_FILE, 'utf8')) || {}; } catch {}
    if (sent[key] === week) return;
    const r = await buildWeeklyReport(s);
    if (!r.ok || r.skipped) return;
    sent[key] = week;
    try { fs.writeFileSync(WEEKLY_FILE, JSON.stringify(sent, null, 2)); } catch {}
    notice(s, r.message, 'weekly');
  } catch (e) { logError('report settimanale', e); }
}

function greet(s) {
  const h = new Date().getHours();
  const part = h < 5 ? 'Buonanotte' : h < 12 ? 'Buongiorno' : h < 18 ? 'Buon pomeriggio' : 'Buonasera';
  const turn = s.newTurn();
  const lines = profileGreetings();
  const text = lines.length ? lines[Math.floor(Math.random() * lines.length)]
    : `${part}, ${s.title}. ULTRON qui, tutti i sistemi online. Cosa facciamo oggi?`;
  s.send({ type: 'token', text, turn });
  // The greeting is a screen line, not part of the conversation: keeping it in the history
  // made the model repeat "Buongiorno…" at the start of later replies.
  speak(s, turn, text);
}

// Email requests go straight to the real email tools.
// A small model answered "sto caricando le email" forever without calling anything, so for
// reading and moving email to the trash the tool runs first and ULTRON reports what it returned.
const EMAIL_WORD = /\b(e-?mails?|mail|gmail|posta|casella)\b/i;
const EMAIL_DELETE = /\b(elimina|eliminale|eliminare|cancella|cancellale|cancellare|rimuovi|rimuovere|butta|buttale|svuota|cestino)\b/i;
const EMAIL_READ = /\b(leggi|leggile|leggere|controlla|controllale|controllare|vedi|mostra|mostrami|dimmi|quante|quanti|riassumi|resoconto|sommario|nuove|non lette|arrivate)\b/i;

function emailFilters(text) {
  const args = {};
  const sub = text.match(/(?:oggetto|subject)\s+["“']?([^"”'.]{2,60})/i);
  if (sub) args.subject = sub[1].trim();
  const sender = text.match(/(?:e-?mails?|mail|posta)\s+(?:di|da|dall['’]|del|della|dal)\s+([\w.@+'-]+(?:\s+[\w.@+'-]+)?)/i);
  if (sender) args.from = sender[1].trim();
  const days = text.match(/pi[uù]\s+vecchie?\s+di\s+(\d+)\s+giorn/i) || text.match(/vecchie?\s+di\s+(\d+)\s+giorn/i);
  if (days) args.older_than_days = Number(days[1]);
  const n = text.match(/(\d+)\s+(?:e-?mail|mail)/i);
  if (n) args.limit = Math.max(1, Math.min(100, Number(n[1])));
  if (/\b(tutte|tutto|everything|all)\b/i.test(text)) args.all = true;
  return args;
}

// La bozza che il modello scrive per un invio: oggetto e testo, dentro un JSON.
function parseDraft(raw, fallback) {
  const m = String(raw || '').match(/\{[\s\S]*\}/);
  if (m) {
    try {
      const j = JSON.parse(m[0]);
      const text = String(j.text || j.body || '').trim();
      if (text) return { subject: String(j.subject || '').trim() || 'Messaggio', text };
    } catch {}
  }
  const clean = String(raw || '').replace(/```[a-z]*|```/g, '').trim();
  return { subject: 'Messaggio', text: clean || fallback };
}

/** True when the message was an email request and it has been handled here. */
async function emailIntent(s, text) {
  if (!EMAIL_WORD.test(text)) return false;
  const del = EMAIL_DELETE.test(text);
  const read = EMAIL_READ.test(text);
  const to = (text.match(/[^\s@,;"']+@[^\s@,;"']+\.[a-z]{2,}/i) || [])[0];
  const sends = /\b(manda|mandare|mandala|invia|inviare|invia|spedisci|spedire|scrivi|scrivere|scrivigli|mandagli)\b/i.test(text);
  const isSend = sends && !del && !!to;
  if (!del && !read && !isSend) return false;
  // "rispondi / componi" are not operations this handles.
  if (/\b(rispondi|rispondere|componi|prepara)\b/i.test(text)) return false;

  const turn = s.newTurn();
  s.send({ type: 'busy', busy: true, turn });
  s.history.push({ role: 'user', content: text });
  const say = line => { notice(s, line, 'email'); s.history.push({ role: 'assistant', content: line }); };
  try {
    if (isSend) {
      // Il testo lo scrive il modello; l'invio parte solo dopo il tuo OK nella finestra.
      if (!mail.config()) { say(`Non posso inviarla: ${mail.NOT_CONFIGURED.error}`); return true; }
      s.send({ type: 'state', state: 'thinking', turn });
      const draft = await chatOnce(s.model, [
        { role: 'system', content: 'Scrivi una email in italiano, breve e chiara, come la scriverebbe l\'utente. Rispondi SOLO con un oggetto JSON valido: {"subject": "...", "text": "..."}' },
        { role: 'user', content: `Email per ${to}. Cosa deve dire: ${text}` },
      ], { options: { temperature: 0.4, num_predict: 400 } });
      if (turn !== s.turn) return true;
      const d = parseDraft(draft.ok ? draft.text : '', text);
      const r = await runTool(s, { tool: 'email_send', args: { to, subject: d.subject, text: d.text } });
      say(r.ok ? (r.message || 'Email inviata.') : `Non ho potuto inviarla: ${r.error}`);
      return true;
    }
    if (del) {
      const args = emailFilters(text);
      if (!args.from && !args.subject && !args.older_than_days && !args.all) {
        say('Quali email devo spostare nel cestino? Dimmi il mittente, l’oggetto, o "tutte".');
        return true;
      }
      const r = await runTool(s, { tool: 'email_delete', args });
      say(r.ok ? (r.message || 'Fatto.') : `Non ho potuto: ${r.error}`);
      return true;
    }
    const args = emailFilters(text);
    // "leggi l'email di Amazon" is one email; "leggi le mie email" is the list.
    const one = (args.from || args.subject || /\b(ultima|prima|pi[uù] recente|recente|quella di)\b/i.test(text))
      && !/\b(tutte|elenco|lista)\b/i.test(text);
    if (one) {
      const r = await runTool(s, { tool: 'email_read', args: { from: args.from, subject: args.subject } });
      if (!r.ok) { say(`Non ho potuto leggere l'email: ${r.error}`); return true; }
      s.send({ type: 'notice', text: `${r.message}\n\n${r.text}${r.truncated ? '\n[...testo più lungo]' : ''}`, kind: 'email' });
      const short = r.text.replace(/\s+/g, ' ');
      const line = `${r.message} Dice: ${short.length > 320 ? short.slice(0, 320) + '…' : short}`;
      speak(s, turn, line);
      s.history.push({ role: 'assistant', content: line });
      return true;
    }
    const r = await runTool(s, { tool: 'email_list', args: { limit: 10 } });
    if (!r.ok) { say(`Non ho potuto leggere le email: ${r.error}`); return true; }
    const first = (r.emails || []).slice(0, 5).map(e => `"${e.subject}" da ${e.from}`).join('; ');
    const line = !r.count
      ? 'Non hai email in arrivo.'
      : `Hai ${r.total || r.count} email in arrivo. Le ultime: ${first}${r.count > 5 ? '; e altre' : ''}.`;
    say(line);
    return true;
  } catch (e) {
    say(`Non ho potuto: ${e.message}`);
    return true;
  } finally {
    if (turn === s.turn) s.send({ type: 'busy', busy: false, turn });
  }
}

// Mondo: richieste dirette ("mostrami Roma", "che tempo fa a Milano", "cosa succede nel mondo").
const PLACE_BLOCK = /\b(file|cartell[ae]|skill|e-?mail|mail|documenti|finestra|schermo|pannello|screenshot|foto|video|musica|canzone|programma|app|browser|terminale|codice|sito|post|messaggio|chat|backup|cpu|ram|disco)\b/i;
function cleanPlace(raw) {
  let s = String(raw || '').replace(/[?!.,;:]+$/g, '').trim();
  s = s.split(/\b(?:sulla mappa|su google maps|su maps|per favore|grazie|adesso|ora|subito|e dimmi|e mostrami|che tempo|che cosa|cosa sta)\b/i)[0].trim();
  s = s.replace(/^(?:a|ad|in|di|del|della|dello|dei|degli|delle|da|dal|dalla|per|verso|su|sul|sulla|nel|nella|negli|nelle)\s+/i, '');
  s = s.replace(/^(?:la |il |lo |i |gli |le |un |uno |una )/i, '');
  s = s.replace(/^(?:la\s+)?(?:mappa|città|citta|luogo|posto)\s+(?:di\s+|del\s+|della\s+)?/i, '');
  return s.replace(/^["'“”]+|[\"'“”]+$/g, '').trim();
}

// Capisce se la frase chiede il pannello Mondo. Restituisce { mode, place } oppure null.
async function worldRequest(text) {
  const t = String(text || '');
  if (!t || t.length > 180 || PLACE_BLOCK.test(t)) return null;
  const low = t.toLowerCase();
  let m;

  // Notizie locali: "notizie su Roma".
  if ((m = t.match(/\b(?:notizie|news)\s+(?:su|di|a|in|da)\s+(.+)/i)) && !/\bmondo\b/i.test(m[1])) {
    const place = cleanPlace(m[1]);
    if (place) return { mode: 'news', place, soft: true };
  }
  // Notizie dal mondo.
  if (/\b(?:notizie|news)\b.*\b(?:mondo|internazional\w*|global\w*|dal mondo|nel mondo)\b/i.test(t)
    || /\b(?:cosa\s+(?:sta\s+succedendo|succede)|che\s+(?:cosa\s+)?succede)\b/i.test(t)
    || /\bultim['’]?ora\b/i.test(t)) {
    if (!/\b(?:a|in|su|di)\s+[A-ZÀ-Ý][\wà-ÿ' -]+/.test(t) || /\bmondo\b/i.test(t)) return { mode: 'news', place: '' };
  }
  // Meteo.
  if (/\b(?:meteo|previsioni|temperatura|che\s+tempo\s+(?:fa|c['’]è|ci\s+sono)|piove|pioverà|nevica|nevicare)\b/i.test(t)) {
    m = t.match(/(?:meteo|previsioni|temperatura|che\s+tempo\s+(?:fa|c['’]è|ci\s+sono)|piove|pioverà|nevica)\s+(?:a|ad|in|di|per|su|nel|nella|negli|a)\s+(.+)/i)
      || t.match(/(?:meteo|previsioni)\s+(.+)/i);
    const place = m ? cleanPlace(m[1]) : '';
    const bad = place && /^(?:oggi|domani|stasera|adesso|ora|qui|fuori)$/i.test(place);
    return { mode: 'weather', place: bad ? '' : place, soft: !place };
  }
  // Voli, treni, navi.
  if (/\b(?:voli?|aerei?|aereo|treni?|treno|traghett[oi]|ferry|navi|nave)\b/i.test(t)) {
    m = t.match(/(?:voli?|aerei?|aereo|treni?|treno|traghett[oi]|ferry|navi|nave)\s+(?:per|verso|a|ad|da|di|in|su)\s+(.+)/i);
    const place = m ? cleanPlace(m[1]) : '';
    return { mode: 'travel', place, soft: !place };
  }
  // Info su un luogo: "dimmi di Roma", "parlami di Tokyo".
  if ((m = t.match(/\b(?:parlami|dimmi|raccontami|informazioni|info|cos['’]è|che\s+cos['’]è)\s+(?:su|di|del|della|dello|dei|degli|delle)\s+(.+)/i))) {
    const place = cleanPlace(m[1]);
    if (place) return { mode: 'info', place, soft: true };
  }
  // Mappa: "mostrami Roma", "mappa di Parigi", "dove si trova Tokyo", "apri Google Maps".
  const mapWord = /\b(?:mappa|cartina|google\s*maps|maps)\b/i.test(t);
  const showWord = /\b(?:mostra(?:mi)?|fammi\s+vedere|vediamo|visualizza|apri)\b/i.test(t);
  if (mapWord || showWord) {
    m = t.match(/(?:mappa|cartina)\s+(?:di\s+|del\s+|della\s+|dello\s+|dei\s+|degli\s+|delle\s+|per\s+|su\s+|a\s+|in\s+)?(.+)/i)
      || t.match(/(?:mostra(?:mi)?|fammi\s+vedere|vediamo|visualizza|apri)\s+(?:la\s+)?(?:mappa\s+(?:di\s+)?)?(.+)/i)
      || t.match(/(?:dove\s+(?:si\s+trova|è|sta)|dov['’]è|dove\s+è)\s+(.+)/i);
    let place = m ? cleanPlace(m[1]) : '';
    if (/^(?:google\s*maps|maps|mappa|città|citta|un\s+posto|un\s+luogo)$/i.test(place)) place = '';
    return { mode: 'map', place, soft: !place };
  }
  return null;
}

/** True quando la richiesta e' stata gestita dal pannello Mondo. */
async function worldIntent(s, text) {
  const req = await worldRequest(text);
  if (!req) return false;
  let res;
  try { res = await world.explore(req.place, req.mode); }
  catch (e) { res = { ok: false, error: e.message }; }
  // Se non era davvero una richiesta Mondo (es. "mostrami come si fa..."), lascia lavorare il modello.
  if (!res.ok && req.soft) return false;

  const turn = s.newTurn();
  s.send({ type: 'busy', busy: true, turn });
  s.history.push({ role: 'user', content: text });
  const say = line => { notice(s, line, 'world'); s.history.push({ role: 'assistant', content: line }); };
  try {
    if (!res.ok) { say(res.error || 'Non ho trovato quel luogo.'); return true; }
    s.send({ type: 'world', data: res });
    say(res.message);
    speak(s, turn, res.message);
    return true;
  } finally {
    if (turn === s.turn) s.send({ type: 'busy', busy: false, turn });
  }
}

// Creazione video: "crea un video di..." avvia subito lo Studio video AI (niente giro dal modello).
async function videoIntent(s, text) {
  const req = videoRequestFrom(text);
  if (!req) return false;
  const turn = s.newTurn();
  s.send({ type: 'busy', busy: true, turn });
  s.history.push({ role: 'user', content: text });
  const say = line => { notice(s, line, 'video'); s.history.push({ role: 'assistant', content: line }); };
  try {
    const r = await runTool(s, { tool: 'video_create', args: { prompt: text, ratio: req.ratio, duration: req.duration } });
    say(r.ok
      ? `Video AI avviato (durata ${req.duration} secondi): ci vogliono alcuni minuti. Lo trovi nello Studio video AI del settore YouTube e nella cartella shorts.`
      : `Non sono riuscito ad avviare il video: ${r.error || 'errore'}`);
    return true;
  } finally {
    if (turn === s.turn) s.send({ type: 'busy', busy: false, turn });
  }
}

// WebSocket

const wss = new WebSocketServer({
  noServer: true,   // attached to the loopback server and the Tailscale one below
  // The local UI, or a paired phone on its own origin. Other websites can't drive the agent.
  verifyClient: ({ origin, req }) => isLocal(req)
    ? !origin || /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)
    // Browsers can't put a custom header on a WebSocket, so X-Ultron-Token means the iPhone app.
    : !!deviceFor(req) && (!!req.headers['x-ultron-token'] || (!!origin && sameOrigin(req))),
});
// The built-in terminal: one login shell per connection, on a pseudo-terminal (term/pty_bridge.py).
// It is a shell on this Mac, so only the Mac's own browser may open it, never a phone.
const localOrigin = origin => !origin || /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin);
const termWss = new WebSocketServer({ noServer: true, verifyClient: ({ origin, req }) => isLocal(req) && localOrigin(origin) });
// Windows has no Unix pty: term/pty_bridge_win.py runs PowerShell on ConPTY (pywinpty), and
// resizes travel on stdin because Windows can't hand the bridge a fourth pipe.
const PY = IS_WIN ? 'py' : 'python3';
termWss.on('connection', ws => {
  const p = spawn(PY, [...(IS_WIN ? ['-3'] : []), '-u', path.join(ROOT, 'term', IS_WIN ? 'pty_bridge_win.py' : 'pty_bridge.py')], {
    cwd: os.homedir(),
    env: { ...process.env, TERM: 'xterm-256color', COLORTERM: 'truecolor', LANG: process.env.LANG || 'en_US.UTF-8', TERM_PROGRAM: 'ULTRON' },
    stdio: IS_WIN ? ['pipe', 'pipe', 'pipe'] : ['pipe', 'pipe', 'pipe', 'pipe'],
    windowsHide: true,
  });
  const say = o => ws.readyState === 1 && ws.send(JSON.stringify(o));   // text frames: notes; binary frames: shell output
  for (const s of [p.stdin, p.stdio[3]]) s?.on('error', () => {});
  p.stdout.on('data', d => ws.readyState === 1 && ws.send(d));
  // Follow the shell's working folder, so the file browser can show where you are.
  let shellPid = 0, cwd = '', poll = null;
  p.stderr.once('data', d => {
    shellPid = parseInt(d, 10) || 0;
    if (!shellPid || IS_WIN) return;
    poll = setInterval(() => execFile('lsof', ['-a', '-d', 'cwd', '-p', String(shellPid), '-Fn'], (err, out) => {
      const now = (String(out || '').match(/^n(.+)$/m) || [])[1];
      if (now && now !== cwd) say({ cwd: (cwd = now) });
    }), 1200);
  });
  p.on('error', () => say({ error: IS_WIN ? 'Python is needed for the terminal (python.org, then: py -m pip install pywinpty)' : 'python3 is needed for the terminal and was not found' }));
  p.on('exit', () => { clearInterval(poll); try { ws.close(); } catch {} });
  ws.on('message', raw => {
    let m; try { m = JSON.parse(raw); } catch { return; }
    if (m.t === 'i' && typeof m.d === 'string') p.stdin.write(m.d);
    else if (m.t === 'r') {
      if (IS_WIN) p.stdin.write(`\x1b]ultron;resize;${m.rows | 0};${m.cols | 0}\x07`);
      else p.stdio[3].write(`${m.rows | 0} ${m.cols | 0}\n`);
    }
  });
  ws.on('close', () => { clearInterval(poll); try { p.stdin.end(); } catch {} setTimeout(() => { try { p.kill(); } catch {} }, 500); });
});

function attachWs(srv) {
  srv.on('upgrade', (req, socket, head) => {
    const where = new URL(req.url, 'http://x').pathname;
    if (where === '/term') return termWss.handleUpgrade(req, socket, head, ws => termWss.emit('connection', ws, req));
    if (where !== '/ws') return socket.destroy();
    wss.handleUpgrade(req, socket, head, ws => wss.emit('connection', ws, req));
  });
}
attachWs(server);

// What a newly connected device shows: the last few lines of the conversation.
function transcriptLines(st) {
  return (st?.convo || []).filter(m => !m.content.startsWith('[TOOL RESULTS]')).slice(-12).map(m => ({
    who: m.role === 'user' ? 'user' : 'ultron',
    text: m.content.replace(/<action>[\s\S]*?<\/action>|<think>[\s\S]*?<\/think>/g, '')
      .replace(/^\(I talked over you and cut you off\.\) /, '').replace(/\n\[Files I just sent you[\s\S]*$/, '').trim(),
  })).filter(l => l.text && l.text !== '…');
}

const clients = new Set();

// A locked iPhone freezes the app without closing its socket. Ping everyone, so "online"
// means awake, and calls to a frozen phone go out as push instead.
setInterval(() => {
  for (const c of clients) {
    if (c.ws.isAlive === false) { c.ws.terminate(); continue; }
    c.ws.isAlive = false;
    try { c.ws.ping(); } catch {}
  }
}, 25000).unref();

wss.on('connection', async (ws, req) => {
  ws.isAlive = true;
  ws.on('pong', () => { ws.isAlive = true; });
  const s = new Session(ws, req);
  clients.add(s);
  if (s.device) { s.device.seen = Date.now(); saveDevices(); }
  broadcastDevices();
  ws.on('close', () => { s.cancel(); clients.delete(s); handOff(s, false); broadcastDevices(); });
  // Before anything async, so the conversation so far lands ahead of the greeting.
  s.send({ type: 'hello', remote: s.remote, device: s.device?.name || null, guest: s.guest, role: s.guest ? GUEST : OWNER, profile: s.profile });
  s.send({ type: 'transcript', lines: transcriptLines(s.state) });
  ws.on('message', raw => {
    let m;
    try { m = JSON.parse(raw); } catch { return; }
    lastSession = s;
    switch (m.type) {
      case 'user': {
        const files = (Array.isArray(m.files) ? m.files : []).filter(f => typeof f === 'string').slice(0, 20);
        const text = String(m.text || '').trim();
        if (!text && !files.length) break;
        // "Call me" rings the phone straight away instead of hoping the model picks the tool.
        // "Call me" / "call my iPhone X" / "ring me on the 13" rings straight away, no model involved.
        const call = !files.length && text.match(/^(?:hey\s+)?(?:ultron[\s,]*)?(?:call|ring)\s+(?:me(?:\s+on)?|my|the)?\s*(?:(?:my|the)\s+)?((?:iphone|phone)?\s*(?:x[sr]?|\d{1,2})?(?:\s+pro)?(?:\s+max)?)?(?:\s+(?:now|please))?[.!]?$/i);
        if (call) {
          const which = (call[1] || '').trim();
          s.history.push({ role: 'user', content: text });
          runTool(s, { tool: 'call_me', args: /\d|x/i.test(which) ? { phone: which } : {} }).then(r => notice(s, r.ok ? r.message : r.error));
          break;
        }
        const trash = !files.length && parseTrashIntent(text);
        if (trash) {
          s.history.push({ role: 'user', content: text });
          notice(s, 'Controllo quali email sono da eliminare.');
          TOOLS.gmail_trash(s, trash).then(r => {
            const msg = r.ok
              ? r.message
              : `Non ho eliminato nulla. ${r.message || r.error || ''}`.trim();
            s.history.push({ role: 'assistant', content: msg });
            notice(s, msg);
          }).catch(e => notice(s, `Non ho eliminato nulla: ${e.message}`));
          break;
        }
        const attached = files.length ? `\n[Files I just sent you, now saved on the Mac: ${files.join(', ')}]` : '';
        const start = () => runTurn(s, (text || 'Sent you something.') + attached, { interrupted: !!m.interrupted });
        // Prima il pannello Mondo e le email reali; le altre richieste vanno al modello.
        if (!files.length) (async () => {
          if (await videoIntent(s, text)) return;
          if (await worldIntent(s, text)) return;
          if (await emailIntent(s, text)) return;
          start();
        })().catch(start);
        else start();
        break;
      }
      case 'native': {   // the iPhone app: takes calls, speaks with the Mac's voice settings
        s.native = true;
        applyPrefs(s);
        const model = String(m.model || '');
        s.phoneName = IPHONE_MODELS[model] || (model.startsWith('iPhone') ? model : 'iPhone');
        if (s.device && s.device.name !== s.phoneName && /^(iphone( app)?|phone)$/i.test(s.device.name)) {
          s.device.name = s.phoneName;
          saveDevices();
          broadcastDevices();
        }
        break;
      }
      case 'history': s.send({ type: 'transcript', lines: transcriptLines(s.state), replace: true }); break;   // the iPhone app: takes calls, speaks with the Mac's voice settings
      case 'call_answered': {
        // Woken by push, this is a brand-new connection: the reason was kept on the device.
        const pending = s.device?.pendingCall && Date.now() - s.device.pendingCall.t < 5 * 60e3 ? s.device.pendingCall.reason : '';
        const reason = s.callReason || pending;
        if (s.device) delete s.device.pendingCall;
        phoneLog(s, `Mac: call picked up, Ultron starts talking (voice output ${s.tts ? 'on' : 'OFF'})`);
        handOff(s, true);
        runTurn(s, `(I picked up the phone call you placed to me${reason ? `. You were calling about: ${reason}` : ''}. Talk.)`);
        break;
      }
      case 'voip_token':
        if (s.device && typeof m.token === 'string' && /^[0-9a-f]{64,200}$/.test(m.token) && s.device.voipToken !== m.token) {
          s.device.voipToken = m.token;
          saveDevices();
        }
        break;
      case 'call_declined': s.history.push({ role: 'user', content: '(I declined your call.)' }); break;
      case 'call_ended': s.newTurn(); s.history.push({ role: 'user', content: '(I hung up.)' }); handOff(s, false); break;
      // Pairing and revoking are Mac-only, so a phone can't let in more devices.
      case 'pair_start': if (!s.remote) startPairing(); break;
      case 'profile_start': if (!s.remote) {
        const pin = String(m.pin || '').trim();
        if (pin && !/^\d{4,8}$/.test(pin)) { s.send({ type: 'error', message: 'Il PIN deve avere da 4 a 8 cifre.' }); break; }
        const p = startProfilePairing(m.name, pin);
        if (!p) s.send({ type: 'error', message: "Scrivi il nome dell'amico." });
        else writeLog('INFO', 'profili', `codice per il profilo amico ${p.profile}${pin ? ' (con PIN)' : ''}`);
      } break;
      case 'device_pin': if (!s.remote) {
        const d = DEVICES.find(x => x.id === String(m.id || '') && x.role === GUEST);
        if (!d) break;
        const pin = String(m.pin || '').trim();
        if (pin && !/^\d{4,8}$/.test(pin)) { s.send({ type: 'error', message: 'Il PIN deve avere da 4 a 8 cifre.' }); break; }
        if (pin) d.pinHash = sha(pin); else delete d.pinHash;
        saveDevices(); broadcastDevices();
      } break;
      case 'doc': {
        const kind = String(m.kind || '');
        const tool = kind === 'ocr' ? 'ocr_image' : kind === 'pdf' ? 'read_pdf' : kind === 'meeting' ? 'meeting_notes' : '';
        if (!tool) break;
        s.newTurn();
        runTool(s, { tool, args: { path: String(m.path || '') } }, null, false)
          .then(r => {
            if (!r.ok) notice(s, `Documento non riuscito. ${r.error || ''}`.trim(), 'doc');
            else notice(s, r.message || r.summary || 'Documento pronto.', 'doc');
          })
          .catch(e => notice(s, `Documento non riuscito. ${e.message}`, 'doc'));
        break;
      }
      case 'device_revoke': if (!s.remote) revokeDevice(String(m.id || '')); break;
      case 'device_rotate': if (!s.remote) { const r = rotateDevice(String(m.id || '')); if (r) s.send({ type: 'device_token', ...r }); } break;
      case 'stop': s.newTurn(); s.send({ type: 'busy', busy: false, turn: s.turn }); break;
      case 'world': {
        world.explore(String(m.place || '').trim(), String(m.mode || 'map')).then(res => {
          if (res.ok) s.send({ type: 'world', data: res });
          else s.send({ type: 'world_error', error: res.error || 'Luogo non trovato' });
        }).catch(e => s.send({ type: 'world_error', error: e.message }));
        break;
      }
      case 'reply': s.reply(m.id, m.value); break;
      case 'greet': greet(s); maybeDailyBrief(s).catch(() => {}); maybeWeeklyReport(s).catch(() => {}); break;
      case 'speak_text': {
        const text = String(m.text || '').replace(/\s+/g, ' ').trim().slice(0, 4000);
        if (!text) break;
        s.newTurn();
        speak(s, s.turn, text);
        break;
      }
      case 'quick': quick(s, String(m.tool || ''), m.args || {}); break;
      case 'cancel_timer': cancelTimers(t => t.id === m.id); break;
      case 'dictate': dictate(s, String(m.text || '')); break;
      case 'dictate_key': dictateKey(s, String(m.key || '')); break;
      case 'preview': {
        const turn = s.newTurn();
        speak(s, turn, `Matrice vocale ricalibrata. Come suono?`);
        break;
      }
      case 'voice_test': {
        const turn = s.newTurn();
        const line = String(m.text || '').slice(0, 160) || `Com'è questa?`;
        s.send({ type: 'token', text: line, turn });
        speak(s, turn, line);
        break;
      }
      case 'wake': {
        s.newTurn();
        (async () => {
          const r = await runTool(s, { tool: 'wake_screen' });
          if (r.ok) notice(s, `Bentornato, ${s.title}.`, 'wake');
        })();
        break;
      }
      case 'keep_awake': setKeepAwake(!!m.on); break;
      case 'do': directDo(s, String(m.tool || ''), m.args || {}); break;
      case 'save_theme':   // palette picked in the side panels: remember it, like gui_theme does
        s.state.gui.theme = m.theme && typeof m.theme === 'object' ? m.theme : null;
        saveGuiSt(s.state);
        break;
      case 'reset': s.history.length = 0; break;
      case 'config':
        if (typeof m.model === 'string' && m.model && m.model !== s.model) { s.model = m.model; warmUp(m.model); }
        if (typeof m.coderModel === 'string') s.coderModel = m.coderModel;
        if (typeof m.tts === 'boolean') s.tts = m.tts;
        if (typeof m.autoApprove === 'boolean') s.autoApprove = m.autoApprove;
        if (typeof m.readOnly === 'boolean') {
          // La modalità solo lettura la accende chiunque, ma la spegne solo il proprietario dal suo PC.
          if (!s.remote || m.readOnly) s.readOnly = m.readOnly;
          if (!s.remote) PREFS.readOnly = s.readOnly;
        }
        if (['it', 'en', 'es'].includes(m.lang)) s.lang = m.lang;
        if (VOICES.some(v => v.id === m.voice)) s.voice = m.voice;
        if (Number.isFinite(m.pitch)) s.pitch = clamp(Number(m.pitch), 0.5, 2);
        if (Number.isFinite(m.speed)) s.speed = clamp(Number(m.speed), 0.5, 2);
        if (!s.remote) {
          PREFS = { voice: s.voice, pitch: s.pitch, speed: s.speed, model: s.model, coderModel: s.coderModel, lang: s.lang, readOnly: !!s.readOnly };
          fsp.writeFile(PREFS_FILE, JSON.stringify(PREFS, null, 2)).catch(() => {});
          for (const c of clients) if (c.native) applyPrefs(c);
        }
        break;
      case 'client_log': if (s.remote) phoneLog(s, String(m.text || '').slice(0, 300)); break;   // the iPhone app's diagnostics
    }
  });
  s.send({ type: 'models', models: await listModels(), current: s.model, coder: s.coderModel, voices: VOICES, voice: s.voice, pitch: s.pitch, speed: s.speed });
  broadcastTimers();
  s.send({ type: 'memory', facts: s.state.mem.facts.slice(-60) });
  s.send({ type: 'jobs', list: scheduler.snapshot() });
  s.send({ type: 'files', list: FILES.map(publicFile) });
  broadcastDevices();
  lastSession = s;
});

// System telemetry for the HUD.
const cpuTimes = () => os.cpus().reduce((a, c) => {
  for (const k in c.times) a.total += c.times[k];
  a.idle += c.times.idle;
  return a;
}, { idle: 0, total: 0 });
let prevCpu = cpuTimes();
let lastCpuPct = 0;
let batteryInfo = null;
async function refreshBattery() {
  if (IS_WIN) { const b = await win.battery(); batteryInfo = b ? { percent: b.percent, charging: b.charging } : null; return; }
  const r = await run('pmset', ['-g', 'batt']);
  const m = r.stdout.match(/(\d+)%;\s*([^;]+);/);
  batteryInfo = m ? { percent: Number(m[1]), charging: /AC Power/.test(r.stdout) && !/discharging/i.test(m[2]) } : null;
}
refreshBattery();
setInterval(refreshBattery, IS_WIN ? 60000 : 30000);   // each Windows check starts PowerShell, so less often
setInterval(() => {
  const now = cpuTimes();
  const cpu = 1 - (now.idle - prevCpu.idle) / ((now.total - prevCpu.total) || 1);
  prevCpu = now;
  lastCpuPct = Math.round(Math.max(0, Math.min(1, cpu)) * 100);
  const msg = { type: 'sys', cpu, load: os.loadavg()[0], cores: os.cpus().length, uptime: os.uptime(), battery: batteryInfo };
  for (const s of clients) s.send(msg);
}, 2000);

// Scorciatoia globale (Ctrl+Alt+S, con ripiego su Ctrl+Alt+Spazio): mostra/nasconde l'overlay delle skill,
// sempre in primo piano, come la Game Bar di Xbox.
let hotkeyProc = null;
function startOverlayHotkey() {
  if (!IS_WIN || process.env.ULTRON_HOTKEY === '0') return;
  try {
    const src = path.join(ROOT, 'overlay', 'hotkey.cs');
    const bin = path.join(ROOT, 'overlay', 'hotkey.exe');
    ensureHelper(src, bin, 'skill overlay hotkey');
    hotkeyProc = spawn(bin, [String(CONFIG.port)], { windowsHide: true, stdio: ['ignore', 'pipe', 'ignore'] });
    hotkeyProc.stdout?.on('data', d => { const l = String(d).trim(); if (l) console.log(`  ${l}`); });
    hotkeyProc.on('error', () => { hotkeyProc = null; });
  } catch (e) { console.log(`  overlay hotkey unavailable (${e.message})`); }
}

startEngines();
// Agente cloud in uscita: esegue i lavori approvati arrivati da Supabase (se collegato).
const cloudAgent = cloud.startAgent({ runModel: companyRunModel });
// Pagina del mattino alle 08:00 (ora locale del PC, Europe/Rome in Italia), anche dopo un avvio in ritardo.
function notifyUser(title, text) {
  try {
    if (IS_WIN) win.notify(title, text);
    else run('osascript', ['-e', `display notification ${JSON.stringify(text)} with title ${JSON.stringify(title)}`]);
  } catch {}
}
let morningBusy = false;
setInterval(async () => {
  if (morningBusy || new Date().getHours() < 8 || !company.needsMorning()) return;
  morningBusy = true;
  try {
    await company.buildMorning(companyRunModel);
    notifyUser('ULTRON', 'La pagina del mattino è pronta.');
    notifyEveryone('La pagina del mattino è pronta. Aprila dall azienda di agenti.', 'morning');
    // Riepilogo del mattino anche su Telegram/WhatsApp, se gli avvisi sono attivi.
    try {
      const m = company.snapshot().morning || {};
      const done = (m.agentsDone || []).length, need = (m.needsYou || []).length;
      await alerts.sendUrgent(`ULTRON · Pagina del mattino: ${done} compiti nelle ultime 24 ore, ${need} in attesa del tuo OK. ${String(m.yesterday || '').slice(0, 300)}`);
    } catch { /* gli avvisi non fermano la pagina del mattino */ }
  } catch (e) { logError('pagina del mattino', e); }
  finally { morningBusy = false; }
}, 60000).unref();
// Compiti programmati: ogni 30 secondi partono quelli arrivati all orario.
let schedBusy = false;
async function runDueScheduled() {
  if (schedBusy) return;
  // Sveglie libere: promemoria a un'ora fissa, senza compito.
  for (const a of company.takeDueAlarms()) {
    notifyEveryone(`Sveglia: ${a.text}`, 'reminder');
    alerts.sendUrgent(`ULTRON · Sveglia: ${a.text}`).catch(() => {});
    writeLog('INFO', 'sveglia', a.text);
  }
  for (const r of company.takeDueReminders()) {
    notifyEveryone(`Promemoria: tra ${r.minutes} ${r.minutes === 1 ? 'minuto' : 'minuti'} parte il compito programmato di ${r.label} — ${String(r.prompt || '').slice(0, 80)}`, 'reminder');
  }
  const due = company.takeDueScheduled();
  if (!due.length) return;
  schedBusy = true;
  try {
    for (const it of due) {
      try {
        const r = await company.assign({ department: it.department, agent: it.agent, prompt: it.prompt, priority: it.priority }, teamRunModel);
        company.finishScheduled(it.id, r.ok ? r.task.id : null, r.ok ? r.task.status : 'error', r.ok ? '' : (r.error || 'Errore'));
        writeLog('INFO', 'azienda', `compito programmato: ${it.label} -> ${r.ok ? r.task.status : 'errore'}`);
        const urgent = it.priority === 'alta';
        const msg = r.ok ? `${urgent ? 'Compito programmato urgente eseguito' : 'Compito programmato eseguito'}: ${it.label} — ${it.prompt.slice(0, 60)}` : `Compito programmato non riuscito: ${it.label} (${r.error || 'errore'}).`;
        notifyEveryone(msg, urgent ? 'urgent' : 'company', urgent ? null : lastSession);
        if (urgent) alerts.sendUrgent(`ULTRON · ${msg}`).catch(() => {});
        const bw = company.takeBudgetWarning(it.department);
        if (bw) {
          const bmsg = `Budget ${bw.label}: ${bw.used} compiti su ${bw.limit} questo mese (${bw.pct}%).`;
          notifyEveryone(bmsg, 'company', lastSession);
          alerts.sendUrgent(`ULTRON · ${bmsg}`).catch(() => {});
        }
        // Compito in serie: dopo questo, partono i passi successivi uno dopo l'altro.
        const steps = Array.isArray(it.next) && it.next.length ? it.next : (it.nextAgent && it.nextPrompt ? [{ agent: it.nextAgent, prompt: it.nextPrompt }] : []);
        if (r.ok && steps.length) {
          for (const step of steps) {
            try {
              const r2 = await company.assign({ agent: step.agent, prompt: step.prompt, priority: it.priority }, teamRunModel);
              writeLog('INFO', 'azienda', `compito in serie: ${r2.label || step.agent} -> ${r2.ok ? r2.task.status : 'errore'}`);
              notifyEveryone(r2.ok ? `Compito in serie eseguito: ${r2.label || step.agent} — ${String(step.prompt).slice(0, 60)}` : `Compito in serie non riuscito: ${it.label}`, 'company', lastSession);
            } catch (e) { logError('compito in serie', e); }
          }
        }
      } catch (e) {
        company.finishScheduled(it.id, null, 'error', e.message);
        logError('compito programmato', e);
      }
    }
  } finally { schedBusy = false; }
}
setInterval(runDueScheduled, 30000).unref();
// Riepilogo settimanale: parte una volta ogni 7 giorni, sui canali attivi.
setInterval(() => {
  try {
    const text = company.takeWeeklyDigest();
    if (text) {
      notifyEveryone('Riepilogo settimanale pronto: controlla i canali o la pagina Azienda.', 'company', lastSession);
      alerts.sendUrgent(text).catch(() => {});
    }
  } catch (e) { logError('riepilogo settimanale', e); }
}, 3600e3).unref();
// Gestori azioni per il motore di Automazioni (Trigger -> Azione).
function automationHandlers() {
  return {
    async notify(msg, { urgent } = {}) {
      notifyEveryone(msg, urgent ? 'urgent' : 'automation', lastSession);
      if (urgent) alerts.sendUrgent(`ULTRON · ${msg}`).catch(() => {});
    },
    async companyTask({ department, agent, prompt }) {
      const r = await company.assign({ department, agent, prompt }, teamRunModel);
      return r.ok ? { ok: true, output: r.task?.output || 'Compito completato' } : r;
    },
    async mcpCall(serverName, toolName, args) {
      return mcp.callTool(serverName, toolName, args);
    },
    async gmailCheck(query, lastSeenId) {
      if (!google.status().connected) return null;
      const r = await google.gmailList({ query, max: 1 });
      const first = r.ok && Array.isArray(r.messages) ? r.messages[0] : null;
      if (!first || first.id === lastSeenId) return null;
      return first;
    },
  };
}
setInterval(() => {
  automations.tickAutomations(MEM_DIR, automationHandlers(), { cpuPct: lastCpuPct }).catch(e => logError('automazioni', e));
  // #129: Modalita' Dream notturna automatica tra le 03:00 e le 03:15 (una volta al giorno).
  const d = new Date();
  if (d.getHours() === 3 && d.getMinutes() < 15) {
    const last = dream.lastDreamReport(MEM_DIR);
    const today = d.toLocaleDateString('sv-SE');
    const lastDay = last?.at ? new Date(last.at).toLocaleDateString('sv-SE') : '';
    if (lastDay !== today) {
      dream.runDreamCycle({ memDir: MEM_DIR, pluginsDir: PLUGINS_DIR, ownerState: OWNER_STATE, saveMemoryFn: saveMemory }).catch(() => {});
    }
  }
}, 60000).unref();

setTimeout(runDueScheduled, 8000).unref();
startControl();
// Don't leave caffeinate (or the voice engines) running after we exit.
function shutdown() { try { setKeepAwake(false); } catch {} try { cloudAgent?.stop(); } catch {} try { mcp.shutdownAll(); } catch {} try { for (const st of STATES.values()) st.db?.close(); } catch {} try { engines.sys?.proc?.kill(); engines.kokoro?.proc?.kill(); } catch {} process.exit(0); }
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
process.on('exit', () => { try { caffeine?.kill(); } catch {} });

server.listen(CONFIG.port, '127.0.0.1', () => {
  STARTED_AT = Date.now();
  STARTUP_MS = Math.round(process.uptime() * 1000);
  const bootSec = (STARTUP_MS / 1000).toFixed(1);
  writeLog('INFO', 'avvio', `ULTRON online in ${bootSec} s · porta ${CONFIG.port} · modello ${CONFIG.model}`);
  console.log(`\n  ULTRON online → http://localhost:${CONFIG.port} (${bootSec} s)`);
  console.log(`  model: ${CONFIG.model} · voice: ${defaultVoice()} · ollama: ${CONFIG.ollama}`);
  console.log(`  gemini: ${geminiKey() ? `key loaded · falls back to ${CONFIG.fallbackModel}` : 'no key (~/.ultron-gemini-key)'}`);
  console.log(`  cloud: ${cloud.configured() ? 'Supabase collegato (agente PC in uscita)' : 'non collegato (manca memory/cloud.json)'}`);
  const gs = google.status();
  console.log(`  google: ${gs.connected ? `collegato (${gs.email || 'Gmail + Calendario'})` : gs.configured ? 'configurato, non collegato (apri /google.html)' : 'non collegato (apri /google.html)'}`);
  const ms = mcp.status();
  console.log(`  mcp: ${ms.configured ? `${ms.servers.length} server configurati (connessione in background)` : 'non configurato (memory/mcp.json)'}`);
  plugins.loadPlugins(PLUGINS_DIR).then(ps => {
    if (ps.count) console.log(`  plugins: ${ps.count} caricati (${ps.totalTools} strumenti da plugins/)`);
  }).catch(() => {});
  if (ms.configured) mcp.connectAll().catch(() => {});
  OWNER_STATE.semantic?.sync(factActive(OWNER_STATE), OWNER_STATE.journal).catch(() => {});
  if (process.env.ULTRON_CLIPBOARD !== '0') clipboard.startClipboardWatcher(5000);
  warmUp(CONFIG.model);
  startPhoneLink();
});

// Reachable from the phone only through Tailscale: its private address (tailnet devices only,
// never the LAN) and, if set up with `tailscale serve`, an https://<mac>.<tailnet>.ts.net name.
async function startPhoneLink() {
  if (!IS_WIN) {
    const name = await run('scutil', ['--get', 'ComputerName']);
    if (name.code === 0 && name.stdout.trim()) MAC_NAME = name.stdout.trim();
  }
  if (process.env.ULTRON_PHONE === '0') return;
  const cli = IS_WIN
    ? ['tailscale', path.join(process.env.ProgramFiles || 'C:\\Program Files', 'Tailscale', 'tailscale.exe')]
    : ['tailscale', '/Applications/Tailscale.app/Contents/MacOS/Tailscale'];
  let st = null, bin = null;
  for (const c of cli) {
    const r = await run(c, ['status', '--json'], { timeout: 5000 });
    if (r.code === 0) { try { st = JSON.parse(r.stdout); bin = c; break; } catch {} }
  }
  if (!st || st.BackendState !== 'Running') return console.log('  phone link: Tailscale not running (phone access off)');
  const dns = String(st.Self?.DNSName || '').replace(/\.$/, '');
  const serve = await run(bin, ['serve', 'status', '--json'], { timeout: 5000 });
  if (dns && serve.stdout.includes(`:${CONFIG.port}`)) PHONE_LINKS.push(`https://${dns}`);
  const ip = (st.Self?.TailscaleIPs || []).find(a => a.includes('.'));
  if (ip) {
    const tsServer = http.createServer(handleHttp);
    attachWs(tsServer);
    tsServer.on('error', e => console.log(`  phone link: couldn't listen on ${ip} (${e.message})`));
    tsServer.listen(CONFIG.port, ip, () => {
      PHONE_LINKS.push(`http://${ip}:${CONFIG.port}`);
      console.log(`  phone link: ${PHONE_LINKS.join('  or  ')}`);
      broadcastDevices();
    });
  }
}
