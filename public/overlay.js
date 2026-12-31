/* Overlay skill ULTRON: ricerca, categorie, preferiti, attiva/disattiva, stato e permessi. */
const $ = s => document.querySelector(s);
let DATA = null;
let CAT = 'all';
let Q = '';
let SEL = 0;
let ROWS = [];

// Colore dell overlay, salvato in locale.
const ACCENTS = { rosso: '#ff3b3b', viola: '#7c6cff', blu: '#3d8bff', verde: '#2fbf7f', ciano: '#00d8ff', arancione: '#ff8a1f', rosa: '#ff4fd8' };
function applyAccent() {
  const k = localStorage.getItem('ultron.overlayAccent') || 'rosso';
  if (ACCENTS[k]) document.documentElement.style.setProperty('--accent', ACCENTS[k]);
  const sel = document.getElementById('accentSel');
  if (sel) { sel.value = ACCENTS[k] ? k : 'rosso'; sel.onchange = () => { localStorage.setItem('ultron.overlayAccent', sel.value); applyAccent(); }; }
}
applyAccent();

const STATUS = { funzionante: 'funzionante', parziale: 'parziale', non_fattibile: 'non fattibile', da_fare: 'da fare' };
const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

async function load() {
  try {
    const r = await fetch('/api/skills', { cache: 'no-store' });
    DATA = await r.json();
    renderChips();
    renderList();
  } catch (e) {
    $('#list').innerHTML = `<div class="empty">Server non raggiungibile: ${esc(e.message)}</div>`;
  }
}

function filtered() {
  if (!DATA) return [];
  const q = norm(Q).trim();
  const terms = q.split(/\s+/).filter(Boolean);
  return DATA.skills.filter(s => {
    if (CAT === 'favorites' && !s.favorite) return false;
    if (CAT !== 'all' && CAT !== 'favorites' && s.category !== CAT) return false;
    if (!terms.length) return true;
    const hay = norm(`${s.n} ${s.title} ${s.id} ${s.categoryLabel} ${s.perm} ${s.status}`);
    return terms.every(t => hay.includes(t));
  });
}

function renderChips() {
  const cats = [{ key: 'all', label: 'Tutte' }, { key: 'favorites', label: '★ Preferiti', star: true }, ...DATA.categories.map(c => ({ key: c.key, label: `${c.label} (${c.total})` }))];
  $('#chips').innerHTML = cats.map(c => `<button class="chip ${c.star ? 'star' : ''} ${CAT === c.key ? 'active' : ''}" data-cat="${c.key}">${esc(c.label)}</button>`).join('');
  document.querySelectorAll('[data-cat]').forEach(b => b.onclick = () => { CAT = b.dataset.cat; SEL = 0; renderChips(); renderList(); });
}

function renderList() {
  ROWS = filtered();
  const by = DATA.byStatus || {};
  $('#stats').textContent = `${ROWS.length} / ${DATA.total} skill · ${by.funzionante || 0} funzionanti · ${by.parziale || 0} parziali`;
  const en = DATA.skills.filter(s => s.enabled).length;
  $('#footStat').textContent = `${en} attive su ${DATA.total} · ${by.non_fattibile || 0} non fattibili · ${by.da_fare || 0} da fare`;
  const nn = DATA.skills.filter(s => n => false); // no-op
  const nnCount = DATA.skills.filter(s => s.note && (s.status === 'parziale' || s.status === 'non_fattibile')).length;
  const noteEl = $('#note');
  if (CAT !== 'all' && CAT !== 'favorites' && nnCount >= 0) {
    const cat = DATA.categories.find(c => c.key === CAT);
    const skills = DATA.skills.filter(s => s.category === CAT);
    const par = skills.filter(s => s.status === 'parziale' || s.status === 'non_fattibile').length;
    noteEl.textContent = `${cat ? cat.label : CAT}: ${skills.length} skill, ${skills.filter(s => s.status === 'funzionante').length} funzionanti, ${par} con limiti o non fattibili. Passa il mouse su una skill per leggere il motivo.`;
    noteEl.classList.add('show');
  } else noteEl.classList.remove('show');
  if (!ROWS.length) { $('#list').innerHTML = '<div class="empty">Nessuna skill trovata.</div>'; return; }
  if (SEL >= ROWS.length) SEL = 0;
  $('#list').innerHTML = ROWS.map((s, i) => `
    <div class="row ${i === SEL ? 'sel' : ''} ${s.enabled ? '' : 'off'}" data-i="${i}" title="${esc(s.note || '')}">
      <div class="n">#${s.n}</div>
      <div class="main">
        <div class="ttl">${esc(s.title)}</div>
        <div class="id">${esc(s.id)}${s.note ? ' · ' + esc(s.note) : ''}</div>
      </div>
      <span class="perm">${esc(s.perm)}</span>
      <span class="st ${s.status}">${STATUS[s.status] || s.status}</span>
      <button class="star ${s.favorite ? 'on' : ''}" data-fav="${esc(s.id)}" title="Preferito">${s.favorite ? '★' : '☆'}</button>
      <label class="sw" title="${s.enabled ? 'Attiva' : 'Disattivata'}"><input type="checkbox" data-en="${esc(s.id)}" ${s.enabled ? 'checked' : ''}><span></span></label>
    </div>`).join('');
  document.querySelectorAll('.row').forEach(r => {
    r.onclick = e => {
      if (e.target.closest('.sw') || e.target.closest('.star')) return;
      SEL = Number(r.dataset.i);
      renderList();
      $('#list').querySelector('.row.sel')?.scrollIntoView({ block: 'nearest' });
    };
  });
  document.querySelectorAll('[data-fav]').forEach(b => b.onclick = async e => {
    e.stopPropagation();
    const id = b.dataset.fav;
    const cur = DATA.skills.find(s => s.id === id);
    await post({ id, favorite: !(cur && cur.favorite) });
  });
  document.querySelectorAll('[data-en]').forEach(cb => cb.onchange = async e => {
    e.stopPropagation();
    await post({ id: cb.dataset.en, enabled: cb.checked });
  });
}

async function post(body) {
  try {
    const r = await fetch('/api/skills', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
    const j = await r.json();
    if (!j.ok) { alert(j.error || 'Errore'); }
  } catch (e) { alert('Errore: ' + e.message); }
  await load();
}

$('#q').oninput = e => { Q = e.target.value; SEL = 0; renderList(); };
document.addEventListener('keydown', e => {
  const inSearch = document.activeElement && document.activeElement.id === 'q';
  if (e.key === 'Escape') { window.close(); return; }
  if (e.key === '/' && !inSearch) { e.preventDefault(); $('#q').focus(); return; }
  if (e.key === 'ArrowDown') { e.preventDefault(); SEL = Math.min(SEL + 1, Math.max(ROWS.length - 1, 0)); renderList(); $('#list').querySelector('.row.sel')?.scrollIntoView({ block: 'nearest' }); }
  else if (e.key === 'ArrowUp') { e.preventDefault(); SEL = Math.max(SEL - 1, 0); renderList(); $('#list').querySelector('.row.sel')?.scrollIntoView({ block: 'nearest' }); }
  else if (e.key === ' ' && !inSearch && ROWS[SEL]) {
    e.preventDefault();
    const s = ROWS[SEL];
    (async () => { await post({ id: s.id, enabled: !s.enabled }); SEL = Math.min(SEL, ROWS.length - 1); renderList(); })();
  } else if (e.key === 'f' && !inSearch && ROWS[SEL]) {
    const s = ROWS[SEL];
    post({ id: s.id, favorite: !s.favorite });
  }
});
$('#openCompany').onclick = () => { window.location.href = '/company.html'; };
$('#openMain').onclick = () => { window.location.href = '/'; };
load();
