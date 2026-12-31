// Categoria Automazioni: macro da tastiera salvate in memory/macros.json.
// Passi: un tasto o scorciatoia ("ctrl+t", "return"), "type:testo" per scrivere, "wait:500" per aspettare.
import fs from 'node:fs';
import path from 'node:path';
import { memDir } from './log.js';

const FILE = () => path.join(memDir(), 'macros.json');
const ROUTINES = () => path.join(memDir(), 'routines.json');

function loadRoutines() {
  try { const j = JSON.parse(fs.readFileSync(ROUTINES(), 'utf8')); return j && typeof j === 'object' ? j : {}; } catch { return {}; }
}
function saveRoutines(all) {
  try { fs.mkdirSync(memDir(), { recursive: true }); fs.writeFileSync(ROUTINES(), JSON.stringify(all, null, 2), 'utf8'); } catch {}
}
const cleanAt = v => { const m = /^(\d{1,2}):(\d{2})$/.exec(String(v || '').trim()); return m && Number(m[1]) < 24 && Number(m[2]) < 60 ? `${m[1].padStart(2, '0')}:${m[2]}` : '08:00'; };

function load() {
  try {
    const j = JSON.parse(fs.readFileSync(FILE(), 'utf8'));
    return j && typeof j === 'object' ? j : {};
  } catch { return {}; }
}
function save(all) {
  try {
    fs.mkdirSync(memDir(), { recursive: true });
    fs.writeFileSync(FILE(), JSON.stringify(all, null, 2), 'utf8');
  } catch {}
}

function cleanName(v) {
  return String(v || '').trim().toLowerCase().replace(/[^a-z0-9àèéìòù _-]/g, '').replace(/\s+/g, ' ').slice(0, 40);
}
function cleanSteps(v) {
  const raw = Array.isArray(v) ? v : typeof v === 'string' ? v.split(/\s*;\s*|\r?\n/) : [];
  return raw.map(x => String(x || '').trim()).filter(Boolean).slice(0, 30);
}

export const handlers = {
  async 'automazioni.crea.macro_tastiera'({ args }) {
    const name = cleanName(args?.name || args?.nome);
    const steps = cleanSteps(args?.keys || args?.tasti || args?.passi);
    if (!name) return { ok: false, error: 'Dai un nome alla macro (name).' };
    if (!steps.length) return { ok: false, error: 'Indica i tasti della macro in keys, per esempio ["ctrl+t", "type:ciao", "return"].' };
    const all = load();
    if (all[name]) return { ok: false, error: `La macro "${name}" esiste già: usa automazioni.modifica.macro_tastiera per cambiarla.` };
    all[name] = { steps, createdAt: Date.now(), runs: 0 };
    save(all);
    return { ok: true, name, steps: steps.length, message: `Macro "${name}" salvata con ${steps.length} passi.` };
  },

  async 'automazioni.modifica.macro_tastiera'({ args }) {
    const name = cleanName(args?.name || args?.nome);
    const steps = cleanSteps(args?.keys || args?.tasti || args?.passi);
    const all = load();
    if (!name || !all[name]) return { ok: false, error: `Macro "${name || '?'}" non trovata.` };
    if (!steps.length) return { ok: false, error: 'Indica i nuovi passi in keys.' };
    all[name].steps = steps;
    all[name].updatedAt = Date.now();
    save(all);
    return { ok: true, name, steps: steps.length, message: `Macro "${name}" aggiornata.` };
  },

  async 'automazioni.registro.macro_tastiera'() {
    const all = load();
    const names = Object.keys(all);
    if (!names.length) return { ok: true, count: 0, macros: [], message: 'Nessuna macro salvata. Creane una con automazioni.crea.macro_tastiera.' };
    const macros = names.map(n => ({ name: n, steps: all[n].steps, runs: all[n].runs || 0, createdAt: all[n].createdAt || null, lastRun: all[n].lastRun || null }));
    return { ok: true, count: macros.length, macros, message: `${macros.length} macro salvate: ${macros.map(m => m.name).join(', ')}.` };
  },

  async 'automazioni.avvia.macro_tastiera'({ args, ctx }) {
    const name = cleanName(args?.name || args?.nome);
    const all = load();
    const m = all[name];
    if (!m) return { ok: false, error: `Macro "${name || '?'}" non trovata. Usa automazioni.registro.macro_tastiera per vedere i nomi.` };
    if (!ctx || typeof ctx.runTool !== 'function') return { ok: false, error: 'Esecuzione dei tasti non disponibile in questo contesto.' };
    let done = 0;
    for (const step of m.steps) {
      let r;
      const wait = /^wait:(\d+)$/i.exec(step);
      if (wait) {
        await new Promise(res => setTimeout(res, Math.min(10000, Number(wait[1]) || 0)));
        done++;
        continue;
      }
      if (/^type:/i.test(step)) r = await ctx.runTool({ tool: 'type_text', args: { text: step.replace(/^type:/i, '') } });
      else r = await ctx.runTool({ tool: 'press_keys', args: { keys: step } });
      if (!r || !r.ok) return { ok: false, error: `Passo "${step}" non riuscito: ${r?.error || 'errore'}` };
      done++;
    }
    m.runs = (m.runs || 0) + 1;
    m.lastRun = Date.now();
    save(all);
    return { ok: true, name, steps: done, message: `Macro "${name}" eseguita (${done} passi).` };
  },

  // Routine del mattino personalizzata: passi eseguiti da ULTRON ogni giorno all'ora scelta.
  async 'automazioni.crea.routine_mattino'({ args, ctx }) {
    const steps = cleanSteps(args?.steps || args?.passi);
    if (!steps.length) return { ok: false, error: 'Indica i passi della routine in steps, per esempio ["leggi le email", "dimmi il meteo", "ricordami gli impegni"].' };
    const name = cleanName(args?.name || args?.nome || 'mattino') || 'mattino';
    const at = cleanAt(args?.at || args?.ora);
    const all = loadRoutines();
    all[name] = { steps, at, createdAt: Date.now(), updatedAt: Date.now() };
    saveRoutines(all);
    let scheduled = false;
    if (ctx && typeof ctx.runTool === 'function') {
      const prompt = `Routine del mattino "${name}": esegui in ordine questi passi e riassumi il risultato: ${steps.join('; ')}.`;
      const r = await ctx.runTool({ tool: 'schedule_task', args: { prompt, at, daily: true } });
      scheduled = !!(r && r.ok);
    }
    return { ok: true, name, at, steps: steps.length, scheduled, message: `Routine del mattino "${name}" salvata (${steps.length} passi). ${scheduled ? `La eseguo ogni giorno alle ${at}.` : 'Per programmarla di nuovo usa automazioni.avvia.routine_mattino.'}` };
  },

  async 'automazioni.modifica.routine_mattino'({ args }) {
    const name = cleanName(args?.name || args?.nome || 'mattino') || 'mattino';
    const all = loadRoutines();
    if (!all[name]) return { ok: false, error: `Routine "${name}" non trovata.` };
    const steps = cleanSteps(args?.steps || args?.passi);
    if (steps.length) all[name].steps = steps;
    if (args?.at || args?.ora) all[name].at = cleanAt(args.at || args.ora);
    all[name].updatedAt = Date.now();
    saveRoutines(all);
    return { ok: true, name, message: `Routine "${name}" aggiornata.` };
  },

  async 'automazioni.registro.routine_mattino'() {
    const all = loadRoutines();
    const names = Object.keys(all);
    if (!names.length) return { ok: true, count: 0, routines: [], message: 'Nessuna routine salvata. Creane una con automazioni.crea.routine_mattino.' };
    const routines = names.map(n => ({ name: n, at: all[n].at || '08:00', steps: all[n].steps || [] }));
    return { ok: true, count: routines.length, routines, message: `Routine salvate: ${routines.map(r => `${r.name} (${r.at}, ${r.steps.length} passi)`).join(', ')}.` };
  },

  async 'automazioni.avvia.routine_mattino'({ args, ctx }) {
    const name = cleanName(args?.name || args?.nome || 'mattino') || 'mattino';
    const all = loadRoutines();
    const r0 = all[name];
    if (!r0) return { ok: false, error: `Routine "${name}" non trovata.` };
    if (!ctx || typeof ctx.runTool !== 'function') return { ok: false, error: 'Programmazione non disponibile in questo contesto.' };
    const prompt = `Routine del mattino "${name}": esegui in ordine questi passi e riassumi il risultato: ${r0.steps.join('; ')}.`;
    const r = await ctx.runTool({ tool: 'schedule_task', args: { prompt, at: r0.at || '08:00', daily: true } });
    return r && r.ok ? { ok: true, name, message: `Routine "${name}" programmata ogni giorno alle ${r0.at || '08:00'}.` } : { ok: false, error: (r && r.error) || 'Programmazione non riuscita.' };
  },
};
