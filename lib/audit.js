// Audit Log immutabile e ricercabile con catena di hash SHA-256 (#96).
// Ogni riga in memory/audit.jsonl include l'hash della riga precedente, rendendo rilevabile qualsiasi manomissione.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const fileOf = memDir => path.join(memDir, 'audit.jsonl');
const GENESIS = '0'.repeat(64);
const lastHashes = new Map();

function hashEntry(prevHash, payload) {
  return crypto.createHash('sha256').update(`${prevHash}|${JSON.stringify(payload)}`).digest('hex');
}

function getLastHash(memDir) {
  if (lastHashes.has(memDir)) return lastHashes.get(memDir);
  let prev = GENESIS;
  try {
    const lines = fs.readFileSync(fileOf(memDir), 'utf8').split('\n').filter(Boolean);
    if (lines.length) {
      const last = JSON.parse(lines[lines.length - 1]);
      if (last && typeof last.hash === 'string') prev = last.hash;
    }
  } catch {}
  lastHashes.set(memDir, prev);
  return prev;
}

export function appendAudit(memDir, { actor = 'owner', action = '', target = '', ok = true, detail = '' } = {}) {
  const payload = {
    t: Date.now(),
    actor: String(actor || 'owner').slice(0, 50),
    action: String(action || '').slice(0, 80),
    target: String(target || '').slice(0, 160),
    ok: !!ok,
    detail: String(detail || '').slice(0, 260),
  };
  const prev = getLastHash(memDir);
  const hash = hashEntry(prev, payload);
  const entry = { ...payload, prev, hash };
  try {
    fs.mkdirSync(memDir, { recursive: true });
    fs.appendFileSync(fileOf(memDir), JSON.stringify(entry) + '\n', 'utf8');
    lastHashes.set(memDir, hash);
  } catch {}
  return entry;
}

export function queryAudit(memDir, { actor = '', action = '', onlyErrors = false, limit = 60 } = {}) {
  let lines = [];
  try { lines = fs.readFileSync(fileOf(memDir), 'utf8').split('\n').filter(Boolean); } catch { return []; }
  const out = [];
  const aLow = String(actor || '').toLowerCase();
  const actLow = String(action || '').toLowerCase();
  for (let i = lines.length - 1; i >= 0 && out.length < limit; i--) {
    let e;
    try { e = JSON.parse(lines[i]); } catch { continue; }
    if (aLow && !String(e.actor || '').toLowerCase().includes(aLow)) continue;
    if (actLow && !String(e.action || '').toLowerCase().includes(actLow)) continue;
    if (onlyErrors && e.ok) continue;
    out.push(e);
  }
  return out;
}

export function verifyAuditChain(memDir) {
  let lines = [];
  try { lines = fs.readFileSync(fileOf(memDir), 'utf8').split('\n').filter(Boolean); }
  catch { return { ok: true, entries: 0, intact: true }; }
  let prev = GENESIS;
  for (let i = 0; i < lines.length; i++) {
    let e;
    try { e = JSON.parse(lines[i]); } catch { return { ok: false, entries: lines.length, intact: false, brokenAt: i }; }
    const { prev: storedPrev, hash: storedHash, ...payload } = e;
    if (storedPrev !== prev || hashEntry(prev, payload) !== storedHash) {
      return { ok: false, entries: lines.length, intact: false, brokenAt: i };
    }
    prev = storedHash;
  }
  return { ok: true, entries: lines.length, intact: true };
}
