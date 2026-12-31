// Dichiarazioni JSON Schema dei tool principali di ULTRON per Native Function Calling
// su Google Gemini e Ollama (con fallback automatico al formato <action> per modelli che non lo supportano).

const str = (description = '') => ({ type: 'string', ...(description ? { description } : {}) });
const num = (description = '') => ({ type: 'number', ...(description ? { description } : {}) });
const bool = (description = '') => ({ type: 'boolean', ...(description ? { description } : {}) });

export const CORE_TOOL_DEFS = [
  {
    name: 'open_app',
    description: 'Apri un\'applicazione installata sul computer (es. Spotify, Visual Studio Code, Chrome).',
    parameters: { type: 'object', properties: { name: str('Nome dell\'applicazione') }, required: ['name'] },
  },
  {
    name: 'open_url',
    description: 'Apri un sito web o URL nel browser.',
    parameters: { type: 'object', properties: { url: str('URL completa'), browser: str('Browser opzionale') }, required: ['url'] },
  },
  {
    name: 'search_web',
    description: 'Cerca sul web nel browser.',
    parameters: { type: 'object', properties: { query: str('Testo da cercare') }, required: ['query'] },
  },
  {
    name: 'run_command',
    description: 'Esegui un comando shell (PowerShell su Windows, zsh su macOS).',
    parameters: { type: 'object', properties: { command: str('Comando da eseguire') }, required: ['command'] },
  },
  {
    name: 'read_screen',
    description: 'Leggi gli elementi cliccabili sullo schermo con numeri [mark] e screenshot.',
    parameters: { type: 'object', properties: { app: str('Nome app opzionale') } },
  },
  {
    name: 'see_screen',
    description: 'Guarda lo schermo con il modello di visione e rispondi a una domanda.',
    parameters: { type: 'object', properties: { question: str('Domanda su cosa c\'è sullo schermo'), app: str('App opzionale') } },
  },
  {
    name: 'click',
    description: 'Clicca su un elemento tramite numero mark dallo screenshot oppure coordinate x,y.',
    parameters: { type: 'object', properties: { mark: num('Numero mark'), x: num('X'), y: num('Y'), button: str('left o right') } },
  },
  {
    name: 'type_text',
    description: 'Scrivi testo nella finestra attiva.',
    parameters: { type: 'object', properties: { text: str('Testo da digitare'), app: str('App opzionale') }, required: ['text'] },
  },
  {
    name: 'press_keys',
    description: 'Premi una scorciatoia o tasto (es. return, ctrl+t, alt+tab).',
    parameters: { type: 'object', properties: { keys: str('Tasti da premere'), app: str('App opzionale'), times: num('Ripetizioni') }, required: ['keys'] },
  },
  {
    name: 'remember',
    description: 'Salva un fatto importante nella memoria persistente dell\'utente.',
    parameters: { type: 'object', properties: { text: str('Fatto da ricordare'), days: num('Giorni di validità opzionali') }, required: ['text'] },
  },
  {
    name: 'forget',
    description: 'Dimentica fatti dalla memoria che corrispondono alla query.',
    parameters: { type: 'object', properties: { query: str('Parola chiave o "all"') }, required: ['query'] },
  },
  {
    name: 'recall',
    description: 'Cerca nelle conversazioni passate, diario e memoria.',
    parameters: { type: 'object', properties: { query: str('Cosa cercare'), date: str('Data opzionale: today, yesterday, YYYY-MM-DD') } },
  },
  {
    name: 'world_show',
    description: 'Apri il pannello Mondo dentro ULTRON con mappa, meteo, viaggi o notizie.',
    parameters: { type: 'object', properties: { place: str('Città o luogo'), mode: str('map | weather | travel | news | info') } },
  },
  {
    name: 'set_timer',
    description: 'Imposta un timer con conto alla rovescia.',
    parameters: { type: 'object', properties: { minutes: num('Minuti'), seconds: num('Secondi'), label: str('Etichetta') } },
  },
  {
    name: 'set_reminder',
    description: 'Imposta un promemoria a un orario o fra N minuti.',
    parameters: { type: 'object', properties: { text: str('Testo promemoria'), when: str('Quando'), in_minutes: num('Fra N minuti'), daily: bool('Ogni giorno') }, required: ['text'] },
  },
  {
    name: 'team_task',
    description: 'Assegna un compito a un agente di un settore della Company (ricerche, finanza, creativita, youtube, memoria).',
    parameters: { type: 'object', properties: { sector: str('Settore'), agent: str('Chiave agente opzionale'), prompt: str('Compito') }, required: ['sector', 'prompt'] },
  },
  {
    name: 'video_create',
    description: 'Avvia la creazione gratuita di un video animato 3D nello Studio Video AI.',
    parameters: { type: 'object', properties: { prompt: str('Idea del video'), ratio: str('9:16 o 16:9'), duration: num('Durata in secondi, max 60') }, required: ['prompt'] },
  },
  {
    name: 'skill',
    description: 'Esegui una skill del catalogo ULTRON tramite il suo id.',
    parameters: { type: 'object', properties: { id: str('ID della skill'), args: { type: 'object', description: 'Argomenti della skill' } }, required: ['id'] },
  },
  {
    name: 'mcp_call',
    description: 'Chiama uno strumento su un server MCP esterno collegato.',
    parameters: { type: 'object', properties: { server: str('Nome server MCP'), name: str('Nome strumento'), arguments: { type: 'object', description: 'Parametri strumento' } }, required: ['server', 'name'] },
  },
];

export const GOOGLE_TOOL_DEFS = [
  {
    name: 'gmail_list',
    description: 'Elenca le email recenti da Gmail.',
    parameters: { type: 'object', properties: { query: str('Filtro Gmail'), max: num('Numero massimo') } },
  },
  {
    name: 'gmail_read',
    description: 'Leggi il contenuto di una email Gmail tramite id.',
    parameters: { type: 'object', properties: { id: str('ID messaggio Gmail') }, required: ['id'] },
  },
  {
    name: 'gmail_send',
    description: 'Invia una email tramite Gmail (richiede sempre conferma utente).',
    parameters: { type: 'object', properties: { to: str('Destinatario'), subject: str('Oggetto'), body: str('Corpo testo') }, required: ['to', 'subject', 'body'] },
  },
  {
    name: 'calendar_list',
    description: 'Elenca i prossimi eventi su Google Calendar.',
    parameters: { type: 'object', properties: { days: num('Giorni in avanti') } },
  },
  {
    name: 'calendar_create',
    description: 'Crea un evento su Google Calendar (richiede conferma utente).',
    parameters: { type: 'object', properties: { summary: str('Titolo'), start: str('Inizio ISO'), end: str('Fine ISO'), description: str('Dettagli') }, required: ['summary', 'start'] },
  },
];

export function selectToolDefs({ guest = false, googleConnected = false, hasMcp = false } = {}) {
  let list = [...CORE_TOOL_DEFS];
  if (googleConnected && !guest) list.push(...GOOGLE_TOOL_DEFS);
  if (guest) {
    const blocked = new Set(['run_command', 'mcp_call', 'gmail_list', 'gmail_read', 'gmail_send', 'calendar_list', 'calendar_create']);
    list = list.filter(t => !blocked.has(t.name));
  }
  if (!hasMcp) list = list.filter(t => t.name !== 'mcp_call');
  return list;
}

export function toOllamaTools(defs) {
  return (defs || []).map(d => ({
    type: 'function',
    function: {
      name: d.name,
      description: d.description,
      parameters: d.parameters || { type: 'object', properties: {} },
    },
  }));
}

export function toGeminiTools(defs) {
  if (!defs || !defs.length) return undefined;
  return [{
    functionDeclarations: defs.map(d => ({
      name: d.name,
      description: d.description,
      parameters: d.parameters || { type: 'object', properties: {} },
    })),
  }];
}

export function toolCallToActionTag(name, args) {
  if (!name) return '';
  const payload = { tool: String(name), args: (args && typeof args === 'object') ? args : {} };
  return `\n<action>${JSON.stringify(payload)}</action>`;
}
