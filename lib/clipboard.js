// Cronologia Appunti (#47): tiene in memoria gli ultimi 30 testi copiati sul PC, ricercabili al volo.
import { execFile } from 'node:child_process';

const IS_WIN = process.platform === 'win32';
const MAX_ITEMS = 30;
const ITEMS = []; // { id, text, t }
let seq = 0;
let lastText = '';
let timer = null;

function readOsClipboard() {
  return new Promise(resolve => {
    const cmd = IS_WIN ? 'powershell' : (process.platform === 'darwin' ? 'pbpaste' : 'xclip');
    const args = IS_WIN
      ? ['-NoProfile', '-Command', '[Console]::OutputEncoding=[Text.Encoding]::UTF8; Get-Clipboard -Raw']
      : (process.platform === 'darwin' ? [] : ['-o', '-selection', 'clipboard']);
    execFile(cmd, args, { windowsHide: true, timeout: 2000, maxBuffer: 512 * 1024 }, (err, stdout) => {
      resolve(err ? '' : String(stdout || '').trim());
    });
  });
}

export function pushClipboard(text) {
  const clean = String(text || '').trim();
  if (!clean || clean === lastText || clean.length > 4000) return false;
  lastText = clean;
  const idx = ITEMS.findIndex(x => x.text === clean);
  if (idx >= 0) ITEMS.splice(idx, 1);
  ITEMS.unshift({ id: ++seq, text: clean, t: Date.now() });
  if (ITEMS.length > MAX_ITEMS) ITEMS.length = MAX_ITEMS;
  return true;
}

export function listClipboard(query = '') {
  const q = String(query || '').trim().toLowerCase();
  return q ? ITEMS.filter(x => x.text.toLowerCase().includes(q)) : [...ITEMS];
}

export function clearClipboardHistory() {
  ITEMS.length = 0;
  lastText = '';
}

export function startClipboardWatcher(intervalMs = 4000) {
  if (timer) return;
  const poll = async () => {
    const txt = await readOsClipboard();
    if (txt) pushClipboard(txt);
  };
  poll().catch(() => {});
  timer = setInterval(() => { poll().catch(() => {}); }, intervalMs);
  if (timer.unref) timer.unref();
}

export function stopClipboardWatcher() {
  if (timer) { clearInterval(timer); timer = null; }
}
