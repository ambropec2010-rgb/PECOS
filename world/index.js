// Mondo: dati reali e gratuiti per mappa, meteo, notizie, info e collegamenti di viaggio.
// Fonti: Open-Meteo (geocoding + previsioni), Wikipedia (riassunto), Google News RSS.
// Voli, treni e navi non hanno un'API gratuita senza chiave: si aprono i siti ufficiali.

const UA = { 'user-agent': 'Mozilla/5.0 Ultron/1.0' };
const TIMEOUT = 12000;

async function getJson(url) {
  const r = await fetch(url, { headers: UA, signal: AbortSignal.timeout(TIMEOUT) });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return r.json();
}
async function getText(url) {
  const r = await fetch(url, { headers: UA, signal: AbortSignal.timeout(TIMEOUT) });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return r.text();
}

export const WMO = {
  0: 'cielo sereno', 1: 'prevalentemente sereno', 2: 'poco nuvoloso', 3: 'nuvoloso',
  45: 'nebbia', 48: 'nebbia con brina', 51: 'pioviggine leggera', 53: 'pioviggine', 55: 'pioviggine forte',
  56: 'pioviggine gelata', 57: 'pioviggine gelata forte', 61: 'pioggia leggera', 63: 'pioggia', 65: 'pioggia forte',
  66: 'pioggia gelata', 67: 'pioggia gelata forte', 71: 'neve leggera', 73: 'neve', 75: 'neve forte', 77: 'granelli di neve',
  80: 'rovesci leggeri', 81: 'rovesci', 82: 'rovesci forti', 85: 'rovesci di neve', 86: 'rovesci di neve forti',
  95: 'temporale', 96: 'temporale con grandine', 99: 'temporale forte con grandine',
};

export async function geocode(name) {
  const q = String(name || '').trim();
  if (!q) return null;
  try {
    const j = await getJson(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=1&language=it&format=json`);
    const r = j.results?.[0];
    if (!r) return null;
    return {
      name: r.name, country: r.country || '', countryCode: r.country_code || '',
      admin1: r.admin1 || '', lat: r.latitude, lon: r.longitude,
      population: r.population || 0, timezone: r.timezone || '',
    };
  } catch { return null; }
}

export async function currentPlace() {
  try {
    const j = await getJson('https://ipwho.is/');
    if (j.success && j.city) {
      const g = await geocode(j.city);
      if (g) return g;
      return { name: j.city, country: j.country || '', admin1: j.region || '', lat: j.latitude, lon: j.longitude, population: 0, timezone: j.timezone?.id || '' };
    }
  } catch {}
  return null;
}

function placeLabel(p) {
  return [p.name, p.admin1 && p.admin1 !== p.name ? p.admin1 : '', p.country].filter(Boolean).join(', ');
}

function deltaFor(p) {
  if (p.population > 1500000) return 0.12;
  if (p.population > 400000) return 0.09;
  if (p.population > 80000) return 0.06;
  return 0.04;
}

export async function forecast(p) {
  try {
    const j = await getJson(`https://api.open-meteo.com/v1/forecast?latitude=${p.lat}&longitude=${p.lon}` +
      '&current=temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,wind_speed_10m' +
      '&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&forecast_days=4&timezone=auto');
    const c = j.current || {};
    const d = j.daily || {};
    const daily = (d.time || []).map((date, i) => ({
      date, code: d.weather_code?.[i], desc: WMO[d.weather_code?.[i]] || 'tempo variabile',
      min: Math.round(d.temperature_2m_min?.[i]), max: Math.round(d.temperature_2m_max?.[i]),
      rain: d.precipitation_probability_max?.[i] ?? null,
    }));
    return {
      current: {
        temp: Math.round(c.temperature_2m), feels: Math.round(c.apparent_temperature),
        humidity: c.relative_humidity_2m, wind: Math.round(c.wind_speed_10m),
        code: c.weather_code, desc: WMO[c.weather_code] || 'tempo variabile', time: c.time,
      },
      daily,
    };
  } catch { return null; }
}

export function weatherLine(p, w) {
  if (!w?.current) return `Per ${p.name} il servizio meteo non è disponibile adesso.`;
  const today = w.daily?.[0];
  const c = w.current;
  return `A ${p.name} ci sono ${c.temp} gradi, percepiti ${c.feels}, ${c.desc}, vento ${c.wind} chilometri orari.` +
    (today ? ` Oggi tra ${today.min} e ${today.max} gradi${today.rain != null ? `, pioggia al ${today.rain} percento` : ''}.` : '');
}

export async function wiki(p) {
  const tries = [p.name, `${p.name} (città)`, `${p.name} ${p.country}`];
  for (const title of tries) {
    try {
      const j = await getJson(`https://it.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title.replace(/ /g, '_'))}`);
      if (j.type === 'disambiguation' || !j.extract) continue;
      return { title: j.title || title, extract: j.extract, url: j.content_urls?.desktop?.page || `https://it.wikipedia.org/wiki/${encodeURIComponent(title)}`, thumb: j.thumbnail?.source || '' };
    } catch {}
  }
  return null;
}

function decodeXml(s) {
  return String(s || '').replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'")
    .replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
}

function parseRss(xml, limit = 8) {
  const items = [];
  for (const m of String(xml || '').matchAll(/<item>([\s\S]*?)<\/item>/g)) {
    const b = m[1];
    let title = decodeXml((b.match(/<title>([\s\S]*?)<\/title>/) || [])[1]);
    const link = decodeXml((b.match(/<link>([\s\S]*?)<\/link>/) || [])[1]);
    const date = decodeXml((b.match(/<pubDate>([\s\S]*?)<\/pubDate>/) || [])[1]);
    const source = decodeXml((b.match(/<source[^>]*>([\s\S]*?)<\/source>/) || [])[1]);
    if (!title) continue;
    title = title.replace(/\s+-\s+[^-]{2,40}$/, '');
    items.push({ title, link, date, source });
    if (items.length >= limit) break;
  }
  return items;
}

export async function news(query) {
  const q = String(query || '').trim();
  const url = q
    ? `https://news.google.com/rss/search?q=${encodeURIComponent(q)}&hl=it&gl=IT&ceid=IT:it`
    : 'https://news.google.com/rss/headlines/section/topic/WORLD?hl=it&gl=IT&ceid=IT:it';
  try { return parseRss(await getText(url), 8); } catch { return []; }
}

export function linksFor(p) {
  const q = encodeURIComponent(p.name);
  return {
    googleMaps: `https://www.google.com/maps/search/${q}`,
    streetView: `https://www.google.com/maps/place/${q}/data=!4m2!3m1!1s0x0:0x0`,
    flightsFrom: `https://www.google.com/travel/flights?q=${encodeURIComponent(`voli da ${p.name}`)}`,
    flightsTo: `https://www.google.com/travel/flights?q=${encodeURIComponent(`voli per ${p.name}`)}`,
    skyscanner: `https://www.skyscanner.it/voli/`,
    trains: `https://www.trenitalia.com/it/ricerca-treni.html`,
    italo: `https://www.italotreno.it/it`,
    ferries: `https://www.directferries.it/`,
    hotels: `https://www.google.com/travel/search?q=${encodeURIComponent(`hotel a ${p.name}`)}`,
    airports: `https://www.google.com/maps/search/${encodeURIComponent(`aeroporti vicino a ${p.name}`)}`,
    stations: `https://www.google.com/maps/search/${encodeURIComponent(`stazione ferroviaria ${p.name}`)}`,
    ports: `https://www.google.com/maps/search/${encodeURIComponent(`porto traghetti ${p.name}`)}`,
  };
}

function embedFor(p) {
  const d = deltaFor(p);
  const bbox = [p.lon - d, p.lat - d / 1.8, p.lon + d, p.lat + d / 1.8].map(v => v.toFixed(5)).join('%2C');
  return `https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${p.lat.toFixed(5)}%2C${p.lon.toFixed(5)}`;
}

export const MODES = ['map', 'weather', 'travel', 'news', 'info'];

/** Tutto su un luogo (o solo notizie dal mondo se place e' vuoto). */
export async function explore(placeName, mode = 'map') {
  mode = MODES.includes(mode) ? mode : 'map';
  let p = String(placeName || '').trim() ? await geocode(placeName) : null;
  if (!String(placeName || '').trim()) {
    if (mode === 'news') return worldNews();
    p = await currentPlace();
    if (!p) return { ok: false, error: 'Dimmi quale città o luogo: per esempio "mostrami Roma".' };
  }
  if (!p) return { ok: false, error: `Non ho trovato "${placeName}". Controlla il nome del luogo.` };

  const [w, info, n] = await Promise.all([
    forecast(p),
    wiki(p),
    news(`${p.name} ${p.admin1 || ''}`.trim()),
  ]);
  const data = {
    ok: true, mode,
    place: {
      ...p, label: placeLabel(p), population: p.population || null,
      mapEmbed: embedFor(p),
    },
    map: {
      embed: embedFor(p),
      link: `https://www.openstreetmap.org/?mlat=${p.lat}&mlon=${p.lon}#map=13/${p.lat}/${p.lon}`,
      ...linksFor(p),
    },
    weather: w, weatherText: w ? weatherLine(p, w) : null,
    info, news: n,
    note: 'Mappa: immagini satellitari Esri World Imagery (o OpenStreetMap), dentro ULTRON. Meteo: Open-Meteo. Notizie: Google News. Voli, treni e navi: si aprono i siti ufficiali; disponibilità e prezzi non sono inventati.',
  };
  const label = p.name;
  if (mode === 'weather') {
    data.message = w ? weatherLine(p, w) : `Per ${label} il meteo non è disponibile adesso.`;
  } else if (mode === 'travel') {
    data.message = `Per ${label} ho preparato i collegamenti a voli, treni, navi e alloggi. Si aprono i siti ufficiali: non invento prezzi né disponibilità.`;
  } else if (mode === 'news') {
    data.message = n.length
      ? `Ultime notizie su ${label}: ${n.slice(0, 3).map(x => x.title).join('; ')}.`
      : `Non riesco a leggere le notizie su ${label} adesso.`;
  } else if (mode === 'info') {
    const first = info?.extract ? info.extract.split(/(?<=[.!?])\s/).slice(0, 2).join(' ') : '';
    data.message = first || `${label} è in ${placeLabel(p)}. Apri la scheda Info per i dettagli.`;
  } else {
    const extra = w ? ` Adesso ci sono ${w.current.temp} gradi, ${w.current.desc}.` : '';
    data.message = `Ecco ${label} sulla mappa.${extra}`;
  }
  return data;
}

export async function worldNews() {
  const n = await news('');
  return {
    ok: true, mode: 'news', place: null, map: null, weather: null, info: null, news: n,
    message: n.length
      ? `Ecco cosa sta succedendo nel mondo: ${n.slice(0, 3).map(x => x.title).join('; ')}.`
      : 'Non riesco a leggere le notizie dal mondo adesso. Riprova tra poco.',
    note: 'Notizie: Google News (edizione italiana), solo titoli e link alle fonti.',
  };
}
