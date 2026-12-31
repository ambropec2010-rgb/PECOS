// Catalogo dichiarativo delle skill di ULTRON.
// 40 categorie x 10 oggetti x 5 azioni = 2000 skill + 1050 della seconda metà e Mondo.
// Il numero (n) e' lo stesso del catalogo del megaprompt.
// Stato attuale: funzionante | parziale | non_fattibile | da_fare.
// "parziale" e "non_fattibile" spiegano il motivo nella nota.

const P = (status, note) => ({ status, note });
const parziale = note => P('parziale', note);
const nonFattibile = note => P('non_fattibile', note);
const daFare = () => P('da_fare', '');

// [chiave, etichetta] per azioni e oggetti.
const V = (key, label) => [key, label];

export const CATEGORIES = [
  {
    key: 'file', label: 'File',
    verbs: [V('cerca', 'Cerca'), V('organizza', 'Organizza'), V('rinomina', 'Rinomina'), V('archivia', 'Archivia'), V('riassumi', 'Riassumi')],
    objects: [V('documenti', 'documenti'), V('foto', 'foto'), V('video', 'video'), V('download', 'download'), V('pdf', 'PDF'),
      V('fogli_calcolo', 'fogli di calcolo'), V('file_audio', 'file audio'), V('progetti', 'progetti'), V('file_duplicati', 'file duplicati'), V('file_vecchi', 'file vecchi')],
    perm: { cerca: 'lettura', organizza: 'scrittura', rinomina: 'scrittura', archivia: 'scrittura', riassumi: 'lettura' },
  },
  {
    key: 'sistema', label: 'Sistema',
    verbs: [V('controlla', 'Controlla'), V('monitora', 'Monitora'), V('ottimizza', 'Ottimizza'), V('diagnostica', 'Diagnostica'), V('report', 'Crea un report su')],
    objects: [V('cpu', 'CPU'), V('gpu', 'GPU'), V('ram', 'RAM'), V('disco', 'disco'), V('temperature', 'temperature'),
      V('rete_wifi', 'rete Wi-Fi'), V('batterie_periferiche', 'batterie delle periferiche'), V('programmi_avvio', "programmi all'avvio"), V('driver', 'driver'), V('aggiornamenti_windows', 'aggiornamenti di Windows')],
    perm: { controlla: 'lettura', monitora: 'lettura', ottimizza: 'admin', diagnostica: 'lettura', report: 'lettura' },
  },
  {
    key: 'app', label: 'App e finestre',
    verbs: [V('apri', 'Apri'), V('chiudi', 'Chiudi'), V('disponi', 'Disponi'), V('salva_layout', 'Salva il layout di'), V('ripristina_layout', 'Ripristina il layout di')],
    objects: [V('browser', 'browser'), V('editor_codice', 'editor di codice'), V('programmi_chat', 'programmi di chat'), V('lettori_multimediali', 'lettori multimediali'),
      V('giochi', 'giochi'), V('app_studio', 'app per studiare'), V('app_streaming', 'app per streaming'), V('cartelle', 'cartelle'), V('app_lavoro', 'app di lavoro'), V('monitor_multipli', 'monitor multipli')],
    perm: { apri: 'azione', chiudi: 'azione', disponi: 'azione', salva_layout: 'scrittura', ripristina_layout: 'azione' },
  },
  {
    key: 'sicurezza', label: 'Sicurezza e backup',
    verbs: [V('controlla', 'Controlla'), V('proteggi', 'Proteggi'), V('backup', 'Fai il backup di'), V('verifica_ripristino', 'Verifica il ripristino di'), V('avvisa', 'Avvisa su problemi di')],
    objects: [V('documenti_personali', 'documenti personali'), V('foto_famiglia', 'foto di famiglia'), V('salvataggi_giochi', 'salvataggi dei giochi'), V('progetti_codice', 'progetti di codice'),
      V('configurazioni', 'configurazioni'), V('segnalibri', 'segnalibri'), V('chiavi_licenza', 'chiavi di licenza'), V('codici_recupero', 'codici di recupero'), V('unita_esterne', 'unità esterne'), V('cartelle_cloud', 'cartelle cloud')],
    perm: { controlla: 'lettura', proteggi: 'scrittura', backup: 'scrittura', verifica_ripristino: 'lettura', avvisa: 'lettura' },
  },
  {
    key: 'gaming', label: 'Gaming',
    verbs: [V('avvia', 'Avvia'), V('aggiorna', 'Aggiorna'), V('monitora', 'Monitora'), V('organizza', 'Organizza'), V('crea_profilo', 'Crea un profilo per')],
    objects: [V('libreria_steam', 'libreria Steam'), V('valorant', 'Valorant'), V('rocket_league', 'Rocket League'), V('warframe', 'Warframe'), V('the_division_2', 'The Division 2'),
      V('gray_zone_warfare', 'Gray Zone Warfare'), V('minecraft', 'Minecraft'), V('clip_gioco', 'clip di gioco'), V('mod', 'mod'), V('periferiche_gioco', 'periferiche da gioco')],
    perm: { avvia: 'azione', aggiorna: 'azione', monitora: 'lettura', organizza: 'scrittura', crea_profilo: 'scrittura' },
  },
  {
    key: 'instagram', label: 'Instagram',
    verbs: [V('bozze', 'Prepara bozze per'), V('pianifica', 'Pianifica'), V('analizza', 'Analizza'), V('organizza', 'Organizza'), V('idee', 'Suggerisci idee per')],
    objects: [V('post', 'post'), V('storie', 'storie'), V('reel', 'reel'), V('didascalie', 'didascalie'), V('hashtag', 'hashtag'),
      V('risposte_commenti', 'risposte ai commenti'), V('risposte_messaggi', 'risposte ai messaggi'), V('contenuti_salvati', 'contenuti salvati'), V('statistiche', 'statistiche'), V('calendario_editoriale', 'calendario editoriale')],
    perm: { bozze: 'scrittura', pianifica: 'scrittura', analizza: 'esterna', organizza: 'scrittura', idee: 'scrittura' },
  },
  {
    key: 'video_social', label: 'TikTok e YouTube',
    verbs: [V('scrivi', 'Scrivi'), V('pianifica', 'Pianifica'), V('analizza', 'Analizza'), V('migliora', 'Migliora'), V('archivia', 'Archivia')],
    objects: [V('script_video', 'script video'), V('titoli', 'titoli'), V('descrizioni', 'descrizioni'), V('idee_miniature', 'idee per miniature'), V('sottotitoli', 'sottotitoli'),
      V('short', 'short'), V('playlist', 'playlist'), V('statistiche_video', 'statistiche video'), V('risposte_commenti', 'risposte ai commenti'), V('scalette_live', 'scalette live')],
    perm: { scrivi: 'scrittura', pianifica: 'scrittura', analizza: 'esterna', migliora: 'scrittura', archivia: 'scrittura' },
  },
  {
    key: 'messaggi', label: 'Discord e messaggi',
    verbs: [V('riassumi', 'Riassumi'), V('filtra', 'Filtra'), V('cerca', 'Cerca in'), V('prepara_risposte', 'Prepara risposte per'), V('promemoria', 'Crea promemoria da')],
    objects: [V('messaggi_discord', 'messaggi Discord'), V('server_discord', 'server Discord'), V('menzioni', 'menzioni'), V('canali_annunci', 'canali annunci'), V('chat_telegram', 'chat Telegram'),
      V('chat_whatsapp', 'chat WhatsApp'), V('messaggi_diretti', 'messaggi diretti'), V('inviti', 'inviti'), V('sondaggi', 'sondaggi'), V('eventi', 'eventi')],
    perm: { riassumi: 'lettura', filtra: 'lettura', cerca: 'lettura', prepara_risposte: 'scrittura', promemoria: 'scrittura' },
  },
  {
    key: 'email', label: 'Email',
    verbs: [V('riassumi', 'Riassumi'), V('classifica', 'Classifica'), V('cerca', 'Cerca'), V('prepara_risposte', 'Prepara risposte a'), V('promemoria', 'Crea promemoria da')],
    objects: [V('email_non_lette', 'email non lette'), V('email_importanti', 'email importanti'), V('newsletter', 'newsletter'), V('ricevute', 'ricevute'), V('fatture', 'fatture'),
      V('inviti', 'inviti'), V('email_scuola', 'email di scuola'), V('email_lavoro', 'email di lavoro'), V('allegati', 'allegati'), V('conferme_spedizione', 'conferme di spedizione')],
    perm: { riassumi: 'lettura', classifica: 'lettura', cerca: 'lettura', prepara_risposte: 'scrittura', promemoria: 'scrittura' },
  },
  {
    key: 'calendario', label: 'Calendario',
    verbs: [V('crea', 'Crea'), V('modifica', 'Modifica'), V('riassumi', 'Riassumi'), V('conflitti', 'Controlla i conflitti di'), V('avvisi', 'Imposta avvisi per')],
    objects: [V('appuntamenti', 'appuntamenti'), V('compleanni', 'compleanni'), V('scadenze', 'scadenze'), V('allenamenti', 'allenamenti'), V('sessioni_studio', 'sessioni di studio'),
      V('sessioni_gioco', 'sessioni di gioco'), V('live', 'live'), V('pubblicazioni', 'pubblicazioni'), V('viaggi', 'viaggi'), V('abitudini', 'abitudini')],
    perm: { crea: 'scrittura', modifica: 'scrittura', riassumi: 'lettura', conflitti: 'lettura', avvisi: 'scrittura' },
  },
  {
    key: 'studio', label: 'Studio',
    verbs: [V('spiega', 'Spiega'), V('riassumi', 'Riassumi'), V('quiz', 'Crea un quiz su'), V('flashcard', 'Crea flashcard su'), V('piano_studio', 'Prepara un piano di studio per')],
    objects: [V('matematica', 'matematica'), V('italiano', 'italiano'), V('inglese', 'inglese'), V('storia', 'storia'), V('geografia', 'geografia'),
      V('fisica', 'fisica'), V('chimica', 'chimica'), V('biologia', 'biologia'), V('informatica', 'informatica'), V('diritto_economia', 'diritto ed economia')],
    perm: { spiega: 'lettura', riassumi: 'lettura', quiz: 'scrittura', flashcard: 'scrittura', piano_studio: 'scrittura' },
  },
  {
    key: 'programmazione', label: 'Programmazione',
    verbs: [V('scrivi', 'Scrivi'), V('controlla', 'Controlla'), V('correggi', 'Correggi'), V('documenta', 'Documenta'), V('testa', 'Testa')],
    objects: [V('script_python', 'script Python'), V('pagine_web', 'pagine web'), V('app_nodejs', 'app Node.js'), V('file_json', 'file JSON'), V('query_sql', 'query SQL'),
      V('script_powershell', 'script PowerShell'), V('api', 'API'), V('commit_git', 'commit Git'), V('espressioni_regolari', 'espressioni regolari'), V('plugin_ultron', 'plugin di Ultron')],
    perm: { scrivi: 'scrittura', controlla: 'lettura', correggi: 'scrittura', documenta: 'scrittura', testa: 'azione' },
  },
  {
    key: 'creativita', label: 'Creatività',
    verbs: [V('inventa', 'Inventa'), V('sviluppa', 'Sviluppa'), V('migliora', 'Migliora'), V('varia', 'Varia'), V('archivia', 'Salva in archivio')],
    objects: [V('loghi', 'loghi'), V('palette_colori', 'palette colori'), V('storie', 'storie'), V('personaggi', 'personaggi'), V('mappe_gioco', 'mappe di gioco'),
      V('nomi_canali', 'nomi per canali'), V('poster', 'poster'), V('presentazioni', 'presentazioni'), V('scenari_ruolo', 'scenari di ruolo'), V('idee_app', 'idee per app')],
    perm: { inventa: 'scrittura', sviluppa: 'scrittura', migliora: 'scrittura', varia: 'scrittura', archivia: 'scrittura' },
  },
  {
    key: 'media', label: 'Audio e video',
    verbs: [V('converti', 'Converti'), V('taglia', 'Taglia'), V('unisci', 'Unisci'), V('comprimi', 'Comprimi'), V('cataloga', 'Cataloga')],
    objects: [V('registrazioni_vocali', 'registrazioni vocali'), V('musica_personale', 'musica personale'), V('clip_gioco', 'clip di gioco'), V('video_girati', 'video girati'), V('screenshot', 'screenshot'),
      V('gif', 'GIF'), V('podcast', 'podcast'), V('memo', 'memo'), V('tracce_sottotitoli', 'tracce di sottotitoli'), V('registrazioni_schermo', 'registrazioni dello schermo')],
    perm: { converti: 'scrittura', taglia: 'scrittura', unisci: 'scrittura', comprimi: 'scrittura', cataloga: 'lettura' },
  },
  {
    key: 'web', label: 'Ricerca web',
    verbs: [V('cerca', 'Cerca'), V('confronta', 'Confronta'), V('riassumi', 'Riassumi'), V('monitora', 'Monitora'), V('salva', 'Salva')],
    objects: [V('notizie', 'notizie'), V('prezzi', 'prezzi'), V('recensioni', 'recensioni'), V('tutorial', 'tutorial'), V('patch_giochi', 'patch dei giochi'),
      V('uscite_film', 'uscite di film'), V('eventi_locali', 'eventi locali'), V('offerte', 'offerte'), V('documentazione', 'documentazione'), V('risultati_sportivi', 'risultati sportivi')],
    perm: { cerca: 'lettura', confronta: 'lettura', riassumi: 'lettura', monitora: 'lettura', salva: 'scrittura' },
  },
  {
    key: 'casa', label: 'Casa e spese',
    verbs: [V('registra', 'Registra'), V('organizza', 'Organizza'), V('riassumi', 'Riassumi'), V('ricorda', 'Ricorda'), V('report', 'Crea un report su')],
    objects: [V('spese', 'spese'), V('abbonamenti', 'abbonamenti'), V('liste_spesa', 'liste della spesa'), V('garanzie', 'garanzie'), V('bollette', 'bollette'),
      V('risparmi', 'risparmi'), V('regali', 'regali'), V('manutenzioni', 'manutenzioni'), V('consegne', 'consegne'), V('inventario_casa', 'inventario di casa')],
    perm: { registra: 'scrittura', organizza: 'scrittura', riassumi: 'lettura', ricorda: 'scrittura', report: 'lettura' },
  },
  {
    key: 'benessere', label: 'Benessere',
    verbs: [V('pianifica', 'Pianifica'), V('ricorda', 'Ricorda'), V('traccia', 'Traccia'), V('riassumi', 'Riassumi'), V('suggerisci', 'Suggerisci miglioramenti per')],
    objects: [V('pause_schermo', 'pause dallo schermo'), V('postura', 'postura'), V('sonno', 'sonno'), V('passeggiate', 'passeggiate'), V('stretching', 'stretching'),
      V('lettura', 'lettura'), V('tempo_pc', 'tempo al PC'), V('tempo_social', 'tempo sui social'), V('ordine_scrivania', 'ordine della scrivania'), V('riposo_occhi', 'riposo degli occhi')],
    perm: { pianifica: 'scrittura', ricorda: 'scrittura', traccia: 'scrittura', riassumi: 'lettura', suggerisci: 'scrittura' },
  },
  {
    key: 'voce_ui', label: 'Voce e interfaccia',
    verbs: [V('attiva', 'Attiva'), V('disattiva', 'Disattiva'), V('personalizza', 'Personalizza'), V('prova', 'Prova'), V('salva_preset', 'Salva un preset di')],
    objects: [V('parola_attivazione', 'parola di attivazione'), V('voce', 'voce'), V('lingua_italiana', 'lingua italiana'), V('sottotitoli_schermo', 'sottotitoli a schermo'), V('tema_grafico', 'tema grafico'),
      V('notifiche', 'notifiche'), V('scorciatoie', 'scorciatoie'), V('dettatura', 'dettatura'), V('modalita_silenziosa', 'modalità silenziosa'), V('pannello_principale', 'pannello principale')],
    perm: { attiva: 'scrittura', disattiva: 'scrittura', personalizza: 'scrittura', prova: 'azione', salva_preset: 'scrittura' },
  },
  {
    key: 'automazioni', label: 'Automazioni',
    verbs: [V('crea', 'Crea'), V('avvia', 'Avvia'), V('pausa', 'Metti in pausa'), V('modifica', 'Modifica'), V('registro', 'Controlla il registro di')],
    objects: [V('routine_mattino', 'routine del mattino'), V('routine_studio', 'routine di studio'), V('routine_gioco', 'routine di gioco'), V('routine_streaming', 'routine di streaming'), V('routine_serale', 'routine serale'),
      V('flussi_backup', 'flussi di backup'), V('flussi_download', 'flussi per i download'), V('promemoria_ricorrenti', 'promemoria ricorrenti'), V('macro_tastiera', 'macro da tastiera'), V('attivita_pianificate', 'attività pianificate')],
    perm: { crea: 'scrittura', avvia: 'azione', pausa: 'azione', modifica: 'scrittura', registro: 'lettura' },
  },
  {
    key: 'gestione', label: 'Gestione Ultron',
    verbs: [V('mostra', 'Mostra'), V('configura', 'Configura'), V('testa', 'Testa'), V('esporta', 'Esporta'), V('ripristina', 'Ripristina')],
    objects: [V('elenco_skill', 'elenco skill'), V('memoria', 'memoria'), V('permessi', 'permessi'), V('registro_azioni', 'registro azioni'), V('modelli_ollama', 'modelli Ollama'),
      V('plugin', 'plugin'), V('impostazioni', 'impostazioni'), V('profili_utente', 'profili utente'), V('cronologia', 'cronologia'), V('conferme_sicurezza', 'conferme di sicurezza')],
    perm: { mostra: 'lettura', configura: 'scrittura', testa: 'azione', esporta: 'lettura', ripristina: 'scrittura' },
  },
  // --- Catalogo 1001-2000 (seconda meta del megaprompt) ---
  {
    key: 'finanze', label: 'Finanze personali',
    verbs: [V('registra', 'Registra'), V('classifica', 'Classifica'), V('analizza', 'Analizza'), V('report', 'Crea un report su'), V('avvisa', 'Avvisa su')],
    objects: [V('entrate', 'entrate'), V('uscite', 'uscite'), V('budget_mensile', 'budget mensile'), V('obiettivi_risparmio', 'obiettivi di risparmio'), V('paghetta_stipendio', 'paghetta o stipendio'),
      V('contanti', 'contanti'), V('rimborsi', 'rimborsi'), V('acquisti_online', 'acquisti online'), V('spese_ricorrenti', 'spese ricorrenti'), V('acquisti_in_game', 'acquisti in-game')],
    perm: { registra: 'scrittura', classifica: 'scrittura', analizza: 'lettura', report: 'lettura', avvisa: 'lettura' },
  },
  {
    key: 'mercati', label: 'Studio dei mercati',
    verbs: [V('spiega', 'Spiega'), V('segui', 'Segui'), V('confronta', 'Confronta'), V('riassumi', 'Riassumi'), V('simulazione', 'Crea una simulazione su')],
    objects: [V('azioni', 'azioni'), V('etf', 'ETF'), V('obbligazioni', 'obbligazioni'), V('criptovalute', 'criptovalute'), V('tassi_interesse', 'tassi di interesse'),
      V('inflazione', 'inflazione'), V('cambi', 'cambi'), V('interesse_composto', 'interesse composto'), V('rischio', 'rischio'), V('portafoglio_virtuale', 'portafoglio virtuale')],
    perm: { spiega: 'lettura', segui: 'esterna', confronta: 'lettura', riassumi: 'lettura', simulazione: 'scrittura' },
  },
  {
    key: 'creator', label: 'Guadagni creator',
    verbs: [V('registra', 'Registra'), V('riassumi', 'Riassumi'), V('confronta', 'Confronta'), V('prevedi', 'Prevedi scenari per'), V('esporta', 'Esporta')],
    objects: [V('ricavi_youtube', 'ricavi YouTube'), V('ricavi_tiktok', 'ricavi TikTok'), V('sponsorizzazioni', 'sponsorizzazioni'), V('affiliazioni', 'affiliazioni'), V('donazioni', 'donazioni'),
      V('vendite_digitali', 'vendite digitali'), V('costi_produzione', 'costi di produzione'), V('costi_software', 'costi software'), V('margine', 'margine'), V('obiettivi_guadagno', 'obiettivi di guadagno')],
    perm: { registra: 'scrittura', riassumi: 'lettura', confronta: 'lettura', prevedi: 'lettura', esporta: 'lettura' },
  },
  {
    key: 'progetti', label: 'Gestione progetti',
    verbs: [V('crea', 'Crea'), V('aggiorna', 'Aggiorna'), V('priorita', 'Assegna priorità a'), V('riassumi', 'Riassumi'), V('ritardi', 'Controlla i ritardi di')],
    objects: [V('progetti', 'progetti'), V('attivita', 'attività'), V('sotto_attivita', 'sotto-attività'), V('traguardi', 'traguardi'), V('liste_controllo', 'liste di controllo'),
      V('idee', 'idee'), V('bug', 'bug'), V('richieste', 'richieste'), V('dipendenze', 'dipendenze'), V('revisioni', 'revisioni')],
    perm: { crea: 'scrittura', aggiorna: 'scrittura', priorita: 'scrittura', riassumi: 'lettura', ritardi: 'lettura' },
  },
  {
    key: 'produttivita', label: 'Produttività',
    verbs: [V('pianifica', 'Pianifica'), V('avvia', 'Avvia'), V('traccia', 'Traccia'), V('analizza', 'Analizza'), V('migliora', 'Migliora')],
    objects: [V('giornata', 'giornata'), V('settimana', 'settimana'), V('sessioni_concentrazione', 'sessioni di concentrazione'), V('pause', 'pause'), V('priorita', 'priorità'),
      V('distrazioni', 'distrazioni'), V('tempo_progetto', 'tempo per progetto'), V('revisione_serale', 'revisione serale'), V('obiettivi_mensili', 'obiettivi mensili'), V('routine_personale', 'routine personale')],
    perm: { pianifica: 'scrittura', avvia: 'azione', traccia: 'scrittura', analizza: 'lettura', migliora: 'scrittura' },
  },
  {
    key: 'clienti', label: 'Clienti e collaborazioni',
    verbs: [V('cataloga', 'Cataloga'), V('aggiorna', 'Aggiorna'), V('riassumi', 'Riassumi'), V('bozza', 'Prepara una bozza per'), V('ricorda', 'Ricorda')],
    objects: [V('contatti', 'contatti'), V('proposte', 'proposte'), V('preventivi', 'preventivi'), V('collaborazioni', 'collaborazioni'), V('sponsor', 'sponsor'),
      V('scadenze_concordate', 'scadenze concordate'), V('richieste_clienti', 'richieste dei clienti'), V('consegne_clienti', 'consegne ai clienti'), V('feedback', 'feedback'), V('follow_up', 'follow-up')],
    perm: { cataloga: 'scrittura', aggiorna: 'scrittura', riassumi: 'lettura', bozza: 'scrittura', ricorda: 'scrittura' },
  },
  {
    key: 'marketing', label: 'Marketing',
    verbs: [V('ricerca', 'Ricerca'), V('pianifica', 'Pianifica'), V('bozza', 'Scrivi una bozza di'), V('analizza', 'Analizza'), V('migliora', 'Migliora')],
    objects: [V('campagne', 'campagne'), V('pubblico_riferimento', 'pubblico di riferimento'), V('identita_canale', 'identità del canale'), V('slogan', 'slogan'), V('pagine_presentazione', 'pagine di presentazione'),
      V('newsletter_canale', 'newsletter del canale'), V('collaborazioni_proposte', 'collaborazioni proposte'), V('seo', 'SEO'), V('calendario_promozioni', 'calendario promozioni'), V('test_ab', 'test A/B')],
    perm: { ricerca: 'esterna', pianifica: 'scrittura', bozza: 'scrittura', analizza: 'lettura', migliora: 'scrittura' },
  },
  {
    key: 'negozio', label: 'Negozio online',
    verbs: [V('cataloga', 'Cataloga'), V('descrivi', 'Descrivi'), V('controlla', 'Controlla'), V('riassumi', 'Riassumi'), V('prepara', 'Prepara')],
    objects: [V('prodotti', 'prodotti'), V('magazzino', 'magazzino'), V('ordini', 'ordini'), V('spedizioni', 'spedizioni'), V('resi', 'resi'),
      V('listini', 'listini'), V('recensioni_clienti', 'recensioni dei clienti'), V('domande_frequenti', 'domande frequenti'), V('promozioni', 'promozioni'), V('foto_prodotti', 'foto dei prodotti')],
    perm: { cataloga: 'scrittura', descrivi: 'scrittura', controlla: 'lettura', riassumi: 'lettura', prepara: 'scrittura' },
  },
  {
    key: 'note', label: 'Note e conoscenza',
    verbs: [V('salva', 'Salva'), V('cerca', 'Cerca'), V('collega', 'Collega'), V('riassumi', 'Riassumi'), V('ripassa', 'Ripassa')],
    objects: [V('note_rapide', 'note rapide'), V('appunti_vocali', 'appunti vocali'), V('verbali', 'verbali'), V('citazioni_salvate', 'citazioni salvate'), V('guide_personali', 'guide personali'),
      V('decisioni_prese', 'decisioni prese'), V('glossario', 'glossario'), V('ricette', 'ricette'), V('consigli_ricevuti', 'consigli ricevuti'), V('diario', 'diario')],
    perm: { salva: 'scrittura', cerca: 'lettura', collega: 'scrittura', riassumi: 'lettura', ripassa: 'lettura' },
  },
  {
    key: 'lingue', label: 'Lingue',
    verbs: [V('traduci', 'Traduci'), V('correggi', 'Correggi'), V('spiega', 'Spiega'), V('esercita', 'Fai esercitare su'), V('quiz', 'Crea un quiz su')],
    objects: [V('inglese_parlato', 'inglese parlato'), V('spagnolo', 'spagnolo'), V('francese', 'francese'), V('tedesco', 'tedesco'), V('giapponese', 'giapponese'),
      V('vocabolario', 'vocabolario'), V('grammatica', 'grammatica'), V('pronuncia', 'pronuncia'), V('conversazioni', 'conversazioni'), V('modi_dire', 'modi di dire')],
    perm: { traduci: 'lettura', correggi: 'lettura', spiega: 'lettura', esercita: 'scrittura', quiz: 'scrittura' },
  },
  {
    key: 'lettura', label: 'Lettura e documenti',
    verbs: [V('punti', 'Estrai i punti di'), V('semplifica', 'Semplifica'), V('confronta', 'Confronta'), V('traduci', 'Traduci'), V('domande', 'Crea domande su')],
    objects: [V('articoli', 'articoli'), V('libri', 'libri'), V('manuali', 'manuali'), V('contratti', 'contratti'), V('regolamenti', 'regolamenti'),
      V('termini_servizio', 'termini di servizio'), V('ricerche', 'ricerche'), V('presentazioni_ricevute', 'presentazioni ricevute'), V('tabelle', 'tabelle'), V('moduli', 'moduli')],
    perm: { punti: 'lettura', semplifica: 'lettura', confronta: 'lettura', traduci: 'lettura', domande: 'lettura' },
  },
  {
    key: 'viaggi', label: 'Viaggi',
    verbs: [V('cerca', 'Cerca'), V('confronta', 'Confronta'), V('organizza', 'Organizza'), V('riassumi', 'Riassumi'), V('checklist', 'Crea una checklist per')],
    objects: [V('destinazioni', 'destinazioni'), V('voli', 'voli'), V('treni', 'treni'), V('alloggi', 'alloggi'), V('itinerari', 'itinerari'),
      V('bagagli', 'bagagli'), V('documenti_viaggio', 'documenti di viaggio'), V('budget_viaggio', 'budget di viaggio'), V('attrazioni', 'attrazioni'), V('meteo_viaggio', 'meteo in viaggio')],
    perm: { cerca: 'lettura', confronta: 'lettura', organizza: 'scrittura', riassumi: 'lettura', checklist: 'scrittura' },
  },
  {
    key: 'cucina', label: 'Cucina',
    verbs: [V('suggerisci', 'Suggerisci'), V('pianifica', 'Pianifica'), V('adatta', 'Adatta'), V('salva', 'Salva'), V('dosi', 'Calcola le dosi per')],
    objects: [V('colazioni', 'colazioni'), V('pranzi', 'pranzi'), V('cene', 'cene'), V('dolci', 'dolci'), V('piatti_veloci', 'piatti veloci'),
      V('ricette_italiane', 'ricette italiane'), V('ricette_estere', 'ricette estere'), V('avanzi', 'avanzi'), V('menu_settimanali', 'menu settimanali'), V('piatti_ospiti', 'piatti per ospiti')],
    perm: { suggerisci: 'scrittura', pianifica: 'scrittura', adatta: 'scrittura', salva: 'scrittura', dosi: 'lettura' },
  },
  {
    key: 'sport', label: 'Sport e hobby',
    verbs: [V('pianifica', 'Pianifica'), V('registra', 'Registra'), V('analizza', 'Analizza'), V('riassumi', 'Riassumi'), V('idee', 'Suggerisci idee per')],
    objects: [V('calcio', 'calcio'), V('palestra', 'palestra'), V('bici', 'bici'), V('corsa', 'corsa'), V('fotografia', 'fotografia'),
      V('disegno', 'disegno'), V('musica_suonata', 'musica suonata'), V('modellismo', 'modellismo'), V('collezioni', 'collezioni'), V('scacchi', 'scacchi')],
    perm: { pianifica: 'scrittura', registra: 'scrittura', analizza: 'lettura', riassumi: 'lettura', idee: 'scrittura' },
  },
  {
    key: 'strategia_gioco', label: 'Strategia di gioco',
    verbs: [V('studia', 'Studia'), V('riassumi', 'Riassumi'), V('analizza', 'Analizza'), V('pianifica', 'Pianifica'), V('guida', 'Crea una guida su')],
    objects: [V('mappe_valorant', 'mappe di Valorant'), V('rotazioni_rocket_league', 'rotazioni di Rocket League'), V('build_warframe', 'build di Warframe'), V('equipaggiamento_division_2', 'equipaggiamento di The Division 2'), V('missioni_gray_zone', 'missioni di Gray Zone'),
      V('costruzioni_minecraft', 'costruzioni di Minecraft'), V('strategie_brawl_stars', 'strategie di Brawl Stars'), V('replay', 'replay'), V('obiettivi_classificati', 'obiettivi classificati'), V('allenamenti_mira', 'allenamenti di mira')],
    perm: { studia: 'lettura', riassumi: 'lettura', analizza: 'lettura', pianifica: 'scrittura', guida: 'scrittura' },
  },
  {
    key: 'privacy', label: 'Privacy',
    verbs: [V('controlla', 'Controlla'), V('spiega', 'Spiega'), V('riduci_rischi', 'Riduci i rischi di'), V('promemoria', 'Crea un promemoria per'), V('checklist', 'Prepara una checklist per')],
    objects: [V('permessi_app', 'permessi delle app'), V('accessi_account', 'accessi agli account'), V('verifica_due_passaggi', 'verifica in due passaggi'), V('impostazioni_social', 'impostazioni social'), V('dati_condivisi', 'dati condivisi'),
      V('email_sospette', 'email sospette'), V('link_sospetti', 'link sospetti'), V('dispositivi_collegati', 'dispositivi collegati'), V('cookie', 'cookie'), V('vecchi_account', 'vecchi account')],
    perm: { controlla: 'lettura', spiega: 'lettura', riduci_rischi: 'scrittura', promemoria: 'scrittura', checklist: 'scrittura' },
  },
  {
    key: 'smart_home', label: 'Smart home',
    verbs: [V('mostra', 'Mostra'), V('accendi', 'Accendi su richiesta'), V('spegni', 'Spegni su richiesta'), V('programma', 'Programma'), V('stato', 'Controlla lo stato di')],
    objects: [V('luci', 'luci'), V('prese', 'prese'), V('ventilatore', 'ventilatore'), V('tv', 'TV'), V('altoparlanti', 'altoparlanti'),
      V('striscia_led', 'striscia LED'), V('stampante', 'stampante'), V('aspirapolvere', 'aspirapolvere'), V('sensori', 'sensori'), V('scene_stanza', 'scene della stanza')],
    perm: { mostra: 'lettura', accendi: 'azione', spegni: 'azione', programma: 'scrittura', stato: 'lettura' },
  },
  {
    key: 'dati', label: 'Dati e grafici',
    verbs: [V('importa', 'Importa'), V('pulisci', 'Pulisci'), V('analizza', 'Analizza'), V('visualizza', 'Visualizza'), V('esporta', 'Esporta')],
    objects: [V('file_csv', 'file CSV'), V('statistiche_social', 'statistiche dei social'), V('dati_spesa', 'dati di spesa'), V('tempi_studio', 'tempi di studio'), V('punteggi_gioco', 'punteggi di gioco'),
      V('prestazioni_pc', 'prestazioni del PC'), V('sondaggi', 'sondaggi'), V('inventari', 'inventari'), V('registri_ultron', 'registri di Ultron'), V('obiettivi', 'obiettivi')],
    perm: { importa: 'scrittura', pulisci: 'scrittura', analizza: 'lettura', visualizza: 'lettura', esporta: 'lettura' },
  },
  {
    key: 'eventi', label: 'Eventi e community',
    verbs: [V('organizza', 'Organizza'), V('annuncia', 'Annuncia in bozza'), V('ricorda', 'Ricorda'), V('riassumi', 'Riassumi'), V('feedback', 'Raccogli feedback su')],
    objects: [V('tornei', 'tornei'), V('serate_gioco', 'serate di gioco'), V('live_community', 'live della community'), V('feste', 'feste'), V('gruppi_studio', 'gruppi di studio'),
      V('incontri', 'incontri'), V('concorsi', 'concorsi'), V('votazioni', 'votazioni'), V('sfide', 'sfide'), V('riunioni', 'riunioni')],
    perm: { organizza: 'scrittura', annuncia: 'scrittura', ricorda: 'scrittura', riassumi: 'lettura', feedback: 'lettura' },
  },
  {
    key: 'lancio', label: 'Lancio di idee',
    verbs: [V('valuta', 'Valuta'), V('ricerca', 'Ricerca'), V('pianifica', 'Pianifica'), V('testa', 'Testa'), V('documenta', 'Documenta')],
    objects: [V('nuovi_canali', 'nuovi canali'), V('app', 'app'), V('giochi', 'giochi'), V('siti_web', 'siti web'), V('prodotti_digitali', 'prodotti digitali'),
      V('merchandising', 'merchandising'), V('servizi_freelance', 'servizi freelance'), V('format_video', 'format video'), V('automazioni_nuove', 'automazioni nuove'), V('progetti_scolastici', 'progetti scolastici')],
    perm: { valuta: 'lettura', ricerca: 'esterna', pianifica: 'scrittura', testa: 'azione', documenta: 'scrittura' },
  },
  // --- Categoria extra: Mondo (mappa, meteo, viaggi, notizie reali) ---
  {
    key: 'mondo', label: 'Mondo e mappa',
    verbs: [V('mostra', 'Mostra'), V('cerca', 'Cerca'), V('collega', 'Collega'), V('aggiorna', 'Aggiorna'), V('spiega', 'Spiega')],
    objects: [V('mappa', 'mappa'), V('meteo', 'meteo'), V('voli', 'voli'), V('treni', 'treni'), V('navi', 'navi'),
      V('notizie_mondo', 'notizie dal mondo'), V('info_luogo', 'info su un luogo'), V('distanze', 'distanze'), V('fuso_orario', 'fuso orario'), V('webcam', 'webcam')],
    perm: { mostra: 'lettura', cerca: 'lettura', collega: 'lettura', aggiorna: 'lettura', spiega: 'lettura' },
  },
  // --- Catalogo 2051-3050: 20 categorie nuove x 10 oggetti x 5 azioni = 1000 skill ---
  {
    key: 'musica', label: 'Musica',
    verbs: [V('ascolta', 'Ascolta'), V('cerca', 'Cerca'), V('crea_playlist', 'Crea una playlist per'), V('riconosci', 'Riconosci'), V('organizza', 'Organizza')],
    objects: [V('brani', 'brani'), V('album', 'album'), V('playlist', 'playlist'), V('artisti', 'artisti'), V('concerti', 'concerti'),
      V('testi', 'testi delle canzoni'), V('podcast', 'podcast'), V('radio', 'radio'), V('strumenti', 'strumenti musicali'), V('basi', 'basi musicali')],
    perm: { ascolta: 'azione', cerca: 'lettura', crea_playlist: 'scrittura', riconosci: 'lettura', organizza: 'scrittura' },
  },
  {
    key: 'cinema', label: 'Film e serie TV',
    verbs: [V('cerca', 'Cerca'), V('consiglia', 'Consiglia'), V('organizza', 'Organizza'), V('riassumi', 'Riassumi'), V('ricorda', 'Ricorda')],
    objects: [V('film', 'film'), V('serie_tv', 'serie TV'), V('anime', 'anime'), V('documentari', 'documentari'), V('attori', 'attori'),
      V('piattaforme', 'piattaforme streaming'), V('uscite_cinema', 'uscite al cinema'), V('episodi', 'episodi'), V('recensioni', 'recensioni'), V('trailer', 'trailer')],
    perm: { cerca: 'lettura', consiglia: 'lettura', organizza: 'scrittura', riassumi: 'lettura', ricorda: 'scrittura' },
  },
  {
    key: 'fotografia', label: 'Fotografia',
    verbs: [V('organizza', 'Organizza'), V('modifica', 'Modifica'), V('condividi', 'Prepara per condividere'), V('cataloga', 'Cataloga'), V('riassumi', 'Riassumi')],
    objects: [V('album_famiglia', 'album di famiglia'), V('selfie', 'selfie'), V('vacanze', 'foto delle vacanze'), V('eventi', 'foto di eventi'), V('screenshot', 'screenshot'),
      V('video_personali', 'video personali'), V('ritratti', 'ritratti'), V('paesaggi', 'paesaggi'), V('backup_foto', 'backup delle foto'), V('collage', 'collage')],
    perm: { organizza: 'scrittura', modifica: 'scrittura', condividi: 'scrittura', cataloga: 'lettura', riassumi: 'lettura' },
  },
  {
    key: 'animali', label: 'Animali domestici',
    verbs: [V('pianifica', 'Pianifica'), V('ricorda', 'Ricorda'), V('cerca', 'Cerca'), V('riassumi', 'Riassumi'), V('suggerisci', 'Suggerisci per')],
    objects: [V('cane', 'cane'), V('gatto', 'gatto'), V('pesci', 'pesci'), V('uccelli', 'uccelli'), V('conigli', 'conigli'),
      V('veterinario', 'veterinario'), V('vaccini', 'vaccini'), V('cibo_animali', 'cibo per animali'), V('passeggiate', 'passeggiate'), V('cuccia', 'cuccia')],
    perm: { pianifica: 'scrittura', ricorda: 'scrittura', cerca: 'lettura', riassumi: 'lettura', suggerisci: 'scrittura' },
  },
  {
    key: 'giardinaggio', label: 'Giardinaggio e piante',
    verbs: [V('pianifica', 'Pianifica'), V('cura', 'Cura'), V('cerca', 'Cerca'), V('riassumi', 'Riassumi'), V('suggerisci', 'Suggerisci per')],
    objects: [V('piante_da_interno', 'piante da interno'), V('orto', 'orto'), V('fiori', 'fiori'), V('prato', 'prato'), V('irrigazione', 'irrigazione'),
      V('concime', 'concime'), V('potatura', 'potatura'), V('semi', 'semi'), V('vasi', 'vasi'), V('stagioni', 'stagioni')],
    perm: { pianifica: 'scrittura', cura: 'scrittura', cerca: 'lettura', riassumi: 'lettura', suggerisci: 'scrittura' },
  },
  {
    key: 'moda', label: 'Moda e guardaroba',
    verbs: [V('organizza', 'Organizza'), V('consiglia', 'Consiglia'), V('cataloga', 'Cataloga'), V('prepara', 'Prepara'), V('riassumi', 'Riassumi')],
    objects: [V('armadio', 'armadio'), V('vestiti', 'vestiti'), V('scarpe', 'scarpe'), V('accessori', 'accessori'), V('outfit', 'outfit'),
      V('taglie', 'taglie'), V('lavanderia', 'lavanderia'), V('acquisti', 'acquisti di moda'), V('colori', 'colori'), V('occasioni', 'occasioni')],
    perm: { organizza: 'scrittura', consiglia: 'scrittura', cataloga: 'lettura', prepara: 'scrittura', riassumi: 'lettura' },
  },
  {
    key: 'salute', label: 'Salute e benessere medico',
    verbs: [V('ricorda', 'Ricorda'), V('registra', 'Registra'), V('spiega', 'Spiega'), V('riassumi', 'Riassumi'), V('prepara', 'Prepara')],
    objects: [V('farmaci', 'farmaci'), V('visite', 'visite mediche'), V('pressione', 'pressione'), V('peso', 'peso'), V('sintomi', 'sintomi'),
      V('allergie', 'allergie'), V('vaccinazioni', 'vaccinazioni'), V('esami', 'esami del sangue'), V('ricette_mediche', 'ricette mediche'), V('contatti_medici', 'contatti dei medici')],
    perm: { ricorda: 'scrittura', registra: 'scrittura', spiega: 'lettura', riassumi: 'lettura', prepara: 'scrittura' },
  },
  {
    key: 'psicologia', label: 'Mente e psicologia',
    verbs: [V('spiega', 'Spiega'), V('riassumi', 'Riassumi'), V('consiglia', 'Consiglia'), V('registra', 'Registra'), V('esercita', 'Proponi esercizi su')],
    objects: [V('emozioni', 'emozioni'), V('stress', 'stress'), V('ansia', 'ansia'), V('motivazione', 'motivazione'), V('abitudini_mentali', 'abitudini mentali'),
      V('meditazione', 'meditazione'), V('respirazione', 'respirazione'), V('relazioni', 'relazioni'), V('autostima', 'autostima'), V('journaling', 'journaling')],
    perm: { spiega: 'lettura', riassumi: 'lettura', consiglia: 'scrittura', registra: 'scrittura', esercita: 'scrittura' },
  },
  {
    key: 'filosofia', label: 'Filosofia e pensiero',
    verbs: [V('spiega', 'Spiega'), V('confronta', 'Confronta'), V('riassumi', 'Riassumi'), V('cita', 'Cita'), V('studia', 'Studia')],
    objects: [V('filosofi', 'filosofi'), V('scuole', 'scuole filosofiche'), V('etica', 'etica'), V('logica', 'logica'), V('metafisica', 'metafisica'),
      V('politica_filosofia', 'filosofia politica'), V('esistenzialismo', 'esistenzialismo'), V('stoicismo', 'stoicismo'), V('testi_filosofici', 'testi filosofici'), V('domande', 'domande filosofiche')],
    perm: { spiega: 'lettura', confronta: 'lettura', riassumi: 'lettura', cita: 'lettura', studia: 'lettura' },
  },
  {
    key: 'scienza', label: 'Scienza e spazio',
    verbs: [V('spiega', 'Spiega'), V('riassumi', 'Riassumi'), V('cerca', 'Cerca'), V('confronta', 'Confronta'), V('quiz', 'Crea un quiz su')],
    objects: [V('astronomia', 'astronomia'), V('pianeti', 'pianeti'), V('stelle', 'stelle'), V('fisica', 'fisica'), V('chimica', 'chimica'),
      V('biologia', 'biologia'), V('matematica', 'matematica'), V('tecnologia', 'tecnologia'), V('esperimenti', 'esperimenti'), V('scoperte', 'scoperte scientifiche')],
    perm: { spiega: 'lettura', riassumi: 'lettura', cerca: 'lettura', confronta: 'lettura', quiz: 'scrittura' },
  },
  {
    key: 'storia', label: 'Storia e civiltà',
    verbs: [V('spiega', 'Spiega'), V('riassumi', 'Riassumi'), V('confronta', 'Confronta'), V('cerca', 'Cerca'), V('crea_timeline', 'Crea una cronologia di')],
    objects: [V('antica_roma', 'antica Roma'), V('antica_grecia', 'antica Grecia'), V('medioevo', 'Medioevo'), V('rinascimento', 'Rinascimento'), V('rivoluzioni', 'rivoluzioni'),
      V('guerre_mondiali', 'guerre mondiali'), V('imperi', 'imperi'), V('personaggi_storici', 'personaggi storici'), V('invenzioni', 'invenzioni'), V('civilta', 'civiltà antiche')],
    perm: { spiega: 'lettura', riassumi: 'lettura', confronta: 'lettura', cerca: 'lettura', crea_timeline: 'scrittura' },
  },
  {
    key: 'geografia', label: 'Geografia e luoghi',
    verbs: [V('spiega', 'Spiega'), V('cerca', 'Cerca'), V('confronta', 'Confronta'), V('riassumi', 'Riassumi'), V('quiz', 'Crea un quiz su')],
    objects: [V('continenti', 'continenti'), V('oceani', 'oceani'), V('montagne', 'montagne'), V('fiumi', 'fiumi'), V('capitali', 'capitali'),
      V('bandiere', 'bandiere'), V('climi', 'climi'), V('popolazione', 'popolazione'), V('confini', 'confini'), V('curiosita', 'curiosità geografiche')],
    perm: { spiega: 'lettura', cerca: 'lettura', confronta: 'lettura', riassumi: 'lettura', quiz: 'scrittura' },
  },
  {
    key: 'politica', label: 'Politica e istituzioni',
    verbs: [V('spiega', 'Spiega'), V('riassumi', 'Riassumi'), V('cerca', 'Cerca'), V('confronta', 'Confronta'), V('prepara', 'Prepara')],
    objects: [V('elezioni', 'elezioni'), V('parlamento', 'parlamento'), V('leggi', 'leggi'), V('costituzione', 'costituzione'), V('partiti', 'partiti'),
      V('comuni', 'comuni'), V('regioni', 'regioni'), V('unione_europea', 'Unione Europea'), V('politica_estera', 'politica estera'), V('dibattiti', 'dibattiti')],
    perm: { spiega: 'lettura', riassumi: 'lettura', cerca: 'lettura', confronta: 'lettura', prepara: 'scrittura' },
  },
  {
    key: 'economia', label: 'Economia e lavoro',
    verbs: [V('spiega', 'Spiega'), V('riassumi', 'Riassumi'), V('analizza', 'Analizza'), V('cerca', 'Cerca'), V('prepara', 'Prepara')],
    objects: [V('pil', 'PIL'), V('inflazione_economia', 'inflazione'), V('lavoro', 'lavoro'), V('contratti_lavoro', 'contratti di lavoro'), V('curriculum', 'curriculum'),
      V('colloqui', 'colloqui'), V('tasse', 'tasse'), V('mutui', 'mutui'), V('investimenti', 'investimenti'), V('mercato_lavoro', 'mercato del lavoro')],
    perm: { spiega: 'lettura', riassumi: 'lettura', analizza: 'lettura', cerca: 'lettura', prepara: 'scrittura' },
  },
  {
    key: 'banca', label: 'Banca e pagamenti',
    verbs: [V('controlla', 'Controlla'), V('registra', 'Registra'), V('ricorda', 'Ricorda'), V('calcola', 'Calcola'), V('prepara', 'Prepara')],
    objects: [V('conto_corrente', 'conto corrente'), V('bonifici', 'bonifici'), V('carte', 'carte di pagamento'), V('prelievi', 'prelievi'), V('commissioni', 'commissioni'),
      V('interessi', 'interessi'), V('scadenze_pagamenti', 'scadenze di pagamento'), V('abbonamenti_banca', 'abbonamenti bancari'), V('tasse_banca', 'tasse bancarie'), V('estratti_conto', 'estratti conto')],
    perm: { controlla: 'lettura', registra: 'scrittura', ricorda: 'scrittura', calcola: 'lettura', prepara: 'scrittura' },
  },
  {
    key: 'assicurazioni', label: 'Assicurazioni',
    verbs: [V('controlla', 'Controlla'), V('confronta', 'Confronta'), V('riassumi', 'Riassumi'), V('ricorda', 'Ricorda'), V('prepara', 'Prepara')],
    objects: [V('auto_assicurazione', 'assicurazione auto'), V('casa_assicurazione', 'assicurazione casa'), V('salute_assicurazione', 'assicurazione salute'), V('vita', 'assicurazione vita'), V('viaggio', 'assicurazione viaggio'),
      V('polizze', 'polizze'), V('massimali', 'massimali'), V('franchigie', 'franchigie'), V('sinistri', 'sinistri'), V('rinnovi', 'rinnovi')],
    perm: { controlla: 'lettura', confronta: 'lettura', riassumi: 'lettura', ricorda: 'scrittura', prepara: 'scrittura' },
  },
  {
    key: 'auto', label: 'Auto e motori',
    verbs: [V('controlla', 'Controlla'), V('pianifica', 'Pianifica'), V('ricorda', 'Ricorda'), V('cerca', 'Cerca'), V('riassumi', 'Riassumi')],
    objects: [V('manutenzione', 'manutenzione'), V('pneumatici', 'pneumatici'), V('bollo', 'bollo auto'), V('revisione', 'revisione'), V('assicurazione_auto', 'assicurazione auto'),
      V('carburante', 'carburante'), V('multe', 'multe'), V('patente', 'patente'), V('tragitti', 'tragitti'), V('ricambi', 'ricambi')],
    perm: { controlla: 'lettura', pianifica: 'scrittura', ricorda: 'scrittura', cerca: 'lettura', riassumi: 'lettura' },
  },
  {
    key: 'arredamento', label: 'Arredamento e interni',
    verbs: [V('pianifica', 'Pianifica'), V('consiglia', 'Consiglia'), V('organizza', 'Organizza'), V('calcola', 'Calcola'), V('riassumi', 'Riassumi')],
    objects: [V('soggiorno', 'soggiorno'), V('camera', 'camera da letto'), V('cucina', 'cucina'), V('bagno', 'bagno'), V('ufficio_casa', 'ufficio in casa'),
      V('colori_pareti', 'colori delle pareti'), V('mobili', 'mobili'), V('illuminazione', 'illuminazione'), V('spazio', 'spazio disponibile'), V('budget_arredo', 'budget di arredo')],
    perm: { pianifica: 'scrittura', consiglia: 'scrittura', organizza: 'scrittura', calcola: 'lettura', riassumi: 'lettura' },
  },
  {
    key: 'fai_da_te', label: 'Fai da te e riparazioni',
    verbs: [V('spiega', 'Spiega'), V('pianifica', 'Pianifica'), V('cerca', 'Cerca'), V('prepara', 'Prepara'), V('riassumi', 'Riassumi')],
    objects: [V('riparazioni_casa', 'riparazioni di casa'), V('imbiancatura', 'imbiancatura'), V('idraulica', 'idraulica'), V('elettricita', 'elettricità'), V('montaggio_mobili', 'montaggio mobili'),
      V('utensili', 'utensili'), V('materiali', 'materiali'), V('sicurezza_casa', 'sicurezza in casa'), V('manutenzione_casa', 'manutenzione della casa'), V('riciclo', 'riciclo')],
    perm: { spiega: 'lettura', pianifica: 'scrittura', cerca: 'lettura', prepara: 'scrittura', riassumi: 'lettura' },
  },
  {
    key: 'comunita', label: 'Comunità e volontariato',
    verbs: [V('organizza', 'Organizza'), V('cerca', 'Cerca'), V('ricorda', 'Ricorda'), V('annuncia', 'Annuncia in bozza'), V('riassumi', 'Riassumi')],
    objects: [V('eventi_comunita', 'eventi della comunità'), V('volontariato', 'volontariato'), V('donazioni', 'donazioni'), V('gruppi_locali', 'gruppi locali'), V('raccolte_fondi', 'raccolte fondi'),
      V('assistenza', 'assistenza'), V('ambiente', 'ambiente'), V('quartiere', 'quartiere'), V('associazioni', 'associazioni'), V('iniziative', 'iniziative')],
    perm: { organizza: 'scrittura', cerca: 'lettura', ricorda: 'scrittura', annuncia: 'scrittura', riassumi: 'lettura' },
  },
];

// Stato e motivo per ogni skill: dove la richiesta non e' realizzabile appieno con API
// ufficiali gratuite, o richiede setup/limiti, lo diciamo qui invece di fingere.
function classify(cat, act, obj) {
  switch (cat) {
    case 'file':
      if (act === 'riassumi') {
        if (obj === 'video' || obj === 'file_audio') return parziale('trascrizione con Whisper se installato; senza Whisper solo elenco e metadati');
        if (obj === 'pdf') return parziale('elenco e metadati; il testo dei PDF non viene estratto');
        if (obj === 'fogli_calcolo') return parziale('elenco e metadati; Excel/ODS non vengono letti (CSV sì per il testo)');
        if (obj === 'documenti') return parziale('elenco, metadati ed estratti di testo; DOCX/ODT non vengono letti');
        if (obj === 'foto') return parziale('elenco e metadati; il contenuto delle immagini non viene analizzato');
      }
      return daFare();
    case 'sistema':
      if (act === 'ottimizza') {
        if (obj === 'temperature' || obj === 'driver') return nonFattibile('Windows non offre API ufficiali per ventole, undervolt o aggiornamento driver');
        if (obj === 'aggiornamenti_windows') return parziale('installa solo con conferma e diritti admin');
        if (obj === 'gpu') return parziale('dipende dal produttore della GPU (driver e utility dedicate)');
        return parziale('applica solo modifiche sicure con conferma; il resto viene proposto');
      }
      if (obj === 'temperature') return parziale('molti PC non espongono i sensori di temperatura a Windows');
      if (obj === 'gpu' && ['controlla', 'monitora', 'diagnostica', 'report'].includes(act)) return parziale('dati GPU disponibili solo per chip supportati (NVIDIA/AMD/Intel)');
      if (obj === 'batterie_periferiche') return parziale('batteria leggibile solo per alcuni dispositivi Bluetooth/HID');
      if (obj === 'driver' && act !== 'ottimizza') return parziale('solo diagnosi in lettura via PnP; nessun aggiornamento automatico');
      if (obj === 'aggiornamenti_windows') return parziale('lettura e ricerca tramite API Windows Update; installazione con admin e conferma');
      return daFare();
    case 'app':
      if (obj === 'monitor_multipli') return parziale('serve supporto multi-monitor: oggi funziona solo la finestra primaria');
      if (act === 'disponi') return parziale('spostare le finestre in automatico non è supportato: usa la modalità mani');
      if (act === 'salva_layout' || act === 'ripristina_layout') return parziale('salva e riapre le app, non le posizioni delle finestre');
      return daFare();
    case 'sicurezza':
      if (obj === 'chiavi_licenza' || obj === 'codici_recupero') return parziale('copia locale dei file trovati; nessuna cifratura DPAPI automatica');
      if (obj === 'cartelle_cloud') return parziale('le cartelle cloud si copiano in locale; il sync del provider non ha API standard');
      if (obj === 'unita_esterne') return parziale('backup con limite di dimensione e solo dai dischi rimovibili leggibili');
      if (act === 'verifica_ripristino') return parziale('prova di ripristino con verifica hash dei file copiati');
      return daFare();
    case 'gaming':
      if (act === 'avvia') {
        if (obj === 'clip_gioco') return parziale('apre Game Bar di Windows; la registrazione resta manuale');
        if (obj === 'mod' || obj === 'periferiche_gioco') return parziale('apre pannello o configurazione; nessuna API ufficiale');
        return parziale('avvio tramite launcher ufficiale; nessuna API per controllare il gioco');
      }
      if (act === 'aggiorna') return parziale('avvia il launcher o l\'update ufficiale; nessuna API di installazione');
      if (act === 'monitora') {
        if (obj === 'clip_gioco') return parziale('controlla solo se Game Bar è aperta; la registrazione resta manuale');
        return parziale('rileva processo e tempo di gioco; niente overlay dentro il gioco');
      }
      if (act === 'organizza') {
        if (obj === 'clip_gioco' || obj === 'mod') return parziale('solo elenco di file locali; nessuna modifica ai giochi');
        return parziale('solo file e configurazioni locali; nessuna modifica ai giochi');
      }
      if (act === 'crea_profilo') {
        if (obj === 'clip_gioco') return parziale('salva un profilo in locale; non configura Game Bar');
        return parziale('profilo di avvio/configurazione locale; niente profili di gioco via API');
      }
      return daFare();
    case 'instagram':
      if (act === 'analizza' && obj !== 'calendario_editoriale') return parziale('API Instagram non attiva: analizza solo il testo fornito o export manuale');
      if (['risposte_commenti', 'risposte_messaggi'].includes(obj)) return parziale('serve l API Instagram (non attivata): salva solo bozze di risposta da testo');
      if (obj === 'statistiche' && act !== 'analizza') return parziale('API Instagram non attiva: salva solo note e bozze');
      return daFare();
    case 'video_social':
      if (obj === 'statistiche_video') return parziale('YouTube via API Google se collegato; TikTok non supportato');
      if (obj === 'risposte_commenti') return parziale('serve l API commenti di YouTube (non attiva): salva bozze da testo');
      return daFare();
    case 'messaggi': {
      const notes = {
        chat_telegram: 'serve un bot Telegram ufficiale (non ancora collegato)',
        chat_whatsapp: 'solo WhatsApp Business API, mai account personale',
        messaggi_diretti: 'serve bot/API ufficiale; mai account personale',
        inviti: 'serve un bot Discord ufficiale (non ancora collegato)',
        sondaggi: 'serve un bot Discord ufficiale (non ancora collegato)',
        eventi: 'serve un bot Discord ufficiale (non ancora collegato)',
      };
      return parziale((notes[obj] || 'serve un bot Discord ufficiale (non ancora collegato)') + '; elabora il testo incollato o esportato');
    }
    case 'programmazione':
      if (act === 'testa') return parziale('test in sandbox locale; SQL e API richiedono un servizio esterno');
      if (act === 'controlla' && (obj === 'query_sql' || obj === 'api')) return parziale('controllo sintattico di base; nessun database o API esterno collegato');
      return daFare();
    case 'creativita':
      if (['loghi', 'poster', 'presentazioni', 'mappe_gioco'].includes(obj)) return parziale('testo, SVG e brief; nessun generatore di immagini in locale');
      return daFare();
    case 'web':
      if (act === 'salva' || act === 'monitora') return daFare();
      return parziale('la ricerca per parole chiave richiede un provider gratuito; con un indirizzo web legge e riassume la pagina');
    case 'benessere':
      if (act === 'traccia' && (obj === 'tempo_pc' || obj === 'tempo_social')) return parziale('il tempo di sistema non e leggibile: conta solo il tempo di ULTRON');
      return daFare();
    case 'voce_ui':
      if (obj === 'sottotitoli_schermo' || obj === 'notifiche' || obj === 'scorciatoie' || obj === 'dettatura' || obj === 'modalita_silenziosa') {
        return parziale('funzione non ancora presente nella UI: salva solo la preferenza in locale');
      }
      return parziale('salva la preferenza in locale; per applicarla subito usa il pannello ULTRON');
    case 'automazioni':
      if (obj === 'macro_tastiera') return daFare();
      return daFare();
    case 'finanze':
      return parziale('solo lettura, registrazione locale e simulazioni; nessun pagamento, trading o spostamento di denaro');
    case 'mercati':
      return parziale('spiegazioni, confronti e simulazioni; dati solo da fonti pubbliche, nessun ordine e nessun consiglio certo');
    case 'creator':
      return parziale('dati solo dalle API ufficiali YouTube/TikTok; gli scenari sono stime, non garanzie');
    case 'marketing':
      return parziale('ricerca, analisi e bozze; invio e pubblicazione solo con API ufficiali e conferma');
    case 'negozio':
      return parziale('catalogo, testi e bozze; ordini, pagamenti e spedizioni solo con API ufficiali e conferma');
    case 'viaggi':
      return parziale('meteo, luoghi e notizie reali; voli, treni e navi tramite siti ufficiali, senza prezzi o disponibilità inventati');
    case 'strategia_gioco':
      return parziale('solo studio, guide e pianificazione; nessuna automazione, cheat o input simulati');
    case 'smart_home':
      return parziale('serve un hub smart home compatibile configurato; accensione e spegnimento sempre con conferma');
    case 'eventi':
      return parziale('organizzazione e bozze; annunci e inviti solo con API ufficiali e conferma');
    case 'lancio':
      return parziale('analisi e piani; test e pubblicazione solo in sandbox o con API ufficiali e conferma');
    case 'privacy':
      return parziale('controlli e guide; le modifiche agli account le fai tu, ULTRON prepara i passi');
    case 'mondo':
      if (['mappa', 'meteo', 'voli', 'treni', 'navi', 'notizie_mondo', 'info_luogo'].includes(obj)) return daFare();
      return parziale('serve un servizio esterno gratuito non ancora collegato');
    default:
      return daFare();
  }
}

export const SKILLS = [];
let seq = 0;
for (const c of CATEGORIES) {
  for (const [ok, ol] of c.objects) {
    for (const [vk, vl] of c.verbs) {
      seq += 1;
      const { status, note } = classify(c.key, vk, ok);
      SKILLS.push({
        n: seq,
        id: `${c.key}.${vk}.${ok}`,
        category: c.key,
        categoryLabel: c.label,
        action: vk,
        actionLabel: vl,
        object: ok,
        objectLabel: ol,
        title: `${vl}: ${ol}`,
        perm: (c.perm && c.perm[vk]) || 'lettura',
        status,
        note,
      });
    }
  }
}

export const byId = new Map(SKILLS.map(s => [s.id, s]));
