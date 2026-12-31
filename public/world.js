/* Pannello Mondo di ULTRON: mappa OpenStreetMap, meteo, viaggi, notizie, info. */
(() => {
  const $ = s => document.querySelector(s);
  const root = $('#world');
  if (!root) return;
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const TABS = [['map', 'Mappa'], ['weather', 'Meteo'], ['travel', 'Viaggi'], ['news', 'Notizie'], ['info', 'Info'], ['trips', 'Salvati']];
  let DATA = null, TAB = 'map';
  let TRIPS = [];
  const toast = msg => {
    const t = $('#toast'); if (!t) return;
    t.textContent = msg; t.classList.add('show');
    clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove('show'), 4000);
  };
  async function loadTrips() {
    try { const r = await fetch('/api/trips', { cache: 'no-store' }); if (r.ok) { const j = await r.json(); TRIPS = Array.isArray(j.trips) ? j.trips : []; } } catch {}
  }
  loadTrips();

  function header() {
    const p = DATA?.place;
    $('#w-place').textContent = p ? p.name : 'Mondo';
    const sub = p
      ? [p.admin1 && p.admin1 !== p.name ? p.admin1 : '', p.country, p.lat != null ? `${Number(p.lat).toFixed(2)}, ${Number(p.lon).toFixed(2)}` : ''].filter(Boolean).join(' · ')
      : 'Notizie dal mondo in tempo reale';
    $('#w-sub').textContent = sub;
    $('#w-q').value = p ? p.name : '';
  }

  function tabs() {
    const hasPlace = !!DATA?.place;
    $('#w-tabs').innerHTML = TABS.filter(([k]) => hasPlace || k === 'news' || k === 'trips').map(([k, label]) =>
      `<button class="wt ${TAB === k ? 'active' : ''}" data-wt="${k}">${label === 'Salvati' && TRIPS.length ? `Salvati (${TRIPS.length})` : label}</button>`).join('');
    root.querySelectorAll('[data-wt]').forEach(b => b.onclick = () => {
      TAB = b.dataset.wt;
      if (TAB === 'trips') loadTrips().then(() => paint());
      else paint();
    });
  }

  function link(url, text) { return `<a class="w-btn" href="${esc(url)}" target="_blank" rel="noopener">${esc(text)}</a>`; }
  function card(title, links) {
    return `<div class="w-card"><h4>${esc(title)}</h4>${links.map(([u, t]) => `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(t)}</a>`).join('')}</div>`;
  }

  // Mappa a tessere disegnata dentro ULTRON (niente iframe, niente finestre esterne).
  // Livello predefinito: immagini satellitari (Esri World Imagery). In alternativa la mappa stradale.
  const LAYERS = {
    satellite: {
      label: 'Satellite',
      attr: 'Immagini © Esri, Maxar, Earthstar Geographics',
      url: (z, x, y) => `https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/${z}/${y}/${x}`,
    },
    map: {
      label: 'Mappa',
      attr: '© OpenStreetMap',
      url: (z, x, y) => `https://tile.openstreetmap.org/${z}/${x}/${y}.png`,
    },
  };
  const MAP = { el: null, tilesEl: null, marker: null, tiles: new Map(), lat: 0, lon: 0, zoom: 12, mlat: 0, mlon: 0, layer: 'satellite', ro: null, raf: 0 };
  const TILE = 256;
  const nTiles = z => 2 ** z;
  const lonToX = (lon, z) => ((lon + 180) / 360) * nTiles(z) * TILE;
  const latToY = (lat, z) => {
    const r = (Math.max(-85.05112878, Math.min(85.05112878, lat)) * Math.PI) / 180;
    return ((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2) * nTiles(z) * TILE;
  };
  const xToLon = (x, z) => (x / (nTiles(z) * TILE)) * 360 - 180;
  const yToLat = (y, z) => {
    const n = Math.PI - (2 * Math.PI * y) / (nTiles(z) * TILE);
    return (180 / Math.PI) * Math.atan(0.5 * (Math.exp(n) - Math.exp(-n)));
  };

  function renderMap() {
    if (!MAP.el || !MAP.el.isConnected) return;
    const W = MAP.el.clientWidth || 640, H = MAP.el.clientHeight || 380;
    const z = MAP.zoom, n = nTiles(z);
    const layer = LAYERS[MAP.layer] || LAYERS.satellite;
    const cx = lonToX(MAP.lon, z), cy = latToY(MAP.lat, z);
    const left = cx - W / 2, top = cy - H / 2;
    const x0 = Math.floor(left / TILE), x1 = Math.floor((left + W - 1) / TILE);
    const y0 = Math.floor(top / TILE), y1 = Math.floor((top + H - 1) / TILE);
    const need = new Set();
    for (let tx = x0; tx <= x1; tx++) {
      for (let ty = y0; ty <= y1; ty++) {
        if (ty < 0 || ty >= n) continue;
        const wx = ((tx % n) + n) % n;
        const key = `${MAP.layer}/${z}/${wx}/${ty}`;
        need.add(key);
        let img = MAP.tiles.get(key);
        if (!img) {
          img = document.createElement('img');
          img.className = 'w-tile';
          img.alt = '';
          img.draggable = false;
          img.src = layer.url(z, wx, ty);
          MAP.tilesEl.appendChild(img);
          MAP.tiles.set(key, img);
        }
        img.style.left = `${Math.round(tx * TILE - left)}px`;
        img.style.top = `${Math.round(ty * TILE - top)}px`;
      }
    }
    for (const [k, img] of MAP.tiles) {
      if (!need.has(k)) { img.remove(); MAP.tiles.delete(k); }
    }
    if (MAP.marker) {
      const mx = lonToX(MAP.mlon, z) - left, my = latToY(MAP.mlat, z) - top;
      MAP.marker.style.left = `${mx}px`;
      MAP.marker.style.top = `${my}px`;
      MAP.marker.style.display = mx < -30 || my < -10 || mx > W + 30 || my > H + 50 ? 'none' : 'block';
    }
  }
  function queueMap() {
    if (MAP.raf) return;
    MAP.raf = requestAnimationFrame(() => { MAP.raf = 0; renderMap(); });
  }

  function setupMap(p) {
    const el = $('#w-map');
    if (!el) return;
    try { MAP.ro?.disconnect(); } catch {}
    MAP.el = el;
    MAP.tilesEl = $('#w-map-tiles');
    MAP.marker = $('#w-map-marker');
    MAP.tiles = new Map();
    MAP.lat = p.lat; MAP.lon = p.lon; MAP.mlat = p.lat; MAP.mlon = p.lon;
    const baseZoom = p.population > 1500000 ? 11 : p.population > 120000 ? 12 : 13;
    MAP.zoom = baseZoom;
    let drag = null;
    el.addEventListener('pointerdown', ev => {
      if (ev.target.closest('.w-map-zoom') || ev.button > 0) return;
      drag = { x: ev.clientX, y: ev.clientY };
      el.classList.add('dragging');
      try { el.setPointerCapture(ev.pointerId); } catch {}
    });
    el.addEventListener('pointermove', ev => {
      if (!drag) return;
      const dx = ev.clientX - drag.x, dy = ev.clientY - drag.y;
      if (!dx && !dy) return;
      drag = { x: ev.clientX, y: ev.clientY };
      const nx = lonToX(MAP.lon, MAP.zoom) - dx, ny = latToY(MAP.lat, MAP.zoom) - dy;
      MAP.lon = Math.max(-180, Math.min(180, xToLon(nx, MAP.zoom)));
      MAP.lat = Math.max(-85, Math.min(85, yToLat(ny, MAP.zoom)));
      queueMap();
    });
    const endDrag = () => { drag = null; el.classList.remove('dragging'); };
    el.addEventListener('pointerup', endDrag);
    el.addEventListener('pointercancel', endDrag);
    el.addEventListener('wheel', ev => {
      if (ev.target.closest('.w-map-zoom')) return;
      ev.preventDefault();
      const dir = ev.deltaY < 0 ? 1 : -1;
      MAP.zoom = Math.max(3, Math.min(18, MAP.zoom + dir));
      queueMap();
    }, { passive: false });
    el.addEventListener('dblclick', ev => {
      if (ev.target.closest('.w-map-zoom')) return;
      MAP.zoom = Math.min(18, MAP.zoom + 1);
      queueMap();
    });
    el.querySelectorAll('[data-w-zoom]').forEach(b => b.addEventListener('click', ev => {
      ev.stopPropagation();
      const a = b.dataset.wZoom;
      if (a === 'in') MAP.zoom = Math.min(18, MAP.zoom + 1);
      else if (a === 'out') MAP.zoom = Math.max(3, MAP.zoom - 1);
      else { MAP.lat = MAP.mlat; MAP.lon = MAP.mlon; MAP.zoom = baseZoom; }
      queueMap();
    }));
    el.querySelectorAll('[data-w-layer]').forEach(b => b.addEventListener('click', ev => {
      ev.stopPropagation();
      const l = b.dataset.wLayer;
      if (!LAYERS[l] || l === MAP.layer) return;
      MAP.layer = l;
      for (const img of MAP.tiles.values()) img.remove();
      MAP.tiles.clear();
      el.querySelectorAll('[data-w-layer]').forEach(x => x.classList.toggle('on', x.dataset.wLayer === l));
      const attr = el.querySelector('.w-map-attr');
      if (attr) attr.textContent = LAYERS[l].attr;
      queueMap();
    }));
    if (window.ResizeObserver) {
      MAP.ro = new ResizeObserver(queueMap);
      MAP.ro.observe(el);
    }
    requestAnimationFrame(() => { renderMap(); queueMap(); });
  }

  function paint() {
    if (!DATA) return;
    header();
    tabs();
    root.querySelectorAll('.wp').forEach(p => p.classList.toggle('on', p.dataset.wp === TAB));
    const p = DATA.place;

    // Mappa
    const mapBox = $('#wp-map');
    if (!p || !DATA.map) {
      mapBox.innerHTML = `<div class="w-empty">Cerca un luogo qui sopra per vedere la mappa.<br>Puoi dire: “Mostrami Roma”.</div>`;
      MAP.el = null;
    } else {
      const cur = LAYERS[MAP.layer] || LAYERS.satellite;
      mapBox.innerHTML = `
        <div class="w-map" id="w-map" title="Trascina per spostarti, rotella o doppio clic per lo zoom">
          <div class="w-map-tiles" id="w-map-tiles"></div>
          <div class="w-map-marker" id="w-map-marker"></div>
          <div class="w-map-layer">
            ${Object.entries(LAYERS).map(([k, l]) => `<button type="button" data-w-layer="${k}" class="${k === MAP.layer ? 'on' : ''}">${l.label}</button>`).join('')}
          </div>
          <div class="w-map-zoom">
            <button data-w-zoom="in" title="Zoom avanti">+</button>
            <button data-w-zoom="out" title="Zoom indietro">−</button>
            <button data-w-zoom="center" title="Centra sul luogo">◎</button>
          </div>
          <div class="w-map-attr">${esc(cur.attr)}</div>
        </div>
        <div class="w-note">Mappa dentro ULTRON, nessuna finestra esterna: ${MAP.layer === 'satellite' ? 'immagini satellitari' : 'mappa stradale'}. Trascina per spostarti, rotella o doppio clic per lo zoom.</div>`;
      setupMap(p);
    }

    // Meteo
    const wBox = $('#wp-weather');
    if (!p) wBox.innerHTML = `<div class="w-empty">Cerca un luogo per vedere il meteo.</div>`;
    else if (!DATA.weather) wBox.innerHTML = `<div class="w-empty">Meteo non disponibile per ${esc(p.name)} adesso.</div>`;
    else {
      const c = DATA.weather.current, days = DATA.weather.daily || [];
      wBox.innerHTML = `
        <div class="w-now">
          <div class="w-temp">${esc(c.temp)}°</div>
          <div class="w-cond"><b>${esc(c.desc)}</b>
            <span>Percepiti ${esc(c.feels)}° · Vento ${esc(c.wind)} km/h · Umidità ${esc(c.humidity)}%</span>
            <span>${esc(p.label)}</span>
          </div>
        </div>
        <div class="w-days">${days.map((d, i) => {
          const day = new Date(d.date + 'T12:00:00').toLocaleDateString('it-IT', { weekday: 'short', day: 'numeric', month: 'short' });
          return `<div class="w-day"><b>${i === 0 ? 'Oggi' : esc(day)}</b><div class="wd-t">${esc(d.min)}° / ${esc(d.max)}°</div><small>${esc(d.desc)}${d.rain != null ? `<br>Pioggia ${esc(d.rain)}%` : ''}</small></div>`;
        }).join('')}</div>
        <div class="w-note">Meteo: Open-Meteo. Previsioni indicative, non garantite.</div>`;
    }

    // Viaggi
    const tBox = $('#wp-travel');
    if (!p || !DATA.map) tBox.innerHTML = `<div class="w-empty">Cerca una destinazione per voli, treni e navi.</div>`;
    else tBox.innerHTML = `
      <div class="w-cards">
        ${card('Voli', [[DATA.map.flightsFrom, `Voli da ${p.name}`], [DATA.map.flightsTo, `Voli per ${p.name}`], [DATA.map.skyscanner, 'Skyscanner (confronto voli)'], [DATA.map.airports, 'Aeroporti vicino a ' + p.name]])}
        ${card('Treni', [[DATA.map.trains, 'Trenitalia (ricerca treni)'], [DATA.map.italo, 'Italo'], [DATA.map.stations, 'Stazioni vicino a ' + p.name]])}
        ${card('Navi e traghetti', [[DATA.map.ferries, 'Direct Ferries'], [DATA.map.ports, 'Porti e traghetti vicino a ' + p.name]])}
        ${card('Alloggi', [[DATA.map.hotels, 'Hotel a ' + p.name], [DATA.map.googleMaps, 'Esplora ' + p.name + ' su Maps']])}
      </div>
      <div class="w-note">Voli, treni e navi non hanno un'API gratuita senza chiave: ULTRON apre i siti ufficiali e non inventa prezzi, orari o disponibilità. Biglietti e prenotazioni li fai tu, con conferma.</div>`;

    // Notizie
    const nBox = $('#wp-news');
    const news = DATA.news || [];
    nBox.innerHTML = news.length ? `<ul class="w-news">${news.map(n => `
      <li><a href="${esc(n.link)}" target="_blank" rel="noopener">${esc(n.title)}</a>
      <small>${[n.source, n.date ? fmtDate(n.date) : ''].filter(Boolean).map(esc).join(' · ')}</small></li>`).join('')}</ul>
      <div class="w-note">${esc(DATA.note || 'Notizie: Google News. Solo titoli e link alle fonti.')}</div>`
      : `<div class="w-empty">Nessuna notizia disponibile adesso.</div>`;

    // Info
    const iBox = $('#wp-info');
    if (!p) iBox.innerHTML = `<div class="w-empty">Cerca un luogo per leggere la scheda.</div>`;
    else {
      const info = DATA.info;
      iBox.innerHTML = `
        <div class="w-info-card">
          ${info?.thumb ? `<img src="${esc(info.thumb)}" alt="${esc(info.title || p.name)}" loading="lazy">` : ''}
          <div class="w-info-body">
            <h3>${esc(info?.title || p.name)}</h3>
            <p>${esc(info?.extract || `${p.name} si trova in ${p.label}.`)}</p>
            <div class="w-info-meta">
              ${p.country ? `<span>${esc(p.country)}</span>` : ''}
              ${p.admin1 ? `<span>${esc(p.admin1)}</span>` : ''}
              ${p.population ? `<span>${Number(p.population).toLocaleString('it-IT')} abitanti</span>` : ''}
              ${p.timezone ? `<span>${esc(p.timezone)}</span>` : ''}
              <span>${Number(p.lat).toFixed(4)}, ${Number(p.lon).toFixed(4)}</span>
            </div>
            <div class="w-actions">
              ${info?.url ? link(info.url, 'Leggi su Wikipedia') : ''}
              ${link(`https://it.wikipedia.org/w/index.php?search=${encodeURIComponent(p.name)}`, 'Cerca su Wikipedia')}
            </div>
          </div>
        </div>
        <div class="w-note">Info: Wikipedia in italiano.${p.population ? '' : ' Dati demografici non disponibili.'}</div>`;
    }

    // Salvati: itinerari con tappe, budget e prenotazioni.
    const trBox = $('#wp-trips');
    if (trBox) {
      const canSave = !!(p && DATA.map);
      const form = canSave ? `
        <div class="w-trip-form">
          <h4>Salva ${esc(p.name)} come itinerario</h4>
          <div class="w-trip-row">
            <input id="tr-title" placeholder="Titolo (es. Weekend a Roma)" value="${esc(p.name)}" maxlength="80">
            <input id="tr-budget" placeholder="Budget (es. 300 €)" maxlength="120">
          </div>
          <input id="tr-stages" placeholder="Tappe (es. Colosseo, Trastevere, Vaticano)" maxlength="400">
          <input id="tr-booking" placeholder="Prenotazioni (volo, hotel, orari)" maxlength="300">
          <textarea id="tr-note" rows="2" placeholder="Note…" maxlength="400"></textarea>
          <button type="button" class="w-trip-save" id="tr-save">Salva itinerario</button>
        </div>`
        : `<div class="w-empty">Cerca un luogo nella scheda Mappa, poi torna qui per salvarlo con tappe, budget e prenotazioni.</div>`;
      const list = TRIPS.length ? TRIPS.map(t => `
        <div class="w-trip">
          <div class="w-trip-head"><b>${esc(t.title || t.place?.name || 'Itinerario')}</b><span>${esc(t.place?.label || t.place?.name || '')}</span></div>
          ${t.stages ? `<p><em>Tappe:</em> ${esc(t.stages)}</p>` : ''}
          ${t.budget ? `<p><em>Budget:</em> ${esc(t.budget)}</p>` : ''}
          ${t.booking ? `<p><em>Prenotazioni:</em> ${esc(t.booking)}</p>` : ''}
          ${t.note ? `<p>${esc(t.note)}</p>` : ''}
          <div class="w-trip-actions">
            <button type="button" data-trip-open="${esc(t.id)}">Apri sulla mappa</button>
            <button type="button" class="del" data-trip-del="${esc(t.id)}">Elimina</button>
          </div>
        </div>`).join('')
        : `<div class="w-empty">Nessun itinerario salvato. Cerca un luogo e salvalo: tappe, budget e prenotazioni restano qui.</div>`;
      trBox.innerHTML = form + `<div class="w-trip-list">${list}</div>`;
      const saveBtn = trBox.querySelector('#tr-save');
      if (saveBtn) saveBtn.onclick = async () => {
        saveBtn.disabled = true;
        const body = {
          op: 'save', place: p,
          title: trBox.querySelector('#tr-title')?.value,
          budget: trBox.querySelector('#tr-budget')?.value,
          stages: trBox.querySelector('#tr-stages')?.value,
          booking: trBox.querySelector('#tr-booking')?.value,
          note: trBox.querySelector('#tr-note')?.value,
        };
        try {
          const r = await (await fetch('/api/trips', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })).json();
          if (!r.ok) throw new Error(r.error || 'salvataggio non riuscito');
          TRIPS = r.trips || [];
          paint(); tabs();
          toast('Itinerario salvato.');
        } catch (e) { toast('Non salvato: ' + e.message); saveBtn.disabled = false; }
      };
      trBox.querySelectorAll('[data-trip-open]').forEach(b => b.onclick = () => {
        const t = TRIPS.find(x => x.id === b.dataset.tripOpen);
        if (t?.place?.name && typeof window.ultronWorldRequest === 'function') {
          loading(true);
          window.ultronWorldRequest(t.place.name, 'map');
        }
      });
      trBox.querySelectorAll('[data-trip-del]').forEach(b => b.onclick = async () => {
        if (!confirm('Eliminare questo itinerario?')) return;
        try {
          const r = await (await fetch('/api/trips', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ op: 'delete', id: b.dataset.tripDel }) })).json();
          if (!r.ok) throw new Error(r.error || 'eliminazione non riuscita');
          TRIPS = r.trips || [];
          paint(); tabs();
          toast('Itinerario eliminato.');
        } catch (e) { toast('Non eliminato: ' + e.message); }
      });
    }
  }

  function fmtDate(d) {
    const t = new Date(d);
    return isNaN(t) ? '' : t.toLocaleDateString('it-IT', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  }

  function loading(on) { root.classList.toggle('w-loading', on); }

  function show(data) {
    DATA = data;
    loading(false);
    const m = data.mode || 'map';
    TAB = m === 'weather' || m === 'travel' || m === 'info' || m === 'news' || m === 'map' ? m : 'map';
    if (!data.place) TAB = 'news';
    root.hidden = false;
    // Apri la mappa come scheda interna di ULTRON, al posto del globo e della conversazione.
    if (window.deck?.setMode) window.deck.setMode('world', true);
    paint();
  }

  // Chiamata quando si apre la scheda Mondo: se non ci sono dati, carica la zona attuale.
  function activate() {
    root.hidden = false;
    if (DATA) { paint(); return; }
    loading(true);
    if (typeof window.ultronWorldRequest === 'function') window.ultronWorldRequest('', 'map');
  }

  $('#w-close').onclick = () => {
    if (window.deck?.setMode) window.deck.setMode('ultron');
    else root.hidden = true;
  };
  $('#w-form').onsubmit = e => {
    e.preventDefault();
    const q = $('#w-q').value.trim();
    if (!q) return;
    const mode = TAB === 'news' && !DATA?.place ? 'info' : TAB;
    if (typeof window.ultronWorldRequest === 'function') {
      loading(true);
      window.ultronWorldRequest(q, mode);
    }
  };

  window.ultronWorld = {
    show,
    activate,
    error(msg) {
      loading(false);
      const t = $('#toast');
      if (t) { t.textContent = msg; t.classList.add('show'); setTimeout(() => t.classList.remove('show'), 4000); }
      if (!DATA) window.deck?.setMode?.('ultron');
    },
    close() { if (window.deck?.setMode) window.deck.setMode('ultron'); else root.hidden = true; },
  };
})();
