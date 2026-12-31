// Dock laterale a icone (Opzione 4): zero scroll chilometrico nei pannelli laterali,
// Nucleo centrale 100% libero, tasto Focus Nucleo (Alt+P) e pannello Metriche & MCP.
import { sfx } from './sfx.js';

const $ = s => document.querySelector(s);
const body = document.body;

const LEFT_ITEMS = [
  { id: 'sec-diagnostics', icon: 'i-cpu', label: 'Diagnostica' },
  { id: 'sec-observability', icon: 'i-gauge', label: 'Metriche & MCP' },
  { id: 'sec-automations', icon: 'i-auto', label: 'Automazioni' },
  { id: 'sec-memory', icon: 'i-database', label: 'Memoria' },
  { id: 'sec-documents', icon: 'i-folder', label: 'Documenti' },
  { id: 'sec-tools', icon: 'i-zap', label: 'Strumenti' },
  { id: 'sec-phone', icon: 'i-phone', label: 'Telefoni e profili' },
  { id: 'sec-history', icon: 'i-clock', label: 'Cronologia' },
  { id: 'sec-logs', icon: 'i-activity', label: 'Registro' },
  { id: 'sec-actions', icon: 'i-code', label: 'Registro azioni' },
];

const RIGHT_ITEMS = [
  { id: 'sec-powerhub', icon: 'i-app', label: 'PowerHub ULTRON' },
  { id: 'sec-protocols', icon: 'i-zap', label: 'Protocolli rapidi' },
  { id: 'sec-youtube', icon: 'i-play', label: 'YouTube' },
  { id: 'sec-voice', icon: 'i-wave', label: 'Controllo voce' },
  { id: 'sec-camera', icon: 'i-eye', label: 'Sensore ottico' },
  { id: 'sec-skills', icon: 'i-code', label: 'Skill' },
  { id: 'sec-network', icon: 'i-globe', label: 'Rete' },
  { id: 'sec-files', icon: 'i-folder', label: 'File' },
  { id: 'sec-scheduled', icon: 'i-clock', label: 'Programmati' },
  { id: 'sec-palette-right', icon: 'i-palette', label: 'Palette colori' },
];

const STORE_L = 'ultron.dock.left';
const STORE_R = 'ultron.dock.right';
const STORE_LAST_L = 'ultron.dock.lastLeft';
const STORE_LAST_R = 'ultron.dock.lastRight';

const lget = k => { try { return localStorage.getItem(k); } catch { return null; } };
const lset = (k, v) => { try { localStorage.setItem(k, v); } catch {} };

const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

const panelLeft = $('.panel.left');
const panelRight = $('.panel.right');
const railLeft = $('#rail-left');
const railRight = $('#rail-right');

let activeLeft = '';
let activeRight = '';
let prevLeft = lget(STORE_LAST_L) || 'sec-diagnostics';
let prevRight = lget(STORE_LAST_R) || 'sec-protocols';
let focusBtn = null;

function applySide(side, id, { save = true, sound = false } = {}) {
  const panel = side === 'left' ? panelLeft : panelRight;
  const rail = side === 'left' ? railLeft : railRight;
  const items = side === 'left' ? LEFT_ITEMS : RIGHT_ITEMS;
  if (!panel || !rail) return;

  const valid = id && items.some(x => x.id === id) && document.getElementById(id) ? id : '';
  if (side === 'left') {
    activeLeft = valid;
    if (valid) { prevLeft = valid; if (save) lset(STORE_LAST_L, valid); }
    if (save) lset(STORE_L, valid || 'none');
  } else {
    activeRight = valid;
    if (valid) { prevRight = valid; if (save) lset(STORE_LAST_R, valid); }
    if (save) lset(STORE_R, valid || 'none');
  }

  for (const sec of panel.querySelectorAll(':scope > .sec')) {
    sec.classList.toggle('dock-open', !!valid && sec.id === valid);
  }
  panel.classList.toggle('dock-collapsed', !valid);
  panel.scrollTop = 0;

  for (const btn of rail.querySelectorAll('.dock-btn[data-sec]')) {
    const on = !!valid && btn.dataset.sec === valid;
    btn.classList.toggle('on', on);
    btn.setAttribute('aria-pressed', on ? 'true' : 'false');
  }

  body.classList.toggle('dock-left-closed', !activeLeft);
  body.classList.toggle('dock-right-closed', !activeRight);
  updateFocusButton();
  if (valid === 'sec-observability') refreshObservability();
  if (valid === 'sec-automations') refreshAutomations();
  if (valid === 'sec-powerhub') window.ultronPowerHub?.refresh?.();
  if (sound) { try { sfx('tick'); } catch {} }
}

function updateFocusButton() {
  if (!focusBtn) return;
  const bothClosed = !activeLeft && !activeRight;
  focusBtn.classList.toggle('on', bothClosed);
  focusBtn.setAttribute('aria-pressed', bothClosed ? 'true' : 'false');
  focusBtn.dataset.tip = bothClosed ? 'Mostra pannelli (Alt+P)' : 'Focus Nucleo: nascondi pannelli (Alt+P)';
}

function toggleFocus(sound = true) {
  if (activeLeft || activeRight) {
    applySide('left', '', { save: true, sound: false });
    applySide('right', '', { save: true, sound });
  } else {
    applySide('left', prevLeft || 'sec-diagnostics', { save: true, sound: false });
    applySide('right', prevRight || 'sec-protocols', { save: true, sound });
  }
}

function buildRail(rail, side, items) {
  if (!rail) return;
  rail.innerHTML = '';
  for (const item of items) {
    if (!document.getElementById(item.id)) continue;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'dock-btn';
    btn.dataset.sec = item.id;
    btn.dataset.tip = item.label;
    btn.setAttribute('aria-label', item.label);
    btn.setAttribute('aria-pressed', 'false');
    btn.innerHTML = `<svg class="ico"><use href="#${item.icon}"/></svg>`;
    btn.onclick = () => {
      const cur = side === 'left' ? activeLeft : activeRight;
      applySide(side, cur === item.id ? '' : item.id, { save: true, sound: true });
    };
    rail.appendChild(btn);
  }
  if (side === 'left') {
    const sep = document.createElement('span');
    sep.className = 'dock-sep';
    rail.appendChild(sep);
    focusBtn = document.createElement('button');
    focusBtn.type = 'button';
    focusBtn.className = 'dock-btn dock-focus';
    focusBtn.dataset.tip = 'Focus Nucleo: nascondi pannelli (Alt+P)';
    focusBtn.setAttribute('aria-label', 'Focus Nucleo: mostra o nascondi pannelli');
    focusBtn.innerHTML = '<svg class="ico"><use href="#i-focus"/></svg>';
    focusBtn.onclick = () => toggleFocus(true);
    rail.appendChild(focusBtn);
  }
}

// --- Pannello Metriche & Server MCP (#sec-observability) ---
let obsTimer = null;
let obsBusy = false;

async function refreshObservability() {
  if (obsBusy || !document.getElementById('sec-observability')) return;
  obsBusy = true;
  try {
    const r = await fetch('/api/metrics');
    if (!r.ok) return;
    const d = await r.json();
    if (!d.ok) return;
    renderMetrics(d);
    if (d.mcp) renderMcp(d.mcp);
    refreshHardware();
    refreshPluginsNote();
  } catch { /* offline o non abbinato */ }
  finally { obsBusy = false; }
}

async function refreshHardware() {
  const el = $('#obs-hw');
  if (!el) return;
  try {
    const r = await fetch('/api/sysmon');
    if (!r.ok) return;
    const hw = await r.json();
    if (!hw.ok) return;
    const parts = [];
    if (hw.gpu) {
      const vram = hw.gpu.vramTotalMB
        ? (hw.gpu.vramUsedMB != null ? `${hw.gpu.vramUsedMB}/${hw.gpu.vramTotalMB} MB` : `${hw.gpu.vramTotalMB} MB`)
        : '';
      parts.push(`GPU: ${hw.gpu.name}${vram ? ` (${vram})` : ''}${hw.gpu.tempC ? ` · ${hw.gpu.tempC}°C` : ''}`);
    }
    if (hw.ram) parts.push(`RAM: ${hw.ram.usedGB}/${hw.ram.totalGB} GB (${hw.ram.usedPct}%)`);
    if (hw.disks?.length) parts.push(`Dischi: ${hw.disks.slice(0, 3).map(d => `${d.name} ${d.freeGB} GB liberi`).join(' · ')}`);
    el.textContent = parts.join(' | ') || 'Hardware non rilevato';
  } catch {}
}

async function refreshPluginsNote() {
  const el = $('#obs-doctor');
  if (!el || el.dataset.hasDoctor) return;
  try {
    const p = await fetch('/api/plugins').then(r => r.json());
    if (p.ok) el.textContent = `Plugin caricati: ${p.count} (${p.totalTools} strumenti) · Premi Diagnosi per Self-Doctor.`;
  } catch {}
}

function renderMetrics(d) {
  const kpi = $('#obs-kpi');
  if (kpi) {
    const lat = d.latency || {};
    const tot = d.totals || {};
    kpi.innerHTML = [
      ['Turni', String(tot.turns ?? 0)],
      ['Media turno', lat.turnAvgMs ? `${lat.turnAvgMs} ms` : '—'],
      ['Primo token', lat.ttftAvgMs ? `${lat.ttftAvgMs} ms` : '—'],
      ['Tool OK', `${tot.toolSuccessRate ?? 100}%`],
    ].map(([label, val]) => `<div class="obs-card"><span>${label}</span><b>${esc(val)}</b></div>`).join('');
  }

  const semEl = $('#obs-semantic');
  if (semEl) {
    const sem = d.semantic;
    const db = d.db;
    const dbTxt = db?.enabled ? ` · SQLite${db.fts ? ' FTS5' : ''} (${db.messages} msg)` : '';
    if (!sem) semEl.textContent = `Memoria semantica: non attiva${dbTxt}`;
    else semEl.textContent = `Embeddings (${sem.model}): ${sem.count} voci${dbTxt}`;
  }

  const toolsEl = $('#obs-tools');
  if (toolsEl) {
    const list = (d.tools || []).slice(0, 6);
    if (!list.length) {
      toolsEl.innerHTML = '<li class="obs-empty">Nessun tool eseguito in questa sessione</li>';
    } else {
      toolsEl.innerHTML = list.map(t =>
        `<li class="obs-row"><span class="obs-name">${esc(t.name)}</span><small>${t.calls}× · ${t.successRate}% · ${t.avgMs} ms</small></li>`,
      ).join('');
    }
  }
}

function renderMcp(mcp) {
  const box = $('#mcp-list');
  const note = $('#mcp-note');
  const presetsBox = $('#mcp-presets');
  if (presetsBox && Array.isArray(mcp.presets)) {
    presetsBox.innerHTML = mcp.presets.map(p =>
      `<button type="button" class="chip" data-mcp-preset="${esc(p.key)}" title="${esc(p.description)}"${p.installed ? ' disabled' : ''}>${p.installed ? '✓ ' : '+ '}${esc(p.label)}</button>`,
    ).join('');
  }
  if (!box) return;
  const servers = mcp.servers || [];
  if (note) {
    note.textContent = servers.length
      ? `${servers.length} server configurati · ${mcp.totalTools || 0} strumenti collegati`
      : 'Nessun server MCP configurato. Aggiungine uno sotto (es. npx -y @modelcontextprotocol/server-everything).';
  }
  if (!servers.length) {
    box.innerHTML = '';
    return;
  }
  box.innerHTML = servers.map(s => {
    const st = s.connected ? `connesso · ${s.toolsCount} tool` : s.enabled ? (s.lastError ? `errore` : 'non connesso') : 'disattivato';
    const cls = s.connected ? 'on' : '';
    return `<li class="mcp-item ${cls}">
      <div class="mcp-head"><i></i><b>${esc(s.name)}</b><small>${esc(st)}</small></div>
      <div class="mcp-cmd">${esc(s.command)} ${esc((s.args || []).join(' '))}</div>
      ${s.lastError ? `<div class="mcp-err">${esc(s.lastError)}</div>` : ''}
      <div class="mcp-acts">
        <button type="button" class="btn" data-mcp-act="connect" data-mcp-name="${esc(s.name)}">Connetti</button>
        <button type="button" class="btn" data-mcp-act="toggle" data-mcp-name="${esc(s.name)}" data-mcp-en="${s.enabled ? '0' : '1'}">${s.enabled ? 'Disattiva' : 'Attiva'}</button>
        <button type="button" class="btn danger" data-mcp-act="remove" data-mcp-name="${esc(s.name)}">×</button>
      </div>
    </li>`;
  }).join('');
}

async function mcpPost(payload) {
  const note = $('#mcp-note');
  try {
    const r = await fetch('/api/mcp', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const j = await r.json();
    if (!j.ok && note) note.textContent = j.error || 'Errore MCP';
    if (j.mcp) renderMcp(j.mcp);
    else refreshObservability();
    return j;
  } catch (e) {
    if (note) note.textContent = `Errore MCP: ${e.message}`;
    return { ok: false };
  }
}

function wireObservability() {
  const refBtn = $('#obs-refresh');
  if (refBtn) refBtn.onclick = () => refreshObservability();

  const presetsBox = $('#mcp-presets');
  if (presetsBox) {
    presetsBox.onclick = async ev => {
      const btn = ev.target.closest('button[data-mcp-preset]');
      if (!btn) return;
      btn.disabled = true;
      await mcpPost({ op: 'preset', key: btn.dataset.mcpPreset });
    };
  }

  const docBtn = $('#doc-check-btn');
  const repBtn = $('#doc-repair-btn');
  const plugBtn = $('#plug-reload-btn');
  const docOut = $('#obs-doctor');
  if (docBtn && docOut) {
    docBtn.onclick = async () => {
      docBtn.disabled = true;
      docOut.textContent = 'Self-Doctor in corso…';
      try {
        const d = await fetch('/api/doctor').then(r => r.json());
        docOut.dataset.hasDoctor = '1';
        const bad = (d.checks || []).filter(c => !c.ok).map(c => c.label).join(', ');
        docOut.textContent = `Salute: ${d.score}/100 (${d.okCount}/${d.total} OK)${bad ? ` · Da sistemare: ${bad}` : ' · Tutto perfetto!'}`;
      } catch { docOut.textContent = 'Diagnosi non disponibile'; }
      finally { docBtn.disabled = false; }
    };
  }
  if (repBtn && docOut) {
    repBtn.onclick = async () => {
      repBtn.disabled = true;
      docOut.textContent = 'Auto-riparazione in corso…';
      try {
        const d = await fetch('/api/doctor', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ op: 'repair' }) }).then(r => r.json());
        docOut.dataset.hasDoctor = '1';
        docOut.textContent = `Riparato · Salute ${d.score}/100${d.repair?.length ? ` · ${d.repair.join('; ')}` : ''}`;
      } catch { docOut.textContent = 'Errore auto-riparazione'; }
      finally { repBtn.disabled = false; }
    };
  }
  if (plugBtn && docOut) {
    plugBtn.onclick = async () => {
      plugBtn.disabled = true;
      try {
        const p = await fetch('/api/plugins', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ op: 'reload' }) }).then(r => r.json());
        docOut.textContent = `Plugin ricaricati: ${p.count} (${p.totalTools} strumenti da plugins/)`;
      } catch {}
      finally { plugBtn.disabled = false; }
    };
  }

  // Persona Switcher (#28)
  const personaSel = $('#persona-select');
  if (personaSel) {
    fetch('/api/persona').then(r => r.json()).then(d => {
      if (d.ok && d.active) personaSel.value = d.active;
    }).catch(() => {});
    personaSel.onchange = async () => {
      await fetch('/api/persona', {
        method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ id: personaSel.value }),
      }).catch(() => {});
    };
  }

  // Profili di layout (#6)
  const lp = $('#layout-presets');
  if (lp) {
    lp.onclick = ev => {
      const btn = ev.target.closest('button[data-layout]');
      if (!btn) return;
      const mode = btn.dataset.layout;
      if (mode === 'focus') { applySide('left', '', { save: true }); applySide('right', '', { save: true, sound: true }); }
      else if (mode === 'creator') { applySide('left', 'sec-automations', { save: true }); applySide('right', 'sec-youtube', { save: true, sound: true }); }
      else if (mode === 'dev') { applySide('left', 'sec-observability', { save: true }); applySide('right', 'sec-skills', { save: true, sound: true }); }
      else { applySide('left', 'sec-diagnostics', { save: true }); applySide('right', 'sec-protocols', { save: true, sound: true }); }
    };
  }

  const mcpList = $('#mcp-list');
  if (mcpList) {
    mcpList.onclick = async ev => {
      const btn = ev.target.closest('button[data-mcp-act]');
      if (!btn) return;
      const act = btn.dataset.mcpAct;
      const name = btn.dataset.mcpName;
      btn.disabled = true;
      try {
        if (act === 'connect') await mcpPost({ op: 'connect', name });
        else if (act === 'toggle') await mcpPost({ op: 'enable', name, enabled: btn.dataset.mcpEn === '1' });
        else if (act === 'remove') await mcpPost({ op: 'remove', name });
      } finally { btn.disabled = false; }
    };
  }

  const form = $('#mcp-add-form');
  if (form) {
    form.onsubmit = async ev => {
      ev.preventDefault();
      const name = $('#mcp-name')?.value.trim() || '';
      const command = $('#mcp-cmd')?.value.trim() || '';
      const argsStr = $('#mcp-args')?.value.trim() || '';
      if (!name || !command) return;
      const args = argsStr ? argsStr.split(/\s+/) : [];
      const r = await mcpPost({ op: 'add', name, command, args });
      if (r.ok) {
        if ($('#mcp-name')) $('#mcp-name').value = '';
        if ($('#mcp-cmd')) $('#mcp-cmd').value = '';
        if ($('#mcp-args')) $('#mcp-args').value = '';
      }
    };
  }

  // Aggiorna ogni 4s solo mentre la sezione Metriche & MCP e' visibile.
  obsTimer = setInterval(() => {
    if (activeLeft === 'sec-observability' && !document.hidden) refreshObservability();
  }, 4000);
}

// --- Pannello Automazioni (#sec-automations) ---
let cachedAutomations = [];
let cachedMcpTools = [];

async function refreshAutomations() {
  if (!document.getElementById('sec-automations')) return;
  try {
    const r = await fetch('/api/automations');
    if (!r.ok) return;
    const d = await r.json();
    if (!d.ok) return;
    cachedAutomations = d.rules || [];
    renderAutomations(d);
  } catch {}
}

function triggerDesc(t = {}) {
  if (t.type === 'daily') return `ogni giorno alle ${t.time}`;
  if (t.type === 'interval') return `ogni ${t.minutes} min`;
  if (t.type === 'gmail') return `Gmail: "${t.query}"`;
  if (t.type === 'cpu_high') return `CPU ≥ ${t.threshold}%`;
  if (t.type === 'file_watch') return `File in ${t.dir}`;
  return 'manuale';
}

function renderAutomations(d) {
  const list = $('#auto-list');
  const note = $('#auto-note');
  if (!list) return;
  const rules = d.rules || [];
  if (note) note.textContent = rules.length ? `${rules.length} automazioni attive/salvate` : 'Nessuna automazione. Creane una qui sotto (es. controllo Gmail o orario fisso).';
  list.innerHTML = rules.map(r => `
    <li class="mcp-item ${r.enabled ? 'on' : ''}">
      <div class="mcp-head"><i></i><b>${esc(r.name)}</b><small>${esc(triggerDesc(r.trigger))}</small></div>
      <div class="mcp-cmd">${esc(r.action?.type === 'company_task' ? `Reparto ${r.action.department}: ${r.action.prompt}` : (r.action?.message || r.action?.type))}</div>
      ${r.lastStatus ? `<div class="mcp-cmd">Ultimo esito (${r.runs || 0}×): ${esc(r.lastStatus)}</div>` : ''}
      <div class="mcp-acts">
        <button type="button" class="btn" data-auto-act="run" data-auto-id="${esc(r.id)}">Esegui</button>
        <button type="button" class="btn" data-auto-act="toggle" data-auto-id="${esc(r.id)}" data-auto-en="${r.enabled ? '0' : '1'}">${r.enabled ? 'Pausa' : 'Attiva'}</button>
        <button type="button" class="btn danger" data-auto-act="remove" data-auto-id="${esc(r.id)}">×</button>
      </div>
    </li>
  `).join('');
}

async function autoPost(payload) {
  const note = $('#auto-note');
  try {
    const r = await fetch('/api/automations', {
      method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(payload),
    });
    const j = await r.json();
    if (!j.ok && note) note.textContent = j.error || 'Errore automazione';
    if (j.rules) { cachedAutomations = j.rules; renderAutomations(j); }
    else refreshAutomations();
    return j;
  } catch (e) {
    if (note) note.textContent = `Errore: ${e.message}`;
    return { ok: false };
  }
}

function wireAutomations() {
  const ref = $('#auto-refresh');
  if (ref) ref.onclick = () => refreshAutomations();

  const actSel = $('#auto-action');
  const deptSel = $('#auto-dept');
  if (actSel && deptSel) {
    actSel.onchange = () => { deptSel.hidden = actSel.value !== 'company_task'; };
  }

  const list = $('#auto-list');
  if (list) {
    list.onclick = async ev => {
      const btn = ev.target.closest('button[data-auto-act]');
      if (!btn) return;
      btn.disabled = true;
      try {
        const act = btn.dataset.autoAct, id = btn.dataset.autoId;
        if (act === 'run') await autoPost({ op: 'run', id });
        else if (act === 'toggle') await autoPost({ op: 'toggle', id, enabled: btn.dataset.autoEn === '1' });
        else if (act === 'remove') await autoPost({ op: 'remove', id });
      } finally { btn.disabled = false; }
    };
  }

  const form = $('#auto-add-form');
  if (form) {
    form.onsubmit = async ev => {
      ev.preventDefault();
      const name = $('#auto-name')?.value.trim() || '';
      const triggerType = $('#auto-trigger')?.value || 'daily';
      const tval = $('#auto-tval')?.value.trim() || '';
      const actionType = $('#auto-action')?.value || 'notify';
      const aval = $('#auto-aval')?.value.trim() || '';
      const dept = $('#auto-dept')?.value || 'research';
      if (!name) return;
      const trigger = { type: triggerType };
      if (triggerType === 'daily') trigger.time = tval || '08:30';
      if (triggerType === 'interval') trigger.minutes = Number(tval) || 30;
      if (triggerType === 'gmail') trigger.query = tval;
      if (triggerType === 'cpu_high') trigger.threshold = Number(tval) || 85;
      if (triggerType === 'file_watch') trigger.dir = tval || './workspace';
      const action = actionType === 'company_task'
        ? { type: 'company_task', department: dept, prompt: aval }
        : { type: 'notify', message: aval || name };
      const r = await autoPost({ op: 'add', name, trigger, action });
      if (r.ok) {
        if ($('#auto-name')) $('#auto-name').value = '';
        if ($('#auto-aval')) $('#auto-aval').value = '';
      }
    };
  }
}

// --- Storyboard modificabile nello Studio Video AI (#st-draft) ---
let currentDraft = null;

function renderDraft(d) {
  const box = $('#st-draft');
  if (!box) return;
  if (!d || !d.story) { box.hidden = true; box.innerHTML = ''; return; }
  currentDraft = d;
  const st = d.story;
  const charNames = (st.characters || []).map(c => c.name);
  const actions = ['wave', 'jump', 'dance', 'point', 'walk', 'run', 'none'];
  box.hidden = false;
  box.innerHTML = `
    <div class="st-draft-head">
      <b>Timeline scene (${st.scenes.length} scene)</b>
      <label class="sp-check"><input type="checkbox" id="st-draft-karaoke"${d.karaoke ? ' checked' : ''}> Karaoke</label>
      <button type="button" id="st-draft-close" class="btn">Chiudi</button>
    </div>
    <input id="st-draft-title" class="st-draft-inp" value="${esc(st.title)}" placeholder="Titolo del video" aria-label="Titolo copione">
    <div class="st-draft-scenes">
      ${st.scenes.map((sc, i) => `
        <div class="st-draft-sc" data-sc="${i}">
          <div class="st-draft-sc-top">
            <small>Inquadratura ${i + 1}</small>
            <input data-f="camera" class="st-draft-cam" value="${esc(sc.camera || '')}" placeholder="Movimento camera (es. FPV drone tracking shot)" aria-label="Camera scena ${i + 1}">
            <button type="button" class="sp-short-btn" data-regen="${i}" title="Rigenera solo questa scena">↻ Rigenera</button>
            ${i > 0 ? `<button type="button" class="sp-short-btn" data-move="${i}:-1" title="Sposta su">↑</button>` : ''}
            ${i < st.scenes.length - 1 ? `<button type="button" class="sp-short-btn" data-move="${i}:1" title="Sposta giù">↓</button>` : ''}
          </div>
          <textarea data-f="prompt" rows="3" class="st-draft-bg" placeholder="Prompt cinematografico 3D in inglese">${esc(sc.prompt || sc.background || '')}</textarea>
          <input data-f="line" class="st-draft-inp" value="${esc(sc.line || '')}" placeholder="Voce narrante / dialogo opzionale (lascia vuoto per solo film)">
        </div>
      `).join('')}
    </div>
    <button type="button" id="st-draft-render" class="btn primary">Renderizza questa timeline</button>
  `;
  const collectDraft = () => {
    const story = structuredClone(currentDraft.story);
    story.title = $('#st-draft-title')?.value.trim() || story.title;
    box.querySelectorAll('.st-draft-sc').forEach(el => {
      const idx = Number(el.dataset.sc);
      if (!story.scenes[idx]) return;
      const vis = el.querySelector('[data-f="prompt"]')?.value.trim() || story.scenes[idx].prompt || story.scenes[idx].background;
      story.scenes[idx].prompt = vis;
      story.scenes[idx].background = vis;
      story.scenes[idx].camera = el.querySelector('[data-f="camera"]')?.value.trim() || story.scenes[idx].camera;
      story.scenes[idx].line = el.querySelector('[data-f="line"]')?.value.trim() ?? story.scenes[idx].line;
    });
    currentDraft.story = story;
    currentDraft.karaoke = !!$('#st-draft-karaoke')?.checked;
    return story;
  };
  $('#st-draft-close').onclick = () => { currentDraft = null; box.hidden = true; box.innerHTML = ''; };
  box.querySelectorAll('[data-move]').forEach(b => {
    b.onclick = () => {
      const [idx, dir] = b.dataset.move.split(':').map(Number);
      const story = collectDraft();
      const target = idx + dir;
      if (target < 0 || target >= story.scenes.length) return;
      [story.scenes[idx], story.scenes[target]] = [story.scenes[target], story.scenes[idx]];
      renderDraft(currentDraft);
    };
  });
  box.querySelectorAll('[data-regen]').forEach(b => {
    b.onclick = async () => {
      const idx = Number(b.dataset.regen);
      const story = collectDraft();
      b.disabled = true;
      b.textContent = '…';
      try {
        const r = await fetch('/api/studio', {
          method: 'POST', headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ op: 'regen_scene', prompt: currentDraft.prompt, story, index: idx, lang: currentDraft.lang }),
        });
        const j = await r.json();
        if (j.ok && j.scene) {
          currentDraft.story.scenes[idx] = j.scene;
          renderDraft(currentDraft);
        } else {
          b.disabled = false;
          b.textContent = '↻ Rigenera';
        }
      } catch {
        b.disabled = false;
        b.textContent = '↻ Rigenera';
      }
    };
  });
  $('#st-draft-render').onclick = async () => {
    if (!currentDraft) return;
    const btn = $('#st-draft-render');
    btn.disabled = true;
    btn.textContent = 'Avvio render…';
    const story = collectDraft();
    try {
      const r = await fetch('/api/studio', {
        method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          op: 'create', prompt: currentDraft.prompt, ratio: currentDraft.ratio,
          duration: currentDraft.duration, lang: currentDraft.lang, subs: currentDraft.subs,
          karaoke: currentDraft.karaoke, preset: currentDraft.preset, camera: currentDraft.camera,
          lighting: currentDraft.lighting, voiceover: currentDraft.voiceover, story,
        }),
      });
      const j = await r.json();
      if (j.ok) {
        currentDraft = null;
        box.hidden = true;
        box.innerHTML = '';
      } else {
        btn.disabled = false;
        btn.textContent = j.error || 'Errore render';
      }
    } catch {
      btn.disabled = false;
      btn.textContent = 'Errore di rete';
    }
  };
}

function wireStoryboard() {
  const btn = $('#st-draft-btn');
  if (!btn) return;
  btn.onclick = async () => {
    const prompt = $('#st-prompt')?.value.trim() || '';
    if (!prompt) { $('#st-prompt')?.focus(); return; }
    btn.disabled = true;
    const old = btn.textContent;
    btn.textContent = 'Scrivo copione…';
    try {
      const r = await fetch('/api/studio', {
        method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          op: 'draft', prompt,
          ratio: $('#st-ratio')?.value || '16:9',
          duration: Number($('#st-dur')?.value) || 8,
          lang: $('#st-lang')?.value || 'it',
          preset: $('#st-preset')?.value || 'auto',
          camera: $('#st-camera')?.value || 'auto',
          voiceover: $('#st-voice')?.checked !== false,
          subs: !!$('#st-subs')?.checked,
          karaoke: !!$('#st-karaoke')?.checked,
        }),
      });
      const j = await r.json();
      if (j.ok) renderDraft(j);
      else alert(j.error || 'Impossibile creare il copione');
    } catch { /* ignore */ }
    finally { btn.disabled = false; btn.textContent = old; }
  };
}

// --- Hook per Command Palette Ctrl+K potenziata ---
window.ultronPaletteExtras = () => {
  const items = [
    { label: 'Focus Nucleo (nascondi/mostra pannelli)', hint: 'Alt+P · vista', run: () => toggleFocus(true) },
    { label: 'Ascolto 100% locale (Whisper + VAD)', hint: 'voce offline', run: () => $('#opt-stt-local')?.click() },
  ];
  for (const it of [...LEFT_ITEMS, ...RIGHT_ITEMS]) {
    if (!document.getElementById(it.id)) continue;
    items.push({ label: `Pannello: ${it.label}`, hint: 'dock laterale', run: () => window.ultronDock.open(it.id) });
  }
  for (const r of cachedAutomations) {
    items.push({ label: `Esegui automazione: ${r.name}`, hint: triggerDesc(r.trigger), run: () => autoPost({ op: 'run', id: r.id }) });
  }
  for (const t of cachedMcpTools) {
    items.push({ label: `MCP: ${t.server}/${t.name}`, hint: t.description || 'strumento MCP', run: () => { window.ultronDock.open('sec-observability'); } });
  }
  return items;
};

// --- Init ---
function initDock() {
  if (!panelLeft || !panelRight || !railLeft || !railRight) return;
  body.classList.add('dock-mode');
  buildRail(railLeft, 'left', LEFT_ITEMS);
  buildRail(railRight, 'right', RIGHT_ITEMS);

  const savedL = lget(STORE_L);
  const savedR = lget(STORE_R);
  applySide('left', savedL === null ? 'sec-diagnostics' : (savedL === 'none' ? '' : savedL), { save: false });
  applySide('right', savedR === null ? 'sec-protocols' : (savedR === 'none' ? '' : savedR), { save: false });

  // Scorciatoia Alt+P: Focus Nucleo (nascondi/mostra entrambi i pannelli laterali).
  addEventListener('keydown', e => {
    if (e.altKey && !e.ctrlKey && !e.metaKey && e.key.toLowerCase() === 'p') {
      e.preventDefault();
      toggleFocus(true);
    }
  });

  // Quando si entra in vista Terminale, apri Rete a destra cosi' il globo ha il suo slot.
  const obs = new MutationObserver(() => {
    if (body.classList.contains('term') && activeRight !== 'sec-network') {
      applySide('right', 'sec-network', { save: false });
    }
  });
  obs.observe(body, { attributes: true, attributeFilter: ['class'] });

  wireObservability();
  wireAutomations();
  wireStoryboard();
  // Pre-carica lista automazioni e tool MCP per la Command Palette Ctrl+K.
  refreshAutomations();
  fetch('/api/mcp').then(r => r.json()).then(d => {
    if (d.ok && Array.isArray(d.servers)) {
      cachedMcpTools = d.servers.flatMap(s => (s.tools || []).map(t => ({ server: s.name, ...t })));
    }
  }).catch(() => {});
}

window.ultronDock = {
  open(id) {
    if (LEFT_ITEMS.some(x => x.id === id)) applySide('left', id, { save: true, sound: true });
    else if (RIGHT_ITEMS.some(x => x.id === id)) applySide('right', id, { save: true, sound: true });
  },
  close(side) {
    if (!side || side === 'left') applySide('left', '', { save: true });
    if (!side || side === 'right') applySide('right', '', { save: true });
  },
  toggleFocus,
  refreshObservability,
};

initDock();
