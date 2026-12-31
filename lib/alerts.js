// Avvisi urgenti su Telegram e WhatsApp. Le chiavi restano sul PC in memory/alerts.json
// (ignorato da Git). Se non sono configurati, non fanno nulla.
import fs from 'node:fs';
import path from 'node:path';
import { memDir } from '../skills/log.js';

const FILE = () => path.join(memDir(), 'alerts.json');

function read() {
  try { return JSON.parse(fs.readFileSync(FILE(), 'utf8')) || {}; } catch { return {}; }
}
function save(c) {
  try {
    fs.mkdirSync(memDir(), { recursive: true });
    fs.writeFileSync(FILE(), JSON.stringify(c, null, 2), 'utf8');
  } catch { /* gli avvisi non devono mai rompere il server */ }
}

export function status() {
  const c = read();
  const t = c.telegram || {}, w = c.whatsapp || {};
  return {
    telegram: { on: !!(t.botToken && t.chatId), chatId: t.chatId || '' },
    whatsapp: { on: !!(w.token && w.phoneNumberId && w.to), to: w.to || '' },
  };
}

export function configure({ telegram, whatsapp, clear } = {}) {
  if (clear) {
    save({});
    return { ok: true, cleared: true, ...status() };
  }
  const c = read();
  if (telegram && typeof telegram === 'object') {
    const cur = c.telegram || {};
    c.telegram = {
      botToken: String(telegram.botToken ?? '').trim() || cur.botToken || '',
      chatId: String(telegram.chatId ?? '').trim() || cur.chatId || '',
    };
    if (!c.telegram.botToken && !c.telegram.chatId) delete c.telegram;
  }
  if (whatsapp && typeof whatsapp === 'object') {
    const cur = c.whatsapp || {};
    c.whatsapp = {
      token: String(whatsapp.token ?? '').trim() || cur.token || '',
      phoneNumberId: String(whatsapp.phoneNumberId ?? '').trim() || cur.phoneNumberId || '',
      to: String(whatsapp.to ?? '').trim() || cur.to || '',
    };
    if (!c.whatsapp.token && !c.whatsapp.phoneNumberId && !c.whatsapp.to) delete c.whatsapp;
  }
  save(c);
  return { ok: true, ...status() };
}

// Manda il testo sui canali configurati. Restituisce l'esito per canale.
export async function sendUrgent(text) {
  const c = read();
  const msg = String(text || '').slice(0, 900);
  const out = [];
  const t = c.telegram || {};
  if (t.botToken && t.chatId && msg) {
    try {
      const r = await fetch(`https://api.telegram.org/bot${t.botToken}/sendMessage`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ chat_id: t.chatId, text: msg }),
        signal: AbortSignal.timeout(10000),
      });
      out.push({ channel: 'telegram', ok: r.ok });
    } catch (e) { out.push({ channel: 'telegram', ok: false, error: e.message }); }
  }
  const w = c.whatsapp || {};
  if (w.token && w.phoneNumberId && w.to && msg) {
    try {
      const r = await fetch(`https://graph.facebook.com/v21.0/${encodeURIComponent(w.phoneNumberId)}/messages`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', authorization: `Bearer ${w.token}` },
        body: JSON.stringify({ messaging_product: 'whatsapp', to: String(w.to).replace(/\D/g, ''), type: 'text', text: { body: msg } }),
        signal: AbortSignal.timeout(10000),
      });
      out.push({ channel: 'whatsapp', ok: r.ok });
    } catch (e) { out.push({ channel: 'whatsapp', ok: false, error: e.message }); }
  }
  return out;
}
