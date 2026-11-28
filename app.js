/* =========================================================
   MEIN WÖRTERBUCH (A1–B1) — v2.7 Core App
   iOS PWA Audio Recovery + Sentence Echo Compare + Reload
   ========================================================= */

const STORAGE_KEY = "mein_woerterbuch_progress_v1";
const PAGE_SIZE = 50;
const DAILY_GOAL = 15;
const SILENT_WAV = "data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA";

const THEME_META_COLORS = {
  forest: "#1a5840",
  cafe: "#743d1d",
  sakura: "#9c3856",
  night: "#182229",
};

const SRS_ICONS = ["🌱", "🌿", "🌸", "🌳"];
const SRS_DAYS = [0, 1, 3, 7];

const ACHIEVEMENTS = [
  { id: "first_10", ico: "🌱", title: "Erste Wurzeln", desc: "10 Wörter gekonnt", reward: "+3 🌱 Samen" },
  { id: "streak_3", ico: "🦔", title: "Stammgast (3 Tage)", desc: "3 Tage in Folge geübt", reward: "🦔 Garten-Igel erscheint!" },
  { id: "master_50", ico: "🐟", title: "Wortschatz-Profi", desc: "50 Wörter gekonnt", reward: "✨ Goldener Koi im Teich!" },
  { id: "artikel_ass", ico: "⛲", title: "Artikel-Ass", desc: "10/10 perfekt bei Der/Die/Das", reward: "✨ Goldener Brunnen-Glanz!" },
  { id: "star_catcher", ico: "🌠", title: "Sternenfänger", desc: "Tippe eine Sternschnuppe bei Nacht", reward: "+5 ❤️ Herzen & +3 🐟 Futter" },
];

const INFO_GUIDES = {
  dict: {
    title: "ⓘ Wörterbuch",
    rows: [
      ["A1 ▾", "Antippen wählt das Niveau. Nochmal tippen öffnet die <strong>Einheit</strong>-Auswahl!"],
      ["⭐ / 🔁", "Gemerkte Wörter (⭐) oder schwierige Wörter (🔁)."],
      ["🔊 / 💬", "Katja liest das deutsche Wort (🔊) oder den Beispielsatz (💬) vor."],
      ["🎮 / 📻", "<strong>Mini-Spiele</strong> (🎮) und <strong>Globaler Podcast</strong> (📻) immer oben griffbereit!"],
      ["🌗 / 🐇", "Tag/Nacht/Auto (🌗) und Tempo 1.0× / 0.8× (🐇)."],
    ],
  },
  practice: {
    title: "ⓘ Laut lesen & Nachsprechen",
    rows: [
      ["👈 / 👉", "Nach <strong>rechts</strong> wischen = ✅ Kann ich · nach <strong>links</strong> = 🔁 Noch mal."],
      ["⚡ / 🎧", "<strong>Auto-Ton</strong> (⚡) liest automatisch vor · <strong>Hör-Modus</strong> (🎧) versteckt Text."],
      ["🔀 / ▶️", "<strong>Mischen</strong> (🔀) oder <strong>Auto-Lautlesen</strong> (▶️) mit Nachsprechpause."],
      ["🎤 🗣️ 🔁", "<strong>Echo-Studio:</strong> Erst 🔊 (Wort) oder 💬 (Satz) antippen → 🎤 aufnehmen → 🔁 vergleichen!"],
      ["🌱🌿🌸🌳", "<strong>Smart SRS:</strong> Automatische Lernstufen (0 → 1 → 3 → 7 Tage) für deinen 5-Min-Mix."],
    ],
  },
  garden: {
    title: "ⓘ Der Lebendige Wörter-Garten",
    rows: [
      ["⇆", "Ziehe nach <strong>links (Koi-Teich & Frosch)</strong> und <strong>rechts (Katzen-Veranda)</strong>!"],
      ["🐱", "Jede Katze hat echte <strong>Bedürfnisse</strong> (🐟 ⚡ 🎾), eine <strong>Persönlichkeit</strong> & ein <strong>Tagebuch</strong>!"],
      ["📦 🧶 🌳", "Katzen laufen selbst zu <strong>Kartons</strong>, <strong>Katzenbäumen</strong>, rollen <strong>Wollknäuel</strong> & beobachten Koi!"],
      ["🐾 / 🏆 / 🌤️", "<strong>Katzen-Haus</strong> (30 ❤️ · max. 5 aktiv), <strong>Abzeichen</strong> (🏆) & <strong>Wetter</strong> (🌤️)."],
      ["⛶", "<strong>Vollbild:</strong> Tippe <strong>✕</strong> oben rechts oder ein beliebiges Icon unten zum Beenden!"],
      ["⏳ / 🐟", "Blumen blühen <strong>2 Tage</strong>. Füttere Katzen 1–3× täglich — sonst ziehen sie nach >3 Tagen beleidigt aus!"],
    ],
  },
};

function defaultGardenState() {
  return {
    hearts: 0, food: 0, seeds: 3, water: 3, ticks: 0, dayOffset: 0,
    weatherMode: "auto", bowlFood: 0, dailyGameRewards: {}, plots: {},
    unlockedCats: [], activeCats: [], catStates: {}, friendships: {}, catDiary: {}, messes: [],
  };
}

const state = {
  vocab: [],
  dictFilter: "ALL", dictUnit: "ALL", dictUnitOpen: false, dictQuery: "", dictVisibleCount: PAGE_SIZE,
  spotlightItem: null,

  deckFilter: "ALL", deckUnit: "ALL", deckUnitOpen: false, deck: [], cardIdx: 0,
  revealed: false, blindMode: false, autoPlay: false, slowMode: false,

  themeMode: "auto",      // auto | forest | cafe | sakura | night
  lastLightTheme: "forest",
  density: "compact",     // tight | compact | normal
  size: "md",             // sm | md | lg
  font: "sans",           // sans | serif | round
  sfx: true,

  shadowRunning: false, shadowRunId: 0,

  podcastRunning: false, podcastPaused: false, podcastRunId: 0,
  podcastFilter: "ALL", podcastUnit: "ALL", podcastUnitOpen: false,
  podcastMode: "word", podcastLen: 15, podcastList: [], podcastIdx: 0,

  progress: {
    stars: {}, again: {}, known: {}, srs: {}, achievements: {},
    daily: { date: "", count: 0, streak: 0, lastDoneDate: "" },
    history: {}, garden: defaultGardenState(),
  },
};

const audioPlayer = new Audio();
const podcastPlayer = new Audio();
audioPlayer.playsInline = true;
podcastPlayer.playsInline = true;
const preloadCache = new Map();
let activeAudioBtn = null;
let audioPlaySeq = 0;
let podcastPlaySeq = 0;
let audioSessionPrimed = false;

// Echo-Studio State
let mediaRecorder = null, recStream = null, recChunks = [], recMimeType = "";
let recAutoStopTimer = null, lastEchoUrl = null, isRecording = false;
let lastEchoTarget = "word"; // "word" | "ex"

// Bulletin Broadcast State
let bulletinTimer = null;
let persistentBulletin = null; // { text, level }
let persistentDismissed = false;

// Elements
const mainScroll = document.getElementById("mainScroll");
const themeColorMeta = document.getElementById("themeColorMeta");
const totalCountEl = document.getElementById("totalCount");
const topPodcastBtn = document.getElementById("topPodcastBtn");
const speedToggleBtn = document.getElementById("speedToggle");
const speedLabelEl = document.getElementById("speedLabel");
const themeToggleBtn = document.getElementById("themeToggle");

const bulletinBar = document.getElementById("bulletinBar");
const bulletinTrack = document.getElementById("bulletinTrack");

const podcastBar = document.getElementById("podcastBar");
const podInfoTap = document.getElementById("podInfoTap");
const podCounterEl = document.getElementById("podCounter");
const podWordEl = document.getElementById("podWord");
const podZhEl = document.getElementById("podZh");
const podPlayPauseBtn = document.getElementById("podPlayPauseBtn");
const podOpenListBtn = document.getElementById("podOpenListBtn");
const podcastModal = document.getElementById("podcastModal");
const closePodcastModalBtn = document.getElementById("closePodcastModalBtn");
const podUnitRow = document.getElementById("podUnitRow");
const podQueueList = document.getElementById("podQueueList");

const searchInput = document.getElementById("searchInput");
const clearSearchBtn = document.getElementById("clearSearchBtn");
const dictUnitRow = document.getElementById("dictUnitRow");
const spotlightCardEl = document.getElementById("spotlightCard");
const spotLevelEl = document.getElementById("spotLevel");
const spotUnitEl = document.getElementById("spotUnit");
const spotWordEl = document.getElementById("spotWord");
const spotAnatomyEl = document.getElementById("spotAnatomy");
const spotZhEl = document.getElementById("spotZh");
const spotExEl = document.getElementById("spotEx");
const spotPlayWordBtn = document.getElementById("spotPlayWord");
const spotPlayExBtn = document.getElementById("spotPlayEx");
const spotNextBtn = document.getElementById("spotNextBtn");
const resultMetaEl = document.getElementById("resultMeta");
const wordListEl = document.getElementById("wordList");
const loadMoreBtn = document.getElementById("loadMoreBtn");

const dailyCountTextEl = document.getElementById("dailyCountText");
const streakBadgeEl = document.getElementById("streakBadge");
const dailyFillEl = document.getElementById("dailyFill");
const practiceUnitRow = document.getElementById("practiceUnitRow");
const quickMixBtn = document.getElementById("quickMixBtn");
const dueCountBadge = document.getElementById("dueCountBadge");
const deckCounterEl = document.getElementById("deckCounter");
const studyCardEl = document.getElementById("studyCard");
const stampLeftEl = document.getElementById("stampLeft");
const stampRightEl = document.getElementById("stampRight");
const cardLevelEl = document.getElementById("cardLevel");
const cardUnitPillEl = document.getElementById("cardUnitPill");
const cardGenderEl = document.getElementById("cardGender");
const cardSrsDotEl = document.getElementById("cardSrsDot");
const cardStarBtn = document.getElementById("cardStarBtn");
const cardWordEl = document.getElementById("cardWord");
const cardAnatomyEl = document.getElementById("cardAnatomy");
const blindHintEl = document.getElementById("blindHint");
const cardPlayWordBtn = document.getElementById("cardPlayWord");
const cardPlayExBtn = document.getElementById("cardPlayEx");
const cardRecordBtn = document.getElementById("cardRecordBtn");
const echoPlaySelfBtn = document.getElementById("echoPlaySelfBtn");
const echoReplayBtn = document.getElementById("echoReplayBtn");
const echoStatusEl = document.getElementById("echoStatus");
const shadowStatusEl = document.getElementById("shadowStatus");
const cardAnswerEl = document.getElementById("cardAnswer");
const cardZhEl = document.getElementById("cardZh");
const cardExEl = document.getElementById("cardEx");
const revealBtn = document.getElementById("revealBtn");
const autoPlayToggleBtn = document.getElementById("autoPlayToggle");
const blindToggleBtn = document.getElementById("blindToggle");
const shuffleBtn = document.getElementById("shuffleBtn");
const autoShadowBtn = document.getElementById("autoShadowBtn");

const statStreakEl = document.getElementById("statStreak");
const statTodayEl = document.getElementById("statToday");
const statMasteredEl = document.getElementById("statMastered");
const heatmapGridEl = document.getElementById("heatmapGrid");
const heatmapTipEl = document.getElementById("heatmapTip");
const statsBarsEl = document.getElementById("statsBars");
const infoModal = document.getElementById("infoModal");
const infoModalTitle = document.getElementById("infoModalTitle");
const infoModalBody = document.getElementById("infoModalBody");
const closeInfoModalBtn = document.getElementById("closeInfoModalBtn");
const confettiLayerEl = document.getElementById("confettiLayer");

/* =========================================================
   0. BULLETPROOF iOS DOUBLE-TAP-ZOOM BLOCKER
   ========================================================= */
let lastTouchEndTs = 0;
document.addEventListener("touchend", (e) => {
  const now = Date.now();
  if (e.touches.length === 0 && now - lastTouchEndTs <= 320) {
    if (!e.target.closest("button, a, input, select, canvas")) e.preventDefault();
  }
  lastTouchEndTs = now;
}, { passive: false });

document.addEventListener("dblclick", (e) => {
  if (!e.target.closest("input, textarea")) e.preventDefault();
}, { passive: false });

/* =========================================================
   1. 📢 SCROLLING HEADER BULLETIN MARQUEE ENGINE
   ========================================================= */
function renderBulletin(text, level = "info", loop = false) {
  if (!text) {
    bulletinBar.classList.add("hidden");
    return;
  }
  bulletinBar.className = `bulletin-bar ${level === "danger" ? "danger" : level === "alert" ? "alert" : ""}`;
  const dur = Math.max(7.5, Math.min(16, 5.5 + text.length * 0.085));
  bulletinTrack.style.setProperty("--ticker-dur", `${dur.toFixed(1)}s`);
  bulletinTrack.className = `bulletin-track ${loop ? "" : "once"}`;
  bulletinTrack.textContent = text;
  bulletinTrack.style.animation = "none";
  void bulletinTrack.offsetWidth;
  bulletinTrack.style.animation = "";
  bulletinBar.classList.remove("hidden");

  clearTimeout(bulletinTimer);
  if (!loop) {
    bulletinTimer = setTimeout(() => {
      if (persistentBulletin && !persistentDismissed) {
        renderBulletin(persistentBulletin.text, persistentBulletin.level, true);
      } else {
        bulletinBar.classList.add("hidden");
      }
    }, Math.round(dur * 1000));
  }
}

function showToast(msg, level = "info") {
  renderBulletin(`📢 ${msg}`, level, false);
}

function setPersistentBulletin(text, level = "alert") {
  if (!text) {
    persistentBulletin = null;
    persistentDismissed = false;
    if (!bulletinTimer) bulletinBar.classList.add("hidden");
    return;
  }
  const changed = !persistentBulletin || persistentBulletin.text !== text;
  persistentBulletin = { text, level };
  if (changed) persistentDismissed = false;
  if (!persistentDismissed && !bulletinTimer) {
    renderBulletin(text, level, true);
  }
}

bulletinBar.addEventListener("click", () => {
  clearTimeout(bulletinTimer);
  bulletinTimer = null;
  persistentDismissed = true;
  bulletinBar.classList.add("hidden");
});

/* =========================================================
   2. iOS PWA AUDIO UNLOCK + TACTILE MICRO-SFX & HAPTICS
   ========================================================= */
let sfxCtx = null;

function ensureSfxContext() {
  if (!sfxCtx) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (Ctx) sfxCtx = new Ctx();
  }
  return sfxCtx;
}

function primeSilentMedia(el) {
  if (!el || !el.paused) return;
  try {
    const prevSrc = el.getAttribute("src");
    if (prevSrc && prevSrc !== SILENT_WAV) return;
    el.muted = true;
    el.src = SILENT_WAV;
    const p = el.play();
    if (p && p.then) {
      p.then(() => {
        el.pause();
        el.muted = false;
        el.removeAttribute("src");
        el.load();
      }).catch(() => {
        el.muted = false;
      });
    } else {
      el.muted = false;
    }
  } catch (_) {
    el.muted = false;
  }
}

function unlockAudioSession(fromGesture = false) {
  try {
    const ctx = ensureSfxContext();
    if (ctx && ctx.state !== "running") {
      ctx.resume().catch(() => {});
    }
    if (fromGesture && !audioSessionPrimed) {
      audioSessionPrimed = true;
      primeSilentMedia(audioPlayer);
      primeSilentMedia(podcastPlayer);
    }
  } catch (_) {}
}

document.addEventListener("touchstart", () => unlockAudioSession(true), { capture: true, passive: true });
document.addEventListener("pointerdown", () => unlockAudioSession(true), { capture: true, passive: true });

document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible") {
    audioSessionPrimed = false;
    if (sfxCtx && sfxCtx.state !== "running") sfxCtx.resume().catch(() => {});
  }
});

window.addEventListener("pageshow", () => {
  audioSessionPrimed = false;
  if (sfxCtx && sfxCtx.state !== "running") sfxCtx.resume().catch(() => {});
});

function haptic(pattern = 12) {
  try { if (navigator.vibrate) navigator.vibrate(pattern); } catch (_) {}
}

function playSfx(type) {
  if (!state.sfx) return;
  try {
    const ctx = ensureSfxContext();
    if (!ctx) return;

    const trigger = () => {
      const t = ctx.currentTime;
      const tone = (f1, f2, start, dur, wave = "sine", vol = 0.06) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = wave;
        osc.frequency.setValueAtTime(f1, start);
        if (f2) osc.frequency.exponentialRampToValueAtTime(f2, start + dur);
        gain.gain.setValueAtTime(0.001, start);
        gain.gain.linearRampToValueAtTime(vol, start + 0.012);
        gain.gain.exponentialRampToValueAtTime(0.001, start + dur);
        osc.connect(gain); gain.connect(ctx.destination);
        osc.start(start); osc.stop(start + dur + 0.02);
      };

      if (type === "tap") tone(520, 640, t, 0.045, "sine", 0.045);
      else if (type === "swipeGood") { tone(523.25, 659.25, t, 0.08, "triangle", 0.06); tone(659.25, 783.99, t + 0.06, 0.1, "sine", 0.06); }
      else if (type === "swipeAgain") tone(320, 250, t, 0.09, "triangle", 0.055);
      else if (type === "correct") { tone(587.33, null, t, 0.09, "triangle", 0.07); tone(880, null, t + 0.07, 0.15, "sine", 0.07); }
      else if (type === "wrong") tone(220, 165, t, 0.14, "triangle", 0.07);
      else if (type === "water") { tone(360, 780, t, 0.11, "sine", 0.065); tone(540, 960, t + 0.09, 0.1, "sine", 0.045); }
      else if (type === "plant") { tone(440, null, t, 0.09, "triangle", 0.06); tone(554.37, null, t + 0.07, 0.13, "triangle", 0.06); }
      else if (type === "meow") { tone(620, 920, t, 0.08, "sine", 0.06); tone(920, 560, t + 0.08, 0.13, "sine", 0.05); }
      else if (type === "boop") { tone(740, 980, t, 0.06, "sine", 0.045); tone(980, 1180, t + 0.06, 0.08, "sine", 0.04); }
      else if (type === "yarn") tone(310, 420, t, 0.05, "triangle", 0.04);
      else if (type === "ribbit") { tone(260, 440, t, 0.06, "square", 0.03); tone(290, 480, t + 0.09, 0.08, "square", 0.03); }
      else if (type === "sweep") { tone(420, 240, t, 0.07, "triangle", 0.05); tone(500, 760, t + 0.07, 0.09, "sine", 0.05); }
      else if (type === "star") { tone(880, 1318, t, 0.12, "sine", 0.075); tone(1318, 1760, t + 0.1, 0.18, "sine", 0.065); }
      else if (type === "fanfare") {
        tone(523.25, null, t, 0.12, "triangle", 0.075); tone(659.25, null, t + 0.09, 0.12, "triangle", 0.075);
        tone(783.99, null, t + 0.18, 0.14, "triangle", 0.075); tone(1046.5, null, t + 0.27, 0.28, "sine", 0.085);
      }
    };

    if (ctx.state !== "running") {
      ctx.resume().then(trigger).catch(() => {});
    } else {
      trigger();
    }
  } catch (_) {}
}

/* =========================================================
   3. TIME, STORAGE, 3-WAY AUTO THEME, DENSITY, SRS & REWARDS
   ========================================================= */
function nowMs() {
  const offsetDays = (state.progress.garden && state.progress.garden.dayOffset) || 0;
  return Date.now() + offsetDays * 86400000;
}

function dateKeyOffset(daysBack = 0) {
  const d = new Date(nowMs() - daysBack * 86400000);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function addDaysToDate(daysAhead) { return dateKeyOffset(-daysAhead); }

function diffDays(dateStrA, dateStrB) {
  if (!dateStrA || !dateStrB) return 0;
  const a = new Date(`${dateStrA}T12:00:00Z`).getTime();
  const b = new Date(`${dateStrB}T12:00:00Z`).getTime();
  return Math.round((a - b) / 86400000);
}

function getEffectiveTheme() {
  if (state.themeMode === "auto") {
    const hr = new Date().getHours();
    return (hr >= 20 || hr < 6) ? "night" : (state.lastLightTheme || "forest");
  }
  return state.themeMode;
}

function loadProgress() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    const p = JSON.parse(raw);
    state.progress.stars = p.stars || {};
    state.progress.again = p.again || {};
    state.progress.known = p.known || {};
    state.progress.srs = p.srs || {};
    state.progress.achievements = p.achievements || {};
    if (p.daily) state.progress.daily = { ...state.progress.daily, ...p.daily };
    if (p.history) state.progress.history = p.history;
    if (p.garden) {
      const def = defaultGardenState();
      state.progress.garden = {
        ...def, ...p.garden,
        dailyGameRewards: p.garden.dailyGameRewards || {},
        plots: p.garden.plots || {},
        unlockedCats: Array.isArray(p.garden.unlockedCats) ? p.garden.unlockedCats : [],
        activeCats: Array.isArray(p.garden.activeCats) ? p.garden.activeCats : [],
        catStates: p.garden.catStates || {},
        friendships: p.garden.friendships || {},
        catDiary: p.garden.catDiary || {},
        messes: Array.isArray(p.garden.messes) ? p.garden.messes : [],
      };
    }
    if (p.themeMode) state.themeMode = p.themeMode;
    else if (p.theme) state.themeMode = p.theme;
    else if (p.darkMode) state.themeMode = "night";
    if (p.lastLightTheme && p.lastLightTheme !== "night" && p.lastLightTheme !== "auto") state.lastLightTheme = p.lastLightTheme;
    if (p.density) state.density = p.density;
    if (p.size) state.size = p.size;
    if (p.font) state.font = p.font;
    if (typeof p.sfx === "boolean") state.sfx = p.sfx;
    if (typeof p.autoPlay === "boolean") state.autoPlay = p.autoPlay;
  } catch (_) {}

  const today = dateKeyOffset(0);
  if (state.progress.daily.date !== today) {
    state.progress.daily.date = today;
    state.progress.daily.count = 0;
    if (state.progress.daily.lastDoneDate && state.progress.daily.lastDoneDate !== dateKeyOffset(1) && state.progress.daily.lastDoneDate !== today) {
      state.progress.daily.streak = 0;
    }
  }
}

function saveProgress() {
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        ...state.progress,
        themeMode: state.themeMode,
        lastLightTheme: state.lastLightTheme,
        density: state.density,
        size: state.size,
        font: state.font,
        sfx: state.sfx,
        autoPlay: state.autoPlay,
      })
    );
  } catch (_) {}
}

function applyAppearance() {
  const eff = getEffectiveTheme();
  document.documentElement.setAttribute("data-theme", eff);
  document.documentElement.setAttribute("data-density", state.density);
  document.documentElement.setAttribute("data-size", state.size);
  document.documentElement.setAttribute("data-font", state.font);
  themeColorMeta.setAttribute("content", THEME_META_COLORS[eff] || "#1a5840");

  themeToggleBtn.textContent = state.themeMode === "auto" ? "🌗" : state.themeMode === "night" ? "🌙" : "☀️";

  document.querySelectorAll("#themeSeg .theme-swatch").forEach((b) => b.classList.toggle("active", b.dataset.theme === state.themeMode));
  document.querySelectorAll("#densitySeg .seg-btn").forEach((b) => b.classList.toggle("active", b.dataset.density === state.density));
  document.querySelectorAll("#sizeSeg .seg-btn").forEach((b) => b.classList.toggle("active", b.dataset.size === state.size));
  document.querySelectorAll("#fontSeg .seg-btn").forEach((b) => b.classList.toggle("active", b.dataset.font === state.font));
  document.querySelectorAll("#sfxSeg .seg-btn").forEach((b) => b.classList.toggle("active", (b.dataset.sfx === "on") === state.sfx));
}

setInterval(() => {
  if (state.themeMode === "auto") applyAppearance();
}, 60000);

function getSrsStage(id) {
  const rec = state.progress.srs[id];
  if (rec && typeof rec.stage === "number") return rec.stage;
  return state.progress.known[id] ? 1 : 0;
}
function isWordDue(id) {
  const rec = state.progress.srs[id];
  return Boolean(rec && rec.due && diffDays(dateKeyOffset(0), rec.due) >= 0);
}
function updateSrs(id, isKnown) {
  const cur = getSrsStage(id);
  const nextStage = isKnown ? Math.min(3, cur + 1) : 0;
  state.progress.srs[id] = { stage: nextStage, due: addDaysToDate(SRS_DAYS[nextStage]) };
  updateDueBadge();
}
function updateDueBadge() {
  if (!dueCountBadge) return;
  const dueN = state.vocab.filter((v) => isWordDue(v.id) || state.progress.again[v.id]).length;
  dueCountBadge.textContent = dueN > 0 ? `${dueN} fällig · Smart SRS (15)` : "Smart SRS · 15 Wörter";
}

function unlockAchievement(id) {
  if (state.progress.achievements[id]) return false;
  const ach = ACHIEVEMENTS.find((a) => a.id === id);
  if (!ach) return false;
  state.progress.achievements[id] = true;
  if (id === "first_10") state.progress.garden.seeds += 3;
  if (id === "star_catcher") { state.progress.garden.hearts += 5; state.progress.garden.food += 3; }
  saveProgress();
  playSfx("fanfare"); launchConfetti();
  showToast(`🏆 Abzeichen: ${ach.title}! (${ach.reward})`);
  if (window.refreshGardenHud) window.refreshGardenHud();
  return true;
}

function checkAutoAchievements() {
  const knownCount = Object.keys(state.progress.known).length;
  if (knownCount >= 10) unlockAchievement("first_10");
  if (knownCount >= 50) unlockAchievement("master_50");
  if (state.progress.daily.streak >= 3) unlockAchievement("streak_3");
}

function addGardenReward(seeds = 0, water = 0, hearts = 0, food = 0) {
  const g = state.progress.garden;
  g.seeds += seeds; g.water += water; g.hearts += hearts; g.food += food;
  saveProgress();
  if (window.refreshGardenHud) window.refreshGardenHud();
}

function hasClaimedDailyGame(gameKey) {
  const today = dateKeyOffset(0);
  const map = state.progress.garden.dailyGameRewards || {};
  return Boolean(map[today] && map[today][gameKey]);
}

function claimDailyGameReward(gameKey) {
  const today = dateKeyOffset(0);
  const g = state.progress.garden;
  if (!g.dailyGameRewards) g.dailyGameRewards = {};
  if (!g.dailyGameRewards[today]) g.dailyGameRewards[today] = {};
  if (g.dailyGameRewards[today][gameKey]) return false;
  g.dailyGameRewards[today][gameKey] = true;
  g.hearts += 1; g.food += 1;
  saveProgress();
  if (window.refreshGardenHud) window.refreshGardenHud();
  return true;
}

function recordDailyPractice() {
  const today = dateKeyOffset(0);
  const d = state.progress.daily;
  if (d.date !== today) { d.date = today; d.count = 0; }
  d.count += 1;
  state.progress.history[today] = (state.progress.history[today] || 0) + 1;

  state.progress.garden.ticks = (state.progress.garden.ticks || 0) + 1;
  if (state.progress.garden.ticks >= 5) {
    state.progress.garden.ticks = 0;
    state.progress.garden.seeds += 1;
    state.progress.garden.water += 1;
    showToast("🌱 +1 Samen & 💧 +1 Wasser für deinen Garten!");
  }

  if (d.count === DAILY_GOAL && d.lastDoneDate !== today) {
    d.streak = d.lastDoneDate === dateKeyOffset(1) ? d.streak + 1 : 1;
    d.lastDoneDate = today;
    state.progress.garden.seeds += 3;
    state.progress.garden.water += 3;
    playSfx("fanfare"); haptic([20, 45, 25]); launchConfetti();
    showToast(`🎉 Tagesziel geschafft! (${DAILY_GOAL}/${DAILY_GOAL}) · +3 🌱 +3 💧`);
  }
  checkAutoAchievements();
  saveProgress();
  updateDailyUI();
  if (window.refreshGardenHud) window.refreshGardenHud();
}

function updateDailyUI() {
  const d = state.progress.daily;
  const pct = Math.min(100, Math.round((d.count / DAILY_GOAL) * 100));
  dailyCountTextEl.textContent = `${d.count}/${DAILY_GOAL}`;
  dailyFillEl.style.width = `${pct}%`;
  streakBadgeEl.textContent = `🔥 ${d.streak}`;
}

function launchConfetti() {
  confettiLayerEl.innerHTML = "";
  const colors = ["#2ea174", "#ffd970", "#ff7a85", "#5cb3ff", "#b388ff"];
  for (let i = 0; i < 36; i++) {
    const piece = document.createElement("div");
    piece.className = "confetti-piece";
    piece.style.left = `${Math.random() * 100}%`;
    piece.style.background = colors[i % colors.length];
    piece.style.animationDelay = `${Math.random() * 0.35}s`;
    confettiLayerEl.appendChild(piece);
  }
  setTimeout(() => (confettiLayerEl.innerHTML = ""), 2200);
}

function escapeHtml(str) {
  return (str || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function foldGerman(str) {
  const low = (str || "").toLowerCase();
  const simple = low.replace(/ä/g, "a").replace(/ö/g, "o").replace(/ü/g, "u").replace(/ß/g, "ss");
  const expanded = low.replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").replace(/ß/g, "ss");
  return `${low} ${simple} ${expanded}`;
}

/* =========================================================
   4. EINHEIT HELPERS, WORD FORMATTER & ANATOMY
   ========================================================= */
function formatUnitLabel(u) {
  if (!u) return "";
  const s = String(u).trim();
  return /^\d+$/.test(s) ? `E${s}` : s;
}

function getUnitsForLevel(lvl) {
  const set = new Set();
  for (const item of state.vocab) {
    if (item.lvl === lvl && item.u && String(item.u).trim()) set.add(String(item.u).trim());
  }
  return Array.from(set).sort((a, b) => a.localeCompare(b, "de", { numeric: true }));
}

function renderUnitStrip(containerEl, lvl, selectedUnit, onPick) {
  const units = getUnitsForLevel(lvl);
  if (units.length === 0) {
    containerEl.classList.add("hidden"); containerEl.innerHTML = "";
    return false;
  }
  containerEl.innerHTML = "";
  const allBtn = document.createElement("button");
  allBtn.className = `unit-chip ${selectedUnit === "ALL" ? "active" : ""}`;
  allBtn.textContent = `Alle ${lvl}`;
  allBtn.addEventListener("click", () => { playSfx("tap"); onPick("ALL"); });
  containerEl.appendChild(allBtn);

  for (const u of units) {
    const btn = document.createElement("button");
    btn.className = `unit-chip ${selectedUnit === u ? "active" : ""}`;
    btn.textContent = formatUnitLabel(u);
    btn.addEventListener("click", () => { playSfx("tap"); onPick(u); });
    containerEl.appendChild(btn);
  }
  containerEl.classList.remove("hidden");
  return true;
}

function parseGermanWord(item) {
  const raw = (item.w || "").trim();
  const match = raw.match(/^(der|die|das)\s+(.+)$/i);
  if (match && item.g !== "other") {
    const art = match[1].toLowerCase();
    const rest = match[2];
    const commaIdx = rest.indexOf(",");
    if (commaIdx !== -1) return { art, head: rest.slice(0, commaIdx).trim(), plural: rest.slice(commaIdx + 1).trim() };
    return { art, head: rest.trim(), plural: "" };
  }
  return { art: "", head: raw, plural: "" };
}

function getWordAnatomy(item) {
  const { head } = parseGermanWord(item);
  const w = head.split(/[\s,/()]+/)[0] || "";
  const low = w.toLowerCase();
  if (w.length < 4) return "";
  if (item.g === "die") {
    if (low.endsWith("ung")) return "💡 -ung → die";
    if (low.endsWith("heit") || low.endsWith("keit")) return "💡 -heit/-keit → die";
    if (low.endsWith("schaft")) return "💡 -schaft → die";
    if (low.endsWith("tion") || low.endsWith("sion")) return "💡 -tion/-sion → die";
    if (low.endsWith("tät")) return "💡 -tät → die";
    if (low.endsWith("ik")) return "💡 -ik → meist die";
    if (low.endsWith("ei") && w.length > 4) return "💡 -ei → meist die";
    if (low.endsWith("ur") && w.length > 4) return "💡 -ur → meist die";
    if (low.endsWith("in") && w.length > 5) return "💡 -in → die";
    if (low.endsWith("e") && w.length > 4) return "💡 -e → oft die";
  } else if (item.g === "das") {
    if (low.endsWith("chen") || low.endsWith("lein")) return "💡 -chen/-lein → das";
    if (low.endsWith("ium") || (low.endsWith("um") && w.length > 4)) return "💡 -ium/-um → das";
    if (low.endsWith("ment")) return "💡 -ment → meist das";
    if (low.endsWith("nis")) return "💡 -nis → oft das";
    if (w.startsWith("Ge") && w.length > 5) return "💡 Ge-… → oft das";
    if (low.endsWith("en") && w.length > 5) return "💡 Verb-Nomen → das";
  } else if (item.g === "der") {
    if (low.endsWith("ismus")) return "💡 -ismus → der";
    if (low.endsWith("ling")) return "💡 -ling → meist der";
    if (low.endsWith("ist") && w.length > 4) return "💡 -ist → meist der";
    if (low.endsWith("or") && w.length > 4) return "💡 -or → meist der";
    if (low.endsWith("er") && w.length > 4) return "💡 -er → oft der";
  }
  return "";
}

function renderAnatomyHtml(item) {
  const tip = getWordAnatomy(item);
  return tip ? `<span class="anatomy-chip">${escapeHtml(tip)}</span>` : "";
}

function renderGermanWordHtml(item) {
  const { art, head, plural } = parseGermanWord(item);
  return `
    <div class="de-line">
      ${art ? `<span class="art-badge ${item.g}">${escapeHtml(art)}</span>` : ""}
      <span class="headword">${escapeHtml(head)}</span>
      ${plural ? `<span class="plural-part">· ${escapeHtml(plural)}</span>` : ""}
    </div>
  `;
}

function highlightInExample(item) {
  const ex = item.ex || "";
  if (!ex) return "";
  const { head } = parseGermanWord(item);
  const core = head.split(/[\s,/()]+/)[0];
  if (!core || core.length < 3) return escapeHtml(ex);
  const safeRegex = core.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const re = new RegExp(`(${safeRegex}[a-zäöüß]{0,3})`, "i");
  const parts = ex.split(re);
  if (parts.length < 3) return escapeHtml(ex);
  return parts.map((part, idx) => (idx === 1 ? `<span class="ex-hl ${item.g}">${escapeHtml(part)}</span>` : escapeHtml(part))).join("");
}

/* =========================================================
   5. AUDIO ENGINE & iOS-FIXED ECHO-STUDIO (WORD + SENTENCE)
   ========================================================= */
function preloadAudio(relPath) {
  if (!relPath || preloadCache.has(relPath)) return;
  try {
    preloadCache.set(relPath, true);
    if (preloadCache.size > 20) preloadCache.delete(preloadCache.keys().next().value);
    fetch(`./${relPath}`, { cache: "force-cache" }).catch(() => {});
  } catch (_) {}
}

function clearPlayingBtn() {
  if (activeAudioBtn) { activeAudioBtn.classList.remove("playing"); activeAudioBtn = null; }
}

audioPlayer.addEventListener("loadedmetadata", () => {
  audioPlayer.playbackRate = audioPlayer.dataset.isEcho ? 1.0 : (state.slowMode ? 0.8 : 1.0);
});
podcastPlayer.addEventListener("loadedmetadata", () => {
  podcastPlayer.playbackRate = state.slowMode ? 0.8 : 1.0;
});
audioPlayer.addEventListener("ended", clearPlayingBtn);
audioPlayer.addEventListener("error", clearPlayingBtn);

function stopAudio() {
  audioPlaySeq++;
  audioPlayer.pause();
  clearPlayingBtn();
  if ("speechSynthesis" in window) window.speechSynthesis.cancel();
}

function playOnElement(playerEl, url, isEcho = false, btnEl = null) {
  return new Promise((resolve) => {
    const seq = playerEl === audioPlayer ? ++audioPlaySeq : ++podcastPlaySeq;
    const isStale = () => seq !== (playerEl === audioPlayer ? audioPlaySeq : podcastPlaySeq);

    if (playerEl === audioPlayer) clearPlayingBtn();
    playerEl.pause();
    playerEl.muted = false;
    if (btnEl) { activeAudioBtn = btnEl; btnEl.classList.add("playing"); }

    const cleanup = () => {
      playerEl.removeEventListener("ended", onEnd);
      playerEl.removeEventListener("error", onErr);
      if (playerEl === audioPlayer && activeAudioBtn === btnEl) clearPlayingBtn();
    };
    const onEnd = () => { cleanup(); resolve(isStale() ? "aborted" : "ok"); };
    const onErr = () => { cleanup(); resolve(isStale() ? "aborted" : "error"); };

    playerEl.addEventListener("ended", onEnd);
    playerEl.addEventListener("error", onErr);
    playerEl.dataset.isEcho = isEcho ? "1" : "";
    playerEl.src = url;
    playerEl.currentTime = 0;
    playerEl.playbackRate = isEcho ? 1.0 : (state.slowMode ? 0.8 : 1.0);
    const p = playerEl.play();
    if (p && p.catch) {
      p.catch((err) => {
        cleanup();
        resolve(err && err.name === "AbortError" ? "aborted" : "error");
      });
    }
  });
}

async function playAudioFile(relPath, fallbackText, btnEl = null) {
  unlockAudioSession(false);
  if (!relPath) { await new Promise((r) => fallbackSpeak(fallbackText, r)); return; }
  const status = await playOnElement(audioPlayer, `./${relPath}`, false, btnEl);
  if (status === "error") await new Promise((r) => fallbackSpeak(fallbackText, r));
}

function fallbackSpeak(text, done) {
  if (!("speechSynthesis" in window) || !text) { done(); return; }
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = "de-DE"; u.rate = state.slowMode ? 0.8 : 0.95;
  u.onend = done; u.onerror = done;
  window.speechSynthesis.speak(u);
}

function pickRecorderMime() {
  if (typeof MediaRecorder === "undefined" || !MediaRecorder.isTypeSupported) return "";
  for (const m of ["audio/mp4", "audio/webm;codecs=opus", "audio/webm", "audio/ogg"]) {
    if (MediaRecorder.isTypeSupported(m)) return m;
  }
  return "";
}

function resetEchoState() {
  clearTimeout(recAutoStopTimer);
  if (mediaRecorder && isRecording) { try { mediaRecorder.stop(); } catch (_) {} }
  if (recStream) { recStream.getTracks().forEach((t) => t.stop()); recStream = null; }
  if (lastEchoUrl) { URL.revokeObjectURL(lastEchoUrl); lastEchoUrl = null; }
  isRecording = false;
  lastEchoTarget = "word";
  cardRecordBtn.classList.remove("recording"); cardRecordBtn.textContent = "🎤";
  echoPlaySelfBtn.classList.add("hidden"); echoReplayBtn.classList.add("hidden"); echoStatusEl.classList.add("hidden");
}

async function playSelfVoice() {
  if (!lastEchoUrl) return;
  pausePodcastIfRunning();
  unlockAudioSession(false);
  echoStatusEl.classList.remove("hidden"); echoStatusEl.textContent = "🗣️ Deine Stimme…";
  const status = await playOnElement(audioPlayer, lastEchoUrl, true, echoPlaySelfBtn);
  const label = lastEchoTarget === "ex" ? "Katja (Satz)" : "Katja (Wort)";
  if (status === "ok") echoStatusEl.textContent = `✨ Tippe 🔁 für ${label} → Du!`;
  else if (status === "error") echoStatusEl.textContent = "⚠️ Aufnahme zu leise — probier nochmal!";
}

async function playEchoComparison() {
  if (!lastEchoUrl || !state.deck.length) return;
  pausePodcastIfRunning();
  unlockAudioSession(false);
  const item = state.deck[state.cardIdx];
  const useSentence = lastEchoTarget === "ex" && Boolean(item.ex);
  echoStatusEl.classList.remove("hidden");
  echoStatusEl.textContent = useSentence ? "🎧 1. Katja (Satz)…" : "🎧 1. Katja (Wort)…";

  if (useSentence) {
    await playAudioFile(item.aex, item.ex, cardPlayExBtn);
  } else {
    await playAudioFile(item.aw, item.w, cardPlayWordBtn);
  }

  await wait(240);
  if (!lastEchoUrl) return;
  echoStatusEl.textContent = "🗣️ 2. Du!";
  await playOnElement(audioPlayer, lastEchoUrl, true, echoPlaySelfBtn);
  echoStatusEl.textContent = useSentence ? "✨ Satz-Vergleich fertig!" : "✨ Wort-Vergleich fertig!";
}

async function toggleEchoRecording() {
  if (!state.deck.length) return;
  stopAutoShadow(); pausePodcastIfRunning();

  if (isRecording && mediaRecorder) { clearTimeout(recAutoStopTimer); audioPlayer.pause(); mediaRecorder.stop(); return; }
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || typeof MediaRecorder === "undefined") {
    showToast("🎤 Mikrofon wird hier nicht unterstützt."); return;
  }

  try {
    stopAudio();
    recStream = await navigator.mediaDevices.getUserMedia({ audio: true });
    recChunks = []; recMimeType = pickRecorderMime();
    mediaRecorder = recMimeType ? new MediaRecorder(recStream, { mimeType: recMimeType }) : new MediaRecorder(recStream);
    mediaRecorder.ondataavailable = (ev) => { if (ev.data && ev.data.size > 0) recChunks.push(ev.data); };

    mediaRecorder.onstop = () => {
      isRecording = false; clearTimeout(recAutoStopTimer);
      const finalMime = mediaRecorder.mimeType || recMimeType || "audio/mp4";
      if (recStream) { recStream.getTracks().forEach((t) => t.stop()); recStream = null; }
      cardRecordBtn.classList.remove("recording"); cardRecordBtn.textContent = "🎤";
      audioSessionPrimed = false;
      if (sfxCtx && sfxCtx.state !== "running") sfxCtx.resume().catch(() => {});

      if (recChunks.length > 0) {
        if (lastEchoUrl) URL.revokeObjectURL(lastEchoUrl);
        lastEchoUrl = URL.createObjectURL(new Blob(recChunks, { type: finalMime }));
        echoPlaySelfBtn.classList.remove("hidden"); echoReplayBtn.classList.remove("hidden");
        echoStatusEl.classList.remove("hidden");
        echoStatusEl.textContent = lastEchoTarget === "ex" ? "✅ Satz aufgenommen! 🗣️ / 🔁" : "✅ Wort aufgenommen! 🗣️ / 🔁";
        playSelfVoice();
      } else {
        echoStatusEl.textContent = "⚠️ Zu kurz gesprochen!";
      }
    };

    isRecording = true; mediaRecorder.start(200); haptic(15);
    cardRecordBtn.classList.add("recording"); cardRecordBtn.textContent = "⏹️";
    echoStatusEl.classList.remove("hidden");
    echoStatusEl.textContent = lastEchoTarget === "ex" ? "🎙️ Satz sprechen! (⏹️ Stopp)" : "🎙️ Wort sprechen! (⏹️ Stopp)";
    recAutoStopTimer = setTimeout(() => { if (isRecording && mediaRecorder) mediaRecorder.stop(); }, 6000);
  } catch (_) { showToast("🎤 Bitte erlaube kurz den Mikrofon-Zugriff!"); }
}

/* =========================================================
   6. 100% GLOBAL 📻 PODCAST + PLAYLIST & SCOPE POP-UP
   ========================================================= */
function pausePodcastIfRunning() {
  if (state.podcastRunning && !state.podcastPaused) {
    state.podcastPaused = true; podcastPlayer.pause(); podPlayPauseBtn.textContent = "▶";
  }
}

function stopPodcast() {
  state.podcastRunning = false; state.podcastPaused = false; state.podcastRunId++;
  podcastPlaySeq++;
  podcastPlayer.pause();
  podcastBar.classList.add("hidden");
  topPodcastBtn.classList.remove("active");
}

function getFilteredPodcastPool() {
  const f = state.podcastFilter;
  return state.vocab.filter((item) => {
    if (f === "A1" || f === "A2" || f === "B1") {
      if (item.lvl !== f) return false;
      if (state.podcastUnit !== "ALL" && item.u !== state.podcastUnit) return false;
      return true;
    }
    if (f === "STAR") return Boolean(state.progress.stars[item.id]);
    if (f === "AGAIN") return Boolean(state.progress.again[item.id]);
    return true;
  });
}

function rebuildPodcastQueue(shouldShuffle = false) {
  let list = getFilteredPodcastPool();
  if (shouldShuffle) list = shuffleList(list);
  if (state.podcastLen > 0) list = list.slice(0, state.podcastLen);
  state.podcastList = list; state.podcastIdx = 0;
  renderPodcastQueueUI();
}

function renderPodcastQueueUI() {
  podQueueList.innerHTML = "";
  if (!state.podcastList.length) { podQueueList.innerHTML = `<div class="empty-state">Keine Wörter in diesem Filter 🌱</div>`; return; }
  const frag = document.createDocumentFragment();
  state.podcastList.forEach((item, i) => {
    const isCurrent = state.podcastRunning && i === state.podcastIdx;
    const btn = document.createElement("button");
    btn.className = `pod-q-item ${isCurrent ? "playing" : ""}`;
    btn.innerHTML = `
      <div class="pod-q-left">
        <strong>${isCurrent ? "🔊 " : `${i + 1}. `}${escapeHtml(item.w)}</strong>
        <span>${escapeHtml(item.zh)}</span>
      </div>
      <div class="pod-q-right">
        <span class="lvl-pill">${item.lvl}</span>
        ${item.u ? `<span class="unit-pill">${escapeHtml(formatUnitLabel(item.u))}</span>` : ""}
      </div>
    `;
    btn.addEventListener("click", () => {
      playSfx("tap");
      state.podcastIdx = i; state.podcastPaused = false; podPlayPauseBtn.textContent = "⏸";
      if (!state.podcastRunning) {
        state.podcastRunning = true; podcastBar.classList.remove("hidden"); topPodcastBtn.classList.add("active");
      }
      const myRun = ++state.podcastRunId;
      podcastPlayer.pause();
      runPodcastLoop(myRun);
      renderPodcastQueueUI();
    });
    frag.appendChild(btn);
  });
  podQueueList.appendChild(frag);
}

async function runPodcastLoop(myRun) {
  while (state.podcastRunning && myRun === state.podcastRunId) {
    if (state.podcastPaused) { await wait(180); continue; }
    if (!state.podcastList.length) break;
    const item = state.podcastList[state.podcastIdx];
    if (!item) { state.podcastIdx = 0; continue; }

    podCounterEl.textContent = `📻 ${state.podcastIdx + 1}/${state.podcastList.length}`;
    podWordEl.textContent = item.w;
    podZhEl.textContent = item.zh;
    if (!podcastModal.classList.contains("hidden")) renderPodcastQueueUI();

    const nextItem = state.podcastList[(state.podcastIdx + 1) % state.podcastList.length];
    if (nextItem) preloadAudio(nextItem.aw);

    if (item.aw) {
      const status = await playOnElement(podcastPlayer, `./${item.aw}`, false, null);
      if (status === "error" && myRun === state.podcastRunId) await new Promise((r) => fallbackSpeak(item.w, r));
    } else await new Promise((r) => fallbackSpeak(item.w, r));

    if (myRun !== state.podcastRunId) break;
    while (state.podcastPaused && myRun === state.podcastRunId) await wait(180);
    if (myRun !== state.podcastRunId) break;

    if (state.podcastMode === "both" && item.ex) {
      await wait(520);
      if (myRun !== state.podcastRunId || state.podcastPaused) continue;
      if (item.aex) await playOnElement(podcastPlayer, `./${item.aex}`, false, null);
      if (myRun !== state.podcastRunId) break;
      await wait(1000);
    } else await wait(1250);

    if (myRun !== state.podcastRunId) break;
    if (!state.podcastPaused) state.podcastIdx = (state.podcastIdx + 1) % state.podcastList.length;
  }
}

function toggleGlobalPodcast() {
  if (!state.vocab.length) return;
  if (state.podcastRunning) { playSfx("tap"); stopPodcast(); return; }
  stopAutoShadow();
  if (!state.podcastList.length) rebuildPodcastQueue(true);
  if (!state.podcastList.length) { showToast("📻 Keine Wörter für den Podcast gefunden!"); return; }

  state.podcastRunning = true; state.podcastPaused = false;
  const myRun = ++state.podcastRunId;
  podcastBar.classList.remove("hidden"); topPodcastBtn.classList.add("active");
  podPlayPauseBtn.textContent = "⏸";
  runPodcastLoop(myRun);
}

function openPodcastModal() {
  playSfx("tap");
  if (!state.podcastList.length) rebuildPodcastQueue(true);
  else renderPodcastQueueUI();
  podcastModal.classList.remove("hidden");
}

function openPodUnits(lvl) {
  return renderUnitStrip(podUnitRow, lvl, state.podcastUnit, (u) => {
    state.podcastUnit = u; openPodUnits(lvl); rebuildPodcastQueue(false);
    if (state.podcastRunning) { const myRun = ++state.podcastRunId; podcastPlayer.pause(); runPodcastLoop(myRun); }
  });
}

/* =========================================================
   7. TAB 1: SPOTLIGHT & DICTIONARY
   ========================================================= */
function pickSpotlightWord() {
  if (!state.vocab.length) { spotlightCardEl.classList.add("hidden"); return; }
  state.spotlightItem = state.vocab[Math.floor(Math.random() * state.vocab.length)];
  preloadAudio(state.spotlightItem.aw);
  renderSpotlight();
}

function renderSpotlight() {
  const item = state.spotlightItem;
  const shouldHide = !item || state.dictQuery.trim().length > 0 || state.dictFilter !== "ALL";
  spotlightCardEl.classList.toggle("hidden", shouldHide);
  if (shouldHide) return;

  spotLevelEl.textContent = item.lvl;
  if (item.u) { spotUnitEl.textContent = formatUnitLabel(item.u); spotUnitEl.classList.remove("hidden"); }
  else spotUnitEl.classList.add("hidden");

  spotWordEl.innerHTML = renderGermanWordHtml(item);
  spotAnatomyEl.innerHTML = renderAnatomyHtml(item);
  spotZhEl.textContent = item.zh;
  spotExEl.innerHTML = highlightInExample(item);
  spotPlayExBtn.classList.toggle("hidden", !item.ex);
}

function getFilteredDict() {
  const q = state.dictQuery.trim().toLowerCase();
  const f = state.dictFilter;
  return state.vocab.filter((item) => {
    if (f === "A1" || f === "A2" || f === "B1") {
      if (item.lvl !== f) return false;
      if (state.dictUnit !== "ALL" && item.u !== state.dictUnit) return false;
    } else if (f === "STAR") { if (!state.progress.stars[item.id]) return false; }
    else if (f === "AGAIN") { if (!state.progress.again[item.id]) return false; }
    if (!q) return true;
    return item._search.includes(q);
  });
}

function renderDictionary() {
  renderSpotlight();
  const items = getFilteredDict();
  const shown = items.slice(0, state.dictVisibleCount);

  const unitSuffix = state.dictUnit !== "ALL" ? ` · ${formatUnitLabel(state.dictUnit)}` : "";
  resultMetaEl.textContent = `${items.length} Wörter${unitSuffix}`;
  wordListEl.innerHTML = "";

  if (items.length === 0) {
    wordListEl.innerHTML = `<div class="empty-state">Keine passenden Wörter gefunden. 🌱</div>`;
    loadMoreBtn.classList.add("hidden");
    return;
  }

  const frag = document.createDocumentFragment();
  for (const item of shown) {
    const isStar = Boolean(state.progress.stars[item.id]);
    const isAgain = Boolean(state.progress.again[item.id]);
    const srsStage = getSrsStage(item.id);
    const statusIcon = isAgain ? "🔁" : srsStage > 0 ? SRS_ICONS[srsStage] : "";

    const card = document.createElement("article");
    card.className = `word-card g-${item.g}`;
    card.innerHTML = `
      <div class="wc-top">
        <div class="wc-word">${renderGermanWordHtml(item)}${renderAnatomyHtml(item)}</div>
        <div class="wc-badges">
          <span class="lvl-pill">${item.lvl}</span>
          ${item.u ? `<span class="unit-pill">${escapeHtml(formatUnitLabel(item.u))}</span>` : ""}
          <button class="star-btn ${isStar ? "starred" : ""}" aria-label="Merken">${isStar ? "★" : "☆"}</button>
        </div>
      </div>
      <div class="wc-zh">${escapeHtml(item.zh)}</div>
      ${item.ex ? `<div class="wc-ex">${highlightInExample(item)}</div>` : ""}
      <div class="wc-actions">
        <button class="audio-btn primary ico-only play-w" aria-label="Wort"><span class="wave-bars"><i></i><i></i><i></i></span><span>🔊</span></button>
        ${item.ex ? `<button class="audio-btn ico-only play-ex" aria-label="Satz"><span class="wave-bars"><i></i><i></i><i></i></span><span>💬</span></button>` : ""}
        <span class="status-dot">${statusIcon}</span>
      </div>
    `;

    card.querySelector(".play-w").addEventListener("click", (e) => playAudioFile(item.aw, item.w, e.currentTarget));
    const exBtn = card.querySelector(".play-ex");
    if (exBtn) exBtn.addEventListener("click", (e) => playAudioFile(item.aex, item.ex, e.currentTarget));
    card.querySelector(".star-btn").addEventListener("click", (e) => {
      playSfx("tap"); toggleStar(item.id);
      const nowStar = Boolean(state.progress.stars[item.id]);
      e.currentTarget.textContent = nowStar ? "★" : "☆";
      e.currentTarget.classList.toggle("starred", nowStar);
    });
    frag.appendChild(card);
  }

  wordListEl.appendChild(frag);
  if (shown.length < items.length) {
    loadMoreBtn.textContent = `+50 (${shown.length}/${items.length})`;
    loadMoreBtn.classList.remove("hidden");
  } else loadMoreBtn.classList.add("hidden");
}

function toggleStar(id) {
  if (state.progress.stars[id]) delete state.progress.stars[id];
  else state.progress.stars[id] = true;
  saveProgress();
}

/* =========================================================
   8. TAB 2: SMART SRS 5-MIN-MIX, SWIPE CARDS & SHADOWING
   ========================================================= */
function shuffleList(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

function startQuickMix() {
  if (!state.vocab.length) return;
  stopAutoShadow(); resetEchoState(); playSfx("plant"); haptic(15);

  const chosen = [], used = new Set();
  const addFrom = (list, maxCount) => {
    for (const item of shuffleList(list)) {
      if (chosen.length >= 15 || maxCount <= 0) break;
      if (used.has(item.id)) continue;
      used.add(item.id); chosen.push(item); maxCount--;
    }
  };
  addFrom(state.vocab.filter((v) => isWordDue(v.id)), 6);
  addFrom(state.vocab.filter((v) => state.progress.again[v.id]), 4);
  addFrom(state.vocab.filter((v) => state.progress.stars[v.id]), 3);
  addFrom(state.vocab.filter((v) => !state.progress.known[v.id] && v.lvl === "B1"), 6);
  addFrom(state.vocab.filter((v) => !state.progress.known[v.id]), 15);
  addFrom(state.vocab, 15);

  state.deck = shuffleList(chosen); state.cardIdx = 0; state.revealed = false;
  document.querySelectorAll("#practiceFilterRow .chip").forEach((c) => c.classList.remove("active"));
  practiceUnitRow.classList.add("hidden");
  renderPracticeCard(true);
  showToast(`⚡ Smart 5-Min-Mix (${state.deck.length} Wörter)!`);
}

function buildPracticeDeck(shouldShuffle = false) {
  stopAutoShadow(); resetEchoState();
  const f = state.deckFilter;
  let list = state.vocab.filter((item) => {
    if (f === "A1" || f === "A2" || f === "B1") {
      if (item.lvl !== f) return false;
      if (state.deckUnit !== "ALL" && item.u !== state.deckUnit) return false;
      return true;
    }
    if (f === "STAR") return Boolean(state.progress.stars[item.id]);
    if (f === "AGAIN") return Boolean(state.progress.again[item.id]);
    return true;
  });
  if (shouldShuffle) list = shuffleList(list);
  state.deck = list; state.cardIdx = 0; state.revealed = false;
  renderPracticeCard(false);
}

function renderPracticeCard(triggerAutoPlay = false) {
  studyCardEl.style.transform = ""; studyCardEl.style.opacity = "1";
  stampLeftEl.style.opacity = "0"; stampRightEl.style.opacity = "0";

  if (!state.deck.length) {
    deckCounterEl.textContent = "0/0"; studyCardEl.className = "study-card";
    cardLevelEl.textContent = "—"; cardUnitPillEl.classList.add("hidden");
    cardGenderEl.textContent = "—"; cardGenderEl.className = "gender-tag";
    cardSrsDotEl.textContent = "🌱"; cardWordEl.innerHTML = `<span class="headword">Leer 🌱</span>`;
    cardAnatomyEl.innerHTML = ""; cardWordEl.classList.remove("hidden");
    blindHintEl.classList.add("hidden"); cardAnswerEl.classList.add("hidden"); revealBtn.classList.add("hidden");
    cardPlayWordBtn.disabled = true; cardPlayExBtn.disabled = true;
    return;
  }

  cardPlayWordBtn.disabled = false;
  const item = state.deck[state.cardIdx];
  cardPlayExBtn.disabled = !item.ex;

  preloadAudio(item.aw); if (item.aex) preloadAudio(item.aex);
  const nextItem = state.deck[(state.cardIdx + 1) % state.deck.length];
  if (nextItem) preloadAudio(nextItem.aw);

  deckCounterEl.textContent = `${state.cardIdx + 1}/${state.deck.length}`;
  studyCardEl.className = `study-card g-${item.g}`;
  cardLevelEl.textContent = item.lvl;

  if (item.u) { cardUnitPillEl.textContent = formatUnitLabel(item.u); cardUnitPillEl.classList.remove("hidden"); }
  else cardUnitPillEl.classList.add("hidden");

  const genderLabels = { der: "der", die: "die", das: "das", other: "Wort" };
  cardGenderEl.textContent = genderLabels[item.g] || "Wort";
  cardGenderEl.className = `gender-tag ${item.g}`;
  cardSrsDotEl.textContent = SRS_ICONS[getSrsStage(item.id)];

  const isStar = Boolean(state.progress.stars[item.id]);
  cardStarBtn.textContent = isStar ? "★" : "☆";
  cardStarBtn.classList.toggle("starred", isStar);

  cardWordEl.innerHTML = renderGermanWordHtml(item);
  cardZhEl.textContent = item.zh;
  cardExEl.innerHTML = item.ex ? highlightInExample(item) : "—";

  const hideWord = state.blindMode && !state.revealed;
  cardWordEl.classList.toggle("hidden", hideWord);
  cardAnatomyEl.innerHTML = hideWord ? "" : renderAnatomyHtml(item);
  blindHintEl.classList.toggle("hidden", !hideWord);

  cardAnswerEl.classList.toggle("hidden", !state.revealed);
  revealBtn.classList.toggle("hidden", state.revealed);

  if (triggerAutoPlay && state.autoPlay && !state.shadowRunning) {
    playAudioFile(item.aw, item.w, cardPlayWordBtn);
  }
}

function stepCard(delta) {
  if (!state.deck.length) return;
  stopAutoShadow(); resetEchoState();
  state.cardIdx = (state.cardIdx + delta + state.deck.length) % state.deck.length;
  state.revealed = false;
  renderPracticeCard(true);
}

function markCard(kind) {
  if (!state.deck.length) return;
  const item = state.deck[state.cardIdx];
  if (kind === "again") {
    state.progress.again[item.id] = true; delete state.progress.known[item.id];
    updateSrs(item.id, false); playSfx("swipeAgain"); haptic(10);
  } else {
    state.progress.known[item.id] = true; delete state.progress.again[item.id];
    updateSrs(item.id, true); playSfx("swipeGood"); haptic(14);
  }
  recordDailyPractice();
  stepCard(1);
}

let swipeStartX = 0, swipeStartY = 0, isSwiping = false;
studyCardEl.addEventListener("touchstart", (e) => {
  if (!state.deck.length || e.target.closest("button")) return;
  swipeStartX = e.touches[0].clientX; swipeStartY = e.touches[0].clientY; isSwiping = false;
}, { passive: true });

studyCardEl.addEventListener("touchmove", (e) => {
  if (!swipeStartX || !state.deck.length) return;
  const dx = e.touches[0].clientX - swipeStartX, dy = e.touches[0].clientY - swipeStartY;
  if (!isSwiping && Math.abs(dx) > 12 && Math.abs(dx) > Math.abs(dy) * 1.15) {
    isSwiping = true; studyCardEl.classList.add("dragging");
  }
  if (!isSwiping) return;
  studyCardEl.style.transform = `translateX(${dx}px) rotate(${dx * 0.055}deg)`;
  stampRightEl.style.opacity = String(Math.min(1, Math.max(0, (dx - 16) / 85)));
  stampLeftEl.style.opacity = String(Math.min(1, Math.max(0, (-dx - 16) / 85)));
}, { passive: true });

studyCardEl.addEventListener("touchend", (e) => {
  if (!isSwiping) { swipeStartX = 0; return; }
  const dx = e.changedTouches[0].clientX - swipeStartX;
  studyCardEl.classList.remove("dragging"); swipeStartX = 0; isSwiping = false;

  if (dx > 85) {
    studyCardEl.style.transform = "translateX(120%) rotate(15deg)"; studyCardEl.style.opacity = "0";
    setTimeout(() => markCard("known"), 160);
  } else if (dx < -85) {
    studyCardEl.style.transform = "translateX(-120%) rotate(-15deg)"; studyCardEl.style.opacity = "0";
    setTimeout(() => markCard("again"), 160);
  } else {
    studyCardEl.style.transform = ""; stampLeftEl.style.opacity = "0"; stampRightEl.style.opacity = "0";
  }
});

function wait(ms) { return new Promise((r) => setTimeout(r, ms)); }

function stopAutoShadow() {
  if (!state.shadowRunning) return;
  state.shadowRunning = false; state.shadowRunId++;
  autoShadowBtn.classList.remove("running"); autoShadowBtn.textContent = "▶️";
  shadowStatusEl.classList.add("hidden");
  stopAudio();
}

async function startAutoShadow() {
  if (!state.deck.length) return;
  pausePodcastIfRunning(); resetEchoState();
  state.shadowRunning = true;
  const myRun = ++state.shadowRunId;
  autoShadowBtn.classList.add("running"); autoShadowBtn.textContent = "⏹️";
  shadowStatusEl.classList.remove("hidden");

  while (state.shadowRunning && myRun === state.shadowRunId) {
    const item = state.deck[state.cardIdx];
    state.revealed = false; renderPracticeCard(false);
    shadowStatusEl.textContent = "🎧 Wort…";
    await playAudioFile(item.aw, item.w, cardPlayWordBtn);
    if (myRun !== state.shadowRunId) break;
    shadowStatusEl.textContent = "🗣️ Nachsprechen!";
    await wait(2000);
    if (myRun !== state.shadowRunId) break;

    state.revealed = true; renderPracticeCard(false);
    if (item.ex) {
      shadowStatusEl.textContent = "🎧 Satz…";
      await playAudioFile(item.aex, item.ex, cardPlayExBtn);
      if (myRun !== state.shadowRunId) break;
      shadowStatusEl.textContent = "🗣️ Nachsprechen!";
      await wait(3200);
      if (myRun !== state.shadowRunId) break;
    } else { await wait(1600); if (myRun !== state.shadowRunId) break; }
    state.cardIdx = (state.cardIdx + 1) % state.deck.length;
  }
}

/* =========================================================
   9. TAB 4: HEATMAP, STATS & ⓘ INFO TOOLTIP SHEET
   ========================================================= */
function renderHeatmap() {
  heatmapGridEl.innerHTML = "";
  const hist = state.progress.history || {};
  const today = dateKeyOffset(0);
  for (let i = 29; i >= 0; i--) {
    const key = dateKeyOffset(i);
    const count = hist[key] || 0;
    const lvl = count === 0 ? "l0" : count < 5 ? "l1" : count < DAILY_GOAL ? "l2" : "l3";
    const cell = document.createElement("button");
    cell.className = `hm-cell ${lvl} ${key === today ? "today" : ""}`;
    const shortDate = `${key.slice(8, 10)}.${key.slice(5, 7)}.`;
    cell.addEventListener("click", () => { playSfx("tap"); heatmapTipEl.textContent = `${shortDate} — ${count} Wörter`; });
    heatmapGridEl.appendChild(cell);
  }
  heatmapTipEl.textContent = `Heute: ${hist[today] || 0} Wörter`;
}

function renderStats() {
  const levels = ["A1", "A2", "B1"];
  const starCount = Object.keys(state.progress.stars).length;
  const againCount = Object.keys(state.progress.again).length;
  const knownTotal = Object.keys(state.progress.known).length;
  const g = state.progress.garden;

  statStreakEl.textContent = String(state.progress.daily.streak);
  statTodayEl.textContent = `${state.progress.daily.count}/${DAILY_GOAL}`;
  statMasteredEl.textContent = String(knownTotal);
  renderHeatmap();

  let html = "";
  for (const lvl of levels) {
    const total = state.vocab.filter((v) => v.lvl === lvl).length;
    const known = state.vocab.filter((v) => v.lvl === lvl && state.progress.known[v.id]).length;
    const pct = total ? Math.round((known / total) * 100) : 0;
    html += `
      <div>
        <div class="bar-item-top"><span>Niveau ${lvl}</span><span>${known} / ${total} (${pct}%)</span></div>
        <div class="bar-track"><div class="bar-fill" style="width:${pct}%"></div></div>
      </div>
    `;
  }
  const plantedCount = Object.keys(g.plots || {}).length;
  const catCount = (g.unlockedCats || []).length;
  const achCount = Object.keys(state.progress.achievements || {}).length;
  html += `
    <div style="display:flex;flex-wrap:wrap;gap:12px;margin-top:6px;font-size:0.84rem;font-weight:700;color:var(--muted);">
      <span>⭐ ${starCount}</span><span>🔁 ${againCount}</span><span>🌻 ${plantedCount}</span>
      <span>🐾 ${catCount}/10</span><span>🏆 ${achCount}/${ACHIEVEMENTS.length}</span>
    </div>
  `;
  statsBarsEl.innerHTML = html;
}

function openInfoModal(key) {
  const guide = INFO_GUIDES[key];
  if (!guide) return;
  playSfx("tap");
  infoModalTitle.textContent = guide.title;
  infoModalBody.innerHTML = guide.rows.map(([ico, text]) => `<div class="info-row"><b>${ico}</b><span>${text}</span></div>`).join("");
  infoModal.classList.remove("hidden");
}

/* =========================================================
   10. SHARED BRIDGE FOR garden_art.js & garden.js
   ========================================================= */
window.WB = {
  state,
  ACHIEVEMENTS,
  isNight: () => getEffectiveTheme() === "night",
  nowMs,
  todayKey: () => dateKeyOffset(0),
  diffDays,
  playSfx,
  haptic,
  saveProgress,
  addGardenReward,
  hasClaimedDailyGame,
  claimDailyGameReward,
  unlockAchievement,
  recordDailyPractice,
  showToast,
  setPersistentBulletin,
  launchConfetti,
  escapeHtml,
  formatUnitLabel,
  getUnitsForLevel,
  renderUnitStrip,
  parseGermanWord,
  getWordAnatomy,
  renderAnatomyHtml,
  renderGermanWordHtml,
  highlightInExample,
  preloadAudio,
  playAudioFile,
  stopAudio,
  pausePodcastIfRunning,
  renderStats,
};

/* =========================================================
   11. EVENTS & BOOTSTRAP
   ========================================================= */
document.querySelectorAll(".info-dot-btn").forEach((btn) => btn.addEventListener("click", () => openInfoModal(btn.dataset.info)));
closeInfoModalBtn.addEventListener("click", () => infoModal.classList.add("hidden"));

document.querySelectorAll(".nav-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    playSfx("tap");
    if (window.exitGardenFullscreen) window.exitGardenFullscreen();
    stopAutoShadow();
    resetEchoState();

    const tab = btn.dataset.tab;
    document.querySelectorAll(".nav-btn").forEach((b) => b.classList.toggle("active", b === btn));
    document.querySelectorAll(".tab-view").forEach((v) => v.classList.toggle("active", v.id === `view-${tab}`));
    mainScroll.scrollTop = 0;

    if (tab === "dict") renderDictionary();
    else if (tab === "practice") {
      updateDueBadge();
      if (!state.deck.length) buildPracticeDeck(false);
      else renderPracticeCard(false);
    } else if (tab === "garden") {
      if (window.refreshGardenHud) window.refreshGardenHud();
    } else if (tab === "stats") renderStats();
  });
});

// Global Podcast Events
topPodcastBtn.addEventListener("click", toggleGlobalPodcast);
podOpenListBtn.addEventListener("click", openPodcastModal);
podInfoTap.addEventListener("click", openPodcastModal);
closePodcastModalBtn.addEventListener("click", () => podcastModal.classList.add("hidden"));

podPlayPauseBtn.addEventListener("click", () => {
  playSfx("tap");
  state.podcastPaused = !state.podcastPaused;
  podPlayPauseBtn.textContent = state.podcastPaused ? "▶" : "⏸";
  if (state.podcastPaused) podcastPlayer.pause();
  else { const myRun = ++state.podcastRunId; runPodcastLoop(myRun); }
});

document.querySelectorAll("#podFilterRow .chip").forEach((chip) => {
  chip.addEventListener("click", () => {
    playSfx("tap");
    const target = chip.dataset.pfilter;
    const isLevel = target === "A1" || target === "A2" || target === "B1";
    const same = isLevel && state.podcastFilter === target;
    document.querySelectorAll("#podFilterRow .chip").forEach((c) => { c.classList.toggle("active", c === chip); c.classList.remove("sub-open"); });
    state.podcastFilter = target;

    if (isLevel) {
      if (same) state.podcastUnitOpen = !state.podcastUnitOpen;
      else { state.podcastUnit = "ALL"; state.podcastUnitOpen = true; }
      if (state.podcastUnitOpen) {
        const has = openPodUnits(target);
        if (has) chip.classList.add("sub-open");
        else if (same) showToast("💡 Noch keine Einheit in vocab.json für " + target);
      } else podUnitRow.classList.add("hidden");
    } else { state.podcastUnit = "ALL"; state.podcastUnitOpen = false; podUnitRow.classList.add("hidden"); }

    rebuildPodcastQueue(false);
    if (state.podcastRunning) { const myRun = ++state.podcastRunId; podcastPlayer.pause(); runPodcastLoop(myRun); }
  });
});

document.querySelectorAll("#podModeSeg .seg-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    playSfx("tap"); state.podcastMode = btn.dataset.pmode;
    document.querySelectorAll("#podModeSeg .seg-btn").forEach((b) => b.classList.toggle("active", b === btn));
  });
});

document.querySelectorAll("#podLenSeg .seg-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    playSfx("tap"); state.podcastLen = Number(btn.dataset.plen);
    document.querySelectorAll("#podLenSeg .seg-btn").forEach((b) => b.classList.toggle("active", b === btn));
    rebuildPodcastQueue(false);
  });
});

document.getElementById("podShuffleBtn").addEventListener("click", () => {
  playSfx("tap"); rebuildPodcastQueue(true);
  if (state.podcastRunning) { const myRun = ++state.podcastRunId; podcastPlayer.pause(); runPodcastLoop(myRun); }
  showToast("🔀 Podcast-Playlist gemischt!");
});

speedToggleBtn.addEventListener("click", () => {
  playSfx("tap");
  state.slowMode = !state.slowMode;
  speedToggleBtn.querySelector("span").textContent = state.slowMode ? "🐢" : "🐇";
  speedLabelEl.textContent = state.slowMode ? "0.8×" : "1.0×";
  speedToggleBtn.classList.toggle("slow", state.slowMode);
  if (!audioPlayer.dataset.isEcho) audioPlayer.playbackRate = state.slowMode ? 0.8 : 1.0;
  podcastPlayer.playbackRate = state.slowMode ? 0.8 : 1.0;
  showToast(state.slowMode ? "🐢 Tempo 0.8×" : "🐇 Tempo 1.0×");
});

themeToggleBtn.addEventListener("click", () => {
  playSfx("tap");
  if (state.themeMode === "auto") {
    state.themeMode = state.lastLightTheme || "forest";
    showToast("☀️ Tagmodus aktiv");
  } else if (state.themeMode !== "night") {
    state.lastLightTheme = state.themeMode;
    state.themeMode = "night";
    showToast("🌙 Nachtmodus aktiv");
  } else {
    state.themeMode = "auto";
    showToast("🌗 Auto-Modus (Handy-Uhrzeit)");
  }
  applyAppearance();
  saveProgress();
});

document.querySelectorAll("#themeSeg .theme-swatch").forEach((btn) => {
  btn.addEventListener("click", () => {
    playSfx("tap");
    state.themeMode = btn.dataset.theme;
    if (state.themeMode !== "night" && state.themeMode !== "auto") state.lastLightTheme = state.themeMode;
    applyAppearance();
    saveProgress();
  });
});

document.querySelectorAll("#densitySeg .seg-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    playSfx("tap"); state.density = btn.dataset.density; applyAppearance(); saveProgress();
  });
});

document.querySelectorAll("#sizeSeg .seg-btn").forEach((btn) => {
  btn.addEventListener("click", () => { playSfx("tap"); state.size = btn.dataset.size; applyAppearance(); saveProgress(); });
});
document.querySelectorAll("#fontSeg .seg-btn").forEach((btn) => {
  btn.addEventListener("click", () => { playSfx("tap"); state.font = btn.dataset.font; applyAppearance(); saveProgress(); });
});
document.querySelectorAll("#sfxSeg .seg-btn").forEach((btn) => {
  btn.addEventListener("click", () => { state.sfx = btn.dataset.sfx === "on"; applyAppearance(); saveProgress(); if (state.sfx) playSfx("correct"); });
});

// Dictionary Filter + Einheit
function openDictUnits(lvl) {
  return renderUnitStrip(dictUnitRow, lvl, state.dictUnit, (u) => {
    state.dictUnit = u; state.dictVisibleCount = PAGE_SIZE; openDictUnits(lvl); renderDictionary();
  });
}

spotNextBtn.addEventListener("click", () => { playSfx("tap"); pickSpotlightWord(); });
spotPlayWordBtn.addEventListener("click", (e) => { if (state.spotlightItem) playAudioFile(state.spotlightItem.aw, state.spotlightItem.w, e.currentTarget); });
spotPlayExBtn.addEventListener("click", (e) => { if (state.spotlightItem) playAudioFile(state.spotlightItem.aex, state.spotlightItem.ex, e.currentTarget); });

searchInput.addEventListener("input", () => {
  state.dictQuery = searchInput.value; state.dictVisibleCount = PAGE_SIZE;
  clearSearchBtn.classList.toggle("hidden", !state.dictQuery); renderDictionary();
});
clearSearchBtn.addEventListener("click", () => {
  searchInput.value = ""; state.dictQuery = ""; clearSearchBtn.classList.add("hidden"); renderDictionary(); searchInput.focus();
});

document.querySelectorAll("#dictFilterRow .chip").forEach((chip) => {
  chip.addEventListener("click", () => {
    playSfx("tap");
    const target = chip.dataset.filter;
    const isLevel = target === "A1" || target === "A2" || target === "B1";
    const sameLevel = isLevel && state.dictFilter === target;
    document.querySelectorAll("#dictFilterRow .chip").forEach((c) => { c.classList.toggle("active", c === chip); c.classList.remove("sub-open"); });
    state.dictFilter = target; state.dictVisibleCount = PAGE_SIZE;

    if (isLevel) {
      if (sameLevel) state.dictUnitOpen = !state.dictUnitOpen;
      else { state.dictUnit = "ALL"; state.dictUnitOpen = true; }
      if (state.dictUnitOpen) {
        const hasUnits = openDictUnits(target);
        if (hasUnits) chip.classList.add("sub-open");
        else if (sameLevel) showToast("💡 Noch keine Einheit in vocab.json — Spalte 4 + build_vocab.py --no-audio!");
      } else dictUnitRow.classList.add("hidden");
    } else { state.dictUnit = "ALL"; state.dictUnitOpen = false; dictUnitRow.classList.add("hidden"); }
    renderDictionary();
  });
});

loadMoreBtn.addEventListener("click", () => { state.dictVisibleCount += PAGE_SIZE; renderDictionary(); });

// Practice Filter + Einheit
function openPracticeUnits(lvl) {
  return renderUnitStrip(practiceUnitRow, lvl, state.deckUnit, (u) => {
    state.deckUnit = u; openPracticeUnits(lvl); buildPracticeDeck(false);
  });
}

document.querySelectorAll("#practiceFilterRow .chip").forEach((chip) => {
  chip.addEventListener("click", () => {
    playSfx("tap");
    const target = chip.dataset.deck;
    const isLevel = target === "A1" || target === "A2" || target === "B1";
    const sameLevel = isLevel && state.deckFilter === target;
    document.querySelectorAll("#practiceFilterRow .chip").forEach((c) => { c.classList.toggle("active", c === chip); c.classList.remove("sub-open"); });
    state.deckFilter = target;

    if (isLevel) {
      if (sameLevel) state.deckUnitOpen = !state.deckUnitOpen;
      else { state.deckUnit = "ALL"; state.deckUnitOpen = true; }
      if (state.deckUnitOpen) {
        const hasUnits = openPracticeUnits(target);
        if (hasUnits) chip.classList.add("sub-open");
        else if (sameLevel) showToast("💡 Noch keine Einheit in vocab.json — Spalte 4 + build_vocab.py --no-audio!");
      } else practiceUnitRow.classList.add("hidden");
    } else { state.deckUnit = "ALL"; state.deckUnitOpen = false; practiceUnitRow.classList.add("hidden"); }
    buildPracticeDeck(false);
  });
});

function syncPracticeToggles() {
  autoPlayToggleBtn.classList.toggle("active", state.autoPlay);
  blindToggleBtn.classList.toggle("active", state.blindMode);
}

quickMixBtn.addEventListener("click", startQuickMix);
autoPlayToggleBtn.addEventListener("click", () => {
  playSfx("tap"); state.autoPlay = !state.autoPlay; syncPracticeToggles(); saveProgress();
  showToast(state.autoPlay ? "⚡ Auto-Ton AN" : "⚡ Auto-Ton AUS");
});
blindToggleBtn.addEventListener("click", () => { playSfx("tap"); state.blindMode = !state.blindMode; syncPracticeToggles(); renderPracticeCard(false); });
shuffleBtn.addEventListener("click", () => { playSfx("tap"); buildPracticeDeck(true); showToast("🔀 Karten gemischt!"); });
autoShadowBtn.addEventListener("click", () => { if (state.shadowRunning) stopAutoShadow(); else startAutoShadow(); });

cardPlayWordBtn.addEventListener("click", (e) => {
  if (!state.deck.length) return;
  lastEchoTarget = "word";
  if (lastEchoUrl) echoStatusEl.textContent = "✅ Bereit · 🔁 vergleicht Wort";
  playAudioFile(state.deck[state.cardIdx].aw, state.deck[state.cardIdx].w, e.currentTarget);
});

cardPlayExBtn.addEventListener("click", (e) => {
  if (!state.deck.length) return;
  const item = state.deck[state.cardIdx];
  if (item.ex) lastEchoTarget = "ex";
  if (lastEchoUrl) echoStatusEl.textContent = "✅ Bereit · 🔁 vergleicht Satz";
  playAudioFile(item.aex, item.ex, e.currentTarget);
});

cardRecordBtn.addEventListener("click", toggleEchoRecording);
echoPlaySelfBtn.addEventListener("click", playSelfVoice);
echoReplayBtn.addEventListener("click", playEchoComparison);

revealBtn.addEventListener("click", () => { playSfx("tap"); state.revealed = true; renderPracticeCard(false); });
blindHintEl.addEventListener("click", () => { playSfx("tap"); state.revealed = true; renderPracticeCard(false); });
cardStarBtn.addEventListener("click", () => { if (!state.deck.length) return; playSfx("tap"); toggleStar(state.deck[state.cardIdx].id); renderPracticeCard(false); });

document.getElementById("prevCardBtn").addEventListener("click", () => { playSfx("tap"); stepCard(-1); });
document.getElementById("nextCardBtn").addEventListener("click", () => { playSfx("tap"); stepCard(1); });
document.getElementById("markAgainBtn").addEventListener("click", () => markCard("again"));
document.getElementById("markKnownBtn").addEventListener("click", () => markCard("known"));

document.getElementById("exportProgressBtn").addEventListener("click", async () => {
  try { await navigator.clipboard.writeText(JSON.stringify(state.progress)); playSfx("correct"); showToast("📋 Backup kopiert!"); }
  catch (_) { showToast("⚠️ Kopieren nicht möglich."); }
});

document.getElementById("importProgressBtn").addEventListener("click", () => {
  const pasted = prompt("Füge hier deinen kopierten Backup-Text ein:");
  if (!pasted) return;
  try {
    const parsed = JSON.parse(pasted);
    state.progress.stars = parsed.stars || {}; state.progress.again = parsed.again || {}; state.progress.known = parsed.known || {};
    state.progress.srs = parsed.srs || {}; state.progress.achievements = parsed.achievements || {};
    if (parsed.daily) state.progress.daily = { ...state.progress.daily, ...parsed.daily };
    if (parsed.history) state.progress.history = parsed.history;
    if (parsed.garden) state.progress.garden = { ...defaultGardenState(), ...parsed.garden };
    saveProgress(); updateDailyUI(); updateDueBadge(); renderStats();
    if (window.refreshGardenHud) window.refreshGardenHud();
    playSfx("fanfare"); showToast("✅ Backup geladen!");
  } catch (_) { showToast("❌ Ungültiger Backup-Text."); }
});

const reloadAppBtn = document.getElementById("reloadAppBtn");
if (reloadAppBtn) {
  reloadAppBtn.addEventListener("click", async () => {
    playSfx("tap");
    showToast("🔄 App wird neu geladen…");
    try {
      await Promise.allSettled(
        ["./index.html", "./app.css", "./app.js", "./garden_art.js", "./garden.js", "./vocab.json"].map((u) =>
          fetch(u, { cache: "reload" })
        )
      );
    } catch (_) {}
    window.location.reload();
  });
}

document.getElementById("resetProgressBtn").addEventListener("click", () => {
  if (confirm("Wirklich deinen gesamten Lernstand & Garten zurücksetzen?")) {
    state.progress = {
      stars: {}, again: {}, known: {}, srs: {}, achievements: {},
      daily: { date: dateKeyOffset(0), count: 0, streak: 0, lastDoneDate: "" },
      history: {}, garden: defaultGardenState(),
    };
    saveProgress(); updateDailyUI(); updateDueBadge(); renderStats();
    if (window.refreshGardenHud) window.refreshGardenHud();
    showToast("🗑️ Zurückgesetzt.");
  }
});

if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});

async function init() {
  loadProgress();
  applyAppearance();
  syncPracticeToggles();
  updateDailyUI();

  try {
    const res = await fetch("./vocab.json", { cache: "no-cache" });
    if (!res.ok) throw new Error("vocab.json not found");
    const data = await res.json();
    state.vocab = data.map((item) => ({
      ...item,
      _search: `${foldGerman(item.w)} ${(item.zh || "").toLowerCase()} ${foldGerman(item.ex)} ${(item.u || "").toLowerCase()}`,
    }));
    totalCountEl.textContent = `${state.vocab.length} Wörter`;
    updateDueBadge();
    pickSpotlightWord();
    renderDictionary();
    buildPracticeDeck(false);
    if (window.initGardenModule) window.initGardenModule();
  } catch (_) {
    totalCountEl.textContent = "Setup nötig";
    wordListEl.innerHTML = `<div class="empty-state"><strong>Noch keine <code>vocab.json</code> gefunden!</strong></div>`;
  }
}

init();