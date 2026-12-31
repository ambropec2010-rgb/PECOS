// Collegamento locale all'account Klipflix (https://klipflix.com/app/clipper).
// Il login avviene una volta nella finestra Chrome dedicata: la sessione resta in
// workspace/klipflix-profile (ignorato da Git). Nessuna password salvata da ULTRON.
// Il controllo apre la stessa finestra in modo invisibile e legge cosa mostra la pagina.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn, execFile } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { WebSocket } from 'ws';
import { memDir } from '../skills/log.js';

const URL_CLIPPER = 'https://klipflix.com/app/clipper';
const STATE_FILE = () => path.join(memDir(), 'klipflix.json');
const PROFILE_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'workspace', 'klipflix-profile');

const sleep = ms => new Promise(r => setTimeout(r, ms));

function chromePath() {
  const cands = process.platform === 'win32'
    ? [
        path.join(process.env.ProgramFiles || 'C:\\Program Files', 'Google', 'Chrome', 'Application', 'chrome.exe'),
        path.join(process.env['ProgramFiles(x86)'] || 'C:\\Program Files (x86)', 'Google', 'Chrome', 'Application', 'chrome.exe'),
        path.join(process.env.LOCALAPPDATA || '', 'Google', 'Chrome', 'Application', 'chrome.exe'),
      ]
    : process.platform === 'darwin'
      ? ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome']
      : ['/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser'];
  return cands.find(p => p && fs.existsSync(p)) || '';
}

function readState() {
  try { return JSON.parse(fs.readFileSync(STATE_FILE(), 'utf8')) || {}; } catch { return {}; }
}
function saveState(s) {
  try {
    fs.mkdirSync(memDir(), { recursive: true });
    fs.writeFileSync(STATE_FILE(), JSON.stringify(s, null, 2), 'utf8');
  } catch { /* lo stato non deve mai rompere il server */ }
}

export function status() {
  const s = readState();
  return {
    connected: !!s.connected,
    checkedAt: s.checkedAt || null,
    url: s.url || URL_CLIPPER,
    title: s.title || '',
    summary: s.summary || '',
    text: s.text || '',
    lastError: s.lastError || '',
    hasChrome: !!chromePath(),
    profileDir: PROFILE_DIR,
  };
}

let busy = false;

// Apre la finestra Chrome dedicata: l'utente accede a Klipflix una sola volta.
export function openLogin() {
  const bin = chromePath();
  if (!bin) return { ok: false, error: 'Chrome non trovato su questo PC' };
  try {
    fs.mkdirSync(PROFILE_DIR, { recursive: true });
    const p = spawn(bin, [`--user-data-dir=${PROFILE_DIR}`, '--no-first-run', '--no-default-browser-check', '--window-size=1280,900', URL_CLIPPER], { detached: true, stdio: 'ignore' });
    p.unref();
    return { ok: true, message: 'Finestra Klipflix aperta: accedi con il tuo account, poi premi Controlla ora.' };
  } catch (e) {
    return { ok: false, error: e.message };
  }
}

function killTree(proc) {
  if (!proc || !proc.pid) return;
  try {
    if (process.platform === 'win32') execFile('taskkill', ['/pid', String(proc.pid), '/T', '/F'], () => {});
    else proc.kill('SIGKILL');
  } catch {}
}

// Apre Klipflix in Chrome invisibile con il profilo dell'utente e legge la pagina.
export async function check() {
  if (busy) return { ok: false, error: 'Controllo Klipflix già in corso' };
  const bin = chromePath();
  if (!bin) return { ok: false, error: 'Chrome non trovato su questo PC' };
  busy = true;
  const port = 9340 + Math.floor(Math.random() * 40);
  let chrome = null, ws = null;
  try {
    fs.mkdirSync(PROFILE_DIR, { recursive: true });
    chrome = spawn(bin, [
      '--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${PROFILE_DIR}`,
      '--no-first-run', '--no-default-browser-check', '--disable-gpu', '--window-size=1400,1000', 'about:blank',
    ], { stdio: 'ignore', windowsHide: true });
    let target = null;
    for (let i = 0; i < 40 && !target; i++) {
      await sleep(500);
      try {
        const list = await (await fetch(`http://127.0.0.1:${port}/json`)).json();
        target = list.find(t => t.type === 'page');
      } catch {}
    }
    if (!target) throw new Error('Chrome non risponde (profilo occupato? Chiudi la finestra Klipflix e riprova)');
    ws = new WebSocket(target.webSocketDebuggerUrl);
    await new Promise((res, rej) => { ws.on('open', res); ws.on('error', rej); });
    let id = 0;
    const pending = new Map();
    ws.on('message', d => {
      const m = JSON.parse(d.toString());
      if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
    });
    const send = (method, params = {}) => new Promise((res, rej) => {
      const i = ++id;
      const timer = setTimeout(() => { pending.delete(i); rej(new Error(`timeout ${method}`)); }, 20000);
      pending.set(i, m => { clearTimeout(timer); res(m); });
      ws.send(JSON.stringify({ id: i, method, params }));
    });
    const ev = async expr => {
      const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
      return r.result?.result?.value;
    };
    await send('Page.enable');
    await send('Runtime.enable');
    await send('Page.navigate', { url: URL_CLIPPER });
    let page = null;
    for (let i = 0; i < 20; i++) {
      await sleep(1000);
      page = await ev(`JSON.stringify({ url: location.href, title: document.title, text: (document.body ? document.body.innerText : '').slice(0, 8000) })`).catch(() => null);
      if (!page) continue;
      const p = JSON.parse(page);
      const txt = String(p.text || '');
      if (/\/accedi|\/login/i.test(p.url)) break;
      if (txt.length > 120 && /esci|disconnetti|guadagni|saldo|clip|profilo|impostazioni/i.test(txt)) break;
    }
    if (!page) throw new Error('Pagina Klipflix non caricata');
    const p = JSON.parse(page);
    const text = String(p.text || '').replace(/\n{3,}/g, '\n\n').trim();
    const loginPage = /\/accedi|\/login|\/signin/i.test(p.url) || (/accedi/i.test(text) && /password|email/i.test(text) && text.length < 400);
    const connected = !loginPage && /klipflix\.com\/app/i.test(p.url);
    const summary = connected
      ? `Account collegato. Pagina: ${p.title || 'Klipflix'}.`
      : 'Non collegato: apri la finestra Klipflix e accedi con il tuo account.';
    const state = { connected, checkedAt: Date.now(), url: p.url || URL_CLIPPER, title: p.title || '', summary, text: text.slice(0, 8000), lastError: '' };
    saveState(state);
    return { ok: true, ...status() };
  } catch (e) {
    const prev = readState();
    saveState({ ...prev, lastError: e.message, checkedAt: Date.now() });
    return { ok: false, error: e.message, ...status() };
  } finally {
    busy = false;
    try { ws?.close(); } catch {}
    killTree(chrome);
  }
}
