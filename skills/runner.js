// Esecuzione di una skill: controlli, conferma per le azioni rischiose, registro.
import { byId } from './catalog.js';
import { HANDLERS } from './handlers.js';
import { statusOf, isEnabled, list } from './registry.js';
import { logAction, redact, ROOT } from './log.js';

// I permessi che chiedono sempre la conferma dell'utente prima di partire.
const RISKY = new Set(['esterna', 'admin', 'distruttiva']);

export async function runSkill(s, id, args = {}, ctx = {}) {
  const cleanId = String(id || '').trim();
  const sk = byId.get(cleanId);
  const base = { skill: cleanId || null, args: redact(args) };
  if (!sk) {
    logAction({ ...base, ok: false, error: 'skill sconosciuta' });
    return { ok: false, error: `Skill "${cleanId}" non esiste nel catalogo` };
  }
  const status = statusOf(sk);
  if (status === 'non_fattibile') {
    const error = `La skill "${sk.id}" (${sk.title}) non è fattibile: ${sk.note}`;
    logAction({ ...base, ok: false, error });
    return { ok: false, error };
  }
  if (!isEnabled(sk.id)) {
    const error = `La skill "${sk.id}" (${sk.title}) è disattivata`;
    logAction({ ...base, ok: false, error });
    return { ok: false, error };
  }
  const handler = HANDLERS[sk.id];
  if (!handler) {
    const error = `La skill "${sk.id}" (${sk.title}) non è ancora implementata`;
    logAction({ ...base, ok: false, error });
    return { ok: false, error };
  }
  let confirmed = false;
  if (RISKY.has(sk.perm) && s && typeof s.request === 'function') {
    const ok = await s.request({
      type: 'confirm_request',
      command: `Skill ${sk.title} [${sk.id}]\n${JSON.stringify(args || {})}`,
    }, 120000);
    if (!ok) {
      const error = 'The user did not authorize this skill';
      logAction({ ...base, ok: false, error });
      return { ok: false, error };
    }
    confirmed = true;
  }
  try {
    const result = await handler({ s, args: args || {}, ctx, api: { list, root: ROOT, statusOf } });
    logAction({ ...base, ok: !!(result && result.ok), confirmed, message: result && result.ok ? String(result.message || '').slice(0, 200) : undefined, error: result && !result.ok ? String(result.error || '').slice(0, 300) : undefined });
    return result;
  } catch (e) {
    const error = (e && e.message) || 'Skill failed';
    logAction({ ...base, ok: false, confirmed, error });
    return { ok: false, error };
  }
}
