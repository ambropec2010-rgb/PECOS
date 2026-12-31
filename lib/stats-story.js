// Storia di ULTRON (#130): livelli, XP, statistiche cumulative e medaglie sbloccate.
import fs from 'node:fs';
import path from 'node:path';

export function buildUltronStory({ memDir, ownerState, companySnap, studioSnap, automationsCount = 0, pluginsCount = 0, habitsCount = 0 } = {}) {
  const messages = ownerState?.db?.enabled ? (ownerState.db.stats().messages || 0) : (ownerState?.log?.length || 0);
  const facts = ownerState?.mem?.facts?.length || 0;
  const journal = ownerState?.journal?.length || 0;
  const companyTasks = companySnap?.totals?.tasks || 0;
  const videos = studioSnap?.history?.length || 0;

  let firstAt = Date.now();
  if (ownerState?.log?.length && ownerState.log[0].t) firstAt = Math.min(firstAt, ownerState.log[0].t);
  try {
    const st = fs.statSync(path.join(memDir, 'memory.json'));
    if (st.birthtimeMs) firstAt = Math.min(firstAt, st.birthtimeMs);
  } catch {}
  const activeDays = Math.max(1, Math.ceil((Date.now() - firstAt) / 86400e3));

  const xp = messages * 5 + facts * 15 + journal * 25 + companyTasks * 20 + videos * 80 + automationsCount * 40 + pluginsCount * 50 + habitsCount * 20;
  const level = Math.max(1, Math.floor(Math.sqrt(xp / 100)) + 1);
  const nextLevelXp = level * level * 100;
  const estHoursSaved = Math.round(((messages * 0.5 + companyTasks * 8 + videos * 25 + automationsCount * 10) / 60) * 10) / 10;

  const badges = [];
  if (messages >= 50) badges.push('Prima Conversazione Profonda');
  if (facts >= 10) badges.push('Memoria di Ferro');
  if (videos >= 1) badges.push('Regista AI');
  if (companyTasks >= 5) badges.push('CEO Multi-Agente');
  if (automationsCount >= 1) badges.push('Pilota Automatico');
  if (pluginsCount >= 1) badges.push('Architetto Plugin');
  if (habitsCount >= 1) badges.push('Disciplina Quotidiana');
  if (level >= 5) badges.push('Nucleo Evoluto');

  return {
    ok: true,
    level,
    xp,
    nextLevelXp,
    activeDays,
    estHoursSaved,
    stats: { messages, facts, journal, companyTasks, videos, automationsCount, pluginsCount, habitsCount },
    badges,
  };
}
