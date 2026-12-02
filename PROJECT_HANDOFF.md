# Mein Wörterbuch (A1–B1) — Project Handoff (v7.4)

## Role & Collaboration Rules
- User is a coding beginner (copy-paste level) maintaining a 100% static, mobile-first German learning web app hosted on GitHub Pages (HTML / CSS / Vanilla JS + 1 Python builder — zero React/npm/bundlers/paid APIs).
- Delivery modes:
  - **Mode B (Surgical Patch)** for small edits (<= 30 lines, 1–2 spots): exact `FIND` / `REPLACE` blocks with `Ctrl+F` search phrases + plain-English micro-lesson.
  - **Mode A (Full-File)** only for brand-new files, major refactors, or when user replies `"full file"` (output 1 complete file per reply, no stubs/ellipses).
- Always run a brief Pre-Flight Contract Check before code and Post-Write Self-Diagnosis Gate after code.
- Always advise a concise Git commit message when asked `"commit"`.

## Project Folder & `<script>` Load Order (`index.html`)
1. `app.css` — 4 stationery themes (`forest`, `cafe`, `sakura`, `night` + `auto`), density/font/handedness scales, bottom thumb-reach docks.
2. `app.js` — Core Dictionary (6-tier ranked debounced search), Tab 2 Lesen (SRS, Echo-Studio, `deckLastCardId` memory), global Podcast, Stats/Heatmap/Backup, Option-B multi-select filter engine, verb cross-linker, `window.WB` bridge.
3. `garden_art.js` — Pure procedural 2× pixel-art canvas renderer (`window.GART`, 0 KB external PNGs), 6 sky phases, 4 seasons + holidays, 10 cats, wilted flower state.
4. `garden.js` — Panoramic parallax garden, 0-KB Web Audio Music Box (`🎵`), Tamagotchi AI (3 daily meal slots: Morgen/Nachmittag/Abend; 1-day neglect -> wilted flower or unhappy cat; 2-day neglect -> goes home until 5/5 random mini-game unlock), 6 Word Mini-Games + 1-Question Care Quiz.
5. `grammar.js` — Tab 3 `📘 Grammatik` engine (Satz-Umbau + 👆 Tap-the-Mistake + Detektiv, Grammatik-Blitz + 💬 Dialog-Antwort, Stammformen-Sprint with 2-part cards + `hat/ist` + lookalike Partizip II + `ap3` audio, Verben+Präp., Phonetik Echo-Studio, Kurz-Spickzettel with `sein`/`sich` filters, Zero-API `📓 Vokabelheft` sentence miner).
6. `build_vocab.py` — Offline Python builder (`edge-tts`, `de-DE-KatjaNeural`, MD5 paths `audio/xx/hash.mp3`). Flags: `--no-audio`, `--grammar-only`, `--limit N`.

## Data & CSV Contracts (`csv/` -> JSON)
- **Word CSVs** (`csv/a1.csv`, `a2.csv`, `b1.csv`, 5 cols): `Word | Zh | Example | Einheit | Sentence En (optional)`
  -> `vocab.json`: `[{ id, lvl, g, w, zh, ex, aw, aex, u?, exz? }]`
- **Grammar CSVs** (`csv/grammar_a1.csv`, `a2`, `b1`, `;`-delimited, 9 cols): `lvl;unit;title;kind;rule;prompt;answer;extra;exz`
  (`kind`: `redemittel`, `transform`, `cloze`, `phonetik`, `dialog`)
- **Verb CSVs** (`csv/verbs_a1.csv`, `a2`, `b1`, `;`-delimited, 5 cols): `lvl;inf;p3;prt;prf` (`*` on `prf` = `sein`-Perfekt; generates `a` 3-form MP3 + `ap3` `er, es, sie <p3>` MP3)
- **Prep-Verb CSVs** (`csv/prep_verbs_a2.csv`, `b1`, `;`-delimited, 6 cols): `lvl;v;p;kasus;ex;exz`
  -> `grammar.json`: `{ units: [{ id, lvl, unit, title, redemittel, transforms, clozes, phonetik, dialogs }], irregularVerbs: [...], prepVerbs: [...] }`

## Shared Conventions & Storage
- `localStorage` key: `STORAGE_KEY = "mein_woerterbuch_progress_v1"` (holds `stars`, `again`, `known`, `srs`, `achievements`, `daily`, `quests`, `history`, `auditLog`, `searchHistory`, `grammar`, `garden`, multi-select filter arrays, `deckLastCardId`, `gardenMusic`, appearance prefs).
- Shared globals: `window.WB` (`app.js`), `window.GART` (`garden_art.js`).
- UI conventions: 4-item floating bottom nav (`Suche` joined pill + `Lesen` + `Spiele/Grammatik` + `Garten`), `[☐/☑]` multi-select on all 4 filter bars, `ℹ️` info buttons, universal `文/A` SVG translate icon (`exz`), `[🔊]/[💬]` audio replay in all game feedback boxes, broadcast ticker elevates onto `document.body` (`z-index: 105`) over open modals.

## Mandatory Mobile & iOS Safari Guardrails (NEVER Regress)
1. Inputs use `font-size: max(16px, 1rem);` (no iOS auto-zoom).
2. Double-tap zoom blocked via viewport meta, `touch-action: manipulation`, and JS guard.
3. `.card-stage { overflow: hidden; }` and `overflow-x: clip` (keeps sticky headers working).
4. Re-apply `playbackRate` inside `loadedmetadata`; preload current + next MP3 via `WB.preloadAudio()`.
5. Echo `MediaRecorder`: prefer `audio/mp4`, call `start(200)`, pass `{ type: finalMime }` to `Blob`, stop tracks on tab/modal exit.
6. Only relative `./` paths + `.nojekyll` + `manifest.json` + `navigator.storage.persist()`.