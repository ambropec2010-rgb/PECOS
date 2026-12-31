// Budget Tracker spese personali (#80): registra spese/entrate a voce o UI e calcola il bilancio mensile.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { writeJsonAtomicSync } from './atomic.js';

const fileOf = memDir => path.join(memDir, 'finance.json');

function load(memDir) {
  try {
    const j = JSON.parse(fs.readFileSync(fileOf(memDir), 'utf8'));
    if (j && typeof j === 'object') return { entries: Array.isArray(j.entries) ? j.entries : [], monthlyBudget: Number(j.monthlyBudget) || 0 };
  } catch {}
  return { entries: [], monthlyBudget: 0 };
}

function save(memDir, data) {
  writeJsonAtomicSync(fileOf(memDir), { entries: data.entries.slice(0, 1000), monthlyBudget: data.monthlyBudget });
}

export function addExpense(memDir, { amount, category = 'altro', note = '', kind = 'expense', date } = {}) {
  const val = Math.round(Math.abs(Number(amount) || 0) * 100) / 100;
  if (!(val > 0)) return { ok: false, error: 'Inserisci un importo maggiore di 0.' };
  const data = load(memDir);
  const entry = {
    id: crypto.randomBytes(4).toString('hex'),
    kind: kind === 'income' ? 'income' : 'expense',
    amount: val,
    category: String(category || 'altro').trim().toLowerCase().slice(0, 30) || 'altro',
    note: String(note || '').trim().slice(0, 160),
    date: /^\d{4}-\d{2}-\d{2}$/.test(String(date || '')) ? String(date) : new Date().toLocaleDateString('sv-SE'),
    t: Date.now(),
  };
  data.entries.unshift(entry);
  save(memDir, data);
  return { ok: true, entry, ...financeSummary(memDir) };
}

export function removeExpense(memDir, id) {
  const data = load(memDir);
  const before = data.entries.length;
  data.entries = data.entries.filter(e => e.id !== String(id || ''));
  if (data.entries.length === before) return { ok: false, error: 'Voce non trovata.' };
  save(memDir, data);
  return { ok: true, ...financeSummary(memDir) };
}

export function setMonthlyBudget(memDir, amount) {
  const data = load(memDir);
  data.monthlyBudget = Math.max(0, Math.round((Number(amount) || 0) * 100) / 100);
  save(memDir, data);
  return { ok: true, ...financeSummary(memDir) };
}

export function financeSummary(memDir, month = new Date().toLocaleDateString('sv-SE').slice(0, 7)) {
  const data = load(memDir);
  const inMonth = data.entries.filter(e => String(e.date || '').startsWith(month));
  let expenses = 0, income = 0;
  const byCategory = {};
  for (const e of inMonth) {
    if (e.kind === 'income') income += e.amount;
    else {
      expenses += e.amount;
      byCategory[e.category] = Math.round(((byCategory[e.category] || 0) + e.amount) * 100) / 100;
    }
  }
  expenses = Math.round(expenses * 100) / 100;
  income = Math.round(income * 100) / 100;
  return {
    month,
    expenses,
    income,
    balance: Math.round((income - expenses) * 100) / 100,
    monthlyBudget: data.monthlyBudget,
    overBudget: data.monthlyBudget > 0 && expenses > data.monthlyBudget,
    byCategory,
    recent: inMonth.slice(0, 20),
  };
}
