/* =========================================================
   GARDEN.JS — v7.5 Living Pixel Garden + Realistic Pet Care
   3 Meal Slots (Morgen / Nachmittag / Abend) | Wilted & Unhappy
   Standalone 1-Portion Bowls | 10s Idle Auto-Pan | defLang Sync
   ========================================================= */
(function () {
  const G = window.GART;
  const gardenViewEl = document.getElementById("view-garden");
  const gardenViewport = document.getElementById("gardenViewport");
  const gardenCanvas = document.getElementById("gardenCanvas");
  const gCtx = gardenCanvas.getContext("2d");
  gCtx.imageSmoothingEnabled = false;

  // Garden UI Elements (Clean 2-Resource HUD: ❤️ + 🌱)
  const heartCountPill = document.getElementById("heartCountPill");
  const seedCountPill = document.getElementById("seedCountPill");
  const gardenWeatherPill = document.getElementById("gardenWeatherPill");
  const gardenSeasonPill = document.getElementById("gardenSeasonPill");
  const panHintPill = document.getElementById("panHintPill");
  const gardenQuickBubble = document.getElementById("gardenQuickBubble");
  const exitFullscreenBtn = document.getElementById("exitFullscreenBtn");

  const openCatRosterBtn = document.getElementById("openCatRosterBtn");
  const activeCatsBadge = document.getElementById("activeCatsBadge");
  const gardenMusicBtn = document.getElementById("gardenMusicBtn");
  const weatherToggleBtn = document.getElementById("weatherToggleBtn");
  const cleanAllMessBtn = document.getElementById("cleanAllMessBtn");
  const messCountBadge = document.getElementById("messCountBadge");
  const gardenFullscreenBtn = document.getElementById("gardenFullscreenBtn");
  const gardenPanel = document.getElementById("gardenPanel");

  const catRosterModal = document.getElementById("catRosterModal");
  const closeCatRosterBtn = document.getElementById("closeCatRosterBtn");
  const catRosterTitle = document.getElementById("catRosterTitle");
  const catRosterBody = document.getElementById("catRosterBody");

  // Tab 3 Spiele Elements
  const gamesNavDot = document.getElementById("gamesNavDot");
  const gamePosRow = document.getElementById("gamePosRow");
  const gameUnitRow = document.getElementById("gameUnitRow");
  const gameModal = document.getElementById("gameModal");
  const gameModalTitle = document.getElementById("gameModalTitle");
  const gameModalProg = document.getElementById("gameModalProg");
  const gameModalCombo = document.getElementById("gameModalCombo");
  const gameModalBar = document.getElementById("gameModalBar");
  const gameModalBody = document.getElementById("gameModalBody");
  const closeGameModalBtn = document.getElementById("closeGameModalBtn");

  // Camera & Runtime World State
  let viewW = 300;
  let camX = 160;
  let camVel = 0;
  let camInitialized = false;
  let rafId = null;
  let lastFrame = performance.now();
  let lastGardenInteractMs = performance.now();
  let autoPanDir = 1;
  let autoPanPauseT = 0;

  let selectedPlotKey = null;
  let selectedCatId = null;
  let gameUnitOpen = false;
  let gamePosOpen = false;
  let gTime = 0;
  let boopCooldown = 0;
  let lastHarmony = 100;
  let rainbowT = 0;
  let nextPlantCalloutT = 6.5;

  const catActors = {};
  const yarnBalls = [];
  const particles = [];
  const plantBubbles = [];
  const soapBubbles = [];

  const clouds = [
    { x: 30, y: 12, w: 38, speed: 3.1 },
    { x: 180, y: 8, w: 46, speed: 2.4 },
    { x: 350, y: 18, w: 34, speed: 3.8 },
    { x: 520, y: 11, w: 42, speed: 2.8 },
  ];

  const skyBirds = [
    { x: 60, y: 22, speed: 14, phase: 0, color: "#3b4c63" },
    { x: 240, y: 31, speed: 11, phase: 2.2, color: "#4e637d" },
    { x: 430, y: 17, speed: 17, phase: 4.1, color: "#2d3b4e" },
  ];

  const butterflies = [
    { x: 190, y: 130, phase: 0.4, color: "#ffe066" },
    { x: 350, y: 178, phase: 2.6, color: "#ff9ebb" },
    { x: 475, y: 142, phase: 4.5, color: "#9ee5ff" },
  ];

  const dragonflies = [
    { x: 75, y: 138, tx: 95, ty: 150, timer: 2.0, phase: 0.5 },
    { x: 52, y: 196, tx: 88, ty: 190, timer: 3.2, phase: 2.7 },
  ];

  const sakuraPetals = Array.from({ length: 18 }, (_, i) => ({
    x: (i * 37) % G.WORLD_W,
    y: (i * 23) % G.WORLD_H,
    sx: 10 + (i % 4) * 3.2,
    sy: 11 + (i % 3) * 3.8,
    phase: i * 1.1,
  }));

  const frog = { hop: 0, hopV: 0, ducking: false };
  const bunny = { active: false, x: 270, y: 182, tx: 270, ty: 182, facing: 1, mode: "nibble", timer: 4 };
  const hedgehog = { active: false, x: 430, y: 226, vx: -7, facing: -1, curled: false, curlT: 0 };
  const duck = { active: false, x: 66, y: 152, tx: 88, ty: 194, facing: 1, timer: 3 };
  const fox = { active: false, x: 180, y: 102, tx: 460, ty: 104, facing: 1, mode: "walk", timer: 5 };
  const postmanBird = { active: false, x: -20, y: 58, tx: 260, ty: 72, facing: 1, perched: false, timer: 18, rewardReady: true };
  const ladybug = { x: 240, y: 215, vx: 4.5, vy: 1.5 };

  let shootingStar = null;
  let nextStarTimer = 7;

  function getGarden() { return window.WB.state.progress.garden; }
  function getMaxCats() { return Math.max(1, Math.min(10, window.WB.state.maxCats || 5)); }

  function getWordDef(item, requireWord = false) {
    if (!item) return "";
    const mode = (window.WB && window.WB.state && window.WB.state.defLang) || "zh";
    const zh = (item.zh || "").trim();
    const en = (item.en || "").trim();
    if (mode === "en") {
      if (en) return en;
      return (!requireWord && item.exz) ? "" : zh;
    }
    if (mode === "both") {
      return (zh && en) ? `${zh} · ${en}` : (zh || en);
    }
    return zh || en;
  }

  /* =========================================================
     1. SQUARE-PIXEL CANVAS, PANORAMIC CAMERA & 0-KB MUSIC BOX
     ========================================================= */
  function syncCanvasResolution() {
    if (!gardenViewport) return;
    const rect = gardenViewport.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const aspect = rect.width / rect.height;
    viewW = Math.max(140, Math.min(G.WORLD_W, Math.round(G.WORLD_H * aspect)));
    if (gardenCanvas.width !== viewW * 2 || gardenCanvas.height !== G.WORLD_H * 2) {
      gardenCanvas.width = viewW * 2;
      gardenCanvas.height = G.WORLD_H * 2;
      gCtx.imageSmoothingEnabled = false;
    }
    const maxCam = Math.max(0, G.WORLD_W - viewW);
    if (!camInitialized) {
      camX = Math.max(0, Math.min(maxCam, Math.round((G.WORLD_W - viewW) * 0.5)));
      camInitialized = true;
    } else {
      camX = Math.max(0, Math.min(maxCam, camX));
    }
    panHintPill.classList.toggle("hidden", maxCam < 20);
  }

  window.addEventListener("resize", () => {
    if (gardenViewEl && gardenViewEl.classList.contains("active")) syncCanvasResolution();
  });

  function startGardenLoop() {
    if (rafId !== null) return;
    if (!gardenViewEl || !gardenViewEl.classList.contains("active") || document.visibilityState !== "visible") return;
    syncCanvasResolution();
    lastFrame = performance.now();
    rafId = requestAnimationFrame(gardenLoop);
  }

  function stopGardenLoop() {
    if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
  }

  // Cozy 0-KB Web Audio Music Box (Pentatonic Cmaj7 / Fmaj7 chimes)
  const GARDEN_NOTES = [261.63, 329.63, 392.0, 493.88, 349.23, 440.0, 523.25, 392.0, 293.66, 349.23, 440.0, 392.0];
  let musicTimer = null;
  let musicStep = 0;
  let musicDuckUntil = 0;

  function syncGardenMusicBtn() {
    if (!gardenMusicBtn || !window.WB) return;
    const on = Boolean(window.WB.state.gardenMusic);
    gardenMusicBtn.classList.toggle("music-on", on);
    gardenMusicBtn.textContent = on ? "🎶" : "🎵";
  }

  function playCozyChimeNote() {
    if (!window.WB || !window.WB.state.gardenMusic) return;
    if (!gardenViewEl || !gardenViewEl.classList.contains("active") || document.visibilityState !== "visible") return;
    if (performance.now() < musicDuckUntil) return;
    try {
      const ctx = window.WB.ensureSfxContext();
      if (!ctx) return;
      if (ctx.state !== "running") {
        ctx.resume().catch(() => {});
        return;
      }
      const now = ctx.currentTime;
      const freq = GARDEN_NOTES[musicStep % GARDEN_NOTES.length];
      const idx = musicStep++;

      const filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(1150, now);
      filter.connect(ctx.destination);

      const playVoice = (f, wave, peak, dur) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = wave;
        osc.frequency.setValueAtTime(f, now);
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(peak, now + 0.07);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
        osc.connect(gain);
        gain.connect(filter);
        osc.start(now);
        osc.stop(now + dur + 0.04);
      };

      playVoice(freq, idx % 4 === 0 ? "triangle" : "sine", 0.048, 1.35);
      if (idx % 4 === 0) playVoice(freq * 0.5, "sine", 0.028, 1.8);
    } catch (_) {}
  }

  function startGardenMusic() {
    syncGardenMusicBtn();
    if (!window.WB || !window.WB.state.gardenMusic) return;
    try {
      const ctx = window.WB.ensureSfxContext(true);
      if (ctx && ctx.state !== "running") ctx.resume().catch(() => {});
    } catch (_) {}
    if (musicTimer !== null) return;
    setTimeout(playCozyChimeNote, 120);
    musicTimer = setInterval(playCozyChimeNote, 820);
  }

  function stopGardenMusic() {
    if (musicTimer !== null) {
      clearInterval(musicTimer);
      musicTimer = null;
    }
  }

  window.duckGardenMusic = function (ms = 3200) {
    musicDuckUntil = Math.max(musicDuckUntil, performance.now() + ms);
  };

  if (gardenMusicBtn) {
    gardenMusicBtn.addEventListener("click", () => {
      if (!window.WB) return;
      window.WB.state.gardenMusic = !window.WB.state.gardenMusic;
      window.WB.saveProgress();
      syncGardenMusicBtn();
      if (window.WB.state.gardenMusic) {
        musicDuckUntil = 0;
        startGardenMusic();
        playCozyChimeNote();
        window.WB.showToast("🎶 Garten-Musikbox AN");
      } else {
        stopGardenMusic();
        window.WB.showToast("🎵 Garten-Musikbox AUS");
      }
    });
  }

  window.onGardenTabActiveChange = function (isActive) {
    if (isActive) {
      lastGardenInteractMs = performance.now();
      syncCanvasResolution();
      startGardenLoop();
      startGardenMusic();
    } else {
      stopGardenLoop();
      stopGardenMusic();
    }
  };

  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") {
      lastGardenInteractMs = performance.now();
      startGardenLoop();
      if (gardenViewEl && gardenViewEl.classList.contains("active")) startGardenMusic();
    } else {
      stopGardenLoop();
      stopGardenMusic();
    }
  });

  /* =========================================================
     2. SAFE GROUND CLAMPING, GROUNDED HOP & MAX-3 BUBBLES
     ========================================================= */
  function clampCatPosition(x, y) {
    const minX = 144;
    const maxX = 616;
    const minY = G.MEADOW_Y + 14;
    const maxY = G.WORLD_H - 12;
    return {
      x: Math.max(minX, Math.min(maxX, x)),
      y: Math.max(minY, Math.min(maxY, y)),
    };
  }

  function hopActor(actor, power = 44) {
    if (!actor || actor.hopY > 1) return;
    actor.hopV = Math.min(48, power);
  }

  function countActiveBubbles() {
    let n = plantBubbles.length;
    for (const id of Object.keys(catActors)) {
      if (catActors[id] && catActors[id].bubbleT > 0 && catActors[id].bubble) n++;
    }
    return n;
  }

  function evictOldestBubbleIfFull() {
    if (countActiveBubbles() < 3) return;
    if (plantBubbles.length > 0) { plantBubbles.shift(); return; }
    let oldestId = null, lowestT = Infinity;
    for (const [id, a] of Object.entries(catActors)) {
      if (a && a.bubbleT > 0 && a.bubbleT < lowestT) { lowestT = a.bubbleT; oldestId = id; }
    }
    if (oldestId) { catActors[oldestId].bubbleT = 0; catActors[oldestId].bubble = ""; }
  }

  function sayQuietly(actor, text, force = false) {
    if (!force && (actor.bubbleCd > 0 || countActiveBubbles() >= 3)) return;
    if (force) evictOldestBubbleIfFull();
    actor.bubble = text;
    actor.bubbleT = 2.6;
    actor.bubbleCd = force ? 8 : 16 + Math.random() * 8;
  }

  function spawnPlantBubble(col, row, wordObj) {
    if (countActiveBubbles() >= 3 || !wordObj) return;
    const { art, head } = window.WB.parseGermanWord(wordObj);
    const shortTxt = (art ? `${art} ${head}` : head).slice(0, 18);
    plantBubbles.push({
      x: G.MEADOW_X + col * G.CELL_W + G.CELL_W / 2,
      y: G.MEADOW_Y + row * G.CELL_H + G.CELL_H - 7,
      text: shortTxt,
      wordObj,
      life: 3.4,
    });
  }

  /* =========================================================
     3. REALISTIC 3-MEAL CARE, CONSEQUENCES, FRIENDSHIPS & DIARY
     ========================================================= */
  function getCurrentMealSlot() {
    const hr = new Date(window.WB.nowMs()).getHours();
    if (hr >= 5 && hr < 12) return { key: "m", label: "🌅 Morgen", nextLabel: "☀️ Nachmittag" };
    if (hr >= 12 && hr < 18) return { key: "a", label: "☀️ Nachmittag", nextLabel: "🌙 Abend" };
    return { key: "n", label: "🌙 Abend", nextLabel: "🌅 Morgen" };
  }

  function ensureCatState(catId) {
    const g = getGarden();
    const today = window.WB.todayKey();
    if (!g.catStates[catId]) {
      g.catStates[catId] = {
        lastFedDate: today, feedsToday: 0, feedsDate: today,
        fedSlotsToday: { m: false, a: false, n: false },
        unhappy: false, leftGarden: false, lastMessDate: "", lastPenaltyDate: "",
      };
    }
    const cs = g.catStates[catId];
    if (!cs.fedSlotsToday || cs.feedsDate !== today) {
      cs.feedsDate = today;
      cs.fedSlotsToday = { m: false, a: false, n: false };
      cs.feedsToday = 0;
    } else {
      cs.feedsToday = ["m", "a", "n"].filter((k) => Boolean(cs.fedSlotsToday[k])).length;
    }
    return cs;
  }

  function pairKey(a, b) { return a < b ? `${a}|${b}` : `${b}|${a}`; }

  function addFriendship(a, b) {
    const g = getGarden();
    if (!g.friendships) g.friendships = {};
    const k = pairKey(a, b);
    const prev = g.friendships[k] || 0;
    g.friendships[k] = prev + 1;
    if (prev < 3 && g.friendships[k] >= 3) {
      const ca = G.CAT_CATALOG.find((c) => c.id === a);
      const cb = G.CAT_CATALOG.find((c) => c.id === b);
      if (ca && cb) {
        logCatDiary(a, `💞 Beste Freunde mit ${cb.name}!`);
        logCatDiary(b, `💞 Beste Freunde mit ${ca.name}!`);
        window.WB.showToast(`💞 ${ca.name} & ${cb.name} sind jetzt beste Freunde!`);
      }
    }
    window.WB.saveProgress();
  }

  function getBestFriendName(catId) {
    const g = getGarden();
    let bestId = null, bestPts = 2;
    for (const [k, pts] of Object.entries(g.friendships || {})) {
      if (pts > bestPts && k.includes(catId)) {
        const [a, b] = k.split("|");
        if (a === catId || b === catId) { bestPts = pts; bestId = a === catId ? b : a; }
      }
    }
    if (!bestId) return "";
    const info = G.CAT_CATALOG.find((c) => c.id === bestId);
    return info ? info.name : "";
  }

  function logCatDiary(catId, entry) {
    const g = getGarden();
    if (!g.catDiary) g.catDiary = {};
    if (!Array.isArray(g.catDiary[catId])) g.catDiary[catId] = [];
    if (g.catDiary[catId][0] === entry) return;
    g.catDiary[catId].unshift(entry);
    if (g.catDiary[catId].length > 4) g.catDiary[catId].length = 4;
  }

  function syncYarnBalls() {
    const g = getGarden();
    const validKeys = new Set();
    for (const [key, plot] of Object.entries(g.plots || {})) {
      if (plot.type !== "yarn") continue;
      validKeys.add(key);
      if (!yarnBalls.some((b) => b.key === key)) {
        const [c, r] = key.split(",").map(Number);
        yarnBalls.push({
          key,
          x: G.MEADOW_X + c * G.CELL_W + G.CELL_W / 2 + 6,
          y: G.MEADOW_Y + r * G.CELL_H + G.CELL_H - 6,
          vx: 0, vy: 0, angle: 0,
        });
      }
    }
    for (let i = yarnBalls.length - 1; i >= 0; i--) {
      if (!validKeys.has(yarnBalls[i].key)) yarnBalls.splice(i, 1);
    }
  }

  function computeAtmosphereScore() {
    const g = getGarden();
    let score = 65;
    const plots = Object.values(g.plots || {});
    const blooming = plots.filter((p) => p.isPlant && p.stage >= 2 && !p.wilted).length;
    const toys = plots.filter((p) => !p.isPlant).length;
    score += Math.min(24, blooming * 5);
    score += Math.min(15, toys * 4);
    for (const id of g.activeCats || []) {
      const m = getCatMood(id).key;
      if (m === "ecstatic" || m === "happy") score += 4;
      if (m === "cranky") score -= 10;
    }
    score -= (g.messes || []).length * 14;
    return Math.max(0, Math.min(100, Math.round(score)));
  }

  function spawnMessNear(x, y, kind) {
    const g = getGarden();
    if (g.messes.length >= 12) return;
    g.messes.push({
      id: `m_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      x: Math.max(G.MEADOW_X + 14, Math.min(G.MEADOW_X + G.COLS * G.CELL_W - 14, Math.round(x))),
      y: Math.max(G.MEADOW_Y + 18, Math.min(G.WORLD_H - 16, Math.round(y))),
      kind: kind || (Math.random() < 0.58 ? "poop" : "pee"),
    });
  }

  function getCatMood(catId) {
    const cs = ensureCatState(catId);
    const slot = getCurrentMealSlot();
    const unfedDays = Math.max(0, window.WB.diffDays(window.WB.todayKey(), cs.lastFedDate));
    if (cs.leftGarden) return { key: "left", label: "🏠 Heimgegangen", unfedDays };
    if (cs.unhappy) return { key: "cranky", label: "😿 Traurig (Aufmuntern!)", unfedDays };
    if (cs.feedsToday >= 3) return { key: "ecstatic", label: "✨ Superglücklich (3/3)", unfedDays: 0 };
    if (unfedDays >= 1) return { key: "cranky", label: "😾 Hungrig & grantig!", unfedDays };
    if (cs.fedSlotsToday[slot.key]) return { key: "happy", label: `😻 ${slot.label} satt (${cs.feedsToday}/3)`, unfedDays: 0 };
    return { key: "hungry", label: `🐟 Wartet auf ${slot.label}`, unfedDays };
  }

  function createCatActor(catId) {
    const cs = ensureCatState(catId);
    const baseHunger = cs.feedsToday >= 3 ? 100 : cs.feedsToday === 2 ? 85 : cs.feedsToday === 1 ? 68 : 34;
    return {
      x: G.MEADOW_X + 40 + Math.random() * (G.COLS * G.CELL_W - 80),
      y: G.MEADOW_Y + 34 + Math.random() * (G.ROWS * G.CELL_H - 56),
      facing: Math.random() < 0.5 ? 1 : -1,
      mode: "sit", phase: "act", goal: null, toyKey: null,
      timer: 4 + Math.random() * 5,
      hunger: baseHunger, energy: cs.unhappy ? 18 : 50 + Math.random() * 42, fun: cs.unhappy ? 18 : 45 + Math.random() * 40,
      hopY: 0, hopV: 0, blinkT: 2 + Math.random() * 4,
      bubble: "", bubbleT: 0, bubbleCd: 4 + Math.random() * 8,
    };
  }

  function syncDailyGardenLifecycle() {
    const g = getGarden();
    const now = window.WB.nowMs();
    const today = window.WB.todayKey();
    let changed = false;

    let expiredCount = 0;
    for (const [k, plot] of Object.entries(g.plots || {})) {
      const [c, r] = k.split(",").map(Number);
      if (r >= G.ROWS || c >= G.COLS || plot.type === "cat") {
        delete g.plots[k]; g.seeds += 2; changed = true; continue;
      }
      const cat = G.GARDEN_CATALOG.find((x) => x.type === plot.type);
      if (!cat || !cat.isFlower) continue;
      if (!plot.plantedAt) { plot.plantedAt = now; changed = true; continue; }
      if (now - plot.plantedAt >= G.FLOWER_TTL_MS) { delete g.plots[k]; expiredCount++; changed = true; }
    }
    if (expiredCount > 0) window.WB.showToast(`🥀 ${expiredCount} Blume(n) nach 2 Tagen verblüht!`);

    const leavingNames = [];
    for (const catId of [...(g.activeCats || [])]) {
      const cs = ensureCatState(catId);
      const unfedDays = Math.max(0, window.WB.diffDays(today, cs.lastFedDate));
      if (unfedDays >= 2) {
        cs.leftGarden = true;
        g.activeCats = g.activeCats.filter((id) => id !== catId);
        delete catActors[catId];
        const info = G.CAT_CATALOG.find((c) => c.id === catId);
        if (info) leavingNames.push(info.name);
        spawnMessNear(G.MEADOW_X + 60 + Math.random() * 220, G.MEADOW_Y + 40 + Math.random() * 90, "poop");
        changed = true;
      } else if (unfedDays === 1 && cs.lastPenaltyDate !== today) {
        cs.lastPenaltyDate = today;
        if (cs.lastMessDate !== today) {
          const act = catActors[catId];
          const mx = act ? act.x + (Math.random() - 0.5) * 32 : G.MEADOW_X + 40 + Math.random() * 260;
          const my = act ? act.y + 8 + (Math.random() - 0.5) * 16 : G.MEADOW_Y + 30 + Math.random() * 110;
          spawnMessNear(mx, my, "poop");
          cs.lastMessDate = today;
        }
        const healthyFlowers = Object.values(g.plots || {}).filter((p) => p.isPlant && p.stage >= 2 && !p.wilted);
        if (healthyFlowers.length > 0 && Math.random() < 0.55) {
          const victim = healthyFlowers[Math.floor(Math.random() * healthyFlowers.length)];
          victim.wilted = true;
          logCatDiary(catId, "🥀 Hat vor Hunger eine Blume geknickt!");
        } else {
          cs.unhappy = true;
          if (catActors[catId]) { catActors[catId].energy = 18; catActors[catId].fun = 18; }
          logCatDiary(catId, "😿 Ist traurig & braucht Aufmunterung!");
        }
        changed = true;
      }
    }
    if (leavingNames.length > 0) window.WB.showToast(`🏠 ${leavingNames.join(", ")} ist heimgegangen! (5/5 Challenge im 🐾 Haus)`, "danger");

    const cap = getMaxCats();
    if (g.activeCats.length > cap) {
      g.activeCats = g.activeCats.slice(0, cap);
      changed = true;
    }

    for (const catId of g.activeCats || []) {
      if (!catActors[catId]) catActors[catId] = createCatActor(catId);
    }
    for (const id of Object.keys(catActors)) {
      if (!g.activeCats.includes(id)) delete catActors[id];
    }

    if ((selectedPlotKey && !g.plots[selectedPlotKey]) || (selectedCatId && !g.activeCats.includes(selectedCatId))) {
      closeGardenPanel();
    }

    if ((g.bowlFood || 0) > 0) {
      let rem = g.bowlFood;
      for (const plot of Object.values(g.plots || {})) {
        if (plot.type === "bowl" && plot.food === undefined) {
          plot.food = rem > 0 ? 1 : 0;
          if (rem > 0) rem--;
        }
      }
      g.bowlFood = 0;
      changed = true;
    }

    for (const plot of Object.values(g.plots || {})) {
      if (plot.type === "bowl") {
        const clamped = (plot.food || 0) > 0 ? 1 : 0;
        if (plot.food !== clamped) {
          plot.food = clamped;
          changed = true;
        }
      }
    }

    syncYarnBalls();
    if (changed) window.WB.saveProgress();
    refreshGardenHud();
  }
  window.syncDailyGardenLifecycle = syncDailyGardenLifecycle;

  function refreshGardenHud() {
    const g = getGarden();
    lastHarmony = computeAtmosphereScore();
    if (heartCountPill) heartCountPill.textContent = `❤️ ${g.hearts}`;
    if (seedCountPill) seedCountPill.textContent = `🌱 ${g.seeds}`;
    activeCatsBadge.textContent = `${g.activeCats.length}/${getMaxCats()}`;

    const env = G.resolveEnvironment(g.weatherMode, window.WB.isNight(), g.seasonMode || "auto", new Date(window.WB.nowMs()));
    gardenWeatherPill.textContent = env.label;
    if (gardenSeasonPill) gardenSeasonPill.textContent = env.seasonLabel;

    const messCount = (g.messes || []).length;
    messCountBadge.textContent = String(messCount);
    cleanAllMessBtn.classList.toggle("hidden", messCount === 0);

    for (const [k, elId] of [
      ["cloze", "badgeCloze"], ["gender", "badgeGender"],
      ["listen", "badgeListen"], ["sentence", "badgeSentence"], ["spell", "badgeSpell"],
    ]) {
      const el = document.getElementById(elId);
      if (!el) continue;
      const claimed = window.WB.hasClaimedDailyGame(k);
      el.textContent = claimed ? "✅" : "🎁 +1 ❤️";
      el.classList.toggle("claimed", claimed);
    }

    if (gamesNavDot) gamesNavDot.classList.remove("hidden");

    for (const plot of Object.values(g.plots || {})) {
      plot.isThirsty = Boolean(plot.isPlant && plot.isFlower && !plot.wilted && plot.wordId && window.WB.isWordDue(plot.wordId));
    }

    const cranky = [], hungry = [], left = [];
    for (const id of g.unlockedCats || []) {
      const info = G.CAT_CATALOG.find((c) => c.id === id);
      if (!info) continue;
      const cs = ensureCatState(id);
      if (cs.leftGarden) left.push(info.name);
      else if (g.activeCats.includes(id)) {
        const m = getCatMood(id);
        if (m.key === "cranky") cranky.push(info.name);
        else if (m.key === "hungry") hungry.push(info.name);
      }
    }

    if (left.length > 0) {
      window.WB.setPersistentBulletin(`🏠 ${left.join(", ")} ist heimgegangen! Bestehe 1 zufälliges 5/5-Spiel im Katzen-Haus (🐾)!`, "danger");
    } else if (cranky.length > 0) {
      window.WB.setPersistentBulletin(`😾 ${cranky.join(", ")}: „Ich bin hungrig/traurig! Bald gehe ich heim — füttere oder ermuntere mich!“`, "danger");
    } else if (hungry.length > 0) {
      const slot = getCurrentMealSlot();
      window.WB.setPersistentBulletin(`🐾 ${slot.label}: ${hungry.join(", ")} wartet auf Futter (antippen & 1 Frage lösen)!`, "alert");
    } else {
      window.WB.setPersistentBulletin("", "info");
    }

    const dayStatusEl = document.getElementById("cheatDayStatus");
    if (dayStatusEl) dayStatusEl.textContent = g.dayOffset > 0 ? `Simuliert: +${g.dayOffset} Tag(e)` : "Tag: Heute";
    const seasonBtn = document.getElementById("cheatCycleSeason");
    if (seasonBtn) seasonBtn.textContent = g.seasonMode && g.seasonMode !== "auto" ? `🍂 Saison: ${env.seasonLabel}` : "🍂 Saison: Auto";
  }
  window.refreshGardenHud = refreshGardenHud;

  /* =========================================================
     4. UTILITY-AI PLANNER + WILDLIFE + PLANT CALLOUTS
     ========================================================= */
  function findPlotsOfType(type) {
    const g = getGarden();
    const out = [];
    for (const [key, plot] of Object.entries(g.plots || {})) {
      if (plot.type !== type) continue;
      const [c, r] = key.split(",").map(Number);
      out.push({ key, plot, cx: G.MEADOW_X + c * G.CELL_W + G.CELL_W / 2, by: G.MEADOW_Y + r * G.CELL_H + G.CELL_H - 7 });
    }
    return out;
  }

  function findBloomingFlowers() {
    const g = getGarden();
    const out = [];
    for (const [key, plot] of Object.entries(g.plots || {})) {
      if (!plot.isPlant || plot.stage < 2 || plot.wilted) continue;
      const [c, r] = key.split(",").map(Number);
      out.push({ key, col: c, row: r, plot, cx: G.MEADOW_X + c * G.CELL_W + G.CELL_W / 2, by: G.MEADOW_Y + r * G.CELL_H + G.CELL_H - 7 });
    }
    return out;
  }

  function isToyTaken(toyKey, ignoreId) {
    for (const [id, a] of Object.entries(catActors)) {
      if (id !== ignoreId && (a.toyKey === toyKey || (a.goal && (a.goal.toyKey === toyKey || a.goal.bowlKey === toyKey)))) return true;
    }
    return false;
  }

  function chooseNextUtilityGoal(catId, actor, info, env) {
    const g = getGarden();
    const cs = ensureCatState(catId);
    const trait = info.traitKey;
    const mood = getCatMood(catId).key;
    const isDark = env.phase === "night" || env.phase === "twilight";

    if (env.raining) {
      return {
        type: "porch_rest", tx: 538 + Math.random() * 72, ty: 184 + Math.random() * 44,
        actMode: actor.energy < 55 ? "sleep" : "sit", holdTime: 14 + Math.random() * 10, speed: 28,
        diary: "Hat sich auf der Veranda untergestellt",
      };
    }

    const curSlot = getCurrentMealSlot();
    const filledBowls = findPlotsOfType("bowl").filter((b) => (b.plot.food || 0) > 0);
    const freeBowls = filledBowls.filter((b) => !isToyTaken(b.key, catId));
    if (freeBowls.length > 0 && !cs.fedSlotsToday[curSlot.key] && (actor.hunger < 65 || trait === "foodie")) {
      const b = freeBowls[Math.floor(Math.random() * freeBowls.length)];
      return {
        type: "eat_bowl", bowlKey: b.key,
        tx: Math.max(G.MEADOW_X + 12, b.cx + (Math.random() < 0.5 ? -10 : 10)),
        ty: b.by + 2, actMode: "eat", holdTime: 5.5, speed: 25, diary: "Hat aus dem Futternapf gefressen",
      };
    }

    const candidates = [];
    const wantsSleep = actor.energy < 34 || (trait === "nocturnal" && !isDark && actor.energy < 68);

    if (wantsSleep || Math.random() < 0.28) {
      const sleepW = wantsSleep ? 85 : 22;
      const freeTree = findPlotsOfType("cattree").find((t) => !isToyTaken(t.key, catId));
      if (freeTree) {
        candidates.push({
          w: sleepW + (trait === "clean" ? 45 : 18),
          goal: { type: "nap_tree", tx: freeTree.cx, ty: freeTree.by - 4, perchY: freeTree.by - 31, toyKey: freeTree.key, actMode: "on_tree", holdTime: 16 + Math.random() * 12, speed: 17, diary: "Hat hoch oben auf dem Katzenbaum geschlafen" },
        });
      }
      const freeBox = findPlotsOfType("box").find((bx) => !isToyTaken(bx.key, catId));
      if (freeBox) {
        candidates.push({
          w: sleepW + (trait === "curious" ? 42 : 20),
          goal: { type: "nap_box", tx: freeBox.cx, ty: freeBox.by - 4, toyKey: freeBox.key, actMode: "in_box", holdTime: 15 + Math.random() * 10, speed: 17, diary: "Hat sich gemütlich im Karton versteckt" },
        });
      }
      const freeCushion = findPlotsOfType("cushion").find((cu) => !isToyTaken(cu.key, catId));
      if (freeCushion) {
        candidates.push({
          w: sleepW + (trait === "cuddly" ? 46 : 24),
          goal: { type: "nap_cushion", tx: freeCushion.cx, ty: freeCushion.by - 2, toyKey: freeCushion.key, actMode: "sleep", holdTime: 16 + Math.random() * 10, speed: 16, diary: "Hat auf dem Kuschelbett geschlummert" },
        });
      }
      const porchX = 562 + (Math.random() < 0.5 ? -10 : 10);
      candidates.push({
        w: sleepW + (trait === "foodie" || trait === "dreamer" ? 26 : 12),
        goal: { type: "nap_porch", tx: porchX, ty: 204, actMode: "sleep", holdTime: 16 + Math.random() * 10, speed: 16, diary: "Hat auf dem Veranda-Kissen gedöst" },
      });
      const cherries = findPlotsOfType("cherry").filter((c) => c.plot.stage >= 2);
      if (cherries.length > 0) {
        const ch = cherries[Math.floor(Math.random() * cherries.length)];
        candidates.push({
          w: sleepW + (trait === "nature" ? 44 : 10),
          goal: { type: "nap_cherry", tx: Math.min(608, ch.cx + 12), ty: Math.min(G.WORLD_H - 14, ch.by + 3), actMode: "sleep", holdTime: 15 + Math.random() * 10, speed: 15, diary: "Hat unter dem Kirschbaum ein Nickerchen gemacht" },
        });
      }
      if (isDark) {
        const lanterns = findPlotsOfType("lantern");
        if (lanterns.length > 0) {
          const lt = lanterns[Math.floor(Math.random() * lanterns.length)];
          candidates.push({
            w: 50 + (trait === "nocturnal" ? 45 : 15),
            goal: { type: "lantern_sit", tx: Math.min(608, lt.cx + 14), ty: lt.by + 2, actMode: "sit", holdTime: 14 + Math.random() * 8, speed: 17, diary: "Hat im warmen Laternenlicht geschnurrt" },
          });
        }
      }
    }

    if (actor.energy >= 28 && mood !== "cranky") {
      if (yarnBalls.length > 0) {
        const yb = yarnBalls[Math.floor(Math.random() * yarnBalls.length)];
        candidates.push({
          w: 36 + (trait === "playful" ? 55 : 0) + (actor.fun < 55 ? 25 : 0),
          goal: { type: "play_yarn", tx: yb.x, ty: yb.y + 2, yarnKey: yb.key, actMode: "play", holdTime: 4.5, speed: 22, diary: "Hat das Wollknäuel über die Wiese gekickt" },
        });
      }
      const fountains = findPlotsOfType("fountain");
      if (fountains.length > 0) {
        const fn = fountains[Math.floor(Math.random() * fountains.length)];
        candidates.push({
          w: 28 + (trait === "curious" ? 30 : 0),
          goal: { type: "drink_fountain", tx: Math.max(G.MEADOW_X + 12, fn.cx - 12), ty: fn.by + 2, forceFacing: 1, actMode: "eat", holdTime: 6, speed: 17, diary: "Hat am Trinkbrunnen geplanscht" },
        });
      }
      candidates.push({
        w: 28 + (trait === "hunter" ? 55 : 0) + (trait === "nocturnal" && isDark ? 20 : 0),
        goal: { type: "watch_koi", tx: 146, ty: 136 + Math.random() * 76, forceFacing: -1, actMode: "watch", holdTime: 13 + Math.random() * 9, speed: 17, diary: "Hat die Koi & Enten im Teich beobachtet" },
      });
      if (!isDark && butterflies.length > 0) {
        const bf = butterflies[Math.floor(Math.random() * butterflies.length)];
        candidates.push({
          w: 24 + (trait === "hunter" ? 42 : trait === "playful" ? 26 : 0),
          goal: { type: "stalk_bf", tx: Math.max(G.MEADOW_X + 16, Math.min(590, bf.x)), ty: Math.max(G.MEADOW_Y + 18, Math.min(G.WORLD_H - 18, bf.y + 10)), actMode: "watch", holdTime: 7 + Math.random() * 5, speed: 20, diary: "Hat einen Schmetterling angeschlichen" },
        });
      }
      const flowers = findBloomingFlowers();
      if (flowers.length > 0) {
        const fl = flowers[Math.floor(Math.random() * flowers.length)];
        candidates.push({
          w: 28 + (trait === "curious" || trait === "nature" ? 42 : 0),
          goal: { type: "sniff_flower", tx: Math.max(G.MEADOW_X + 12, fl.cx + (Math.random() < 0.5 ? -14 : 14)), ty: Math.min(G.WORLD_H - 14, fl.by + 3), wordId: fl.plot.wordId, actMode: "sit", holdTime: 11 + Math.random() * 7, speed: 15, diary: "Hat an einer blühenden Wort-Blume geschnuppert" },
        });
      }
      const others = (g.activeCats || []).filter((id) => id !== catId && catActors[id] && catActors[id].mode !== "in_box" && catActors[id].mode !== "on_tree");
      if (others.length > 0) {
        const targetId = others[Math.floor(Math.random() * others.length)];
        const oAct = catActors[targetId];
        const fPts = (g.friendships && g.friendships[pairKey(catId, targetId)]) || 0;
        candidates.push({
          w: 24 + (trait === "social" ? 48 : 0) + fPts * 9,
          goal: { type: "visit_cat", tx: Math.max(G.MEADOW_X + 14, Math.min(608, oAct.x + (oAct.x > actor.x ? -18 : 18))), ty: oAct.y, targetId, actMode: "sit", holdTime: 10 + Math.random() * 6, speed: 17 },
        });
      }
      const benches = findPlotsOfType("bench");
      if (benches.length > 0) {
        const bn = benches[Math.floor(Math.random() * benches.length)];
        candidates.push({
          w: 22 + (trait === "dreamer" ? 42 : 0),
          goal: { type: "groom_bench", tx: bn.cx, ty: Math.min(G.WORLD_H - 14, bn.by + 4), actMode: "groom", holdTime: 12 + Math.random() * 8, speed: 15, diary: "Hat sich an der Holzbank geputzt" },
        });
      }
    }

    candidates.push({
      w: 22,
      goal: {
        type: "stroll",
        tx: G.MEADOW_X + 24 + Math.random() * (G.COLS * G.CELL_W - 48),
        ty: G.MEADOW_Y + 24 + Math.random() * (G.ROWS * G.CELL_H - 42),
        actMode: Math.random() < 0.55 ? "groom" : "sit",
        holdTime: 11 + Math.random() * 10, speed: 14,
      },
    });

    const totalW = candidates.reduce((sum, c) => sum + Math.max(1, c.w), 0);
    let r = Math.random() * totalW;
    for (const c of candidates) {
      r -= Math.max(1, c.w);
      if (r <= 0) return c.goal;
    }
    return candidates[0].goal;
  }

  function spawnSparklesAt(wx, wy, sym = "✨", count = 5) {
    if (particles.length > 36) particles.splice(0, count);
    for (let i = 0; i < count; i++) {
      particles.push({
        x: wx + (Math.random() - 0.5) * 18,
        y: wy - 4 + (Math.random() - 0.5) * 12,
        vx: (Math.random() - 0.5) * 20,
        vy: -20 - Math.random() * 16,
        life: 1.0, maxLife: 1.0, sym,
      });
    }
  }

  function spawnSoapBubblesAt(wx, wy, count = 3) {
    if (soapBubbles.length > 12) return;
    for (let i = 0; i < count; i++) {
      soapBubbles.push({
        x: wx + (Math.random() - 0.5) * 20, y: wy - 6,
        vx: (Math.random() - 0.5) * 12, vy: -14 - Math.random() * 10,
        r: 2 + Math.floor(Math.random() * 2.5), life: 3.5 + Math.random() * 2,
      });
    }
  }

  function updateWorld(dt, env) {
    const g = getGarden();
    const isDark = env.phase === "night" || env.phase === "twilight";

    const maxCam = Math.max(0, G.WORLD_W - viewW);
    if (Math.abs(camVel) > 0.5) {
      camX += camVel * dt;
      camVel *= Math.pow(0.06, dt);
      if (camX < 0) { camX = 0; camVel = 0; }
      if (camX > maxCam) { camX = maxCam; camVel = 0; }
    } else if (maxCam > 8 && activePointerId === null) {
      camVel = 0;
      const anyModalOpen = Boolean(document.querySelector(".game-modal:not(.hidden)"));
      const panelOpen = gardenPanel && !gardenPanel.classList.contains("hidden");
      if (!anyModalOpen && !panelOpen && performance.now() - lastGardenInteractMs >= 10000) {
        if (autoPanPauseT > 0) {
          autoPanPauseT -= dt;
        } else {
          camX += autoPanDir * 18 * dt;
          if (camX <= 0) { camX = 0; autoPanDir = 1; autoPanPauseT = 1.2; }
          else if (camX >= maxCam) { camX = maxCam; autoPanDir = -1; autoPanPauseT = 1.2; }
        }
      }
    }

    if (rainbowT > 0) rainbowT = Math.max(0, rainbowT - dt);

    for (const cl of clouds) cl.x = ((cl.x + cl.speed * dt + 60) % (G.WORLD_W + 120)) - 60;
    for (const bd of skyBirds) bd.x = ((bd.x + bd.speed * dt + 30) % (G.WORLD_W + 70)) - 30;
    for (const pt of sakuraPetals) {
      pt.x = (pt.x + (pt.sx + Math.sin(gTime * 2 + pt.phase) * 6) * dt) % G.WORLD_W;
      pt.y = (pt.y + pt.sy * dt) % G.WORLD_H;
    }
    for (const b of butterflies) {
      b.phase += dt * 1.3;
      b.x = (b.x + Math.cos(b.phase * 0.7) * 14 * dt + G.WORLD_W) % G.WORLD_W;
      b.y = Math.max(G.MEADOW_Y + 8, Math.min(G.WORLD_H - 14, b.y + Math.sin(b.phase * 1.1) * 10 * dt));
    }
    for (const df of dragonflies) {
      df.timer -= dt;
      if (df.timer <= 0) { df.tx = 24 + Math.random() * 98; df.ty = 122 + Math.random() * 96; df.timer = 1.8 + Math.random() * 2.5; }
      df.x += (df.tx - df.x) * Math.min(1, dt * 3.5);
      df.y += (df.ty - df.y) * Math.min(1, dt * 3.5);
    }

    ladybug.x += ladybug.vx * dt;
    ladybug.y += ladybug.vy * dt;
    if (ladybug.x < G.MEADOW_X + 16 || ladybug.x > 500) ladybug.vx *= -1;
    if (ladybug.y < G.MEADOW_Y + 18 || ladybug.y > G.WORLD_H - 16) ladybug.vy *= -1;

    for (let i = soapBubbles.length - 1; i >= 0; i--) {
      const sb = soapBubbles[i];
      sb.x += (sb.vx + Math.sin(gTime * 3 + i) * 5) * dt;
      sb.y += sb.vy * dt;
      sb.life -= dt;
      if (sb.life <= 0 || sb.y < 14) soapBubbles.splice(i, 1);
    }

    for (const yb of yarnBalls) {
      if (Math.abs(yb.vx) > 0.4 || Math.abs(yb.vy) > 0.4) {
        yb.x += yb.vx * dt; yb.y += yb.vy * dt;
        yb.angle += Math.hypot(yb.vx, yb.vy) * dt * 0.35;
        const fric = Math.pow(0.22, dt);
        yb.vx *= fric; yb.vy *= fric;
        if (yb.x < G.MEADOW_X + 12) { yb.x = G.MEADOW_X + 12; yb.vx = Math.abs(yb.vx) * 0.7; }
        if (yb.x > 612) { yb.x = 612; yb.vx = -Math.abs(yb.vx) * 0.7; }
        if (yb.y < G.MEADOW_Y + 14) { yb.y = G.MEADOW_Y + 14; yb.vy = Math.abs(yb.vy) * 0.7; }
        if (yb.y > G.WORLD_H - 14) { yb.y = G.WORLD_H - 14; yb.vy = -Math.abs(yb.vy) * 0.7; }
      }
    }

    if (frog.hop > 0 || frog.hopV !== 0) {
      frog.hop += frog.hopV * dt; frog.hopV -= 210 * dt;
      if (frog.hop <= 0) { frog.hop = 0; frog.hopV = 0; }
    }
    frog.ducking = (g.activeCats || []).some((id) => {
      const a = catActors[id];
      return a && a.mode === "watch" && a.x < 165 && Math.abs(a.y - 140) < 35;
    });

    const hasDucks = Boolean(window.WB.state.progress.achievements && window.WB.state.progress.achievements.garden_lover)
      || ((env.season === "spring" || env.season === "summer") && !env.raining);
    duck.active = hasDucks;
    if (duck.active && !isDark) {
      const dx = duck.tx - duck.x, dy = duck.ty - duck.y, dist = Math.hypot(dx, dy);
      if (dist > 3) {
        duck.x += (dx / dist) * 11 * dt; duck.y += (dy / dist) * 8 * dt;
        duck.facing = dx >= 0 ? 1 : -1;
      } else {
        duck.timer -= dt;
        if (duck.timer <= 0) {
          duck.tx = 32 + Math.random() * 82; duck.ty = 136 + Math.random() * 76;
          duck.timer = 2.5 + Math.random() * 3.5;
        }
      }
    }

    fox.active = (env.season === "autumn" || env.phase === "twilight") && !env.raining;
    if (fox.active) {
      const dx = fox.tx - fox.x, dy = fox.ty - fox.y, dist = Math.hypot(dx, dy);
      if (dist > 4) {
        fox.mode = "walk"; fox.x += (dx / dist) * 18 * dt; fox.y += (dy / dist) * 8 * dt;
        fox.facing = dx >= 0 ? 1 : -1;
      } else {
        fox.mode = "sit"; fox.timer -= dt;
        if (fox.timer <= 0) {
          fox.tx = G.MEADOW_X + 30 + Math.random() * 320;
          fox.ty = G.MEADOW_Y + 14 + Math.random() * 14;
          fox.timer = 5 + Math.random() * 6;
        }
      }
    }

    if (!isDark && !env.raining) {
      if (!postmanBird.active) {
        postmanBird.timer -= dt;
        if (postmanBird.timer <= 0) {
          postmanBird.active = true; postmanBird.perched = false;
          postmanBird.x = -12; postmanBird.y = 48; postmanBird.facing = 1;
          postmanBird.tx = 220 + Math.random() * 200; postmanBird.ty = 72;
          postmanBird.rewardReady = true; postmanBird.timer = 7.5;
        }
      } else if (!postmanBird.perched) {
        const dx = postmanBird.tx - postmanBird.x, dy = postmanBird.ty - postmanBird.y, dist = Math.hypot(dx, dy);
        if (dist > 4) {
          postmanBird.x += (dx / dist) * 58 * dt; postmanBird.y += (dy / dist) * 28 * dt;
          postmanBird.facing = dx >= 0 ? 1 : -1;
        } else if (postmanBird.tx > G.WORLD_W) {
          postmanBird.active = false; postmanBird.timer = 24 + Math.random() * 18;
        } else { postmanBird.perched = true; postmanBird.timer = 6.5; }
      } else {
        postmanBird.timer -= dt;
        if (postmanBird.timer <= 0) { postmanBird.perched = false; postmanBird.tx = G.WORLD_W + 24; postmanBird.ty = 40; }
      }
    } else postmanBird.active = false;

    if (isDark) {
      if (shootingStar) {
        shootingStar.x += shootingStar.vx * dt; shootingStar.y += shootingStar.vy * dt; shootingStar.life -= dt;
        if (shootingStar.life <= 0 || shootingStar.x > viewW + 30) shootingStar = null;
      } else {
        nextStarTimer -= dt;
        if (nextStarTimer <= 0) {
          shootingStar = { x: 20 + Math.random() * (viewW * 0.45), y: 8 + Math.random() * 24, vx: 92, vy: 32, life: 2.3 };
          nextStarTimer = 10 + Math.random() * 9;
        }
      }
    } else shootingStar = null;

    const flowers = findBloomingFlowers();
    bunny.active = flowers.length >= 3 && !env.raining;
    if (bunny.active) {
      const threat = (g.activeCats || []).map((id) => catActors[id]).find((a) => a && Math.hypot(a.x - bunny.x, a.y - bunny.y) < 38);
      if (threat && bunny.mode !== "flee") {
        bunny.mode = "flee";
        const ang = Math.atan2(bunny.y - threat.y, bunny.x - threat.x);
        bunny.tx = Math.max(G.MEADOW_X + 18, Math.min(500, bunny.x + Math.cos(ang) * 90));
        bunny.ty = Math.max(G.MEADOW_Y + 20, Math.min(G.WORLD_H - 18, bunny.y + Math.sin(ang) * 60));
        bunny.timer = 2.0;
      }
      const dx = bunny.tx - bunny.x, dy = bunny.ty - bunny.y, dist = Math.hypot(dx, dy);
      if (dist > 4) {
        const sp = bunny.mode === "flee" ? 48 : 16;
        bunny.x += (dx / dist) * sp * dt; bunny.y += (dy / dist) * sp * dt;
        bunny.facing = dx >= 0 ? 1 : -1;
      } else {
        bunny.mode = "nibble"; bunny.timer -= dt;
        if (bunny.timer <= 0) {
          const targetFl = flowers[Math.floor(Math.random() * flowers.length)];
          bunny.tx = Math.max(G.MEADOW_X + 14, targetFl.cx + (Math.random() < 0.5 ? -14 : 14));
          bunny.ty = Math.min(G.WORLD_H - 14, targetFl.by + 3);
          bunny.mode = "hop"; bunny.timer = 6 + Math.random() * 6;
        }
      }
    }

    hedgehog.active = Boolean(window.WB.state.progress.achievements && window.WB.state.progress.achievements.streak_3);
    if (hedgehog.active) {
      if (hedgehog.curled) { hedgehog.curlT -= dt; if (hedgehog.curlT <= 0) hedgehog.curled = false; }
      else {
        hedgehog.x += hedgehog.vx * dt;
        if (hedgehog.x < G.MEADOW_X + 16) { hedgehog.x = G.MEADOW_X + 16; hedgehog.vx = Math.abs(hedgehog.vx); hedgehog.facing = 1; }
        if (hedgehog.x > 580) { hedgehog.x = 580; hedgehog.vx = -Math.abs(hedgehog.vx); hedgehog.facing = -1; }
      }
    }

    for (let i = plantBubbles.length - 1; i >= 0; i--) {
      plantBubbles[i].life -= dt;
      if (plantBubbles[i].life <= 0) plantBubbles.splice(i, 1);
    }
    nextPlantCalloutT -= dt;
    if (nextPlantCalloutT <= 0) {
      nextPlantCalloutT = 7.5 + Math.random() * 5;
      const wordFlowers = flowers.filter((f) => f.plot.wordId);
      if (wordFlowers.length > 0 && countActiveBubbles() < 3) {
        const pick = wordFlowers[Math.floor(Math.random() * wordFlowers.length)];
        const wObj = window.WB.state.vocab.find((v) => v.id === pick.plot.wordId);
        if (wObj) spawnPlantBubble(pick.col, pick.row, wObj);
      }
    }

    for (const catId of g.activeCats || []) {
      const a = catActors[catId];
      const info = G.CAT_CATALOG.find((c) => c.id === catId);
      if (!a || !info) continue;
      const cs = ensureCatState(catId);

      if (a.hopY > 0 || a.hopV !== 0) { a.hopY += a.hopV * dt; a.hopV -= 210 * dt; if (a.hopY <= 0) { a.hopY = 0; a.hopV = 0; } }
      a.blinkT -= dt; if (a.blinkT < -0.15) a.blinkT = 2.6 + Math.random() * 4.5;
      if (a.bubbleT > 0) a.bubbleT -= dt;
      if (a.bubbleCd > 0) a.bubbleCd -= dt;

      const resting = a.mode === "sleep" || a.mode === "on_tree" || a.mode === "in_box";
      const activePlay = a.mode === "walk" || a.mode === "play" || a.mode === "watch";
      a.energy = Math.max(5, Math.min(100, a.energy + (resting ? 3.2 : activePlay ? -0.85 : 0.4) * dt));
      a.fun = Math.max(10, Math.min(100, a.fun + (a.mode === "play" || a.mode === "watch" ? 3.0 : -0.55) * dt));
      const hungerFloor = cs.feedsToday >= 3 ? 92 : cs.feedsToday === 2 ? 75 : cs.feedsToday === 1 ? 58 : 18;
      a.hunger = Math.max(hungerFloor, Math.min(100, a.hunger - 0.25 * dt));

      if (info.traitKey === "clean" && a.mode === "walk" && (g.messes || []).length > 0) {
        const nearMess = g.messes.find((m) => Math.hypot(m.x - a.x, m.y - a.y) < 26);
        if (nearMess) {
          sayQuietly(a, "Igitt! 😖");
          logCatDiary(catId, "😖 Fand ein Häufchen eklig");
          a.goal = { type: "flee_mess", tx: 560, ty: 204, actMode: "groom", holdTime: 10, speed: 22 };
          a.phase = "travel";
        }
      }

      if (env.raining && a.x < 528 && (!a.goal || a.goal.type !== "porch_rest")) {
        a.toyKey = null;
        a.goal = chooseNextUtilityGoal(catId, a, info, env);
        a.phase = "travel"; a.mode = "walk";
      }

      if (a.phase === "travel" && a.goal) {
        const dx = a.goal.tx - a.x, dy = a.goal.ty - a.y, dist = Math.hypot(dx, dy);
        if (dist <= 5) {
          a.x = a.goal.tx;
          a.y = a.goal.perchY !== undefined ? a.goal.perchY : a.goal.ty;
          a.mode = a.goal.actMode || "sit";
          a.toyKey = a.goal.toyKey || null;
          if (a.goal.forceFacing) a.facing = a.goal.forceFacing;
          a.phase = "act";
          a.timer = a.goal.holdTime || 12;
          if (a.goal.diary) logCatDiary(catId, a.goal.diary);

          const bowlSlot = getCurrentMealSlot();
          const bowlPlot = a.goal.bowlKey ? g.plots[a.goal.bowlKey] : null;
          if (a.goal.type === "eat_bowl" && bowlPlot && (bowlPlot.food || 0) > 0 && !cs.fedSlotsToday[bowlSlot.key]) {
            bowlPlot.food = 0;
            cs.fedSlotsToday[bowlSlot.key] = true;
            cs.feedsToday = ["m", "a", "n"].filter((k) => Boolean(cs.fedSlotsToday[k])).length;
            cs.lastFedDate = window.WB.todayKey(); cs.feedsDate = window.WB.todayKey();
            a.hunger = Math.min(100, a.hunger + 38);
            window.WB.saveProgress(); refreshGardenHud();
            if (selectedPlotKey === a.goal.bowlKey) {
              const [bc, br] = a.goal.bowlKey.split(",").map(Number);
              showPlotQuickBubble(bc, br);
              if (!document.body.classList.contains("garden-fs")) renderGardenPanel(bc, br);
            }
            sayQuietly(a, "Mampf! 🐟♥", true); spawnSparklesAt(a.x, a.y - 8, "♥", 4);
          } else if (a.goal.type === "play_yarn") {
            const yb = yarnBalls.find((b) => b.key === a.goal.yarnKey);
            if (yb) {
              const ang = Math.random() * Math.PI * 2;
              yb.vx = Math.cos(ang) * (58 + Math.random() * 35);
              yb.vy = Math.sin(ang) * (42 + Math.random() * 25);
              hopActor(a, 42); window.WB.playSfx("yarn"); sayQuietly(a, "🧶 Fang!");
              if (lastHarmony >= 80) spawnSoapBubblesAt(a.x, a.y - 6, 2);
            }
          } else if (a.goal.type === "sniff_flower" && a.goal.wordId) {
            const wObj = window.WB.state.vocab.find((v) => v.id === a.goal.wordId);
            if (wObj) {
              const { art, head } = window.WB.parseGermanWord(wObj);
              const shortWord = art ? `${art} ${head}` : head;
              sayQuietly(a, `🌻 ${shortWord.slice(0, 18)}`);
              logCatDiary(catId, `🌻 Schnupperte an „${shortWord}“`);
            }
          } else if (a.goal.type === "nap_box") sayQuietly(a, "📦 Passt!");
          else if (a.goal.type === "watch_koi") sayQuietly(a, "🐟 Koi…");
          else if (a.goal.type === "visit_cat" && a.goal.targetId && catActors[a.goal.targetId]) {
            const other = catActors[a.goal.targetId];
            a.facing = other.x >= a.x ? 1 : -1; other.facing = a.x >= other.x ? 1 : -1;
            addFriendship(catId, a.goal.targetId); window.WB.playSfx("boop"); sayQuietly(a, "Boop! ♥");
            spawnSparklesAt((a.x + other.x) / 2, (a.y + other.y) / 2 - 10, "♥", 4);
          }
        } else {
          a.mode = "walk";
          const sp = a.goal.speed || 16;
          a.x += (dx / dist) * sp * dt; a.y += (dy / dist) * sp * dt;
          const clamped = clampCatPosition(a.x, a.y);
          a.x = clamped.x; a.y = clamped.y;
          a.facing = dx >= 0 ? 1 : -1;
        }
      } else {
        a.timer -= dt;
        if (a.timer <= 0) {
          if (a.mode === "on_tree" && a.goal) a.y = a.goal.ty;
          a.toyKey = null;
          a.goal = chooseNextUtilityGoal(catId, a, info, env);
          a.phase = "travel"; a.mode = "walk";
        }
      }
    }

    boopCooldown -= dt;
    if (boopCooldown <= 0 && (g.activeCats || []).length >= 2) {
      const ids = g.activeCats;
      for (let i = 0; i < ids.length; i++) {
        for (let j = i + 1; j < ids.length; j++) {
          const a1 = catActors[ids[i]], a2 = catActors[ids[j]];
          if (!a1 || !a2 || a1.mode !== "walk" || a2.mode !== "walk") continue;
          if (Math.hypot(a1.x - a2.x, a1.y - a2.y) < 18) {
            boopCooldown = 14; addFriendship(ids[i], ids[j]);
            spawnSparklesAt((a1.x + a2.x) / 2, (a1.y + a2.y) / 2 - 8, "♥", 3);
            break;
          }
        }
      }
    }

    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt;
      if (p.life <= 0) particles.splice(i, 1);
    }
  }

  function gardenLoop(now) {
    if (!gardenViewEl || !gardenViewEl.classList.contains("active") || document.visibilityState !== "visible") {
      rafId = null;
      return;
    }
    const dt = Math.min(0.05, (now - lastFrame) / 1000);
    lastFrame = now;
    gTime += dt;
    const g = getGarden();
    const env = G.resolveEnvironment(g.weatherMode, window.WB.isNight(), g.seasonMode || "auto", new Date(window.WB.nowMs()));
    updateWorld(dt, env);

    G.drawScenicFrame(gCtx, viewW, camX, gTime, env, {
      plots: g.plots, messes: g.messes, activeCats: g.activeCats, bowlFood: g.bowlFood,
      achievements: window.WB.state.progress.achievements, selectedPlotKey, selectedCatId,
      catActors, getCatMood, clouds, skyBirds, butterflies,
      dragonflies: lastHarmony >= 65 ? dragonflies : [],
      sakuraPetals, particles, yarnBalls, frog, bunny, hedgehog,
      duck, fox, postmanBird, ladybug,
      plantBubbles, soapBubbles, rainbowT,
      shootingStar, harmony: lastHarmony,
    });
    rafId = requestAnimationFrame(gardenLoop);
  }

  /* =========================================================
     5. 1-THUMB PANORAMIC DRAG (MULTI-TOUCH SAFE), TAP & FULLSCREEN
     ========================================================= */
  let activePointerId = null, isPanning = false, startClientX = 0, startCamX = 0, lastClientX = 0, lastMoveTime = 0;

  if (gardenViewEl) {
    gardenViewEl.addEventListener("pointerdown", () => {
      lastGardenInteractMs = performance.now();
      if (window.WB && window.WB.state.gardenMusic) {
        try {
          const ctx = window.WB.ensureSfxContext(true);
          if (ctx && ctx.state !== "running") ctx.resume().catch(() => {});
        } catch (_) {}
      }
    }, { passive: true });
  }
  window.addEventListener("blur", () => { activePointerId = null; isPanning = false; });
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState !== "visible") { activePointerId = null; isPanning = false; }
  });

  gardenCanvas.addEventListener("pointerdown", (e) => {
    lastGardenInteractMs = performance.now();
    if (activePointerId !== null) return;
    activePointerId = e.pointerId;
    isPanning = false; camVel = 0;
    startClientX = lastClientX = e.clientX; startCamX = camX; lastMoveTime = performance.now();
    try { gardenCanvas.setPointerCapture(e.pointerId); } catch (_) {}
  });

  gardenCanvas.addEventListener("pointermove", (e) => {
    if (e.pointerId !== activePointerId) return;
    lastGardenInteractMs = performance.now();
    const rect = gardenCanvas.getBoundingClientRect();
    const dxPx = e.clientX - startClientX;
    if (!isPanning && Math.abs(dxPx) > 7) { isPanning = true; panHintPill.style.opacity = "0"; }
    if (!isPanning) return;
    const scaleToLogical = viewW / rect.width;
    const maxCam = Math.max(0, G.WORLD_W - viewW);
    camX = Math.max(0, Math.min(maxCam, startCamX - dxPx * scaleToLogical));
    const now = performance.now();
    const dtMs = Math.max(8, now - lastMoveTime);
    camVel = -((e.clientX - lastClientX) * scaleToLogical) / (dtMs / 1000);
    lastClientX = e.clientX; lastMoveTime = now;
  });

  gardenCanvas.addEventListener("pointerup", (e) => {
    lastGardenInteractMs = performance.now();
    if (e.pointerId !== activePointerId) return;
    activePointerId = null;
    if (isPanning) { isPanning = false; return; }
    const rect = gardenCanvas.getBoundingClientRect();
    const sx = ((e.clientX - rect.left) / rect.width) * viewW;
    const sy = ((e.clientY - rect.top) / rect.height) * G.WORLD_H;
    handleGardenTap(sx + camX, sy, sx, sy);
  });

  gardenCanvas.addEventListener("pointercancel", (e) => {
    if (e.pointerId === activePointerId) { activePointerId = null; isPanning = false; }
  });

  function hideGardenQuickBubble() {
    if (!gardenQuickBubble) return;
    gardenQuickBubble.classList.add("hidden");
    gardenQuickBubble.innerHTML = "";
  }

  function showCatQuickBubble(catId) {
    if (!gardenQuickBubble) return;
    const info = G.CAT_CATALOG.find((c) => c.id === catId);
    const cs = ensureCatState(catId);
    const a = catActors[catId];
    if (!info || !a) { hideGardenQuickBubble(); return; }
    const slot = getCurrentMealSlot();
    const slotFed = Boolean(cs.fedSlotsToday[slot.key]);

    gardenQuickBubble.innerHTML = `
      ${cs.unhappy ? `<button type="button" class="gqb-btn" id="gqbCheerBtn">🎾 ${info.name} aufmuntern</button>` : ""}
      <button type="button" class="gqb-btn ${cs.unhappy ? "secondary" : ""}" id="gqbFeedBtn" ${slotFed ? "disabled" : ""}>
        ${slotFed ? `✅ ${slot.label.split(" ")[0]} satt (${cs.feedsToday}/3)` : `🐟 ${slot.label.split(" ")[0]} füttern`}
      </button>
      <button type="button" class="gqb-btn secondary" id="gqbPetBtn" aria-label="Streicheln">🖐️</button>
    `;
    gardenQuickBubble.classList.remove("hidden");

    const cheerBtn = gardenQuickBubble.querySelector("#gqbCheerBtn");
    if (cheerBtn) cheerBtn.addEventListener("click", () => triggerEnergizeCatQuiz(catId));
    gardenQuickBubble.querySelector("#gqbFeedBtn").addEventListener("click", () => {
      if (slotFed) return;
      triggerCatFeedQuiz(catId);
    });
    gardenQuickBubble.querySelector("#gqbPetBtn").addEventListener("click", () => {
      petCatNow(catId);
    });
  }

  function showPlotQuickBubble(col, row) {
    if (!gardenQuickBubble) return;
    const key = `${col},${row}`;
    const g = getGarden();
    const plot = g.plots[key];
    if (!plot) { hideGardenQuickBubble(); return; }

    const cat = G.GARDEN_CATALOG.find((c) => c.type === plot.type) || G.GARDEN_CATALOG[0];
    if (plot.isPlant) {
      gardenQuickBubble.innerHTML = plot.wilted
        ? `<button type="button" class="gqb-btn" id="gqbReviveBtn">🌸 ${cat.name} heilen (1 Frage)</button>`
        : `<button type="button" class="gqb-btn" id="gqbWaterBtn">💧 ${plot.stage < 2 ? `${cat.name} blühen` : `${cat.name} gießen`}</button>`;
      gardenQuickBubble.classList.remove("hidden");
      if (plot.wilted) {
        gardenQuickBubble.querySelector("#gqbReviveBtn").addEventListener("click", () => triggerReviveFlowerQuiz(col, row));
      } else {
        gardenQuickBubble.querySelector("#gqbWaterBtn").addEventListener("click", () => triggerPlotWaterQuiz(col, row));
      }
    } else if (plot.type === "bowl") {
      const bowlAmt = plot.food ? 1 : 0;
      gardenQuickBubble.innerHTML = `
        <button type="button" class="gqb-btn" id="gqbBowlBtn" ${bowlAmt >= 1 ? "disabled" : ""}>
          ${bowlAmt >= 1 ? "✨ Napf voll (1/1)" : "🐟 Napf füllen (0/1)"}
        </button>
      `;
      gardenQuickBubble.classList.remove("hidden");
      gardenQuickBubble.querySelector("#gqbBowlBtn").addEventListener("click", () => {
        if ((plot.food || 0) >= 1) return;
        triggerBowlFillQuiz(col, row);
      });
    } else {
      hideGardenQuickBubble();
    }
  }

  function handleGardenTap(lx, ly, sx, sy) {
    const g = getGarden();
    const isFS = document.body.classList.contains("garden-fs");

    if (shootingStar && Math.hypot(sx - shootingStar.x, sy - shootingStar.y) < 28) {
      shootingStar = null;
      window.WB.playSfx("star"); window.WB.haptic([15, 30, 15]);
      window.WB.addGardenReward(0, 1);
      spawnSparklesAt(lx, ly, "🌠", 8);
      window.WB.showToast("🌠 Sternschnuppe gefangen! +1 ❤️ Herz!");
      window.WB.unlockAchievement("star_catcher");
      return;
    }

    for (const pb of plantBubbles) {
      if (Math.hypot(lx - pb.x, ly - (pb.y - 28)) < 26 && pb.wordObj) {
        window.WB.pausePodcastIfRunning();
        window.WB.playAudioFile(pb.wordObj.aw, pb.wordObj.w);
        spawnSparklesAt(pb.x, pb.y - 16, "🔊", 3);
        return;
      }
    }

    if (postmanBird.active && Math.hypot(lx - postmanBird.x, ly - postmanBird.y) < 22) {
      if (postmanBird.rewardReady) {
        postmanBird.rewardReady = false;
        spawnSparklesAt(postmanBird.x, postmanBird.y, "💌", 6);
        const vocab = window.WB.state.vocab;
        if (vocab.length) {
          const wObj = vocab[Math.floor(Math.random() * vocab.length)];
          window.WB.pausePodcastIfRunning();
          window.WB.playAudioFile(wObj.aw, wObj.w);
          window.WB.showToast(`📬 Wort-Postkarte: „${wObj.w}“ — ${getWordDef(wObj, true)}`);
        } else {
          window.WB.playSfx("tap");
          window.WB.showToast("📬 Der Garten-Postbote grüßt freundlich!");
        }
      }
      return;
    }

    for (let i = 0; i < (g.messes || []).length; i++) {
      const m = g.messes[i];
      if (Math.hypot(lx - m.x, ly - m.y) < 18) {
        g.messes.splice(i, 1);
        window.WB.saveProgress(); refreshGardenHud();
        window.WB.playSfx("sweep"); window.WB.haptic(12);
        spawnSparklesAt(m.x, m.y, "✨", 5);
        window.WB.showToast("🧹 Blitzblank sauber!");
        return;
      }
    }

    for (const yb of yarnBalls) {
      if (Math.hypot(lx - yb.x, ly - yb.y) < 15) {
        const ang = Math.random() * Math.PI * 2;
        yb.vx = Math.cos(ang) * 85; yb.vy = Math.sin(ang) * 58;
        window.WB.playSfx("yarn"); spawnSparklesAt(yb.x, yb.y - 4, "🧶", 3);
        spawnSoapBubblesAt(yb.x, yb.y - 6, 2);
        return;
      }
    }

    for (const catId of g.activeCats || []) {
      const a = catActors[catId];
      if (a && Math.hypot(lx - a.x, ly - a.y) < 22) {
        selectedCatId = catId; selectedPlotKey = null;
        const mood = getCatMood(catId).key;
        a.fun = Math.min(100, a.fun + 16);
        if (a.mode !== "in_box" && a.mode !== "on_tree") hopActor(a, mood === "ecstatic" ? 46 : 36);
        sayQuietly(a, mood === "cranky" ? "Fütter/ermuntere mich! 😾" : mood === "ecstatic" ? "Schnurr! ♥✨" : "Miau! ♥", true);
        window.WB.playSfx("meow"); window.WB.haptic(14);
        spawnSparklesAt(a.x, a.y - 8, mood === "cranky" ? "💢" : "♥", 5);
        showCatQuickBubble(catId);
        if (!isFS) renderCatInspectPanel(catId);
        return;
      }
    }

    if (duck.active && Math.hypot(lx - duck.x, ly - duck.y) < 20) {
      window.WB.playSfx("quack"); spawnSparklesAt(duck.x, duck.y - 8, "🦆", 4);
      window.WB.showToast("🦆 Quak! Die Entenfamilie paddelt fröhlich!");
      return;
    }

    if (hedgehog.active && Math.hypot(lx - hedgehog.x, ly - hedgehog.y) < 18) {
      hedgehog.curled = true; hedgehog.curlT = 5.5;
      window.WB.playSfx("tap"); spawnSparklesAt(hedgehog.x, hedgehog.y - 6, "🦔", 4);
      window.WB.showToast("🦔 Der kleine Igel rollt sich gemütlich ein!");
      return;
    }

    if (!frog.ducking && Math.hypot(lx - 34, ly - 132) < 22) {
      if (frog.hop <= 1) frog.hopV = 68;
      window.WB.playSfx("ribbit"); spawnSparklesAt(34, 126, "💧", 5);
      window.WB.showToast("🐸 Quak! Der Teich-Frosch grüßt!");
      return;
    }

    if (lx >= G.MEADOW_X && lx < G.MEADOW_X + G.COLS * G.CELL_W && ly >= G.MEADOW_Y && ly < G.MEADOW_Y + G.ROWS * G.CELL_H) {
      const col = Math.floor((lx - G.MEADOW_X) / G.CELL_W);
      const row = Math.floor((ly - G.MEADOW_Y) / G.CELL_H);
      selectedCatId = null; selectedPlotKey = `${col},${row}`;
      window.WB.playSfx("tap");

      const mochiAct = catActors.mochi;
      if (mochiAct && mochiAct.energy > 35 && mochiAct.mode !== "in_box" && mochiAct.mode !== "on_tree") {
        mochiAct.goal = { type: "follow_tap", tx: Math.max(G.MEADOW_X + 16, Math.min(500, lx + 16)), ty: Math.max(G.MEADOW_Y + 14, Math.min(G.WORLD_H - 14, ly)), actMode: "sit", holdTime: 8, speed: 20 };
        mochiAct.phase = "travel";
      }
      showPlotQuickBubble(col, row);
      if (!isFS) renderGardenPanel(col, row);
      return;
    }

    closeGardenPanel();
    window.WB.playSfx(lx < 140 && ly > 108 ? "water" : "tap");
    spawnSparklesAt(lx, ly, lx < 140 && ly > 108 ? "💧" : ly < 76 ? "✨" : "🌿", 4);
  }

  function setFullscreen(on) {
    document.body.classList.toggle("garden-fs", on);
    gardenViewport.classList.toggle("fullscreen", on);
    exitFullscreenBtn.classList.toggle("hidden", !on);
    if (on) { gardenPanel.classList.add("hidden"); }
    setTimeout(syncCanvasResolution, 40);
  }
  window.exitGardenFullscreen = function () {
    if (document.body.classList.contains("garden-fs")) setFullscreen(false);
  };

  gardenFullscreenBtn.addEventListener("click", () => { window.WB.playSfx("tap"); setFullscreen(true); });
  exitFullscreenBtn.addEventListener("click", () => { window.WB.playSfx("tap"); setFullscreen(false); });
  window.addEventListener("keydown", (e) => { if (e.key === "Escape") window.exitGardenFullscreen(); });

  /* =========================================================
     6. 1-QUESTION LEARNING CARE QUIZ (SWAP + 3-FAIL GRACE!)
     ========================================================= */
  function startCareQuiz({ title, actionDoneText, logEmoji, onComplete }) {
    window.WB.pausePodcastIfRunning();
    const vocab = window.WB.state.vocab || [];
    if (vocab.length < 2) { onComplete(true); return; }

    let fails = 0;
    const usedIds = new Set();

    function pickCareQuestion() {
      let pool = prioritizeFading(vocab.filter((v) => (v.zh || v.en) && !usedIds.has(v.id)));
      if (!pool.length) { usedIds.clear(); pool = prioritizeFading(vocab.filter((v) => v.zh || v.en)); }
      const item = pool[Math.floor(Math.random() * Math.min(6, pool.length))] || vocab[0];
      usedIds.add(item.id);

      const types = ["meaning"];
      if (["der", "die", "das"].includes(item.g)) types.push("gender");
      if (item.ex && vocab.length >= 4 && window.WB.extractWordVariants) {
        const variants = window.WB.extractWordVariants(item);
        if (variants.length) {
          const escaped = variants.map((v) => v.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
          const re = new RegExp(`(^|[^A-Za-zÄÖÜäöüß])((?:${escaped.join("|")})[a-zäöüß]{0,3})(?=$|[^A-Za-zÄÖÜäöüß])`, "i");
          if (re.test(item.ex)) types.push("cloze");
        }
      }
      const qType = types[Math.floor(Math.random() * types.length)];
      return { item, qType };
    }

    function renderCareQuestion() {
      const { item, qType } = pickCareQuestion();
      preloadQuestionPair(item, null);

      gameModalTitle.textContent = title;
      gameModalProg.textContent = fails > 0 ? `Versuch ${fails + 1}/3` : "1 Frage";
      gameModalCombo.classList.add("hidden");
      gameModalBar.style.width = `${Math.round((fails / 3) * 100)}%`;

      let promptHtml = "";
      let answerHtml = "";
      if (qType === "gender") {
        const { head } = window.WB.parseGermanWord(item);
        const lenCls = head.length >= 20 ? "xlong-w" : head.length >= 14 ? "long-w" : "";
        promptHtml = `
          <div class="quiz-prompt-box">
            <div class="gender-noun-big ${lenCls}">___ ${window.WB.escapeHtml(head)}</div>
            <div class="quiz-sub-zh" style="margin-bottom:8px;">${window.WB.escapeHtml(getWordDef(item, true))}</div>
          </div>
        `;
        answerHtml = `<div class="gender-btn-row"><button class="g-sort-btn der" data-ans="der">der</button><button class="g-sort-btn die" data-ans="die">die</button><button class="g-sort-btn das" data-ans="das">das</button></div>`;
      } else if (qType === "cloze") {
        const variants = window.WB.extractWordVariants(item);
        const escaped = variants.map((v) => v.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
        const re = new RegExp(`(^|[^A-Za-zÄÖÜäöüß])((?:${escaped.join("|")})[a-zäöüß]{0,3})(?=$|[^A-Za-zÄÖÜäöüß])`, "i");
        const m = re.exec(item.ex);
        const matchedWord = m ? m[2] : item.w;
        const start = m ? m.index + m[1].length : 0;
        const blanked = m
          ? `${window.WB.escapeHtml(item.ex.slice(0, start))}<span class="cloze-blank">_____</span>${window.WB.escapeHtml(item.ex.slice(start + matchedWord.length))}`
          : window.WB.escapeHtml(item.ex);
        const getCleanToken = (v) => window.WB.getCoreHeadword(v).replace(/^sich\s+/i, "").split(/\s+/)[0] || v.w;
        const distractors = pickUniqueDistractors(
          vocab.filter((v) => v.id !== item.id && getCleanToken(v).length >= 3),
          matchedWord.toLowerCase(),
          (v) => getCleanToken(v).toLowerCase(),
          3
        ).map(getCleanToken);
        const opts = shuffleArr([matchedWord, ...distractors]);
        promptHtml = `
          <div class="quiz-prompt-box">
            <div class="cloze-sentence" id="careClozeSent">${blanked}</div>
            <div class="quiz-sub-zh" style="margin-bottom:9px;">${window.WB.escapeHtml(getWordDef(item, true))}</div>
            <button class="audio-btn primary ico-only" id="carePlayBtn"><span class="wave-bars"><i></i><i></i><i></i></span><span>💬</span></button>
          </div>
        `;
        answerHtml = `<div class="quiz-options" id="careOpts">${opts.map((o) => `<button class="quiz-opt-btn" data-ans="${window.WB.escapeHtml(o)}">${window.WB.escapeHtml(o)}</button>`).join("")}</div>`;
        item._careTarget = matchedWord;
      } else {
        const distractors = pickUniqueDistractors(vocab, getWordDef(item, true), (v) => getWordDef(v, true), 3);
        const opts = shuffleArr([item, ...distractors]);
        promptHtml = `
          <div class="quiz-prompt-box">
            <div style="display:flex;justify-content:center;margin-bottom:8px;">${window.WB.renderGermanWordHtml(item)}</div>
            <button class="audio-btn primary ico-only" id="carePlayBtn"><span class="wave-bars"><i></i><i></i><i></i></span><span>🔊</span></button>
          </div>
        `;
        answerHtml = `<div class="quiz-options" id="careOpts">${opts.map((o) => `<button class="quiz-opt-btn" data-ans="${window.WB.escapeHtml(o.id)}">${window.WB.escapeHtml(getWordDef(o, true))}</button>`).join("")}</div>`;
      }

      gameModalBody.innerHTML = `
        <div class="care-swap-row">
          <span class="care-hint-badge">🎓 Richtig antworten — oder nach 3 Versuchen!</span>
          <button type="button" class="care-swap-btn" id="careSwapBtn">🔄 Andere Frage</button>
        </div>
        ${promptHtml}
        ${answerHtml}
        <div id="careFb"></div>
      `;

      const playBtn = gameModalBody.querySelector("#carePlayBtn");
      if (playBtn) {
        const audioPath = qType === "cloze" ? item.aex : item.aw;
        const audioTxt = qType === "cloze" ? item.ex : item.w;
        playBtn.addEventListener("click", () => window.WB.playAudioFile(audioPath, audioTxt, playBtn));
        window.WB.playAudioFile(audioPath, audioTxt, playBtn);
      }

      const swapBtn = gameModalBody.querySelector("#careSwapBtn");
      let answered = false;

      swapBtn.addEventListener("click", () => {
        if (answered) return;
        window.WB.playSfx("tap");
        renderCareQuestion();
      });

      const btns = gameModalBody.querySelectorAll("[data-ans]");
      btns.forEach((btn) => {
        btn.addEventListener("click", () => {
          if (answered) return;
          answered = true;
          swapBtn.disabled = true;

          const chosen = btn.dataset.ans;
          const isRight = qType === "gender"
            ? chosen === item.g
            : qType === "cloze"
              ? chosen === item._careTarget
              : chosen === item.id;

          if (qType !== "gender") {
            if (isRight) btn.classList.add("correct");
            else {
              btn.classList.add("wrong");
              btns.forEach((b) => {
                const match = qType === "cloze" ? b.dataset.ans === item._careTarget : b.dataset.ans === item.id;
                if (match) b.classList.add("correct");
              });
            }
          }
          if (qType === "cloze") {
            const sentEl = gameModalBody.querySelector("#careClozeSent");
            if (sentEl) sentEl.innerHTML = window.WB.highlightInExample(item);
          }

          applyLearningOutcome(item, isRight, logEmoji);
          const fbEl = gameModalBody.querySelector("#careFb");

          if (isRight) {
            gameModalBar.style.width = "100%";
            gameModalProg.textContent = "Erledigt!";
            window.WB.playSfx("correct"); window.WB.haptic(15);
            onComplete(true);
            fbEl.innerHTML = `
              <div class="quiz-feedback g-${item.g}">
                <div style="font-weight:900;color:var(--das);margin-bottom:5px;">✅ Richtig! ${actionDoneText}</div>
                <div style="display:flex;justify-content:center;">${window.WB.renderGermanWordHtml(item)}</div>
                ${window.WB.renderAnatomyHtml(item)}
                ${window.WB.renderMiniAudioHtml(item)}
              </div>
              <button class="next-q-btn" id="careDoneBtn">👍 Super!</button>
            `;
            window.WB.bindMiniAudio(fbEl, item);
            fbEl.querySelector("#careDoneBtn").addEventListener("click", closeGameModal);
          } else {
            fails += 1;
            window.WB.playSfx("wrong"); window.WB.haptic([18, 25, 18]);

            if (fails >= 3) {
              gameModalBar.style.width = "100%";
              gameModalProg.textContent = "Geschafft!";
              onComplete(false);
              fbEl.innerHTML = `
                <div class="quiz-feedback g-${item.g}">
                  <div style="font-weight:900;color:var(--accent-ink);margin-bottom:5px;">💪 Nicht aufgeben — weiter üben! ${actionDoneText}</div>
                  <div style="display:flex;justify-content:center;">${window.WB.renderGermanWordHtml(item)}</div>
                  <div style="font-size:0.86rem;color:var(--ink-2);margin-top:4px;">${window.WB.escapeHtml(getWordDef(item, true))}</div>
                  ${window.WB.renderAnatomyHtml(item)}
                  ${window.WB.renderMiniAudioHtml(item)}
                </div>
                <button class="next-q-btn" id="careDoneBtn">🌱 Weiter im Garten</button>
              `;
              window.WB.bindMiniAudio(fbEl, item);
              fbEl.querySelector("#careDoneBtn").addEventListener("click", closeGameModal);
            } else {
              fbEl.innerHTML = `
                <div class="quiz-feedback g-${item.g}">
                  <div style="font-weight:900;color:var(--die);margin-bottom:5px;">❌ Fast! Noch eine Frage (${fails}/3)</div>
                  <div style="display:flex;justify-content:center;">${window.WB.renderGermanWordHtml(item)}</div>
                  <div style="font-size:0.86rem;color:var(--ink-2);margin-top:4px;">${window.WB.escapeHtml(getWordDef(item, true))}</div>
                  ${window.WB.renderAnatomyHtml(item)}
                  ${window.WB.renderMiniAudioHtml(item)}
                </div>
                <button class="next-q-btn" id="careRetryBtn">➡️ Nächste Frage</button>
              `;
              window.WB.bindMiniAudio(fbEl, item);
              fbEl.querySelector("#careRetryBtn").addEventListener("click", () => {
                window.WB.playSfx("tap");
                renderCareQuestion();
              });
            }
          }
          fbEl.scrollIntoView({ behavior: "smooth", block: "nearest" });
        });
      });
    }

    openGameModal();
    renderCareQuestion();
  }

  /* =========================================================
     7. GARDEN ACTIONS, TOP-ROW PANEL ICONS & 5/5 CAT RESCUE
     ========================================================= */
  function closeGardenPanel() {
    selectedPlotKey = null;
    selectedCatId = null;
    hideGardenQuickBubble();
    gardenPanel.classList.add("hidden");
  }

  function petCatNow(catId) {
    const cs = ensureCatState(catId);
    const a = catActors[catId];
    if (!a) return;
    if (cs.unhappy) {
      sayQuietly(a, "Traurig… 😿", true);
      window.WB.playSfx("tap");
      window.WB.showToast("😿 Tippe 🎾 Aufmuntern und löse 1 Frage!");
      return;
    }
    a.fun = Math.min(100, a.fun + 14);
    if (a.mode !== "in_box" && a.mode !== "on_tree") hopActor(a, cs.feedsToday >= 3 ? 44 : 34);
    sayQuietly(a, "Schnurr~ ♥", true);
    spawnSparklesAt(a.x, a.y - 8, "♥", 5);
    spawnSoapBubblesAt(a.x, a.y - 10, 2);
    window.WB.playSfx("meow");
    window.WB.haptic(12);
    if (!document.body.classList.contains("garden-fs") && selectedCatId === catId) renderCatInspectPanel(catId);
  }

  function triggerEnergizeCatQuiz(catId) {
    const info = G.CAT_CATALOG.find((c) => c.id === catId);
    const cs = ensureCatState(catId);
    const a = catActors[catId] || createCatActor(catId);
    if (!info) return;
    startCareQuiz({
      title: `🎾 ${info.name} aufmuntern`,
      actionDoneText: `${info.name} hat wieder volle Energie!`,
      logEmoji: "🎾",
      onComplete: () => {
        cs.unhappy = false;
        a.energy = 88;
        a.fun = 92;
        logCatDiary(catId, "🎾 Wurde fröhlich aufgemuntert!");
        if (a.mode !== "in_box" && a.mode !== "on_tree") hopActor(a, 46);
        sayQuietly(a, "Juhu! 🎾♥", true);
        spawnSparklesAt(a.x, a.y - 10, "✨", 7);
        window.WB.playSfx("fanfare");
        window.WB.saveProgress();
        refreshGardenHud();
        if (selectedCatId === catId) {
          showCatQuickBubble(catId);
          if (!document.body.classList.contains("garden-fs")) renderCatInspectPanel(catId);
        }
      },
    });
  }

  function triggerCatFeedQuiz(catId) {
    const info = G.CAT_CATALOG.find((c) => c.id === catId);
    const cs = ensureCatState(catId);
    const a = catActors[catId] || createCatActor(catId);
    const slot = getCurrentMealSlot();
    if (!info || cs.fedSlotsToday[slot.key]) {
      if (info && cs.fedSlotsToday[slot.key]) window.WB.showToast(`✅ ${info.name} ist für ${slot.label} schon satt! Nächste: ${slot.nextLabel}`);
      return;
    }
    startCareQuiz({
      title: `🐟 ${info.name} (${slot.label})`,
      actionDoneText: `${info.name} wurde für ${slot.label} gefüttert!`,
      logEmoji: "🐟",
      onComplete: (passed) => {
        cs.fedSlotsToday[slot.key] = true;
        cs.feedsToday = ["m", "a", "n"].filter((k) => Boolean(cs.fedSlotsToday[k])).length;
        cs.lastFedDate = window.WB.todayKey();
        cs.feedsDate = window.WB.todayKey();
        cs.leftGarden = false;
        a.hunger = Math.min(100, a.hunger + 38);
        a.fun = Math.min(100, a.fun + 12);
        logCatDiary(catId, `${slot.label}: Leckeren Fisch bekommen (${cs.feedsToday}/3)`);
        hopActor(a, 46);
        sayQuietly(a, cs.feedsToday >= 3 ? "YUMMY!! ✨♥" : "Lecker! ♥", true);
        spawnSparklesAt(a.x, a.y - 10, cs.feedsToday >= 3 ? "✨" : "♥", 7);
        window.WB.playSfx(cs.feedsToday === 3 ? "fanfare" : "meow");
        window.WB.saveProgress();
        refreshGardenHud();
        if (selectedCatId === catId) {
          showCatQuickBubble(catId);
          if (!document.body.classList.contains("garden-fs")) renderCatInspectPanel(catId);
        }
        if (!passed) window.WB.showToast(`🐟 ${info.name} trotzdem gefüttert — weiter üben!`);
      },
    });
  }

  function triggerReviveFlowerQuiz(col, row) {
    const key = `${col},${row}`;
    const g = getGarden();
    const plot = g.plots[key];
    if (!plot || !plot.isPlant) return;
    const cat = G.GARDEN_CATALOG.find((c) => c.type === plot.type) || G.GARDEN_CATALOG[0];
    startCareQuiz({
      title: `🌸 ${cat.name} heilen`,
      actionDoneText: `${cat.name} blüht wieder!`,
      logEmoji: "🌸",
      onComplete: () => {
        plot.wilted = false;
        plot.stage = 2;
        plot.isThirsty = false;
        window.WB.saveProgress();
        refreshGardenHud();
        window.WB.playSfx("fanfare");
        const fx = G.MEADOW_X + col * G.CELL_W + G.CELL_W / 2, fy = G.MEADOW_Y + row * G.CELL_H + G.CELL_H - 7;
        spawnSparklesAt(fx, fy - 14, "🌸", 8);
        if (selectedPlotKey === key) {
          showPlotQuickBubble(col, row);
          if (!document.body.classList.contains("garden-fs")) renderGardenPanel(col, row);
        }
      },
    });
  }

  function triggerPlotWaterQuiz(col, row) {
    const key = `${col},${row}`;
    const g = getGarden();
    const plot = g.plots[key];
    if (!plot || !plot.isPlant) return;
    const cat = G.GARDEN_CATALOG.find((c) => c.type === plot.type) || G.GARDEN_CATALOG[0];
    const wordObj = plot.wordId ? window.WB.state.vocab.find((v) => v.id === plot.wordId) : null;
    startCareQuiz({
      title: `💧 ${cat.name} gießen`,
      actionDoneText: `${cat.name} wurde gegossen!`,
      logEmoji: "💧",
      onComplete: (passed) => {
        const bloomedNow = plot.stage < 2;
        plot.stage = 2;
        plot.isThirsty = false;
        window.WB.saveProgress();
        refreshGardenHud();
        window.WB.playSfx(bloomedNow ? "fanfare" : "water");
        const fx = G.MEADOW_X + col * G.CELL_W + G.CELL_W / 2, fy = G.MEADOW_Y + row * G.CELL_H + G.CELL_H - 7;
        spawnSparklesAt(fx, fy - 14, bloomedNow ? "🌸" : "💧", 7);
        if (wordObj) {
          for (const id of ["mimi", "zimt"]) {
            const a = catActors[id];
            if (a && a.energy > 35 && a.mode !== "in_box" && a.mode !== "on_tree") {
              a.goal = { type: "sniff_flower", tx: Math.max(G.MEADOW_X + 14, fx + 14), ty: Math.min(G.WORLD_H - 14, fy + 2), wordId: wordObj.id, actMode: "sit", holdTime: 10, speed: 18 };
              a.phase = "travel";
            }
          }
        }
        if (selectedPlotKey === key) {
          showPlotQuickBubble(col, row);
          if (!document.body.classList.contains("garden-fs")) renderGardenPanel(col, row);
        }
        if (!passed) window.WB.showToast(`💧 ${cat.name} trotzdem gegossen — weiter üben!`);
      },
    });
  }

  function triggerBowlFillQuiz(col, row) {
    const g = getGarden();
    const key = `${col},${row}`;
    const plot = g.plots[key];
    if (!plot || plot.type !== "bowl" || (plot.food || 0) >= 1) return;
    startCareQuiz({
      title: "🐟 Futternapf füllen",
      actionDoneText: "Der Futternapf ist gefüllt!",
      logEmoji: "🐟",
      onComplete: (passed) => {
        const curPlot = g.plots[key];
        if (curPlot && curPlot.type === "bowl") curPlot.food = 1;
        window.WB.saveProgress();
        refreshGardenHud();
        window.WB.playSfx("plant");
        if (selectedPlotKey === key) {
          showPlotQuickBubble(col, row);
          if (!document.body.classList.contains("garden-fs")) renderGardenPanel(col, row);
        }
        window.WB.showToast(passed ? "🐟 Napf gefüllt — hungrige Katzen laufen los!" : "🐟 Napf trotzdem gefüllt — weiter üben!");
      },
    });
  }

  function renderCatInspectPanel(catId) {
    const g = getGarden();
    const info = G.CAT_CATALOG.find((c) => c.id === catId);
    const cs = ensureCatState(catId);
    const a = catActors[catId] || createCatActor(catId);
    const mood = getCatMood(catId);
    if (!info) return;

    const pips = [["m", "🌅"], ["a", "☀️"], ["n", "🌙"]].map(([k, ico]) => `<span class="feed-pip ${cs.fedSlotsToday[k] ? "filled" : ""}">${ico}</span>`).join("");
    const bff = getBestFriendName(catId);
    const diary = (g.catDiary && g.catDiary[catId]) || [];

    gardenPanel.classList.remove("hidden");
    gardenPanel.innerHTML = `
      <div class="gp-head">
        <span class="gp-title">🐾 ${info.name}<span class="cat-trait-pill">${info.traitIco} ${info.trait}</span></span>
        <div class="gp-top-actions">
          ${cs.unhappy ? `<button class="audio-btn ico-only" id="cheerCatBtn" aria-label="Aufmuntern">🎾</button>` : ""}
          <button class="audio-btn ico-only" id="petCatBtn" aria-label="Streicheln">🖐️</button>
          <button class="audio-btn ico-only" id="swapCatBtn" aria-label="Ins Haus">🏠</button>
          <button class="gp-close" id="gpCloseBtn">✕</button>
        </div>
      </div>
      <div class="cat-inspect-row">
        <canvas class="cat-preview-canvas" id="catInspectCanvas" width="56" height="56"></canvas>
        <div style="flex:1;font-size:0.82rem;line-height:1.4;">
          <div><strong>${mood.label}</strong></div>
          <div><span class="feed-pips">${pips}</span> (${cs.feedsToday}/3)${bff ? ` · 💞 <strong>${bff}</strong>` : ""}</div>
          <div style="color:var(--muted);margin-top:2px;">„${mood.key === "cranky" ? "Füttere oder ermuntere mich bitte! 😾" : info.quote}“</div>
        </div>
      </div>

      <div class="cat-needs-grid">
        <div class="need-box"><div class="need-top"><span>🐟 Satt</span><span>${Math.round(a.hunger)}%</span></div><div class="need-track"><div class="need-fill hunger" style="width:${Math.round(a.hunger)}%"></div></div></div>
        <div class="need-box"><div class="need-top"><span>⚡ Energie</span><span>${Math.round(a.energy)}%</span></div><div class="need-track"><div class="need-fill energy" style="width:${Math.round(a.energy)}%"></div></div></div>
        <div class="need-box"><div class="need-top"><span>🎾 Laune</span><span>${Math.round(a.fun)}%</span></div><div class="need-track"><div class="need-fill fun" style="width:${Math.round(a.fun)}%"></div></div></div>
      </div>

      ${diary.length ? `<div class="cat-diary-box"><div class="cat-diary-title">📖 Heute erlebt</div>${diary.slice(0, 3).map((d) => `<div>• ${window.WB.escapeHtml(d)}</div>`).join("")}</div>` : ""}
    `;

    const pc = gardenPanel.querySelector("#catInspectCanvas");
    const pctx = pc.getContext("2d"); pctx.imageSmoothingEnabled = false;
    G.drawPixelCat(pctx, 28, 36, info, { mode: "sit", mood: mood.key, scale: 1.8 });

    const cheerBtn = gardenPanel.querySelector("#cheerCatBtn");
    if (cheerBtn) cheerBtn.addEventListener("click", () => triggerEnergizeCatQuiz(catId));
    gardenPanel.querySelector("#gpCloseBtn").addEventListener("click", closeGardenPanel);
    gardenPanel.querySelector("#petCatBtn").addEventListener("click", () => petCatNow(catId));
    gardenPanel.querySelector("#swapCatBtn").addEventListener("click", () => {
      g.activeCats = g.activeCats.filter((id) => id !== catId); delete catActors[catId];
      window.WB.saveProgress(); refreshGardenHud(); closeGardenPanel();
    });
  }

  function pickWordForPlant(levelPref) {
    const vocab = window.WB.state.vocab;
    if (!vocab.length) return null;
    const stars = window.WB.state.progress.stars;
    let pool = vocab;
    if (levelPref === "STAR") { const st = vocab.filter((v) => stars[v.id]); if (st.length) pool = st; }
    else if (levelPref) { const fl = vocab.filter((v) => v.lvl === levelPref); if (fl.length) pool = fl; }
    return pool[Math.floor(Math.random() * pool.length)];
  }

  function renderGardenPanel(col, row) {
    const key = `${col},${row}`;
    const g = getGarden();
    const plot = g.plots[key];
    gardenPanel.classList.remove("hidden");

    if (!plot) {
      gardenPanel.innerHTML = `
        <div class="gp-head"><span class="gp-title">🌱 Feld (${col + 1}, ${row + 1})</span><button class="gp-close" id="gpCloseBtn">✕</button></div>
        <div class="plant-shop-grid" id="plantShopGrid"></div>
      `;
      gardenPanel.querySelector("#gpCloseBtn").addEventListener("click", closeGardenPanel);

      const grid = gardenPanel.querySelector("#plantShopGrid");
      G.GARDEN_CATALOG.forEach((cat) => {
        const btn = document.createElement("button");
        btn.className = "plant-opt"; btn.disabled = g.seeds < cat.cost;
        btn.innerHTML = `<span class="p-ico">${cat.ico}</span><span>${cat.name}</span><span class="p-cost">🌱 ${cat.cost}</span><span class="p-exp">${cat.isFlower ? "⏳ 2 T." : cat.isToy ? "🐱 Spielzeug" : "♾️"}</span>`;
        btn.addEventListener("click", () => {
          if (g.seeds < cat.cost) return;
          g.seeds -= cat.cost;
          const wordObj = cat.isPlant ? pickWordForPlant(cat.levelPref) : null;
          g.plots[key] = { type: cat.type, isPlant: cat.isPlant, isFlower: cat.isFlower, stage: cat.isPlant ? 1 : 2, wordId: wordObj ? wordObj.id : null, plantedAt: window.WB.nowMs() };
          syncYarnBalls(); window.WB.saveProgress(); refreshGardenHud();
          if (Object.keys(g.plots).length >= 8) window.WB.unlockAchievement("garden_lover");
          window.WB.playSfx("plant"); window.WB.haptic(14);
          spawnSparklesAt(G.MEADOW_X + col * G.CELL_W + G.CELL_W / 2, G.MEADOW_Y + row * G.CELL_H + 16, cat.ico, 6);
          showPlotQuickBubble(col, row);
          renderGardenPanel(col, row);
        });
        grid.appendChild(btn);
      });
      return;
    }

    const cat = G.GARDEN_CATALOG.find((c) => c.type === plot.type) || G.GARDEN_CATALOG[0];
    const wordObj = plot.wordId ? window.WB.state.vocab.find((v) => v.id === plot.wordId) : null;
    let timerBadge = "";
    if (plot.wilted) {
      timerBadge = `<span class="flower-timer-pill" style="color:var(--die);border-color:var(--die);">🥀 Verwelkt</span>`;
    } else if (cat.isFlower && plot.plantedAt) {
      const remHrs = Math.max(1, Math.ceil((G.FLOWER_TTL_MS - (window.WB.nowMs() - plot.plantedAt)) / 3600000));
      timerBadge = `<span class="flower-timer-pill">⏳ ${remHrs}h${plot.isThirsty ? " · 💧" : ""}</span>`;
    }

    if (plot.isPlant && wordObj) {
      const gDef = getWordDef(wordObj, false);
      gardenPanel.innerHTML = `
        <div class="gp-head">
          <span class="gp-title">${cat.ico} ${cat.name}${timerBadge}</span>
          <div class="gp-top-actions">
            <button class="audio-btn primary ico-only" id="gpPlayW" aria-label="Wort"><span class="wave-bars"><i></i><i></i><i></i></span><span>🔊</span></button>
            ${wordObj.ex ? `<button class="audio-btn ico-only" id="gpPlayEx" aria-label="Satz"><span class="wave-bars"><i></i><i></i><i></i></span><span>💬</span></button>` : ""}
            <button class="audio-btn danger ico-only" id="gpRemoveBtn" aria-label="Entfernen">🧹</button>
            <button class="gp-close" id="gpCloseBtn">✕</button>
          </div>
        </div>
        <div style="margin-bottom:4px;">${window.WB.renderGermanWordHtml(wordObj)}${window.WB.renderAnatomyHtml(wordObj)}</div>
        ${gDef ? `<div style="font-size:0.92rem;font-weight:700;color:var(--ink-2);margin-bottom:3px;">${window.WB.escapeHtml(gDef)}</div>` : ""}
        ${wordObj.ex ? `<div style="font-size:0.85rem;color:var(--muted);">${window.WB.renderExampleWithTransHtml(wordObj)}</div>` : ""}
      `;
      window.WB.bindTransToggles(gardenPanel);
      gardenPanel.querySelector("#gpCloseBtn").addEventListener("click", closeGardenPanel);
      gardenPanel.querySelector("#gpPlayW").addEventListener("click", (e) => { window.WB.pausePodcastIfRunning(); window.WB.playAudioFile(wordObj.aw, wordObj.w, e.currentTarget); });
      const exBtn = gardenPanel.querySelector("#gpPlayEx");
      if (exBtn) exBtn.addEventListener("click", (e) => { window.WB.pausePodcastIfRunning(); window.WB.playAudioFile(wordObj.aex, wordObj.ex, e.currentTarget); });
      gardenPanel.querySelector("#gpRemoveBtn").addEventListener("click", () => {
        delete g.plots[key]; g.seeds += cat.cost; window.WB.saveProgress(); refreshGardenHud(); closeGardenPanel();
      });
    } else if (plot.type === "bowl") {
      const bowlAmt = plot.food ? 1 : 0;
      gardenPanel.innerHTML = `
        <div class="gp-head">
          <span class="gp-title">🐟 Futternapf (${bowlAmt}/1 Portion)</span>
          <div class="gp-top-actions">
            <button class="audio-btn danger ico-only" id="gpRemoveBtn" aria-label="Entfernen">🧹</button>
            <button class="gp-close" id="gpCloseBtn">✕</button>
          </div>
        </div>
        <p style="font-size:0.82rem;color:var(--ink-2);">Tippe oben in der Garten-Blase auf <strong>🐟 Napf füllen</strong>, damit hungrige Katzen selbst fressen können!</p>
      `;
      gardenPanel.querySelector("#gpCloseBtn").addEventListener("click", closeGardenPanel);
      gardenPanel.querySelector("#gpRemoveBtn").addEventListener("click", () => {
        delete g.plots[key]; g.seeds += cat.cost; window.WB.saveProgress(); refreshGardenHud(); closeGardenPanel();
      });
    } else {
      const notes = {
        box: "📦 Neugierige Katzen laufen her und verstecken sich darin!",
        yarn: "🧶 Tippe das rote Wollknäuel direkt an — oder lass Söckchen es kicken!",
        cattree: "🌳 Müde Katzen klettern bis ganz nach oben zum Schlafen!",
        cushion: "🛏️ Kuscheliges Samtbett für entspannte Nickerchen!",
        fountain: "🌊 Frisches fließendes Wasser lockt neugierige Katzen an!",
        lantern: "🏮 Leuchtet bei Dämmerung & Nacht warm golden!",
        birdbath: "⛲ Kleine Vögel baden hier (wird mit Artikel-Ass golden!)",
        bench: "🪑 Hier putzen und träumen die Katzen besonders gern.",
        mushroom: "🍄 Kleine Glückspilze.",
      };
      gardenPanel.innerHTML = `
        <div class="gp-head">
          <span class="gp-title">${cat.ico} ${cat.name}</span>
          <div class="gp-top-actions">
            <button class="audio-btn danger ico-only" id="gpRemoveBtn" aria-label="Entfernen">🧹</button>
            <button class="gp-close" id="gpCloseBtn">✕</button>
          </div>
        </div>
        <p style="font-size:0.84rem;color:var(--ink-2);">${notes[plot.type] || ""}</p>
      `;
      gardenPanel.querySelector("#gpCloseBtn").addEventListener("click", closeGardenPanel);
      gardenPanel.querySelector("#gpRemoveBtn").addEventListener("click", () => {
        delete g.plots[key]; g.seeds += cat.cost; syncYarnBalls(); window.WB.saveProgress(); refreshGardenHud(); closeGardenPanel();
      });
    }
  }

  function startCatUnlockChallenge(info, cs) {
    window.WB.pausePodcastIfRunning();
    const vocab = window.WB.state.vocab || [];
    if (vocab.length < 5) {
      cs.leftGarden = false;
      cs.unhappy = false;
      cs.lastFedDate = window.WB.todayKey();
      window.WB.saveProgress();
      syncDailyGardenLifecycle();
      return;
    }

    const g = getGarden();
    const pickTypes = ["listen"];
    if (vocab.filter((v) => v.g === "der" || v.g === "die" || v.g === "das").length >= 5) pickTypes.push("gender");
    const chosenMode = pickTypes[Math.floor(Math.random() * pickTypes.length)];
    const source = chosenMode === "gender"
      ? shuffleArr(vocab.filter((v) => v.g === "der" || v.g === "die" || v.g === "das")).slice(0, 5)
      : shuffleArr(vocab.filter((v) => v.zh || v.en)).slice(0, 5);

    let idx = 0, score = 0;

    function renderStep() {
      if (idx >= source.length) {
        gameModalBar.style.width = "100%";
        gameModalProg.textContent = `${score}/5`;
        if (score === 5) {
          const slot = getCurrentMealSlot();
          cs.leftGarden = false;
          cs.unhappy = false;
          cs.lastFedDate = window.WB.todayKey();
          cs.feedsDate = window.WB.todayKey();
          cs.fedSlotsToday = { m: false, a: false, n: false, [slot.key]: true };
          cs.feedsToday = 1;
          if (g.activeCats.length < getMaxCats() && !g.activeCats.includes(info.id)) g.activeCats.push(info.id);
          window.WB.saveProgress();
          syncDailyGardenLifecycle();
          window.WB.playSfx("fanfare");
          window.WB.launchConfetti();
          gameModalBody.innerHTML = `
            <div style="text-align:center;padding:18px 8px;">
              <div style="font-size:2.8rem;margin-bottom:8px;">😻</div>
              <h2>${info.name} ist zurück!</h2>
              <p style="font-size:1rem;font-weight:800;color:var(--das);margin:8px 0 16px;">5 / 5 Perfekt! Willkommen daheim!</p>
              <button class="next-q-btn" id="unlockDoneBtn">🌻 Zum Garten</button>
            </div>
          `;
          gameModalBody.querySelector("#unlockDoneBtn").addEventListener("click", closeGameModal);
        } else {
          window.WB.playSfx("wrong");
          gameModalBody.innerHTML = `
            <div style="text-align:center;padding:18px 8px;">
              <div style="font-size:2.8rem;margin-bottom:8px;">🏠</div>
              <h2>Fast! (${score} / 5)</h2>
              <p style="font-size:0.86rem;color:var(--muted);margin:8px 0 16px;">Für <strong>${info.name}</strong> brauchst du alle 5 Fragen fehlerfrei (5/5)!</p>
              <button class="next-q-btn" id="unlockRetryBtn">🔄 Nochmal versuchen</button>
              <button class="reveal-btn icon-reveal" id="unlockCloseBtn" style="margin-top:8px;font-size:0.95rem;">Später</button>
            </div>
          `;
          gameModalBody.querySelector("#unlockRetryBtn").addEventListener("click", () => startCatUnlockChallenge(info, cs));
          gameModalBody.querySelector("#unlockCloseBtn").addEventListener("click", closeGameModal);
        }
        return;
      }

      const item = source[idx];
      preloadQuestionPair(item, source[idx + 1]);
      setModalHeader(`🏠 ${info.name} (5/5!)`, idx, 5, score);

      if (chosenMode === "gender") {
        const { head } = window.WB.parseGermanWord(item);
        const lenCls = head.length >= 20 ? "xlong-w" : head.length >= 14 ? "long-w" : "";
        gameModalBody.innerHTML = `
          <div class="quiz-prompt-box"><div class="gender-noun-big ${lenCls}">___ ${window.WB.escapeHtml(head)}</div><div class="quiz-sub-zh">${window.WB.escapeHtml(getWordDef(item, true))}</div></div>
          <div class="gender-btn-row"><button class="g-sort-btn der" data-g="der">der</button><button class="g-sort-btn die" data-g="die">die</button><button class="g-sort-btn das" data-g="das">das</button></div>
          <div id="ulFb"></div>
        `;
        let answered = false;
        gameModalBody.querySelectorAll(".g-sort-btn").forEach((btn) => {
          btn.addEventListener("click", () => {
            if (answered) return;
            answered = true;
            const ok = btn.dataset.g === item.g;
            if (ok) { score++; window.WB.playSfx("correct"); } else window.WB.playSfx("wrong");
            applyLearningOutcome(item, ok, "🏠");
            const fbEl = gameModalBody.querySelector("#ulFb");
            fbEl.innerHTML = `<div class="quiz-feedback g-${item.g}"><strong style="color:${ok ? "var(--das)" : "var(--die)"};">${ok ? "✅ Richtig!" : `❌ ${item.g}`}</strong><div style="display:flex;justify-content:center;margin-top:4px;">${window.WB.renderGermanWordHtml(item)}</div>${window.WB.renderMiniAudioHtml(item)}</div><button class="next-q-btn" id="ulNextBtn">${idx + 1 < 5 ? "➡️" : "🏁"}</button>`;
            window.WB.bindMiniAudio(fbEl, item);
            fbEl.querySelector("#ulNextBtn").addEventListener("click", () => { idx++; renderStep(); });
          });
        });
      } else {
        const targetDef = getWordDef(item, true);
        const distractors = pickUniqueDistractors(vocab.filter((v) => v.zh || v.en), targetDef, (v) => getWordDef(v, true), 3);
        const opts = shuffleArr([item, ...distractors]);
        gameModalBody.innerHTML = `
          <div class="quiz-prompt-box"><button class="audio-btn primary big-ico" id="ulPlayW"><span class="wave-bars"><i></i><i></i><i></i></span><span>🔊</span></button></div>
          <div class="quiz-options" id="ulOpts"></div>
          <div id="ulFb"></div>
        `;
        const pw = gameModalBody.querySelector("#ulPlayW");
        pw.addEventListener("click", () => window.WB.playAudioFile(item.aw, item.w, pw));
        window.WB.playAudioFile(item.aw, item.w, pw);
        let answered = false;
        const optsEl = gameModalBody.querySelector("#ulOpts");
        opts.forEach((opt) => {
          const btn = document.createElement("button");
          btn.className = "quiz-opt-btn";
          btn.textContent = getWordDef(opt, true);
          btn.addEventListener("click", () => {
            if (answered) return;
            answered = true;
            const ok = opt.id === item.id;
            if (ok) { score++; btn.classList.add("correct"); window.WB.playSfx("correct"); }
            else { btn.classList.add("wrong"); window.WB.playSfx("wrong"); optsEl.querySelectorAll(".quiz-opt-btn").forEach((b) => { if (b.textContent === targetDef) b.classList.add("correct"); }); }
            applyLearningOutcome(item, ok, "🏠");
            const fbEl = gameModalBody.querySelector("#ulFb");
            fbEl.innerHTML = `<div class="quiz-feedback g-${item.g}"><div style="display:flex;justify-content:center;">${window.WB.renderGermanWordHtml(item)}</div>${window.WB.renderMiniAudioHtml(item)}</div><button class="next-q-btn" id="ulNextBtn">${idx + 1 < 5 ? "➡️" : "🏁"}</button>`;
            window.WB.bindMiniAudio(fbEl, item);
            fbEl.querySelector("#ulNextBtn").addEventListener("click", () => { idx++; renderStep(); });
          });
          optsEl.appendChild(btn);
        });
      }
    }

    openGameModal();
    renderStep();
  }

  function openCatRosterModal() {
    window.WB.playSfx("tap");
    const g = getGarden();
    const maxC = getMaxCats();
    catRosterTitle.textContent = `🐾 Katzen-Haus (${g.unlockedCats.length}/10 · ${g.activeCats.length}/${maxC} aktiv)`;
    catRosterBody.innerHTML = `
      <div style="font-size:0.78rem;color:var(--muted);margin-bottom:6px;">
        Adoption: <strong>${G.CAT_UNLOCK_COST} ❤️</strong> (Du hast: <strong>❤️ ${g.hearts}</strong> · <strong>🌱 ${g.seeds}</strong>)
      </div>
      <div class="cat-roster-grid" id="catRosterGrid"></div>
    `;
    const grid = catRosterBody.querySelector("#catRosterGrid");

    for (const info of G.CAT_CATALOG) {
      const owned = g.unlockedCats.includes(info.id);
      const active = g.activeCats.includes(info.id);
      const cs = owned ? ensureCatState(info.id) : null;
      const sulking = owned && cs.leftGarden;

      const card = document.createElement("div");
      card.className = `cat-card ${active ? "active-field" : ""} ${!owned ? "locked" : ""} ${sulking ? "sulking" : ""}`;

      let statusTxt = "🔒 30 ❤️";
      let btnHtml = `<button class="cat-btn" ${g.hearts < G.CAT_UNLOCK_COST ? "disabled" : ""}>Adoptieren</button>`;
      if (sulking) { statusTxt = "🏠 Heimgegangen"; btnHtml = `<button class="cat-btn lure">🎮 5/5 Rückhol-Spiel</button>`; }
      else if (active) { statusTxt = getCatMood(info.id).label; btnHtml = `<button class="cat-btn secondary">🏠 Ins Haus</button>`; }
      else if (owned) { statusTxt = "🏠 Im Haus"; btnHtml = `<button class="cat-btn" ${g.activeCats.length >= maxC ? "disabled" : ""}>🌻 In Garten</button>`; }

      card.innerHTML = `<canvas class="cat-preview-canvas" width="54" height="54"></canvas><strong>${info.name}</strong><span class="cat-breed">${info.traitIco} ${info.trait}</span><span class="cat-state">${statusTxt}</span>${btnHtml}`;
      const cnv = card.querySelector("canvas");
      const cctx = cnv.getContext("2d"); cctx.imageSmoothingEnabled = false;
      G.drawPixelCat(cctx, 27, 35, info, { mode: "sit", mood: sulking ? "cranky" : "happy", scale: 1.7 });

      card.querySelector(".cat-btn").addEventListener("click", () => {
        if (!owned) {
          if (g.hearts < G.CAT_UNLOCK_COST) return;
          g.hearts -= G.CAT_UNLOCK_COST; g.unlockedCats.push(info.id); ensureCatState(info.id);
          if (g.activeCats.length < maxC) g.activeCats.push(info.id);
          window.WB.playSfx("fanfare"); window.WB.launchConfetti();
          window.WB.showToast(`🎉 Willkommen, ${info.name} (${info.trait})! 🐾`);
          window.WB.saveProgress(); syncDailyGardenLifecycle(); openCatRosterModal();
        } else if (sulking) {
          catRosterModal.classList.add("hidden");
          if (window.WB.syncBulletinLayer) window.WB.syncBulletinLayer();
          startCatUnlockChallenge(info, cs);
        } else if (active) {
          g.activeCats = g.activeCats.filter((id) => id !== info.id); delete catActors[info.id]; window.WB.playSfx("tap");
          window.WB.saveProgress(); syncDailyGardenLifecycle(); openCatRosterModal();
        } else {
          if (g.activeCats.length >= maxC) return;
          g.activeCats.push(info.id); window.WB.playSfx("meow");
          window.WB.saveProgress(); syncDailyGardenLifecycle(); openCatRosterModal();
        }
      });
      grid.appendChild(card);
    }
    catRosterModal.classList.remove("hidden");
    if (window.WB.syncBulletinLayer) window.WB.syncBulletinLayer();
  }
  openCatRosterBtn.addEventListener("click", openCatRosterModal);
  closeCatRosterBtn.addEventListener("click", () => {
    catRosterModal.classList.add("hidden");
    if (window.WB.syncBulletinLayer) window.WB.syncBulletinLayer();
  });

  const WEATHER_CYCLE = ["auto", "dawn", "morning", "day", "sunset", "twilight", "night", "rain"];
  weatherToggleBtn.addEventListener("click", () => {
    window.WB.playSfx("tap");
    const g = getGarden();
    const prev = g.weatherMode || "auto";
    g.weatherMode = WEATHER_CYCLE[(WEATHER_CYCLE.indexOf(prev) + 1) % WEATHER_CYCLE.length];
    if (prev === "rain" && g.weatherMode !== "rain") rainbowT = 14;
    window.WB.saveProgress(); refreshGardenHud();
    const env = G.resolveEnvironment(g.weatherMode, window.WB.isNight(), g.seasonMode || "auto", new Date(window.WB.nowMs()));
    window.WB.showToast(`${env.label}${g.weatherMode === "auto" ? " (Auto)" : ""}`);
  });

  cleanAllMessBtn.addEventListener("click", () => {
    const g = getGarden();
    if (!g.messes || !g.messes.length) return;
    for (const m of g.messes) spawnSparklesAt(m.x, m.y, "✨", 4);
    g.messes = []; window.WB.saveProgress(); refreshGardenHud();
    window.WB.playSfx("sweep"); window.WB.showToast("🧹 Alles blitzblank!");
  });

  /* =========================================================
     8. 🐾 SECRET CHEAT DOOR (CLEAN 2-RESOURCE CHEATS)
     ========================================================= */
  const bindCheat = (id, fn) => {
    const el = document.getElementById(id);
    if (el) el.addEventListener("click", fn);
  };

  bindCheat("secretDoorToggle", () => {
    window.WB.playSfx("tap"); document.getElementById("secretCheatDrawer").classList.toggle("hidden"); refreshGardenHud();
  });
  bindCheat("cheatAddHearts", () => { window.WB.addGardenReward(0, 30); window.WB.playSfx("correct"); window.WB.showToast("🗝️ +30 ❤️ Herzen!"); });
  bindCheat("cheatAddSeeds", () => { window.WB.addGardenReward(10, 0); window.WB.playSfx("plant"); window.WB.showToast("🗝️ +10 🌱 Samen!"); });

  bindCheat("cheatUnlockAllCats", () => {
    const g = getGarden();
    const maxC = getMaxCats();
    for (const c of G.CAT_CATALOG) {
      if (!g.unlockedCats.includes(c.id)) g.unlockedCats.push(c.id);
      const cs = ensureCatState(c.id);
      cs.leftGarden = false; cs.unhappy = false; cs.lastFedDate = window.WB.todayKey();
      if (g.activeCats.length < maxC && !g.activeCats.includes(c.id)) g.activeCats.push(c.id);
    }
    window.WB.saveProgress(); syncDailyGardenLifecycle(); window.WB.renderStats();
    window.WB.playSfx("fanfare"); window.WB.launchConfetti();
    window.WB.showToast("🐾 Alle 10 Katzen freigeschaltet!");
  });

  bindCheat("cheatUnlockAchieve", () => {
    for (const a of window.WB.ACHIEVEMENTS) window.WB.state.progress.achievements[a.id] = true;
    window.WB.saveProgress(); window.WB.renderStats(); window.WB.renderAchievements(); window.WB.playSfx("fanfare");
    window.WB.showToast("🏆 Alle 8 Abzeichen + Enten, Koi & Igel!");
  });

  bindCheat("cheatToggleRain", () => {
    const g = getGarden();
    if (g.weatherMode === "rain") { g.weatherMode = "auto"; rainbowT = 14; }
    else g.weatherMode = "rain";
    window.WB.saveProgress(); refreshGardenHud(); window.WB.playSfx("water");
    window.WB.showToast(g.weatherMode === "rain" ? "🌧️ Regen aktiviert!" : "🌈 Regenbogen & Auto-Wetter!");
  });

  const SEASON_CYCLE = ["auto", "spring", "summer", "autumn", "halloween", "winter", "xmas"];
  bindCheat("cheatCycleSeason", () => {
    const g = getGarden();
    const cur = g.seasonMode || "auto";
    g.seasonMode = SEASON_CYCLE[(SEASON_CYCLE.indexOf(cur) + 1) % SEASON_CYCLE.length];
    window.WB.saveProgress(); refreshGardenHud(); window.WB.playSfx("tap");
    const env = G.resolveEnvironment(g.weatherMode, window.WB.isNight(), g.seasonMode, new Date(window.WB.nowMs()));
    window.WB.showToast(`Saison: ${env.seasonLabel}`);
  });

  bindCheat("cheatNextDay", () => {
    const g = getGarden(); g.dayOffset = (g.dayOffset || 0) + 1;
    window.WB.saveProgress(); syncDailyGardenLifecycle(); window.WB.renderStats(); window.WB.playSfx("tap");
    window.WB.showToast(`⏩ +${g.dayOffset} Tag(e) vorgespult!`);
  });

  bindCheat("cheatResetDay", () => {
    const g = getGarden(); g.dayOffset = 0; g.seasonMode = "auto";
    window.WB.saveProgress(); syncDailyGardenLifecycle(); window.WB.renderStats(); window.WB.playSfx("tap");
    window.WB.showToast("🔄 Zeit & Saison zurück auf Heute!");
  });

  /* =========================================================
     9. TAB 3 (SPIELE): LEARN-CORE MINI-GAMES + MULTI-SELECT
     ========================================================= */
  function shuffleArr(arr) {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }

  function pickUniqueDistractors(list, excludeKey, getKey, count = 3) {
    const seen = new Set([excludeKey]);
    const out = [];
    for (const item of shuffleArr(list)) {
      const k = getKey(item);
      if (!k || seen.has(k)) continue;
      seen.add(k);
      out.push(item);
      if (out.length >= count) break;
    }
    return out;
  }

  function prioritizeFading(list) {
    return shuffleArr(list).sort((a, b) => {
      const aDue = window.WB.isWordDue(a.id) || window.WB.state.progress.again[a.id] ? 0 : 1;
      const bDue = window.WB.isWordDue(b.id) || window.WB.state.progress.again[b.id] ? 0 : 1;
      return aDue - bDue;
    });
  }

  function getGamePool() {
    const st = window.WB.state;
    const vocab = st.vocab;
    const pool = vocab.filter((v) => window.WB.matchesMultiScope(v, st.gameFilters, st.gameUnits, st.gamePosList));
    return pool.length >= 3 ? pool : vocab;
  }

  function openGameUnits() {
    const st = window.WB.state;
    return window.WB.renderMultiUnitStrip(gameUnitRow, st.gameFilters, st.gameUnits, (uKey) => {
      st.gameUnits = window.WB.toggleChipValue(st.gameUnits, uKey, st.gameMulti);
      window.WB.saveProgress(); openGameUnits();
      window.WB.updateAllFilterLabels();
    });
  }

  function openGamePos() {
    const st = window.WB.state;
    window.WB.renderMultiPosStrip(gamePosRow, st.gamePosList, (pos) => {
      st.gamePosList = window.WB.toggleChipValue(st.gamePosList, pos, st.gameMulti);
      window.WB.saveProgress(); openGamePos();
      window.WB.updateAllFilterLabels();
    });
  }

  function syncGameRowUi() {
    const st = window.WB.state;
    const gameRow = document.getElementById("gameLevelRow");
    window.WB.attachMultiToggleBtn(gameRow, () => st.gameMulti, (on) => {
      st.gameMulti = on;
      if (!on) {
        st.gameFilters = st.gameFilters.length ? [st.gameFilters[0]] : ["ALL"];
        st.gameUnits = window.WB.pruneUnitsForFilters(st.gameFilters, st.gameUnits.slice(0, 1));
        st.gamePosList = st.gamePosList.length ? [st.gamePosList[0]] : ["ALL"];
        if (!st.gameFilters.includes("ALL")) { st.gamePosList = ["ALL"]; gamePosOpen = false; gamePosRow.classList.add("hidden"); }
      }
      window.WB.applyRowChipClasses(gameRow, "glvl", st.gameFilters, st.gameMulti, gamePosOpen, gameUnitOpen);
      window.WB.saveProgress();
      window.WB.updateAllFilterLabels();
      window.WB.showToast(on ? "☑️ Mehrfachauswahl AN" : "◻️ Einzelauswahl AN");
    });
    window.WB.applyRowChipClasses(gameRow, "glvl", st.gameFilters, st.gameMulti, gamePosOpen, gameUnitOpen);
  }

  window.restoreSavedGameStrips = function () {
    const st = window.WB.state;
    if (!st.gamePosList.includes("ALL")) {
      gamePosOpen = true;
      openGamePos();
    }
    if (!st.gameUnits.includes("ALL")) {
      gameUnitOpen = true;
      openGameUnits();
    }
    syncGameRowUi();
  };

  document.querySelectorAll("#gameLevelRow .chip[data-glvl]").forEach((chip) => {
    chip.addEventListener("click", () => {
      window.WB.playSfx("tap");
      const st = window.WB.state;
      const target = chip.dataset.glvl;
      const isLevel = target === "A1" || target === "A2" || target === "B1";
      const isAll = target === "ALL";

      if (isAll) {
        if (!st.gameMulti) {
          const sameAll = st.gameFilters.includes("ALL");
          st.gameFilters = ["ALL"];
          st.gameUnits = ["ALL"]; gameUnitOpen = false; gameUnitRow.classList.add("hidden");
          gamePosOpen = sameAll ? !gamePosOpen : true;
        } else {
          gamePosOpen = !gamePosOpen;
        }
        if (gamePosOpen) openGamePos();
        else gamePosRow.classList.add("hidden");
      } else if (isLevel) {
        const wasActive = st.gameFilters.includes(target);
        st.gameFilters = window.WB.toggleChipValue(st.gameFilters, target, st.gameMulti);
        st.gameUnits = window.WB.pruneUnitsForFilters(st.gameFilters, st.gameUnits);
        if (!st.gameMulti) {
          st.gamePosList = ["ALL"]; gamePosOpen = false; gamePosRow.classList.add("hidden");
          gameUnitOpen = wasActive ? !gameUnitOpen : true;
          if (!wasActive) st.gameUnits = ["ALL"];
        } else {
          gameUnitOpen = st.gameFilters.some((f) => f === "A1" || f === "A2" || f === "B1");
        }
        if (gameUnitOpen) openGameUnits();
        else gameUnitRow.classList.add("hidden");
      } else {
        st.gameFilters = window.WB.toggleChipValue(st.gameFilters, target, st.gameMulti);
        st.gameUnits = window.WB.pruneUnitsForFilters(st.gameFilters, st.gameUnits);
        if (!st.gameMulti) {
          gameUnitOpen = false; gameUnitRow.classList.add("hidden");
          st.gamePosList = ["ALL"]; gamePosOpen = false; gamePosRow.classList.add("hidden");
        } else if (st.gameFilters.some((f) => f === "A1" || f === "A2" || f === "B1")) {
          openGameUnits();
        } else {
          gameUnitOpen = false; gameUnitRow.classList.add("hidden");
        }
      }
      syncGameRowUi();
      window.WB.saveProgress();
      window.WB.updateAllFilterLabels();
    });
  });

  function openGameModal() {
    gameModal.classList.remove("hidden");
    if (window.WB.syncBulletinLayer) window.WB.syncBulletinLayer();
  }

  function closeGameModal() {
    window.WB.stopAudio();
    gameModal.classList.add("hidden");
    if (window.WB.syncBulletinLayer) window.WB.syncBulletinLayer();
  }
  closeGameModalBtn.addEventListener("click", () => { window.WB.playSfx("tap"); closeGameModal(); });

  function setModalHeader(title, idx, total, combo) {
    gameModalTitle.textContent = title;
    gameModalProg.textContent = `${Math.min(idx + 1, total)}/${total}`;
    gameModalBar.style.width = `${Math.round((idx / total) * 100)}%`;
    if (combo >= 2) { gameModalCombo.textContent = `🔥 ×${combo}`; gameModalCombo.classList.remove("hidden"); }
    else gameModalCombo.classList.add("hidden");
  }

  function applyLearningOutcome(item, isRight, gameEmoji = "🎮") {
    const pr = window.WB.state.progress;
    if (isRight) {
      pr.known[item.id] = true; delete pr.again[item.id];
      window.WB.updateSrs(item.id, true);
      window.WB.recordDailyPractice(item.w, gameEmoji);
    } else {
      pr.again[item.id] = true;
      window.WB.updateSrs(item.id, false);
      window.WB.recordDailyPractice(item.w, "🔁");
    }
  }

  function preloadQuestionPair(curr, next) {
    if (curr) { window.WB.preloadAudio(curr.aw); if (curr.aex) window.WB.preloadAudio(curr.aex); }
    if (next) { window.WB.preloadAudio(next.aw); if (next.aex) window.WB.preloadAudio(next.aex); }
  }

  function showGameFinish(gameKey, title, score, total, replayFn) {
    gameModalBar.style.width = "100%"; gameModalProg.textContent = "Fertig!";
    const passed = score >= Math.ceil(total * 0.5);
    const gotDaily = passed ? window.WB.claimDailyGameReward(gameKey) : false;
    if (gameKey === "gender" && score === total && total >= 10) window.WB.unlockAchievement("artikel_ass");
    if (gameKey === "spell" && score === total && total >= 6) window.WB.unlockAchievement("spell_champ");
    if (passed) {
      if (gameKey === "spell" || gameKey === "sentence") window.WB.recordQuestProgress("build_games", 1);
      window.WB.recordQuestProgress("play_game", 1);
      window.WB.playSfx("fanfare"); window.WB.haptic([20, 45, 25]); window.WB.launchConfetti();
    } else {
      window.WB.playSfx("tap");
    }

    const rewardBadges = gotDaily
      ? `<span class="res-pill heart">❤️ +1 Herz</span>`
      : passed
        ? `<span class="res-pill" style="background:var(--bg-soft);color:var(--muted);">✅ Tages-Herz heute geholt · Zählt für Mission!</span>`
        : "";

    gameModalBody.innerHTML = `
      <div style="text-align:center;padding:18px 8px;">
        <div style="font-size:2.8rem;margin-bottom:8px;">${passed ? "🎉" : "💪"}</div>
        <h2 style="margin-bottom:6px;">${title}</h2>
        <p style="font-size:1.05rem;font-weight:800;color:var(--accent);margin-bottom:10px;">${score} / ${total} richtig!</p>
        ${!passed ? `<p style="font-size:0.8rem;color:var(--muted);margin-bottom:12px;">Ab 50% gibt’s heute ❤️ +1 & zählt für die Tages-Mission — versuch’s gleich nochmal!</p>` : ""}
        ${rewardBadges ? `<div style="display:flex;flex-wrap:wrap;justify-content:center;gap:8px;margin-bottom:16px;">${rewardBadges}</div>` : ""}
        <button class="next-q-btn" id="replayGameBtn">🔄 Nochmal</button>
        <button class="reveal-btn icon-reveal" id="backGardenBtn" style="margin-top:8px;font-size:0.95rem;">Zurück zu Spielen</button>
      </div>
    `;
    gameModalBody.querySelector("#replayGameBtn").addEventListener("click", replayFn);
    gameModalBody.querySelector("#backGardenBtn").addEventListener("click", closeGameModal);
  }

  // 1. 🧩 Lückentext
  function startClozeGame() {
    window.WB.pausePodcastIfRunning();
    const pool = prioritizeFading(getGamePool()), eligible = [];
    for (const item of pool) {
      if (!item.ex) continue;
      const variants = window.WB.extractWordVariants ? window.WB.extractWordVariants(item) : [];
      if (!variants.length) continue;
      const escapedAlts = variants.map((v) => v.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
      const re = new RegExp(`(^|[^A-Za-zÄÖÜäöüß])((?:${escapedAlts.join("|")})[a-zäöüß]{0,3})(?=$|[^A-Za-zÄÖÜäöüß])`, "i");
      const m = re.exec(item.ex);
      if (m) {
        const matchedWord = m[2];
        const start = m.index + m[1].length;
        const end = start + matchedWord.length;
        const blankedHtml = `${window.WB.escapeHtml(item.ex.slice(0, start))}<span class="cloze-blank">_____</span>${window.WB.escapeHtml(item.ex.slice(end))}`;
        eligible.push({ item, matchedWord, blankedHtml });
      }
    }
    if (eligible.length < 4) { window.WB.showToast("⚠️ Mindestens 4 Beispielsätze nötig!"); return; }

    const questions = eligible.slice(0, Math.min(8, eligible.length));
    let idx = 0, score = 0, combo = 0;

    function renderQ() {
      if (idx >= questions.length) { showGameFinish("cloze", "🧩 Lückentext", score, questions.length, startClozeGame); return; }
      const q = questions[idx];
      preloadQuestionPair(q.item, questions[idx + 1] && questions[idx + 1].item);
      setModalHeader("🧩 Lückentext", idx, questions.length, combo);
      const distractors = pickUniqueDistractors(eligible, q.matchedWord.toLowerCase(), (e) => e.matchedWord.toLowerCase(), 3).map((e) => e.matchedWord);
      const options = shuffleArr([q.matchedWord, ...distractors]);

      gameModalBody.innerHTML = `
        <div class="quiz-prompt-box">
          <div class="cloze-sentence" id="clozeSent">${q.blankedHtml}</div>
          <div class="quiz-sub-zh" style="margin-bottom:10px;">${window.WB.escapeHtml(getWordDef(q.item, true))}</div>
          <button class="audio-btn primary ico-only" id="clozePlayBtn"><span class="wave-bars"><i></i><i></i><i></i></span><span>💬</span></button>
        </div>
        <div class="quiz-options" id="clozeOpts"></div>
        <div id="clozeFb"></div>
      `;
      const playBtn = gameModalBody.querySelector("#clozePlayBtn");
      playBtn.addEventListener("click", () => window.WB.playAudioFile(q.item.aex, q.item.ex, playBtn));
      window.WB.playAudioFile(q.item.aex, q.item.ex, playBtn);

      const optsEl = gameModalBody.querySelector("#clozeOpts");
      let answered = false;
      options.forEach((opt) => {
        const btn = document.createElement("button"); btn.className = "quiz-opt-btn"; btn.textContent = opt;
        btn.addEventListener("click", () => {
          if (answered) return; answered = true;
          const isRight = opt === q.matchedWord;
          if (isRight) { score++; combo++; btn.classList.add("correct"); window.WB.playSfx("correct"); window.WB.haptic(15); }
          else { combo = 0; btn.classList.add("wrong"); window.WB.playSfx("wrong"); optsEl.querySelectorAll(".quiz-opt-btn").forEach((b) => { if (b.textContent === q.matchedWord) b.classList.add("correct"); }); }
          applyLearningOutcome(q.item, isRight, "🧩");
          const sentEl = gameModalBody.querySelector("#clozeSent");
          sentEl.innerHTML = window.WB.renderExampleWithTransHtml(q.item);
          window.WB.bindTransToggles(sentEl);
          const fbEl = gameModalBody.querySelector("#clozeFb");
          fbEl.innerHTML = `<div class="quiz-feedback g-${q.item.g}"><div style="display:flex;justify-content:center;">${window.WB.renderGermanWordHtml(q.item)}</div>${window.WB.renderAnatomyHtml(q.item)}${window.WB.renderMiniAudioHtml(q.item)}</div><button class="next-q-btn" id="nextClozeBtn">${idx + 1 < questions.length ? "➡️" : "🎉"}</button>`;
          window.WB.bindMiniAudio(fbEl, q.item);
          fbEl.querySelector("#nextClozeBtn").addEventListener("click", () => { idx++; renderQ(); });
        });
        optsEl.appendChild(btn);
      });
    }
    openGameModal(); renderQ();
  }

  // 2. 🎨 Der / Die / Das
  function startGenderGame() {
    window.WB.pausePodcastIfRunning();
    const nouns = prioritizeFading(getGamePool().filter((v) => v.g === "der" || v.g === "die" || v.g === "das"));
    if (nouns.length < 3) { window.WB.showToast("⚠️ Keine Nomen im aktuellen Filter gefunden!"); return; }

    const questions = nouns.slice(0, Math.min(10, nouns.length));
    let idx = 0, score = 0, combo = 0;

    function renderQ() {
      if (idx >= questions.length) { showGameFinish("gender", "🎨 Der / Die / Das", score, questions.length, startGenderGame); return; }
      const item = questions[idx];
      preloadQuestionPair(item, questions[idx + 1]);

      const { head } = window.WB.parseGermanWord(item);
      const lenCls = head.length >= 20 ? "xlong-w" : head.length >= 14 ? "long-w" : "";
      setModalHeader("🎨 Artikel", idx, questions.length, combo);
      gameModalBody.innerHTML = `
        <div class="quiz-prompt-box"><div class="gender-noun-big ${lenCls}">___ ${window.WB.escapeHtml(head)}</div><div class="quiz-sub-zh">${window.WB.escapeHtml(getWordDef(item, true))}</div></div>
        <div class="gender-btn-row"><button class="g-sort-btn der" data-g="der">der</button><button class="g-sort-btn die" data-g="die">die</button><button class="g-sort-btn das" data-g="das">das</button></div>
        <div id="gFb"></div>
      `;
      let answered = false;
      gameModalBody.querySelectorAll(".g-sort-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
          if (answered) return; answered = true;
          const isRight = btn.dataset.g === item.g;
          if (isRight) { score++; combo++; window.WB.playSfx("correct"); window.WB.haptic(15); }
          else { combo = 0; window.WB.playSfx("wrong"); }
          applyLearningOutcome(item, isRight, "🎨");
          window.WB.playAudioFile(item.aw, item.w);
          const fbEl = gameModalBody.querySelector("#gFb");
          fbEl.innerHTML = `<div class="quiz-feedback g-${item.g}"><div style="font-weight:900;margin-bottom:5px;color:${isRight ? "var(--das)" : "var(--die)"};">${isRight ? "✅" : `❌ ${item.g}`}</div><div style="display:flex;justify-content:center;">${window.WB.renderGermanWordHtml(item)}</div>${window.WB.renderAnatomyHtml(item)}${window.WB.renderMiniAudioHtml(item)}</div><button class="next-q-btn" id="nextGBtn">${idx + 1 < questions.length ? "➡️" : "🎉"}</button>`;
          window.WB.bindMiniAudio(fbEl, item);
          fbEl.querySelector("#nextGBtn").addEventListener("click", () => { idx++; renderQ(); });
        });
      });
    }
    openGameModal(); renderQ();
  }

  // 3. 🎧 Hör-Blitz
  function startListenGame() {
    window.WB.pausePodcastIfRunning();
    const pool = prioritizeFading(getGamePool().filter((v) => v.zh || v.en));
    if (pool.length < 4) { window.WB.showToast("⚠️ Mindestens 4 Wörter nötig!"); return; }

    const questions = pool.slice(0, Math.min(8, pool.length));
    let idx = 0, score = 0, combo = 0;

    function renderQ() {
      if (idx >= questions.length) { showGameFinish("listen", "🎧 Hör-Blitz", score, questions.length, startListenGame); return; }
      const item = questions[idx];
      preloadQuestionPair(item, questions[idx + 1]);
      setModalHeader("🎧 Hör-Blitz", idx, questions.length, combo);
      const targetDef = getWordDef(item, true);
      const distractors = pickUniqueDistractors(pool, targetDef, (v) => getWordDef(v, true), 3);
      const options = shuffleArr([item, ...distractors]);

      gameModalBody.innerHTML = `
        <div class="quiz-prompt-box"><div style="display:flex;justify-content:center;gap:10px;"><button class="audio-btn primary big-ico" id="hbPlayW"><span class="wave-bars"><i></i><i></i><i></i></span><span>🔊</span></button>${item.ex ? `<button class="audio-btn big-ico" id="hbPlayEx"><span class="wave-bars"><i></i><i></i><i></i></span><span>💬</span></button>` : ""}</div></div>
        <div class="quiz-options" id="hbOpts"></div>
        <div id="hbFb"></div>
      `;
      const pw = gameModalBody.querySelector("#hbPlayW");
      pw.addEventListener("click", () => window.WB.playAudioFile(item.aw, item.w, pw));
      const pex = gameModalBody.querySelector("#hbPlayEx");
      if (pex) pex.addEventListener("click", () => window.WB.playAudioFile(item.aex, item.ex, pex));
      window.WB.playAudioFile(item.aw, item.w, pw);

      const optsEl = gameModalBody.querySelector("#hbOpts");
      let answered = false;
      options.forEach((opt) => {
        const btn = document.createElement("button"); btn.className = "quiz-opt-btn"; btn.textContent = getWordDef(opt, true);
        btn.addEventListener("click", () => {
          if (answered) return; answered = true;
          const isRight = opt.id === item.id;
          if (isRight) { score++; combo++; btn.classList.add("correct"); window.WB.playSfx("correct"); window.WB.haptic(15); }
          else { combo = 0; btn.classList.add("wrong"); window.WB.playSfx("wrong"); optsEl.querySelectorAll(".quiz-opt-btn").forEach((b) => { if (b.textContent === targetDef) b.classList.add("correct"); }); }
          applyLearningOutcome(item, isRight, "🎧");
          const fbEl = gameModalBody.querySelector("#hbFb");
          fbEl.innerHTML = `<div class="quiz-feedback g-${item.g}"><div style="display:flex;justify-content:center;">${window.WB.renderGermanWordHtml(item)}</div>${window.WB.renderAnatomyHtml(item)}${item.ex ? `<div style="font-size:0.86rem;color:var(--ink-2);margin-top:5px;">${window.WB.renderExampleWithTransHtml(item)}</div>` : ""}${window.WB.renderMiniAudioHtml(item)}</div><button class="next-q-btn" id="nextHbBtn">${idx + 1 < questions.length ? "➡️" : "🎉"}</button>`;
          window.WB.bindTransToggles(fbEl);
          window.WB.bindMiniAudio(fbEl, item);
          fbEl.querySelector("#nextHbBtn").addEventListener("click", () => { idx++; renderQ(); });
        });
        optsEl.appendChild(btn);
      });
    }
    openGameModal(); renderQ();
  }

  // 4. 🫧 Satz-Puzzle
  function splitIntoSmartChunks(sentence) {
    const words = sentence.trim().split(/\s+/).filter(Boolean);
    if (words.length <= 6) return words;
    const chunks = [];
    let i = 0;
    while (i < words.length) {
      const rem = words.length - i;
      if (rem >= 4 && (words[i].length <= 4 || chunks.length < 4)) { chunks.push(`${words[i]} ${words[i + 1]}`); i += 2; }
      else { chunks.push(words[i]); i += 1; }
    }
    return chunks;
  }

  function shuffleNotSolved(chunks) {
    const arr = chunks.map((text, idx) => ({ text, idx }));
    let tries = 0;
    do {
      for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [arr[i], arr[j]] = [arr[j], arr[i]]; }
      tries++;
    } while (tries < 12 && arr.map((x) => x.text).join(" ") === chunks.join(" "));
    return arr;
  }

  function startSentencePuzzleGame() {
    window.WB.pausePodcastIfRunning();
    const eligible = prioritizeFading(getGamePool().filter((v) => v.ex && v.ex.trim().split(/\s+/).length >= 4 && v.ex.trim().split(/\s+/).length <= 12));
    if (eligible.length < 2) { window.WB.showToast("⚠️ Keine passenden Beispielsätze!"); return; }

    const questions = eligible.slice(0, Math.min(6, eligible.length));
    let idx = 0, score = 0, combo = 0;

    function renderQ() {
      if (idx >= questions.length) { showGameFinish("sentence", "🫧 Satz-Puzzle", score, questions.length, startSentencePuzzleGame); return; }
      const item = questions[idx];
      preloadQuestionPair(item, questions[idx + 1]);
      const targetChunks = splitIntoSmartChunks(item.ex), targetStr = targetChunks.join(" ");
      let pool = shuffleNotSolved(targetChunks), placed = [], solved = false, hadMistake = false;
      let checkMarks = null;
      const spPrompt = getWordDef(item, false) || item.exz || item.zh || "";

      setModalHeader("🫧 Satz-Puzzle", idx, questions.length, combo);
      gameModalBody.innerHTML = `
        <div class="quiz-prompt-box" style="padding:13px;"><div class="quiz-sub-zh" style="margin-bottom:9px;"><strong>${window.WB.escapeHtml(spPrompt)}</strong></div><button class="audio-btn primary ico-only" id="spPlayBtn"><span class="wave-bars"><i></i><i></i><i></i></span><span>💬</span></button></div>
        <div class="sp-tray" id="spTray"></div><div class="sp-pool" id="spPool"></div>
        <div class="sp-actions" id="spActions"><button class="audio-btn ico-only" id="spResetBtn">↩️</button><button class="next-q-btn" id="spCheckBtn" style="margin-top:0;flex:1;">✅ Prüfen</button></div>
        <div id="spFb"></div>
      `;
      const playBtn = gameModalBody.querySelector("#spPlayBtn"), trayEl = gameModalBody.querySelector("#spTray");
      const poolEl = gameModalBody.querySelector("#spPool"), resetBtn = gameModalBody.querySelector("#spResetBtn");
      const checkBtn = gameModalBody.querySelector("#spCheckBtn"), fbEl = gameModalBody.querySelector("#spFb");
      playBtn.addEventListener("click", () => window.WB.playAudioFile(item.aex, item.ex, playBtn));
      window.WB.playAudioFile(item.aex, item.ex, playBtn);

      function paintBubbles() {
        trayEl.classList.toggle("wrong", Boolean(checkMarks && !solved));
        trayEl.classList.toggle("correct", solved);
        trayEl.innerHTML = "";
        if (!placed.length) trayEl.innerHTML = `<span class="sp-placeholder">Wortblasen antippen…</span>`;
        else placed.forEach((b, pos) => {
          const markClass = checkMarks && checkMarks[pos] ? (checkMarks[pos] === "ok" ? "bubble-ok" : "bubble-bad") : "";
          const btn = document.createElement("button");
          btn.className = `sp-bubble placed ${markClass}`;
          btn.textContent = b.text;
          btn.addEventListener("click", () => {
            if (solved) return;
            window.WB.playSfx("tap");
            checkMarks = null;
            placed.splice(pos, 1); pool.push(b); paintBubbles();
          });
          trayEl.appendChild(btn);
        });
        poolEl.innerHTML = "";
        pool.forEach((b, pos) => {
          const btn = document.createElement("button"); btn.className = "sp-bubble"; btn.textContent = b.text;
          btn.addEventListener("click", () => {
            if (solved) return;
            window.WB.playSfx("tap");
            checkMarks = null;
            pool.splice(pos, 1); placed.push(b); paintBubbles();
          });
          poolEl.appendChild(btn);
        });
        checkBtn.disabled = placed.length !== targetChunks.length || solved;
      }

      resetBtn.addEventListener("click", () => {
        if (solved) return;
        window.WB.playSfx("tap");
        checkMarks = null; pool = shuffleNotSolved(targetChunks); placed = []; paintBubbles();
      });

      checkBtn.addEventListener("click", () => {
        if (solved) return;
        const isRight = placed.map((x) => x.text).join(" ") === targetStr;
        if (isRight) {
          solved = true;
          checkMarks = placed.map(() => "ok");
          score++; combo = hadMistake ? 1 : combo + 1;
          window.WB.playSfx("correct"); window.WB.haptic(16);
          applyLearningOutcome(item, !hadMistake, "🫧");
          paintBubbles();
          gameModalBody.querySelector("#spActions").classList.add("hidden");
          fbEl.innerHTML = `<div class="quiz-feedback g-${item.g}"><div style="font-weight:900;color:var(--das);margin-bottom:5px;">✅ Richtig!</div><div style="font-size:0.96rem;margin-bottom:7px;">${window.WB.renderExampleWithTransHtml(item)}</div><div style="display:flex;justify-content:center;">${window.WB.renderGermanWordHtml(item)}</div>${window.WB.renderAnatomyHtml(item)}${window.WB.renderMiniAudioHtml(item)}</div><button class="next-q-btn" id="nextSpBtn">${idx + 1 < questions.length ? "➡️" : "🎉"}</button>`;
          window.WB.bindTransToggles(fbEl);
          window.WB.bindMiniAudio(fbEl, item);
          fbEl.querySelector("#nextSpBtn").addEventListener("click", () => { idx++; renderQ(); });
          fbEl.scrollIntoView({ behavior: "smooth", block: "nearest" });
        } else {
          hadMistake = true; combo = 0; window.WB.playSfx("wrong"); window.WB.haptic([20, 30, 20]);
          checkMarks = placed.map((b, pos) => (b.text === targetChunks[pos] ? "ok" : "bad"));
          paintBubbles();
          trayEl.classList.remove("wiggle"); void trayEl.offsetWidth; trayEl.classList.add("wiggle");
          fbEl.innerHTML = `<div class="quiz-feedback"><div style="color:var(--die);font-weight:800;font-size:0.84rem;margin-bottom:4px;">❌ Rot = falsche Position · Richtige Lösung:</div><div style="font-weight:800;font-size:0.95rem;">${window.WB.highlightInExample(item)}</div></div>`;
          fbEl.scrollIntoView({ behavior: "smooth", block: "nearest" });
        }
      });
      paintBubbles();
    }
    openGameModal(); renderQ();
  }

  // 5. ✍️ Buchstabier-Duell
  function startSpellingGame() {
    window.WB.pausePodcastIfRunning();
    const eligible = prioritizeFading(getGamePool().filter((v) => {
      const core = window.WB.getCoreHeadword(v);
      return core.length >= 3 && core.length <= 16 && /^[A-Za-zÄÖÜäöüß-]+$/.test(core);
    }));
    if (eligible.length < 3) { window.WB.showToast("⚠️ Mindestens 3 Wörter nötig!"); return; }

    const questions = eligible.slice(0, Math.min(6, eligible.length));
    let idx = 0, score = 0, combo = 0;

    function renderQ() {
      if (idx >= questions.length) { showGameFinish("spell", "✍️ Buchstabier-Duell", score, questions.length, startSpellingGame); return; }
      const item = questions[idx];
      preloadQuestionPair(item, questions[idx + 1]);
      const { art } = window.WB.parseGermanWord(item);
      const target = window.WB.getCoreHeadword(item);
      const initialLetters = target.split("").map((ch, i) => ({ ch, i }));
      let letters = shuffleArr(initialLetters);
      let picked = [], done = false;

      setModalHeader("✍️ Buchstabieren", idx, questions.length, combo);
      gameModalBody.innerHTML = `
        <div class="quiz-prompt-box">
          <div style="display:flex;justify-content:center;align-items:center;gap:8px;margin-bottom:8px;">
            ${art ? `<span class="art-badge ${item.g}">${art}</span>` : ""}
            <span class="quiz-sub-zh"><strong>${window.WB.escapeHtml(getWordDef(item, true))}</strong></span>
          </div>
          <button class="audio-btn primary ico-only" id="spWPlay"><span class="wave-bars"><i></i><i></i><i></i></span><span>🔊</span></button>
        </div>

        <div class="spell-slots" id="spellSlots"></div>
        <div class="spell-pool" id="spellPool"></div>

        <div class="spell-input-row">
          <input type="text" id="spellTextInput" class="spell-input" placeholder="Eintippen (Groß/Klein!)…" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" />
          <button class="next-q-btn" id="spellCheckBtn" style="margin-top:0;width:auto;padding:0 16px;">✅</button>
        </div>
        <div class="umlaut-bar">
          <button type="button" class="umlaut-key" data-ch="ä">ä</button>
          <button type="button" class="umlaut-key" data-ch="ö">ö</button>
          <button type="button" class="umlaut-key" data-ch="ü">ü</button>
          <button type="button" class="umlaut-key" data-ch="ß">ß</button>
          <button type="button" class="umlaut-key" id="spellResetBtn">↩️</button>
        </div>
        <div id="spellFb"></div>
      `;

      const playBtn = gameModalBody.querySelector("#spWPlay");
      const slotsEl = gameModalBody.querySelector("#spellSlots");
      const poolEl = gameModalBody.querySelector("#spellPool");
      const textInput = gameModalBody.querySelector("#spellTextInput");
      const checkBtn = gameModalBody.querySelector("#spellCheckBtn");
      const resetBtn = gameModalBody.querySelector("#spellResetBtn");
      const fbEl = gameModalBody.querySelector("#spellFb");

      playBtn.addEventListener("click", () => window.WB.playAudioFile(item.aw, item.w, playBtn));
      window.WB.playAudioFile(item.aw, item.w, playBtn);

      function syncSlots() {
        if (done) return;
        const typedVal = textInput.value || "";
        const pickedVal = picked.map((x) => x.ch).join("");
        const usingTypedOnly = typedVal && typedVal !== pickedVal;

        slotsEl.innerHTML = "";
        if (usingTypedOnly) {
          typedVal.split("").forEach((ch) => {
            const s = document.createElement("span"); s.className = "spell-char-btn"; s.textContent = ch;
            slotsEl.appendChild(s);
          });
        } else if (!picked.length) {
          slotsEl.innerHTML = `<span class="sp-placeholder">${target.length} Buchstaben (Groß/Klein)…</span>`;
        } else {
          picked.forEach((p, pos) => {
            const b = document.createElement("button"); b.className = "spell-char-btn"; b.textContent = p.ch;
            b.addEventListener("click", () => {
              if (done) return; window.WB.playSfx("tap");
              picked.splice(pos, 1); letters.push(p);
              textInput.value = picked.map((x) => x.ch).join("");
              syncSlots();
            });
            slotsEl.appendChild(b);
          });
        }

        poolEl.innerHTML = "";
        letters.forEach((l, pos) => {
          const b = document.createElement("button"); b.className = "spell-tile"; b.textContent = l.ch;
          b.addEventListener("click", () => {
            if (done) return; window.WB.playSfx("tap");
            const curTyped = textInput.value || "";
            const prevPicked = picked.map((x) => x.ch).join("");
            letters.splice(pos, 1);
            picked.push(l);
            textInput.value = (curTyped && curTyped !== prevPicked) ? (curTyped + l.ch) : picked.map((x) => x.ch).join("");
            syncSlots();
          });
          poolEl.appendChild(b);
        });
      }

      textInput.addEventListener("input", syncSlots);

      gameModalBody.querySelectorAll(".umlaut-key[data-ch]").forEach((btn) => {
        btn.addEventListener("click", () => {
          if (done) return;
          window.WB.playSfx("tap");
          textInput.value += btn.dataset.ch;
          syncSlots();
          textInput.focus();
        });
      });

      resetBtn.addEventListener("click", () => {
        if (done) return;
        window.WB.playSfx("tap");
        letters = shuffleArr(initialLetters);
        picked = [];
        textInput.value = "";
        syncSlots();
      });

      function renderLetterDiff(guessStr) {
        slotsEl.innerHTML = "";
        const maxLen = Math.max(guessStr.length, target.length);
        for (let i = 0; i < maxLen; i++) {
          const gCh = guessStr[i];
          const tCh = target[i];
          const span = document.createElement("span");
          if (gCh !== undefined && tCh !== undefined && gCh === tCh) {
            span.className = "spell-char-btn ok";
            span.textContent = tCh;
          } else if (gCh !== undefined) {
            span.className = "spell-char-btn bad";
            span.textContent = gCh;
          } else {
            span.className = "spell-char-btn miss";
            span.textContent = "_";
          }
          slotsEl.appendChild(span);
        }
      }

      function submitAnswer() {
        if (done) return;
        const guess = (textInput.value || picked.map((x) => x.ch).join("")).trim();
        if (!guess) return;
        done = true;

        const isRight = guess === target;
        const caseOnlyWrong = !isRight && guess.toLowerCase() === target.toLowerCase();
        textInput.disabled = true; checkBtn.disabled = true; resetBtn.disabled = true;
        textInput.classList.add(isRight ? "correct" : "wrong");
        slotsEl.classList.add(isRight ? "correct" : "wrong");
        renderLetterDiff(guess);

        if (isRight) {
          score++; combo++;
          window.WB.playSfx("correct"); window.WB.haptic(16);
        } else {
          combo = 0;
          window.WB.playSfx("wrong"); window.WB.haptic([20, 30, 20]);
          slotsEl.classList.remove("wiggle"); void slotsEl.offsetWidth; slotsEl.classList.add("wiggle");
        }
        applyLearningOutcome(item, isRight, "✍️");

        const msg = isRight
          ? `✅ Perfekt! „${window.WB.escapeHtml(target)}“`
          : caseOnlyWrong
            ? `❌ Groß-/Kleinschreibung! Du: „${window.WB.escapeHtml(guess)}“ → Richtig: „${window.WB.escapeHtml(target)}“`
            : `❌ Deine Eingabe: „${window.WB.escapeHtml(guess)}“ → Richtig: „${window.WB.escapeHtml(target)}“`;

        fbEl.innerHTML = `
          <div class="quiz-feedback g-${item.g}">
            <div style="font-weight:900;margin-bottom:5px;color:${isRight ? "var(--das)" : "var(--die)"};">${msg}</div>
            <div style="display:flex;justify-content:center;">${window.WB.renderGermanWordHtml(item)}</div>
            ${window.WB.renderAnatomyHtml(item)}
            ${window.WB.renderMiniAudioHtml(item)}
          </div>
          <button class="next-q-btn" id="nextSpellBtn">${idx + 1 < questions.length ? "➡️" : "🎉"}</button>
        `;
        window.WB.bindMiniAudio(fbEl, item);
        fbEl.querySelector("#nextSpellBtn").addEventListener("click", () => { idx++; renderQ(); });
        fbEl.scrollIntoView({ behavior: "smooth", block: "nearest" });
      }

      checkBtn.addEventListener("click", submitAnswer);
      textInput.addEventListener("keydown", (e) => { if (e.key === "Enter") submitAnswer(); });
      syncSlots();
    }
    openGameModal(); renderQ();
  }

  // 🧠 Gedächtnis-Rettung
  function startMemoryRescue() {
    window.WB.pausePodcastIfRunning();
    const vocab = window.WB.state.vocab;
    if (vocab.length < 4) return;
    const dueWords = vocab.filter((v) => window.WB.isWordDue(v.id) || window.WB.state.progress.again[v.id])
      .sort((a, b) => (window.WB.getMemoryRetention(a.id) ?? 0) - (window.WB.getMemoryRetention(b.id) ?? 0));
    const pool = dueWords.length >= 4 ? dueWords : shuffleArr(vocab);
    const questions = pool.slice(0, Math.min(8, pool.length));
    let idx = 0, score = 0, combo = 0;

    function renderQ() {
      if (idx >= questions.length) { showGameFinish("rescue", "🧠 Gedächtnis-Rettung", score, questions.length, startMemoryRescue); return; }
      const item = questions[idx];
      preloadQuestionPair(item, questions[idx + 1]);
      setModalHeader("🧠 Rettung", idx, questions.length, combo);
      const ret = window.WB.getMemoryRetention(item.id);
      const targetDef = getWordDef(item, true);
      const distractors = pickUniqueDistractors(vocab, targetDef, (v) => getWordDef(v, true), 3);
      const options = shuffleArr([item, ...distractors]);

      gameModalBody.innerHTML = `
        <div class="quiz-prompt-box">
          ${ret !== null ? `<div style="font-size:0.74rem;font-weight:800;color:var(--muted);margin-bottom:4px;">Erinnerungskraft: ${ret}%</div>` : ""}
          <div style="display:flex;justify-content:center;margin-bottom:8px;">${window.WB.renderGermanWordHtml(item)}</div>
          <button class="audio-btn primary ico-only" id="rsPlayW"><span class="wave-bars"><i></i><i></i><i></i></span><span>🔊</span></button>
        </div>
        <div class="quiz-options" id="rsOpts"></div>
        <div id="rsFb"></div>
      `;
      const pw = gameModalBody.querySelector("#rsPlayW");
      pw.addEventListener("click", () => window.WB.playAudioFile(item.aw, item.w, pw));
      window.WB.playAudioFile(item.aw, item.w, pw);

      const optsEl = gameModalBody.querySelector("#rsOpts");
      let answered = false;
      options.forEach((opt) => {
        const btn = document.createElement("button"); btn.className = "quiz-opt-btn"; btn.textContent = getWordDef(opt, true);
        btn.addEventListener("click", () => {
          if (answered) return; answered = true;
          const isRight = opt.id === item.id;
          if (isRight) { score++; combo++; btn.classList.add("correct"); window.WB.playSfx("correct"); window.WB.haptic(15); }
          else { combo = 0; btn.classList.add("wrong"); window.WB.playSfx("wrong"); optsEl.querySelectorAll(".quiz-opt-btn").forEach((b) => { if (b.textContent === targetDef) b.classList.add("correct"); }); }
          applyLearningOutcome(item, isRight, "🧠");
          const fbEl = gameModalBody.querySelector("#rsFb");
          fbEl.innerHTML = `<div class="quiz-feedback g-${item.g}">${item.ex ? `<div style="font-size:0.86rem;color:var(--ink-2);">${window.WB.renderExampleWithTransHtml(item)}</div>` : ""}${window.WB.renderAnatomyHtml(item)}${window.WB.renderMiniAudioHtml(item)}</div><button class="next-q-btn" id="nextRsBtn">${idx + 1 < questions.length ? "➡️" : "🎉"}</button>`;
          window.WB.bindTransToggles(fbEl);
          window.WB.bindMiniAudio(fbEl, item);
          fbEl.querySelector("#nextRsBtn").addEventListener("click", () => { idx++; renderQ(); });
        });
        optsEl.appendChild(btn);
      });
    }
    openGameModal(); renderQ();
  }

  document.getElementById("launchRescueBtn").addEventListener("click", startMemoryRescue);
  document.getElementById("launchClozeBtn").addEventListener("click", startClozeGame);
  document.getElementById("launchGenderBtn").addEventListener("click", startGenderGame);
  document.getElementById("launchListenBtn").addEventListener("click", startListenGame);
  document.getElementById("launchSentenceBtn").addEventListener("click", startSentencePuzzleGame);
  document.getElementById("launchSpellBtn").addEventListener("click", startSpellingGame);

  window.refreshLangDependentViews = function () {
    if (selectedPlotKey && !gardenPanel.classList.contains("hidden")) {
      const [c, r] = selectedPlotKey.split(",").map(Number);
      if (!Number.isNaN(c) && !Number.isNaN(r)) renderGardenPanel(c, r);
    }
  };

  window.initGardenModule = function () {
    syncCanvasResolution();
    syncGardenMusicBtn();
    syncDailyGardenLifecycle();
    startGardenLoop();
  };
})();