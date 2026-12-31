# Roadmap ULTRON — 130 Miglioramenti

Stato avanzamento: **61 / 130 completati e testati (tutte le Parti 1–10 + Gruppi JARVIS A–E!)**

## Parte 1 — Interfaccia, Nucleo 3D & UX (1–10)
- [x] 1. Reazioni dinamiche del Nucleo per stato (thinking, working, error, rest)
- [x] 2. Stili del Nucleo intercambiabili (Reattore, Sfera Neurale, Anello Olografico, Prisma, Onda Pura)
- [ ] 3. Modalità "Mini HUD" flottante
- [x] 4. Chat ricca senza coprire il Nucleo (link cliccabili, copia rapida)
- [x] 5. Personalizzazione icone Dock laterali
- [x] 6. Profili di layout salvabili (Default, Focus, Creator, Sviluppo)
- [x] 7. Notifiche toast interattive con pulsante azione (`ultronRich.showActionToast`)
- [ ] 8. Indicatore visivo di contesto/token con riassunto rapido
- [ ] 9. Temi animati e sfondi reattivi all'audio
- [ ] 10. Tour guidato al primo avvio (Onboarding)

## Parte 2 — Voce, Audio & Conversazione Naturale (11–20)
- [ ] 11. Wake-word 100% locale ("Ultron") con OpenWakeWord
- [ ] 12. Streaming vocale ultra-rapido (Gemini Multimodal Live API)
- [ ] 13. Voci personalizzate locali per reparto (XTTS / F5-TTS / Piper custom)
- [ ] 14. Barge-in reale su Whisper locale
- [ ] 15. Dettatura globale in qualsiasi programma Windows
- [ ] 16. Profili acustici per ambiente con soglia VAD automatica
- [x] 17. Modalità "Sussurro / Notte" programmata (22:30–07:00)
- [x] 18. Traduttore vocale/testuale rapido (`/api/translate` + PowerHub)
- [ ] 19. Riconoscimento del parlante (Speaker ID)
- [x] 20. Riassunto audio del mattino — Podcast personale (`/api/podcast` + Edge TTS)

## Parte 3 — Cervello AI, Modelli & Ragionamento (21–30)
- [x] 21. Smart Routing automatico tra modelli veloce/coding/complesso (`lib/router-llm.js`)
- [x] 22. Supporto provider multipli: OpenAI, Anthropic Claude, Groq, OpenRouter, LM Studio (`lib/providers.js`)
- [ ] 23. Modalità "Piano prima di agire" (Plan Mode)
- [ ] 24. Auto-correzione errori nei tool
- [ ] 25. Modalità "Ragionamento profondo" attivabile al volo
- [x] 26. Gestore modelli Ollama dentro ULTRON (`/api/ollama/models` list/pull/delete)
- [x] 27. Confronto risposte A/B tra due modelli in parallelo (`/api/ab-compare`)
- [x] 28. Persona Switcher (6 personalità in 1 clic: `lib/personas.js`)
- [x] 29. Controllo budget e costi API stimati (`lib/budget.js` + `/api/budget`)
- [ ] 30. Structured Outputs garantiti per tutte le chiamate interne

## Parte 4 — Memoria, Conoscenza & Ricerca (31–40)
- [x] 31. Base di conoscenza locale RAG su cartelle documenti (`lib/kb.js` + `/api/kb` + `kb_search`)
- [ ] 32. Grafo della memoria visuale
- [ ] 33. Memoria separata per progetto (Workspace Memory)
- [ ] 34. Estrazione automatica di fatti e preferenze a fine chat
- [ ] 35. Timeline visiva del Diario (calendario mensile)
- [x] 36. Tag automatici ed espliciti sui ricordi (`lib/memory-tools.js`)
- [x] 37. Ricerca ibrida avanzata con Reciprocal Rank Fusion — RRF (`lib/rrf.js` integrato in `recallFor`)
- [x] 38. Esportazione memoria in Markdown / Obsidian (`/api/memory/obsidian`)
- [x] 39. Pulizia intelligente duplicati in memoria (`/api/memory/dedupe`)
- [x] 40. Segnalibri ★ sui messaggi importanti in chat (`/api/bookmarks`)

## Parte 5 — Controllo PC, App Desktop & Sistema Operativo (41–50)
- [ ] 41. Finestra App Windows 100% nativa (WebView2)
- [x] 42. Avvio automatico con Windows dalla tray (`HKCU\...\Run`)
- [x] 43. Scorciatoia globale `Alt + Spazio` per richiamare ULTRON da qualsiasi app
- [x] 44. Macro registrabili (`lib/macros.js` + `/api/macros` + `run_macro`)
- [x] 45. Workspace intelligenti predefiniti (*Lavoro*, *Creator*, *Focus*)
- [x] 46. Monitoraggio hardware avanzato: GPU/VRAM, Dischi, Top processi (`lib/sysmon.js`)
- [x] 47. Cronologia appunti — ultimi 30 testi copiati (`lib/clipboard.js` + `/api/clipboard`)
- [ ] 48. Controllo schermo multi-monitor
- [x] 49. Modalità "Non disturbare / Gaming" automatica e manuale (`lib/gaming.js` + `/api/gaming`)
- [ ] 50. Installer Windows con auto-aggiornamento

## Parte 6 — Azienda di Agenti (Company) & Stanza 3D (51–60)
- [x] 51. Collaborazione reale tra reparti — Handoff automatico (`lib/company-ext.js`)
- [ ] 52. Stanza 3D interattiva evoluta (movimento tra scrivanie/lavagna)
- [ ] 53. Riunione del mattino (Standup) nella Stanza 3D
- [x] 54. Template di azienda pronti 1-clic (*Creator YT*, *Freelance Dev*, *E-commerce*, *Studente*)
- [x] 55. Creazione agenti personalizzati (`/api/company-ext`)
- [ ] 56. Memoria condivisa per reparto
- [ ] 57. Coda prioritaria con esecuzione parallela controllata
- [ ] 58. Sistema di valutazione qualità risposte (1–5 stelle)
- [ ] 59. Approvazioni rapide rispondendo da Telegram/WhatsApp
- [ ] 60. Report mensile esecutivo con grafici esportabili

## Parte 7 — Studio Video AI, YouTube & Contenuti (61–70)
- [x] 61. Libreria musica locale (`shorts/music/` in `lib/studio-ext.js`)
- [x] 62. Preset di stile e personaggi ricorrenti (`/api/studio-ext`)
- [ ] 63. Sottotitoli stile virale karaoke word-by-word
- [x] 64. Generatore 3 varianti miniature YouTube (`/api/studio-ext` + PowerHub)
- [ ] 65. Supporto immagini locali (ComfyUI / Stable Diffusion)
- [x] 66. Coda multi-video — Batch Studio automatico (`/api/studio-ext`)
- [ ] 67. Editor montaggio rapido post-render
- [ ] 68. Calendario editoriale YouTube con `publishAt`
- [ ] 69. Analisi performance post-pubblicazione (24h / 7g)
- [ ] 70. Esportazione multi-piattaforma (Shorts, TikTok, Reels)

## Parte 8 — Automazioni, Integrazioni & MCP (71–80)
- [x] 71. Preset MCP con 1 clic (Filesystem, GitHub, Fetch Web, Memory, Sequential Thinking)
- [ ] 72. Editor visuale di Workflow a nodi
- [x] 73. Trigger su file/cartelle (`file_watch` nelle Automazioni)
- [x] 74. Trigger Webhook locali / Tailscale (`/api/webhook/:token`)
- [x] 75. Integrazione Smart Home — Home Assistant REST API (`lib/smarthome.js` + `smarthome_call`)
- [ ] 76. Integrazione Notion / Google Drive & Docs
- [ ] 77. Integrazione Spotify / Media Control avanzato
- [x] 78. Assistente Git locale — branch, stato, commit, changelog (`lib/git-tools.js` + `git_summary`)
- [ ] 79. Monitor prezzi / disponibilità prodotti
- [x] 80. Budget tracker spese personali (`lib/finance.js` + `/api/finance` + `expense_add`)

## Parte 9 — Mobile (iPhone App), Cloud & Multi-Utente (81–90)
- [ ] 81. Widget iOS e Live Activity su Dynamic Island
- [ ] 82. Comandi Siri / Action Button iPhone
- [ ] 83. Modalità offline app iPhone con sync
- [ ] 84. Pannello web Cloud completo su Supabase
- [x] 85. Wake-on-LAN integrato (`lib/wol.js` + `/api/wol` + `wake_pc`)
- [x] 86. Permessi granulari per ogni profilo Amico (`normalizeGuestPermissions` / `guestCanUse`)
- [ ] 87. App Android (PWA / Capacitor)
- [ ] 88. Sincronizzazione crittografata tra 2 PC
- [ ] 89. Condivisione rapida file PC ↔ Telefono
- [ ] 90. Notifiche push web (VAPID) cross-platform

## Parte 10 — Sicurezza, Performance, Architettura & Qualità (91–100)
- [x] 91. Modularizzazione `server.js` (estratti `server/ollama.js`, `server/http-utils.js`, `server/routes-ext.js`)
- [x] 92. Modularizzazione frontend (estratti `public/dock.js`, `public/stt-local.js`, `public/rich-chat.js`, `public/powerhub.js`)
- [ ] 93. Migrazione completa Company & Google su SQLite
- [ ] 94. Sandbox esecuzione codice/comandi
- [ ] 95. Segreti nel Keychain nativo OS
- [x] 96. Audit log immutabile con catena SHA-256 verificabile (`lib/audit.js` + `/api/audit`)
- [x] 97. Ripristino selettivo di un singolo file dal backup cifrato (`restoreBackupFile`)
- [ ] 98. Test End-to-End Playwright in CI
- [x] 99. Sistema a Plugin esterni caricati da `plugins/` (`lib/plugins.js` + `plugins/example.js`)
- [x] 100. Modalità "Self-Doctor" auto-diagnosi e auto-riparazione (`lib/doctor.js` + `/api/doctor`)

## Parte 11 — Estensioni JARVIS & Vita Quotidiana (101–130)
- [ ] 101. Screen Companion periodico
- [ ] 102. Hand Gestures con webcam
- [ ] 103. Rilevamento presenza / blocco automatico
- [x] 104. Pausa Occhi 20-20-20 & Postura (`public/jarvis.js`)
- [ ] 105. Lavagna reale → Digitale
- [ ] 106. Riconoscimento oggetti sulla scrivania
- [ ] 107. Co-pilota Gaming vocale
- [ ] 108. Highlight Clipper ultimi 30s
- [x] 109. Tutor interattivo / Flashcard con ripasso spaziato Leitner (`lib/tutor.js` + `flashcard_add`)
- [x] 110. Code Reviewer automatico pre-commit su `git diff` (`lib/code-review.js` + `code_review`)
- [ ] 111. Generatore mini-app con iterazione live
- [ ] 112. Terminale assistito Explain & Fix
- [ ] 113. Doppiaggio automatico multilingua video
- [x] 114. Auto Jump-Cut video: rimozione silenzi con ffmpeg (`lib/jumpcut.js` + `video_jumpcut`)
- [ ] 115. Generatore SFX e basi Lo-Fi locali
- [x] 116. Simulatore 3 Commentatori pre-pubblicazione (`lib/creator-tools.js` + `/api/jarvis/simulate`)
- [ ] 117. Tracker competitor YouTube
- [x] 118. Banca delle Idee vocale (`lib/creator-tools.js` + `idea_add` / `idea_list`)
- [ ] 119. Briefing pre-riunione automatico
- [ ] 120. Inbox Zero assistito serale
- [x] 121. Gestore Abbonamenti & Scadenze (`lib/life.js` + `subscription_add`)
- [x] 122. Lista della Spesa intelligente per corsia (`lib/life.js` + `shopping_add`)
- [ ] 123. Modalità Viaggio completa nel pannello Mondo
- [x] 124. Habit Tracker con calcolo streak giornalieri (`lib/life.js` + `habit_check`)
- [x] 125. Protocolli di Emergenza con parola chiave: Privacy, Casa, Lavoro, Cinema (`lib/protocols.js` + `run_protocol`)
- [x] 126. Soundscapes immersivi WebAudio 100% locali: Pioggia, Astronave, Focus, Oceano (`public/jarvis.js`)
- [ ] 127. Chiamata proattiva iPhone CallKit da automazioni critiche
- [ ] 128. Second Brain live su audio loopback WASAPI
- [x] 129. Modalità Dream / Manutenzione Notturna automatica ore 03:00 (`lib/dream.js` + `/api/jarvis/dream`)
- [x] 130. Storia di ULTRON: Livelli, XP, ore risparmiate e medaglie (`lib/stats-story.js` + `/api/jarvis/story`)
