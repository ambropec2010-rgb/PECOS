// Chat ricca (#4), Segnalibri ★ (#40) e Stili/Reazioni dinamiche del Nucleo (#1, #2).
// Tutto non invasivo: non copre mai il Nucleo e non modifica la logica di streaming di app.js.

const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// --- 1 & 2. Stili del Nucleo + reazioni dinamiche allo stato ---
const ORB_STYLE_KEY = 'ultron.orb.style';
const ORB_STYLES = ['classic', 'neural', 'holo', 'prism', 'wave'];

function applyOrbStyle(style, save = true) {
  const st = ORB_STYLES.includes(style) ? style : 'classic';
  for (const k of ORB_STYLES) document.body.classList.remove(`orb-style-${k}`);
  document.body.classList.add(`orb-style-${st}`);
  const sel = $('#orb-style');
  if (sel && sel.value !== st) sel.value = st;
  if (save) { try { localStorage.setItem(ORB_STYLE_KEY, st); } catch {} }
}

function watchOrbReactions() {
  const statusEl = $('#status-text');
  if (!statusEl) return;
  const sync = () => {
    const t = String(statusEl.textContent || '').toLowerCase();
    document.body.classList.toggle('orb-think', /pens|elabor|think|caric/.test(t));
    document.body.classList.toggle('orb-work', /esegu|lavor|azion|run/.test(t));
    document.body.classList.toggle('orb-err', /error|fallit|offline|blocc/.test(t));
  };
  new MutationObserver(sync).observe(statusEl, { childList: true, characterData: true, subtree: true });
  sync();
}

// --- 4 & 40. Chat ricca (link cliccabili, copia rapida, segnalibri ★) ---
let bookmarks = [];

async function loadBookmarks() {
  try {
    const r = await fetch('/api/bookmarks');
    if (!r.ok) return;
    const j = await r.json();
    if (j.ok && Array.isArray(j.bookmarks)) {
      bookmarks = j.bookmarks;
      renderBookmarks();
    }
  } catch {}
}

function renderBookmarks() {
  const box = $('#mem-bookmarks');
  if (!box) return;
  if (!bookmarks.length) {
    box.innerHTML = '';
    return;
  }
  box.innerHTML = `<div class="mem-sub">Segnalibri salvati ★ (${bookmarks.length})</div>` + bookmarks.slice(0, 12).map(b => `
    <div class="mem-jitem bm-row">
      <span><b>${b.who === 'user' ? 'Tu' : 'ULTRON'}:</b> ${esc(b.text.slice(0, 180))}</span>
      <button type="button" class="mx" data-bm-del="${esc(b.id)}" title="Rimuovi segnalibro">×</button>
    </div>
  `).join('');
  box.onclick = async ev => {
    const btn = ev.target.closest('button[data-bm-del]');
    if (!btn) return;
    const id = btn.dataset.bmDel;
    const r = await fetch('/api/bookmarks', {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ op: 'remove', id }),
    }).then(x => x.json()).catch(() => null);
    if (r && r.ok) { bookmarks = r.bookmarks || []; renderBookmarks(); }
  };
}

function enhanceLine(el) {
  if (!el || el.dataset.rich || el.classList.contains('interim')) return;
  const p = el.querySelector('p');
  if (!p) return;
  el.dataset.rich = '1';

  // Azioni compatte (Copia + ★ Segnalibro) visibili al passaggio del mouse.
  const tools = document.createElement('span');
  tools.className = 'msg-tools';

  const copyBtn = document.createElement('button');
  copyBtn.type = 'button';
  copyBtn.className = 'msg-act';
  copyBtn.title = 'Copia testo';
  copyBtn.textContent = '⧉';
  copyBtn.onclick = () => {
    const txt = (p.textContent || '').trim();
    if (!txt) return;
    navigator.clipboard?.writeText(txt).then(() => {
      copyBtn.textContent = '✓';
      setTimeout(() => { copyBtn.textContent = '⧉'; }, 1200);
    }).catch(() => {});
  };

  const starBtn = document.createElement('button');
  starBtn.type = 'button';
  starBtn.className = 'msg-act';
  starBtn.title = 'Salva nei segnalibri ★';
  starBtn.textContent = '☆';
  starBtn.onclick = async () => {
    const txt = (p.textContent || '').trim();
    if (!txt) return;
    const who = el.classList.contains('user') ? 'user' : 'ultron';
    const r = await fetch('/api/bookmarks', {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ op: 'add', who, text: txt }),
    }).then(x => x.json()).catch(() => null);
    if (r && r.ok) {
      starBtn.textContent = '★';
      starBtn.classList.add('on');
      bookmarks = r.bookmarks || [];
      renderBookmarks();
    }
  };

  tools.append(copyBtn, starBtn);
  el.appendChild(tools);

  // Rende cliccabili gli URL quando la riga smette di cambiare (dopo 600ms di calma dallo streaming).
  let linkTimer = null;
  const linkify = () => {
    const raw = p.textContent || '';
    if (!/https?:\/\/[^\s<>"']+/i.test(raw) || p.querySelector('a')) return;
    const safe = esc(raw).replace(/(https?:\/\/[^\s<>"')]+)/gi, url =>
      `<a class="msg-link" href="${url}" target="_blank" rel="noopener noreferrer">${url}</a>`);
    p.innerHTML = safe;
  };
  const mo = new MutationObserver(() => {
    clearTimeout(linkTimer);
    linkTimer = setTimeout(() => { linkify(); mo.disconnect(); }, 700);
  });
  mo.observe(p, { childList: true, characterData: true, subtree: true });
  linkTimer = setTimeout(() => { linkify(); mo.disconnect(); }, 700);
}

function watchChat() {
  const log = $('#log');
  if (!log) return;
  for (const child of log.children) enhanceLine(child);
  new MutationObserver(muts => {
    for (const m of muts) {
      for (const n of m.addedNodes) {
        if (n.nodeType === 1 && n.classList.contains('line')) enhanceLine(n);
      }
    }
  }).observe(log, { childList: true });
}

// #7 Toast interattivi con pulsante azione + #8 Contatore token/contesto + #17 Modalità Sussurro Notte.
function showActionToast(msg, actionLabel, onClick) {
  const t = $('#toast');
  if (!t) return;
  t.innerHTML = '';
  const span = document.createElement('span');
  span.textContent = String(msg || '');
  t.appendChild(span);
  if (actionLabel && typeof onClick === 'function') {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'toast-act';
    b.textContent = actionLabel;
    b.onclick = () => { t.classList.remove('show'); onClick(); };
    t.appendChild(b);
  }
  t.classList.add('show');
  clearTimeout(showActionToast._tm);
  showActionToast._tm = setTimeout(() => t.classList.remove('show'), 6000);
}

function wireNightWhisper() {
  const cb = $('#opt-night-whisper');
  if (!cb) return;
  const KEY = 'ultron.nightWhisper';
  const apply = () => {
    const on = cb.checked;
    try { localStorage.setItem(KEY, on ? '1' : '0'); } catch {}
    if (!on) return;
    const h = new Date().getHours();
    const isNight = h >= 22 || h < 7;
    if (isNight) {
      const vol = $('#vol');
      if (vol && Number(vol.value) > 0.35) {
        vol.value = '0.35';
        vol.dispatchEvent(new Event('input', { bubbles: true }));
      }
      const sfxCb = $('#opt-sfx');
      if (sfxCb && sfxCb.checked) sfxCb.click();
    }
  };
  cb.checked = localStorage.getItem(KEY) === '1';
  cb.onchange = apply;
  if (cb.checked) setTimeout(apply, 1500);
}

function wireOrbControls() {
  const slider = $('#orb-brightness');
  const valEl = $('#orb-brightness-val');
  const applyBr = v => {
    const num = Math.max(0.45, Math.min(1.45, Number(v) || 1.0));
    if (valEl) valEl.textContent = `${Math.round(num * 100)}%`;
    window.ultronOrb?.setBrightness?.(num);
  };
  if (slider) {
    const saved = Number(localStorage.getItem('ultron.orb.brightness'));
    const initVal = Number.isFinite(saved) && saved >= 0.45 && saved <= 1.45 ? saved : 1.0;
    slider.value = initVal.toFixed(2);
    applyBr(initVal);
    slider.addEventListener('input', () => applyBr(slider.value));
  }
  // Clic sul centro del Nucleo 3D: ferma ULTRON se sta parlando, altrimenti attiva/disattiva il microfono.
  window.addEventListener('ultron:core-click', () => {
    if (document.body.classList.contains('speaking')) {
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      showActionToast('Voce interrotta dal Nucleo.');
      return;
    }
    const micBtn = $('#mic') || $('#ptt');
    if (micBtn) micBtn.click();
    else {
      window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Space', key: ' ', bubbles: true }));
      setTimeout(() => window.dispatchEvent(new KeyboardEvent('keyup', { code: 'Space', key: ' ', bubbles: true })), 120);
    }
  });
}

function init() {
  const savedStyle = (() => { try { return localStorage.getItem(ORB_STYLE_KEY); } catch { return null; } })();
  applyOrbStyle(savedStyle || 'classic', false);
  const sel = $('#orb-style');
  if (sel) sel.onchange = () => applyOrbStyle(sel.value, true);
  wireOrbControls();
  watchOrbReactions();
  watchChat();
  loadBookmarks();
  wireNightWhisper();
}

window.ultronRich = { applyOrbStyle, loadBookmarks, showActionToast };
init();
