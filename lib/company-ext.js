// Estensioni Company: Handoff tra reparti (#51), Template azienda (#54) e Agenti personalizzati (#55).
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { writeJsonAtomicSync } from './atomic.js';

const fileOf = memDir => path.join(memDir, 'company-ext.json');

export const COMPANY_TEMPLATES = [
  {
    id: 'creator_yt',
    name: 'Creator YouTube',
    description: 'Focus su idee Shorts, script virali, miniature, commenti e analisi retention.',
    goals: {
      youtube: 'Pubblicare 1 Short al giorno ad alta retention e rispondere ai commenti entro 2 ore.',
      research: 'Trovare ogni mattina 3 trend emergenti nella nicchia del canale.',
      marketing: 'Trasformare ogni video in post promozionali per TikTok e Instagram.',
    },
  },
  {
    id: 'freelance_dev',
    name: 'Freelance Developer',
    description: 'Focus su preventivi, codice pulito, fatture e follow-up clienti.',
    goals: {
      operations: 'Organizzare sprint giornalieri, changelog e checklist di rilascio.',
      finance: 'Tenere sotto controllo fatture emesse, scadenze e budget mensile.',
      sales: 'Preparare proposte chiare e follow-up cortesi per nuovi clienti.',
    },
  },
  {
    id: 'ecommerce',
    name: 'E-commerce & Brand',
    description: 'Schede prodotto, campagne promozionali, assistenza clienti e margini.',
    goals: {
      marketing: 'Creare 3 angoli pubblicitari e schede prodotto orientate alla conversione.',
      sales: 'Rispondere a dubbi clienti e recuperare carrelli abbandonati.',
      finance: 'Monitorare ROAS, costi di spedizione e margine netto.',
    },
  },
  {
    id: 'student',
    name: 'Studente & Ricerca',
    description: 'Riassunti, mappe concettuali, piano di studio e ripasso guidato.',
    goals: {
      research: 'Sintetizzare capitoli e fonti con domande di verifica rapide.',
      memory: 'Conservare definizioni chiave, date d\'esame e formule importanti.',
      operations: 'Organizzare sessioni Pomodoro e obiettivi settimanali di studio.',
    },
  },
];

function load(memDir) {
  try {
    const j = JSON.parse(fs.readFileSync(fileOf(memDir), 'utf8'));
    if (j && typeof j === 'object') return { customAgents: Array.isArray(j.customAgents) ? j.customAgents : [], appliedTemplate: j.appliedTemplate || null };
  } catch {}
  return { customAgents: [], appliedTemplate: null };
}

function save(memDir, data) {
  writeJsonAtomicSync(fileOf(memDir), data);
}

export function extStatus(memDir) {
  const d = load(memDir);
  return { templates: COMPANY_TEMPLATES, appliedTemplate: d.appliedTemplate, customAgents: d.customAgents };
}

export function addCustomAgent(memDir, { name, department = 'research', role = '', instructions = '', color = '#5ef2ff' } = {}) {
  const cleanName = String(name || '').trim().slice(0, 50);
  if (!cleanName) return { ok: false, error: 'Dai un nome al nuovo agente.' };
  const d = load(memDir);
  const key = `custom_${crypto.randomBytes(3).toString('hex')}`;
  const agent = {
    key,
    label: cleanName,
    department: String(department || 'research').trim().toLowerCase(),
    role: String(role || 'Specialista personalizzato').trim().slice(0, 100),
    instructions: String(instructions || '').trim().slice(0, 800),
    color: /^#[0-9a-f]{6}$/i.test(String(color || '')) ? String(color) : '#5ef2ff',
    createdAt: Date.now(),
  };
  d.customAgents.unshift(agent);
  if (d.customAgents.length > 30) d.customAgents.length = 30;
  save(memDir, d);
  return { ok: true, agent, ...extStatus(memDir) };
}

export function removeCustomAgent(memDir, key) {
  const d = load(memDir);
  const before = d.customAgents.length;
  d.customAgents = d.customAgents.filter(a => a.key !== String(key || ''));
  if (d.customAgents.length === before) return { ok: false, error: 'Agente personalizzato non trovato.' };
  save(memDir, d);
  return { ok: true, ...extStatus(memDir) };
}

export function applyTemplate(memDir, templateId, setDeptGoalFn) {
  const tpl = COMPANY_TEMPLATES.find(t => t.id === String(templateId || ''));
  if (!tpl) return { ok: false, error: 'Template azienda non trovato.' };
  const applied = [];
  for (const [dept, goal] of Object.entries(tpl.goals)) {
    if (typeof setDeptGoalFn === 'function') setDeptGoalFn(dept, goal);
    applied.push(dept);
  }
  const d = load(memDir);
  d.appliedTemplate = tpl.id;
  save(memDir, d);
  return { ok: true, template: tpl.name, applied, ...extStatus(memDir) };
}

// Handoff automatico (#51): esegue una catena di reparti passando l'output del precedente al successivo.
export async function runHandoff(steps = [], assignFn) {
  if (!Array.isArray(steps) || steps.length < 2) {
    return { ok: false, error: 'Servono almeno 2 reparti per un handoff.' };
  }
  if (typeof assignFn !== 'function') return { ok: false, error: 'Funzione assign non collegata.' };
  let prevOutput = '';
  const results = [];
  for (let i = 0; i < Math.min(steps.length, 4); i++) {
    const st = steps[i];
    const prompt = prevOutput
      ? `${st.prompt}\n\nLavoro ricevuto dal reparto precedente:\n${prevOutput.slice(0, 2000)}`
      : String(st.prompt || '');
    const r = await assignFn({ department: st.department, agent: st.agent || '', prompt });
    results.push({ step: i + 1, department: st.department, ok: !!r?.ok, output: r?.task?.output || r?.output || '', error: r?.error || null });
    if (!r || !r.ok) return { ok: false, error: r?.error || `Handoff fermato al passo ${i + 1}`, results };
    prevOutput = String(r.task?.output || r.output || '');
  }
  return { ok: true, results, finalOutput: prevOutput };
}
