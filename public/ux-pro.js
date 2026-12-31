// UX Pro Suite per ULTRON:
// #1 Mood Nucleo, #2 Shockwave su azioni, #3 Screensaver/Orologio Ambient, #5 Barra Contesto/Token,
// #7 Tour guidato 5 step, #8 Markdown & Code Blocks con Copia, #9 Drag-and-Drop file sul Nucleo,
// #10 Modalità Presentazione/Privacy, #35 Prompt Library (/comando), #40 Menzioni @specialista, #58 Pomodoro Focus.

const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// --- #35 Prompt Library personale (/comando) ---
const DEFAULT_PROMPTS = {
  riassumi: 'Riassumi in 5 punti chiave chiari e concreti:\n',
  email: 'Scrivi una email professionale, breve e chiara in italiano su questo tema:\n',
  video: 'Progetta un video YouTube virale (titolo, hook nei primi 3 secondi, scaletta 4 scene, CTA) su:\n',
  bug: 'Analizza questo errore/codice, trova la causa principale e dammi la correzione minima sicura:\n',
  piano: 'Prepara un piano d\'azione ordinato passo dopo passo con priorità per:\n',
  traduci: 'Traduci in inglese naturale e scorrevole:\n',
};

const SPECIALISTS = {
  dev: '[MODALITÀ SENIOR DEVELOPER: codice pulito, preciso, sicuro e pronto all\'uso] ',
  finanza: '[MODALITÀ ANALISTA FINANZA: numeri chiari, budget, rischi e risparmi concreti] ',
  youtube: '[MODALITÀ REGISTA YOUTUBE: hook forte, ritmo, retention e titolo ad alto CTR] ',
  ricerche: '[MODALITÀ RICERCATORE: verifica fonti, sintesi ordinata e dati aggiornati] ',
  creativita: '[MODALITÀ DIRETTORE CREATIVO: idee originali, visuali e fuori dagli schemi] ',
};

function loadPrompts() {
  try {
    const custom = JSON.parse(localStorage.getItem('ultron.prompts') || '{}');
    return { ...DEFAULT_PROMPTS, ...(custom && typeof custom === 'object' ? custom : {}) };
  } catch { return { ...DEFAULT_PROMPTS }; }
}

// --- #8 Rendering Markdown + Blocchi di codice con Copia rapida ---
function renderMarkdown(raw) {
  const blocks = [];
  let text = String(raw || '').replace(/```([a-zA-Z0-9_-]*)\n([\s\S]*?)```/g, (_, lang, code) => {
    const idx = blocks.length;
    blocks.push({ lang: lang || 'code', code: code.replace(/\n$/, '') });
    return `@@CODEBLOCK_${idx}@@`;
  });
  let html = esc(text)
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/`([^`\n]+)`/g, '<code class="inline-code">$1</code>')
    .replace(/(https?:\/\/[^\s<>"')]+)/gi, u => `<a class="msg-link" href="${u}" target="_blank" rel="noopener noreferrer">${u}</a>`)
    .replace(/\n/g, '<br>');
  html = html.replace(/@@CODEBLOCK_(\d+)@@/g, (_, i) => {
    const b = blocks[Number(i)];
    if (!b) return '';
    return `<div class="md-code"><div class="md-code-head"><span>${esc(b.lang)}</span><button type="button" class="md-copy" data-copy-idx="${i}">Copia</button></div><pre><code>${esc(b.code)}</code></pre></div>`;
  });
  return { html, blocks };
}

function enhanceMarkdown(el) {
  if (!el || el.dataset.mdDone || el.classList.contains('interim') || el.classList.contains('user')) return;
  const p = el.querySelector('p');
  if (!p) return;
  let timer = null;
  const apply = () => {
    const raw = p.textContent || '';
    if (!/```|\*\*[^*]+\*\*|`[^`]+`/.test(raw)) return;
    el.dataset.mdDone = '1';
    const { html, blocks } = renderMarkdown(raw);
    p.innerHTML = html;
    p.querySelectorAll('.md-copy').forEach(btn => {
      btn.onclick = () => {
        const b = blocks[Number(btn.dataset.copyIdx)];
        if (!b) return;
        navigator.clipboard?.writeText(b.code).then(() => {
          btn.textContent = 'Copiato ✓';
          setTimeout(() => { btn.textContent = 'Copia'; }, 1300);
        }).catch(() => {});
      };
    });
  };
  const mo = new MutationObserver(() => {
    clearTimeout(timer);
    timer = setTimeout(() => { apply(); mo.disconnect(); }, 950);
  });
  mo.observe(p, { childList: true, characterData: true, subtree: true });
  timer = setTimeout(() => { apply(); mo.disconnect(); }, 950);
}

// --- #5 Indicatore Contesto/Token live sopra la console ---
function updateContextMeter() {
  const meter = $('#ctx-meter');
  const log = $('#log');
  if (!meter || !log) return;
  const chars = (log.textContent || '').length;
  const estTokens = Math.round(chars / 4);
  const pct = Math.min(100, Math.round((estTokens / 12000) * 100));
  meter.textContent = `Contesto ~${estTokens} tok (${pct}%)`;
  meter.style.color = pct > 75 ? 'var(--warn)' : '';
}

// --- #9 Drag-and-Drop file direttamente sul Nucleo 3D ---
function wireDropOnNucleus() {
  const dropOv = $('#drop-orb');
  if (!dropOv) return;
  let depth = 0;
  window.addEventListener('dragenter', e => {
    if (!e.dataTransfer?.types?.includes('Files')) return;
    depth++;
    dropOv.hidden = false;
  });
  window.addEventListener('dragleave', () => {
    depth = Math.max(0, depth - 1);
    if (depth === 0) dropOv.hidden = true;
  });
  window.addEventListener('dragover', e => {
    if (e.dataTransfer?.types?.includes('Files')) e.preventDefault();
  });
  window.addEventListener('drop', async e => {
    e.preventDefault();
    depth = 0;
    dropOv.hidden = true;
    const file = e.dataTransfer?.files?.[0];
    if (!file) return;
    window.ultronOrb?.triggerShockwave?.('#7fe3ee');
    const isText = /^text\/|json|javascript|xml|csv|markdown/i.test(file.type) || /\.(txt|md|js|ts|py|json|csv|html|css|log|sql|yml|yaml)$/i.test(file.name);
    if (isText && file.size < 180000) {
      const content = await file.text();
      const inp = $('#input');
      const form = $('#form');
      if (inp && form) {
        inp.value = `Analizza questo file ("${file.name}") e dimmi i punti chiave o eventuali problemi:\n\`\`\`\n${content.slice(0, 6000)}\n\`\`\``;
        form.dispatchEvent(new Event('submit', { cancelable: true, bubbles: true }));
      }
      return;
    }
    // File binario/PDF/immagine: carica via /api/upload e chiedi analisi
    try {
      const r = await fetch(`/api/upload?name=${encodeURIComponent(file.name)}`, {
        method: 'POST',
        headers: { 'content-type': file.type || 'application/octet-stream' },
        body: file,
      });
      const j = await r.json().catch(() => ({}));
      if (j.ok || j.path) {
        const inp = $('#input');
        const form = $('#form');
        if (inp && form) {
          inp.value = `Ho appena caricato il file "${file.name}" (${j.path || 'workspace'}). Analizzalo e dimmi cosa contiene.`;
          form.dispatchEvent(new Event('submit', { cancelable: true, bubbles: true }));
        }
      } else {
        window.ultronRich?.showActionToast?.(`Caricamento "${file.name}": ${j.error || 'usa file testo/immagine'}`);
      }
    } catch {
      window.ultronRich?.showActionToast?.(`Impossibile leggere "${file.name}".`);
    }
  });
}

// --- #3 Screensaver / Orologio Ambient ---
let ssTimer = 0;
function setScreensaver(on) {
  const el = $('#screensaver');
  if (!el) return;
  el.hidden = !on;
  document.body.classList.toggle('ambient-mode', !!on);
  clearInterval(ssTimer);
  if (on) {
    const tickClock = () => {
      const d = new Date();
      const t = $('#ss-time');
      const dt = $('#ss-date');
      if (t) t.textContent = d.toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
      if (dt) dt.textContent = d.toLocaleDateString('it-IT', { weekday: 'long', day: 'numeric', month: 'long' });
    };
    tickClock();
    ssTimer = setInterval(tickClock, 1000);
  }
}

// --- #10 Modalità Presentazione / Privacy Cinema ---
function toggleCinemaPrivacy() {
  const on = !document.body.classList.contains('cinema-privacy');
  document.body.classList.toggle('cinema-privacy', on);
  const btn = $('#cinema-btn');
  if (btn) {
    btn.classList.toggle('on', on);
    btn.setAttribute('aria-pressed', on ? 'true' : 'false');
  }
  window.ultronRich?.showActionToast?.(on ? 'Modalità Privacy attiva: dati personali, email e memoria nascosti per screen sharing.' : 'Modalità Privacy disattivata.');
}

// --- #58 Pomodoro / Deep Work Guard ---
let pomoSec = 0;
let pomoIv = 0;
function togglePomodoro(mins = 25) {
  const pill = $('#pomo-pill');
  if (pomoIv) {
    clearInterval(pomoIv);
    pomoIv = 0;
    pomoSec = 0;
    document.body.classList.remove('pomo-active');
    if (pill) pill.textContent = '🍅 Focus 25m';
    window.ultronRich?.showActionToast?.('Sessione Pomodoro interrotta.');
    return;
  }
  pomoSec = mins * 60;
  document.body.classList.add('pomo-active');
  window.ultronOrb?.setMood?.('focus');
  const paint = () => {
    const mm = String(Math.floor(pomoSec / 60)).padStart(2, '0');
    const ss = String(pomoSec % 60).padStart(2, '0');
    if (pill) pill.textContent = `🍅 ${mm}:${ss}`;
  };
  paint();
  pomoIv = setInterval(() => {
    pomoSec--;
    paint();
    if (pomoSec <= 0) {
      clearInterval(pomoIv);
      pomoIv = 0;
      document.body.classList.remove('pomo-active');
      if (pill) pill.textContent = '🍅 Focus 25m';
      window.ultronOrb?.triggerShockwave?.('#2ee57d');
      window.ultronRich?.showActionToast?.('Sessione Focus completata! Fai una pausa di 5 minuti.');
    }
  }, 1000);
}

// --- #7 Tour guidato interattivo in 5 step ---
const TOUR_STEPS = [
  { title: '1/5 · Il Grande Sole & i 5 Pianeti', text: 'Al centro splende il Nucleo solare (bianco-oro a riposo, rosso fuoco quando elabora). Trascinalo per ruotarlo, cliccalo al centro per parlare o trascinaci sopra un file!' },
  { title: '2/5 · Stanze 3D & Standup', text: 'Fai doppio clic su uno dei 5 pianeti (Ricerche, Finanza, Creatività, YouTube, Memoria) per entrare nell\'anfiteatro 3D con persone realistiche, Standup 3D parlato e camminata WASD.' },
  { title: '3/5 · Plan Mode & Screen Co-Pilot', text: 'Usa "Piano" in alto per far preparare una checklist prima di eseguire comandi complessi, oppure "Co-Pilot" per far leggere subito il tuo schermo a ULTRON.' },
  { title: '4/5 · Memoria, Grafo & Mini HUD', text: 'Nel pannello Memoria puoi aprire la Costellazione interattiva. Con "Mini HUD" apri un Mini-Nucleo flottante da tenere in un angolo del desktop.' },
  { title: '5/5 · Comandi rapidi & PowerHub Pro', text: 'Scrivi /riassumi, /email, /video o @dev, @finanza, @youtube in chat! Nella dock destra trovi PowerHub con CEO Boardroom, Benchmark Ollama, Calendario Diario e molto altro.' },
];

let tourIdx = 0;
function showTour(idx = 0) {
  const modal = $('#tour-modal');
  if (!modal) return;
  tourIdx = Math.max(0, Math.min(TOUR_STEPS.length - 1, idx));
  const s = TOUR_STEPS[tourIdx];
  modal.hidden = false;
  $('#tour-title').textContent = s.title;
  $('#tour-text').textContent = s.text;
  $('#tour-prev').disabled = tourIdx === 0;
  $('#tour-next').textContent = tourIdx === TOUR_STEPS.length - 1 ? 'Inizia!' : 'Avanti →';
}

function wire() {
  // #1 Mood buttons nel pannello Palette
  $('#orb-moods')?.addEventListener('click', ev => {
    const b = ev.target.closest('button[data-mood]');
    if (!b) return;
    window.ultronOrb?.setMood?.(b.dataset.mood);
    document.querySelectorAll('#orb-moods button').forEach(x => x.classList.toggle('on', x === b));
  });

  // #2 Shockwave automatica quando una nuova azione viene completata
  const acts = $('#actions');
  if (acts) {
    new MutationObserver(muts => {
      for (const m of muts) {
        if (m.type === 'attributes' && m.target.classList?.contains('done')) {
          window.ultronOrb?.triggerShockwave?.('#5ef2ff');
        }
      }
    }).observe(acts, { subtree: true, attributes: true, attributeFilter: ['class'] });
  }

  // #8 Markdown + #5 Contesto live sulla chat
  const log = $('#log');
  if (log) {
    for (const c of log.children) enhanceMarkdown(c);
    new MutationObserver(muts => {
      updateContextMeter();
      for (const m of muts) {
        for (const n of m.addedNodes) {
          if (n.nodeType === 1 && n.classList.contains('line')) enhanceMarkdown(n);
        }
      }
    }).observe(log, { childList: true });
    updateContextMeter();
  }

  // #35 Prompt Library (/comando) & #40 Menzioni @specialista
  const form = $('#form');
  if (form) {
    form.addEventListener('submit', () => {
      const inp = $('#input');
      if (!inp) return;
      const raw = inp.value.trim();
      const slash = raw.match(/^\/([a-z0-9_-]+)(?:\s+([\s\S]*))?$/i);
      if (slash) {
        const prompts = loadPrompts();
        const key = slash[1].toLowerCase();
        if (prompts[key]) inp.value = prompts[key] + (slash[2] || '');
      }
      const at = inp.value.match(/^@(dev|finanza|youtube|ricerche|creativita)\s+([\s\S]+)$/i);
      if (at) {
        const sp = SPECIALISTS[at[1].toLowerCase()];
        if (sp) inp.value = sp + at[2];
      }
    }, true);
  }

  // #5 Comprimi conversazione
  $('#ctx-compact')?.addEventListener('click', () => {
    const inp = $('#input');
    const formEl = $('#form');
    if (inp && formEl) {
      window.__ultronBypassPlan = true;
      inp.value = 'Riassumi in 4 punti essenziali tutto ciò di cui abbiamo parlato finora in questa sessione e tieni solo le decisioni chiave.';
      formEl.dispatchEvent(new Event('submit', { cancelable: true, bubbles: true }));
      window.__ultronBypassPlan = false;
    }
  });

  // #3 Screensaver Ambient
  $('#screensaver-btn')?.addEventListener('click', () => setScreensaver(true));
  $('#screensaver')?.addEventListener('pointerdown', () => setScreensaver(false));
  document.addEventListener('keydown', e => {
    if (!$('#screensaver')?.hidden) { setScreensaver(false); return; }
    if (e.altKey && e.key.toLowerCase() === 's') { e.preventDefault(); setScreensaver(true); }
  });

  // #10 Privacy Mode
  $('#cinema-btn')?.addEventListener('click', toggleCinemaPrivacy);

  // #58 Pomodoro Focus
  $('#pomo-pill')?.addEventListener('click', () => togglePomodoro(25));

  // #7 Tour
  $('#tour-btn')?.addEventListener('click', () => showTour(0));
  $('#tour-prev')?.addEventListener('click', () => showTour(tourIdx - 1));
  $('#tour-next')?.addEventListener('click', () => {
    if (tourIdx >= TOUR_STEPS.length - 1) {
      $('#tour-modal').hidden = true;
      try { localStorage.setItem('ultron.tour.done', '1'); } catch {}
    } else showTour(tourIdx + 1);
  });
  $('#tour-close')?.addEventListener('click', () => {
    $('#tour-modal').hidden = true;
    try { localStorage.setItem('ultron.tour.done', '1'); } catch {}
  });

  wireDropOnNucleus();
}

window.ultronUxPro = { setScreensaver, toggleCinemaPrivacy, togglePomodoro, showTour, updateContextMeter };
wire();
