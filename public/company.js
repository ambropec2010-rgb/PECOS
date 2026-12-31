/* Azienda di agenti ULTRON: pannello "Il Cervello · CEO AI". */
const $ = s => document.querySelector(s);
let DATA = null;
let ACTIVE = 'marketing';
let OPEN_AGENT = null;
let busy = false;

const COLORS = ['#7c5cff', '#e08a2b', '#22a36b', '#3b82d6', '#c8529a', '#0ea5b7', '#8a6d3b', '#5b6b8c', '#d4553b', '#4b8c5a'];
const initials = s => String(s || '').split(/\s+/).map(w => w[0]).join('').slice(0, 2).toUpperCase();
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const fmtTime = t => t ? new Date(t).toLocaleString('it-IT', { weekday: 'short', hour: '2-digit', minute: '2-digit' }) : '';

function toast(msg) {
  const el = $('#toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(el._t);
  el._t = setTimeout(() => el.classList.remove('show'), 2600);
}

async function load() {
  try {
    const r = await fetch('/api/company', { cache: 'no-store' });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    DATA = await r.json();
    render();
  } catch (e) { toast('Server non raggiungibile: ' + e.message); }
}

async function act(body, okMsg) {
  if (busy) return null;
  busy = true;
  try {
    const r = await fetch('/api/company', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
    const j = await r.json();
    if (!j.ok) { toast(j.error || 'Errore'); return null; }
    if (okMsg) toast(okMsg);
    await load();
    return j;
  } catch (e) { toast('Errore: ' + e.message); return null; }
  finally { busy = false; }
}

function statusLabel(t) {
  if (!t) return '';
  const map = { running: 'In corso', done: 'Fatto', waiting_approval: 'Aspetta il tuo OK', approved: 'Approvato', executing: 'In esecuzione', executed: 'Eseguito', ready: 'Pronto da inviare', denied: 'Rifiutato', failed: 'Errore', error: 'Errore', timeout: 'Tempo scaduto' };
  return map[t] || t;
}
function statusPill(t) {
  const cls = ['done', 'approved', 'executed', 'ready'].includes(t) ? 'ok' : ['waiting_approval', 'running', 'executing'].includes(t) ? 'wait' : ['denied', 'failed', 'error', 'timeout'].includes(t) ? 'bad' : '';
  return `<span class="pill ${cls}">${esc(statusLabel(t))}</span>`;
}

function render() {
  if (!DATA) return;
  $('#heroSub').textContent = `${DATA.totals.agents} agenti AI in ${DATA.totals.departments} reparti. Preparano il lavoro da soli; cio che esce o costa denaro aspetta il tuo OK.`;
  renderMorning();
  renderDash();
  renderTabs();
  renderDepartment();
  renderSide();
  if (OPEN_AGENT) renderModal();
}

// Cruscotto: numeri di tutti i reparti, barre, torta e stato del backup automatico.
function renderDash() {
  const deps = DATA.departments || [];
  const stats = deps.map(d => ({
    key: d.key, name: d.subtitle || d.title, color: d.color,
    total: d.stats?.weekTotal || 0, done: d.stats?.weekDone || 0,
    running: (d.agents || []).filter(a => a.running).length, paused: !!d.paused,
  }));
  const total = stats.reduce((n, x) => n + x.total, 0);
  const done = stats.reduce((n, x) => n + x.done, 0);
  const waiting = (DATA.approvals || []).length;
  const sched = DATA.totals?.scheduled || 0;
  const working = stats.reduce((n, x) => n + x.running, 0);
  const kpis = [['Compiti 7 giorni', total], ['Completati', done], ['In attesa del tuo OK', waiting], ['Programmati', sched], ['Al lavoro ora', working]];
  const kEl = $('#dashKpi');
  if (kEl) kEl.innerHTML = kpis.map(([l, v]) => `<div class="dk"><b>${v}</b><span>${esc(l)}</span></div>`).join('');
  const sorted = stats.slice().sort((a, b) => b.total - a.total);
  const max = Math.max(1, ...sorted.map(x => x.total));
  const bEl = $('#dashBars');
  if (bEl) bEl.innerHTML = sorted.map(x => `<div class="dash-row"><span class="dn"><i style="background:${esc(x.color)}"></i>${esc(x.name)}${x.paused ? ' <small>(in pausa)</small>' : ''}</span><span class="db"><i style="width:${x.total ? Math.max(4, Math.round(x.total / max * 100)) : 0}%;background:${esc(x.color)}"></i></span><b>${x.total}</b></div>`).join('');
  const pEl = $('#dashPie');
  if (pEl) {
    const withData = sorted.filter(x => x.total > 0);
    if (!withData.length) pEl.innerHTML = '<div class="dash-empty">Nessun compito negli ultimi 7 giorni: assegna un compito a un agente.</div>';
    else {
      let acc = 0;
      const stops = withData.map(x => { const from = acc; acc += x.total / total * 100; return `${x.color} ${from.toFixed(1)}% ${acc.toFixed(1)}%`; }).join(', ');
      pEl.innerHTML = `<div class="dash-pie" style="background:conic-gradient(${stops})"><span><b>${total}</b><small>compiti</small></span></div><div class="dash-legend">${withData.map(x => `<span><i style="background:${esc(x.color)}"></i>${esc(x.name)} · ${x.total}</span>`).join('')}</div>`;
    }
  }
  // Mappa dei reparti: il Cervello al centro, i reparti intorno con collegamenti e attività.
  const mapEl = $('#dashMap');
  if (mapEl) {
    const n = stats.length;
    if (!n) mapEl.innerHTML = '';
    else {
      const W = 900, H = 340, cx = W / 2, cy = H / 2;
      const maxT = Math.max(1, ...stats.map(s => s.total));
      const nodes = stats.map((s, i) => {
        const ang = -Math.PI / 2 + i * (2 * Math.PI / n);
        return { s, x: cx + 320 * Math.cos(ang), y: cy + 118 * Math.sin(ang), r: 20 + Math.round(14 * s.total / maxT) };
      });
      mapEl.innerHTML = '<div class="dash-map-head">Mappa dei reparti</div><svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Mappa dei reparti collegati al Cervello">'
        + nodes.map(({ s, x, y }) => `<line x1="${cx}" y1="${cy}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}" stroke="${esc(s.color)}" stroke-opacity="${s.total ? 0.55 : 0.2}" stroke-width="${s.total ? 2.5 : 1.5}"${s.total ? '' : ' stroke-dasharray="5 5"'}/>`).join('')
        + `<circle cx="${cx}" cy="${cy}" r="34" fill="${document.body.classList.contains('dashdark') ? '#6a5cff' : '#1c1b33'}"/><text x="${cx}" y="${cy + 4}" text-anchor="middle" fill="#fff" font-size="12" font-weight="700">Cervello</text>`
        + nodes.map(({ s, x, y, r }) => `<g><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r}" fill="${esc(s.color)}" fill-opacity="${s.total ? 0.9 : 0.35}" stroke="${esc(s.color)}" stroke-width="2"/><text x="${x.toFixed(1)}" y="${(y + 4).toFixed(1)}" text-anchor="middle" fill="#fff" font-size="12" font-weight="700">${s.total}</text><text x="${x.toFixed(1)}" y="${(y + r + 15).toFixed(1)}" text-anchor="middle" fill="currentColor" font-size="11">${esc(s.name)}</text></g>`).join('')
        + '</svg>';
    }
  }
  const bk = $('#dashBackup');
  if (bk) {
    const last = DATA.backup?.last || '';
    if (!last) bk.textContent = 'Backup automatico cifrato: nessuna copia ancora.';
    else {
      const days = Math.round((Date.now() - Date.parse(`${last}T12:00:00`)) / 86400000);
      bk.textContent = `Backup automatico cifrato: ultimo ${last}${days > 2 ? ` · fermo da ${days} giorni` : ' · ok'}`;
      bk.className = days > 2 ? 'dash-backup warn' : 'dash-backup';
    }
  }
}

function renderMorning() {
  const m = DATA.morning;
  if (!m) {
    $('#morningDate').textContent = 'Non ancora generata: premi "Pagina del mattino" o aspetta le 08:00.';
    $('#mYesterday').textContent = '—';
    $('#mAgents').innerHTML = '<li>Nessun compito ancora.</li>';
    $('#mNeeds').innerHTML = 'Nessuna richiesta in attesa.';
    return;
  }
  $('#morningDate').textContent = `Pagina del ${m.date} · aggiornata alle ${new Date(m.generatedAt).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' })}`;
  $('#mYesterday').textContent = m.yesterday || '—';
  const agents = (m.agentsDone || []);
  $('#mAgents').innerHTML = agents.length
    ? agents.map(a => `<li>${statusPill(a.status)} <span><b>${esc(a.label)}</b> — ${esc(a.prompt)}</span></li>`).join('')
    : '<li>Nessun compito nelle ultime 24 ore.</li>';
  const pending = DATA.approvals || [];
  $('#mNeeds').innerHTML = pending.length
    ? pending.map(a => `<div class="need"><div class="txt">${esc(a.label)}<small>${esc(a.summary || '')}</small></div><button class="btn ok" data-approve="${esc(a.id)}">Approva</button><button class="btn bad" data-deny="${esc(a.id)}">Rifiuta</button></div>`).join('')
    : '<span style="font-weight:400;color:#6b6a86">Niente in attesa: gli agenti stanno lavorando o non hanno richieste.</span>';
  document.querySelectorAll('[data-approve]').forEach(b => b.onclick = () => act({ op: 'approve', id: b.dataset.approve }, 'Approvato: eseguo il lavoro'));
  document.querySelectorAll('[data-deny]').forEach(b => b.onclick = () => act({ op: 'deny', id: b.dataset.deny }, 'Rifiutato'));
}

function renderTabs() {
  $('#tabs').innerHTML = DATA.departments.map(d => {
    const n = d.agents.length;
    return `<button class="tab ${d.key === ACTIVE ? 'active' : ''}" data-tab="${d.key}"><span class="dot" style="background:${d.color}"></span>${esc(d.subtitle)} <small style="color:#6b6a86;font-weight:500">· ${n} agenti</small></button>`;
  }).join('');
  document.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { ACTIVE = b.dataset.tab; renderTabs(); renderDepartment(); });
}

function renderDepartment() {
  const d = DATA.departments.find(x => x.key === ACTIVE) || DATA.departments[0];
  if (!d) return;
  $('#depTitle').innerHTML = `${esc(d.title)} <small style="color:${d.color};font-weight:600">· ${esc(d.subtitle)}</small>`;
  $('#depSub').textContent = `${d.agents.length} agenti · clicca un agente per assegnargli un compito`;
  $('#agents').innerHTML = d.agents.map((a, i) => {
    const stCls = a.lastStatus === 'done' ? 'done' : a.lastStatus === 'waiting_approval' ? 'wait' : a.lastStatus === 'running' ? 'run' : '';
    const stText = a.lastStatus ? statusLabel(a.lastStatus) : 'Pronto';
    return `<div class="agent" data-agent="${esc(a.key)}" style="border-top-color:${d.color}">
      <div class="ico" style="background:${d.color}">${initials(a.label)}</div>
      <div class="nm">${esc(a.label)}</div>
      <div class="st ${stCls}"><i></i>${stText}</div>
    </div>`;
  }).join('');
  document.querySelectorAll('[data-agent]').forEach(el => el.onclick = () => { OPEN_AGENT = el.dataset.agent; renderModal(); $('#backdrop').classList.add('open'); });
}

function renderSide() {
  $('#handoff').innerHTML = (DATA.handoff || []).map(h => `<div class="hand"><b>${esc(h.title)}</b><small>${esc(h.text)}</small>${h.items && h.items.length ? `<ul>${h.items.map(i => `<li>${esc(i)}</li>`).join('')}</ul>` : ''}</div>`).join('');
  const bl = DATA.blockers || [];
  $('#blockers').innerHTML = bl.length ? bl.map(b => `<li>${esc(b)}</li>`).join('') : '<li>Nessun blocco: il giro gira.</li>';
  $('#services').innerHTML = (DATA.services || []).map(s => `<span class="${s.connected ? 'on' : 'off'}">${s.connected ? 'Collegato: ' : 'Da collegare: '}${esc(s.label)}${s.key === 'google' && !s.connected ? ' · <a href="/google.html">Collega</a>' : ''}</span>`).join('');
  const actBox = $('#activity');
  if (actBox) {
    const act = DATA.activity || [];
    const actLabel = a => a.action === 'start' ? 'inizia' : a.action === 'finish' ? 'finisce' : a.action === 'approval_request' ? 'chiede OK' : a.action === 'approved' ? 'approvato' : a.action === 'denied' ? 'rifiutato' : a.action === 'execute_start' ? 'esegue' : a.action === 'execute_end' ? 'eseguito' : (a.action || 'azione');
    actBox.innerHTML = act.length
      ? act.slice(0, 20).map(a => `<li>${statusPill(a.status)} <span><b>${esc(a.label || a.agent)}</b> ${actLabel(a)}: ${esc(a.note || '')}${a.elapsedMs ? ` · ${Math.round(a.elapsedMs / 1000)} s` : ''} <small style="color:#6b6a86">${fmtTime(a.t)}</small></span></li>`).join('')
      : '<li>Ancora nessuna attività.</li>';
  }
  const inbox = DATA.inbox || [];
  $('#inbox').innerHTML = inbox.length
    ? inbox.slice(0, 8).map(i => `<li>${statusPill(i.status)} <span><b>${esc(i.label)}</b> — ${esc(String(i.text || '').slice(0, 140))}</span></li>`).join('')
    : '<li>Ancora nessun risultato.</li>';
}

function findAgent(key) {
  for (const d of DATA.departments) for (const a of d.agents) if (a.key === key) return { dep: d, agent: a };
  return null;
}

function renderModal() {
  const x = findAgent(OPEN_AGENT);
  if (!x) return;
  const { dep, agent: a } = x;
  $('#modalTitle').innerHTML = `${esc(a.label)} <small style="color:${dep.color};font-weight:600">· ${esc(dep.title)} ${esc(dep.subtitle)}</small>`;
  $('#modalRole').textContent = a.role;
  const svc = a.service ? (a.serviceConnected ? `<span class="pill ok">${esc(a.service)} collegato</span>` : `<span class="pill wait">${esc(a.service)} da collegare</span>`) : '';
  const ext = a.approval ? '<span class="pill wait">chiede sempre il tuo OK</span>' : '<span class="pill ok">lavora in autonomia</span>';
  const par = a.partial ? '<span class="pill">parziale</span>' : '';
  const lim = DATA.limits ? `<div style="margin-top:6px">Limiti: ${Math.round((DATA.limits.taskMs || 180000) / 1000)} s per compito · massimo ${DATA.limits.maxTasksPerDay || 200} compiti al giorno</div>` : '';
  $('#modalMeta').innerHTML = `${ext} ${svc} ${par}${a.skills && a.skills.length ? `<div style="margin-top:6px">Skill: ${a.skills.map(s => `<code>${esc(s)}</code>`).join(' ')}</div>` : ''}${a.lastRun ? `<div style="margin-top:6px">Ultimo compito: ${fmtTime(a.lastRun)} · ${esc(statusLabel(a.lastStatus))}</div>` : ''}${lim}`;
  const out = $('#modalOut');
  if (a.lastOutput) { out.style.display = 'block'; out.textContent = a.lastOutput; }
  else out.style.display = 'none';
  $('#taskText').placeholder = a.approval ? `Compito per ${a.label}. Questo agente prepara tutto e poi aspetta il tuo OK.` : `Compito per ${a.label}...`;
}

$('#closeModal').onclick = () => { $('#backdrop').classList.remove('open'); OPEN_AGENT = null; };
$('#backdrop').onclick = e => { if (e.target.id === 'backdrop') { $('#backdrop').classList.remove('open'); OPEN_AGENT = null; } };
$('#assignBtn').onclick = async () => {
  const text = $('#taskText').value.trim();
  if (!text) { toast('Scrivi il compito'); return; }
  const x = findAgent(OPEN_AGENT);
  if (!x) return;
  const btn = $('#assignBtn');
  btn.disabled = true; btn.textContent = 'L agente sta lavorando...';
  await act({ op: 'task', agent: x.agent.key, department: x.dep.key, prompt: text }, 'Compito eseguito');
  btn.disabled = false; btn.textContent = 'Assegna compito';
  $('#taskText').value = '';
  renderModal();
};
$('#refresh').onclick = load;
// Riepilogo settimanale su richiesta: lo crea e lo manda sui canali attivi.
$('#digestBtn').onclick = async () => {
  const b = $('#digestBtn'); b.disabled = true;
  try {
    const j = await act({ op: 'digest' }, 'Riepilogo settimanale pronto e inviato sui canali attivi');
    if (j?.digest) toast(String(j.digest).replace(/\n/g, ' · ').slice(0, 170));
  } finally { b.disabled = false; }
};
// Tema scuro della pagina Azienda, ricordato nel browser.
function applyDashTheme(on) {
  document.body.classList.toggle('dashdark', on);
  localStorage.setItem('ultron.dashdark', on ? '1' : '0');
  const b = $('#dashThemeBtn'); if (b) b.textContent = on ? 'Tema chiaro' : 'Tema scuro';
  if (DATA) renderDash();
}
$('#dashThemeBtn').onclick = () => applyDashTheme(!document.body.classList.contains('dashdark'));
if (localStorage.getItem('ultron.dashdark') === '1') applyDashTheme(true);
// Esporta il cruscotto come immagine PNG (disegnata sul canvas, senza librerie).
function exportDashPng() {
  if (!DATA) return;
  const deps = DATA.departments || [];
  const stats = deps.map(d => ({ name: d.subtitle || d.title, color: d.color, total: d.stats?.weekTotal || 0, done: d.stats?.weekDone || 0 }));
  const total = stats.reduce((n, x) => n + x.total, 0);
  const done = stats.reduce((n, x) => n + x.done, 0);
  const waiting = (DATA.approvals || []).length;
  const sched = DATA.totals?.scheduled || 0;
  const working = deps.reduce((n, d) => n + (d.agents || []).filter(a => a.running).length, 0);
  const dark = document.body.classList.contains('dashdark');
  const c = document.createElement('canvas'); c.width = 1200; c.height = 760;
  const g = c.getContext('2d');
  g.fillStyle = dark ? '#12142a' : '#f2f1fb'; g.fillRect(0, 0, 1200, 760);
  g.textAlign = 'left';
  g.fillStyle = dark ? '#eef0ff' : '#15142b'; g.font = '700 30px Segoe UI, system-ui, sans-serif';
  g.fillText('ULTRON · Cruscotto aziendale', 40, 58);
  g.fillStyle = dark ? '#a6a8c9' : '#6b6a86'; g.font = '400 15px Segoe UI, system-ui, sans-serif';
  g.fillText('Compiti ultimi 7 giorni e stato di tutti i reparti · ' + new Date().toLocaleString('it-IT'), 40, 84);
  const kpis = [['Compiti 7 giorni', total], ['Completati', done], ['In attesa del tuo OK', waiting], ['Programmati', sched], ['Al lavoro ora', working]];
  kpis.forEach(([l, v], i) => {
    const x = 40 + i * 228;
    g.fillStyle = dark ? '#1a1d38' : '#ffffff'; g.strokeStyle = dark ? '#2c3058' : '#e4e2f3'; g.lineWidth = 1;
    g.beginPath(); g.roundRect(x, 110, 212, 94, 14); g.fill(); g.stroke();
    g.fillStyle = dark ? '#eef0ff' : '#15142b'; g.font = '700 36px Segoe UI, system-ui, sans-serif'; g.fillText(String(v), x + 16, 156);
    g.fillStyle = dark ? '#a6a8c9' : '#6b6a86'; g.font = '600 11px Segoe UI, system-ui, sans-serif'; g.fillText(String(l).toUpperCase(), x + 16, 184);
  });
  const sorted = stats.slice().sort((a, b) => b.total - a.total);
  const max = Math.max(1, ...sorted.map(x => x.total));
  let y = 244;
  g.fillStyle = dark ? '#eef0ff' : '#15142b'; g.font = '700 17px Segoe UI, system-ui, sans-serif'; g.fillText('Compiti per reparto · ultimi 7 giorni', 40, y);
  y += 24;
  sorted.forEach(x => {
    g.fillStyle = dark ? '#a6a8c9' : '#6b6a86'; g.font = '600 13px Segoe UI, system-ui, sans-serif'; g.fillText(String(x.name).slice(0, 28), 40, y + 14);
    g.fillStyle = dark ? '#2c3058' : '#efedf9'; g.beginPath(); g.roundRect(280, y + 2, 720, 16, 8); g.fill();
    g.fillStyle = x.color; g.beginPath(); g.roundRect(280, y + 2, x.total ? Math.max(8, 720 * x.total / max) : 0, 16, 8); g.fill();
    g.fillStyle = dark ? '#eef0ff' : '#15142b'; g.font = '700 13px Segoe UI, system-ui, sans-serif'; g.fillText(String(x.total), 1016, y + 15);
    y += 34;
  });
  const withData = sorted.filter(x => x.total > 0);
  const px = 150, py = 620, pr = 82;
  if (withData.length && total) {
    let a0 = -Math.PI / 2;
    withData.forEach(x => { const a1 = a0 + (x.total / total) * Math.PI * 2; g.beginPath(); g.moveTo(px, py); g.arc(px, py, pr, a0, a1); g.closePath(); g.fillStyle = x.color; g.fill(); a0 = a1; });
    g.beginPath(); g.arc(px, py, 46, 0, Math.PI * 2); g.fillStyle = dark ? '#12142a' : '#f2f1fb'; g.fill();
    g.fillStyle = dark ? '#eef0ff' : '#15142b'; g.textAlign = 'center'; g.font = '700 24px Segoe UI, system-ui, sans-serif'; g.fillText(String(total), px, py + 4);
    g.font = '600 10px Segoe UI, system-ui, sans-serif'; g.fillText('COMPITI', px, py + 20); g.textAlign = 'left';
    let ly = 560; g.font = '600 13px Segoe UI, system-ui, sans-serif';
    withData.forEach(x => { g.fillStyle = x.color; g.beginPath(); g.arc(300, ly - 4, 6, 0, Math.PI * 2); g.fill(); g.fillStyle = dark ? '#eef0ff' : '#15142b'; g.fillText(`${x.name} · ${x.total}`, 316, ly); ly += 24; });
  } else {
    g.fillStyle = dark ? '#a6a8c9' : '#6b6a86'; g.font = '400 14px Segoe UI, system-ui, sans-serif'; g.fillText('Nessun compito negli ultimi 7 giorni.', 40, 620);
  }
  c.toBlob(blob => {
    if (!blob) { toast('Immagine non creata.'); return; }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = `cruscotto-ultron-${new Date().toISOString().slice(0, 10)}.png`;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    toast('Cruscotto esportato in PNG.');
  }, 'image/png');
}
$('#dashPngBtn').onclick = exportDashPng;
// Presentazione: mostra solo il cruscotto, a tutto schermo. Un clic di nuovo per uscire.
$('#presentBtn').onclick = () => {
  const on = document.body.classList.toggle('presenting');
  const b = $('#presentBtn');
  if (b) { b.classList.toggle('on', on); b.textContent = on ? 'Esci presentazione' : 'Presentazione'; }
  try {
    if (on && !document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => {});
    else if (!on && document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
  } catch {}
};
document.addEventListener('fullscreenchange', () => {
  if (!document.fullscreenElement && document.body.classList.contains('presenting')) {
    document.body.classList.remove('presenting');
    const b = $('#presentBtn');
    if (b) { b.classList.remove('on'); b.textContent = 'Presentazione'; }
  }
});
$('#morningBtn').onclick = async () => {
  const b = $('#morningBtn');
  b.disabled = true;
  await act({ op: 'morning' }, 'Pagina del mattino aggiornata');
  b.disabled = false;
};
$('#kpiBtn').onclick = () => {
  const t = DATA?.totals || {};
  toast(`Agenti: ${t.agents} · Reparti: ${t.departments} · Compiti: ${t.tasks} · In attesa: ${t.pending}`);
};
document.querySelectorAll('[data-brain]').forEach(b => b.onclick = async () => {
  const what = b.dataset.brain;
  const b0 = DATA?.brain || {};
  if (what === 'goals') {
    const g = prompt('Nuovo obiettivo per il Cervello (CEO AI):', '');
    if (g && g.trim()) await act({ op: 'goal', goal: g.trim() }, 'Obiettivo salvato');
  } else if (what === 'priorities') {
    const p = prompt('Priorita di oggi:', '');
    if (p && p.trim()) await act({ op: 'goal', priority: p.trim() }, 'Priorita salvata');
  } else if (what === 'strategy') {
    const s = prompt('Strategia (testo breve):', b0.strategy || '');
    if (s !== null) await act({ op: 'goal', strategy: s.trim() }, 'Strategia salvata');
  }
});
window.addEventListener('keydown', e => {
  if (e.key === 'Escape') { $('#backdrop').classList.remove('open'); OPEN_AGENT = null; }
});
load();
setInterval(() => { if (!document.hidden && !busy) load(); }, 6000);
