// Logica dell'azienda di agenti: compiti, esecuzione, approvazioni, pagina del mattino.
// Lo stato vive in memory/company.json (ignorato da Git).
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { DEPARTMENTS, AGENTS, SERVICES, SECTORS, agentById } from './agents.js';
export { SECTORS };
import { memDir, logAction } from '../skills/log.js';
import { select, promptFor } from '../skills/router.js';
import { byId as skillById } from '../skills/catalog.js';
import { writeJsonAtomicSync } from '../lib/atomic.js';

const STATE_FILE = () => path.join(memDir(), 'company.json');
const INTEGRATIONS_FILE = () => path.join(memDir(), 'integrations.json');

const empty = () => ({ goals: [], strategy: '', priorities: [], tasks: [], inbox: [], approvals: [], agents: {}, morning: null, activity: [], deptGoals: {}, agentTools: {}, deptPaused: {}, deptBudgets: {}, deptThemes: {}, deptHours: {}, panelBg: {}, budgetWarned: {}, alarms: [], trash: [], globalNotes: [], lastDigest: '', savedTasks: {}, scheduled: [], contacts: [], comparisons: [], deptNotes: {}, examples: {} });
let S = null;

function st() {
  if (S) return S;
  S = empty();
  try { S = { ...empty(), ...JSON.parse(fs.readFileSync(STATE_FILE(), 'utf8')) }; } catch { /* primo avvio */ }
  return S;
}
function save() {
  try { writeJsonAtomicSync(STATE_FILE(), S); } catch {}
}
export function _reset() { S = null; }

// Cestino: tiene l'ultima azione annullabile per 30 secondi.
const TRASH_MS = 30000;
function pushTrash(s, entry) {
  if (!Array.isArray(s.trash)) s.trash = [];
  const now = Date.now();
  s.trash = s.trash.filter(x => x.expiresAt > now);
  s.trash.unshift({ at: now, expiresAt: now + TRASH_MS, ...entry });
  trim(s.trash, 20);
}
export function undoLast() {
  const s = st();
  const now = Date.now();
  if (!Array.isArray(s.trash)) s.trash = [];
  s.trash = s.trash.filter(x => x.expiresAt > now);
  const e = s.trash.shift();
  if (!e) return { ok: false, error: 'Niente da annullare: il cestino dura 30 secondi.' };
  if (e.kind === 'note') {
    if (!s.deptNotes) s.deptNotes = {};
    const list = Array.isArray(s.deptNotes[e.data.department]) ? s.deptNotes[e.data.department] : [];
    if (e.data.note && !list.some(x => x.id === e.data.note.id)) s.deptNotes[e.data.department] = [e.data.note, ...list].slice(0, 50);
  } else if (e.kind === 'gnote') {
    if (!Array.isArray(s.globalNotes)) s.globalNotes = [];
    if (e.data.note && !s.globalNotes.some(x => x.id === e.data.note.id)) s.globalNotes = [e.data.note, ...s.globalNotes].slice(0, 50);
  } else if (e.kind === 'contact') {
    if (!Array.isArray(s.contacts)) s.contacts = [];
    if (e.data.contact && !s.contacts.some(x => x.id === e.data.contact.id)) s.contacts.unshift(e.data.contact);
  } else if (e.kind === 'saved') {
    if (!s.savedTasks) s.savedTasks = {};
    const list = Array.isArray(s.savedTasks[e.data.department]) ? s.savedTasks[e.data.department] : [];
    if (e.data.item && !list.some(x => x.id === e.data.item.id)) s.savedTasks[e.data.department] = [e.data.item, ...list].slice(0, 50);
  } else if (e.kind === 'alarm') {
    const it = (s.alarms || []).find(x => x.id === e.data.alarm.id);
    if (it) { it.status = 'pending'; delete it.cancelledAt; }
  } else if (e.kind === 'scheduled') {
    const it = (s.scheduled || []).find(x => x.id === e.data.id);
    if (it) { it.status = 'pending'; delete it.cancelledAt; }
  } else if (e.kind === 'example') {
    if (!s.examples) s.examples = {};
    const list = Array.isArray(s.examples[e.data.agent]) ? s.examples[e.data.agent] : [];
    if (e.data.example && !list.some(x => x.id === e.data.example.id)) s.examples[e.data.agent] = [e.data.example, ...list].slice(0, 5);
  }
  save();
  return { ok: true, restored: e.kind, label: e.label || '' };
}

const today = () => new Date().toLocaleDateString('sv-SE');
const trim = (arr, n) => { if (arr.length > n) arr.length = n; };
const firstLine = t => String(t || '').split('\n')[0].slice(0, 80);
const PRIORITIES = ['alta', 'media', 'bassa'];
const normPrio = p => (PRIORITIES.includes(String(p || '').toLowerCase()) ? String(p).toLowerCase() : 'media');
const REPEATS = { none: 0, daily: 86400e3, weekly: 7 * 86400e3 };
const normRepeat = r => (Object.prototype.hasOwnProperty.call(REPEATS, String(r || 'none')) ? String(r) : 'none');
const clampRemind = m => { const n = Math.floor(Number(m) || 0); return n > 0 ? Math.min(n, 1440) : 0; };
const monthStartMs = () => { const d = new Date(); d.setDate(1); d.setHours(0, 0, 0, 0); return d.getTime(); };
const dayKey = ms => new Date(ms).toLocaleDateString('sv-SE');
const last7Days = () => { const out = []; const now = Date.now(); for (let i = 6; i >= 0; i--) out.push(dayKey(now - i * 86400e3)); return out; };
// Orario di lavoro del reparto: "HH:MM" in minuti dalla mezzanotte.
const parseHM = v => { const m = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(String(v || '').trim()); return m ? Number(m[1]) * 60 + Number(m[2]) : null; };
export function inWorkHours(s, department, now = Date.now()) {
  const w = s && s.deptHours && s.deptHours[department];
  if (!w) return true;
  const from = parseHM(w.from), to = parseHM(w.to);
  const d = new Date(now), m = d.getHours() * 60 + d.getMinutes();
  // Giorni di chiusura (0 = domenica, 6 = sabato).
  if (Array.isArray(w.closedDays) && w.closedDays.map(Number).includes(d.getDay())) return false;
  if (from !== null && to !== null && from !== to) {
    const inWin = from < to ? (m >= from && m < to) : (m >= from || m < to);
    if (!inWin) return false;
  }
  // Pausa pranzo: dentro la fascia di pausa il reparto non lavora.
  const bf = parseHM(w.breakFrom), bt = parseHM(w.breakTo);
  if (bf !== null && bt !== null && bf !== bt) {
    const inBreak = bf < bt ? (m >= bf && m < bt) : (m >= bf || m < bt);
    if (inBreak) return false;
  }
  return true;
}
const THEME_HEX = /^#[0-9a-fA-F]{6}$/;
const PANEL_BGS = ['', 'grid', 'dots', 'glass', 'particles'];
// Colore stabile per ogni agente (maglietta in 3D, avatar nel pannello).
const AGENT_PALETTE = ['#00d8ff', '#3fcf8e', '#ffcf4d', '#ff8a3d', '#ff5d7a', '#b07cff', '#4f8cff', '#7fe3ee'];
const agentColor = key => { let h = 0; for (const ch of String(key || '')) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return AGENT_PALETTE[h % AGENT_PALETTE.length]; };

// Limiti per ogni compito: tempo massimo, testo massimo, compiti al giorno.
export const LIMITS = {
  taskMs: Number(process.env.ULTRON_TASK_TIMEOUT_MS) || 180000,
  outputChars: 6000,
  maxTasksPerDay: Number(process.env.ULTRON_AGENT_DAILY_LIMIT) || 200,
};

function withTimeout(promise, ms) {
  let timer;
  const timeout = new Promise(resolve => { timer = setTimeout(() => resolve({ __timeout: true }), ms); });
  return Promise.race([Promise.resolve(promise), timeout]).finally(() => clearTimeout(timer));
}

// Registro delle attivita: chi ha fatto cosa, con esito e durata.
function logActivity(s, entry) {
  if (!Array.isArray(s.activity)) s.activity = [];
  s.activity.unshift({ t: Date.now(), ...entry });
  if (s.activity.length > 200) s.activity.length = 200;
}

// --- Collegamenti ai servizi esterni ---
function integrations() {
  try { return JSON.parse(fs.readFileSync(INTEGRATIONS_FILE(), 'utf8')); } catch { return {}; }
}
export function isConnected(service) {
  const j = integrations()[service];
  return !!(j && (j.connected === true || j.access_token));
}
export function serviceStatus() {
  return SERVICES.map(s => ({ key: s.key, label: s.label, connected: isConnected(s.key) }));
}

// --- Agenti ---
// Strumenti: gli agenti con tools:true hanno il browser; il capo può accenderli o spegnerli per agente.
const toolsOn = (s, a) => (s.agentTools && a.key in s.agentTools ? !!s.agentTools[a.key] : !!a.tools);
const withDept = (s, a) => ({
  ...a,
  tools: toolsOn(s, a),
  deptGoal: (s.deptGoals && s.deptGoals[a.department] && s.deptGoals[a.department].goal) || '',
  examples: (s.examples && Array.isArray(s.examples[a.key])) ? s.examples[a.key] : [],
});

function agentSystem(agent, prompt, executing = false) {
  const dep = DEPARTMENTS.find(d => d.key === agent.department);
  const relevant = promptFor(select(prompt));
  const skills = (agent.skills || []).length ? `\nSkill del catalogo utili: ${agent.skills.join(', ')}.` : '';
  const goal = agent.deptGoal ? `\nObiettivo del reparto: ${agent.deptGoal}` : '';
  const ex = (agent.examples || []).slice(0, 3);
  const examples = ex.length ? `\nEsempi di risposte buone da imitare (stile e formato):\n${ex.map(e => '- ' + String(e.text).replace(/\s+/g, ' ').slice(0, 400)).join('\n')}` : '';
  const connected = executing ? '' : agent.service ? (isConnected(agent.service) ? 'Il servizio esterno e collegato.' : 'Il servizio esterno NON e collegato: prepara solo una bozza, senza inviare nulla.') : '';
  const approval = executing
    ? '\nIl capo ha approvato questa azione: esegui ORA il lavoro. Se hai strumenti (browser, siti collegati) usali davvero e riporta in breve cosa hai fatto; se non hai strumenti, scrivi il testo finale pronto da inviare e in una riga i passi esatti per inviarlo.'
    : agent.approval
      ? '\nQuesta azione e esterna o costa denaro: produci il testo o il piano completo, ma NON inviare, pubblicare o spendere. Il capo la approva dalla pagina del mattino.'
      : '';
  return [
    `Sei l agente "${agent.label}" del reparto ${dep?.subtitle || agent.department} (${dep?.title || ''}) di un azienda gestita da agenti AI per il capo (l utente).`,
    agent.role, goal, examples,
    'Rispondi in italiano, breve e operativo. Non inventare dati: se manca un dato, scrivi che manca.',
    connected, approval, skills, relevant,
  ].filter(Boolean).join('\n');
}

export async function assign({ department, agent, prompt, priority }, runModel, retry = false) {
  const a = agentById(agent) || AGENTS.find(x => x.department === department);
  if (!a) return { ok: false, error: 'Agente non trovato' };
  const text = String(prompt || '').trim();
  if (!text) return { ok: false, error: 'Scrivi il compito da assegnare' };
  const prio = normPrio(priority);
  const s = st();
  if (s.deptPaused && s.deptPaused[a.department]) return { ok: false, error: 'Reparto in pausa: riprendilo per assegnare nuovi compiti.' };
  if (!inWorkHours(s, a.department)) {
    const w = s.deptHours[a.department];
    return { ok: false, error: `Fuori orario di lavoro (${w.from}–${w.to}): il reparto riprende in orario.` };
  }
  const startOfDay = new Date(); startOfDay.setHours(0, 0, 0, 0);
  if (s.tasks.filter(t => t.createdAt >= startOfDay.getTime()).length >= LIMITS.maxTasksPerDay) {
    return { ok: false, error: `Limite giornaliero raggiunto (${LIMITS.maxTasksPerDay} compiti al giorno). Riprova domani o alza ULTRON_AGENT_DAILY_LIMIT.` };
  }
  const budget = Number(s.deptBudgets && s.deptBudgets[a.department] || 0);
  if (budget > 0) {
    const used = s.tasks.filter(t => t.department === a.department && t.createdAt >= monthStartMs()).length;
    if (used >= budget) return { ok: false, error: `Budget del reparto raggiunto: ${used}/${budget} compiti questo mese.` };
  }
  const task = {
    id: crypto.randomBytes(4).toString('hex'), department: a.department, agent: a.key,
    prompt: text.slice(0, 2000), status: 'running', createdAt: Date.now(), requiresApproval: !!a.approval, priority: prio,
    ...(retry ? { retried: true } : {}),
  };
  s.tasks.unshift(task); trim(s.tasks, 100); save();
  logActivity(s, { agent: a.key, label: a.label, taskId: task.id, action: 'start', status: 'running', note: firstLine(text), priority: prio });
  let output = '', timedOut = false, failed = false;
  const eff = withDept(s, a);
  if (runModel) {
    try {
      const r = await withTimeout(runModel(agentSystem(eff, text), text, eff), LIMITS.taskMs);
      if (r && r.__timeout) {
        timedOut = true; failed = true;
        output = `Tempo scaduto: il compito ha superato il limite di ${Math.round(LIMITS.taskMs / 1000)} secondi ed è stato fermato.`;
      } else if (r && r.ok) output = r.text;
      else { failed = true; output = r && r.error ? `Errore modello: ${r.error}` : ''; }
    } catch (e) { failed = true; output = `Errore: ${e.message}`; }
  }
  task.output = String(output || '').trim().slice(0, LIMITS.outputChars);
  task.finishedAt = Date.now();
  task.elapsedMs = task.finishedAt - task.createdAt;
  if (a.approval && !timedOut) {
    task.status = 'waiting_approval';
    s.approvals.unshift({
      id: crypto.randomBytes(4).toString('hex'), taskId: task.id, department: a.department, agent: a.key,
      label: `${a.label}: ${firstLine(text)}`, summary: task.output.slice(0, 400) || text.slice(0, 200),
      status: 'pending', createdAt: Date.now(),
    });
    trim(s.approvals, 100);
    logActivity(s, { agent: a.key, label: a.label, taskId: task.id, action: 'approval_request', status: 'waiting_approval', note: firstLine(text) });
  } else task.status = timedOut ? 'timeout' : 'done';
  s.agents[a.key] = { lastRun: Date.now(), lastStatus: task.status, lastOutput: task.output.slice(0, 2000) };
  s.inbox.unshift({ id: task.id, agent: a.key, label: a.label, text: task.output.slice(0, 500), t: Date.now(), status: task.status });
  trim(s.inbox, 60);
  logActivity(s, { agent: a.key, label: a.label, taskId: task.id, action: 'finish', status: task.status, note: firstLine(text), elapsedMs: task.elapsedMs, priority: prio });
  save();
  logAction({ skill: `company.${a.department}.${a.key}`, ok: !failed, message: firstLine(text) });
  // Riprova automatica: se il modello fallisce o va in timeout, riprova una volta da solo.
  if (failed && !retry && !a.approval) {
    logActivity(s, { agent: a.key, label: a.label, taskId: task.id, action: 'retry', status: 'running', note: firstLine(text) });
    save();
    return assign({ department: a.department, agent: a.key, prompt: text, priority: prio }, runModel, true);
  }
  return { ok: true, task, agent: a.key, label: a.label };
}

// Stesso compito a piu agenti: uno dopo l altro, per non sovraccaricare il modello.
export async function assignMany({ department, agents, prompt, priority }, runModel) {
  const text = String(prompt || '').trim();
  if (!text) return { ok: false, error: 'Scrivi il compito da assegnare' };
  const keys = Array.isArray(agents) ? [...new Set(agents.map(String))].slice(0, 12) : [];
  const list = keys.map(k => agentById(k)).filter(Boolean);
  if (!list.length) return { ok: false, error: 'Scegli almeno un agente' };
  const results = [];
  for (const a of list) {
    try {
      const r = await assign({ department: a.department, agent: a.key, prompt: text, priority }, runModel);
      results.push({ agent: a.key, label: a.label, ok: !!r.ok, taskId: r.task?.id || null, status: r.task?.status || null, error: r.error || '' });
    } catch (e) { results.push({ agent: a.key, label: a.label, ok: false, error: e.message }); }
  }
  return { ok: true, results, done: results.filter(x => x.ok).length, failed: results.filter(x => !x.ok).length };
}

export function decide(id, approved) {
  const s = st();
  const ap = s.approvals.find(x => x.id === id);
  if (!ap || ap.status !== 'pending') return { ok: false, error: 'Richiesta non trovata o gia decisa' };
  ap.status = approved ? 'approved' : 'denied';
  ap.decidedAt = Date.now();
  const task = s.tasks.find(t => t.id === ap.taskId);
  if (task) task.status = approved ? 'approved' : 'denied';
  logActivity(s, { agent: ap.agent, taskId: ap.taskId, action: approved ? 'approved' : 'denied', status: task?.status || (approved ? 'approved' : 'denied'), note: ap.label });
  save();
  logAction({ skill: `company.approval.${ap.agent}`, ok: true, confirmed: true, message: `${approved ? 'Approvato' : 'Rifiutato'}: ${ap.label}` });
  return { ok: true, approval: ap };
}

// Esegue il lavoro approvato dal capo. Gli agenti con strumenti (browser collegato) agiscono
// davvero; gli altri preparano il messaggio finale pronto da inviare. Registra esito e tempo.
export async function runApproved(taskId, runModel) {
  const s = st();
  const task = s.tasks.find(t => t.id === taskId);
  if (!task) return { ok: false, error: 'Compito non trovato' };
  if (task.status !== 'approved') return { ok: false, error: 'Il compito non e approvato' };
  const a = agentById(task.agent) || AGENTS.find(x => x.key === task.agent);
  if (!a) return { ok: false, error: 'Agente non trovato' };
  const eff = withDept(s, a);
  const canAct = !!eff.tools;
  task.execution = { status: 'running', startedAt: Date.now(), mode: canAct ? 'tools' : 'ready' };
  s.agents[a.key] = { ...(s.agents[a.key] || {}), lastStatus: 'executing', lastRun: Date.now() };
  logActivity(s, { agent: a.key, label: a.label, taskId: task.id, action: 'execute_start', status: 'running', note: firstLine(task.prompt) });
  save();
  const prompt = `Il capo ha approvato questa azione: ${task.prompt}`;
  let output = '', timedOut = false, ok = false;
  if (runModel) {
    try {
      const r = await withTimeout(runModel(agentSystem(eff, prompt, true), prompt, eff), LIMITS.taskMs);
      if (r && r.__timeout) {
        timedOut = true;
        output = `Tempo scaduto: l esecuzione ha superato il limite di ${Math.round(LIMITS.taskMs / 1000)} secondi ed e stata fermata.`;
      } else {
        ok = !!(r && r.ok);
        output = ok ? r.text : (r && r.error ? `Errore modello: ${r.error}` : '');
      }
    } catch (e) { output = `Errore: ${e.message}`; }
  }
  task.execution = { ...task.execution, finishedAt: Date.now(), elapsedMs: Date.now() - task.execution.startedAt, status: timedOut ? 'timeout' : ok ? (canAct ? 'executed' : 'ready') : 'failed' };
  task.finalOutput = String(output || '').trim().slice(0, LIMITS.outputChars);
  task.status = timedOut ? 'timeout' : ok ? (canAct ? 'executed' : 'ready') : 'error';
  s.agents[a.key] = { lastRun: Date.now(), lastStatus: task.status, lastOutput: (canAct ? 'ESEGUITO: ' : 'PRONTO DA INVIARE: ') + task.finalOutput.slice(0, 1900) };
  s.inbox.unshift({ id: task.id, agent: a.key, label: a.label, text: task.finalOutput.slice(0, 500), t: Date.now(), status: task.status });
  trim(s.inbox, 60);
  logActivity(s, { agent: a.key, label: a.label, taskId: task.id, action: 'execute_end', status: task.status, note: firstLine(task.prompt), elapsedMs: task.execution.elapsedMs });
  save();
  logAction({ skill: `company.execute.${a.key}`, ok, message: firstLine(task.prompt) });
  return { ok, task, agent: a.key, mode: canAct ? 'tools' : 'ready', error: ok ? undefined : task.finalOutput.slice(0, 300) || 'Esecuzione non riuscita' };
}

export function setGoal({ goal, strategy, priority }) {
  const s = st();
  if (typeof goal === 'string' && goal.trim()) { s.goals = [goal.trim().slice(0, 300), ...s.goals.filter(g => g !== goal.trim())].slice(0, 10); }
  if (typeof strategy === 'string') s.strategy = strategy.slice(0, 2000);
  if (typeof priority === 'string' && priority.trim()) { s.priorities = [priority.trim().slice(0, 300), ...s.priorities.filter(p => p !== priority.trim())].slice(0, 10); }
  save();
  return { ok: true };
}

// Obiettivo del reparto: gli agenti del reparto lo leggono a ogni compito.
export function setDeptGoal({ department, goal } = {}) {
  const d = DEPARTMENTS.find(x => x.key === department);
  if (!d) return { ok: false, error: 'Reparto non trovato' };
  const s = st();
  if (!s.deptGoals) s.deptGoals = {};
  const g = String(goal || '').trim().slice(0, 300);
  if (g) s.deptGoals[d.key] = { goal: g, updatedAt: Date.now() };
  else delete s.deptGoals[d.key];
  save();
  return { ok: true, department: d.key, goal: g };
}

// Strumenti per agente: il capo accende o spegne il browser per un singolo agente.
export function setAgentTools(agentKey, on) {
  const a = agentById(agentKey);
  if (!a) return { ok: false, error: 'Agente non trovato' };
  const s = st();
  if (!s.agentTools) s.agentTools = {};
  s.agentTools[a.key] = !!on;
  save();
  return { ok: true, agent: a.key, tools: !!on };
}

// --- Pausa, budget e compiti salvati per reparto ---
export function setDeptPaused(department, on) {
  const d = DEPARTMENTS.find(x => x.key === department);
  if (!d) return { ok: false, error: 'Reparto non trovato' };
  const s = st();
  if (!s.deptPaused) s.deptPaused = {};
  if (on) s.deptPaused[d.key] = { since: Date.now() };
  else delete s.deptPaused[d.key];
  save();
  return { ok: true, department: d.key, paused: !!on };
}

// Budget compiti al mese per reparto (0 = nessun limite).
export function setDeptBudget({ department, limit } = {}) {
  const d = DEPARTMENTS.find(x => x.key === department);
  if (!d) return { ok: false, error: 'Reparto non trovato' };
  const n = Math.max(0, Math.min(100000, Math.floor(Number(limit) || 0)));
  const s = st();
  if (!s.deptBudgets) s.deptBudgets = {};
  if (n > 0) s.deptBudgets[d.key] = n;
  else delete s.deptBudgets[d.key];
  save();
  return { ok: true, department: d.key, limit: n };
}

// Colore accento del reparto scelto dal capo (vuoto = colore predefinito).
export function setDeptTheme({ department, color } = {}) {
  const d = DEPARTMENTS.find(x => x.key === department);
  if (!d) return { ok: false, error: 'Reparto non trovato' };
  const s = st();
  if (!s.deptThemes || typeof s.deptThemes !== 'object') s.deptThemes = {};
  const c = String(color || '').trim();
  if (!c) { delete s.deptThemes[d.key]; save(); return { ok: true, department: d.key, color: '' }; }
  if (!THEME_HEX.test(c)) return { ok: false, error: 'Scegli un colore valido (es. #00d8ff)' };
  s.deptThemes[d.key] = c;
  save();
  return { ok: true, department: d.key, color: c };
}

// Sfondo del pannello del reparto: predefinito, griglia, puntini o vetro.
export function setDeptPanelBg({ department, bg } = {}) {
  const d = DEPARTMENTS.find(x => x.key === department);
  if (!d) return { ok: false, error: 'Reparto non trovato' };
  const s = st();
  if (!s.panelBg || typeof s.panelBg !== 'object') s.panelBg = {};
  const v = String(bg || '').trim();
  if (!PANEL_BGS.includes(v)) return { ok: false, error: 'Sfondo non valido' };
  if (v) s.panelBg[d.key] = v; else delete s.panelBg[d.key];
  save();
  return { ok: true, department: d.key, bg: v };
}

// Orario di lavoro del reparto: fuori orario compiti e programmati aspettano.
export function setDeptHours({ department, from, to, breakFrom, breakTo, closedDays } = {}) {
  const d = DEPARTMENTS.find(x => x.key === department);
  if (!d) return { ok: false, error: 'Reparto non trovato' };
  const s = st();
  if (!s.deptHours || typeof s.deptHours !== 'object') s.deptHours = {};
  const f = String(from || '').trim(), t = String(to || '').trim();
  const bf = String(breakFrom || '').trim(), bt = String(breakTo || '').trim();
  const cd = [...new Set((Array.isArray(closedDays) ? closedDays : []).map(Number).filter(n => Number.isInteger(n) && n >= 0 && n <= 6))];
  const hasWin = !!(f || t), hasBreak = !!(bf || bt), hasClosed = cd.length > 0;
  if (!hasWin && !hasBreak && !hasClosed) { delete s.deptHours[d.key]; save(); return { ok: true, department: d.key, from: '', to: '', breakFrom: '', breakTo: '', closedDays: [] }; }
  if (hasWin) {
    const a = parseHM(f), b = parseHM(t);
    if (a === null || b === null) return { ok: false, error: 'Scrivi un orario valido (es. 09:00 e 18:00)' };
    if (a === b) return { ok: false, error: 'Ora di inizio e di fine uguali: scegli due orari diversi' };
  }
  if (hasBreak) {
    const ba = parseHM(bf), bb = parseHM(bt);
    if (ba === null || bb === null) return { ok: false, error: 'Scrivi una pausa valida (es. 13:00 e 14:00)' };
    if (ba === bb) return { ok: false, error: 'Pausa con inizio e fine uguali: scegli due orari diversi' };
  }
  s.deptHours[d.key] = { from: hasWin ? f : '', to: hasWin ? t : '', ...(hasBreak ? { breakFrom: bf, breakTo: bt } : {}), ...(hasClosed ? { closedDays: cd.sort() } : {}) };
  save();
  return { ok: true, department: d.key, from: s.deptHours[d.key].from, to: s.deptHours[d.key].to, breakFrom: hasBreak ? bf : '', breakTo: hasBreak ? bt : '', closedDays: hasClosed ? cd.sort() : [] };
}

// Avviso budget all'80%: una sola volta al mese per reparto.
export function takeBudgetWarning(department) {
  const d = DEPARTMENTS.find(x => x.key === department);
  if (!d) return null;
  const s = st();
  const limit = Number(s.deptBudgets && s.deptBudgets[d.key] || 0);
  if (limit <= 0) return null;
  const month = today().slice(0, 7);
  if (!s.budgetWarned || typeof s.budgetWarned !== 'object') s.budgetWarned = {};
  if (s.budgetWarned[d.key] === month) return null;
  const used = s.tasks.filter(t => t.department === d.key && t.createdAt >= monthStartMs()).length;
  if (used >= limit * 0.8) {
    s.budgetWarned[d.key] = month;
    save();
    return { department: d.key, label: d.subtitle || d.title, limit, used, pct: Math.min(100, Math.round(used / limit * 100)) };
  }
  return null;
}

// Sveglie libere: promemoria a un'ora fissa, senza compito.
export function addAlarm({ at, text, department, repeat } = {}) {
  const when = Number(at);
  if (!Number.isFinite(when) || when < Date.now() + 5000) return { ok: false, error: 'Scegli un orario futuro per la sveglia' };
  const t = String(text || '').trim().slice(0, 200);
  if (!t) return { ok: false, error: 'Scrivi il testo della sveglia' };
  const s = st();
  if (!Array.isArray(s.alarms)) s.alarms = [];
  const dep = DEPARTMENTS.find(x => x.key === department)?.key || '';
  const rp = Object.prototype.hasOwnProperty.call(REPEATS, String(repeat || 'none')) ? String(repeat) : 'none';
  const a = { id: crypto.randomBytes(4).toString('hex'), at: when, text: t, department: dep, status: 'pending', repeat: rp, createdAt: Date.now() };
  s.alarms.unshift(a); trim(s.alarms, 100);
  save();
  return { ok: true, alarm: a };
}
export function cancelAlarm(id) {
  const s = st();
  const it = (s.alarms || []).find(x => x.id === id);
  if (!it || it.status !== 'pending') return { ok: false, error: 'Sveglia non trovata o gia partita' };
  pushTrash(s, { kind: 'alarm', label: `sveglia: ${firstLine(it.text)}`, data: { alarm: { ...it } } });
  it.status = 'cancelled'; it.cancelledAt = Date.now();
  save();
  return { ok: true };
}
export function takeDueAlarms(now = Date.now()) {
  const s = st();
  const out = [];
  for (const it of s.alarms || []) {
    if (it.status !== 'pending' || it.at > now) continue;
    it.status = 'rung'; it.rungAt = Date.now();
    // Sveglia ricorrente: crea la prossima occorrenza.
    const step = REPEATS[it.repeat] || 0;
    if (step) {
      let next = it.at + step;
      while (next < now + 60000) next += step;
      s.alarms.unshift({ id: crypto.randomBytes(4).toString('hex'), at: next, text: it.text, department: it.department || '', status: 'pending', repeat: it.repeat, createdAt: Date.now(), fromAlarm: it.id });
      trim(s.alarms, 100);
    }
    out.push({ id: it.id, text: it.text, department: it.department, at: it.at, repeat: it.repeat || 'none' });
  }
  if (out.length) save();
  return out;
}

// Esporta e importa un singolo reparto: obiettivo, note, compiti salvati.
export function exportDept(department) {
  const d = DEPARTMENTS.find(x => x.key === department);
  if (!d) return { ok: false, error: 'Reparto non trovato' };
  const s = st();
  const data = {
    format: 'ultron-reparto-1', department: d.key, exportedAt: Date.now(),
    goal: (s.deptGoals && s.deptGoals[d.key] && s.deptGoals[d.key].goal) || '',
    notes: Array.isArray(s.deptNotes?.[d.key]) ? s.deptNotes[d.key] : [],
    savedTasks: Array.isArray(s.savedTasks?.[d.key]) ? s.savedTasks[d.key] : [],
  };
  return { ok: true, department: d.key, data };
}
export function importDept(data, targetDepartment) {
  const src = data && typeof data === 'object' ? data : null;
  if (!src || src.format !== 'ultron-reparto-1') return { ok: false, error: 'File del reparto non valido' };
  const d = DEPARTMENTS.find(x => x.key === targetDepartment);
  if (!d) return { ok: false, error: 'Reparto non trovato' };
  const s = st();
  let notesAdded = 0, savedAdded = 0;
  if (src.goal) {
    if (!s.deptGoals) s.deptGoals = {};
    if (!s.deptGoals[d.key]) s.deptGoals[d.key] = { goal: String(src.goal).slice(0, 300), updatedAt: Date.now() };
  }
  if (!s.deptNotes) s.deptNotes = {};
  const notes = Array.isArray(s.deptNotes[d.key]) ? s.deptNotes[d.key] : [];
  for (const n of Array.isArray(src.notes) ? src.notes.slice(0, 50) : []) {
    const text = String(n?.text || '').trim().slice(0, 500);
    if (!text || notes.some(x => x.text === text)) continue;
    notes.unshift({ id: crypto.randomBytes(4).toString('hex'), text, createdAt: Date.now(), pinned: !!n.pinned });
    notesAdded++;
  }
  if (notes.length) s.deptNotes[d.key] = notes;
  if (!s.savedTasks) s.savedTasks = {};
  const saved = Array.isArray(s.savedTasks[d.key]) ? s.savedTasks[d.key] : [];
  for (const t of Array.isArray(src.savedTasks) ? src.savedTasks.slice(0, 50) : []) {
    const text = String(t?.text || '').trim().slice(0, 500);
    if (!text || saved.some(x => x.text === text)) continue;
    saved.unshift({ id: crypto.randomBytes(4).toString('hex'), text, agent: '', createdAt: Date.now(), copiedFrom: src.department || '' });
    savedAdded++;
  }
  if (saved.length) s.savedTasks[d.key] = saved;
  save();
  return { ok: true, department: d.key, notesAdded, savedAdded };
}

// Statistiche del reparto per i grafici: compiti per agente e per ora (ultimi 7 giorni).
function deptStats(s, department) {
  const since = Date.now() - 7 * 86400e3;
  const okStatus = ['done', 'approved', 'executed', 'ready'];
  const tasks = s.tasks.filter(t => t.department === department && t.createdAt >= since);
  const agents = (DEPARTMENTS.find(d => d.key === department)?.agents || []).map(a => ({ key: a.key, label: a.label, total: 0, done: 0 }));
  const byKey = Object.fromEntries(agents.map(x => [x.key, x]));
  for (const t of tasks) {
    const x = byKey[t.agent];
    if (!x) continue;
    x.total++;
    if (okStatus.includes(t.status)) x.done++;
  }
  const agentStats = agents.filter(x => x.total > 0).sort((a, b) => b.total - a.total || a.label.localeCompare(b.label)).slice(0, 8);
  const hourly = Array.from({ length: 24 }, (_, hour) => ({ hour, count: 0 }));
  for (const t of tasks) hourly[new Date(t.createdAt).getHours()].count++;
  return {
    agentStats, hourly, weekTotal: tasks.length,
    weekDone: tasks.filter(t => okStatus.includes(t.status)).length,
    weekWaiting: tasks.filter(t => t.status === 'waiting_approval').length,
    weekFailed: tasks.filter(t => ['error', 'timeout', 'denied'].includes(t.status)).length,
  };
}

// Compiti salvati: modelli pronti da riusare per un agente o per il reparto.
// Copia un compito salvato in uno o piu reparti.
export function copySavedTask({ id, toDepartment, toDepartments } = {}) {
  const keys = Array.isArray(toDepartments) ? toDepartments : (toDepartment ? [toDepartment] : []);
  const dests = [...new Set(keys.map(String))].map(k => DEPARTMENTS.find(x => x.key === k)).filter(Boolean);
  if (!dests.length) return { ok: false, error: 'Scegli almeno un reparto di destinazione' };
  const s = st();
  let item = null, from = '';
  for (const [k, list] of Object.entries(s.savedTasks || {})) {
    if (!Array.isArray(list)) continue;
    const f = list.find(x => x.id === id);
    if (f) { item = f; from = k; break; }
  }
  if (!item) return { ok: false, error: 'Compito salvato non trovato' };
  if (!s.savedTasks) s.savedTasks = {};
  const copied = [], skipped = [];
  for (const dest of dests) {
    if (dest.key === from) { skipped.push({ department: dest.key, error: 'Stesso reparto di partenza' }); continue; }
    const list = Array.isArray(s.savedTasks[dest.key]) ? s.savedTasks[dest.key] : [];
    if (list.some(x => x.text === item.text && !x.agent)) { skipped.push({ department: dest.key, error: 'Gia salvato in questo reparto' }); continue; }
    const copy = { id: crypto.randomBytes(4).toString('hex'), text: item.text, agent: '', createdAt: Date.now(), copiedFrom: from };
    s.savedTasks[dest.key] = [copy, ...list].slice(0, 50);
    copied.push({ department: dest.key, saved: copy });
  }
  if (copied.length) save();
  if (!copied.length) return { ok: false, duplicate: skipped.some(x => /Gia salvato/.test(x.error)), error: skipped[0]?.error || 'Compito non copiato', skipped };
  return { ok: true, copied, skipped, to: copied[0].department, saved: copied[0].saved };
}
export function saveTask({ department, agent, text } = {}) {
  const a = agent ? agentById(agent) : null;
  const key = a?.department || DEPARTMENTS.find(x => x.key === department)?.key;
  if (!key) return { ok: false, error: 'Reparto non trovato' };
  const t = String(text || '').trim().slice(0, 500);
  if (!t) return { ok: false, error: 'Scrivi il compito da salvare' };
  const s = st();
  if (!s.savedTasks) s.savedTasks = {};
  const list = Array.isArray(s.savedTasks[key]) ? s.savedTasks[key] : [];
  const same = list.find(x => x.text === t && (x.agent || '') === (a?.key || ''));
  if (same) return { ok: true, duplicate: true, saved: same };
  const item = { id: crypto.randomBytes(4).toString('hex'), text: t, agent: a?.key || '', createdAt: Date.now() };
  s.savedTasks[key] = [item, ...list].slice(0, 50);
  save();
  return { ok: true, saved: item };
}
export function removeSavedTask(id) {
  const s = st();
  let removed = false;
  for (const [k, list] of Object.entries(s.savedTasks || {})) {
    if (!Array.isArray(list)) continue;
    const found = list.find(x => x.id === id);
    const next = list.filter(x => x.id !== id);
    if (next.length !== list.length) {
      s.savedTasks[k] = next; removed = true;
      pushTrash(s, { kind: 'saved', label: `compito salvato: ${firstLine(found?.text || '')}`, data: { department: k, item: found } });
    }
  }
  if (!removed) return { ok: false, error: 'Compito salvato non trovato' };
  save();
  return { ok: true };
}

// --- Compiti programmati: partono da soli all orario scelto ---
export function scheduleTask({ department, agent, prompt, priority, at, repeat, remind, nextAgent, nextPrompt, chain } = {}) {
  const a = agentById(agent) || AGENTS.find(x => x.department === department);
  if (!a) return { ok: false, error: 'Agente non trovato' };
  const text = String(prompt || '').trim();
  if (!text) return { ok: false, error: 'Scrivi il compito da programmare' };
  // Compito in serie: dopo questo, partono altri compiti (fino a 5) uno dopo l'altro.
  const steps = [];
  if (Array.isArray(chain)) {
    for (const stp of chain.slice(0, 5)) {
      const sp = String(stp?.prompt || '').trim();
      const sa = stp?.agent ? agentById(stp.agent) : null;
      if (!sp && !sa) continue;
      if (!sa) return { ok: false, error: 'Scegli l agente di ogni passo del compito in serie' };
      if (!sp) return { ok: false, error: 'Scrivi il compito di ogni passo della serie' };
      steps.push({ agent: sa.key, prompt: sp.slice(0, 2000) });
    }
  }
  const nextText = String(nextPrompt || '').trim();
  const nextA = nextAgent ? agentById(nextAgent) : null;
  if (!steps.length && nextText) {
    if (!nextA) return { ok: false, error: 'Scegli l agente del compito successivo' };
    steps.push({ agent: nextA.key, prompt: nextText.slice(0, 2000) });
  }
  const when = Number(at);
  if (!Number.isFinite(when) || when < Date.now() + 5000) return { ok: false, error: 'Scegli un orario futuro per il compito' };
  if (when > Date.now() + 90 * 24 * 3600e3) return { ok: false, error: 'Data troppo lontana (massimo 90 giorni)' };
  const s = st();
  if (!Array.isArray(s.scheduled)) s.scheduled = [];
  const item = {
    id: crypto.randomBytes(4).toString('hex'), agent: a.key, department: a.department, label: a.label,
    prompt: text.slice(0, 2000), priority: normPrio(priority), at: when, status: 'pending', createdAt: Date.now(),
    repeat: normRepeat(repeat), remind: clampRemind(remind), reminded: false,
    next: steps, nextAgent: steps[0]?.agent || '', nextPrompt: steps[0]?.prompt || '',
  };
  s.scheduled.unshift(item);
  trim(s.scheduled, 100);
  save();
  return { ok: true, scheduled: item };
}
export function cancelScheduled(id) {
  const s = st();
  const it = (s.scheduled || []).find(x => x.id === id);
  if (!it || it.status !== 'pending') return { ok: false, error: 'Compito programmato non trovato o gia partito' };
  pushTrash(s, { kind: 'scheduled', label: `compito programmato: ${firstLine(it.prompt || '')}`, data: { id: it.id } });
  it.status = 'cancelled'; it.cancelledAt = Date.now();
  save();
  return { ok: true };
}
// Cambia l orario di un compito programmato ancora in attesa.
export function rescheduleTask(id, at) {
  const s = st();
  const it = (s.scheduled || []).find(x => x.id === id);
  if (!it || it.status !== 'pending') return { ok: false, error: 'Compito programmato non trovato o gia partito' };
  const when = Number(at);
  if (!Number.isFinite(when) || when < Date.now() + 5000) return { ok: false, error: 'Scegli un orario futuro per il compito' };
  if (when > Date.now() + 90 * 24 * 3600e3) return { ok: false, error: 'Data troppo lontana (massimo 90 giorni)' };
  it.at = when;
  it.editedAt = Date.now();
  it.reminded = false;
  save();
  return { ok: true, scheduled: it };
}
// Prende i compiti arrivati all orario. Salta i reparti in pausa: partono alla ripresa.
export function takeDueScheduled(now = Date.now()) {
  const s = st();
  const out = [];
  for (const it of s.scheduled || []) {
    if (it.status !== 'pending' || it.at > now) continue;
    if (s.deptPaused && s.deptPaused[it.department]) continue;
    if (!inWorkHours(s, it.department, now)) continue;
    it.status = 'running'; it.startedAt = Date.now();
    out.push(it);
  }
  if (out.length) save();
  return out;
}
export function finishScheduled(id, taskId, status, error) {
  const s = st();
  const it = (s.scheduled || []).find(x => x.id === id);
  if (!it) return;
  it.finishedAt = Date.now();
  it.taskId = taskId || null;
  it.status = status || (taskId ? 'done' : 'error');
  if (error) it.error = String(error).slice(0, 300);
  // Compito ricorrente: crea la prossima occorrenza (giorno o settimana dopo).
  const step = REPEATS[it.repeat] || 0;
  if (step && it.status !== 'cancelled') {
    let next = it.at + step;
    const now = Date.now();
    while (next < now + 5000) next += step;
    const copy = {
      id: crypto.randomBytes(4).toString('hex'), agent: it.agent, department: it.department, label: it.label,
      prompt: it.prompt, priority: it.priority, at: next, status: 'pending', createdAt: Date.now(),
      repeat: it.repeat, remind: it.remind || 0, reminded: false, fromRecurring: it.id,
      next: Array.isArray(it.next) ? it.next : [], nextAgent: it.nextAgent || '', nextPrompt: it.nextPrompt || '',
    };
    if (!Array.isArray(s.scheduled)) s.scheduled = [];
    s.scheduled.unshift(copy);
    trim(s.scheduled, 100);
    it.nextId = copy.id;
    it.nextAt = next;
  }
  save();
}
// Promemoria: restituisce i compiti in arrivo il cui avviso va mandato adesso.
export function takeDueReminders(now = Date.now()) {
  const s = st();
  const out = [];
  for (const it of s.scheduled || []) {
    if (it.status !== 'pending' || !it.remind || it.reminded) continue;
    if (s.deptPaused && s.deptPaused[it.department]) continue;
    if (!inWorkHours(s, it.department, now)) continue;
    if (it.at <= now) continue;
    if (it.at - now <= it.remind * 60000) {
      it.reminded = true;
      out.push({ id: it.id, label: it.label, department: it.department, prompt: it.prompt, at: it.at, minutes: Math.max(1, Math.round((it.at - now) / 60000)) });
    }
  }
  if (out.length) save();
  return out;
}

// --- Blocco note per reparto ---
export function toggleNotePin(department, id) {
  const d = DEPARTMENTS.find(x => x.key === department);
  if (!d) return { ok: false, error: 'Reparto non trovato' };
  const s = st();
  const list = Array.isArray(s.deptNotes?.[d.key]) ? s.deptNotes[d.key] : [];
  const n = list.find(x => x.id === id);
  if (!n) return { ok: false, error: 'Nota non trovata' };
  n.pinned = !n.pinned;
  list.sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0));
  s.deptNotes[d.key] = list;
  save();
  return { ok: true, pinned: !!n.pinned };
}
export function addNote({ department, text } = {}) {
  const d = DEPARTMENTS.find(x => x.key === department);
  if (!d) return { ok: false, error: 'Reparto non trovato' };
  const t = String(text || '').trim().slice(0, 500);
  if (!t) return { ok: false, error: 'Scrivi la nota da salvare' };
  const s = st();
  if (!s.deptNotes || typeof s.deptNotes !== 'object') s.deptNotes = {};
  const list = Array.isArray(s.deptNotes[d.key]) ? s.deptNotes[d.key] : [];
  const note = { id: crypto.randomBytes(4).toString('hex'), text: t, createdAt: Date.now() };
  s.deptNotes[d.key] = [note, ...list].slice(0, 50);
  save();
  return { ok: true, note };
}
export function removeNote(department, id) {
  const d = DEPARTMENTS.find(x => x.key === department);
  if (!d) return { ok: false, error: 'Reparto non trovato' };
  const s = st();
  const list = Array.isArray(s.deptNotes?.[d.key]) ? s.deptNotes[d.key] : [];
  const note = list.find(x => x.id === id);
  const next = list.filter(x => x.id !== id);
  if (next.length === list.length) return { ok: false, error: 'Nota non trovata' };
  pushTrash(s, { kind: 'note', label: `nota: ${firstLine(note?.text || '')}`, data: { department: d.key, note } });
  if (next.length) s.deptNotes[d.key] = next; else delete s.deptNotes[d.key];
  save();
  return { ok: true };
}
// Note globali: visibili in tutti i reparti.
export function addGlobalNote({ text } = {}) {
  const t = String(text || '').trim().slice(0, 500);
  if (!t) return { ok: false, error: 'Scrivi la nota da salvare' };
  const s = st();
  if (!Array.isArray(s.globalNotes)) s.globalNotes = [];
  const note = { id: crypto.randomBytes(4).toString('hex'), text: t, createdAt: Date.now(), global: true };
  s.globalNotes = [note, ...s.globalNotes].slice(0, 50);
  save();
  return { ok: true, note };
}
export function removeGlobalNote(id) {
  const s = st();
  const list = Array.isArray(s.globalNotes) ? s.globalNotes : [];
  const note = list.find(x => x.id === id);
  const next = list.filter(x => x.id !== id);
  if (next.length === list.length) return { ok: false, error: 'Nota non trovata' };
  pushTrash(s, { kind: 'gnote', label: `nota globale: ${firstLine(note?.text || '')}`, data: { note } });
  s.globalNotes = next;
  save();
  return { ok: true };
}
// Riepilogo settimanale: numeri degli ultimi 7 giorni, anche su Telegram/WhatsApp.
export function weeklyDigest() {
  const s = st();
  const since = Date.now() - 7 * 86400e3;
  const okStatus = ['done', 'approved', 'executed', 'ready'];
  const tasks = s.tasks.filter(t => t.createdAt >= since);
  const done = tasks.filter(t => okStatus.includes(t.status)).length;
  const pending = s.approvals.filter(a => a.status === 'pending').length;
  const sched = (s.scheduled || []).filter(x => x.status === 'pending').length;
  const rows = DEPARTMENTS.map(d => ({ label: d.subtitle || d.title, total: tasks.filter(t => t.department === d.key).length })).filter(x => x.total > 0).sort((a, b) => b.total - a.total);
  const lines = [
    'ULTRON · Riepilogo settimanale',
    `Compiti ultimi 7 giorni: ${tasks.length} · completati: ${done} · in attesa del tuo OK: ${pending} · programmati: ${sched}`,
  ];
  if (rows.length) lines.push('Per reparto: ' + rows.map(r => `${r.label} ${r.total}`).join(', '));
  return { ok: true, text: lines.join('\n') };
}
export function takeWeeklyDigest(now = Date.now(), force = false) {
  const s = st();
  const last = s.lastDigest ? Date.parse(s.lastDigest) : 0;
  if (!force && last && now - last < 7 * 86400e3) return null;
  s.lastDigest = new Date(now).toISOString();
  save();
  return weeklyDigest().text;
}

// --- Esempi di risposte buone per agente: li imita nei compiti successivi ---
export function addExample({ agent, text } = {}) {
  const a = agentById(agent);
  if (!a) return { ok: false, error: 'Agente non trovato' };
  const t = String(text || '').trim().slice(0, 1500);
  if (!t) return { ok: false, error: 'Scrivi la risposta da salvare come esempio' };
  const s = st();
  if (!s.examples || typeof s.examples !== 'object') s.examples = {};
  const list = Array.isArray(s.examples[a.key]) ? s.examples[a.key] : [];
  const same = list.find(x => x.text === t);
  if (same) return { ok: true, duplicate: true, example: same };
  const ex = { id: crypto.randomBytes(4).toString('hex'), text: t, createdAt: Date.now() };
  s.examples[a.key] = [ex, ...list].slice(0, 5);
  save();
  return { ok: true, example: ex };
}
export function removeExample(agent, id) {
  const a = agentById(agent);
  if (!a) return { ok: false, error: 'Agente non trovato' };
  const s = st();
  const list = Array.isArray(s.examples?.[a.key]) ? s.examples[a.key] : [];
  const example = list.find(x => x.id === id);
  const next = list.filter(x => x.id !== id);
  if (next.length === list.length) return { ok: false, error: 'Esempio non trovato' };
  pushTrash(s, { kind: 'example', label: `esempio: ${firstLine(example?.text || '')}`, data: { agent: a.key, example } });
  if (next.length) s.examples[a.key] = next; else delete s.examples[a.key];
  save();
  return { ok: true };
}

// --- Rubrica contatti condivisa ---
export function addContact({ name, phone, email, note, group } = {}) {
  const nm = String(name || '').trim().slice(0, 120);
  if (!nm) return { ok: false, error: 'Scrivi il nome del contatto' };
  const s = st();
  if (!Array.isArray(s.contacts)) s.contacts = [];
  const c = {
    id: crypto.randomBytes(4).toString('hex'), name: nm,
    phone: String(phone || '').trim().slice(0, 60), email: String(email || '').trim().slice(0, 120),
    note: String(note || '').trim().slice(0, 300), group: String(group || '').trim().slice(0, 40), createdAt: Date.now(),
  };
  s.contacts.unshift(c);
  trim(s.contacts, 300);
  save();
  return { ok: true, contact: c };
}
export function removeContact(id) {
  const s = st();
  const list = Array.isArray(s.contacts) ? s.contacts : [];
  const contact = list.find(c => c.id === id);
  const next = list.filter(c => c.id !== id);
  if (next.length === list.length) return { ok: false, error: 'Contatto non trovato' };
  pushTrash(s, { kind: 'contact', label: `contatto: ${contact?.name || ''}`, data: { contact } });
  s.contacts = next;
  save();
  return { ok: true };
}
// Importa contatti da CSV (righe gia divise dal browser). Salta nomi vuoti e doppioni.
export function importContacts(rows) {
  if (!Array.isArray(rows)) return { ok: false, error: 'Nessun contatto da importare' };
  const s = st();
  if (!Array.isArray(s.contacts)) s.contacts = [];
  let added = 0, skipped = 0;
  for (const r of rows.slice(0, 500)) {
    const nm = String(r?.name || '').trim().slice(0, 120);
    if (!nm) { skipped++; continue; }
    const phone = String(r.phone || '').trim().slice(0, 60);
    const email = String(r.email || '').trim().slice(0, 120);
    const note = String(r.note || '').trim().slice(0, 300);
    const group = String(r.group || '').trim().slice(0, 40);
    const same = s.contacts.some(c => c.name.toLowerCase() === nm.toLowerCase() && (c.phone || '') === phone && (c.email || '') === email);
    if (same) { skipped++; continue; }
    s.contacts.unshift({ id: crypto.randomBytes(4).toString('hex'), name: nm, phone, email, note, group, createdAt: Date.now() });
    added++;
  }
  trim(s.contacts, 300);
  save();
  return { ok: true, added, skipped };
}

// --- Confronta due o tre risposte: stesso compito, senza effetti esterni ---
export async function compare({ department, agentA, agentB, agentC, prompt }, runModel) {
  const a = agentById(agentA) || AGENTS.find(x => x.department === department);
  const b = agentById(agentB);
  const c = agentC ? agentById(agentC) : null;
  if (agentC && !c) return { ok: false, error: 'Terzo agente non trovato' };
  if (!a || !b) return { ok: false, error: 'Scegli due agenti da confrontare' };
  if (a.key === b.key || (c && (c.key === a.key || c.key === b.key))) return { ok: false, error: 'Scegli agenti diversi tra loro' };
  const text = String(prompt || '').trim();
  if (!text) return { ok: false, error: 'Scrivi il compito da confrontare' };
  if (!runModel) return { ok: false, error: 'Modello non disponibile' };
  const s = st();
  const run = async ag => {
    const t0 = Date.now();
    try {
      const eff = withDept(s, ag);
      const r = await withTimeout(runModel(agentSystem(eff, text), text, eff), LIMITS.taskMs);
      const out = r && r.__timeout ? 'Tempo scaduto.' : r && r.ok ? String(r.text || '') : `Errore: ${r?.error || 'risposta vuota'}`;
      return { agent: ag.key, label: ag.label, text: out.trim().slice(0, 2500), ms: Date.now() - t0, ok: !!(r && r.ok && !r.__timeout) };
    } catch (e) { return { agent: ag.key, label: ag.label, text: `Errore: ${e.message}`, ms: Date.now() - t0, ok: false }; }
  };
  const [ra, rb, rc] = await Promise.all([run(a), run(b), c ? run(c) : Promise.resolve(null)]);
  const cmp = { id: crypto.randomBytes(4).toString('hex'), at: Date.now(), department: a.department, prompt: text.slice(0, 300), a: ra, b: rb };
  if (rc) cmp.c = rc;
  if (!Array.isArray(s.comparisons)) s.comparisons = [];
  s.comparisons.unshift(cmp);
  trim(s.comparisons, 10);
  logActivity(s, { agent: a.key, label: a.label, action: 'compare', status: 'done', note: firstLine(text) });
  save();
  return { ok: true, comparison: cmp };
}
// Salva quale delle due risposte e la migliore.
export function pickComparison(id, winner) {
  const s = st();
  const c = (s.comparisons || []).find(x => x.id === id);
  if (!c) return { ok: false, error: 'Confronto non trovato' };
  const side = String(winner || '');
  if (!['a', 'b', 'c'].includes(side) || !c[side]) return { ok: false, error: 'Scegli quale risposta e migliore' };
  const w = side;
  c.winner = w;
  c.pickedAt = Date.now();
  logActivity(s, { agent: c[w].agent, label: c[w].label, action: 'compare_pick', status: 'done', note: `Scelta migliore: ${c[w].label} · ${firstLine(c.prompt)}` });
  save();
  return { ok: true, comparison: c };
}

// --- Report di un reparto (ultimi 7 giorni, senza chiamare il modello) ---
export function deptReport(department, days = 7) {
  const d = DEPARTMENTS.find(x => x.key === department);
  if (!d) return { ok: false, error: 'Reparto non trovato' };
  const s = st();
  const since = Date.now() - days * 86400e3;
  const tasks = s.tasks.filter(t => t.department === d.key && t.createdAt >= since);
  const okStatus = ['done', 'approved', 'executed', 'ready'];
  const done = tasks.filter(t => okStatus.includes(t.status)).length;
  const waiting = tasks.filter(t => t.status === 'waiting_approval').length;
  const failed = tasks.filter(t => ['error', 'timeout', 'denied'].includes(t.status)).length;
  const perAgent = {};
  for (const t of tasks) {
    const k = t.agent;
    if (!perAgent[k]) perAgent[k] = { key: k, label: agentById(k)?.label || k, total: 0, done: 0 };
    perAgent[k].total++;
    if (okStatus.includes(t.status)) perAgent[k].done++;
  }
  const top = Object.values(perAgent).sort((x, y) => y.total - x.total).slice(0, 5);
  const byPriority = {};
  for (const t of tasks) { const p = normPrio(t.priority); byPriority[p] = (byPriority[p] || 0) + 1; }
  const upcoming = (s.scheduled || []).filter(x => x.department === d.key && x.status === 'pending').length;
  const range = `${new Date(since).toLocaleDateString('it-IT', { day: 'numeric', month: 'short' })} – ${new Date().toLocaleDateString('it-IT', { day: 'numeric', month: 'short', year: 'numeric' })}`;
  const lines = [
    `# Report ${d.subtitle} — ultimi ${days} giorni (${range})`,
    '',
    `- Compiti: ${tasks.length}`,
    `- Completati: ${done}`,
    `- In attesa del tuo OK: ${waiting}`,
    `- Non riusciti o rifiutati: ${failed}`,
    `- Per priorita: alta ${byPriority.alta || 0}, media ${byPriority.media || 0}, bassa ${byPriority.bassa || 0}`,
    `- Compiti programmati in arrivo: ${upcoming}`,
  ];
  if (top.length) {
    lines.push('', '## Agenti piu attivi');
    for (const x of top) lines.push(`- ${x.label}: ${x.total} compiti (${x.done} completati)`);
  } else lines.push('', 'Nessun compito assegnato in questo periodo.');
  return { ok: true, department: d.key, markdown: lines.join('\n') + '\n', totals: { tasks: tasks.length, done, waiting, failed, upcoming } };
}

// --- Pagina del mattino ---
export function needsMorning() {
  const m = st().morning;
  return !m || m.date !== today();
}

export async function buildMorning(runModel) {
  const s = st();
  const since = Date.now() - 24 * 3600e3;
  const done = s.tasks.filter(t => t.createdAt >= since);
  const pending = s.approvals.filter(a => a.status === 'pending');
  const doneLabel = done.map(t => {
    const a = agentById(t.agent);
    return `${a?.label || t.agent}: ${firstLine(t.prompt)} -> ${t.status}`;
  });
  let yesterday = done.length
    ? `Nelle ultime 24 ore gli agenti hanno lavorato su ${done.length} compiti: ${done.filter(t => t.status === 'done').length} completati, ${done.filter(t => t.status === 'waiting_approval').length} in attesa del tuo OK, ${done.filter(t => t.status !== 'done' && t.status !== 'waiting_approval').length} altri.`
    : 'Ieri nessun agente ha ricevuto compiti. Assegna un compito a un agente o scrivi un obiettivo.';
  if (runModel && done.length) {
    try {
      const r = await runModel(
        'Sei il CEO AI di un azienda di agenti. Scrivi in italiano, in 2-3 frasi, cosa e successo ieri: risultati, problemi, cosa manca. Non inventare nulla.',
        `Compiti delle ultime 24 ore:\n${done.slice(0, 20).map(t => `- ${t.agent}: ${t.prompt} -> ${t.status}; risultato: ${String(t.output || '').slice(0, 200)}`).join('\n')}`);
      if (r && r.ok && r.text) yesterday = r.text.slice(0, 1200);
    } catch { /* resta il riepilogo semplice */ }
  }
  const morning = {
    date: today(), generatedAt: Date.now(),
    yesterday,
    agentsDone: done.slice(0, 20).map(t => ({ id: t.id, agent: t.agent, label: agentById(t.agent)?.label || t.agent, department: t.department, prompt: firstLine(t.prompt), status: t.status, t: t.createdAt })),
    needsYou: pending.map(a => ({ id: a.id, label: a.label, summary: a.summary, department: a.department, agent: a.agent, t: a.createdAt })),
    goals: s.goals, priorities: s.priorities,
  };
  s.morning = morning; save();
  return morning;
}

// --- Istantanea per il pannello ---
export function snapshot() {
  const s = st();
  const days = last7Days();
  const monthFrom = monthStartMs();
  const deps = DEPARTMENTS.map(d => ({
    key: d.key, title: d.title, subtitle: d.subtitle, color: d.color, baseColor: d.color,
    themeColor: (s.deptThemes && s.deptThemes[d.key]) || '',
    panelBg: (s.panelBg && s.panelBg[d.key]) || '',
    workHours: (s.deptHours && s.deptHours[d.key]) || null,
    inHours: inWorkHours(s, d.key),
    goal: (s.deptGoals && s.deptGoals[d.key] && s.deptGoals[d.key].goal) || '',
    paused: !!(s.deptPaused && s.deptPaused[d.key]),
    pausedSince: (s.deptPaused && s.deptPaused[d.key] && s.deptPaused[d.key].since) || null,
    budget: { limit: Number(s.deptBudgets && s.deptBudgets[d.key] || 0), used: s.tasks.filter(t => t.department === d.key && t.createdAt >= monthFrom).length, month: today().slice(0, 7) },
    stats: deptStats(s, d.key),
    savedTasks: (s.savedTasks && Array.isArray(s.savedTasks[d.key]) ? s.savedTasks[d.key] : []),
    notes: (s.deptNotes && Array.isArray(s.deptNotes[d.key]) ? [...s.deptNotes[d.key]].sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0)) : []),
    chart: days.map(day => ({ day, count: s.tasks.filter(t => t.department === d.key && dayKey(t.createdAt) === day).length })),
    agents: d.agents.map(a => ({
      key: a.key, label: a.label, role: a.role, approval: !!a.approval, partial: !!a.partial, color: agentColor(a.key),
      service: a.service || null, serviceConnected: a.service ? isConnected(a.service) : true,
      skills: a.skills || [],
      skillTitles: (a.skills || []).map(id => ({ id, title: skillById.get(id)?.title || id })),
      lastRun: s.agents[a.key]?.lastRun || null,
      lastStatus: s.agents[a.key]?.lastStatus || null,
      lastOutput: s.agents[a.key]?.lastOutput || '',
      running: s.tasks.some(t => t.agent === a.key && t.status === 'running'),
      tools: toolsOn(s, a),
      examples: (s.examples && Array.isArray(s.examples[a.key]) ? s.examples[a.key] : []),
      suggest: a.suggest || [],
    })),
  }));
  const sectors = SECTORS.map(sec => {
    const d = deps.find(x => x.key === sec.department);
    return { key: sec.key, name: sec.name, color: d?.themeColor || sec.color, baseColor: sec.color, themeColor: d?.themeColor || '', panelBg: d?.panelBg || '', note: sec.note, department: sec.department, subtitle: d?.subtitle || sec.name, goal: d?.goal || '', agents: d?.agents || [], paused: !!d?.paused, pausedSince: d?.pausedSince || null, workHours: d?.workHours || null, inHours: d?.inHours !== false, budget: d?.budget || { limit: 0, used: 0 }, stats: d?.stats || { agentStats: [], hourly: [], weekTotal: 0, weekDone: 0 }, savedTasks: d?.savedTasks || [], chart: d?.chart || [] };
  });
  const pending = s.approvals.filter(a => a.status === 'pending');
  const blockers = [];
  if (pending.length) blockers.push(`${pending.length} richieste aspettano il tuo OK nella pagina del mattino`);
  for (const sv of SERVICES) if (!isConnected(sv.key)) {
    const users = AGENTS.filter(a => a.service === sv.key);
    if (users.length) blockers.push(`${sv.label} non collegato: ${users.length} agenti possono preparare solo bozze`);
  }
  if (!s.goals.length) blockers.push('Nessun obiettivo ancora scritto per il Cervello (CEO AI)');
  if (s.tasks.some(t => t.createdAt > Date.now() - 24 * 3600e3)) {
    const ok = s.tasks.filter(t => t.status === 'approved' || t.status === 'done').length;
    if (!ok) blockers.push('Nessun compito completato nelle ultime 24 ore');
  }
  const scheduledPending = (s.scheduled || []).filter(x => x.status === 'pending');
  return {
    totals: { agents: AGENTS.length, departments: DEPARTMENTS.length, tasks: s.tasks.length, pending: pending.length, scheduled: scheduledPending.length },
    brain: { title: 'Il Cervello', ceo: 'CEO AI', goals: s.goals, strategy: s.strategy, priorities: s.priorities },
    departments: deps,
    sectors,
    morning: s.morning,
    approvals: pending,
    approvalsDone: s.approvals.filter(a => a.status !== 'pending').slice(0, 20),
    inbox: s.inbox.slice(0, 30),
    tasks: s.tasks.slice(0, 20).map(t => ({ ...t, output: String(t.output || '').slice(0, 500) })),
    services: serviceStatus(),
    handoff: [
      { title: 'Tu (il capo)', text: 'Approvi o rifiuti le azioni esterne', items: pending.map(a => a.label).slice(0, 5) },
      { title: 'Clienti', text: 'Ricevono solo cio che il capo ha approvato', items: [] },
      { title: 'Fornitori e commercialista', text: 'Documenti preparati dagli agenti, inviati dal capo', items: [] },
    ],
    blockers,
    activity: (s.activity || []).slice(0, 40),
    archive: s.tasks.filter(t => t.status !== 'running').slice(0, 100).map(t => ({
      id: t.id, department: t.department, agent: t.agent, label: agentById(t.agent)?.label || t.agent,
      prompt: t.prompt, status: t.status, priority: normPrio(t.priority), createdAt: t.createdAt,
      finishedAt: t.finishedAt || null, output: String(t.output || t.finalOutput || '').slice(0, 240),
    })),
    contacts: (s.contacts || []).slice(0, 300),
    alarms: (s.alarms || []).filter(a => a.status === 'pending').slice(0, 30),
    globalNotes: (s.globalNotes || []).slice(0, 50),
    comparisons: (s.comparisons || []).slice(0, 5).map(c => ({
      id: c.id, at: c.at, department: c.department || '', prompt: c.prompt, winner: c.winner || '',
      a: { agent: c.a.agent, label: c.a.label, text: String(c.a.text || '').slice(0, 500), ms: c.a.ms, ok: c.a.ok },
      b: { agent: c.b.agent, label: c.b.label, text: String(c.b.text || '').slice(0, 500), ms: c.b.ms, ok: c.b.ok },
      ...(c.c ? { c: { agent: c.c.agent, label: c.c.label, text: String(c.c.text || '').slice(0, 500), ms: c.c.ms, ok: c.c.ok } } : {}),
    })),
    scheduled: scheduledPending.slice(0, 50).map(it => ({
      ...it,
      waitingHours: it.at <= Date.now() && !inWorkHours(s, it.department),
      openAt: (s.deptHours && s.deptHours[it.department] && s.deptHours[it.department].from) || '',
    })),
    limits: LIMITS,
  };
}
