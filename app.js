/* =========================================================
   MEIN WÖRTERBUCH (A1–B1) — Core App + Preload Audio + State
   ========================================================= */

const STORAGE_KEY = "mein_woerterbuch_progress_v1";
const PAGE_SIZE = 50;
const DAILY_GOAL = 15;

const THEME_META_COLORS = {
  forest: "#1a5840",
  cafe: "#743d1d",
  sakura: "#9c3856",
  night: "#182229",
};

function defaultGardenState() {
  return {
    hearts: 0,
    food: 0,
    seeds: 3,
    water: 3,
    ticks: 0,
    dayOffset: 0,
    dailyGameRewards: {}, // { "YYYY-MM-DD": { cloze: true, gender: true, listen: true, sentence: true } }
    plots: {},            // "col,row": { type, isPlant, stage, wordId, plantedAt }
    unlockedCats: [],     // ["mimi", "nacht", ...]
    activeCats: [],       // max 5 roaming in the garden!
    catStates: {},        // { id: { lastFedDate, feedsToday, feedsDate, leftGarden } }
    messes: [],           // [{ id, x, y, kind: "poop"|"pee" }]
  };
}

const state = {
  vocab: [],
  dictFilter: "ALL",
  dictQuery: "",
  dictVisibleCount: PAGE_SIZE,
  spotlightItem: null,

  deckFilter: "ALL",
  deck: [],
  cardIdx: 0,
  revealed: false,
  blindMode: false,
  autoPlay: false,
  slowMode: false,

  theme: "forest",
  lastLightTheme: "forest",
  size: "md",
  font: "sans",
  sfx: true,

  shadowRunning: false,
  shadowRunId: 0,

  progress: {
    stars: {},
    again: {},
    known: {},
    daily: { date: "", count: 0, streak: 0, lastDoneDate: "" },
    history: {},
    garden: defaultGardenState(),
  },
};

const audioPlayer = new Audio();
const echoPlayer = new Audio();
const preloadCache = new Map(); // Keeps up to 16 preloaded MP3s warm in browser cache!
let activeAudioBtn = null;

// Echo-Studio Recording State
let mediaRecorder = null;
let recStream = null;
let recChunks = [];
let recAutoStopTimer = null;
let lastEchoUrl = null;
let isRecording = false;

// Elements
const themeColorMeta = document.getElementById("themeColorMeta");
const totalCountEl = document.getElementById("totalCount");
const speedToggleBtn = document.getElementById("speedToggle");
const speedLabelEl = document.getElementById("speedLabel");
const themeToggleBtn = document.getElementById("themeToggle");

const searchInput = document.getElementById("searchInput");
const clearSearchBtn = document.getElementById("clearSearchBtn");
const spotlightCardEl = document.getElementById("spotlightCard");
const spotLevelEl = document.getElementById("spotLevel");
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
const quickMixBtn = document.getElementById("quickMixBtn");

const deckCounterEl = document.getElementById("deckCounter");
const studyCardEl = document.getElementById("studyCard");
const stampLeftEl = document.getElementById("stampLeft");
const stampRightEl = document.getElementById("stampRight");
const cardLevelEl = document.getElementById("cardLevel");
const cardGenderEl = document.getElementById("cardGender");
const cardStarBtn = document.getElementById("cardStarBtn");
const cardWordEl = document.getElementById("cardWord");
const cardAnatomyEl = document.getElementById("cardAnatomy");
const blindHintEl = document.getElementById("blindHint");
const cardPlayWordBtn = document.getElementById("cardPlayWord");
const cardPlayExBtn = document.getElementById("cardPlayEx");
const cardRecordBtn = document.getElementById("cardRecordBtn");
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
const confettiLayerEl = document.getElementById("confettiLayer");
const toastEl = document.getElementById("toast");

/* =========================================================
   1. TACTILE MICRO-SFX (0 KB Web Audio) & HAPTICS
   ========================================================= */
let sfxCtx = null;

function haptic(pattern = 12) {
  try {
    if (navigator.vibrate) navigator.vibrate(pattern);
  } catch (_) {}
}

function playSfx(type) {
  if (!state.sfx) return;
  try {
    if (!sfxCtx) sfxCtx = new (window.AudioContext || window.webkitAudioContext)();
    if (sfxCtx.state === "suspended") sfxCtx.resume();
    const t = sfxCtx.currentTime;

    const tone = (f1, f2, start, dur, wave = "sine", vol = 0.065) => {
      const osc = sfxCtx.createOscillator();
      const gain = sfxCtx.createGain();
      osc.type = wave;
      osc.frequency.setValueAtTime(f1, start);
      if (f2) osc.frequency.exponentialRampToValueAtTime(f2, start + dur);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(vol, start + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.001, start + dur);
      osc.connect(gain);
      gain.connect(sfxCtx.destination);
      osc.start(start);
      osc.stop(start + dur + 0.02);
    };

    if (type === "tap") {
      tone(520, 640, t, 0.045, "sine", 0.045);
    } else if (type === "swipeGood") {
      tone(523.25, 659.25, t, 0.08, "triangle", 0.06);
      tone(659.25, 783.99, t + 0.06, 0.1, "sine", 0.06);
    } else if (type === "swipeAgain") {
      tone(320, 250, t, 0.09, "triangle", 0.055);
    } else if (type === "correct") {
      tone(587.33, null, t, 0.09, "triangle", 0.075);
      tone(880, null, t + 0.07, 0.15, "sine", 0.075);
    } else if (type === "wrong") {
      tone(220, 165, t, 0.14, "triangle", 0.075);
    } else if (type === "water") {
      tone(360, 780, t, 0.11, "sine", 0.07);
      tone(540, 960, t + 0.09, 0.1, "sine", 0.05);
    } else if (type === "plant") {
      tone(440, null, t, 0.09, "triangle", 0.065);
      tone(554.37, null, t + 0.07, 0.13, "triangle", 0.065);
    } else if (type === "meow") {
      // Cute gentle cat chirp!
      tone(620, 920, t, 0.08, "sine", 0.065);
      tone(920, 560, t + 0.08, 0.13, "sine", 0.055);
    } else if (type === "sweep") {
      tone(420, 240, t, 0.07, "triangle", 0.05);
      tone(500, 760, t + 0.07, 0.09, "sine", 0.055);
    } else if (type === "fanfare") {
      tone(523.25, null, t, 0.12, "triangle", 0.08);
      tone(659.25, null, t + 0.09, 0.12, "triangle", 0.08);
      tone(783.99, null, t + 0.18, 0.14, "triangle", 0.08);
      tone(1046.5, null, t + 0.27, 0.28, "sine", 0.09);
    }
  } catch (_) {}
}

/* =========================================================
   2. SIMULATED TIME, STORAGE, THEMES & DAILY REWARDS
   ========================================================= */
function nowMs() {
  const offsetDays = (state.progress.garden && state.progress.garden.dayOffset) || 0;
  return Date.now() + offsetDays * 86400000;
}

function dateKeyOffset(daysBack = 0) {
  const d = new Date(nowMs() - daysBack * 86400000);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function diffDays(dateStrA, dateStrB) {
  if (!dateStrA || !dateStrB) return 0;
  const a = new Date(`${dateStrA}T12:00:00Z`).getTime();
  const b = new Date(`${dateStrB}T12:00:00Z`).getTime();
  return Math.round((a - b) / 86400000);
}

function loadProgress() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    const p = JSON.parse(raw);
    state.progress.stars = p.stars || {};
    state.progress.again = p.again || {};
    state.progress.known = p.known || {};
    if (p.daily) state.progress.daily = { ...state.progress.daily, ...p.daily };
    if (p.history) state.progress.history = p.history;
    if (p.garden) {
      const def = defaultGardenState();
      state.progress.garden = {
        ...def,
        ...p.garden,
        dailyGameRewards: p.garden.dailyGameRewards || {},
        plots: p.garden.plots || {},
        unlockedCats: Array.isArray(p.garden.unlockedCats) ? p.garden.unlockedCats : [],
        activeCats: Array.isArray(p.garden.activeCats) ? p.garden.activeCats : [],
        catStates: p.garden.catStates || {},
        messes: Array.isArray(p.garden.messes) ? p.garden.messes : [],
      };
    }
    if (p.theme) state.theme = p.theme;
    else if (p.darkMode) state.theme = "night";
    if (p.lastLightTheme && p.lastLightTheme !== "night") state.lastLightTheme = p.lastLightTheme;
    if (p.size) state.size = p.size;
    if (p.font) state.font = p.font;
    if (typeof p.sfx === "boolean") state.sfx = p.sfx;
    if (typeof p.autoPlay === "boolean") state.autoPlay = p.autoPlay;
  } catch (_) {}

  const today = dateKeyOffset(0);
  if (state.progress.daily.date !== today) {
    state.progress.daily.date = today;
    state.progress.daily.count = 0;
    if (
      state.progress.daily.lastDoneDate &&
      state.progress.daily.lastDoneDate !== dateKeyOffset(1) &&
      state.progress.daily.lastDoneDate !== today
    ) {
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
        theme: state.theme,
        lastLightTheme: state.lastLightTheme,
        size: state.size,
        font: state.font,
        sfx: state.sfx,
        autoPlay: state.autoPlay,
      })
    );
  } catch (_) {}
}

function applyAppearance() {
  document.documentElement.setAttribute("data-theme", state.theme);
  document.documentElement.setAttribute("data-size", state.size);
  document.documentElement.setAttribute("data-font", state.font);
  themeColorMeta.setAttribute("content", THEME_META_COLORS[state.theme] || "#1a5840");
  themeToggleBtn.textContent = state.theme === "night" ? "☀️" : "🌙";

  document.querySelectorAll("#themeSeg .theme-swatch").forEach((b) => {
    b.classList.toggle("active", b.dataset.theme === state.theme);
  });
  document.querySelectorAll("#sizeSeg .seg-btn").forEach((b) => {
    b.classList.toggle("active", b.dataset.size === state.size);
  });
  document.querySelectorAll("#fontSeg .seg-btn").forEach((b) => {
    b.classList.toggle("active", b.dataset.font === state.font);
  });
  document.querySelectorAll("#sfxSeg .seg-btn").forEach((b) => {
    b.classList.toggle("active", (b.dataset.sfx === "on") === state.sfx);
  });
}

function addGardenReward(seeds = 0, water = 0, hearts = 0, food = 0) {
  const g = state.progress.garden;
  g.seeds += seeds;
  g.water += water;
  g.hearts += hearts;
  g.food += food;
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
  g.hearts += 1;
  g.food += 1;
  saveProgress();
  if (window.refreshGardenHud) window.refreshGardenHud();
  return true;
}

function recordDailyPractice() {
  const today = dateKeyOffset(0);
  const d = state.progress.daily;
  if (d.date !== today) {
    d.date = today;
    d.count = 0;
  }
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
    playSfx("fanfare");
    haptic([20, 45, 25]);
    launchConfetti();
    showToast(`🎉 Tagesziel! (${DAILY_GOAL}/${DAILY_GOAL}) · +3 🌱 +3 💧`);
  }
  saveProgress();
  updateDailyUI();
  if (window.refreshGardenHud) window.refreshGardenHud();
}

function updateDailyUI() {
  const d = state.progress.daily;
  const pct = Math.min(100, Math.round((d.count / DAILY_GOAL) * 100));
  dailyCountTextEl.textContent = `${d.count} / ${DAILY_GOAL}`;
  dailyFillEl.style.width = `${pct}%`;
  streakBadgeEl.textContent = `🔥 ${d.streak} ${d.streak === 1 ? "Tag" : "Tage"}`;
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

let toastTimer = null;
function showToast(msg) {
  toastEl.textContent = msg;
  toastEl.classList.remove("hidden");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.add("hidden"), 2500);
}

function escapeHtml(str) {
  return (str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function foldGerman(str) {
  const low = (str || "").toLowerCase();
  const simple = low.replace(/ä/g, "a").replace(/ö/g, "o").replace(/ü/g, "u").replace(/ß/g, "ss");
  const expanded = low.replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").replace(/ß/g, "ss");
  return `${low} ${simple} ${expanded}`;
}

/* =========================================================
   3. SMART FORMATTER + ZERO-MB WORD ANATOMY
   ========================================================= */
function parseGermanWord(item) {
  const raw = (item.w || "").trim();
  const match = raw.match(/^(der|die|das)\s+(.+)$/i);
  if (match && item.g !== "other") {
    const art = match[1].toLowerCase();
    const rest = match[2];
    const commaIdx = rest.indexOf(",");
    if (commaIdx !== -1) {
      return { art, head: rest.slice(0, commaIdx).trim(), plural: rest.slice(commaIdx + 1).trim() };
    }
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
    if (low.endsWith("ung")) return "💡 -ung → immer die";
    if (low.endsWith("heit") || low.endsWith("keit")) return "💡 -heit/-keit → immer die";
    if (low.endsWith("schaft")) return "💡 -schaft → immer die";
    if (low.endsWith("tion") || low.endsWith("sion")) return "💡 -tion/-sion → immer die";
    if (low.endsWith("tät")) return "💡 -tät → immer die";
    if (low.endsWith("ik")) return "💡 -ik → meist die";
    if (low.endsWith("ei") && w.length > 4) return "💡 -ei → meist die";
    if (low.endsWith("ur") && w.length > 4) return "💡 -ur → meist die";
    if (low.endsWith("in") && w.length > 5) return "💡 -in (weiblich) → die";
    if (low.endsWith("e") && w.length > 4) return "💡 -e am Ende → oft die";
  } else if (item.g === "das") {
    if (low.endsWith("chen") || low.endsWith("lein")) return "💡 -chen/-lein → immer das";
    if (low.endsWith("ium") || (low.endsWith("um") && w.length > 4)) return "💡 -ium/-um → meist das";
    if (low.endsWith("ment")) return "💡 -ment → meist das";
    if (low.endsWith("nis")) return "💡 -nis → oft das";
    if (w.startsWith("Ge") && w.length > 5) return "💡 Ge-… → oft das";
    if (low.endsWith("en") && w.length > 5) return "💡 Verb als Nomen (-en) → das";
  } else if (item.g === "der") {
    if (low.endsWith("ismus")) return "💡 -ismus → immer der";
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
      ${plural ? `<span class="plural-part">· Pl. ${escapeHtml(plural)}</span>` : ""}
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

  return parts
    .map((part, idx) =>
      idx === 1 ? `<span class="ex-hl ${item.g}">${escapeHtml(part)}</span>` : escapeHtml(part)
    )
    .join("");
}

/* =========================================================
   4. SILENT AUDIO PRELOADER + MOBILE PLAYER + 🎤 ECHO-STUDIO
   ========================================================= */
function preloadAudio(relPath) {
  if (!relPath || preloadCache.has(relPath)) return;
  try {
    const a = new Audio();
    a.preload = "auto";
    a.src = `./${relPath}`;
    a.load();
    preloadCache.set(relPath, a);
    if (preloadCache.size > 16) {
      const oldestKey = preloadCache.keys().next().value;
      preloadCache.delete(oldestKey);
    }
  } catch (_) {}
}

function clearPlayingBtn() {
  if (activeAudioBtn) {
    activeAudioBtn.classList.remove("playing");
    activeAudioBtn = null;
  }
}

audioPlayer.addEventListener("loadedmetadata", () => {
  audioPlayer.playbackRate = state.slowMode ? 0.8 : 1.0;
});
audioPlayer.addEventListener("ended", clearPlayingBtn);
audioPlayer.addEventListener("error", clearPlayingBtn);

function stopAudio() {
  audioPlayer.pause();
  echoPlayer.pause();
  clearPlayingBtn();
  if ("speechSynthesis" in window) window.speechSynthesis.cancel();
}

function playAudioFile(relPath, fallbackText, btnEl = null) {
  return new Promise((resolve) => {
    clearPlayingBtn();
    audioPlayer.pause();
    echoPlayer.pause();

    if (btnEl) {
      activeAudioBtn = btnEl;
      btnEl.classList.add("playing");
    }

    if (!relPath) {
      fallbackSpeak(fallbackText, () => { clearPlayingBtn(); resolve(); });
      return;
    }

    const finish = () => {
      audioPlayer.removeEventListener("ended", onEnd);
      audioPlayer.removeEventListener("error", onErr);
      clearPlayingBtn();
      resolve();
    };
    const onEnd = () => finish();
    const onErr = () => {
      audioPlayer.removeEventListener("ended", onEnd);
      audioPlayer.removeEventListener("error", onErr);
      fallbackSpeak(fallbackText, () => { clearPlayingBtn(); resolve(); });
    };

    audioPlayer.addEventListener("ended", onEnd);
    audioPlayer.addEventListener("error", onErr);

    audioPlayer.src = `./${relPath}`;
    audioPlayer.currentTime = 0;
    audioPlayer.playbackRate = state.slowMode ? 0.8 : 1.0;
    const p = audioPlayer.play();
    if (p && p.catch) p.catch(() => onErr());
  });
}

function fallbackSpeak(text, done) {
  if (!("speechSynthesis" in window) || !text) { done(); return; }
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = "de-DE";
  u.rate = state.slowMode ? 0.8 : 0.95;
  u.onend = done;
  u.onerror = done;
  window.speechSynthesis.speak(u);
}

function resetEchoState() {
  clearTimeout(recAutoStopTimer);
  if (mediaRecorder && isRecording) {
    try { mediaRecorder.stop(); } catch (_) {}
  }
  if (recStream) {
    recStream.getTracks().forEach((t) => t.stop());
    recStream = null;
  }
  if (lastEchoUrl) {
    URL.revokeObjectURL(lastEchoUrl);
    lastEchoUrl = null;
  }
  isRecording = false;
  cardRecordBtn.classList.remove("recording");
  cardRecordBtn.textContent = "🎤 Nachsprechen (Katja → Du)";
  echoReplayBtn.classList.add("hidden");
  echoStatusEl.classList.add("hidden");
}

async function playEchoComparison() {
  if (!lastEchoUrl || !state.deck.length) return;
  const item = state.deck[state.cardIdx];
  echoStatusEl.classList.remove("hidden");
  echoStatusEl.textContent = "🎧 Vergleich: 1. Katja spricht…";
  await playAudioFile(item.aw, item.w, cardPlayWordBtn);
  await wait(320);

  if (!lastEchoUrl) return;
  echoStatusEl.textContent = "🗣️ Vergleich: 2. Deine Stimme!";
  echoPlayer.src = lastEchoUrl;
  echoPlayer.currentTime = 0;
  echoPlayer.onended = () => {
    echoStatusEl.textContent = "✨ Gut gemacht! Tippe 🔁 zum Nochmal-Vergleichen.";
  };
  try { await echoPlayer.play(); } catch (_) {}
}

async function toggleEchoRecording() {
  if (!state.deck.length) return;
  stopAutoShadow();

  if (isRecording && mediaRecorder) {
    clearTimeout(recAutoStopTimer);
    mediaRecorder.stop();
    return;
  }

  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || typeof MediaRecorder === "undefined") {
    showToast("🎤 Mikrofon wird in diesem Browser leider nicht unterstützt.");
    return;
  }

  try {
    stopAudio();
    recStream = await navigator.mediaDevices.getUserMedia({ audio: true });
    recChunks = [];
    mediaRecorder = new MediaRecorder(recStream);

    mediaRecorder.ondataavailable = (ev) => {
      if (ev.data && ev.data.size > 0) recChunks.push(ev.data);
    };

    mediaRecorder.onstop = () => {
      isRecording = false;
      clearTimeout(recAutoStopTimer);
      if (recStream) {
        recStream.getTracks().forEach((t) => t.stop());
        recStream = null;
      }
      cardRecordBtn.classList.remove("recording");
      cardRecordBtn.textContent = "🎤 Nochmal aufnehmen";

      if (recChunks.length > 0) {
        if (lastEchoUrl) URL.revokeObjectURL(lastEchoUrl);
        const blob = new Blob(recChunks);
        lastEchoUrl = URL.createObjectURL(blob);
        echoReplayBtn.classList.remove("hidden");
        playEchoComparison();
      }
    };

    isRecording = true;
    mediaRecorder.start();
    haptic(15);
    cardRecordBtn.classList.add("recording");
    cardRecordBtn.textContent = "⏹️ Aufnahme stoppen…";
    echoStatusEl.classList.remove("hidden");
    echoStatusEl.textContent = "🎙️ Sprich jetzt laut auf Deutsch! (max. 6 Sek.)";

    recAutoStopTimer = setTimeout(() => {
      if (isRecording && mediaRecorder) mediaRecorder.stop();
    }, 6000);
  } catch (err) {
    showToast("🎤 Bitte erlaube kurz den Mikrofon-Zugriff!");
  }
}

/* =========================================================
   5. TAB 1: SPOTLIGHT & DICTIONARY
   ========================================================= */
function pickSpotlightWord() {
  if (state.vocab.length === 0) { spotlightCardEl.classList.add("hidden"); return; }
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
    if (f === "A1" || f === "A2" || f === "B1") { if (item.lvl !== f) return false; }
    else if (f === "STAR") { if (!state.progress.stars[item.id]) return false; }
    else if (f === "AGAIN") { if (!state.progress.again[item.id]) return false; }
    if (!q) return true;
    return item._search.includes(q);
  });
}

function renderDictionary() {
  renderSpotlight();
  const items = getFilteredDict();
  const shown = items.slice(0, state.dictVisibleCount);

  resultMetaEl.textContent = `${items.length} Wörter`;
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
    const isKnown = Boolean(state.progress.known[item.id]);
    const statusLabel = isAgain ? "🔁 Noch mal" : isKnown ? "✅ Gekonnt" : "";

    const card = document.createElement("article");
    card.className = `word-card g-${item.g}`;
    card.innerHTML = `
      <div class="wc-top">
        <div class="wc-word">${renderGermanWordHtml(item)}${renderAnatomyHtml(item)}</div>
        <div class="wc-badges">
          <span class="lvl-pill">${item.lvl}</span>
          <button class="star-btn ${isStar ? "starred" : ""}" aria-label="Merken">${isStar ? "★" : "☆"}</button>
        </div>
      </div>
      <div class="wc-zh">${escapeHtml(item.zh)}</div>
      ${item.ex ? `<div class="wc-ex">${highlightInExample(item)}</div>` : ""}
      <div class="wc-actions">
        <button class="audio-btn primary play-w"><span class="wave-bars"><i></i><i></i><i></i></span><span>🔊 Wort</span></button>
        ${item.ex ? `<button class="audio-btn play-ex"><span class="wave-bars"><i></i><i></i><i></i></span><span>💬 Satz</span></button>` : ""}
        <span class="status-dot">${statusLabel}</span>
      </div>
    `;

    card.querySelector(".play-w").addEventListener("click", (e) => playAudioFile(item.aw, item.w, e.currentTarget));
    const exBtn = card.querySelector(".play-ex");
    if (exBtn) exBtn.addEventListener("click", (e) => playAudioFile(item.aex, item.ex, e.currentTarget));

    card.querySelector(".star-btn").addEventListener("click", (e) => {
      playSfx("tap");
      toggleStar(item.id);
      const nowStar = Boolean(state.progress.stars[item.id]);
      e.currentTarget.textContent = nowStar ? "★" : "☆";
      e.currentTarget.classList.toggle("starred", nowStar);
    });

    frag.appendChild(card);
  }

  wordListEl.appendChild(frag);
  if (shown.length < items.length) {
    loadMoreBtn.textContent = `Mehr laden (${shown.length} / ${items.length})`;
    loadMoreBtn.classList.remove("hidden");
  } else {
    loadMoreBtn.classList.add("hidden");
  }
}

function toggleStar(id) {
  if (state.progress.stars[id]) delete state.progress.stars[id];
  else state.progress.stars[id] = true;
  saveProgress();
}

/* =========================================================
   6. TAB 2: SMART 5-MIN-MIX, SWIPE CARDS & SHADOWING
   ========================================================= */
function shuffleList(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function startQuickMix() {
  if (!state.vocab.length) return;
  stopAutoShadow();
  resetEchoState();
  playSfx("plant");
  haptic(15);

  const chosen = [];
  const used = new Set();
  const addFrom = (list, maxCount) => {
    for (const item of shuffleList(list)) {
      if (chosen.length >= 15 || maxCount <= 0) break;
      if (used.has(item.id)) continue;
      used.add(item.id);
      chosen.push(item);
      maxCount--;
    }
  };

  addFrom(state.vocab.filter((v) => state.progress.again[v.id]), 5);
  addFrom(state.vocab.filter((v) => state.progress.stars[v.id]), 3);
  addFrom(state.vocab.filter((v) => !state.progress.known[v.id] && v.lvl === "B1"), 7);
  addFrom(state.vocab.filter((v) => !state.progress.known[v.id]), 15);
  addFrom(state.vocab, 15);

  state.deck = shuffleList(chosen);
  state.cardIdx = 0;
  state.revealed = false;
  document.querySelectorAll("#practiceFilterRow .chip").forEach((c) => c.classList.remove("active"));
  renderPracticeCard(true);
  showToast(`⚡ 5-Minuten-Mix geladen (${state.deck.length} smarte Wörter)!`);
}

function buildPracticeDeck(shouldShuffle = false) {
  stopAutoShadow();
  resetEchoState();
  const f = state.deckFilter;
  let list = state.vocab.filter((item) => {
    if (f === "A1" || f === "A2" || f === "B1") return item.lvl === f;
    if (f === "STAR") return Boolean(state.progress.stars[item.id]);
    if (f === "AGAIN") return Boolean(state.progress.again[item.id]);
    return true;
  });
  if (shouldShuffle) list = shuffleList(list);

  state.deck = list;
  state.cardIdx = 0;
  state.revealed = false;
  renderPracticeCard(false);
}

function renderPracticeCard(triggerAutoPlay = false) {
  studyCardEl.style.transform = "";
  studyCardEl.style.opacity = "1";
  stampLeftEl.style.opacity = "0";
  stampRightEl.style.opacity = "0";

  if (state.deck.length === 0) {
    deckCounterEl.textContent = "0 / 0";
    studyCardEl.className = "study-card";
    cardLevelEl.textContent = "—";
    cardGenderEl.textContent = "—";
    cardGenderEl.className = "gender-tag";
    cardWordEl.innerHTML = `<span class="headword">Keine Karten in diesem Stapel 🌱</span>`;
    cardAnatomyEl.innerHTML = "";
    cardWordEl.classList.remove("hidden");
    blindHintEl.classList.add("hidden");
    cardAnswerEl.classList.add("hidden");
    revealBtn.classList.add("hidden");
    cardPlayWordBtn.disabled = true;
    cardPlayExBtn.disabled = true;
    return;
  }

  cardPlayWordBtn.disabled = false;
  const item = state.deck[state.cardIdx];
  cardPlayExBtn.disabled = !item.ex;

  // Preload current word + example + next card word silently for zero lag!
  preloadAudio(item.aw);
  if (item.aex) preloadAudio(item.aex);
  const nextItem = state.deck[(state.cardIdx + 1) % state.deck.length];
  if (nextItem) preloadAudio(nextItem.aw);

  deckCounterEl.textContent = `Karte ${state.cardIdx + 1} / ${state.deck.length}`;
  studyCardEl.className = `study-card g-${item.g}`;
  cardLevelEl.textContent = item.lvl;

  const genderLabels = { der: "der", die: "die", das: "das", other: "Wort" };
  cardGenderEl.textContent = genderLabels[item.g] || "Wort";
  cardGenderEl.className = `gender-tag ${item.g}`;

  const isStar = Boolean(state.progress.stars[item.id]);
  cardStarBtn.textContent = isStar ? "★" : "☆";
  cardStarBtn.classList.toggle("starred", isStar);

  cardWordEl.innerHTML = renderGermanWordHtml(item);
  cardZhEl.textContent = item.zh;
  cardExEl.innerHTML = item.ex ? highlightInExample(item) : "(Kein Beispielsatz)";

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
  if (state.deck.length === 0) return;
  stopAutoShadow();
  resetEchoState();
  state.cardIdx = (state.cardIdx + delta + state.deck.length) % state.deck.length;
  state.revealed = false;
  renderPracticeCard(true);
}

function markCard(kind) {
  if (state.deck.length === 0) return;
  const item = state.deck[state.cardIdx];
  if (kind === "again") {
    state.progress.again[item.id] = true;
    delete state.progress.known[item.id];
    playSfx("swipeAgain");
    haptic(10);
    showToast("🔁 Gespeichert für «Noch mal»");
  } else {
    state.progress.known[item.id] = true;
    delete state.progress.again[item.id];
    playSfx("swipeGood");
    haptic(14);
  }
  recordDailyPractice();
  stepCard(1);
}

// Touch Swiping
let swipeStartX = 0, swipeStartY = 0, isSwiping = false;
studyCardEl.addEventListener("touchstart", (e) => {
  if (state.deck.length === 0 || e.target.closest("button")) return;
  swipeStartX = e.touches[0].clientX;
  swipeStartY = e.touches[0].clientY;
  isSwiping = false;
}, { passive: true });

studyCardEl.addEventListener("touchmove", (e) => {
  if (!swipeStartX || state.deck.length === 0) return;
  const dx = e.touches[0].clientX - swipeStartX;
  const dy = e.touches[0].clientY - swipeStartY;
  if (!isSwiping && Math.abs(dx) > 14 && Math.abs(dx) > Math.abs(dy) * 1.2) {
    isSwiping = true;
    studyCardEl.classList.add("dragging");
  }
  if (!isSwiping) return;
  studyCardEl.style.transform = `translateX(${dx}px) rotate(${dx * 0.045}deg)`;
  stampRightEl.style.opacity = String(Math.min(1, Math.max(0, (dx - 25) / 70)));
  stampLeftEl.style.opacity = String(Math.min(1, Math.max(0, (-dx - 25) / 70)));
}, { passive: true });

studyCardEl.addEventListener("touchend", (e) => {
  if (!isSwiping) { swipeStartX = 0; return; }
  const dx = e.changedTouches[0].clientX - swipeStartX;
  studyCardEl.classList.remove("dragging");
  swipeStartX = 0;
  isSwiping = false;

  if (dx > 85) {
    studyCardEl.style.transform = "translateX(120%) rotate(14deg)";
    studyCardEl.style.opacity = "0";
    setTimeout(() => markCard("known"), 160);
  } else if (dx < -85) {
    studyCardEl.style.transform = "translateX(-120%) rotate(-14deg)";
    studyCardEl.style.opacity = "0";
    setTimeout(() => markCard("again"), 160);
  } else {
    studyCardEl.style.transform = "";
    stampLeftEl.style.opacity = "0";
    stampRightEl.style.opacity = "0";
  }
});

function wait(ms) { return new Promise((r) => setTimeout(r, ms)); }

function stopAutoShadow() {
  state.shadowRunning = false;
  state.shadowRunId++;
  autoShadowBtn.classList.remove("running");
  autoShadowBtn.textContent = "▶️ Auto-Lautlesen";
  shadowStatusEl.classList.add("hidden");
  stopAudio();
}

async function startAutoShadow() {
  if (state.deck.length === 0) return;
  resetEchoState();
  state.shadowRunning = true;
  const myRun = ++state.shadowRunId;
  autoShadowBtn.classList.add("running");
  autoShadowBtn.textContent = "⏹️ Stopp";
  shadowStatusEl.classList.remove("hidden");

  while (state.shadowRunning && myRun === state.shadowRunId) {
    const item = state.deck[state.cardIdx];
    state.revealed = false;
    renderPracticeCard(false);

    shadowStatusEl.textContent = "🎧 Hör das Wort…";
    await playAudioFile(item.aw, item.w, cardPlayWordBtn);
    if (myRun !== state.shadowRunId) break;

    shadowStatusEl.textContent = "🗣️ Sprich das Wort laut nach!";
    await wait(2000);
    if (myRun !== state.shadowRunId) break;

    state.revealed = true;
    renderPracticeCard(false);
    if (item.ex) {
      shadowStatusEl.textContent = "🎧 Hör den Beispielsatz…";
      await playAudioFile(item.aex, item.ex, cardPlayExBtn);
      if (myRun !== state.shadowRunId) break;

      shadowStatusEl.textContent = "🗣️ Sprich den Satz laut nach!";
      await wait(3200);
      if (myRun !== state.shadowRunId) break;
    } else {
      await wait(1600);
      if (myRun !== state.shadowRunId) break;
    }
    state.cardIdx = (state.cardIdx + 1) % state.deck.length;
  }
}

/* =========================================================
   7. TAB 4: 30-DAY HEATMAP & PROGRESS STATS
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
    cell.title = `${shortDate}: ${count} Wörter`;
    cell.addEventListener("click", () => {
      playSfx("tap");
      heatmapTipEl.textContent = `${shortDate} — ${count} Wörter`;
    });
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
        <div class="bar-item-top">
          <span>Niveau ${lvl}</span>
          <span>${known} / ${total} (${pct}%)</span>
        </div>
        <div class="bar-track"><div class="bar-fill" style="width:${pct}%"></div></div>
      </div>
    `;
  }

  const plantedCount = Object.keys(g.plots || {}).length;
  const catCount = (g.unlockedCats || []).length;
  html += `
    <div style="display:flex;flex-wrap:wrap;gap:12px;margin-top:6px;font-size:0.84rem;font-weight:700;color:var(--muted);">
      <span>⭐ Merkliste: ${starCount}</span>
      <span>🔁 Noch mal: ${againCount}</span>
      <span>🌻 Garten: ${plantedCount}</span>
      <span>🐾 Katzen: ${catCount}/10</span>
    </div>
  `;
  statsBarsEl.innerHTML = html;
}

/* =========================================================
   8. SHARED BRIDGE FOR garden.js
   ========================================================= */
window.WB = {
  state,
  isNight: () => state.theme === "night",
  nowMs,
  todayKey: () => dateKeyOffset(0),
  diffDays,
  playSfx,
  haptic,
  saveProgress,
  addGardenReward,
  hasClaimedDailyGame,
  claimDailyGameReward,
  recordDailyPractice,
  showToast,
  launchConfetti,
  escapeHtml,
  parseGermanWord,
  getWordAnatomy,
  renderAnatomyHtml,
  renderGermanWordHtml,
  highlightInExample,
  preloadAudio,
  playAudioFile,
  stopAudio,
  renderStats,
};

/* =========================================================
   9. EVENTS & BOOTSTRAP
   ========================================================= */
document.querySelectorAll(".nav-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    playSfx("tap");
    stopAutoShadow();
    resetEchoState();
    const tab = btn.dataset.tab;
    document.querySelectorAll(".nav-btn").forEach((b) => b.classList.toggle("active", b === btn));
    document.querySelectorAll(".tab-view").forEach((v) => v.classList.toggle("active", v.id === `view-${tab}`));

    if (tab === "dict") renderDictionary();
    else if (tab === "practice") {
      if (state.deck.length === 0) buildPracticeDeck(false);
      else renderPracticeCard(false);
    } else if (tab === "garden") {
      if (window.refreshGardenHud) window.refreshGardenHud();
    } else if (tab === "stats") renderStats();
  });
});

speedToggleBtn.addEventListener("click", () => {
  playSfx("tap");
  state.slowMode = !state.slowMode;
  speedToggleBtn.querySelector("span").textContent = state.slowMode ? "🐢" : "🐇";
  speedLabelEl.textContent = state.slowMode ? "0.8×" : "1.0×";
  speedToggleBtn.classList.toggle("slow", state.slowMode);
  audioPlayer.playbackRate = state.slowMode ? 0.8 : 1.0;
  showToast(state.slowMode ? "🐢 Langsames Tempo (0.8×)" : "🐇 Normales Tempo (1.0×)");
});

themeToggleBtn.addEventListener("click", () => {
  playSfx("tap");
  if (state.theme === "night") {
    state.theme = state.lastLightTheme || "forest";
  } else {
    state.lastLightTheme = state.theme;
    state.theme = "night";
  }
  applyAppearance();
  saveProgress();
});

document.querySelectorAll("#themeSeg .theme-swatch").forEach((btn) => {
  btn.addEventListener("click", () => {
    playSfx("tap");
    state.theme = btn.dataset.theme;
    if (state.theme !== "night") state.lastLightTheme = state.theme;
    applyAppearance();
    saveProgress();
  });
});

document.querySelectorAll("#sizeSeg .seg-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    playSfx("tap");
    state.size = btn.dataset.size;
    applyAppearance();
    saveProgress();
  });
});

document.querySelectorAll("#fontSeg .seg-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    playSfx("tap");
    state.font = btn.dataset.font;
    applyAppearance();
    saveProgress();
  });
});

document.querySelectorAll("#sfxSeg .seg-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    state.sfx = btn.dataset.sfx === "on";
    applyAppearance();
    saveProgress();
    if (state.sfx) playSfx("correct");
  });
});

spotNextBtn.addEventListener("click", () => { playSfx("tap"); pickSpotlightWord(); });
spotPlayWordBtn.addEventListener("click", (e) => {
  if (state.spotlightItem) playAudioFile(state.spotlightItem.aw, state.spotlightItem.w, e.currentTarget);
});
spotPlayExBtn.addEventListener("click", (e) => {
  if (state.spotlightItem) playAudioFile(state.spotlightItem.aex, state.spotlightItem.ex, e.currentTarget);
});

searchInput.addEventListener("input", () => {
  state.dictQuery = searchInput.value;
  state.dictVisibleCount = PAGE_SIZE;
  clearSearchBtn.classList.toggle("hidden", !state.dictQuery);
  renderDictionary();
});

clearSearchBtn.addEventListener("click", () => {
  searchInput.value = "";
  state.dictQuery = "";
  clearSearchBtn.classList.add("hidden");
  renderDictionary();
  searchInput.focus();
});

document.querySelectorAll("#dictFilterRow .chip").forEach((chip) => {
  chip.addEventListener("click", () => {
    playSfx("tap");
    document.querySelectorAll("#dictFilterRow .chip").forEach((c) => c.classList.toggle("active", c === chip));
    state.dictFilter = chip.dataset.filter;
    state.dictVisibleCount = PAGE_SIZE;
    renderDictionary();
  });
});

loadMoreBtn.addEventListener("click", () => {
  state.dictVisibleCount += PAGE_SIZE;
  renderDictionary();
});

quickMixBtn.addEventListener("click", startQuickMix);

document.querySelectorAll("#practiceFilterRow .chip").forEach((chip) => {
  chip.addEventListener("click", () => {
    playSfx("tap");
    document.querySelectorAll("#practiceFilterRow .chip").forEach((c) => c.classList.toggle("active", c === chip));
    state.deckFilter = chip.dataset.deck;
    buildPracticeDeck(false);
  });
});

function syncPracticeToggles() {
  autoPlayToggleBtn.textContent = state.autoPlay ? "⚡ Auto-Ton: AN" : "⚡ Auto-Ton: AUS";
  autoPlayToggleBtn.classList.toggle("active", state.autoPlay);
  blindToggleBtn.classList.toggle("active", state.blindMode);
}

autoPlayToggleBtn.addEventListener("click", () => {
  playSfx("tap");
  state.autoPlay = !state.autoPlay;
  syncPracticeToggles();
  saveProgress();
  showToast(state.autoPlay ? "⚡ Neue Karten sprechen automatisch!" : "⚡ Auto-Ton ausgeschaltet");
});

blindToggleBtn.addEventListener("click", () => {
  playSfx("tap");
  state.blindMode = !state.blindMode;
  syncPracticeToggles();
  renderPracticeCard(false);
});

shuffleBtn.addEventListener("click", () => {
  playSfx("tap");
  buildPracticeDeck(true);
  showToast("🔀 Karten gemischt!");
});

autoShadowBtn.addEventListener("click", () => {
  if (state.shadowRunning) stopAutoShadow();
  else startAutoShadow();
});

cardPlayWordBtn.addEventListener("click", (e) => {
  if (!state.deck.length) return;
  const item = state.deck[state.cardIdx];
  playAudioFile(item.aw, item.w, e.currentTarget);
});

cardPlayExBtn.addEventListener("click", (e) => {
  if (!state.deck.length) return;
  const item = state.deck[state.cardIdx];
  playAudioFile(item.aex, item.ex, e.currentTarget);
});

cardRecordBtn.addEventListener("click", toggleEchoRecording);
echoReplayBtn.addEventListener("click", playEchoComparison);

revealBtn.addEventListener("click", () => { playSfx("tap"); state.revealed = true; renderPracticeCard(false); });
blindHintEl.addEventListener("click", () => { playSfx("tap"); state.revealed = true; renderPracticeCard(false); });
cardStarBtn.addEventListener("click", () => {
  if (!state.deck.length) return;
  playSfx("tap");
  toggleStar(state.deck[state.cardIdx].id);
  renderPracticeCard(false);
});

document.getElementById("prevCardBtn").addEventListener("click", () => { playSfx("tap"); stepCard(-1); });
document.getElementById("nextCardBtn").addEventListener("click", () => { playSfx("tap"); stepCard(1); });
document.getElementById("markAgainBtn").addEventListener("click", () => markCard("again"));
document.getElementById("markKnownBtn").addEventListener("click", () => markCard("known"));

document.getElementById("exportProgressBtn").addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(JSON.stringify(state.progress));
    playSfx("correct");
    showToast("📋 Backup in Zwischenablage kopiert!");
  } catch (_) {
    showToast("⚠️ Kopieren nicht möglich.");
  }
});

document.getElementById("importProgressBtn").addEventListener("click", () => {
  const pasted = prompt("Füge hier deinen kopierten Backup-Text ein:");
  if (!pasted) return;
  try {
    const parsed = JSON.parse(pasted);
    state.progress.stars = parsed.stars || {};
    state.progress.again = parsed.again || {};
    state.progress.known = parsed.known || {};
    if (parsed.daily) state.progress.daily = { ...state.progress.daily, ...parsed.daily };
    if (parsed.history) state.progress.history = parsed.history;
    if (parsed.garden) state.progress.garden = { ...defaultGardenState(), ...parsed.garden };
    saveProgress();
    updateDailyUI();
    renderStats();
    if (window.refreshGardenHud) window.refreshGardenHud();
    playSfx("fanfare");
    showToast("✅ Backup erfolgreich geladen!");
  } catch (_) {
    showToast("❌ Ungültiger Backup-Text.");
  }
});

document.getElementById("resetProgressBtn").addEventListener("click", () => {
  if (confirm("Wirklich deinen gesamten Lernstand & Garten zurücksetzen?")) {
    state.progress = {
      stars: {},
      again: {},
      known: {},
      daily: { date: dateKeyOffset(0), count: 0, streak: 0, lastDoneDate: "" },
      history: {},
      garden: defaultGardenState(),
    };
    saveProgress();
    updateDailyUI();
    renderStats();
    if (window.refreshGardenHud) window.refreshGardenHud();
    showToast("🗑️ Fortschritt zurückgesetzt.");
  }
});

if (navigator.storage && navigator.storage.persist) {
  navigator.storage.persist().catch(() => {});
}

async function init() {
  loadProgress();
  applyAppearance();
  syncPracticeToggles();
  updateDailyUI();

  try {
    const res = await fetch("./vocab.json");
    if (!res.ok) throw new Error("vocab.json not found");
    const data = await res.json();
    state.vocab = data.map((item) => ({
      ...item,
      _search: `${foldGerman(item.w)} ${(item.zh || "").toLowerCase()} ${foldGerman(item.ex)}`,
    }));
    totalCountEl.textContent = `${state.vocab.length} Wörter · A1–B1`;
    pickSpotlightWord();
    renderDictionary();
    buildPracticeDeck(false);
    if (window.initGardenModule) window.initGardenModule();
  } catch (err) {
    totalCountEl.textContent = "Setup nötig";
    wordListEl.innerHTML = `
      <div class="empty-state">
        <strong>Noch keine <code>vocab.json</code> gefunden!</strong><br/><br/>
        Starte <code>python build_vocab.py</code> und öffne die Seite über
        <code>python -m http.server 8000</code> oder GitHub Pages.
      </div>
    `;
  }
}

init();