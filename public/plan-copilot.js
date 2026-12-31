// Plan Mode (#23), Screen Co-Pilot in tempo reale e launcher Mini-Nucleo Flottante (#3).
// Non copre mai il Nucleo centrale: si integra con la topbar e la console in modo discreto.

const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

const PLAN_KEY = 'ultron.planMode';
let planActive = false;
let currentPlan = null;
let copilotAuto = false;
let copilotTimer = 0;

function sendChat(text) {
  const inp = $('#input');
  const form = $('#form');
  if (!inp || !form) return;
  const oldBypass = window.__ultronBypassPlan;
  window.__ultronBypassPlan = true;
  inp.value = text;
  form.dispatchEvent(new Event('submit', { cancelable: true, bubbles: true }));
  window.__ultronBypassPlan = oldBypass;
}

function setPlanMode(on, save = true) {
  planActive = !!on;
  const cb = $('#opt-plan');
  if (cb && cb.checked !== planActive) cb.checked = planActive;
  const btn = $('#plan-btn');
  if (btn) {
    btn.setAttribute('aria-pressed', planActive ? 'true' : 'false');
    btn.classList.toggle('on', planActive);
  }
  if (save) { try { localStorage.setItem(PLAN_KEY, planActive ? '1' : '0'); } catch {} }
}

function closePlanCard() {
  currentPlan = null;
  const card = $('#plan-card');
  if (card) card.hidden = true;
}

function renderPlanCard(plan) {
  const card = $('#plan-card');
  if (!card) return;
  currentPlan = plan;
  card.hidden = false;
  card.innerHTML = `
    <div class="plan-head">
      <b>🧭 Piano d'azione (${plan.steps.length} passi)</b>
      <button type="button" class="mx" id="plan-close" title="Chiudi piano">×</button>
    </div>
    <div class="plan-goal">${esc(plan.goal)}</div>
    <ol class="plan-steps">
      ${plan.steps.map((st, i) => `
        <li>
          <label>
            <input type="checkbox" data-plan-idx="${i}" checked>
            <span><b>${esc(st.title)}</b>${st.detail ? ` — <small>${esc(st.detail)}</small>` : ''}</span>
          </label>
        </li>
      `).join('')}
    </ol>
    <div class="plan-actions">
      <button type="button" class="btn primary" id="plan-run">Esegui passi selezionati</button>
      <button type="button" class="btn" id="plan-cancel">Annulla</button>
    </div>
  `;
  $('#plan-close').onclick = closePlanCard;
  $('#plan-cancel').onclick = closePlanCard;
  $('#plan-run').onclick = () => {
    const picked = [];
    card.querySelectorAll('input[data-plan-idx]').forEach(cb => {
      const idx = Number(cb.dataset.planIdx);
      if (cb.checked && currentPlan?.steps[idx]) {
        const s = currentPlan.steps[idx];
        picked.push(`${picked.length + 1}. ${s.title}${s.detail ? ` (${s.detail})` : ''}`);
      }
    });
    if (!picked.length) return;
    const prompt = `Esegui questo piano approvato passo dopo passo per "${currentPlan.goal}":\n${picked.join('\n')}\nConferma brevemente al termine.`;
    closePlanCard();
    sendChat(prompt);
  };
}

async function generatePlan(prompt) {
  const card = $('#plan-card');
  if (card) {
    card.hidden = false;
    card.innerHTML = `<div class="plan-head"><b>🧭 Preparo il piano d'azione…</b></div><div class="plan-goal">${esc(prompt)}</div>`;
  }
  try {
    const r = await fetch('/api/jarvis/plan', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ prompt }),
    });
    const j = await r.json();
    if (j.ok && Array.isArray(j.steps) && j.steps.length) {
      renderPlanCard(j);
      return;
    }
    closePlanCard();
    sendChat(prompt);
  } catch {
    closePlanCard();
    sendChat(prompt);
  }
}

// --- Screen Co-Pilot ("Guarda cosa sto facendo") ---
function runCopilotOnce() {
  if (document.body.classList.contains('thinking') || document.body.classList.contains('speaking')) return;
  window.ultronRich?.showActionToast?.('Screen Co-Pilot: osservo lo schermo attuale…');
  sendChat('Guarda subito il mio schermo attuale (usa lo screenshot) e dimmi in 2-3 frasi brevi e concrete cosa sto facendo e un suggerimento pratico immediato.');
}

function toggleCopilotAuto() {
  copilotAuto = !copilotAuto;
  clearInterval(copilotTimer);
  const btn = $('#copilot-btn');
  if (btn) {
    btn.classList.toggle('on', copilotAuto);
    btn.setAttribute('aria-pressed', copilotAuto ? 'true' : 'false');
    btn.title = copilotAuto ? 'Screen Co-Pilot AUTO attivo (ogni 45s) · clicca per fermare' : 'Screen Co-Pilot: guarda schermo ora (Shift+clic per modalità auto ogni 45s)';
  }
  if (copilotAuto) {
    runCopilotOnce();
    copilotTimer = setInterval(runCopilotOnce, 45000);
    window.ultronRich?.showActionToast?.('Screen Co-Pilot automatico attivo ogni 45s.', 'Ferma', () => { if (copilotAuto) toggleCopilotAuto(); });
  } else {
    window.ultronRich?.showActionToast?.('Screen Co-Pilot automatico fermato.');
  }
}

function openMiniHud() {
  const w = 336, h = 420;
  const left = Math.max(20, (window.screen?.availWidth || 1280) - w - 28);
  const top = Math.max(20, (window.screen?.availHeight || 720) - h - 64);
  const win = window.open('/mini-orb.html', 'ultron-mini-hud', `width=${w},height=${h},left=${left},top=${top},popup=yes,resizable=yes`);
  if (!win) window.ultronRich?.showActionToast?.('Consenti i popup per aprire il Mini-Nucleo flottante, oppure apri /mini-orb.html.');
}

function wire() {
  const saved = (() => { try { return localStorage.getItem(PLAN_KEY) === '1'; } catch { return false; } })();
  setPlanMode(saved, false);

  $('#opt-plan')?.addEventListener('change', e => setPlanMode(e.target.checked, true));
  $('#plan-btn')?.addEventListener('click', () => {
    setPlanMode(!planActive, true);
    window.ultronRich?.showActionToast?.(planActive ? 'Plan Mode attivo: ULTRON preparerà una checklist prima di agire.' : 'Plan Mode spento: esecuzione diretta.');
  });

  // Intercetta l'invio chat in fase di capture quando Plan Mode è attivo su richieste articolate.
  const form = $('#form');
  if (form) {
    form.addEventListener('submit', e => {
      if (!planActive || window.__ultronBypassPlan) return;
      const inp = $('#input');
      const txt = (inp?.value || '').trim();
      if (!txt || txt.length < 10) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      inp.value = '';
      generatePlan(txt);
    }, true);
  }

  $('#copilot-btn')?.addEventListener('click', e => {
    if (e.shiftKey || copilotAuto) toggleCopilotAuto();
    else runCopilotOnce();
  });

  $('#mini-hud-btn')?.addEventListener('click', openMiniHud);
}

window.ultronPlanCopilot = { setPlanMode, generatePlan, runCopilotOnce, toggleCopilotAuto, openMiniHud };
wire();
