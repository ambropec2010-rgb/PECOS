// Categoria App: apri, chiudi, disponi, salva e ripristina il layout delle app piu' comuni.
// Usa i tool open_app / close_app / window del PC; i layout sono in memory/layouts.json.
import fs from 'node:fs';
import path from 'node:path';
import { memDir } from './log.js';

const WIN = process.platform === 'win32';
const APPS = {
  browser: { win: 'Microsoft Edge', mac: 'Google Chrome' },
  editor_codice: { win: 'Visual Studio Code', mac: 'Visual Studio Code' },
  programmi_chat: { win: 'WhatsApp', mac: 'Messages' },
  lettori_multimediali: { win: 'VLC', mac: 'QuickTime Player' },
  giochi: { win: 'Xbox', mac: 'Steam' },
  app_studio: { win: 'OneNote', mac: 'Notes' },
  app_streaming: { win: 'Netflix', mac: 'TV' },
  cartelle: { win: 'File Explorer', mac: 'Finder' },
  app_lavoro: { win: 'Outlook', mac: 'Microsoft Word' },
};
const album = obj => (APPS[obj] ? APPS[obj][WIN ? 'win' : 'mac'] : null);
const LAYOUTS = () => path.join(memDir(), 'layouts.json');
const cleanName = v => String(v || 'predefinito').trim().toLowerCase().replace(/[^a-z0-9àèéìòù _-]/g, '').replace(/\s+/g, ' ').slice(0, 40) || 'predefinito';

function loadLayouts() {
  try { const j = JSON.parse(fs.readFileSync(LAYOUTS(), 'utf8')); return j && typeof j === 'object' ? j : {}; } catch { return {}; }
}
function saveLayouts(all) {
  try { fs.mkdirSync(memDir(), { recursive: true }); fs.writeFileSync(LAYOUTS(), JSON.stringify(all, null, 2), 'utf8'); } catch {}
}
const tool = (ctx, name, args) => ctx && typeof ctx.runTool === 'function' ? ctx.runTool({ tool: name, args }) : Promise.resolve({ ok: false, error: 'Controllo delle app non disponibile in questo contesto.' });

export const handlers = {};
for (const obj of Object.keys(APPS)) {
  const name = album(obj);
  handlers[`app.apri.${obj}`] = async ({ ctx }) => {
    const r = await tool(ctx, 'open_app', { name });
    return r.ok ? { ok: true, app: name, message: `${name} aperta.` } : { ok: false, error: r.error || `Non riesco ad aprire ${name}.` };
  };
  handlers[`app.chiudi.${obj}`] = async ({ ctx }) => {
    const r = await tool(ctx, 'close_app', { name });
    return r.ok ? { ok: true, app: name, message: `${name} chiusa.` } : { ok: false, error: r.error || `Non riesco a chiudere ${name}.` };
  };
  handlers[`app.disponi.${obj}`] = async ({ args, ctx }) => {
    const r = await tool(ctx, 'open_app', { name });
    if (!r.ok) return { ok: false, error: r.error || `Non riesco ad aprire ${name}.` };
    const modo = ['maximize', 'center', 'left', 'right', 'fullscreen'].includes(args?.modo) ? args.modo : 'maximize';
    const w = await tool(ctx, 'window', { app: name, action: modo });
    return w.ok ? { ok: true, app: name, mode: modo, message: `${name} disposta: ${modo}.` } : { ok: false, error: w.error || `Non riesco a disporre ${name}.` };
  };
  handlers[`app.salva_layout.${obj}`] = async ({ args, ctx }) => {
    const r = await tool(ctx, 'open_app', { name });
    if (!r.ok) return { ok: false, error: r.error || `Non riesco ad aprire ${name}.` };
    const all = loadLayouts();
    const key = cleanName(args?.nome || args?.name || 'predefinito');
    const apps = Array.isArray(all[key]) ? all[key] : [];
    if (!apps.some(a => a.obj === obj)) apps.push({ obj, name });
    all[key] = apps;
    saveLayouts(all);
    return { ok: true, layout: key, count: apps.length, message: `Layout "${key}" salvato con ${apps.length} app (${name} compresa).` };
  };
  handlers[`app.ripristina_layout.${obj}`] = async ({ args, ctx }) => {
    const all = loadLayouts();
    const key = cleanName(args?.nome || args?.name || 'predefinito');
    const apps = Array.isArray(all[key]) ? all[key] : [];
    if (!apps.length) return { ok: false, error: `Nessun layout "${key}" salvato. Usa prima app.salva_layout.${obj}.` };
    let opened = 0;
    const failed = [];
    for (const a of apps) {
      const r = await tool(ctx, 'open_app', { name: a.name });
      if (r.ok) opened++; else failed.push(a.name);
    }
    return opened
      ? { ok: true, layout: key, opened, message: `Layout "${key}" ripristinato: ${opened} app aperte${failed.length ? `, non riuscite: ${failed.join(', ')}` : ''}.` }
      : { ok: false, error: `Non sono riuscito ad aprire le app del layout "${key}".` };
  };
}
