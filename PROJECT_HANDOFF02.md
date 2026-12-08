# Mein Wörterbuch (A1–B1) — Project Handover (`v7.4.2`)

## 1. Project Overview & Version
- **Project Goal**: A cozy, ad-free, privacy-first, mobile-first German learning web app (A1–B1) combining a fast dictionary, spaced-repetition flashcards with voice shadowing, an A1–B1 textbook grammar & dialogue trainer, and a living pixel-art cat garden for daily study motivation.
- **Current Version**: `v7.4.2` (Complete A1–B1 Core Suite + Polish)
- **Target Platform**: Static GitHub Pages Web App (100% HTML / CSS / Vanilla JS — zero React, npm, bundlers, servers, or paid APIs) + lightweight local Python builder for JSON & MP3 generation.
- **Environment & Tools**: Windows 11 Pro 64-bit (`D:\d_other\mein-woerterbuch\`) | VS Code Integrated Terminal (**PowerShell**) | GitHub Desktop / Git CLI | Tested on Mobile / iOS Safari & Chrome DevTools.
- **Coaching Style**: User is a curious copy-paste-level learner — explain steps clearly in plain English, use Surgical Patches for localized tweaks and Full-File Mode for new files or heavy refactors, and keep every file 100% verbatim and runnable.

---

## 2. Current Folder Tree & File Roles
`<script>` load order in `index.html` is strictly: **`app.js` → `garden_art.js` → `garden.js` → `grammar.js`**

```text
D:\d_other\mein-woerterbuch\
├── index.html             # App shell, 4-tab floating bottom nav, filter docks, and pop-up modals.
├── app.css                # 4 stationery themes (forest, cafe, sakura, night + auto), density/font/handedness scales, and responsive mobile styles.
├── app.js                 # Core Dictionary (debounced 6-tier search), Lesen SRS/Echo-Studio, Global Podcast, Stats/Backup, Option-B multi-select filter engine, verb cross-linker, and window.WB bridge.
├── garden_art.js          # Pure procedural 2× pixel-art canvas renderer (window.GART, 0 KB external PNGs): 6 sky phases, 4 seasons + holidays, 10 cats, and wilted flower sprites.
├── garden.js              # Panoramic parallax garden, 0-KB Web Audio Music Box, Tamagotchi AI (3-meal schedule + consequences + 5/5 rescue), 6 Word Mini-Games, and 1-Question Care Quiz.
├── grammar.js             # Tab 3 📘 Grammatik engine: Satz-Umbau & Tap-the-Mistake, Grammatik-Blitz & Dialogs, Stammformen-Sprint, Verben+Präp., Phonetik Echo-Studio, Spickzettel, and 📓 Vokabelheft miner.
├── build_vocab.py         # Offline Python script building vocab.json, grammar.json, and MD5-hashed Katja neural MP3s via edge-tts.
├── vocab.json             # Generated A1–B1 word database (~4,119 entries with optional English sentence translations).
├── grammar.json           # Generated A1–B1 textbook curriculum (units, dialogs, irregular verbs, and preposition verbs).
├── manifest.json          # PWA web app manifest for mobile home-screen installation.
├── apple-touch-icon.png   # iOS home-screen app icon.
├── .nojekyll              # Tells GitHub Pages to serve static files directly without Jekyll processing.
├── .gitattributes         # Git line-ending configuration.
├── HANDOVER.md            # This long-term project memory file.
├── csv/
│   ├── a1.csv / a2.csv / b1.csv             # Word lists (Word | Zh | Example | Einheit | Sentence En).
│   ├── grammar_a1.csv / a2.csv / b1.csv     # Textbook units, Redemittel, transforms, clozes, phonetics, and Q&A dialogs.
│   ├── verbs_a1.csv / a2.csv / b1.csv       # Irregular verbs (Infinitiv, er/es/sie, Präteritum, Perfekt with * for sein).
│   └── prep_verbs_a2.csv / b1.csv           # Verbs with prepositions (Akkusativ / Dativ + example + English exz).
└── audio/
    └── xx/<12-char-md5>.mp3                 # Deduplicated German Katja neural TTS clips.
```

---

## 3. Verified Working Features
- **Tab 1 — 🔍 Wörterbuch (Smart Dictionary)**:
  - Instant 6-tier ranked search (`90ms` debounce + fast `.includes()` pre-check) with scope selector (`Alles`, `Nur Wort`, `Nur Satz`, `Nur Bedeutung`) and recent-30 search history.
  - Color-coded `der / die / das` cards, unified `A2 · E1` pills, `der/die` slash noun parsing, word-ending hints (`💡`), and automatic verb cross-linking (`Prät:`, `sein`, `sich`, `+Präp.`) from `grammar.json`.
  - Toggleable English example sentence translations behind the universal **`文/A`** SVG icon, plus global **📻 Podcast** continuous playback.
- **Tab 2 — 🎤 Laut lesen (Read Aloud & Echo-Studio)**:
  - Full-card swipe (`✅ Kann ich` / `🔁 Noch mal`), Ebbinghaus SRS forgetting curve (`🌱→👑` + `🧠 %`), **⚡ Auto-Ton**, **🎧 Hör-Modus**, **🔀 Mischen**, and **▶️ Auto-Lautlesen** shadowing.
  - Remembers exact active card (`deckLastCardId`) across page refreshes & Auto-Shadowing, hides the `"Wort"` tag on non-nouns/non-verbs, and docks **⚡ 5-Min-Mix** steadily above the play bar without jumping.
  - **Echo-Studio** (`🎤` / `🗣️` / `🔁`) records up to **30 seconds** for comparing your pronunciation directly against Katja.
- **Tab 3 — 🎮 Spiele & 📘 Grammatik**:
  - Bottom thumb-reach `[🔤 Wörter | 📘 Grammatik]` switcher + `ℹ️` tooltip + collapsible `🎚️` filter drawer with **`[⬜ / ☑️]` multi-select** across all 4 filter bars (Wörterbuch, Lesen, Wörter-Spiele, and Grammatik).
  - **6 Word Games**: Gedächtnis-Rettung, Lückentext, Der/Die/Das (with responsive `clamp()` sizing for long compound nouns), Hör-Blitz, Satz-Puzzle, and strict-case Buchstabier-Duell.
  - **6 Grammatik Modes (Full A1 + A2 + B1)**: Satz-Umbau (Bubble Builder + **👆 Tap-the-Mistake** + Detektiv + Satz-Finish), Grammatik-Blitz + **💬 Dialog-Antwort** (separate question/reply audio), Stammformen-Sprint (2-part cards, crisp `hat`/`ist` buttons, lookalike Partizip II, Katja `ap3` `er/es/sie` audio), Verben+Präp. (Akk/Dat + contraction handling), Phonetik Echo-Studio (30s recording), and Kurz-Spickzettel (`⭐ sein` / `🔄 sich` filters).
  - Zero-API **📓 Vokabelheft** sentence miner (compact icon-only `📓` toggle) + universal `[🔊]`/`[💬]` replay buttons in every game feedback box.
- **Tab 4 — 🌱 Lebendiger Wörter-Garten**:
  - Panoramic 2× pixel-art world with 6 time-of-day skies, 4 seasons + holidays, 10 collectible cats, wildlife visitors, continuous rain wraparound, and 0-KB cozy Web Audio Music Box (`🎵`/`🎶` — defaults ON, auto-resumes on Garden tab entry, ducks when Katja speaks).
  - Realistic **3 daily meal windows** (`🌅 Morgen` 05–11, `☀️ Nachmittag` 12–17, `🌙 Abend` 18–04) across hand-feeding and shared bowl; 1-day neglect wilts 1 blooming flower (1-question heal) or makes a cat unhappy (1-question `🎾 Aufmuntern`); 2-day neglect sends cats home until a **5/5 random mini-game** unlock challenge is passed.
  - Broadcast marquee elevates onto `document.body` (`z-index: 105`) so alerts scroll cleanly above open modals.
- **Tab 5 — 📊 Stand & UI Polish**:
  - 30-day heatmap, 150-action audit trail, level progress bars, granular font/density/handedness controls, JSON clipboard backup/import, Secret Cheat Door, and unified emoji icons (`✖️`, `⬅️`, `➡️`, `▶️`, `⏸️`, `🔽`, `🔼`, `↔️`, `⬜`, `☑️`, `⭐`, `ℹ️`) while preserving `/` and `+`.

---

## 4. Key Technical Decisions & Setup Notes
- **Data & CSV Contracts (`csv/` → JSON via `build_vocab.py`)**:
  - **Word CSVs** (`csv/a1.csv`, `a2.csv`, `b1.csv`, 5 cols): `Word | Zh | Example | Einheit | Sentence En (optional)`
    → `vocab.json`: `[{ id, lvl, g, w, zh, ex, aw, aex, u?, exz? }]`
  - **Grammar CSVs** (`csv/grammar_a1.csv`, `a2`, `b1`, `;`-delimited, 9 cols): `lvl;unit;title;kind;rule;prompt;answer;extra;exz`
    (`kind`: `redemittel`, `transform`, `cloze`, `phonetik`, `dialog`)
  - **Verb CSVs** (`csv/verbs_a1.csv`, `a2`, `b1`, `;`-delimited, 5 cols): `lvl;inf;p3;prt;prf` (`*` on `prf` = `sein`-Perfekt; generates `a` 3-form MP3 + `ap3` `er, es, sie <p3>` MP3)
  - **Prep-Verb CSVs** (`csv/prep_verbs_a2.csv`, `b1`, `;`-delimited, 6 cols): `lvl;v;p;kasus;ex;exz`
    → `grammar.json`: `{ units: [{ id, lvl, unit, title, redemittel, transforms, clozes, phonetik, dialogs }], irregularVerbs: [...], prepVerbs: [...] }`
- **Storage & Globals**:
  - `localStorage` key: `STORAGE_KEY = "mein_woerterbuch_progress_v1"` (holds `stars`, `again`, `known`, `srs`, `achievements`, `daily`, `quests`, `history`, `auditLog`, `searchHistory`, `grammar`, `garden`, multi-select filter arrays, `deckLastCardId`, `gardenMusic`, and appearance settings).
  - Shared globals: `window.WB` (`app.js`), `window.GART` (`garden_art.js`).
- **Mandatory Mobile & iOS Safari Guardrails (NEVER Regress)**:
  1. Inputs use `font-size: max(16px, 1rem);` (prevents iOS auto-zoom).
  2. Double-tap zoom blocked via viewport meta, `touch-action: manipulation`, and JS guard.
  3. `.card-stage { overflow: hidden; }` and `overflow-x: clip` (keeps sticky headers working).
  4. Re-apply `playbackRate` inside `loadedmetadata`; preload current + next MP3 via `WB.preloadAudio()`.
  5. Echo `MediaRecorder`: prefer `audio/mp4`, call `start(200)`, pass `{ type: finalMime }` to `Blob`, 30s safety cap (`30000`), and stop tracks cleanly on tab/modal exit.
  6. Use strictly relative `./` paths + `.nojekyll` + `manifest.json` + `navigator.storage.persist()`.
- **Local PowerShell Workflow (No API Keys / No `.env` Secrets Required)**:
  - Rebuild JSONs only (~1s): `python build_vocab.py --no-audio`
  - Rebuild Grammatik JSON + generate missing Katja MP3s: `python build_vocab.py --grammar-only`
  - Test locally: `python -m http.server 8000` → open `http://localhost:8000` (`Ctrl+Shift+R`)

---

## 5. Known Quirks & Next Planned Steps
- **Copyright & Public Sharing Note**: Current A1–B1 textbook datasets come from Cornelsen's *Das Leben* and audio uses Microsoft's unofficial `edge-tts` endpoint — ideal for private personal study and informal teacher demos, **not** cleared for public/institutional redistribution (e.g., Goethe-Institut official channels).
- **Returning Users & Garden Music**: Any browser that already saved `gardenMusic: false` from v7.0 needs one tap on `🎵` to switch to `🎶`, after which it auto-plays on every Garden visit.
- **Next Planned Steps**:
  1. *(Optional)* Add **B2** textbook CSVs (`csv/b2.csv`, `csv/grammar_b2.csv`, `csv/verbs_b2.csv`, `csv/prep_verbs_b2.csv`) — `build_vocab.py` and `grammar.js` can support B2 with minimal updates (`["A1", "A2", "B1", "B2"]` level arrays).
  2. *(Optional)* Create a separate **100% Copyright-Clean Public Demo** branch (50–100 original sentences + browser TTS) if sharing publicly or emailing Goethe-Institut Shanghai.
  3. Continue polishing any UX tweaks discovered during daily iPhone study.

---

## 6. Milestone Stamp
- **Latest Commit Title**: `v7.4.2: Switch UI symbols to emojis, fix Garden music auto-play, and raise Echo recording cap to 30s`
- **Summary**: Completed full A1–B1 textbook cores with English sentence translations (`文/A`), realistic 3-meal Tamagotchi pet care + 5/5 rescue challenge, Tap-the-Mistake & Dialog modes, universal `[🔊]/[💬]` game audio replay, unified emoji UI symbols, auto-playing cozy Garden music, and 30-second Echo recording.