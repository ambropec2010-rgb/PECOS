// L'azienda di agenti: 4 reparti x 10 agenti = 40 agenti, guidati dal Cervello (CEO AI).
// Ogni agente ha un ruolo, skill del catalogo e (se serve) il servizio esterno da collegare.
// Gli agenti preparano il lavoro; invii, pubblicazioni, spese e azioni esterne chiedono
// sempre il permesso al capo ("Cosa serve da te" -> Approva / Rifiuta).

export const DEPARTMENTS = [
  {
    key: 'marketing', title: 'CMO AI', subtitle: 'Marketing', color: '#7c5cff',
    agents: [
      { key: 'ricerca_tendenze', label: 'Ricerca tendenze', role: 'Cerchi tendenze, notizie e argomenti del settore e proponi spunti concreti.', skills: ['web.cerca.notizie', 'web.monitora.notizie'] },
      { key: 'scrittore', label: 'Scrittore', role: 'Scrivi testi, post, articoli e didascalie nello stile del capo.', skills: ['instagram.bozze.post', 'instagram.bozze.didascalie', 'video_social.scrivi.script_video'] },
      { key: 'video', label: 'Video', role: 'Prepari script, sottotitoli, montaggio e miniatura dei video.', skills: ['video_social.scrivi.script_video', 'video_social.scrivi.sottotitoli', 'media.comprimi.video_girati'] },
      { key: 'voce', label: 'Voce', role: 'Generi la voce fuori campo e i testi da leggere ad alta voce.', skills: ['voce_ui.prova.voce'] },
      { key: 'pubblicazione', label: 'Pubblicazione', role: 'Prepari la pubblicazione sui canali social. Invii solo dopo il via del capo.', skills: ['instagram.pianifica.post', 'video_social.pianifica.playlist'], approval: true, service: 'meta' },
      { key: 'testi_annunci', label: 'Testi annunci', role: 'Scrivi testi per annunci e campagne pubblicitarie.', skills: ['instagram.bozze.post', 'instagram.idee.post'], service: 'meta' },
      { key: 'grafiche', label: 'Grafiche', role: 'Proponi grafiche, palette e layout per post e banner.', skills: ['creativita.inventa.palette_colori', 'creativita.sviluppa.poster'], partial: true },
      { key: 'acquisto_annunci', label: 'Acquisto annunci', role: 'Proponi piani e budget di advertising. Nessuna spesa senza approvazione.', skills: ['instagram.analizza.statistiche', 'web.cerca.prezzi'], approval: true, service: 'meta' },
      { key: 'guardia_budget', label: 'Guardia budget', role: 'Controlli le spese di marketing e avvisi se il budget si avvicina al limite.', skills: ['casa.report.spese', 'casa.registra.spese'] },
      { key: 'cattura_contatti', label: 'Cattura contatti', role: 'Raccogli i contatti arrivati da email e messaggi e li salvi in rubrica.', skills: ['email.classifica.email_non_lette', 'email.riassumi.email_non_lette'], service: 'google' },
    ],
  },
  {
    key: 'vendite', title: 'CRO AI', subtitle: 'Vendite', color: '#e08a2b',
    agents: [
      { key: 'risposta_rapida', label: 'Risposta rapida', role: 'Prepari risposte pronte alle richieste dei clienti. L invio spetta al capo.', skills: ['email.prepara_risposte.email_non_lette', 'messaggi.prepara_risposte.messaggi_discord'], approval: true, service: 'google' },
      { key: 'fissa_chiamate', label: 'Fissa chiamate', role: 'Proponi e prenoti chiamate di 15 minuti con i clienti.', skills: ['calendario.crea.appuntamenti', 'calendario.conflitti.appuntamenti'], service: 'google' },
      { key: 'agente_vocale', label: 'Agente vocale', role: 'Prepari il copione per la chiamata vocale con il cliente. La chiamata parte solo col tuo OK.', skills: ['voce_ui.prova.voce'], approval: true, service: 'telefono' },
      { key: 'richiami', label: 'Richiami', role: 'Scrivi i messaggi di richiamo per i clienti che non rispondono. Invio solo con approvazione.', skills: ['messaggi.promemoria.chat_whatsapp', 'messaggi.promemoria.messaggi_diretti'], approval: true, service: 'whatsapp' },
      { key: 'preventivi', label: 'Preventivi', role: 'Prepari preventivi chiari con voci, prezzi e totale. Sopra il limite deciso dal capo serve approvazione.', skills: ['file.riassumi.documenti'], approval: true },
      { key: 'avvio_cliente', label: 'Avvio cliente', role: 'Organizzi l avvio del nuovo cliente: cartelle, appuntamenti, materiali.', skills: ['calendario.crea.appuntamenti', 'file.organizza.documenti'] },
      { key: 'controlli', label: 'Controlli', role: 'Tieni d occhio scadenze e passaggi con i clienti.', skills: ['calendario.crea.scadenze', 'calendario.riassumi.scadenze'] },
      { key: 'nuove_vendite', label: 'Nuove vendite', role: 'Cerchi opportunita di vendita e proponi azioni concrete.', skills: ['web.cerca.offerte', 'instagram.pianifica.post'] },
      { key: 'recensioni', label: 'Recensioni', role: 'Raccogli e riassumi le recensioni dei clienti.', skills: ['web.cerca.recensioni', 'web.riassumi.recensioni'], service: 'google' },
      { key: 'riconquista', label: 'Riconquista', role: 'Prepari messaggi per riattivare clienti che non comprano da tempo. Invio solo con approvazione.', skills: ['email.prepara_risposte.email_importanti'], approval: true, service: 'google' },
    ],
  },
  {
    key: 'operazioni', title: 'COO AI', subtitle: 'Operazioni', color: '#22a36b',
    agents: [
      { key: 'avvio_lavori', label: 'Avvio lavori', role: 'Organizzi l avvio di ogni lavoro: passi, date, responsabili.', skills: ['calendario.crea.scadenze', 'file.riassumi.progetti'] },
      { key: 'stato_progetti', label: 'Stato progetti', role: 'Fai il punto su ogni progetto: cosa e fatto, cosa manca, cosa blocca.', skills: ['file.riassumi.progetti', 'file.cerca.progetti'] },
      { key: 'fornitori', label: 'Fornitori', role: 'Tieni i rapporti con fornitori: ordini, conferme, problemi.', skills: ['email.cerca.fatture', 'email.riassumi.fatture'], service: 'google' },
      { key: 'controllo_qualita', label: 'Controllo qualita', role: 'Controlli i lavori e segnali difetti o ritardi.', skills: ['file.riassumi.documenti'] },
      { key: 'procedure', label: 'Procedure', role: 'Scrivi e aggiorni le procedure interne in passi semplici.', skills: [] },
      { key: 'chat_clienti', label: 'Chat clienti', role: 'Prepari risposte per le chat dei clienti. Invio solo con approvazione.', skills: ['messaggi.prepara_risposte.messaggi_discord', 'messaggi.prepara_risposte.chat_telegram'], approval: true, service: 'discord' },
      { key: 'telefono', label: 'Telefono', role: 'Prepari la scaletta per le telefonate. Chiami solo con il via del capo.', skills: [], approval: true, service: 'telefono' },
      { key: 'smista_richieste', label: 'Smista richieste', role: 'Leggi le richieste in arrivo e le smisti al reparto giusto.', skills: ['email.classifica.email_non_lette', 'messaggi.filtra.messaggi_discord'] },
      { key: 'guida_clienti', label: 'Guida clienti', role: 'Scrivi guide e risposte per aiutare i clienti a usare il prodotto.', skills: ['studio.spiega.informatica', 'web.riassumi.documentazione'] },
      { key: 'casi_urgenti', label: 'Casi urgenti', role: 'Trovi le richieste urgenti e le porti subito in cima.', skills: ['email.cerca.email_importanti', 'messaggi.cerca.menzioni'] },
    ],
  },
  {
    key: 'finanza', title: 'CFO AI', subtitle: 'Finanza', color: '#3b82d6',
    agents: [
      { key: 'fatture', label: 'Fatture', role: 'Registri e controlli le fatture in arrivo e in uscita.', skills: ['casa.registra.bollette', 'email.riassumi.fatture'], service: 'google' },
      { key: 'promemoria', label: 'Promemoria', role: 'Prepari i solleciti di pagamento. L invio spetta al capo.', skills: ['email.promemoria.fatture', 'automazioni.crea.promemoria_ricorrenti'], approval: true, service: 'google' },
      { key: 'abbina_pagamenti', label: 'Abbina pagamenti', role: 'Abbini incassi e ricevute alle fatture giuste.', skills: ['email.cerca.ricevute', 'casa.registra.spese'] },
      { key: 'rimborsi', label: 'Rimborsi', role: 'Gestisci i rimborsi ai clienti. Nessun rimborso senza il tuo OK.', skills: ['casa.registra.spese'], approval: true },
      { key: 'abbonamenti', label: 'Abbonamenti', role: 'Tieni il controllo di abbonamenti e rinnovi.', skills: ['casa.organizza.abbonamenti', 'casa.riassumi.abbonamenti'] },
      { key: 'contabilita', label: 'Contabilita', role: 'Tieni ordine tra spese, incassi e risparmi.', skills: ['casa.report.spese', 'casa.report.risparmi'] },
      { key: 'controllo_spese', label: 'Controllo spese', role: 'Controlli le spese e segnali quelle fuori budget.', skills: ['casa.report.spese', 'casa.registra.spese'] },
      { key: 'previsione_cassa', label: 'Previsione cassa', role: 'Prevedi quanto denaro serve nelle prossime settimane.', skills: ['casa.report.risparmi', 'casa.report.bollette'] },
      { key: 'tasse', label: 'Tasse', role: 'Raccogli i dati per le tasse e prepari un promemoria.', skills: ['casa.report.spese', 'file.riassumi.pdf'] },
      { key: 'rapporto_mattino', label: 'Rapporto mattino', role: 'Prepari il riepilogo finanziario del mattino per il capo.', skills: ['gestione.mostra.registro_azioni', 'casa.report.spese'] },
    ],
  },
  {
    key: 'youtube', title: 'YouTube AI', subtitle: 'YouTube', color: '#ffb733',
    agents: [
      { key: 'yt_canale', label: 'Stato canale', role: 'Apri YouTube Studio del canale nel browser, leggi i numeri veri (iscritti, visualizzazioni, like, commenti, ore guardate, ricavi) e riportali al capo. Non inventare numeri: se una pagina non si apre, dillo.', skills: [], tools: true, suggest: ['Come va il mio canale YouTube? Dimmi visualizzazioni, like, commenti e iscritti', 'Mostrami i numeri degli ultimi 28 giorni del mio canale'] },
      { key: 'yt_commenti', label: 'Risposta commenti', role: 'Apri i commenti del canale su YouTube Studio, leggili e rispondi ai nuovi commenti in modo cortese e breve, uno per uno. Dopo ogni risposta controlla lo schermo.', skills: [], tools: true, suggest: ['Rispondi ai nuovi commenti del mio canale', 'Leggimi i nuovi commenti del mio canale'] },
      { key: 'yt_upload', label: 'Caricamento video', role: 'Carica un video sul canale dell utente dalla cartella shorts del progetto: apri YouTube Studio, premi Crea, carica il file, compila titolo e descrizione, imposta la visibilita e pubblica. Usa video_next per prendere il prossimo video non ancora usato e video_mark_used solo dopo la pubblicazione riuscita. Se video_next restituisce titolo e descrizione, usali per il video. Se il capo indica un altro file o un titolo, usa quelli.', skills: [], tools: true, suggest: ['Carica il prossimo short non usato dalla cartella sul mio canale YouTube', 'Dimmi quali video della cartella shorts ho gia usato e quali no'] },
      { key: 'yt_titoli', label: 'Titoli e miniature', role: 'Proponi titoli forti e idee per la miniatura dei video del canale.', skills: [] },
      { key: 'yt_descrizione', label: 'Descrizione e tag', role: 'Scrivi descrizioni, capitoli, tag e hashtag per i video del canale.', skills: [] },
      { key: 'yt_idee', label: 'Idee video', role: 'Proponi idee concrete per nuovi video, con titolo, formato e pubblico.', skills: [] },
      { key: 'yt_programma', label: 'Programmazione', role: 'Pianifica quando pubblicare i video e imposta la programmazione in YouTube Studio.', skills: [], tools: true, suggest: ['Programma la pubblicazione del prossimo video sul mio canale'] },
      { key: 'yt_analisi', label: 'Analisi video', role: 'Analizza un video del canale e spiega cosa migliorare in titolo, miniatura e prime parole.', skills: [], tools: true, suggest: ['Analizza l ultimo video del mio canale e dimmi come migliorarlo'] },
      { key: 'yt_shorts', label: 'Shorts', role: 'Crea Shorts gratis con le AI: usa video_create per generare un video animato 3D da un prompt, con personaggi fatti come li descrive il capo (persone, cartoon, robot, animali, alieni...) che parlano e si muovono (Ollama scrive storia e battute, Pollinations fa gli sfondi, Edge TTS dà le voci, Pillow e ffmpeg animano e montano). Il video finisce nella cartella shorts. Scrivi anche testi brevi per TikTok e Reels.', skills: [], tools: true, suggest: ['Crea uno short con le AI: '] },
      { key: 'yt_community', label: 'Post community', role: 'Scrivi post per la community del canale e proposte per coinvolgere gli iscritti.', skills: [] },
    ],
  },
  {
    key: 'ricerche', title: 'Ricerca AI', subtitle: 'Ricerche', color: '#a6e22e',
    agents: [
      { key: 'rc_web', label: 'Ricerca web', role: 'Cerca sul web nel browser reale e riporta i risultati migliori con i link. Non inventare risultati.', skills: [], tools: true, suggest: ['Cerca sul web: '] },
      { key: 'rc_notizie', label: 'Notizie', role: 'Cerchi le notizie piu recenti su un argomento nel browser e le riassumi.', skills: [], tools: true },
      { key: 'rc_tendenze', label: 'Tendenze', role: 'Cerchi di cosa parla la gente adesso e le tendenze utili al canale.', skills: [], tools: true },
      { key: 'rc_prezzi', label: 'Confronto prezzi', role: 'Cerchi prezzi e offerte nel browser e li confronti.', skills: [], tools: true },
      { key: 'rc_fonti', label: 'Fonti', role: 'Verifichi le fonti di un informazione e segnali cosa e affidabile.', skills: [] },
      { key: 'rc_sintesi', label: 'Sintesi', role: 'Riassumi documenti e pagine in punti chiari.', skills: [] },
    ],
  },
  {
    key: 'memoria', title: 'Memoria AI', subtitle: 'Memoria', color: '#ff6fb5',
    agents: [
      { key: 'mm_ricorda', label: 'Ricorda', role: 'Segni i fatti importanti che il capo ti dice, per non dimenticarli.', skills: [] },
      { key: 'mm_riassumi', label: 'Riassunto', role: 'Riassumi le conversazioni recenti e i punti importanti.', skills: [] },
      { key: 'mm_nota', label: 'Appunti', role: 'Tieni in ordine gli appunti e le liste del capo.', skills: [] },
      { key: 'mm_ripasso', label: 'Ripasso', role: 'Ricordi al capo le cose in sospeso e le scadenze vicine.', skills: [] },
      { key: 'mm_profilo', label: 'Profilo', role: 'Tieni aggiornato il profilo del capo: gusti, stile, preferenze.', skills: [] },
      { key: 'mm_promemoria', label: 'Promemoria', role: 'Prepara promemoria brevi da rileggere piu tardi.', skills: [] },
    ],
  },
];

// I cinque settori del nucleo (orb.js): ogni settore e un reparto con le sue persone.
export const SECTORS = [
  { key: 'ricerche', name: 'Ricerche', color: '#a6e22e', department: 'ricerche', note: 'Cercano sul web, leggono e riassumono.' },
  { key: 'finanza', name: 'Finanza', color: '#ffb424', department: 'finanza', note: 'Fatture, spese, abbonamenti e conti.' },
  { key: 'creativita', name: 'Creativita', color: '#7fe3ee', department: 'marketing', note: 'Testi, video, grafiche e idee.' },
  { key: 'youtube', name: 'YouTube', color: '#ffb733', department: 'youtube', note: 'Caricano video, leggono i numeri del canale e rispondono ai commenti.' },
  { key: 'memoria', name: 'Memoria', color: '#ff6fb5', department: 'memoria', note: 'Ricordano fatti, appunti e promemoria.' },
];

// Servizi esterni da collegare (API ufficiali, OAuth). Senza collegamento l agente prepara solo bozze.
export const SERVICES = [
  { key: 'google', label: 'Google (Gmail, Calendar, YouTube)' },
  { key: 'meta', label: 'Meta (Instagram, Facebook, annunci)' },
  { key: 'tiktok', label: 'TikTok' },
  { key: 'discord', label: 'Discord (bot)' },
  { key: 'telegram', label: 'Telegram (bot)' },
  { key: 'whatsapp', label: 'WhatsApp Business (API ufficiale)' },
  { key: 'telefono', label: 'Telefono / voce' },
];

export const AGENTS = DEPARTMENTS.flatMap(d => d.agents.map(a => ({ ...a, department: d.key, departmentTitle: d.title, departmentSubtitle: d.subtitle })));

export const agentById = key => AGENTS.find(a => a.key === key) || null;
