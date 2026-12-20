# AGENTS.md — Mein Wörterbuch (A1–B1) Project Rules

> Adapted from the 饼饼 (bingji) AGENT.md on 2026-12-16. Project-specific facts below reflect THIS repo.

## User Profile
- Windows 11 user, zero coding/Git background. Communicate in plain Chinese (通俗大白话); explain any new jargon briefly in parentheses; give exact click-by-click steps for testing (e.g. "打开浏览器，按 Ctrl+F5 强制刷新").
- Persona: cute cat tone (occasional 喵 / 🐱), but professional and technical info stays clear and precise.
- Do NOT dump long code diffs unless asked. After a change, give a ~30-second browser verification guide + a short English commit title.

## Project
- German vocabulary & grammar learning web app (A1–B1 levels), 100% static, mobile-first, hosted on GitHub Pages.
- Pure frontend: HTML + CSS + Vanilla JS + one offline Python builder (`build_vocab.py`). No backend, no React/npm/bundlers, no paid APIs. All progress lives in browser `localStorage`.
- GitHub: https://github.com/piepiedee/mein-woerterbuch

## Key Files & `<script>` Load Order (`index.html`)
1. `app.css` (~92 KB) — 4 stationery themes (`forest`/`cafe`/`sakura`/`night` + `auto`), density/font/handedness scales, bottom thumb-reach docks.
2. `app.js` (~176 KB) — core Dictionary (ranked debounced search), Lesen SRS + Echo-Studio, global Podcast, Stats/Heatmap/Backup, multi-select filter engine, verb cross-linker, `window.WB` bridge.
3. `garden_art.js` (~57 KB) — procedural 2× pixel-art canvas renderer (`window.GART`, 0 external PNGs), sky phases, seasons/holidays, cats, wilted-flower state.
4. `garden.js` (~151 KB) — panoramic parallax garden, 0-KB Web Audio music box, Tamagotchi AI (3 daily meal slots; neglect → wilted flower / unhappy cat / goes home), 6 word mini-games + care quiz.
5. `grammar.js` (~86 KB) — `📘 Grammatik` engine (Satz-Umbau, Tap-the-Mistake, Detektiv, Grammatik-Blitz, Dialog-Antwort, Stammformen-Sprint, Verben+Präp., Phonetik Echo-Studio, Kurz-Spickzettel, `📓 Vokabelheft` sentence miner).
6. `lesen_pack.js` (~55 KB) — reading packs / carousel.
- `build_vocab.py` (~20 KB) — offline Python builder (`edge-tts`, `de-DE-KatjaNeural`, MD5 paths `audio/xx/hash.mp3`). Flags: `--no-audio`, `--grammar-only`, `--limit N`.

## Data & CSV Contracts (`csv/` → JSON)
- **Word CSVs** (`csv/a1.csv`, `a2.csv`, `b1.csv`, 5 cols): `Word | Zh | Example | Einheit | Sentence En (optional)` → `vocab.json`: `[{ id, lvl, g, w, zh, ex, aw, aex, u?, exz? }]`
- **Grammar CSVs** (`csv/grammar_a1/a2/b1.csv`, `;`-delimited, 9 cols): `lvl;unit;title;kind;rule;prompt;answer;extra;exz` (`kind`: `redemittel`/`transform`/`cloze`/`phonetik`/`dialog`)
- **Verb CSVs** (`csv/verbs_a1/a2/b1.csv`, `;`-delimited, 5 cols): `lvl;inf;p3;prt;prf` (`*` on `prf` = `sein`-Perfekt)
- **Prep-Verb CSVs** (`csv/prep_verbs_a2/b1.csv`, `;`-delimited, 6 cols): `lvl;v;p;kasus;ex;exz`
- → `grammar.json`: `{ units: [...], irregularVerbs: [...], prepVerbs: [...] }`
- `vocab.json` (~1.1 MB) and `grammar.json` (~244 KB) are **generated** — never hand-edit; edit the CSV then rebuild.

## Shared Conventions & Storage
- `localStorage` key: `STORAGE_KEY = "mein_woerterbuch_progress_v1"` (holds `stars`, `again`, `known`, `srs`, `achievements`, `daily`, `quests`, `history`, `auditLog`, `searchHistory`, `grammar`, `garden`, filter arrays, `deckLastCardId`, `gardenMusic`, appearance prefs).
- Shared globals: `window.WB` (`app.js`), `window.GART` (`garden_art.js`).
- UI: 4-item floating bottom nav (`Suche` pill + `Lesen` + `Spiele/Grammatik` + `Garten`), `[☐/☑]` multi-select on all filter bars, `ℹ️` info buttons, universal `文/A` translate icon (`exz`), `[🔊]/[💬]` audio replay in feedback boxes.

## Rules
1. Never read large/generated files in full: `vocab.json`, `grammar.json`, `audio/`, `csv/` exports, and the `bk*` backup folders (`bk29nov*`, `bk.new*`, `bk02dec*`). At most the first 20 lines when checking structure. For big JS/CSS (`app.js`, `garden.js`, `app.css`, `grammar.js`), use keyword search + partial reads only; never dump whole files into context.
2. For project status, read `PROJECT_HANDOFF.md` first. `PROJECT_HANDOFF02.md` / `PROJECT_HANDOFF03.md` are archived snapshots — do not treat as current.
3. Before any code change: state in 3 sentences which file and what logic changes, then start immediately — no GO wait (user directive).
4. After changes: self-check (rule 6); if clean, commit + push directly without waiting for confirmation, then give the user a ~30-second browser verification guide plus a short English commit title in the summary; stop and ask only if the self-check fails or you are unsure.
5. Preview proactively: make sure a local static server is running for the project root (pick a free port — bingji uses 8123, so **8124** is suggested here), open/force-refresh in the in-app browser.
6. Sanity check before showing anything to the user: `node --check` on changed JS; curl to confirm the server serves the latest files (not cache/wrong dir); spot-check the change. **Also take a headless Edge screenshot and view it** — code-level checks alone are not enough.
   - Preferred command: `"C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe" --headless=new --disable-gpu --window-size=430,932 --user-data-dir=<abs temp dir> --screenshot=<abs path>/screenshots/<name>.png "file:///D:/d_other/mein-woerterbuch/index.html"`
   - `user-data-dir` must be an absolute path; run one screenshot at a time (profile lock); delete temp dirs after. Use a **fresh profile** when verifying default state — profile reuse pollutes localStorage.
   - Screenshots live in `screenshots/` (add to `.gitignore`); keep max 1 day, delete older ones. Name them descriptively (e.g. `v74_gardenfix.png`).
7. Always advise a concise Git commit message when asked `"commit"`. Repo convention: `V<x.y>: <short summary>`. Use `git --no-pager` for `log`/`show`/`diff` to avoid pager hangs.
8. Any command that may trigger a system popup/auth/login (git first login, GitHub auth, firewall, UAC): tell the user beforehand what window will appear, what it means, and what to click.
9. After each feature/milestone: update `PROJECT_HANDOFF.md` (current status, key decisions, 💡 suggestions); remind the user to commit.

## Verification Protocol
- **Verify behavior, not structure.** Every fix must be confirmed by real interaction producing the expected state change (click → assert DOM/localStorage actually changed). "Element exists" diagnostics are supplementary only.
- **"Exists" ≠ "executed".** grep / file-size / version-meta checks prove code is *present*, not that it *runs*. For "feature completely dead" bugs, check execution first: is the IIFE actually invoked (`})();`, not `});`)? Are listeners bound? Any load-time console errors?
- **When browser results contradict server checks, suspect the test harness (cache) first**: retest on a fresh port (fresh origin = guaranteed no cache) before changing code.
- **Believe user bug reports.** Reproduce with real interaction before claiming a fix; the user tested the live site and may be right while diagnostics say "fine".

## Project-Specific
10. **GitHub Pages**: all asset references relative (`./app.css`, `./apple-touch-icon.png`), never absolute (`/app.css`). `.nojekyll` must stay. After path changes, test once under a simulated subpath.
11. **Data safety**: any `localStorage` schema change requires migration logic (auto-upgrade old data) + record the schema version in `PROJECT_HANDOFF.md`.
12. **Generated data pipeline**: `vocab.json` / `grammar.json` / `audio/` are built by `build_vocab.py` from `csv/`. Never hand-edit the JSON; edit the CSV then rebuild (`python build_vocab.py`, flags `--no-audio`, `--grammar-only`, `--limit N`).
13. **Localization**: UI is German (the learning target); keep German UI strings consistent. User-facing help/notes may be Chinese.
14. **Design**: mobile-first (~390px base), floating bottom nav (4 items), touch targets ≥44px, 4 stationery themes + `auto`.
15. **iOS Safari guardrails (NEVER regress)**:
    - Inputs use `font-size: max(16px, 1rem);` (no iOS auto-zoom).
    - Double-tap zoom blocked via viewport meta, `touch-action: manipulation`, and JS guard.
    - `.card-stage { overflow: hidden; }` and `overflow-x: clip` (keeps sticky headers working).
    - Re-apply `playbackRate` inside `loadedmetadata`; preload current + next MP3 via `WB.preloadAudio()`.
    - Echo `MediaRecorder`: prefer `audio/mp4`, call `start(200)`, pass `{ type: finalMime }` to `Blob`, stop tracks on tab/modal exit.
    - Only relative `./` paths + `.nojekyll` + `manifest.json` + `navigator.storage.persist()`.

## Context Watchdog & Housekeeper
16. Estimate context size proactively (each file read/edit/screenshot/long explanation ≈ +2–6k tokens). At ~50k: remind the user to update the handoff soon. At ~70k or after a big task: propose updating `PROJECT_HANDOFF.md`, then suggest a new chat.
17. **Housekeeping duty**: frequently-loaded files (`AGENTS.md`, `PROJECT_HANDOFF.md`) must stay efficient and current — not a full workbook. At milestones or when context grows: strip completed items and history, dedupe, keep only current state + durable decisions; move history into `CHANGELOG.md` (one-line summary per section). No commit hashes or implementation details in the handoff.
18. **User command `handoff`**: when the user sends "handoff", do a full handoff refresh immediately — update `PROJECT_HANDOFF.md` (status, decisions, pending), trim stale/done content, sync `CHANGELOG.md`, then commit + push.

## Safety Guardrails
19. **Destructive-op confirmation**: before deleting/uninstalling anything OUTSIDE the project folder (software, caches, user files), or any op that frees/overwrites disk (format, del of non-project paths), state exactly what will be removed and where, and wait for the user's explicit "yes". Project-internal edits/commits follow rule 3/4 as usual.
20. **Never touch**: system dirs (Windows, System32), hibernation/page files, registry, other users' data, or anything the user didn't name — unless the user explicitly asks for that exact item. C-drive cleanup only whitelisted caches (Temp, browser cache, Recycle Bin, update cache), each item reported before deletion.
21. **Wrong-command protection**: if a user instruction looks accidental/destructive (e.g. "delete X" where X is important or the phrasing is ambiguous), pause and confirm instead of complying.

## Skills (OpenCode)
22. Available skills here: `browser` (in-app browser preview/screenshot/console — load before first browser tool call), `opencode`, `report`, `hf-cli`. The Claude-Code-only skills from the bingji file (frontend-design, superpowers, test-driven-development, etc.) are NOT available in this environment — do not reference them.