// Tutor interattivo & Flashcard con ripasso spaziato (#109).
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { writeJsonAtomicSync } from './atomic.js';

const fileOf = memDir => path.join(memDir, 'flashcards.json');

function load(memDir) {
  try {
    const j = JSON.parse(fs.readFileSync(fileOf(memDir), 'utf8'));
    return Array.isArray(j) ? j : [];
  } catch { return []; }
}

function save(memDir, list) {
  writeJsonAtomicSync(fileOf(memDir), list.slice(0, 500));
}

export function addCard(memDir, { front, back, topic = 'generale' } = {}) {
  const f = String(front || '').trim().slice(0, 300);
  const b = String(back || '').trim().slice(0, 600);
  if (!f || !b) return { ok: false, error: 'Inserisci domanda (front) e risposta (back).' };
  const list = load(memDir);
  const card = {
    id: crypto.randomBytes(4).toString('hex'),
    topic: String(topic || 'generale').trim().toLowerCase().slice(0, 40) || 'generale',
    front: f,
    back: b,
    box: 1, // Leitner box 1..5
    reviews: 0,
    nextReviewAt: Date.now(),
    createdAt: Date.now(),
  };
  list.unshift(card);
  save(memDir, list);
  return { ok: true, card, total: list.length };
}

export function dueCards(memDir, { topic = '', now = Date.now(), limit = 10 } = {}) {
  const t = String(topic || '').trim().toLowerCase();
  return load(memDir)
    .filter(c => (!t || c.topic === t) && (c.nextReviewAt || 0) <= now)
    .slice(0, limit);
}

export function reviewCard(memDir, id, { correct = true, now = Date.now() } = {}) {
  const list = load(memDir);
  const card = list.find(c => c.id === String(id || ''));
  if (!card) return { ok: false, error: 'Flashcard non trovata.' };
  card.reviews = (card.reviews || 0) + 1;
  card.box = correct ? Math.min(5, (card.box || 1) + 1) : 1;
  const days = [0, 1, 3, 7, 14, 30][card.box] || 1;
  card.nextReviewAt = now + days * 86400e3;
  save(memDir, list);
  return { ok: true, card, nextDays: days };
}

export function listCards(memDir) {
  const all = load(memDir);
  const now = Date.now();
  return {
    total: all.length,
    dueCount: all.filter(c => (c.nextReviewAt || 0) <= now).length,
    cards: all.slice(0, 40),
  };
}

export function removeCard(memDir, id) {
  const list = load(memDir);
  const next = list.filter(c => c.id !== String(id || ''));
  if (next.length === list.length) return { ok: false, error: 'Flashcard non trovata.' };
  save(memDir, next);
  return { ok: true, total: next.length };
}
