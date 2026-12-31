// Annulla l'ultima azione reversibile: spostamenti/rinomine di file e file scritti.
// Elenco in memory/undo.json (ultime 10 azioni).
import fs from 'node:fs';
import path from 'node:path';

const MAX = 10;
const FILE = memDir => path.join(memDir, 'undo.json');

export function loadUndo(memDir) {
  try {
    const j = JSON.parse(fs.readFileSync(FILE(memDir), 'utf8'));
    return j && Array.isArray(j.entries) ? j : { entries: [] };
  } catch { return { entries: [] }; }
}
function saveUndo(memDir, st) {
  try {
    fs.mkdirSync(memDir, { recursive: true });
    fs.writeFileSync(FILE(memDir), JSON.stringify(st, null, 2), 'utf8');
  } catch {}
}
export function pushUndo(memDir, entry) {
  if (!entry || !entry.kind) return;
  const st = loadUndo(memDir);
  st.entries.push({ t: Date.now(), ...entry });
  if (st.entries.length > MAX) st.entries = st.entries.slice(-MAX);
  saveUndo(memDir, st);
}

// Azzera lo storico dell'annulla (per i test).
export function clearUndo(memDir) {
  st_reset: {
    saveUndo(memDir, { entries: [] });
  }
}

// Annulla l'ultima azione. Restituisce { ok, message } oppure { ok:false, error }.
export function applyUndo(memDir) {
  const st = loadUndo(memDir);
  const e = st.entries.pop();
  if (!e) return { ok: false, error: 'Nessuna azione da annullare.' };
  if (e.kind === 'moves') {
    let n = 0, failed = 0;
    for (const m of (e.moves || []).slice().reverse()) {
      try {
        if (!fs.existsSync(m.to)) { failed++; continue; }
        fs.mkdirSync(path.dirname(m.from), { recursive: true });
        let back = m.from;
        if (fs.existsSync(back)) {
          const ext = path.extname(m.from), stem = path.basename(m.from, ext);
          let i = 2;
          while (fs.existsSync(back)) back = path.join(path.dirname(m.from), `${stem} (annulla ${i++})${ext}`);
        }
        fs.renameSync(m.to, back);
        n++;
      } catch { failed++; }
    }
    saveUndo(memDir, st);
    if (!n) return { ok: false, error: 'Non ho potuto riportare indietro i file: potrebbero essere stati spostati o eliminati.' };
    return { ok: true, kind: 'moves', count: n, message: `Annullato (${e.label || 'spostamento'}): ${n} file riportati al loro posto${failed ? `, ${failed} non trovati` : ''}.` };
  }
  if (e.kind === 'write') {
    let n = 0;
    for (const f of (e.files || [])) {
      try {
        if (f.prev == null) fs.rmSync(f.path, { force: true });
        else { fs.mkdirSync(path.dirname(f.path), { recursive: true }); fs.writeFileSync(f.path, f.prev, 'utf8'); }
        n++;
      } catch {}
    }
    saveUndo(memDir, st);
    if (!n) return { ok: false, error: 'Non ho potuto annullare la scrittura dei file.' };
    return { ok: true, kind: 'write', count: n, message: `Annullata la scrittura di ${n} file.` };
  }
  saveUndo(memDir, st);
  return { ok: false, error: 'Tipo di azione non annullabile.' };
}
