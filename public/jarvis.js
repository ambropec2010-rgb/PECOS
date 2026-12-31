// Modulo JARVIS (101-130): Soundscapes WebAudio procedurali 100% locali (#126),
// Pausa Occhi 20-20-20 (#104), Protocolli Emergenza (#125), Vita Quotidiana (#121-124),
// Banca delle Idee & Simulatore (#116, #118), Code Review (#110), Dream Mode (#129) e Storia ULTRON (#130).

const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const post = (u, b) => fetch(u, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b) }).then(r => r.json());
const get = u => fetch(u).then(r => r.json());

// --- #126: Soundscapes procedurali WebAudio (zero file MP3, funziona 100% offline) ---
let scCtx = null, scGain = null, scNodes = [], scCurrent = 'off';

function stopSoundscape() {
  for (const n of scNodes) { try { n.stop?.(); n.disconnect?.(); } catch {} }
  scNodes = [];
  scCurrent = 'off';
  document.querySelectorAll('#jv-sc button').forEach(b => b.classList.toggle('on', b.dataset.sc === 'off'));
}

function startSoundscape(kind) {
  stopSoundscape();
  if (!kind || kind === 'off') return;
  try {
    scCtx = scCtx || new AudioContext();
    if (scCtx.state === 'suspended') scCtx.resume();
    scGain = scGain || scCtx.createGain();
    scGain.gain.value = Number($('#jv-sc-vol')?.value || 0.25);
    scGain.connect(scCtx.destination);

    // Buffer di rumore 4s in loop
    const sr = scCtx.sampleRate;
    const buf = scCtx.createBuffer(1, sr * 4, sr);
    const data = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < data.length; i++) {
      const w = Math.random() * 2 - 1;
      if (kind === 'brown' || kind === 'space' || kind === 'ocean') {
        last = (last + 0.02 * w) / 1.02;
        data[i] = last * 3.2;
      } else {
        data[i] = w * 0.45;
      }
    }
    const src = scCtx.createBufferSource();
    src.buffer = buf;
    src.loop = true;

    const filt = scCtx.createBiquadFilter();
    if (kind === 'rain') { filt.type = 'bandpass'; filt.frequency.value = 1600; filt.Q.value = 0.7; }
    else if (kind === 'space') { filt.type = 'lowpass'; filt.frequency.value = 180; }
    else if (kind === 'ocean') { filt.type = 'lowpass'; filt.frequency.value = 420; }
    else { filt.type = 'lowpass'; filt.frequency.value = 320; } // brown focus

    src.connect(filt);
    filt.connect(scGain);
    src.start();
    scNodes.push(src, filt);

    // Sottofondo armonico morbido per "Astronave"
    if (kind === 'space') {
      const osc = scCtx.createOscillator();
      const og = scCtx.createGain();
      osc.type = 'sine';
      osc.frequency.value = 62;
      og.gain.value = 0.14;
      osc.connect(og);
      og.connect(scGain);
      osc.start();
      scNodes.push(osc, og);
    }

    scCurrent = kind;
    document.querySelectorAll('#jv-sc button').forEach(b => b.classList.toggle('on', b.dataset.sc === kind));
  } catch {}
}

// --- #104: Pausa Occhi 20-20-20 ---
let eyeTimer = null;
function setEyeCare(on) {
  clearInterval(eyeTimer);
  eyeTimer = null;
  try { localStorage.setItem('ultron.eyecare', on ? '1' : '0'); } catch {}
  if (on) {
    eyeTimer = setInterval(() => {
      window.ultronRich?.showActionToast?.('Pausa occhi 20-20-20: guarda a 6 metri per 20 secondi e bevi un sorso d\'acqua.', 'Fatto', () => {});
    }, 20 * 60e3);
  }
}

// --- Refresh scheda JARVIS in PowerHub ---
async function refreshJarvis() {
  const [st, lf, id] = await Promise.all([
    get('/api/jarvis/story').catch(() => null),
    get('/api/jarvis/life').catch(() => null),
    get('/api/jarvis/ideas').catch(() => null),
  ]);

  const storyEl = $('#jv-story');
  if (storyEl && st?.ok) {
    storyEl.textContent = `Livello ${st.level} (${st.xp}/${st.nextLevelXp} XP) · ${st.activeDays} giorni · ~${st.estHoursSaved}h risparmiate${st.badges?.length ? ` · 🏅 ${st.badges.slice(0, 3).join(', ')}` : ''}`;
  }

  const habEl = $('#jv-habits');
  if (habEl && lf?.ok) {
    habEl.innerHTML = (lf.habits || []).map(h =>
      `<button type="button" class="chip${h.doneToday ? ' on' : ''}" data-hab-chk="${esc(h.id)}">${h.doneToday ? '✓ ' : ''}${esc(h.name)} (🔥${h.streak})</button>`,
    ).join('') || '<div class="obs-empty">Nessuna abitudine ancora</div>';
  }

  const shopEl = $('#jv-shop');
  if (shopEl && lf?.ok) {
    shopEl.innerHTML = (lf.shopping || []).slice(0, 8).map(s =>
      `<div class="obs-row" data-shop-tog="${esc(s.id)}" style="cursor:pointer;${s.done ? 'opacity:.5;text-decoration:line-through' : ''}"><span>${esc(s.item)}</span><small>${esc(s.aisle)}</small></div>`,
    ).join('') || '<div class="obs-empty">Lista spesa vuota</div>';
  }

  const ideaEl = $('#jv-ideas');
  if (ideaEl && id?.ok) {
    ideaEl.innerHTML = (id.ideas || []).slice(0, 5).map(x =>
      `<div class="obs-row"><span>${esc(x.title)}</span><small>${x.score}/10</small></div>`,
    ).join('') || '<div class="obs-empty">Nessuna idea salvata</div>';
  }
}

function wireJarvis() {
  // Soundscapes
  $('#jv-sc')?.addEventListener('click', ev => {
    const b = ev.target.closest('button[data-sc]');
    if (b) startSoundscape(b.dataset.sc);
  });
  $('#jv-sc-vol')?.addEventListener('input', e => {
    if (scGain) scGain.gain.value = Number(e.target.value);
  });

  // Eye Care 20-20-20
  const eyeCb = $('#jv-eyecare');
  if (eyeCb) {
    eyeCb.checked = localStorage.getItem('ultron.eyecare') === '1';
    if (eyeCb.checked) setEyeCare(true);
    eyeCb.onchange = () => setEyeCare(eyeCb.checked);
  }

  // Protocolli Emergenza (#125)
  $('#jv-protos')?.addEventListener('click', async ev => {
    const b = ev.target.closest('button[data-proto]');
    if (!b) return;
    const r = await post('/api/jarvis/protocol', { id: b.dataset.proto }).catch(() => ({ ok: false }));
    const out = $('#jv-out');
    if (out) out.textContent = r.ok ? `${r.name}: ${(r.actions || []).join(' · ') || 'attivato'}` : (r.error || 'Errore protocollo');
  });

  // Dream Mode (#129) + Code Review (#110)
  $('#jv-dream-btn')?.addEventListener('click', async () => {
    const out = $('#jv-out');
    if (out) out.textContent = 'Manutenzione Dream in corso…';
    const r = await post('/api/jarvis/dream', {}).catch(() => ({ ok: false }));
    if (out) out.textContent = r.ok ? `Dream OK (${r.durationMs} ms): ${(r.steps || []).join(' · ')}` : 'Errore Dream';
  });
  $('#jv-review-btn')?.addEventListener('click', async () => {
    const out = $('#jv-out');
    const r = await get('/api/jarvis/review').catch(() => ({ ok: false }));
    if (out) out.textContent = r.ok ? `Code Review: ${r.score}/100 (${r.findings.length} avvisi su ${r.addedLines} righe)` : 'Errore review';
  });

  // Abitudini & Lista spesa
  $('#jv-hab-add')?.addEventListener('click', async () => {
    const name = $('#jv-hab-in')?.value.trim();
    if (!name) return;
    await post('/api/jarvis/life', { op: 'habit_add', name });
    $('#jv-hab-in').value = '';
    refreshJarvis();
  });
  $('#jv-habits')?.addEventListener('click', async ev => {
    const b = ev.target.closest('button[data-hab-chk]');
    if (!b) return;
    await post('/api/jarvis/life', { op: 'habit_check', id: b.dataset.habChk });
    refreshJarvis();
  });
  $('#jv-shop-add')?.addEventListener('click', async () => {
    const item = $('#jv-shop-in')?.value.trim();
    if (!item) return;
    await post('/api/jarvis/life', { op: 'shop_add', item });
    $('#jv-shop-in').value = '';
    refreshJarvis();
  });
  $('#jv-shop')?.addEventListener('click', async ev => {
    const row = ev.target.closest('[data-shop-tog]');
    if (!row) return;
    await post('/api/jarvis/life', { op: 'shop_toggle', id: row.dataset.shopTog });
    refreshJarvis();
  });

  // Banca Idee & Simulatore
  $('#jv-idea-add')?.addEventListener('click', async () => {
    const title = $('#jv-idea-in')?.value.trim();
    if (!title) return;
    await post('/api/jarvis/ideas', { op: 'add', title });
    $('#jv-idea-in').value = '';
    refreshJarvis();
  });
  $('#jv-sim-btn')?.addEventListener('click', async () => {
    const title = $('#jv-idea-in')?.value.trim() || 'Il mio prossimo Short';
    const out = $('#jv-out');
    if (out) out.textContent = 'Simulo Fan, Critico e Algoritmo…';
    const r = await post('/api/jarvis/simulate', { title }).catch(() => ({ ok: false }));
    if (out) out.textContent = r.ok ? (r.feedback || []).map(f => `${f.role}: ${f.text}`).join(' | ') : 'Errore simulazione';
  });

  // Quando si clicca la tab JARVIS in PowerHub aggiorna i dati.
  $('#ph-tabs')?.addEventListener('click', ev => {
    if (ev.target.closest('button[data-ph="jarvis"]')) refreshJarvis();
  });
}

window.ultronJarvis = { refresh: refreshJarvis, startSoundscape, stopSoundscape };
wireJarvis();
