/* =========================================================
   MEIN WÖRTERBUCH (A1–B1) — v6.0 Core App
   6-Tier Ranked Search + Auto-Top + Joined Search Tab Pill
   Icon-Only Stand Quick Menu + Bottom Collapsible Filter Docks
   Safari Full-Screen Scroll (Tabs 1/2/3/5) + Kursbuch Support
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

const LIGHT_SKINS = ["forest", "cafe", "sakura"];
const SKIN_ICONS = { forest: "🌿", cafe: "☕", sakura: "🌸" };

const SRS_ICONS = ["🌱", "🌿", "🌸", "🌳", "🌲", "👑"];
const SRS_DAYS = [0, 1, 3, 7, 14, 30];

const SEARCH_SCOPE_LABELS = {
  ALL: "Alles",
  WORD: "Nur Wort",
  EX: "Nur Satz",
  ZH: "Nur Bedeutung",
};

const SEP_PREFIX_RE = /^(zurück|zusammen|weiter|vorbei|heraus|herein|hinauf|hinaus|hinein|ab|an|auf|aus|bei|ein|fern|fest|her|hin|los|mit|nach|vor|weg|zu)([a-zäöüß]{5,})$/i;
const STRONG_A_UMLAUT_RE = /^(fahren|fallen|fangen|graben|halten|laden|lassen|laufen|raten|schlafen|schlagen|tragen|wachsen|waschen)$/i;

const ACHIEVEMENTS = [
  { id: "first_10", ico: "🌱", title: "Erste Wurzeln", desc: "10 Wörter gekonnt", reward: "+2 ❤️ Herzen" },
  { id: "streak_3", ico: "🦔", title: "Stammgast (3 Tage)", desc: "3 Tage in Folge geübt", reward: "🦔 Garten-Igel erscheint!" },
  { id: "master_50", ico: "🐟", title: "Wortschatz-Profi", desc: "50 Wörter gekonnt", reward: "✨ Goldener Koi im Teich!" },
  { id: "master_150", ico: "👑", title: "Wort-Meister", desc: "150 Wörter gekonnt", reward: "+10 ❤️ Herzen" },
  { id: "artikel_ass", ico: "⛲", title: "Artikel-Ass", desc: "10/10 perfekt bei Der/Die/Das", reward: "✨ Goldener Brunnen-Glanz!" },
  { id: "spell_champ", ico: "✍️", title: "Rechtschreib-Ass", desc: "Buchstabier-Duell ohne Fehler", reward: "+5 ❤️ Herzen" },
  { id: "star_catcher", ico: "🌠", title: "Sternenfänger", desc: "Tippe eine Sternschnuppe bei Nacht", reward: "+5 ❤️ Herzen" },
  { id: "garden_lover", ico: "🦆", title: "Teich-Freund", desc: "8+ Blumen oder Deko im Garten", reward: "🦆 Entenfamilie im Teich!" },
];

// Daily Missions: The ONLY source of 🌱 Seeds, plus +2 ❤️ each!
const DAILY_QUEST_DEFS = [
  { id: "play_game", label: "🎮 3 Mini-Spiele bestehen (≥50%)", target: 3, rewardTxt: "+2 ❤️ +2 🌱", rHearts: 2, rSeeds: 2 },
  { id: "rescue_words", label: "🧠 20 Wörter üben / retten", target: 20, rewardTxt: "+2 ❤️ +2 🌱", rHearts: 2, rSeeds: 2 },
  { id: "build_games", label: "✍️ 2× Buchstabieren / Satz-Puzzle", target: 2, rewardTxt: "+2 ❤️ +2 🌱", rHearts: 2, rSeeds: 2 },
];

const INFO_GUIDES = {
  dict: {
    title: "ⓘ Wörterbuch",
    rows: [
      ["🔍 ▾", "Unten im Such-Tab direkt eintippen! Tippe <strong>🔍 ▾</strong> im Wörterbuch für <strong>Wort</strong>, <strong>Satz</strong> oder <strong>Bedeutung</strong>."],
      ["🎚️", "Tippe die <strong>Filter-Pille</strong> über der Leiste für Niveau, Einheit, <strong>der/die/das</strong>, ⭐ oder 🔁. Beim Scrollen klappt sie automatisch ein!"],
      ["⚙️", "Oben rechts öffnet <strong>Schnell-Optionen</strong> (Tempo, Tag/Nacht, Hand, Skin) und <strong>📊 Stand</strong>."],
      ["🔊 / 💬", "Katja liest Wort oder Satz vor. Links/Rechts-Ausrichtung umschaltbar über <strong>⚙️ → 👉/👈</strong>."],
    ],
  },
  practice: {
    title: "ⓘ Laut lesen & Nachsprechen",
    rows: [
      ["👈 / 👉", "Auf der ganzen Karte nach <strong>rechts</strong> wischen = ✅ Kann ich · nach <strong>links</strong> = 🔁 Noch mal."],
      ["🎚️", "Tippe die <strong>Filter-Pille</strong> unten für Niveau/Einheit sowie ⚡ Auto-Ton, 🎧 Hör-Modus, 🔀 Mischen & ▶️ Auto-Lautlesen."],
      ["🎤 🗣️ 🔁", "<strong>Echo-Studio:</strong> Erst 🔊 (Wort) oder 💬 (Satz) antippen → 🎤 aufnehmen → 🔁 vergleichen!"],
      ["🧠 %", "<strong>Vergessenskurve:</strong> Zeigt, wie frisch das Wort im Gedächtnis ist (🌱 → 👑)."],
    ],
  },
  games: {
    title: "ⓘ Spiele & Kursbuch",
    rows: [
      ["📚", "Schalte oben zwischen <strong>🔤 Wörter</strong> und <strong>📚 Kursbuch</strong> um für Satz-Umbau, Stammformen, Verben+Präp. & Phonetik!"],
      ["❤️", "Jedes Mini-Spiel schenkt 1× täglich <strong>+1 ❤️ Herz</strong> (ab 50%) zum Adoptieren der 10 Katzen!"],
      ["🎯", "<strong>Tages-Missionen</strong> schenken je <strong>+2 ❤️ & +2 🌱 Samen</strong> — der exklusive Weg für neue Samen!"],
      ["✍️", "<strong>Buchstabier-Duell</strong> prüft jetzt echte <strong>Groß-/Kleinschreibung</strong> (z. B. <em>Pampa</em> statt <em>pampa</em>)!"],
    ],
  },
  garden: {
    title: "ⓘ Der Lebendige Wörter-Garten",
    rows: [
      ["🎓", "<strong>Gießen & Füttern im Garten:</strong> Tippe auf eine Pflanze oder Katze → direkt über dem Garten erscheint eine Schnell-Blase für das 1-Frage-Quiz (nach 3 Versuchen klappt es trotzdem!)."],
      ["❤️ / 🌱", "<strong>❤️ Herzen</strong> adoptieren neue Katzen (30 ❤️) · <strong>🌱 Samen</strong> aus Tages-Missionen pflanzen Blumen & Spielzeug."],
      ["⇆", "Ziehe nach <strong>links (Teich & Enten)</strong> und <strong>rechts (Katzen-Veranda)</strong>!"],
      ["⛶", "<strong>Vollbild:</strong> Tippe <strong>✕</strong> oben rechts oder ein beliebiges Icon unten zum Beenden."],
    ],
  },
};

function defaultGardenState() {
  return {
    hearts: 0, seeds: 3, dayOffset: 0,
    weatherMode: "auto", seasonMode: "auto", bowlFood: 0, dailyGameRewards: {}, plots: {},
    unlockedCats: [], activeCats: [], catStates: {}, friendships: {}, catDiary: {}, messes: [],
  };
}

const state = {
  vocab: [],
  activeTab: "dict",

  dictFilter: "ALL", dictUnit: "ALL", dictPos: "ALL", dictUnitOpen: false, dictPosOpen: false,
  dictQuery: "", searchScope: "ALL", dictVisibleCount: PAGE_SIZE,
  spotlightItem: null,

  deckFilter: "ALL", deckUnit: "ALL", deckPos: "ALL", deckUnitOpen: false, deckPosOpen: false,
  deck: [], cardIdx: 0, revealed: false, blindMode: false, autoPlay: false, slowMode: false,

  gameFilter: "ALL", gameUnit: "ALL", gamePos: "ALL",

  themeMode: "auto",
  lastLightTheme: "forest",
  density: "compact",
  size: "md",
  font: "sans",
  sfx: true,

  hand: "right",
  fsWord: "md",
  fsArt: "lg",
  fsEx: "lg",
  fsHint: "md",
  maxCats: 5,

  shadowRunning: false, shadowRunId: 0,

  podcastRunning: false, podcastPaused: false, podcastRunId: 0,
  podcastFilter: "ALL", podcastUnit: "ALL", podcastUnitOpen: false,
  podcastMode: "both", podcastLen: 0, podcastList: [], podcastIdx: 0,

  progress: {
    stars: {}, again: {}, known: {}, srs: {}, achievements: {},
    daily: { date: "", count: 0, streak: 0, lastDoneDate: "" },
    quests: { date: "", play_game: 0, rescue_words: 0, build_games: 0, claimed: {} },
    history: {},
    auditLog: [],
    searchHistory: [],
    grammar: { mastered: {}, dailyRewards: {} },
    garden: defaultGardenState(),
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
let lastCheckedDay = "";
let searchDebounceTimer = null;

// Echo-Studio State
let mediaRecorder = null, recStream = null, recChunks = [], recMimeType = "";
let recAutoStopTimer = null, lastEchoUrl = null, isRecording = false;
let lastEchoTarget = "word";

// Bulletin Broadcast State
let bulletinTimer = null;
let persistentBulletin = null;
let persistentDismissed = false;

// Elements — Top Bar & Quick Stand Menu
const themeColorMeta = document.getElementById("themeColorMeta");
const totalCountEl = document.getElementById("totalCount");
const topPodcastBtn = document.getElementById("topPodcastBtn");
const standMenuWrap = document.getElementById("standMenuWrap");
const standMenuBtn = document.getElementById("standMenuBtn");
const standQuickMenu = document.getElementById("standQuickMenu");
const qsSpeedBtn = document.getElementById("qsSpeedBtn");
const qsThemeBtn = document.getElementById("qsThemeBtn");
const qsHandBtn = document.getElementById("qsHandBtn");
const qsSkinBtn = document.getElementById("qsSkinBtn");
const qsOpenStatsBtn = document.getElementById("qsOpenStatsBtn");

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

// Bottom Nav & Joined Search Pill
const navSearchPill = document.getElementById("navSearchPill");
const searchPopups = document.getElementById("searchPopups");
const searchScopeBtn = document.getElementById("searchScopeBtn");
const searchScopeRow = document.getElementById("searchScopeRow");
const searchInput = document.getElementById("searchInput");
const clearSearchBtn = document.getElementById("clearSearchBtn");
const searchHistoryDropdown = document.getElementById("searchHistoryDropdown");
const searchHistoryList = document.getElementById("searchHistoryList");
const expandSearchHistBtn = document.getElementById("expandSearchHistBtn");
const clearSearchHistBtn = document.getElementById("clearSearchHistBtn");
const searchTempBanner = document.getElementById("searchTempBanner");
let searchHistoryExpanded = false;
let interactingWithHistory = false;

// Collapsible Filter Docks (Tabs 1, 2, 3)
const dictFilterDock = document.getElementById("dictFilterDock");
const dictFilterToggle = document.getElementById("dictFilterToggle");
const dictFilterLabel = document.getElementById("dictFilterLabel");
const dictFilterClose = document.getElementById("dictFilterClose");
const dictPosRow = document.getElementById("dictPosRow");
const dictUnitRow = document.getElementById("dictUnitRow");

const practiceFilterDock = document.getElementById("practiceFilterDock");
const practiceFilterToggle = document.getElementById("practiceFilterToggle");
const practiceFilterLabel = document.getElementById("practiceFilterLabel");
const practiceFilterClose = document.getElementById("practiceFilterClose");
const practicePosRow = document.getElementById("practicePosRow");
const practiceUnitRow = document.getElementById("practiceUnitRow");

const gameFilterDock = document.getElementById("gameFilterDock");
const gameFilterToggle = document.getElementById("gameFilterToggle");
const gameFilterLabel = document.getElementById("gameFilterLabel");
const gameFilterClose = document.getElementById("gameFilterClose");

// Tab 1 Content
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

// Tab 2 Content
const dailyCountTextEl = document.getElementById("dailyCountText");
const streakBadgeEl = document.getElementById("streakBadge");
const dailyFillEl = document.getElementById("dailyFill");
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
const cardMemoryPillEl = document.getElementById("cardMemoryPill");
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

// Tab 3 & View 5 Elements
const fadingCountBadge = document.getElementById("fadingCountBadge");
const questsProgressTxt = document.getElementById("questsProgressTxt");
const dailyQuestsList = document.getElementById("dailyQuestsList");
const achieveCountTxt = document.getElementById("achieveCountTxt");
const achieveBody = document.getElementById("achieveBody");

const statStreakEl = document.getElementById("statStreak");
const statTodayEl = document.getElementById("statToday");
const statMasteredEl = document.getElementById("statMastered");
const heatmapGridEl = document.getElementById("heatmapGrid");
const heatmapTipEl = document.getElementById("heatmapTip");
const statsBarsEl = document.getElementById("statsBars");
const openAuditBtn = document.getElementById("openAuditBtn");
const auditModal = document.getElementById("auditModal");
const closeAuditBtn = document.getElementById("closeAuditBtn");
const auditBody = document.getElementById("auditBody");

const maxCatsRange = document.getElementById("maxCatsRange");
const maxCatsVal = document.getElementById("maxCatsVal");

const infoModal = document.getElementById("infoModal");
const infoModalTitle = document.getElementById("infoModalTitle");
const infoModalBody = document.getElementById("infoModalBody");
const closeInfoModalBtn = document.getElementById("closeInfoModalBtn");
const confettiLayerEl = document.getElementById("confettiLayer");

/* =========================================================
   0. iOS DOUBLE-TAP GUARD + SAFARI FULL-SCREEN SCROLL (TABS 1/2/3/5)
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

function isStandalonePwa() {
  return window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone === true;
}

function updateSafariDocScroll() {
  const enable = !isStandalonePwa() && state.activeTab !== "garden";
  document.body.classList.toggle("safari-doc-scroll", enable);
}

function scrollActiveToTop() {
  window.scrollTo({ top: 0, behavior: "auto" });
  const activeView = document.getElementById(`view-${state.activeTab}`);
  if (activeView) {
    const scroller = activeView.querySelector(".tab-scroll") || activeView;
    scroller.scrollTop = 0;
  }
}

/* =========================================================
   1. 📢 SCROLLING HEADER BULLETIN MARQUEE ENGINE
   ========================================================= */
function renderBulletin(text, level = "info", loop = false) {
  if (!text) { bulletinBar.classList.add("hidden"); return; }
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
      bulletinTimer = null;
      if (persistentBulletin && !persistentDismissed) {
        renderBulletin(persistentBulletin.text, persistentBulletin.level, true);
      } else bulletinBar.classList.add("hidden");
    }, Math.round(dur * 1000));
  }
}

function showToast(msg, level = "info") { renderBulletin(`📢 ${msg}`, level, false); }

function setPersistentBulletin(text, level = "alert") {
  if (!text) {
    persistentBulletin = null; persistentDismissed = false;
    if (!bulletinTimer) bulletinBar.classList.add("hidden");
    return;
  }
  const changed = !persistentBulletin || persistentBulletin.text !== text;
  persistentBulletin = { text, level };
  if (changed) persistentDismissed = false;
  if (!persistentDismissed && !bulletinTimer) renderBulletin(text, level, true);
}

bulletinBar.addEventListener("click", () => {
  clearTimeout(bulletinTimer); bulletinTimer = null; persistentDismissed = true;
  bulletinBar.classList.add("hidden");
});

/* =========================================================
   2. RACE-SAFE iOS PWA AUDIO UNLOCK + TACTILE MICRO-SFX
   ========================================================= */
let sfxCtx = null;

function setAudioSessionType(type) {
  try {
    if (navigator.audioSession && "type" in navigator.audioSession) {
      navigator.audioSession.type = type;
    }
  } catch (_) {}
}

function ensureSfxContext() {
  if (!sfxCtx) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (Ctx) sfxCtx = new Ctx();
  }
  return sfxCtx;
}

function primeSilentMedia(el) {
  if (!el || !el.paused) return;
  const seqBefore = el === audioPlayer ? audioPlaySeq : podcastPlaySeq;
  try {
    const prevSrc = el.getAttribute("src");
    if (prevSrc && prevSrc !== SILENT_WAV) return;
    el.muted = true; el.src = SILENT_WAV;
    const p = el.play();
    if (p && p.then) {
      p.then(() => {
        el.muted = false;
        const seqNow = el === audioPlayer ? audioPlaySeq : podcastPlaySeq;
        if (seqNow === seqBefore && el.getAttribute("src") === SILENT_WAV) {
          el.pause();
          el.removeAttribute("src");
          el.load();
        }
      }).catch(() => { el.muted = false; });
    } else el.muted = false;
  } catch (_) { el.muted = false; }
}

function unlockAudioSession(fromGesture = false) {
  try {
    const ctx = ensureSfxContext();
    if (ctx && ctx.state !== "running") ctx.resume().catch(() => {});
    if (fromGesture && !audioSessionPrimed) {
      audioSessionPrimed = true;
      setAudioSessionType("playback");
      primeSilentMedia(audioPlayer);
      primeSilentMedia(podcastPlayer);
    }
  } catch (_) {}
}

document.addEventListener("touchstart", () => unlockAudioSession(true), { capture: true, passive: true });
document.addEventListener("pointerdown", () => unlockAudioSession(true), { capture: true, passive: true });

function checkMidnightRollover() {
  const today = dateKeyOffset(0);
  if (!lastCheckedDay) { lastCheckedDay = today; return; }
  if (today === lastCheckedDay) return;
  lastCheckedDay = today;

  if (state.progress.daily.date !== today) {
    state.progress.daily.date = today;
    state.progress.daily.count = 0;
    if (state.progress.daily.lastDoneDate && state.progress.daily.lastDoneDate !== dateKeyOffset(1) && state.progress.daily.lastDoneDate !== today) {
      state.progress.daily.streak = 0;
    }
  }
  ensureTodayQuests();
  saveProgress();
  updateDailyUI();
  updateDueBadge();
  renderDailyQuests();
  if (state.activeTab === "stats") renderStats();
  if (window.syncDailyGardenLifecycle) window.syncDailyGardenLifecycle();
  else if (window.refreshGardenHud) window.refreshGardenHud();
}

document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible") {
    audioSessionPrimed = false;
    if (sfxCtx && sfxCtx.state !== "running") sfxCtx.resume().catch(() => {});
    checkMidnightRollover();
  }
});
window.addEventListener("pageshow", () => {
  audioSessionPrimed = false;
  if (sfxCtx && sfxCtx.state !== "running") sfxCtx.resume().catch(() => {});
  checkMidnightRollover();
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
        const osc = ctx.createOscillator(), gain = ctx.createGain();
        osc.type = wave; osc.frequency.setValueAtTime(f1, start);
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
      else if (type === "quack") { tone(410, 340, t, 0.06, "sawtooth", 0.03); tone(390, 320, t + 0.08, 0.07, "sawtooth", 0.03); }
      else if (type === "sweep") { tone(420, 240, t, 0.07, "triangle", 0.05); tone(500, 760, t + 0.07, 0.09, "sine", 0.05); }
      else if (type === "star") { tone(880, 1318, t, 0.12, "sine", 0.075); tone(1318, 1760, t + 0.1, 0.18, "sine", 0.065); }
      else if (type === "fanfare") {
        tone(523.25, null, t, 0.12, "triangle", 0.075); tone(659.25, null, t + 0.09, 0.12, "triangle", 0.075);
        tone(783.99, null, t + 0.18, 0.14, "triangle", 0.075); tone(1046.5, null, t + 0.27, 0.28, "sine", 0.085);
      }
    };

    if (ctx.state !== "running") ctx.resume().then(trigger).catch(() => {});
    else trigger();
  } catch (_) {}
}

/* =========================================================
   3. TIME, STORAGE, FORGETTING CURVE & 2-RESOURCE QUESTS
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

function ensureTodayQuests() {
  const today = dateKeyOffset(0);
  if (!state.progress.quests || state.progress.quests.date !== today) {
    state.progress.quests = { date: today, play_game: 0, rescue_words: 0, build_games: 0, claimed: {} };
  }
  if (typeof state.progress.quests.build_games !== "number") {
    state.progress.quests.build_games = state.progress.quests.spell_words || 0;
  }
  return state.progress.quests;
}

function sanitizeArtikelPos(val) {
  return ["ALL", "der", "die", "das"].includes(val) ? val : "ALL";
}

function loadProgress() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const p = JSON.parse(raw);
      state.progress.stars = p.stars || {};
      state.progress.again = p.again || {};
      state.progress.known = p.known || {};
      state.progress.srs = p.srs || {};
      state.progress.achievements = p.achievements || {};
      if (p.daily) state.progress.daily = { ...state.progress.daily, ...p.daily };
      if (p.quests) state.progress.quests = { ...state.progress.quests, ...p.quests, claimed: p.quests.claimed || {} };
      if (p.history) state.progress.history = p.history;
      if (Array.isArray(p.auditLog)) state.progress.auditLog = p.auditLog.slice(0, 150);
      if (Array.isArray(p.searchHistory)) state.progress.searchHistory = p.searchHistory.slice(0, 30);
      if (p.grammar) state.progress.grammar = { mastered: p.grammar.mastered || {}, dailyRewards: p.grammar.dailyRewards || {} };

      if (p.garden) {
        const def = defaultGardenState();
        state.progress.garden = {
          ...def,
          hearts: typeof p.garden.hearts === "number" ? p.garden.hearts : 0,
          seeds: typeof p.garden.seeds === "number" ? p.garden.seeds : 3,
          dayOffset: p.garden.dayOffset || 0,
          weatherMode: p.garden.weatherMode || "auto",
          seasonMode: p.garden.seasonMode || "auto",
          bowlFood: p.garden.bowlFood || 0,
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

      if (["ALL", "WORD", "EX", "ZH"].includes(p.searchScope)) state.searchScope = p.searchScope;

      if (p.dictFilter) state.dictFilter = p.dictFilter;
      if (p.dictUnit) state.dictUnit = p.dictUnit;
      if (p.dictPos) state.dictPos = sanitizeArtikelPos(p.dictPos);

      if (p.deckFilter) state.deckFilter = p.deckFilter;
      if (p.deckUnit) state.deckUnit = p.deckUnit;
      if (p.deckPos) state.deckPos = sanitizeArtikelPos(p.deckPos);

      if (p.gameFilter) state.gameFilter = p.gameFilter;
      if (p.gameUnit) state.gameUnit = p.gameUnit;
      if (p.gamePos) state.gamePos = sanitizeArtikelPos(p.gamePos);

      if (["ALL", "A1", "A2", "B1", "STAR", "AGAIN"].includes(p.podcastFilter)) state.podcastFilter = p.podcastFilter;
      if (p.podcastUnit) state.podcastUnit = p.podcastUnit;
      if (!["A1", "A2", "B1"].includes(state.podcastFilter)) state.podcastUnit = "ALL";
      if (p.podcastMode === "word" || p.podcastMode === "both") state.podcastMode = p.podcastMode;
      if (p.podcastLen === 0 || p.podcastLen === 15 || p.podcastLen === 30) state.podcastLen = p.podcastLen;

      if (state.dictFilter !== "ALL") state.dictPos = "ALL";
      if (state.deckFilter !== "ALL") state.deckPos = "ALL";
      if (state.gameFilter !== "ALL") state.gamePos = "ALL";

      if (p.themeMode) state.themeMode = p.themeMode;
      else if (p.theme) state.themeMode = p.theme;
      else if (p.darkMode) state.themeMode = "night";
      if (p.lastLightTheme && LIGHT_SKINS.includes(p.lastLightTheme)) state.lastLightTheme = p.lastLightTheme;
      if (p.density) state.density = p.density;
      if (p.size) state.size = p.size;
      if (p.font) state.font = p.font;
      if (typeof p.sfx === "boolean") state.sfx = p.sfx;
      if (typeof p.autoPlay === "boolean") state.autoPlay = p.autoPlay;
      if (typeof p.slowMode === "boolean") state.slowMode = p.slowMode;

      if (p.hand === "left" || p.hand === "right") state.hand = p.hand;
      if (p.fsWord) state.fsWord = p.fsWord;
      if (p.fsArt) state.fsArt = p.fsArt;
      if (p.fsEx) state.fsEx = p.fsEx;
      if (p.fsHint) state.fsHint = p.fsHint;
      if (typeof p.maxCats === "number") state.maxCats = Math.max(1, Math.min(10, p.maxCats));
    }
  } catch (_) {}

  const today = dateKeyOffset(0);
  lastCheckedDay = today;
  if (state.progress.daily.date !== today) {
    state.progress.daily.date = today;
    state.progress.daily.count = 0;
    if (state.progress.daily.lastDoneDate && state.progress.daily.lastDoneDate !== dateKeyOffset(1) && state.progress.daily.lastDoneDate !== today) {
      state.progress.daily.streak = 0;
    }
  }
  ensureTodayQuests();
}

function saveProgress() {
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        ...state.progress,
        searchScope: state.searchScope,
        dictFilter: state.dictFilter,
        dictUnit: state.dictUnit,
        dictPos: state.dictPos,
        deckFilter: state.deckFilter,
        deckUnit: state.deckUnit,
        deckPos: state.deckPos,
        gameFilter: state.gameFilter,
        gameUnit: state.gameUnit,
        gamePos: state.gamePos,
        podcastFilter: state.podcastFilter,
        podcastUnit: state.podcastUnit,
        podcastMode: state.podcastMode,
        podcastLen: state.podcastLen,
        themeMode: state.themeMode,
        lastLightTheme: state.lastLightTheme,
        density: state.density,
        size: state.size,
        font: state.font,
        sfx: state.sfx,
        autoPlay: state.autoPlay,
        slowMode: state.slowMode,
        hand: state.hand,
        fsWord: state.fsWord,
        fsArt: state.fsArt,
        fsEx: state.fsEx,
        fsHint: state.fsHint,
        maxCats: state.maxCats,
      })
    );
  } catch (_) {}
}

function applyAppearance() {
  const eff = getEffectiveTheme();
  const doc = document.documentElement;
  doc.setAttribute("data-theme", eff);
  doc.setAttribute("data-density", state.density);
  doc.setAttribute("data-size", state.size);
  doc.setAttribute("data-font", state.font);
  doc.setAttribute("data-hand", state.hand);
  doc.setAttribute("data-fsw", state.fsWord);
  doc.setAttribute("data-fsa", state.fsArt);
  doc.setAttribute("data-fse", state.fsEx);
  doc.setAttribute("data-fsh", state.fsHint);
  themeColorMeta.setAttribute("content", THEME_META_COLORS[eff] || "#1a5840");

  if (qsSpeedBtn) {
    qsSpeedBtn.textContent = state.slowMode ? "🐢" : "🐇";
    qsSpeedBtn.classList.toggle("slow", state.slowMode);
  }
  if (qsThemeBtn) {
    qsThemeBtn.textContent = state.themeMode === "auto" ? "🌗" : state.themeMode === "night" ? "🌙" : "☀️";
  }
  if (qsHandBtn) {
    qsHandBtn.textContent = state.hand === "left" ? "👈" : "👉";
  }
  if (qsSkinBtn) {
    const activeSkin = LIGHT_SKINS.includes(state.themeMode) ? state.themeMode : (state.lastLightTheme || "forest");
    qsSkinBtn.textContent = SKIN_ICONS[activeSkin] || "🌿";
  }

  document.querySelectorAll("#themeSeg .theme-swatch").forEach((b) => b.classList.toggle("active", b.dataset.theme === state.themeMode));
  document.querySelectorAll("#densitySeg .seg-btn").forEach((b) => b.classList.toggle("active", b.dataset.density === state.density));
  document.querySelectorAll("#sizeSeg .seg-btn").forEach((b) => b.classList.toggle("active", b.dataset.size === state.size));
  document.querySelectorAll("#fontSeg .seg-btn").forEach((b) => b.classList.toggle("active", b.dataset.font === state.font));
  document.querySelectorAll("#sfxSeg .seg-btn").forEach((b) => b.classList.toggle("active", (b.dataset.sfx === "on") === state.sfx));

  document.querySelectorAll("#handSeg .seg-btn").forEach((b) => b.classList.toggle("active", b.dataset.hand === state.hand));
  document.querySelectorAll("#fsWordSeg .seg-btn").forEach((b) => b.classList.toggle("active", b.dataset.fsw === state.fsWord));
  document.querySelectorAll("#fsArtSeg .seg-btn").forEach((b) => b.classList.toggle("active", b.dataset.fsa === state.fsArt));
  document.querySelectorAll("#fsExSeg .seg-btn").forEach((b) => b.classList.toggle("active", b.dataset.fse === state.fsEx));
  document.querySelectorAll("#fsHintSeg .seg-btn").forEach((b) => b.classList.toggle("active", b.dataset.fsh === state.fsHint));
  if (maxCatsRange) maxCatsRange.value = String(state.maxCats);
  if (maxCatsVal) maxCatsVal.textContent = String(state.maxCats);
}

setInterval(() => {
  if (state.themeMode === "auto") applyAppearance();
}, 60000);

function getSrsStage(id) {
  const rec = state.progress.srs[id];
  if (rec && typeof rec.stage === "number") return Math.min(5, rec.stage);
  return state.progress.known[id] ? 1 : 0;
}

function getMemoryRetention(id) {
  const rec = state.progress.srs[id];
  const stage = getSrsStage(id);
  if (stage === 0 && !state.progress.known[id]) return null;
  const lastTs = rec && rec.lastTs ? rec.lastTs : (nowMs() - 86400000);
  const daysElapsed = Math.max(0, (nowMs() - lastTs) / 86400000);
  const interval = Math.max(1, SRS_DAYS[stage] || 1);
  return Math.max(5, Math.min(100, Math.round(100 * Math.exp(-0.55 * (daysElapsed / interval)))));
}

function isWordDue(id) {
  const rec = state.progress.srs[id];
  if (rec && rec.due && diffDays(dateKeyOffset(0), rec.due) >= 0) return true;
  const ret = getMemoryRetention(id);
  return ret !== null && ret < 55;
}

function updateSrs(id, isKnown) {
  const cur = getSrsStage(id);
  const nextStage = isKnown ? Math.min(5, cur + 1) : 0;
  state.progress.srs[id] = { stage: nextStage, due: addDaysToDate(SRS_DAYS[nextStage]), lastTs: nowMs() };
  updateDueBadge();
}

function updateDueBadge() {
  const dueN = state.vocab.filter((v) => isWordDue(v.id) || state.progress.again[v.id]).length;
  if (dueCountBadge) dueCountBadge.textContent = dueN > 0 ? `${dueN} fällig · Smart SRS (15)` : "Smart SRS · 15 Wörter";
  if (fadingCountBadge) fadingCountBadge.textContent = dueN > 0 ? `${dueN} verblassen laut Vergessenskurve · max. +1 ❤️` : "Vergessenskurve · Alle frisch! Weiter üben (+1 ❤️)";
}

function recordAudit(word, act) {
  if (!word) return;
  if (!Array.isArray(state.progress.auditLog)) state.progress.auditLog = [];
  state.progress.auditLog.unshift({ w: word, act, ts: nowMs() });
  if (state.progress.auditLog.length > 150) state.progress.auditLog.length = 150;
}

function addGardenReward(seeds = 0, hearts = 0) {
  const g = state.progress.garden;
  g.seeds += seeds;
  g.hearts += hearts;
  saveProgress();
  if (window.refreshGardenHud) window.refreshGardenHud();
}

function recordQuestProgress(key, amount = 1) {
  const q = ensureTodayQuests();
  q[key] = (q[key] || 0) + amount;
  for (const def of DAILY_QUEST_DEFS) {
    if (!q.claimed[def.id] && (q[def.id] || 0) >= def.target) {
      q.claimed[def.id] = true;
      addGardenReward(def.rSeeds, def.rHearts);
      playSfx("fanfare");
      launchConfetti();
      showToast(`🎯 Mission erfüllt: ${def.label} (${def.rewardTxt})`);
    }
  }
  saveProgress();
  renderDailyQuests();
}

function renderDailyQuests() {
  if (!dailyQuestsList) return;
  const q = ensureTodayQuests();
  let doneCount = 0;
  dailyQuestsList.innerHTML = DAILY_QUEST_DEFS.map((def) => {
    const val = Math.min(def.target, q[def.id] || 0);
    const done = val >= def.target;
    if (done) doneCount++;
    return `
      <div class="quest-row ${done ? "done" : ""}">
        <span>${done ? "✅" : "⬜"} ${def.label}</span>
        <span class="quest-prog">${val}/${def.target} · ${def.rewardTxt}</span>
      </div>
    `;
  }).join("");
  if (questsProgressTxt) questsProgressTxt.textContent = `${doneCount}/${DAILY_QUEST_DEFS.length}`;
}

function renderAchievements() {
  if (!achieveBody) return;
  const unlocked = state.progress.achievements || {};
  let unlockedCnt = 0;
  achieveBody.innerHTML = `<div class="achieve-list">${ACHIEVEMENTS.map((a) => {
    const done = Boolean(unlocked[a.id]);
    if (done) unlockedCnt++;
    return `<div class="achieve-item ${done ? "unlocked" : ""}"><span class="ach-ico">${done ? a.ico : "🔒"}</span><div class="ach-body"><strong>${a.title}</strong><span>${a.desc}</span><span class="ach-reward">${done ? "✅ Freigeschaltet · " : "🎁 "}${a.reward}</span></div></div>`;
  }).join("")}</div>`;
  if (achieveCountTxt) achieveCountTxt.textContent = `${unlockedCnt}/${ACHIEVEMENTS.length}`;
}

function unlockAchievement(id) {
  if (state.progress.achievements[id]) return false;
  const ach = ACHIEVEMENTS.find((a) => a.id === id);
  if (!ach) return false;
  state.progress.achievements[id] = true;
  if (id === "first_10") state.progress.garden.hearts += 2;
  if (id === "master_150") state.progress.garden.hearts += 10;
  if (id === "spell_champ") state.progress.garden.hearts += 5;
  if (id === "star_catcher") state.progress.garden.hearts += 5;
  saveProgress();
  playSfx("fanfare"); launchConfetti();
  showToast(`🏆 Abzeichen: ${ach.title}! (${ach.reward})`);
  renderAchievements();
  if (window.refreshGardenHud) window.refreshGardenHud();
  return true;
}

function checkAutoAchievements() {
  const knownCount = Object.keys(state.progress.known).length;
  if (knownCount >= 10) unlockAchievement("first_10");
  if (knownCount >= 50) unlockAchievement("master_50");
  if (knownCount >= 150) unlockAchievement("master_150");
  if (state.progress.daily.streak >= 3) unlockAchievement("streak_3");
  const plotCount = Object.keys((state.progress.garden && state.progress.garden.plots) || {}).length;
  if (plotCount >= 8) unlockAchievement("garden_lover");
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
  g.hearts += 1;
  saveProgress();
  if (window.refreshGardenHud) window.refreshGardenHud();
  return true;
}

function recordDailyPractice(wordLabel = "", actionEmoji = "✅") {
  const today = dateKeyOffset(0);
  const d = state.progress.daily;
  if (d.date !== today) { d.date = today; d.count = 0; }
  d.count += 1;
  state.progress.history[today] = (state.progress.history[today] || 0) + 1;
  if (wordLabel) recordAudit(wordLabel, actionEmoji);
  recordQuestProgress("rescue_words", 1);

  if (d.count === DAILY_GOAL && d.lastDoneDate !== today) {
    d.streak = d.lastDoneDate === dateKeyOffset(1) ? d.streak + 1 : 1;
    d.lastDoneDate = today;
    playSfx("fanfare"); haptic([20, 45, 25]); launchConfetti();
    showToast(`🎉 Tagesziel geschafft! (${DAILY_GOAL}/${DAILY_GOAL}) · 🔥 ${d.streak} Tage Serie!`);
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

function escapeRegExp(str) {
  return (str || "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function foldSimple(str) {
  return (str || "").toLowerCase().replace(/ä/g, "a").replace(/ö/g, "o").replace(/ü/g, "u").replace(/ß/g, "ss");
}

function foldExpanded(str) {
  return (str || "").toLowerCase().replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").replace(/ß/g, "ss");
}

/* =========================================================
   4. FILTERS, EINHEIT, ARTIKEL & SMART GERMAN WORD PARSER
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

const POS_OPTIONS = [
  { key: "ALL", label: "Alle" },
  { key: "der", label: "der" },
  { key: "die", label: "die" },
  { key: "das", label: "das" },
];

function renderPosStrip(containerEl, selectedPos, onPick) {
  containerEl.innerHTML = "";
  for (const opt of POS_OPTIONS) {
    const btn = document.createElement("button");
    btn.className = `unit-chip ${selectedPos === opt.key ? "active" : ""}`;
    btn.textContent = opt.label;
    btn.addEventListener("click", () => { playSfx("tap"); onPick(opt.key); });
    containerEl.appendChild(btn);
  }
  containerEl.classList.remove("hidden");
}

function matchesPos(item, pos) {
  if (!pos || pos === "ALL") return true;
  return item.g === pos;
}

function formatFilterSummary(filter, unit, pos) {
  if (filter === "STAR") return { text: "⭐", active: true };
  if (filter === "AGAIN") return { text: "🔁", active: true };
  if (["A1", "A2", "B1"].includes(filter)) {
    return { text: unit && unit !== "ALL" ? `${filter}·${formatUnitLabel(unit)}` : filter, active: true };
  }
  if (pos && pos !== "ALL") return { text: pos, active: true };
  return { text: "Alle", active: false };
}

function updateAllFilterLabels() {
  const apply = (toggleBtn, lblEl, f, u, p) => {
    if (!toggleBtn || !lblEl) return;
    const info = formatFilterSummary(f, u, p);
    lblEl.textContent = info.text;
    toggleBtn.classList.toggle("filtered", info.active);
  };
  apply(dictFilterToggle, dictFilterLabel, state.dictFilter, state.dictUnit, state.dictPos);
  apply(practiceFilterToggle, practiceFilterLabel, state.deckFilter, state.deckUnit, state.deckPos);
  apply(gameFilterToggle, gameFilterLabel, state.gameFilter, state.gameUnit, state.gamePos);
}

function collapseAllFilterDocks() {
  if (dictFilterDock) dictFilterDock.classList.add("collapsed");
  if (practiceFilterDock) practiceFilterDock.classList.add("collapsed");
  if (gameFilterDock) gameFilterDock.classList.add("collapsed");
}

function parseGermanWord(item) {
  const raw = (item.w || "").trim();
  const match = raw.match(/^(der\/die|die\/der|der|die|das)\s+(.+)$/i);
  if (match && (item.g !== "other" || match[1].includes("/"))) {
    const art = match[1].toLowerCase();
    const rest = match[2];
    const commaIdx = rest.indexOf(",");
    if (commaIdx !== -1) return { art, head: rest.slice(0, commaIdx).trim(), plural: rest.slice(commaIdx + 1).trim() };
    return { art, head: rest.trim(), plural: "" };
  }
  return { art: "", head: raw, plural: "" };
}

function getCoreHeadword(item) {
  const { head } = parseGermanWord(item);
  const beforeSlash = (head.split(/\s*\/\s*/)[0] || head).trim();
  const beforeComma = (beforeSlash.split(/[,(]/)[0] || beforeSlash).trim();
  return beforeComma.replace(/-$/, "").trim();
}

function umlautStem(word) {
  return word.replace(/(au|a|o|u)(?=[^aouäöü]*$)/i, (m) => {
    const map = { au: "äu", Au: "Äu", a: "ä", A: "Ä", o: "ö", O: "Ö", u: "ü", U: "Ü" };
    return map[m] || m;
  });
}

function addVerbStems(verb, tokens) {
  if (!verb || verb.length < 5) return;
  tokens.add(verb);
  if (verb.endsWith("en") && verb.length >= 5) {
    const stem = verb.slice(0, -2);
    if (stem.length >= 3) tokens.add(stem);
    if (STRONG_A_UMLAUT_RE.test(verb)) tokens.add(umlautStem(stem));
  }
}

function extractWordVariants(item) {
  const raw = (item.w || "").replace(/^(der\/die|die\/der|der|die|das)\s+/i, "");
  const parts = raw.split(/[,/;()]+/);
  const tokens = new Set();
  const baseHead = (getCoreHeadword(item).split(/\s+/)[0] || "").trim();

  for (let p of parts) {
    p = p.replace(/\b(der|die|das|ist|hat|sich|ein|eine)\b/gi, "").trim();
    if (!p) continue;

    const umlautPl = p.match(/^[¨"-]+([a-zäöüß]*)$/i);
    if (umlautPl && baseHead.length >= 3) {
      const suf = umlautPl[1] || "";
      if (p.includes("¨")) tokens.add(umlautStem(baseHead) + suf);
      if (suf) tokens.add(baseHead + suf);
      continue;
    }

    for (const tok of p.split(/\s+/)) {
      const clean = tok.replace(/[^A-Za-zÄÖÜäöüß-]/g, "");
      if (clean.length >= 3) {
        tokens.add(clean);
        if (item.g === "other") {
          addVerbStems(clean, tokens);
          const sepMatch = SEP_PREFIX_RE.exec(clean);
          if (sepMatch && sepMatch[2].endsWith("en")) {
            addVerbStems(sepMatch[2], tokens);
          }
        }
      }
    }
  }
  return Array.from(tokens).sort((a, b) => b.length - a.length);
}

function highlightInExample(item) {
  const ex = item.ex || "";
  if (!ex) return "";
  const variants = extractWordVariants(item);
  if (!variants.length) return escapeHtml(ex);

  const escapedAlts = variants.map((v) => escapeRegExp(v));
  const re = new RegExp(`(^|[^A-Za-zÄÖÜäöüß])((?:${escapedAlts.join("|")})[a-zäöüß]{0,3})(?=$|[^A-Za-zÄÖÜäöüß])`, "gi");

  let result = "";
  let lastIdx = 0;
  let match;
  while ((match = re.exec(ex)) !== null) {
    const start = match.index + match[1].length;
    const end = start + match[2].length;
    result += escapeHtml(ex.slice(lastIdx, start));
    result += `<span class="ex-hl ${item.g}">${escapeHtml(match[2])}</span>`;
    lastIdx = end;
    if (match[0].length === 0) re.lastIndex++;
  }
  result += escapeHtml(ex.slice(lastIdx));
  return result || escapeHtml(ex);
}

function getWordAnatomy(item) {
  const w = (getCoreHeadword(item).split(/\s+/)[0] || "");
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
    if (low.endsWith("ma") && w.length > 4) return "💡 -ma → meist das";
    if (low.endsWith("o") && w.length > 3) return "💡 -o → oft das";
    if (low.endsWith("en") && w.length > 5) return "💡 Verb-Nomen → das";
  } else if (item.g === "der") {
    if (low.endsWith("ismus")) return "💡 -ismus → der";
    if (low.endsWith("ling")) return "💡 -ling → meist der";
    if (low.endsWith("ig") || low.endsWith("ich")) return "💡 -ig/-ich → meist der";
    if (low.endsWith("ant") || low.endsWith("ent")) return "💡 -ant/-ent → meist der";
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

/* =========================================================
   5. LEAK-FREE AUDIO ENGINE & iOS-SAFE ECHO-STUDIO
   ========================================================= */
function preloadAudio(relPath) {
  if (!relPath || preloadCache.has(relPath)) return;
  try {
    preloadCache.set(relPath, true);
    if (preloadCache.size > 24) preloadCache.delete(preloadCache.keys().next().value);
    fetch(`./${relPath}`, { cache: "force-cache" }).catch(() => {});
  } catch (_) {}
}

function clearPlayingBtn() {
  if (activeAudioBtn) { activeAudioBtn.classList.remove("playing"); activeAudioBtn = null; }
}

function abortElementPlay(playerEl) {
  if (playerEl && typeof playerEl._abortPlay === "function") {
    const fn = playerEl._abortPlay;
    playerEl._abortPlay = null;
    fn();
  }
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
  abortElementPlay(audioPlayer);
  audioPlayer.pause();
  clearPlayingBtn();
  if ("speechSynthesis" in window) window.speechSynthesis.cancel();
}

function playOnElement(playerEl, url, isEcho = false, btnEl = null) {
  abortElementPlay(playerEl);
  return new Promise((resolve) => {
    const seq = playerEl === audioPlayer ? ++audioPlaySeq : ++podcastPlaySeq;
    const isStale = () => seq !== (playerEl === audioPlayer ? audioPlaySeq : podcastPlaySeq);
    let settled = false;

    if (playerEl === audioPlayer) clearPlayingBtn();
    playerEl.pause();
    playerEl.muted = false;
    if (btnEl) { activeAudioBtn = btnEl; btnEl.classList.add("playing"); }

    const finish = (status) => {
      if (settled) return;
      settled = true;
      playerEl.removeEventListener("ended", onEnd);
      playerEl.removeEventListener("error", onErr);
      if (playerEl._abortPlay === abortFn) playerEl._abortPlay = null;
      if (playerEl === audioPlayer && activeAudioBtn === btnEl) clearPlayingBtn();
      resolve(status);
    };
    const onEnd = () => finish(isStale() ? "aborted" : "ok");
    const onErr = () => finish(isStale() ? "aborted" : "error");
    const abortFn = () => finish("aborted");

    playerEl._abortPlay = abortFn;
    playerEl.addEventListener("ended", onEnd);
    playerEl.addEventListener("error", onErr);
    playerEl.dataset.isEcho = isEcho ? "1" : "";
    playerEl.src = url;
    playerEl.currentTime = 0;
    playerEl.playbackRate = isEcho ? 1.0 : (state.slowMode ? 0.8 : 1.0);
    const p = playerEl.play();
    if (p && p.catch) {
      p.catch((err) => {
        if (err && err.name === "AbortError") finish("aborted");
        else if (err && err.name === "NotAllowedError") finish("blocked");
        else finish("error");
      });
    }
  });
}

async function playAudioFile(relPath, fallbackText, btnEl = null) {
  pausePodcastIfRunning();
  unlockAudioSession(false);
  if (!relPath) { await new Promise((r) => fallbackSpeak(fallbackText, r)); return; }
  const status = await playOnElement(audioPlayer, `./${relPath}`, false, btnEl);
  if (status === "error") await new Promise((r) => fallbackSpeak(fallbackText, r));
}

function fallbackSpeak(text, done) {
  if (!("speechSynthesis" in window) || !text) { done(); return; }
  let finished = false;
  const finish = () => {
    if (finished) return;
    finished = true;
    clearTimeout(timer);
    done();
  };
  const timer = setTimeout(finish, Math.max(2500, Math.min(9000, text.length * 140)));
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = "de-DE"; u.rate = state.slowMode ? 0.8 : 0.95;
  u.onend = finish; u.onerror = finish;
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
  if (mediaRecorder) {
    mediaRecorder.onstop = null;
    mediaRecorder.ondataavailable = null;
    if (isRecording) { try { mediaRecorder.stop(); } catch (_) {} }
    mediaRecorder = null;
  }
  if (recStream) { recStream.getTracks().forEach((t) => t.stop()); recStream = null; }
  setAudioSessionType("playback");
  if (lastEchoUrl) { URL.revokeObjectURL(lastEchoUrl); lastEchoUrl = null; }
  isRecording = false;
  lastEchoTarget = "word";
  cardRecordBtn.classList.remove("recording"); cardRecordBtn.textContent = "🎤";
  echoPlaySelfBtn.classList.add("hidden"); echoReplayBtn.classList.add("hidden"); echoStatusEl.classList.add("hidden");
}

async function playSelfVoice() {
  if (!lastEchoUrl) return;
  pausePodcastIfRunning();
  setAudioSessionType("playback");
  unlockAudioSession(false);
  echoStatusEl.classList.remove("hidden"); echoStatusEl.textContent = "🗣️ Deine Stimme…";
  const status = await playOnElement(audioPlayer, lastEchoUrl, true, echoPlaySelfBtn);
  const label = lastEchoTarget === "ex" ? "Katja (Satz)" : "Katja (Wort)";
  if (status === "ok") echoStatusEl.textContent = `✨ Tippe 🔁 für ${label} → Du!`;
  else if (status === "blocked") echoStatusEl.textContent = "✅ Fertig! Tippe 🗣️ zum Anhören";
  else if (status === "error") echoStatusEl.textContent = "⚠️ Aufnahme zu leise — probier nochmal!";
}

async function playEchoComparison() {
  if (!lastEchoUrl || !state.deck.length) return;
  pausePodcastIfRunning();
  setAudioSessionType("playback");
  unlockAudioSession(false);
  const item = state.deck[state.cardIdx];
  const useSentence = lastEchoTarget === "ex" && Boolean(item.ex);
  echoStatusEl.classList.remove("hidden");
  echoStatusEl.textContent = useSentence ? "🎧 1. Katja (Satz)…" : "🎧 1. Katja (Wort)…";

  if (useSentence) await playAudioFile(item.aex, item.ex, cardPlayExBtn);
  else await playAudioFile(item.aw, item.w, cardPlayWordBtn);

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
    setAudioSessionType("play-and-record");
    recStream = await navigator.mediaDevices.getUserMedia({ audio: true });
    if (state.activeTab !== "practice") {
      recStream.getTracks().forEach((t) => t.stop());
      recStream = null;
      setAudioSessionType("playback");
      return;
    }
    recChunks = []; recMimeType = pickRecorderMime();
    const recorder = recMimeType ? new MediaRecorder(recStream, { mimeType: recMimeType }) : new MediaRecorder(recStream);
    mediaRecorder = recorder;
    recorder.ondataavailable = (ev) => { if (ev.data && ev.data.size > 0) recChunks.push(ev.data); };

    recorder.onstop = () => {
      isRecording = false; clearTimeout(recAutoStopTimer);
      const finalMime = recorder.mimeType || recMimeType || "audio/mp4";
      if (recStream) { recStream.getTracks().forEach((t) => t.stop()); recStream = null; }
      setAudioSessionType("playback");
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
      } else echoStatusEl.textContent = "⚠️ Zu kurz gesprochen!";
    };

    isRecording = true; recorder.start(200); haptic(15);
    cardRecordBtn.classList.add("recording"); cardRecordBtn.textContent = "⏹️";
    echoStatusEl.classList.remove("hidden");
    echoStatusEl.textContent = lastEchoTarget === "ex" ? "🎙️ Satz sprechen! (⏹️ Stopp)" : "🎙️ Wort sprechen! (⏹️ Stopp)";
    recAutoStopTimer = setTimeout(() => { if (isRecording && mediaRecorder) mediaRecorder.stop(); }, 6000);
  } catch (_) {
    setAudioSessionType("playback");
    showToast("🎤 Bitte erlaube kurz den Mikrofon-Zugriff!");
  }
}

/* =========================================================
   6. GLOBAL 📻 PODCAST (SAVED FILTERS, AUTO-SCROLL)
   ========================================================= */
function pausePodcastIfRunning() {
  if (state.podcastRunning && !state.podcastPaused) {
    state.podcastPaused = true;
    podcastPlaySeq++;
    abortElementPlay(podcastPlayer);
    podcastPlayer.pause();
    podPlayPauseBtn.textContent = "▶";
  }
}

function stopPodcast() {
  state.podcastRunning = false; state.podcastPaused = false; state.podcastRunId++;
  podcastPlaySeq++;
  abortElementPlay(podcastPlayer);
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

function syncPodcastActiveRow() {
  if (podcastModal.classList.contains("hidden")) return;
  const rows = podQueueList.querySelectorAll(".pod-q-item");
  rows.forEach((row, i) => {
    const isCurr = state.podcastRunning && i === state.podcastIdx;
    row.classList.toggle("playing", isCurr);
    const titleEl = row.querySelector(".pod-q-title");
    if (titleEl && state.podcastList[i]) {
      titleEl.textContent = `${isCurr ? "🔊 " : `${i + 1}. `}${state.podcastList[i].w}`;
    }
    if (isCurr) row.scrollIntoView({ behavior: "smooth", block: "center" });
  });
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
        <strong class="pod-q-title">${isCurrent ? "🔊 " : `${i + 1}. `}${escapeHtml(item.w)}</strong>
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
      abortElementPlay(podcastPlayer);
      podcastPlayer.pause();
      runPodcastLoop(myRun);
      syncPodcastActiveRow();
    });
    frag.appendChild(btn);
  });
  podQueueList.appendChild(frag);
  syncPodcastActiveRow();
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
    syncPodcastActiveRow();

    preloadAudio(item.aex);
    const nextItem = state.podcastList[(state.podcastIdx + 1) % state.podcastList.length];
    if (nextItem) { preloadAudio(nextItem.aw); preloadAudio(nextItem.aex); }

    if (item.aw) {
      const status = await playOnElement(podcastPlayer, `./${item.aw}`, false, null);
      if (status === "error" && myRun === state.podcastRunId && !state.podcastPaused) {
        await new Promise((r) => fallbackSpeak(item.w, r));
      }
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
    state.podcastUnit = u; saveProgress(); openPodUnits(lvl); rebuildPodcastQueue(false);
    if (state.podcastRunning) {
      const myRun = ++state.podcastRunId;
      abortElementPlay(podcastPlayer);
      podcastPlayer.pause();
      runPodcastLoop(myRun);
    }
  });
}

/* =========================================================
   7. TAB 1: 6-TIER SMART RANKED SEARCH, HISTORY & DICTIONARY
   ========================================================= */
function updateSearchScopeIndicator() {
  const active = state.searchScope !== "ALL";
  searchScopeBtn.classList.toggle("scoped", active);
  searchScopeBtn.title = `Suchbereich: ${SEARCH_SCOPE_LABELS[state.searchScope] || "Alles"}`;
  const bannerSpan = searchTempBanner.querySelector("span");
  if (bannerSpan) {
    bannerSpan.textContent = active
      ? `🔍 ${SEARCH_SCOPE_LABELS[state.searchScope]} · Alle Niveaus (Filter pausiert)`
      : "🔍 Beste Treffer zuerst · Wort → Satz";
  }
}

function addSearchHistory(query) {
  const clean = (query || "").trim();
  if (clean.length < 2) return;
  const arr = (state.progress.searchHistory || []).filter((q) => q.toLowerCase() !== clean.toLowerCase());
  arr.unshift(clean);
  if (arr.length > 30) arr.length = 30;
  state.progress.searchHistory = arr;
  saveProgress();
}

function hideSearchHistory() {
  searchHistoryDropdown.classList.add("hidden");
  searchHistoryExpanded = false;
}

function renderSearchHistoryDropdown() {
  const hist = state.progress.searchHistory || [];
  if (!hist.length || state.dictQuery.trim().length > 0) {
    hideSearchHistory();
    return;
  }
  if (expandSearchHistBtn) {
    const hasMore = hist.length > 2;
    expandSearchHistBtn.classList.toggle("hidden", !hasMore);
    expandSearchHistBtn.textContent = searchHistoryExpanded ? "Weniger ▴" : `Alle (${hist.length}) ▾`;
  }
  const shown = searchHistoryExpanded ? hist : hist.slice(0, 2);
  searchHistoryList.innerHTML = "";
  const frag = document.createDocumentFragment();
  shown.forEach((term, idx) => {
    const row = document.createElement("div");
    row.className = "sh-item";
    row.innerHTML = `<button type="button" class="sh-pick">🕒 ${escapeHtml(term)}</button><button type="button" class="sh-del" aria-label="Entfernen">✕</button>`;
    row.querySelector(".sh-pick").addEventListener("mousedown", (e) => e.preventDefault());
    row.querySelector(".sh-pick").addEventListener("click", () => {
      playSfx("tap");
      interactingWithHistory = false;
      if (state.activeTab !== "dict") switchTab("dict", { keepSearch: true });
      searchInput.value = term; state.dictQuery = term; state.dictVisibleCount = PAGE_SIZE;
      clearSearchBtn.classList.remove("hidden");
      hideSearchHistory();
      addSearchHistory(term);
      scrollActiveToTop();
      renderDictionary();
    });
    row.querySelector(".sh-del").addEventListener("mousedown", (e) => e.preventDefault());
    row.querySelector(".sh-del").addEventListener("click", () => {
      playSfx("tap");
      state.progress.searchHistory.splice(idx, 1);
      saveProgress();
      renderSearchHistoryDropdown();
    });
    frag.appendChild(row);
  });
  searchHistoryList.appendChild(frag);
  searchHistoryDropdown.classList.remove("hidden");
}

function clearTempSearch() {
  clearTimeout(searchDebounceTimer);
  if (searchInput.value || state.dictQuery) {
    searchInput.value = "";
    state.dictQuery = "";
    clearSearchBtn.classList.add("hidden");
  }
  searchHistoryDropdown.classList.add("hidden");
  searchTempBanner.classList.add("hidden");
}

function pickSpotlightWord() {
  if (!state.vocab.length) { spotlightCardEl.classList.add("hidden"); return; }
  state.spotlightItem = state.vocab[Math.floor(Math.random() * state.vocab.length)];
  preloadAudio(state.spotlightItem.aw);
  if (state.spotlightItem.aex) preloadAudio(state.spotlightItem.aex);
  renderSpotlight();
}

function renderSpotlight() {
  const item = state.spotlightItem;
  const shouldHide = !item || state.dictQuery.trim().length > 0 || state.dictFilter !== "ALL" || state.dictPos !== "ALL";
  spotlightCardEl.classList.toggle("hidden", shouldHide);
  if (shouldHide) return;

  spotlightCardEl.className = `spotlight-card g-${item.g}`;
  spotLevelEl.textContent = item.lvl;
  if (item.u) { spotUnitEl.textContent = formatUnitLabel(item.u); spotUnitEl.classList.remove("hidden"); }
  else spotUnitEl.classList.add("hidden");

  spotWordEl.innerHTML = renderGermanWordHtml(item);
  spotAnatomyEl.innerHTML = renderAnatomyHtml(item);
  spotZhEl.textContent = item.zh;
  spotExEl.innerHTML = highlightInExample(item);
  spotPlayExBtn.classList.toggle("hidden", !item.ex);
}

function scoreWordField(item, qRaw, qFold, wordRe, prefixRe) {
  if (!item._wLow.includes(qRaw) && !item._wFold.includes(qFold) && !item._wExp.includes(qFold)) return 0;
  if (item._headLow === qRaw || item._headFold === qFold || item._headExp === qFold) return 120;
  if (item._wLow === qRaw || item._wFold === qFold) return 115;
  if (item._headLow.startsWith(qRaw) || item._headFold.startsWith(qFold) || item._headExp.startsWith(qFold)) return 92;
  if (wordRe.test(item._wLow) || wordRe.test(item._wFold) || wordRe.test(item._wExp)) return 84;
  if (prefixRe.test(item._wLow) || prefixRe.test(item._wFold)) return 72;
  return 55;
}

function scoreZhField(item, qRaw) {
  if (!item._zhLow || !item._zhLow.includes(qRaw)) return 0;
  if (item._zhLow === qRaw) return 110;
  if (item._zhParts.some((seg) => seg === qRaw)) return 98;
  if (item._zhParts.some((seg) => seg.startsWith(qRaw))) return 80;
  return 52;
}

function scoreExField(item, qRaw, qFold, wordRe) {
  if (!item._exLow) return 0;
  if (!item._exLow.includes(qRaw) && !item._exFold.includes(qFold) && !item._exExp.includes(qFold)) return 0;
  if (wordRe.test(item._exLow) || wordRe.test(item._exFold) || wordRe.test(item._exExp)) return 38;
  return 18;
}

function getFilteredDict() {
  const qRaw = state.dictQuery.trim().toLowerCase();
  const qFold = foldSimple(qRaw);
  const hasSearch = qRaw.length > 0;
  searchTempBanner.classList.toggle("hidden", !hasSearch);

  if (hasSearch) {
    const esc = escapeRegExp(qFold);
    const wordRe = new RegExp(`(^|[^a-zäöüß0-9])${esc}($|[^a-zäöüß0-9])`);
    const prefixRe = new RegExp(`(^|[^a-zäöüß0-9])${esc}`);
    const scored = [];

    for (const item of state.vocab) {
      let s = 0;
      if (state.searchScope === "WORD") {
        s = scoreWordField(item, qRaw, qFold, wordRe, prefixRe);
      } else if (state.searchScope === "EX") {
        s = scoreExField(item, qRaw, qFold, wordRe);
      } else if (state.searchScope === "ZH") {
        s = scoreZhField(item, qRaw);
      } else {
        const sw = scoreWordField(item, qRaw, qFold, wordRe, prefixRe);
        const sz = scoreZhField(item, qRaw);
        const se = scoreExField(item, qRaw, qFold, wordRe);
        s = Math.max(sw, sz, se);
        if (s === 0 && item._uLow && item._uLow.includes(qRaw)) s = 10;
      }
      if (s > 0) scored.push({ item, s });
    }

    scored.sort((a, b) => (b.s - a.s) || (a.item._headLow.length - b.item._headLow.length));
    return scored.map((x) => x.item);
  }

  const f = state.dictFilter;
  return state.vocab.filter((item) => {
    if (!matchesPos(item, state.dictPos)) return false;
    if (f === "A1" || f === "A2" || f === "B1") {
      if (item.lvl !== f) return false;
      if (state.dictUnit !== "ALL" && item.u !== state.dictUnit) return false;
    } else if (f === "STAR") { if (!state.progress.stars[item.id]) return false; }
    else if (f === "AGAIN") { if (!state.progress.again[item.id]) return false; }
    return true;
  });
}

function renderDictionary() {
  renderSpotlight();
  const items = getFilteredDict();
  const shown = items.slice(0, state.dictVisibleCount);

  const unitSuffix = !state.dictQuery.trim() && state.dictUnit !== "ALL" ? ` · ${formatUnitLabel(state.dictUnit)}` : "";
  const posLabel = !state.dictQuery.trim() && state.dictPos !== "ALL" ? ` · ${state.dictPos}` : "";
  resultMetaEl.textContent = `${items.length} Wörter${unitSuffix}${posLabel}`;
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
      <div class="wc-actions handed-actions">
        <button class="audio-btn primary ico-only play-w" aria-label="Wort"><span class="wave-bars"><i></i><i></i><i></i></span><span>🔊</span></button>
        ${item.ex ? `<button class="audio-btn ico-only play-ex" aria-label="Satz"><span class="wave-bars"><i></i><i></i><i></i></span><span>💬</span></button>` : ""}
        <span class="status-dot">${statusIcon}</span>
      </div>
    `;

    card.querySelector(".play-w").addEventListener("click", (e) => {
      if (state.dictQuery.trim()) addSearchHistory(state.dictQuery);
      playAudioFile(item.aw, item.w, e.currentTarget);
    });
    const exBtn = card.querySelector(".play-ex");
    if (exBtn) exBtn.addEventListener("click", (e) => {
      if (state.dictQuery.trim()) addSearchHistory(state.dictQuery);
      playAudioFile(item.aex, item.ex, e.currentTarget);
    });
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
   8. TAB 2: SMART SRS 5-MIN-MIX, FULL-CARD SWIPE & SHADOWING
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
  addFrom(state.vocab.filter((v) => isWordDue(v.id)), 7);
  addFrom(state.vocab.filter((v) => state.progress.again[v.id]), 4);
  addFrom(state.vocab.filter((v) => state.progress.stars[v.id]), 3);
  addFrom(state.vocab.filter((v) => !state.progress.known[v.id] && v.lvl === "B1"), 5);
  addFrom(state.vocab.filter((v) => !state.progress.known[v.id]), 15);
  addFrom(state.vocab, 15);

  state.deck = shuffleList(chosen); state.cardIdx = 0; state.revealed = false;
  document.querySelectorAll("#practiceFilterRow .chip").forEach((c) => c.classList.remove("active"));
  practiceUnitRow.classList.add("hidden");
  practicePosRow.classList.add("hidden");
  if (practiceFilterLabel) practiceFilterLabel.textContent = "⚡ Mix";
  if (practiceFilterToggle) practiceFilterToggle.classList.add("filtered");
  collapseAllFilterDocks();
  renderPracticeCard(true);
  showToast(`⚡ Smart 5-Min-Mix (${state.deck.length} Wörter)!`);
}

function buildPracticeDeck(shouldShuffle = false) {
  stopAutoShadow(); resetEchoState();
  const f = state.deckFilter;
  let list = state.vocab.filter((item) => {
    if (!matchesPos(item, state.deckPos)) return false;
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
  updateAllFilterLabels();
  renderPracticeCard(false);
}

function renderPracticeCard(triggerAutoPlay = false) {
  studyCardEl.style.transform = ""; studyCardEl.style.opacity = "1";
  stampLeftEl.style.opacity = "0"; stampRightEl.style.opacity = "0";

  if (!state.deck.length) {
    deckCounterEl.textContent = "0/0"; studyCardEl.className = "study-card";
    cardLevelEl.textContent = "—"; cardUnitPillEl.classList.add("hidden");
    cardGenderEl.textContent = "—"; cardGenderEl.className = "gender-tag";
    cardSrsDotEl.textContent = "🌱"; cardMemoryPillEl.classList.add("hidden");
    cardWordEl.innerHTML = `<span class="headword">Leer 🌱</span>`;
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
  if (nextItem) { preloadAudio(nextItem.aw); if (nextItem.aex) preloadAudio(nextItem.aex); }

  deckCounterEl.textContent = `${state.cardIdx + 1}/${state.deck.length}`;
  studyCardEl.className = `study-card g-${item.g}`;
  cardLevelEl.textContent = item.lvl;

  if (item.u) { cardUnitPillEl.textContent = formatUnitLabel(item.u); cardUnitPillEl.classList.remove("hidden"); }
  else cardUnitPillEl.classList.add("hidden");

  const genderLabels = { der: "der", die: "die", das: "das", other: "Wort" };
  cardGenderEl.textContent = genderLabels[item.g] || "Wort";
  cardGenderEl.className = `gender-tag ${item.g}`;
  cardSrsDotEl.textContent = SRS_ICONS[getSrsStage(item.id)];

  const ret = getMemoryRetention(item.id);
  if (ret !== null) {
    cardMemoryPillEl.textContent = `🧠 ${ret}%`;
    cardMemoryPillEl.classList.toggle("fading", ret < 55);
    cardMemoryPillEl.classList.remove("hidden");
  } else cardMemoryPillEl.classList.add("hidden");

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
    recordDailyPractice(item.w, "🔁");
  } else {
    state.progress.known[item.id] = true; delete state.progress.again[item.id];
    updateSrs(item.id, true); playSfx("swipeGood"); haptic(14);
    recordDailyPractice(item.w, "✅");
  }
  stepCard(1);
}

let swipeStartX = 0, swipeStartY = 0, swipeActive = false, isSwiping = false, suppressCardTapUntil = 0;

function resetSwipeVisual() {
  studyCardEl.classList.remove("dragging");
  swipeActive = false;
  isSwiping = false;
  studyCardEl.style.transform = "";
  studyCardEl.style.opacity = "1";
  stampLeftEl.style.opacity = "0";
  stampRightEl.style.opacity = "0";
}

studyCardEl.addEventListener("touchstart", (e) => {
  if (!state.deck.length || e.touches.length !== 1) return;
  swipeStartX = e.touches[0].clientX;
  swipeStartY = e.touches[0].clientY;
  swipeActive = true;
  isSwiping = false;
}, { passive: true });

studyCardEl.addEventListener("touchmove", (e) => {
  if (!swipeActive || !state.deck.length || e.touches.length !== 1) return;
  const dx = e.touches[0].clientX - swipeStartX, dy = e.touches[0].clientY - swipeStartY;
  if (!isSwiping && Math.abs(dx) > 14 && Math.abs(dx) > Math.abs(dy) * 1.4) {
    isSwiping = true;
    studyCardEl.classList.add("dragging");
  }
  if (!isSwiping) return;
  studyCardEl.style.transform = `translateX(${dx}px) rotate(${dx * 0.055}deg)`;
  stampRightEl.style.opacity = String(Math.min(1, Math.max(0, (dx - 16) / 85)));
  stampLeftEl.style.opacity = String(Math.min(1, Math.max(0, (-dx - 16) / 85)));
}, { passive: true });

studyCardEl.addEventListener("touchend", (e) => {
  if (!isSwiping) { swipeActive = false; return; }
  suppressCardTapUntil = Date.now() + 260;
  const dx = e.changedTouches[0].clientX - swipeStartX;
  studyCardEl.classList.remove("dragging");
  swipeActive = false;
  isSwiping = false;

  if (dx > 80) {
    studyCardEl.style.transform = "translateX(120%) rotate(15deg)"; studyCardEl.style.opacity = "0";
    setTimeout(() => markCard("known"), 150);
  } else if (dx < -80) {
    studyCardEl.style.transform = "translateX(-120%) rotate(-15deg)"; studyCardEl.style.opacity = "0";
    setTimeout(() => markCard("again"), 150);
  } else {
    studyCardEl.style.transform = ""; stampLeftEl.style.opacity = "0"; stampRightEl.style.opacity = "0";
  }
});

studyCardEl.addEventListener("touchcancel", resetSwipeVisual);

studyCardEl.addEventListener("click", (e) => {
  if (Date.now() < suppressCardTapUntil) { e.stopPropagation(); e.preventDefault(); }
}, true);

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
   9. VIEW 5: HEATMAP, AUDIT TRAIL, STATS & ⓘ INFO TOOLTIP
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

function openAuditModal() {
  playSfx("tap");
  const log = state.progress.auditLog || [];
  if (!log.length) {
    auditBody.innerHTML = `<div class="empty-state">Noch keine Lern-Aktionen aufgezeichnet 🌱</div>`;
  } else {
    auditBody.innerHTML = log.map((entry) => {
      const d = new Date(entry.ts || Date.now());
      const stamp = `${String(d.getDate()).padStart(2, "0")}.${String(d.getMonth() + 1).padStart(2, "0")} ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
      return `<div class="audit-row"><div class="audit-left"><span>${escapeHtml(entry.act)}</span><span class="audit-word">${escapeHtml(entry.w)}</span></div><span class="audit-time">${stamp}</span></div>`;
    }).join("");
  }
  auditModal.classList.remove("hidden");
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
   10. SHARED BRIDGE FOR garden_art.js, garden.js & grammar.js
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
  recordQuestProgress,
  updateSrs,
  getMemoryRetention,
  isWordDue,
  updateDueBadge,
  renderDailyQuests,
  renderAchievements,
  showToast,
  setPersistentBulletin,
  launchConfetti,
  escapeHtml,
  formatUnitLabel,
  getUnitsForLevel,
  renderUnitStrip,
  renderPosStrip,
  matchesPos,
  parseGermanWord,
  getCoreHeadword,
  extractWordVariants,
  getWordAnatomy,
  renderAnatomyHtml,
  renderGermanWordHtml,
  highlightInExample,
  preloadAudio,
  playAudioFile,
  stopAudio,
  pausePodcastIfRunning,
  renderStats,
  updateAllFilterLabels,
};

/* =========================================================
   11. NAVIGATION, COLLAPSIBLE FILTER DOCKS, EVENTS & BOOTSTRAP
   ========================================================= */
function syncSavedFiltersUI() {
  document.querySelectorAll("#searchScopeRow .unit-chip").forEach((b) => {
    b.classList.toggle("active", b.dataset.sscope === state.searchScope);
  });
  document.querySelectorAll("#dictFilterRow .chip").forEach((c) => {
    c.classList.toggle("active", c.dataset.filter === state.dictFilter);
    c.classList.remove("sub-open");
  });
  document.querySelectorAll("#practiceFilterRow .chip").forEach((c) => {
    c.classList.toggle("active", c.dataset.deck === state.deckFilter);
    c.classList.remove("sub-open");
  });
  document.querySelectorAll("#gameLevelRow .chip").forEach((c) => {
    c.classList.toggle("active", c.dataset.glvl === state.gameFilter);
    c.classList.remove("sub-open");
  });
  document.querySelectorAll("#podFilterRow .chip").forEach((c) => {
    c.classList.toggle("active", c.dataset.pfilter === state.podcastFilter);
    c.classList.remove("sub-open");
  });
  document.querySelectorAll("#podModeSeg .seg-btn").forEach((b) => {
    b.classList.toggle("active", b.dataset.pmode === state.podcastMode);
  });
  document.querySelectorAll("#podLenSeg .seg-btn").forEach((b) => {
    b.classList.toggle("active", Number(b.dataset.plen) === state.podcastLen);
  });
  updateAllFilterLabels();
}

function validateSavedUnit(lvl, unit) {
  if (!unit || unit === "ALL" || !["A1", "A2", "B1"].includes(lvl)) return "ALL";
  return getUnitsForLevel(lvl).includes(unit) ? unit : "ALL";
}

function restoreOpenSubStripsOnBoot() {
  state.dictUnit = validateSavedUnit(state.dictFilter, state.dictUnit);
  state.deckUnit = validateSavedUnit(state.deckFilter, state.deckUnit);
  state.gameUnit = validateSavedUnit(state.gameFilter, state.gameUnit);
  state.podcastUnit = validateSavedUnit(state.podcastFilter, state.podcastUnit);

  if (state.dictFilter === "ALL" && state.dictPos !== "ALL") {
    state.dictPosOpen = true;
    openDictPos();
    const chip = document.querySelector('#dictFilterRow .chip[data-filter="ALL"]');
    if (chip) chip.classList.add("sub-open");
  } else if (["A1", "A2", "B1"].includes(state.dictFilter) && state.dictUnit !== "ALL") {
    state.dictUnitOpen = true;
    if (openDictUnits(state.dictFilter)) {
      const chip = document.querySelector(`#dictFilterRow .chip[data-filter="${state.dictFilter}"]`);
      if (chip) chip.classList.add("sub-open");
    }
  }

  if (state.deckFilter === "ALL" && state.deckPos !== "ALL") {
    state.deckPosOpen = true;
    openPracticePos();
    const chip = document.querySelector('#practiceFilterRow .chip[data-deck="ALL"]');
    if (chip) chip.classList.add("sub-open");
  } else if (["A1", "A2", "B1"].includes(state.deckFilter) && state.deckUnit !== "ALL") {
    state.deckUnitOpen = true;
    if (openPracticeUnits(state.deckFilter)) {
      const chip = document.querySelector(`#practiceFilterRow .chip[data-deck="${state.deckFilter}"]`);
      if (chip) chip.classList.add("sub-open");
    }
  }

  if (["A1", "A2", "B1"].includes(state.podcastFilter) && state.podcastUnit !== "ALL") {
    state.podcastUnitOpen = true;
    if (openPodUnits(state.podcastFilter)) {
      const chip = document.querySelector(`#podFilterRow .chip[data-pfilter="${state.podcastFilter}"]`);
      if (chip) chip.classList.add("sub-open");
    }
  }

  if (window.restoreSavedGameStrips) window.restoreSavedGameStrips();
  updateAllFilterLabels();
}

function switchTab(tab, opts = {}) {
  const prevTab = state.activeTab;
  if (window.exitGardenFullscreen) window.exitGardenFullscreen();
  stopAutoShadow();
  resetEchoState();
  collapseAllFilterDocks();
  standQuickMenu.classList.add("hidden");
  searchScopeRow.classList.add("hidden");
  searchScopeBtn.classList.remove("open");

  if (prevTab === "dict" && tab !== "dict" && state.dictQuery && !opts.keepSearch) {
    if (state.dictQuery.trim().length >= 2) addSearchHistory(state.dictQuery);
    clearTempSearch();
  }

  state.activeTab = tab;
  updateSafariDocScroll();

  navSearchPill.classList.toggle("active", tab === "dict");
  document.querySelectorAll(".nav-btn").forEach((b) => b.classList.toggle("active", b.dataset.tab === tab));
  standMenuBtn.classList.toggle("active", tab === "stats");
  document.querySelectorAll(".tab-view").forEach((v) => v.classList.toggle("active", v.id === `view-${tab}`));

  scrollActiveToTop();
  if (window.onGardenTabActiveChange) window.onGardenTabActiveChange(tab === "garden");

  if (tab === "dict") {
    renderDictionary();
  } else if (tab === "practice") {
    updateDueBadge();
    if (!state.deck.length) buildPracticeDeck(false);
    else renderPracticeCard(false);
  } else if (tab === "games") {
    updateDueBadge();
    renderDailyQuests();
    renderAchievements();
    if (window.refreshGardenHud) window.refreshGardenHud();
  } else if (tab === "garden") {
    if (window.refreshGardenHud) window.refreshGardenHud();
  } else if (tab === "stats") {
    renderStats();
  }
}

document.querySelectorAll(".nav-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    playSfx("tap");
    switchTab(btn.dataset.tab);
  });
});

// Top-Right ⚙️ Stand Icon-Only Quick Settings Menu
standMenuBtn.addEventListener("click", (e) => {
  e.stopPropagation();
  playSfx("tap");
  searchHistoryDropdown.classList.add("hidden");
  searchScopeRow.classList.add("hidden");
  searchScopeBtn.classList.remove("open");
  standQuickMenu.classList.toggle("hidden");
});

qsSpeedBtn.addEventListener("click", () => {
  playSfx("tap");
  state.slowMode = !state.slowMode;
  if (!audioPlayer.dataset.isEcho) audioPlayer.playbackRate = state.slowMode ? 0.8 : 1.0;
  podcastPlayer.playbackRate = state.slowMode ? 0.8 : 1.0;
  applyAppearance(); saveProgress();
  showToast(state.slowMode ? "🐢 Tempo 0.8×" : "🐇 Tempo 1.0×");
});

qsThemeBtn.addEventListener("click", () => {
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
  applyAppearance(); saveProgress();
});

qsHandBtn.addEventListener("click", () => {
  playSfx("tap");
  state.hand = state.hand === "right" ? "left" : "right";
  applyAppearance(); saveProgress();
  showToast(state.hand === "left" ? "👈 Links-Hand aktiv" : "👉 Rechts-Hand aktiv");
});

qsSkinBtn.addEventListener("click", () => {
  playSfx("tap");
  const cur = LIGHT_SKINS.includes(state.themeMode) ? state.themeMode : (state.lastLightTheme || "forest");
  const next = LIGHT_SKINS[(LIGHT_SKINS.indexOf(cur) + 1) % LIGHT_SKINS.length];
  state.lastLightTheme = next;
  state.themeMode = next;
  applyAppearance(); saveProgress();
  const names = { forest: "🌿 Wald", cafe: "☕ Café", sakura: "🌸 Sakura" };
  showToast(`Design: ${names[next]}`);
});

qsOpenStatsBtn.addEventListener("click", () => {
  playSfx("tap");
  standQuickMenu.classList.add("hidden");
  switchTab("stats");
});

// Collapsible Bottom Filter Docks (Start Collapsed + Auto-Collapse on Scroll!)
let dockOpenScrollY = 0;

function bindFilterDock(dockEl, toggleBtn, closeBtn) {
  if (!dockEl || !toggleBtn) return;
  toggleBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    playSfx("tap");
    standQuickMenu.classList.add("hidden");
    searchHistoryDropdown.classList.add("hidden");
    searchScopeRow.classList.add("hidden");
    searchScopeBtn.classList.remove("open");
    dockEl.classList.remove("collapsed");
    dockOpenScrollY = window.scrollY;
  });
  if (closeBtn) {
    closeBtn.addEventListener("click", () => {
      playSfx("tap");
      dockEl.classList.add("collapsed");
    });
  }
}

bindFilterDock(dictFilterDock, dictFilterToggle, dictFilterClose);
bindFilterDock(practiceFilterDock, practiceFilterToggle, practiceFilterClose);
bindFilterDock(gameFilterDock, gameFilterToggle, gameFilterClose);

function handleAutoCollapseOnScroll() {
  const openDocks = [dictFilterDock, practiceFilterDock, gameFilterDock].filter((d) => d && !d.classList.contains("collapsed"));
  if (!openDocks.length) return;
  if (Math.abs(window.scrollY - dockOpenScrollY) > 22) {
    openDocks.forEach((d) => d.classList.add("collapsed"));
  }
}

window.addEventListener("scroll", handleAutoCollapseOnScroll, { passive: true });
document.querySelectorAll(".tab-scroll").forEach((el) => {
  el.addEventListener("scroll", () => {
    const openDocks = [dictFilterDock, practiceFilterDock, gameFilterDock].filter((d) => d && !d.classList.contains("collapsed"));
    if (openDocks.length) openDocks.forEach((d) => d.classList.add("collapsed"));
  }, { passive: true });
});

// Modal & Outside-Click Dismissals
document.querySelectorAll(".info-dot-btn").forEach((btn) => btn.addEventListener("click", () => openInfoModal(btn.dataset.info)));
closeInfoModalBtn.addEventListener("click", () => infoModal.classList.add("hidden"));
if (openAuditBtn) openAuditBtn.addEventListener("click", openAuditModal);
if (closeAuditBtn) closeAuditBtn.addEventListener("click", () => auditModal.classList.add("hidden"));
["infoModal", "auditModal", "podcastModal", "catRosterModal"].forEach((id) => {
  const el = document.getElementById(id);
  if (el) el.addEventListener("click", (e) => {
    if (e.target === el) { playSfx("tap"); el.classList.add("hidden"); }
  });
});

document.addEventListener("pointerdown", (e) => {
  if (standMenuWrap && !standMenuWrap.contains(e.target)) standQuickMenu.classList.add("hidden");
  if (!navSearchPill.contains(e.target) && !searchPopups.contains(e.target)) {
    searchHistoryDropdown.classList.add("hidden");
    searchScopeRow.classList.add("hidden");
    searchScopeBtn.classList.remove("open");
  }
  for (const d of [dictFilterDock, practiceFilterDock, gameFilterDock]) {
    if (d && !d.classList.contains("collapsed") && !d.contains(e.target)) {
      d.classList.add("collapsed");
    }
  }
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
  if (state.podcastPaused) {
    podcastPlaySeq++;
    abortElementPlay(podcastPlayer);
    podcastPlayer.pause();
  } else {
    const myRun = ++state.podcastRunId;
    runPodcastLoop(myRun);
  }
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

    saveProgress();
    rebuildPodcastQueue(false);
    if (state.podcastRunning) {
      const myRun = ++state.podcastRunId;
      abortElementPlay(podcastPlayer);
      podcastPlayer.pause();
      runPodcastLoop(myRun);
    }
  });
});

document.querySelectorAll("#podModeSeg .seg-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    playSfx("tap"); state.podcastMode = btn.dataset.pmode;
    document.querySelectorAll("#podModeSeg .seg-btn").forEach((b) => b.classList.toggle("active", b === btn));
    saveProgress();
  });
});

document.querySelectorAll("#podLenSeg .seg-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    playSfx("tap"); state.podcastLen = Number(btn.dataset.plen);
    document.querySelectorAll("#podLenSeg .seg-btn").forEach((b) => b.classList.toggle("active", b === btn));
    saveProgress();
    rebuildPodcastQueue(false);
  });
});

document.getElementById("podShuffleBtn").addEventListener("click", () => {
  playSfx("tap"); rebuildPodcastQueue(true);
  if (state.podcastRunning) {
    const myRun = ++state.podcastRunId;
    abortElementPlay(podcastPlayer);
    podcastPlayer.pause();
    runPodcastLoop(myRun);
  }
  showToast("🔀 Podcast-Playlist gemischt!");
});

// Stand Full Settings Page Controls
document.querySelectorAll("#themeSeg .theme-swatch").forEach((btn) => {
  btn.addEventListener("click", () => {
    playSfx("tap");
    state.themeMode = btn.dataset.theme;
    if (LIGHT_SKINS.includes(state.themeMode)) state.lastLightTheme = state.themeMode;
    applyAppearance(); saveProgress();
  });
});

document.querySelectorAll("#densitySeg .seg-btn").forEach((btn) => {
  btn.addEventListener("click", () => { playSfx("tap"); state.density = btn.dataset.density; applyAppearance(); saveProgress(); });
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

document.querySelectorAll("#handSeg .seg-btn").forEach((btn) => {
  btn.addEventListener("click", () => { playSfx("tap"); state.hand = btn.dataset.hand; applyAppearance(); saveProgress(); });
});
document.querySelectorAll("#fsWordSeg .seg-btn").forEach((btn) => {
  btn.addEventListener("click", () => { playSfx("tap"); state.fsWord = btn.dataset.fsw; applyAppearance(); saveProgress(); });
});
document.querySelectorAll("#fsArtSeg .seg-btn").forEach((btn) => {
  btn.addEventListener("click", () => { playSfx("tap"); state.fsArt = btn.dataset.fsa; applyAppearance(); saveProgress(); });
});
document.querySelectorAll("#fsExSeg .seg-btn").forEach((btn) => {
  btn.addEventListener("click", () => { playSfx("tap"); state.fsEx = btn.dataset.fse; applyAppearance(); saveProgress(); });
});
document.querySelectorAll("#fsHintSeg .seg-btn").forEach((btn) => {
  btn.addEventListener("click", () => { playSfx("tap"); state.fsHint = btn.dataset.fsh; applyAppearance(); saveProgress(); });
});

if (maxCatsRange) {
  maxCatsRange.addEventListener("input", () => {
    state.maxCats = Number(maxCatsRange.value);
    if (maxCatsVal) maxCatsVal.textContent = String(state.maxCats);
  });
  maxCatsRange.addEventListener("change", () => {
    playSfx("tap"); saveProgress();
    if (window.syncDailyGardenLifecycle) window.syncDailyGardenLifecycle();
    else if (window.refreshGardenHud) window.refreshGardenHud();
  });
}

// Joined Search Pill & Scope Controls
searchScopeBtn.addEventListener("click", () => {
  playSfx("tap");
  if (state.activeTab !== "dict") {
    switchTab("dict");
    return;
  }
  collapseAllFilterDocks();
  searchHistoryDropdown.classList.add("hidden");
  const open = searchScopeRow.classList.toggle("hidden") === false;
  searchScopeBtn.classList.toggle("open", open);
});

document.querySelectorAll("#searchScopeRow .unit-chip").forEach((btn) => {
  btn.addEventListener("click", () => {
    playSfx("tap");
    state.searchScope = btn.dataset.sscope;
    document.querySelectorAll("#searchScopeRow .unit-chip").forEach((b) => b.classList.toggle("active", b === btn));
    updateSearchScopeIndicator();
    saveProgress();
    searchScopeRow.classList.add("hidden");
    searchScopeBtn.classList.remove("open");
    if (state.dictQuery.trim()) {
      state.dictVisibleCount = PAGE_SIZE;
      scrollActiveToTop();
      renderDictionary();
    }
  });
});

spotNextBtn.addEventListener("click", () => { playSfx("tap"); pickSpotlightWord(); });
spotPlayWordBtn.addEventListener("click", (e) => { if (state.spotlightItem) playAudioFile(state.spotlightItem.aw, state.spotlightItem.w, e.currentTarget); });
spotPlayExBtn.addEventListener("click", (e) => { if (state.spotlightItem) playAudioFile(state.spotlightItem.aex, state.spotlightItem.ex, e.currentTarget); });

searchHistoryDropdown.addEventListener("pointerdown", () => { interactingWithHistory = true; });
document.addEventListener("pointerup", () => {
  if (interactingWithHistory) setTimeout(() => { interactingWithHistory = false; }, 120);
});
document.addEventListener("pointercancel", () => { interactingWithHistory = false; });

if (expandSearchHistBtn) {
  expandSearchHistBtn.addEventListener("mousedown", (e) => e.preventDefault());
  expandSearchHistBtn.addEventListener("click", () => {
    playSfx("tap");
    searchHistoryExpanded = !searchHistoryExpanded;
    renderSearchHistoryDropdown();
  });
}

searchInput.addEventListener("focus", () => {
  if (state.activeTab !== "dict") switchTab("dict", { keepSearch: true });
  collapseAllFilterDocks();
  searchScopeRow.classList.add("hidden");
  searchScopeBtn.classList.remove("open");
  scrollActiveToTop();
  searchHistoryExpanded = false;
  if (!searchInput.value.trim()) renderSearchHistoryDropdown();
});

searchInput.addEventListener("blur", () => {
  if (searchInput.value.trim().length >= 2) addSearchHistory(searchInput.value);
  if (!interactingWithHistory) hideSearchHistory();
});

searchInput.addEventListener("input", () => {
  if (state.activeTab !== "dict") switchTab("dict", { keepSearch: true });
  state.dictQuery = searchInput.value; state.dictVisibleCount = PAGE_SIZE;
  clearSearchBtn.classList.toggle("hidden", !state.dictQuery);
  hideSearchHistory();
  clearTimeout(searchDebounceTimer);
  searchDebounceTimer = setTimeout(() => {
    scrollActiveToTop();
    renderDictionary();
  }, 90);
});

searchInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter" && searchInput.value.trim()) {
    clearTimeout(searchDebounceTimer);
    addSearchHistory(searchInput.value);
    hideSearchHistory();
    renderDictionary();
    searchInput.blur();
  }
});

clearSearchBtn.addEventListener("click", () => {
  if (state.dictQuery.trim().length >= 2) addSearchHistory(state.dictQuery);
  clearTempSearch();
  hideSearchHistory();
  scrollActiveToTop();
  renderDictionary();
});

clearSearchHistBtn.addEventListener("mousedown", (e) => e.preventDefault());
clearSearchHistBtn.addEventListener("click", () => {
  playSfx("tap");
  state.progress.searchHistory = [];
  saveProgress();
  hideSearchHistory();
});

// Tab 1 Filter Chips
function openDictUnits(lvl) {
  return renderUnitStrip(dictUnitRow, lvl, state.dictUnit, (u) => {
    state.dictUnit = u; state.dictVisibleCount = PAGE_SIZE; saveProgress(); openDictUnits(lvl);
    updateAllFilterLabels();
    scrollActiveToTop();
    renderDictionary();
  });
}

function openDictPos() {
  renderPosStrip(dictPosRow, state.dictPos, (pos) => {
    state.dictPos = pos; state.dictVisibleCount = PAGE_SIZE; saveProgress(); openDictPos();
    updateAllFilterLabels();
    scrollActiveToTop();
    renderDictionary();
  });
}

document.querySelectorAll("#dictFilterRow .chip").forEach((chip) => {
  chip.addEventListener("click", () => {
    playSfx("tap");
    const target = chip.dataset.filter;
    const isLevel = target === "A1" || target === "A2" || target === "B1";
    const isAll = target === "ALL";
    const sameLevel = isLevel && state.dictFilter === target;
    const sameAll = isAll && state.dictFilter === "ALL";

    document.querySelectorAll("#dictFilterRow .chip").forEach((c) => { c.classList.toggle("active", c === chip); c.classList.remove("sub-open"); });
    state.dictFilter = target; state.dictVisibleCount = PAGE_SIZE;

    if (isAll) {
      state.dictUnit = "ALL"; state.dictUnitOpen = false; dictUnitRow.classList.add("hidden");
      state.dictPosOpen = sameAll ? !state.dictPosOpen : true;
      if (state.dictPosOpen) { openDictPos(); chip.classList.add("sub-open"); }
      else dictPosRow.classList.add("hidden");
    } else if (isLevel) {
      state.dictPos = "ALL"; state.dictPosOpen = false; dictPosRow.classList.add("hidden");
      if (sameLevel) state.dictUnitOpen = !state.dictUnitOpen;
      else { state.dictUnit = "ALL"; state.dictUnitOpen = true; }
      if (state.dictUnitOpen) {
        const hasUnits = openDictUnits(target);
        if (hasUnits) chip.classList.add("sub-open");
        else if (sameLevel) showToast("💡 Noch keine Einheit in vocab.json für " + target);
      } else dictUnitRow.classList.add("hidden");
    } else {
      state.dictUnit = "ALL"; state.dictUnitOpen = false; dictUnitRow.classList.add("hidden");
      state.dictPos = "ALL"; state.dictPosOpen = false; dictPosRow.classList.add("hidden");
    }
    saveProgress();
    updateAllFilterLabels();
    scrollActiveToTop();
    renderDictionary();
  });
});

loadMoreBtn.addEventListener("click", () => { state.dictVisibleCount += PAGE_SIZE; renderDictionary(); });

// Tab 2 Filter Chips
function openPracticeUnits(lvl) {
  return renderUnitStrip(practiceUnitRow, lvl, state.deckUnit, (u) => {
    state.deckUnit = u; saveProgress(); openPracticeUnits(lvl); buildPracticeDeck(false);
  });
}

function openPracticePos() {
  renderPosStrip(practicePosRow, state.deckPos, (pos) => {
    state.deckPos = pos; saveProgress(); openPracticePos(); buildPracticeDeck(false);
  });
}

document.querySelectorAll("#practiceFilterRow .chip").forEach((chip) => {
  chip.addEventListener("click", () => {
    playSfx("tap");
    const target = chip.dataset.deck;
    const isLevel = target === "A1" || target === "A2" || target === "B1";
    const isAll = target === "ALL";
    const sameLevel = isLevel && state.deckFilter === target;
    const sameAll = isAll && state.deckFilter === "ALL";

    document.querySelectorAll("#practiceFilterRow .chip").forEach((c) => { c.classList.toggle("active", c === chip); c.classList.remove("sub-open"); });
    state.deckFilter = target;

    if (isAll) {
      state.deckUnit = "ALL"; state.deckUnitOpen = false; practiceUnitRow.classList.add("hidden");
      state.deckPosOpen = sameAll ? !state.deckPosOpen : true;
      if (state.deckPosOpen) { openPracticePos(); chip.classList.add("sub-open"); }
      else practicePosRow.classList.add("hidden");
    } else if (isLevel) {
      state.deckPos = "ALL"; state.deckPosOpen = false; practicePosRow.classList.add("hidden");
      if (sameLevel) state.deckUnitOpen = !state.deckUnitOpen;
      else { state.deckUnit = "ALL"; state.deckUnitOpen = true; }
      if (state.deckUnitOpen) {
        const hasUnits = openPracticeUnits(target);
        if (hasUnits) chip.classList.add("sub-open");
        else if (sameLevel) showToast("💡 Noch keine Einheit in vocab.json für " + target);
      } else practiceUnitRow.classList.add("hidden");
    } else {
      state.deckUnit = "ALL"; state.deckUnitOpen = false; practiceUnitRow.classList.add("hidden");
      state.deckPos = "ALL"; state.deckPosOpen = false; practicePosRow.classList.add("hidden");
    }
    saveProgress();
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

// Backup, Reload & Reset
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
    if (parsed.quests) state.progress.quests = { ...state.progress.quests, ...parsed.quests, claimed: parsed.quests.claimed || {} };
    if (parsed.history) state.progress.history = parsed.history;
    if (Array.isArray(parsed.auditLog)) state.progress.auditLog = parsed.auditLog.slice(0, 150);
    if (Array.isArray(parsed.searchHistory)) state.progress.searchHistory = parsed.searchHistory.slice(0, 30);
    if (parsed.grammar) state.progress.grammar = { mastered: parsed.grammar.mastered || {}, dailyRewards: parsed.grammar.dailyRewards || {} };
    if (parsed.garden) {
      state.progress.garden = {
        ...defaultGardenState(),
        ...parsed.garden,
        hearts: typeof parsed.garden.hearts === "number" ? parsed.garden.hearts : 0,
        seeds: typeof parsed.garden.seeds === "number" ? parsed.garden.seeds : 3,
      };
    }
    lastCheckedDay = dateKeyOffset(0);
    ensureTodayQuests();
    saveProgress(); updateDailyUI(); updateDueBadge(); renderStats(); renderDailyQuests(); renderAchievements();
    renderDictionary(); buildPracticeDeck(false);
    if (window.syncDailyGardenLifecycle) window.syncDailyGardenLifecycle();
    else if (window.refreshGardenHud) window.refreshGardenHud();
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
        ["./index.html", "./app.css", "./app.js", "./garden_art.js", "./garden.js", "./grammar.js", "./vocab.json", "./grammar.json"].map((u) =>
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
      quests: { date: dateKeyOffset(0), play_game: 0, rescue_words: 0, build_games: 0, claimed: {} },
      history: {}, auditLog: [], searchHistory: [], grammar: { mastered: {}, dailyRewards: {} }, garden: defaultGardenState(),
    };
    lastCheckedDay = dateKeyOffset(0);
    saveProgress(); updateDailyUI(); updateDueBadge(); renderStats(); renderDailyQuests(); renderAchievements();
    renderDictionary(); buildPracticeDeck(false);
    if (window.syncDailyGardenLifecycle) window.syncDailyGardenLifecycle();
    else if (window.refreshGardenHud) window.refreshGardenHud();
    showToast("🗑️ Zurückgesetzt.");
  }
});

if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});

async function init() {
  loadProgress();
  applyAppearance();
  updateSearchScopeIndicator();
  syncPracticeToggles();
  syncSavedFiltersUI();
  updateDailyUI();
  updateSafariDocScroll();

  try {
    const res = await fetch("./vocab.json", { cache: "no-cache" });
    if (!res.ok) throw new Error("vocab.json not found");
    const data = await res.json();
    state.vocab = data.map((item) => {
      const core = getCoreHeadword(item);
      const wRaw = (item.w || "").replace(/^(der\/die|die\/der|der|die|das)\s+/i, "");
      const zhLow = (item.zh || "").toLowerCase();
      return {
        ...item,
        _headLow: core.toLowerCase(),
        _headFold: foldSimple(core),
        _headExp: foldExpanded(core),
        _wLow: wRaw.toLowerCase(),
        _wFold: foldSimple(wRaw),
        _wExp: foldExpanded(wRaw),
        _exLow: (item.ex || "").toLowerCase(),
        _exFold: foldSimple(item.ex),
        _exExp: foldExpanded(item.ex),
        _zhLow: zhLow,
        _zhParts: zhLow.split(/[;,/，；、\s]+/).filter(Boolean),
        _uLow: (item.u || "").toLowerCase(),
      };
    });
    totalCountEl.textContent = `${state.vocab.length} Wörter`;
    restoreOpenSubStripsOnBoot();
    updateDueBadge();
    renderDailyQuests();
    renderAchievements();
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
