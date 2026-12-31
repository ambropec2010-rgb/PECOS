// Vita Quotidiana: Gestore Abbonamenti (#121), Lista Spesa per corsia (#122), Habit Tracker con streak (#124).
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { writeJsonAtomicSync } from './atomic.js';

const fileOf = memDir => path.join(memDir, 'life.json');
const todayKey = (ms = Date.now()) => new Date(ms).toLocaleDateString('sv-SE');

function load(memDir) {
  try {
    const j = JSON.parse(fs.readFileSync(fileOf(memDir), 'utf8'));
    if (j && typeof j === 'object') {
      return {
        subs: Array.isArray(j.subs) ? j.subs : [],
        shopping: Array.isArray(j.shopping) ? j.shopping : [],
        habits: Array.isArray(j.habits) ? j.habits : [],
      };
    }
  } catch {}
  return { subs: [], shopping: [], habits: [] };
}

function save(memDir, data) {
  writeJsonAtomicSync(fileOf(memDir), data);
}

// --- #121: Abbonamenti & Scadenze ---
export function addSubscription(memDir, { name, price, cycle = 'monthly', renewDay = 1 } = {}) {
  const clean = String(name || '').trim().slice(0, 60);
  const val = Math.round(Math.abs(Number(price) || 0) * 100) / 100;
  if (!clean || !(val > 0)) return { ok: false, error: 'Inserisci nome e prezzo dell\'abbonamento.' };
  const data = load(memDir);
  const sub = {
    id: crypto.randomBytes(4).toString('hex'),
    name: clean,
    price: val,
    cycle: cycle === 'yearly' ? 'yearly' : 'monthly',
    renewDay: Math.max(1, Math.min(31, Math.round(Number(renewDay) || 1))),
    createdAt: Date.now(),
  };
  data.subs.unshift(sub);
  save(memDir, data);
  return { ok: true, sub, ...subscriptionsSummary(memDir) };
}

export function removeSubscription(memDir, id) {
  const data = load(memDir);
  data.subs = data.subs.filter(x => x.id !== String(id || ''));
  save(memDir, data);
  return { ok: true, ...subscriptionsSummary(memDir) };
}

export function subscriptionsSummary(memDir, now = Date.now()) {
  const data = load(memDir);
  const d = new Date(now);
  const today = d.getDate();
  let monthlyTotal = 0;
  const upcoming = [];
  for (const s of data.subs) {
    monthlyTotal += s.cycle === 'yearly' ? s.price / 12 : s.price;
    const diff = (s.renewDay - today + 31) % 31;
    if (diff <= 5) upcoming.push({ ...s, inDays: diff });
  }
  monthlyTotal = Math.round(monthlyTotal * 100) / 100;
  return {
    subs: data.subs,
    monthlyTotal,
    yearlyTotal: Math.round(monthlyTotal * 12 * 100) / 100,
    upcoming,
  };
}

// --- #122: Lista Spesa intelligente per corsia ---
const AISLES = [
  ['Frutta & Verdura', /\b(mel[ae]|per[ae]|banan[ae]|aranc|limon|pomodor|insalat|carot|zucchin|patat|cipoll|aglio|spinac|frutt|verdur|avocado|fragol)\b/i],
  ['Latticini & Uova', /\b(latte|yogurt|formagg|mozzarell|parmigian|burro|panna|uov[ao]|ricotta)\b/i],
  ['Carne & Pesce', /\b(pollo|manzo|tacchin|prosciutt|bresaol|tonno|salmon|pesce|carne|hamburger|salsicc)\b/i],
  ['Dispensa & Forno', /\b(pane|pasta|riso|farin|olio|sale|zuccher|caff[eè]|biscott|cereali|passata|legumi|fagioli|acqua|succo|birra|vino)\b/i],
  ['Casa & Igiene', /\b(detersiv|sapon|shampoo|carta|dentifrici|spugn|sacchett|candeggina|deodorant)\b/i],
];

export function guessAisle(item) {
  const s = String(item || '');
  for (const [aisle, re] of AISLES) if (re.test(s)) return aisle;
  return 'Altro';
}

export function addShoppingItem(memDir, { item, qty = '' } = {}) {
  const clean = String(item || '').trim().slice(0, 80);
  if (!clean) return { ok: false, error: 'Scrivi cosa aggiungere alla lista.' };
  const data = load(memDir);
  const entry = {
    id: crypto.randomBytes(4).toString('hex'),
    item: clean,
    qty: String(qty || '').trim().slice(0, 24),
    aisle: guessAisle(clean),
    done: false,
    t: Date.now(),
  };
  data.shopping.unshift(entry);
  save(memDir, data);
  return { ok: true, entry, shopping: data.shopping };
}

export function toggleShoppingItem(memDir, id) {
  const data = load(memDir);
  const it = data.shopping.find(x => x.id === String(id || ''));
  if (!it) return { ok: false, error: 'Voce non trovata.' };
  it.done = !it.done;
  save(memDir, data);
  return { ok: true, shopping: data.shopping };
}

export function clearDoneShopping(memDir) {
  const data = load(memDir);
  data.shopping = data.shopping.filter(x => !x.done);
  save(memDir, data);
  return { ok: true, shopping: data.shopping };
}

// --- #124: Habit Tracker con calcolo streak ---
export function computeStreak(days = [], today = todayKey()) {
  const set = new Set(days);
  let streak = 0;
  const d = new Date(`${today}T12:00:00`);
  if (!set.has(today)) d.setDate(d.getDate() - 1);
  while (set.has(d.toLocaleDateString('sv-SE'))) {
    streak++;
    d.setDate(d.getDate() - 1);
  }
  return streak;
}

export function addHabit(memDir, { name } = {}) {
  const clean = String(name || '').trim().slice(0, 60);
  if (!clean) return { ok: false, error: 'Dai un nome all\'abitudine.' };
  const data = load(memDir);
  const habit = { id: crypto.randomBytes(4).toString('hex'), name: clean, days: [], createdAt: Date.now() };
  data.habits.unshift(habit);
  save(memDir, data);
  return { ok: true, habit, habits: listHabits(memDir) };
}

export function checkHabit(memDir, idOrName, day = todayKey()) {
  const data = load(memDir);
  const q = String(idOrName || '').trim().toLowerCase();
  const h = data.habits.find(x => x.id.toLowerCase() === q || x.name.toLowerCase().includes(q));
  if (!h) return { ok: false, error: 'Abitudine non trovata.' };
  if (!Array.isArray(h.days)) h.days = [];
  if (!h.days.includes(day)) h.days.push(day);
  h.days = h.days.slice(-180);
  save(memDir, data);
  return { ok: true, habit: h.name, streak: computeStreak(h.days, day), habits: listHabits(memDir, day) };
}

export function removeHabit(memDir, id) {
  const data = load(memDir);
  data.habits = data.habits.filter(x => x.id !== String(id || ''));
  save(memDir, data);
  return { ok: true, habits: listHabits(memDir) };
}

export function listHabits(memDir, today = todayKey()) {
  return load(memDir).habits.map(h => ({
    ...h,
    doneToday: Array.isArray(h.days) && h.days.includes(today),
    streak: computeStreak(h.days || [], today),
  }));
}

export function lifeSnapshot(memDir) {
  const d = load(memDir);
  return {
    subscriptions: subscriptionsSummary(memDir),
    shopping: d.shopping,
    habits: listHabits(memDir),
  };
}
