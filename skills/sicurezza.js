// Categoria Sicurezza e backup: copia guidata di cartelle personali in una cartella di backup
// e verifica che la copia sia leggibile. Nessun file viene cancellato.
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import crypto from 'node:crypto';

const HOME = () => process.env.ULTRON_SKILLS_HOME || os.homedir();
const SKIP = new Set(['node_modules', '.git', '.cache', 'appdata', '$recycle.bin', 'windows', 'program files', 'program files (x86)', 'programdata', '__pycache__', 'venv', '.venv']);
const CODE_EXT = new Set(['.py', '.js', '.mjs', '.ts', '.tsx', '.jsx', '.cs', '.java', '.c', '.cpp', '.h', '.go', '.rs', '.php', '.rb', '.html', '.css', '.sql', '.json', '.md', '.toml', '.sln', '.csproj']);
const SOURCES = {
  documenti_personali: { label: 'documenti personali', folders: ['Documents'] },
  foto_famiglia: { label: 'foto di famiglia', folders: ['Pictures'] },
  progetti_codice: { label: 'progetti di codice', folders: ['Documents', 'Desktop', 'Projects'], code: true },
};
const MAX_FILES = 2000;
const MAX_BYTES = 2 * 1024 * 1024 * 1024;
const fmt = n => n >= 2 ** 30 ? (n / 2 ** 30).toFixed(2) + ' GB' : n >= 2 ** 20 ? (n / 2 ** 20).toFixed(1) + ' MB' : n >= 1024 ? Math.round(n / 1024) + ' KB' : n + ' B';

// Elenca i file da copiare (cartella + eventuali sottocartelle, con limiti).
function scan(folders, onlyCode) {
  const out = [];
  let bytes = 0;
  const stack = folders.map(f => ({ dir: f, depth: 0 }));
  while (stack.length && out.length < MAX_FILES) {
    const { dir, depth } = stack.pop();
    let ents;
    try { ents = fs.readdirSync(dir, { withFileTypes: true }); } catch { continue; }
    for (const e of ents) {
      if (out.length >= MAX_FILES) break;
      const full = path.join(dir, e.name);
      if (e.isDirectory()) {
        if (depth >= 3 || e.name.startsWith('.') || SKIP.has(e.name.toLowerCase())) continue;
        stack.push({ dir: full, depth: depth + 1 });
      } else if (e.isFile()) {
        if (onlyCode && !CODE_EXT.has(path.extname(e.name).toLowerCase())) continue;
        let st;
        try { st = fs.statSync(full); } catch { continue; }
        if (bytes + st.size > MAX_BYTES) continue;
        bytes += st.size;
        out.push({ src: full, size: st.size, rel: path.join(path.basename(path.dirname(full)), e.name) });
      }
    }
  }
  return { files: out, bytes };
}
const sourceExists = (obj) => SOURCES[obj].folders.map(f => path.join(HOME(), f)).filter(d => { try { return fs.statSync(d).isDirectory(); } catch { return false; } });
function safeRel(rel) {
  // Nome leggibile e senza risalire di cartella.
  return String(rel).replace(/[<>:"|?*\x00-\x1f]/g, '_').split(/[\\/]+/).filter(p => p && p !== '..').join(path.sep);
}

export const handlers = {};
for (const obj of Object.keys(SOURCES)) {
  const def = SOURCES[obj];
  handlers[`sicurezza.backup.${obj}`] = async ({ args }) => {
    const dirs = sourceExists(obj);
    if (!dirs.length) return { ok: false, error: `Nessuna cartella trovata per ${def.label} (cerco in: ${def.folders.join(', ')}).` };
    const { files, bytes } = scan(dirs, def.code);
    if (!files.length) return { ok: true, count: 0, message: `Nessun file da copiare per ${def.label}.` };
    const date = new Date().toLocaleDateString('sv-SE');
    const destRoot = args?.destinazione ? path.resolve(String(args.destinazione)) : path.join(HOME(), 'Backup ULTRON', obj, date);
    if (args?.esegui !== true) {
      return {
        ok: true, dryRun: true, count: files.length, totalBytes: bytes, totalText: fmt(bytes), destination: destRoot,
        preview: files.slice(0, 10).map(f => f.rel),
        message: `Anteprima: ${files.length} file (${fmt(bytes)}) verrebbero copiati in ${destRoot}. Per eseguire aggiungi "esegui": true.`,
      };
    }
    let copied = 0, skipped = 0;
    for (const f of files) {
      try {
        const to = path.join(destRoot, safeRel(f.rel));
        await fsp.mkdir(path.dirname(to), { recursive: true });
        await fsp.copyFile(f.src, to);
        copied++;
      } catch { skipped++; }
    }
    return {
      ok: copied > 0, count: copied, failed: skipped, destination: destRoot, totalText: fmt(bytes),
      message: `Backup di ${def.label}: ${copied} file copiati in ${destRoot}${skipped ? `, ${skipped} non copiati` : ''}.`,
    };
  };
  handlers[`sicurezza.verifica_ripristino.${obj}`] = async ({ args }) => {
    const base = args?.destinazione ? path.resolve(String(args.destinazione)) : path.join(HOME(), 'Backup ULTRON', obj);
    let days = [];
    try { days = fs.readdirSync(base, { withFileTypes: true }).filter(e => e.isDirectory()).map(e => e.name).sort().reverse(); } catch {}
    if (!days.length) return { ok: false, error: `Nessuna copia trovata per ${def.label} in ${base}. Esegui prima sicurezza.backup.${obj}.` };
    const dir = path.join(base, days[0]);
    const sample = [];
    let count = 0;
    const stack = [dir];
    while (stack.length && count < 5000) {
      const cur = stack.pop();
      let ents = [];
      try { ents = fs.readdirSync(cur, { withFileTypes: true }); } catch { continue; }
      for (const e of ents) {
        const full = path.join(cur, e.name);
        if (e.isDirectory()) stack.push(full);
        else if (e.isFile()) { count++; if (sample.length < 3) sample.push(full); }
      }
    }
    const checked = [];
    for (const f of sample) {
      try {
        const buf = fs.readFileSync(f);
        checked.push({ file: path.basename(f), bytes: buf.length, hash: crypto.createHash('sha256').update(buf).digest('hex').slice(0, 12) });
      } catch (e) { return { ok: false, error: `File non leggibile nel backup: ${e.message}` }; }
    }
    return {
      ok: true, count, checked, backup: dir,
      message: `Verifica ripristino di ${def.label}: la copia del ${days[0]} ha ${count} file e i file di prova si leggono (${checked.map(c => `${c.file} ${c.hash}`).join(', ')}).`,
    };
  };
}
