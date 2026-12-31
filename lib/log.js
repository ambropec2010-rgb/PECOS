// Registro errori leggibile di ULTRON, con rotazione automatica.
// Scrive in memory/ultron.log (una riga per evento) e ruota i log di avvio troppo grandi.
import fs from 'node:fs';
import path from 'node:path';

const MAX_BYTES = Number(process.env.ULTRON_LOG_MAX_BYTES) || 1024 * 1024;
const KEEP = 3;
let logFile = null;

export function initLog(file) {
  logFile = file;
  try { fs.mkdirSync(path.dirname(file), { recursive: true }); } catch {}
}

function rotate(file) {
  try {
    if (fs.statSync(file).size < MAX_BYTES) return;
    for (let i = KEEP - 1; i >= 1; i--) {
      const src = i === 1 ? file : `${file}.${i - 1}`;
      const dst = `${file}.${i}`;
      if (fs.existsSync(src)) fs.renameSync(src, dst);
    }
  } catch {}
}

export function errorText(e) {
  if (!e) return 'errore sconosciuto';
  return String(e.stack || e.message || e);
}

export function logLine(level, message, extra) {
  const file = logFile || path.join(process.cwd(), 'memory', 'ultron.log');
  const clean = String(message || '').replace(/\r?\n/g, ' | ').slice(0, 600);
  const more = extra ? ` ${String(extra).replace(/\r?\n/g, ' | ').slice(0, 1800)}` : '';
  try {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    rotate(file);
    fs.appendFileSync(file, `${new Date().toISOString()} ${level} ${clean}${more}\n`, 'utf8');
  } catch {}
  if (level === 'ERROR') console.error(`  ✖ ${clean}${more ? ` — ${more.split('\n')[0].slice(0, 200)}` : ''}`);
}

export function logError(where, e) {
  logLine('ERROR', where, errorText(e));
}

// Errori non gestiti: finiscono nel registro leggibile invece di far sparire il server in silenzio.
export function installProcessHandlers() {
  process.on('uncaughtException', e => {
    logError('uncaughtException', e);
    try { process.exit(1); } catch {}
  });
  process.on('unhandledRejection', e => logError('unhandledRejection', e));
}

// Ruota server-out.log e server-err.log all'avvio se sono cresciuti troppo.
export function rotateStartupLogs(dir) {
  const rotated = [];
  for (const name of ['server-out.log', 'server-err.log']) {
    const f = path.join(dir, name);
    try {
      if (fs.statSync(f).size < MAX_BYTES) continue;
      const old = f.replace(/\.log$/, '.old.log');
      if (fs.existsSync(old)) fs.rmSync(old, { force: true });
      fs.renameSync(f, old);
      rotated.push(name);
    } catch {}
  }
  return rotated;
}

export function readLog(limit = 40) {
  const file = logFile || path.join(process.cwd(), 'memory', 'ultron.log');
  try {
    return fs.readFileSync(file, 'utf8').split('\n').filter(Boolean).slice(-limit);
  } catch { return []; }
}
