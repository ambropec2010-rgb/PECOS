// Registro delle skill: stato (attiva/disattiva, preferita), stato reale e riepilogo.
import fs from 'node:fs';
import path from 'node:path';
import { SKILLS, byId, CATEGORIES } from './catalog.js';
import { HANDLERS } from './handlers.js';
import { memDir } from './log.js';

const STATE_FILE = () => path.join(memDir(), 'skills.json');
let STATE = null;

function state() {
  if (STATE) return STATE;
  STATE = { disabled: [], favorites: [] };
  try {
    const j = JSON.parse(fs.readFileSync(STATE_FILE(), 'utf8'));
    STATE = { disabled: Array.isArray(j.disabled) ? j.disabled : [], favorites: Array.isArray(j.favorites) ? j.favorites : [] };
  } catch { /* primo avvio */ }
  return STATE;
}
function save() {
  try {
    fs.mkdirSync(memDir(), { recursive: true });
    fs.writeFileSync(STATE_FILE(), JSON.stringify(state(), null, 2), 'utf8');
  } catch {}
}

// Solo un handler registrato rende "funzionante" una skill ancora "da_fare".
export function statusOf(sk) {
  if (!sk) return null;
  return sk.status === 'da_fare' && HANDLERS[sk.id] ? 'funzionante' : sk.status;
}

export function isEnabled(id) {
  return !state().disabled.includes(id);
}
export function setEnabled(id, on) {
  if (!byId.has(id)) return { ok: false, error: `Skill "${id}" non esiste nel catalogo` };
  const st = state();
  st.disabled = st.disabled.filter(x => x !== id);
  if (!on) st.disabled.push(id);
  save();
  return { ok: true, id, enabled: !!on };
}
export function setFavorite(id, on) {
  if (!byId.has(id)) return { ok: false, error: `Skill "${id}" non esiste nel catalogo` };
  const st = state();
  st.favorites = st.favorites.filter(x => x !== id);
  if (on) st.favorites.push(id);
  save();
  return { ok: true, id, favorite: !!on };
}

export function list({ category } = {}) {
  const st = state();
  return SKILLS
    .filter(s => !category || s.category === category)
    .map(s => ({
      n: s.n, id: s.id, title: s.title,
      category: s.category, categoryLabel: s.categoryLabel,
      action: s.action, actionLabel: s.actionLabel,
      object: s.object, objectLabel: s.objectLabel,
      perm: s.perm, status: statusOf(s), note: s.note,
      enabled: !st.disabled.includes(s.id),
      favorite: st.favorites.includes(s.id),
    }));
}

export function summary() {
  const rows = list();
  const byStatus = { funzionante: 0, parziale: 0, non_fattibile: 0, da_fare: 0 };
  for (const r of rows) byStatus[r.status] = (byStatus[r.status] || 0) + 1;
  const categories = CATEGORIES.map(c => ({
    key: c.key, label: c.label,
    total: rows.filter(r => r.category === c.key).length,
    implemented: rows.filter(r => r.category === c.key && r.status === 'funzionante').length,
  }));
  return { total: rows.length, byStatus, categories, skills: rows };
}

export function _reset() { STATE = null; }
