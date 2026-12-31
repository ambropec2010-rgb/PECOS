// Categoria Privacy: checklist e spiegazioni passo passo. ULTRON non tocca gli account:
// prepara i passi che l'utente fa lui nei siti e nelle impostazioni.
const LABELS = {
  permessi_app: 'permessi delle app', accessi_account: 'accessi agli account', verifica_due_passaggi: 'verifica in due passaggi',
  impostazioni_social: 'impostazioni social', dati_condivisi: 'dati condivisi', email_sospette: 'email sospette',
  link_sospetti: 'link sospetti', dispositivi_collegati: 'dispositivi collegati', cookie: 'cookie', vecchi_account: 'vecchi account',
};
const STEPS = {
  permessi_app: ['Apri Impostazioni del telefono o del PC.', 'Controlla quali app usano microfono, fotocamera, posizione, contatti e foto.', 'Togli il permesso alle app che non ne hanno bisogno.', 'Ripeti ogni mese o dopo ogni nuova installazione.'],
  accessi_account: ['Elenca le email e gli account che usi davvero.', 'Per ognuno usa una password diversa e lunga (almeno 12 caratteri).', 'Attiva la verifica in due passaggi.', 'Togli gli accessi alle app che non usi piu.', 'Controlla gli accessi recenti e le sessioni attive.'],
  verifica_due_passaggi: ['Apri le impostazioni di sicurezza dell\'account.', 'Attiva la verifica in due passaggi con un\'app di autenticazione o le passkey.', 'Salva i codici di recupero in un posto sicuro.', 'Fai la stessa cosa su email, banca e social.'],
  impostazioni_social: ['Metti il profilo privato se non ti serve pubblico.', 'Limita chi puo commentare e scriverti.', 'Controlla chi vede amici, foto e storico.', 'Disattiva la condivisione dei dati con terze parti.', 'Chiedi a un amico di controllare cosa vede di te.'],
  dati_condivisi: ['Elenca i siti e le app a cui hai dato dati (email, telefono, foto).', 'Togli i collegamenti delle app che non usi.', 'Controlla i consensi marketing e disattivali.', 'Esporta i tuoi dati prima di cancellare un account.'],
  email_sospette: ['Non cliccare link ne aprire allegati.', 'Guarda l\'indirizzo vero del mittente, non il nome.', 'Se chiede soldi, password o codici, e quasi sempre una truffa.', 'Segnala come spam e cancella.', 'Se hai dubbi, scrivi al mittente con un altro canale.'],
  link_sospetti: ['Passa sopra il link senza cliccare e guarda l\'indirizzo completo.', 'Diffida di domini strani, errori nel nome o accorciatori.', 'Non inserire password dopo un link arrivato per messaggio.', 'Nel dubbio apri il sito ufficiale scrivendo l\'indirizzo a mano.'],
  dispositivi_collegati: ['Apri la sicurezza dell\'account e guarda i dispositivi collegati.', 'Chiudi le sessioni che non riconosci.', 'Cambia la password se vedi qualcosa di strano.', 'Attiva gli avvisi per i nuovi accessi.'],
  cookie: ['Apri le impostazioni del browser e cancella i cookie di terze parti.', 'Nelle preferenze dei cookie scegli "solo necessari".', 'Usa la navigazione privata per i siti che non usi spesso.', 'Rivedi i cookie ogni qualche mese.'],
  vecchi_account: ['Cerca il tuo nome su haveibeenpwned.com per trovare account violati.', 'Elenca gli account vecchi che non apri piu.', 'Scarica i dati che vuoi tenere, poi chiedi la cancellazione.', 'Togli la stessa email e la stessa password dagli account rimasti.'],
};

export const handlers = {};
for (const obj of Object.keys(LABELS)) {
  const label = LABELS[obj];
  const steps = STEPS[obj];
  handlers[`privacy.checklist.${obj}`] = async () => ({
    ok: true, object: obj, steps,
    message: `Checklist per ${label}:\n` + steps.map((s, i) => `${i + 1}. ${s}`).join('\n'),
  });
  handlers[`privacy.spiega.${obj}`] = async () => ({
    ok: true, object: obj, steps,
    message: `Guida per ${label}: e una cosa che fai tu, ULTRON ti guida. ` + steps.join(' '),
  });
}
