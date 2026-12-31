// Motore di Automazioni Trigger -> Condizione -> Azione per ULTRON.
// Stato salvato atomicamente in memory/automations.json (ignorato da Git).
// Trigger supportati:
//   - "interval": ogni N minuti (trigger.minutes, min 1)
//   - "daily": ogni giorno a una certa ora HH:MM (trigger.time)
//   - "gmail": nuova email su Gmail che corrisponde a trigger.query (es. "fattura")
//   - "cpu_high": CPU sopra trigger.threshold (es. 85%)
//   - "manual": solo su richiesta o via Ctrl+K / voce
// Azioni supportate:
//   - "notify": invia notifica su tutti i dispositivi (+ Telegram/WhatsApp se urgent)
//   - "company_task": assegna un compito a un reparto/agente della Company
//   - "mcp_call": chiama uno strumento su un server MCP configurato
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { writeJsonAtomicSync } from './atomic.js';

const TRIGGERS = new Set(['interval', 'daily', 'gmail', 'cpu_high', 'file_watch', 'manual']);
const ACTIONS = new Set(['notify', 'company_task', 'mcp_call']);
const MAX_RULES = 50;
const MAX_HISTORY = 60;

const fileOf = memDir => path.join(memDir, 'automations.json');

function load(memDir) {
  try {
    const j = JSON.parse(fs.readFileSync(fileOf(memDir), 'utf8'));
    if (j && typeof j === 'object') {
      return {
        rules: Array.isArray(j.rules) ? j.rules : [],
        history: Array.isArray(j.history) ? j.history : [],
      };
    }
  } catch { /* primo uso */ }
  return { rules: [], history: [] };
}

function save(memDir, data) {
  writeJsonAtomicSync(fileOf(memDir), {
    rules: data.rules.slice(0, MAX_RULES),
    history: data.history.slice(0, MAX_HISTORY),
  });
}

const clean = (s, n = 160) => String(s || '').replace(/[\u0000-\u001f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);

export function listRules(memDir) {
  return load(memDir);
}

export function addRule(memDir, input = {}) {
  const name = clean(input.name, 80);
  if (!name) return { ok: false, error: 'Dai un nome all\'automazione.' };
  const triggerType = String(input.trigger?.type || input.triggerType || 'manual').toLowerCase();
  if (!TRIGGERS.has(triggerType)) return { ok: false, error: `Trigger non valido (${[...TRIGGERS].join(', ')})` };
  const actionType = String(input.action?.type || input.actionType || 'notify').toLowerCase();
  if (!ACTIONS.has(actionType)) return { ok: false, error: `Azione non valida (${[...ACTIONS].join(', ')})` };

  const trigger = { type: triggerType };
  if (triggerType === 'interval') trigger.minutes = Math.max(1, Math.min(1440, Math.round(Number(input.trigger?.minutes ?? input.minutes) || 30)));
  if (triggerType === 'daily') {
    const hm = clean(input.trigger?.time ?? input.time, 5);
    if (!/^([01]\d|2[0-3]):([0-5]\d)$/.test(hm)) return { ok: false, error: 'Orario non valido (usa HH:MM, es. 08:30).' };
    trigger.time = hm;
  }
  if (triggerType === 'gmail') {
    const q = clean(input.trigger?.query ?? input.query, 140);
    if (!q) return { ok: false, error: 'Scrivi la parola chiave o mittente Gmail da cercare.' };
    trigger.query = q;
  }
  if (triggerType === 'cpu_high') {
    trigger.threshold = Math.max(30, Math.min(100, Math.round(Number(input.trigger?.threshold ?? input.threshold) || 85)));
  }
  if (triggerType === 'file_watch') {
    const dir = clean(input.trigger?.dir ?? input.dir, 260);
    if (!dir) return { ok: false, error: 'Indica la cartella da osservare (es. Downloads o workspace).' };
    trigger.dir = dir;
    trigger.pattern = clean(input.trigger?.pattern ?? input.pattern, 80);
  }

  const action = { type: actionType };
  if (actionType === 'notify') {
    action.message = clean(input.action?.message ?? input.message, 300) || `Automazione "${name}" attivata.`;
    action.urgent = !!(input.action?.urgent ?? input.urgent);
  } else if (actionType === 'company_task') {
    action.department = clean(input.action?.department ?? input.department, 40) || 'research';
    action.agent = clean(input.action?.agent ?? input.agent, 40) || '';
    action.prompt = clean(input.action?.prompt ?? input.prompt, 500);
    if (!action.prompt) return { ok: false, error: 'Scrivi il compito da assegnare al reparto.' };
  } else if (actionType === 'mcp_call') {
    action.server = clean(input.action?.server ?? input.server, 40);
    action.name = clean(input.action?.name ?? input.toolName, 60);
    action.arguments = (input.action?.arguments && typeof input.action.arguments === 'object') ? input.action.arguments : {};
    if (!action.server || !action.name) return { ok: false, error: 'Specifica server e nome dello strumento MCP.' };
  }

  const data = load(memDir);
  if (data.rules.length >= MAX_RULES) return { ok: false, error: `Limite massimo raggiunto (${MAX_RULES} automazioni).` };
  const rule = {
    id: crypto.randomBytes(4).toString('hex'),
    name,
    enabled: input.enabled !== false,
    cooldownMin: Math.max(1, Math.min(1440, Math.round(Number(input.cooldownMin) || (triggerType === 'daily' ? 60 : 15)))),
    trigger,
    action,
    lastRunAt: 0,
    lastDay: '',
    lastSeenId: '',
    runs: 0,
    lastStatus: '',
    createdAt: Date.now(),
  };
  data.rules.unshift(rule);
  save(memDir, data);
  return { ok: true, rule, ...data };
}

export function toggleRule(memDir, id, enabled) {
  const data = load(memDir);
  const r = data.rules.find(x => x.id === String(id || ''));
  if (!r) return { ok: false, error: 'Automazione non trovata.' };
  r.enabled = !!enabled;
  save(memDir, data);
  return { ok: true, rule: r, ...data };
}

export function removeRule(memDir, id) {
  const data = load(memDir);
  const before = data.rules.length;
  data.rules = data.rules.filter(x => x.id !== String(id || ''));
  if (data.rules.length === before) return { ok: false, error: 'Automazione non trovata.' };
  save(memDir, data);
  return { ok: true, ...data };
}

export function isRuleDue(rule, now = Date.now(), ctx = {}) {
  if (!rule || !rule.enabled) return { due: false };
  const t = rule.trigger || {};
  const cooldownMs = Math.max(60e3, (Number(rule.cooldownMin) || 15) * 60e3);

  if (t.type === 'manual') return { due: false };

  if (t.type === 'interval') {
    const ms = Math.max(1, Number(t.minutes) || 30) * 60e3;
    if (!rule.lastRunAt || now - rule.lastRunAt >= ms) return { due: true, reason: `ogni ${t.minutes} min` };
    return { due: false };
  }

  if (t.type === 'daily') {
    const d = new Date(now);
    const day = d.toLocaleDateString('sv-SE');
    const hm = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
    if (rule.lastDay !== day && hm >= String(t.time || '08:00')) {
      return { due: true, reason: `orario ${t.time}`, markDay: day };
    }
    return { due: false };
  }

  if (t.type === 'cpu_high') {
    const cpu = Number(ctx.cpuPct);
    if (Number.isFinite(cpu) && cpu >= (Number(t.threshold) || 85) && now - (rule.lastRunAt || 0) >= cooldownMs) {
      return { due: true, reason: `CPU ${Math.round(cpu)}% >= ${t.threshold}%` };
    }
    return { due: false };
  }

  return { due: false };
}

async function executeAction(rule, contextText, handlers = {}) {
  const a = rule.action || {};
  const extra = contextText ? `\n(${contextText})` : '';
  if (a.type === 'notify') {
    const msg = `${a.message || rule.name}${extra}`;
    if (handlers.notify) await handlers.notify(msg, { urgent: !!a.urgent, rule });
    return { ok: true, summary: msg.slice(0, 200) };
  }
  if (a.type === 'company_task') {
    if (!handlers.companyTask) return { ok: false, error: 'Handler companyTask non collegato' };
    const r = await handlers.companyTask({
      department: a.department, agent: a.agent, prompt: `${a.prompt}${extra}`,
    });
    return r && r.ok
      ? { ok: true, summary: String(r.output || r.message || 'Compito completato').slice(0, 240) }
      : { ok: false, error: (r && r.error) || 'Compito fallito' };
  }
  if (a.type === 'mcp_call') {
    if (!handlers.mcpCall) return { ok: false, error: 'Handler mcpCall non collegato' };
    const r = await handlers.mcpCall(a.server, a.name, a.arguments || {});
    return r && r.ok
      ? { ok: true, summary: String(r.output || 'MCP ok').slice(0, 240) }
      : { ok: false, error: (r && r.error) || 'Errore MCP' };
  }
  return { ok: false, error: 'Azione sconosciuta' };
}

export async function runRuleNow(memDir, id, handlers = {}, contextText = '') {
  const data = load(memDir);
  const rule = data.rules.find(x => x.id === String(id || ''));
  if (!rule) return { ok: false, error: 'Automazione non trovata.' };
  let res;
  try {
    res = await executeAction(rule, contextText, handlers);
  } catch (e) {
    res = { ok: false, error: e.message || String(e) };
  }
  const now = Date.now();
  rule.lastRunAt = now;
  rule.runs = (Number(rule.runs) || 0) + 1;
  rule.lastStatus = res.ok ? 'ok' : `errore: ${res.error}`;
  data.history.unshift({
    t: now, ruleId: rule.id, name: rule.name, ok: !!res.ok,
    summary: res.ok ? res.summary : res.error,
  });
  save(memDir, data);
  return { ok: !!res.ok, rule, result: res, ...data };
}

export async function tickAutomations(memDir, handlers = {}, ctx = {}) {
  const data = load(memDir);
  const now = Number(ctx.now) || Date.now();
  const fired = [];

  for (const rule of data.rules) {
    if (!rule.enabled) continue;
    let check = isRuleDue(rule, now, ctx);
    let extraContext = check.reason || '';

    // Trigger File Watcher (#73): rileva il file più recente aggiunto in una cartella.
    if (!check.due && rule.trigger?.type === 'file_watch' && rule.trigger.dir) {
      const targetDir = path.resolve(rule.trigger.dir);
      try {
        if (fs.existsSync(targetDir) && fs.statSync(targetDir).isDirectory()) {
          const pat = String(rule.trigger.pattern || '').toLowerCase();
          const newest = fs.readdirSync(targetDir, { withFileTypes: true })
            .filter(e => e.isFile() && !e.name.startsWith('.') && (!pat || e.name.toLowerCase().includes(pat)))
            .map(e => {
              const full = path.join(targetDir, e.name);
              try { return { name: e.name, full, mtime: fs.statSync(full).mtimeMs }; } catch { return null; }
            })
            .filter(Boolean)
            .sort((a, b) => b.mtime - a.mtime)[0];
          if (newest) {
            const sig = `${newest.name}|${Math.round(newest.mtime)}`;
            if (!rule.lastSeenId) {
              // Primo giro: memorizza lo stato attuale senza fare falsi allarmi sui file vecchi.
              rule.lastSeenId = sig;
              save(memDir, data);
            } else if (rule.lastSeenId !== sig) {
              check = { due: true, seenId: sig };
              extraContext = `Nuovo file rilevato: ${newest.name} (${newest.full})`;
            }
          }
        }
      } catch { /* cartella non accessibile */ }
    }

    // Trigger Gmail: controlla solo se c'e' un handler gmailCheck e il cooldown e' passato.
    if (!check.due && rule.trigger?.type === 'gmail' && handlers.gmailCheck) {
      const cd = Math.max(60e3, (Number(rule.cooldownMin) || 15) * 60e3);
      if (now - (rule.lastRunAt || 0) >= cd) {
        try {
          const hit = await handlers.gmailCheck(rule.trigger.query, rule.lastSeenId);
          if (hit && hit.id && hit.id !== rule.lastSeenId) {
            check = { due: true, seenId: hit.id };
            extraContext = `Nuova email da ${hit.from || 'mittente'}: ${hit.subject || '(senza oggetto)'}`;
          }
        } catch { /* Gmail non collegato o offline */ }
      }
    }

    if (!check.due) continue;
    let res;
    try { res = await executeAction(rule, extraContext, handlers); }
    catch (e) { res = { ok: false, error: e.message || String(e) }; }

    rule.lastRunAt = now;
    if (check.markDay) rule.lastDay = check.markDay;
    if (check.seenId) rule.lastSeenId = check.seenId;
    rule.runs = (Number(rule.runs) || 0) + 1;
    rule.lastStatus = res.ok ? 'ok' : `errore: ${res.error}`;
    data.history.unshift({
      t: now, ruleId: rule.id, name: rule.name, ok: !!res.ok,
      summary: res.ok ? res.summary : res.error,
    });
    fired.push({ id: rule.id, name: rule.name, ok: !!res.ok, summary: res.ok ? res.summary : res.error });
  }

  if (fired.length) save(memDir, data);
  return { fired };
}
