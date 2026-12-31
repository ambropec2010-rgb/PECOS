// Macro registrabili (#44) e Workspace intelligenti (#45).
// Ogni macro esegue una sequenza ordinata di passi (open_app, open_url, notify, sleep).
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { writeJsonAtomicSync } from './atomic.js';

const fileOf = memDir => path.join(memDir, 'macros.json');

export const DEFAULT_WORKSPACES = [
  {
    id: 'ws_lavoro',
    name: 'Workspace Lavoro',
    builtin: true,
    steps: [
      { kind: 'open_app', target: 'Visual Studio Code' },
      { kind: 'open_url', target: 'https://github.com' },
    ],
  },
  {
    id: 'ws_creator',
    name: 'Workspace Creator YouTube',
    builtin: true,
    steps: [
      { kind: 'open_url', target: 'https://studio.youtube.com' },
      { kind: 'open_url', target: 'https://www.youtube.com' },
    ],
  },
  {
    id: 'ws_focus',
    name: 'Workspace Focus & Musica',
    builtin: true,
    steps: [
      { kind: 'open_url', target: 'https://www.youtube.com/results?search_query=lofi+beats+to+study+to' },
    ],
  },
];

function loadCustom(memDir) {
  try {
    const j = JSON.parse(fs.readFileSync(fileOf(memDir), 'utf8'));
    return Array.isArray(j) ? j : [];
  } catch { return []; }
}

export function listMacros(memDir) {
  return [...loadCustom(memDir), ...DEFAULT_WORKSPACES];
}

export function saveMacro(memDir, { name, steps = [] } = {}) {
  const cleanName = String(name || '').trim().slice(0, 80);
  if (!cleanName) return { ok: false, error: 'Dai un nome alla macro.' };
  const cleanSteps = (Array.isArray(steps) ? steps : [])
    .filter(s => s && ['open_app', 'open_url', 'notify', 'sleep'].includes(s.kind) && String(s.target || '').trim())
    .slice(0, 20)
    .map(s => ({ kind: s.kind, target: String(s.target).trim().slice(0, 300) }));
  if (!cleanSteps.length) return { ok: false, error: 'Aggiungi almeno un passo valido (open_app, open_url, notify, sleep).' };
  const custom = loadCustom(memDir);
  const macro = { id: crypto.randomBytes(4).toString('hex'), name: cleanName, steps: cleanSteps, createdAt: Date.now() };
  custom.unshift(macro);
  writeJsonAtomicSync(fileOf(memDir), custom.slice(0, 40));
  return { ok: true, macro, macros: listMacros(memDir) };
}

export function removeMacro(memDir, id) {
  const custom = loadCustom(memDir);
  const next = custom.filter(m => m.id !== String(id || ''));
  if (next.length === custom.length) return { ok: false, error: 'Macro personalizzata non trovata.' };
  writeJsonAtomicSync(fileOf(memDir), next);
  return { ok: true, macros: listMacros(memDir) };
}

export async function runMacro(memDir, idOrName, handlers = {}) {
  const q = String(idOrName || '').trim().toLowerCase();
  const macro = listMacros(memDir).find(m => m.id.toLowerCase() === q || m.name.toLowerCase().includes(q));
  if (!macro) return { ok: false, error: `Macro "${idOrName}" non trovata.` };
  const log = [];
  for (const step of macro.steps) {
    if (step.kind === 'sleep') {
      const ms = Math.min(10000, Math.max(100, Number(step.target) || 500));
      await new Promise(r => setTimeout(r, ms));
      log.push(`attesa ${ms} ms`);
    } else if (step.kind === 'open_app' && handlers.openApp) {
      await handlers.openApp(step.target);
      log.push(`aperta app ${step.target}`);
    } else if (step.kind === 'open_url' && handlers.openUrl) {
      await handlers.openUrl(step.target);
      log.push(`aperto ${step.target}`);
    } else if (step.kind === 'notify' && handlers.notify) {
      await handlers.notify(step.target);
      log.push(`notifica: ${step.target}`);
    }
  }
  return { ok: true, macro: macro.name, executed: log.length, log };
}
