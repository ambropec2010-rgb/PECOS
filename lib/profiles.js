// Profili di accesso: il proprietario (locale o un suo dispositivo) e gli amici (ospiti).
// Un ospite ha aspetto, colori, diario e memoria separati in memory/profiles/<id>/,
// ma NON puo' toccare account privati del proprietario (Google, Email, Klipflix),
// file sensibili/prompt di ULTRON, pairing o shell di sistema (salvo ULTRON_GUEST_SHELL=1).
import fs from 'node:fs';
import path from 'node:path';
import { writeJsonAtomicSync } from './atomic.js';

export const OWNER = 'owner';
export const GUEST = 'guest';

export const GUEST_DEFAULT_LIMIT = 150;

// Limite giornaliero di richieste per un profilo amico. 0 = nessun limite.
export function guestDailyLimit(env = process.env) {
  const raw = env.ULTRON_GUEST_LIMIT;
  if (raw === undefined || raw === '') return GUEST_DEFAULT_LIMIT;
  const v = parseInt(String(raw), 10);
  return Number.isFinite(v) && v >= 0 ? v : GUEST_DEFAULT_LIMIT;
}

// Conta le richieste dell'ospite nella giornata (file memory/guest-quota.json).
export function guestQuota(memDir, deviceId, limit = GUEST_DEFAULT_LIMIT, day = new Date().toLocaleDateString('sv-SE')) {
  if (!(limit > 0)) return { ok: true, used: 0, limit: 0 };
  const file = path.join(memDir, 'guest-quota.json');
  let all = {};
  try { const j = JSON.parse(fs.readFileSync(file, 'utf8')); if (j && typeof j === 'object') all = j; } catch { /* primo uso */ }
  const key = `${String(deviceId)}|${day}`;
  const used = Number(all[key]) || 0;
  if (used >= limit) return { ok: false, used, limit };
  all[key] = used + 1;
  for (const k of Object.keys(all)) if (!k.endsWith(`|${day}`)) delete all[k];
  try { writeJsonAtomicSync(file, all, { space: 0 }); } catch { /* non bloccare la richiesta */ }
  return { ok: true, used: used + 1, limit };
}

export const roleOf = d => (d && d.role === GUEST ? GUEST : OWNER);
export const isGuestDevice = d => !!d && roleOf(d) === GUEST;

export function cleanProfileName(name) {
  return String(name || '').replace(/[\u0000-\u001f<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 40);
}

// Strumenti sempre bloccati per i profili amico: account del proprietario, sistema critico, pairing e JS arbitrario.
export const GUEST_BLOCKED_TOOLS = new Set([
  'pair_phone',
  'gmail_list', 'gmail_read', 'gmail_send', 'gmail_trash',
  'calendar_list', 'calendar_create',
  'youtube_channel', 'youtube_videos', 'youtube_search', 'youtube_upload', 'youtube_update',
  'email_list', 'email_read', 'email_send', 'email_delete',
  'phone_open', 'phone_shortcut', 'call_me', 'send_to_phone',
  'lock_screen', 'system_control', 'force_quit',
  'gui_js', 'mcp_call', 'plugin_call', 'run_protocol', 'code_review', 'video_jumpcut',
]);

// Shell bloccata di default per gli ospiti; il proprietario puo' riattivarla con ULTRON_GUEST_SHELL=1.
const GUEST_SHELL_TOOLS = new Set(['run_command', 'run_applescript']);

export function guestToolBlocked(tool, env = process.env) {
  const t = String(tool || '');
  if (GUEST_BLOCKED_TOOLS.has(t)) return true;
  if (GUEST_SHELL_TOOLS.has(t) && env.ULTRON_GUEST_SHELL !== '1') return true;
  return false;
}

// Endpoint HTTP riservati al proprietario (account, log di sistema, chiavi, configurazione globale).
const GUEST_BLOCKED_API = new Set([
  '/api/google',
  '/api/google/callback',
  '/api/email',
  '/api/klipflix',
  '/api/hibp-key',
  '/api/logs',
  '/api/all',
  '/api/fs',
  '/api/mcp',
  '/api/automations',
  '/api/doctor',
  '/api/plugins',
  '/api/sysmon',
  '/api/providers',
  '/api/budget',
  '/api/ollama/models',
  '/api/kb',
  '/api/macros',
  '/api/clipboard',
  '/api/gaming',
  '/api/smarthome',
  '/api/git',
  '/api/finance',
  '/api/wol',
  '/api/audit',
  '/api/company-ext',
  '/api/studio-ext',
]);

// #86: Permessi granulari per singolo dispositivo amico (studio, company, world, shell, dailyLimit).
export function normalizeGuestPermissions(p = {}) {
  return {
    studio: p.studio !== false,
    company: p.company !== false,
    world: p.world !== false,
    shell: !!p.shell,
    dailyLimit: Number.isFinite(Number(p.dailyLimit)) && Number(p.dailyLimit) >= 0 ? Math.round(Number(p.dailyLimit)) : null,
  };
}

export function guestCanUse(device, feature) {
  if (!isGuestDevice(device)) return true;
  const perms = normalizeGuestPermissions(device.permissions || {});
  return feature in perms ? !!perms[feature] : true;
}

export function guestApiBlocked(pathname, method = 'GET') {
  const p = String(pathname || '');
  if (GUEST_BLOCKED_API.has(p) || p.startsWith('/api/jarvis/')) return true;
  // Gli ospiti possono consultare il catalogo skill, ma non accendere/spegnere skill globali.
  if (p === '/api/skills' && String(method || 'GET').toUpperCase() !== 'GET') return true;
  return false;
}

// Il prompt e i segreti vivono in memory/ e nel codice del server: l'ospite non li tocca mai.
const SENSITIVE_FILES = /profile\.md|server\.js|systemPrompt|devices\.json|google\.json|cloud\.json|integrations\.json|hibp-key|\.backup-key|mcp\.json|\.env\b/i;
export function guestBlocksPrompt(tool, args) {
  if (!['run_command', 'write_file', 'open_file', 'run_applescript'].includes(String(tool || ''))) return false;
  const text = String(args?.command || args?.path || args?.script || '');
  return SENSITIVE_FILES.test(text);
}

export const GUEST_MSG = 'Questa azione riguarda il PC o gli account privati del proprietario e non è disponibile nel profilo amico.';
export const GUEST_API_MSG = 'Questa sezione è riservata al proprietario di ULTRON.';
export const GUEST_PROMPT_MSG = 'Il profilo amico non può modificare il prompt o i file riservati di ULTRON: solo il proprietario può farlo.';
