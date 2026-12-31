// Sistema a Plugin esterni (#99): carica automaticamente file .js dalla cartella plugins/.
// Ogni plugin esporta:
//   export default { name: 'mio_plugin', description: '...', tools: [{ name, description, run(args, ctx) }] }
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const LOADED = new Map(); // pluginName -> { name, file, description, tools: Map }
const ERRORS = [];

export async function loadPlugins(pluginsDir) {
  LOADED.clear();
  ERRORS.length = 0;
  if (!pluginsDir || !fs.existsSync(pluginsDir)) return status();
  const files = fs.readdirSync(pluginsDir)
    .filter(f => /\.(m?js)$/i.test(f) && !f.startsWith('_'))
    .sort();

  for (const file of files) {
    const full = path.join(pluginsDir, file);
    try {
      const mod = await import(`${pathToFileURL(full).href}?t=${fs.statSync(full).mtimeMs}`);
      const def = mod.default || mod;
      const name = String(def.name || path.basename(file, path.extname(file))).trim();
      const tools = new Map();
      for (const t of Array.isArray(def.tools) ? def.tools : []) {
        if (!t || !t.name || typeof t.run !== 'function') continue;
        tools.set(String(t.name), {
          plugin: name,
          name: String(t.name),
          description: String(t.description || '').slice(0, 160),
          run: t.run,
        });
      }
      LOADED.set(name, {
        name,
        file,
        description: String(def.description || '').slice(0, 200),
        tools,
      });
    } catch (e) {
      ERRORS.push({ file, error: e.message || String(e) });
    }
  }
  return status();
}

export function status() {
  const plugins = [...LOADED.values()].map(p => ({
    name: p.name,
    file: p.file,
    description: p.description,
    tools: [...p.tools.values()].map(t => ({ name: t.name, description: t.description })),
  }));
  return {
    count: plugins.length,
    totalTools: plugins.reduce((n, p) => n + p.tools.length, 0),
    plugins,
    errors: [...ERRORS],
  };
}

export async function runPluginTool(pluginName, toolName, args = {}, ctx = {}) {
  const p = LOADED.get(String(pluginName || '').trim());
  if (!p) return { ok: false, error: `Plugin "${pluginName}" non trovato` };
  const t = p.tools.get(String(toolName || '').trim());
  if (!t) return { ok: false, error: `Strumento "${toolName}" non trovato nel plugin "${pluginName}"` };
  try {
    const out = await t.run(args || {}, ctx);
    if (out && typeof out === 'object' && 'ok' in out) return out;
    return { ok: true, result: out };
  } catch (e) {
    return { ok: false, error: e.message || 'Errore esecuzione plugin' };
  }
}

export function promptFor() {
  const lines = [];
  for (const p of LOADED.values()) {
    for (const t of p.tools.values()) {
      lines.push(`- ${p.name}/${t.name}${t.description ? ` — ${t.description}` : ''}`);
    }
  }
  if (!lines.length) return '';
  return [
    'Plugin locali caricati da plugins/ (usa plugin_call per eseguirli):',
    '<action>{"tool": "plugin_call", "args": {"plugin": "NOME", "tool": "TOOL", "args": {...}}}</action>',
    ...lines.slice(0, 20),
  ].join('\n');
}
