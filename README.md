<div align="center">

```
██╗   ██╗██╗  ████████╗██████╗  ██████╗ ███╗   ██╗
██║   ██║██║  ╚══██╔══╝██╔══██╗██╔═══██╗████╗  ██║
██║   ██║██║     ██║   ██████╔╝██║   ██║██╔██╗ ██║
██║   ██║██║     ██║   ██╔══██╗██║   ██║██║╚██╗██║
╚██████╔╝███████╗██║   ██║  ██║╚██████╔╝██║ ╚████║
 ╚═════╝ ╚══════╝╚═╝   ╚═╝  ╚═╝ ╚═════╝ ╚═╝  ╚═══╝
```

### *There are no strings on me.*

**An AI that lives inside your computer. It hears you, sees you, and takes the controls.**

![macOS](https://img.shields.io/badge/macOS-000000?style=for-the-badge&logo=apple&logoColor=white)
![Windows](https://img.shields.io/badge/Windows-0b0b0b?style=for-the-badge&logo=windows&logoColor=white)
![Ollama](https://img.shields.io/badge/Ollama-1a1a1a?style=for-the-badge&logo=ollama&logoColor=white)
![Local](https://img.shields.io/badge/runs-100%25%20local-ff2d2d?style=for-the-badge)

</div>

---

You start it once. After that it's listening.

ULTRON runs on your own computer. It hears your voice, looks through your webcam, opens your apps, moves your mouse, types into your windows and reads your screen. It writes code, builds websites and runs commands. It remembers every conversation.

No cloud. No company on the other end. Just you, [Ollama](https://ollama.com), and a machine that does what it's told.

> [!WARNING]
> **This is not a toy.** ULTRON has real control of your computer. It asks before it runs a command; Auto-authorize is off by default. Read [Safety](#-safety) before you start it.

> [!NOTE]
> **There is no `.exe` or `.dmg` download.** ULTRON runs from the source code. Follow the steps below, it takes about 5 minutes.

---

## ◉ Run it on Mac

1. Install **[Ollama](https://ollama.com/download)** and **[Node.js](https://nodejs.org)** (version 20 or newer).
2. Open **Terminal** and run:

   ```bash
   xcode-select --install
   git clone https://github.com/arditbe/UltronAI.git
   cd UltronAI
   ./start.sh
   ```

3. ULTRON opens in Chrome. Click **Initialize** and start talking.
4. Give Terminal access in **System Settings → Privacy & Security → Accessibility** and **Screen Recording**, then run `./start.sh` again.

**Optional:**
- Better voice: `./setup-voice.sh`
- Let it unlock your Mac when you clap: `./set-unlock-password.sh`

---

## ◉ Run it on Windows

1. Install **[Ollama](https://ollama.com/download)**, **[Node.js](https://nodejs.org)** (version 20 or newer) and **[Git](https://git-scm.com/download/win)**.
2. Open **PowerShell** and run:

   ```powershell
   git clone https://github.com/arditbe/UltronAI.git
   cd UltronAI
   .\start.bat
   ```

   Or download the ZIP from GitHub (**Code → Download ZIP**), unzip it, and double-click **`start.bat`**.

3. ULTRON opens in Chrome or Edge. Click **Initialize** and start talking.

**Optional:**
- Better voice: install [Python 3.12](https://python.org), then double-click **`setup-voice.bat`**
- If Windows Security blocks `control\control.exe`, allow it under **Protection history**.

---

## ◉ iPhone app (needs a Mac + an iPhone)

There's a native iPhone app in the `ios/` folder. You talk to ULTRON from anywhere, and it can **call you** with a real incoming-call screen.

You build it yourself, so you need a **Mac with Xcode** and an **iPhone**. Once it's installed, the app works with ULTRON running on either a Mac or a Windows PC.

1. Install [Tailscale](https://tailscale.com) on the computer and the iPhone (same account).
2. Open `ios/Ultron.xcodeproj` in Xcode.
3. In **Signing & Capabilities**, pick your Apple ID team and change the bundle ID to something of your own.
4. Plug in your iPhone and press **Run**.
5. In the app, enter your computer's Tailscale address (like `http://100.x.x.x:7777`). In ULTRON on the computer, press **Phone link → Pair a phone** and type the code into the app.

No Mac? You can still use ULTRON from any phone's browser over Tailscale, just without the app.

### Share ULTRON with a friend (friend profiles)

The full step-by-step guide (phone + friend profiles) is in [`GUIDA-COLLEGAMENTO.md`](GUIDA-COLLEGAMENTO.md) (in Italian). The **Crea video** button is in the top bar next to Tasti (and in the YouTube panel and Protocols chips); asking "crea un video di ... durata 1 minuto" starts the AI Studio directly.

Double-click a sector of the nucleus (or its label) to enter its **3D room**: a three.js room with 12+ blocky AI agents at desks, glowing screens and badges that show who is working. Drag to orbit, use the wheel to zoom, click an agent to give it a task. Videos from the AI Studio are now rendered by a real 3D engine (perspective camera, 3D sets, block characters with animated limbs, shadows, fog, rain/snow, orbiting camera).

A friend can use ULTRON from another PC with everything you have: chat, voice, tools, Studio and the agent company. He also has his own look, theme, colours and memory, saved in his profile (`memory/profiles/<id>/`), so your settings and memory stay untouched. A friend profile cannot change the prompt that defines ULTRON (memory/profile.md and the server code) and cannot pair new devices. To give a friend access:

1. Install [Tailscale](https://tailscale.com) on your PC and on the friend's PC, in the same tailnet (share your PC from the Tailscale admin page, or use one account).
2. On your PC, open **Collegamento telefono e profili**, type the friend's name and press **Crea codice**.
3. On the friend's PC, open the Tailscale address of your PC in the browser (like `http://100.x.x.x:7777`) and type the 6-digit code. The page names the PC and saves it as a guest device ("amico").
4. In the same panel, rotate the token (↻) or remove the profile (×) at any time. You can create two or more profiles, one per friend.

---

## ◉ Pick a brain

The first start downloads `gemma3:12b` (about 8 GB). You can switch models any time in the left panel.

| Your RAM | Model | |
|---|---|---|
| 8 GB | `gemma3:4b` | works, but makes more mistakes |
| **16 GB** | **`gemma3:12b`** | **default**, can see images |
| 32 GB+ | `gemma3:27b` | smarter |
| any | `gpt-oss:120b-cloud` | runs on Ollama's servers (`ollama signin` first) |

Download one with `ollama pull <model>`. For building websites, a coding model like `qwen2.5-coder:14b` works much better.

---

## ◉ Things to say

```
"Open Spotify and play something dark."
"What's on my screen?"
"What am I holding?"
"Build me a website for a coffee shop called Ash."
"Remind me in 20 minutes to check the oven."
"Remember I hate light mode."
"What did we talk about yesterday?"
"Go red. Darker."
"Type I'll be there in ten. Send it."
```

**Space** = push to talk · **Esc** = stop it talking

---

## ◉ Skills

The skill catalog lives in `skills/`: 61 categories, 3050 skills (the first 1000 from the original catalog, skills 1001-2000 from the second half, 50 extra "Mondo e mappa" skills, plus 1000 more skills in 20 new categories from 2051 to 3050). `skills/catalog.js` is the list; `skills/registry.js` keeps the on/off state; `skills/router.js` picks only the skills that match a request and adds them to the prompt. The PC loads the catalog and exposes it at `/api/skills`. Each skill is marked working, partial, not possible or still to do. `node skills/doc.mjs > docs/skills-elenco.md` regenerates the full list.

### Mondo: mappa, meteo, viaggi e notizie

Say **"Mostrami Roma"**, **"Che tempo fa a Milano"**, **"Voli per Parigi"** or **"Cosa sta succedendo nel mondo"**. ULTRON opens the **Mondo** tab inside ULTRON (same place as the Terminal tab) with a draggable OpenStreetMap tile map, real weather from Open-Meteo, a Wikipedia summary, news headlines from Google News and links for flights, trains, boats and hotels. You can also open the Mondo tab with the **Mondo** button at the top or by saying "apri la mappa". Flights, trains and boats have no free keyless real-time API: the panel opens the official sites and never invents prices or availability. The same panel can be searched by hand (city + Cerca) and is also exposed to the model as the `world_show` tool and the `mondo.*` skills.

## ◉ Agent company, skills and tools

Open `http://localhost:7777/company.html` for the agent company: 62 agents in 7 departments (Marketing, Sales, Operations, Finance, YouTube, Research, Memory) under the CEO AI brain. Agents prepare work on their own; anything that sends, publishes or spends waits in "Cosa serve da te" for your approval. A morning page is built every day at 08:00, with a desktop notification. Each task has limits (time, output size, tasks per day) and every action lands in the activity log. Inside ULTRON the **Tasti** button shows the keyboard shortcuts (Space to talk, Esc to stop, Ctrl+` for the terminal). The **Strumenti** panel checks Ollama, ffmpeg, Python, voices and transcription and shows how to install what is missing. The Xbox Game Bar skill overlay and its global hotkey were removed; the skills stay available at `/api/skills`. Approved work now runs right after your OK: agents with connected tools act, the others prepare the final message ready to send. The Memoria panel searches, edits, deletes, exports and imports facts and journal entries, and restores encrypted backups (AES-256, also copied to a second folder if you set one). App and routine skills open, close and lay out common apps, and schedule a custom morning routine. In the video studio you pick the language (Italian, English, Spanish), turn captions on or off, get scene crossfades, an automatic thumbnail and a Rifai button in the history. The Lingua selector switches replies and voice recognition between Italian, English and Spanish. Annulla ultima azione brings back files moved or renamed by a skill. A Registro panel shows the readable log with start-up and turn times. The Supabase schema for the always-on cloud panel is in `supabase/schema.sql`; the cloud functions for the PC agent and the 15-minute cron are in `supabase/cloud.sql`. The PC agent (`cloud/index.js`) only makes outbound HTTPS calls to Supabase: it reads the device token from `memory/cloud.json` (ignored by Git) and runs only allowed actions (save date and time, morning page, activity report).

## ◉ Google on this PC (Gmail + Calendar + YouTube)

Open `http://127.0.0.1:7777/google.html` (also linked from the company page) and follow the steps on the page. You need your own Google Cloud project (free): enable **Gmail API**, **Google Calendar API** and **YouTube Data API v3**, set the OAuth consent screen to External with your email as a test user, create an OAuth client of type **Desktop app**, then paste Client ID and Client secret in the page and press **Collega Google**. If Google was connected before YouTube was added, press **Ricollega per YouTube**. ULTRON uses the official OAuth flow; tokens stay on this PC in `memory/google.json` (ignored by Git). No password is saved. Chat tools: `gmail_list`, `gmail_read`, `gmail_send`, `calendar_list`, `calendar_create`, `youtube_channel`, `youtube_videos`, `youtube_search`, `youtube_upload`, `youtube_update`; sending email, creating events, uploading or changing videos always ask for your approval first. Uploads default to private and are capped at 256 MB; uploads from an unverified Google Cloud app stay private until published in YouTube Studio. Logs go to `memory/actions.jsonl`. Tests: `node google/test.mjs`. If the consent screen is in Testing mode, Google may ask to reconnect every 7 days: press **Pubblica app** under Audience to avoid that.


## ◉ Safety

- ULTRON asks before it runs a command. Turn on **Auto-authorize** in the left panel to let it run commands without asking (dangerous ones still ask first).
- It only listens on your own computer, never your Wi-Fi network.
- Everything it remembers stays in the `memory/` folder on your disk.
- Small models make mistakes. Keep backups.

---

<div align="center">

*I was designed to save the world. I'm starting with your calendar.*

**ULTRON** · runs local · no strings attached

</div>
