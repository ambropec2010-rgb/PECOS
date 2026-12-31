# GUIDA COMPLETA AL COLLEGAMENTO — ULTRON

Guida passo passo per collegare il **telefono** e i **profili degli amici** a ULTRON.
Tutto sta in questo unico file: si parte da zero e si arriva a due amici collegati da due PC diversi.

---

## 1. Cosa serve

- Il **PC principale** dove gira ULTRON (Windows o Mac), acceso.
- Un account **Tailscale** gratuito (https://tailscale.com).
- **Tailscale installato** su:
  - PC principale,
  - telefono (se vuoi usare il telefono),
  - PC di ogni amico.
- **ULTRON avviato** sul PC principale. Su Windows doppio clic su `start.bat` (oppure `start.ps1`); su Mac `./start.sh`.
- La finestra di ULTRON aperta sul PC principale (serve per leggere i codici e premere i pulsanti).

Tailscale è una rete privata: collega solo i tuoi dispositivi (e quelli che inviti). Nessuno trova ULTRON su Internet.

---

## 2. Mettere i PC sulla stessa rete Tailscale

1. Installa Tailscale sul **PC principale** e accedi con il tuo account.
2. Installa Tailscale sul **telefono** e accedi con lo **stesso account**.
3. Per i **due amici** hai due modi:
   - **Modo A (consigliato): condividi il tuo PC.** Vai su https://login.tailscale.com/admin/machines, trova il PC principale, clic **Share**, genera il link e mandalo all'amico. L'amico accetta il link con il suo account Tailscale. In questo modo ogni amico vede **solo il tuo PC**, non i tuoi altri dispositivi.
   - **Modo B: stesso account.** Dai l'accesso all'account Tailscale a entrambi gli amici (meno sicuro, vedono tutta la tua rete Tailscale).

Dopo l'installazione, verifica che Tailscale sia **connesso** (icona attiva) sul PC principale e sul dispositivo da collegare.

---

## 3. Trovare l'indirizzo del PC principale

Sul PC principale, dentro ULTRON, apri il pannello **Collegamento telefono e profili** (colonna di sinistra).
In fondo trovi uno o due indirizzi, per esempio:

- `http://100.x.x.x:7777`
- `https://nome-pc.tailxxxx.ts.net`

Se non compare nessun indirizzo, apri il prompt dei comandi sul PC principale e scrivi:

```
tailscale ip -4
```

Esce un numero tipo `100.101.102.103`. L'indirizzo completo è `http://100.101.102.103:7777`.

Se nel log compare `phone link: Tailscale not running (phone access off)` vuol dire che Tailscale non è acceso sul PC principale: aprilo e riprova ad avviare ULTRON.

---

## 4. Collegare il telefono

1. Sul PC principale, nel pannello **Collegamento telefono e profili**, premi **Abbina un telefono**.
2. Compare un **codice di 6 cifre** (valido 5 minuti).
3. Sul telefono apri il browser e vai all'indirizzo del tuo PC (per esempio `http://100.101.102.103:7777`).
4. Scrivi il codice di 6 cifre e premi **Abbina**.
5. Il telefono ricorda l'accesso (token salvato). Da ora la pagina mostra ULTRON e puoi parlargli e comandarlo.

Con l'**app iPhone** (cartella `ios/`): nell'app inserisci lo stesso indirizzo del PC, poi nel PC premi **Abbina un telefono** e scrivi il codice nell'app.

Se il telefono non apre la pagina: controlla che Tailscale sia connesso su telefono e PC, e che l'indirizzo abbia `:7777` alla fine.

---

## 5. Creare un profilo per un amico (da un altro PC)

Un **profilo amico** è un accesso separato con il nome dell'amico. Puoi crearne due o più: uno per ogni amico.

### Sul tuo PC principale

1. Apri **Collegamento telefono e profili**.
2. Nella casella **Profili amici** scrivi il nome dell'amico (es. `Marco`).
3. Premi **Crea codice**. Compare un codice di 6 cifre, **valido 5 minuti**, con la scritta "Codice per il profilo amico Marco".
4. Manda il codice all'amico (chat, telefono, come vuoi). Il codice vale una volta sola.

### Sul PC dell'amico

1. L'amico installa Tailscale e accetta il link di condivisione del tuo PC (punto 2, Modo A).
2. Apre il browser e va all'indirizzo del tuo PC (lo stesso del punto 3: `http://100.x.x.x:7777`).
3. Nella pagina **Abbina a ...** scrive il codice di 6 cifre e preme **Abbina**.
4. La pagina si ricarica e mostra `Profilo amico: Marco`. Fatto: il suo PC è collegato.

Ripeti per il secondo amico (nuovo nome, nuovo codice). Ogni amico può usare ULTRON nello stesso momento, ognuno dal suo PC.

---

## 6. Cosa può fare l'amico (e cosa no)

L'amico può fare **tutto** quello che fai tu:

- parlare con ULTRON e usare la voce;
- usare gli strumenti: aprire app, comandi sul PC (con conferma), browser, file, email;
- usare lo Studio video AI, l'azienda agenti, le skill;
- cambiare **il suo** aspetto, tema, colori e **la sua** memoria (fatti, diario, conversazioni).

Aspetto, colori e memoria dell'amico sono **suoi**: stanno in `memory/profiles/<id-del-profilo>/` e non toccano i tuoi. Anche la conversazione e il diario sono separati: tu non vedi le sue chat nella tua memoria e lui non vede le tue.

L'amico **non può**:

- modificare il **prompt** di ULTRON (cioè l'identità e le istruzioni: file `memory/profile.md` e codice `server.js`);
- abbinare altri dispositivi/telefoni al tuo PC.

Se l'amico chiede di cambiare il prompt, ULTRON risponde che può farlo solo il proprietario.

---

## 7. Gestire i profili nel tempo

Nel pannello **Collegamento telefono e profili**, sul tuo PC, vedi l'elenco:

- i **telefoni** col loro nome;
- gli **amici** come `nome-PC · amico Marco`.

Per ogni voce:

- **↻** rigenera il token: il vecchio smette di funzionare subito, serve rimandare il nuovo codice all'amico.
- **×** toglie l'accesso: quel dispositivo non entra più. Per farlo rientrare crea un nuovo codice.

Per non fare entrare nessuno, basta non creare codici. I codici scadono da soli dopo 5 minuti.

---

## 8. Dove stanno i dati sul PC principale

- `memory/devices.json` — dispositivi e profili abbinati (token cifrati con hash).
- `memory/profiles/<id>/` — dati di ogni amico: `memory.json` (fatti), `journal.jsonl` (diario), `conversation.jsonl` (chat), `gui.json` (aspetto e colori).
- `memory/` — i tuoi dati di proprietario: `memory.json`, `journal.jsonl`, `conversation.jsonl`, `gui.json`, `profile.md` (prompt/identità), `prefs.json`.
- `memory/backups/` — backup cifrati giornalieri.

Non condividere questi file: il token del dispositivo è la chiave d'accesso.

---

## 9. Problemi comuni

| Problema | Cosa fare |
|---|---|
| `phone link: Tailscale not running` | Apri Tailscale sul PC principale e riavvia ULTRON. |
| La pagina non si apre dal telefono/PC dell'amico | Controlla Tailscale acceso su entrambi, indirizzo giusto con `:7777`, e che ULTRON sia avviato. |
| "Wrong code" o codice scaduto | I codici durano 5 minuti e valgono una volta: crea un nuovo codice. |
| "Pair this device first" | Il dispositivo non è abbinato o il token è stato rigenerato: rifai l'abbinamento. |
| L'amico non trova il tasto "Crea video" | Il tasto sta in alto accanto a **Tasti**, nel pannello **Il mio canale YouTube** e in **Protocolli**; apre lo Studio video AI. |
| Il tasto "Crea video" non parte | Controlla nel pannello **Strumenti** che Ollama, ffmpeg, Python e le voci siano attivi. |

---

## 10. Riepilogo veloce (da stampare)

1. Tailscale su PC principale + telefono + PC amici (condividi il PC con gli amici).
2. Avvia ULTRON sul PC principale.
3. Telefono: **Abbina un telefono** → codice → apri `http://100.x.x.x:7777` → scrivi il codice.
4. Amico: scrivi il nome → **Crea codice** → l'amico apre lo stesso indirizzo sul suo PC → scrive il codice.
5. Ripeti il punto 4 per ogni amico.
6. Per togliere l'accesso: × accanto al nome nel pannello.
