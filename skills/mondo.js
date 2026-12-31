// Categoria "Mondo e mappa": mappa, meteo, viaggi (voli/treni/navi), notizie e info luogo.
// Ogni handler chiama il modulo world e manda il pannello alla finestra di ULTRON.
import * as world from '../world/index.js';

const MODE = { mappa: 'map', meteo: 'weather', voli: 'travel', treni: 'travel', navi: 'travel', notizie_mondo: 'news', info_luogo: 'info' };
const ACTIONS = ['mostra', 'cerca', 'aggiorna', 'spiega'];

async function open({ s, args, ctx, object }) {
  const a = args || {};
  const place = String(a.place || a.luogo || a.citta || a.city || a.query || a.testo || '').trim();
  const mode = a.mode && world.MODES.includes(a.mode) ? a.mode : (MODE[object] || 'map');
  const res = await world.explore(place, mode);
  if (!res.ok) return res;
  if (s && typeof s.send === 'function') s.send({ type: 'world', data: res });
  else if (ctx && typeof ctx.send === 'function') ctx.send({ type: 'world', data: res });
  return { ok: true, message: res.message, mode, place: res.place?.label || null, data: res };
}

export const handlers = {};
for (const object of Object.keys(MODE)) {
  for (const action of ACTIONS) {
    handlers[`mondo.${action}.${object}`] = ctx => open({ ...ctx, object });
  }
}
