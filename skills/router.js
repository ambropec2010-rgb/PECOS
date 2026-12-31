// Scelta delle skill pertinenti alla richiesta dell'utente.
// Si caricano nel prompt solo poche skill (al massimo MAX), mai tutte.
import { SKILLS, byId } from './catalog.js';
import { statusOf, isEnabled } from './registry.js';

export const MAX = 8;

const STOP = new Set(['che', 'di', 'del', 'della', 'dei', 'delle', 'il', 'lo', 'la', 'i', 'gli', 'le', 'un', 'uno', 'una', 'per', 'con', 'su', 'in', 'da', 'a', 'e', 'o', 'mi', 'me', 'ti', 'te', 'ci', 'mio', 'mia', 'miei', 'mie', 'questo', 'questa', 'come', 'cosa', 'posso', 'vuoi', 'puoi', 'fai', 'fare', 'aiuto', 'aiutami', 'sono', 'sei', 'ho', 'hai', 'ha', 'non', 'piu', 'anche', 'questi', 'queste', 'quello', 'quella', 'devo', 'voglio', 'vorrei', 'please', 'ok', 'ciao']);

// Parole comuni che l'utente dice -> parole del catalogo.
const ALIASES = {
  pc: ['cpu'], computer: ['cpu'], memoria: ['ram'], spazio: ['disco'], hard: ['disco'], ssd: ['disco'], wifi: ['rete', 'wifi'],
  immagini: ['foto'], img: ['foto'], screenshot: ['screenshot'], musica: ['file', 'audio'], canzoni: ['musica', 'personale'], audio: ['file', 'audio'],
  excel: ['fogli', 'calcolo'], doc: ['documenti'], documento: ['documenti'], cartella: ['cartelle'], cartelle: ['cartelle'],
  mail: ['email'], posta: ['email'], gmail: ['email'], insta: ['instagram'], telegram: ['telegram'], whatsapp: ['whatsapp'], wa: ['whatsapp'], discord: ['discord'],
  steam: ['steam'], game: ['giochi'], giochi: ['giochi'], gioco: ['giochi'], password: ['chiavi', 'licenza'], backup: ['backup'],
  compiti: ['studio'], scuola: ['studio'], codice: ['programmazione'], programmare: ['programmazione'], js: ['nodejs'], sql: ['sql'],
  soldi: ['spese', 'risparmi'], bolletta: ['bollette'], salute: ['benessere'], tema: ['tema', 'grafico'], colore: ['tema', 'grafico'],
  microfono: ['voce'], sveglia: ['promemoria'], promemoria: ['promemoria'], routine: ['routine'], plugin: ['plugin'], impostazioni: ['impostazioni'],
  'youtube': ['youtube'], tiktok: ['tiktok'], social: ['instagram'], clip: ['clip', 'gioco'], montaggio: ['video'],
  mappa: ['mappa'], cartina: ['mappa'], mostrami: ['mostra'], mostrare: ['mostra'], dov: ['mappa'], dove: ['mappa'],
  meteo: ['meteo'], tempo: ['meteo'], previsioni: ['meteo'], pioggia: ['meteo'],
  voli: ['voli', 'viaggi'], volo: ['voli', 'viaggi'], aerei: ['voli', 'viaggi'], aereo: ['voli', 'viaggi'],
  treni: ['treni', 'viaggi'], treno: ['treni', 'viaggi'], navi: ['navi', 'viaggi'], nave: ['navi', 'viaggi'], traghetti: ['navi', 'viaggi'],
  notizie: ['notizie'], news: ['notizie'], mondo: ['notizie', 'notizie_mondo'], roma: ['info_luogo', 'mappa'],
};

const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const tokens = s => norm(s).split(/[^a-z0-9]+/).filter(t => t.length > 1 && !STOP.has(t));

const queryTokens = text => {
  const base = tokens(text);
  const extra = [];
  for (const t of base) for (const a of ALIASES[t] || []) extra.push(a);
  return new Set([...base, ...extra]);
};

const INDEX = SKILLS.map(s => ({
  s,
  obj: new Set(tokens(s.objectLabel)),
  verb: new Set(tokens(s.actionLabel)),
  cat: new Set([...tokens(s.categoryLabel), ...tokens(s.category)]),
}));

const intersect = (set, q) => {
  let n = 0;
  for (const t of set) if (q.has(t)) n++;
  return n;
};

/** Le skill piu' pertinenti al testo, max MAX. */
export function select(text) {
  const q = queryTokens(text);
  if (!q.size) return [];
  // Intent Mondo: mappa/meteo/viaggi/notizie in cima alla lista, se la frase li chiede.
  const t = norm(text);
  const intent = [];
  const world = id => { const s = byId.get(id); if (s && statusOf(s) === 'funzionante' && !intent.includes(s)) intent.push(s); };
  if (/\b(?:mappa|cartina|google maps|dove si trova|dov'e|mostrami|mostra)\b/.test(t) && !/\b(?:file|cartella|skill|email|documenti|finestra|schermo|codice)\b/.test(t)) world('mondo.mostra.mappa');
  if (/\b(?:meteo|che tempo|previsioni|piove|nevic|temperatura)\b/.test(t)) world('mondo.mostra.meteo');
  if (/\b(?:voli?|aerei?|treni?|traghett[oi]|navi)\b/.test(t)) {
    world('mondo.mostra.voli'); world('mondo.mostra.treni'); world('mondo.mostra.navi');
  }
  if (/\b(?:notizie|news|ultim'?ora)\b/.test(t) && /\b(?:mondo|oggi|internazional)\b/.test(t)) world('mondo.mostra.notizie_mondo');
  const ranked = [];
  for (const e of INDEX) {
    // Solo le skill che hanno davvero un handler: proporre quelle "da fare" faceva credere
    // al modello di poterle eseguire, e lui rispondeva "ci sto lavorando" senza fare niente.
    if (statusOf(e.s) !== 'funzionante' || !isEnabled(e.s.id)) continue;
    const oh = intersect(e.obj, q);
    const vh = intersect(e.verb, q);
    const ch = intersect(e.cat, q);
    if (!oh && !vh && !ch) continue;
    const score = (oh ? 3 + oh - 1 : 0) + (vh ? 2 + vh - 1 : 0) + (ch ? 2 + ch - 1 : 0);
    ranked.push({ s: e.s, score });
  }
  ranked.sort((a, b) => b.score - a.score || a.s.n - b.s.n);
  const rest = ranked.map(r => r.s).filter(s => !intent.includes(s));
  return [...intent, ...rest].slice(0, MAX);
}

/** Blocco di prompt con le sole skill scelte. Vuoto se non ce ne sono. */
export function promptFor(skills) {
  if (!skills || !skills.length) return '';
  const lines = skills.map(s => `- ${s.id} — ${s.title} [${s.perm}]${s.status === 'parziale' ? ' (parziale)' : ''}`);
  return [
    'Skill pertinenti a questa richiesta (usa solo queste; non inventare id):',
    'Per eseguire una skill scrivi: <action>{"tool": "skill", "args": {"id": "ID", "args": {...}}}</action>',
    ...lines,
  ].join('\n');
}
