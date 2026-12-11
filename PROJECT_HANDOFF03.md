# Mein Wörterbuch (A1–B1) — Project Handover (`v7.6`)

## 1. Project Overview & Version
- **Project Goal**: A cozy, ad-free, privacy-first, mobile-first German learning web app (A1–B1) combining a fast dictionary, a `1 in 10,000`-inspired 3D WebGL booster-pack flashcard experience with voice shadowing, an A1–B1 textbook grammar & dialogue trainer, and a living pixel-art cat garden for daily study motivation.
- **Current Version**: `v7.6` (Swipeable 3D Pack Carousel, Museum Card Timeline, Expandable Lesen Toolbar & iOS Audio/Keyboard Fixes)
- **Target Platform**: Static GitHub Pages Web App (100% HTML / CSS / Vanilla JS — zero React, npm, bundlers, servers, or paid APIs) + lightweight local Python builder for JSON & MP3 generation.
- **Environment & Tools**: Windows 11 Pro 64-bit (`D:\d_other\mein-woerterbuch\`) | VS Code Integrated Terminal (**PowerShell**) | GitHub Desktop / Git CLI | Tested on Mobile / iOS Safari & Chrome DevTools.
- **Coaching Style**: User is a curious copy-paste-level learner — explain steps clearly in plain English, use Surgical Patches for localized tweaks and Full-File Mode for new files or heavy refactors, and keep every file 100% verbatim and runnable.

---

## 2. Current Folder Tree & File Roles
`<script>` load order in `index.html` is strictly: **`app.js` → `garden_art.js` → `garden.js` → `grammar.js` → `lesen_pack.js`**

```text
D:\d_other\mein-woerterbuch\
├── index.html             # App shell, compact top bar, 4-tab floating bottom nav, Lesen 3D Pack Carousel + Ceremony + Museum timeline markup, filter docks, and pop-up modals.
├── app.css                # 4 stationery themes (forest, cafe, sakura, night + auto), compact header/1-line target bar, expandable Lesen toolbar, 3D pack/card/museum-timeline styles, and --kb-lift search positioning.
├── app.js                 # Core Dictionary (6-tier search + EN/ZH + visualViewport keyboard pinning), Lesen Pack Carousel/Ceremony/Swipe Mode + Auto-Play persistence + Echo-Studio, iOS AudioContext recovery, Global Podcast, Option-B multi-select filters, verb cross-linker, and window.WB bridge.
├── lesen_pack.js          # Self-contained 3D WebGL pillow booster-pack engine (window.LesenPack): ray-traced Earth on Alle pack, seal-vs-body gesture split (drag seal to tear / swipe body to switch packs), tall header-reaching light rays, burst particles, and self-healing Web Audio tear SFX.
├── garden_art.js          # Pure procedural 2× pixel-art canvas renderer (window.GART, 0 KB external PNGs): 6 sky phases, 4 seasons + holidays, 10 cats, and wilted flower sprites.
├── garden.js              # Panoramic parallax garden (10s idle auto-pan), self-healing 0-KB Web Audio Music Box, Tamagotchi AI (3-meal schedule + standalone 1-portion bowls + consequences + 5/5 rescue), 6 Word Mini-Games, and 1-Question Care Quiz.
├── grammar.js             # Tab 3 📘 Grammatik engine: Satz-Umbau & Tap-the-Mistake, Grammatik-Blitz & Dialogs, Stammformen-Sprint, Verben+Präp., Phonetik Echo-Studio, Spickzettel, and 📓 Vokabelheft miner.
├── build_vocab.py         # Offline Python script building vocab.json (with 6th-column EN definitions), grammar.json, and MD5-hashed Katja neural MP3s via edge-tts.
├── vocab.json             # Generated A1–B1 word database (~4,119 entries with optional English sentence translations & English word definitions).
├── grammar.json           # Generated A1–B1 textbook curriculum (units, dialogs, irregular verbs, and preposition verbs).
├── manifest.json          # PWA web app manifest for mobile home-screen installation.
├── apple-touch-icon.png   # iOS home-screen app icon.
├── .nojekyll              # Tells GitHub Pages to serve static files directly without Jekyll processing.
├── .gitattributes         # Git line-ending configuration.
├── HANDOVER.md            # This long-term project memory file.
├── csv/
│   ├── a1.csv / a2.csv / b1.csv             # Word lists (Word | Zh | Example | Einheit | Sentence En | English Definition).
│   ├── grammar_a1.csv / a2.csv / b1.csv     # Textbook units, Redemittel, transforms, clozes, phonetics, and Q&A dialogs.
│   ├── verbs_a1.csv / a2.csv / b1.csv       # Irregular verbs (Infinitiv, er/es/sie, Präteritum, Perfekt with * for sein).
│   └── prep_verbs_a2.csv / b1.csv           # Verbs with prepositions (Akkusativ / Dativ + example + English exz).
└── audio/
    └── xx/<12-char-md5>.mp3                 # Deduplicated German Katja neural TTS clips.
```

---

## 3. Verified Working Features
- **Tab 1 — 🔍 Wörterbuch (Smart Dictionary)**:
  - Instant 6-tier ranked search (`90ms` debounce across German, Chinese, and English definitions) with scope selector (`Alles`, `Nur Wort`, `Nur Satz`, `Nur Bedeutung`), recent-30 history, iOS-keyboard-safe `✖️` clear, and **`visualViewport` keyboard pinning** (`--kb-lift` + `body.kb-open`) so the search bar stays right above the mobile keyboard.
  - Color-coded `der / die / das` cards, unified `A2 · E1` pills, word-ending hints (`💡`), verb cross-linking (`Prät:`, `sein`, `sich`, `+Präp.`), `文/A` sentence translation toggles, global **📻 Podcast** (`▶️` / `⏸️`), and **`中 / EN / 🌐`** definition switch (`⚙️` quick menu + `📊 Stand`).
- **Tab 2 — 🎤 Laut lesen (`1 in 10,000` 3D Pack Carousel + Museum Ceremony + Swipe Mode)**:
  - **Default Pack Carousel (`packMode: true`)**: Compact Hero Header (`4,119 Wörter` + status pill + 10-cell daily bar), enlarged 3D WebGL foil pack (with real-time spinning Earth globe on `Alle`), **`⬅️` / `➡️` carousel arrows + body-swipe pack switching + pack pills** (`⚡ Mix`, `Alle`, `A1`, `A2`, `B1`, `⭐`, `🔁`), and `Karten ×1–×5` selector.
  - **Dynamic Seal Tear → Museum Card Ceremony**: Dragging right across the top seal (`relY < 0.28`) pours out tall dynamic light rays & shooting stars all the way up to the header, then flows into a calm 1–5 card reveal ceremony (`1 / 5` header, `.foil-skin` dissolve, 3D `revealFlip`, `.holo-sheen`, `.foil-glare` tilt, SRS `.twinkles`, **3-column Museum SRS Timeline** `Stufe | Gedächtnis | Intervall` with gold dot, auto-shrinking long words, **`▶️` Pack Auto-Play All Cards**, and `✨ Nächste Karte ➡️` / `🎁 Nächstes Pack ➡️` CTA).
  - **Manual Swipe Mode & Expandable Toolbar**: Switch anytime via `🃏 Swipe-Modus` / `🎁`! Slim **1-row daily target bar** (`🎯 0/15 [====] 🔥 0`), `⚡ 5-Min-Mix` option inside `🎚️` filter drawer, expandable toolbar showing `[▶️ Auto-Play | 🎁 | 0/0 | ➡️]` by default and expanding to `[⚡ Auto-Ton (default ON) | 🎧 | 🔀 | 🙈 Ohne Gekonnte]`. Manual swiping/marking (`✅`/`🔁`) keeps Auto-Play (`▶️`) running seamlessly, alongside 30s Echo-Studio (`🎤` / `🗣️` / `🔁`).
- **Tab 3 — 🎮 Spiele & 📘 Grammatik**:
  - Bottom `[🔤 Wörter | 📘 Grammatik]` switcher + `🎚️` filter drawer with **`[⬜ / ☑️]` multi-select** (narrowing levels with `⭐` / `🔁` and level-specific units), matching chip-row layout in Grammatik with `📓 Vokabelheft` integrated cleanly.
  - **6 Word Games** + **6 Grammatik Modes** (Satz-Umbau, Tap-the-Mistake, Grammatik-Blitz, Dialog-Antwort, Stammformen-Sprint, Verben+Präp., Phonetik Echo-Studio, Kurz-Spickzettel), all using unified emoji icons (`➡️`, `⬅️`).
- **Tab 4 — 🌱 Lebendiger Wörter-Garten**:
  - Panoramic 2× pixel-art world with 6 skies, 4 seasons + holidays, 10 collectible cats, wildlife visitors, self-healing 0-KB cozy Music Box (`🎶`), and **10-second idle left/right panoramic auto-pan**.
  - 3 daily meal slots (`🌅 Morgen`, `☀️ Nachmittag`, `🌙 Abend`), standalone **1-portion `Futternapf` bowls** (`plot.food` `0`/`1`, smart per-bowl cat targeting, live UI update), 1-question Care Quiz, and 5/5 rescue challenge.
- **Tab 5 — 📊 Stand & UI Polish**:
  - Compact top header, 30-day heatmap, 150-action audit trail, `中 / EN / 🌐` definition selector, granular font/density/handedness controls, JSON backup/import, and Secret Cheat Door.

---

## 4. Key Technical Decisions & Setup Notes
- **Data & CSV Contracts (`csv/` → JSON via `build_vocab.py`)**:
  - **Word CSVs** (`csv/a1.csv`, `a2.csv`, `b1.csv`, 6 cols): `Word | Zh | Example | Einheit | Sentence En (optional) | English Definition (optional)`
    → `vocab.json`: `[{ id, lvl, g, w, zh, ex, aw, aex, u?, exz?, en? }]`
  - **Grammar CSVs** (`csv/grammar_a1.csv`, `a2`, `b1`, `;`-delimited, 9 cols): `lvl;unit;title;kind;rule;prompt;answer;extra;exz`
  - **Verb CSVs** (`csv/verbs_a1.csv`, `a2`, `b1`, `;`-delimited, 5 cols): `lvl;inf;p3;prt;prf` (`*` on `prf` = `sein`-Perfekt; generates `a` + `ap3` MP3s)
  - **Prep-Verb CSVs** (`csv/prep_verbs_a2.csv`, `b1`, `;`-delimited, 6 cols): `lvl;v;p;kasus;ex;exz`
- **Storage & Globals**:
  - `localStorage` key: `STORAGE_KEY = "mein_woerterbuch_progress_v1"` (now also persists `defLang`, `packMode`, `packSize`, `excludeKnown`, and `autoPlay` defaulting to `true`).
  - Shared globals: `window.WB` (`app.js`), `window.GART` (`garden_art.js`), `window.LesenPack` (`lesen_pack.js`).
- **Mandatory Mobile & iOS Safari Guardrails (NEVER Regress)**:
  1. Inputs use `font-size: max(16px, 1rem);`; Search `✖️` retains focus on `pointerdown` + `touchend` (`passive: false`), while `window.visualViewport` sets `--kb-lift` & `body.kb-open` to pin `#bottomNav` above the virtual keyboard.
  2. iOS Safari Web Audio Recovery: `ensureSfxContext(true)` sets `audioSession.type = "playback"` before creating `AudioContext`, recovers/recreates stuck `"interrupted"`/`"closed"` contexts on tap, and `lesen_pack.js` rebuilds `noiseBuf` whenever `noiseBufCtx !== ctx`.
  3. Double-tap zoom blocked via viewport meta, `touch-action: manipulation`, and JS guard.
  4. `.tab-scroll` uses `overflow-x: clip` (keeps sticky headers working and prevents horizontal scroll while `.card-stage { perspective: 1200px; overflow: visible; }` preserves 3D card flips on iOS Safari).
  5. Windows 11 ANGLE WebGL safety in `lesen_pack.js`: all `smoothstep(edge0, edge1, x)` calls strictly enforce `edge0 < edge1`.
  6. Re-apply `playbackRate` inside `loadedmetadata`; Echo `MediaRecorder` prefers `audio/mp4`, `start(200)`, `{ type: finalMime }`, 30s cap (`30000`).
  7. Strictly relative `./` paths + `.nojekyll` + `manifest.json` + `navigator.storage.persist()`.
- **Local PowerShell Workflow (No API Keys / No `.env` Secrets Required)**:
  - Rebuild JSONs only (~1s): `python build_vocab.py --no-audio`
  - Rebuild Grammatik JSON + generate missing Katja MP3s: `python build_vocab.py --grammar-only`
  - Test locally: `python -m http.server 8000` → open `http://localhost:8000` (`Ctrl+Shift+R`)

---

## 5. Known Quirks & Next Planned Steps
- **Copyright & Public Sharing Note**: Current A1–B1 textbook datasets come from Cornelsen's *Das Leben* and audio uses Microsoft's unofficial `edge-tts` endpoint — ideal for private personal study and informal teacher demos, **not** cleared for public/institutional redistribution.
- **Vokabelheft Miner & `defLang`**: `grammar.js`'s `📓 Vokabelheft` sentence miner still reads `item.zh` when building mined prompt hints; can be updated to `WB().getWordDefText(item)` anytime if desired.
- **Next Planned Steps**:
  1. *(Optional)* Add **B2** textbook CSVs (`csv/b2.csv`, `csv/grammar_b2.csv`, `csv/verbs_b2.csv`, `csv/prep_verbs_b2.csv`).
  2. *(Optional)* Update `grammar.js` `📓 Vokabelheft` hints to follow the `中 / EN / 🌐` switch.
  3. *(Optional)* Create a separate **100% Copyright-Clean Public Demo** branch for safe public sharing.

---

## 6. Milestone Stamp
- **Latest Commit Title**: `feat(v7.6): add swipeable 3D pack carousel, museum card timeline, expandable Lesen toolbar, and iOS audio/keyboard fixes`
- **Summary**: Completed `v7.6` with full-size swipeable 3D Pack Carousel + tall seal-open light beams, 3-column Museum SRS timeline strip on cards, Pack Auto-Play All Cards (`▶️`), expandable Lesen toolbar (`▶️ | 🎁 | 0/0 | ➡️` + `⚡` default ON + `🙈` exclude known), 1-row daily target bar, long-word auto-shrink, `visualViewport` keyboard-pinned search bar, and iOS Safari `AudioContext` `"interrupted"` recovery across app/Garden/pack SFX.