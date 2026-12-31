// Email through IMAP (Gmail by default).
// memory/email.json: { "user": "tua@email.com", "pass": "password per le app" }
// Nothing here ever deletes for good: matching mail goes to the Trash folder, so the user can undo it.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ImapFlow } from 'imapflow';
import { simpleParser } from 'mailparser';
import nodemailer from 'nodemailer';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
export const CONFIG_FILE = path.join(ROOT, 'memory', 'email.json');

export function config() {
  let j;
  try { j = JSON.parse(fs.readFileSync(CONFIG_FILE, 'utf8')); } catch { return null; }
  if (!j || !j.user || !j.pass) return null;
  return {
    host: j.host || 'imap.gmail.com',
    port: Number(j.port) || 993,
    secure: j.secure !== false,
    user: String(j.user),
    pass: String(j.pass),
    smtpHost: j.smtpHost || 'smtp.gmail.com',
    smtpPort: Number(j.smtpPort) || 465,
    smtpSecure: j.smtpSecure !== false,
  };
}

export const NOT_CONFIGURED = {
  ok: false,
  error: 'Le email non sono collegate: manca memory/email.json. Esegui setup-email.bat (serve la password per le app di Google), poi riprova.',
};

async function withClient(fn) {
  const cfg = config();
  if (!cfg) return NOT_CONFIGURED;
  const client = new ImapFlow({ ...cfg, logger: false, socketTimeout: 20000 });
  try {
    await client.connect();
  } catch (e) {
    return { ok: false, error: `Non riesco a collegarmi alla posta (${cfg.user}): ${e.message}` };
  }
  try {
    return await fn(client);
  } catch (e) {
    return { ok: false, error: `Errore della posta: ${e.message}` };
  } finally {
    try { await client.logout(); } catch {}
  }
}

const addr = a => (a && a.name ? `${a.name} <${a.address}>` : (a && a.address) || '');
const norm = t => String(t || '').toLowerCase();

/** The readable text of an HTML body, when the email has no plain-text part. */
export function htmlToText(html) {
  return String(html)
    .replace(/<(script|style)[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|li|tr|h[1-6]|blockquote)>/gi, '\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ').replace(/&amp;/gi, '&').replace(/&lt;/gi, '<').replace(/&gt;/gi, '>').replace(/&quot;/gi, '"').replace(/&#39;/gi, "'")
    .replace(/[ \t]+\n/g, '\n');
}

/** Mailboxes with their special-use flags, so Trash is found whatever the server calls it. */
async function trashPath(client) {
  const list = await client.list();
  const t = list.find(m => (m.specialUse || '').includes('\\Trash'))
    || list.find(m => /^(trash|deleted|cestino|papelera)$/i.test(m.path.split(/[/.]/).pop()))
    || list.find(m => /trash|cestino/i.test(m.path));
  return t ? t.path : null;
}

async function collect(client, { mailbox = 'INBOX', unread = false, limit = 50 }) {
  await client.mailboxOpen(mailbox);
  const total = client.mailbox.exists || 0;
  const emails = [];
  if (!total) return { total, emails };
  const from = Math.max(1, total - Math.max(limit, 1) * 4 + 1);
  for await (const m of client.fetch(`${from}:*`, { uid: true, envelope: true, internalDate: true, flags: true })) {
    if (unread && m.flags && m.flags.has('\\Seen')) continue;
    emails.push({
      uid: m.uid,
      from: addr(m.envelope?.from?.[0]),
      subject: m.envelope?.subject || '(senza oggetto)',
      date: (m.internalDate || m.envelope?.date || new Date()).toISOString().slice(0, 16).replace('T', ' '),
      unread: !m.flags?.has('\\Seen'),
    });
  }
  // Newest last from IMAP: show newest first.
  return { total, emails: emails.reverse() };
}

let lastCheck = null;

/** Is the mailbox connected right now? Cached for a minute, so the window can ask often. */
export async function checkEmail({ force = false } = {}) {
  const cfg = config();
  if (!cfg) return { ok: false, configured: false, user: null, error: NOT_CONFIGURED.error };
  if (!force && lastCheck && Date.now() - lastCheck.t < 60000) return lastCheck.v;
  const r = await listEmails({ limit: 1 });
  const v = { ok: !!r.ok, configured: true, user: cfg.user, total: r.total ?? null, error: r.ok ? '' : r.error };
  lastCheck = { t: Date.now(), v };
  return v;
}

export async function listEmails({ limit = 15, mailbox = 'INBOX', unread = false } = {}) {
  const n = Math.max(1, Math.min(50, Number(limit) || 15));
  return withClient(async client => {
    const { total, emails: all } = await collect(client, { mailbox, unread, limit: n });
    const emails = all.slice(0, n);
    if (!emails.length) return { ok: true, count: 0, total: total || 0, emails, message: 'Nessuna email da mostrare.' };
    return {
      ok: true,
      count: emails.length,
      total: total || emails.length,
      emails,
      message: `${emails.length} email${unread ? ' non lette' : ''} in ${mailbox}: ${emails.map(e => `"${e.subject}" da ${e.from}`).join('; ')}`,
    };
  });
}

/**
 * Reads one email in full: the text of the body, not just sender and subject.
 * Pick it by uid, or by sender/subject; index 0 is the newest match.
 */
export async function readEmail({ uid, from, subject, index = 0, mailbox = 'INBOX', maxChars = 4000 } = {}) {
  from = String(from || '').trim();
  subject = String(subject || '').trim();
  const i = Math.max(0, Math.min(9, Number(index) || 0));
  return withClient(async client => {
    const { emails } = await collect(client, { mailbox, limit: 20 });
    let pick;
    if (uid) pick = emails.find(e => String(e.uid) === String(uid));
    else {
      const hits = emails.filter(e =>
        (!from || norm(e.from).includes(norm(from))) &&
        (!subject || norm(e.subject).includes(norm(subject))));
      pick = hits[i];
    }
    if (!pick) return { ok: false, error: from || subject ? `Non trovo un'email che corrisponde a "${from || subject}".` : 'La casella \u00e8 vuota.' };
    let source = null;
    for await (const m of client.fetch(String(pick.uid), { uid: true, source: true }, { uid: true })) source = m.source;
    if (!source) return { ok: false, error: "Non riesco a scaricare il testo di quell'email." };
    const mail = await simpleParser(source);
    let text = String(mail.text || '').trim();
    if (!text && mail.html) text = htmlToText(mail.html);
    text = text.replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
    const truncated = text.length > maxChars;
    return {
      ok: true,
      uid: pick.uid,
      from: pick.from,
      subject: mail.subject || pick.subject,
      date: pick.date,
      text: text.slice(0, maxChars),
      truncated,
      message: `Email da ${pick.from}, oggetto "${mail.subject || pick.subject}" (${pick.date}).`,
    };
  });
}

/**
 * Sends one email. confirm({ to, subject, text }) must say yes before anything leaves the PC.
 */
export async function sendEmail({ to, subject, text, cc, confirm } = {}) {
  const cfg = config();
  if (!cfg) return NOT_CONFIGURED;
  const recipients = String(to || '').split(/[,;]/).map(s => s.trim()).filter(Boolean);
  if (!recipients.length) return { ok: false, error: 'A chi devo scrivere? Serve un indirizzo email.' };
  const bad = recipients.filter(a => !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(a));
  if (bad.length) return { ok: false, error: `Indirizzo non valido: ${bad.join(', ')}` };
  subject = String(subject || '').trim();
  text = String(text || '').trim();
  if (!text) return { ok: false, error: 'Cosa devo scrivere? Serve il testo.' };
  if (typeof confirm === 'function' && !(await confirm({ to: recipients, subject, text }))) {
    return { ok: false, error: "L'utente non ha autorizzato l'invio" };
  }
  try {
    const transport = nodemailer.createTransport({
      host: cfg.smtpHost, port: cfg.smtpPort, secure: cfg.smtpSecure,
      auth: { user: cfg.user, pass: cfg.pass },
      connectionTimeout: 20000,
    });
    const info = await transport.sendMail({
      from: cfg.user,
      to: recipients.join(', '),
      cc: cc ? String(cc) : undefined,
      subject: subject || '(senza oggetto)',
      text,
    });
    return { ok: true, message: `Email inviata a ${recipients.join(', ')}.`, messageId: info.messageId };
  } catch (e) {
    return { ok: false, error: `Invio non riuscito: ${e.message}` };
  }
}

/**
 * Moves the emails that match the filters to the Trash folder.
 * At least one filter is required, unless all: true. confirm(filters, emails) must say yes.
 */
export async function deleteEmails({ from, subject, olderThanDays, limit = 20, all = false, confirm } = {}) {
  from = String(from || '').trim();
  subject = String(subject || '').trim();
  const days = Number(olderThanDays) || 0;
  const max = Math.max(1, Math.min(100, Number(limit) || 20));
  if (!from && !subject && !days && !all) {
    return { ok: false, error: 'Dimmi quali email: un mittente (from), un oggetto (subject), un limite di giorni (older_than_days), oppure all: true.' };
  }
  return withClient(async client => {
    const emails = (await collect(client, { limit: max })).emails.slice(0, max);
    const cutoff = days ? Date.now() - days * 86400e3 : 0;
    const hits = emails.filter(e =>
      (!from || norm(e.from).includes(norm(from))) &&
      (!subject || norm(e.subject).includes(norm(subject))) &&
      (!cutoff || Date.parse(e.date.replace(' ', 'T')) < cutoff));
    if (!hits.length) return { ok: true, count: 0, message: 'Nessuna email corrisponde: non ho cancellato niente.' };
    if (typeof confirm === 'function' && !(await confirm(hits))) {
      return { ok: false, error: "L'utente non ha autorizzato la cancellazione" };
    }
    const trash = await trashPath(client);
    if (!trash) return { ok: false, error: 'Non trovo la cartella del cestino: non ho cancellato niente.' };
    await client.messageMove(hits.map(e => e.uid).join(','), trash, { uid: true });
    return {
      ok: true,
      count: hits.length,
      deleted: hits.map(e => ({ from: e.from, subject: e.subject, date: e.date })),
      message: `${hits.length} email spostate nel cestino (${trash}).`,
    };
  });
}
