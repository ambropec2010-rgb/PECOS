// Backup locale cifrato della cartella memory/: una copia al giorno in memory/backups/AAAA-MM-GG.
// Ogni file e' cifrato con AES-256-GCM.
// Formato v2 (ULTRONBK2): se la chiave arriva da passphrase (ULTRON_BACKUP_KEY), usa scrypt con salt casuale.
// Compatibile in lettura anche con i backup precedenti v1 (ULTRONBK1).
// Con ULTRON_BACKUP_DIR o "extraDir" in memory/backup.json la copia va anche su un'altra cartella o unita'.
// Tiene le ultime 14 copie. Nessuna dipendenza esterna.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { writeFileAtomicSync, writeJsonAtomicSync } from './atomic.js';

const KEEP = 14;
const MAX_FILE = 50 * 1024 * 1024;
const MAGIC_V1 = Buffer.from('ULTRONBK1', 'ascii');
const MAGIC_V2 = Buffer.from('ULTRONBK2', 'ascii');
const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;

function keyFile(memDir) { return path.join(memDir, '.backup-key'); }

function derivePassphraseKey(passphrase, salt) {
  return crypto.scryptSync(String(passphrase), salt, 32, { N: 16384, r: 8, p: 1 });
}

// Chiave di 32 byte: da password/env oppure dal file locale generato una volta.
export function backupKey(memDir) {
  const envKey = process.env.ULTRON_BACKUP_KEY;
  if (envKey && String(envKey).trim()) {
    const raw = String(envKey).trim();
    const buf = crypto.createHash('sha256').update(raw).digest();
    buf._passphrase = raw;
    return buf;
  }
  try {
    const hex = fs.readFileSync(keyFile(memDir), 'utf8').trim();
    if (/^[0-9a-f]{64}$/i.test(hex)) return Buffer.from(hex, 'hex');
  } catch {}
  const key = crypto.randomBytes(32);
  try { writeFileAtomicSync(keyFile(memDir), key.toString('hex'), { encoding: 'utf8', mode: 0o600 }); } catch {}
  return key;
}

export function encryptBuffer(buf, key) {
  const iv = crypto.randomBytes(12);
  // Se la chiave deriva da una passphrase, cifra in v2 con salt casuale + scrypt.
  if (key && key._passphrase) {
    const salt = crypto.randomBytes(16);
    const derived = derivePassphraseKey(key._passphrase, salt);
    const c = crypto.createCipheriv('aes-256-gcm', derived, iv);
    const enc = Buffer.concat([c.update(buf), c.final()]);
    return Buffer.concat([MAGIC_V2, salt, iv, c.getAuthTag(), enc]);
  }
  const c = crypto.createCipheriv('aes-256-gcm', key, iv);
  const enc = Buffer.concat([c.update(buf), c.final()]);
  return Buffer.concat([MAGIC_V1, iv, c.getAuthTag(), enc]);
}

export function decryptBuffer(data, key) {
  const m = MAGIC_V1.length;
  if (data.length >= m + 44 && data.subarray(0, m).equals(MAGIC_V2)) {
    const salt = data.subarray(m, m + 16);
    const iv = data.subarray(m + 16, m + 28);
    const tag = data.subarray(m + 28, m + 44);
    const enc = data.subarray(m + 44);
    const k = key && key._passphrase ? derivePassphraseKey(key._passphrase, salt) : key;
    const d = crypto.createDecipheriv('aes-256-gcm', k, iv);
    d.setAuthTag(tag);
    return Buffer.concat([d.update(enc), d.final()]);
  }
  if (data.length < m + 28 || !data.subarray(0, m).equals(MAGIC_V1)) throw new Error('Non è un backup ULTRON');
  const iv = data.subarray(m, m + 12), tag = data.subarray(m + 12, m + 28), enc = data.subarray(m + 28);
  const d = crypto.createDecipheriv('aes-256-gcm', key, iv);
  d.setAuthTag(tag);
  return Buffer.concat([d.update(enc), d.final()]);
}

// Cartella in piu' per la copia (altra unita' o cartella cloud locale).
export function backupExtraDir(memDir) {
  if (process.env.ULTRON_BACKUP_DIR) return String(process.env.ULTRON_BACKUP_DIR);
  try {
    const j = JSON.parse(fs.readFileSync(path.join(memDir, 'backup.json'), 'utf8'));
    return j && typeof j.extraDir === 'string' ? j.extraDir : '';
  } catch { return ''; }
}
export function setBackupExtraDir(memDir, dir) {
  const d = String(dir || '').trim();
  try {
    if (d) fs.mkdirSync(d, { recursive: true });
    writeJsonAtomicSync(path.join(memDir, 'backup.json'), { extraDir: d });
    return { ok: true, extraDir: d };
  } catch (e) { return { ok: false, error: e.message }; }
}

function prune(root) {
  let all = [];
  try { all = fs.readdirSync(root, { withFileTypes: true }).filter(e => e.isDirectory()).map(e => e.name).sort(); } catch { return; }
  for (const old of all.slice(0, Math.max(0, all.length - KEEP))) {
    try { fs.rmSync(path.join(root, old), { recursive: true, force: true }); } catch {}
  }
}

export function backupMemory(memDir, { force = false } = {}) {
  const root = path.join(memDir, 'backups');
  const day = new Date().toLocaleDateString('sv-SE');
  const dir = path.join(root, day);
  const key = backupKey(memDir);
  if (!force && fs.existsSync(path.join(dir, '.done'))) return { ok: true, skipped: true, dir, day };
  fs.mkdirSync(dir, { recursive: true });
  let files = 0;
  for (const name of fs.readdirSync(memDir)) {
    if (name === 'backups' || name === '.backup-key' || name.endsWith('.tmp')) continue;
    const src = path.join(memDir, name);
    let st;
    try { st = fs.statSync(src); } catch { continue; }
    if (!st.isFile() || st.size > MAX_FILE) continue;
    try {
      writeFileAtomicSync(path.join(dir, `${name}.enc`), encryptBuffer(fs.readFileSync(src), key), null);
      files++;
    } catch {}
  }
  writeFileAtomicSync(path.join(dir, '.done'), new Date().toISOString());
  prune(root);
  // Copia in piu' su un'altra cartella o unita', se configurata.
  const extra = backupExtraDir(memDir);
  let copied = false;
  if (extra) {
    try {
      const dst = path.join(extra, 'ULTRON-backup', day);
      fs.mkdirSync(dst, { recursive: true });
      for (const f of fs.readdirSync(dir)) fs.copyFileSync(path.join(dir, f), path.join(dst, f));
      prune(path.join(extra, 'ULTRON-backup'));
      copied = true;
    } catch {}
  }
  return { ok: true, dir, day, files, encrypted: true, copied, extraDir: extra || null };
}

export function listBackups(memDir) {
  try {
    return fs.readdirSync(path.join(memDir, 'backups'), { withFileTypes: true }).filter(e => e.isDirectory()).map(e => e.name).sort().reverse();
  } catch { return []; }
}

// Ripristina una copia del giorno indicato dentro memory/.
export function restoreBackup(memDir, day) {
  if (!DAY_RE.test(String(day || ''))) return { ok: false, error: 'Data del backup non valida' };
  const dir = path.join(memDir, 'backups', String(day));
  if (!fs.existsSync(dir)) return { ok: false, error: 'Backup non trovato' };
  const key = backupKey(memDir);
  let files = 0;
  try {
    for (const name of fs.readdirSync(dir)) {
      if (!name.endsWith('.enc')) continue;
      const plain = Buffer.from(decryptBuffer(fs.readFileSync(path.join(dir, name)), key));
      writeFileAtomicSync(path.join(memDir, name.slice(0, -4)), plain, null);
      files++;
    }
  } catch (e) { return { ok: false, error: `Ripristino non riuscito: ${e.message}` }; }
  return { ok: true, day: String(day), files };
}

// #97: Elenco file contenuti in un singolo backup cifrato e ripristino selettivo di un solo file.
export function listBackupFiles(memDir, day) {
  if (!DAY_RE.test(String(day || ''))) return [];
  const dir = path.join(memDir, 'backups', String(day));
  try {
    return fs.readdirSync(dir).filter(n => n.endsWith('.enc')).map(n => n.slice(0, -4)).sort();
  } catch { return []; }
}

export function restoreBackupFile(memDir, day, fileName) {
  if (!DAY_RE.test(String(day || ''))) return { ok: false, error: 'Data del backup non valida' };
  const clean = path.basename(String(fileName || '').trim());
  if (!clean || clean !== String(fileName || '').trim() || clean.includes('..')) {
    return { ok: false, error: 'Nome file non valido' };
  }
  const src = path.join(memDir, 'backups', String(day), `${clean}.enc`);
  if (!fs.existsSync(src)) return { ok: false, error: `File "${clean}" non presente nel backup del ${day}` };
  try {
    const plain = Buffer.from(decryptBuffer(fs.readFileSync(src), backupKey(memDir)));
    writeFileAtomicSync(path.join(memDir, clean), plain, null);
    return { ok: true, day: String(day), file: clean };
  } catch (e) {
    return { ok: false, error: `Ripristino selettivo fallito: ${e.message}` };
  }
}
