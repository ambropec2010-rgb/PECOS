# Elenco completo delle skill (1-3050)

Generato da `skills/catalog.js`. Stato al momento di questa fase:

- Funzionanti: 149
- Parziali: 902
- Non fattibili: 2
- Da fare (fattibili, non ancora implementate): 1997

Legenda: **funzionante** = pronta e testata; **parziale** = si può fare solo in parte o con limiti; **non fattibile** = non si può fare con API ufficiali o regole di sicurezza; **da fare** = fattibile, ancora da implementare.


## File

| # | Skill | Permesso | Stato | Motivo / nota |
|---:|---|---|---|---|
| 1 | Cerca: documenti (`file.cerca.documenti`) | lettura | funzionante |  |
| 2 | Organizza: documenti (`file.organizza.documenti`) | scrittura | funzionante |  |
| 3 | Rinomina: documenti (`file.rinomina.documenti`) | scrittura | funzionante |  |
| 4 | Archivia: documenti (`file.archivia.documenti`) | scrittura | funzionante |  |
| 5 | Riassumi: documenti (`file.riassumi.documenti`) | lettura | parziale | elenco, metadati ed estratti di testo; DOCX/ODT non vengono letti |
| 6 | Cerca: foto (`file.cerca.foto`) | lettura | funzionante |  |
| 7 | Organizza: foto (`file.organizza.foto`) | scrittura | funzionante |  |
| 8 | Rinomina: foto (`file.rinomina.foto`) | scrittura | funzionante |  |
| 9 | Archivia: foto (`file.archivia.foto`) | scrittura | funzionante |  |
| 10 | Riassumi: foto (`file.riassumi.foto`) | lettura | parziale | elenco e metadati; il contenuto delle immagini non viene analizzato |
| 11 | Cerca: video (`file.cerca.video`) | lettura | funzionante |  |
| 12 | Organizza: video (`file.organizza.video`) | scrittura | funzionante |  |
| 13 | Rinomina: video (`file.rinomina.video`) | scrittura | funzionante |  |
| 14 | Archivia: video (`file.archivia.video`) | scrittura | funzionante |  |
| 15 | Riassumi: video (`file.riassumi.video`) | lettura | parziale | trascrizione con Whisper se installato; senza Whisper solo elenco e metadati |
| 16 | Cerca: download (`file.cerca.download`) | lettura | funzionante |  |
| 17 | Organizza: download (`file.organizza.download`) | scrittura | funzionante |  |
| 18 | Rinomina: download (`file.rinomina.download`) | scrittura | funzionante |  |
| 19 | Archivia: download (`file.archivia.download`) | scrittura | funzionante |  |
| 20 | Riassumi: download (`file.riassumi.download`) | lettura | funzionante |  |
| 21 | Cerca: PDF (`file.cerca.pdf`) | lettura | funzionante |  |
| 22 | Organizza: PDF (`file.organizza.pdf`) | scrittura | funzionante |  |
| 23 | Rinomina: PDF (`file.rinomina.pdf`) | scrittura | funzionante |  |
| 24 | Archivia: PDF (`file.archivia.pdf`) | scrittura | funzionante |  |
| 25 | Riassumi: PDF (`file.riassumi.pdf`) | lettura | parziale | elenco e metadati; il testo dei PDF non viene estratto |
| 26 | Cerca: fogli di calcolo (`file.cerca.fogli_calcolo`) | lettura | funzionante |  |
| 27 | Organizza: fogli di calcolo (`file.organizza.fogli_calcolo`) | scrittura | funzionante |  |
| 28 | Rinomina: fogli di calcolo (`file.rinomina.fogli_calcolo`) | scrittura | funzionante |  |
| 29 | Archivia: fogli di calcolo (`file.archivia.fogli_calcolo`) | scrittura | funzionante |  |
| 30 | Riassumi: fogli di calcolo (`file.riassumi.fogli_calcolo`) | lettura | parziale | elenco e metadati; Excel/ODS non vengono letti (CSV sì per il testo) |
| 31 | Cerca: file audio (`file.cerca.file_audio`) | lettura | funzionante |  |
| 32 | Organizza: file audio (`file.organizza.file_audio`) | scrittura | funzionante |  |
| 33 | Rinomina: file audio (`file.rinomina.file_audio`) | scrittura | funzionante |  |
| 34 | Archivia: file audio (`file.archivia.file_audio`) | scrittura | funzionante |  |
| 35 | Riassumi: file audio (`file.riassumi.file_audio`) | lettura | parziale | trascrizione con Whisper se installato; senza Whisper solo elenco e metadati |
| 36 | Cerca: progetti (`file.cerca.progetti`) | lettura | funzionante |  |
| 37 | Organizza: progetti (`file.organizza.progetti`) | scrittura | funzionante |  |
| 38 | Rinomina: progetti (`file.rinomina.progetti`) | scrittura | funzionante |  |
| 39 | Archivia: progetti (`file.archivia.progetti`) | scrittura | funzionante |  |
| 40 | Riassumi: progetti (`file.riassumi.progetti`) | lettura | funzionante |  |
| 41 | Cerca: file duplicati (`file.cerca.file_duplicati`) | lettura | funzionante |  |
| 42 | Organizza: file duplicati (`file.organizza.file_duplicati`) | scrittura | funzionante |  |
| 43 | Rinomina: file duplicati (`file.rinomina.file_duplicati`) | scrittura | funzionante |  |
| 44 | Archivia: file duplicati (`file.archivia.file_duplicati`) | scrittura | funzionante |  |
| 45 | Riassumi: file duplicati (`file.riassumi.file_duplicati`) | lettura | funzionante |  |
| 46 | Cerca: file vecchi (`file.cerca.file_vecchi`) | lettura | funzionante |  |
| 47 | Organizza: file vecchi (`file.organizza.file_vecchi`) | scrittura | funzionante |  |
| 48 | Rinomina: file vecchi (`file.rinomina.file_vecchi`) | scrittura | funzionante |  |
| 49 | Archivia: file vecchi (`file.archivia.file_vecchi`) | scrittura | funzionante |  |
| 50 | Riassumi: file vecchi (`file.riassumi.file_vecchi`) | lettura | funzionante |  |

## Sistema

| # | Skill | Permesso | Stato | Motivo / nota |
|---:|---|---|---|---|
| 51 | Controlla: CPU (`sistema.controlla.cpu`) | lettura | funzionante |  |
| 52 | Monitora: CPU (`sistema.monitora.cpu`) | lettura | funzionante |  |
| 53 | Ottimizza: CPU (`sistema.ottimizza.cpu`) | admin | parziale | applica solo modifiche sicure con conferma; il resto viene proposto |
| 54 | Diagnostica: CPU (`sistema.diagnostica.cpu`) | lettura | funzionante |  |
| 55 | Crea un report su: CPU (`sistema.report.cpu`) | lettura | funzionante |  |
| 56 | Controlla: GPU (`sistema.controlla.gpu`) | lettura | parziale | dati GPU disponibili solo per chip supportati (NVIDIA/AMD/Intel) |
| 57 | Monitora: GPU (`sistema.monitora.gpu`) | lettura | parziale | dati GPU disponibili solo per chip supportati (NVIDIA/AMD/Intel) |
| 58 | Ottimizza: GPU (`sistema.ottimizza.gpu`) | admin | parziale | dipende dal produttore della GPU (driver e utility dedicate) |
| 59 | Diagnostica: GPU (`sistema.diagnostica.gpu`) | lettura | parziale | dati GPU disponibili solo per chip supportati (NVIDIA/AMD/Intel) |
| 60 | Crea un report su: GPU (`sistema.report.gpu`) | lettura | parziale | dati GPU disponibili solo per chip supportati (NVIDIA/AMD/Intel) |
| 61 | Controlla: RAM (`sistema.controlla.ram`) | lettura | funzionante |  |
| 62 | Monitora: RAM (`sistema.monitora.ram`) | lettura | funzionante |  |
| 63 | Ottimizza: RAM (`sistema.ottimizza.ram`) | admin | parziale | applica solo modifiche sicure con conferma; il resto viene proposto |
| 64 | Diagnostica: RAM (`sistema.diagnostica.ram`) | lettura | funzionante |  |
| 65 | Crea un report su: RAM (`sistema.report.ram`) | lettura | funzionante |  |
| 66 | Controlla: disco (`sistema.controlla.disco`) | lettura | funzionante |  |
| 67 | Monitora: disco (`sistema.monitora.disco`) | lettura | funzionante |  |
| 68 | Ottimizza: disco (`sistema.ottimizza.disco`) | admin | parziale | applica solo modifiche sicure con conferma; il resto viene proposto |
| 69 | Diagnostica: disco (`sistema.diagnostica.disco`) | lettura | funzionante |  |
| 70 | Crea un report su: disco (`sistema.report.disco`) | lettura | funzionante |  |
| 71 | Controlla: temperature (`sistema.controlla.temperature`) | lettura | parziale | molti PC non espongono i sensori di temperatura a Windows |
| 72 | Monitora: temperature (`sistema.monitora.temperature`) | lettura | parziale | molti PC non espongono i sensori di temperatura a Windows |
| 73 | Ottimizza: temperature (`sistema.ottimizza.temperature`) | admin | non fattibile | Windows non offre API ufficiali per ventole, undervolt o aggiornamento driver |
| 74 | Diagnostica: temperature (`sistema.diagnostica.temperature`) | lettura | parziale | molti PC non espongono i sensori di temperatura a Windows |
| 75 | Crea un report su: temperature (`sistema.report.temperature`) | lettura | parziale | molti PC non espongono i sensori di temperatura a Windows |
| 76 | Controlla: rete Wi-Fi (`sistema.controlla.rete_wifi`) | lettura | funzionante |  |
| 77 | Monitora: rete Wi-Fi (`sistema.monitora.rete_wifi`) | lettura | funzionante |  |
| 78 | Ottimizza: rete Wi-Fi (`sistema.ottimizza.rete_wifi`) | admin | parziale | applica solo modifiche sicure con conferma; il resto viene proposto |
| 79 | Diagnostica: rete Wi-Fi (`sistema.diagnostica.rete_wifi`) | lettura | funzionante |  |
| 80 | Crea un report su: rete Wi-Fi (`sistema.report.rete_wifi`) | lettura | funzionante |  |
| 81 | Controlla: batterie delle periferiche (`sistema.controlla.batterie_periferiche`) | lettura | parziale | batteria leggibile solo per alcuni dispositivi Bluetooth/HID |
| 82 | Monitora: batterie delle periferiche (`sistema.monitora.batterie_periferiche`) | lettura | parziale | batteria leggibile solo per alcuni dispositivi Bluetooth/HID |
| 83 | Ottimizza: batterie delle periferiche (`sistema.ottimizza.batterie_periferiche`) | admin | parziale | applica solo modifiche sicure con conferma; il resto viene proposto |
| 84 | Diagnostica: batterie delle periferiche (`sistema.diagnostica.batterie_periferiche`) | lettura | parziale | batteria leggibile solo per alcuni dispositivi Bluetooth/HID |
| 85 | Crea un report su: batterie delle periferiche (`sistema.report.batterie_periferiche`) | lettura | parziale | batteria leggibile solo per alcuni dispositivi Bluetooth/HID |
| 86 | Controlla: programmi all'avvio (`sistema.controlla.programmi_avvio`) | lettura | da fare | fattibile, da implementare |
| 87 | Monitora: programmi all'avvio (`sistema.monitora.programmi_avvio`) | lettura | da fare | fattibile, da implementare |
| 88 | Ottimizza: programmi all'avvio (`sistema.ottimizza.programmi_avvio`) | admin | parziale | applica solo modifiche sicure con conferma; il resto viene proposto |
| 89 | Diagnostica: programmi all'avvio (`sistema.diagnostica.programmi_avvio`) | lettura | da fare | fattibile, da implementare |
| 90 | Crea un report su: programmi all'avvio (`sistema.report.programmi_avvio`) | lettura | da fare | fattibile, da implementare |
| 91 | Controlla: driver (`sistema.controlla.driver`) | lettura | parziale | solo diagnosi in lettura via PnP; nessun aggiornamento automatico |
| 92 | Monitora: driver (`sistema.monitora.driver`) | lettura | parziale | solo diagnosi in lettura via PnP; nessun aggiornamento automatico |
| 93 | Ottimizza: driver (`sistema.ottimizza.driver`) | admin | non fattibile | Windows non offre API ufficiali per ventole, undervolt o aggiornamento driver |
| 94 | Diagnostica: driver (`sistema.diagnostica.driver`) | lettura | parziale | solo diagnosi in lettura via PnP; nessun aggiornamento automatico |
| 95 | Crea un report su: driver (`sistema.report.driver`) | lettura | parziale | solo diagnosi in lettura via PnP; nessun aggiornamento automatico |
| 96 | Controlla: aggiornamenti di Windows (`sistema.controlla.aggiornamenti_windows`) | lettura | parziale | lettura e ricerca tramite API Windows Update; installazione con admin e conferma |
| 97 | Monitora: aggiornamenti di Windows (`sistema.monitora.aggiornamenti_windows`) | lettura | parziale | lettura e ricerca tramite API Windows Update; installazione con admin e conferma |
| 98 | Ottimizza: aggiornamenti di Windows (`sistema.ottimizza.aggiornamenti_windows`) | admin | parziale | installa solo con conferma e diritti admin |
| 99 | Diagnostica: aggiornamenti di Windows (`sistema.diagnostica.aggiornamenti_windows`) | lettura | parziale | lettura e ricerca tramite API Windows Update; installazione con admin e conferma |
| 100 | Crea un report su: aggiornamenti di Windows (`sistema.report.aggiornamenti_windows`) | lettura | parziale | lettura e ricerca tramite API Windows Update; installazione con admin e conferma |

## App e finestre

| # | Skill | Permesso | Stato | Motivo / nota |
|---:|---|---|---|---|
| 101 | Apri: browser (`app.apri.browser`) | azione | funzionante |  |
| 102 | Chiudi: browser (`app.chiudi.browser`) | azione | funzionante |  |
| 103 | Disponi: browser (`app.disponi.browser`) | azione | parziale | spostare le finestre in automatico non è supportato: usa la modalità mani |
| 104 | Salva il layout di: browser (`app.salva_layout.browser`) | scrittura | parziale | salva e riapre le app, non le posizioni delle finestre |
| 105 | Ripristina il layout di: browser (`app.ripristina_layout.browser`) | azione | parziale | salva e riapre le app, non le posizioni delle finestre |
| 106 | Apri: editor di codice (`app.apri.editor_codice`) | azione | funzionante |  |
| 107 | Chiudi: editor di codice (`app.chiudi.editor_codice`) | azione | funzionante |  |
| 108 | Disponi: editor di codice (`app.disponi.editor_codice`) | azione | parziale | spostare le finestre in automatico non è supportato: usa la modalità mani |
| 109 | Salva il layout di: editor di codice (`app.salva_layout.editor_codice`) | scrittura | parziale | salva e riapre le app, non le posizioni delle finestre |
| 110 | Ripristina il layout di: editor di codice (`app.ripristina_layout.editor_codice`) | azione | parziale | salva e riapre le app, non le posizioni delle finestre |
| 111 | Apri: programmi di chat (`app.apri.programmi_chat`) | azione | funzionante |  |
| 112 | Chiudi: programmi di chat (`app.chiudi.programmi_chat`) | azione | funzionante |  |
| 113 | Disponi: programmi di chat (`app.disponi.programmi_chat`) | azione | parziale | spostare le finestre in automatico non è supportato: usa la modalità mani |
| 114 | Salva il layout di: programmi di chat (`app.salva_layout.programmi_chat`) | scrittura | parziale | salva e riapre le app, non le posizioni delle finestre |
| 115 | Ripristina il layout di: programmi di chat (`app.ripristina_layout.programmi_chat`) | azione | parziale | salva e riapre le app, non le posizioni delle finestre |
| 116 | Apri: lettori multimediali (`app.apri.lettori_multimediali`) | azione | funzionante |  |
| 117 | Chiudi: lettori multimediali (`app.chiudi.lettori_multimediali`) | azione | funzionante |  |
| 118 | Disponi: lettori multimediali (`app.disponi.lettori_multimediali`) | azione | parziale | spostare le finestre in automatico non è supportato: usa la modalità mani |
| 119 | Salva il layout di: lettori multimediali (`app.salva_layout.lettori_multimediali`) | scrittura | parziale | salva e riapre le app, non le posizioni delle finestre |
| 120 | Ripristina il layout di: lettori multimediali (`app.ripristina_layout.lettori_multimediali`) | azione | parziale | salva e riapre le app, non le posizioni delle finestre |
| 121 | Apri: giochi (`app.apri.giochi`) | azione | funzionante |  |
| 122 | Chiudi: giochi (`app.chiudi.giochi`) | azione | funzionante |  |
| 123 | Disponi: giochi (`app.disponi.giochi`) | azione | parziale | spostare le finestre in automatico non è supportato: usa la modalità mani |
| 124 | Salva il layout di: giochi (`app.salva_layout.giochi`) | scrittura | parziale | salva e riapre le app, non le posizioni delle finestre |
| 125 | Ripristina il layout di: giochi (`app.ripristina_layout.giochi`) | azione | parziale | salva e riapre le app, non le posizioni delle finestre |
| 126 | Apri: app per studiare (`app.apri.app_studio`) | azione | funzionante |  |
| 127 | Chiudi: app per studiare (`app.chiudi.app_studio`) | azione | funzionante |  |
| 128 | Disponi: app per studiare (`app.disponi.app_studio`) | azione | parziale | spostare le finestre in automatico non è supportato: usa la modalità mani |
| 129 | Salva il layout di: app per studiare (`app.salva_layout.app_studio`) | scrittura | parziale | salva e riapre le app, non le posizioni delle finestre |
| 130 | Ripristina il layout di: app per studiare (`app.ripristina_layout.app_studio`) | azione | parziale | salva e riapre le app, non le posizioni delle finestre |
| 131 | Apri: app per streaming (`app.apri.app_streaming`) | azione | funzionante |  |
| 132 | Chiudi: app per streaming (`app.chiudi.app_streaming`) | azione | funzionante |  |
| 133 | Disponi: app per streaming (`app.disponi.app_streaming`) | azione | parziale | spostare le finestre in automatico non è supportato: usa la modalità mani |
| 134 | Salva il layout di: app per streaming (`app.salva_layout.app_streaming`) | scrittura | parziale | salva e riapre le app, non le posizioni delle finestre |
| 135 | Ripristina il layout di: app per streaming (`app.ripristina_layout.app_streaming`) | azione | parziale | salva e riapre le app, non le posizioni delle finestre |
| 136 | Apri: cartelle (`app.apri.cartelle`) | azione | funzionante |  |
| 137 | Chiudi: cartelle (`app.chiudi.cartelle`) | azione | funzionante |  |
| 138 | Disponi: cartelle (`app.disponi.cartelle`) | azione | parziale | spostare le finestre in automatico non è supportato: usa la modalità mani |
| 139 | Salva il layout di: cartelle (`app.salva_layout.cartelle`) | scrittura | parziale | salva e riapre le app, non le posizioni delle finestre |
| 140 | Ripristina il layout di: cartelle (`app.ripristina_layout.cartelle`) | azione | parziale | salva e riapre le app, non le posizioni delle finestre |
| 141 | Apri: app di lavoro (`app.apri.app_lavoro`) | azione | funzionante |  |
| 142 | Chiudi: app di lavoro (`app.chiudi.app_lavoro`) | azione | funzionante |  |
| 143 | Disponi: app di lavoro (`app.disponi.app_lavoro`) | azione | parziale | spostare le finestre in automatico non è supportato: usa la modalità mani |
| 144 | Salva il layout di: app di lavoro (`app.salva_layout.app_lavoro`) | scrittura | parziale | salva e riapre le app, non le posizioni delle finestre |
| 145 | Ripristina il layout di: app di lavoro (`app.ripristina_layout.app_lavoro`) | azione | parziale | salva e riapre le app, non le posizioni delle finestre |
| 146 | Apri: monitor multipli (`app.apri.monitor_multipli`) | azione | parziale | serve supporto multi-monitor: oggi funziona solo la finestra primaria |
| 147 | Chiudi: monitor multipli (`app.chiudi.monitor_multipli`) | azione | parziale | serve supporto multi-monitor: oggi funziona solo la finestra primaria |
| 148 | Disponi: monitor multipli (`app.disponi.monitor_multipli`) | azione | parziale | serve supporto multi-monitor: oggi funziona solo la finestra primaria |
| 149 | Salva il layout di: monitor multipli (`app.salva_layout.monitor_multipli`) | scrittura | parziale | serve supporto multi-monitor: oggi funziona solo la finestra primaria |
| 150 | Ripristina il layout di: monitor multipli (`app.ripristina_layout.monitor_multipli`) | azione | parziale | serve supporto multi-monitor: oggi funziona solo la finestra primaria |

## Sicurezza e backup

| # | Skill | Permesso | Stato | Motivo / nota |
|---:|---|---|---|---|
| 151 | Controlla: documenti personali (`sicurezza.controlla.documenti_personali`) | lettura | da fare | fattibile, da implementare |
| 152 | Proteggi: documenti personali (`sicurezza.proteggi.documenti_personali`) | scrittura | da fare | fattibile, da implementare |
| 153 | Fai il backup di: documenti personali (`sicurezza.backup.documenti_personali`) | scrittura | funzionante |  |
| 154 | Verifica il ripristino di: documenti personali (`sicurezza.verifica_ripristino.documenti_personali`) | lettura | parziale | prova di ripristino con verifica hash dei file copiati |
| 155 | Avvisa su problemi di: documenti personali (`sicurezza.avvisa.documenti_personali`) | lettura | da fare | fattibile, da implementare |
| 156 | Controlla: foto di famiglia (`sicurezza.controlla.foto_famiglia`) | lettura | da fare | fattibile, da implementare |
| 157 | Proteggi: foto di famiglia (`sicurezza.proteggi.foto_famiglia`) | scrittura | da fare | fattibile, da implementare |
| 158 | Fai il backup di: foto di famiglia (`sicurezza.backup.foto_famiglia`) | scrittura | funzionante |  |
| 159 | Verifica il ripristino di: foto di famiglia (`sicurezza.verifica_ripristino.foto_famiglia`) | lettura | parziale | prova di ripristino con verifica hash dei file copiati |
| 160 | Avvisa su problemi di: foto di famiglia (`sicurezza.avvisa.foto_famiglia`) | lettura | da fare | fattibile, da implementare |
| 161 | Controlla: salvataggi dei giochi (`sicurezza.controlla.salvataggi_giochi`) | lettura | da fare | fattibile, da implementare |
| 162 | Proteggi: salvataggi dei giochi (`sicurezza.proteggi.salvataggi_giochi`) | scrittura | da fare | fattibile, da implementare |
| 163 | Fai il backup di: salvataggi dei giochi (`sicurezza.backup.salvataggi_giochi`) | scrittura | da fare | fattibile, da implementare |
| 164 | Verifica il ripristino di: salvataggi dei giochi (`sicurezza.verifica_ripristino.salvataggi_giochi`) | lettura | parziale | prova di ripristino con verifica hash dei file copiati |
| 165 | Avvisa su problemi di: salvataggi dei giochi (`sicurezza.avvisa.salvataggi_giochi`) | lettura | da fare | fattibile, da implementare |
| 166 | Controlla: progetti di codice (`sicurezza.controlla.progetti_codice`) | lettura | da fare | fattibile, da implementare |
| 167 | Proteggi: progetti di codice (`sicurezza.proteggi.progetti_codice`) | scrittura | da fare | fattibile, da implementare |
| 168 | Fai il backup di: progetti di codice (`sicurezza.backup.progetti_codice`) | scrittura | funzionante |  |
| 169 | Verifica il ripristino di: progetti di codice (`sicurezza.verifica_ripristino.progetti_codice`) | lettura | parziale | prova di ripristino con verifica hash dei file copiati |
| 170 | Avvisa su problemi di: progetti di codice (`sicurezza.avvisa.progetti_codice`) | lettura | da fare | fattibile, da implementare |
| 171 | Controlla: configurazioni (`sicurezza.controlla.configurazioni`) | lettura | da fare | fattibile, da implementare |
| 172 | Proteggi: configurazioni (`sicurezza.proteggi.configurazioni`) | scrittura | da fare | fattibile, da implementare |
| 173 | Fai il backup di: configurazioni (`sicurezza.backup.configurazioni`) | scrittura | da fare | fattibile, da implementare |
| 174 | Verifica il ripristino di: configurazioni (`sicurezza.verifica_ripristino.configurazioni`) | lettura | parziale | prova di ripristino con verifica hash dei file copiati |
| 175 | Avvisa su problemi di: configurazioni (`sicurezza.avvisa.configurazioni`) | lettura | da fare | fattibile, da implementare |
| 176 | Controlla: segnalibri (`sicurezza.controlla.segnalibri`) | lettura | da fare | fattibile, da implementare |
| 177 | Proteggi: segnalibri (`sicurezza.proteggi.segnalibri`) | scrittura | da fare | fattibile, da implementare |
| 178 | Fai il backup di: segnalibri (`sicurezza.backup.segnalibri`) | scrittura | da fare | fattibile, da implementare |
| 179 | Verifica il ripristino di: segnalibri (`sicurezza.verifica_ripristino.segnalibri`) | lettura | parziale | prova di ripristino con verifica hash dei file copiati |
| 180 | Avvisa su problemi di: segnalibri (`sicurezza.avvisa.segnalibri`) | lettura | da fare | fattibile, da implementare |
| 181 | Controlla: chiavi di licenza (`sicurezza.controlla.chiavi_licenza`) | lettura | parziale | copia locale dei file trovati; nessuna cifratura DPAPI automatica |
| 182 | Proteggi: chiavi di licenza (`sicurezza.proteggi.chiavi_licenza`) | scrittura | parziale | copia locale dei file trovati; nessuna cifratura DPAPI automatica |
| 183 | Fai il backup di: chiavi di licenza (`sicurezza.backup.chiavi_licenza`) | scrittura | parziale | copia locale dei file trovati; nessuna cifratura DPAPI automatica |
| 184 | Verifica il ripristino di: chiavi di licenza (`sicurezza.verifica_ripristino.chiavi_licenza`) | lettura | parziale | copia locale dei file trovati; nessuna cifratura DPAPI automatica |
| 185 | Avvisa su problemi di: chiavi di licenza (`sicurezza.avvisa.chiavi_licenza`) | lettura | parziale | copia locale dei file trovati; nessuna cifratura DPAPI automatica |
| 186 | Controlla: codici di recupero (`sicurezza.controlla.codici_recupero`) | lettura | parziale | copia locale dei file trovati; nessuna cifratura DPAPI automatica |
| 187 | Proteggi: codici di recupero (`sicurezza.proteggi.codici_recupero`) | scrittura | parziale | copia locale dei file trovati; nessuna cifratura DPAPI automatica |
| 188 | Fai il backup di: codici di recupero (`sicurezza.backup.codici_recupero`) | scrittura | parziale | copia locale dei file trovati; nessuna cifratura DPAPI automatica |
| 189 | Verifica il ripristino di: codici di recupero (`sicurezza.verifica_ripristino.codici_recupero`) | lettura | parziale | copia locale dei file trovati; nessuna cifratura DPAPI automatica |
| 190 | Avvisa su problemi di: codici di recupero (`sicurezza.avvisa.codici_recupero`) | lettura | parziale | copia locale dei file trovati; nessuna cifratura DPAPI automatica |
| 191 | Controlla: unità esterne (`sicurezza.controlla.unita_esterne`) | lettura | parziale | backup con limite di dimensione e solo dai dischi rimovibili leggibili |
| 192 | Proteggi: unità esterne (`sicurezza.proteggi.unita_esterne`) | scrittura | parziale | backup con limite di dimensione e solo dai dischi rimovibili leggibili |
| 193 | Fai il backup di: unità esterne (`sicurezza.backup.unita_esterne`) | scrittura | parziale | backup con limite di dimensione e solo dai dischi rimovibili leggibili |
| 194 | Verifica il ripristino di: unità esterne (`sicurezza.verifica_ripristino.unita_esterne`) | lettura | parziale | backup con limite di dimensione e solo dai dischi rimovibili leggibili |
| 195 | Avvisa su problemi di: unità esterne (`sicurezza.avvisa.unita_esterne`) | lettura | parziale | backup con limite di dimensione e solo dai dischi rimovibili leggibili |
| 196 | Controlla: cartelle cloud (`sicurezza.controlla.cartelle_cloud`) | lettura | parziale | le cartelle cloud si copiano in locale; il sync del provider non ha API standard |
| 197 | Proteggi: cartelle cloud (`sicurezza.proteggi.cartelle_cloud`) | scrittura | parziale | le cartelle cloud si copiano in locale; il sync del provider non ha API standard |
| 198 | Fai il backup di: cartelle cloud (`sicurezza.backup.cartelle_cloud`) | scrittura | parziale | le cartelle cloud si copiano in locale; il sync del provider non ha API standard |
| 199 | Verifica il ripristino di: cartelle cloud (`sicurezza.verifica_ripristino.cartelle_cloud`) | lettura | parziale | le cartelle cloud si copiano in locale; il sync del provider non ha API standard |
| 200 | Avvisa su problemi di: cartelle cloud (`sicurezza.avvisa.cartelle_cloud`) | lettura | parziale | le cartelle cloud si copiano in locale; il sync del provider non ha API standard |

## Gaming

| # | Skill | Permesso | Stato | Motivo / nota |
|---:|---|---|---|---|
| 201 | Avvia: libreria Steam (`gaming.avvia.libreria_steam`) | azione | parziale | avvio tramite launcher ufficiale; nessuna API per controllare il gioco |
| 202 | Aggiorna: libreria Steam (`gaming.aggiorna.libreria_steam`) | azione | parziale | avvia il launcher o l'update ufficiale; nessuna API di installazione |
| 203 | Monitora: libreria Steam (`gaming.monitora.libreria_steam`) | lettura | parziale | rileva processo e tempo di gioco; niente overlay dentro il gioco |
| 204 | Organizza: libreria Steam (`gaming.organizza.libreria_steam`) | scrittura | parziale | solo file e configurazioni locali; nessuna modifica ai giochi |
| 205 | Crea un profilo per: libreria Steam (`gaming.crea_profilo.libreria_steam`) | scrittura | parziale | profilo di avvio/configurazione locale; niente profili di gioco via API |
| 206 | Avvia: Valorant (`gaming.avvia.valorant`) | azione | parziale | avvio tramite launcher ufficiale; nessuna API per controllare il gioco |
| 207 | Aggiorna: Valorant (`gaming.aggiorna.valorant`) | azione | parziale | avvia il launcher o l'update ufficiale; nessuna API di installazione |
| 208 | Monitora: Valorant (`gaming.monitora.valorant`) | lettura | parziale | rileva processo e tempo di gioco; niente overlay dentro il gioco |
| 209 | Organizza: Valorant (`gaming.organizza.valorant`) | scrittura | parziale | solo file e configurazioni locali; nessuna modifica ai giochi |
| 210 | Crea un profilo per: Valorant (`gaming.crea_profilo.valorant`) | scrittura | parziale | profilo di avvio/configurazione locale; niente profili di gioco via API |
| 211 | Avvia: Rocket League (`gaming.avvia.rocket_league`) | azione | parziale | avvio tramite launcher ufficiale; nessuna API per controllare il gioco |
| 212 | Aggiorna: Rocket League (`gaming.aggiorna.rocket_league`) | azione | parziale | avvia il launcher o l'update ufficiale; nessuna API di installazione |
| 213 | Monitora: Rocket League (`gaming.monitora.rocket_league`) | lettura | parziale | rileva processo e tempo di gioco; niente overlay dentro il gioco |
| 214 | Organizza: Rocket League (`gaming.organizza.rocket_league`) | scrittura | parziale | solo file e configurazioni locali; nessuna modifica ai giochi |
| 215 | Crea un profilo per: Rocket League (`gaming.crea_profilo.rocket_league`) | scrittura | parziale | profilo di avvio/configurazione locale; niente profili di gioco via API |
| 216 | Avvia: Warframe (`gaming.avvia.warframe`) | azione | parziale | avvio tramite launcher ufficiale; nessuna API per controllare il gioco |
| 217 | Aggiorna: Warframe (`gaming.aggiorna.warframe`) | azione | parziale | avvia il launcher o l'update ufficiale; nessuna API di installazione |
| 218 | Monitora: Warframe (`gaming.monitora.warframe`) | lettura | parziale | rileva processo e tempo di gioco; niente overlay dentro il gioco |
| 219 | Organizza: Warframe (`gaming.organizza.warframe`) | scrittura | parziale | solo file e configurazioni locali; nessuna modifica ai giochi |
| 220 | Crea un profilo per: Warframe (`gaming.crea_profilo.warframe`) | scrittura | parziale | profilo di avvio/configurazione locale; niente profili di gioco via API |
| 221 | Avvia: The Division 2 (`gaming.avvia.the_division_2`) | azione | parziale | avvio tramite launcher ufficiale; nessuna API per controllare il gioco |
| 222 | Aggiorna: The Division 2 (`gaming.aggiorna.the_division_2`) | azione | parziale | avvia il launcher o l'update ufficiale; nessuna API di installazione |
| 223 | Monitora: The Division 2 (`gaming.monitora.the_division_2`) | lettura | parziale | rileva processo e tempo di gioco; niente overlay dentro il gioco |
| 224 | Organizza: The Division 2 (`gaming.organizza.the_division_2`) | scrittura | parziale | solo file e configurazioni locali; nessuna modifica ai giochi |
| 225 | Crea un profilo per: The Division 2 (`gaming.crea_profilo.the_division_2`) | scrittura | parziale | profilo di avvio/configurazione locale; niente profili di gioco via API |
| 226 | Avvia: Gray Zone Warfare (`gaming.avvia.gray_zone_warfare`) | azione | parziale | avvio tramite launcher ufficiale; nessuna API per controllare il gioco |
| 227 | Aggiorna: Gray Zone Warfare (`gaming.aggiorna.gray_zone_warfare`) | azione | parziale | avvia il launcher o l'update ufficiale; nessuna API di installazione |
| 228 | Monitora: Gray Zone Warfare (`gaming.monitora.gray_zone_warfare`) | lettura | parziale | rileva processo e tempo di gioco; niente overlay dentro il gioco |
| 229 | Organizza: Gray Zone Warfare (`gaming.organizza.gray_zone_warfare`) | scrittura | parziale | solo file e configurazioni locali; nessuna modifica ai giochi |
| 230 | Crea un profilo per: Gray Zone Warfare (`gaming.crea_profilo.gray_zone_warfare`) | scrittura | parziale | profilo di avvio/configurazione locale; niente profili di gioco via API |
| 231 | Avvia: Minecraft (`gaming.avvia.minecraft`) | azione | parziale | avvio tramite launcher ufficiale; nessuna API per controllare il gioco |
| 232 | Aggiorna: Minecraft (`gaming.aggiorna.minecraft`) | azione | parziale | avvia il launcher o l'update ufficiale; nessuna API di installazione |
| 233 | Monitora: Minecraft (`gaming.monitora.minecraft`) | lettura | parziale | rileva processo e tempo di gioco; niente overlay dentro il gioco |
| 234 | Organizza: Minecraft (`gaming.organizza.minecraft`) | scrittura | parziale | solo file e configurazioni locali; nessuna modifica ai giochi |
| 235 | Crea un profilo per: Minecraft (`gaming.crea_profilo.minecraft`) | scrittura | parziale | profilo di avvio/configurazione locale; niente profili di gioco via API |
| 236 | Avvia: clip di gioco (`gaming.avvia.clip_gioco`) | azione | parziale | apre Game Bar di Windows; la registrazione resta manuale |
| 237 | Aggiorna: clip di gioco (`gaming.aggiorna.clip_gioco`) | azione | parziale | avvia il launcher o l'update ufficiale; nessuna API di installazione |
| 238 | Monitora: clip di gioco (`gaming.monitora.clip_gioco`) | lettura | parziale | controlla solo se Game Bar è aperta; la registrazione resta manuale |
| 239 | Organizza: clip di gioco (`gaming.organizza.clip_gioco`) | scrittura | parziale | solo elenco di file locali; nessuna modifica ai giochi |
| 240 | Crea un profilo per: clip di gioco (`gaming.crea_profilo.clip_gioco`) | scrittura | parziale | salva un profilo in locale; non configura Game Bar |
| 241 | Avvia: mod (`gaming.avvia.mod`) | azione | parziale | apre pannello o configurazione; nessuna API ufficiale |
| 242 | Aggiorna: mod (`gaming.aggiorna.mod`) | azione | parziale | avvia il launcher o l'update ufficiale; nessuna API di installazione |
| 243 | Monitora: mod (`gaming.monitora.mod`) | lettura | parziale | rileva processo e tempo di gioco; niente overlay dentro il gioco |
| 244 | Organizza: mod (`gaming.organizza.mod`) | scrittura | parziale | solo elenco di file locali; nessuna modifica ai giochi |
| 245 | Crea un profilo per: mod (`gaming.crea_profilo.mod`) | scrittura | parziale | profilo di avvio/configurazione locale; niente profili di gioco via API |
| 246 | Avvia: periferiche da gioco (`gaming.avvia.periferiche_gioco`) | azione | parziale | apre pannello o configurazione; nessuna API ufficiale |
| 247 | Aggiorna: periferiche da gioco (`gaming.aggiorna.periferiche_gioco`) | azione | parziale | avvia il launcher o l'update ufficiale; nessuna API di installazione |
| 248 | Monitora: periferiche da gioco (`gaming.monitora.periferiche_gioco`) | lettura | parziale | rileva processo e tempo di gioco; niente overlay dentro il gioco |
| 249 | Organizza: periferiche da gioco (`gaming.organizza.periferiche_gioco`) | scrittura | parziale | solo file e configurazioni locali; nessuna modifica ai giochi |
| 250 | Crea un profilo per: periferiche da gioco (`gaming.crea_profilo.periferiche_gioco`) | scrittura | parziale | profilo di avvio/configurazione locale; niente profili di gioco via API |

## Instagram

| # | Skill | Permesso | Stato | Motivo / nota |
|---:|---|---|---|---|
| 251 | Prepara bozze per: post (`instagram.bozze.post`) | scrittura | da fare | fattibile, da implementare |
| 252 | Pianifica: post (`instagram.pianifica.post`) | scrittura | da fare | fattibile, da implementare |
| 253 | Analizza: post (`instagram.analizza.post`) | esterna | parziale | API Instagram non attiva: analizza solo il testo fornito o export manuale |
| 254 | Organizza: post (`instagram.organizza.post`) | scrittura | da fare | fattibile, da implementare |
| 255 | Suggerisci idee per: post (`instagram.idee.post`) | scrittura | da fare | fattibile, da implementare |
| 256 | Prepara bozze per: storie (`instagram.bozze.storie`) | scrittura | da fare | fattibile, da implementare |
| 257 | Pianifica: storie (`instagram.pianifica.storie`) | scrittura | da fare | fattibile, da implementare |
| 258 | Analizza: storie (`instagram.analizza.storie`) | esterna | parziale | API Instagram non attiva: analizza solo il testo fornito o export manuale |
| 259 | Organizza: storie (`instagram.organizza.storie`) | scrittura | da fare | fattibile, da implementare |
| 260 | Suggerisci idee per: storie (`instagram.idee.storie`) | scrittura | da fare | fattibile, da implementare |
| 261 | Prepara bozze per: reel (`instagram.bozze.reel`) | scrittura | da fare | fattibile, da implementare |
| 262 | Pianifica: reel (`instagram.pianifica.reel`) | scrittura | da fare | fattibile, da implementare |
| 263 | Analizza: reel (`instagram.analizza.reel`) | esterna | parziale | API Instagram non attiva: analizza solo il testo fornito o export manuale |
| 264 | Organizza: reel (`instagram.organizza.reel`) | scrittura | da fare | fattibile, da implementare |
| 265 | Suggerisci idee per: reel (`instagram.idee.reel`) | scrittura | da fare | fattibile, da implementare |
| 266 | Prepara bozze per: didascalie (`instagram.bozze.didascalie`) | scrittura | da fare | fattibile, da implementare |
| 267 | Pianifica: didascalie (`instagram.pianifica.didascalie`) | scrittura | da fare | fattibile, da implementare |
| 268 | Analizza: didascalie (`instagram.analizza.didascalie`) | esterna | parziale | API Instagram non attiva: analizza solo il testo fornito o export manuale |
| 269 | Organizza: didascalie (`instagram.organizza.didascalie`) | scrittura | da fare | fattibile, da implementare |
| 270 | Suggerisci idee per: didascalie (`instagram.idee.didascalie`) | scrittura | da fare | fattibile, da implementare |
| 271 | Prepara bozze per: hashtag (`instagram.bozze.hashtag`) | scrittura | da fare | fattibile, da implementare |
| 272 | Pianifica: hashtag (`instagram.pianifica.hashtag`) | scrittura | da fare | fattibile, da implementare |
| 273 | Analizza: hashtag (`instagram.analizza.hashtag`) | esterna | parziale | API Instagram non attiva: analizza solo il testo fornito o export manuale |
| 274 | Organizza: hashtag (`instagram.organizza.hashtag`) | scrittura | da fare | fattibile, da implementare |
| 275 | Suggerisci idee per: hashtag (`instagram.idee.hashtag`) | scrittura | da fare | fattibile, da implementare |
| 276 | Prepara bozze per: risposte ai commenti (`instagram.bozze.risposte_commenti`) | scrittura | parziale | serve l API Instagram (non attivata): salva solo bozze di risposta da testo |
| 277 | Pianifica: risposte ai commenti (`instagram.pianifica.risposte_commenti`) | scrittura | parziale | serve l API Instagram (non attivata): salva solo bozze di risposta da testo |
| 278 | Analizza: risposte ai commenti (`instagram.analizza.risposte_commenti`) | esterna | parziale | API Instagram non attiva: analizza solo il testo fornito o export manuale |
| 279 | Organizza: risposte ai commenti (`instagram.organizza.risposte_commenti`) | scrittura | parziale | serve l API Instagram (non attivata): salva solo bozze di risposta da testo |
| 280 | Suggerisci idee per: risposte ai commenti (`instagram.idee.risposte_commenti`) | scrittura | parziale | serve l API Instagram (non attivata): salva solo bozze di risposta da testo |
| 281 | Prepara bozze per: risposte ai messaggi (`instagram.bozze.risposte_messaggi`) | scrittura | parziale | serve l API Instagram (non attivata): salva solo bozze di risposta da testo |
| 282 | Pianifica: risposte ai messaggi (`instagram.pianifica.risposte_messaggi`) | scrittura | parziale | serve l API Instagram (non attivata): salva solo bozze di risposta da testo |
| 283 | Analizza: risposte ai messaggi (`instagram.analizza.risposte_messaggi`) | esterna | parziale | API Instagram non attiva: analizza solo il testo fornito o export manuale |
| 284 | Organizza: risposte ai messaggi (`instagram.organizza.risposte_messaggi`) | scrittura | parziale | serve l API Instagram (non attivata): salva solo bozze di risposta da testo |
| 285 | Suggerisci idee per: risposte ai messaggi (`instagram.idee.risposte_messaggi`) | scrittura | parziale | serve l API Instagram (non attivata): salva solo bozze di risposta da testo |
| 286 | Prepara bozze per: contenuti salvati (`instagram.bozze.contenuti_salvati`) | scrittura | da fare | fattibile, da implementare |
| 287 | Pianifica: contenuti salvati (`instagram.pianifica.contenuti_salvati`) | scrittura | da fare | fattibile, da implementare |
| 288 | Analizza: contenuti salvati (`instagram.analizza.contenuti_salvati`) | esterna | parziale | API Instagram non attiva: analizza solo il testo fornito o export manuale |
| 289 | Organizza: contenuti salvati (`instagram.organizza.contenuti_salvati`) | scrittura | da fare | fattibile, da implementare |
| 290 | Suggerisci idee per: contenuti salvati (`instagram.idee.contenuti_salvati`) | scrittura | da fare | fattibile, da implementare |
| 291 | Prepara bozze per: statistiche (`instagram.bozze.statistiche`) | scrittura | parziale | API Instagram non attiva: salva solo note e bozze |
| 292 | Pianifica: statistiche (`instagram.pianifica.statistiche`) | scrittura | parziale | API Instagram non attiva: salva solo note e bozze |
| 293 | Analizza: statistiche (`instagram.analizza.statistiche`) | esterna | parziale | API Instagram non attiva: analizza solo il testo fornito o export manuale |
| 294 | Organizza: statistiche (`instagram.organizza.statistiche`) | scrittura | parziale | API Instagram non attiva: salva solo note e bozze |
| 295 | Suggerisci idee per: statistiche (`instagram.idee.statistiche`) | scrittura | parziale | API Instagram non attiva: salva solo note e bozze |
| 296 | Prepara bozze per: calendario editoriale (`instagram.bozze.calendario_editoriale`) | scrittura | da fare | fattibile, da implementare |
| 297 | Pianifica: calendario editoriale (`instagram.pianifica.calendario_editoriale`) | scrittura | da fare | fattibile, da implementare |
| 298 | Analizza: calendario editoriale (`instagram.analizza.calendario_editoriale`) | esterna | da fare | fattibile, da implementare |
| 299 | Organizza: calendario editoriale (`instagram.organizza.calendario_editoriale`) | scrittura | da fare | fattibile, da implementare |
| 300 | Suggerisci idee per: calendario editoriale (`instagram.idee.calendario_editoriale`) | scrittura | da fare | fattibile, da implementare |

## TikTok e YouTube

| # | Skill | Permesso | Stato | Motivo / nota |
|---:|---|---|---|---|
| 301 | Scrivi: script video (`video_social.scrivi.script_video`) | scrittura | funzionante |  |
| 302 | Pianifica: script video (`video_social.pianifica.script_video`) | scrittura | da fare | fattibile, da implementare |
| 303 | Analizza: script video (`video_social.analizza.script_video`) | esterna | da fare | fattibile, da implementare |
| 304 | Migliora: script video (`video_social.migliora.script_video`) | scrittura | da fare | fattibile, da implementare |
| 305 | Archivia: script video (`video_social.archivia.script_video`) | scrittura | da fare | fattibile, da implementare |
| 306 | Scrivi: titoli (`video_social.scrivi.titoli`) | scrittura | da fare | fattibile, da implementare |
| 307 | Pianifica: titoli (`video_social.pianifica.titoli`) | scrittura | da fare | fattibile, da implementare |
| 308 | Analizza: titoli (`video_social.analizza.titoli`) | esterna | da fare | fattibile, da implementare |
| 309 | Migliora: titoli (`video_social.migliora.titoli`) | scrittura | da fare | fattibile, da implementare |
| 310 | Archivia: titoli (`video_social.archivia.titoli`) | scrittura | da fare | fattibile, da implementare |
| 311 | Scrivi: descrizioni (`video_social.scrivi.descrizioni`) | scrittura | da fare | fattibile, da implementare |
| 312 | Pianifica: descrizioni (`video_social.pianifica.descrizioni`) | scrittura | da fare | fattibile, da implementare |
| 313 | Analizza: descrizioni (`video_social.analizza.descrizioni`) | esterna | da fare | fattibile, da implementare |
| 314 | Migliora: descrizioni (`video_social.migliora.descrizioni`) | scrittura | da fare | fattibile, da implementare |
| 315 | Archivia: descrizioni (`video_social.archivia.descrizioni`) | scrittura | da fare | fattibile, da implementare |
| 316 | Scrivi: idee per miniature (`video_social.scrivi.idee_miniature`) | scrittura | da fare | fattibile, da implementare |
| 317 | Pianifica: idee per miniature (`video_social.pianifica.idee_miniature`) | scrittura | da fare | fattibile, da implementare |
| 318 | Analizza: idee per miniature (`video_social.analizza.idee_miniature`) | esterna | da fare | fattibile, da implementare |
| 319 | Migliora: idee per miniature (`video_social.migliora.idee_miniature`) | scrittura | da fare | fattibile, da implementare |
| 320 | Archivia: idee per miniature (`video_social.archivia.idee_miniature`) | scrittura | da fare | fattibile, da implementare |
| 321 | Scrivi: sottotitoli (`video_social.scrivi.sottotitoli`) | scrittura | da fare | fattibile, da implementare |
| 322 | Pianifica: sottotitoli (`video_social.pianifica.sottotitoli`) | scrittura | da fare | fattibile, da implementare |
| 323 | Analizza: sottotitoli (`video_social.analizza.sottotitoli`) | esterna | da fare | fattibile, da implementare |
| 324 | Migliora: sottotitoli (`video_social.migliora.sottotitoli`) | scrittura | da fare | fattibile, da implementare |
| 325 | Archivia: sottotitoli (`video_social.archivia.sottotitoli`) | scrittura | da fare | fattibile, da implementare |
| 326 | Scrivi: short (`video_social.scrivi.short`) | scrittura | da fare | fattibile, da implementare |
| 327 | Pianifica: short (`video_social.pianifica.short`) | scrittura | da fare | fattibile, da implementare |
| 328 | Analizza: short (`video_social.analizza.short`) | esterna | da fare | fattibile, da implementare |
| 329 | Migliora: short (`video_social.migliora.short`) | scrittura | da fare | fattibile, da implementare |
| 330 | Archivia: short (`video_social.archivia.short`) | scrittura | da fare | fattibile, da implementare |
| 331 | Scrivi: playlist (`video_social.scrivi.playlist`) | scrittura | da fare | fattibile, da implementare |
| 332 | Pianifica: playlist (`video_social.pianifica.playlist`) | scrittura | da fare | fattibile, da implementare |
| 333 | Analizza: playlist (`video_social.analizza.playlist`) | esterna | da fare | fattibile, da implementare |
| 334 | Migliora: playlist (`video_social.migliora.playlist`) | scrittura | da fare | fattibile, da implementare |
| 335 | Archivia: playlist (`video_social.archivia.playlist`) | scrittura | da fare | fattibile, da implementare |
| 336 | Scrivi: statistiche video (`video_social.scrivi.statistiche_video`) | scrittura | parziale | YouTube via API Google se collegato; TikTok non supportato |
| 337 | Pianifica: statistiche video (`video_social.pianifica.statistiche_video`) | scrittura | parziale | YouTube via API Google se collegato; TikTok non supportato |
| 338 | Analizza: statistiche video (`video_social.analizza.statistiche_video`) | esterna | parziale | YouTube via API Google se collegato; TikTok non supportato |
| 339 | Migliora: statistiche video (`video_social.migliora.statistiche_video`) | scrittura | parziale | YouTube via API Google se collegato; TikTok non supportato |
| 340 | Archivia: statistiche video (`video_social.archivia.statistiche_video`) | scrittura | parziale | YouTube via API Google se collegato; TikTok non supportato |
| 341 | Scrivi: risposte ai commenti (`video_social.scrivi.risposte_commenti`) | scrittura | parziale | serve l API commenti di YouTube (non attiva): salva bozze da testo |
| 342 | Pianifica: risposte ai commenti (`video_social.pianifica.risposte_commenti`) | scrittura | parziale | serve l API commenti di YouTube (non attiva): salva bozze da testo |
| 343 | Analizza: risposte ai commenti (`video_social.analizza.risposte_commenti`) | esterna | parziale | serve l API commenti di YouTube (non attiva): salva bozze da testo |
| 344 | Migliora: risposte ai commenti (`video_social.migliora.risposte_commenti`) | scrittura | parziale | serve l API commenti di YouTube (non attiva): salva bozze da testo |
| 345 | Archivia: risposte ai commenti (`video_social.archivia.risposte_commenti`) | scrittura | parziale | serve l API commenti di YouTube (non attiva): salva bozze da testo |
| 346 | Scrivi: scalette live (`video_social.scrivi.scalette_live`) | scrittura | da fare | fattibile, da implementare |
| 347 | Pianifica: scalette live (`video_social.pianifica.scalette_live`) | scrittura | da fare | fattibile, da implementare |
| 348 | Analizza: scalette live (`video_social.analizza.scalette_live`) | esterna | da fare | fattibile, da implementare |
| 349 | Migliora: scalette live (`video_social.migliora.scalette_live`) | scrittura | da fare | fattibile, da implementare |
| 350 | Archivia: scalette live (`video_social.archivia.scalette_live`) | scrittura | da fare | fattibile, da implementare |

## Discord e messaggi

| # | Skill | Permesso | Stato | Motivo / nota |
|---:|---|---|---|---|
| 351 | Riassumi: messaggi Discord (`messaggi.riassumi.messaggi_discord`) | lettura | parziale | serve un bot Discord ufficiale (non ancora collegato); elabora il testo incollato o esportato |
| 352 | Filtra: messaggi Discord (`messaggi.filtra.messaggi_discord`) | lettura | parziale | serve un bot Discord ufficiale (non ancora collegato); elabora il testo incollato o esportato |
| 353 | Cerca in: messaggi Discord (`messaggi.cerca.messaggi_discord`) | lettura | parziale | serve un bot Discord ufficiale (non ancora collegato); elabora il testo incollato o esportato |
| 354 | Prepara risposte per: messaggi Discord (`messaggi.prepara_risposte.messaggi_discord`) | scrittura | parziale | serve un bot Discord ufficiale (non ancora collegato); elabora il testo incollato o esportato |
| 355 | Crea promemoria da: messaggi Discord (`messaggi.promemoria.messaggi_discord`) | scrittura | parziale | serve un bot Discord ufficiale (non ancora collegato); elabora il testo incollato o esportato |
| 356 | Riassumi: server Discord (`messaggi.riassumi.server_discord`) | lettura | parziale | serve un bot Discord ufficiale (non ancora collegato); elabora il testo incollato o esportato |
| 357 | Filtra: server Discord (`messaggi.filtra.server_discord`) | lettura | parziale | serve un bot Discord ufficiale (non ancora collegato); elabora il testo incollato o esportato |
| 358 | Cerca in: server Discord (`messaggi.cerca.server_discord`) | lettura | parziale | serve un bot Discord ufficiale (non ancora collegato); elabora il testo incollato o esportato |
| 359 | Prepara risposte per: server Discord (`messaggi.prepara_risposte.server_discord`) | scrittura | parziale | serve un bot Discord ufficiale (non ancora collegato); elabora il testo incollato o esportato |
| 360 | Crea promemoria da: server Discord (`messaggi.promemoria.server_discord`) | scrittura | parziale | serve un bot Discord ufficiale (non ancora collegato); elabora il testo incollato o esportato |
| 361 | Riassumi: menzioni (`messaggi.riassumi.menzioni`) | lettura | parziale | serve un bot Discord ufficiale (non ancora collegato); elabora il testo incollato o esportato |
| 362 | Filtra: menzioni (`messaggi.filtra.menzioni`) | lettura | parziale | serve un bot Discord ufficiale (non ancora collegato); elabora il testo incollato o esportato |
| 363 | Cerca in: menzioni (`messaggi.cerca.menzioni`) | lettura | parziale | serve un bot Discord ufficiale (non ancora collegato); elabora il testo incollato o esportato |
| 364 | Prepara risposte per: menzioni (`messaggi.prepara_risposte.menzioni`) | scrittura | parziale | serve un bot Discord ufficiale (non ancora collegato); elabora il testo incollato o esportato |
| 365 | Crea promemoria da: menzioni (`messaggi.promemoria.menzioni`) | scrittura | parziale | serve un bot Discord ufficiale (non ancora collegato); elabora il testo incollato o esportato |
| 366 | Riassumi: canali annunci (`messaggi.riassumi.canali_annunci`) | lettura | parziale | serve un bot Discord ufficiale (non ancora collegato); elabora il testo incollato o esportato |
| 367 | Filtra: canali annunci (`messaggi.filtra.canali_annunci`) | lettura | parziale | serve un bot Discord ufficiale (non ancora collegato); elabora il testo incollato o esportato |
| 368 | Cerca in: canali annunci (`messaggi.cerca.canali_annunci`) | lettura | parziale | serve un bot Discord ufficiale (non ancora collegato); elabora il testo incollato o esportato |
| 369 | Prepara risposte per: canali annunci (`messaggi.prepara_risposte.canali_annunci`) | scrittura | parziale | serve un bot Discord ufficiale (non ancora collegato); elabora il testo incollato o esportato |
| 370 | Crea promemoria da: canali annunci (`messaggi.promemoria.canali_annunci`) | scrittura | parziale | serve un bot Discord ufficiale (non ancora collegato); elabora il testo incollato o esportato |
| 371 | Riassumi: chat Telegram (`messaggi.riassumi.chat_telegram`) | lettura | parziale | serve un bot Telegram ufficiale (non ancora collegato); elabora il testo incollato o esportato |
| 372 | Filtra: chat Telegram (`messaggi.filtra.chat_telegram`) | lettura | parziale | serve un bot Telegram ufficiale (non ancora collegato); elabora il testo incollato o esportato |
| 373 | Cerca in: chat Telegram (`messaggi.cerca.chat_telegram`) | lettura | parziale | serve un bot Telegram ufficiale (non ancora collegato); elabora il testo incollato o esportato |
| 374 | Prepara risposte per: chat Telegram (`messaggi.prepara_risposte.chat_telegram`) | scrittura | parziale | serve un bot Telegram ufficiale (non ancora collegato); elabora il testo incollato o esportato |
| 375 | Crea promemoria da: chat Telegram (`messaggi.promemoria.chat_telegram`) | scrittura | parziale | serve un bot Telegram ufficiale (non ancora collegato); elabora il testo incollato o esportato |
| 376 | Riassumi: chat WhatsApp (`messaggi.riassumi.chat_whatsapp`) | lettura | parziale | solo WhatsApp Business API, mai account personale; elabora il testo incollato o esportato |
| 377 | Filtra: chat WhatsApp (`messaggi.filtra.chat_whatsapp`) | lettura | parziale | solo WhatsApp Business API, mai account personale; elabora il testo incollato o esportato |
| 378 | Cerca in: chat WhatsApp (`messaggi.cerca.chat_whatsapp`) | lettura | parziale | solo WhatsApp Business API, mai account personale; elabora il testo incollato o esportato |
| 379 | Prepara risposte per: chat WhatsApp (`messaggi.prepara_risposte.chat_whatsapp`) | scrittura | parziale | solo WhatsApp Business API, mai account personale; elabora il testo incollato o esportato |
| 380 | Crea promemoria da: chat WhatsApp (`messaggi.promemoria.chat_whatsapp`) | scrittura | parziale | solo WhatsApp Business API, mai account personale; elabora il testo incollato o esportato |
| 381 | Riassumi: messaggi diretti (`messaggi.riassumi.messaggi_diretti`) | lettura | parziale | serve bot/API ufficiale; mai account personale; elabora il testo incollato o esportato |
| 382 | Filtra: messaggi diretti (`messaggi.filtra.messaggi_diretti`) | lettura | parziale | serve bot/API ufficiale; mai account personale; elabora il testo incollato o esportato |
| 383 | Cerca in: messaggi diretti (`messaggi.cerca.messaggi_diretti`) | lettura | parziale | serve bot/API ufficiale; mai account personale; elabora il testo incollato o esportato |
| 384 | Prepara risposte per: messaggi diretti (`messaggi.prepara_risposte.messaggi_diretti`) | scrittura | parziale | serve bot/API ufficiale; mai account personale; elabora il testo incollato o esportato |
| 385 | Crea promemoria da: messaggi diretti (`messaggi.promemoria.messaggi_diretti`) | scrittura | parziale | serve bot/API ufficiale; mai account personale; elabora il testo incollato o esportato |
| 386 | Riassumi: inviti (`messaggi.riassumi.inviti`) | lettura | parziale | serve un bot Discord ufficiale (non ancora collegato); elabora il testo incollato o esportato |
| 387 | Filtra: inviti (`messaggi.filtra.inviti`) | lettura | parziale | serve un bot Discord ufficiale (non ancora collegato); elabora il testo incollato o esportato |
| 388 | Cerca in: inviti (`messaggi.cerca.inviti`) | lettura | parziale | serve un bot Discord ufficiale (non ancora collegato); elabora il testo incollato o esportato |
| 389 | Prepara risposte per: inviti (`messaggi.prepara_risposte.inviti`) | scrittura | parziale | serve un bot Discord ufficiale (non ancora collegato); elabora il testo incollato o esportato |
| 390 | Crea promemoria da: inviti (`messaggi.promemoria.inviti`) | scrittura | parziale | serve un bot Discord ufficiale (non ancora collegato); elabora il testo incollato o esportato |
| 391 | Riassumi: sondaggi (`messaggi.riassumi.sondaggi`) | lettura | parziale | serve un bot Discord ufficiale (non ancora collegato); elabora il testo incollato o esportato |
| 392 | Filtra: sondaggi (`messaggi.filtra.sondaggi`) | lettura | parziale | serve un bot Discord ufficiale (non ancora collegato); elabora il testo incollato o esportato |
| 393 | Cerca in: sondaggi (`messaggi.cerca.sondaggi`) | lettura | parziale | serve un bot Discord ufficiale (non ancora collegato); elabora il testo incollato o esportato |
| 394 | Prepara risposte per: sondaggi (`messaggi.prepara_risposte.sondaggi`) | scrittura | parziale | serve un bot Discord ufficiale (non ancora collegato); elabora il testo incollato o esportato |
| 395 | Crea promemoria da: sondaggi (`messaggi.promemoria.sondaggi`) | scrittura | parziale | serve un bot Discord ufficiale (non ancora collegato); elabora il testo incollato o esportato |
| 396 | Riassumi: eventi (`messaggi.riassumi.eventi`) | lettura | parziale | serve un bot Discord ufficiale (non ancora collegato); elabora il testo incollato o esportato |
| 397 | Filtra: eventi (`messaggi.filtra.eventi`) | lettura | parziale | serve un bot Discord ufficiale (non ancora collegato); elabora il testo incollato o esportato |
| 398 | Cerca in: eventi (`messaggi.cerca.eventi`) | lettura | parziale | serve un bot Discord ufficiale (non ancora collegato); elabora il testo incollato o esportato |
| 399 | Prepara risposte per: eventi (`messaggi.prepara_risposte.eventi`) | scrittura | parziale | serve un bot Discord ufficiale (non ancora collegato); elabora il testo incollato o esportato |
| 400 | Crea promemoria da: eventi (`messaggi.promemoria.eventi`) | scrittura | parziale | serve un bot Discord ufficiale (non ancora collegato); elabora il testo incollato o esportato |

## Email

| # | Skill | Permesso | Stato | Motivo / nota |
|---:|---|---|---|---|
| 401 | Riassumi: email non lette (`email.riassumi.email_non_lette`) | lettura | da fare | fattibile, da implementare |
| 402 | Classifica: email non lette (`email.classifica.email_non_lette`) | lettura | da fare | fattibile, da implementare |
| 403 | Cerca: email non lette (`email.cerca.email_non_lette`) | lettura | da fare | fattibile, da implementare |
| 404 | Prepara risposte a: email non lette (`email.prepara_risposte.email_non_lette`) | scrittura | da fare | fattibile, da implementare |
| 405 | Crea promemoria da: email non lette (`email.promemoria.email_non_lette`) | scrittura | da fare | fattibile, da implementare |
| 406 | Riassumi: email importanti (`email.riassumi.email_importanti`) | lettura | da fare | fattibile, da implementare |
| 407 | Classifica: email importanti (`email.classifica.email_importanti`) | lettura | da fare | fattibile, da implementare |
| 408 | Cerca: email importanti (`email.cerca.email_importanti`) | lettura | da fare | fattibile, da implementare |
| 409 | Prepara risposte a: email importanti (`email.prepara_risposte.email_importanti`) | scrittura | da fare | fattibile, da implementare |
| 410 | Crea promemoria da: email importanti (`email.promemoria.email_importanti`) | scrittura | da fare | fattibile, da implementare |
| 411 | Riassumi: newsletter (`email.riassumi.newsletter`) | lettura | da fare | fattibile, da implementare |
| 412 | Classifica: newsletter (`email.classifica.newsletter`) | lettura | da fare | fattibile, da implementare |
| 413 | Cerca: newsletter (`email.cerca.newsletter`) | lettura | da fare | fattibile, da implementare |
| 414 | Prepara risposte a: newsletter (`email.prepara_risposte.newsletter`) | scrittura | da fare | fattibile, da implementare |
| 415 | Crea promemoria da: newsletter (`email.promemoria.newsletter`) | scrittura | da fare | fattibile, da implementare |
| 416 | Riassumi: ricevute (`email.riassumi.ricevute`) | lettura | da fare | fattibile, da implementare |
| 417 | Classifica: ricevute (`email.classifica.ricevute`) | lettura | da fare | fattibile, da implementare |
| 418 | Cerca: ricevute (`email.cerca.ricevute`) | lettura | da fare | fattibile, da implementare |
| 419 | Prepara risposte a: ricevute (`email.prepara_risposte.ricevute`) | scrittura | da fare | fattibile, da implementare |
| 420 | Crea promemoria da: ricevute (`email.promemoria.ricevute`) | scrittura | da fare | fattibile, da implementare |
| 421 | Riassumi: fatture (`email.riassumi.fatture`) | lettura | da fare | fattibile, da implementare |
| 422 | Classifica: fatture (`email.classifica.fatture`) | lettura | da fare | fattibile, da implementare |
| 423 | Cerca: fatture (`email.cerca.fatture`) | lettura | da fare | fattibile, da implementare |
| 424 | Prepara risposte a: fatture (`email.prepara_risposte.fatture`) | scrittura | da fare | fattibile, da implementare |
| 425 | Crea promemoria da: fatture (`email.promemoria.fatture`) | scrittura | da fare | fattibile, da implementare |
| 426 | Riassumi: inviti (`email.riassumi.inviti`) | lettura | da fare | fattibile, da implementare |
| 427 | Classifica: inviti (`email.classifica.inviti`) | lettura | da fare | fattibile, da implementare |
| 428 | Cerca: inviti (`email.cerca.inviti`) | lettura | da fare | fattibile, da implementare |
| 429 | Prepara risposte a: inviti (`email.prepara_risposte.inviti`) | scrittura | da fare | fattibile, da implementare |
| 430 | Crea promemoria da: inviti (`email.promemoria.inviti`) | scrittura | da fare | fattibile, da implementare |
| 431 | Riassumi: email di scuola (`email.riassumi.email_scuola`) | lettura | da fare | fattibile, da implementare |
| 432 | Classifica: email di scuola (`email.classifica.email_scuola`) | lettura | da fare | fattibile, da implementare |
| 433 | Cerca: email di scuola (`email.cerca.email_scuola`) | lettura | da fare | fattibile, da implementare |
| 434 | Prepara risposte a: email di scuola (`email.prepara_risposte.email_scuola`) | scrittura | da fare | fattibile, da implementare |
| 435 | Crea promemoria da: email di scuola (`email.promemoria.email_scuola`) | scrittura | da fare | fattibile, da implementare |
| 436 | Riassumi: email di lavoro (`email.riassumi.email_lavoro`) | lettura | da fare | fattibile, da implementare |
| 437 | Classifica: email di lavoro (`email.classifica.email_lavoro`) | lettura | da fare | fattibile, da implementare |
| 438 | Cerca: email di lavoro (`email.cerca.email_lavoro`) | lettura | da fare | fattibile, da implementare |
| 439 | Prepara risposte a: email di lavoro (`email.prepara_risposte.email_lavoro`) | scrittura | da fare | fattibile, da implementare |
| 440 | Crea promemoria da: email di lavoro (`email.promemoria.email_lavoro`) | scrittura | da fare | fattibile, da implementare |
| 441 | Riassumi: allegati (`email.riassumi.allegati`) | lettura | da fare | fattibile, da implementare |
| 442 | Classifica: allegati (`email.classifica.allegati`) | lettura | da fare | fattibile, da implementare |
| 443 | Cerca: allegati (`email.cerca.allegati`) | lettura | da fare | fattibile, da implementare |
| 444 | Prepara risposte a: allegati (`email.prepara_risposte.allegati`) | scrittura | da fare | fattibile, da implementare |
| 445 | Crea promemoria da: allegati (`email.promemoria.allegati`) | scrittura | da fare | fattibile, da implementare |
| 446 | Riassumi: conferme di spedizione (`email.riassumi.conferme_spedizione`) | lettura | da fare | fattibile, da implementare |
| 447 | Classifica: conferme di spedizione (`email.classifica.conferme_spedizione`) | lettura | da fare | fattibile, da implementare |
| 448 | Cerca: conferme di spedizione (`email.cerca.conferme_spedizione`) | lettura | da fare | fattibile, da implementare |
| 449 | Prepara risposte a: conferme di spedizione (`email.prepara_risposte.conferme_spedizione`) | scrittura | da fare | fattibile, da implementare |
| 450 | Crea promemoria da: conferme di spedizione (`email.promemoria.conferme_spedizione`) | scrittura | da fare | fattibile, da implementare |

## Calendario

| # | Skill | Permesso | Stato | Motivo / nota |
|---:|---|---|---|---|
| 451 | Crea: appuntamenti (`calendario.crea.appuntamenti`) | scrittura | da fare | fattibile, da implementare |
| 452 | Modifica: appuntamenti (`calendario.modifica.appuntamenti`) | scrittura | da fare | fattibile, da implementare |
| 453 | Riassumi: appuntamenti (`calendario.riassumi.appuntamenti`) | lettura | da fare | fattibile, da implementare |
| 454 | Controlla i conflitti di: appuntamenti (`calendario.conflitti.appuntamenti`) | lettura | da fare | fattibile, da implementare |
| 455 | Imposta avvisi per: appuntamenti (`calendario.avvisi.appuntamenti`) | scrittura | da fare | fattibile, da implementare |
| 456 | Crea: compleanni (`calendario.crea.compleanni`) | scrittura | da fare | fattibile, da implementare |
| 457 | Modifica: compleanni (`calendario.modifica.compleanni`) | scrittura | da fare | fattibile, da implementare |
| 458 | Riassumi: compleanni (`calendario.riassumi.compleanni`) | lettura | da fare | fattibile, da implementare |
| 459 | Controlla i conflitti di: compleanni (`calendario.conflitti.compleanni`) | lettura | da fare | fattibile, da implementare |
| 460 | Imposta avvisi per: compleanni (`calendario.avvisi.compleanni`) | scrittura | da fare | fattibile, da implementare |
| 461 | Crea: scadenze (`calendario.crea.scadenze`) | scrittura | da fare | fattibile, da implementare |
| 462 | Modifica: scadenze (`calendario.modifica.scadenze`) | scrittura | da fare | fattibile, da implementare |
| 463 | Riassumi: scadenze (`calendario.riassumi.scadenze`) | lettura | da fare | fattibile, da implementare |
| 464 | Controlla i conflitti di: scadenze (`calendario.conflitti.scadenze`) | lettura | da fare | fattibile, da implementare |
| 465 | Imposta avvisi per: scadenze (`calendario.avvisi.scadenze`) | scrittura | da fare | fattibile, da implementare |
| 466 | Crea: allenamenti (`calendario.crea.allenamenti`) | scrittura | da fare | fattibile, da implementare |
| 467 | Modifica: allenamenti (`calendario.modifica.allenamenti`) | scrittura | da fare | fattibile, da implementare |
| 468 | Riassumi: allenamenti (`calendario.riassumi.allenamenti`) | lettura | da fare | fattibile, da implementare |
| 469 | Controlla i conflitti di: allenamenti (`calendario.conflitti.allenamenti`) | lettura | da fare | fattibile, da implementare |
| 470 | Imposta avvisi per: allenamenti (`calendario.avvisi.allenamenti`) | scrittura | da fare | fattibile, da implementare |
| 471 | Crea: sessioni di studio (`calendario.crea.sessioni_studio`) | scrittura | da fare | fattibile, da implementare |
| 472 | Modifica: sessioni di studio (`calendario.modifica.sessioni_studio`) | scrittura | da fare | fattibile, da implementare |
| 473 | Riassumi: sessioni di studio (`calendario.riassumi.sessioni_studio`) | lettura | da fare | fattibile, da implementare |
| 474 | Controlla i conflitti di: sessioni di studio (`calendario.conflitti.sessioni_studio`) | lettura | da fare | fattibile, da implementare |
| 475 | Imposta avvisi per: sessioni di studio (`calendario.avvisi.sessioni_studio`) | scrittura | da fare | fattibile, da implementare |
| 476 | Crea: sessioni di gioco (`calendario.crea.sessioni_gioco`) | scrittura | da fare | fattibile, da implementare |
| 477 | Modifica: sessioni di gioco (`calendario.modifica.sessioni_gioco`) | scrittura | da fare | fattibile, da implementare |
| 478 | Riassumi: sessioni di gioco (`calendario.riassumi.sessioni_gioco`) | lettura | da fare | fattibile, da implementare |
| 479 | Controlla i conflitti di: sessioni di gioco (`calendario.conflitti.sessioni_gioco`) | lettura | da fare | fattibile, da implementare |
| 480 | Imposta avvisi per: sessioni di gioco (`calendario.avvisi.sessioni_gioco`) | scrittura | da fare | fattibile, da implementare |
| 481 | Crea: live (`calendario.crea.live`) | scrittura | da fare | fattibile, da implementare |
| 482 | Modifica: live (`calendario.modifica.live`) | scrittura | da fare | fattibile, da implementare |
| 483 | Riassumi: live (`calendario.riassumi.live`) | lettura | da fare | fattibile, da implementare |
| 484 | Controlla i conflitti di: live (`calendario.conflitti.live`) | lettura | da fare | fattibile, da implementare |
| 485 | Imposta avvisi per: live (`calendario.avvisi.live`) | scrittura | da fare | fattibile, da implementare |
| 486 | Crea: pubblicazioni (`calendario.crea.pubblicazioni`) | scrittura | da fare | fattibile, da implementare |
| 487 | Modifica: pubblicazioni (`calendario.modifica.pubblicazioni`) | scrittura | da fare | fattibile, da implementare |
| 488 | Riassumi: pubblicazioni (`calendario.riassumi.pubblicazioni`) | lettura | da fare | fattibile, da implementare |
| 489 | Controlla i conflitti di: pubblicazioni (`calendario.conflitti.pubblicazioni`) | lettura | da fare | fattibile, da implementare |
| 490 | Imposta avvisi per: pubblicazioni (`calendario.avvisi.pubblicazioni`) | scrittura | da fare | fattibile, da implementare |
| 491 | Crea: viaggi (`calendario.crea.viaggi`) | scrittura | da fare | fattibile, da implementare |
| 492 | Modifica: viaggi (`calendario.modifica.viaggi`) | scrittura | da fare | fattibile, da implementare |
| 493 | Riassumi: viaggi (`calendario.riassumi.viaggi`) | lettura | da fare | fattibile, da implementare |
| 494 | Controlla i conflitti di: viaggi (`calendario.conflitti.viaggi`) | lettura | da fare | fattibile, da implementare |
| 495 | Imposta avvisi per: viaggi (`calendario.avvisi.viaggi`) | scrittura | da fare | fattibile, da implementare |
| 496 | Crea: abitudini (`calendario.crea.abitudini`) | scrittura | da fare | fattibile, da implementare |
| 497 | Modifica: abitudini (`calendario.modifica.abitudini`) | scrittura | da fare | fattibile, da implementare |
| 498 | Riassumi: abitudini (`calendario.riassumi.abitudini`) | lettura | da fare | fattibile, da implementare |
| 499 | Controlla i conflitti di: abitudini (`calendario.conflitti.abitudini`) | lettura | da fare | fattibile, da implementare |
| 500 | Imposta avvisi per: abitudini (`calendario.avvisi.abitudini`) | scrittura | da fare | fattibile, da implementare |

## Studio

| # | Skill | Permesso | Stato | Motivo / nota |
|---:|---|---|---|---|
| 501 | Spiega: matematica (`studio.spiega.matematica`) | lettura | da fare | fattibile, da implementare |
| 502 | Riassumi: matematica (`studio.riassumi.matematica`) | lettura | da fare | fattibile, da implementare |
| 503 | Crea un quiz su: matematica (`studio.quiz.matematica`) | scrittura | funzionante |  |
| 504 | Crea flashcard su: matematica (`studio.flashcard.matematica`) | scrittura | funzionante |  |
| 505 | Prepara un piano di studio per: matematica (`studio.piano_studio.matematica`) | scrittura | da fare | fattibile, da implementare |
| 506 | Spiega: italiano (`studio.spiega.italiano`) | lettura | da fare | fattibile, da implementare |
| 507 | Riassumi: italiano (`studio.riassumi.italiano`) | lettura | da fare | fattibile, da implementare |
| 508 | Crea un quiz su: italiano (`studio.quiz.italiano`) | scrittura | da fare | fattibile, da implementare |
| 509 | Crea flashcard su: italiano (`studio.flashcard.italiano`) | scrittura | funzionante |  |
| 510 | Prepara un piano di studio per: italiano (`studio.piano_studio.italiano`) | scrittura | da fare | fattibile, da implementare |
| 511 | Spiega: inglese (`studio.spiega.inglese`) | lettura | da fare | fattibile, da implementare |
| 512 | Riassumi: inglese (`studio.riassumi.inglese`) | lettura | da fare | fattibile, da implementare |
| 513 | Crea un quiz su: inglese (`studio.quiz.inglese`) | scrittura | da fare | fattibile, da implementare |
| 514 | Crea flashcard su: inglese (`studio.flashcard.inglese`) | scrittura | funzionante |  |
| 515 | Prepara un piano di studio per: inglese (`studio.piano_studio.inglese`) | scrittura | da fare | fattibile, da implementare |
| 516 | Spiega: storia (`studio.spiega.storia`) | lettura | da fare | fattibile, da implementare |
| 517 | Riassumi: storia (`studio.riassumi.storia`) | lettura | da fare | fattibile, da implementare |
| 518 | Crea un quiz su: storia (`studio.quiz.storia`) | scrittura | da fare | fattibile, da implementare |
| 519 | Crea flashcard su: storia (`studio.flashcard.storia`) | scrittura | funzionante |  |
| 520 | Prepara un piano di studio per: storia (`studio.piano_studio.storia`) | scrittura | da fare | fattibile, da implementare |
| 521 | Spiega: geografia (`studio.spiega.geografia`) | lettura | da fare | fattibile, da implementare |
| 522 | Riassumi: geografia (`studio.riassumi.geografia`) | lettura | da fare | fattibile, da implementare |
| 523 | Crea un quiz su: geografia (`studio.quiz.geografia`) | scrittura | da fare | fattibile, da implementare |
| 524 | Crea flashcard su: geografia (`studio.flashcard.geografia`) | scrittura | funzionante |  |
| 525 | Prepara un piano di studio per: geografia (`studio.piano_studio.geografia`) | scrittura | da fare | fattibile, da implementare |
| 526 | Spiega: fisica (`studio.spiega.fisica`) | lettura | da fare | fattibile, da implementare |
| 527 | Riassumi: fisica (`studio.riassumi.fisica`) | lettura | da fare | fattibile, da implementare |
| 528 | Crea un quiz su: fisica (`studio.quiz.fisica`) | scrittura | da fare | fattibile, da implementare |
| 529 | Crea flashcard su: fisica (`studio.flashcard.fisica`) | scrittura | funzionante |  |
| 530 | Prepara un piano di studio per: fisica (`studio.piano_studio.fisica`) | scrittura | da fare | fattibile, da implementare |
| 531 | Spiega: chimica (`studio.spiega.chimica`) | lettura | da fare | fattibile, da implementare |
| 532 | Riassumi: chimica (`studio.riassumi.chimica`) | lettura | da fare | fattibile, da implementare |
| 533 | Crea un quiz su: chimica (`studio.quiz.chimica`) | scrittura | da fare | fattibile, da implementare |
| 534 | Crea flashcard su: chimica (`studio.flashcard.chimica`) | scrittura | funzionante |  |
| 535 | Prepara un piano di studio per: chimica (`studio.piano_studio.chimica`) | scrittura | da fare | fattibile, da implementare |
| 536 | Spiega: biologia (`studio.spiega.biologia`) | lettura | da fare | fattibile, da implementare |
| 537 | Riassumi: biologia (`studio.riassumi.biologia`) | lettura | da fare | fattibile, da implementare |
| 538 | Crea un quiz su: biologia (`studio.quiz.biologia`) | scrittura | da fare | fattibile, da implementare |
| 539 | Crea flashcard su: biologia (`studio.flashcard.biologia`) | scrittura | funzionante |  |
| 540 | Prepara un piano di studio per: biologia (`studio.piano_studio.biologia`) | scrittura | da fare | fattibile, da implementare |
| 541 | Spiega: informatica (`studio.spiega.informatica`) | lettura | da fare | fattibile, da implementare |
| 542 | Riassumi: informatica (`studio.riassumi.informatica`) | lettura | da fare | fattibile, da implementare |
| 543 | Crea un quiz su: informatica (`studio.quiz.informatica`) | scrittura | da fare | fattibile, da implementare |
| 544 | Crea flashcard su: informatica (`studio.flashcard.informatica`) | scrittura | funzionante |  |
| 545 | Prepara un piano di studio per: informatica (`studio.piano_studio.informatica`) | scrittura | da fare | fattibile, da implementare |
| 546 | Spiega: diritto ed economia (`studio.spiega.diritto_economia`) | lettura | da fare | fattibile, da implementare |
| 547 | Riassumi: diritto ed economia (`studio.riassumi.diritto_economia`) | lettura | da fare | fattibile, da implementare |
| 548 | Crea un quiz su: diritto ed economia (`studio.quiz.diritto_economia`) | scrittura | da fare | fattibile, da implementare |
| 549 | Crea flashcard su: diritto ed economia (`studio.flashcard.diritto_economia`) | scrittura | funzionante |  |
| 550 | Prepara un piano di studio per: diritto ed economia (`studio.piano_studio.diritto_economia`) | scrittura | da fare | fattibile, da implementare |

## Programmazione

| # | Skill | Permesso | Stato | Motivo / nota |
|---:|---|---|---|---|
| 551 | Scrivi: script Python (`programmazione.scrivi.script_python`) | scrittura | da fare | fattibile, da implementare |
| 552 | Controlla: script Python (`programmazione.controlla.script_python`) | lettura | da fare | fattibile, da implementare |
| 553 | Correggi: script Python (`programmazione.correggi.script_python`) | scrittura | da fare | fattibile, da implementare |
| 554 | Documenta: script Python (`programmazione.documenta.script_python`) | scrittura | da fare | fattibile, da implementare |
| 555 | Testa: script Python (`programmazione.testa.script_python`) | azione | parziale | test in sandbox locale; SQL e API richiedono un servizio esterno |
| 556 | Scrivi: pagine web (`programmazione.scrivi.pagine_web`) | scrittura | da fare | fattibile, da implementare |
| 557 | Controlla: pagine web (`programmazione.controlla.pagine_web`) | lettura | da fare | fattibile, da implementare |
| 558 | Correggi: pagine web (`programmazione.correggi.pagine_web`) | scrittura | da fare | fattibile, da implementare |
| 559 | Documenta: pagine web (`programmazione.documenta.pagine_web`) | scrittura | da fare | fattibile, da implementare |
| 560 | Testa: pagine web (`programmazione.testa.pagine_web`) | azione | parziale | test in sandbox locale; SQL e API richiedono un servizio esterno |
| 561 | Scrivi: app Node.js (`programmazione.scrivi.app_nodejs`) | scrittura | da fare | fattibile, da implementare |
| 562 | Controlla: app Node.js (`programmazione.controlla.app_nodejs`) | lettura | da fare | fattibile, da implementare |
| 563 | Correggi: app Node.js (`programmazione.correggi.app_nodejs`) | scrittura | da fare | fattibile, da implementare |
| 564 | Documenta: app Node.js (`programmazione.documenta.app_nodejs`) | scrittura | da fare | fattibile, da implementare |
| 565 | Testa: app Node.js (`programmazione.testa.app_nodejs`) | azione | parziale | test in sandbox locale; SQL e API richiedono un servizio esterno |
| 566 | Scrivi: file JSON (`programmazione.scrivi.file_json`) | scrittura | da fare | fattibile, da implementare |
| 567 | Controlla: file JSON (`programmazione.controlla.file_json`) | lettura | funzionante |  |
| 568 | Correggi: file JSON (`programmazione.correggi.file_json`) | scrittura | funzionante |  |
| 569 | Documenta: file JSON (`programmazione.documenta.file_json`) | scrittura | funzionante |  |
| 570 | Testa: file JSON (`programmazione.testa.file_json`) | azione | parziale | test in sandbox locale; SQL e API richiedono un servizio esterno |
| 571 | Scrivi: query SQL (`programmazione.scrivi.query_sql`) | scrittura | da fare | fattibile, da implementare |
| 572 | Controlla: query SQL (`programmazione.controlla.query_sql`) | lettura | parziale | controllo sintattico di base; nessun database o API esterno collegato |
| 573 | Correggi: query SQL (`programmazione.correggi.query_sql`) | scrittura | da fare | fattibile, da implementare |
| 574 | Documenta: query SQL (`programmazione.documenta.query_sql`) | scrittura | da fare | fattibile, da implementare |
| 575 | Testa: query SQL (`programmazione.testa.query_sql`) | azione | parziale | test in sandbox locale; SQL e API richiedono un servizio esterno |
| 576 | Scrivi: script PowerShell (`programmazione.scrivi.script_powershell`) | scrittura | da fare | fattibile, da implementare |
| 577 | Controlla: script PowerShell (`programmazione.controlla.script_powershell`) | lettura | da fare | fattibile, da implementare |
| 578 | Correggi: script PowerShell (`programmazione.correggi.script_powershell`) | scrittura | da fare | fattibile, da implementare |
| 579 | Documenta: script PowerShell (`programmazione.documenta.script_powershell`) | scrittura | da fare | fattibile, da implementare |
| 580 | Testa: script PowerShell (`programmazione.testa.script_powershell`) | azione | parziale | test in sandbox locale; SQL e API richiedono un servizio esterno |
| 581 | Scrivi: API (`programmazione.scrivi.api`) | scrittura | da fare | fattibile, da implementare |
| 582 | Controlla: API (`programmazione.controlla.api`) | lettura | parziale | controllo sintattico di base; nessun database o API esterno collegato |
| 583 | Correggi: API (`programmazione.correggi.api`) | scrittura | da fare | fattibile, da implementare |
| 584 | Documenta: API (`programmazione.documenta.api`) | scrittura | da fare | fattibile, da implementare |
| 585 | Testa: API (`programmazione.testa.api`) | azione | parziale | test in sandbox locale; SQL e API richiedono un servizio esterno |
| 586 | Scrivi: commit Git (`programmazione.scrivi.commit_git`) | scrittura | da fare | fattibile, da implementare |
| 587 | Controlla: commit Git (`programmazione.controlla.commit_git`) | lettura | da fare | fattibile, da implementare |
| 588 | Correggi: commit Git (`programmazione.correggi.commit_git`) | scrittura | da fare | fattibile, da implementare |
| 589 | Documenta: commit Git (`programmazione.documenta.commit_git`) | scrittura | da fare | fattibile, da implementare |
| 590 | Testa: commit Git (`programmazione.testa.commit_git`) | azione | parziale | test in sandbox locale; SQL e API richiedono un servizio esterno |
| 591 | Scrivi: espressioni regolari (`programmazione.scrivi.espressioni_regolari`) | scrittura | da fare | fattibile, da implementare |
| 592 | Controlla: espressioni regolari (`programmazione.controlla.espressioni_regolari`) | lettura | funzionante |  |
| 593 | Correggi: espressioni regolari (`programmazione.correggi.espressioni_regolari`) | scrittura | da fare | fattibile, da implementare |
| 594 | Documenta: espressioni regolari (`programmazione.documenta.espressioni_regolari`) | scrittura | da fare | fattibile, da implementare |
| 595 | Testa: espressioni regolari (`programmazione.testa.espressioni_regolari`) | azione | parziale | test in sandbox locale; SQL e API richiedono un servizio esterno |
| 596 | Scrivi: plugin di Ultron (`programmazione.scrivi.plugin_ultron`) | scrittura | da fare | fattibile, da implementare |
| 597 | Controlla: plugin di Ultron (`programmazione.controlla.plugin_ultron`) | lettura | da fare | fattibile, da implementare |
| 598 | Correggi: plugin di Ultron (`programmazione.correggi.plugin_ultron`) | scrittura | da fare | fattibile, da implementare |
| 599 | Documenta: plugin di Ultron (`programmazione.documenta.plugin_ultron`) | scrittura | da fare | fattibile, da implementare |
| 600 | Testa: plugin di Ultron (`programmazione.testa.plugin_ultron`) | azione | parziale | test in sandbox locale; SQL e API richiedono un servizio esterno |

## Creatività

| # | Skill | Permesso | Stato | Motivo / nota |
|---:|---|---|---|---|
| 601 | Inventa: loghi (`creativita.inventa.loghi`) | scrittura | parziale | testo, SVG e brief; nessun generatore di immagini in locale |
| 602 | Sviluppa: loghi (`creativita.sviluppa.loghi`) | scrittura | parziale | testo, SVG e brief; nessun generatore di immagini in locale |
| 603 | Migliora: loghi (`creativita.migliora.loghi`) | scrittura | parziale | testo, SVG e brief; nessun generatore di immagini in locale |
| 604 | Varia: loghi (`creativita.varia.loghi`) | scrittura | parziale | testo, SVG e brief; nessun generatore di immagini in locale |
| 605 | Salva in archivio: loghi (`creativita.archivia.loghi`) | scrittura | parziale | testo, SVG e brief; nessun generatore di immagini in locale |
| 606 | Inventa: palette colori (`creativita.inventa.palette_colori`) | scrittura | da fare | fattibile, da implementare |
| 607 | Sviluppa: palette colori (`creativita.sviluppa.palette_colori`) | scrittura | da fare | fattibile, da implementare |
| 608 | Migliora: palette colori (`creativita.migliora.palette_colori`) | scrittura | da fare | fattibile, da implementare |
| 609 | Varia: palette colori (`creativita.varia.palette_colori`) | scrittura | da fare | fattibile, da implementare |
| 610 | Salva in archivio: palette colori (`creativita.archivia.palette_colori`) | scrittura | da fare | fattibile, da implementare |
| 611 | Inventa: storie (`creativita.inventa.storie`) | scrittura | da fare | fattibile, da implementare |
| 612 | Sviluppa: storie (`creativita.sviluppa.storie`) | scrittura | da fare | fattibile, da implementare |
| 613 | Migliora: storie (`creativita.migliora.storie`) | scrittura | da fare | fattibile, da implementare |
| 614 | Varia: storie (`creativita.varia.storie`) | scrittura | da fare | fattibile, da implementare |
| 615 | Salva in archivio: storie (`creativita.archivia.storie`) | scrittura | da fare | fattibile, da implementare |
| 616 | Inventa: personaggi (`creativita.inventa.personaggi`) | scrittura | da fare | fattibile, da implementare |
| 617 | Sviluppa: personaggi (`creativita.sviluppa.personaggi`) | scrittura | da fare | fattibile, da implementare |
| 618 | Migliora: personaggi (`creativita.migliora.personaggi`) | scrittura | da fare | fattibile, da implementare |
| 619 | Varia: personaggi (`creativita.varia.personaggi`) | scrittura | da fare | fattibile, da implementare |
| 620 | Salva in archivio: personaggi (`creativita.archivia.personaggi`) | scrittura | da fare | fattibile, da implementare |
| 621 | Inventa: mappe di gioco (`creativita.inventa.mappe_gioco`) | scrittura | parziale | testo, SVG e brief; nessun generatore di immagini in locale |
| 622 | Sviluppa: mappe di gioco (`creativita.sviluppa.mappe_gioco`) | scrittura | parziale | testo, SVG e brief; nessun generatore di immagini in locale |
| 623 | Migliora: mappe di gioco (`creativita.migliora.mappe_gioco`) | scrittura | parziale | testo, SVG e brief; nessun generatore di immagini in locale |
| 624 | Varia: mappe di gioco (`creativita.varia.mappe_gioco`) | scrittura | parziale | testo, SVG e brief; nessun generatore di immagini in locale |
| 625 | Salva in archivio: mappe di gioco (`creativita.archivia.mappe_gioco`) | scrittura | parziale | testo, SVG e brief; nessun generatore di immagini in locale |
| 626 | Inventa: nomi per canali (`creativita.inventa.nomi_canali`) | scrittura | da fare | fattibile, da implementare |
| 627 | Sviluppa: nomi per canali (`creativita.sviluppa.nomi_canali`) | scrittura | da fare | fattibile, da implementare |
| 628 | Migliora: nomi per canali (`creativita.migliora.nomi_canali`) | scrittura | da fare | fattibile, da implementare |
| 629 | Varia: nomi per canali (`creativita.varia.nomi_canali`) | scrittura | da fare | fattibile, da implementare |
| 630 | Salva in archivio: nomi per canali (`creativita.archivia.nomi_canali`) | scrittura | da fare | fattibile, da implementare |
| 631 | Inventa: poster (`creativita.inventa.poster`) | scrittura | parziale | testo, SVG e brief; nessun generatore di immagini in locale |
| 632 | Sviluppa: poster (`creativita.sviluppa.poster`) | scrittura | parziale | testo, SVG e brief; nessun generatore di immagini in locale |
| 633 | Migliora: poster (`creativita.migliora.poster`) | scrittura | parziale | testo, SVG e brief; nessun generatore di immagini in locale |
| 634 | Varia: poster (`creativita.varia.poster`) | scrittura | parziale | testo, SVG e brief; nessun generatore di immagini in locale |
| 635 | Salva in archivio: poster (`creativita.archivia.poster`) | scrittura | parziale | testo, SVG e brief; nessun generatore di immagini in locale |
| 636 | Inventa: presentazioni (`creativita.inventa.presentazioni`) | scrittura | parziale | testo, SVG e brief; nessun generatore di immagini in locale |
| 637 | Sviluppa: presentazioni (`creativita.sviluppa.presentazioni`) | scrittura | parziale | testo, SVG e brief; nessun generatore di immagini in locale |
| 638 | Migliora: presentazioni (`creativita.migliora.presentazioni`) | scrittura | parziale | testo, SVG e brief; nessun generatore di immagini in locale |
| 639 | Varia: presentazioni (`creativita.varia.presentazioni`) | scrittura | parziale | testo, SVG e brief; nessun generatore di immagini in locale |
| 640 | Salva in archivio: presentazioni (`creativita.archivia.presentazioni`) | scrittura | parziale | testo, SVG e brief; nessun generatore di immagini in locale |
| 641 | Inventa: scenari di ruolo (`creativita.inventa.scenari_ruolo`) | scrittura | da fare | fattibile, da implementare |
| 642 | Sviluppa: scenari di ruolo (`creativita.sviluppa.scenari_ruolo`) | scrittura | da fare | fattibile, da implementare |
| 643 | Migliora: scenari di ruolo (`creativita.migliora.scenari_ruolo`) | scrittura | da fare | fattibile, da implementare |
| 644 | Varia: scenari di ruolo (`creativita.varia.scenari_ruolo`) | scrittura | da fare | fattibile, da implementare |
| 645 | Salva in archivio: scenari di ruolo (`creativita.archivia.scenari_ruolo`) | scrittura | da fare | fattibile, da implementare |
| 646 | Inventa: idee per app (`creativita.inventa.idee_app`) | scrittura | da fare | fattibile, da implementare |
| 647 | Sviluppa: idee per app (`creativita.sviluppa.idee_app`) | scrittura | da fare | fattibile, da implementare |
| 648 | Migliora: idee per app (`creativita.migliora.idee_app`) | scrittura | da fare | fattibile, da implementare |
| 649 | Varia: idee per app (`creativita.varia.idee_app`) | scrittura | da fare | fattibile, da implementare |
| 650 | Salva in archivio: idee per app (`creativita.archivia.idee_app`) | scrittura | da fare | fattibile, da implementare |

## Audio e video

| # | Skill | Permesso | Stato | Motivo / nota |
|---:|---|---|---|---|
| 651 | Converti: registrazioni vocali (`media.converti.registrazioni_vocali`) | scrittura | da fare | fattibile, da implementare |
| 652 | Taglia: registrazioni vocali (`media.taglia.registrazioni_vocali`) | scrittura | da fare | fattibile, da implementare |
| 653 | Unisci: registrazioni vocali (`media.unisci.registrazioni_vocali`) | scrittura | da fare | fattibile, da implementare |
| 654 | Comprimi: registrazioni vocali (`media.comprimi.registrazioni_vocali`) | scrittura | da fare | fattibile, da implementare |
| 655 | Cataloga: registrazioni vocali (`media.cataloga.registrazioni_vocali`) | lettura | da fare | fattibile, da implementare |
| 656 | Converti: musica personale (`media.converti.musica_personale`) | scrittura | da fare | fattibile, da implementare |
| 657 | Taglia: musica personale (`media.taglia.musica_personale`) | scrittura | da fare | fattibile, da implementare |
| 658 | Unisci: musica personale (`media.unisci.musica_personale`) | scrittura | da fare | fattibile, da implementare |
| 659 | Comprimi: musica personale (`media.comprimi.musica_personale`) | scrittura | da fare | fattibile, da implementare |
| 660 | Cataloga: musica personale (`media.cataloga.musica_personale`) | lettura | da fare | fattibile, da implementare |
| 661 | Converti: clip di gioco (`media.converti.clip_gioco`) | scrittura | da fare | fattibile, da implementare |
| 662 | Taglia: clip di gioco (`media.taglia.clip_gioco`) | scrittura | da fare | fattibile, da implementare |
| 663 | Unisci: clip di gioco (`media.unisci.clip_gioco`) | scrittura | da fare | fattibile, da implementare |
| 664 | Comprimi: clip di gioco (`media.comprimi.clip_gioco`) | scrittura | da fare | fattibile, da implementare |
| 665 | Cataloga: clip di gioco (`media.cataloga.clip_gioco`) | lettura | da fare | fattibile, da implementare |
| 666 | Converti: video girati (`media.converti.video_girati`) | scrittura | da fare | fattibile, da implementare |
| 667 | Taglia: video girati (`media.taglia.video_girati`) | scrittura | da fare | fattibile, da implementare |
| 668 | Unisci: video girati (`media.unisci.video_girati`) | scrittura | da fare | fattibile, da implementare |
| 669 | Comprimi: video girati (`media.comprimi.video_girati`) | scrittura | da fare | fattibile, da implementare |
| 670 | Cataloga: video girati (`media.cataloga.video_girati`) | lettura | da fare | fattibile, da implementare |
| 671 | Converti: screenshot (`media.converti.screenshot`) | scrittura | da fare | fattibile, da implementare |
| 672 | Taglia: screenshot (`media.taglia.screenshot`) | scrittura | da fare | fattibile, da implementare |
| 673 | Unisci: screenshot (`media.unisci.screenshot`) | scrittura | da fare | fattibile, da implementare |
| 674 | Comprimi: screenshot (`media.comprimi.screenshot`) | scrittura | da fare | fattibile, da implementare |
| 675 | Cataloga: screenshot (`media.cataloga.screenshot`) | lettura | da fare | fattibile, da implementare |
| 676 | Converti: GIF (`media.converti.gif`) | scrittura | da fare | fattibile, da implementare |
| 677 | Taglia: GIF (`media.taglia.gif`) | scrittura | da fare | fattibile, da implementare |
| 678 | Unisci: GIF (`media.unisci.gif`) | scrittura | da fare | fattibile, da implementare |
| 679 | Comprimi: GIF (`media.comprimi.gif`) | scrittura | da fare | fattibile, da implementare |
| 680 | Cataloga: GIF (`media.cataloga.gif`) | lettura | da fare | fattibile, da implementare |
| 681 | Converti: podcast (`media.converti.podcast`) | scrittura | da fare | fattibile, da implementare |
| 682 | Taglia: podcast (`media.taglia.podcast`) | scrittura | da fare | fattibile, da implementare |
| 683 | Unisci: podcast (`media.unisci.podcast`) | scrittura | da fare | fattibile, da implementare |
| 684 | Comprimi: podcast (`media.comprimi.podcast`) | scrittura | da fare | fattibile, da implementare |
| 685 | Cataloga: podcast (`media.cataloga.podcast`) | lettura | da fare | fattibile, da implementare |
| 686 | Converti: memo (`media.converti.memo`) | scrittura | da fare | fattibile, da implementare |
| 687 | Taglia: memo (`media.taglia.memo`) | scrittura | da fare | fattibile, da implementare |
| 688 | Unisci: memo (`media.unisci.memo`) | scrittura | da fare | fattibile, da implementare |
| 689 | Comprimi: memo (`media.comprimi.memo`) | scrittura | da fare | fattibile, da implementare |
| 690 | Cataloga: memo (`media.cataloga.memo`) | lettura | da fare | fattibile, da implementare |
| 691 | Converti: tracce di sottotitoli (`media.converti.tracce_sottotitoli`) | scrittura | da fare | fattibile, da implementare |
| 692 | Taglia: tracce di sottotitoli (`media.taglia.tracce_sottotitoli`) | scrittura | da fare | fattibile, da implementare |
| 693 | Unisci: tracce di sottotitoli (`media.unisci.tracce_sottotitoli`) | scrittura | da fare | fattibile, da implementare |
| 694 | Comprimi: tracce di sottotitoli (`media.comprimi.tracce_sottotitoli`) | scrittura | da fare | fattibile, da implementare |
| 695 | Cataloga: tracce di sottotitoli (`media.cataloga.tracce_sottotitoli`) | lettura | da fare | fattibile, da implementare |
| 696 | Converti: registrazioni dello schermo (`media.converti.registrazioni_schermo`) | scrittura | da fare | fattibile, da implementare |
| 697 | Taglia: registrazioni dello schermo (`media.taglia.registrazioni_schermo`) | scrittura | da fare | fattibile, da implementare |
| 698 | Unisci: registrazioni dello schermo (`media.unisci.registrazioni_schermo`) | scrittura | da fare | fattibile, da implementare |
| 699 | Comprimi: registrazioni dello schermo (`media.comprimi.registrazioni_schermo`) | scrittura | da fare | fattibile, da implementare |
| 700 | Cataloga: registrazioni dello schermo (`media.cataloga.registrazioni_schermo`) | lettura | da fare | fattibile, da implementare |

## Ricerca web

| # | Skill | Permesso | Stato | Motivo / nota |
|---:|---|---|---|---|
| 701 | Cerca: notizie (`web.cerca.notizie`) | lettura | parziale | la ricerca per parole chiave richiede un provider gratuito; con un indirizzo web legge e riassume la pagina |
| 702 | Confronta: notizie (`web.confronta.notizie`) | lettura | parziale | la ricerca per parole chiave richiede un provider gratuito; con un indirizzo web legge e riassume la pagina |
| 703 | Riassumi: notizie (`web.riassumi.notizie`) | lettura | parziale | la ricerca per parole chiave richiede un provider gratuito; con un indirizzo web legge e riassume la pagina |
| 704 | Monitora: notizie (`web.monitora.notizie`) | lettura | da fare | fattibile, da implementare |
| 705 | Salva: notizie (`web.salva.notizie`) | scrittura | da fare | fattibile, da implementare |
| 706 | Cerca: prezzi (`web.cerca.prezzi`) | lettura | parziale | la ricerca per parole chiave richiede un provider gratuito; con un indirizzo web legge e riassume la pagina |
| 707 | Confronta: prezzi (`web.confronta.prezzi`) | lettura | parziale | la ricerca per parole chiave richiede un provider gratuito; con un indirizzo web legge e riassume la pagina |
| 708 | Riassumi: prezzi (`web.riassumi.prezzi`) | lettura | parziale | la ricerca per parole chiave richiede un provider gratuito; con un indirizzo web legge e riassume la pagina |
| 709 | Monitora: prezzi (`web.monitora.prezzi`) | lettura | da fare | fattibile, da implementare |
| 710 | Salva: prezzi (`web.salva.prezzi`) | scrittura | da fare | fattibile, da implementare |
| 711 | Cerca: recensioni (`web.cerca.recensioni`) | lettura | parziale | la ricerca per parole chiave richiede un provider gratuito; con un indirizzo web legge e riassume la pagina |
| 712 | Confronta: recensioni (`web.confronta.recensioni`) | lettura | parziale | la ricerca per parole chiave richiede un provider gratuito; con un indirizzo web legge e riassume la pagina |
| 713 | Riassumi: recensioni (`web.riassumi.recensioni`) | lettura | parziale | la ricerca per parole chiave richiede un provider gratuito; con un indirizzo web legge e riassume la pagina |
| 714 | Monitora: recensioni (`web.monitora.recensioni`) | lettura | da fare | fattibile, da implementare |
| 715 | Salva: recensioni (`web.salva.recensioni`) | scrittura | da fare | fattibile, da implementare |
| 716 | Cerca: tutorial (`web.cerca.tutorial`) | lettura | parziale | la ricerca per parole chiave richiede un provider gratuito; con un indirizzo web legge e riassume la pagina |
| 717 | Confronta: tutorial (`web.confronta.tutorial`) | lettura | parziale | la ricerca per parole chiave richiede un provider gratuito; con un indirizzo web legge e riassume la pagina |
| 718 | Riassumi: tutorial (`web.riassumi.tutorial`) | lettura | parziale | la ricerca per parole chiave richiede un provider gratuito; con un indirizzo web legge e riassume la pagina |
| 719 | Monitora: tutorial (`web.monitora.tutorial`) | lettura | da fare | fattibile, da implementare |
| 720 | Salva: tutorial (`web.salva.tutorial`) | scrittura | da fare | fattibile, da implementare |
| 721 | Cerca: patch dei giochi (`web.cerca.patch_giochi`) | lettura | parziale | la ricerca per parole chiave richiede un provider gratuito; con un indirizzo web legge e riassume la pagina |
| 722 | Confronta: patch dei giochi (`web.confronta.patch_giochi`) | lettura | parziale | la ricerca per parole chiave richiede un provider gratuito; con un indirizzo web legge e riassume la pagina |
| 723 | Riassumi: patch dei giochi (`web.riassumi.patch_giochi`) | lettura | parziale | la ricerca per parole chiave richiede un provider gratuito; con un indirizzo web legge e riassume la pagina |
| 724 | Monitora: patch dei giochi (`web.monitora.patch_giochi`) | lettura | da fare | fattibile, da implementare |
| 725 | Salva: patch dei giochi (`web.salva.patch_giochi`) | scrittura | da fare | fattibile, da implementare |
| 726 | Cerca: uscite di film (`web.cerca.uscite_film`) | lettura | parziale | la ricerca per parole chiave richiede un provider gratuito; con un indirizzo web legge e riassume la pagina |
| 727 | Confronta: uscite di film (`web.confronta.uscite_film`) | lettura | parziale | la ricerca per parole chiave richiede un provider gratuito; con un indirizzo web legge e riassume la pagina |
| 728 | Riassumi: uscite di film (`web.riassumi.uscite_film`) | lettura | parziale | la ricerca per parole chiave richiede un provider gratuito; con un indirizzo web legge e riassume la pagina |
| 729 | Monitora: uscite di film (`web.monitora.uscite_film`) | lettura | da fare | fattibile, da implementare |
| 730 | Salva: uscite di film (`web.salva.uscite_film`) | scrittura | da fare | fattibile, da implementare |
| 731 | Cerca: eventi locali (`web.cerca.eventi_locali`) | lettura | parziale | la ricerca per parole chiave richiede un provider gratuito; con un indirizzo web legge e riassume la pagina |
| 732 | Confronta: eventi locali (`web.confronta.eventi_locali`) | lettura | parziale | la ricerca per parole chiave richiede un provider gratuito; con un indirizzo web legge e riassume la pagina |
| 733 | Riassumi: eventi locali (`web.riassumi.eventi_locali`) | lettura | parziale | la ricerca per parole chiave richiede un provider gratuito; con un indirizzo web legge e riassume la pagina |
| 734 | Monitora: eventi locali (`web.monitora.eventi_locali`) | lettura | da fare | fattibile, da implementare |
| 735 | Salva: eventi locali (`web.salva.eventi_locali`) | scrittura | da fare | fattibile, da implementare |
| 736 | Cerca: offerte (`web.cerca.offerte`) | lettura | parziale | la ricerca per parole chiave richiede un provider gratuito; con un indirizzo web legge e riassume la pagina |
| 737 | Confronta: offerte (`web.confronta.offerte`) | lettura | parziale | la ricerca per parole chiave richiede un provider gratuito; con un indirizzo web legge e riassume la pagina |
| 738 | Riassumi: offerte (`web.riassumi.offerte`) | lettura | parziale | la ricerca per parole chiave richiede un provider gratuito; con un indirizzo web legge e riassume la pagina |
| 739 | Monitora: offerte (`web.monitora.offerte`) | lettura | da fare | fattibile, da implementare |
| 740 | Salva: offerte (`web.salva.offerte`) | scrittura | da fare | fattibile, da implementare |
| 741 | Cerca: documentazione (`web.cerca.documentazione`) | lettura | parziale | la ricerca per parole chiave richiede un provider gratuito; con un indirizzo web legge e riassume la pagina |
| 742 | Confronta: documentazione (`web.confronta.documentazione`) | lettura | parziale | la ricerca per parole chiave richiede un provider gratuito; con un indirizzo web legge e riassume la pagina |
| 743 | Riassumi: documentazione (`web.riassumi.documentazione`) | lettura | parziale | la ricerca per parole chiave richiede un provider gratuito; con un indirizzo web legge e riassume la pagina |
| 744 | Monitora: documentazione (`web.monitora.documentazione`) | lettura | da fare | fattibile, da implementare |
| 745 | Salva: documentazione (`web.salva.documentazione`) | scrittura | da fare | fattibile, da implementare |
| 746 | Cerca: risultati sportivi (`web.cerca.risultati_sportivi`) | lettura | parziale | la ricerca per parole chiave richiede un provider gratuito; con un indirizzo web legge e riassume la pagina |
| 747 | Confronta: risultati sportivi (`web.confronta.risultati_sportivi`) | lettura | parziale | la ricerca per parole chiave richiede un provider gratuito; con un indirizzo web legge e riassume la pagina |
| 748 | Riassumi: risultati sportivi (`web.riassumi.risultati_sportivi`) | lettura | parziale | la ricerca per parole chiave richiede un provider gratuito; con un indirizzo web legge e riassume la pagina |
| 749 | Monitora: risultati sportivi (`web.monitora.risultati_sportivi`) | lettura | da fare | fattibile, da implementare |
| 750 | Salva: risultati sportivi (`web.salva.risultati_sportivi`) | scrittura | da fare | fattibile, da implementare |

## Casa e spese

| # | Skill | Permesso | Stato | Motivo / nota |
|---:|---|---|---|---|
| 751 | Registra: spese (`casa.registra.spese`) | scrittura | funzionante |  |
| 752 | Organizza: spese (`casa.organizza.spese`) | scrittura | da fare | fattibile, da implementare |
| 753 | Riassumi: spese (`casa.riassumi.spese`) | lettura | funzionante |  |
| 754 | Ricorda: spese (`casa.ricorda.spese`) | scrittura | da fare | fattibile, da implementare |
| 755 | Crea un report su: spese (`casa.report.spese`) | lettura | funzionante |  |
| 756 | Registra: abbonamenti (`casa.registra.abbonamenti`) | scrittura | funzionante |  |
| 757 | Organizza: abbonamenti (`casa.organizza.abbonamenti`) | scrittura | da fare | fattibile, da implementare |
| 758 | Riassumi: abbonamenti (`casa.riassumi.abbonamenti`) | lettura | funzionante |  |
| 759 | Ricorda: abbonamenti (`casa.ricorda.abbonamenti`) | scrittura | da fare | fattibile, da implementare |
| 760 | Crea un report su: abbonamenti (`casa.report.abbonamenti`) | lettura | da fare | fattibile, da implementare |
| 761 | Registra: liste della spesa (`casa.registra.liste_spesa`) | scrittura | da fare | fattibile, da implementare |
| 762 | Organizza: liste della spesa (`casa.organizza.liste_spesa`) | scrittura | funzionante |  |
| 763 | Riassumi: liste della spesa (`casa.riassumi.liste_spesa`) | lettura | da fare | fattibile, da implementare |
| 764 | Ricorda: liste della spesa (`casa.ricorda.liste_spesa`) | scrittura | da fare | fattibile, da implementare |
| 765 | Crea un report su: liste della spesa (`casa.report.liste_spesa`) | lettura | da fare | fattibile, da implementare |
| 766 | Registra: garanzie (`casa.registra.garanzie`) | scrittura | da fare | fattibile, da implementare |
| 767 | Organizza: garanzie (`casa.organizza.garanzie`) | scrittura | da fare | fattibile, da implementare |
| 768 | Riassumi: garanzie (`casa.riassumi.garanzie`) | lettura | da fare | fattibile, da implementare |
| 769 | Ricorda: garanzie (`casa.ricorda.garanzie`) | scrittura | da fare | fattibile, da implementare |
| 770 | Crea un report su: garanzie (`casa.report.garanzie`) | lettura | da fare | fattibile, da implementare |
| 771 | Registra: bollette (`casa.registra.bollette`) | scrittura | funzionante |  |
| 772 | Organizza: bollette (`casa.organizza.bollette`) | scrittura | da fare | fattibile, da implementare |
| 773 | Riassumi: bollette (`casa.riassumi.bollette`) | lettura | funzionante |  |
| 774 | Ricorda: bollette (`casa.ricorda.bollette`) | scrittura | da fare | fattibile, da implementare |
| 775 | Crea un report su: bollette (`casa.report.bollette`) | lettura | funzionante |  |
| 776 | Registra: risparmi (`casa.registra.risparmi`) | scrittura | funzionante |  |
| 777 | Organizza: risparmi (`casa.organizza.risparmi`) | scrittura | da fare | fattibile, da implementare |
| 778 | Riassumi: risparmi (`casa.riassumi.risparmi`) | lettura | funzionante |  |
| 779 | Ricorda: risparmi (`casa.ricorda.risparmi`) | scrittura | da fare | fattibile, da implementare |
| 780 | Crea un report su: risparmi (`casa.report.risparmi`) | lettura | funzionante |  |
| 781 | Registra: regali (`casa.registra.regali`) | scrittura | da fare | fattibile, da implementare |
| 782 | Organizza: regali (`casa.organizza.regali`) | scrittura | da fare | fattibile, da implementare |
| 783 | Riassumi: regali (`casa.riassumi.regali`) | lettura | da fare | fattibile, da implementare |
| 784 | Ricorda: regali (`casa.ricorda.regali`) | scrittura | da fare | fattibile, da implementare |
| 785 | Crea un report su: regali (`casa.report.regali`) | lettura | da fare | fattibile, da implementare |
| 786 | Registra: manutenzioni (`casa.registra.manutenzioni`) | scrittura | da fare | fattibile, da implementare |
| 787 | Organizza: manutenzioni (`casa.organizza.manutenzioni`) | scrittura | da fare | fattibile, da implementare |
| 788 | Riassumi: manutenzioni (`casa.riassumi.manutenzioni`) | lettura | da fare | fattibile, da implementare |
| 789 | Ricorda: manutenzioni (`casa.ricorda.manutenzioni`) | scrittura | da fare | fattibile, da implementare |
| 790 | Crea un report su: manutenzioni (`casa.report.manutenzioni`) | lettura | da fare | fattibile, da implementare |
| 791 | Registra: consegne (`casa.registra.consegne`) | scrittura | da fare | fattibile, da implementare |
| 792 | Organizza: consegne (`casa.organizza.consegne`) | scrittura | da fare | fattibile, da implementare |
| 793 | Riassumi: consegne (`casa.riassumi.consegne`) | lettura | da fare | fattibile, da implementare |
| 794 | Ricorda: consegne (`casa.ricorda.consegne`) | scrittura | da fare | fattibile, da implementare |
| 795 | Crea un report su: consegne (`casa.report.consegne`) | lettura | da fare | fattibile, da implementare |
| 796 | Registra: inventario di casa (`casa.registra.inventario_casa`) | scrittura | da fare | fattibile, da implementare |
| 797 | Organizza: inventario di casa (`casa.organizza.inventario_casa`) | scrittura | da fare | fattibile, da implementare |
| 798 | Riassumi: inventario di casa (`casa.riassumi.inventario_casa`) | lettura | da fare | fattibile, da implementare |
| 799 | Ricorda: inventario di casa (`casa.ricorda.inventario_casa`) | scrittura | da fare | fattibile, da implementare |
| 800 | Crea un report su: inventario di casa (`casa.report.inventario_casa`) | lettura | da fare | fattibile, da implementare |

## Benessere

| # | Skill | Permesso | Stato | Motivo / nota |
|---:|---|---|---|---|
| 801 | Pianifica: pause dallo schermo (`benessere.pianifica.pause_schermo`) | scrittura | funzionante |  |
| 802 | Ricorda: pause dallo schermo (`benessere.ricorda.pause_schermo`) | scrittura | da fare | fattibile, da implementare |
| 803 | Traccia: pause dallo schermo (`benessere.traccia.pause_schermo`) | scrittura | da fare | fattibile, da implementare |
| 804 | Riassumi: pause dallo schermo (`benessere.riassumi.pause_schermo`) | lettura | da fare | fattibile, da implementare |
| 805 | Suggerisci miglioramenti per: pause dallo schermo (`benessere.suggerisci.pause_schermo`) | scrittura | funzionante |  |
| 806 | Pianifica: postura (`benessere.pianifica.postura`) | scrittura | da fare | fattibile, da implementare |
| 807 | Ricorda: postura (`benessere.ricorda.postura`) | scrittura | da fare | fattibile, da implementare |
| 808 | Traccia: postura (`benessere.traccia.postura`) | scrittura | da fare | fattibile, da implementare |
| 809 | Riassumi: postura (`benessere.riassumi.postura`) | lettura | da fare | fattibile, da implementare |
| 810 | Suggerisci miglioramenti per: postura (`benessere.suggerisci.postura`) | scrittura | da fare | fattibile, da implementare |
| 811 | Pianifica: sonno (`benessere.pianifica.sonno`) | scrittura | da fare | fattibile, da implementare |
| 812 | Ricorda: sonno (`benessere.ricorda.sonno`) | scrittura | da fare | fattibile, da implementare |
| 813 | Traccia: sonno (`benessere.traccia.sonno`) | scrittura | da fare | fattibile, da implementare |
| 814 | Riassumi: sonno (`benessere.riassumi.sonno`) | lettura | da fare | fattibile, da implementare |
| 815 | Suggerisci miglioramenti per: sonno (`benessere.suggerisci.sonno`) | scrittura | da fare | fattibile, da implementare |
| 816 | Pianifica: passeggiate (`benessere.pianifica.passeggiate`) | scrittura | da fare | fattibile, da implementare |
| 817 | Ricorda: passeggiate (`benessere.ricorda.passeggiate`) | scrittura | da fare | fattibile, da implementare |
| 818 | Traccia: passeggiate (`benessere.traccia.passeggiate`) | scrittura | da fare | fattibile, da implementare |
| 819 | Riassumi: passeggiate (`benessere.riassumi.passeggiate`) | lettura | da fare | fattibile, da implementare |
| 820 | Suggerisci miglioramenti per: passeggiate (`benessere.suggerisci.passeggiate`) | scrittura | da fare | fattibile, da implementare |
| 821 | Pianifica: stretching (`benessere.pianifica.stretching`) | scrittura | da fare | fattibile, da implementare |
| 822 | Ricorda: stretching (`benessere.ricorda.stretching`) | scrittura | da fare | fattibile, da implementare |
| 823 | Traccia: stretching (`benessere.traccia.stretching`) | scrittura | da fare | fattibile, da implementare |
| 824 | Riassumi: stretching (`benessere.riassumi.stretching`) | lettura | da fare | fattibile, da implementare |
| 825 | Suggerisci miglioramenti per: stretching (`benessere.suggerisci.stretching`) | scrittura | da fare | fattibile, da implementare |
| 826 | Pianifica: lettura (`benessere.pianifica.lettura`) | scrittura | da fare | fattibile, da implementare |
| 827 | Ricorda: lettura (`benessere.ricorda.lettura`) | scrittura | da fare | fattibile, da implementare |
| 828 | Traccia: lettura (`benessere.traccia.lettura`) | scrittura | da fare | fattibile, da implementare |
| 829 | Riassumi: lettura (`benessere.riassumi.lettura`) | lettura | da fare | fattibile, da implementare |
| 830 | Suggerisci miglioramenti per: lettura (`benessere.suggerisci.lettura`) | scrittura | da fare | fattibile, da implementare |
| 831 | Pianifica: tempo al PC (`benessere.pianifica.tempo_pc`) | scrittura | da fare | fattibile, da implementare |
| 832 | Ricorda: tempo al PC (`benessere.ricorda.tempo_pc`) | scrittura | da fare | fattibile, da implementare |
| 833 | Traccia: tempo al PC (`benessere.traccia.tempo_pc`) | scrittura | parziale | il tempo di sistema non e leggibile: conta solo il tempo di ULTRON |
| 834 | Riassumi: tempo al PC (`benessere.riassumi.tempo_pc`) | lettura | da fare | fattibile, da implementare |
| 835 | Suggerisci miglioramenti per: tempo al PC (`benessere.suggerisci.tempo_pc`) | scrittura | da fare | fattibile, da implementare |
| 836 | Pianifica: tempo sui social (`benessere.pianifica.tempo_social`) | scrittura | da fare | fattibile, da implementare |
| 837 | Ricorda: tempo sui social (`benessere.ricorda.tempo_social`) | scrittura | da fare | fattibile, da implementare |
| 838 | Traccia: tempo sui social (`benessere.traccia.tempo_social`) | scrittura | parziale | il tempo di sistema non e leggibile: conta solo il tempo di ULTRON |
| 839 | Riassumi: tempo sui social (`benessere.riassumi.tempo_social`) | lettura | da fare | fattibile, da implementare |
| 840 | Suggerisci miglioramenti per: tempo sui social (`benessere.suggerisci.tempo_social`) | scrittura | da fare | fattibile, da implementare |
| 841 | Pianifica: ordine della scrivania (`benessere.pianifica.ordine_scrivania`) | scrittura | da fare | fattibile, da implementare |
| 842 | Ricorda: ordine della scrivania (`benessere.ricorda.ordine_scrivania`) | scrittura | da fare | fattibile, da implementare |
| 843 | Traccia: ordine della scrivania (`benessere.traccia.ordine_scrivania`) | scrittura | da fare | fattibile, da implementare |
| 844 | Riassumi: ordine della scrivania (`benessere.riassumi.ordine_scrivania`) | lettura | da fare | fattibile, da implementare |
| 845 | Suggerisci miglioramenti per: ordine della scrivania (`benessere.suggerisci.ordine_scrivania`) | scrittura | da fare | fattibile, da implementare |
| 846 | Pianifica: riposo degli occhi (`benessere.pianifica.riposo_occhi`) | scrittura | funzionante |  |
| 847 | Ricorda: riposo degli occhi (`benessere.ricorda.riposo_occhi`) | scrittura | da fare | fattibile, da implementare |
| 848 | Traccia: riposo degli occhi (`benessere.traccia.riposo_occhi`) | scrittura | da fare | fattibile, da implementare |
| 849 | Riassumi: riposo degli occhi (`benessere.riassumi.riposo_occhi`) | lettura | da fare | fattibile, da implementare |
| 850 | Suggerisci miglioramenti per: riposo degli occhi (`benessere.suggerisci.riposo_occhi`) | scrittura | da fare | fattibile, da implementare |

## Voce e interfaccia

| # | Skill | Permesso | Stato | Motivo / nota |
|---:|---|---|---|---|
| 851 | Attiva: parola di attivazione (`voce_ui.attiva.parola_attivazione`) | scrittura | parziale | salva la preferenza in locale; per applicarla subito usa il pannello ULTRON |
| 852 | Disattiva: parola di attivazione (`voce_ui.disattiva.parola_attivazione`) | scrittura | parziale | salva la preferenza in locale; per applicarla subito usa il pannello ULTRON |
| 853 | Personalizza: parola di attivazione (`voce_ui.personalizza.parola_attivazione`) | scrittura | parziale | salva la preferenza in locale; per applicarla subito usa il pannello ULTRON |
| 854 | Prova: parola di attivazione (`voce_ui.prova.parola_attivazione`) | azione | parziale | salva la preferenza in locale; per applicarla subito usa il pannello ULTRON |
| 855 | Salva un preset di: parola di attivazione (`voce_ui.salva_preset.parola_attivazione`) | scrittura | parziale | salva la preferenza in locale; per applicarla subito usa il pannello ULTRON |
| 856 | Attiva: voce (`voce_ui.attiva.voce`) | scrittura | parziale | salva la preferenza in locale; per applicarla subito usa il pannello ULTRON |
| 857 | Disattiva: voce (`voce_ui.disattiva.voce`) | scrittura | parziale | salva la preferenza in locale; per applicarla subito usa il pannello ULTRON |
| 858 | Personalizza: voce (`voce_ui.personalizza.voce`) | scrittura | parziale | salva la preferenza in locale; per applicarla subito usa il pannello ULTRON |
| 859 | Prova: voce (`voce_ui.prova.voce`) | azione | parziale | salva la preferenza in locale; per applicarla subito usa il pannello ULTRON |
| 860 | Salva un preset di: voce (`voce_ui.salva_preset.voce`) | scrittura | parziale | salva la preferenza in locale; per applicarla subito usa il pannello ULTRON |
| 861 | Attiva: lingua italiana (`voce_ui.attiva.lingua_italiana`) | scrittura | parziale | salva la preferenza in locale; per applicarla subito usa il pannello ULTRON |
| 862 | Disattiva: lingua italiana (`voce_ui.disattiva.lingua_italiana`) | scrittura | parziale | salva la preferenza in locale; per applicarla subito usa il pannello ULTRON |
| 863 | Personalizza: lingua italiana (`voce_ui.personalizza.lingua_italiana`) | scrittura | parziale | salva la preferenza in locale; per applicarla subito usa il pannello ULTRON |
| 864 | Prova: lingua italiana (`voce_ui.prova.lingua_italiana`) | azione | parziale | salva la preferenza in locale; per applicarla subito usa il pannello ULTRON |
| 865 | Salva un preset di: lingua italiana (`voce_ui.salva_preset.lingua_italiana`) | scrittura | parziale | salva la preferenza in locale; per applicarla subito usa il pannello ULTRON |
| 866 | Attiva: sottotitoli a schermo (`voce_ui.attiva.sottotitoli_schermo`) | scrittura | parziale | funzione non ancora presente nella UI: salva solo la preferenza in locale |
| 867 | Disattiva: sottotitoli a schermo (`voce_ui.disattiva.sottotitoli_schermo`) | scrittura | parziale | funzione non ancora presente nella UI: salva solo la preferenza in locale |
| 868 | Personalizza: sottotitoli a schermo (`voce_ui.personalizza.sottotitoli_schermo`) | scrittura | parziale | funzione non ancora presente nella UI: salva solo la preferenza in locale |
| 869 | Prova: sottotitoli a schermo (`voce_ui.prova.sottotitoli_schermo`) | azione | parziale | funzione non ancora presente nella UI: salva solo la preferenza in locale |
| 870 | Salva un preset di: sottotitoli a schermo (`voce_ui.salva_preset.sottotitoli_schermo`) | scrittura | parziale | funzione non ancora presente nella UI: salva solo la preferenza in locale |
| 871 | Attiva: tema grafico (`voce_ui.attiva.tema_grafico`) | scrittura | parziale | salva la preferenza in locale; per applicarla subito usa il pannello ULTRON |
| 872 | Disattiva: tema grafico (`voce_ui.disattiva.tema_grafico`) | scrittura | parziale | salva la preferenza in locale; per applicarla subito usa il pannello ULTRON |
| 873 | Personalizza: tema grafico (`voce_ui.personalizza.tema_grafico`) | scrittura | parziale | salva la preferenza in locale; per applicarla subito usa il pannello ULTRON |
| 874 | Prova: tema grafico (`voce_ui.prova.tema_grafico`) | azione | parziale | salva la preferenza in locale; per applicarla subito usa il pannello ULTRON |
| 875 | Salva un preset di: tema grafico (`voce_ui.salva_preset.tema_grafico`) | scrittura | parziale | salva la preferenza in locale; per applicarla subito usa il pannello ULTRON |
| 876 | Attiva: notifiche (`voce_ui.attiva.notifiche`) | scrittura | parziale | funzione non ancora presente nella UI: salva solo la preferenza in locale |
| 877 | Disattiva: notifiche (`voce_ui.disattiva.notifiche`) | scrittura | parziale | funzione non ancora presente nella UI: salva solo la preferenza in locale |
| 878 | Personalizza: notifiche (`voce_ui.personalizza.notifiche`) | scrittura | parziale | funzione non ancora presente nella UI: salva solo la preferenza in locale |
| 879 | Prova: notifiche (`voce_ui.prova.notifiche`) | azione | parziale | funzione non ancora presente nella UI: salva solo la preferenza in locale |
| 880 | Salva un preset di: notifiche (`voce_ui.salva_preset.notifiche`) | scrittura | parziale | funzione non ancora presente nella UI: salva solo la preferenza in locale |
| 881 | Attiva: scorciatoie (`voce_ui.attiva.scorciatoie`) | scrittura | parziale | funzione non ancora presente nella UI: salva solo la preferenza in locale |
| 882 | Disattiva: scorciatoie (`voce_ui.disattiva.scorciatoie`) | scrittura | parziale | funzione non ancora presente nella UI: salva solo la preferenza in locale |
| 883 | Personalizza: scorciatoie (`voce_ui.personalizza.scorciatoie`) | scrittura | parziale | funzione non ancora presente nella UI: salva solo la preferenza in locale |
| 884 | Prova: scorciatoie (`voce_ui.prova.scorciatoie`) | azione | parziale | funzione non ancora presente nella UI: salva solo la preferenza in locale |
| 885 | Salva un preset di: scorciatoie (`voce_ui.salva_preset.scorciatoie`) | scrittura | parziale | funzione non ancora presente nella UI: salva solo la preferenza in locale |
| 886 | Attiva: dettatura (`voce_ui.attiva.dettatura`) | scrittura | parziale | funzione non ancora presente nella UI: salva solo la preferenza in locale |
| 887 | Disattiva: dettatura (`voce_ui.disattiva.dettatura`) | scrittura | parziale | funzione non ancora presente nella UI: salva solo la preferenza in locale |
| 888 | Personalizza: dettatura (`voce_ui.personalizza.dettatura`) | scrittura | parziale | funzione non ancora presente nella UI: salva solo la preferenza in locale |
| 889 | Prova: dettatura (`voce_ui.prova.dettatura`) | azione | parziale | funzione non ancora presente nella UI: salva solo la preferenza in locale |
| 890 | Salva un preset di: dettatura (`voce_ui.salva_preset.dettatura`) | scrittura | parziale | funzione non ancora presente nella UI: salva solo la preferenza in locale |
| 891 | Attiva: modalità silenziosa (`voce_ui.attiva.modalita_silenziosa`) | scrittura | parziale | funzione non ancora presente nella UI: salva solo la preferenza in locale |
| 892 | Disattiva: modalità silenziosa (`voce_ui.disattiva.modalita_silenziosa`) | scrittura | parziale | funzione non ancora presente nella UI: salva solo la preferenza in locale |
| 893 | Personalizza: modalità silenziosa (`voce_ui.personalizza.modalita_silenziosa`) | scrittura | parziale | funzione non ancora presente nella UI: salva solo la preferenza in locale |
| 894 | Prova: modalità silenziosa (`voce_ui.prova.modalita_silenziosa`) | azione | parziale | funzione non ancora presente nella UI: salva solo la preferenza in locale |
| 895 | Salva un preset di: modalità silenziosa (`voce_ui.salva_preset.modalita_silenziosa`) | scrittura | parziale | funzione non ancora presente nella UI: salva solo la preferenza in locale |
| 896 | Attiva: pannello principale (`voce_ui.attiva.pannello_principale`) | scrittura | parziale | salva la preferenza in locale; per applicarla subito usa il pannello ULTRON |
| 897 | Disattiva: pannello principale (`voce_ui.disattiva.pannello_principale`) | scrittura | parziale | salva la preferenza in locale; per applicarla subito usa il pannello ULTRON |
| 898 | Personalizza: pannello principale (`voce_ui.personalizza.pannello_principale`) | scrittura | parziale | salva la preferenza in locale; per applicarla subito usa il pannello ULTRON |
| 899 | Prova: pannello principale (`voce_ui.prova.pannello_principale`) | azione | parziale | salva la preferenza in locale; per applicarla subito usa il pannello ULTRON |
| 900 | Salva un preset di: pannello principale (`voce_ui.salva_preset.pannello_principale`) | scrittura | parziale | salva la preferenza in locale; per applicarla subito usa il pannello ULTRON |

## Automazioni

| # | Skill | Permesso | Stato | Motivo / nota |
|---:|---|---|---|---|
| 901 | Crea: routine del mattino (`automazioni.crea.routine_mattino`) | scrittura | funzionante |  |
| 902 | Avvia: routine del mattino (`automazioni.avvia.routine_mattino`) | azione | funzionante |  |
| 903 | Metti in pausa: routine del mattino (`automazioni.pausa.routine_mattino`) | azione | da fare | fattibile, da implementare |
| 904 | Modifica: routine del mattino (`automazioni.modifica.routine_mattino`) | scrittura | funzionante |  |
| 905 | Controlla il registro di: routine del mattino (`automazioni.registro.routine_mattino`) | lettura | funzionante |  |
| 906 | Crea: routine di studio (`automazioni.crea.routine_studio`) | scrittura | da fare | fattibile, da implementare |
| 907 | Avvia: routine di studio (`automazioni.avvia.routine_studio`) | azione | da fare | fattibile, da implementare |
| 908 | Metti in pausa: routine di studio (`automazioni.pausa.routine_studio`) | azione | da fare | fattibile, da implementare |
| 909 | Modifica: routine di studio (`automazioni.modifica.routine_studio`) | scrittura | da fare | fattibile, da implementare |
| 910 | Controlla il registro di: routine di studio (`automazioni.registro.routine_studio`) | lettura | da fare | fattibile, da implementare |
| 911 | Crea: routine di gioco (`automazioni.crea.routine_gioco`) | scrittura | da fare | fattibile, da implementare |
| 912 | Avvia: routine di gioco (`automazioni.avvia.routine_gioco`) | azione | da fare | fattibile, da implementare |
| 913 | Metti in pausa: routine di gioco (`automazioni.pausa.routine_gioco`) | azione | da fare | fattibile, da implementare |
| 914 | Modifica: routine di gioco (`automazioni.modifica.routine_gioco`) | scrittura | da fare | fattibile, da implementare |
| 915 | Controlla il registro di: routine di gioco (`automazioni.registro.routine_gioco`) | lettura | da fare | fattibile, da implementare |
| 916 | Crea: routine di streaming (`automazioni.crea.routine_streaming`) | scrittura | da fare | fattibile, da implementare |
| 917 | Avvia: routine di streaming (`automazioni.avvia.routine_streaming`) | azione | da fare | fattibile, da implementare |
| 918 | Metti in pausa: routine di streaming (`automazioni.pausa.routine_streaming`) | azione | da fare | fattibile, da implementare |
| 919 | Modifica: routine di streaming (`automazioni.modifica.routine_streaming`) | scrittura | da fare | fattibile, da implementare |
| 920 | Controlla il registro di: routine di streaming (`automazioni.registro.routine_streaming`) | lettura | da fare | fattibile, da implementare |
| 921 | Crea: routine serale (`automazioni.crea.routine_serale`) | scrittura | da fare | fattibile, da implementare |
| 922 | Avvia: routine serale (`automazioni.avvia.routine_serale`) | azione | da fare | fattibile, da implementare |
| 923 | Metti in pausa: routine serale (`automazioni.pausa.routine_serale`) | azione | da fare | fattibile, da implementare |
| 924 | Modifica: routine serale (`automazioni.modifica.routine_serale`) | scrittura | da fare | fattibile, da implementare |
| 925 | Controlla il registro di: routine serale (`automazioni.registro.routine_serale`) | lettura | da fare | fattibile, da implementare |
| 926 | Crea: flussi di backup (`automazioni.crea.flussi_backup`) | scrittura | da fare | fattibile, da implementare |
| 927 | Avvia: flussi di backup (`automazioni.avvia.flussi_backup`) | azione | da fare | fattibile, da implementare |
| 928 | Metti in pausa: flussi di backup (`automazioni.pausa.flussi_backup`) | azione | da fare | fattibile, da implementare |
| 929 | Modifica: flussi di backup (`automazioni.modifica.flussi_backup`) | scrittura | da fare | fattibile, da implementare |
| 930 | Controlla il registro di: flussi di backup (`automazioni.registro.flussi_backup`) | lettura | da fare | fattibile, da implementare |
| 931 | Crea: flussi per i download (`automazioni.crea.flussi_download`) | scrittura | da fare | fattibile, da implementare |
| 932 | Avvia: flussi per i download (`automazioni.avvia.flussi_download`) | azione | da fare | fattibile, da implementare |
| 933 | Metti in pausa: flussi per i download (`automazioni.pausa.flussi_download`) | azione | da fare | fattibile, da implementare |
| 934 | Modifica: flussi per i download (`automazioni.modifica.flussi_download`) | scrittura | da fare | fattibile, da implementare |
| 935 | Controlla il registro di: flussi per i download (`automazioni.registro.flussi_download`) | lettura | da fare | fattibile, da implementare |
| 936 | Crea: promemoria ricorrenti (`automazioni.crea.promemoria_ricorrenti`) | scrittura | da fare | fattibile, da implementare |
| 937 | Avvia: promemoria ricorrenti (`automazioni.avvia.promemoria_ricorrenti`) | azione | da fare | fattibile, da implementare |
| 938 | Metti in pausa: promemoria ricorrenti (`automazioni.pausa.promemoria_ricorrenti`) | azione | da fare | fattibile, da implementare |
| 939 | Modifica: promemoria ricorrenti (`automazioni.modifica.promemoria_ricorrenti`) | scrittura | da fare | fattibile, da implementare |
| 940 | Controlla il registro di: promemoria ricorrenti (`automazioni.registro.promemoria_ricorrenti`) | lettura | da fare | fattibile, da implementare |
| 941 | Crea: macro da tastiera (`automazioni.crea.macro_tastiera`) | scrittura | funzionante |  |
| 942 | Avvia: macro da tastiera (`automazioni.avvia.macro_tastiera`) | azione | funzionante |  |
| 943 | Metti in pausa: macro da tastiera (`automazioni.pausa.macro_tastiera`) | azione | da fare | fattibile, da implementare |
| 944 | Modifica: macro da tastiera (`automazioni.modifica.macro_tastiera`) | scrittura | funzionante |  |
| 945 | Controlla il registro di: macro da tastiera (`automazioni.registro.macro_tastiera`) | lettura | funzionante |  |
| 946 | Crea: attività pianificate (`automazioni.crea.attivita_pianificate`) | scrittura | da fare | fattibile, da implementare |
| 947 | Avvia: attività pianificate (`automazioni.avvia.attivita_pianificate`) | azione | da fare | fattibile, da implementare |
| 948 | Metti in pausa: attività pianificate (`automazioni.pausa.attivita_pianificate`) | azione | da fare | fattibile, da implementare |
| 949 | Modifica: attività pianificate (`automazioni.modifica.attivita_pianificate`) | scrittura | da fare | fattibile, da implementare |
| 950 | Controlla il registro di: attività pianificate (`automazioni.registro.attivita_pianificate`) | lettura | da fare | fattibile, da implementare |

## Gestione Ultron

| # | Skill | Permesso | Stato | Motivo / nota |
|---:|---|---|---|---|
| 951 | Mostra: elenco skill (`gestione.mostra.elenco_skill`) | lettura | funzionante |  |
| 952 | Configura: elenco skill (`gestione.configura.elenco_skill`) | scrittura | da fare | fattibile, da implementare |
| 953 | Testa: elenco skill (`gestione.testa.elenco_skill`) | azione | da fare | fattibile, da implementare |
| 954 | Esporta: elenco skill (`gestione.esporta.elenco_skill`) | lettura | da fare | fattibile, da implementare |
| 955 | Ripristina: elenco skill (`gestione.ripristina.elenco_skill`) | scrittura | da fare | fattibile, da implementare |
| 956 | Mostra: memoria (`gestione.mostra.memoria`) | lettura | da fare | fattibile, da implementare |
| 957 | Configura: memoria (`gestione.configura.memoria`) | scrittura | da fare | fattibile, da implementare |
| 958 | Testa: memoria (`gestione.testa.memoria`) | azione | da fare | fattibile, da implementare |
| 959 | Esporta: memoria (`gestione.esporta.memoria`) | lettura | da fare | fattibile, da implementare |
| 960 | Ripristina: memoria (`gestione.ripristina.memoria`) | scrittura | da fare | fattibile, da implementare |
| 961 | Mostra: permessi (`gestione.mostra.permessi`) | lettura | da fare | fattibile, da implementare |
| 962 | Configura: permessi (`gestione.configura.permessi`) | scrittura | da fare | fattibile, da implementare |
| 963 | Testa: permessi (`gestione.testa.permessi`) | azione | da fare | fattibile, da implementare |
| 964 | Esporta: permessi (`gestione.esporta.permessi`) | lettura | da fare | fattibile, da implementare |
| 965 | Ripristina: permessi (`gestione.ripristina.permessi`) | scrittura | da fare | fattibile, da implementare |
| 966 | Mostra: registro azioni (`gestione.mostra.registro_azioni`) | lettura | da fare | fattibile, da implementare |
| 967 | Configura: registro azioni (`gestione.configura.registro_azioni`) | scrittura | da fare | fattibile, da implementare |
| 968 | Testa: registro azioni (`gestione.testa.registro_azioni`) | azione | da fare | fattibile, da implementare |
| 969 | Esporta: registro azioni (`gestione.esporta.registro_azioni`) | lettura | da fare | fattibile, da implementare |
| 970 | Ripristina: registro azioni (`gestione.ripristina.registro_azioni`) | scrittura | da fare | fattibile, da implementare |
| 971 | Mostra: modelli Ollama (`gestione.mostra.modelli_ollama`) | lettura | da fare | fattibile, da implementare |
| 972 | Configura: modelli Ollama (`gestione.configura.modelli_ollama`) | scrittura | da fare | fattibile, da implementare |
| 973 | Testa: modelli Ollama (`gestione.testa.modelli_ollama`) | azione | da fare | fattibile, da implementare |
| 974 | Esporta: modelli Ollama (`gestione.esporta.modelli_ollama`) | lettura | da fare | fattibile, da implementare |
| 975 | Ripristina: modelli Ollama (`gestione.ripristina.modelli_ollama`) | scrittura | da fare | fattibile, da implementare |
| 976 | Mostra: plugin (`gestione.mostra.plugin`) | lettura | da fare | fattibile, da implementare |
| 977 | Configura: plugin (`gestione.configura.plugin`) | scrittura | da fare | fattibile, da implementare |
| 978 | Testa: plugin (`gestione.testa.plugin`) | azione | da fare | fattibile, da implementare |
| 979 | Esporta: plugin (`gestione.esporta.plugin`) | lettura | da fare | fattibile, da implementare |
| 980 | Ripristina: plugin (`gestione.ripristina.plugin`) | scrittura | da fare | fattibile, da implementare |
| 981 | Mostra: impostazioni (`gestione.mostra.impostazioni`) | lettura | da fare | fattibile, da implementare |
| 982 | Configura: impostazioni (`gestione.configura.impostazioni`) | scrittura | da fare | fattibile, da implementare |
| 983 | Testa: impostazioni (`gestione.testa.impostazioni`) | azione | da fare | fattibile, da implementare |
| 984 | Esporta: impostazioni (`gestione.esporta.impostazioni`) | lettura | da fare | fattibile, da implementare |
| 985 | Ripristina: impostazioni (`gestione.ripristina.impostazioni`) | scrittura | da fare | fattibile, da implementare |
| 986 | Mostra: profili utente (`gestione.mostra.profili_utente`) | lettura | da fare | fattibile, da implementare |
| 987 | Configura: profili utente (`gestione.configura.profili_utente`) | scrittura | da fare | fattibile, da implementare |
| 988 | Testa: profili utente (`gestione.testa.profili_utente`) | azione | da fare | fattibile, da implementare |
| 989 | Esporta: profili utente (`gestione.esporta.profili_utente`) | lettura | da fare | fattibile, da implementare |
| 990 | Ripristina: profili utente (`gestione.ripristina.profili_utente`) | scrittura | da fare | fattibile, da implementare |
| 991 | Mostra: cronologia (`gestione.mostra.cronologia`) | lettura | da fare | fattibile, da implementare |
| 992 | Configura: cronologia (`gestione.configura.cronologia`) | scrittura | da fare | fattibile, da implementare |
| 993 | Testa: cronologia (`gestione.testa.cronologia`) | azione | da fare | fattibile, da implementare |
| 994 | Esporta: cronologia (`gestione.esporta.cronologia`) | lettura | da fare | fattibile, da implementare |
| 995 | Ripristina: cronologia (`gestione.ripristina.cronologia`) | scrittura | da fare | fattibile, da implementare |
| 996 | Mostra: conferme di sicurezza (`gestione.mostra.conferme_sicurezza`) | lettura | da fare | fattibile, da implementare |
| 997 | Configura: conferme di sicurezza (`gestione.configura.conferme_sicurezza`) | scrittura | da fare | fattibile, da implementare |
| 998 | Testa: conferme di sicurezza (`gestione.testa.conferme_sicurezza`) | azione | da fare | fattibile, da implementare |
| 999 | Esporta: conferme di sicurezza (`gestione.esporta.conferme_sicurezza`) | lettura | da fare | fattibile, da implementare |
| 1000 | Ripristina: conferme di sicurezza (`gestione.ripristina.conferme_sicurezza`) | scrittura | da fare | fattibile, da implementare |

## Finanze personali

| # | Skill | Permesso | Stato | Motivo / nota |
|---:|---|---|---|---|
| 1001 | Registra: entrate (`finanze.registra.entrate`) | scrittura | parziale | solo lettura, registrazione locale e simulazioni; nessun pagamento, trading o spostamento di denaro |
| 1002 | Classifica: entrate (`finanze.classifica.entrate`) | scrittura | parziale | solo lettura, registrazione locale e simulazioni; nessun pagamento, trading o spostamento di denaro |
| 1003 | Analizza: entrate (`finanze.analizza.entrate`) | lettura | parziale | solo lettura, registrazione locale e simulazioni; nessun pagamento, trading o spostamento di denaro |
| 1004 | Crea un report su: entrate (`finanze.report.entrate`) | lettura | parziale | solo lettura, registrazione locale e simulazioni; nessun pagamento, trading o spostamento di denaro |
| 1005 | Avvisa su: entrate (`finanze.avvisa.entrate`) | lettura | parziale | solo lettura, registrazione locale e simulazioni; nessun pagamento, trading o spostamento di denaro |
| 1006 | Registra: uscite (`finanze.registra.uscite`) | scrittura | parziale | solo lettura, registrazione locale e simulazioni; nessun pagamento, trading o spostamento di denaro |
| 1007 | Classifica: uscite (`finanze.classifica.uscite`) | scrittura | parziale | solo lettura, registrazione locale e simulazioni; nessun pagamento, trading o spostamento di denaro |
| 1008 | Analizza: uscite (`finanze.analizza.uscite`) | lettura | parziale | solo lettura, registrazione locale e simulazioni; nessun pagamento, trading o spostamento di denaro |
| 1009 | Crea un report su: uscite (`finanze.report.uscite`) | lettura | parziale | solo lettura, registrazione locale e simulazioni; nessun pagamento, trading o spostamento di denaro |
| 1010 | Avvisa su: uscite (`finanze.avvisa.uscite`) | lettura | parziale | solo lettura, registrazione locale e simulazioni; nessun pagamento, trading o spostamento di denaro |
| 1011 | Registra: budget mensile (`finanze.registra.budget_mensile`) | scrittura | parziale | solo lettura, registrazione locale e simulazioni; nessun pagamento, trading o spostamento di denaro |
| 1012 | Classifica: budget mensile (`finanze.classifica.budget_mensile`) | scrittura | parziale | solo lettura, registrazione locale e simulazioni; nessun pagamento, trading o spostamento di denaro |
| 1013 | Analizza: budget mensile (`finanze.analizza.budget_mensile`) | lettura | parziale | solo lettura, registrazione locale e simulazioni; nessun pagamento, trading o spostamento di denaro |
| 1014 | Crea un report su: budget mensile (`finanze.report.budget_mensile`) | lettura | parziale | solo lettura, registrazione locale e simulazioni; nessun pagamento, trading o spostamento di denaro |
| 1015 | Avvisa su: budget mensile (`finanze.avvisa.budget_mensile`) | lettura | parziale | solo lettura, registrazione locale e simulazioni; nessun pagamento, trading o spostamento di denaro |
| 1016 | Registra: obiettivi di risparmio (`finanze.registra.obiettivi_risparmio`) | scrittura | parziale | solo lettura, registrazione locale e simulazioni; nessun pagamento, trading o spostamento di denaro |
| 1017 | Classifica: obiettivi di risparmio (`finanze.classifica.obiettivi_risparmio`) | scrittura | parziale | solo lettura, registrazione locale e simulazioni; nessun pagamento, trading o spostamento di denaro |
| 1018 | Analizza: obiettivi di risparmio (`finanze.analizza.obiettivi_risparmio`) | lettura | parziale | solo lettura, registrazione locale e simulazioni; nessun pagamento, trading o spostamento di denaro |
| 1019 | Crea un report su: obiettivi di risparmio (`finanze.report.obiettivi_risparmio`) | lettura | parziale | solo lettura, registrazione locale e simulazioni; nessun pagamento, trading o spostamento di denaro |
| 1020 | Avvisa su: obiettivi di risparmio (`finanze.avvisa.obiettivi_risparmio`) | lettura | parziale | solo lettura, registrazione locale e simulazioni; nessun pagamento, trading o spostamento di denaro |
| 1021 | Registra: paghetta o stipendio (`finanze.registra.paghetta_stipendio`) | scrittura | parziale | solo lettura, registrazione locale e simulazioni; nessun pagamento, trading o spostamento di denaro |
| 1022 | Classifica: paghetta o stipendio (`finanze.classifica.paghetta_stipendio`) | scrittura | parziale | solo lettura, registrazione locale e simulazioni; nessun pagamento, trading o spostamento di denaro |
| 1023 | Analizza: paghetta o stipendio (`finanze.analizza.paghetta_stipendio`) | lettura | parziale | solo lettura, registrazione locale e simulazioni; nessun pagamento, trading o spostamento di denaro |
| 1024 | Crea un report su: paghetta o stipendio (`finanze.report.paghetta_stipendio`) | lettura | parziale | solo lettura, registrazione locale e simulazioni; nessun pagamento, trading o spostamento di denaro |
| 1025 | Avvisa su: paghetta o stipendio (`finanze.avvisa.paghetta_stipendio`) | lettura | parziale | solo lettura, registrazione locale e simulazioni; nessun pagamento, trading o spostamento di denaro |
| 1026 | Registra: contanti (`finanze.registra.contanti`) | scrittura | parziale | solo lettura, registrazione locale e simulazioni; nessun pagamento, trading o spostamento di denaro |
| 1027 | Classifica: contanti (`finanze.classifica.contanti`) | scrittura | parziale | solo lettura, registrazione locale e simulazioni; nessun pagamento, trading o spostamento di denaro |
| 1028 | Analizza: contanti (`finanze.analizza.contanti`) | lettura | parziale | solo lettura, registrazione locale e simulazioni; nessun pagamento, trading o spostamento di denaro |
| 1029 | Crea un report su: contanti (`finanze.report.contanti`) | lettura | parziale | solo lettura, registrazione locale e simulazioni; nessun pagamento, trading o spostamento di denaro |
| 1030 | Avvisa su: contanti (`finanze.avvisa.contanti`) | lettura | parziale | solo lettura, registrazione locale e simulazioni; nessun pagamento, trading o spostamento di denaro |
| 1031 | Registra: rimborsi (`finanze.registra.rimborsi`) | scrittura | parziale | solo lettura, registrazione locale e simulazioni; nessun pagamento, trading o spostamento di denaro |
| 1032 | Classifica: rimborsi (`finanze.classifica.rimborsi`) | scrittura | parziale | solo lettura, registrazione locale e simulazioni; nessun pagamento, trading o spostamento di denaro |
| 1033 | Analizza: rimborsi (`finanze.analizza.rimborsi`) | lettura | parziale | solo lettura, registrazione locale e simulazioni; nessun pagamento, trading o spostamento di denaro |
| 1034 | Crea un report su: rimborsi (`finanze.report.rimborsi`) | lettura | parziale | solo lettura, registrazione locale e simulazioni; nessun pagamento, trading o spostamento di denaro |
| 1035 | Avvisa su: rimborsi (`finanze.avvisa.rimborsi`) | lettura | parziale | solo lettura, registrazione locale e simulazioni; nessun pagamento, trading o spostamento di denaro |
| 1036 | Registra: acquisti online (`finanze.registra.acquisti_online`) | scrittura | parziale | solo lettura, registrazione locale e simulazioni; nessun pagamento, trading o spostamento di denaro |
| 1037 | Classifica: acquisti online (`finanze.classifica.acquisti_online`) | scrittura | parziale | solo lettura, registrazione locale e simulazioni; nessun pagamento, trading o spostamento di denaro |
| 1038 | Analizza: acquisti online (`finanze.analizza.acquisti_online`) | lettura | parziale | solo lettura, registrazione locale e simulazioni; nessun pagamento, trading o spostamento di denaro |
| 1039 | Crea un report su: acquisti online (`finanze.report.acquisti_online`) | lettura | parziale | solo lettura, registrazione locale e simulazioni; nessun pagamento, trading o spostamento di denaro |
| 1040 | Avvisa su: acquisti online (`finanze.avvisa.acquisti_online`) | lettura | parziale | solo lettura, registrazione locale e simulazioni; nessun pagamento, trading o spostamento di denaro |
| 1041 | Registra: spese ricorrenti (`finanze.registra.spese_ricorrenti`) | scrittura | parziale | solo lettura, registrazione locale e simulazioni; nessun pagamento, trading o spostamento di denaro |
| 1042 | Classifica: spese ricorrenti (`finanze.classifica.spese_ricorrenti`) | scrittura | parziale | solo lettura, registrazione locale e simulazioni; nessun pagamento, trading o spostamento di denaro |
| 1043 | Analizza: spese ricorrenti (`finanze.analizza.spese_ricorrenti`) | lettura | parziale | solo lettura, registrazione locale e simulazioni; nessun pagamento, trading o spostamento di denaro |
| 1044 | Crea un report su: spese ricorrenti (`finanze.report.spese_ricorrenti`) | lettura | parziale | solo lettura, registrazione locale e simulazioni; nessun pagamento, trading o spostamento di denaro |
| 1045 | Avvisa su: spese ricorrenti (`finanze.avvisa.spese_ricorrenti`) | lettura | parziale | solo lettura, registrazione locale e simulazioni; nessun pagamento, trading o spostamento di denaro |
| 1046 | Registra: acquisti in-game (`finanze.registra.acquisti_in_game`) | scrittura | parziale | solo lettura, registrazione locale e simulazioni; nessun pagamento, trading o spostamento di denaro |
| 1047 | Classifica: acquisti in-game (`finanze.classifica.acquisti_in_game`) | scrittura | parziale | solo lettura, registrazione locale e simulazioni; nessun pagamento, trading o spostamento di denaro |
| 1048 | Analizza: acquisti in-game (`finanze.analizza.acquisti_in_game`) | lettura | parziale | solo lettura, registrazione locale e simulazioni; nessun pagamento, trading o spostamento di denaro |
| 1049 | Crea un report su: acquisti in-game (`finanze.report.acquisti_in_game`) | lettura | parziale | solo lettura, registrazione locale e simulazioni; nessun pagamento, trading o spostamento di denaro |
| 1050 | Avvisa su: acquisti in-game (`finanze.avvisa.acquisti_in_game`) | lettura | parziale | solo lettura, registrazione locale e simulazioni; nessun pagamento, trading o spostamento di denaro |

## Studio dei mercati

| # | Skill | Permesso | Stato | Motivo / nota |
|---:|---|---|---|---|
| 1051 | Spiega: azioni (`mercati.spiega.azioni`) | lettura | parziale | spiegazioni, confronti e simulazioni; dati solo da fonti pubbliche, nessun ordine e nessun consiglio certo |
| 1052 | Segui: azioni (`mercati.segui.azioni`) | esterna | parziale | spiegazioni, confronti e simulazioni; dati solo da fonti pubbliche, nessun ordine e nessun consiglio certo |
| 1053 | Confronta: azioni (`mercati.confronta.azioni`) | lettura | parziale | spiegazioni, confronti e simulazioni; dati solo da fonti pubbliche, nessun ordine e nessun consiglio certo |
| 1054 | Riassumi: azioni (`mercati.riassumi.azioni`) | lettura | parziale | spiegazioni, confronti e simulazioni; dati solo da fonti pubbliche, nessun ordine e nessun consiglio certo |
| 1055 | Crea una simulazione su: azioni (`mercati.simulazione.azioni`) | scrittura | parziale | spiegazioni, confronti e simulazioni; dati solo da fonti pubbliche, nessun ordine e nessun consiglio certo |
| 1056 | Spiega: ETF (`mercati.spiega.etf`) | lettura | parziale | spiegazioni, confronti e simulazioni; dati solo da fonti pubbliche, nessun ordine e nessun consiglio certo |
| 1057 | Segui: ETF (`mercati.segui.etf`) | esterna | parziale | spiegazioni, confronti e simulazioni; dati solo da fonti pubbliche, nessun ordine e nessun consiglio certo |
| 1058 | Confronta: ETF (`mercati.confronta.etf`) | lettura | parziale | spiegazioni, confronti e simulazioni; dati solo da fonti pubbliche, nessun ordine e nessun consiglio certo |
| 1059 | Riassumi: ETF (`mercati.riassumi.etf`) | lettura | parziale | spiegazioni, confronti e simulazioni; dati solo da fonti pubbliche, nessun ordine e nessun consiglio certo |
| 1060 | Crea una simulazione su: ETF (`mercati.simulazione.etf`) | scrittura | parziale | spiegazioni, confronti e simulazioni; dati solo da fonti pubbliche, nessun ordine e nessun consiglio certo |
| 1061 | Spiega: obbligazioni (`mercati.spiega.obbligazioni`) | lettura | parziale | spiegazioni, confronti e simulazioni; dati solo da fonti pubbliche, nessun ordine e nessun consiglio certo |
| 1062 | Segui: obbligazioni (`mercati.segui.obbligazioni`) | esterna | parziale | spiegazioni, confronti e simulazioni; dati solo da fonti pubbliche, nessun ordine e nessun consiglio certo |
| 1063 | Confronta: obbligazioni (`mercati.confronta.obbligazioni`) | lettura | parziale | spiegazioni, confronti e simulazioni; dati solo da fonti pubbliche, nessun ordine e nessun consiglio certo |
| 1064 | Riassumi: obbligazioni (`mercati.riassumi.obbligazioni`) | lettura | parziale | spiegazioni, confronti e simulazioni; dati solo da fonti pubbliche, nessun ordine e nessun consiglio certo |
| 1065 | Crea una simulazione su: obbligazioni (`mercati.simulazione.obbligazioni`) | scrittura | parziale | spiegazioni, confronti e simulazioni; dati solo da fonti pubbliche, nessun ordine e nessun consiglio certo |
| 1066 | Spiega: criptovalute (`mercati.spiega.criptovalute`) | lettura | parziale | spiegazioni, confronti e simulazioni; dati solo da fonti pubbliche, nessun ordine e nessun consiglio certo |
| 1067 | Segui: criptovalute (`mercati.segui.criptovalute`) | esterna | parziale | spiegazioni, confronti e simulazioni; dati solo da fonti pubbliche, nessun ordine e nessun consiglio certo |
| 1068 | Confronta: criptovalute (`mercati.confronta.criptovalute`) | lettura | parziale | spiegazioni, confronti e simulazioni; dati solo da fonti pubbliche, nessun ordine e nessun consiglio certo |
| 1069 | Riassumi: criptovalute (`mercati.riassumi.criptovalute`) | lettura | parziale | spiegazioni, confronti e simulazioni; dati solo da fonti pubbliche, nessun ordine e nessun consiglio certo |
| 1070 | Crea una simulazione su: criptovalute (`mercati.simulazione.criptovalute`) | scrittura | parziale | spiegazioni, confronti e simulazioni; dati solo da fonti pubbliche, nessun ordine e nessun consiglio certo |
| 1071 | Spiega: tassi di interesse (`mercati.spiega.tassi_interesse`) | lettura | parziale | spiegazioni, confronti e simulazioni; dati solo da fonti pubbliche, nessun ordine e nessun consiglio certo |
| 1072 | Segui: tassi di interesse (`mercati.segui.tassi_interesse`) | esterna | parziale | spiegazioni, confronti e simulazioni; dati solo da fonti pubbliche, nessun ordine e nessun consiglio certo |
| 1073 | Confronta: tassi di interesse (`mercati.confronta.tassi_interesse`) | lettura | parziale | spiegazioni, confronti e simulazioni; dati solo da fonti pubbliche, nessun ordine e nessun consiglio certo |
| 1074 | Riassumi: tassi di interesse (`mercati.riassumi.tassi_interesse`) | lettura | parziale | spiegazioni, confronti e simulazioni; dati solo da fonti pubbliche, nessun ordine e nessun consiglio certo |
| 1075 | Crea una simulazione su: tassi di interesse (`mercati.simulazione.tassi_interesse`) | scrittura | parziale | spiegazioni, confronti e simulazioni; dati solo da fonti pubbliche, nessun ordine e nessun consiglio certo |
| 1076 | Spiega: inflazione (`mercati.spiega.inflazione`) | lettura | parziale | spiegazioni, confronti e simulazioni; dati solo da fonti pubbliche, nessun ordine e nessun consiglio certo |
| 1077 | Segui: inflazione (`mercati.segui.inflazione`) | esterna | parziale | spiegazioni, confronti e simulazioni; dati solo da fonti pubbliche, nessun ordine e nessun consiglio certo |
| 1078 | Confronta: inflazione (`mercati.confronta.inflazione`) | lettura | parziale | spiegazioni, confronti e simulazioni; dati solo da fonti pubbliche, nessun ordine e nessun consiglio certo |
| 1079 | Riassumi: inflazione (`mercati.riassumi.inflazione`) | lettura | parziale | spiegazioni, confronti e simulazioni; dati solo da fonti pubbliche, nessun ordine e nessun consiglio certo |
| 1080 | Crea una simulazione su: inflazione (`mercati.simulazione.inflazione`) | scrittura | parziale | spiegazioni, confronti e simulazioni; dati solo da fonti pubbliche, nessun ordine e nessun consiglio certo |
| 1081 | Spiega: cambi (`mercati.spiega.cambi`) | lettura | parziale | spiegazioni, confronti e simulazioni; dati solo da fonti pubbliche, nessun ordine e nessun consiglio certo |
| 1082 | Segui: cambi (`mercati.segui.cambi`) | esterna | parziale | spiegazioni, confronti e simulazioni; dati solo da fonti pubbliche, nessun ordine e nessun consiglio certo |
| 1083 | Confronta: cambi (`mercati.confronta.cambi`) | lettura | parziale | spiegazioni, confronti e simulazioni; dati solo da fonti pubbliche, nessun ordine e nessun consiglio certo |
| 1084 | Riassumi: cambi (`mercati.riassumi.cambi`) | lettura | parziale | spiegazioni, confronti e simulazioni; dati solo da fonti pubbliche, nessun ordine e nessun consiglio certo |
| 1085 | Crea una simulazione su: cambi (`mercati.simulazione.cambi`) | scrittura | parziale | spiegazioni, confronti e simulazioni; dati solo da fonti pubbliche, nessun ordine e nessun consiglio certo |
| 1086 | Spiega: interesse composto (`mercati.spiega.interesse_composto`) | lettura | parziale | spiegazioni, confronti e simulazioni; dati solo da fonti pubbliche, nessun ordine e nessun consiglio certo |
| 1087 | Segui: interesse composto (`mercati.segui.interesse_composto`) | esterna | parziale | spiegazioni, confronti e simulazioni; dati solo da fonti pubbliche, nessun ordine e nessun consiglio certo |
| 1088 | Confronta: interesse composto (`mercati.confronta.interesse_composto`) | lettura | parziale | spiegazioni, confronti e simulazioni; dati solo da fonti pubbliche, nessun ordine e nessun consiglio certo |
| 1089 | Riassumi: interesse composto (`mercati.riassumi.interesse_composto`) | lettura | parziale | spiegazioni, confronti e simulazioni; dati solo da fonti pubbliche, nessun ordine e nessun consiglio certo |
| 1090 | Crea una simulazione su: interesse composto (`mercati.simulazione.interesse_composto`) | scrittura | parziale | spiegazioni, confronti e simulazioni; dati solo da fonti pubbliche, nessun ordine e nessun consiglio certo |
| 1091 | Spiega: rischio (`mercati.spiega.rischio`) | lettura | parziale | spiegazioni, confronti e simulazioni; dati solo da fonti pubbliche, nessun ordine e nessun consiglio certo |
| 1092 | Segui: rischio (`mercati.segui.rischio`) | esterna | parziale | spiegazioni, confronti e simulazioni; dati solo da fonti pubbliche, nessun ordine e nessun consiglio certo |
| 1093 | Confronta: rischio (`mercati.confronta.rischio`) | lettura | parziale | spiegazioni, confronti e simulazioni; dati solo da fonti pubbliche, nessun ordine e nessun consiglio certo |
| 1094 | Riassumi: rischio (`mercati.riassumi.rischio`) | lettura | parziale | spiegazioni, confronti e simulazioni; dati solo da fonti pubbliche, nessun ordine e nessun consiglio certo |
| 1095 | Crea una simulazione su: rischio (`mercati.simulazione.rischio`) | scrittura | parziale | spiegazioni, confronti e simulazioni; dati solo da fonti pubbliche, nessun ordine e nessun consiglio certo |
| 1096 | Spiega: portafoglio virtuale (`mercati.spiega.portafoglio_virtuale`) | lettura | parziale | spiegazioni, confronti e simulazioni; dati solo da fonti pubbliche, nessun ordine e nessun consiglio certo |
| 1097 | Segui: portafoglio virtuale (`mercati.segui.portafoglio_virtuale`) | esterna | parziale | spiegazioni, confronti e simulazioni; dati solo da fonti pubbliche, nessun ordine e nessun consiglio certo |
| 1098 | Confronta: portafoglio virtuale (`mercati.confronta.portafoglio_virtuale`) | lettura | parziale | spiegazioni, confronti e simulazioni; dati solo da fonti pubbliche, nessun ordine e nessun consiglio certo |
| 1099 | Riassumi: portafoglio virtuale (`mercati.riassumi.portafoglio_virtuale`) | lettura | parziale | spiegazioni, confronti e simulazioni; dati solo da fonti pubbliche, nessun ordine e nessun consiglio certo |
| 1100 | Crea una simulazione su: portafoglio virtuale (`mercati.simulazione.portafoglio_virtuale`) | scrittura | parziale | spiegazioni, confronti e simulazioni; dati solo da fonti pubbliche, nessun ordine e nessun consiglio certo |

## Guadagni creator

| # | Skill | Permesso | Stato | Motivo / nota |
|---:|---|---|---|---|
| 1101 | Registra: ricavi YouTube (`creator.registra.ricavi_youtube`) | scrittura | parziale | dati solo dalle API ufficiali YouTube/TikTok; gli scenari sono stime, non garanzie |
| 1102 | Riassumi: ricavi YouTube (`creator.riassumi.ricavi_youtube`) | lettura | parziale | dati solo dalle API ufficiali YouTube/TikTok; gli scenari sono stime, non garanzie |
| 1103 | Confronta: ricavi YouTube (`creator.confronta.ricavi_youtube`) | lettura | parziale | dati solo dalle API ufficiali YouTube/TikTok; gli scenari sono stime, non garanzie |
| 1104 | Prevedi scenari per: ricavi YouTube (`creator.prevedi.ricavi_youtube`) | lettura | parziale | dati solo dalle API ufficiali YouTube/TikTok; gli scenari sono stime, non garanzie |
| 1105 | Esporta: ricavi YouTube (`creator.esporta.ricavi_youtube`) | lettura | parziale | dati solo dalle API ufficiali YouTube/TikTok; gli scenari sono stime, non garanzie |
| 1106 | Registra: ricavi TikTok (`creator.registra.ricavi_tiktok`) | scrittura | parziale | dati solo dalle API ufficiali YouTube/TikTok; gli scenari sono stime, non garanzie |
| 1107 | Riassumi: ricavi TikTok (`creator.riassumi.ricavi_tiktok`) | lettura | parziale | dati solo dalle API ufficiali YouTube/TikTok; gli scenari sono stime, non garanzie |
| 1108 | Confronta: ricavi TikTok (`creator.confronta.ricavi_tiktok`) | lettura | parziale | dati solo dalle API ufficiali YouTube/TikTok; gli scenari sono stime, non garanzie |
| 1109 | Prevedi scenari per: ricavi TikTok (`creator.prevedi.ricavi_tiktok`) | lettura | parziale | dati solo dalle API ufficiali YouTube/TikTok; gli scenari sono stime, non garanzie |
| 1110 | Esporta: ricavi TikTok (`creator.esporta.ricavi_tiktok`) | lettura | parziale | dati solo dalle API ufficiali YouTube/TikTok; gli scenari sono stime, non garanzie |
| 1111 | Registra: sponsorizzazioni (`creator.registra.sponsorizzazioni`) | scrittura | parziale | dati solo dalle API ufficiali YouTube/TikTok; gli scenari sono stime, non garanzie |
| 1112 | Riassumi: sponsorizzazioni (`creator.riassumi.sponsorizzazioni`) | lettura | parziale | dati solo dalle API ufficiali YouTube/TikTok; gli scenari sono stime, non garanzie |
| 1113 | Confronta: sponsorizzazioni (`creator.confronta.sponsorizzazioni`) | lettura | parziale | dati solo dalle API ufficiali YouTube/TikTok; gli scenari sono stime, non garanzie |
| 1114 | Prevedi scenari per: sponsorizzazioni (`creator.prevedi.sponsorizzazioni`) | lettura | parziale | dati solo dalle API ufficiali YouTube/TikTok; gli scenari sono stime, non garanzie |
| 1115 | Esporta: sponsorizzazioni (`creator.esporta.sponsorizzazioni`) | lettura | parziale | dati solo dalle API ufficiali YouTube/TikTok; gli scenari sono stime, non garanzie |
| 1116 | Registra: affiliazioni (`creator.registra.affiliazioni`) | scrittura | parziale | dati solo dalle API ufficiali YouTube/TikTok; gli scenari sono stime, non garanzie |
| 1117 | Riassumi: affiliazioni (`creator.riassumi.affiliazioni`) | lettura | parziale | dati solo dalle API ufficiali YouTube/TikTok; gli scenari sono stime, non garanzie |
| 1118 | Confronta: affiliazioni (`creator.confronta.affiliazioni`) | lettura | parziale | dati solo dalle API ufficiali YouTube/TikTok; gli scenari sono stime, non garanzie |
| 1119 | Prevedi scenari per: affiliazioni (`creator.prevedi.affiliazioni`) | lettura | parziale | dati solo dalle API ufficiali YouTube/TikTok; gli scenari sono stime, non garanzie |
| 1120 | Esporta: affiliazioni (`creator.esporta.affiliazioni`) | lettura | parziale | dati solo dalle API ufficiali YouTube/TikTok; gli scenari sono stime, non garanzie |
| 1121 | Registra: donazioni (`creator.registra.donazioni`) | scrittura | parziale | dati solo dalle API ufficiali YouTube/TikTok; gli scenari sono stime, non garanzie |
| 1122 | Riassumi: donazioni (`creator.riassumi.donazioni`) | lettura | parziale | dati solo dalle API ufficiali YouTube/TikTok; gli scenari sono stime, non garanzie |
| 1123 | Confronta: donazioni (`creator.confronta.donazioni`) | lettura | parziale | dati solo dalle API ufficiali YouTube/TikTok; gli scenari sono stime, non garanzie |
| 1124 | Prevedi scenari per: donazioni (`creator.prevedi.donazioni`) | lettura | parziale | dati solo dalle API ufficiali YouTube/TikTok; gli scenari sono stime, non garanzie |
| 1125 | Esporta: donazioni (`creator.esporta.donazioni`) | lettura | parziale | dati solo dalle API ufficiali YouTube/TikTok; gli scenari sono stime, non garanzie |
| 1126 | Registra: vendite digitali (`creator.registra.vendite_digitali`) | scrittura | parziale | dati solo dalle API ufficiali YouTube/TikTok; gli scenari sono stime, non garanzie |
| 1127 | Riassumi: vendite digitali (`creator.riassumi.vendite_digitali`) | lettura | parziale | dati solo dalle API ufficiali YouTube/TikTok; gli scenari sono stime, non garanzie |
| 1128 | Confronta: vendite digitali (`creator.confronta.vendite_digitali`) | lettura | parziale | dati solo dalle API ufficiali YouTube/TikTok; gli scenari sono stime, non garanzie |
| 1129 | Prevedi scenari per: vendite digitali (`creator.prevedi.vendite_digitali`) | lettura | parziale | dati solo dalle API ufficiali YouTube/TikTok; gli scenari sono stime, non garanzie |
| 1130 | Esporta: vendite digitali (`creator.esporta.vendite_digitali`) | lettura | parziale | dati solo dalle API ufficiali YouTube/TikTok; gli scenari sono stime, non garanzie |
| 1131 | Registra: costi di produzione (`creator.registra.costi_produzione`) | scrittura | parziale | dati solo dalle API ufficiali YouTube/TikTok; gli scenari sono stime, non garanzie |
| 1132 | Riassumi: costi di produzione (`creator.riassumi.costi_produzione`) | lettura | parziale | dati solo dalle API ufficiali YouTube/TikTok; gli scenari sono stime, non garanzie |
| 1133 | Confronta: costi di produzione (`creator.confronta.costi_produzione`) | lettura | parziale | dati solo dalle API ufficiali YouTube/TikTok; gli scenari sono stime, non garanzie |
| 1134 | Prevedi scenari per: costi di produzione (`creator.prevedi.costi_produzione`) | lettura | parziale | dati solo dalle API ufficiali YouTube/TikTok; gli scenari sono stime, non garanzie |
| 1135 | Esporta: costi di produzione (`creator.esporta.costi_produzione`) | lettura | parziale | dati solo dalle API ufficiali YouTube/TikTok; gli scenari sono stime, non garanzie |
| 1136 | Registra: costi software (`creator.registra.costi_software`) | scrittura | parziale | dati solo dalle API ufficiali YouTube/TikTok; gli scenari sono stime, non garanzie |
| 1137 | Riassumi: costi software (`creator.riassumi.costi_software`) | lettura | parziale | dati solo dalle API ufficiali YouTube/TikTok; gli scenari sono stime, non garanzie |
| 1138 | Confronta: costi software (`creator.confronta.costi_software`) | lettura | parziale | dati solo dalle API ufficiali YouTube/TikTok; gli scenari sono stime, non garanzie |
| 1139 | Prevedi scenari per: costi software (`creator.prevedi.costi_software`) | lettura | parziale | dati solo dalle API ufficiali YouTube/TikTok; gli scenari sono stime, non garanzie |
| 1140 | Esporta: costi software (`creator.esporta.costi_software`) | lettura | parziale | dati solo dalle API ufficiali YouTube/TikTok; gli scenari sono stime, non garanzie |
| 1141 | Registra: margine (`creator.registra.margine`) | scrittura | parziale | dati solo dalle API ufficiali YouTube/TikTok; gli scenari sono stime, non garanzie |
| 1142 | Riassumi: margine (`creator.riassumi.margine`) | lettura | parziale | dati solo dalle API ufficiali YouTube/TikTok; gli scenari sono stime, non garanzie |
| 1143 | Confronta: margine (`creator.confronta.margine`) | lettura | parziale | dati solo dalle API ufficiali YouTube/TikTok; gli scenari sono stime, non garanzie |
| 1144 | Prevedi scenari per: margine (`creator.prevedi.margine`) | lettura | parziale | dati solo dalle API ufficiali YouTube/TikTok; gli scenari sono stime, non garanzie |
| 1145 | Esporta: margine (`creator.esporta.margine`) | lettura | parziale | dati solo dalle API ufficiali YouTube/TikTok; gli scenari sono stime, non garanzie |
| 1146 | Registra: obiettivi di guadagno (`creator.registra.obiettivi_guadagno`) | scrittura | parziale | dati solo dalle API ufficiali YouTube/TikTok; gli scenari sono stime, non garanzie |
| 1147 | Riassumi: obiettivi di guadagno (`creator.riassumi.obiettivi_guadagno`) | lettura | parziale | dati solo dalle API ufficiali YouTube/TikTok; gli scenari sono stime, non garanzie |
| 1148 | Confronta: obiettivi di guadagno (`creator.confronta.obiettivi_guadagno`) | lettura | parziale | dati solo dalle API ufficiali YouTube/TikTok; gli scenari sono stime, non garanzie |
| 1149 | Prevedi scenari per: obiettivi di guadagno (`creator.prevedi.obiettivi_guadagno`) | lettura | parziale | dati solo dalle API ufficiali YouTube/TikTok; gli scenari sono stime, non garanzie |
| 1150 | Esporta: obiettivi di guadagno (`creator.esporta.obiettivi_guadagno`) | lettura | parziale | dati solo dalle API ufficiali YouTube/TikTok; gli scenari sono stime, non garanzie |

## Gestione progetti

| # | Skill | Permesso | Stato | Motivo / nota |
|---:|---|---|---|---|
| 1151 | Crea: progetti (`progetti.crea.progetti`) | scrittura | da fare | fattibile, da implementare |
| 1152 | Aggiorna: progetti (`progetti.aggiorna.progetti`) | scrittura | da fare | fattibile, da implementare |
| 1153 | Assegna priorità a: progetti (`progetti.priorita.progetti`) | scrittura | da fare | fattibile, da implementare |
| 1154 | Riassumi: progetti (`progetti.riassumi.progetti`) | lettura | da fare | fattibile, da implementare |
| 1155 | Controlla i ritardi di: progetti (`progetti.ritardi.progetti`) | lettura | da fare | fattibile, da implementare |
| 1156 | Crea: attività (`progetti.crea.attivita`) | scrittura | da fare | fattibile, da implementare |
| 1157 | Aggiorna: attività (`progetti.aggiorna.attivita`) | scrittura | da fare | fattibile, da implementare |
| 1158 | Assegna priorità a: attività (`progetti.priorita.attivita`) | scrittura | da fare | fattibile, da implementare |
| 1159 | Riassumi: attività (`progetti.riassumi.attivita`) | lettura | da fare | fattibile, da implementare |
| 1160 | Controlla i ritardi di: attività (`progetti.ritardi.attivita`) | lettura | da fare | fattibile, da implementare |
| 1161 | Crea: sotto-attività (`progetti.crea.sotto_attivita`) | scrittura | da fare | fattibile, da implementare |
| 1162 | Aggiorna: sotto-attività (`progetti.aggiorna.sotto_attivita`) | scrittura | da fare | fattibile, da implementare |
| 1163 | Assegna priorità a: sotto-attività (`progetti.priorita.sotto_attivita`) | scrittura | da fare | fattibile, da implementare |
| 1164 | Riassumi: sotto-attività (`progetti.riassumi.sotto_attivita`) | lettura | da fare | fattibile, da implementare |
| 1165 | Controlla i ritardi di: sotto-attività (`progetti.ritardi.sotto_attivita`) | lettura | da fare | fattibile, da implementare |
| 1166 | Crea: traguardi (`progetti.crea.traguardi`) | scrittura | da fare | fattibile, da implementare |
| 1167 | Aggiorna: traguardi (`progetti.aggiorna.traguardi`) | scrittura | da fare | fattibile, da implementare |
| 1168 | Assegna priorità a: traguardi (`progetti.priorita.traguardi`) | scrittura | da fare | fattibile, da implementare |
| 1169 | Riassumi: traguardi (`progetti.riassumi.traguardi`) | lettura | da fare | fattibile, da implementare |
| 1170 | Controlla i ritardi di: traguardi (`progetti.ritardi.traguardi`) | lettura | da fare | fattibile, da implementare |
| 1171 | Crea: liste di controllo (`progetti.crea.liste_controllo`) | scrittura | da fare | fattibile, da implementare |
| 1172 | Aggiorna: liste di controllo (`progetti.aggiorna.liste_controllo`) | scrittura | da fare | fattibile, da implementare |
| 1173 | Assegna priorità a: liste di controllo (`progetti.priorita.liste_controllo`) | scrittura | da fare | fattibile, da implementare |
| 1174 | Riassumi: liste di controllo (`progetti.riassumi.liste_controllo`) | lettura | da fare | fattibile, da implementare |
| 1175 | Controlla i ritardi di: liste di controllo (`progetti.ritardi.liste_controllo`) | lettura | da fare | fattibile, da implementare |
| 1176 | Crea: idee (`progetti.crea.idee`) | scrittura | da fare | fattibile, da implementare |
| 1177 | Aggiorna: idee (`progetti.aggiorna.idee`) | scrittura | da fare | fattibile, da implementare |
| 1178 | Assegna priorità a: idee (`progetti.priorita.idee`) | scrittura | da fare | fattibile, da implementare |
| 1179 | Riassumi: idee (`progetti.riassumi.idee`) | lettura | da fare | fattibile, da implementare |
| 1180 | Controlla i ritardi di: idee (`progetti.ritardi.idee`) | lettura | da fare | fattibile, da implementare |
| 1181 | Crea: bug (`progetti.crea.bug`) | scrittura | da fare | fattibile, da implementare |
| 1182 | Aggiorna: bug (`progetti.aggiorna.bug`) | scrittura | da fare | fattibile, da implementare |
| 1183 | Assegna priorità a: bug (`progetti.priorita.bug`) | scrittura | da fare | fattibile, da implementare |
| 1184 | Riassumi: bug (`progetti.riassumi.bug`) | lettura | da fare | fattibile, da implementare |
| 1185 | Controlla i ritardi di: bug (`progetti.ritardi.bug`) | lettura | da fare | fattibile, da implementare |
| 1186 | Crea: richieste (`progetti.crea.richieste`) | scrittura | da fare | fattibile, da implementare |
| 1187 | Aggiorna: richieste (`progetti.aggiorna.richieste`) | scrittura | da fare | fattibile, da implementare |
| 1188 | Assegna priorità a: richieste (`progetti.priorita.richieste`) | scrittura | da fare | fattibile, da implementare |
| 1189 | Riassumi: richieste (`progetti.riassumi.richieste`) | lettura | da fare | fattibile, da implementare |
| 1190 | Controlla i ritardi di: richieste (`progetti.ritardi.richieste`) | lettura | da fare | fattibile, da implementare |
| 1191 | Crea: dipendenze (`progetti.crea.dipendenze`) | scrittura | da fare | fattibile, da implementare |
| 1192 | Aggiorna: dipendenze (`progetti.aggiorna.dipendenze`) | scrittura | da fare | fattibile, da implementare |
| 1193 | Assegna priorità a: dipendenze (`progetti.priorita.dipendenze`) | scrittura | da fare | fattibile, da implementare |
| 1194 | Riassumi: dipendenze (`progetti.riassumi.dipendenze`) | lettura | da fare | fattibile, da implementare |
| 1195 | Controlla i ritardi di: dipendenze (`progetti.ritardi.dipendenze`) | lettura | da fare | fattibile, da implementare |
| 1196 | Crea: revisioni (`progetti.crea.revisioni`) | scrittura | da fare | fattibile, da implementare |
| 1197 | Aggiorna: revisioni (`progetti.aggiorna.revisioni`) | scrittura | da fare | fattibile, da implementare |
| 1198 | Assegna priorità a: revisioni (`progetti.priorita.revisioni`) | scrittura | da fare | fattibile, da implementare |
| 1199 | Riassumi: revisioni (`progetti.riassumi.revisioni`) | lettura | da fare | fattibile, da implementare |
| 1200 | Controlla i ritardi di: revisioni (`progetti.ritardi.revisioni`) | lettura | da fare | fattibile, da implementare |

## Produttività

| # | Skill | Permesso | Stato | Motivo / nota |
|---:|---|---|---|---|
| 1201 | Pianifica: giornata (`produttivita.pianifica.giornata`) | scrittura | da fare | fattibile, da implementare |
| 1202 | Avvia: giornata (`produttivita.avvia.giornata`) | azione | da fare | fattibile, da implementare |
| 1203 | Traccia: giornata (`produttivita.traccia.giornata`) | scrittura | da fare | fattibile, da implementare |
| 1204 | Analizza: giornata (`produttivita.analizza.giornata`) | lettura | da fare | fattibile, da implementare |
| 1205 | Migliora: giornata (`produttivita.migliora.giornata`) | scrittura | da fare | fattibile, da implementare |
| 1206 | Pianifica: settimana (`produttivita.pianifica.settimana`) | scrittura | da fare | fattibile, da implementare |
| 1207 | Avvia: settimana (`produttivita.avvia.settimana`) | azione | da fare | fattibile, da implementare |
| 1208 | Traccia: settimana (`produttivita.traccia.settimana`) | scrittura | da fare | fattibile, da implementare |
| 1209 | Analizza: settimana (`produttivita.analizza.settimana`) | lettura | da fare | fattibile, da implementare |
| 1210 | Migliora: settimana (`produttivita.migliora.settimana`) | scrittura | da fare | fattibile, da implementare |
| 1211 | Pianifica: sessioni di concentrazione (`produttivita.pianifica.sessioni_concentrazione`) | scrittura | da fare | fattibile, da implementare |
| 1212 | Avvia: sessioni di concentrazione (`produttivita.avvia.sessioni_concentrazione`) | azione | da fare | fattibile, da implementare |
| 1213 | Traccia: sessioni di concentrazione (`produttivita.traccia.sessioni_concentrazione`) | scrittura | da fare | fattibile, da implementare |
| 1214 | Analizza: sessioni di concentrazione (`produttivita.analizza.sessioni_concentrazione`) | lettura | da fare | fattibile, da implementare |
| 1215 | Migliora: sessioni di concentrazione (`produttivita.migliora.sessioni_concentrazione`) | scrittura | da fare | fattibile, da implementare |
| 1216 | Pianifica: pause (`produttivita.pianifica.pause`) | scrittura | da fare | fattibile, da implementare |
| 1217 | Avvia: pause (`produttivita.avvia.pause`) | azione | da fare | fattibile, da implementare |
| 1218 | Traccia: pause (`produttivita.traccia.pause`) | scrittura | da fare | fattibile, da implementare |
| 1219 | Analizza: pause (`produttivita.analizza.pause`) | lettura | da fare | fattibile, da implementare |
| 1220 | Migliora: pause (`produttivita.migliora.pause`) | scrittura | da fare | fattibile, da implementare |
| 1221 | Pianifica: priorità (`produttivita.pianifica.priorita`) | scrittura | da fare | fattibile, da implementare |
| 1222 | Avvia: priorità (`produttivita.avvia.priorita`) | azione | da fare | fattibile, da implementare |
| 1223 | Traccia: priorità (`produttivita.traccia.priorita`) | scrittura | da fare | fattibile, da implementare |
| 1224 | Analizza: priorità (`produttivita.analizza.priorita`) | lettura | da fare | fattibile, da implementare |
| 1225 | Migliora: priorità (`produttivita.migliora.priorita`) | scrittura | da fare | fattibile, da implementare |
| 1226 | Pianifica: distrazioni (`produttivita.pianifica.distrazioni`) | scrittura | da fare | fattibile, da implementare |
| 1227 | Avvia: distrazioni (`produttivita.avvia.distrazioni`) | azione | da fare | fattibile, da implementare |
| 1228 | Traccia: distrazioni (`produttivita.traccia.distrazioni`) | scrittura | da fare | fattibile, da implementare |
| 1229 | Analizza: distrazioni (`produttivita.analizza.distrazioni`) | lettura | da fare | fattibile, da implementare |
| 1230 | Migliora: distrazioni (`produttivita.migliora.distrazioni`) | scrittura | da fare | fattibile, da implementare |
| 1231 | Pianifica: tempo per progetto (`produttivita.pianifica.tempo_progetto`) | scrittura | da fare | fattibile, da implementare |
| 1232 | Avvia: tempo per progetto (`produttivita.avvia.tempo_progetto`) | azione | da fare | fattibile, da implementare |
| 1233 | Traccia: tempo per progetto (`produttivita.traccia.tempo_progetto`) | scrittura | da fare | fattibile, da implementare |
| 1234 | Analizza: tempo per progetto (`produttivita.analizza.tempo_progetto`) | lettura | da fare | fattibile, da implementare |
| 1235 | Migliora: tempo per progetto (`produttivita.migliora.tempo_progetto`) | scrittura | da fare | fattibile, da implementare |
| 1236 | Pianifica: revisione serale (`produttivita.pianifica.revisione_serale`) | scrittura | da fare | fattibile, da implementare |
| 1237 | Avvia: revisione serale (`produttivita.avvia.revisione_serale`) | azione | da fare | fattibile, da implementare |
| 1238 | Traccia: revisione serale (`produttivita.traccia.revisione_serale`) | scrittura | da fare | fattibile, da implementare |
| 1239 | Analizza: revisione serale (`produttivita.analizza.revisione_serale`) | lettura | da fare | fattibile, da implementare |
| 1240 | Migliora: revisione serale (`produttivita.migliora.revisione_serale`) | scrittura | da fare | fattibile, da implementare |
| 1241 | Pianifica: obiettivi mensili (`produttivita.pianifica.obiettivi_mensili`) | scrittura | da fare | fattibile, da implementare |
| 1242 | Avvia: obiettivi mensili (`produttivita.avvia.obiettivi_mensili`) | azione | da fare | fattibile, da implementare |
| 1243 | Traccia: obiettivi mensili (`produttivita.traccia.obiettivi_mensili`) | scrittura | da fare | fattibile, da implementare |
| 1244 | Analizza: obiettivi mensili (`produttivita.analizza.obiettivi_mensili`) | lettura | da fare | fattibile, da implementare |
| 1245 | Migliora: obiettivi mensili (`produttivita.migliora.obiettivi_mensili`) | scrittura | da fare | fattibile, da implementare |
| 1246 | Pianifica: routine personale (`produttivita.pianifica.routine_personale`) | scrittura | da fare | fattibile, da implementare |
| 1247 | Avvia: routine personale (`produttivita.avvia.routine_personale`) | azione | da fare | fattibile, da implementare |
| 1248 | Traccia: routine personale (`produttivita.traccia.routine_personale`) | scrittura | da fare | fattibile, da implementare |
| 1249 | Analizza: routine personale (`produttivita.analizza.routine_personale`) | lettura | da fare | fattibile, da implementare |
| 1250 | Migliora: routine personale (`produttivita.migliora.routine_personale`) | scrittura | da fare | fattibile, da implementare |

## Clienti e collaborazioni

| # | Skill | Permesso | Stato | Motivo / nota |
|---:|---|---|---|---|
| 1251 | Cataloga: contatti (`clienti.cataloga.contatti`) | scrittura | da fare | fattibile, da implementare |
| 1252 | Aggiorna: contatti (`clienti.aggiorna.contatti`) | scrittura | da fare | fattibile, da implementare |
| 1253 | Riassumi: contatti (`clienti.riassumi.contatti`) | lettura | da fare | fattibile, da implementare |
| 1254 | Prepara una bozza per: contatti (`clienti.bozza.contatti`) | scrittura | da fare | fattibile, da implementare |
| 1255 | Ricorda: contatti (`clienti.ricorda.contatti`) | scrittura | da fare | fattibile, da implementare |
| 1256 | Cataloga: proposte (`clienti.cataloga.proposte`) | scrittura | da fare | fattibile, da implementare |
| 1257 | Aggiorna: proposte (`clienti.aggiorna.proposte`) | scrittura | da fare | fattibile, da implementare |
| 1258 | Riassumi: proposte (`clienti.riassumi.proposte`) | lettura | da fare | fattibile, da implementare |
| 1259 | Prepara una bozza per: proposte (`clienti.bozza.proposte`) | scrittura | da fare | fattibile, da implementare |
| 1260 | Ricorda: proposte (`clienti.ricorda.proposte`) | scrittura | da fare | fattibile, da implementare |
| 1261 | Cataloga: preventivi (`clienti.cataloga.preventivi`) | scrittura | da fare | fattibile, da implementare |
| 1262 | Aggiorna: preventivi (`clienti.aggiorna.preventivi`) | scrittura | da fare | fattibile, da implementare |
| 1263 | Riassumi: preventivi (`clienti.riassumi.preventivi`) | lettura | da fare | fattibile, da implementare |
| 1264 | Prepara una bozza per: preventivi (`clienti.bozza.preventivi`) | scrittura | da fare | fattibile, da implementare |
| 1265 | Ricorda: preventivi (`clienti.ricorda.preventivi`) | scrittura | da fare | fattibile, da implementare |
| 1266 | Cataloga: collaborazioni (`clienti.cataloga.collaborazioni`) | scrittura | da fare | fattibile, da implementare |
| 1267 | Aggiorna: collaborazioni (`clienti.aggiorna.collaborazioni`) | scrittura | da fare | fattibile, da implementare |
| 1268 | Riassumi: collaborazioni (`clienti.riassumi.collaborazioni`) | lettura | da fare | fattibile, da implementare |
| 1269 | Prepara una bozza per: collaborazioni (`clienti.bozza.collaborazioni`) | scrittura | da fare | fattibile, da implementare |
| 1270 | Ricorda: collaborazioni (`clienti.ricorda.collaborazioni`) | scrittura | da fare | fattibile, da implementare |
| 1271 | Cataloga: sponsor (`clienti.cataloga.sponsor`) | scrittura | da fare | fattibile, da implementare |
| 1272 | Aggiorna: sponsor (`clienti.aggiorna.sponsor`) | scrittura | da fare | fattibile, da implementare |
| 1273 | Riassumi: sponsor (`clienti.riassumi.sponsor`) | lettura | da fare | fattibile, da implementare |
| 1274 | Prepara una bozza per: sponsor (`clienti.bozza.sponsor`) | scrittura | da fare | fattibile, da implementare |
| 1275 | Ricorda: sponsor (`clienti.ricorda.sponsor`) | scrittura | da fare | fattibile, da implementare |
| 1276 | Cataloga: scadenze concordate (`clienti.cataloga.scadenze_concordate`) | scrittura | da fare | fattibile, da implementare |
| 1277 | Aggiorna: scadenze concordate (`clienti.aggiorna.scadenze_concordate`) | scrittura | da fare | fattibile, da implementare |
| 1278 | Riassumi: scadenze concordate (`clienti.riassumi.scadenze_concordate`) | lettura | da fare | fattibile, da implementare |
| 1279 | Prepara una bozza per: scadenze concordate (`clienti.bozza.scadenze_concordate`) | scrittura | da fare | fattibile, da implementare |
| 1280 | Ricorda: scadenze concordate (`clienti.ricorda.scadenze_concordate`) | scrittura | da fare | fattibile, da implementare |
| 1281 | Cataloga: richieste dei clienti (`clienti.cataloga.richieste_clienti`) | scrittura | da fare | fattibile, da implementare |
| 1282 | Aggiorna: richieste dei clienti (`clienti.aggiorna.richieste_clienti`) | scrittura | da fare | fattibile, da implementare |
| 1283 | Riassumi: richieste dei clienti (`clienti.riassumi.richieste_clienti`) | lettura | da fare | fattibile, da implementare |
| 1284 | Prepara una bozza per: richieste dei clienti (`clienti.bozza.richieste_clienti`) | scrittura | da fare | fattibile, da implementare |
| 1285 | Ricorda: richieste dei clienti (`clienti.ricorda.richieste_clienti`) | scrittura | da fare | fattibile, da implementare |
| 1286 | Cataloga: consegne ai clienti (`clienti.cataloga.consegne_clienti`) | scrittura | da fare | fattibile, da implementare |
| 1287 | Aggiorna: consegne ai clienti (`clienti.aggiorna.consegne_clienti`) | scrittura | da fare | fattibile, da implementare |
| 1288 | Riassumi: consegne ai clienti (`clienti.riassumi.consegne_clienti`) | lettura | da fare | fattibile, da implementare |
| 1289 | Prepara una bozza per: consegne ai clienti (`clienti.bozza.consegne_clienti`) | scrittura | da fare | fattibile, da implementare |
| 1290 | Ricorda: consegne ai clienti (`clienti.ricorda.consegne_clienti`) | scrittura | da fare | fattibile, da implementare |
| 1291 | Cataloga: feedback (`clienti.cataloga.feedback`) | scrittura | da fare | fattibile, da implementare |
| 1292 | Aggiorna: feedback (`clienti.aggiorna.feedback`) | scrittura | da fare | fattibile, da implementare |
| 1293 | Riassumi: feedback (`clienti.riassumi.feedback`) | lettura | da fare | fattibile, da implementare |
| 1294 | Prepara una bozza per: feedback (`clienti.bozza.feedback`) | scrittura | da fare | fattibile, da implementare |
| 1295 | Ricorda: feedback (`clienti.ricorda.feedback`) | scrittura | da fare | fattibile, da implementare |
| 1296 | Cataloga: follow-up (`clienti.cataloga.follow_up`) | scrittura | da fare | fattibile, da implementare |
| 1297 | Aggiorna: follow-up (`clienti.aggiorna.follow_up`) | scrittura | da fare | fattibile, da implementare |
| 1298 | Riassumi: follow-up (`clienti.riassumi.follow_up`) | lettura | da fare | fattibile, da implementare |
| 1299 | Prepara una bozza per: follow-up (`clienti.bozza.follow_up`) | scrittura | da fare | fattibile, da implementare |
| 1300 | Ricorda: follow-up (`clienti.ricorda.follow_up`) | scrittura | da fare | fattibile, da implementare |

## Marketing

| # | Skill | Permesso | Stato | Motivo / nota |
|---:|---|---|---|---|
| 1301 | Ricerca: campagne (`marketing.ricerca.campagne`) | esterna | parziale | ricerca, analisi e bozze; invio e pubblicazione solo con API ufficiali e conferma |
| 1302 | Pianifica: campagne (`marketing.pianifica.campagne`) | scrittura | parziale | ricerca, analisi e bozze; invio e pubblicazione solo con API ufficiali e conferma |
| 1303 | Scrivi una bozza di: campagne (`marketing.bozza.campagne`) | scrittura | parziale | ricerca, analisi e bozze; invio e pubblicazione solo con API ufficiali e conferma |
| 1304 | Analizza: campagne (`marketing.analizza.campagne`) | lettura | parziale | ricerca, analisi e bozze; invio e pubblicazione solo con API ufficiali e conferma |
| 1305 | Migliora: campagne (`marketing.migliora.campagne`) | scrittura | parziale | ricerca, analisi e bozze; invio e pubblicazione solo con API ufficiali e conferma |
| 1306 | Ricerca: pubblico di riferimento (`marketing.ricerca.pubblico_riferimento`) | esterna | parziale | ricerca, analisi e bozze; invio e pubblicazione solo con API ufficiali e conferma |
| 1307 | Pianifica: pubblico di riferimento (`marketing.pianifica.pubblico_riferimento`) | scrittura | parziale | ricerca, analisi e bozze; invio e pubblicazione solo con API ufficiali e conferma |
| 1308 | Scrivi una bozza di: pubblico di riferimento (`marketing.bozza.pubblico_riferimento`) | scrittura | parziale | ricerca, analisi e bozze; invio e pubblicazione solo con API ufficiali e conferma |
| 1309 | Analizza: pubblico di riferimento (`marketing.analizza.pubblico_riferimento`) | lettura | parziale | ricerca, analisi e bozze; invio e pubblicazione solo con API ufficiali e conferma |
| 1310 | Migliora: pubblico di riferimento (`marketing.migliora.pubblico_riferimento`) | scrittura | parziale | ricerca, analisi e bozze; invio e pubblicazione solo con API ufficiali e conferma |
| 1311 | Ricerca: identità del canale (`marketing.ricerca.identita_canale`) | esterna | parziale | ricerca, analisi e bozze; invio e pubblicazione solo con API ufficiali e conferma |
| 1312 | Pianifica: identità del canale (`marketing.pianifica.identita_canale`) | scrittura | parziale | ricerca, analisi e bozze; invio e pubblicazione solo con API ufficiali e conferma |
| 1313 | Scrivi una bozza di: identità del canale (`marketing.bozza.identita_canale`) | scrittura | parziale | ricerca, analisi e bozze; invio e pubblicazione solo con API ufficiali e conferma |
| 1314 | Analizza: identità del canale (`marketing.analizza.identita_canale`) | lettura | parziale | ricerca, analisi e bozze; invio e pubblicazione solo con API ufficiali e conferma |
| 1315 | Migliora: identità del canale (`marketing.migliora.identita_canale`) | scrittura | parziale | ricerca, analisi e bozze; invio e pubblicazione solo con API ufficiali e conferma |
| 1316 | Ricerca: slogan (`marketing.ricerca.slogan`) | esterna | parziale | ricerca, analisi e bozze; invio e pubblicazione solo con API ufficiali e conferma |
| 1317 | Pianifica: slogan (`marketing.pianifica.slogan`) | scrittura | parziale | ricerca, analisi e bozze; invio e pubblicazione solo con API ufficiali e conferma |
| 1318 | Scrivi una bozza di: slogan (`marketing.bozza.slogan`) | scrittura | parziale | ricerca, analisi e bozze; invio e pubblicazione solo con API ufficiali e conferma |
| 1319 | Analizza: slogan (`marketing.analizza.slogan`) | lettura | parziale | ricerca, analisi e bozze; invio e pubblicazione solo con API ufficiali e conferma |
| 1320 | Migliora: slogan (`marketing.migliora.slogan`) | scrittura | parziale | ricerca, analisi e bozze; invio e pubblicazione solo con API ufficiali e conferma |
| 1321 | Ricerca: pagine di presentazione (`marketing.ricerca.pagine_presentazione`) | esterna | parziale | ricerca, analisi e bozze; invio e pubblicazione solo con API ufficiali e conferma |
| 1322 | Pianifica: pagine di presentazione (`marketing.pianifica.pagine_presentazione`) | scrittura | parziale | ricerca, analisi e bozze; invio e pubblicazione solo con API ufficiali e conferma |
| 1323 | Scrivi una bozza di: pagine di presentazione (`marketing.bozza.pagine_presentazione`) | scrittura | parziale | ricerca, analisi e bozze; invio e pubblicazione solo con API ufficiali e conferma |
| 1324 | Analizza: pagine di presentazione (`marketing.analizza.pagine_presentazione`) | lettura | parziale | ricerca, analisi e bozze; invio e pubblicazione solo con API ufficiali e conferma |
| 1325 | Migliora: pagine di presentazione (`marketing.migliora.pagine_presentazione`) | scrittura | parziale | ricerca, analisi e bozze; invio e pubblicazione solo con API ufficiali e conferma |
| 1326 | Ricerca: newsletter del canale (`marketing.ricerca.newsletter_canale`) | esterna | parziale | ricerca, analisi e bozze; invio e pubblicazione solo con API ufficiali e conferma |
| 1327 | Pianifica: newsletter del canale (`marketing.pianifica.newsletter_canale`) | scrittura | parziale | ricerca, analisi e bozze; invio e pubblicazione solo con API ufficiali e conferma |
| 1328 | Scrivi una bozza di: newsletter del canale (`marketing.bozza.newsletter_canale`) | scrittura | parziale | ricerca, analisi e bozze; invio e pubblicazione solo con API ufficiali e conferma |
| 1329 | Analizza: newsletter del canale (`marketing.analizza.newsletter_canale`) | lettura | parziale | ricerca, analisi e bozze; invio e pubblicazione solo con API ufficiali e conferma |
| 1330 | Migliora: newsletter del canale (`marketing.migliora.newsletter_canale`) | scrittura | parziale | ricerca, analisi e bozze; invio e pubblicazione solo con API ufficiali e conferma |
| 1331 | Ricerca: collaborazioni proposte (`marketing.ricerca.collaborazioni_proposte`) | esterna | parziale | ricerca, analisi e bozze; invio e pubblicazione solo con API ufficiali e conferma |
| 1332 | Pianifica: collaborazioni proposte (`marketing.pianifica.collaborazioni_proposte`) | scrittura | parziale | ricerca, analisi e bozze; invio e pubblicazione solo con API ufficiali e conferma |
| 1333 | Scrivi una bozza di: collaborazioni proposte (`marketing.bozza.collaborazioni_proposte`) | scrittura | parziale | ricerca, analisi e bozze; invio e pubblicazione solo con API ufficiali e conferma |
| 1334 | Analizza: collaborazioni proposte (`marketing.analizza.collaborazioni_proposte`) | lettura | parziale | ricerca, analisi e bozze; invio e pubblicazione solo con API ufficiali e conferma |
| 1335 | Migliora: collaborazioni proposte (`marketing.migliora.collaborazioni_proposte`) | scrittura | parziale | ricerca, analisi e bozze; invio e pubblicazione solo con API ufficiali e conferma |
| 1336 | Ricerca: SEO (`marketing.ricerca.seo`) | esterna | parziale | ricerca, analisi e bozze; invio e pubblicazione solo con API ufficiali e conferma |
| 1337 | Pianifica: SEO (`marketing.pianifica.seo`) | scrittura | parziale | ricerca, analisi e bozze; invio e pubblicazione solo con API ufficiali e conferma |
| 1338 | Scrivi una bozza di: SEO (`marketing.bozza.seo`) | scrittura | parziale | ricerca, analisi e bozze; invio e pubblicazione solo con API ufficiali e conferma |
| 1339 | Analizza: SEO (`marketing.analizza.seo`) | lettura | parziale | ricerca, analisi e bozze; invio e pubblicazione solo con API ufficiali e conferma |
| 1340 | Migliora: SEO (`marketing.migliora.seo`) | scrittura | parziale | ricerca, analisi e bozze; invio e pubblicazione solo con API ufficiali e conferma |
| 1341 | Ricerca: calendario promozioni (`marketing.ricerca.calendario_promozioni`) | esterna | parziale | ricerca, analisi e bozze; invio e pubblicazione solo con API ufficiali e conferma |
| 1342 | Pianifica: calendario promozioni (`marketing.pianifica.calendario_promozioni`) | scrittura | parziale | ricerca, analisi e bozze; invio e pubblicazione solo con API ufficiali e conferma |
| 1343 | Scrivi una bozza di: calendario promozioni (`marketing.bozza.calendario_promozioni`) | scrittura | parziale | ricerca, analisi e bozze; invio e pubblicazione solo con API ufficiali e conferma |
| 1344 | Analizza: calendario promozioni (`marketing.analizza.calendario_promozioni`) | lettura | parziale | ricerca, analisi e bozze; invio e pubblicazione solo con API ufficiali e conferma |
| 1345 | Migliora: calendario promozioni (`marketing.migliora.calendario_promozioni`) | scrittura | parziale | ricerca, analisi e bozze; invio e pubblicazione solo con API ufficiali e conferma |
| 1346 | Ricerca: test A/B (`marketing.ricerca.test_ab`) | esterna | parziale | ricerca, analisi e bozze; invio e pubblicazione solo con API ufficiali e conferma |
| 1347 | Pianifica: test A/B (`marketing.pianifica.test_ab`) | scrittura | parziale | ricerca, analisi e bozze; invio e pubblicazione solo con API ufficiali e conferma |
| 1348 | Scrivi una bozza di: test A/B (`marketing.bozza.test_ab`) | scrittura | parziale | ricerca, analisi e bozze; invio e pubblicazione solo con API ufficiali e conferma |
| 1349 | Analizza: test A/B (`marketing.analizza.test_ab`) | lettura | parziale | ricerca, analisi e bozze; invio e pubblicazione solo con API ufficiali e conferma |
| 1350 | Migliora: test A/B (`marketing.migliora.test_ab`) | scrittura | parziale | ricerca, analisi e bozze; invio e pubblicazione solo con API ufficiali e conferma |

## Negozio online

| # | Skill | Permesso | Stato | Motivo / nota |
|---:|---|---|---|---|
| 1351 | Cataloga: prodotti (`negozio.cataloga.prodotti`) | scrittura | parziale | catalogo, testi e bozze; ordini, pagamenti e spedizioni solo con API ufficiali e conferma |
| 1352 | Descrivi: prodotti (`negozio.descrivi.prodotti`) | scrittura | parziale | catalogo, testi e bozze; ordini, pagamenti e spedizioni solo con API ufficiali e conferma |
| 1353 | Controlla: prodotti (`negozio.controlla.prodotti`) | lettura | parziale | catalogo, testi e bozze; ordini, pagamenti e spedizioni solo con API ufficiali e conferma |
| 1354 | Riassumi: prodotti (`negozio.riassumi.prodotti`) | lettura | parziale | catalogo, testi e bozze; ordini, pagamenti e spedizioni solo con API ufficiali e conferma |
| 1355 | Prepara: prodotti (`negozio.prepara.prodotti`) | scrittura | parziale | catalogo, testi e bozze; ordini, pagamenti e spedizioni solo con API ufficiali e conferma |
| 1356 | Cataloga: magazzino (`negozio.cataloga.magazzino`) | scrittura | parziale | catalogo, testi e bozze; ordini, pagamenti e spedizioni solo con API ufficiali e conferma |
| 1357 | Descrivi: magazzino (`negozio.descrivi.magazzino`) | scrittura | parziale | catalogo, testi e bozze; ordini, pagamenti e spedizioni solo con API ufficiali e conferma |
| 1358 | Controlla: magazzino (`negozio.controlla.magazzino`) | lettura | parziale | catalogo, testi e bozze; ordini, pagamenti e spedizioni solo con API ufficiali e conferma |
| 1359 | Riassumi: magazzino (`negozio.riassumi.magazzino`) | lettura | parziale | catalogo, testi e bozze; ordini, pagamenti e spedizioni solo con API ufficiali e conferma |
| 1360 | Prepara: magazzino (`negozio.prepara.magazzino`) | scrittura | parziale | catalogo, testi e bozze; ordini, pagamenti e spedizioni solo con API ufficiali e conferma |
| 1361 | Cataloga: ordini (`negozio.cataloga.ordini`) | scrittura | parziale | catalogo, testi e bozze; ordini, pagamenti e spedizioni solo con API ufficiali e conferma |
| 1362 | Descrivi: ordini (`negozio.descrivi.ordini`) | scrittura | parziale | catalogo, testi e bozze; ordini, pagamenti e spedizioni solo con API ufficiali e conferma |
| 1363 | Controlla: ordini (`negozio.controlla.ordini`) | lettura | parziale | catalogo, testi e bozze; ordini, pagamenti e spedizioni solo con API ufficiali e conferma |
| 1364 | Riassumi: ordini (`negozio.riassumi.ordini`) | lettura | parziale | catalogo, testi e bozze; ordini, pagamenti e spedizioni solo con API ufficiali e conferma |
| 1365 | Prepara: ordini (`negozio.prepara.ordini`) | scrittura | parziale | catalogo, testi e bozze; ordini, pagamenti e spedizioni solo con API ufficiali e conferma |
| 1366 | Cataloga: spedizioni (`negozio.cataloga.spedizioni`) | scrittura | parziale | catalogo, testi e bozze; ordini, pagamenti e spedizioni solo con API ufficiali e conferma |
| 1367 | Descrivi: spedizioni (`negozio.descrivi.spedizioni`) | scrittura | parziale | catalogo, testi e bozze; ordini, pagamenti e spedizioni solo con API ufficiali e conferma |
| 1368 | Controlla: spedizioni (`negozio.controlla.spedizioni`) | lettura | parziale | catalogo, testi e bozze; ordini, pagamenti e spedizioni solo con API ufficiali e conferma |
| 1369 | Riassumi: spedizioni (`negozio.riassumi.spedizioni`) | lettura | parziale | catalogo, testi e bozze; ordini, pagamenti e spedizioni solo con API ufficiali e conferma |
| 1370 | Prepara: spedizioni (`negozio.prepara.spedizioni`) | scrittura | parziale | catalogo, testi e bozze; ordini, pagamenti e spedizioni solo con API ufficiali e conferma |
| 1371 | Cataloga: resi (`negozio.cataloga.resi`) | scrittura | parziale | catalogo, testi e bozze; ordini, pagamenti e spedizioni solo con API ufficiali e conferma |
| 1372 | Descrivi: resi (`negozio.descrivi.resi`) | scrittura | parziale | catalogo, testi e bozze; ordini, pagamenti e spedizioni solo con API ufficiali e conferma |
| 1373 | Controlla: resi (`negozio.controlla.resi`) | lettura | parziale | catalogo, testi e bozze; ordini, pagamenti e spedizioni solo con API ufficiali e conferma |
| 1374 | Riassumi: resi (`negozio.riassumi.resi`) | lettura | parziale | catalogo, testi e bozze; ordini, pagamenti e spedizioni solo con API ufficiali e conferma |
| 1375 | Prepara: resi (`negozio.prepara.resi`) | scrittura | parziale | catalogo, testi e bozze; ordini, pagamenti e spedizioni solo con API ufficiali e conferma |
| 1376 | Cataloga: listini (`negozio.cataloga.listini`) | scrittura | parziale | catalogo, testi e bozze; ordini, pagamenti e spedizioni solo con API ufficiali e conferma |
| 1377 | Descrivi: listini (`negozio.descrivi.listini`) | scrittura | parziale | catalogo, testi e bozze; ordini, pagamenti e spedizioni solo con API ufficiali e conferma |
| 1378 | Controlla: listini (`negozio.controlla.listini`) | lettura | parziale | catalogo, testi e bozze; ordini, pagamenti e spedizioni solo con API ufficiali e conferma |
| 1379 | Riassumi: listini (`negozio.riassumi.listini`) | lettura | parziale | catalogo, testi e bozze; ordini, pagamenti e spedizioni solo con API ufficiali e conferma |
| 1380 | Prepara: listini (`negozio.prepara.listini`) | scrittura | parziale | catalogo, testi e bozze; ordini, pagamenti e spedizioni solo con API ufficiali e conferma |
| 1381 | Cataloga: recensioni dei clienti (`negozio.cataloga.recensioni_clienti`) | scrittura | parziale | catalogo, testi e bozze; ordini, pagamenti e spedizioni solo con API ufficiali e conferma |
| 1382 | Descrivi: recensioni dei clienti (`negozio.descrivi.recensioni_clienti`) | scrittura | parziale | catalogo, testi e bozze; ordini, pagamenti e spedizioni solo con API ufficiali e conferma |
| 1383 | Controlla: recensioni dei clienti (`negozio.controlla.recensioni_clienti`) | lettura | parziale | catalogo, testi e bozze; ordini, pagamenti e spedizioni solo con API ufficiali e conferma |
| 1384 | Riassumi: recensioni dei clienti (`negozio.riassumi.recensioni_clienti`) | lettura | parziale | catalogo, testi e bozze; ordini, pagamenti e spedizioni solo con API ufficiali e conferma |
| 1385 | Prepara: recensioni dei clienti (`negozio.prepara.recensioni_clienti`) | scrittura | parziale | catalogo, testi e bozze; ordini, pagamenti e spedizioni solo con API ufficiali e conferma |
| 1386 | Cataloga: domande frequenti (`negozio.cataloga.domande_frequenti`) | scrittura | parziale | catalogo, testi e bozze; ordini, pagamenti e spedizioni solo con API ufficiali e conferma |
| 1387 | Descrivi: domande frequenti (`negozio.descrivi.domande_frequenti`) | scrittura | parziale | catalogo, testi e bozze; ordini, pagamenti e spedizioni solo con API ufficiali e conferma |
| 1388 | Controlla: domande frequenti (`negozio.controlla.domande_frequenti`) | lettura | parziale | catalogo, testi e bozze; ordini, pagamenti e spedizioni solo con API ufficiali e conferma |
| 1389 | Riassumi: domande frequenti (`negozio.riassumi.domande_frequenti`) | lettura | parziale | catalogo, testi e bozze; ordini, pagamenti e spedizioni solo con API ufficiali e conferma |
| 1390 | Prepara: domande frequenti (`negozio.prepara.domande_frequenti`) | scrittura | parziale | catalogo, testi e bozze; ordini, pagamenti e spedizioni solo con API ufficiali e conferma |
| 1391 | Cataloga: promozioni (`negozio.cataloga.promozioni`) | scrittura | parziale | catalogo, testi e bozze; ordini, pagamenti e spedizioni solo con API ufficiali e conferma |
| 1392 | Descrivi: promozioni (`negozio.descrivi.promozioni`) | scrittura | parziale | catalogo, testi e bozze; ordini, pagamenti e spedizioni solo con API ufficiali e conferma |
| 1393 | Controlla: promozioni (`negozio.controlla.promozioni`) | lettura | parziale | catalogo, testi e bozze; ordini, pagamenti e spedizioni solo con API ufficiali e conferma |
| 1394 | Riassumi: promozioni (`negozio.riassumi.promozioni`) | lettura | parziale | catalogo, testi e bozze; ordini, pagamenti e spedizioni solo con API ufficiali e conferma |
| 1395 | Prepara: promozioni (`negozio.prepara.promozioni`) | scrittura | parziale | catalogo, testi e bozze; ordini, pagamenti e spedizioni solo con API ufficiali e conferma |
| 1396 | Cataloga: foto dei prodotti (`negozio.cataloga.foto_prodotti`) | scrittura | parziale | catalogo, testi e bozze; ordini, pagamenti e spedizioni solo con API ufficiali e conferma |
| 1397 | Descrivi: foto dei prodotti (`negozio.descrivi.foto_prodotti`) | scrittura | parziale | catalogo, testi e bozze; ordini, pagamenti e spedizioni solo con API ufficiali e conferma |
| 1398 | Controlla: foto dei prodotti (`negozio.controlla.foto_prodotti`) | lettura | parziale | catalogo, testi e bozze; ordini, pagamenti e spedizioni solo con API ufficiali e conferma |
| 1399 | Riassumi: foto dei prodotti (`negozio.riassumi.foto_prodotti`) | lettura | parziale | catalogo, testi e bozze; ordini, pagamenti e spedizioni solo con API ufficiali e conferma |
| 1400 | Prepara: foto dei prodotti (`negozio.prepara.foto_prodotti`) | scrittura | parziale | catalogo, testi e bozze; ordini, pagamenti e spedizioni solo con API ufficiali e conferma |

## Note e conoscenza

| # | Skill | Permesso | Stato | Motivo / nota |
|---:|---|---|---|---|
| 1401 | Salva: note rapide (`note.salva.note_rapide`) | scrittura | da fare | fattibile, da implementare |
| 1402 | Cerca: note rapide (`note.cerca.note_rapide`) | lettura | da fare | fattibile, da implementare |
| 1403 | Collega: note rapide (`note.collega.note_rapide`) | scrittura | da fare | fattibile, da implementare |
| 1404 | Riassumi: note rapide (`note.riassumi.note_rapide`) | lettura | da fare | fattibile, da implementare |
| 1405 | Ripassa: note rapide (`note.ripassa.note_rapide`) | lettura | da fare | fattibile, da implementare |
| 1406 | Salva: appunti vocali (`note.salva.appunti_vocali`) | scrittura | da fare | fattibile, da implementare |
| 1407 | Cerca: appunti vocali (`note.cerca.appunti_vocali`) | lettura | da fare | fattibile, da implementare |
| 1408 | Collega: appunti vocali (`note.collega.appunti_vocali`) | scrittura | da fare | fattibile, da implementare |
| 1409 | Riassumi: appunti vocali (`note.riassumi.appunti_vocali`) | lettura | da fare | fattibile, da implementare |
| 1410 | Ripassa: appunti vocali (`note.ripassa.appunti_vocali`) | lettura | da fare | fattibile, da implementare |
| 1411 | Salva: verbali (`note.salva.verbali`) | scrittura | da fare | fattibile, da implementare |
| 1412 | Cerca: verbali (`note.cerca.verbali`) | lettura | da fare | fattibile, da implementare |
| 1413 | Collega: verbali (`note.collega.verbali`) | scrittura | da fare | fattibile, da implementare |
| 1414 | Riassumi: verbali (`note.riassumi.verbali`) | lettura | da fare | fattibile, da implementare |
| 1415 | Ripassa: verbali (`note.ripassa.verbali`) | lettura | da fare | fattibile, da implementare |
| 1416 | Salva: citazioni salvate (`note.salva.citazioni_salvate`) | scrittura | da fare | fattibile, da implementare |
| 1417 | Cerca: citazioni salvate (`note.cerca.citazioni_salvate`) | lettura | da fare | fattibile, da implementare |
| 1418 | Collega: citazioni salvate (`note.collega.citazioni_salvate`) | scrittura | da fare | fattibile, da implementare |
| 1419 | Riassumi: citazioni salvate (`note.riassumi.citazioni_salvate`) | lettura | da fare | fattibile, da implementare |
| 1420 | Ripassa: citazioni salvate (`note.ripassa.citazioni_salvate`) | lettura | da fare | fattibile, da implementare |
| 1421 | Salva: guide personali (`note.salva.guide_personali`) | scrittura | da fare | fattibile, da implementare |
| 1422 | Cerca: guide personali (`note.cerca.guide_personali`) | lettura | da fare | fattibile, da implementare |
| 1423 | Collega: guide personali (`note.collega.guide_personali`) | scrittura | da fare | fattibile, da implementare |
| 1424 | Riassumi: guide personali (`note.riassumi.guide_personali`) | lettura | da fare | fattibile, da implementare |
| 1425 | Ripassa: guide personali (`note.ripassa.guide_personali`) | lettura | da fare | fattibile, da implementare |
| 1426 | Salva: decisioni prese (`note.salva.decisioni_prese`) | scrittura | da fare | fattibile, da implementare |
| 1427 | Cerca: decisioni prese (`note.cerca.decisioni_prese`) | lettura | da fare | fattibile, da implementare |
| 1428 | Collega: decisioni prese (`note.collega.decisioni_prese`) | scrittura | da fare | fattibile, da implementare |
| 1429 | Riassumi: decisioni prese (`note.riassumi.decisioni_prese`) | lettura | da fare | fattibile, da implementare |
| 1430 | Ripassa: decisioni prese (`note.ripassa.decisioni_prese`) | lettura | da fare | fattibile, da implementare |
| 1431 | Salva: glossario (`note.salva.glossario`) | scrittura | da fare | fattibile, da implementare |
| 1432 | Cerca: glossario (`note.cerca.glossario`) | lettura | da fare | fattibile, da implementare |
| 1433 | Collega: glossario (`note.collega.glossario`) | scrittura | da fare | fattibile, da implementare |
| 1434 | Riassumi: glossario (`note.riassumi.glossario`) | lettura | da fare | fattibile, da implementare |
| 1435 | Ripassa: glossario (`note.ripassa.glossario`) | lettura | da fare | fattibile, da implementare |
| 1436 | Salva: ricette (`note.salva.ricette`) | scrittura | da fare | fattibile, da implementare |
| 1437 | Cerca: ricette (`note.cerca.ricette`) | lettura | da fare | fattibile, da implementare |
| 1438 | Collega: ricette (`note.collega.ricette`) | scrittura | da fare | fattibile, da implementare |
| 1439 | Riassumi: ricette (`note.riassumi.ricette`) | lettura | da fare | fattibile, da implementare |
| 1440 | Ripassa: ricette (`note.ripassa.ricette`) | lettura | da fare | fattibile, da implementare |
| 1441 | Salva: consigli ricevuti (`note.salva.consigli_ricevuti`) | scrittura | da fare | fattibile, da implementare |
| 1442 | Cerca: consigli ricevuti (`note.cerca.consigli_ricevuti`) | lettura | da fare | fattibile, da implementare |
| 1443 | Collega: consigli ricevuti (`note.collega.consigli_ricevuti`) | scrittura | da fare | fattibile, da implementare |
| 1444 | Riassumi: consigli ricevuti (`note.riassumi.consigli_ricevuti`) | lettura | da fare | fattibile, da implementare |
| 1445 | Ripassa: consigli ricevuti (`note.ripassa.consigli_ricevuti`) | lettura | da fare | fattibile, da implementare |
| 1446 | Salva: diario (`note.salva.diario`) | scrittura | da fare | fattibile, da implementare |
| 1447 | Cerca: diario (`note.cerca.diario`) | lettura | da fare | fattibile, da implementare |
| 1448 | Collega: diario (`note.collega.diario`) | scrittura | da fare | fattibile, da implementare |
| 1449 | Riassumi: diario (`note.riassumi.diario`) | lettura | da fare | fattibile, da implementare |
| 1450 | Ripassa: diario (`note.ripassa.diario`) | lettura | da fare | fattibile, da implementare |

## Lingue

| # | Skill | Permesso | Stato | Motivo / nota |
|---:|---|---|---|---|
| 1451 | Traduci: inglese parlato (`lingue.traduci.inglese_parlato`) | lettura | da fare | fattibile, da implementare |
| 1452 | Correggi: inglese parlato (`lingue.correggi.inglese_parlato`) | lettura | da fare | fattibile, da implementare |
| 1453 | Spiega: inglese parlato (`lingue.spiega.inglese_parlato`) | lettura | da fare | fattibile, da implementare |
| 1454 | Fai esercitare su: inglese parlato (`lingue.esercita.inglese_parlato`) | scrittura | da fare | fattibile, da implementare |
| 1455 | Crea un quiz su: inglese parlato (`lingue.quiz.inglese_parlato`) | scrittura | da fare | fattibile, da implementare |
| 1456 | Traduci: spagnolo (`lingue.traduci.spagnolo`) | lettura | da fare | fattibile, da implementare |
| 1457 | Correggi: spagnolo (`lingue.correggi.spagnolo`) | lettura | da fare | fattibile, da implementare |
| 1458 | Spiega: spagnolo (`lingue.spiega.spagnolo`) | lettura | da fare | fattibile, da implementare |
| 1459 | Fai esercitare su: spagnolo (`lingue.esercita.spagnolo`) | scrittura | da fare | fattibile, da implementare |
| 1460 | Crea un quiz su: spagnolo (`lingue.quiz.spagnolo`) | scrittura | da fare | fattibile, da implementare |
| 1461 | Traduci: francese (`lingue.traduci.francese`) | lettura | da fare | fattibile, da implementare |
| 1462 | Correggi: francese (`lingue.correggi.francese`) | lettura | da fare | fattibile, da implementare |
| 1463 | Spiega: francese (`lingue.spiega.francese`) | lettura | da fare | fattibile, da implementare |
| 1464 | Fai esercitare su: francese (`lingue.esercita.francese`) | scrittura | da fare | fattibile, da implementare |
| 1465 | Crea un quiz su: francese (`lingue.quiz.francese`) | scrittura | da fare | fattibile, da implementare |
| 1466 | Traduci: tedesco (`lingue.traduci.tedesco`) | lettura | da fare | fattibile, da implementare |
| 1467 | Correggi: tedesco (`lingue.correggi.tedesco`) | lettura | da fare | fattibile, da implementare |
| 1468 | Spiega: tedesco (`lingue.spiega.tedesco`) | lettura | da fare | fattibile, da implementare |
| 1469 | Fai esercitare su: tedesco (`lingue.esercita.tedesco`) | scrittura | da fare | fattibile, da implementare |
| 1470 | Crea un quiz su: tedesco (`lingue.quiz.tedesco`) | scrittura | da fare | fattibile, da implementare |
| 1471 | Traduci: giapponese (`lingue.traduci.giapponese`) | lettura | da fare | fattibile, da implementare |
| 1472 | Correggi: giapponese (`lingue.correggi.giapponese`) | lettura | da fare | fattibile, da implementare |
| 1473 | Spiega: giapponese (`lingue.spiega.giapponese`) | lettura | da fare | fattibile, da implementare |
| 1474 | Fai esercitare su: giapponese (`lingue.esercita.giapponese`) | scrittura | da fare | fattibile, da implementare |
| 1475 | Crea un quiz su: giapponese (`lingue.quiz.giapponese`) | scrittura | da fare | fattibile, da implementare |
| 1476 | Traduci: vocabolario (`lingue.traduci.vocabolario`) | lettura | da fare | fattibile, da implementare |
| 1477 | Correggi: vocabolario (`lingue.correggi.vocabolario`) | lettura | da fare | fattibile, da implementare |
| 1478 | Spiega: vocabolario (`lingue.spiega.vocabolario`) | lettura | da fare | fattibile, da implementare |
| 1479 | Fai esercitare su: vocabolario (`lingue.esercita.vocabolario`) | scrittura | da fare | fattibile, da implementare |
| 1480 | Crea un quiz su: vocabolario (`lingue.quiz.vocabolario`) | scrittura | da fare | fattibile, da implementare |
| 1481 | Traduci: grammatica (`lingue.traduci.grammatica`) | lettura | da fare | fattibile, da implementare |
| 1482 | Correggi: grammatica (`lingue.correggi.grammatica`) | lettura | da fare | fattibile, da implementare |
| 1483 | Spiega: grammatica (`lingue.spiega.grammatica`) | lettura | da fare | fattibile, da implementare |
| 1484 | Fai esercitare su: grammatica (`lingue.esercita.grammatica`) | scrittura | da fare | fattibile, da implementare |
| 1485 | Crea un quiz su: grammatica (`lingue.quiz.grammatica`) | scrittura | da fare | fattibile, da implementare |
| 1486 | Traduci: pronuncia (`lingue.traduci.pronuncia`) | lettura | da fare | fattibile, da implementare |
| 1487 | Correggi: pronuncia (`lingue.correggi.pronuncia`) | lettura | da fare | fattibile, da implementare |
| 1488 | Spiega: pronuncia (`lingue.spiega.pronuncia`) | lettura | da fare | fattibile, da implementare |
| 1489 | Fai esercitare su: pronuncia (`lingue.esercita.pronuncia`) | scrittura | da fare | fattibile, da implementare |
| 1490 | Crea un quiz su: pronuncia (`lingue.quiz.pronuncia`) | scrittura | da fare | fattibile, da implementare |
| 1491 | Traduci: conversazioni (`lingue.traduci.conversazioni`) | lettura | da fare | fattibile, da implementare |
| 1492 | Correggi: conversazioni (`lingue.correggi.conversazioni`) | lettura | da fare | fattibile, da implementare |
| 1493 | Spiega: conversazioni (`lingue.spiega.conversazioni`) | lettura | da fare | fattibile, da implementare |
| 1494 | Fai esercitare su: conversazioni (`lingue.esercita.conversazioni`) | scrittura | da fare | fattibile, da implementare |
| 1495 | Crea un quiz su: conversazioni (`lingue.quiz.conversazioni`) | scrittura | da fare | fattibile, da implementare |
| 1496 | Traduci: modi di dire (`lingue.traduci.modi_dire`) | lettura | da fare | fattibile, da implementare |
| 1497 | Correggi: modi di dire (`lingue.correggi.modi_dire`) | lettura | da fare | fattibile, da implementare |
| 1498 | Spiega: modi di dire (`lingue.spiega.modi_dire`) | lettura | da fare | fattibile, da implementare |
| 1499 | Fai esercitare su: modi di dire (`lingue.esercita.modi_dire`) | scrittura | da fare | fattibile, da implementare |
| 1500 | Crea un quiz su: modi di dire (`lingue.quiz.modi_dire`) | scrittura | da fare | fattibile, da implementare |

## Lettura e documenti

| # | Skill | Permesso | Stato | Motivo / nota |
|---:|---|---|---|---|
| 1501 | Estrai i punti di: articoli (`lettura.punti.articoli`) | lettura | da fare | fattibile, da implementare |
| 1502 | Semplifica: articoli (`lettura.semplifica.articoli`) | lettura | da fare | fattibile, da implementare |
| 1503 | Confronta: articoli (`lettura.confronta.articoli`) | lettura | da fare | fattibile, da implementare |
| 1504 | Traduci: articoli (`lettura.traduci.articoli`) | lettura | da fare | fattibile, da implementare |
| 1505 | Crea domande su: articoli (`lettura.domande.articoli`) | lettura | da fare | fattibile, da implementare |
| 1506 | Estrai i punti di: libri (`lettura.punti.libri`) | lettura | da fare | fattibile, da implementare |
| 1507 | Semplifica: libri (`lettura.semplifica.libri`) | lettura | da fare | fattibile, da implementare |
| 1508 | Confronta: libri (`lettura.confronta.libri`) | lettura | da fare | fattibile, da implementare |
| 1509 | Traduci: libri (`lettura.traduci.libri`) | lettura | da fare | fattibile, da implementare |
| 1510 | Crea domande su: libri (`lettura.domande.libri`) | lettura | da fare | fattibile, da implementare |
| 1511 | Estrai i punti di: manuali (`lettura.punti.manuali`) | lettura | da fare | fattibile, da implementare |
| 1512 | Semplifica: manuali (`lettura.semplifica.manuali`) | lettura | da fare | fattibile, da implementare |
| 1513 | Confronta: manuali (`lettura.confronta.manuali`) | lettura | da fare | fattibile, da implementare |
| 1514 | Traduci: manuali (`lettura.traduci.manuali`) | lettura | da fare | fattibile, da implementare |
| 1515 | Crea domande su: manuali (`lettura.domande.manuali`) | lettura | da fare | fattibile, da implementare |
| 1516 | Estrai i punti di: contratti (`lettura.punti.contratti`) | lettura | da fare | fattibile, da implementare |
| 1517 | Semplifica: contratti (`lettura.semplifica.contratti`) | lettura | da fare | fattibile, da implementare |
| 1518 | Confronta: contratti (`lettura.confronta.contratti`) | lettura | da fare | fattibile, da implementare |
| 1519 | Traduci: contratti (`lettura.traduci.contratti`) | lettura | da fare | fattibile, da implementare |
| 1520 | Crea domande su: contratti (`lettura.domande.contratti`) | lettura | da fare | fattibile, da implementare |
| 1521 | Estrai i punti di: regolamenti (`lettura.punti.regolamenti`) | lettura | da fare | fattibile, da implementare |
| 1522 | Semplifica: regolamenti (`lettura.semplifica.regolamenti`) | lettura | da fare | fattibile, da implementare |
| 1523 | Confronta: regolamenti (`lettura.confronta.regolamenti`) | lettura | da fare | fattibile, da implementare |
| 1524 | Traduci: regolamenti (`lettura.traduci.regolamenti`) | lettura | da fare | fattibile, da implementare |
| 1525 | Crea domande su: regolamenti (`lettura.domande.regolamenti`) | lettura | da fare | fattibile, da implementare |
| 1526 | Estrai i punti di: termini di servizio (`lettura.punti.termini_servizio`) | lettura | da fare | fattibile, da implementare |
| 1527 | Semplifica: termini di servizio (`lettura.semplifica.termini_servizio`) | lettura | da fare | fattibile, da implementare |
| 1528 | Confronta: termini di servizio (`lettura.confronta.termini_servizio`) | lettura | da fare | fattibile, da implementare |
| 1529 | Traduci: termini di servizio (`lettura.traduci.termini_servizio`) | lettura | da fare | fattibile, da implementare |
| 1530 | Crea domande su: termini di servizio (`lettura.domande.termini_servizio`) | lettura | da fare | fattibile, da implementare |
| 1531 | Estrai i punti di: ricerche (`lettura.punti.ricerche`) | lettura | da fare | fattibile, da implementare |
| 1532 | Semplifica: ricerche (`lettura.semplifica.ricerche`) | lettura | da fare | fattibile, da implementare |
| 1533 | Confronta: ricerche (`lettura.confronta.ricerche`) | lettura | da fare | fattibile, da implementare |
| 1534 | Traduci: ricerche (`lettura.traduci.ricerche`) | lettura | da fare | fattibile, da implementare |
| 1535 | Crea domande su: ricerche (`lettura.domande.ricerche`) | lettura | da fare | fattibile, da implementare |
| 1536 | Estrai i punti di: presentazioni ricevute (`lettura.punti.presentazioni_ricevute`) | lettura | da fare | fattibile, da implementare |
| 1537 | Semplifica: presentazioni ricevute (`lettura.semplifica.presentazioni_ricevute`) | lettura | da fare | fattibile, da implementare |
| 1538 | Confronta: presentazioni ricevute (`lettura.confronta.presentazioni_ricevute`) | lettura | da fare | fattibile, da implementare |
| 1539 | Traduci: presentazioni ricevute (`lettura.traduci.presentazioni_ricevute`) | lettura | da fare | fattibile, da implementare |
| 1540 | Crea domande su: presentazioni ricevute (`lettura.domande.presentazioni_ricevute`) | lettura | da fare | fattibile, da implementare |
| 1541 | Estrai i punti di: tabelle (`lettura.punti.tabelle`) | lettura | da fare | fattibile, da implementare |
| 1542 | Semplifica: tabelle (`lettura.semplifica.tabelle`) | lettura | da fare | fattibile, da implementare |
| 1543 | Confronta: tabelle (`lettura.confronta.tabelle`) | lettura | da fare | fattibile, da implementare |
| 1544 | Traduci: tabelle (`lettura.traduci.tabelle`) | lettura | da fare | fattibile, da implementare |
| 1545 | Crea domande su: tabelle (`lettura.domande.tabelle`) | lettura | da fare | fattibile, da implementare |
| 1546 | Estrai i punti di: moduli (`lettura.punti.moduli`) | lettura | da fare | fattibile, da implementare |
| 1547 | Semplifica: moduli (`lettura.semplifica.moduli`) | lettura | da fare | fattibile, da implementare |
| 1548 | Confronta: moduli (`lettura.confronta.moduli`) | lettura | da fare | fattibile, da implementare |
| 1549 | Traduci: moduli (`lettura.traduci.moduli`) | lettura | da fare | fattibile, da implementare |
| 1550 | Crea domande su: moduli (`lettura.domande.moduli`) | lettura | da fare | fattibile, da implementare |

## Viaggi

| # | Skill | Permesso | Stato | Motivo / nota |
|---:|---|---|---|---|
| 1551 | Cerca: destinazioni (`viaggi.cerca.destinazioni`) | lettura | parziale | meteo, luoghi e notizie reali; voli, treni e navi tramite siti ufficiali, senza prezzi o disponibilità inventati |
| 1552 | Confronta: destinazioni (`viaggi.confronta.destinazioni`) | lettura | parziale | meteo, luoghi e notizie reali; voli, treni e navi tramite siti ufficiali, senza prezzi o disponibilità inventati |
| 1553 | Organizza: destinazioni (`viaggi.organizza.destinazioni`) | scrittura | parziale | meteo, luoghi e notizie reali; voli, treni e navi tramite siti ufficiali, senza prezzi o disponibilità inventati |
| 1554 | Riassumi: destinazioni (`viaggi.riassumi.destinazioni`) | lettura | parziale | meteo, luoghi e notizie reali; voli, treni e navi tramite siti ufficiali, senza prezzi o disponibilità inventati |
| 1555 | Crea una checklist per: destinazioni (`viaggi.checklist.destinazioni`) | scrittura | parziale | meteo, luoghi e notizie reali; voli, treni e navi tramite siti ufficiali, senza prezzi o disponibilità inventati |
| 1556 | Cerca: voli (`viaggi.cerca.voli`) | lettura | parziale | meteo, luoghi e notizie reali; voli, treni e navi tramite siti ufficiali, senza prezzi o disponibilità inventati |
| 1557 | Confronta: voli (`viaggi.confronta.voli`) | lettura | parziale | meteo, luoghi e notizie reali; voli, treni e navi tramite siti ufficiali, senza prezzi o disponibilità inventati |
| 1558 | Organizza: voli (`viaggi.organizza.voli`) | scrittura | parziale | meteo, luoghi e notizie reali; voli, treni e navi tramite siti ufficiali, senza prezzi o disponibilità inventati |
| 1559 | Riassumi: voli (`viaggi.riassumi.voli`) | lettura | parziale | meteo, luoghi e notizie reali; voli, treni e navi tramite siti ufficiali, senza prezzi o disponibilità inventati |
| 1560 | Crea una checklist per: voli (`viaggi.checklist.voli`) | scrittura | parziale | meteo, luoghi e notizie reali; voli, treni e navi tramite siti ufficiali, senza prezzi o disponibilità inventati |
| 1561 | Cerca: treni (`viaggi.cerca.treni`) | lettura | parziale | meteo, luoghi e notizie reali; voli, treni e navi tramite siti ufficiali, senza prezzi o disponibilità inventati |
| 1562 | Confronta: treni (`viaggi.confronta.treni`) | lettura | parziale | meteo, luoghi e notizie reali; voli, treni e navi tramite siti ufficiali, senza prezzi o disponibilità inventati |
| 1563 | Organizza: treni (`viaggi.organizza.treni`) | scrittura | parziale | meteo, luoghi e notizie reali; voli, treni e navi tramite siti ufficiali, senza prezzi o disponibilità inventati |
| 1564 | Riassumi: treni (`viaggi.riassumi.treni`) | lettura | parziale | meteo, luoghi e notizie reali; voli, treni e navi tramite siti ufficiali, senza prezzi o disponibilità inventati |
| 1565 | Crea una checklist per: treni (`viaggi.checklist.treni`) | scrittura | parziale | meteo, luoghi e notizie reali; voli, treni e navi tramite siti ufficiali, senza prezzi o disponibilità inventati |
| 1566 | Cerca: alloggi (`viaggi.cerca.alloggi`) | lettura | parziale | meteo, luoghi e notizie reali; voli, treni e navi tramite siti ufficiali, senza prezzi o disponibilità inventati |
| 1567 | Confronta: alloggi (`viaggi.confronta.alloggi`) | lettura | parziale | meteo, luoghi e notizie reali; voli, treni e navi tramite siti ufficiali, senza prezzi o disponibilità inventati |
| 1568 | Organizza: alloggi (`viaggi.organizza.alloggi`) | scrittura | parziale | meteo, luoghi e notizie reali; voli, treni e navi tramite siti ufficiali, senza prezzi o disponibilità inventati |
| 1569 | Riassumi: alloggi (`viaggi.riassumi.alloggi`) | lettura | parziale | meteo, luoghi e notizie reali; voli, treni e navi tramite siti ufficiali, senza prezzi o disponibilità inventati |
| 1570 | Crea una checklist per: alloggi (`viaggi.checklist.alloggi`) | scrittura | parziale | meteo, luoghi e notizie reali; voli, treni e navi tramite siti ufficiali, senza prezzi o disponibilità inventati |
| 1571 | Cerca: itinerari (`viaggi.cerca.itinerari`) | lettura | parziale | meteo, luoghi e notizie reali; voli, treni e navi tramite siti ufficiali, senza prezzi o disponibilità inventati |
| 1572 | Confronta: itinerari (`viaggi.confronta.itinerari`) | lettura | parziale | meteo, luoghi e notizie reali; voli, treni e navi tramite siti ufficiali, senza prezzi o disponibilità inventati |
| 1573 | Organizza: itinerari (`viaggi.organizza.itinerari`) | scrittura | parziale | meteo, luoghi e notizie reali; voli, treni e navi tramite siti ufficiali, senza prezzi o disponibilità inventati |
| 1574 | Riassumi: itinerari (`viaggi.riassumi.itinerari`) | lettura | parziale | meteo, luoghi e notizie reali; voli, treni e navi tramite siti ufficiali, senza prezzi o disponibilità inventati |
| 1575 | Crea una checklist per: itinerari (`viaggi.checklist.itinerari`) | scrittura | parziale | meteo, luoghi e notizie reali; voli, treni e navi tramite siti ufficiali, senza prezzi o disponibilità inventati |
| 1576 | Cerca: bagagli (`viaggi.cerca.bagagli`) | lettura | parziale | meteo, luoghi e notizie reali; voli, treni e navi tramite siti ufficiali, senza prezzi o disponibilità inventati |
| 1577 | Confronta: bagagli (`viaggi.confronta.bagagli`) | lettura | parziale | meteo, luoghi e notizie reali; voli, treni e navi tramite siti ufficiali, senza prezzi o disponibilità inventati |
| 1578 | Organizza: bagagli (`viaggi.organizza.bagagli`) | scrittura | parziale | meteo, luoghi e notizie reali; voli, treni e navi tramite siti ufficiali, senza prezzi o disponibilità inventati |
| 1579 | Riassumi: bagagli (`viaggi.riassumi.bagagli`) | lettura | parziale | meteo, luoghi e notizie reali; voli, treni e navi tramite siti ufficiali, senza prezzi o disponibilità inventati |
| 1580 | Crea una checklist per: bagagli (`viaggi.checklist.bagagli`) | scrittura | parziale | meteo, luoghi e notizie reali; voli, treni e navi tramite siti ufficiali, senza prezzi o disponibilità inventati |
| 1581 | Cerca: documenti di viaggio (`viaggi.cerca.documenti_viaggio`) | lettura | parziale | meteo, luoghi e notizie reali; voli, treni e navi tramite siti ufficiali, senza prezzi o disponibilità inventati |
| 1582 | Confronta: documenti di viaggio (`viaggi.confronta.documenti_viaggio`) | lettura | parziale | meteo, luoghi e notizie reali; voli, treni e navi tramite siti ufficiali, senza prezzi o disponibilità inventati |
| 1583 | Organizza: documenti di viaggio (`viaggi.organizza.documenti_viaggio`) | scrittura | parziale | meteo, luoghi e notizie reali; voli, treni e navi tramite siti ufficiali, senza prezzi o disponibilità inventati |
| 1584 | Riassumi: documenti di viaggio (`viaggi.riassumi.documenti_viaggio`) | lettura | parziale | meteo, luoghi e notizie reali; voli, treni e navi tramite siti ufficiali, senza prezzi o disponibilità inventati |
| 1585 | Crea una checklist per: documenti di viaggio (`viaggi.checklist.documenti_viaggio`) | scrittura | parziale | meteo, luoghi e notizie reali; voli, treni e navi tramite siti ufficiali, senza prezzi o disponibilità inventati |
| 1586 | Cerca: budget di viaggio (`viaggi.cerca.budget_viaggio`) | lettura | parziale | meteo, luoghi e notizie reali; voli, treni e navi tramite siti ufficiali, senza prezzi o disponibilità inventati |
| 1587 | Confronta: budget di viaggio (`viaggi.confronta.budget_viaggio`) | lettura | parziale | meteo, luoghi e notizie reali; voli, treni e navi tramite siti ufficiali, senza prezzi o disponibilità inventati |
| 1588 | Organizza: budget di viaggio (`viaggi.organizza.budget_viaggio`) | scrittura | parziale | meteo, luoghi e notizie reali; voli, treni e navi tramite siti ufficiali, senza prezzi o disponibilità inventati |
| 1589 | Riassumi: budget di viaggio (`viaggi.riassumi.budget_viaggio`) | lettura | parziale | meteo, luoghi e notizie reali; voli, treni e navi tramite siti ufficiali, senza prezzi o disponibilità inventati |
| 1590 | Crea una checklist per: budget di viaggio (`viaggi.checklist.budget_viaggio`) | scrittura | parziale | meteo, luoghi e notizie reali; voli, treni e navi tramite siti ufficiali, senza prezzi o disponibilità inventati |
| 1591 | Cerca: attrazioni (`viaggi.cerca.attrazioni`) | lettura | parziale | meteo, luoghi e notizie reali; voli, treni e navi tramite siti ufficiali, senza prezzi o disponibilità inventati |
| 1592 | Confronta: attrazioni (`viaggi.confronta.attrazioni`) | lettura | parziale | meteo, luoghi e notizie reali; voli, treni e navi tramite siti ufficiali, senza prezzi o disponibilità inventati |
| 1593 | Organizza: attrazioni (`viaggi.organizza.attrazioni`) | scrittura | parziale | meteo, luoghi e notizie reali; voli, treni e navi tramite siti ufficiali, senza prezzi o disponibilità inventati |
| 1594 | Riassumi: attrazioni (`viaggi.riassumi.attrazioni`) | lettura | parziale | meteo, luoghi e notizie reali; voli, treni e navi tramite siti ufficiali, senza prezzi o disponibilità inventati |
| 1595 | Crea una checklist per: attrazioni (`viaggi.checklist.attrazioni`) | scrittura | parziale | meteo, luoghi e notizie reali; voli, treni e navi tramite siti ufficiali, senza prezzi o disponibilità inventati |
| 1596 | Cerca: meteo in viaggio (`viaggi.cerca.meteo_viaggio`) | lettura | parziale | meteo, luoghi e notizie reali; voli, treni e navi tramite siti ufficiali, senza prezzi o disponibilità inventati |
| 1597 | Confronta: meteo in viaggio (`viaggi.confronta.meteo_viaggio`) | lettura | parziale | meteo, luoghi e notizie reali; voli, treni e navi tramite siti ufficiali, senza prezzi o disponibilità inventati |
| 1598 | Organizza: meteo in viaggio (`viaggi.organizza.meteo_viaggio`) | scrittura | parziale | meteo, luoghi e notizie reali; voli, treni e navi tramite siti ufficiali, senza prezzi o disponibilità inventati |
| 1599 | Riassumi: meteo in viaggio (`viaggi.riassumi.meteo_viaggio`) | lettura | parziale | meteo, luoghi e notizie reali; voli, treni e navi tramite siti ufficiali, senza prezzi o disponibilità inventati |
| 1600 | Crea una checklist per: meteo in viaggio (`viaggi.checklist.meteo_viaggio`) | scrittura | parziale | meteo, luoghi e notizie reali; voli, treni e navi tramite siti ufficiali, senza prezzi o disponibilità inventati |

## Cucina

| # | Skill | Permesso | Stato | Motivo / nota |
|---:|---|---|---|---|
| 1601 | Suggerisci: colazioni (`cucina.suggerisci.colazioni`) | scrittura | da fare | fattibile, da implementare |
| 1602 | Pianifica: colazioni (`cucina.pianifica.colazioni`) | scrittura | da fare | fattibile, da implementare |
| 1603 | Adatta: colazioni (`cucina.adatta.colazioni`) | scrittura | da fare | fattibile, da implementare |
| 1604 | Salva: colazioni (`cucina.salva.colazioni`) | scrittura | da fare | fattibile, da implementare |
| 1605 | Calcola le dosi per: colazioni (`cucina.dosi.colazioni`) | lettura | da fare | fattibile, da implementare |
| 1606 | Suggerisci: pranzi (`cucina.suggerisci.pranzi`) | scrittura | da fare | fattibile, da implementare |
| 1607 | Pianifica: pranzi (`cucina.pianifica.pranzi`) | scrittura | da fare | fattibile, da implementare |
| 1608 | Adatta: pranzi (`cucina.adatta.pranzi`) | scrittura | da fare | fattibile, da implementare |
| 1609 | Salva: pranzi (`cucina.salva.pranzi`) | scrittura | da fare | fattibile, da implementare |
| 1610 | Calcola le dosi per: pranzi (`cucina.dosi.pranzi`) | lettura | da fare | fattibile, da implementare |
| 1611 | Suggerisci: cene (`cucina.suggerisci.cene`) | scrittura | da fare | fattibile, da implementare |
| 1612 | Pianifica: cene (`cucina.pianifica.cene`) | scrittura | da fare | fattibile, da implementare |
| 1613 | Adatta: cene (`cucina.adatta.cene`) | scrittura | da fare | fattibile, da implementare |
| 1614 | Salva: cene (`cucina.salva.cene`) | scrittura | da fare | fattibile, da implementare |
| 1615 | Calcola le dosi per: cene (`cucina.dosi.cene`) | lettura | da fare | fattibile, da implementare |
| 1616 | Suggerisci: dolci (`cucina.suggerisci.dolci`) | scrittura | da fare | fattibile, da implementare |
| 1617 | Pianifica: dolci (`cucina.pianifica.dolci`) | scrittura | da fare | fattibile, da implementare |
| 1618 | Adatta: dolci (`cucina.adatta.dolci`) | scrittura | da fare | fattibile, da implementare |
| 1619 | Salva: dolci (`cucina.salva.dolci`) | scrittura | da fare | fattibile, da implementare |
| 1620 | Calcola le dosi per: dolci (`cucina.dosi.dolci`) | lettura | da fare | fattibile, da implementare |
| 1621 | Suggerisci: piatti veloci (`cucina.suggerisci.piatti_veloci`) | scrittura | da fare | fattibile, da implementare |
| 1622 | Pianifica: piatti veloci (`cucina.pianifica.piatti_veloci`) | scrittura | da fare | fattibile, da implementare |
| 1623 | Adatta: piatti veloci (`cucina.adatta.piatti_veloci`) | scrittura | da fare | fattibile, da implementare |
| 1624 | Salva: piatti veloci (`cucina.salva.piatti_veloci`) | scrittura | da fare | fattibile, da implementare |
| 1625 | Calcola le dosi per: piatti veloci (`cucina.dosi.piatti_veloci`) | lettura | da fare | fattibile, da implementare |
| 1626 | Suggerisci: ricette italiane (`cucina.suggerisci.ricette_italiane`) | scrittura | da fare | fattibile, da implementare |
| 1627 | Pianifica: ricette italiane (`cucina.pianifica.ricette_italiane`) | scrittura | da fare | fattibile, da implementare |
| 1628 | Adatta: ricette italiane (`cucina.adatta.ricette_italiane`) | scrittura | da fare | fattibile, da implementare |
| 1629 | Salva: ricette italiane (`cucina.salva.ricette_italiane`) | scrittura | da fare | fattibile, da implementare |
| 1630 | Calcola le dosi per: ricette italiane (`cucina.dosi.ricette_italiane`) | lettura | da fare | fattibile, da implementare |
| 1631 | Suggerisci: ricette estere (`cucina.suggerisci.ricette_estere`) | scrittura | da fare | fattibile, da implementare |
| 1632 | Pianifica: ricette estere (`cucina.pianifica.ricette_estere`) | scrittura | da fare | fattibile, da implementare |
| 1633 | Adatta: ricette estere (`cucina.adatta.ricette_estere`) | scrittura | da fare | fattibile, da implementare |
| 1634 | Salva: ricette estere (`cucina.salva.ricette_estere`) | scrittura | da fare | fattibile, da implementare |
| 1635 | Calcola le dosi per: ricette estere (`cucina.dosi.ricette_estere`) | lettura | da fare | fattibile, da implementare |
| 1636 | Suggerisci: avanzi (`cucina.suggerisci.avanzi`) | scrittura | da fare | fattibile, da implementare |
| 1637 | Pianifica: avanzi (`cucina.pianifica.avanzi`) | scrittura | da fare | fattibile, da implementare |
| 1638 | Adatta: avanzi (`cucina.adatta.avanzi`) | scrittura | da fare | fattibile, da implementare |
| 1639 | Salva: avanzi (`cucina.salva.avanzi`) | scrittura | da fare | fattibile, da implementare |
| 1640 | Calcola le dosi per: avanzi (`cucina.dosi.avanzi`) | lettura | da fare | fattibile, da implementare |
| 1641 | Suggerisci: menu settimanali (`cucina.suggerisci.menu_settimanali`) | scrittura | da fare | fattibile, da implementare |
| 1642 | Pianifica: menu settimanali (`cucina.pianifica.menu_settimanali`) | scrittura | da fare | fattibile, da implementare |
| 1643 | Adatta: menu settimanali (`cucina.adatta.menu_settimanali`) | scrittura | da fare | fattibile, da implementare |
| 1644 | Salva: menu settimanali (`cucina.salva.menu_settimanali`) | scrittura | da fare | fattibile, da implementare |
| 1645 | Calcola le dosi per: menu settimanali (`cucina.dosi.menu_settimanali`) | lettura | da fare | fattibile, da implementare |
| 1646 | Suggerisci: piatti per ospiti (`cucina.suggerisci.piatti_ospiti`) | scrittura | da fare | fattibile, da implementare |
| 1647 | Pianifica: piatti per ospiti (`cucina.pianifica.piatti_ospiti`) | scrittura | da fare | fattibile, da implementare |
| 1648 | Adatta: piatti per ospiti (`cucina.adatta.piatti_ospiti`) | scrittura | da fare | fattibile, da implementare |
| 1649 | Salva: piatti per ospiti (`cucina.salva.piatti_ospiti`) | scrittura | da fare | fattibile, da implementare |
| 1650 | Calcola le dosi per: piatti per ospiti (`cucina.dosi.piatti_ospiti`) | lettura | da fare | fattibile, da implementare |

## Sport e hobby

| # | Skill | Permesso | Stato | Motivo / nota |
|---:|---|---|---|---|
| 1651 | Pianifica: calcio (`sport.pianifica.calcio`) | scrittura | da fare | fattibile, da implementare |
| 1652 | Registra: calcio (`sport.registra.calcio`) | scrittura | da fare | fattibile, da implementare |
| 1653 | Analizza: calcio (`sport.analizza.calcio`) | lettura | da fare | fattibile, da implementare |
| 1654 | Riassumi: calcio (`sport.riassumi.calcio`) | lettura | da fare | fattibile, da implementare |
| 1655 | Suggerisci idee per: calcio (`sport.idee.calcio`) | scrittura | da fare | fattibile, da implementare |
| 1656 | Pianifica: palestra (`sport.pianifica.palestra`) | scrittura | da fare | fattibile, da implementare |
| 1657 | Registra: palestra (`sport.registra.palestra`) | scrittura | da fare | fattibile, da implementare |
| 1658 | Analizza: palestra (`sport.analizza.palestra`) | lettura | da fare | fattibile, da implementare |
| 1659 | Riassumi: palestra (`sport.riassumi.palestra`) | lettura | da fare | fattibile, da implementare |
| 1660 | Suggerisci idee per: palestra (`sport.idee.palestra`) | scrittura | da fare | fattibile, da implementare |
| 1661 | Pianifica: bici (`sport.pianifica.bici`) | scrittura | da fare | fattibile, da implementare |
| 1662 | Registra: bici (`sport.registra.bici`) | scrittura | da fare | fattibile, da implementare |
| 1663 | Analizza: bici (`sport.analizza.bici`) | lettura | da fare | fattibile, da implementare |
| 1664 | Riassumi: bici (`sport.riassumi.bici`) | lettura | da fare | fattibile, da implementare |
| 1665 | Suggerisci idee per: bici (`sport.idee.bici`) | scrittura | da fare | fattibile, da implementare |
| 1666 | Pianifica: corsa (`sport.pianifica.corsa`) | scrittura | da fare | fattibile, da implementare |
| 1667 | Registra: corsa (`sport.registra.corsa`) | scrittura | da fare | fattibile, da implementare |
| 1668 | Analizza: corsa (`sport.analizza.corsa`) | lettura | da fare | fattibile, da implementare |
| 1669 | Riassumi: corsa (`sport.riassumi.corsa`) | lettura | da fare | fattibile, da implementare |
| 1670 | Suggerisci idee per: corsa (`sport.idee.corsa`) | scrittura | da fare | fattibile, da implementare |
| 1671 | Pianifica: fotografia (`sport.pianifica.fotografia`) | scrittura | da fare | fattibile, da implementare |
| 1672 | Registra: fotografia (`sport.registra.fotografia`) | scrittura | da fare | fattibile, da implementare |
| 1673 | Analizza: fotografia (`sport.analizza.fotografia`) | lettura | da fare | fattibile, da implementare |
| 1674 | Riassumi: fotografia (`sport.riassumi.fotografia`) | lettura | da fare | fattibile, da implementare |
| 1675 | Suggerisci idee per: fotografia (`sport.idee.fotografia`) | scrittura | da fare | fattibile, da implementare |
| 1676 | Pianifica: disegno (`sport.pianifica.disegno`) | scrittura | da fare | fattibile, da implementare |
| 1677 | Registra: disegno (`sport.registra.disegno`) | scrittura | da fare | fattibile, da implementare |
| 1678 | Analizza: disegno (`sport.analizza.disegno`) | lettura | da fare | fattibile, da implementare |
| 1679 | Riassumi: disegno (`sport.riassumi.disegno`) | lettura | da fare | fattibile, da implementare |
| 1680 | Suggerisci idee per: disegno (`sport.idee.disegno`) | scrittura | da fare | fattibile, da implementare |
| 1681 | Pianifica: musica suonata (`sport.pianifica.musica_suonata`) | scrittura | da fare | fattibile, da implementare |
| 1682 | Registra: musica suonata (`sport.registra.musica_suonata`) | scrittura | da fare | fattibile, da implementare |
| 1683 | Analizza: musica suonata (`sport.analizza.musica_suonata`) | lettura | da fare | fattibile, da implementare |
| 1684 | Riassumi: musica suonata (`sport.riassumi.musica_suonata`) | lettura | da fare | fattibile, da implementare |
| 1685 | Suggerisci idee per: musica suonata (`sport.idee.musica_suonata`) | scrittura | da fare | fattibile, da implementare |
| 1686 | Pianifica: modellismo (`sport.pianifica.modellismo`) | scrittura | da fare | fattibile, da implementare |
| 1687 | Registra: modellismo (`sport.registra.modellismo`) | scrittura | da fare | fattibile, da implementare |
| 1688 | Analizza: modellismo (`sport.analizza.modellismo`) | lettura | da fare | fattibile, da implementare |
| 1689 | Riassumi: modellismo (`sport.riassumi.modellismo`) | lettura | da fare | fattibile, da implementare |
| 1690 | Suggerisci idee per: modellismo (`sport.idee.modellismo`) | scrittura | da fare | fattibile, da implementare |
| 1691 | Pianifica: collezioni (`sport.pianifica.collezioni`) | scrittura | da fare | fattibile, da implementare |
| 1692 | Registra: collezioni (`sport.registra.collezioni`) | scrittura | da fare | fattibile, da implementare |
| 1693 | Analizza: collezioni (`sport.analizza.collezioni`) | lettura | da fare | fattibile, da implementare |
| 1694 | Riassumi: collezioni (`sport.riassumi.collezioni`) | lettura | da fare | fattibile, da implementare |
| 1695 | Suggerisci idee per: collezioni (`sport.idee.collezioni`) | scrittura | da fare | fattibile, da implementare |
| 1696 | Pianifica: scacchi (`sport.pianifica.scacchi`) | scrittura | da fare | fattibile, da implementare |
| 1697 | Registra: scacchi (`sport.registra.scacchi`) | scrittura | da fare | fattibile, da implementare |
| 1698 | Analizza: scacchi (`sport.analizza.scacchi`) | lettura | da fare | fattibile, da implementare |
| 1699 | Riassumi: scacchi (`sport.riassumi.scacchi`) | lettura | da fare | fattibile, da implementare |
| 1700 | Suggerisci idee per: scacchi (`sport.idee.scacchi`) | scrittura | da fare | fattibile, da implementare |

## Strategia di gioco

| # | Skill | Permesso | Stato | Motivo / nota |
|---:|---|---|---|---|
| 1701 | Studia: mappe di Valorant (`strategia_gioco.studia.mappe_valorant`) | lettura | parziale | solo studio, guide e pianificazione; nessuna automazione, cheat o input simulati |
| 1702 | Riassumi: mappe di Valorant (`strategia_gioco.riassumi.mappe_valorant`) | lettura | parziale | solo studio, guide e pianificazione; nessuna automazione, cheat o input simulati |
| 1703 | Analizza: mappe di Valorant (`strategia_gioco.analizza.mappe_valorant`) | lettura | parziale | solo studio, guide e pianificazione; nessuna automazione, cheat o input simulati |
| 1704 | Pianifica: mappe di Valorant (`strategia_gioco.pianifica.mappe_valorant`) | scrittura | parziale | solo studio, guide e pianificazione; nessuna automazione, cheat o input simulati |
| 1705 | Crea una guida su: mappe di Valorant (`strategia_gioco.guida.mappe_valorant`) | scrittura | parziale | solo studio, guide e pianificazione; nessuna automazione, cheat o input simulati |
| 1706 | Studia: rotazioni di Rocket League (`strategia_gioco.studia.rotazioni_rocket_league`) | lettura | parziale | solo studio, guide e pianificazione; nessuna automazione, cheat o input simulati |
| 1707 | Riassumi: rotazioni di Rocket League (`strategia_gioco.riassumi.rotazioni_rocket_league`) | lettura | parziale | solo studio, guide e pianificazione; nessuna automazione, cheat o input simulati |
| 1708 | Analizza: rotazioni di Rocket League (`strategia_gioco.analizza.rotazioni_rocket_league`) | lettura | parziale | solo studio, guide e pianificazione; nessuna automazione, cheat o input simulati |
| 1709 | Pianifica: rotazioni di Rocket League (`strategia_gioco.pianifica.rotazioni_rocket_league`) | scrittura | parziale | solo studio, guide e pianificazione; nessuna automazione, cheat o input simulati |
| 1710 | Crea una guida su: rotazioni di Rocket League (`strategia_gioco.guida.rotazioni_rocket_league`) | scrittura | parziale | solo studio, guide e pianificazione; nessuna automazione, cheat o input simulati |
| 1711 | Studia: build di Warframe (`strategia_gioco.studia.build_warframe`) | lettura | parziale | solo studio, guide e pianificazione; nessuna automazione, cheat o input simulati |
| 1712 | Riassumi: build di Warframe (`strategia_gioco.riassumi.build_warframe`) | lettura | parziale | solo studio, guide e pianificazione; nessuna automazione, cheat o input simulati |
| 1713 | Analizza: build di Warframe (`strategia_gioco.analizza.build_warframe`) | lettura | parziale | solo studio, guide e pianificazione; nessuna automazione, cheat o input simulati |
| 1714 | Pianifica: build di Warframe (`strategia_gioco.pianifica.build_warframe`) | scrittura | parziale | solo studio, guide e pianificazione; nessuna automazione, cheat o input simulati |
| 1715 | Crea una guida su: build di Warframe (`strategia_gioco.guida.build_warframe`) | scrittura | parziale | solo studio, guide e pianificazione; nessuna automazione, cheat o input simulati |
| 1716 | Studia: equipaggiamento di The Division 2 (`strategia_gioco.studia.equipaggiamento_division_2`) | lettura | parziale | solo studio, guide e pianificazione; nessuna automazione, cheat o input simulati |
| 1717 | Riassumi: equipaggiamento di The Division 2 (`strategia_gioco.riassumi.equipaggiamento_division_2`) | lettura | parziale | solo studio, guide e pianificazione; nessuna automazione, cheat o input simulati |
| 1718 | Analizza: equipaggiamento di The Division 2 (`strategia_gioco.analizza.equipaggiamento_division_2`) | lettura | parziale | solo studio, guide e pianificazione; nessuna automazione, cheat o input simulati |
| 1719 | Pianifica: equipaggiamento di The Division 2 (`strategia_gioco.pianifica.equipaggiamento_division_2`) | scrittura | parziale | solo studio, guide e pianificazione; nessuna automazione, cheat o input simulati |
| 1720 | Crea una guida su: equipaggiamento di The Division 2 (`strategia_gioco.guida.equipaggiamento_division_2`) | scrittura | parziale | solo studio, guide e pianificazione; nessuna automazione, cheat o input simulati |
| 1721 | Studia: missioni di Gray Zone (`strategia_gioco.studia.missioni_gray_zone`) | lettura | parziale | solo studio, guide e pianificazione; nessuna automazione, cheat o input simulati |
| 1722 | Riassumi: missioni di Gray Zone (`strategia_gioco.riassumi.missioni_gray_zone`) | lettura | parziale | solo studio, guide e pianificazione; nessuna automazione, cheat o input simulati |
| 1723 | Analizza: missioni di Gray Zone (`strategia_gioco.analizza.missioni_gray_zone`) | lettura | parziale | solo studio, guide e pianificazione; nessuna automazione, cheat o input simulati |
| 1724 | Pianifica: missioni di Gray Zone (`strategia_gioco.pianifica.missioni_gray_zone`) | scrittura | parziale | solo studio, guide e pianificazione; nessuna automazione, cheat o input simulati |
| 1725 | Crea una guida su: missioni di Gray Zone (`strategia_gioco.guida.missioni_gray_zone`) | scrittura | parziale | solo studio, guide e pianificazione; nessuna automazione, cheat o input simulati |
| 1726 | Studia: costruzioni di Minecraft (`strategia_gioco.studia.costruzioni_minecraft`) | lettura | parziale | solo studio, guide e pianificazione; nessuna automazione, cheat o input simulati |
| 1727 | Riassumi: costruzioni di Minecraft (`strategia_gioco.riassumi.costruzioni_minecraft`) | lettura | parziale | solo studio, guide e pianificazione; nessuna automazione, cheat o input simulati |
| 1728 | Analizza: costruzioni di Minecraft (`strategia_gioco.analizza.costruzioni_minecraft`) | lettura | parziale | solo studio, guide e pianificazione; nessuna automazione, cheat o input simulati |
| 1729 | Pianifica: costruzioni di Minecraft (`strategia_gioco.pianifica.costruzioni_minecraft`) | scrittura | parziale | solo studio, guide e pianificazione; nessuna automazione, cheat o input simulati |
| 1730 | Crea una guida su: costruzioni di Minecraft (`strategia_gioco.guida.costruzioni_minecraft`) | scrittura | parziale | solo studio, guide e pianificazione; nessuna automazione, cheat o input simulati |
| 1731 | Studia: strategie di Brawl Stars (`strategia_gioco.studia.strategie_brawl_stars`) | lettura | parziale | solo studio, guide e pianificazione; nessuna automazione, cheat o input simulati |
| 1732 | Riassumi: strategie di Brawl Stars (`strategia_gioco.riassumi.strategie_brawl_stars`) | lettura | parziale | solo studio, guide e pianificazione; nessuna automazione, cheat o input simulati |
| 1733 | Analizza: strategie di Brawl Stars (`strategia_gioco.analizza.strategie_brawl_stars`) | lettura | parziale | solo studio, guide e pianificazione; nessuna automazione, cheat o input simulati |
| 1734 | Pianifica: strategie di Brawl Stars (`strategia_gioco.pianifica.strategie_brawl_stars`) | scrittura | parziale | solo studio, guide e pianificazione; nessuna automazione, cheat o input simulati |
| 1735 | Crea una guida su: strategie di Brawl Stars (`strategia_gioco.guida.strategie_brawl_stars`) | scrittura | parziale | solo studio, guide e pianificazione; nessuna automazione, cheat o input simulati |
| 1736 | Studia: replay (`strategia_gioco.studia.replay`) | lettura | parziale | solo studio, guide e pianificazione; nessuna automazione, cheat o input simulati |
| 1737 | Riassumi: replay (`strategia_gioco.riassumi.replay`) | lettura | parziale | solo studio, guide e pianificazione; nessuna automazione, cheat o input simulati |
| 1738 | Analizza: replay (`strategia_gioco.analizza.replay`) | lettura | parziale | solo studio, guide e pianificazione; nessuna automazione, cheat o input simulati |
| 1739 | Pianifica: replay (`strategia_gioco.pianifica.replay`) | scrittura | parziale | solo studio, guide e pianificazione; nessuna automazione, cheat o input simulati |
| 1740 | Crea una guida su: replay (`strategia_gioco.guida.replay`) | scrittura | parziale | solo studio, guide e pianificazione; nessuna automazione, cheat o input simulati |
| 1741 | Studia: obiettivi classificati (`strategia_gioco.studia.obiettivi_classificati`) | lettura | parziale | solo studio, guide e pianificazione; nessuna automazione, cheat o input simulati |
| 1742 | Riassumi: obiettivi classificati (`strategia_gioco.riassumi.obiettivi_classificati`) | lettura | parziale | solo studio, guide e pianificazione; nessuna automazione, cheat o input simulati |
| 1743 | Analizza: obiettivi classificati (`strategia_gioco.analizza.obiettivi_classificati`) | lettura | parziale | solo studio, guide e pianificazione; nessuna automazione, cheat o input simulati |
| 1744 | Pianifica: obiettivi classificati (`strategia_gioco.pianifica.obiettivi_classificati`) | scrittura | parziale | solo studio, guide e pianificazione; nessuna automazione, cheat o input simulati |
| 1745 | Crea una guida su: obiettivi classificati (`strategia_gioco.guida.obiettivi_classificati`) | scrittura | parziale | solo studio, guide e pianificazione; nessuna automazione, cheat o input simulati |
| 1746 | Studia: allenamenti di mira (`strategia_gioco.studia.allenamenti_mira`) | lettura | parziale | solo studio, guide e pianificazione; nessuna automazione, cheat o input simulati |
| 1747 | Riassumi: allenamenti di mira (`strategia_gioco.riassumi.allenamenti_mira`) | lettura | parziale | solo studio, guide e pianificazione; nessuna automazione, cheat o input simulati |
| 1748 | Analizza: allenamenti di mira (`strategia_gioco.analizza.allenamenti_mira`) | lettura | parziale | solo studio, guide e pianificazione; nessuna automazione, cheat o input simulati |
| 1749 | Pianifica: allenamenti di mira (`strategia_gioco.pianifica.allenamenti_mira`) | scrittura | parziale | solo studio, guide e pianificazione; nessuna automazione, cheat o input simulati |
| 1750 | Crea una guida su: allenamenti di mira (`strategia_gioco.guida.allenamenti_mira`) | scrittura | parziale | solo studio, guide e pianificazione; nessuna automazione, cheat o input simulati |

## Privacy

| # | Skill | Permesso | Stato | Motivo / nota |
|---:|---|---|---|---|
| 1751 | Controlla: permessi delle app (`privacy.controlla.permessi_app`) | lettura | parziale | controlli e guide; le modifiche agli account le fai tu, ULTRON prepara i passi |
| 1752 | Spiega: permessi delle app (`privacy.spiega.permessi_app`) | lettura | parziale | controlli e guide; le modifiche agli account le fai tu, ULTRON prepara i passi |
| 1753 | Riduci i rischi di: permessi delle app (`privacy.riduci_rischi.permessi_app`) | scrittura | parziale | controlli e guide; le modifiche agli account le fai tu, ULTRON prepara i passi |
| 1754 | Crea un promemoria per: permessi delle app (`privacy.promemoria.permessi_app`) | scrittura | parziale | controlli e guide; le modifiche agli account le fai tu, ULTRON prepara i passi |
| 1755 | Prepara una checklist per: permessi delle app (`privacy.checklist.permessi_app`) | scrittura | parziale | controlli e guide; le modifiche agli account le fai tu, ULTRON prepara i passi |
| 1756 | Controlla: accessi agli account (`privacy.controlla.accessi_account`) | lettura | parziale | controlli e guide; le modifiche agli account le fai tu, ULTRON prepara i passi |
| 1757 | Spiega: accessi agli account (`privacy.spiega.accessi_account`) | lettura | parziale | controlli e guide; le modifiche agli account le fai tu, ULTRON prepara i passi |
| 1758 | Riduci i rischi di: accessi agli account (`privacy.riduci_rischi.accessi_account`) | scrittura | parziale | controlli e guide; le modifiche agli account le fai tu, ULTRON prepara i passi |
| 1759 | Crea un promemoria per: accessi agli account (`privacy.promemoria.accessi_account`) | scrittura | parziale | controlli e guide; le modifiche agli account le fai tu, ULTRON prepara i passi |
| 1760 | Prepara una checklist per: accessi agli account (`privacy.checklist.accessi_account`) | scrittura | parziale | controlli e guide; le modifiche agli account le fai tu, ULTRON prepara i passi |
| 1761 | Controlla: verifica in due passaggi (`privacy.controlla.verifica_due_passaggi`) | lettura | parziale | controlli e guide; le modifiche agli account le fai tu, ULTRON prepara i passi |
| 1762 | Spiega: verifica in due passaggi (`privacy.spiega.verifica_due_passaggi`) | lettura | parziale | controlli e guide; le modifiche agli account le fai tu, ULTRON prepara i passi |
| 1763 | Riduci i rischi di: verifica in due passaggi (`privacy.riduci_rischi.verifica_due_passaggi`) | scrittura | parziale | controlli e guide; le modifiche agli account le fai tu, ULTRON prepara i passi |
| 1764 | Crea un promemoria per: verifica in due passaggi (`privacy.promemoria.verifica_due_passaggi`) | scrittura | parziale | controlli e guide; le modifiche agli account le fai tu, ULTRON prepara i passi |
| 1765 | Prepara una checklist per: verifica in due passaggi (`privacy.checklist.verifica_due_passaggi`) | scrittura | parziale | controlli e guide; le modifiche agli account le fai tu, ULTRON prepara i passi |
| 1766 | Controlla: impostazioni social (`privacy.controlla.impostazioni_social`) | lettura | parziale | controlli e guide; le modifiche agli account le fai tu, ULTRON prepara i passi |
| 1767 | Spiega: impostazioni social (`privacy.spiega.impostazioni_social`) | lettura | parziale | controlli e guide; le modifiche agli account le fai tu, ULTRON prepara i passi |
| 1768 | Riduci i rischi di: impostazioni social (`privacy.riduci_rischi.impostazioni_social`) | scrittura | parziale | controlli e guide; le modifiche agli account le fai tu, ULTRON prepara i passi |
| 1769 | Crea un promemoria per: impostazioni social (`privacy.promemoria.impostazioni_social`) | scrittura | parziale | controlli e guide; le modifiche agli account le fai tu, ULTRON prepara i passi |
| 1770 | Prepara una checklist per: impostazioni social (`privacy.checklist.impostazioni_social`) | scrittura | parziale | controlli e guide; le modifiche agli account le fai tu, ULTRON prepara i passi |
| 1771 | Controlla: dati condivisi (`privacy.controlla.dati_condivisi`) | lettura | parziale | controlli e guide; le modifiche agli account le fai tu, ULTRON prepara i passi |
| 1772 | Spiega: dati condivisi (`privacy.spiega.dati_condivisi`) | lettura | parziale | controlli e guide; le modifiche agli account le fai tu, ULTRON prepara i passi |
| 1773 | Riduci i rischi di: dati condivisi (`privacy.riduci_rischi.dati_condivisi`) | scrittura | parziale | controlli e guide; le modifiche agli account le fai tu, ULTRON prepara i passi |
| 1774 | Crea un promemoria per: dati condivisi (`privacy.promemoria.dati_condivisi`) | scrittura | parziale | controlli e guide; le modifiche agli account le fai tu, ULTRON prepara i passi |
| 1775 | Prepara una checklist per: dati condivisi (`privacy.checklist.dati_condivisi`) | scrittura | parziale | controlli e guide; le modifiche agli account le fai tu, ULTRON prepara i passi |
| 1776 | Controlla: email sospette (`privacy.controlla.email_sospette`) | lettura | parziale | controlli e guide; le modifiche agli account le fai tu, ULTRON prepara i passi |
| 1777 | Spiega: email sospette (`privacy.spiega.email_sospette`) | lettura | parziale | controlli e guide; le modifiche agli account le fai tu, ULTRON prepara i passi |
| 1778 | Riduci i rischi di: email sospette (`privacy.riduci_rischi.email_sospette`) | scrittura | parziale | controlli e guide; le modifiche agli account le fai tu, ULTRON prepara i passi |
| 1779 | Crea un promemoria per: email sospette (`privacy.promemoria.email_sospette`) | scrittura | parziale | controlli e guide; le modifiche agli account le fai tu, ULTRON prepara i passi |
| 1780 | Prepara una checklist per: email sospette (`privacy.checklist.email_sospette`) | scrittura | parziale | controlli e guide; le modifiche agli account le fai tu, ULTRON prepara i passi |
| 1781 | Controlla: link sospetti (`privacy.controlla.link_sospetti`) | lettura | parziale | controlli e guide; le modifiche agli account le fai tu, ULTRON prepara i passi |
| 1782 | Spiega: link sospetti (`privacy.spiega.link_sospetti`) | lettura | parziale | controlli e guide; le modifiche agli account le fai tu, ULTRON prepara i passi |
| 1783 | Riduci i rischi di: link sospetti (`privacy.riduci_rischi.link_sospetti`) | scrittura | parziale | controlli e guide; le modifiche agli account le fai tu, ULTRON prepara i passi |
| 1784 | Crea un promemoria per: link sospetti (`privacy.promemoria.link_sospetti`) | scrittura | parziale | controlli e guide; le modifiche agli account le fai tu, ULTRON prepara i passi |
| 1785 | Prepara una checklist per: link sospetti (`privacy.checklist.link_sospetti`) | scrittura | parziale | controlli e guide; le modifiche agli account le fai tu, ULTRON prepara i passi |
| 1786 | Controlla: dispositivi collegati (`privacy.controlla.dispositivi_collegati`) | lettura | parziale | controlli e guide; le modifiche agli account le fai tu, ULTRON prepara i passi |
| 1787 | Spiega: dispositivi collegati (`privacy.spiega.dispositivi_collegati`) | lettura | parziale | controlli e guide; le modifiche agli account le fai tu, ULTRON prepara i passi |
| 1788 | Riduci i rischi di: dispositivi collegati (`privacy.riduci_rischi.dispositivi_collegati`) | scrittura | parziale | controlli e guide; le modifiche agli account le fai tu, ULTRON prepara i passi |
| 1789 | Crea un promemoria per: dispositivi collegati (`privacy.promemoria.dispositivi_collegati`) | scrittura | parziale | controlli e guide; le modifiche agli account le fai tu, ULTRON prepara i passi |
| 1790 | Prepara una checklist per: dispositivi collegati (`privacy.checklist.dispositivi_collegati`) | scrittura | parziale | controlli e guide; le modifiche agli account le fai tu, ULTRON prepara i passi |
| 1791 | Controlla: cookie (`privacy.controlla.cookie`) | lettura | parziale | controlli e guide; le modifiche agli account le fai tu, ULTRON prepara i passi |
| 1792 | Spiega: cookie (`privacy.spiega.cookie`) | lettura | parziale | controlli e guide; le modifiche agli account le fai tu, ULTRON prepara i passi |
| 1793 | Riduci i rischi di: cookie (`privacy.riduci_rischi.cookie`) | scrittura | parziale | controlli e guide; le modifiche agli account le fai tu, ULTRON prepara i passi |
| 1794 | Crea un promemoria per: cookie (`privacy.promemoria.cookie`) | scrittura | parziale | controlli e guide; le modifiche agli account le fai tu, ULTRON prepara i passi |
| 1795 | Prepara una checklist per: cookie (`privacy.checklist.cookie`) | scrittura | parziale | controlli e guide; le modifiche agli account le fai tu, ULTRON prepara i passi |
| 1796 | Controlla: vecchi account (`privacy.controlla.vecchi_account`) | lettura | parziale | controlli e guide; le modifiche agli account le fai tu, ULTRON prepara i passi |
| 1797 | Spiega: vecchi account (`privacy.spiega.vecchi_account`) | lettura | parziale | controlli e guide; le modifiche agli account le fai tu, ULTRON prepara i passi |
| 1798 | Riduci i rischi di: vecchi account (`privacy.riduci_rischi.vecchi_account`) | scrittura | parziale | controlli e guide; le modifiche agli account le fai tu, ULTRON prepara i passi |
| 1799 | Crea un promemoria per: vecchi account (`privacy.promemoria.vecchi_account`) | scrittura | parziale | controlli e guide; le modifiche agli account le fai tu, ULTRON prepara i passi |
| 1800 | Prepara una checklist per: vecchi account (`privacy.checklist.vecchi_account`) | scrittura | parziale | controlli e guide; le modifiche agli account le fai tu, ULTRON prepara i passi |

## Smart home

| # | Skill | Permesso | Stato | Motivo / nota |
|---:|---|---|---|---|
| 1801 | Mostra: luci (`smart_home.mostra.luci`) | lettura | parziale | serve un hub smart home compatibile configurato; accensione e spegnimento sempre con conferma |
| 1802 | Accendi su richiesta: luci (`smart_home.accendi.luci`) | azione | parziale | serve un hub smart home compatibile configurato; accensione e spegnimento sempre con conferma |
| 1803 | Spegni su richiesta: luci (`smart_home.spegni.luci`) | azione | parziale | serve un hub smart home compatibile configurato; accensione e spegnimento sempre con conferma |
| 1804 | Programma: luci (`smart_home.programma.luci`) | scrittura | parziale | serve un hub smart home compatibile configurato; accensione e spegnimento sempre con conferma |
| 1805 | Controlla lo stato di: luci (`smart_home.stato.luci`) | lettura | parziale | serve un hub smart home compatibile configurato; accensione e spegnimento sempre con conferma |
| 1806 | Mostra: prese (`smart_home.mostra.prese`) | lettura | parziale | serve un hub smart home compatibile configurato; accensione e spegnimento sempre con conferma |
| 1807 | Accendi su richiesta: prese (`smart_home.accendi.prese`) | azione | parziale | serve un hub smart home compatibile configurato; accensione e spegnimento sempre con conferma |
| 1808 | Spegni su richiesta: prese (`smart_home.spegni.prese`) | azione | parziale | serve un hub smart home compatibile configurato; accensione e spegnimento sempre con conferma |
| 1809 | Programma: prese (`smart_home.programma.prese`) | scrittura | parziale | serve un hub smart home compatibile configurato; accensione e spegnimento sempre con conferma |
| 1810 | Controlla lo stato di: prese (`smart_home.stato.prese`) | lettura | parziale | serve un hub smart home compatibile configurato; accensione e spegnimento sempre con conferma |
| 1811 | Mostra: ventilatore (`smart_home.mostra.ventilatore`) | lettura | parziale | serve un hub smart home compatibile configurato; accensione e spegnimento sempre con conferma |
| 1812 | Accendi su richiesta: ventilatore (`smart_home.accendi.ventilatore`) | azione | parziale | serve un hub smart home compatibile configurato; accensione e spegnimento sempre con conferma |
| 1813 | Spegni su richiesta: ventilatore (`smart_home.spegni.ventilatore`) | azione | parziale | serve un hub smart home compatibile configurato; accensione e spegnimento sempre con conferma |
| 1814 | Programma: ventilatore (`smart_home.programma.ventilatore`) | scrittura | parziale | serve un hub smart home compatibile configurato; accensione e spegnimento sempre con conferma |
| 1815 | Controlla lo stato di: ventilatore (`smart_home.stato.ventilatore`) | lettura | parziale | serve un hub smart home compatibile configurato; accensione e spegnimento sempre con conferma |
| 1816 | Mostra: TV (`smart_home.mostra.tv`) | lettura | parziale | serve un hub smart home compatibile configurato; accensione e spegnimento sempre con conferma |
| 1817 | Accendi su richiesta: TV (`smart_home.accendi.tv`) | azione | parziale | serve un hub smart home compatibile configurato; accensione e spegnimento sempre con conferma |
| 1818 | Spegni su richiesta: TV (`smart_home.spegni.tv`) | azione | parziale | serve un hub smart home compatibile configurato; accensione e spegnimento sempre con conferma |
| 1819 | Programma: TV (`smart_home.programma.tv`) | scrittura | parziale | serve un hub smart home compatibile configurato; accensione e spegnimento sempre con conferma |
| 1820 | Controlla lo stato di: TV (`smart_home.stato.tv`) | lettura | parziale | serve un hub smart home compatibile configurato; accensione e spegnimento sempre con conferma |
| 1821 | Mostra: altoparlanti (`smart_home.mostra.altoparlanti`) | lettura | parziale | serve un hub smart home compatibile configurato; accensione e spegnimento sempre con conferma |
| 1822 | Accendi su richiesta: altoparlanti (`smart_home.accendi.altoparlanti`) | azione | parziale | serve un hub smart home compatibile configurato; accensione e spegnimento sempre con conferma |
| 1823 | Spegni su richiesta: altoparlanti (`smart_home.spegni.altoparlanti`) | azione | parziale | serve un hub smart home compatibile configurato; accensione e spegnimento sempre con conferma |
| 1824 | Programma: altoparlanti (`smart_home.programma.altoparlanti`) | scrittura | parziale | serve un hub smart home compatibile configurato; accensione e spegnimento sempre con conferma |
| 1825 | Controlla lo stato di: altoparlanti (`smart_home.stato.altoparlanti`) | lettura | parziale | serve un hub smart home compatibile configurato; accensione e spegnimento sempre con conferma |
| 1826 | Mostra: striscia LED (`smart_home.mostra.striscia_led`) | lettura | parziale | serve un hub smart home compatibile configurato; accensione e spegnimento sempre con conferma |
| 1827 | Accendi su richiesta: striscia LED (`smart_home.accendi.striscia_led`) | azione | parziale | serve un hub smart home compatibile configurato; accensione e spegnimento sempre con conferma |
| 1828 | Spegni su richiesta: striscia LED (`smart_home.spegni.striscia_led`) | azione | parziale | serve un hub smart home compatibile configurato; accensione e spegnimento sempre con conferma |
| 1829 | Programma: striscia LED (`smart_home.programma.striscia_led`) | scrittura | parziale | serve un hub smart home compatibile configurato; accensione e spegnimento sempre con conferma |
| 1830 | Controlla lo stato di: striscia LED (`smart_home.stato.striscia_led`) | lettura | parziale | serve un hub smart home compatibile configurato; accensione e spegnimento sempre con conferma |
| 1831 | Mostra: stampante (`smart_home.mostra.stampante`) | lettura | parziale | serve un hub smart home compatibile configurato; accensione e spegnimento sempre con conferma |
| 1832 | Accendi su richiesta: stampante (`smart_home.accendi.stampante`) | azione | parziale | serve un hub smart home compatibile configurato; accensione e spegnimento sempre con conferma |
| 1833 | Spegni su richiesta: stampante (`smart_home.spegni.stampante`) | azione | parziale | serve un hub smart home compatibile configurato; accensione e spegnimento sempre con conferma |
| 1834 | Programma: stampante (`smart_home.programma.stampante`) | scrittura | parziale | serve un hub smart home compatibile configurato; accensione e spegnimento sempre con conferma |
| 1835 | Controlla lo stato di: stampante (`smart_home.stato.stampante`) | lettura | parziale | serve un hub smart home compatibile configurato; accensione e spegnimento sempre con conferma |
| 1836 | Mostra: aspirapolvere (`smart_home.mostra.aspirapolvere`) | lettura | parziale | serve un hub smart home compatibile configurato; accensione e spegnimento sempre con conferma |
| 1837 | Accendi su richiesta: aspirapolvere (`smart_home.accendi.aspirapolvere`) | azione | parziale | serve un hub smart home compatibile configurato; accensione e spegnimento sempre con conferma |
| 1838 | Spegni su richiesta: aspirapolvere (`smart_home.spegni.aspirapolvere`) | azione | parziale | serve un hub smart home compatibile configurato; accensione e spegnimento sempre con conferma |
| 1839 | Programma: aspirapolvere (`smart_home.programma.aspirapolvere`) | scrittura | parziale | serve un hub smart home compatibile configurato; accensione e spegnimento sempre con conferma |
| 1840 | Controlla lo stato di: aspirapolvere (`smart_home.stato.aspirapolvere`) | lettura | parziale | serve un hub smart home compatibile configurato; accensione e spegnimento sempre con conferma |
| 1841 | Mostra: sensori (`smart_home.mostra.sensori`) | lettura | parziale | serve un hub smart home compatibile configurato; accensione e spegnimento sempre con conferma |
| 1842 | Accendi su richiesta: sensori (`smart_home.accendi.sensori`) | azione | parziale | serve un hub smart home compatibile configurato; accensione e spegnimento sempre con conferma |
| 1843 | Spegni su richiesta: sensori (`smart_home.spegni.sensori`) | azione | parziale | serve un hub smart home compatibile configurato; accensione e spegnimento sempre con conferma |
| 1844 | Programma: sensori (`smart_home.programma.sensori`) | scrittura | parziale | serve un hub smart home compatibile configurato; accensione e spegnimento sempre con conferma |
| 1845 | Controlla lo stato di: sensori (`smart_home.stato.sensori`) | lettura | parziale | serve un hub smart home compatibile configurato; accensione e spegnimento sempre con conferma |
| 1846 | Mostra: scene della stanza (`smart_home.mostra.scene_stanza`) | lettura | parziale | serve un hub smart home compatibile configurato; accensione e spegnimento sempre con conferma |
| 1847 | Accendi su richiesta: scene della stanza (`smart_home.accendi.scene_stanza`) | azione | parziale | serve un hub smart home compatibile configurato; accensione e spegnimento sempre con conferma |
| 1848 | Spegni su richiesta: scene della stanza (`smart_home.spegni.scene_stanza`) | azione | parziale | serve un hub smart home compatibile configurato; accensione e spegnimento sempre con conferma |
| 1849 | Programma: scene della stanza (`smart_home.programma.scene_stanza`) | scrittura | parziale | serve un hub smart home compatibile configurato; accensione e spegnimento sempre con conferma |
| 1850 | Controlla lo stato di: scene della stanza (`smart_home.stato.scene_stanza`) | lettura | parziale | serve un hub smart home compatibile configurato; accensione e spegnimento sempre con conferma |

## Dati e grafici

| # | Skill | Permesso | Stato | Motivo / nota |
|---:|---|---|---|---|
| 1851 | Importa: file CSV (`dati.importa.file_csv`) | scrittura | da fare | fattibile, da implementare |
| 1852 | Pulisci: file CSV (`dati.pulisci.file_csv`) | scrittura | da fare | fattibile, da implementare |
| 1853 | Analizza: file CSV (`dati.analizza.file_csv`) | lettura | da fare | fattibile, da implementare |
| 1854 | Visualizza: file CSV (`dati.visualizza.file_csv`) | lettura | da fare | fattibile, da implementare |
| 1855 | Esporta: file CSV (`dati.esporta.file_csv`) | lettura | da fare | fattibile, da implementare |
| 1856 | Importa: statistiche dei social (`dati.importa.statistiche_social`) | scrittura | da fare | fattibile, da implementare |
| 1857 | Pulisci: statistiche dei social (`dati.pulisci.statistiche_social`) | scrittura | da fare | fattibile, da implementare |
| 1858 | Analizza: statistiche dei social (`dati.analizza.statistiche_social`) | lettura | da fare | fattibile, da implementare |
| 1859 | Visualizza: statistiche dei social (`dati.visualizza.statistiche_social`) | lettura | da fare | fattibile, da implementare |
| 1860 | Esporta: statistiche dei social (`dati.esporta.statistiche_social`) | lettura | da fare | fattibile, da implementare |
| 1861 | Importa: dati di spesa (`dati.importa.dati_spesa`) | scrittura | da fare | fattibile, da implementare |
| 1862 | Pulisci: dati di spesa (`dati.pulisci.dati_spesa`) | scrittura | da fare | fattibile, da implementare |
| 1863 | Analizza: dati di spesa (`dati.analizza.dati_spesa`) | lettura | da fare | fattibile, da implementare |
| 1864 | Visualizza: dati di spesa (`dati.visualizza.dati_spesa`) | lettura | da fare | fattibile, da implementare |
| 1865 | Esporta: dati di spesa (`dati.esporta.dati_spesa`) | lettura | da fare | fattibile, da implementare |
| 1866 | Importa: tempi di studio (`dati.importa.tempi_studio`) | scrittura | da fare | fattibile, da implementare |
| 1867 | Pulisci: tempi di studio (`dati.pulisci.tempi_studio`) | scrittura | da fare | fattibile, da implementare |
| 1868 | Analizza: tempi di studio (`dati.analizza.tempi_studio`) | lettura | da fare | fattibile, da implementare |
| 1869 | Visualizza: tempi di studio (`dati.visualizza.tempi_studio`) | lettura | da fare | fattibile, da implementare |
| 1870 | Esporta: tempi di studio (`dati.esporta.tempi_studio`) | lettura | da fare | fattibile, da implementare |
| 1871 | Importa: punteggi di gioco (`dati.importa.punteggi_gioco`) | scrittura | da fare | fattibile, da implementare |
| 1872 | Pulisci: punteggi di gioco (`dati.pulisci.punteggi_gioco`) | scrittura | da fare | fattibile, da implementare |
| 1873 | Analizza: punteggi di gioco (`dati.analizza.punteggi_gioco`) | lettura | da fare | fattibile, da implementare |
| 1874 | Visualizza: punteggi di gioco (`dati.visualizza.punteggi_gioco`) | lettura | da fare | fattibile, da implementare |
| 1875 | Esporta: punteggi di gioco (`dati.esporta.punteggi_gioco`) | lettura | da fare | fattibile, da implementare |
| 1876 | Importa: prestazioni del PC (`dati.importa.prestazioni_pc`) | scrittura | da fare | fattibile, da implementare |
| 1877 | Pulisci: prestazioni del PC (`dati.pulisci.prestazioni_pc`) | scrittura | da fare | fattibile, da implementare |
| 1878 | Analizza: prestazioni del PC (`dati.analizza.prestazioni_pc`) | lettura | da fare | fattibile, da implementare |
| 1879 | Visualizza: prestazioni del PC (`dati.visualizza.prestazioni_pc`) | lettura | da fare | fattibile, da implementare |
| 1880 | Esporta: prestazioni del PC (`dati.esporta.prestazioni_pc`) | lettura | da fare | fattibile, da implementare |
| 1881 | Importa: sondaggi (`dati.importa.sondaggi`) | scrittura | da fare | fattibile, da implementare |
| 1882 | Pulisci: sondaggi (`dati.pulisci.sondaggi`) | scrittura | da fare | fattibile, da implementare |
| 1883 | Analizza: sondaggi (`dati.analizza.sondaggi`) | lettura | da fare | fattibile, da implementare |
| 1884 | Visualizza: sondaggi (`dati.visualizza.sondaggi`) | lettura | da fare | fattibile, da implementare |
| 1885 | Esporta: sondaggi (`dati.esporta.sondaggi`) | lettura | da fare | fattibile, da implementare |
| 1886 | Importa: inventari (`dati.importa.inventari`) | scrittura | da fare | fattibile, da implementare |
| 1887 | Pulisci: inventari (`dati.pulisci.inventari`) | scrittura | da fare | fattibile, da implementare |
| 1888 | Analizza: inventari (`dati.analizza.inventari`) | lettura | da fare | fattibile, da implementare |
| 1889 | Visualizza: inventari (`dati.visualizza.inventari`) | lettura | da fare | fattibile, da implementare |
| 1890 | Esporta: inventari (`dati.esporta.inventari`) | lettura | da fare | fattibile, da implementare |
| 1891 | Importa: registri di Ultron (`dati.importa.registri_ultron`) | scrittura | da fare | fattibile, da implementare |
| 1892 | Pulisci: registri di Ultron (`dati.pulisci.registri_ultron`) | scrittura | da fare | fattibile, da implementare |
| 1893 | Analizza: registri di Ultron (`dati.analizza.registri_ultron`) | lettura | da fare | fattibile, da implementare |
| 1894 | Visualizza: registri di Ultron (`dati.visualizza.registri_ultron`) | lettura | da fare | fattibile, da implementare |
| 1895 | Esporta: registri di Ultron (`dati.esporta.registri_ultron`) | lettura | da fare | fattibile, da implementare |
| 1896 | Importa: obiettivi (`dati.importa.obiettivi`) | scrittura | da fare | fattibile, da implementare |
| 1897 | Pulisci: obiettivi (`dati.pulisci.obiettivi`) | scrittura | da fare | fattibile, da implementare |
| 1898 | Analizza: obiettivi (`dati.analizza.obiettivi`) | lettura | da fare | fattibile, da implementare |
| 1899 | Visualizza: obiettivi (`dati.visualizza.obiettivi`) | lettura | da fare | fattibile, da implementare |
| 1900 | Esporta: obiettivi (`dati.esporta.obiettivi`) | lettura | da fare | fattibile, da implementare |

## Eventi e community

| # | Skill | Permesso | Stato | Motivo / nota |
|---:|---|---|---|---|
| 1901 | Organizza: tornei (`eventi.organizza.tornei`) | scrittura | parziale | organizzazione e bozze; annunci e inviti solo con API ufficiali e conferma |
| 1902 | Annuncia in bozza: tornei (`eventi.annuncia.tornei`) | scrittura | parziale | organizzazione e bozze; annunci e inviti solo con API ufficiali e conferma |
| 1903 | Ricorda: tornei (`eventi.ricorda.tornei`) | scrittura | parziale | organizzazione e bozze; annunci e inviti solo con API ufficiali e conferma |
| 1904 | Riassumi: tornei (`eventi.riassumi.tornei`) | lettura | parziale | organizzazione e bozze; annunci e inviti solo con API ufficiali e conferma |
| 1905 | Raccogli feedback su: tornei (`eventi.feedback.tornei`) | lettura | parziale | organizzazione e bozze; annunci e inviti solo con API ufficiali e conferma |
| 1906 | Organizza: serate di gioco (`eventi.organizza.serate_gioco`) | scrittura | parziale | organizzazione e bozze; annunci e inviti solo con API ufficiali e conferma |
| 1907 | Annuncia in bozza: serate di gioco (`eventi.annuncia.serate_gioco`) | scrittura | parziale | organizzazione e bozze; annunci e inviti solo con API ufficiali e conferma |
| 1908 | Ricorda: serate di gioco (`eventi.ricorda.serate_gioco`) | scrittura | parziale | organizzazione e bozze; annunci e inviti solo con API ufficiali e conferma |
| 1909 | Riassumi: serate di gioco (`eventi.riassumi.serate_gioco`) | lettura | parziale | organizzazione e bozze; annunci e inviti solo con API ufficiali e conferma |
| 1910 | Raccogli feedback su: serate di gioco (`eventi.feedback.serate_gioco`) | lettura | parziale | organizzazione e bozze; annunci e inviti solo con API ufficiali e conferma |
| 1911 | Organizza: live della community (`eventi.organizza.live_community`) | scrittura | parziale | organizzazione e bozze; annunci e inviti solo con API ufficiali e conferma |
| 1912 | Annuncia in bozza: live della community (`eventi.annuncia.live_community`) | scrittura | parziale | organizzazione e bozze; annunci e inviti solo con API ufficiali e conferma |
| 1913 | Ricorda: live della community (`eventi.ricorda.live_community`) | scrittura | parziale | organizzazione e bozze; annunci e inviti solo con API ufficiali e conferma |
| 1914 | Riassumi: live della community (`eventi.riassumi.live_community`) | lettura | parziale | organizzazione e bozze; annunci e inviti solo con API ufficiali e conferma |
| 1915 | Raccogli feedback su: live della community (`eventi.feedback.live_community`) | lettura | parziale | organizzazione e bozze; annunci e inviti solo con API ufficiali e conferma |
| 1916 | Organizza: feste (`eventi.organizza.feste`) | scrittura | parziale | organizzazione e bozze; annunci e inviti solo con API ufficiali e conferma |
| 1917 | Annuncia in bozza: feste (`eventi.annuncia.feste`) | scrittura | parziale | organizzazione e bozze; annunci e inviti solo con API ufficiali e conferma |
| 1918 | Ricorda: feste (`eventi.ricorda.feste`) | scrittura | parziale | organizzazione e bozze; annunci e inviti solo con API ufficiali e conferma |
| 1919 | Riassumi: feste (`eventi.riassumi.feste`) | lettura | parziale | organizzazione e bozze; annunci e inviti solo con API ufficiali e conferma |
| 1920 | Raccogli feedback su: feste (`eventi.feedback.feste`) | lettura | parziale | organizzazione e bozze; annunci e inviti solo con API ufficiali e conferma |
| 1921 | Organizza: gruppi di studio (`eventi.organizza.gruppi_studio`) | scrittura | parziale | organizzazione e bozze; annunci e inviti solo con API ufficiali e conferma |
| 1922 | Annuncia in bozza: gruppi di studio (`eventi.annuncia.gruppi_studio`) | scrittura | parziale | organizzazione e bozze; annunci e inviti solo con API ufficiali e conferma |
| 1923 | Ricorda: gruppi di studio (`eventi.ricorda.gruppi_studio`) | scrittura | parziale | organizzazione e bozze; annunci e inviti solo con API ufficiali e conferma |
| 1924 | Riassumi: gruppi di studio (`eventi.riassumi.gruppi_studio`) | lettura | parziale | organizzazione e bozze; annunci e inviti solo con API ufficiali e conferma |
| 1925 | Raccogli feedback su: gruppi di studio (`eventi.feedback.gruppi_studio`) | lettura | parziale | organizzazione e bozze; annunci e inviti solo con API ufficiali e conferma |
| 1926 | Organizza: incontri (`eventi.organizza.incontri`) | scrittura | parziale | organizzazione e bozze; annunci e inviti solo con API ufficiali e conferma |
| 1927 | Annuncia in bozza: incontri (`eventi.annuncia.incontri`) | scrittura | parziale | organizzazione e bozze; annunci e inviti solo con API ufficiali e conferma |
| 1928 | Ricorda: incontri (`eventi.ricorda.incontri`) | scrittura | parziale | organizzazione e bozze; annunci e inviti solo con API ufficiali e conferma |
| 1929 | Riassumi: incontri (`eventi.riassumi.incontri`) | lettura | parziale | organizzazione e bozze; annunci e inviti solo con API ufficiali e conferma |
| 1930 | Raccogli feedback su: incontri (`eventi.feedback.incontri`) | lettura | parziale | organizzazione e bozze; annunci e inviti solo con API ufficiali e conferma |
| 1931 | Organizza: concorsi (`eventi.organizza.concorsi`) | scrittura | parziale | organizzazione e bozze; annunci e inviti solo con API ufficiali e conferma |
| 1932 | Annuncia in bozza: concorsi (`eventi.annuncia.concorsi`) | scrittura | parziale | organizzazione e bozze; annunci e inviti solo con API ufficiali e conferma |
| 1933 | Ricorda: concorsi (`eventi.ricorda.concorsi`) | scrittura | parziale | organizzazione e bozze; annunci e inviti solo con API ufficiali e conferma |
| 1934 | Riassumi: concorsi (`eventi.riassumi.concorsi`) | lettura | parziale | organizzazione e bozze; annunci e inviti solo con API ufficiali e conferma |
| 1935 | Raccogli feedback su: concorsi (`eventi.feedback.concorsi`) | lettura | parziale | organizzazione e bozze; annunci e inviti solo con API ufficiali e conferma |
| 1936 | Organizza: votazioni (`eventi.organizza.votazioni`) | scrittura | parziale | organizzazione e bozze; annunci e inviti solo con API ufficiali e conferma |
| 1937 | Annuncia in bozza: votazioni (`eventi.annuncia.votazioni`) | scrittura | parziale | organizzazione e bozze; annunci e inviti solo con API ufficiali e conferma |
| 1938 | Ricorda: votazioni (`eventi.ricorda.votazioni`) | scrittura | parziale | organizzazione e bozze; annunci e inviti solo con API ufficiali e conferma |
| 1939 | Riassumi: votazioni (`eventi.riassumi.votazioni`) | lettura | parziale | organizzazione e bozze; annunci e inviti solo con API ufficiali e conferma |
| 1940 | Raccogli feedback su: votazioni (`eventi.feedback.votazioni`) | lettura | parziale | organizzazione e bozze; annunci e inviti solo con API ufficiali e conferma |
| 1941 | Organizza: sfide (`eventi.organizza.sfide`) | scrittura | parziale | organizzazione e bozze; annunci e inviti solo con API ufficiali e conferma |
| 1942 | Annuncia in bozza: sfide (`eventi.annuncia.sfide`) | scrittura | parziale | organizzazione e bozze; annunci e inviti solo con API ufficiali e conferma |
| 1943 | Ricorda: sfide (`eventi.ricorda.sfide`) | scrittura | parziale | organizzazione e bozze; annunci e inviti solo con API ufficiali e conferma |
| 1944 | Riassumi: sfide (`eventi.riassumi.sfide`) | lettura | parziale | organizzazione e bozze; annunci e inviti solo con API ufficiali e conferma |
| 1945 | Raccogli feedback su: sfide (`eventi.feedback.sfide`) | lettura | parziale | organizzazione e bozze; annunci e inviti solo con API ufficiali e conferma |
| 1946 | Organizza: riunioni (`eventi.organizza.riunioni`) | scrittura | parziale | organizzazione e bozze; annunci e inviti solo con API ufficiali e conferma |
| 1947 | Annuncia in bozza: riunioni (`eventi.annuncia.riunioni`) | scrittura | parziale | organizzazione e bozze; annunci e inviti solo con API ufficiali e conferma |
| 1948 | Ricorda: riunioni (`eventi.ricorda.riunioni`) | scrittura | parziale | organizzazione e bozze; annunci e inviti solo con API ufficiali e conferma |
| 1949 | Riassumi: riunioni (`eventi.riassumi.riunioni`) | lettura | parziale | organizzazione e bozze; annunci e inviti solo con API ufficiali e conferma |
| 1950 | Raccogli feedback su: riunioni (`eventi.feedback.riunioni`) | lettura | parziale | organizzazione e bozze; annunci e inviti solo con API ufficiali e conferma |

## Lancio di idee

| # | Skill | Permesso | Stato | Motivo / nota |
|---:|---|---|---|---|
| 1951 | Valuta: nuovi canali (`lancio.valuta.nuovi_canali`) | lettura | parziale | analisi e piani; test e pubblicazione solo in sandbox o con API ufficiali e conferma |
| 1952 | Ricerca: nuovi canali (`lancio.ricerca.nuovi_canali`) | esterna | parziale | analisi e piani; test e pubblicazione solo in sandbox o con API ufficiali e conferma |
| 1953 | Pianifica: nuovi canali (`lancio.pianifica.nuovi_canali`) | scrittura | parziale | analisi e piani; test e pubblicazione solo in sandbox o con API ufficiali e conferma |
| 1954 | Testa: nuovi canali (`lancio.testa.nuovi_canali`) | azione | parziale | analisi e piani; test e pubblicazione solo in sandbox o con API ufficiali e conferma |
| 1955 | Documenta: nuovi canali (`lancio.documenta.nuovi_canali`) | scrittura | parziale | analisi e piani; test e pubblicazione solo in sandbox o con API ufficiali e conferma |
| 1956 | Valuta: app (`lancio.valuta.app`) | lettura | parziale | analisi e piani; test e pubblicazione solo in sandbox o con API ufficiali e conferma |
| 1957 | Ricerca: app (`lancio.ricerca.app`) | esterna | parziale | analisi e piani; test e pubblicazione solo in sandbox o con API ufficiali e conferma |
| 1958 | Pianifica: app (`lancio.pianifica.app`) | scrittura | parziale | analisi e piani; test e pubblicazione solo in sandbox o con API ufficiali e conferma |
| 1959 | Testa: app (`lancio.testa.app`) | azione | parziale | analisi e piani; test e pubblicazione solo in sandbox o con API ufficiali e conferma |
| 1960 | Documenta: app (`lancio.documenta.app`) | scrittura | parziale | analisi e piani; test e pubblicazione solo in sandbox o con API ufficiali e conferma |
| 1961 | Valuta: giochi (`lancio.valuta.giochi`) | lettura | parziale | analisi e piani; test e pubblicazione solo in sandbox o con API ufficiali e conferma |
| 1962 | Ricerca: giochi (`lancio.ricerca.giochi`) | esterna | parziale | analisi e piani; test e pubblicazione solo in sandbox o con API ufficiali e conferma |
| 1963 | Pianifica: giochi (`lancio.pianifica.giochi`) | scrittura | parziale | analisi e piani; test e pubblicazione solo in sandbox o con API ufficiali e conferma |
| 1964 | Testa: giochi (`lancio.testa.giochi`) | azione | parziale | analisi e piani; test e pubblicazione solo in sandbox o con API ufficiali e conferma |
| 1965 | Documenta: giochi (`lancio.documenta.giochi`) | scrittura | parziale | analisi e piani; test e pubblicazione solo in sandbox o con API ufficiali e conferma |
| 1966 | Valuta: siti web (`lancio.valuta.siti_web`) | lettura | parziale | analisi e piani; test e pubblicazione solo in sandbox o con API ufficiali e conferma |
| 1967 | Ricerca: siti web (`lancio.ricerca.siti_web`) | esterna | parziale | analisi e piani; test e pubblicazione solo in sandbox o con API ufficiali e conferma |
| 1968 | Pianifica: siti web (`lancio.pianifica.siti_web`) | scrittura | parziale | analisi e piani; test e pubblicazione solo in sandbox o con API ufficiali e conferma |
| 1969 | Testa: siti web (`lancio.testa.siti_web`) | azione | parziale | analisi e piani; test e pubblicazione solo in sandbox o con API ufficiali e conferma |
| 1970 | Documenta: siti web (`lancio.documenta.siti_web`) | scrittura | parziale | analisi e piani; test e pubblicazione solo in sandbox o con API ufficiali e conferma |
| 1971 | Valuta: prodotti digitali (`lancio.valuta.prodotti_digitali`) | lettura | parziale | analisi e piani; test e pubblicazione solo in sandbox o con API ufficiali e conferma |
| 1972 | Ricerca: prodotti digitali (`lancio.ricerca.prodotti_digitali`) | esterna | parziale | analisi e piani; test e pubblicazione solo in sandbox o con API ufficiali e conferma |
| 1973 | Pianifica: prodotti digitali (`lancio.pianifica.prodotti_digitali`) | scrittura | parziale | analisi e piani; test e pubblicazione solo in sandbox o con API ufficiali e conferma |
| 1974 | Testa: prodotti digitali (`lancio.testa.prodotti_digitali`) | azione | parziale | analisi e piani; test e pubblicazione solo in sandbox o con API ufficiali e conferma |
| 1975 | Documenta: prodotti digitali (`lancio.documenta.prodotti_digitali`) | scrittura | parziale | analisi e piani; test e pubblicazione solo in sandbox o con API ufficiali e conferma |
| 1976 | Valuta: merchandising (`lancio.valuta.merchandising`) | lettura | parziale | analisi e piani; test e pubblicazione solo in sandbox o con API ufficiali e conferma |
| 1977 | Ricerca: merchandising (`lancio.ricerca.merchandising`) | esterna | parziale | analisi e piani; test e pubblicazione solo in sandbox o con API ufficiali e conferma |
| 1978 | Pianifica: merchandising (`lancio.pianifica.merchandising`) | scrittura | parziale | analisi e piani; test e pubblicazione solo in sandbox o con API ufficiali e conferma |
| 1979 | Testa: merchandising (`lancio.testa.merchandising`) | azione | parziale | analisi e piani; test e pubblicazione solo in sandbox o con API ufficiali e conferma |
| 1980 | Documenta: merchandising (`lancio.documenta.merchandising`) | scrittura | parziale | analisi e piani; test e pubblicazione solo in sandbox o con API ufficiali e conferma |
| 1981 | Valuta: servizi freelance (`lancio.valuta.servizi_freelance`) | lettura | parziale | analisi e piani; test e pubblicazione solo in sandbox o con API ufficiali e conferma |
| 1982 | Ricerca: servizi freelance (`lancio.ricerca.servizi_freelance`) | esterna | parziale | analisi e piani; test e pubblicazione solo in sandbox o con API ufficiali e conferma |
| 1983 | Pianifica: servizi freelance (`lancio.pianifica.servizi_freelance`) | scrittura | parziale | analisi e piani; test e pubblicazione solo in sandbox o con API ufficiali e conferma |
| 1984 | Testa: servizi freelance (`lancio.testa.servizi_freelance`) | azione | parziale | analisi e piani; test e pubblicazione solo in sandbox o con API ufficiali e conferma |
| 1985 | Documenta: servizi freelance (`lancio.documenta.servizi_freelance`) | scrittura | parziale | analisi e piani; test e pubblicazione solo in sandbox o con API ufficiali e conferma |
| 1986 | Valuta: format video (`lancio.valuta.format_video`) | lettura | parziale | analisi e piani; test e pubblicazione solo in sandbox o con API ufficiali e conferma |
| 1987 | Ricerca: format video (`lancio.ricerca.format_video`) | esterna | parziale | analisi e piani; test e pubblicazione solo in sandbox o con API ufficiali e conferma |
| 1988 | Pianifica: format video (`lancio.pianifica.format_video`) | scrittura | parziale | analisi e piani; test e pubblicazione solo in sandbox o con API ufficiali e conferma |
| 1989 | Testa: format video (`lancio.testa.format_video`) | azione | parziale | analisi e piani; test e pubblicazione solo in sandbox o con API ufficiali e conferma |
| 1990 | Documenta: format video (`lancio.documenta.format_video`) | scrittura | parziale | analisi e piani; test e pubblicazione solo in sandbox o con API ufficiali e conferma |
| 1991 | Valuta: automazioni nuove (`lancio.valuta.automazioni_nuove`) | lettura | parziale | analisi e piani; test e pubblicazione solo in sandbox o con API ufficiali e conferma |
| 1992 | Ricerca: automazioni nuove (`lancio.ricerca.automazioni_nuove`) | esterna | parziale | analisi e piani; test e pubblicazione solo in sandbox o con API ufficiali e conferma |
| 1993 | Pianifica: automazioni nuove (`lancio.pianifica.automazioni_nuove`) | scrittura | parziale | analisi e piani; test e pubblicazione solo in sandbox o con API ufficiali e conferma |
| 1994 | Testa: automazioni nuove (`lancio.testa.automazioni_nuove`) | azione | parziale | analisi e piani; test e pubblicazione solo in sandbox o con API ufficiali e conferma |
| 1995 | Documenta: automazioni nuove (`lancio.documenta.automazioni_nuove`) | scrittura | parziale | analisi e piani; test e pubblicazione solo in sandbox o con API ufficiali e conferma |
| 1996 | Valuta: progetti scolastici (`lancio.valuta.progetti_scolastici`) | lettura | parziale | analisi e piani; test e pubblicazione solo in sandbox o con API ufficiali e conferma |
| 1997 | Ricerca: progetti scolastici (`lancio.ricerca.progetti_scolastici`) | esterna | parziale | analisi e piani; test e pubblicazione solo in sandbox o con API ufficiali e conferma |
| 1998 | Pianifica: progetti scolastici (`lancio.pianifica.progetti_scolastici`) | scrittura | parziale | analisi e piani; test e pubblicazione solo in sandbox o con API ufficiali e conferma |
| 1999 | Testa: progetti scolastici (`lancio.testa.progetti_scolastici`) | azione | parziale | analisi e piani; test e pubblicazione solo in sandbox o con API ufficiali e conferma |
| 2000 | Documenta: progetti scolastici (`lancio.documenta.progetti_scolastici`) | scrittura | parziale | analisi e piani; test e pubblicazione solo in sandbox o con API ufficiali e conferma |

## Mondo e mappa

| # | Skill | Permesso | Stato | Motivo / nota |
|---:|---|---|---|---|
| 2001 | Mostra: mappa (`mondo.mostra.mappa`) | lettura | funzionante |  |
| 2002 | Cerca: mappa (`mondo.cerca.mappa`) | lettura | funzionante |  |
| 2003 | Collega: mappa (`mondo.collega.mappa`) | lettura | da fare | fattibile, da implementare |
| 2004 | Aggiorna: mappa (`mondo.aggiorna.mappa`) | lettura | funzionante |  |
| 2005 | Spiega: mappa (`mondo.spiega.mappa`) | lettura | funzionante |  |
| 2006 | Mostra: meteo (`mondo.mostra.meteo`) | lettura | funzionante |  |
| 2007 | Cerca: meteo (`mondo.cerca.meteo`) | lettura | funzionante |  |
| 2008 | Collega: meteo (`mondo.collega.meteo`) | lettura | da fare | fattibile, da implementare |
| 2009 | Aggiorna: meteo (`mondo.aggiorna.meteo`) | lettura | funzionante |  |
| 2010 | Spiega: meteo (`mondo.spiega.meteo`) | lettura | funzionante |  |
| 2011 | Mostra: voli (`mondo.mostra.voli`) | lettura | funzionante |  |
| 2012 | Cerca: voli (`mondo.cerca.voli`) | lettura | funzionante |  |
| 2013 | Collega: voli (`mondo.collega.voli`) | lettura | da fare | fattibile, da implementare |
| 2014 | Aggiorna: voli (`mondo.aggiorna.voli`) | lettura | funzionante |  |
| 2015 | Spiega: voli (`mondo.spiega.voli`) | lettura | funzionante |  |
| 2016 | Mostra: treni (`mondo.mostra.treni`) | lettura | funzionante |  |
| 2017 | Cerca: treni (`mondo.cerca.treni`) | lettura | funzionante |  |
| 2018 | Collega: treni (`mondo.collega.treni`) | lettura | da fare | fattibile, da implementare |
| 2019 | Aggiorna: treni (`mondo.aggiorna.treni`) | lettura | funzionante |  |
| 2020 | Spiega: treni (`mondo.spiega.treni`) | lettura | funzionante |  |
| 2021 | Mostra: navi (`mondo.mostra.navi`) | lettura | funzionante |  |
| 2022 | Cerca: navi (`mondo.cerca.navi`) | lettura | funzionante |  |
| 2023 | Collega: navi (`mondo.collega.navi`) | lettura | da fare | fattibile, da implementare |
| 2024 | Aggiorna: navi (`mondo.aggiorna.navi`) | lettura | funzionante |  |
| 2025 | Spiega: navi (`mondo.spiega.navi`) | lettura | funzionante |  |
| 2026 | Mostra: notizie dal mondo (`mondo.mostra.notizie_mondo`) | lettura | funzionante |  |
| 2027 | Cerca: notizie dal mondo (`mondo.cerca.notizie_mondo`) | lettura | funzionante |  |
| 2028 | Collega: notizie dal mondo (`mondo.collega.notizie_mondo`) | lettura | da fare | fattibile, da implementare |
| 2029 | Aggiorna: notizie dal mondo (`mondo.aggiorna.notizie_mondo`) | lettura | funzionante |  |
| 2030 | Spiega: notizie dal mondo (`mondo.spiega.notizie_mondo`) | lettura | funzionante |  |
| 2031 | Mostra: info su un luogo (`mondo.mostra.info_luogo`) | lettura | funzionante |  |
| 2032 | Cerca: info su un luogo (`mondo.cerca.info_luogo`) | lettura | funzionante |  |
| 2033 | Collega: info su un luogo (`mondo.collega.info_luogo`) | lettura | da fare | fattibile, da implementare |
| 2034 | Aggiorna: info su un luogo (`mondo.aggiorna.info_luogo`) | lettura | funzionante |  |
| 2035 | Spiega: info su un luogo (`mondo.spiega.info_luogo`) | lettura | funzionante |  |
| 2036 | Mostra: distanze (`mondo.mostra.distanze`) | lettura | parziale | serve un servizio esterno gratuito non ancora collegato |
| 2037 | Cerca: distanze (`mondo.cerca.distanze`) | lettura | parziale | serve un servizio esterno gratuito non ancora collegato |
| 2038 | Collega: distanze (`mondo.collega.distanze`) | lettura | parziale | serve un servizio esterno gratuito non ancora collegato |
| 2039 | Aggiorna: distanze (`mondo.aggiorna.distanze`) | lettura | parziale | serve un servizio esterno gratuito non ancora collegato |
| 2040 | Spiega: distanze (`mondo.spiega.distanze`) | lettura | parziale | serve un servizio esterno gratuito non ancora collegato |
| 2041 | Mostra: fuso orario (`mondo.mostra.fuso_orario`) | lettura | parziale | serve un servizio esterno gratuito non ancora collegato |
| 2042 | Cerca: fuso orario (`mondo.cerca.fuso_orario`) | lettura | parziale | serve un servizio esterno gratuito non ancora collegato |
| 2043 | Collega: fuso orario (`mondo.collega.fuso_orario`) | lettura | parziale | serve un servizio esterno gratuito non ancora collegato |
| 2044 | Aggiorna: fuso orario (`mondo.aggiorna.fuso_orario`) | lettura | parziale | serve un servizio esterno gratuito non ancora collegato |
| 2045 | Spiega: fuso orario (`mondo.spiega.fuso_orario`) | lettura | parziale | serve un servizio esterno gratuito non ancora collegato |
| 2046 | Mostra: webcam (`mondo.mostra.webcam`) | lettura | parziale | serve un servizio esterno gratuito non ancora collegato |
| 2047 | Cerca: webcam (`mondo.cerca.webcam`) | lettura | parziale | serve un servizio esterno gratuito non ancora collegato |
| 2048 | Collega: webcam (`mondo.collega.webcam`) | lettura | parziale | serve un servizio esterno gratuito non ancora collegato |
| 2049 | Aggiorna: webcam (`mondo.aggiorna.webcam`) | lettura | parziale | serve un servizio esterno gratuito non ancora collegato |
| 2050 | Spiega: webcam (`mondo.spiega.webcam`) | lettura | parziale | serve un servizio esterno gratuito non ancora collegato |

## Musica

| # | Skill | Permesso | Stato | Motivo / nota |
|---:|---|---|---|---|
| 2051 | Ascolta: brani (`musica.ascolta.brani`) | azione | da fare | fattibile, da implementare |
| 2052 | Cerca: brani (`musica.cerca.brani`) | lettura | da fare | fattibile, da implementare |
| 2053 | Crea una playlist per: brani (`musica.crea_playlist.brani`) | scrittura | da fare | fattibile, da implementare |
| 2054 | Riconosci: brani (`musica.riconosci.brani`) | lettura | da fare | fattibile, da implementare |
| 2055 | Organizza: brani (`musica.organizza.brani`) | scrittura | da fare | fattibile, da implementare |
| 2056 | Ascolta: album (`musica.ascolta.album`) | azione | da fare | fattibile, da implementare |
| 2057 | Cerca: album (`musica.cerca.album`) | lettura | da fare | fattibile, da implementare |
| 2058 | Crea una playlist per: album (`musica.crea_playlist.album`) | scrittura | da fare | fattibile, da implementare |
| 2059 | Riconosci: album (`musica.riconosci.album`) | lettura | da fare | fattibile, da implementare |
| 2060 | Organizza: album (`musica.organizza.album`) | scrittura | da fare | fattibile, da implementare |
| 2061 | Ascolta: playlist (`musica.ascolta.playlist`) | azione | da fare | fattibile, da implementare |
| 2062 | Cerca: playlist (`musica.cerca.playlist`) | lettura | da fare | fattibile, da implementare |
| 2063 | Crea una playlist per: playlist (`musica.crea_playlist.playlist`) | scrittura | da fare | fattibile, da implementare |
| 2064 | Riconosci: playlist (`musica.riconosci.playlist`) | lettura | da fare | fattibile, da implementare |
| 2065 | Organizza: playlist (`musica.organizza.playlist`) | scrittura | da fare | fattibile, da implementare |
| 2066 | Ascolta: artisti (`musica.ascolta.artisti`) | azione | da fare | fattibile, da implementare |
| 2067 | Cerca: artisti (`musica.cerca.artisti`) | lettura | da fare | fattibile, da implementare |
| 2068 | Crea una playlist per: artisti (`musica.crea_playlist.artisti`) | scrittura | da fare | fattibile, da implementare |
| 2069 | Riconosci: artisti (`musica.riconosci.artisti`) | lettura | da fare | fattibile, da implementare |
| 2070 | Organizza: artisti (`musica.organizza.artisti`) | scrittura | da fare | fattibile, da implementare |
| 2071 | Ascolta: concerti (`musica.ascolta.concerti`) | azione | da fare | fattibile, da implementare |
| 2072 | Cerca: concerti (`musica.cerca.concerti`) | lettura | da fare | fattibile, da implementare |
| 2073 | Crea una playlist per: concerti (`musica.crea_playlist.concerti`) | scrittura | da fare | fattibile, da implementare |
| 2074 | Riconosci: concerti (`musica.riconosci.concerti`) | lettura | da fare | fattibile, da implementare |
| 2075 | Organizza: concerti (`musica.organizza.concerti`) | scrittura | da fare | fattibile, da implementare |
| 2076 | Ascolta: testi delle canzoni (`musica.ascolta.testi`) | azione | da fare | fattibile, da implementare |
| 2077 | Cerca: testi delle canzoni (`musica.cerca.testi`) | lettura | da fare | fattibile, da implementare |
| 2078 | Crea una playlist per: testi delle canzoni (`musica.crea_playlist.testi`) | scrittura | da fare | fattibile, da implementare |
| 2079 | Riconosci: testi delle canzoni (`musica.riconosci.testi`) | lettura | da fare | fattibile, da implementare |
| 2080 | Organizza: testi delle canzoni (`musica.organizza.testi`) | scrittura | da fare | fattibile, da implementare |
| 2081 | Ascolta: podcast (`musica.ascolta.podcast`) | azione | da fare | fattibile, da implementare |
| 2082 | Cerca: podcast (`musica.cerca.podcast`) | lettura | da fare | fattibile, da implementare |
| 2083 | Crea una playlist per: podcast (`musica.crea_playlist.podcast`) | scrittura | da fare | fattibile, da implementare |
| 2084 | Riconosci: podcast (`musica.riconosci.podcast`) | lettura | da fare | fattibile, da implementare |
| 2085 | Organizza: podcast (`musica.organizza.podcast`) | scrittura | da fare | fattibile, da implementare |
| 2086 | Ascolta: radio (`musica.ascolta.radio`) | azione | da fare | fattibile, da implementare |
| 2087 | Cerca: radio (`musica.cerca.radio`) | lettura | da fare | fattibile, da implementare |
| 2088 | Crea una playlist per: radio (`musica.crea_playlist.radio`) | scrittura | da fare | fattibile, da implementare |
| 2089 | Riconosci: radio (`musica.riconosci.radio`) | lettura | da fare | fattibile, da implementare |
| 2090 | Organizza: radio (`musica.organizza.radio`) | scrittura | da fare | fattibile, da implementare |
| 2091 | Ascolta: strumenti musicali (`musica.ascolta.strumenti`) | azione | da fare | fattibile, da implementare |
| 2092 | Cerca: strumenti musicali (`musica.cerca.strumenti`) | lettura | da fare | fattibile, da implementare |
| 2093 | Crea una playlist per: strumenti musicali (`musica.crea_playlist.strumenti`) | scrittura | da fare | fattibile, da implementare |
| 2094 | Riconosci: strumenti musicali (`musica.riconosci.strumenti`) | lettura | da fare | fattibile, da implementare |
| 2095 | Organizza: strumenti musicali (`musica.organizza.strumenti`) | scrittura | da fare | fattibile, da implementare |
| 2096 | Ascolta: basi musicali (`musica.ascolta.basi`) | azione | da fare | fattibile, da implementare |
| 2097 | Cerca: basi musicali (`musica.cerca.basi`) | lettura | da fare | fattibile, da implementare |
| 2098 | Crea una playlist per: basi musicali (`musica.crea_playlist.basi`) | scrittura | da fare | fattibile, da implementare |
| 2099 | Riconosci: basi musicali (`musica.riconosci.basi`) | lettura | da fare | fattibile, da implementare |
| 2100 | Organizza: basi musicali (`musica.organizza.basi`) | scrittura | da fare | fattibile, da implementare |

## Film e serie TV

| # | Skill | Permesso | Stato | Motivo / nota |
|---:|---|---|---|---|
| 2101 | Cerca: film (`cinema.cerca.film`) | lettura | da fare | fattibile, da implementare |
| 2102 | Consiglia: film (`cinema.consiglia.film`) | lettura | da fare | fattibile, da implementare |
| 2103 | Organizza: film (`cinema.organizza.film`) | scrittura | da fare | fattibile, da implementare |
| 2104 | Riassumi: film (`cinema.riassumi.film`) | lettura | da fare | fattibile, da implementare |
| 2105 | Ricorda: film (`cinema.ricorda.film`) | scrittura | da fare | fattibile, da implementare |
| 2106 | Cerca: serie TV (`cinema.cerca.serie_tv`) | lettura | da fare | fattibile, da implementare |
| 2107 | Consiglia: serie TV (`cinema.consiglia.serie_tv`) | lettura | da fare | fattibile, da implementare |
| 2108 | Organizza: serie TV (`cinema.organizza.serie_tv`) | scrittura | da fare | fattibile, da implementare |
| 2109 | Riassumi: serie TV (`cinema.riassumi.serie_tv`) | lettura | da fare | fattibile, da implementare |
| 2110 | Ricorda: serie TV (`cinema.ricorda.serie_tv`) | scrittura | da fare | fattibile, da implementare |
| 2111 | Cerca: anime (`cinema.cerca.anime`) | lettura | da fare | fattibile, da implementare |
| 2112 | Consiglia: anime (`cinema.consiglia.anime`) | lettura | da fare | fattibile, da implementare |
| 2113 | Organizza: anime (`cinema.organizza.anime`) | scrittura | da fare | fattibile, da implementare |
| 2114 | Riassumi: anime (`cinema.riassumi.anime`) | lettura | da fare | fattibile, da implementare |
| 2115 | Ricorda: anime (`cinema.ricorda.anime`) | scrittura | da fare | fattibile, da implementare |
| 2116 | Cerca: documentari (`cinema.cerca.documentari`) | lettura | da fare | fattibile, da implementare |
| 2117 | Consiglia: documentari (`cinema.consiglia.documentari`) | lettura | da fare | fattibile, da implementare |
| 2118 | Organizza: documentari (`cinema.organizza.documentari`) | scrittura | da fare | fattibile, da implementare |
| 2119 | Riassumi: documentari (`cinema.riassumi.documentari`) | lettura | da fare | fattibile, da implementare |
| 2120 | Ricorda: documentari (`cinema.ricorda.documentari`) | scrittura | da fare | fattibile, da implementare |
| 2121 | Cerca: attori (`cinema.cerca.attori`) | lettura | da fare | fattibile, da implementare |
| 2122 | Consiglia: attori (`cinema.consiglia.attori`) | lettura | da fare | fattibile, da implementare |
| 2123 | Organizza: attori (`cinema.organizza.attori`) | scrittura | da fare | fattibile, da implementare |
| 2124 | Riassumi: attori (`cinema.riassumi.attori`) | lettura | da fare | fattibile, da implementare |
| 2125 | Ricorda: attori (`cinema.ricorda.attori`) | scrittura | da fare | fattibile, da implementare |
| 2126 | Cerca: piattaforme streaming (`cinema.cerca.piattaforme`) | lettura | da fare | fattibile, da implementare |
| 2127 | Consiglia: piattaforme streaming (`cinema.consiglia.piattaforme`) | lettura | da fare | fattibile, da implementare |
| 2128 | Organizza: piattaforme streaming (`cinema.organizza.piattaforme`) | scrittura | da fare | fattibile, da implementare |
| 2129 | Riassumi: piattaforme streaming (`cinema.riassumi.piattaforme`) | lettura | da fare | fattibile, da implementare |
| 2130 | Ricorda: piattaforme streaming (`cinema.ricorda.piattaforme`) | scrittura | da fare | fattibile, da implementare |
| 2131 | Cerca: uscite al cinema (`cinema.cerca.uscite_cinema`) | lettura | da fare | fattibile, da implementare |
| 2132 | Consiglia: uscite al cinema (`cinema.consiglia.uscite_cinema`) | lettura | da fare | fattibile, da implementare |
| 2133 | Organizza: uscite al cinema (`cinema.organizza.uscite_cinema`) | scrittura | da fare | fattibile, da implementare |
| 2134 | Riassumi: uscite al cinema (`cinema.riassumi.uscite_cinema`) | lettura | da fare | fattibile, da implementare |
| 2135 | Ricorda: uscite al cinema (`cinema.ricorda.uscite_cinema`) | scrittura | da fare | fattibile, da implementare |
| 2136 | Cerca: episodi (`cinema.cerca.episodi`) | lettura | da fare | fattibile, da implementare |
| 2137 | Consiglia: episodi (`cinema.consiglia.episodi`) | lettura | da fare | fattibile, da implementare |
| 2138 | Organizza: episodi (`cinema.organizza.episodi`) | scrittura | da fare | fattibile, da implementare |
| 2139 | Riassumi: episodi (`cinema.riassumi.episodi`) | lettura | da fare | fattibile, da implementare |
| 2140 | Ricorda: episodi (`cinema.ricorda.episodi`) | scrittura | da fare | fattibile, da implementare |
| 2141 | Cerca: recensioni (`cinema.cerca.recensioni`) | lettura | da fare | fattibile, da implementare |
| 2142 | Consiglia: recensioni (`cinema.consiglia.recensioni`) | lettura | da fare | fattibile, da implementare |
| 2143 | Organizza: recensioni (`cinema.organizza.recensioni`) | scrittura | da fare | fattibile, da implementare |
| 2144 | Riassumi: recensioni (`cinema.riassumi.recensioni`) | lettura | da fare | fattibile, da implementare |
| 2145 | Ricorda: recensioni (`cinema.ricorda.recensioni`) | scrittura | da fare | fattibile, da implementare |
| 2146 | Cerca: trailer (`cinema.cerca.trailer`) | lettura | da fare | fattibile, da implementare |
| 2147 | Consiglia: trailer (`cinema.consiglia.trailer`) | lettura | da fare | fattibile, da implementare |
| 2148 | Organizza: trailer (`cinema.organizza.trailer`) | scrittura | da fare | fattibile, da implementare |
| 2149 | Riassumi: trailer (`cinema.riassumi.trailer`) | lettura | da fare | fattibile, da implementare |
| 2150 | Ricorda: trailer (`cinema.ricorda.trailer`) | scrittura | da fare | fattibile, da implementare |

## Fotografia

| # | Skill | Permesso | Stato | Motivo / nota |
|---:|---|---|---|---|
| 2151 | Organizza: album di famiglia (`fotografia.organizza.album_famiglia`) | scrittura | da fare | fattibile, da implementare |
| 2152 | Modifica: album di famiglia (`fotografia.modifica.album_famiglia`) | scrittura | da fare | fattibile, da implementare |
| 2153 | Prepara per condividere: album di famiglia (`fotografia.condividi.album_famiglia`) | scrittura | da fare | fattibile, da implementare |
| 2154 | Cataloga: album di famiglia (`fotografia.cataloga.album_famiglia`) | lettura | da fare | fattibile, da implementare |
| 2155 | Riassumi: album di famiglia (`fotografia.riassumi.album_famiglia`) | lettura | da fare | fattibile, da implementare |
| 2156 | Organizza: selfie (`fotografia.organizza.selfie`) | scrittura | da fare | fattibile, da implementare |
| 2157 | Modifica: selfie (`fotografia.modifica.selfie`) | scrittura | da fare | fattibile, da implementare |
| 2158 | Prepara per condividere: selfie (`fotografia.condividi.selfie`) | scrittura | da fare | fattibile, da implementare |
| 2159 | Cataloga: selfie (`fotografia.cataloga.selfie`) | lettura | da fare | fattibile, da implementare |
| 2160 | Riassumi: selfie (`fotografia.riassumi.selfie`) | lettura | da fare | fattibile, da implementare |
| 2161 | Organizza: foto delle vacanze (`fotografia.organizza.vacanze`) | scrittura | da fare | fattibile, da implementare |
| 2162 | Modifica: foto delle vacanze (`fotografia.modifica.vacanze`) | scrittura | da fare | fattibile, da implementare |
| 2163 | Prepara per condividere: foto delle vacanze (`fotografia.condividi.vacanze`) | scrittura | da fare | fattibile, da implementare |
| 2164 | Cataloga: foto delle vacanze (`fotografia.cataloga.vacanze`) | lettura | da fare | fattibile, da implementare |
| 2165 | Riassumi: foto delle vacanze (`fotografia.riassumi.vacanze`) | lettura | da fare | fattibile, da implementare |
| 2166 | Organizza: foto di eventi (`fotografia.organizza.eventi`) | scrittura | da fare | fattibile, da implementare |
| 2167 | Modifica: foto di eventi (`fotografia.modifica.eventi`) | scrittura | da fare | fattibile, da implementare |
| 2168 | Prepara per condividere: foto di eventi (`fotografia.condividi.eventi`) | scrittura | da fare | fattibile, da implementare |
| 2169 | Cataloga: foto di eventi (`fotografia.cataloga.eventi`) | lettura | da fare | fattibile, da implementare |
| 2170 | Riassumi: foto di eventi (`fotografia.riassumi.eventi`) | lettura | da fare | fattibile, da implementare |
| 2171 | Organizza: screenshot (`fotografia.organizza.screenshot`) | scrittura | da fare | fattibile, da implementare |
| 2172 | Modifica: screenshot (`fotografia.modifica.screenshot`) | scrittura | da fare | fattibile, da implementare |
| 2173 | Prepara per condividere: screenshot (`fotografia.condividi.screenshot`) | scrittura | da fare | fattibile, da implementare |
| 2174 | Cataloga: screenshot (`fotografia.cataloga.screenshot`) | lettura | da fare | fattibile, da implementare |
| 2175 | Riassumi: screenshot (`fotografia.riassumi.screenshot`) | lettura | da fare | fattibile, da implementare |
| 2176 | Organizza: video personali (`fotografia.organizza.video_personali`) | scrittura | da fare | fattibile, da implementare |
| 2177 | Modifica: video personali (`fotografia.modifica.video_personali`) | scrittura | da fare | fattibile, da implementare |
| 2178 | Prepara per condividere: video personali (`fotografia.condividi.video_personali`) | scrittura | da fare | fattibile, da implementare |
| 2179 | Cataloga: video personali (`fotografia.cataloga.video_personali`) | lettura | da fare | fattibile, da implementare |
| 2180 | Riassumi: video personali (`fotografia.riassumi.video_personali`) | lettura | da fare | fattibile, da implementare |
| 2181 | Organizza: ritratti (`fotografia.organizza.ritratti`) | scrittura | da fare | fattibile, da implementare |
| 2182 | Modifica: ritratti (`fotografia.modifica.ritratti`) | scrittura | da fare | fattibile, da implementare |
| 2183 | Prepara per condividere: ritratti (`fotografia.condividi.ritratti`) | scrittura | da fare | fattibile, da implementare |
| 2184 | Cataloga: ritratti (`fotografia.cataloga.ritratti`) | lettura | da fare | fattibile, da implementare |
| 2185 | Riassumi: ritratti (`fotografia.riassumi.ritratti`) | lettura | da fare | fattibile, da implementare |
| 2186 | Organizza: paesaggi (`fotografia.organizza.paesaggi`) | scrittura | da fare | fattibile, da implementare |
| 2187 | Modifica: paesaggi (`fotografia.modifica.paesaggi`) | scrittura | da fare | fattibile, da implementare |
| 2188 | Prepara per condividere: paesaggi (`fotografia.condividi.paesaggi`) | scrittura | da fare | fattibile, da implementare |
| 2189 | Cataloga: paesaggi (`fotografia.cataloga.paesaggi`) | lettura | da fare | fattibile, da implementare |
| 2190 | Riassumi: paesaggi (`fotografia.riassumi.paesaggi`) | lettura | da fare | fattibile, da implementare |
| 2191 | Organizza: backup delle foto (`fotografia.organizza.backup_foto`) | scrittura | da fare | fattibile, da implementare |
| 2192 | Modifica: backup delle foto (`fotografia.modifica.backup_foto`) | scrittura | da fare | fattibile, da implementare |
| 2193 | Prepara per condividere: backup delle foto (`fotografia.condividi.backup_foto`) | scrittura | da fare | fattibile, da implementare |
| 2194 | Cataloga: backup delle foto (`fotografia.cataloga.backup_foto`) | lettura | da fare | fattibile, da implementare |
| 2195 | Riassumi: backup delle foto (`fotografia.riassumi.backup_foto`) | lettura | da fare | fattibile, da implementare |
| 2196 | Organizza: collage (`fotografia.organizza.collage`) | scrittura | da fare | fattibile, da implementare |
| 2197 | Modifica: collage (`fotografia.modifica.collage`) | scrittura | da fare | fattibile, da implementare |
| 2198 | Prepara per condividere: collage (`fotografia.condividi.collage`) | scrittura | da fare | fattibile, da implementare |
| 2199 | Cataloga: collage (`fotografia.cataloga.collage`) | lettura | da fare | fattibile, da implementare |
| 2200 | Riassumi: collage (`fotografia.riassumi.collage`) | lettura | da fare | fattibile, da implementare |

## Animali domestici

| # | Skill | Permesso | Stato | Motivo / nota |
|---:|---|---|---|---|
| 2201 | Pianifica: cane (`animali.pianifica.cane`) | scrittura | da fare | fattibile, da implementare |
| 2202 | Ricorda: cane (`animali.ricorda.cane`) | scrittura | da fare | fattibile, da implementare |
| 2203 | Cerca: cane (`animali.cerca.cane`) | lettura | da fare | fattibile, da implementare |
| 2204 | Riassumi: cane (`animali.riassumi.cane`) | lettura | da fare | fattibile, da implementare |
| 2205 | Suggerisci per: cane (`animali.suggerisci.cane`) | scrittura | da fare | fattibile, da implementare |
| 2206 | Pianifica: gatto (`animali.pianifica.gatto`) | scrittura | da fare | fattibile, da implementare |
| 2207 | Ricorda: gatto (`animali.ricorda.gatto`) | scrittura | da fare | fattibile, da implementare |
| 2208 | Cerca: gatto (`animali.cerca.gatto`) | lettura | da fare | fattibile, da implementare |
| 2209 | Riassumi: gatto (`animali.riassumi.gatto`) | lettura | da fare | fattibile, da implementare |
| 2210 | Suggerisci per: gatto (`animali.suggerisci.gatto`) | scrittura | da fare | fattibile, da implementare |
| 2211 | Pianifica: pesci (`animali.pianifica.pesci`) | scrittura | da fare | fattibile, da implementare |
| 2212 | Ricorda: pesci (`animali.ricorda.pesci`) | scrittura | da fare | fattibile, da implementare |
| 2213 | Cerca: pesci (`animali.cerca.pesci`) | lettura | da fare | fattibile, da implementare |
| 2214 | Riassumi: pesci (`animali.riassumi.pesci`) | lettura | da fare | fattibile, da implementare |
| 2215 | Suggerisci per: pesci (`animali.suggerisci.pesci`) | scrittura | da fare | fattibile, da implementare |
| 2216 | Pianifica: uccelli (`animali.pianifica.uccelli`) | scrittura | da fare | fattibile, da implementare |
| 2217 | Ricorda: uccelli (`animali.ricorda.uccelli`) | scrittura | da fare | fattibile, da implementare |
| 2218 | Cerca: uccelli (`animali.cerca.uccelli`) | lettura | da fare | fattibile, da implementare |
| 2219 | Riassumi: uccelli (`animali.riassumi.uccelli`) | lettura | da fare | fattibile, da implementare |
| 2220 | Suggerisci per: uccelli (`animali.suggerisci.uccelli`) | scrittura | da fare | fattibile, da implementare |
| 2221 | Pianifica: conigli (`animali.pianifica.conigli`) | scrittura | da fare | fattibile, da implementare |
| 2222 | Ricorda: conigli (`animali.ricorda.conigli`) | scrittura | da fare | fattibile, da implementare |
| 2223 | Cerca: conigli (`animali.cerca.conigli`) | lettura | da fare | fattibile, da implementare |
| 2224 | Riassumi: conigli (`animali.riassumi.conigli`) | lettura | da fare | fattibile, da implementare |
| 2225 | Suggerisci per: conigli (`animali.suggerisci.conigli`) | scrittura | da fare | fattibile, da implementare |
| 2226 | Pianifica: veterinario (`animali.pianifica.veterinario`) | scrittura | da fare | fattibile, da implementare |
| 2227 | Ricorda: veterinario (`animali.ricorda.veterinario`) | scrittura | da fare | fattibile, da implementare |
| 2228 | Cerca: veterinario (`animali.cerca.veterinario`) | lettura | da fare | fattibile, da implementare |
| 2229 | Riassumi: veterinario (`animali.riassumi.veterinario`) | lettura | da fare | fattibile, da implementare |
| 2230 | Suggerisci per: veterinario (`animali.suggerisci.veterinario`) | scrittura | da fare | fattibile, da implementare |
| 2231 | Pianifica: vaccini (`animali.pianifica.vaccini`) | scrittura | da fare | fattibile, da implementare |
| 2232 | Ricorda: vaccini (`animali.ricorda.vaccini`) | scrittura | da fare | fattibile, da implementare |
| 2233 | Cerca: vaccini (`animali.cerca.vaccini`) | lettura | da fare | fattibile, da implementare |
| 2234 | Riassumi: vaccini (`animali.riassumi.vaccini`) | lettura | da fare | fattibile, da implementare |
| 2235 | Suggerisci per: vaccini (`animali.suggerisci.vaccini`) | scrittura | da fare | fattibile, da implementare |
| 2236 | Pianifica: cibo per animali (`animali.pianifica.cibo_animali`) | scrittura | da fare | fattibile, da implementare |
| 2237 | Ricorda: cibo per animali (`animali.ricorda.cibo_animali`) | scrittura | da fare | fattibile, da implementare |
| 2238 | Cerca: cibo per animali (`animali.cerca.cibo_animali`) | lettura | da fare | fattibile, da implementare |
| 2239 | Riassumi: cibo per animali (`animali.riassumi.cibo_animali`) | lettura | da fare | fattibile, da implementare |
| 2240 | Suggerisci per: cibo per animali (`animali.suggerisci.cibo_animali`) | scrittura | da fare | fattibile, da implementare |
| 2241 | Pianifica: passeggiate (`animali.pianifica.passeggiate`) | scrittura | da fare | fattibile, da implementare |
| 2242 | Ricorda: passeggiate (`animali.ricorda.passeggiate`) | scrittura | da fare | fattibile, da implementare |
| 2243 | Cerca: passeggiate (`animali.cerca.passeggiate`) | lettura | da fare | fattibile, da implementare |
| 2244 | Riassumi: passeggiate (`animali.riassumi.passeggiate`) | lettura | da fare | fattibile, da implementare |
| 2245 | Suggerisci per: passeggiate (`animali.suggerisci.passeggiate`) | scrittura | da fare | fattibile, da implementare |
| 2246 | Pianifica: cuccia (`animali.pianifica.cuccia`) | scrittura | da fare | fattibile, da implementare |
| 2247 | Ricorda: cuccia (`animali.ricorda.cuccia`) | scrittura | da fare | fattibile, da implementare |
| 2248 | Cerca: cuccia (`animali.cerca.cuccia`) | lettura | da fare | fattibile, da implementare |
| 2249 | Riassumi: cuccia (`animali.riassumi.cuccia`) | lettura | da fare | fattibile, da implementare |
| 2250 | Suggerisci per: cuccia (`animali.suggerisci.cuccia`) | scrittura | da fare | fattibile, da implementare |

## Giardinaggio e piante

| # | Skill | Permesso | Stato | Motivo / nota |
|---:|---|---|---|---|
| 2251 | Pianifica: piante da interno (`giardinaggio.pianifica.piante_da_interno`) | scrittura | da fare | fattibile, da implementare |
| 2252 | Cura: piante da interno (`giardinaggio.cura.piante_da_interno`) | scrittura | da fare | fattibile, da implementare |
| 2253 | Cerca: piante da interno (`giardinaggio.cerca.piante_da_interno`) | lettura | da fare | fattibile, da implementare |
| 2254 | Riassumi: piante da interno (`giardinaggio.riassumi.piante_da_interno`) | lettura | da fare | fattibile, da implementare |
| 2255 | Suggerisci per: piante da interno (`giardinaggio.suggerisci.piante_da_interno`) | scrittura | da fare | fattibile, da implementare |
| 2256 | Pianifica: orto (`giardinaggio.pianifica.orto`) | scrittura | da fare | fattibile, da implementare |
| 2257 | Cura: orto (`giardinaggio.cura.orto`) | scrittura | da fare | fattibile, da implementare |
| 2258 | Cerca: orto (`giardinaggio.cerca.orto`) | lettura | da fare | fattibile, da implementare |
| 2259 | Riassumi: orto (`giardinaggio.riassumi.orto`) | lettura | da fare | fattibile, da implementare |
| 2260 | Suggerisci per: orto (`giardinaggio.suggerisci.orto`) | scrittura | da fare | fattibile, da implementare |
| 2261 | Pianifica: fiori (`giardinaggio.pianifica.fiori`) | scrittura | da fare | fattibile, da implementare |
| 2262 | Cura: fiori (`giardinaggio.cura.fiori`) | scrittura | da fare | fattibile, da implementare |
| 2263 | Cerca: fiori (`giardinaggio.cerca.fiori`) | lettura | da fare | fattibile, da implementare |
| 2264 | Riassumi: fiori (`giardinaggio.riassumi.fiori`) | lettura | da fare | fattibile, da implementare |
| 2265 | Suggerisci per: fiori (`giardinaggio.suggerisci.fiori`) | scrittura | da fare | fattibile, da implementare |
| 2266 | Pianifica: prato (`giardinaggio.pianifica.prato`) | scrittura | da fare | fattibile, da implementare |
| 2267 | Cura: prato (`giardinaggio.cura.prato`) | scrittura | da fare | fattibile, da implementare |
| 2268 | Cerca: prato (`giardinaggio.cerca.prato`) | lettura | da fare | fattibile, da implementare |
| 2269 | Riassumi: prato (`giardinaggio.riassumi.prato`) | lettura | da fare | fattibile, da implementare |
| 2270 | Suggerisci per: prato (`giardinaggio.suggerisci.prato`) | scrittura | da fare | fattibile, da implementare |
| 2271 | Pianifica: irrigazione (`giardinaggio.pianifica.irrigazione`) | scrittura | da fare | fattibile, da implementare |
| 2272 | Cura: irrigazione (`giardinaggio.cura.irrigazione`) | scrittura | da fare | fattibile, da implementare |
| 2273 | Cerca: irrigazione (`giardinaggio.cerca.irrigazione`) | lettura | da fare | fattibile, da implementare |
| 2274 | Riassumi: irrigazione (`giardinaggio.riassumi.irrigazione`) | lettura | da fare | fattibile, da implementare |
| 2275 | Suggerisci per: irrigazione (`giardinaggio.suggerisci.irrigazione`) | scrittura | da fare | fattibile, da implementare |
| 2276 | Pianifica: concime (`giardinaggio.pianifica.concime`) | scrittura | da fare | fattibile, da implementare |
| 2277 | Cura: concime (`giardinaggio.cura.concime`) | scrittura | da fare | fattibile, da implementare |
| 2278 | Cerca: concime (`giardinaggio.cerca.concime`) | lettura | da fare | fattibile, da implementare |
| 2279 | Riassumi: concime (`giardinaggio.riassumi.concime`) | lettura | da fare | fattibile, da implementare |
| 2280 | Suggerisci per: concime (`giardinaggio.suggerisci.concime`) | scrittura | da fare | fattibile, da implementare |
| 2281 | Pianifica: potatura (`giardinaggio.pianifica.potatura`) | scrittura | da fare | fattibile, da implementare |
| 2282 | Cura: potatura (`giardinaggio.cura.potatura`) | scrittura | da fare | fattibile, da implementare |
| 2283 | Cerca: potatura (`giardinaggio.cerca.potatura`) | lettura | da fare | fattibile, da implementare |
| 2284 | Riassumi: potatura (`giardinaggio.riassumi.potatura`) | lettura | da fare | fattibile, da implementare |
| 2285 | Suggerisci per: potatura (`giardinaggio.suggerisci.potatura`) | scrittura | da fare | fattibile, da implementare |
| 2286 | Pianifica: semi (`giardinaggio.pianifica.semi`) | scrittura | da fare | fattibile, da implementare |
| 2287 | Cura: semi (`giardinaggio.cura.semi`) | scrittura | da fare | fattibile, da implementare |
| 2288 | Cerca: semi (`giardinaggio.cerca.semi`) | lettura | da fare | fattibile, da implementare |
| 2289 | Riassumi: semi (`giardinaggio.riassumi.semi`) | lettura | da fare | fattibile, da implementare |
| 2290 | Suggerisci per: semi (`giardinaggio.suggerisci.semi`) | scrittura | da fare | fattibile, da implementare |
| 2291 | Pianifica: vasi (`giardinaggio.pianifica.vasi`) | scrittura | da fare | fattibile, da implementare |
| 2292 | Cura: vasi (`giardinaggio.cura.vasi`) | scrittura | da fare | fattibile, da implementare |
| 2293 | Cerca: vasi (`giardinaggio.cerca.vasi`) | lettura | da fare | fattibile, da implementare |
| 2294 | Riassumi: vasi (`giardinaggio.riassumi.vasi`) | lettura | da fare | fattibile, da implementare |
| 2295 | Suggerisci per: vasi (`giardinaggio.suggerisci.vasi`) | scrittura | da fare | fattibile, da implementare |
| 2296 | Pianifica: stagioni (`giardinaggio.pianifica.stagioni`) | scrittura | da fare | fattibile, da implementare |
| 2297 | Cura: stagioni (`giardinaggio.cura.stagioni`) | scrittura | da fare | fattibile, da implementare |
| 2298 | Cerca: stagioni (`giardinaggio.cerca.stagioni`) | lettura | da fare | fattibile, da implementare |
| 2299 | Riassumi: stagioni (`giardinaggio.riassumi.stagioni`) | lettura | da fare | fattibile, da implementare |
| 2300 | Suggerisci per: stagioni (`giardinaggio.suggerisci.stagioni`) | scrittura | da fare | fattibile, da implementare |

## Moda e guardaroba

| # | Skill | Permesso | Stato | Motivo / nota |
|---:|---|---|---|---|
| 2301 | Organizza: armadio (`moda.organizza.armadio`) | scrittura | da fare | fattibile, da implementare |
| 2302 | Consiglia: armadio (`moda.consiglia.armadio`) | scrittura | da fare | fattibile, da implementare |
| 2303 | Cataloga: armadio (`moda.cataloga.armadio`) | lettura | da fare | fattibile, da implementare |
| 2304 | Prepara: armadio (`moda.prepara.armadio`) | scrittura | da fare | fattibile, da implementare |
| 2305 | Riassumi: armadio (`moda.riassumi.armadio`) | lettura | da fare | fattibile, da implementare |
| 2306 | Organizza: vestiti (`moda.organizza.vestiti`) | scrittura | da fare | fattibile, da implementare |
| 2307 | Consiglia: vestiti (`moda.consiglia.vestiti`) | scrittura | da fare | fattibile, da implementare |
| 2308 | Cataloga: vestiti (`moda.cataloga.vestiti`) | lettura | da fare | fattibile, da implementare |
| 2309 | Prepara: vestiti (`moda.prepara.vestiti`) | scrittura | da fare | fattibile, da implementare |
| 2310 | Riassumi: vestiti (`moda.riassumi.vestiti`) | lettura | da fare | fattibile, da implementare |
| 2311 | Organizza: scarpe (`moda.organizza.scarpe`) | scrittura | da fare | fattibile, da implementare |
| 2312 | Consiglia: scarpe (`moda.consiglia.scarpe`) | scrittura | da fare | fattibile, da implementare |
| 2313 | Cataloga: scarpe (`moda.cataloga.scarpe`) | lettura | da fare | fattibile, da implementare |
| 2314 | Prepara: scarpe (`moda.prepara.scarpe`) | scrittura | da fare | fattibile, da implementare |
| 2315 | Riassumi: scarpe (`moda.riassumi.scarpe`) | lettura | da fare | fattibile, da implementare |
| 2316 | Organizza: accessori (`moda.organizza.accessori`) | scrittura | da fare | fattibile, da implementare |
| 2317 | Consiglia: accessori (`moda.consiglia.accessori`) | scrittura | da fare | fattibile, da implementare |
| 2318 | Cataloga: accessori (`moda.cataloga.accessori`) | lettura | da fare | fattibile, da implementare |
| 2319 | Prepara: accessori (`moda.prepara.accessori`) | scrittura | da fare | fattibile, da implementare |
| 2320 | Riassumi: accessori (`moda.riassumi.accessori`) | lettura | da fare | fattibile, da implementare |
| 2321 | Organizza: outfit (`moda.organizza.outfit`) | scrittura | da fare | fattibile, da implementare |
| 2322 | Consiglia: outfit (`moda.consiglia.outfit`) | scrittura | da fare | fattibile, da implementare |
| 2323 | Cataloga: outfit (`moda.cataloga.outfit`) | lettura | da fare | fattibile, da implementare |
| 2324 | Prepara: outfit (`moda.prepara.outfit`) | scrittura | da fare | fattibile, da implementare |
| 2325 | Riassumi: outfit (`moda.riassumi.outfit`) | lettura | da fare | fattibile, da implementare |
| 2326 | Organizza: taglie (`moda.organizza.taglie`) | scrittura | da fare | fattibile, da implementare |
| 2327 | Consiglia: taglie (`moda.consiglia.taglie`) | scrittura | da fare | fattibile, da implementare |
| 2328 | Cataloga: taglie (`moda.cataloga.taglie`) | lettura | da fare | fattibile, da implementare |
| 2329 | Prepara: taglie (`moda.prepara.taglie`) | scrittura | da fare | fattibile, da implementare |
| 2330 | Riassumi: taglie (`moda.riassumi.taglie`) | lettura | da fare | fattibile, da implementare |
| 2331 | Organizza: lavanderia (`moda.organizza.lavanderia`) | scrittura | da fare | fattibile, da implementare |
| 2332 | Consiglia: lavanderia (`moda.consiglia.lavanderia`) | scrittura | da fare | fattibile, da implementare |
| 2333 | Cataloga: lavanderia (`moda.cataloga.lavanderia`) | lettura | da fare | fattibile, da implementare |
| 2334 | Prepara: lavanderia (`moda.prepara.lavanderia`) | scrittura | da fare | fattibile, da implementare |
| 2335 | Riassumi: lavanderia (`moda.riassumi.lavanderia`) | lettura | da fare | fattibile, da implementare |
| 2336 | Organizza: acquisti di moda (`moda.organizza.acquisti`) | scrittura | da fare | fattibile, da implementare |
| 2337 | Consiglia: acquisti di moda (`moda.consiglia.acquisti`) | scrittura | da fare | fattibile, da implementare |
| 2338 | Cataloga: acquisti di moda (`moda.cataloga.acquisti`) | lettura | da fare | fattibile, da implementare |
| 2339 | Prepara: acquisti di moda (`moda.prepara.acquisti`) | scrittura | da fare | fattibile, da implementare |
| 2340 | Riassumi: acquisti di moda (`moda.riassumi.acquisti`) | lettura | da fare | fattibile, da implementare |
| 2341 | Organizza: colori (`moda.organizza.colori`) | scrittura | da fare | fattibile, da implementare |
| 2342 | Consiglia: colori (`moda.consiglia.colori`) | scrittura | da fare | fattibile, da implementare |
| 2343 | Cataloga: colori (`moda.cataloga.colori`) | lettura | da fare | fattibile, da implementare |
| 2344 | Prepara: colori (`moda.prepara.colori`) | scrittura | da fare | fattibile, da implementare |
| 2345 | Riassumi: colori (`moda.riassumi.colori`) | lettura | da fare | fattibile, da implementare |
| 2346 | Organizza: occasioni (`moda.organizza.occasioni`) | scrittura | da fare | fattibile, da implementare |
| 2347 | Consiglia: occasioni (`moda.consiglia.occasioni`) | scrittura | da fare | fattibile, da implementare |
| 2348 | Cataloga: occasioni (`moda.cataloga.occasioni`) | lettura | da fare | fattibile, da implementare |
| 2349 | Prepara: occasioni (`moda.prepara.occasioni`) | scrittura | da fare | fattibile, da implementare |
| 2350 | Riassumi: occasioni (`moda.riassumi.occasioni`) | lettura | da fare | fattibile, da implementare |

## Salute e benessere medico

| # | Skill | Permesso | Stato | Motivo / nota |
|---:|---|---|---|---|
| 2351 | Ricorda: farmaci (`salute.ricorda.farmaci`) | scrittura | da fare | fattibile, da implementare |
| 2352 | Registra: farmaci (`salute.registra.farmaci`) | scrittura | da fare | fattibile, da implementare |
| 2353 | Spiega: farmaci (`salute.spiega.farmaci`) | lettura | da fare | fattibile, da implementare |
| 2354 | Riassumi: farmaci (`salute.riassumi.farmaci`) | lettura | da fare | fattibile, da implementare |
| 2355 | Prepara: farmaci (`salute.prepara.farmaci`) | scrittura | da fare | fattibile, da implementare |
| 2356 | Ricorda: visite mediche (`salute.ricorda.visite`) | scrittura | da fare | fattibile, da implementare |
| 2357 | Registra: visite mediche (`salute.registra.visite`) | scrittura | da fare | fattibile, da implementare |
| 2358 | Spiega: visite mediche (`salute.spiega.visite`) | lettura | da fare | fattibile, da implementare |
| 2359 | Riassumi: visite mediche (`salute.riassumi.visite`) | lettura | da fare | fattibile, da implementare |
| 2360 | Prepara: visite mediche (`salute.prepara.visite`) | scrittura | da fare | fattibile, da implementare |
| 2361 | Ricorda: pressione (`salute.ricorda.pressione`) | scrittura | da fare | fattibile, da implementare |
| 2362 | Registra: pressione (`salute.registra.pressione`) | scrittura | da fare | fattibile, da implementare |
| 2363 | Spiega: pressione (`salute.spiega.pressione`) | lettura | da fare | fattibile, da implementare |
| 2364 | Riassumi: pressione (`salute.riassumi.pressione`) | lettura | da fare | fattibile, da implementare |
| 2365 | Prepara: pressione (`salute.prepara.pressione`) | scrittura | da fare | fattibile, da implementare |
| 2366 | Ricorda: peso (`salute.ricorda.peso`) | scrittura | da fare | fattibile, da implementare |
| 2367 | Registra: peso (`salute.registra.peso`) | scrittura | da fare | fattibile, da implementare |
| 2368 | Spiega: peso (`salute.spiega.peso`) | lettura | da fare | fattibile, da implementare |
| 2369 | Riassumi: peso (`salute.riassumi.peso`) | lettura | da fare | fattibile, da implementare |
| 2370 | Prepara: peso (`salute.prepara.peso`) | scrittura | da fare | fattibile, da implementare |
| 2371 | Ricorda: sintomi (`salute.ricorda.sintomi`) | scrittura | da fare | fattibile, da implementare |
| 2372 | Registra: sintomi (`salute.registra.sintomi`) | scrittura | da fare | fattibile, da implementare |
| 2373 | Spiega: sintomi (`salute.spiega.sintomi`) | lettura | da fare | fattibile, da implementare |
| 2374 | Riassumi: sintomi (`salute.riassumi.sintomi`) | lettura | da fare | fattibile, da implementare |
| 2375 | Prepara: sintomi (`salute.prepara.sintomi`) | scrittura | da fare | fattibile, da implementare |
| 2376 | Ricorda: allergie (`salute.ricorda.allergie`) | scrittura | da fare | fattibile, da implementare |
| 2377 | Registra: allergie (`salute.registra.allergie`) | scrittura | da fare | fattibile, da implementare |
| 2378 | Spiega: allergie (`salute.spiega.allergie`) | lettura | da fare | fattibile, da implementare |
| 2379 | Riassumi: allergie (`salute.riassumi.allergie`) | lettura | da fare | fattibile, da implementare |
| 2380 | Prepara: allergie (`salute.prepara.allergie`) | scrittura | da fare | fattibile, da implementare |
| 2381 | Ricorda: vaccinazioni (`salute.ricorda.vaccinazioni`) | scrittura | da fare | fattibile, da implementare |
| 2382 | Registra: vaccinazioni (`salute.registra.vaccinazioni`) | scrittura | da fare | fattibile, da implementare |
| 2383 | Spiega: vaccinazioni (`salute.spiega.vaccinazioni`) | lettura | da fare | fattibile, da implementare |
| 2384 | Riassumi: vaccinazioni (`salute.riassumi.vaccinazioni`) | lettura | da fare | fattibile, da implementare |
| 2385 | Prepara: vaccinazioni (`salute.prepara.vaccinazioni`) | scrittura | da fare | fattibile, da implementare |
| 2386 | Ricorda: esami del sangue (`salute.ricorda.esami`) | scrittura | da fare | fattibile, da implementare |
| 2387 | Registra: esami del sangue (`salute.registra.esami`) | scrittura | da fare | fattibile, da implementare |
| 2388 | Spiega: esami del sangue (`salute.spiega.esami`) | lettura | da fare | fattibile, da implementare |
| 2389 | Riassumi: esami del sangue (`salute.riassumi.esami`) | lettura | da fare | fattibile, da implementare |
| 2390 | Prepara: esami del sangue (`salute.prepara.esami`) | scrittura | da fare | fattibile, da implementare |
| 2391 | Ricorda: ricette mediche (`salute.ricorda.ricette_mediche`) | scrittura | da fare | fattibile, da implementare |
| 2392 | Registra: ricette mediche (`salute.registra.ricette_mediche`) | scrittura | da fare | fattibile, da implementare |
| 2393 | Spiega: ricette mediche (`salute.spiega.ricette_mediche`) | lettura | da fare | fattibile, da implementare |
| 2394 | Riassumi: ricette mediche (`salute.riassumi.ricette_mediche`) | lettura | da fare | fattibile, da implementare |
| 2395 | Prepara: ricette mediche (`salute.prepara.ricette_mediche`) | scrittura | da fare | fattibile, da implementare |
| 2396 | Ricorda: contatti dei medici (`salute.ricorda.contatti_medici`) | scrittura | da fare | fattibile, da implementare |
| 2397 | Registra: contatti dei medici (`salute.registra.contatti_medici`) | scrittura | da fare | fattibile, da implementare |
| 2398 | Spiega: contatti dei medici (`salute.spiega.contatti_medici`) | lettura | da fare | fattibile, da implementare |
| 2399 | Riassumi: contatti dei medici (`salute.riassumi.contatti_medici`) | lettura | da fare | fattibile, da implementare |
| 2400 | Prepara: contatti dei medici (`salute.prepara.contatti_medici`) | scrittura | da fare | fattibile, da implementare |

## Mente e psicologia

| # | Skill | Permesso | Stato | Motivo / nota |
|---:|---|---|---|---|
| 2401 | Spiega: emozioni (`psicologia.spiega.emozioni`) | lettura | da fare | fattibile, da implementare |
| 2402 | Riassumi: emozioni (`psicologia.riassumi.emozioni`) | lettura | da fare | fattibile, da implementare |
| 2403 | Consiglia: emozioni (`psicologia.consiglia.emozioni`) | scrittura | da fare | fattibile, da implementare |
| 2404 | Registra: emozioni (`psicologia.registra.emozioni`) | scrittura | da fare | fattibile, da implementare |
| 2405 | Proponi esercizi su: emozioni (`psicologia.esercita.emozioni`) | scrittura | da fare | fattibile, da implementare |
| 2406 | Spiega: stress (`psicologia.spiega.stress`) | lettura | da fare | fattibile, da implementare |
| 2407 | Riassumi: stress (`psicologia.riassumi.stress`) | lettura | da fare | fattibile, da implementare |
| 2408 | Consiglia: stress (`psicologia.consiglia.stress`) | scrittura | da fare | fattibile, da implementare |
| 2409 | Registra: stress (`psicologia.registra.stress`) | scrittura | da fare | fattibile, da implementare |
| 2410 | Proponi esercizi su: stress (`psicologia.esercita.stress`) | scrittura | da fare | fattibile, da implementare |
| 2411 | Spiega: ansia (`psicologia.spiega.ansia`) | lettura | da fare | fattibile, da implementare |
| 2412 | Riassumi: ansia (`psicologia.riassumi.ansia`) | lettura | da fare | fattibile, da implementare |
| 2413 | Consiglia: ansia (`psicologia.consiglia.ansia`) | scrittura | da fare | fattibile, da implementare |
| 2414 | Registra: ansia (`psicologia.registra.ansia`) | scrittura | da fare | fattibile, da implementare |
| 2415 | Proponi esercizi su: ansia (`psicologia.esercita.ansia`) | scrittura | da fare | fattibile, da implementare |
| 2416 | Spiega: motivazione (`psicologia.spiega.motivazione`) | lettura | da fare | fattibile, da implementare |
| 2417 | Riassumi: motivazione (`psicologia.riassumi.motivazione`) | lettura | da fare | fattibile, da implementare |
| 2418 | Consiglia: motivazione (`psicologia.consiglia.motivazione`) | scrittura | da fare | fattibile, da implementare |
| 2419 | Registra: motivazione (`psicologia.registra.motivazione`) | scrittura | da fare | fattibile, da implementare |
| 2420 | Proponi esercizi su: motivazione (`psicologia.esercita.motivazione`) | scrittura | da fare | fattibile, da implementare |
| 2421 | Spiega: abitudini mentali (`psicologia.spiega.abitudini_mentali`) | lettura | da fare | fattibile, da implementare |
| 2422 | Riassumi: abitudini mentali (`psicologia.riassumi.abitudini_mentali`) | lettura | da fare | fattibile, da implementare |
| 2423 | Consiglia: abitudini mentali (`psicologia.consiglia.abitudini_mentali`) | scrittura | da fare | fattibile, da implementare |
| 2424 | Registra: abitudini mentali (`psicologia.registra.abitudini_mentali`) | scrittura | da fare | fattibile, da implementare |
| 2425 | Proponi esercizi su: abitudini mentali (`psicologia.esercita.abitudini_mentali`) | scrittura | da fare | fattibile, da implementare |
| 2426 | Spiega: meditazione (`psicologia.spiega.meditazione`) | lettura | da fare | fattibile, da implementare |
| 2427 | Riassumi: meditazione (`psicologia.riassumi.meditazione`) | lettura | da fare | fattibile, da implementare |
| 2428 | Consiglia: meditazione (`psicologia.consiglia.meditazione`) | scrittura | da fare | fattibile, da implementare |
| 2429 | Registra: meditazione (`psicologia.registra.meditazione`) | scrittura | da fare | fattibile, da implementare |
| 2430 | Proponi esercizi su: meditazione (`psicologia.esercita.meditazione`) | scrittura | da fare | fattibile, da implementare |
| 2431 | Spiega: respirazione (`psicologia.spiega.respirazione`) | lettura | da fare | fattibile, da implementare |
| 2432 | Riassumi: respirazione (`psicologia.riassumi.respirazione`) | lettura | da fare | fattibile, da implementare |
| 2433 | Consiglia: respirazione (`psicologia.consiglia.respirazione`) | scrittura | da fare | fattibile, da implementare |
| 2434 | Registra: respirazione (`psicologia.registra.respirazione`) | scrittura | da fare | fattibile, da implementare |
| 2435 | Proponi esercizi su: respirazione (`psicologia.esercita.respirazione`) | scrittura | da fare | fattibile, da implementare |
| 2436 | Spiega: relazioni (`psicologia.spiega.relazioni`) | lettura | da fare | fattibile, da implementare |
| 2437 | Riassumi: relazioni (`psicologia.riassumi.relazioni`) | lettura | da fare | fattibile, da implementare |
| 2438 | Consiglia: relazioni (`psicologia.consiglia.relazioni`) | scrittura | da fare | fattibile, da implementare |
| 2439 | Registra: relazioni (`psicologia.registra.relazioni`) | scrittura | da fare | fattibile, da implementare |
| 2440 | Proponi esercizi su: relazioni (`psicologia.esercita.relazioni`) | scrittura | da fare | fattibile, da implementare |
| 2441 | Spiega: autostima (`psicologia.spiega.autostima`) | lettura | da fare | fattibile, da implementare |
| 2442 | Riassumi: autostima (`psicologia.riassumi.autostima`) | lettura | da fare | fattibile, da implementare |
| 2443 | Consiglia: autostima (`psicologia.consiglia.autostima`) | scrittura | da fare | fattibile, da implementare |
| 2444 | Registra: autostima (`psicologia.registra.autostima`) | scrittura | da fare | fattibile, da implementare |
| 2445 | Proponi esercizi su: autostima (`psicologia.esercita.autostima`) | scrittura | da fare | fattibile, da implementare |
| 2446 | Spiega: journaling (`psicologia.spiega.journaling`) | lettura | da fare | fattibile, da implementare |
| 2447 | Riassumi: journaling (`psicologia.riassumi.journaling`) | lettura | da fare | fattibile, da implementare |
| 2448 | Consiglia: journaling (`psicologia.consiglia.journaling`) | scrittura | da fare | fattibile, da implementare |
| 2449 | Registra: journaling (`psicologia.registra.journaling`) | scrittura | da fare | fattibile, da implementare |
| 2450 | Proponi esercizi su: journaling (`psicologia.esercita.journaling`) | scrittura | da fare | fattibile, da implementare |

## Filosofia e pensiero

| # | Skill | Permesso | Stato | Motivo / nota |
|---:|---|---|---|---|
| 2451 | Spiega: filosofi (`filosofia.spiega.filosofi`) | lettura | da fare | fattibile, da implementare |
| 2452 | Confronta: filosofi (`filosofia.confronta.filosofi`) | lettura | da fare | fattibile, da implementare |
| 2453 | Riassumi: filosofi (`filosofia.riassumi.filosofi`) | lettura | da fare | fattibile, da implementare |
| 2454 | Cita: filosofi (`filosofia.cita.filosofi`) | lettura | da fare | fattibile, da implementare |
| 2455 | Studia: filosofi (`filosofia.studia.filosofi`) | lettura | da fare | fattibile, da implementare |
| 2456 | Spiega: scuole filosofiche (`filosofia.spiega.scuole`) | lettura | da fare | fattibile, da implementare |
| 2457 | Confronta: scuole filosofiche (`filosofia.confronta.scuole`) | lettura | da fare | fattibile, da implementare |
| 2458 | Riassumi: scuole filosofiche (`filosofia.riassumi.scuole`) | lettura | da fare | fattibile, da implementare |
| 2459 | Cita: scuole filosofiche (`filosofia.cita.scuole`) | lettura | da fare | fattibile, da implementare |
| 2460 | Studia: scuole filosofiche (`filosofia.studia.scuole`) | lettura | da fare | fattibile, da implementare |
| 2461 | Spiega: etica (`filosofia.spiega.etica`) | lettura | da fare | fattibile, da implementare |
| 2462 | Confronta: etica (`filosofia.confronta.etica`) | lettura | da fare | fattibile, da implementare |
| 2463 | Riassumi: etica (`filosofia.riassumi.etica`) | lettura | da fare | fattibile, da implementare |
| 2464 | Cita: etica (`filosofia.cita.etica`) | lettura | da fare | fattibile, da implementare |
| 2465 | Studia: etica (`filosofia.studia.etica`) | lettura | da fare | fattibile, da implementare |
| 2466 | Spiega: logica (`filosofia.spiega.logica`) | lettura | da fare | fattibile, da implementare |
| 2467 | Confronta: logica (`filosofia.confronta.logica`) | lettura | da fare | fattibile, da implementare |
| 2468 | Riassumi: logica (`filosofia.riassumi.logica`) | lettura | da fare | fattibile, da implementare |
| 2469 | Cita: logica (`filosofia.cita.logica`) | lettura | da fare | fattibile, da implementare |
| 2470 | Studia: logica (`filosofia.studia.logica`) | lettura | da fare | fattibile, da implementare |
| 2471 | Spiega: metafisica (`filosofia.spiega.metafisica`) | lettura | da fare | fattibile, da implementare |
| 2472 | Confronta: metafisica (`filosofia.confronta.metafisica`) | lettura | da fare | fattibile, da implementare |
| 2473 | Riassumi: metafisica (`filosofia.riassumi.metafisica`) | lettura | da fare | fattibile, da implementare |
| 2474 | Cita: metafisica (`filosofia.cita.metafisica`) | lettura | da fare | fattibile, da implementare |
| 2475 | Studia: metafisica (`filosofia.studia.metafisica`) | lettura | da fare | fattibile, da implementare |
| 2476 | Spiega: filosofia politica (`filosofia.spiega.politica_filosofia`) | lettura | da fare | fattibile, da implementare |
| 2477 | Confronta: filosofia politica (`filosofia.confronta.politica_filosofia`) | lettura | da fare | fattibile, da implementare |
| 2478 | Riassumi: filosofia politica (`filosofia.riassumi.politica_filosofia`) | lettura | da fare | fattibile, da implementare |
| 2479 | Cita: filosofia politica (`filosofia.cita.politica_filosofia`) | lettura | da fare | fattibile, da implementare |
| 2480 | Studia: filosofia politica (`filosofia.studia.politica_filosofia`) | lettura | da fare | fattibile, da implementare |
| 2481 | Spiega: esistenzialismo (`filosofia.spiega.esistenzialismo`) | lettura | da fare | fattibile, da implementare |
| 2482 | Confronta: esistenzialismo (`filosofia.confronta.esistenzialismo`) | lettura | da fare | fattibile, da implementare |
| 2483 | Riassumi: esistenzialismo (`filosofia.riassumi.esistenzialismo`) | lettura | da fare | fattibile, da implementare |
| 2484 | Cita: esistenzialismo (`filosofia.cita.esistenzialismo`) | lettura | da fare | fattibile, da implementare |
| 2485 | Studia: esistenzialismo (`filosofia.studia.esistenzialismo`) | lettura | da fare | fattibile, da implementare |
| 2486 | Spiega: stoicismo (`filosofia.spiega.stoicismo`) | lettura | da fare | fattibile, da implementare |
| 2487 | Confronta: stoicismo (`filosofia.confronta.stoicismo`) | lettura | da fare | fattibile, da implementare |
| 2488 | Riassumi: stoicismo (`filosofia.riassumi.stoicismo`) | lettura | da fare | fattibile, da implementare |
| 2489 | Cita: stoicismo (`filosofia.cita.stoicismo`) | lettura | da fare | fattibile, da implementare |
| 2490 | Studia: stoicismo (`filosofia.studia.stoicismo`) | lettura | da fare | fattibile, da implementare |
| 2491 | Spiega: testi filosofici (`filosofia.spiega.testi_filosofici`) | lettura | da fare | fattibile, da implementare |
| 2492 | Confronta: testi filosofici (`filosofia.confronta.testi_filosofici`) | lettura | da fare | fattibile, da implementare |
| 2493 | Riassumi: testi filosofici (`filosofia.riassumi.testi_filosofici`) | lettura | da fare | fattibile, da implementare |
| 2494 | Cita: testi filosofici (`filosofia.cita.testi_filosofici`) | lettura | da fare | fattibile, da implementare |
| 2495 | Studia: testi filosofici (`filosofia.studia.testi_filosofici`) | lettura | da fare | fattibile, da implementare |
| 2496 | Spiega: domande filosofiche (`filosofia.spiega.domande`) | lettura | da fare | fattibile, da implementare |
| 2497 | Confronta: domande filosofiche (`filosofia.confronta.domande`) | lettura | da fare | fattibile, da implementare |
| 2498 | Riassumi: domande filosofiche (`filosofia.riassumi.domande`) | lettura | da fare | fattibile, da implementare |
| 2499 | Cita: domande filosofiche (`filosofia.cita.domande`) | lettura | da fare | fattibile, da implementare |
| 2500 | Studia: domande filosofiche (`filosofia.studia.domande`) | lettura | da fare | fattibile, da implementare |

## Scienza e spazio

| # | Skill | Permesso | Stato | Motivo / nota |
|---:|---|---|---|---|
| 2501 | Spiega: astronomia (`scienza.spiega.astronomia`) | lettura | da fare | fattibile, da implementare |
| 2502 | Riassumi: astronomia (`scienza.riassumi.astronomia`) | lettura | da fare | fattibile, da implementare |
| 2503 | Cerca: astronomia (`scienza.cerca.astronomia`) | lettura | da fare | fattibile, da implementare |
| 2504 | Confronta: astronomia (`scienza.confronta.astronomia`) | lettura | da fare | fattibile, da implementare |
| 2505 | Crea un quiz su: astronomia (`scienza.quiz.astronomia`) | scrittura | da fare | fattibile, da implementare |
| 2506 | Spiega: pianeti (`scienza.spiega.pianeti`) | lettura | da fare | fattibile, da implementare |
| 2507 | Riassumi: pianeti (`scienza.riassumi.pianeti`) | lettura | da fare | fattibile, da implementare |
| 2508 | Cerca: pianeti (`scienza.cerca.pianeti`) | lettura | da fare | fattibile, da implementare |
| 2509 | Confronta: pianeti (`scienza.confronta.pianeti`) | lettura | da fare | fattibile, da implementare |
| 2510 | Crea un quiz su: pianeti (`scienza.quiz.pianeti`) | scrittura | da fare | fattibile, da implementare |
| 2511 | Spiega: stelle (`scienza.spiega.stelle`) | lettura | da fare | fattibile, da implementare |
| 2512 | Riassumi: stelle (`scienza.riassumi.stelle`) | lettura | da fare | fattibile, da implementare |
| 2513 | Cerca: stelle (`scienza.cerca.stelle`) | lettura | da fare | fattibile, da implementare |
| 2514 | Confronta: stelle (`scienza.confronta.stelle`) | lettura | da fare | fattibile, da implementare |
| 2515 | Crea un quiz su: stelle (`scienza.quiz.stelle`) | scrittura | da fare | fattibile, da implementare |
| 2516 | Spiega: fisica (`scienza.spiega.fisica`) | lettura | da fare | fattibile, da implementare |
| 2517 | Riassumi: fisica (`scienza.riassumi.fisica`) | lettura | da fare | fattibile, da implementare |
| 2518 | Cerca: fisica (`scienza.cerca.fisica`) | lettura | da fare | fattibile, da implementare |
| 2519 | Confronta: fisica (`scienza.confronta.fisica`) | lettura | da fare | fattibile, da implementare |
| 2520 | Crea un quiz su: fisica (`scienza.quiz.fisica`) | scrittura | da fare | fattibile, da implementare |
| 2521 | Spiega: chimica (`scienza.spiega.chimica`) | lettura | da fare | fattibile, da implementare |
| 2522 | Riassumi: chimica (`scienza.riassumi.chimica`) | lettura | da fare | fattibile, da implementare |
| 2523 | Cerca: chimica (`scienza.cerca.chimica`) | lettura | da fare | fattibile, da implementare |
| 2524 | Confronta: chimica (`scienza.confronta.chimica`) | lettura | da fare | fattibile, da implementare |
| 2525 | Crea un quiz su: chimica (`scienza.quiz.chimica`) | scrittura | da fare | fattibile, da implementare |
| 2526 | Spiega: biologia (`scienza.spiega.biologia`) | lettura | da fare | fattibile, da implementare |
| 2527 | Riassumi: biologia (`scienza.riassumi.biologia`) | lettura | da fare | fattibile, da implementare |
| 2528 | Cerca: biologia (`scienza.cerca.biologia`) | lettura | da fare | fattibile, da implementare |
| 2529 | Confronta: biologia (`scienza.confronta.biologia`) | lettura | da fare | fattibile, da implementare |
| 2530 | Crea un quiz su: biologia (`scienza.quiz.biologia`) | scrittura | da fare | fattibile, da implementare |
| 2531 | Spiega: matematica (`scienza.spiega.matematica`) | lettura | da fare | fattibile, da implementare |
| 2532 | Riassumi: matematica (`scienza.riassumi.matematica`) | lettura | da fare | fattibile, da implementare |
| 2533 | Cerca: matematica (`scienza.cerca.matematica`) | lettura | da fare | fattibile, da implementare |
| 2534 | Confronta: matematica (`scienza.confronta.matematica`) | lettura | da fare | fattibile, da implementare |
| 2535 | Crea un quiz su: matematica (`scienza.quiz.matematica`) | scrittura | da fare | fattibile, da implementare |
| 2536 | Spiega: tecnologia (`scienza.spiega.tecnologia`) | lettura | da fare | fattibile, da implementare |
| 2537 | Riassumi: tecnologia (`scienza.riassumi.tecnologia`) | lettura | da fare | fattibile, da implementare |
| 2538 | Cerca: tecnologia (`scienza.cerca.tecnologia`) | lettura | da fare | fattibile, da implementare |
| 2539 | Confronta: tecnologia (`scienza.confronta.tecnologia`) | lettura | da fare | fattibile, da implementare |
| 2540 | Crea un quiz su: tecnologia (`scienza.quiz.tecnologia`) | scrittura | da fare | fattibile, da implementare |
| 2541 | Spiega: esperimenti (`scienza.spiega.esperimenti`) | lettura | da fare | fattibile, da implementare |
| 2542 | Riassumi: esperimenti (`scienza.riassumi.esperimenti`) | lettura | da fare | fattibile, da implementare |
| 2543 | Cerca: esperimenti (`scienza.cerca.esperimenti`) | lettura | da fare | fattibile, da implementare |
| 2544 | Confronta: esperimenti (`scienza.confronta.esperimenti`) | lettura | da fare | fattibile, da implementare |
| 2545 | Crea un quiz su: esperimenti (`scienza.quiz.esperimenti`) | scrittura | da fare | fattibile, da implementare |
| 2546 | Spiega: scoperte scientifiche (`scienza.spiega.scoperte`) | lettura | da fare | fattibile, da implementare |
| 2547 | Riassumi: scoperte scientifiche (`scienza.riassumi.scoperte`) | lettura | da fare | fattibile, da implementare |
| 2548 | Cerca: scoperte scientifiche (`scienza.cerca.scoperte`) | lettura | da fare | fattibile, da implementare |
| 2549 | Confronta: scoperte scientifiche (`scienza.confronta.scoperte`) | lettura | da fare | fattibile, da implementare |
| 2550 | Crea un quiz su: scoperte scientifiche (`scienza.quiz.scoperte`) | scrittura | da fare | fattibile, da implementare |

## Storia e civiltà

| # | Skill | Permesso | Stato | Motivo / nota |
|---:|---|---|---|---|
| 2551 | Spiega: antica Roma (`storia.spiega.antica_roma`) | lettura | da fare | fattibile, da implementare |
| 2552 | Riassumi: antica Roma (`storia.riassumi.antica_roma`) | lettura | da fare | fattibile, da implementare |
| 2553 | Confronta: antica Roma (`storia.confronta.antica_roma`) | lettura | da fare | fattibile, da implementare |
| 2554 | Cerca: antica Roma (`storia.cerca.antica_roma`) | lettura | da fare | fattibile, da implementare |
| 2555 | Crea una cronologia di: antica Roma (`storia.crea_timeline.antica_roma`) | scrittura | da fare | fattibile, da implementare |
| 2556 | Spiega: antica Grecia (`storia.spiega.antica_grecia`) | lettura | da fare | fattibile, da implementare |
| 2557 | Riassumi: antica Grecia (`storia.riassumi.antica_grecia`) | lettura | da fare | fattibile, da implementare |
| 2558 | Confronta: antica Grecia (`storia.confronta.antica_grecia`) | lettura | da fare | fattibile, da implementare |
| 2559 | Cerca: antica Grecia (`storia.cerca.antica_grecia`) | lettura | da fare | fattibile, da implementare |
| 2560 | Crea una cronologia di: antica Grecia (`storia.crea_timeline.antica_grecia`) | scrittura | da fare | fattibile, da implementare |
| 2561 | Spiega: Medioevo (`storia.spiega.medioevo`) | lettura | da fare | fattibile, da implementare |
| 2562 | Riassumi: Medioevo (`storia.riassumi.medioevo`) | lettura | da fare | fattibile, da implementare |
| 2563 | Confronta: Medioevo (`storia.confronta.medioevo`) | lettura | da fare | fattibile, da implementare |
| 2564 | Cerca: Medioevo (`storia.cerca.medioevo`) | lettura | da fare | fattibile, da implementare |
| 2565 | Crea una cronologia di: Medioevo (`storia.crea_timeline.medioevo`) | scrittura | da fare | fattibile, da implementare |
| 2566 | Spiega: Rinascimento (`storia.spiega.rinascimento`) | lettura | da fare | fattibile, da implementare |
| 2567 | Riassumi: Rinascimento (`storia.riassumi.rinascimento`) | lettura | da fare | fattibile, da implementare |
| 2568 | Confronta: Rinascimento (`storia.confronta.rinascimento`) | lettura | da fare | fattibile, da implementare |
| 2569 | Cerca: Rinascimento (`storia.cerca.rinascimento`) | lettura | da fare | fattibile, da implementare |
| 2570 | Crea una cronologia di: Rinascimento (`storia.crea_timeline.rinascimento`) | scrittura | da fare | fattibile, da implementare |
| 2571 | Spiega: rivoluzioni (`storia.spiega.rivoluzioni`) | lettura | da fare | fattibile, da implementare |
| 2572 | Riassumi: rivoluzioni (`storia.riassumi.rivoluzioni`) | lettura | da fare | fattibile, da implementare |
| 2573 | Confronta: rivoluzioni (`storia.confronta.rivoluzioni`) | lettura | da fare | fattibile, da implementare |
| 2574 | Cerca: rivoluzioni (`storia.cerca.rivoluzioni`) | lettura | da fare | fattibile, da implementare |
| 2575 | Crea una cronologia di: rivoluzioni (`storia.crea_timeline.rivoluzioni`) | scrittura | da fare | fattibile, da implementare |
| 2576 | Spiega: guerre mondiali (`storia.spiega.guerre_mondiali`) | lettura | da fare | fattibile, da implementare |
| 2577 | Riassumi: guerre mondiali (`storia.riassumi.guerre_mondiali`) | lettura | da fare | fattibile, da implementare |
| 2578 | Confronta: guerre mondiali (`storia.confronta.guerre_mondiali`) | lettura | da fare | fattibile, da implementare |
| 2579 | Cerca: guerre mondiali (`storia.cerca.guerre_mondiali`) | lettura | da fare | fattibile, da implementare |
| 2580 | Crea una cronologia di: guerre mondiali (`storia.crea_timeline.guerre_mondiali`) | scrittura | da fare | fattibile, da implementare |
| 2581 | Spiega: imperi (`storia.spiega.imperi`) | lettura | da fare | fattibile, da implementare |
| 2582 | Riassumi: imperi (`storia.riassumi.imperi`) | lettura | da fare | fattibile, da implementare |
| 2583 | Confronta: imperi (`storia.confronta.imperi`) | lettura | da fare | fattibile, da implementare |
| 2584 | Cerca: imperi (`storia.cerca.imperi`) | lettura | da fare | fattibile, da implementare |
| 2585 | Crea una cronologia di: imperi (`storia.crea_timeline.imperi`) | scrittura | da fare | fattibile, da implementare |
| 2586 | Spiega: personaggi storici (`storia.spiega.personaggi_storici`) | lettura | da fare | fattibile, da implementare |
| 2587 | Riassumi: personaggi storici (`storia.riassumi.personaggi_storici`) | lettura | da fare | fattibile, da implementare |
| 2588 | Confronta: personaggi storici (`storia.confronta.personaggi_storici`) | lettura | da fare | fattibile, da implementare |
| 2589 | Cerca: personaggi storici (`storia.cerca.personaggi_storici`) | lettura | da fare | fattibile, da implementare |
| 2590 | Crea una cronologia di: personaggi storici (`storia.crea_timeline.personaggi_storici`) | scrittura | da fare | fattibile, da implementare |
| 2591 | Spiega: invenzioni (`storia.spiega.invenzioni`) | lettura | da fare | fattibile, da implementare |
| 2592 | Riassumi: invenzioni (`storia.riassumi.invenzioni`) | lettura | da fare | fattibile, da implementare |
| 2593 | Confronta: invenzioni (`storia.confronta.invenzioni`) | lettura | da fare | fattibile, da implementare |
| 2594 | Cerca: invenzioni (`storia.cerca.invenzioni`) | lettura | da fare | fattibile, da implementare |
| 2595 | Crea una cronologia di: invenzioni (`storia.crea_timeline.invenzioni`) | scrittura | da fare | fattibile, da implementare |
| 2596 | Spiega: civiltà antiche (`storia.spiega.civilta`) | lettura | da fare | fattibile, da implementare |
| 2597 | Riassumi: civiltà antiche (`storia.riassumi.civilta`) | lettura | da fare | fattibile, da implementare |
| 2598 | Confronta: civiltà antiche (`storia.confronta.civilta`) | lettura | da fare | fattibile, da implementare |
| 2599 | Cerca: civiltà antiche (`storia.cerca.civilta`) | lettura | da fare | fattibile, da implementare |
| 2600 | Crea una cronologia di: civiltà antiche (`storia.crea_timeline.civilta`) | scrittura | da fare | fattibile, da implementare |

## Geografia e luoghi

| # | Skill | Permesso | Stato | Motivo / nota |
|---:|---|---|---|---|
| 2601 | Spiega: continenti (`geografia.spiega.continenti`) | lettura | da fare | fattibile, da implementare |
| 2602 | Cerca: continenti (`geografia.cerca.continenti`) | lettura | da fare | fattibile, da implementare |
| 2603 | Confronta: continenti (`geografia.confronta.continenti`) | lettura | da fare | fattibile, da implementare |
| 2604 | Riassumi: continenti (`geografia.riassumi.continenti`) | lettura | da fare | fattibile, da implementare |
| 2605 | Crea un quiz su: continenti (`geografia.quiz.continenti`) | scrittura | da fare | fattibile, da implementare |
| 2606 | Spiega: oceani (`geografia.spiega.oceani`) | lettura | da fare | fattibile, da implementare |
| 2607 | Cerca: oceani (`geografia.cerca.oceani`) | lettura | da fare | fattibile, da implementare |
| 2608 | Confronta: oceani (`geografia.confronta.oceani`) | lettura | da fare | fattibile, da implementare |
| 2609 | Riassumi: oceani (`geografia.riassumi.oceani`) | lettura | da fare | fattibile, da implementare |
| 2610 | Crea un quiz su: oceani (`geografia.quiz.oceani`) | scrittura | da fare | fattibile, da implementare |
| 2611 | Spiega: montagne (`geografia.spiega.montagne`) | lettura | da fare | fattibile, da implementare |
| 2612 | Cerca: montagne (`geografia.cerca.montagne`) | lettura | da fare | fattibile, da implementare |
| 2613 | Confronta: montagne (`geografia.confronta.montagne`) | lettura | da fare | fattibile, da implementare |
| 2614 | Riassumi: montagne (`geografia.riassumi.montagne`) | lettura | da fare | fattibile, da implementare |
| 2615 | Crea un quiz su: montagne (`geografia.quiz.montagne`) | scrittura | da fare | fattibile, da implementare |
| 2616 | Spiega: fiumi (`geografia.spiega.fiumi`) | lettura | da fare | fattibile, da implementare |
| 2617 | Cerca: fiumi (`geografia.cerca.fiumi`) | lettura | da fare | fattibile, da implementare |
| 2618 | Confronta: fiumi (`geografia.confronta.fiumi`) | lettura | da fare | fattibile, da implementare |
| 2619 | Riassumi: fiumi (`geografia.riassumi.fiumi`) | lettura | da fare | fattibile, da implementare |
| 2620 | Crea un quiz su: fiumi (`geografia.quiz.fiumi`) | scrittura | da fare | fattibile, da implementare |
| 2621 | Spiega: capitali (`geografia.spiega.capitali`) | lettura | da fare | fattibile, da implementare |
| 2622 | Cerca: capitali (`geografia.cerca.capitali`) | lettura | da fare | fattibile, da implementare |
| 2623 | Confronta: capitali (`geografia.confronta.capitali`) | lettura | da fare | fattibile, da implementare |
| 2624 | Riassumi: capitali (`geografia.riassumi.capitali`) | lettura | da fare | fattibile, da implementare |
| 2625 | Crea un quiz su: capitali (`geografia.quiz.capitali`) | scrittura | da fare | fattibile, da implementare |
| 2626 | Spiega: bandiere (`geografia.spiega.bandiere`) | lettura | da fare | fattibile, da implementare |
| 2627 | Cerca: bandiere (`geografia.cerca.bandiere`) | lettura | da fare | fattibile, da implementare |
| 2628 | Confronta: bandiere (`geografia.confronta.bandiere`) | lettura | da fare | fattibile, da implementare |
| 2629 | Riassumi: bandiere (`geografia.riassumi.bandiere`) | lettura | da fare | fattibile, da implementare |
| 2630 | Crea un quiz su: bandiere (`geografia.quiz.bandiere`) | scrittura | da fare | fattibile, da implementare |
| 2631 | Spiega: climi (`geografia.spiega.climi`) | lettura | da fare | fattibile, da implementare |
| 2632 | Cerca: climi (`geografia.cerca.climi`) | lettura | da fare | fattibile, da implementare |
| 2633 | Confronta: climi (`geografia.confronta.climi`) | lettura | da fare | fattibile, da implementare |
| 2634 | Riassumi: climi (`geografia.riassumi.climi`) | lettura | da fare | fattibile, da implementare |
| 2635 | Crea un quiz su: climi (`geografia.quiz.climi`) | scrittura | da fare | fattibile, da implementare |
| 2636 | Spiega: popolazione (`geografia.spiega.popolazione`) | lettura | da fare | fattibile, da implementare |
| 2637 | Cerca: popolazione (`geografia.cerca.popolazione`) | lettura | da fare | fattibile, da implementare |
| 2638 | Confronta: popolazione (`geografia.confronta.popolazione`) | lettura | da fare | fattibile, da implementare |
| 2639 | Riassumi: popolazione (`geografia.riassumi.popolazione`) | lettura | da fare | fattibile, da implementare |
| 2640 | Crea un quiz su: popolazione (`geografia.quiz.popolazione`) | scrittura | da fare | fattibile, da implementare |
| 2641 | Spiega: confini (`geografia.spiega.confini`) | lettura | da fare | fattibile, da implementare |
| 2642 | Cerca: confini (`geografia.cerca.confini`) | lettura | da fare | fattibile, da implementare |
| 2643 | Confronta: confini (`geografia.confronta.confini`) | lettura | da fare | fattibile, da implementare |
| 2644 | Riassumi: confini (`geografia.riassumi.confini`) | lettura | da fare | fattibile, da implementare |
| 2645 | Crea un quiz su: confini (`geografia.quiz.confini`) | scrittura | da fare | fattibile, da implementare |
| 2646 | Spiega: curiosità geografiche (`geografia.spiega.curiosita`) | lettura | da fare | fattibile, da implementare |
| 2647 | Cerca: curiosità geografiche (`geografia.cerca.curiosita`) | lettura | da fare | fattibile, da implementare |
| 2648 | Confronta: curiosità geografiche (`geografia.confronta.curiosita`) | lettura | da fare | fattibile, da implementare |
| 2649 | Riassumi: curiosità geografiche (`geografia.riassumi.curiosita`) | lettura | da fare | fattibile, da implementare |
| 2650 | Crea un quiz su: curiosità geografiche (`geografia.quiz.curiosita`) | scrittura | da fare | fattibile, da implementare |

## Politica e istituzioni

| # | Skill | Permesso | Stato | Motivo / nota |
|---:|---|---|---|---|
| 2651 | Spiega: elezioni (`politica.spiega.elezioni`) | lettura | da fare | fattibile, da implementare |
| 2652 | Riassumi: elezioni (`politica.riassumi.elezioni`) | lettura | da fare | fattibile, da implementare |
| 2653 | Cerca: elezioni (`politica.cerca.elezioni`) | lettura | da fare | fattibile, da implementare |
| 2654 | Confronta: elezioni (`politica.confronta.elezioni`) | lettura | da fare | fattibile, da implementare |
| 2655 | Prepara: elezioni (`politica.prepara.elezioni`) | scrittura | da fare | fattibile, da implementare |
| 2656 | Spiega: parlamento (`politica.spiega.parlamento`) | lettura | da fare | fattibile, da implementare |
| 2657 | Riassumi: parlamento (`politica.riassumi.parlamento`) | lettura | da fare | fattibile, da implementare |
| 2658 | Cerca: parlamento (`politica.cerca.parlamento`) | lettura | da fare | fattibile, da implementare |
| 2659 | Confronta: parlamento (`politica.confronta.parlamento`) | lettura | da fare | fattibile, da implementare |
| 2660 | Prepara: parlamento (`politica.prepara.parlamento`) | scrittura | da fare | fattibile, da implementare |
| 2661 | Spiega: leggi (`politica.spiega.leggi`) | lettura | da fare | fattibile, da implementare |
| 2662 | Riassumi: leggi (`politica.riassumi.leggi`) | lettura | da fare | fattibile, da implementare |
| 2663 | Cerca: leggi (`politica.cerca.leggi`) | lettura | da fare | fattibile, da implementare |
| 2664 | Confronta: leggi (`politica.confronta.leggi`) | lettura | da fare | fattibile, da implementare |
| 2665 | Prepara: leggi (`politica.prepara.leggi`) | scrittura | da fare | fattibile, da implementare |
| 2666 | Spiega: costituzione (`politica.spiega.costituzione`) | lettura | da fare | fattibile, da implementare |
| 2667 | Riassumi: costituzione (`politica.riassumi.costituzione`) | lettura | da fare | fattibile, da implementare |
| 2668 | Cerca: costituzione (`politica.cerca.costituzione`) | lettura | da fare | fattibile, da implementare |
| 2669 | Confronta: costituzione (`politica.confronta.costituzione`) | lettura | da fare | fattibile, da implementare |
| 2670 | Prepara: costituzione (`politica.prepara.costituzione`) | scrittura | da fare | fattibile, da implementare |
| 2671 | Spiega: partiti (`politica.spiega.partiti`) | lettura | da fare | fattibile, da implementare |
| 2672 | Riassumi: partiti (`politica.riassumi.partiti`) | lettura | da fare | fattibile, da implementare |
| 2673 | Cerca: partiti (`politica.cerca.partiti`) | lettura | da fare | fattibile, da implementare |
| 2674 | Confronta: partiti (`politica.confronta.partiti`) | lettura | da fare | fattibile, da implementare |
| 2675 | Prepara: partiti (`politica.prepara.partiti`) | scrittura | da fare | fattibile, da implementare |
| 2676 | Spiega: comuni (`politica.spiega.comuni`) | lettura | da fare | fattibile, da implementare |
| 2677 | Riassumi: comuni (`politica.riassumi.comuni`) | lettura | da fare | fattibile, da implementare |
| 2678 | Cerca: comuni (`politica.cerca.comuni`) | lettura | da fare | fattibile, da implementare |
| 2679 | Confronta: comuni (`politica.confronta.comuni`) | lettura | da fare | fattibile, da implementare |
| 2680 | Prepara: comuni (`politica.prepara.comuni`) | scrittura | da fare | fattibile, da implementare |
| 2681 | Spiega: regioni (`politica.spiega.regioni`) | lettura | da fare | fattibile, da implementare |
| 2682 | Riassumi: regioni (`politica.riassumi.regioni`) | lettura | da fare | fattibile, da implementare |
| 2683 | Cerca: regioni (`politica.cerca.regioni`) | lettura | da fare | fattibile, da implementare |
| 2684 | Confronta: regioni (`politica.confronta.regioni`) | lettura | da fare | fattibile, da implementare |
| 2685 | Prepara: regioni (`politica.prepara.regioni`) | scrittura | da fare | fattibile, da implementare |
| 2686 | Spiega: Unione Europea (`politica.spiega.unione_europea`) | lettura | da fare | fattibile, da implementare |
| 2687 | Riassumi: Unione Europea (`politica.riassumi.unione_europea`) | lettura | da fare | fattibile, da implementare |
| 2688 | Cerca: Unione Europea (`politica.cerca.unione_europea`) | lettura | da fare | fattibile, da implementare |
| 2689 | Confronta: Unione Europea (`politica.confronta.unione_europea`) | lettura | da fare | fattibile, da implementare |
| 2690 | Prepara: Unione Europea (`politica.prepara.unione_europea`) | scrittura | da fare | fattibile, da implementare |
| 2691 | Spiega: politica estera (`politica.spiega.politica_estera`) | lettura | da fare | fattibile, da implementare |
| 2692 | Riassumi: politica estera (`politica.riassumi.politica_estera`) | lettura | da fare | fattibile, da implementare |
| 2693 | Cerca: politica estera (`politica.cerca.politica_estera`) | lettura | da fare | fattibile, da implementare |
| 2694 | Confronta: politica estera (`politica.confronta.politica_estera`) | lettura | da fare | fattibile, da implementare |
| 2695 | Prepara: politica estera (`politica.prepara.politica_estera`) | scrittura | da fare | fattibile, da implementare |
| 2696 | Spiega: dibattiti (`politica.spiega.dibattiti`) | lettura | da fare | fattibile, da implementare |
| 2697 | Riassumi: dibattiti (`politica.riassumi.dibattiti`) | lettura | da fare | fattibile, da implementare |
| 2698 | Cerca: dibattiti (`politica.cerca.dibattiti`) | lettura | da fare | fattibile, da implementare |
| 2699 | Confronta: dibattiti (`politica.confronta.dibattiti`) | lettura | da fare | fattibile, da implementare |
| 2700 | Prepara: dibattiti (`politica.prepara.dibattiti`) | scrittura | da fare | fattibile, da implementare |

## Economia e lavoro

| # | Skill | Permesso | Stato | Motivo / nota |
|---:|---|---|---|---|
| 2701 | Spiega: PIL (`economia.spiega.pil`) | lettura | da fare | fattibile, da implementare |
| 2702 | Riassumi: PIL (`economia.riassumi.pil`) | lettura | da fare | fattibile, da implementare |
| 2703 | Analizza: PIL (`economia.analizza.pil`) | lettura | da fare | fattibile, da implementare |
| 2704 | Cerca: PIL (`economia.cerca.pil`) | lettura | da fare | fattibile, da implementare |
| 2705 | Prepara: PIL (`economia.prepara.pil`) | scrittura | da fare | fattibile, da implementare |
| 2706 | Spiega: inflazione (`economia.spiega.inflazione_economia`) | lettura | da fare | fattibile, da implementare |
| 2707 | Riassumi: inflazione (`economia.riassumi.inflazione_economia`) | lettura | da fare | fattibile, da implementare |
| 2708 | Analizza: inflazione (`economia.analizza.inflazione_economia`) | lettura | da fare | fattibile, da implementare |
| 2709 | Cerca: inflazione (`economia.cerca.inflazione_economia`) | lettura | da fare | fattibile, da implementare |
| 2710 | Prepara: inflazione (`economia.prepara.inflazione_economia`) | scrittura | da fare | fattibile, da implementare |
| 2711 | Spiega: lavoro (`economia.spiega.lavoro`) | lettura | da fare | fattibile, da implementare |
| 2712 | Riassumi: lavoro (`economia.riassumi.lavoro`) | lettura | da fare | fattibile, da implementare |
| 2713 | Analizza: lavoro (`economia.analizza.lavoro`) | lettura | da fare | fattibile, da implementare |
| 2714 | Cerca: lavoro (`economia.cerca.lavoro`) | lettura | da fare | fattibile, da implementare |
| 2715 | Prepara: lavoro (`economia.prepara.lavoro`) | scrittura | da fare | fattibile, da implementare |
| 2716 | Spiega: contratti di lavoro (`economia.spiega.contratti_lavoro`) | lettura | da fare | fattibile, da implementare |
| 2717 | Riassumi: contratti di lavoro (`economia.riassumi.contratti_lavoro`) | lettura | da fare | fattibile, da implementare |
| 2718 | Analizza: contratti di lavoro (`economia.analizza.contratti_lavoro`) | lettura | da fare | fattibile, da implementare |
| 2719 | Cerca: contratti di lavoro (`economia.cerca.contratti_lavoro`) | lettura | da fare | fattibile, da implementare |
| 2720 | Prepara: contratti di lavoro (`economia.prepara.contratti_lavoro`) | scrittura | da fare | fattibile, da implementare |
| 2721 | Spiega: curriculum (`economia.spiega.curriculum`) | lettura | da fare | fattibile, da implementare |
| 2722 | Riassumi: curriculum (`economia.riassumi.curriculum`) | lettura | da fare | fattibile, da implementare |
| 2723 | Analizza: curriculum (`economia.analizza.curriculum`) | lettura | da fare | fattibile, da implementare |
| 2724 | Cerca: curriculum (`economia.cerca.curriculum`) | lettura | da fare | fattibile, da implementare |
| 2725 | Prepara: curriculum (`economia.prepara.curriculum`) | scrittura | da fare | fattibile, da implementare |
| 2726 | Spiega: colloqui (`economia.spiega.colloqui`) | lettura | da fare | fattibile, da implementare |
| 2727 | Riassumi: colloqui (`economia.riassumi.colloqui`) | lettura | da fare | fattibile, da implementare |
| 2728 | Analizza: colloqui (`economia.analizza.colloqui`) | lettura | da fare | fattibile, da implementare |
| 2729 | Cerca: colloqui (`economia.cerca.colloqui`) | lettura | da fare | fattibile, da implementare |
| 2730 | Prepara: colloqui (`economia.prepara.colloqui`) | scrittura | da fare | fattibile, da implementare |
| 2731 | Spiega: tasse (`economia.spiega.tasse`) | lettura | da fare | fattibile, da implementare |
| 2732 | Riassumi: tasse (`economia.riassumi.tasse`) | lettura | da fare | fattibile, da implementare |
| 2733 | Analizza: tasse (`economia.analizza.tasse`) | lettura | da fare | fattibile, da implementare |
| 2734 | Cerca: tasse (`economia.cerca.tasse`) | lettura | da fare | fattibile, da implementare |
| 2735 | Prepara: tasse (`economia.prepara.tasse`) | scrittura | da fare | fattibile, da implementare |
| 2736 | Spiega: mutui (`economia.spiega.mutui`) | lettura | da fare | fattibile, da implementare |
| 2737 | Riassumi: mutui (`economia.riassumi.mutui`) | lettura | da fare | fattibile, da implementare |
| 2738 | Analizza: mutui (`economia.analizza.mutui`) | lettura | da fare | fattibile, da implementare |
| 2739 | Cerca: mutui (`economia.cerca.mutui`) | lettura | da fare | fattibile, da implementare |
| 2740 | Prepara: mutui (`economia.prepara.mutui`) | scrittura | da fare | fattibile, da implementare |
| 2741 | Spiega: investimenti (`economia.spiega.investimenti`) | lettura | da fare | fattibile, da implementare |
| 2742 | Riassumi: investimenti (`economia.riassumi.investimenti`) | lettura | da fare | fattibile, da implementare |
| 2743 | Analizza: investimenti (`economia.analizza.investimenti`) | lettura | da fare | fattibile, da implementare |
| 2744 | Cerca: investimenti (`economia.cerca.investimenti`) | lettura | da fare | fattibile, da implementare |
| 2745 | Prepara: investimenti (`economia.prepara.investimenti`) | scrittura | da fare | fattibile, da implementare |
| 2746 | Spiega: mercato del lavoro (`economia.spiega.mercato_lavoro`) | lettura | da fare | fattibile, da implementare |
| 2747 | Riassumi: mercato del lavoro (`economia.riassumi.mercato_lavoro`) | lettura | da fare | fattibile, da implementare |
| 2748 | Analizza: mercato del lavoro (`economia.analizza.mercato_lavoro`) | lettura | da fare | fattibile, da implementare |
| 2749 | Cerca: mercato del lavoro (`economia.cerca.mercato_lavoro`) | lettura | da fare | fattibile, da implementare |
| 2750 | Prepara: mercato del lavoro (`economia.prepara.mercato_lavoro`) | scrittura | da fare | fattibile, da implementare |

## Banca e pagamenti

| # | Skill | Permesso | Stato | Motivo / nota |
|---:|---|---|---|---|
| 2751 | Controlla: conto corrente (`banca.controlla.conto_corrente`) | lettura | da fare | fattibile, da implementare |
| 2752 | Registra: conto corrente (`banca.registra.conto_corrente`) | scrittura | da fare | fattibile, da implementare |
| 2753 | Ricorda: conto corrente (`banca.ricorda.conto_corrente`) | scrittura | da fare | fattibile, da implementare |
| 2754 | Calcola: conto corrente (`banca.calcola.conto_corrente`) | lettura | da fare | fattibile, da implementare |
| 2755 | Prepara: conto corrente (`banca.prepara.conto_corrente`) | scrittura | da fare | fattibile, da implementare |
| 2756 | Controlla: bonifici (`banca.controlla.bonifici`) | lettura | da fare | fattibile, da implementare |
| 2757 | Registra: bonifici (`banca.registra.bonifici`) | scrittura | da fare | fattibile, da implementare |
| 2758 | Ricorda: bonifici (`banca.ricorda.bonifici`) | scrittura | da fare | fattibile, da implementare |
| 2759 | Calcola: bonifici (`banca.calcola.bonifici`) | lettura | da fare | fattibile, da implementare |
| 2760 | Prepara: bonifici (`banca.prepara.bonifici`) | scrittura | da fare | fattibile, da implementare |
| 2761 | Controlla: carte di pagamento (`banca.controlla.carte`) | lettura | da fare | fattibile, da implementare |
| 2762 | Registra: carte di pagamento (`banca.registra.carte`) | scrittura | da fare | fattibile, da implementare |
| 2763 | Ricorda: carte di pagamento (`banca.ricorda.carte`) | scrittura | da fare | fattibile, da implementare |
| 2764 | Calcola: carte di pagamento (`banca.calcola.carte`) | lettura | da fare | fattibile, da implementare |
| 2765 | Prepara: carte di pagamento (`banca.prepara.carte`) | scrittura | da fare | fattibile, da implementare |
| 2766 | Controlla: prelievi (`banca.controlla.prelievi`) | lettura | da fare | fattibile, da implementare |
| 2767 | Registra: prelievi (`banca.registra.prelievi`) | scrittura | da fare | fattibile, da implementare |
| 2768 | Ricorda: prelievi (`banca.ricorda.prelievi`) | scrittura | da fare | fattibile, da implementare |
| 2769 | Calcola: prelievi (`banca.calcola.prelievi`) | lettura | da fare | fattibile, da implementare |
| 2770 | Prepara: prelievi (`banca.prepara.prelievi`) | scrittura | da fare | fattibile, da implementare |
| 2771 | Controlla: commissioni (`banca.controlla.commissioni`) | lettura | da fare | fattibile, da implementare |
| 2772 | Registra: commissioni (`banca.registra.commissioni`) | scrittura | da fare | fattibile, da implementare |
| 2773 | Ricorda: commissioni (`banca.ricorda.commissioni`) | scrittura | da fare | fattibile, da implementare |
| 2774 | Calcola: commissioni (`banca.calcola.commissioni`) | lettura | da fare | fattibile, da implementare |
| 2775 | Prepara: commissioni (`banca.prepara.commissioni`) | scrittura | da fare | fattibile, da implementare |
| 2776 | Controlla: interessi (`banca.controlla.interessi`) | lettura | da fare | fattibile, da implementare |
| 2777 | Registra: interessi (`banca.registra.interessi`) | scrittura | da fare | fattibile, da implementare |
| 2778 | Ricorda: interessi (`banca.ricorda.interessi`) | scrittura | da fare | fattibile, da implementare |
| 2779 | Calcola: interessi (`banca.calcola.interessi`) | lettura | da fare | fattibile, da implementare |
| 2780 | Prepara: interessi (`banca.prepara.interessi`) | scrittura | da fare | fattibile, da implementare |
| 2781 | Controlla: scadenze di pagamento (`banca.controlla.scadenze_pagamenti`) | lettura | da fare | fattibile, da implementare |
| 2782 | Registra: scadenze di pagamento (`banca.registra.scadenze_pagamenti`) | scrittura | da fare | fattibile, da implementare |
| 2783 | Ricorda: scadenze di pagamento (`banca.ricorda.scadenze_pagamenti`) | scrittura | da fare | fattibile, da implementare |
| 2784 | Calcola: scadenze di pagamento (`banca.calcola.scadenze_pagamenti`) | lettura | da fare | fattibile, da implementare |
| 2785 | Prepara: scadenze di pagamento (`banca.prepara.scadenze_pagamenti`) | scrittura | da fare | fattibile, da implementare |
| 2786 | Controlla: abbonamenti bancari (`banca.controlla.abbonamenti_banca`) | lettura | da fare | fattibile, da implementare |
| 2787 | Registra: abbonamenti bancari (`banca.registra.abbonamenti_banca`) | scrittura | da fare | fattibile, da implementare |
| 2788 | Ricorda: abbonamenti bancari (`banca.ricorda.abbonamenti_banca`) | scrittura | da fare | fattibile, da implementare |
| 2789 | Calcola: abbonamenti bancari (`banca.calcola.abbonamenti_banca`) | lettura | da fare | fattibile, da implementare |
| 2790 | Prepara: abbonamenti bancari (`banca.prepara.abbonamenti_banca`) | scrittura | da fare | fattibile, da implementare |
| 2791 | Controlla: tasse bancarie (`banca.controlla.tasse_banca`) | lettura | da fare | fattibile, da implementare |
| 2792 | Registra: tasse bancarie (`banca.registra.tasse_banca`) | scrittura | da fare | fattibile, da implementare |
| 2793 | Ricorda: tasse bancarie (`banca.ricorda.tasse_banca`) | scrittura | da fare | fattibile, da implementare |
| 2794 | Calcola: tasse bancarie (`banca.calcola.tasse_banca`) | lettura | da fare | fattibile, da implementare |
| 2795 | Prepara: tasse bancarie (`banca.prepara.tasse_banca`) | scrittura | da fare | fattibile, da implementare |
| 2796 | Controlla: estratti conto (`banca.controlla.estratti_conto`) | lettura | da fare | fattibile, da implementare |
| 2797 | Registra: estratti conto (`banca.registra.estratti_conto`) | scrittura | da fare | fattibile, da implementare |
| 2798 | Ricorda: estratti conto (`banca.ricorda.estratti_conto`) | scrittura | da fare | fattibile, da implementare |
| 2799 | Calcola: estratti conto (`banca.calcola.estratti_conto`) | lettura | da fare | fattibile, da implementare |
| 2800 | Prepara: estratti conto (`banca.prepara.estratti_conto`) | scrittura | da fare | fattibile, da implementare |

## Assicurazioni

| # | Skill | Permesso | Stato | Motivo / nota |
|---:|---|---|---|---|
| 2801 | Controlla: assicurazione auto (`assicurazioni.controlla.auto_assicurazione`) | lettura | da fare | fattibile, da implementare |
| 2802 | Confronta: assicurazione auto (`assicurazioni.confronta.auto_assicurazione`) | lettura | da fare | fattibile, da implementare |
| 2803 | Riassumi: assicurazione auto (`assicurazioni.riassumi.auto_assicurazione`) | lettura | da fare | fattibile, da implementare |
| 2804 | Ricorda: assicurazione auto (`assicurazioni.ricorda.auto_assicurazione`) | scrittura | da fare | fattibile, da implementare |
| 2805 | Prepara: assicurazione auto (`assicurazioni.prepara.auto_assicurazione`) | scrittura | da fare | fattibile, da implementare |
| 2806 | Controlla: assicurazione casa (`assicurazioni.controlla.casa_assicurazione`) | lettura | da fare | fattibile, da implementare |
| 2807 | Confronta: assicurazione casa (`assicurazioni.confronta.casa_assicurazione`) | lettura | da fare | fattibile, da implementare |
| 2808 | Riassumi: assicurazione casa (`assicurazioni.riassumi.casa_assicurazione`) | lettura | da fare | fattibile, da implementare |
| 2809 | Ricorda: assicurazione casa (`assicurazioni.ricorda.casa_assicurazione`) | scrittura | da fare | fattibile, da implementare |
| 2810 | Prepara: assicurazione casa (`assicurazioni.prepara.casa_assicurazione`) | scrittura | da fare | fattibile, da implementare |
| 2811 | Controlla: assicurazione salute (`assicurazioni.controlla.salute_assicurazione`) | lettura | da fare | fattibile, da implementare |
| 2812 | Confronta: assicurazione salute (`assicurazioni.confronta.salute_assicurazione`) | lettura | da fare | fattibile, da implementare |
| 2813 | Riassumi: assicurazione salute (`assicurazioni.riassumi.salute_assicurazione`) | lettura | da fare | fattibile, da implementare |
| 2814 | Ricorda: assicurazione salute (`assicurazioni.ricorda.salute_assicurazione`) | scrittura | da fare | fattibile, da implementare |
| 2815 | Prepara: assicurazione salute (`assicurazioni.prepara.salute_assicurazione`) | scrittura | da fare | fattibile, da implementare |
| 2816 | Controlla: assicurazione vita (`assicurazioni.controlla.vita`) | lettura | da fare | fattibile, da implementare |
| 2817 | Confronta: assicurazione vita (`assicurazioni.confronta.vita`) | lettura | da fare | fattibile, da implementare |
| 2818 | Riassumi: assicurazione vita (`assicurazioni.riassumi.vita`) | lettura | da fare | fattibile, da implementare |
| 2819 | Ricorda: assicurazione vita (`assicurazioni.ricorda.vita`) | scrittura | da fare | fattibile, da implementare |
| 2820 | Prepara: assicurazione vita (`assicurazioni.prepara.vita`) | scrittura | da fare | fattibile, da implementare |
| 2821 | Controlla: assicurazione viaggio (`assicurazioni.controlla.viaggio`) | lettura | da fare | fattibile, da implementare |
| 2822 | Confronta: assicurazione viaggio (`assicurazioni.confronta.viaggio`) | lettura | da fare | fattibile, da implementare |
| 2823 | Riassumi: assicurazione viaggio (`assicurazioni.riassumi.viaggio`) | lettura | da fare | fattibile, da implementare |
| 2824 | Ricorda: assicurazione viaggio (`assicurazioni.ricorda.viaggio`) | scrittura | da fare | fattibile, da implementare |
| 2825 | Prepara: assicurazione viaggio (`assicurazioni.prepara.viaggio`) | scrittura | da fare | fattibile, da implementare |
| 2826 | Controlla: polizze (`assicurazioni.controlla.polizze`) | lettura | da fare | fattibile, da implementare |
| 2827 | Confronta: polizze (`assicurazioni.confronta.polizze`) | lettura | da fare | fattibile, da implementare |
| 2828 | Riassumi: polizze (`assicurazioni.riassumi.polizze`) | lettura | da fare | fattibile, da implementare |
| 2829 | Ricorda: polizze (`assicurazioni.ricorda.polizze`) | scrittura | da fare | fattibile, da implementare |
| 2830 | Prepara: polizze (`assicurazioni.prepara.polizze`) | scrittura | da fare | fattibile, da implementare |
| 2831 | Controlla: massimali (`assicurazioni.controlla.massimali`) | lettura | da fare | fattibile, da implementare |
| 2832 | Confronta: massimali (`assicurazioni.confronta.massimali`) | lettura | da fare | fattibile, da implementare |
| 2833 | Riassumi: massimali (`assicurazioni.riassumi.massimali`) | lettura | da fare | fattibile, da implementare |
| 2834 | Ricorda: massimali (`assicurazioni.ricorda.massimali`) | scrittura | da fare | fattibile, da implementare |
| 2835 | Prepara: massimali (`assicurazioni.prepara.massimali`) | scrittura | da fare | fattibile, da implementare |
| 2836 | Controlla: franchigie (`assicurazioni.controlla.franchigie`) | lettura | da fare | fattibile, da implementare |
| 2837 | Confronta: franchigie (`assicurazioni.confronta.franchigie`) | lettura | da fare | fattibile, da implementare |
| 2838 | Riassumi: franchigie (`assicurazioni.riassumi.franchigie`) | lettura | da fare | fattibile, da implementare |
| 2839 | Ricorda: franchigie (`assicurazioni.ricorda.franchigie`) | scrittura | da fare | fattibile, da implementare |
| 2840 | Prepara: franchigie (`assicurazioni.prepara.franchigie`) | scrittura | da fare | fattibile, da implementare |
| 2841 | Controlla: sinistri (`assicurazioni.controlla.sinistri`) | lettura | da fare | fattibile, da implementare |
| 2842 | Confronta: sinistri (`assicurazioni.confronta.sinistri`) | lettura | da fare | fattibile, da implementare |
| 2843 | Riassumi: sinistri (`assicurazioni.riassumi.sinistri`) | lettura | da fare | fattibile, da implementare |
| 2844 | Ricorda: sinistri (`assicurazioni.ricorda.sinistri`) | scrittura | da fare | fattibile, da implementare |
| 2845 | Prepara: sinistri (`assicurazioni.prepara.sinistri`) | scrittura | da fare | fattibile, da implementare |
| 2846 | Controlla: rinnovi (`assicurazioni.controlla.rinnovi`) | lettura | da fare | fattibile, da implementare |
| 2847 | Confronta: rinnovi (`assicurazioni.confronta.rinnovi`) | lettura | da fare | fattibile, da implementare |
| 2848 | Riassumi: rinnovi (`assicurazioni.riassumi.rinnovi`) | lettura | da fare | fattibile, da implementare |
| 2849 | Ricorda: rinnovi (`assicurazioni.ricorda.rinnovi`) | scrittura | da fare | fattibile, da implementare |
| 2850 | Prepara: rinnovi (`assicurazioni.prepara.rinnovi`) | scrittura | da fare | fattibile, da implementare |

## Auto e motori

| # | Skill | Permesso | Stato | Motivo / nota |
|---:|---|---|---|---|
| 2851 | Controlla: manutenzione (`auto.controlla.manutenzione`) | lettura | da fare | fattibile, da implementare |
| 2852 | Pianifica: manutenzione (`auto.pianifica.manutenzione`) | scrittura | da fare | fattibile, da implementare |
| 2853 | Ricorda: manutenzione (`auto.ricorda.manutenzione`) | scrittura | da fare | fattibile, da implementare |
| 2854 | Cerca: manutenzione (`auto.cerca.manutenzione`) | lettura | da fare | fattibile, da implementare |
| 2855 | Riassumi: manutenzione (`auto.riassumi.manutenzione`) | lettura | da fare | fattibile, da implementare |
| 2856 | Controlla: pneumatici (`auto.controlla.pneumatici`) | lettura | da fare | fattibile, da implementare |
| 2857 | Pianifica: pneumatici (`auto.pianifica.pneumatici`) | scrittura | da fare | fattibile, da implementare |
| 2858 | Ricorda: pneumatici (`auto.ricorda.pneumatici`) | scrittura | da fare | fattibile, da implementare |
| 2859 | Cerca: pneumatici (`auto.cerca.pneumatici`) | lettura | da fare | fattibile, da implementare |
| 2860 | Riassumi: pneumatici (`auto.riassumi.pneumatici`) | lettura | da fare | fattibile, da implementare |
| 2861 | Controlla: bollo auto (`auto.controlla.bollo`) | lettura | da fare | fattibile, da implementare |
| 2862 | Pianifica: bollo auto (`auto.pianifica.bollo`) | scrittura | da fare | fattibile, da implementare |
| 2863 | Ricorda: bollo auto (`auto.ricorda.bollo`) | scrittura | da fare | fattibile, da implementare |
| 2864 | Cerca: bollo auto (`auto.cerca.bollo`) | lettura | da fare | fattibile, da implementare |
| 2865 | Riassumi: bollo auto (`auto.riassumi.bollo`) | lettura | da fare | fattibile, da implementare |
| 2866 | Controlla: revisione (`auto.controlla.revisione`) | lettura | da fare | fattibile, da implementare |
| 2867 | Pianifica: revisione (`auto.pianifica.revisione`) | scrittura | da fare | fattibile, da implementare |
| 2868 | Ricorda: revisione (`auto.ricorda.revisione`) | scrittura | da fare | fattibile, da implementare |
| 2869 | Cerca: revisione (`auto.cerca.revisione`) | lettura | da fare | fattibile, da implementare |
| 2870 | Riassumi: revisione (`auto.riassumi.revisione`) | lettura | da fare | fattibile, da implementare |
| 2871 | Controlla: assicurazione auto (`auto.controlla.assicurazione_auto`) | lettura | da fare | fattibile, da implementare |
| 2872 | Pianifica: assicurazione auto (`auto.pianifica.assicurazione_auto`) | scrittura | da fare | fattibile, da implementare |
| 2873 | Ricorda: assicurazione auto (`auto.ricorda.assicurazione_auto`) | scrittura | da fare | fattibile, da implementare |
| 2874 | Cerca: assicurazione auto (`auto.cerca.assicurazione_auto`) | lettura | da fare | fattibile, da implementare |
| 2875 | Riassumi: assicurazione auto (`auto.riassumi.assicurazione_auto`) | lettura | da fare | fattibile, da implementare |
| 2876 | Controlla: carburante (`auto.controlla.carburante`) | lettura | da fare | fattibile, da implementare |
| 2877 | Pianifica: carburante (`auto.pianifica.carburante`) | scrittura | da fare | fattibile, da implementare |
| 2878 | Ricorda: carburante (`auto.ricorda.carburante`) | scrittura | da fare | fattibile, da implementare |
| 2879 | Cerca: carburante (`auto.cerca.carburante`) | lettura | da fare | fattibile, da implementare |
| 2880 | Riassumi: carburante (`auto.riassumi.carburante`) | lettura | da fare | fattibile, da implementare |
| 2881 | Controlla: multe (`auto.controlla.multe`) | lettura | da fare | fattibile, da implementare |
| 2882 | Pianifica: multe (`auto.pianifica.multe`) | scrittura | da fare | fattibile, da implementare |
| 2883 | Ricorda: multe (`auto.ricorda.multe`) | scrittura | da fare | fattibile, da implementare |
| 2884 | Cerca: multe (`auto.cerca.multe`) | lettura | da fare | fattibile, da implementare |
| 2885 | Riassumi: multe (`auto.riassumi.multe`) | lettura | da fare | fattibile, da implementare |
| 2886 | Controlla: patente (`auto.controlla.patente`) | lettura | da fare | fattibile, da implementare |
| 2887 | Pianifica: patente (`auto.pianifica.patente`) | scrittura | da fare | fattibile, da implementare |
| 2888 | Ricorda: patente (`auto.ricorda.patente`) | scrittura | da fare | fattibile, da implementare |
| 2889 | Cerca: patente (`auto.cerca.patente`) | lettura | da fare | fattibile, da implementare |
| 2890 | Riassumi: patente (`auto.riassumi.patente`) | lettura | da fare | fattibile, da implementare |
| 2891 | Controlla: tragitti (`auto.controlla.tragitti`) | lettura | da fare | fattibile, da implementare |
| 2892 | Pianifica: tragitti (`auto.pianifica.tragitti`) | scrittura | da fare | fattibile, da implementare |
| 2893 | Ricorda: tragitti (`auto.ricorda.tragitti`) | scrittura | da fare | fattibile, da implementare |
| 2894 | Cerca: tragitti (`auto.cerca.tragitti`) | lettura | da fare | fattibile, da implementare |
| 2895 | Riassumi: tragitti (`auto.riassumi.tragitti`) | lettura | da fare | fattibile, da implementare |
| 2896 | Controlla: ricambi (`auto.controlla.ricambi`) | lettura | da fare | fattibile, da implementare |
| 2897 | Pianifica: ricambi (`auto.pianifica.ricambi`) | scrittura | da fare | fattibile, da implementare |
| 2898 | Ricorda: ricambi (`auto.ricorda.ricambi`) | scrittura | da fare | fattibile, da implementare |
| 2899 | Cerca: ricambi (`auto.cerca.ricambi`) | lettura | da fare | fattibile, da implementare |
| 2900 | Riassumi: ricambi (`auto.riassumi.ricambi`) | lettura | da fare | fattibile, da implementare |

## Arredamento e interni

| # | Skill | Permesso | Stato | Motivo / nota |
|---:|---|---|---|---|
| 2901 | Pianifica: soggiorno (`arredamento.pianifica.soggiorno`) | scrittura | da fare | fattibile, da implementare |
| 2902 | Consiglia: soggiorno (`arredamento.consiglia.soggiorno`) | scrittura | da fare | fattibile, da implementare |
| 2903 | Organizza: soggiorno (`arredamento.organizza.soggiorno`) | scrittura | da fare | fattibile, da implementare |
| 2904 | Calcola: soggiorno (`arredamento.calcola.soggiorno`) | lettura | da fare | fattibile, da implementare |
| 2905 | Riassumi: soggiorno (`arredamento.riassumi.soggiorno`) | lettura | da fare | fattibile, da implementare |
| 2906 | Pianifica: camera da letto (`arredamento.pianifica.camera`) | scrittura | da fare | fattibile, da implementare |
| 2907 | Consiglia: camera da letto (`arredamento.consiglia.camera`) | scrittura | da fare | fattibile, da implementare |
| 2908 | Organizza: camera da letto (`arredamento.organizza.camera`) | scrittura | da fare | fattibile, da implementare |
| 2909 | Calcola: camera da letto (`arredamento.calcola.camera`) | lettura | da fare | fattibile, da implementare |
| 2910 | Riassumi: camera da letto (`arredamento.riassumi.camera`) | lettura | da fare | fattibile, da implementare |
| 2911 | Pianifica: cucina (`arredamento.pianifica.cucina`) | scrittura | da fare | fattibile, da implementare |
| 2912 | Consiglia: cucina (`arredamento.consiglia.cucina`) | scrittura | da fare | fattibile, da implementare |
| 2913 | Organizza: cucina (`arredamento.organizza.cucina`) | scrittura | da fare | fattibile, da implementare |
| 2914 | Calcola: cucina (`arredamento.calcola.cucina`) | lettura | da fare | fattibile, da implementare |
| 2915 | Riassumi: cucina (`arredamento.riassumi.cucina`) | lettura | da fare | fattibile, da implementare |
| 2916 | Pianifica: bagno (`arredamento.pianifica.bagno`) | scrittura | da fare | fattibile, da implementare |
| 2917 | Consiglia: bagno (`arredamento.consiglia.bagno`) | scrittura | da fare | fattibile, da implementare |
| 2918 | Organizza: bagno (`arredamento.organizza.bagno`) | scrittura | da fare | fattibile, da implementare |
| 2919 | Calcola: bagno (`arredamento.calcola.bagno`) | lettura | da fare | fattibile, da implementare |
| 2920 | Riassumi: bagno (`arredamento.riassumi.bagno`) | lettura | da fare | fattibile, da implementare |
| 2921 | Pianifica: ufficio in casa (`arredamento.pianifica.ufficio_casa`) | scrittura | da fare | fattibile, da implementare |
| 2922 | Consiglia: ufficio in casa (`arredamento.consiglia.ufficio_casa`) | scrittura | da fare | fattibile, da implementare |
| 2923 | Organizza: ufficio in casa (`arredamento.organizza.ufficio_casa`) | scrittura | da fare | fattibile, da implementare |
| 2924 | Calcola: ufficio in casa (`arredamento.calcola.ufficio_casa`) | lettura | da fare | fattibile, da implementare |
| 2925 | Riassumi: ufficio in casa (`arredamento.riassumi.ufficio_casa`) | lettura | da fare | fattibile, da implementare |
| 2926 | Pianifica: colori delle pareti (`arredamento.pianifica.colori_pareti`) | scrittura | da fare | fattibile, da implementare |
| 2927 | Consiglia: colori delle pareti (`arredamento.consiglia.colori_pareti`) | scrittura | da fare | fattibile, da implementare |
| 2928 | Organizza: colori delle pareti (`arredamento.organizza.colori_pareti`) | scrittura | da fare | fattibile, da implementare |
| 2929 | Calcola: colori delle pareti (`arredamento.calcola.colori_pareti`) | lettura | da fare | fattibile, da implementare |
| 2930 | Riassumi: colori delle pareti (`arredamento.riassumi.colori_pareti`) | lettura | da fare | fattibile, da implementare |
| 2931 | Pianifica: mobili (`arredamento.pianifica.mobili`) | scrittura | da fare | fattibile, da implementare |
| 2932 | Consiglia: mobili (`arredamento.consiglia.mobili`) | scrittura | da fare | fattibile, da implementare |
| 2933 | Organizza: mobili (`arredamento.organizza.mobili`) | scrittura | da fare | fattibile, da implementare |
| 2934 | Calcola: mobili (`arredamento.calcola.mobili`) | lettura | da fare | fattibile, da implementare |
| 2935 | Riassumi: mobili (`arredamento.riassumi.mobili`) | lettura | da fare | fattibile, da implementare |
| 2936 | Pianifica: illuminazione (`arredamento.pianifica.illuminazione`) | scrittura | da fare | fattibile, da implementare |
| 2937 | Consiglia: illuminazione (`arredamento.consiglia.illuminazione`) | scrittura | da fare | fattibile, da implementare |
| 2938 | Organizza: illuminazione (`arredamento.organizza.illuminazione`) | scrittura | da fare | fattibile, da implementare |
| 2939 | Calcola: illuminazione (`arredamento.calcola.illuminazione`) | lettura | da fare | fattibile, da implementare |
| 2940 | Riassumi: illuminazione (`arredamento.riassumi.illuminazione`) | lettura | da fare | fattibile, da implementare |
| 2941 | Pianifica: spazio disponibile (`arredamento.pianifica.spazio`) | scrittura | da fare | fattibile, da implementare |
| 2942 | Consiglia: spazio disponibile (`arredamento.consiglia.spazio`) | scrittura | da fare | fattibile, da implementare |
| 2943 | Organizza: spazio disponibile (`arredamento.organizza.spazio`) | scrittura | da fare | fattibile, da implementare |
| 2944 | Calcola: spazio disponibile (`arredamento.calcola.spazio`) | lettura | da fare | fattibile, da implementare |
| 2945 | Riassumi: spazio disponibile (`arredamento.riassumi.spazio`) | lettura | da fare | fattibile, da implementare |
| 2946 | Pianifica: budget di arredo (`arredamento.pianifica.budget_arredo`) | scrittura | da fare | fattibile, da implementare |
| 2947 | Consiglia: budget di arredo (`arredamento.consiglia.budget_arredo`) | scrittura | da fare | fattibile, da implementare |
| 2948 | Organizza: budget di arredo (`arredamento.organizza.budget_arredo`) | scrittura | da fare | fattibile, da implementare |
| 2949 | Calcola: budget di arredo (`arredamento.calcola.budget_arredo`) | lettura | da fare | fattibile, da implementare |
| 2950 | Riassumi: budget di arredo (`arredamento.riassumi.budget_arredo`) | lettura | da fare | fattibile, da implementare |

## Fai da te e riparazioni

| # | Skill | Permesso | Stato | Motivo / nota |
|---:|---|---|---|---|
| 2951 | Spiega: riparazioni di casa (`fai_da_te.spiega.riparazioni_casa`) | lettura | da fare | fattibile, da implementare |
| 2952 | Pianifica: riparazioni di casa (`fai_da_te.pianifica.riparazioni_casa`) | scrittura | da fare | fattibile, da implementare |
| 2953 | Cerca: riparazioni di casa (`fai_da_te.cerca.riparazioni_casa`) | lettura | da fare | fattibile, da implementare |
| 2954 | Prepara: riparazioni di casa (`fai_da_te.prepara.riparazioni_casa`) | scrittura | da fare | fattibile, da implementare |
| 2955 | Riassumi: riparazioni di casa (`fai_da_te.riassumi.riparazioni_casa`) | lettura | da fare | fattibile, da implementare |
| 2956 | Spiega: imbiancatura (`fai_da_te.spiega.imbiancatura`) | lettura | da fare | fattibile, da implementare |
| 2957 | Pianifica: imbiancatura (`fai_da_te.pianifica.imbiancatura`) | scrittura | da fare | fattibile, da implementare |
| 2958 | Cerca: imbiancatura (`fai_da_te.cerca.imbiancatura`) | lettura | da fare | fattibile, da implementare |
| 2959 | Prepara: imbiancatura (`fai_da_te.prepara.imbiancatura`) | scrittura | da fare | fattibile, da implementare |
| 2960 | Riassumi: imbiancatura (`fai_da_te.riassumi.imbiancatura`) | lettura | da fare | fattibile, da implementare |
| 2961 | Spiega: idraulica (`fai_da_te.spiega.idraulica`) | lettura | da fare | fattibile, da implementare |
| 2962 | Pianifica: idraulica (`fai_da_te.pianifica.idraulica`) | scrittura | da fare | fattibile, da implementare |
| 2963 | Cerca: idraulica (`fai_da_te.cerca.idraulica`) | lettura | da fare | fattibile, da implementare |
| 2964 | Prepara: idraulica (`fai_da_te.prepara.idraulica`) | scrittura | da fare | fattibile, da implementare |
| 2965 | Riassumi: idraulica (`fai_da_te.riassumi.idraulica`) | lettura | da fare | fattibile, da implementare |
| 2966 | Spiega: elettricità (`fai_da_te.spiega.elettricita`) | lettura | da fare | fattibile, da implementare |
| 2967 | Pianifica: elettricità (`fai_da_te.pianifica.elettricita`) | scrittura | da fare | fattibile, da implementare |
| 2968 | Cerca: elettricità (`fai_da_te.cerca.elettricita`) | lettura | da fare | fattibile, da implementare |
| 2969 | Prepara: elettricità (`fai_da_te.prepara.elettricita`) | scrittura | da fare | fattibile, da implementare |
| 2970 | Riassumi: elettricità (`fai_da_te.riassumi.elettricita`) | lettura | da fare | fattibile, da implementare |
| 2971 | Spiega: montaggio mobili (`fai_da_te.spiega.montaggio_mobili`) | lettura | da fare | fattibile, da implementare |
| 2972 | Pianifica: montaggio mobili (`fai_da_te.pianifica.montaggio_mobili`) | scrittura | da fare | fattibile, da implementare |
| 2973 | Cerca: montaggio mobili (`fai_da_te.cerca.montaggio_mobili`) | lettura | da fare | fattibile, da implementare |
| 2974 | Prepara: montaggio mobili (`fai_da_te.prepara.montaggio_mobili`) | scrittura | da fare | fattibile, da implementare |
| 2975 | Riassumi: montaggio mobili (`fai_da_te.riassumi.montaggio_mobili`) | lettura | da fare | fattibile, da implementare |
| 2976 | Spiega: utensili (`fai_da_te.spiega.utensili`) | lettura | da fare | fattibile, da implementare |
| 2977 | Pianifica: utensili (`fai_da_te.pianifica.utensili`) | scrittura | da fare | fattibile, da implementare |
| 2978 | Cerca: utensili (`fai_da_te.cerca.utensili`) | lettura | da fare | fattibile, da implementare |
| 2979 | Prepara: utensili (`fai_da_te.prepara.utensili`) | scrittura | da fare | fattibile, da implementare |
| 2980 | Riassumi: utensili (`fai_da_te.riassumi.utensili`) | lettura | da fare | fattibile, da implementare |
| 2981 | Spiega: materiali (`fai_da_te.spiega.materiali`) | lettura | da fare | fattibile, da implementare |
| 2982 | Pianifica: materiali (`fai_da_te.pianifica.materiali`) | scrittura | da fare | fattibile, da implementare |
| 2983 | Cerca: materiali (`fai_da_te.cerca.materiali`) | lettura | da fare | fattibile, da implementare |
| 2984 | Prepara: materiali (`fai_da_te.prepara.materiali`) | scrittura | da fare | fattibile, da implementare |
| 2985 | Riassumi: materiali (`fai_da_te.riassumi.materiali`) | lettura | da fare | fattibile, da implementare |
| 2986 | Spiega: sicurezza in casa (`fai_da_te.spiega.sicurezza_casa`) | lettura | da fare | fattibile, da implementare |
| 2987 | Pianifica: sicurezza in casa (`fai_da_te.pianifica.sicurezza_casa`) | scrittura | da fare | fattibile, da implementare |
| 2988 | Cerca: sicurezza in casa (`fai_da_te.cerca.sicurezza_casa`) | lettura | da fare | fattibile, da implementare |
| 2989 | Prepara: sicurezza in casa (`fai_da_te.prepara.sicurezza_casa`) | scrittura | da fare | fattibile, da implementare |
| 2990 | Riassumi: sicurezza in casa (`fai_da_te.riassumi.sicurezza_casa`) | lettura | da fare | fattibile, da implementare |
| 2991 | Spiega: manutenzione della casa (`fai_da_te.spiega.manutenzione_casa`) | lettura | da fare | fattibile, da implementare |
| 2992 | Pianifica: manutenzione della casa (`fai_da_te.pianifica.manutenzione_casa`) | scrittura | da fare | fattibile, da implementare |
| 2993 | Cerca: manutenzione della casa (`fai_da_te.cerca.manutenzione_casa`) | lettura | da fare | fattibile, da implementare |
| 2994 | Prepara: manutenzione della casa (`fai_da_te.prepara.manutenzione_casa`) | scrittura | da fare | fattibile, da implementare |
| 2995 | Riassumi: manutenzione della casa (`fai_da_te.riassumi.manutenzione_casa`) | lettura | da fare | fattibile, da implementare |
| 2996 | Spiega: riciclo (`fai_da_te.spiega.riciclo`) | lettura | da fare | fattibile, da implementare |
| 2997 | Pianifica: riciclo (`fai_da_te.pianifica.riciclo`) | scrittura | da fare | fattibile, da implementare |
| 2998 | Cerca: riciclo (`fai_da_te.cerca.riciclo`) | lettura | da fare | fattibile, da implementare |
| 2999 | Prepara: riciclo (`fai_da_te.prepara.riciclo`) | scrittura | da fare | fattibile, da implementare |
| 3000 | Riassumi: riciclo (`fai_da_te.riassumi.riciclo`) | lettura | da fare | fattibile, da implementare |

## Comunità e volontariato

| # | Skill | Permesso | Stato | Motivo / nota |
|---:|---|---|---|---|
| 3001 | Organizza: eventi della comunità (`comunita.organizza.eventi_comunita`) | scrittura | da fare | fattibile, da implementare |
| 3002 | Cerca: eventi della comunità (`comunita.cerca.eventi_comunita`) | lettura | da fare | fattibile, da implementare |
| 3003 | Ricorda: eventi della comunità (`comunita.ricorda.eventi_comunita`) | scrittura | da fare | fattibile, da implementare |
| 3004 | Annuncia in bozza: eventi della comunità (`comunita.annuncia.eventi_comunita`) | scrittura | da fare | fattibile, da implementare |
| 3005 | Riassumi: eventi della comunità (`comunita.riassumi.eventi_comunita`) | lettura | da fare | fattibile, da implementare |
| 3006 | Organizza: volontariato (`comunita.organizza.volontariato`) | scrittura | da fare | fattibile, da implementare |
| 3007 | Cerca: volontariato (`comunita.cerca.volontariato`) | lettura | da fare | fattibile, da implementare |
| 3008 | Ricorda: volontariato (`comunita.ricorda.volontariato`) | scrittura | da fare | fattibile, da implementare |
| 3009 | Annuncia in bozza: volontariato (`comunita.annuncia.volontariato`) | scrittura | da fare | fattibile, da implementare |
| 3010 | Riassumi: volontariato (`comunita.riassumi.volontariato`) | lettura | da fare | fattibile, da implementare |
| 3011 | Organizza: donazioni (`comunita.organizza.donazioni`) | scrittura | da fare | fattibile, da implementare |
| 3012 | Cerca: donazioni (`comunita.cerca.donazioni`) | lettura | da fare | fattibile, da implementare |
| 3013 | Ricorda: donazioni (`comunita.ricorda.donazioni`) | scrittura | da fare | fattibile, da implementare |
| 3014 | Annuncia in bozza: donazioni (`comunita.annuncia.donazioni`) | scrittura | da fare | fattibile, da implementare |
| 3015 | Riassumi: donazioni (`comunita.riassumi.donazioni`) | lettura | da fare | fattibile, da implementare |
| 3016 | Organizza: gruppi locali (`comunita.organizza.gruppi_locali`) | scrittura | da fare | fattibile, da implementare |
| 3017 | Cerca: gruppi locali (`comunita.cerca.gruppi_locali`) | lettura | da fare | fattibile, da implementare |
| 3018 | Ricorda: gruppi locali (`comunita.ricorda.gruppi_locali`) | scrittura | da fare | fattibile, da implementare |
| 3019 | Annuncia in bozza: gruppi locali (`comunita.annuncia.gruppi_locali`) | scrittura | da fare | fattibile, da implementare |
| 3020 | Riassumi: gruppi locali (`comunita.riassumi.gruppi_locali`) | lettura | da fare | fattibile, da implementare |
| 3021 | Organizza: raccolte fondi (`comunita.organizza.raccolte_fondi`) | scrittura | da fare | fattibile, da implementare |
| 3022 | Cerca: raccolte fondi (`comunita.cerca.raccolte_fondi`) | lettura | da fare | fattibile, da implementare |
| 3023 | Ricorda: raccolte fondi (`comunita.ricorda.raccolte_fondi`) | scrittura | da fare | fattibile, da implementare |
| 3024 | Annuncia in bozza: raccolte fondi (`comunita.annuncia.raccolte_fondi`) | scrittura | da fare | fattibile, da implementare |
| 3025 | Riassumi: raccolte fondi (`comunita.riassumi.raccolte_fondi`) | lettura | da fare | fattibile, da implementare |
| 3026 | Organizza: assistenza (`comunita.organizza.assistenza`) | scrittura | da fare | fattibile, da implementare |
| 3027 | Cerca: assistenza (`comunita.cerca.assistenza`) | lettura | da fare | fattibile, da implementare |
| 3028 | Ricorda: assistenza (`comunita.ricorda.assistenza`) | scrittura | da fare | fattibile, da implementare |
| 3029 | Annuncia in bozza: assistenza (`comunita.annuncia.assistenza`) | scrittura | da fare | fattibile, da implementare |
| 3030 | Riassumi: assistenza (`comunita.riassumi.assistenza`) | lettura | da fare | fattibile, da implementare |
| 3031 | Organizza: ambiente (`comunita.organizza.ambiente`) | scrittura | da fare | fattibile, da implementare |
| 3032 | Cerca: ambiente (`comunita.cerca.ambiente`) | lettura | da fare | fattibile, da implementare |
| 3033 | Ricorda: ambiente (`comunita.ricorda.ambiente`) | scrittura | da fare | fattibile, da implementare |
| 3034 | Annuncia in bozza: ambiente (`comunita.annuncia.ambiente`) | scrittura | da fare | fattibile, da implementare |
| 3035 | Riassumi: ambiente (`comunita.riassumi.ambiente`) | lettura | da fare | fattibile, da implementare |
| 3036 | Organizza: quartiere (`comunita.organizza.quartiere`) | scrittura | da fare | fattibile, da implementare |
| 3037 | Cerca: quartiere (`comunita.cerca.quartiere`) | lettura | da fare | fattibile, da implementare |
| 3038 | Ricorda: quartiere (`comunita.ricorda.quartiere`) | scrittura | da fare | fattibile, da implementare |
| 3039 | Annuncia in bozza: quartiere (`comunita.annuncia.quartiere`) | scrittura | da fare | fattibile, da implementare |
| 3040 | Riassumi: quartiere (`comunita.riassumi.quartiere`) | lettura | da fare | fattibile, da implementare |
| 3041 | Organizza: associazioni (`comunita.organizza.associazioni`) | scrittura | da fare | fattibile, da implementare |
| 3042 | Cerca: associazioni (`comunita.cerca.associazioni`) | lettura | da fare | fattibile, da implementare |
| 3043 | Ricorda: associazioni (`comunita.ricorda.associazioni`) | scrittura | da fare | fattibile, da implementare |
| 3044 | Annuncia in bozza: associazioni (`comunita.annuncia.associazioni`) | scrittura | da fare | fattibile, da implementare |
| 3045 | Riassumi: associazioni (`comunita.riassumi.associazioni`) | lettura | da fare | fattibile, da implementare |
| 3046 | Organizza: iniziative (`comunita.organizza.iniziative`) | scrittura | da fare | fattibile, da implementare |
| 3047 | Cerca: iniziative (`comunita.cerca.iniziative`) | lettura | da fare | fattibile, da implementare |
| 3048 | Ricorda: iniziative (`comunita.ricorda.iniziative`) | scrittura | da fare | fattibile, da implementare |
| 3049 | Annuncia in bozza: iniziative (`comunita.annuncia.iniziative`) | scrittura | da fare | fattibile, da implementare |
| 3050 | Riassumi: iniziative (`comunita.riassumi.iniziative`) | lettura | da fare | fattibile, da implementare |
