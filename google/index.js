// Collegamento locale a Google (Gmail e Google Calendar) con OAuth ufficiale.
// I token restano sul PC in memory/google.json (ignorato da Git). Nessuna password salvata.
// Le azioni di scrittura (invio email, nuovo evento) vanno chiamate solo dopo l'OK dell'utente:
// il server lo chiede sempre; qui sotto c'e solo il pezzo tecnico.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { memDir, logAction } from '../skills/log.js';
import { writeJsonAtomicSync } from '../lib/atomic.js';

const AUTH_URL = 'https://accounts.google.com/o/oauth2/v2/auth';
const TOKEN_URL = 'https://oauth2.googleapis.com/token';
const REVOKE_URL = 'https://oauth2.googleapis.com/revoke';
const USERINFO_URL = 'https://openidconnect.googleapis.com/v1/userinfo';
const GMAIL = 'https://gmail.googleapis.com/gmail/v1/users/me';
const CAL = 'https://www.googleapis.com/calendar/v3/calendars/primary/events';
const YT = 'https://www.googleapis.com/youtube/v3';
const YT_UPLOAD = 'https://www.googleapis.com/upload/youtube/v3/videos';

export const SCOPES = [
  'openid',
  'email',
  'https://www.googleapis.com/auth/gmail.readonly',
  'https://www.googleapis.com/auth/gmail.send',
  'https://www.googleapis.com/auth/gmail.modify',
  'https://www.googleapis.com/auth/calendar',
  'https://www.googleapis.com/auth/youtube',
  'https://www.googleapis.com/auth/contacts.readonly',
];

const FILE = () => path.join(memDir(), 'google.json');
const INTEG_FILE = () => path.join(memDir(), 'integrations.json');

let S = null;
function st() {
  if (S) return S;
  S = {};
  try { S = JSON.parse(fs.readFileSync(FILE(), 'utf8')) || {}; } catch { /* non collegato */ }
  return S;
}
function save() {
  try {
    writeJsonAtomicSync(FILE(), S, { mode: 0o600 });
  } catch { /* il file dei token non deve mai rompere il server */ }
}
export function _reset() { S = null; }

const authStates = new Map();

export function redirectUri() {
  return process.env.ULTRON_GOOGLE_REDIRECT_URI || `http://127.0.0.1:${Number(process.env.PORT) || 7777}/api/google/callback`;
}

export function configure({ clientId, clientSecret } = {}) {
  const id = String(clientId || '').trim();
  const sec = String(clientSecret || '').trim();
  if (!/\.apps\.googleusercontent\.com$/i.test(id)) return { ok: false, error: 'Il Client ID di Google finisce con .apps.googleusercontent.com' };
  if (!sec) return { ok: false, error: 'Manca il Client secret' };
  const s = st();
  s.clientId = id;
  s.clientSecret = sec;
  save();
  return { ok: true };
}

const hasYouTubeScope = s => (s.scopes || []).some(x => /\/auth\/youtube(\.readonly|\.upload|\.force-ssl)?$/.test(String(x)));
const hasGmailModifyScope = s => (s.scopes || []).some(x => /\/auth\/gmail\.modify$|\/\/mail\.google\.com\/$/.test(String(x)));
const hasContactsScope = s => (s.scopes || []).some(x => /\/auth\/contacts\.readonly$/.test(String(x)));

export function status() {
  const s = st();
  return {
    configured: !!(s.clientId && s.clientSecret),
    connected: !!s.refresh_token,
    youtube: !!s.refresh_token && hasYouTubeScope(s),
    gmailWrite: !!s.refresh_token && hasGmailModifyScope(s),
    contacts: !!s.refresh_token && hasContactsScope(s),
    email: s.email || '',
    account: s.email || '',
    expiresAt: s.expires_at || 0,
    scopes: s.scopes || [],
    redirectUri: redirectUri(),
  };
}

function updateIntegrations(connected) {
  try {
    let j = {};
    try { j = JSON.parse(fs.readFileSync(INTEG_FILE(), 'utf8')) || {}; } catch { /* primo collegamento */ }
    j.google = {
      connected: !!connected,
      account: connected ? (st().email || '') : '',
      label: 'Google (Gmail, Calendar, YouTube)',
      updatedAt: Date.now(),
    };
    if (connected) j.google.scopes = st().scopes || [];
    writeJsonAtomicSync(INTEG_FILE(), j);
  } catch { /* lo stato azienda si aggiorna anche senza file */ }
}

async function tokenCall(fields) {
  const r = await fetch(TOKEN_URL, {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams(fields).toString(),
    signal: AbortSignal.timeout(15000),
  });
  const text = await r.text();
  let j = {};
  try { j = text ? JSON.parse(text) : {}; } catch { j = {}; }
  if (!r.ok) throw new Error(j.error_description || j.error || `Google token HTTP ${r.status}`);
  return j;
}

function applyToken(j) {
  const s = st();
  s.access_token = j.access_token;
  s.expires_at = Date.now() + (Number(j.expires_in) || 3600) * 1000 - 60000;
  if (j.refresh_token) s.refresh_token = j.refresh_token;
  if (j.scope) s.scopes = String(j.scope).split(/\s+/).filter(Boolean);
  save();
}

async function userInfo(accessToken) {
  try {
    const r = await fetch(USERINFO_URL, { headers: { authorization: `Bearer ${accessToken}` }, signal: AbortSignal.timeout(10000) });
    if (!r.ok) return {};
    return await r.json();
  } catch { return {}; }
}

export function beginAuth() {
  const s = st();
  if (!(s.clientId && s.clientSecret)) return { ok: false, error: 'Prima salva Client ID e Client secret, poi premi Collega Google.' };
  const now = Date.now();
  for (const [k, t] of authStates) if (now - t > 15 * 60 * 1000) authStates.delete(k);
  const state = crypto.randomBytes(16).toString('hex');
  authStates.set(state, now);
  const u = new URL(AUTH_URL);
  u.searchParams.set('client_id', s.clientId);
  u.searchParams.set('redirect_uri', redirectUri());
  u.searchParams.set('response_type', 'code');
  u.searchParams.set('scope', SCOPES.join(' '));
  u.searchParams.set('access_type', 'offline');
  u.searchParams.set('prompt', 'consent');
  u.searchParams.set('include_granted_scopes', 'true');
  u.searchParams.set('state', state);
  return { ok: true, url: u.toString(), redirectUri: redirectUri() };
}

export async function completeAuth(code, state) {
  const s = st();
  if (!code) return { ok: false, error: 'Google non ha mandato il codice di accesso' };
  if (!state || !authStates.has(state)) return { ok: false, error: 'Richiesta scaduta o non valida: torna su google.html e premi di nuovo Collega Google' };
  authStates.delete(state);
  try {
    const j = await tokenCall({
      code,
      client_id: s.clientId,
      client_secret: s.clientSecret,
      redirect_uri: redirectUri(),
      grant_type: 'authorization_code',
    });
    if (!j.refresh_token) return { ok: false, error: 'Google non ha dato il permesso di lunga durata (refresh token). Revoca l accesso e riprova.' };
    applyToken(j);
    const me = await userInfo(s.access_token);
    if (me.email) { s.email = me.email; save(); }
    updateIntegrations(true);
    logAction({ skill: 'google.connect', ok: true, message: `Collegato: ${s.email || 'Google'}` });
    return { ok: true, email: s.email || '' };
  } catch (e) {
    logAction({ skill: 'google.connect', ok: false, error: e.message });
    return { ok: false, error: e.message };
  }
}

export async function disconnect() {
  const s = st();
  const tok = s.refresh_token || s.access_token;
  if (tok) {
    try {
      await fetch(`${REVOKE_URL}?token=${encodeURIComponent(tok)}`, { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, signal: AbortSignal.timeout(10000) });
    } catch { /* revoca lato Google facoltativa: i token locali si cancellano comunque */ }
  }
  const keep = { clientId: s.clientId, clientSecret: s.clientSecret };
  S = keep;
  save();
  updateIntegrations(false);
  logAction({ skill: 'google.disconnect', ok: true, message: `Scollegato: ${s.email || ''}` });
  return { ok: true };
}

async function accessToken(force = false) {
  const s = st();
  if (!s.refresh_token) throw new Error('Google non è collegato: apri http://127.0.0.1:7777/google.html e premi Collega Google.');
  if (!force && s.access_token && s.expires_at > Date.now() + 5000) return s.access_token;
  const j = await tokenCall({
    refresh_token: s.refresh_token,
    client_id: s.clientId,
    client_secret: s.clientSecret,
    grant_type: 'refresh_token',
  });
  applyToken(j);
  return s.access_token;
}

async function apiFetch(url, { method = 'GET', body, retry = true } = {}) {
  const token = await accessToken();
  const r = await fetch(url, {
    method,
    headers: { authorization: `Bearer ${token}`, ...(body ? { 'content-type': 'application/json' } : {}) },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(20000),
  });
  const text = await r.text();
  let j = null;
  try { j = text ? JSON.parse(text) : null; } catch { j = null; }
  if (r.status === 401 && retry) {
    await accessToken(true);
    return apiFetch(url, { method, body, retry: false });
  }
  if (!r.ok) {
    const raw = j && (j.error?.message || j.error_description || j.error);
    const msg = typeof raw === 'string' ? raw : raw ? JSON.stringify(raw) : `Google HTTP ${r.status}`;
    const err = new Error(msg);
    err.status = r.status;
    throw err;
  }
  return j;
}

// ---------- Gmail ----------

const clean = s => String(s ?? '').replace(/[\r\n]+/g, ' ').trim();

function header(headers, name) {
  const h = (headers || []).find(x => String(x.name || '').toLowerCase() === name.toLowerCase());
  return h ? h.value : '';
}

function metaFrom(msg) {
  const h = msg.payload?.headers || [];
  const labels = msg.labelIds || [];
  return {
    id: msg.id,
    threadId: msg.threadId || '',
    from: header(h, 'From'),
    to: header(h, 'To'),
    subject: header(h, 'Subject'),
    date: header(h, 'Date'),
    snippet: String(msg.snippet || '').replace(/\s+/g, ' ').trim().slice(0, 240),
    unread: labels.includes('UNREAD'),
  };
}

// Gmail vuole le date come aaaa/mm/gg. Il modello scrive spesso aaaa-mm-gg e Gmail
// tratta il trattino come testo: la ricerca torna zero email e sembra che non ci sia nulla.
// Qui normalizzo le date e chiudo tra virgolette un nome con spazi ("-from:sebastiano mazzeo").
export function normalizeGmailQuery(query = '') {
  let q = String(query || '').trim();
  q = q.replace(/\b(before|after|older_than|newer_than):(\d{4})-(\d{1,2})-(\d{1,2})\b/gi,
    (_, op, y, m, d) => `${op}:${y}/${String(m).padStart(2, '0')}/${String(d).padStart(2, '0')}`);
  q = q.replace(/(^|\s)-(from|to|subject):([^:"'\s]+(?:\s+[^:"'\s]+)*)\s*$/i,
    (_, pre, field, value) => `${pre}-${field}:"${value.trim()}"`);
  return q.slice(0, 300);
}

// Filtri semplici per il modello: "tutte tranne X, più vecchie di N giorni".
export function gmailQuery({ query = '', older_than_days, newer_than_days, exclude_from } = {}) {
  const parts = [];
  const base = normalizeGmailQuery(query);
  if (base) parts.push(base);
  const older = Number(older_than_days);
  if (older > 0) parts.push(`older_than:${Math.round(older)}d`);
  const newer = Number(newer_than_days);
  if (newer > 0) parts.push(`newer_than:${Math.round(newer)}d`);
  const names = (Array.isArray(exclude_from) ? exclude_from : [exclude_from])
    .map(x => String(x || '').trim()).filter(Boolean);
  for (const name of names) parts.push(`-from:${/\s/.test(name) ? `"${name.replace(/"/g, '')}"` : name}`);
  return parts.join(' ').trim().slice(0, 300);
}

export async function gmailList({ query = '', max = 10, includeSpamTrash = false } = {}) {
  try {
    const n = Math.min(Math.max(Number(max) || 10, 1), 25);
    const u = new URL(`${GMAIL}/messages`);
    u.searchParams.set('maxResults', String(n));
    const q = normalizeGmailQuery(query);
    if (q) u.searchParams.set('q', q);
    if (includeSpamTrash) u.searchParams.set('includeSpamTrash', 'true');
    const list = await apiFetch(u.toString());
    const ids = (list.messages || []).map(m => m.id);
    const msgs = await Promise.all(ids.map(id => apiFetch(
      `${GMAIL}/messages/${encodeURIComponent(id)}?format=metadata&metadataHeaders=From&metadataHeaders=To&metadataHeaders=Subject&metadataHeaders=Date`,
    ).catch(() => null)));
    const emails = msgs.filter(Boolean).map(metaFrom);
    return { ok: true, count: emails.length, emails };
  } catch (e) {
    return { ok: false, error: `Gmail non risponde: ${e.message}` };
  }
}

function b64urlDecode(s) {
  return Buffer.from(String(s || '').replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8');
}

function stripHtml(html) {
  return String(html || '')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|li|tr|h[1-6])>/gi, '\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/[ \t]+/g, ' ')
    .replace(/\n\s*\n\s*\n+/g, '\n\n')
    .trim();
}

function collectParts(part, out) {
  if (!part) return;
  if (part.filename) out.attachments.push({ filename: part.filename, mime: part.mimeType || '', size: part.body?.size || 0 });
  const mime = part.mimeType || '';
  const data = part.body?.data;
  if (data && !part.filename) {
    if (mime === 'text/plain' && !out.text) out.text = b64urlDecode(data);
    else if (mime === 'text/html' && !out.html) out.html = b64urlDecode(data);
  }
  for (const p of part.parts || []) collectParts(p, out);
}

export async function gmailRead({ id } = {}) {
  if (!id) return { ok: false, error: 'Manca l id dell email' };
  try {
    const msg = await apiFetch(`${GMAIL}/messages/${encodeURIComponent(id)}?format=full`);
    const m = metaFrom(msg);
    const out = { text: '', html: '', attachments: [] };
    collectParts(msg.payload, out);
    if (!out.text && out.html) out.text = stripHtml(out.html);
    return {
      ok: true,
      email: {
        ...m,
        cc: header(msg.payload?.headers, 'Cc'),
        body: String(out.text || '').trim().slice(0, 12000),
        attachments: out.attachments,
      },
    };
  } catch (e) {
    return { ok: false, error: `Gmail non risponde: ${e.message}` };
  }
}

const encHeader = s => (/[^\x20-\x7e]/.test(String(s)) ? `=?UTF-8?B?${Buffer.from(String(s), 'utf8').toString('base64')}?=` : String(s));
const b64wrap = s => Buffer.from(s, 'utf8').toString('base64').replace(/.{1,76}/g, '$&\r\n');

// Costruisce il messaggio RFC 2822 (testo semplice, UTF-8).
export function buildRawEmail({ from, to, cc = '', bcc = '', subject, body, inReplyTo = '' }) {
  const lines = [];
  if (from) lines.push(`From: ${clean(from)}`);
  lines.push(`To: ${clean(to)}`);
  if (cc) lines.push(`Cc: ${clean(cc)}`);
  if (bcc) lines.push(`Bcc: ${clean(bcc)}`);
  if (inReplyTo) lines.push(`In-Reply-To: ${clean(inReplyTo)}`, `References: ${clean(inReplyTo)}`);
  lines.push(`Subject: ${encHeader(clean(subject))}`);
  lines.push('MIME-Version: 1.0');
  lines.push('Content-Type: text/plain; charset="UTF-8"');
  lines.push('Content-Transfer-Encoding: base64');
  lines.push('');
  lines.push(b64wrap(String(body ?? '').replace(/\r?\n/g, '\r\n')));
  return lines.join('\r\n');
}

const EMAIL_RE = /^[^@\s,;]+@[^@\s,;]+\.[^@\s,;]+$/;

// Da chiamare SOLO dopo la conferma dell'utente.
export async function gmailSend({ to, subject, body, cc = '', bcc = '' } = {}) {
  const s = st();
  if (!s.refresh_token) return { ok: false, error: 'Google non è collegato: apri http://127.0.0.1:7777/google.html e premi Collega Google.' };
  to = clean(to); subject = clean(subject);
  if (!EMAIL_RE.test(to)) return { ok: false, error: 'Indirizzo del destinatario non valido' };
  if (!subject) return { ok: false, error: 'Manca l oggetto' };
  try {
    const raw = buildRawEmail({ from: s.email || '', to, cc, bcc, subject, body });
    const r = await apiFetch(`${GMAIL}/messages/send`, { method: 'POST', body: { raw: Buffer.from(raw, 'utf8').toString('base64url') } });
    logAction({ skill: 'google.gmail_send', ok: true, confirmed: true, message: `A: ${to} · ${subject.slice(0, 80)}` });
    return { ok: true, id: r?.id || '', threadId: r?.threadId || '', to, subject, message: `Email inviata a ${to}` };
  } catch (e) {
    logAction({ skill: 'google.gmail_send', ok: false, error: e.message });
    return { ok: false, error: `Invio non riuscito: ${e.message}` };
  }
}

// ---------- Google Calendar ----------

function validIso(v) {
  if (!v) return null;
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

export async function calendarList({ timeMin, timeMax, max = 10, query = '' } = {}) {
  try {
    const n = Math.min(Math.max(Number(max) || 10, 1), 25);
    const now = Date.now();
    const min = validIso(timeMin) || new Date(now).toISOString();
    const maxd = validIso(timeMax) || new Date(now + 7 * 86400000).toISOString();
    const u = new URL(CAL);
    u.searchParams.set('timeMin', min);
    u.searchParams.set('timeMax', maxd);
    u.searchParams.set('singleEvents', 'true');
    u.searchParams.set('orderBy', 'startTime');
    u.searchParams.set('maxResults', String(n));
    if (query) u.searchParams.set('q', String(query).slice(0, 200));
    const r = await apiFetch(u.toString());
    const events = (r?.items || []).map(ev => ({
      id: ev.id,
      summary: ev.summary || '(senza titolo)',
      start: ev.start?.dateTime || ev.start?.date || '',
      end: ev.end?.dateTime || ev.end?.date || '',
      allDay: !ev.start?.dateTime,
      location: ev.location || '',
      description: String(ev.description || '').replace(/\s+/g, ' ').slice(0, 400),
      link: ev.htmlLink || '',
    }));
    return { ok: true, count: events.length, timeMin: min, timeMax: maxd, events };
  } catch (e) {
    return { ok: false, error: `Calendar non risponde: ${e.message}` };
  }
}

const hasOffset = s => /(z|[+-]\d\d:?\d\d)$/i.test(String(s || '').trim());
const nextDay = dateStr => {
  const d = new Date(dateStr + 'T00:00:00Z');
  d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().slice(0, 10);
};
const addHourLocal = dt => {
  const d = new Date(dt + 'Z');
  d.setUTCHours(d.getUTCHours() + 1);
  return d.toISOString().slice(0, 19);
};

function toEventTime(v) {
  const x = String(v || '').trim();
  if (!x) return null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(x)) return { date: x };
  const local = /^(\d{4}-\d{2}-\d{2})[T ](\d{2}):(\d{2})(?::(\d{2}))?$/.exec(x);
  if (local) return { dateTime: `${local[1]}T${local[2]}:${local[3]}:${local[4] || '00'}`, timeZone: 'Europe/Rome' };
  if (hasOffset(x)) {
    const d = new Date(x);
    if (Number.isNaN(d.getTime())) return null;
    return { dateTime: d.toISOString() };
  }
  return null;
}

// Da chiamare SOLO dopo la conferma dell'utente.
export async function calendarCreate({ summary, start, end, description = '', location = '' } = {}) {
  const s = st();
  if (!s.refresh_token) return { ok: false, error: 'Google non è collegato: apri http://127.0.0.1:7777/google.html e premi Collega Google.' };
  summary = clean(summary);
  if (!summary) return { ok: false, error: 'Manca il titolo dell evento' };
  const stObj = toEventTime(start);
  if (!stObj) return { ok: false, error: 'Data di inizio non valida: usa per esempio 2026-12-27T15:00:00' };
  let endObj = end ? toEventTime(end) : null;
  if (end && !endObj) return { ok: false, error: 'Data di fine non valida' };
  if (!endObj) {
    endObj = stObj.dateTime
      ? { dateTime: addHourLocal(stObj.dateTime), timeZone: 'Europe/Rome' }
      : { date: nextDay(stObj.date) };
  }
  const ev = { summary, start: stObj, end: endObj };
  if (String(description || '').trim()) ev.description = String(description).slice(0, 5000);
  if (String(location || '').trim()) ev.location = clean(location).slice(0, 300);
  try {
    const r = await apiFetch(CAL, { method: 'POST', body: ev });
    logAction({ skill: 'google.calendar_create', ok: true, confirmed: true, message: `${summary} · ${stObj.dateTime || stObj.date}` });
    return {
      ok: true,
      id: r?.id || '',
      summary,
      start: r?.start?.dateTime || r?.start?.date || stObj.dateTime || stObj.date,
      end: r?.end?.dateTime || r?.end?.date || endObj.dateTime || endObj.date,
      link: r?.htmlLink || '',
      message: `Evento creato: ${summary}`,
    };
  } catch (e) {
    logAction({ skill: 'google.calendar_create', ok: false, error: e.message });
    return { ok: false, error: `Evento non creato: ${e.message}` };
  }
}

// Da chiamare SOLO dopo la conferma dell'utente. Modifica un evento esistente del calendario principale.
export async function calendarUpdate({ id, summary, start, end, description, location } = {}) {
  const s = st();
  if (!s.refresh_token) return { ok: false, error: 'Google non è collegato: apri http://127.0.0.1:7777/google.html e premi Collega Google.' };
  const evId = clean(id);
  if (!evId) return { ok: false, error: 'Manca l id dell evento da modificare' };
  if (summary == null && start == null && end == null && description == null && location == null) return { ok: false, error: 'Niente da modificare' };
  try {
    const url = `${CAL}/${encodeURIComponent(evId)}`;
    const cur = await apiFetch(url);
    const ev = {
      summary: summary == null ? (cur.summary || '') : clean(summary).slice(0, 300),
      start: start == null ? cur.start : toEventTime(start),
      end: end == null ? cur.end : toEventTime(end),
    };
    if (!ev.start || !ev.end) return { ok: false, error: 'Data non valida: usa per esempio 2026-12-27T15:00:00' };
    if (description != null) ev.description = String(description).slice(0, 5000);
    else if (cur.description) ev.description = cur.description;
    if (location != null) ev.location = clean(location).slice(0, 300);
    else if (cur.location) ev.location = cur.location;
    const r = await apiFetch(url, { method: 'PUT', body: ev });
    logAction({ skill: 'google.calendar_update', ok: true, confirmed: true, message: `${r?.summary || ev.summary} · ${r?.start?.dateTime || r?.start?.date || ''}` });
    return {
      ok: true, id: r?.id || evId, summary: r?.summary || ev.summary,
      start: r?.start?.dateTime || r?.start?.date || '', end: r?.end?.dateTime || r?.end?.date || '',
      link: r?.htmlLink || '', message: `Evento aggiornato: ${r?.summary || ev.summary}`,
    };
  } catch (e) {
    logAction({ skill: 'google.calendar_update', ok: false, error: e.message });
    return { ok: false, error: `Evento non aggiornato: ${e.message}` };
  }
}

// ---------- YouTube ----------

function ytError(e) {
  const m = String(e && e.message || e);
  if (/insufficient|permission|scope|unauthorized|401|403/i.test(m)) {
    return `YouTube non autorizzato: apri http://127.0.0.1:7777/google.html e premi "Ricollega per YouTube". Dettaglio: ${m}`;
  }
  return `YouTube non risponde: ${m}`;
}

export async function youtubeChannel() {
  try {
    const r = await apiFetch(`${YT}/channels?part=snippet,statistics,contentDetails&mine=true`);
    const c = (r?.items || [])[0];
    if (!c) return { ok: false, error: 'Nessun canale YouTube trovato per questo account' };
    return {
      ok: true,
      channel: {
        id: c.id || '',
        title: c.snippet?.title || '',
        description: String(c.snippet?.description || '').replace(/\s+/g, ' ').slice(0, 300),
        subscribers: Number(c.statistics?.subscriberCount ?? 0),
        videos: Number(c.statistics?.videoCount ?? 0),
        views: Number(c.statistics?.viewCount ?? 0),
        uploadsPlaylist: c.contentDetails?.relatedPlaylists?.uploads || '',
        link: c.id ? `https://www.youtube.com/channel/${c.id}` : '',
      },
    };
  } catch (e) {
    return { ok: false, error: ytError(e) };
  }
}

// Ultimi video caricati sul canale dell utente, con stato e statistiche.
export async function youtubeVideos({ max = 10 } = {}) {
  const n = Math.min(Math.max(Number(max) || 10, 1), 25);
  try {
    const ch = await youtubeChannel();
    if (!ch.ok) return ch;
    const uploads = ch.channel.uploadsPlaylist;
    if (!uploads) return { ok: true, count: 0, videos: [] };
    const pl = await apiFetch(`${YT}/playlistItems?part=snippet&playlistId=${encodeURIComponent(uploads)}&maxResults=${n}`);
    const ids = (pl?.items || []).map(i => i.snippet?.resourceId?.videoId).filter(Boolean);
    if (!ids.length) return { ok: true, count: 0, videos: [] };
    const vids = await apiFetch(`${YT}/videos?part=snippet,status,statistics&id=${ids.join(',')}`);
    const videos = (vids?.items || []).map(v => ({
      id: v.id,
      title: v.snippet?.title || '',
      publishedAt: v.snippet?.publishedAt || '',
      privacy: v.status?.privacyStatus || '',
      views: Number(v.statistics?.viewCount ?? 0),
      likes: Number(v.statistics?.likeCount ?? 0),
      comments: Number(v.statistics?.commentCount ?? 0),
      link: v.id ? `https://www.youtube.com/watch?v=${v.id}` : '',
    }));
    return { ok: true, count: videos.length, videos };
  } catch (e) {
    return { ok: false, error: ytError(e) };
  }
}

// Cerca video pubblici su YouTube.
export async function youtubeSearch({ query = '', max = 10 } = {}) {
  const q = String(query || '').trim();
  if (!q) return { ok: false, error: 'Manca il testo da cercare' };
  const n = Math.min(Math.max(Number(max) || 10, 1), 25);
  try {
    const u = new URL(`${YT}/search`);
    u.searchParams.set('part', 'snippet');
    u.searchParams.set('type', 'video');
    u.searchParams.set('q', q.slice(0, 200));
    u.searchParams.set('maxResults', String(n));
    const r = await apiFetch(u.toString());
    const videos = (r?.items || []).map(i => ({
      videoId: i.id?.videoId || '',
      title: i.snippet?.title || '',
      channel: i.snippet?.channelTitle || '',
      publishedAt: i.snippet?.publishedAt || '',
      link: i.id?.videoId ? `https://www.youtube.com/watch?v=${i.id.videoId}` : '',
    })).filter(v => v.videoId);
    return { ok: true, count: videos.length, videos };
  } catch (e) {
    return { ok: false, error: ytError(e) };
  }
}

const VIDEO_MIME = {
  '.mp4': 'video/mp4', '.m4v': 'video/mp4', '.mov': 'video/quicktime', '.webm': 'video/webm',
  '.avi': 'video/x-msvideo', '.wmv': 'video/x-ms-wmv', '.mkv': 'video/x-matroska', '.flv': 'video/x-flv',
  '.mpeg': 'video/mpeg', '.mpg': 'video/mpeg', '.3gp': 'video/3gpp',
};
const MAX_UPLOAD_BYTES = 256 * 1024 * 1024;
const PRIVACY = ['private', 'unlisted', 'public'];

// Da chiamare SOLO dopo la conferma dell'utente. Di base carica in privato.
export async function youtubeUpload({ file, title, description = '', tags = [], privacy = 'private', categoryId = '22', mime = '' } = {}) {
  const s = st();
  if (!s.refresh_token) return { ok: false, error: 'Google non è collegato: apri http://127.0.0.1:7777/google.html e premi Collega Google.' };
  if (!hasYouTubeScope(s)) return { ok: false, error: 'YouTube non è autorizzato: apri http://127.0.0.1:7777/google.html e premi "Ricollega per YouTube".' };
  title = clean(title);
  if (!title) return { ok: false, error: 'Manca il titolo del video' };
  if (title.length > 100) title = title.slice(0, 100);
  const priv = String(privacy || 'private').toLowerCase();
  if (!PRIVACY.includes(priv)) return { ok: false, error: 'Privacy non valida: usa private, unlisted o public' };
  const full = path.resolve(String(file || ''));
  if (!file || !fs.existsSync(full) || !fs.statSync(full).isFile()) return { ok: false, error: `File video non trovato: ${full}` };
  const ext = path.extname(full).toLowerCase();
  const type = VIDEO_MIME[ext];
  if (!type) return { ok: false, error: 'Formato video non supportato: usa mp4, mov, webm, avi, wmv, mkv, flv, mpeg o 3gp' };
  const size = fs.statSync(full).size;
  if (!size) return { ok: false, error: 'Il file video è vuoto' };
  if (size > MAX_UPLOAD_BYTES) return { ok: false, error: 'Video troppo grande per ULTRON: massimo 256 MB' };
  const tagList = (Array.isArray(tags) ? tags : String(tags || '').split(','))
    .map(t => String(t || '').trim()).filter(Boolean).slice(0, 15);
  const meta = {
    snippet: {
      title,
      description: String(description || '').slice(0, 5000),
      ...(tagList.length ? { tags: tagList } : {}),
      categoryId: String(categoryId || '22'),
    },
    status: { privacyStatus: priv, selfDeclaredMadeForKids: false },
  };
  try {
    const buf = await fs.promises.readFile(full);
    const token = await accessToken();
    const init = await fetch(`${YT_UPLOAD}?uploadType=resumable&part=snippet,status`, {
      method: 'POST',
      headers: {
        authorization: `Bearer ${token}`,
        'content-type': 'application/json; charset=UTF-8',
        'x-upload-content-length': String(buf.length),
        'x-upload-content-type': mime || type,
      },
      body: JSON.stringify(meta),
      signal: AbortSignal.timeout(30000),
    });
    if (!init.ok) {
      const t = await init.text();
      let msg = `YouTube HTTP ${init.status}`;
      try { msg = JSON.parse(t)?.error?.message || msg; } catch { /* testo semplice */ }
      throw new Error(msg);
    }
    const location = init.headers?.get?.('location') || '';
    if (!location) throw new Error('YouTube non ha dato l indirizzo di caricamento');
    const up = await fetch(location, {
      method: 'PUT',
      headers: { authorization: `Bearer ${token}`, 'content-type': mime || type, 'content-length': String(buf.length) },
      body: buf,
      signal: AbortSignal.timeout(600000),
    });
    const text = await up.text();
    let j = {};
    try { j = text ? JSON.parse(text) : {}; } catch { j = {}; }
    if (!up.ok) throw new Error(j?.error?.message || `YouTube HTTP ${up.status}`);
    const id = j.id || '';
    logAction({ skill: 'google.youtube_upload', ok: true, confirmed: true, message: `${title} · ${priv}${id ? ' · ' + id : ''}` });
    return {
      ok: true, id, title, privacy: priv,
      link: id ? `https://www.youtube.com/watch?v=${id}` : '',
      message: `Video caricato su YouTube (${priv === 'private' ? 'privato' : priv === 'unlisted' ? 'non elencato' : 'pubblico'}): ${title}`,
    };
  } catch (e) {
    logAction({ skill: 'google.youtube_upload', ok: false, error: e.message });
    return { ok: false, error: `Caricamento non riuscito: ${ytError(e)}` };
  }
}

// Da chiamare SOLO dopo la conferma dell'utente. Modifica titolo, descrizione, tag o privacy.
export async function youtubeUpdate({ id, title, description, tags, privacy } = {}) {
  const s = st();
  if (!s.refresh_token) return { ok: false, error: 'Google non è collegato: apri http://127.0.0.1:7777/google.html e premi Collega Google.' };
  if (!hasYouTubeScope(s)) return { ok: false, error: 'YouTube non è autorizzato: apri http://127.0.0.1:7777/google.html e premi "Ricollega per YouTube".' };
  const vid = clean(id);
  if (!vid) return { ok: false, error: 'Manca l id del video' };
  const priv = privacy == null || privacy === '' ? null : String(privacy).toLowerCase();
  if (priv && !PRIVACY.includes(priv)) return { ok: false, error: 'Privacy non valida: usa private, unlisted o public' };
  if (title == null && description == null && tags == null && !priv) return { ok: false, error: 'Niente da modificare' };
  try {
    const cur = await apiFetch(`${YT}/videos?part=snippet,status&id=${encodeURIComponent(vid)}`);
    const v = (cur?.items || [])[0];
    if (!v) return { ok: false, error: 'Video non trovato sul canale' };
    const sn = v.snippet || {};
    const newTitle = title == null ? (sn.title || '') : clean(title).slice(0, 100);
    if (!newTitle) return { ok: false, error: 'Il titolo non può essere vuoto' };
    const tagList = tags == null ? (sn.tags || [])
      : (Array.isArray(tags) ? tags : String(tags).split(',')).map(t => String(t || '').trim()).filter(Boolean).slice(0, 15);
    const body = {
      id: vid,
      snippet: {
        title: newTitle,
        description: description == null ? (sn.description || '') : String(description).slice(0, 5000),
        categoryId: sn.categoryId || '22',
        ...(tagList.length ? { tags: tagList } : {}),
      },
      status: { privacyStatus: priv || v.status?.privacyStatus || 'private' },
    };
    const r = await apiFetch(`${YT}/videos?part=snippet,status`, { method: 'PUT', body });
    const outPriv = r?.status?.privacyStatus || body.status.privacyStatus;
    logAction({ skill: 'google.youtube_update', ok: true, confirmed: true, message: `${vid} · ${newTitle} · ${outPriv}` });
    return {
      ok: true, id: vid, title: r?.snippet?.title || newTitle, privacy: outPriv,
      link: `https://www.youtube.com/watch?v=${vid}`,
      message: `Video aggiornato (${outPriv}): ${r?.snippet?.title || newTitle}`,
    };
  } catch (e) {
    logAction({ skill: 'google.youtube_update', ok: false, error: e.message });
    return { ok: false, error: `Modifica non riuscita: ${ytError(e)}` };
  }
}

// Blocco da aggiungere al prompt: spiega al modello come usare Gmail, Calendar e YouTube.
export async function gmailListIds({ query = '', max = 50 } = {}) {
  const n = Math.min(Math.max(Number(max) || 50, 1), 10000);
  const q = normalizeGmailQuery(query);
  const ids = [];
  let pageToken = '';
  do {
    const u = new URL(`${GMAIL}/messages`);
    u.searchParams.set('maxResults', String(Math.min(500, n - ids.length)));
    if (q) u.searchParams.set('q', q);
    if (pageToken) u.searchParams.set('pageToken', pageToken);
    const list = await apiFetch(u.toString());
    for (const m of list.messages || []) if (m.id) ids.push(m.id);
    pageToken = list.nextPageToken || '';
  } while (pageToken && ids.length < n);
  return ids.slice(0, n);
}

// Da chiamare SOLO dopo la conferma dell'utente. Sposta le email nel Cestino (recuperabili 30 giorni).
export async function gmailTrash({ ids = [] } = {}) {
  const s = st();
  if (!s.refresh_token) return { ok: false, error: 'Google non è collegato: apri http://127.0.0.1:7777/google.html e premi Collega Google.' };
  if (!hasGmailModifyScope(s)) return { ok: false, error: 'Manca il permesso per eliminare email: apri http://127.0.0.1:7777/google.html e premi "Ricollega per Gmail".' };
  const list = [...new Set((Array.isArray(ids) ? ids : [ids]).map(x => String(x || '').trim()).filter(Boolean))].slice(0, 10000);
  if (!list.length) return { ok: false, error: 'Nessuna email da eliminare' };
  const done = [], failed = [];
  // batchModify sposta fino a 1000 email per chiamata: 5000 email in pochi secondi, non in ore.
  for (let i = 0; i < list.length; i += 1000) {
    const chunk = list.slice(i, i + 1000);
    try {
      await apiFetch(`${GMAIL}/messages/batchModify`, { method: 'POST', body: { ids: chunk, addLabelIds: ['TRASH'], removeLabelIds: ['INBOX'] } });
      for (const id of chunk) done.push({ id, ok: true });
    } catch {
      // Il blocco intero e' stato rifiutato: ripiego una per una, cosi' il resto passa.
      for (let j = 0; j < chunk.length; j += 5) {
        const res = await Promise.all(chunk.slice(j, j + 5).map(id => apiFetch(`${GMAIL}/messages/${encodeURIComponent(id)}/trash`, { method: 'POST' })
          .then(() => ({ id, ok: true })).catch(e => ({ id, ok: false, error: e.message }))));
        for (const r of res) (r.ok ? done : failed).push(r);
      }
    }
  }
  logAction({ skill: 'google.gmail_trash', ok: failed.length === 0, confirmed: true, message: `${done.length} email nel Cestino${failed.length ? `, ${failed.length} non riuscite` : ''}` });
  return {
    ok: done.length > 0,
    count: done.length,
    trashed: done.map(x => x.id),
    failed: failed.map(x => ({ id: x.id, error: x.error })),
    message: `${done.length} email spostate nel Cestino (recuperabili per 30 giorni)${failed.length ? `; ${failed.length} non riuscite: ${failed.slice(0, 3).map(x => x.error).join('; ')}` : ''}.`,
  };
}

// Contatti Google (People API): nome, telefono e email. Serve il permesso contacts.readonly.
export async function contactsList({ max = 1000 } = {}) {
  const s = st();
  if (!s.refresh_token) return { ok: false, needAuth: true, error: 'Google non è collegato: apri google.html e premi Collega Google.' };
  if (!hasContactsScope(s)) return { ok: false, needAuth: true, error: 'Manca il permesso dei contatti: apri google.html e premi Ricollega Google.' };
  try {
    const limit = Math.min(Math.max(Math.floor(Number(max) || 1000), 1), 2000);
    const rows = [];
    let pageToken = '';
    while (rows.length < limit) {
      const u = new URL('https://people.googleapis.com/v1/people/me/connections');
      u.searchParams.set('personFields', 'names,phoneNumbers,emailAddresses');
      u.searchParams.set('pageSize', String(Math.min(1000, limit - rows.length)));
      if (pageToken) u.searchParams.set('pageToken', pageToken);
      const j = await apiFetch(u.toString());
      for (const p of j.connections || []) {
        const name = (p.names || []).find(n => n.displayName)?.displayName || '';
        if (!name) continue;
        rows.push({
          name,
          phone: (p.phoneNumbers || [])[0]?.value || '',
          email: (p.emailAddresses || [])[0]?.value || '',
          note: '',
        });
      }
      pageToken = j.nextPageToken || '';
      if (!pageToken) break;
    }
    return { ok: true, rows: rows.slice(0, limit), count: Math.min(rows.length, limit) };
  } catch (e) {
    return { ok: false, error: `Contatti Google non disponibili: ${e.message}` };
  }
}

export function promptFor() {
  const s = status();
  if (!s.configured) {
    return 'Google (Gmail e Calendario) non è configurato. Se l utente vuole leggere o inviare email o gestire il calendario, digli di aprire http://127.0.0.1:7777/google.html, incollare Client ID e Client secret e premere Collega Google. Non usare il browser già loggato per leggere Gmail.';
  }
  if (!s.connected) {
    return 'Google è configurato ma non ancora collegato. Di all utente di aprire http://127.0.0.1:7777/google.html e premere Collega Google, poi accettare i permessi nella pagina di Google.';
  }
  return [
    `Google è collegato (account ${s.email || 'del capo'}): puoi usare Gmail e Google Calendar con l API ufficiale.`,
    '- gmail_list {"query": "ricerca Gmail, es. is:unread o from:mario newer_than:7d; vuoto = posta recente", "max": 10} — elenco email (mittente, oggetto, data, inizio del testo). Non modifica nulla.',
    '- gmail_read {"id": "id preso da gmail_list"} — testo completo di una email e nomi degli allegati. Non modifica nulla.',
    '- gmail_send {"to": "mario@esempio.it", "subject": "...", "body": "...", "cc": "facoltativo", "bcc": "facoltativo"} — invia una email. Il server chiede conferma all utente prima di inviare: non dire che è inviata finché non leggi ok.',
    'Per leggere, inviare o eliminare email e gestire il calendario usa SEMPRE questi tool gmail_* e calendar_*: le skill email.* elencate prima sono solo per riassunti, classifiche e promemoria.',
    ...(s.gmailWrite ? [
      '- gmail_trash {"older_than_days": 14, "exclude_from": "sebastiano mazzeo"} — il modo più semplice: sposta nel Cestino le email più vecchie di 14 giorni, tranne quelle di quel mittente. Puoi anche usare {"query": "ricerca Gmail", "max": 10000}, oppure {"ids": ["id da gmail_list", ...]}. Le date in Gmail si scrivono aaaa/mm/gg, non aaaa-mm-gg; un nome con spazi va tra virgolette (from:"sebastiano mazzeo"). Il server chiede conferma con il numero esatto e un anteprima: non dire che sono eliminate finché non leggi ok.',
    ] : [
      'NON puoi eliminare email: manca il permesso su questo collegamento Google. Non scrivere che elimini o hai eliminato email e non emettere action per farlo: rispondi all utente dicendogli di aprire http://127.0.0.1:7777/google.html e premere "Ricollega per Gmail", poi dare il consenso. Dopo il consenso potrai usare gmail_trash.',
    ]),
    '- calendar_list {"timeMin": "facoltativo ISO", "timeMax": "facoltativo ISO", "max": 10, "query": "facoltativo"} — prossimi eventi del calendario principale (senza date: da adesso ai prossimi 7 giorni).',
    '- calendar_create {"summary": "...", "start": "ISO, es. 2026-12-27T15:00:00 oppure 2026-12-27", "end": "facoltativo; senza = 1 ora dopo", "description": "facoltativo", "location": "facoltativo"} — crea un evento. Orari senza fuso = ora italiana. Il server chiede conferma prima di creare.',
    ...(s.youtube ? [
      '- youtube_channel {} — dati del canale YouTube dell utente (iscritti, numero video, visualizzazioni). Non modifica nulla.',
      '- youtube_videos {"max": 10} — ultimi video caricati sul canale con privacy, visualizzazioni, like e commenti. Non modifica nulla.',
      '- youtube_search {"query": "...", "max": 10} — cerca video pubblici su YouTube.',
      '- youtube_upload {"file": "percorso del video sul PC", "title": "...", "description": "...", "tags": ["..."], "privacy": "private|unlisted|public"} — carica un video sul canale. Carica in privato finché l utente non dà l OK per pubblicarlo (privacy private di base). Il server chiede conferma prima di caricare: non dire che è caricato finché non leggi ok. Video massimo 256 MB; formato mp4, mov, webm, avi, wmv, mkv, flv, mpeg o 3gp.',
      '- youtube_update {"id": "id del video", "title": "...", "description": "...", "tags": [...], "privacy": "private|unlisted|public"} — modifica titolo, descrizione, tag o privacy di un video del canale. Il server chiede conferma prima di modificare.',
    ] : [
      'YouTube non è ancora autorizzato su questo collegamento Google: se l utente vuole usare YouTube, digli di aprire http://127.0.0.1:7777/google.html e premere "Ricollega per YouTube".',
    ]),
  ].join('\n');
}
