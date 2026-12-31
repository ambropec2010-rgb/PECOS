// Integrazione Smart Home via Home Assistant REST API (#75): luci, scene, clima, interruttori.
// Configurazione in memory/smarthome.json (ignorato da Git) o env HOME_ASSISTANT_URL / HOME_ASSISTANT_TOKEN.
import fs from 'node:fs';
import path from 'node:path';
import { writeJsonAtomicSync } from './atomic.js';

const fileOf = memDir => path.join(memDir, 'smarthome.json');

export function loadSmartHome(memDir) {
  let f = {};
  try { f = JSON.parse(fs.readFileSync(fileOf(memDir), 'utf8')) || {}; } catch {}
  const url = String(process.env.HOME_ASSISTANT_URL || f.url || '').trim().replace(/\/+$/, '');
  const token = String(process.env.HOME_ASSISTANT_TOKEN || f.token || '').trim();
  return { url, token, configured: !!(url && token) };
}

export function saveSmartHome(memDir, { url, token } = {}) {
  const cleanUrl = String(url || '').trim().replace(/\/+$/, '');
  const cleanTok = String(token || '').trim();
  if (cleanUrl && !/^https?:\/\//i.test(cleanUrl)) return { ok: false, error: 'URL Home Assistant deve iniziare con http:// o https://' };
  writeJsonAtomicSync(fileOf(memDir), { url: cleanUrl, token: cleanTok }, { mode: 0o600 });
  return { ok: true, configured: !!(cleanUrl && cleanTok), url: cleanUrl };
}

export async function callSmartHome(memDir, { domain, service, entity_id, data = {} } = {}, fetchFn = fetch) {
  const cfg = loadSmartHome(memDir);
  if (!cfg.configured) return { ok: false, error: 'Home Assistant non configurato (imposta URL e Long-Lived Token).' };
  const dom = String(domain || '').trim();
  const srv = String(service || '').trim();
  if (!/^[a-z0-9_]+$/i.test(dom) || !/^[a-z0-9_]+$/i.test(srv)) {
    return { ok: false, error: 'Specifica domain (es. light) e service (es. turn_on).' };
  }
  const body = { ...(data && typeof data === 'object' ? data : {}), ...(entity_id ? { entity_id } : {}) };
  try {
    const r = await fetchFn(`${cfg.url}/api/services/${dom}/${srv}`, {
      method: 'POST',
      headers: { authorization: `Bearer ${cfg.token}`, 'content-type': 'application/json' },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(10000),
    });
    if (!r.ok) return { ok: false, error: `Home Assistant HTTP ${r.status}` };
    return { ok: true, domain: dom, service: srv, entity_id: entity_id || null };
  } catch (e) {
    return { ok: false, error: e.message || 'Home Assistant non raggiungibile' };
  }
}

export async function listSmartHomeStates(memDir, fetchFn = fetch) {
  const cfg = loadSmartHome(memDir);
  if (!cfg.configured) return { ok: false, error: 'Home Assistant non configurato', entities: [] };
  try {
    const r = await fetchFn(`${cfg.url}/api/states`, {
      headers: { authorization: `Bearer ${cfg.token}` },
      signal: AbortSignal.timeout(10000),
    });
    if (!r.ok) return { ok: false, error: `Home Assistant HTTP ${r.status}`, entities: [] };
    const list = await r.json();
    const entities = (Array.isArray(list) ? list : [])
      .filter(e => /^(light|switch|scene|climate|media_player|fan|cover)\./.test(String(e.entity_id || '')))
      .slice(0, 60)
      .map(e => ({ id: e.entity_id, state: e.state, name: e.attributes?.friendly_name || e.entity_id }));
    return { ok: true, entities };
  } catch (e) {
    return { ok: false, error: e.message, entities: [] };
  }
}
