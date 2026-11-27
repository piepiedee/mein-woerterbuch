/* =========================================================
   GARDEN.JS — v2.5 Living Utility-AI World Simulation
   Continuous Cat Needs | 10 Personalities | Real Goal Steering
   Physical Rolling Yarn | Cat Friendships & Diary | Shy Wildlife
   ========================================================= */
(function () {
  const G = window.GART;
  const gardenViewport = document.getElementById("gardenViewport");
  const gardenCanvas = document.getElementById("gardenCanvas");
  const gCtx = gardenCanvas.getContext("2d");
  gCtx.imageSmoothingEnabled = false;

  // Header Pills & Icons
  const heartCountPill = document.getElementById("heartCountPill");
  const foodCountPill = document.getElementById("foodCountPill");
  const seedCountPill = document.getElementById("seedCountPill");
  const waterCountPill = document.getElementById("waterCountPill");
  const harmonyPill = document.getElementById("harmonyPill");
  const gardenAlertBanner = document.getElementById("gardenAlertBanner");
  const gardenWeatherPill = document.getElementById("gardenWeatherPill");
  const panHintPill = document.getElementById("panHintPill");
  const exitFullscreenBtn = document.getElementById("exitFullscreenBtn");

  const openGamesSheetBtn = document.getElementById("openGamesSheetBtn");
  const gamesGiftDot = document.getElementById("gamesGiftDot");
  const openCatRosterBtn = document.getElementById("openCatRosterBtn");
  const activeCatsBadge = document.getElementById("activeCatsBadge");
  const openAchieveBtn = document.getElementById("openAchieveBtn");
  const weatherToggleBtn = document.getElementById("weatherToggleBtn");
  const cleanAllMessBtn = document.getElementById("cleanAllMessBtn");
  const messCountBadge = document.getElementById("messCountBadge");
  const gardenFullscreenBtn = document.getElementById("gardenFullscreenBtn");
  const gardenPanel = document.getElementById("gardenPanel");

  // Modals
  const gamesSheetModal = document.getElementById("gamesSheetModal");
  const closeGamesSheetBtn = document.getElementById("closeGamesSheetBtn");
  const gameUnitRow = document.getElementById("gameUnitRow");
  const catRosterModal = document.getElementById("catRosterModal");
  const closeCatRosterBtn = document.getElementById("closeCatRosterBtn");
  const catRosterTitle = document.getElementById("catRosterTitle");
  const catRosterBody = document.getElementById("catRosterBody");
  const achieveModal = document.getElementById("achieveModal");
  const closeAchieveBtn = document.getElementById("closeAchieveBtn");
  const achieveBody = document.getElementById("achieveBody");

  const gameModal = document.getElementById("gameModal");
  const gameModalTitle = document.getElementById("gameModalTitle");
  const gameModalProg = document.getElementById("gameModalProg");
  const gameModalCombo = document.getElementById("gameModalCombo");
  const gameModalBar = document.getElementById("gameModalBar");
  const gameModalBody = document.getElementById("gameModalBody");
  const closeGameModalBtn = document.getElementById("closeGameModalBtn");

  // Camera & Runtime World State
  let viewW = 340;
  let camX = 140;
  let camVel = 0;
  let camInitialized = false;

  let selectedPlotKey = null;
  let selectedCatId = null;
  let gameLevelFilter = "ALL";
  let gameUnitFilter = "ALL";
  let gameUnitOpen = false;
  let gTime = 0;
  let boopCooldown = 0;
  let lastHarmony = 100;

  const catActors = {};
  const yarnBalls = []; // Physical rolling yarn balls [{ key, x, y, vx, vy, angle }]
  const particles = [];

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

  // Reactive Wildlife & Shooting Star
  const frog = { hop: 0, hopV: 0, ducking: false };
  const bunny = { active: false, x: 270, y: 182, tx: 270, ty: 182, facing: 1, mode: "nibble", timer: 4 };
  const hedgehog = { active: false, x: 430, y: 226, vx: -7, facing: -1, curled: false, curlT: 0 };
  let shootingStar = null;
  let nextStarTimer = 7;

  function getGarden() { return window.WB.state.progress.garden; }

  /* =========================================================
     1. SQUARE-PIXEL CANVAS & PANORAMIC CAMERA
     ========================================================= */
  function syncCanvasResolution() {
    const rect = gardenViewport.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const aspect = rect.width / rect.height;
    viewW = Math.max(200, Math.min(G.WORLD_W, Math.round(G.WORLD_H * aspect)));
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
  window.addEventListener("resize", syncCanvasResolution);

  /* =========================================================
     2. DAILY LIFECYCLE, HARMONY, FRIENDSHIPS & DIARY
     ========================================================= */
  function ensureCatState(catId) {
    const g = getGarden();
    const today = window.WB.todayKey();
    if (!g.catStates[catId]) {
      g.catStates[catId] = { lastFedDate: today, feedsToday: 0, feedsDate: today, leftGarden: false, lastMessDate: "" };
    }
    const cs = g.catStates[catId];
    if (cs.feedsDate !== today) { cs.feedsToday = 0; cs.feedsDate = today; }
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

  function computeHarmony() {
    const g = getGarden();
    let score = 65;
    const plots = Object.values(g.plots || {});
    const blooming = plots.filter((p) => p.isPlant && p.stage >= 2).length;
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
    const unfedDays = Math.max(0, window.WB.diffDays(window.WB.todayKey(), cs.lastFedDate));
    if (cs.leftGarden) return { key: "left", label: "😿 Ausgezogen", unfedDays };
    if (cs.feedsToday >= 3) return { key: "ecstatic", label: "✨ Superglücklich (3/3)", unfedDays: 0 };
    if (cs.feedsToday >= 1) return { key: "happy", label: `😻 Satt & froh (${cs.feedsToday}/3)`, unfedDays: 0 };
    if (unfedDays >= 2) return { key: "cranky", label: `😾 Grantig! (${unfedDays} T.)`, unfedDays };
    return { key: "hungry", label: "🐟 Hat heute Hunger", unfedDays };
  }

  function createCatActor(catId) {
    const cs = ensureCatState(catId);
    const baseHunger = cs.feedsToday >= 3 ? 100 : cs.feedsToday === 2 ? 85 : cs.feedsToday === 1 ? 68 : 34;
    return {
      x: G.MEADOW_X + 40 + Math.random() * (G.COLS * G.CELL_W - 80),
      y: G.MEADOW_Y + 34 + Math.random() * (G.ROWS * G.CELL_H - 56),
      facing: Math.random() < 0.5 ? 1 : -1,
      mode: "sit",
      phase: "act", // "travel" | "act"
      goal: null,
      toyKey: null,
      timer: 4 + Math.random() * 5,
      // Real Continuous Needs (0..100)
      hunger: baseHunger,
      energy: 50 + Math.random() * 42,
      fun: 45 + Math.random() * 40,
      hopY: 0, hopV: 0,
      blinkT: 2 + Math.random() * 4,
      bubble: "", bubbleT: 0,
      bubbleCd: 4 + Math.random() * 8, // Strict anti-spam cooldown!
    };
  }

  function sayQuietly(actor, text, force = false) {
    if (!force && actor.bubbleCd > 0) return;
    actor.bubble = text;
    actor.bubbleT = 2.6;
    actor.bubbleCd = force ? 8 : 16 + Math.random() * 8;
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
      if (unfedDays > 3) {
        cs.leftGarden = true;
        g.activeCats = g.activeCats.filter((id) => id !== catId);
        delete catActors[catId];
        const info = G.CAT_CATALOG.find((c) => c.id === catId);
        if (info) leavingNames.push(info.name);
        spawnMessNear(G.MEADOW_X + 60 + Math.random() * 220, G.MEADOW_Y + 40 + Math.random() * 90, "poop");
        changed = true;
      } else if (unfedDays >= 1 && cs.lastMessDate !== today) {
        const messAmt = unfedDays >= 2 ? 2 : 1;
        for (let m = 0; m < messAmt; m++) {
          const act = catActors[catId];
          const mx = act ? act.x + (Math.random() - 0.5) * 32 : G.MEADOW_X + 40 + Math.random() * 260;
          const my = act ? act.y + 8 + (Math.random() - 0.5) * 16 : G.MEADOW_Y + 30 + Math.random() * 110;
          spawnMessNear(mx, my, m === 0 ? "poop" : "pee");
        }
        cs.lastMessDate = today;
        changed = true;
      }
    }
    if (leavingNames.length > 0) window.WB.showToast(`😿 ${leavingNames.join(", ")} schmollt beim Nachbarn!`);

    for (const catId of g.activeCats || []) {
      if (!catActors[catId]) catActors[catId] = createCatActor(catId);
    }
    for (const id of Object.keys(catActors)) {
      if (!g.activeCats.includes(id)) delete catActors[id];
    }

    syncYarnBalls();
    if (changed) window.WB.saveProgress();
    refreshGardenHud();
  }

  function refreshGardenHud() {
    const g = getGarden();
    lastHarmony = computeHarmony();
    heartCountPill.textContent = `❤️ ${g.hearts}`;
    foodCountPill.textContent = `🐟 ${g.food}`;
    seedCountPill.textContent = `🌱 ${g.seeds}`;
    waterCountPill.textContent = `💧 ${g.water}`;
    harmonyPill.textContent = `✨ ${lastHarmony}%`;
    activeCatsBadge.textContent = `${g.activeCats.length}/${G.MAX_FIELD_CATS}`;

    const env = G.resolveEnvironment(g.weatherMode, window.WB.isNight());
    gardenWeatherPill.textContent = env.label;

    const messCount = (g.messes || []).length;
    messCountBadge.textContent = String(messCount);
    cleanAllMessBtn.classList.toggle("hidden", messCount === 0);

    const hasUnclaimed = ["cloze", "gender", "listen", "sentence"].some((k) => !window.WB.hasClaimedDailyGame(k));
    gamesGiftDot.classList.toggle("hidden", !hasUnclaimed);

    for (const [k, elId] of [["cloze", "badgeCloze"], ["gender", "badgeGender"], ["listen", "badgeListen"], ["sentence", "badgeSentence"]]) {
      const el = document.getElementById(elId);
      if (!el) continue;
      const claimed = window.WB.hasClaimedDailyGame(k);
      el.textContent = claimed ? "✅" : "🎁 +1 ❤️ +1 🐟";
      el.classList.toggle("claimed", claimed);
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
      gardenAlertBanner.className = "garden-alert danger";
      gardenAlertBanner.textContent = `😿 ${left.join(", ")} schmollt beim Nachbarn! Tippe 🐾 zum Zurücklocken (1 🐟).`;
    } else if (cranky.length > 0) {
      gardenAlertBanner.className = "garden-alert danger";
      gardenAlertBanner.textContent = `😾 ${cranky.join(", ")}: „Fütter mich bald, sonst ziehe ich aus!“`;
    } else if (hungry.length > 0) {
      gardenAlertBanner.className = "garden-alert";
      gardenAlertBanner.textContent = `🐟 ${hungry.join(", ")} wartet heute noch auf Futter!`;
    } else {
      gardenAlertBanner.className = "garden-alert hidden";
    }

    const dayStatusEl = document.getElementById("cheatDayStatus");
    if (dayStatusEl) dayStatusEl.textContent = g.dayOffset > 0 ? `Simuliert: +${g.dayOffset} Tag(e)` : "Tag: Heute";
  }
  window.refreshGardenHud = refreshGardenHud;

  /* =========================================================
     3. UTILITY-AI PLANNER (SMOOTH STEERING, PERSONALITIES, CALM PACING)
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
      if (!plot.isPlant || plot.stage < 2) continue;
      const [c, r] = key.split(",").map(Number);
      out.push({ key, plot, cx: G.MEADOW_X + c * G.CELL_W + G.CELL_W / 2, by: G.MEADOW_Y + r * G.CELL_H + G.CELL_H - 7 });
    }
    return out;
  }

  function isToyTaken(toyKey, ignoreId) {
    for (const [id, a] of Object.entries(catActors)) {
      if (id !== ignoreId && (a.toyKey === toyKey || (a.goal && a.goal.toyKey === toyKey))) return true;
    }
    return false;
  }

  function chooseNextUtilityGoal(catId, actor, info, env) {
    const g = getGarden();
    const cs = ensureCatState(catId);
    const trait = info.traitKey;
    const mood = getCatMood(catId).key;
    const isNight = env.phase === "night";

    // Priority 1: Shelter under Cozy Porch during Rain!
    if (env.raining) {
      return {
        type: "porch_rest",
        tx: 538 + Math.random() * 72,
        ty: 184 + Math.random() * 44,
        actMode: actor.energy < 55 ? "sleep" : "sit",
        holdTime: 14 + Math.random() * 10,
        speed: 28,
        diary: "Hat sich vor dem Regen auf der Veranda versteckt",
      };
    }

    // Priority 2: Eat from Shared Food Bowl if hungry & bowl has food!
    const bowls = findPlotsOfType("bowl");
    if (bowls.length > 0 && (g.bowlFood || 0) > 0 && cs.feedsToday < 3 && (actor.hunger < 65 || trait === "foodie")) {
      const b = bowls[0];
      return {
        type: "eat_bowl",
        tx: b.cx + (Math.random() < 0.5 ? -10 : 10),
        ty: b.by + 2,
        actMode: "eat",
        holdTime: 5.5,
        speed: 25,
        diary: "Hat aus dem Futternapf gefressen",
      };
    }

    // Build Utility-Scored Candidate Goals!
    const candidates = [];
    const wantsSleep = actor.energy < 34 || (trait === "nocturnal" && !isNight && actor.energy < 68);

    // Cozy Napping Spots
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
      // Cozy Porch Double Cushion (Best Friends love napping side-by-side here!)
      const porchX = 562 + (Math.random() < 0.5 ? -10 : 10);
      candidates.push({
        w: sleepW + (trait === "foodie" || trait === "dreamer" ? 26 : 12),
        goal: { type: "nap_porch", tx: porchX, ty: 204, actMode: "sleep", holdTime: 16 + Math.random() * 10, speed: 16, diary: "Hat auf dem Veranda-Kissen gedöst" },
      });
      // Under Cherry Tree (Nature lover Zimt!)
      const cherries = findPlotsOfType("cherry").filter((c) => c.plot.stage >= 2);
      if (cherries.length > 0) {
        const ch = cherries[0];
        candidates.push({
          w: sleepW + (trait === "nature" ? 44 : 10),
          goal: { type: "nap_cherry", tx: ch.cx + 12, ty: ch.by + 3, actMode: "sleep", holdTime: 15 + Math.random() * 10, speed: 15, diary: "Hat unter dem Kirschbaum ein Nickerchen gemacht" },
        });
      }
      // Near Glowing Lantern at Night (Nocturnal Nacht!)
      if (isNight) {
        const lanterns = findPlotsOfType("lantern");
        if (lanterns.length > 0) {
          const lt = lanterns[0];
          candidates.push({
            w: 50 + (trait === "nocturnal" ? 45 : 15),
            goal: { type: "lantern_sit", tx: lt.cx + 14, ty: lt.by + 2, actMode: "sit", holdTime: 14 + Math.random() * 8, speed: 17, diary: "Hat im warmen Laternenlicht geschnurrt" },
          });
        }
      }
    }

    // Playful & Curious Goals (when rested!)
    if (actor.energy >= 28 && mood !== "cranky") {
      // 1. Kick & Chase Rolling Yarn Ball 🧶
      if (yarnBalls.length > 0) {
        const yb = yarnBalls[Math.floor(Math.random() * yarnBalls.length)];
        candidates.push({
          w: 36 + (trait === "playful" ? 55 : 0) + (actor.fun < 55 ? 25 : 0),
          goal: { type: "play_yarn", tx: yb.x, ty: yb.y + 2, yarnKey: yb.key, actMode: "play", holdTime: 4.5, speed: 22, diary: "Hat das Wollknäuel über die Wiese gekickt" },
        });
      }

      // 2. Watch Swimming Koi at the Pond Shore 🌊
      candidates.push({
        w: 28 + (trait === "hunter" ? 55 : 0) + (trait === "nocturnal" && isNight ? 20 : 0),
        goal: { type: "watch_koi", tx: 146, ty: 136 + Math.random() * 76, forceFacing: -1, actMode: "watch", holdTime: 13 + Math.random() * 9, speed: 17, diary: "Hat die Koi-Fische im Teich beobachtet" },
      });

      // 3. Stalk a Live Butterfly 🦋 (Daytime)
      if (!isNight && butterflies.length > 0) {
        const bf = butterflies[Math.floor(Math.random() * butterflies.length)];
        candidates.push({
          w: 24 + (trait === "hunter" ? 42 : trait === "playful" ? 26 : 0),
          goal: { type: "stalk_bf", tx: Math.max(G.MEADOW_X + 16, Math.min(590, bf.x)), ty: Math.max(G.MEADOW_Y + 18, Math.min(G.WORLD_H - 18, bf.y + 10)), actMode: "watch", holdTime: 7 + Math.random() * 5, speed: 20, diary: "Hat einen Schmetterling angeschlichen" },
        });
      }

      // 4. Sniff a Blooming German Word Flower 🌻
      const flowers = findBloomingFlowers();
      if (flowers.length > 0) {
        const fl = flowers[Math.floor(Math.random() * flowers.length)];
        candidates.push({
          w: 28 + (trait === "curious" || trait === "nature" ? 42 : 0),
          goal: { type: "sniff_flower", tx: fl.cx + (Math.random() < 0.5 ? -14 : 14), ty: fl.by + 3, wordId: fl.plot.wordId, actMode: "sit", holdTime: 11 + Math.random() * 7, speed: 15, diary: "Hat an einer blühenden Wort-Blume geschnuppert" },
        });
      }

      // 5. Social Visit to Another Cat 💞
      const others = (g.activeCats || []).filter((id) => id !== catId && catActors[id] && catActors[id].mode !== "in_box" && catActors[id].mode !== "on_tree");
      if (others.length > 0) {
        const targetId = others[Math.floor(Math.random() * others.length)];
        const oAct = catActors[targetId];
        const fPts = (g.friendships && g.friendships[pairKey(catId, targetId)]) || 0;
        candidates.push({
          w: 24 + (trait === "social" ? 48 : 0) + fPts * 9,
          goal: { type: "visit_cat", tx: oAct.x + (oAct.x > actor.x ? -18 : 18), ty: oAct.y, targetId, actMode: "sit", holdTime: 10 + Math.random() * 6, speed: 17 },
        });
      }

      // 6. Relax & Groom on/near Wooden Bench 🪑
      const benches = findPlotsOfType("bench");
      if (benches.length > 0) {
        const bn = benches[0];
        candidates.push({
          w: 22 + (trait === "dreamer" ? 42 : 0),
          goal: { type: "groom_bench", tx: bn.cx, ty: bn.by + 4, actMode: "groom", holdTime: 12 + Math.random() * 8, speed: 15, diary: "Hat sich gemütlich an der Holzbank geputzt" },
        });
      }
    }

    // 7. Calm Meadow Stroll + Grooming Fallback
    candidates.push({
      w: 22,
      goal: {
        type: "stroll",
        tx: G.MEADOW_X + 24 + Math.random() * (G.COLS * G.CELL_W - 48),
        ty: G.MEADOW_Y + 24 + Math.random() * (G.ROWS * G.CELL_H - 42),
        actMode: Math.random() < 0.55 ? "groom" : "sit",
        holdTime: 11 + Math.random() * 10,
        speed: 14,
      },
    });

    // Weighted random selection (authentic variety driven by real needs & traits!)
    const totalW = candidates.reduce((sum, c) => sum + Math.max(1, c.w), 0);
    let r = Math.random() * totalW;
    for (const c of candidates) {
      r -= Math.max(1, c.w);
      if (r <= 0) return c.goal;
    }
    return candidates[0].goal;
  }

  function spawnSparklesAt(wx, wy, sym = "✨", count = 5) {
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

  function updateWorld(dt, env) {
    const g = getGarden();

    // Camera inertia
    if (Math.abs(camVel) > 0.5) {
      camX += camVel * dt;
      camVel *= Math.pow(0.06, dt);
      const maxCam = Math.max(0, G.WORLD_W - viewW);
      if (camX < 0) { camX = 0; camVel = 0; }
      if (camX > maxCam) { camX = maxCam; camVel = 0; }
    }

    // Ambient sky & flora motion
    for (const cl of clouds) cl.x = (cl.x + cl.speed * dt) % (G.WORLD_W + 60);
    for (const bd of skyBirds) bd.x = (bd.x + bd.speed * dt) % (G.WORLD_W + 40);
    for (const pt of sakuraPetals) {
      pt.x = (pt.x + (pt.sx + Math.sin(gTime * 2 + pt.phase) * 6) * dt) % G.WORLD_W;
      pt.y = (pt.y + pt.sy * dt) % G.WORLD_H;
    }
    for (const b of butterflies) {
      b.phase += dt * 1.3;
      b.x = (b.x + Math.cos(b.phase * 0.7) * 14 * dt + G.WORLD_W) % G.WORLD_W;
      b.y = Math.max(G.MEADOW_Y + 8, Math.min(G.WORLD_H - 14, b.y + Math.sin(b.phase * 1.1) * 10 * dt));
    }

    // Dragonflies darting calmly over Koi Pond when Harmony >= 65%
    for (const df of dragonflies) {
      df.timer -= dt;
      if (df.timer <= 0) {
        df.tx = 24 + Math.random() * 98;
        df.ty = 122 + Math.random() * 96;
        df.timer = 1.8 + Math.random() * 2.5;
      }
      df.x += (df.tx - df.x) * Math.min(1, dt * 3.5);
      df.y += (df.ty - df.y) * Math.min(1, dt * 3.5);
    }

    // Physical Rolling Yarn Balls!
    for (const yb of yarnBalls) {
      if (Math.abs(yb.vx) > 0.4 || Math.abs(yb.vy) > 0.4) {
        yb.x += yb.vx * dt;
        yb.y += yb.vy * dt;
        yb.angle += Math.hypot(yb.vx, yb.vy) * dt * 0.35;
        const fric = Math.pow(0.22, dt);
        yb.vx *= fric;
        yb.vy *= fric;
        if (yb.x < G.MEADOW_X + 12) { yb.x = G.MEADOW_X + 12; yb.vx = Math.abs(yb.vx) * 0.7; }
        if (yb.x > 612) { yb.x = 612; yb.vx = -Math.abs(yb.vx) * 0.7; }
        if (yb.y < G.MEADOW_Y + 14) { yb.y = G.MEADOW_Y + 14; yb.vy = Math.abs(yb.vy) * 0.7; }
        if (yb.y > G.WORLD_H - 14) { yb.y = G.WORLD_H - 14; yb.vy = -Math.abs(yb.vy) * 0.7; }
      }
    }

    // Frog hop & duck reaction if Hunter cat is staring at the Koi Pond!
    if (frog.hop > 0 || frog.hopV !== 0) {
      frog.hop += frog.hopV * dt;
      frog.hopV -= 210 * dt;
      if (frog.hop <= 0) { frog.hop = 0; frog.hopV = 0; }
    }
    frog.ducking = (g.activeCats || []).some((id) => {
      const a = catActors[id];
      return a && a.mode === "watch" && a.x < 165 && Math.abs(a.y - 140) < 35;
    });

    // Night Shooting Star 🌠
    if (env.phase === "night") {
      if (shootingStar) {
        shootingStar.x += shootingStar.vx * dt;
        shootingStar.y += shootingStar.vy * dt;
        shootingStar.life -= dt;
        if (shootingStar.life <= 0 || shootingStar.x > viewW + 30) shootingStar = null;
      } else {
        nextStarTimer -= dt;
        if (nextStarTimer <= 0) {
          shootingStar = { x: 20 + Math.random() * (viewW * 0.45), y: 8 + Math.random() * 24, vx: 92, vy: 32, life: 2.3 };
          nextStarTimer = 10 + Math.random() * 9;
        }
      }
    } else shootingStar = null;

    // Shy White Bunny (nibbles flowers, flees if a cat gets close!)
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
        bunny.x += (dx / dist) * sp * dt;
        bunny.y += (dy / dist) * sp * dt;
        bunny.facing = dx >= 0 ? 1 : -1;
      } else {
        bunny.mode = "nibble";
        bunny.timer -= dt;
        if (bunny.timer <= 0) {
          const targetFl = flowers[Math.floor(Math.random() * flowers.length)];
          bunny.tx = targetFl.cx + (Math.random() < 0.5 ? -14 : 14);
          bunny.ty = targetFl.by + 3;
          bunny.mode = "hop";
          bunny.timer = 6 + Math.random() * 6;
        }
      }
    }

    // Cozy Curling Hedgehog
    hedgehog.active = Boolean(window.WB.state.progress.achievements && window.WB.state.progress.achievements.streak_3);
    if (hedgehog.active) {
      if (hedgehog.curled) {
        hedgehog.curlT -= dt;
        if (hedgehog.curlT <= 0) hedgehog.curled = false;
      } else {
        hedgehog.x += hedgehog.vx * dt;
        if (hedgehog.x < G.MEADOW_X + 16) { hedgehog.x = G.MEADOW_X + 16; hedgehog.vx = Math.abs(hedgehog.vx); hedgehog.facing = 1; }
        if (hedgehog.x > 580) { hedgehog.x = 580; hedgehog.vx = -Math.abs(hedgehog.vx); hedgehog.facing = -1; }
      }
    }

    // ===== UTILITY-AI CAT SIMULATION LOOP =====
    for (const catId of g.activeCats || []) {
      const a = catActors[catId];
      const info = G.CAT_CATALOG.find((c) => c.id === catId);
      if (!a || !info) continue;
      const cs = ensureCatState(catId);

      // Hop physics & timers
      if (a.hopY > 0 || a.hopV !== 0) {
        a.hopY += a.hopV * dt;
        a.hopV -= 180 * dt;
        if (a.hopY <= 0) { a.hopY = 0; a.hopV = 0; }
      }
      a.blinkT -= dt;
      if (a.blinkT < -0.15) a.blinkT = 2.6 + Math.random() * 4.5;
      if (a.bubbleT > 0) a.bubbleT -= dt;
      if (a.bubbleCd > 0) a.bubbleCd -= dt;

      // Update Continuous Internal Needs (0..100)
      const resting = a.mode === "sleep" || a.mode === "on_tree" || a.mode === "in_box";
      const activePlay = a.mode === "walk" || a.mode === "play" || a.mode === "watch";
      a.energy = Math.max(5, Math.min(100, a.energy + (resting ? 3.2 : activePlay ? -0.85 : 0.4) * dt));
      a.fun = Math.max(10, Math.min(100, a.fun + (a.mode === "play" || a.mode === "watch" ? 3.0 : -0.55) * dt));
      const hungerFloor = cs.feedsToday >= 3 ? 92 : cs.feedsToday === 2 ? 75 : cs.feedsToday === 1 ? 58 : 18;
      a.hunger = Math.max(hungerFloor, Math.min(100, a.hunger - 0.25 * dt));

      // Clean-Freak Schnee recoils & steers away from nearby poops/puddles!
      if (info.traitKey === "clean" && a.mode === "walk" && (g.messes || []).length > 0) {
        const nearMess = g.messes.find((m) => Math.hypot(m.x - a.x, m.y - a.y) < 26);
        if (nearMess) {
          sayQuietly(a, "Igitt! 😖");
          logCatDiary(catId, "😖 Fand ein Häufchen eklig");
          a.goal = { type: "flee_mess", tx: 560, ty: 204, actMode: "groom", holdTime: 10, speed: 22 };
          a.phase = "travel";
        }
      }

      // Trigger rain shelter cleanly if rain starts while outdoors
      if (env.raining && a.x < 528 && (!a.goal || a.goal.type !== "porch_rest")) {
        a.toyKey = null;
        a.goal = chooseNextUtilityGoal(catId, a, info, env);
        a.phase = "travel";
        a.mode = "walk";
      }

      if (a.phase === "travel" && a.goal) {
        const dx = a.goal.tx - a.x;
        const dy = a.goal.ty - a.y;
        const dist = Math.hypot(dx, dy);
        if (dist <= 5) {
          // Arrived smoothly at destination -> Execute Action!
          a.x = a.goal.tx;
          a.y = a.goal.perchY !== undefined ? a.goal.perchY : a.goal.ty;
          a.mode = a.goal.actMode || "sit";
          a.toyKey = a.goal.toyKey || null;
          if (a.goal.forceFacing) a.facing = a.goal.forceFacing;
          a.phase = "act";
          a.timer = a.goal.holdTime || 12;

          if (a.goal.diary) logCatDiary(catId, a.goal.diary);

          // Arrival special effects (meaningful, sparse!)
          if (a.goal.type === "eat_bowl" && (g.bowlFood || 0) > 0 && cs.feedsToday < 3) {
            g.bowlFood -= 1;
            cs.feedsToday = Math.min(3, cs.feedsToday + 1);
            cs.lastFedDate = window.WB.todayKey();
            cs.feedsDate = window.WB.todayKey();
            a.hunger = Math.min(100, a.hunger + 38);
            window.WB.saveProgress();
            refreshGardenHud();
            sayQuietly(a, "Mampf! 🐟♥", true);
            spawnSparklesAt(a.x, a.y - 8, "♥", 4);
          } else if (a.goal.type === "play_yarn") {
            const yb = yarnBalls.find((b) => b.key === a.goal.yarnKey);
            if (yb) {
              const ang = Math.random() * Math.PI * 2;
              yb.vx = Math.cos(ang) * (58 + Math.random() * 35);
              yb.vy = Math.sin(ang) * (42 + Math.random() * 25);
              a.hopV = 54;
              window.WB.playSfx("yarn");
              sayQuietly(a, "🧶 Fang!");
            }
          } else if (a.goal.type === "sniff_flower" && a.goal.wordId) {
            const wObj = window.WB.state.vocab.find((v) => v.id === a.goal.wordId);
            if (wObj) {
              const { art, head } = window.WB.parseGermanWord(wObj);
              const shortWord = art ? `${art} ${head}` : head;
              sayQuietly(a, `🌻 ${shortWord.slice(0, 18)}`);
              logCatDiary(catId, `🌻 Schnupperte an „${shortWord}“`);
            }
          } else if (a.goal.type === "nap_box") {
            sayQuietly(a, "📦 Passt!");
          } else if (a.goal.type === "watch_koi") {
            sayQuietly(a, "🐟 Koi…");
          } else if (a.goal.type === "visit_cat" && a.goal.targetId && catActors[a.goal.targetId]) {
            const other = catActors[a.goal.targetId];
            a.facing = other.x >= a.x ? 1 : -1;
            other.facing = a.x >= other.x ? 1 : -1;
            addFriendship(catId, a.goal.targetId);
            window.WB.playSfx("boop");
            sayQuietly(a, "Boop! ♥");
            spawnSparklesAt((a.x + other.x) / 2, (a.y + other.y) / 2 - 10, "♥", 4);
          }
        } else {
          a.mode = "walk";
          const sp = a.goal.speed || 16;
          a.x += (dx / dist) * sp * dt;
          a.y += (dy / dist) * sp * dt;
          a.facing = dx >= 0 ? 1 : -1;
        }
      } else {
        // Holding peaceful action until timer expires -> pick next utility goal!
        a.timer -= dt;
        if (a.timer <= 0) {
          // Step cleanly down from tree perch before walking
          if (a.mode === "on_tree" && a.goal) a.y = a.goal.ty;
          a.toyKey = null;
          a.goal = chooseNextUtilityGoal(catId, a, info, env);
          a.phase = "travel";
          a.mode = "walk";
        }
      }
    }

    // Occasional Organic Nose-Boop when two walking cats cross paths
    boopCooldown -= dt;
    if (boopCooldown <= 0 && (g.activeCats || []).length >= 2) {
      const ids = g.activeCats;
      for (let i = 0; i < ids.length; i++) {
        for (let j = i + 1; j < ids.length; j++) {
          const a1 = catActors[ids[i]], a2 = catActors[ids[j]];
          if (!a1 || !a2 || a1.mode !== "walk" || a2.mode !== "walk") continue;
          if (Math.hypot(a1.x - a2.x, a1.y - a2.y) < 18) {
            boopCooldown = 14;
            addFriendship(ids[i], ids[j]);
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

  let lastFrame = performance.now();
  function gardenLoop(now) {
    const dt = Math.min(0.05, (now - lastFrame) / 1000);
    lastFrame = now;
    if (document.getElementById("view-garden").classList.contains("active")) {
      syncCanvasResolution();
      gTime += dt;
      const g = getGarden();
      const env = G.resolveEnvironment(g.weatherMode, window.WB.isNight());
      updateWorld(dt, env);

      G.drawScenicFrame(gCtx, viewW, camX, gTime, env, {
        plots: g.plots,
        messes: g.messes,
        activeCats: g.activeCats,
        bowlFood: g.bowlFood,
        achievements: window.WB.state.progress.achievements,
        selectedPlotKey,
        selectedCatId,
        catActors,
        getCatMood,
        clouds,
        skyBirds,
        butterflies,
        dragonflies: lastHarmony >= 65 ? dragonflies : [],
        sakuraPetals,
        particles,
        yarnBalls,
        frog,
        bunny,
        hedgehog,
        shootingStar,
        harmony: lastHarmony,
      });
    }
    requestAnimationFrame(gardenLoop);
  }

  /* =========================================================
     4. 1-THUMB PANORAMIC DRAG + INTERACTIVE TAP HANDLER
     ========================================================= */
  let ptrDown = false, isPanning = false, startClientX = 0, startCamX = 0, lastClientX = 0, lastMoveTime = 0;

  gardenCanvas.addEventListener("pointerdown", (e) => {
    ptrDown = true; isPanning = false; camVel = 0;
    startClientX = lastClientX = e.clientX;
    startCamX = camX;
    lastMoveTime = performance.now();
    gardenCanvas.setPointerCapture(e.pointerId);
  });

  gardenCanvas.addEventListener("pointermove", (e) => {
    if (!ptrDown) return;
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
    if (!ptrDown) return;
    ptrDown = false;
    if (isPanning) { isPanning = false; return; }
    const rect = gardenCanvas.getBoundingClientRect();
    const sx = ((e.clientX - rect.left) / rect.width) * viewW;
    const sy = ((e.clientY - rect.top) / rect.height) * G.WORLD_H;
    handleGardenTap(sx + camX, sy, sx, sy);
  });

  gardenCanvas.addEventListener("pointercancel", () => { ptrDown = false; isPanning = false; });

  function handleGardenTap(lx, ly, sx, sy) {
    const g = getGarden();
    const isFS = gardenViewport.classList.contains("fullscreen");

    // 1. Tap Shooting Star 🌠
    if (shootingStar && Math.hypot(sx - shootingStar.x, sy - shootingStar.y) < 28) {
      shootingStar = null;
      window.WB.playSfx("star"); window.WB.haptic([15, 30, 15]);
      window.WB.addGardenReward(0, 0, 1, 1);
      spawnSparklesAt(lx, ly, "🌠", 8);
      window.WB.showToast("🌠 Sternschnuppe gefangen! +1 ❤️ +1 🐟");
      window.WB.unlockAchievement("star_catcher");
      return;
    }

    // 2. Tap Poop / Pee Mess -> Sweep Clean!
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

    // 3. Tap a Rolling Yarn Ball 🧶 -> Kick it yourself!
    for (const yb of yarnBalls) {
      if (Math.hypot(lx - yb.x, ly - yb.y) < 15) {
        const ang = Math.random() * Math.PI * 2;
        yb.vx = Math.cos(ang) * 85;
        yb.vy = Math.sin(ang) * 58;
        window.WB.playSfx("yarn");
        spawnSparklesAt(yb.x, yb.y - 4, "🧶", 3);
        return;
      }
    }

    // 4. Tap Wandering Cat -> Pet & Open Rich Personality/Needs/Diary Card!
    for (const catId of g.activeCats || []) {
      const a = catActors[catId];
      if (a && Math.hypot(lx - a.x, ly - a.y) < 22) {
        selectedCatId = catId;
        selectedPlotKey = null;
        const mood = getCatMood(catId).key;
        a.fun = Math.min(100, a.fun + 16);
        if (a.mode !== "in_box" && a.mode !== "on_tree") {
          a.hopV = mood === "ecstatic" ? 80 : 52;
        }
        sayQuietly(a, mood === "cranky" ? "Fütter mich! 😾" : mood === "ecstatic" ? "Schnurr! ♥✨" : "Miau! ♥", true);
        window.WB.playSfx("meow"); window.WB.haptic(14);
        spawnSparklesAt(a.x, a.y - 8, mood === "cranky" ? "💢" : "♥", 5);
        if (!isFS) renderCatInspectPanel(catId);
        return;
      }
    }

    // 5. Tap Curling Hedgehog 🦔!
    if (hedgehog.active && Math.hypot(lx - hedgehog.x, ly - hedgehog.y) < 18) {
      hedgehog.curled = true;
      hedgehog.curlT = 5.5;
      window.WB.playSfx("tap");
      spawnSparklesAt(hedgehog.x, hedgehog.y - 6, "🦔", 4);
      window.WB.showToast("🦔 Der kleine Igel rollt sich gemütlich ein!");
      return;
    }

    // 6. Tap Pond Frog 🐸!
    if (!frog.ducking && Math.hypot(lx - 34, ly - 132) < 22) {
      frog.hopV = 92;
      window.WB.playSfx("ribbit");
      spawnSparklesAt(34, 126, "💧", 5);
      window.WB.showToast("🐸 Quak! Der Teich-Frosch grüßt!");
      return;
    }

    // 7. Tap Meadow Grid Plot -> Plant / Inspect (AND Cuddly Mochi trots over to greet you!)
    if (lx >= G.MEADOW_X && lx < G.MEADOW_X + G.COLS * G.CELL_W && ly >= G.MEADOW_Y && ly < G.MEADOW_Y + G.ROWS * G.CELL_H) {
      const col = Math.floor((lx - G.MEADOW_X) / G.CELL_W);
      const row = Math.floor((ly - G.MEADOW_Y) / G.CELL_H);
      selectedCatId = null;
      selectedPlotKey = `${col},${row}`;
      window.WB.playSfx("tap");

      // Cuddly Mochi personality: trots over curiously toward where you tap!
      const mochiAct = catActors.mochi;
      if (mochiAct && mochiAct.energy > 35 && mochiAct.mode !== "in_box" && mochiAct.mode !== "on_tree") {
        mochiAct.goal = { type: "follow_tap", tx: Math.max(G.MEADOW_X + 16, Math.min(500, lx + 16)), ty: ly, actMode: "sit", holdTime: 8, speed: 20 };
        mochiAct.phase = "travel";
      }

      if (!isFS) renderGardenPanel(col, row);
      return;
    }

    window.WB.playSfx(lx < 140 && ly > 108 ? "water" : "tap");
    spawnSparklesAt(lx, ly, lx < 140 && ly > 108 ? "💧" : ly < 76 ? "✨" : "🌿", 4);
  }

  function setFullscreen(on) {
    gardenViewport.classList.toggle("fullscreen", on);
    exitFullscreenBtn.classList.toggle("hidden", !on);
    if (on) closeGardenPanel();
    setTimeout(syncCanvasResolution, 40);
  }
  gardenFullscreenBtn.addEventListener("click", () => { window.WB.playSfx("tap"); setFullscreen(true); });
  exitFullscreenBtn.addEventListener("click", () => { window.WB.playSfx("tap"); setFullscreen(false); });

  /* =========================================================
     5. RICH CAT INSPECT CARD (NEEDS BARS + PERSONALITY + DIARY!)
     ========================================================= */
  function closeGardenPanel() {
    selectedPlotKey = null; selectedCatId = null;
    gardenPanel.classList.add("hidden");
  }

  function renderCatInspectPanel(catId) {
    const g = getGarden();
    const info = G.CAT_CATALOG.find((c) => c.id === catId);
    const cs = ensureCatState(catId);
    const a = catActors[catId] || createCatActor(catId);
    const mood = getCatMood(catId);
    if (!info) return;

    const pips = [1, 2, 3].map((n) => `<span class="feed-pip ${cs.feedsToday >= n ? "filled" : ""}">🐟</span>`).join("");
    const bff = getBestFriendName(catId);
    const diary = (g.catDiary && g.catDiary[catId]) || [];

    gardenPanel.classList.remove("hidden");
    gardenPanel.innerHTML = `
      <div class="gp-head">
        <span class="gp-title">🐾 ${info.name}<span class="cat-trait-pill">${info.traitIco} ${info.trait}</span></span>
        <button class="gp-close" id="gpCloseBtn">✕</button>
      </div>
      <div class="cat-inspect-row">
        <canvas class="cat-preview-canvas" id="catInspectCanvas" width="56" height="56"></canvas>
        <div style="flex:1;font-size:0.82rem;line-height:1.4;">
          <div><strong>${mood.label}</strong></div>
          <div><span class="feed-pips">${pips}</span> (${cs.feedsToday}/3)${bff ? ` · 💞 <strong>${bff}</strong>` : ""}</div>
          <div style="color:var(--muted);margin-top:2px;">„${mood.key === "cranky" ? "Fütterst du mich nicht bald, ziehe ich aus! 😾" : info.quote}“</div>
        </div>
      </div>

      <div class="cat-needs-grid">
        <div class="need-box">
          <div class="need-top"><span>🐟 Satt</span><span>${Math.round(a.hunger)}%</span></div>
          <div class="need-track"><div class="need-fill hunger" style="width:${Math.round(a.hunger)}%"></div></div>
        </div>
        <div class="need-box">
          <div class="need-top"><span>⚡ Energie</span><span>${Math.round(a.energy)}%</span></div>
          <div class="need-track"><div class="need-fill energy" style="width:${Math.round(a.energy)}%"></div></div>
        </div>
        <div class="need-box">
          <div class="need-top"><span>🎾 Laune</span><span>${Math.round(a.fun)}%</span></div>
          <div class="need-track"><div class="need-fill fun" style="width:${Math.round(a.fun)}%"></div></div>
        </div>
      </div>

      ${diary.length ? `
        <div class="cat-diary-box">
          <div class="cat-diary-title">📖 Heute erlebt</div>
          ${diary.slice(0, 3).map((d) => `<div>• ${window.WB.escapeHtml(d)}</div>`).join("")}
        </div>` : ""}

      <div class="wc-actions" style="flex-wrap:wrap;margin-top:4px;">
        <button class="audio-btn primary" id="feedCatBtn" ${cs.feedsToday >= 3 ? "disabled" : ""}>
          ${cs.feedsToday >= 3 ? "✨ 3/3" : `🐟 Füttern (${g.food})`}
        </button>
        <button class="audio-btn ico-only" id="petCatBtn" aria-label="Streicheln">🖐️</button>
        <button class="audio-btn ico-only" id="swapCatBtn" aria-label="Ins Haus">🏠</button>
      </div>
    `;

    const pc = gardenPanel.querySelector("#catInspectCanvas");
    const pctx = pc.getContext("2d");
    pctx.imageSmoothingEnabled = false;
    G.drawPixelCat(pctx, 28, 36, info, { mode: "sit", mood: mood.key, scale: 1.8 });

    gardenPanel.querySelector("#gpCloseBtn").addEventListener("click", closeGardenPanel);

    gardenPanel.querySelector("#feedCatBtn").addEventListener("click", () => {
      if (cs.feedsToday >= 3) return;
      if (g.food < 1) { window.WB.playSfx("wrong"); window.WB.showToast("🐟 Kein Futter! Spiele 🎮!"); return; }
      g.food -= 1;
      cs.feedsToday += 1;
      cs.lastFedDate = window.WB.todayKey();
      cs.feedsDate = window.WB.todayKey();
      cs.leftGarden = false;
      a.hunger = Math.min(100, a.hunger + 35);
      a.fun = Math.min(100, a.fun + 15);
      logCatDiary(catId, `🐟 Leckeren Fisch bekommen (${cs.feedsToday}/3)`);

      a.hopV = 75;
      sayQuietly(a, cs.feedsToday >= 3 ? "YUMMY!! ✨♥" : "Lecker! ♥", true);
      spawnSparklesAt(a.x, a.y - 10, cs.feedsToday >= 3 ? "✨" : "♥", 7);

      if (cs.feedsToday === 3) {
        g.seeds += 1;
        window.WB.playSfx("fanfare");
        window.WB.showToast(`✨ ${info.name} (3/3) schenkt dir +1 🌱!`);
      } else window.WB.playSfx("meow");

      window.WB.saveProgress();
      refreshGardenHud();
      renderCatInspectPanel(catId);
    });

    gardenPanel.querySelector("#petCatBtn").addEventListener("click", () => {
      a.fun = Math.min(100, a.fun + 14);
      if (a.mode !== "in_box" && a.mode !== "on_tree") a.hopV = cs.feedsToday >= 3 ? 85 : 52;
      sayQuietly(a, "Schnurr~ ♥", true);
      spawnSparklesAt(a.x, a.y - 8, "♥", 5);
      window.WB.playSfx("meow"); window.WB.haptic(12);
      renderCatInspectPanel(catId);
    });

    gardenPanel.querySelector("#swapCatBtn").addEventListener("click", () => {
      g.activeCats = g.activeCats.filter((id) => id !== catId);
      delete catActors[catId];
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
        <div class="gp-head">
          <span class="gp-title">🌱 Feld (${col + 1}, ${row + 1})</span>
          <button class="gp-close" id="gpCloseBtn">✕</button>
        </div>
        <div class="plant-shop-grid" id="plantShopGrid"></div>
      `;
      gardenPanel.querySelector("#gpCloseBtn").addEventListener("click", closeGardenPanel);

      const grid = gardenPanel.querySelector("#plantShopGrid");
      G.GARDEN_CATALOG.forEach((cat) => {
        const btn = document.createElement("button");
        btn.className = "plant-opt";
        btn.disabled = g.seeds < cat.cost;
        btn.innerHTML = `
          <span class="p-ico">${cat.ico}</span>
          <span>${cat.name}</span>
          <span class="p-cost">🌱 ${cat.cost}</span>
          <span class="p-exp">${cat.isFlower ? "⏳ 2 T." : cat.isToy ? "🐱 Spielzeug" : "♾️"}</span>
        `;
        btn.addEventListener("click", () => {
          if (g.seeds < cat.cost) return;
          g.seeds -= cat.cost;
          const wordObj = cat.isPlant ? pickWordForPlant(cat.levelPref) : null;
          g.plots[key] = {
            type: cat.type, isPlant: cat.isPlant, isFlower: cat.isFlower,
            stage: cat.isPlant ? 1 : 2, wordId: wordObj ? wordObj.id : null, plantedAt: window.WB.nowMs(),
          };
          syncYarnBalls();
          window.WB.saveProgress(); refreshGardenHud();
          window.WB.playSfx("plant"); window.WB.haptic(14);
          spawnSparklesAt(G.MEADOW_X + col * G.CELL_W + G.CELL_W / 2, G.MEADOW_Y + row * G.CELL_H + 16, cat.ico, 6);
          renderGardenPanel(col, row);
        });
        grid.appendChild(btn);
      });
      return;
    }

    const cat = G.GARDEN_CATALOG.find((c) => c.type === plot.type) || G.GARDEN_CATALOG[0];
    const wordObj = plot.wordId ? window.WB.state.vocab.find((v) => v.id === plot.wordId) : null;
    let timerBadge = "";
    if (cat.isFlower && plot.plantedAt) {
      const remHrs = Math.max(1, Math.ceil((G.FLOWER_TTL_MS - (window.WB.nowMs() - plot.plantedAt)) / 3600000));
      timerBadge = `<span class="flower-timer-pill">⏳ ${remHrs}h</span>`;
    }

    if (plot.isPlant && wordObj) {
      gardenPanel.innerHTML = `
        <div class="gp-head">
          <span class="gp-title">${cat.ico} ${cat.name}${timerBadge}</span>
          <button class="gp-close" id="gpCloseBtn">✕</button>
        </div>
        <div style="margin-bottom:5px;">${window.WB.renderGermanWordHtml(wordObj)}${window.WB.renderAnatomyHtml(wordObj)}</div>
        <div style="font-size:0.92rem;font-weight:700;color:var(--ink-2);margin-bottom:4px;">${window.WB.escapeHtml(wordObj.zh)}</div>
        ${wordObj.ex ? `<div style="font-size:0.85rem;color:var(--muted);margin-bottom:9px;">${window.WB.highlightInExample(wordObj)}</div>` : ""}
        <div class="wc-actions" style="flex-wrap:wrap;margin-top:4px;">
          <button class="audio-btn primary ico-only" id="gpPlayW"><span class="wave-bars"><i></i><i></i><i></i></span><span>🔊</span></button>
          ${wordObj.ex ? `<button class="audio-btn ico-only" id="gpPlayEx"><span class="wave-bars"><i></i><i></i><i></i></span><span>💬</span></button>` : ""}
          <button class="audio-btn" id="gpWaterBtn">💧 ${plot.stage < 2 ? "Blühen!" : "Gießen"}</button>
          <button class="audio-btn danger ico-only" id="gpRemoveBtn">🧹</button>
        </div>
      `;
      gardenPanel.querySelector("#gpCloseBtn").addEventListener("click", closeGardenPanel);
      gardenPanel.querySelector("#gpPlayW").addEventListener("click", (e) => {
        window.WB.pausePodcastIfRunning();
        window.WB.playAudioFile(wordObj.aw, wordObj.w, e.currentTarget);
      });
      const exBtn = gardenPanel.querySelector("#gpPlayEx");
      if (exBtn) exBtn.addEventListener("click", (e) => {
        window.WB.pausePodcastIfRunning();
        window.WB.playAudioFile(wordObj.aex, wordObj.ex, e.currentTarget);
      });
      gardenPanel.querySelector("#gpWaterBtn").addEventListener("click", () => {
        if (g.water < 1) { window.WB.playSfx("wrong"); window.WB.showToast("💧 Kein Wasser! Spiele 🎮!"); return; }
        g.water -= 1;
        const bloomedNow = plot.stage < 2;
        plot.stage = 2;
        window.WB.saveProgress(); refreshGardenHud();
        window.WB.playSfx(bloomedNow ? "fanfare" : "water");
        const fx = G.MEADOW_X + col * G.CELL_W + G.CELL_W / 2;
        const fy = G.MEADOW_Y + row * G.CELL_H + G.CELL_H - 7;
        spawnSparklesAt(fx, fy - 14, bloomedNow ? "🌸" : "💧", 7);
        // Curious Mimi / Zimt walk over to sniff freshly watered blooms!
        for (const id of ["mimi", "zimt"]) {
          const a = catActors[id];
          if (a && a.energy > 35 && a.mode !== "in_box" && a.mode !== "on_tree") {
            a.goal = { type: "sniff_flower", tx: fx + 14, ty: fy + 2, wordId: wordObj.id, actMode: "sit", holdTime: 10, speed: 18 };
            a.phase = "travel";
          }
        }
        renderGardenPanel(col, row);
      });
      gardenPanel.querySelector("#gpRemoveBtn").addEventListener("click", () => {
        delete g.plots[key]; g.seeds += cat.cost; window.WB.saveProgress(); refreshGardenHud(); closeGardenPanel();
      });
    } else if (plot.type === "bowl") {
      gardenPanel.innerHTML = `
        <div class="gp-head">
          <span class="gp-title">🐟 Futternapf (${g.bowlFood || 0} drin)</span>
          <button class="gp-close" id="gpCloseBtn">✕</button>
        </div>
        <div class="wc-actions" style="flex-wrap:wrap;">
          <button class="audio-btn primary" id="fillBowlBtn">🐟 Nachfüllen (1 🐟)</button>
          <button class="audio-btn danger ico-only" id="gpRemoveBtn">🧹</button>
        </div>
      `;
      gardenPanel.querySelector("#gpCloseBtn").addEventListener("click", closeGardenPanel);
      gardenPanel.querySelector("#fillBowlBtn").addEventListener("click", () => {
        if (g.food < 1) { window.WB.playSfx("wrong"); window.WB.showToast("🐟 Kein Futter!"); return; }
        g.food -= 1; g.bowlFood = (g.bowlFood || 0) + 1;
        window.WB.saveProgress(); refreshGardenHud();
        window.WB.playSfx("plant");
        window.WB.showToast("🐟 Napf gefüllt — hungrige Katzen laufen los!");
        renderGardenPanel(col, row);
      });
      gardenPanel.querySelector("#gpRemoveBtn").addEventListener("click", () => {
        delete g.plots[key]; g.seeds += cat.cost; window.WB.saveProgress(); refreshGardenHud(); closeGardenPanel();
      });
    } else {
      const notes = {
        box: "📦 Neugierige Katzen laufen her und verstecken sich darin!",
        yarn: "🧶 Tippe das rote Wollknäuel direkt an — oder lass Söckchen es über die Wiese kicken!",
        cattree: "🌳 Müde Katzen klettern bis ganz nach oben zum Schlafen!",
        lantern: "🏮 Leuchtet bei Sonnenuntergang & Nacht warm golden!",
        birdbath: "⛲ Kleine Vögel baden hier (wird mit Artikel-Ass golden!)",
        bench: "🪑 Hier putzen und träumen die Katzen besonders gern.",
        mushroom: "🍄 Kleine Glückspilze.",
      };
      gardenPanel.innerHTML = `
        <div class="gp-head">
          <span class="gp-title">${cat.ico} ${cat.name}</span>
          <button class="gp-close" id="gpCloseBtn">✕</button>
        </div>
        <p style="font-size:0.84rem;color:var(--ink-2);margin-bottom:9px;">${notes[plot.type] || ""}</p>
        <button class="audio-btn danger" id="gpRemoveBtn">🧹 Entfernen (+${cat.cost} 🌱)</button>
      `;
      gardenPanel.querySelector("#gpCloseBtn").addEventListener("click", closeGardenPanel);
      gardenPanel.querySelector("#gpRemoveBtn").addEventListener("click", () => {
        delete g.plots[key]; g.seeds += cat.cost; syncYarnBalls(); window.WB.saveProgress(); refreshGardenHud(); closeGardenPanel();
      });
    }
  }

  /* =========================================================
     6. POP-UP SHEETS: 🎮 GAMES, 🐾 KATZEN-HAUS, 🏆 ACHIEVEMENTS
     ========================================================= */
  openGamesSheetBtn.addEventListener("click", () => { window.WB.playSfx("tap"); refreshGardenHud(); gamesSheetModal.classList.remove("hidden"); });
  closeGamesSheetBtn.addEventListener("click", () => gamesSheetModal.classList.add("hidden"));

  function openCatRosterModal() {
    window.WB.playSfx("tap");
    const g = getGarden();
    catRosterTitle.textContent = `🐾 Katzen-Haus (${g.unlockedCats.length}/10 · ${g.activeCats.length}/${G.MAX_FIELD_CATS} aktiv)`;
    catRosterBody.innerHTML = `
      <div style="font-size:0.78rem;color:var(--muted);margin-bottom:6px;">
        Adoption: <strong>${G.CAT_UNLOCK_COST} ❤️</strong> (Du hast: <strong>❤️ ${g.hearts}</strong> · <strong>🐟 ${g.food}</strong>)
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
      if (sulking) { statusTxt = "😿 Schmollend"; btnHtml = `<button class="cat-btn lure" ${g.food < 1 ? "disabled" : ""}>🐟 Locken (1)</button>`; }
      else if (active) { statusTxt = getCatMood(info.id).label; btnHtml = `<button class="cat-btn secondary">🏠 Ins Haus</button>`; }
      else if (owned) { statusTxt = "🏠 Im Haus"; btnHtml = `<button class="cat-btn" ${g.activeCats.length >= G.MAX_FIELD_CATS ? "disabled" : ""}>🌻 In Garten</button>`; }

      card.innerHTML = `
        <canvas class="cat-preview-canvas" width="56" height="56"></canvas>
        <strong>${info.name}</strong>
        <span class="cat-breed">${info.traitIco} ${info.trait}</span>
        <span class="cat-state">${statusTxt}</span>
        ${btnHtml}
      `;
      const cnv = card.querySelector("canvas");
      const cctx = cnv.getContext("2d");
      cctx.imageSmoothingEnabled = false;
      G.drawPixelCat(cctx, 28, 36, info, { mode: "sit", mood: sulking ? "cranky" : "happy", scale: 1.75 });

      card.querySelector(".cat-btn").addEventListener("click", () => {
        if (!owned) {
          if (g.hearts < G.CAT_UNLOCK_COST) return;
          g.hearts -= G.CAT_UNLOCK_COST; g.unlockedCats.push(info.id); ensureCatState(info.id);
          if (g.activeCats.length < G.MAX_FIELD_CATS) g.activeCats.push(info.id);
          window.WB.playSfx("fanfare"); window.WB.launchConfetti();
          window.WB.showToast(`🎉 Willkommen, ${info.name} (${info.trait})! 🐾`);
        } else if (sulking) {
          if (g.food < 1) return;
          g.food -= 1; cs.leftGarden = false; cs.lastFedDate = window.WB.todayKey(); cs.feedsToday = 1; cs.feedsDate = window.WB.todayKey();
          if (g.activeCats.length < G.MAX_FIELD_CATS && !g.activeCats.includes(info.id)) g.activeCats.push(info.id);
          window.WB.playSfx("meow"); window.WB.showToast(`😻 ${info.name} ist zurück!`);
        } else if (active) {
          g.activeCats = g.activeCats.filter((id) => id !== info.id); delete catActors[info.id]; window.WB.playSfx("tap");
        } else {
          if (g.activeCats.length >= G.MAX_FIELD_CATS) return;
          g.activeCats.push(info.id); window.WB.playSfx("meow");
        }
        window.WB.saveProgress(); syncDailyGardenLifecycle(); openCatRosterModal();
      });
      grid.appendChild(card);
    }
    catRosterModal.classList.remove("hidden");
  }
  openCatRosterBtn.addEventListener("click", openCatRosterModal);
  closeCatRosterBtn.addEventListener("click", () => catRosterModal.classList.add("hidden"));

  openAchieveBtn.addEventListener("click", () => {
    window.WB.playSfx("tap");
    const unlocked = window.WB.state.progress.achievements || {};
    achieveBody.innerHTML = `<div class="achieve-list">${window.WB.ACHIEVEMENTS.map((a) => {
      const done = Boolean(unlocked[a.id]);
      return `
        <div class="achieve-item ${done ? "unlocked" : ""}">
          <span class="ach-ico">${done ? a.ico : "🔒"}</span>
          <div class="ach-body">
            <strong>${a.title}</strong><span>${a.desc}</span>
            <span class="ach-reward">${done ? "✅ Freigeschaltet · " : "🎁 "}${a.reward}</span>
          </div>
        </div>
      `;
    }).join("")}</div>`;
    achieveModal.classList.remove("hidden");
  });
  closeAchieveBtn.addEventListener("click", () => achieveModal.classList.add("hidden"));

  const WEATHER_CYCLE = ["auto", "morning", "day", "sunset", "night", "rain"];
  weatherToggleBtn.addEventListener("click", () => {
    window.WB.playSfx("tap");
    const g = getGarden();
    g.weatherMode = WEATHER_CYCLE[(WEATHER_CYCLE.indexOf(g.weatherMode || "auto") + 1) % WEATHER_CYCLE.length];
    window.WB.saveProgress(); refreshGardenHud();
    const env = G.resolveEnvironment(g.weatherMode, window.WB.isNight());
    window.WB.showToast(`${env.label}${g.weatherMode === "auto" ? " (Auto)" : ""}`);
  });

  cleanAllMessBtn.addEventListener("click", () => {
    const g = getGarden();
    if (!g.messes || !g.messes.length) return;
    for (const m of g.messes) spawnSparklesAt(m.x, m.y, "✨", 4);
    g.messes = [];
    window.WB.saveProgress(); refreshGardenHud();
    window.WB.playSfx("sweep"); window.WB.showToast("🧹 Alles blitzblank!");
  });

  /* =========================================================
     7. 🐾 SECRET CHEAT DOOR
     ========================================================= */
  document.getElementById("secretDoorToggle").addEventListener("click", () => {
    window.WB.playSfx("tap");
    document.getElementById("secretCheatDrawer").classList.toggle("hidden");
    refreshGardenHud();
  });
  document.getElementById("cheatAddHearts").addEventListener("click", () => { window.WB.addGardenReward(0, 0, 30, 0); window.WB.playSfx("correct"); window.WB.showToast("🗝️ +30 ❤️!"); });
  document.getElementById("cheatAddFood").addEventListener("click", () => { window.WB.addGardenReward(0, 0, 0, 10); window.WB.playSfx("correct"); window.WB.showToast("🗝️ +10 🐟!"); });
  document.getElementById("cheatAddGarden").addEventListener("click", () => { window.WB.addGardenReward(10, 10, 0, 0); window.WB.playSfx("plant"); window.WB.showToast("🗝️ +10 🌱 & +10 💧!"); });

  document.getElementById("cheatUnlockAllCats").addEventListener("click", () => {
    const g = getGarden();
    for (const c of G.CAT_CATALOG) {
      if (!g.unlockedCats.includes(c.id)) g.unlockedCats.push(c.id);
      const cs = ensureCatState(c.id);
      cs.leftGarden = false; cs.lastFedDate = window.WB.todayKey();
      if (g.activeCats.length < G.MAX_FIELD_CATS && !g.activeCats.includes(c.id)) g.activeCats.push(c.id);
    }
    window.WB.saveProgress(); syncDailyGardenLifecycle(); window.WB.renderStats();
    window.WB.playSfx("fanfare"); window.WB.launchConfetti();
    window.WB.showToast("🐾 Alle 10 Katzen freigeschaltet!");
  });

  document.getElementById("cheatUnlockAchieve").addEventListener("click", () => {
    for (const a of window.WB.ACHIEVEMENTS) window.WB.state.progress.achievements[a.id] = true;
    window.WB.saveProgress(); window.WB.renderStats(); window.WB.playSfx("fanfare");
    window.WB.showToast("🏆 Alle Abzeichen + Goldener Koi & Igel!");
  });

  document.getElementById("cheatToggleRain").addEventListener("click", () => {
    const g = getGarden();
    g.weatherMode = g.weatherMode === "rain" ? "auto" : "rain";
    window.WB.saveProgress(); refreshGardenHud(); window.WB.playSfx("water");
    window.WB.showToast(g.weatherMode === "rain" ? "🌧️ Regen aktiviert!" : "☀️ Wetter Auto!");
  });

  document.getElementById("cheatNextDay").addEventListener("click", () => {
    const g = getGarden(); g.dayOffset = (g.dayOffset || 0) + 1;
    window.WB.saveProgress(); syncDailyGardenLifecycle(); window.WB.renderStats(); window.WB.playSfx("tap");
    window.WB.showToast(`⏩ +${g.dayOffset} Tag(e) vorgespult!`);
  });

  document.getElementById("cheatResetDay").addEventListener("click", () => {
    const g = getGarden(); g.dayOffset = 0;
    window.WB.saveProgress(); syncDailyGardenLifecycle(); window.WB.renderStats(); window.WB.playSfx("tap");
    window.WB.showToast("🔄 Zeit zurück auf Heute!");
  });

  /* =========================================================
     8. 4 MINI-GAMES (EINHEIT FILTER + PRELOADED AUDIO + DAILY ❤️🐟)
     ========================================================= */
  function shuffleArr(arr) {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }

  function getGamePool() {
    const vocab = window.WB.state.vocab;
    const stars = window.WB.state.progress.stars;
    let pool = vocab;
    if (gameLevelFilter === "A1" || gameLevelFilter === "A2" || gameLevelFilter === "B1") {
      let filtered = vocab.filter((v) => v.lvl === gameLevelFilter);
      if (gameUnitFilter !== "ALL") {
        const uf = filtered.filter((v) => v.u === gameUnitFilter);
        if (uf.length >= 4) filtered = uf;
      }
      if (filtered.length >= 4) pool = filtered;
    } else if (gameLevelFilter === "STAR") {
      const st = vocab.filter((v) => stars[v.id]);
      if (st.length >= 4) pool = st;
    }
    return pool;
  }

  function openGameUnits(lvl) {
    return window.WB.renderUnitStrip(gameUnitRow, lvl, gameUnitFilter, (u) => {
      gameUnitFilter = u;
      openGameUnits(lvl);
    });
  }

  document.querySelectorAll("#gameLevelRow .chip").forEach((chip) => {
    chip.addEventListener("click", () => {
      window.WB.playSfx("tap");
      const target = chip.dataset.glvl;
      const isLevel = target === "A1" || target === "A2" || target === "B1";
      const same = isLevel && gameLevelFilter === target;
      document.querySelectorAll("#gameLevelRow .chip").forEach((c) => { c.classList.toggle("active", c === chip); c.classList.remove("sub-open"); });
      gameLevelFilter = target;

      if (isLevel) {
        if (same) gameUnitOpen = !gameUnitOpen;
        else { gameUnitFilter = "ALL"; gameUnitOpen = true; }
        if (gameUnitOpen) {
          const has = openGameUnits(target);
          if (has) chip.classList.add("sub-open");
          else if (same) window.WB.showToast("💡 Noch keine Einheit in vocab.json für " + target);
        } else gameUnitRow.classList.add("hidden");
      } else {
        gameUnitFilter = "ALL"; gameUnitOpen = false; gameUnitRow.classList.add("hidden");
      }
    });
  });

  function closeGameModal() { window.WB.stopAudio(); gameModal.classList.add("hidden"); }
  closeGameModalBtn.addEventListener("click", () => { window.WB.playSfx("tap"); closeGameModal(); });

  function setModalHeader(title, idx, total, combo) {
    gameModalTitle.textContent = title;
    gameModalProg.textContent = `${Math.min(idx + 1, total)}/${total}`;
    gameModalBar.style.width = `${Math.round((idx / total) * 100)}%`;
    if (combo >= 2) { gameModalCombo.textContent = `🔥 ×${combo}`; gameModalCombo.classList.remove("hidden"); }
    else gameModalCombo.classList.add("hidden");
  }

  function showGameFinish(gameKey, title, score, total, seedsWon, waterWon, replayFn) {
    gameModalBar.style.width = "100%";
    gameModalProg.textContent = "Fertig!";
    window.WB.addGardenReward(seedsWon, waterWon, 0, 0);
    const gotDaily = window.WB.claimDailyGameReward(gameKey);
    if (gameKey === "gender" && score === total && total >= 10) window.WB.unlockAchievement("artikel_ass");

    window.WB.playSfx("fanfare"); window.WB.haptic([20, 45, 25]);
    if (score >= Math.ceil(total * 0.5)) window.WB.launchConfetti();

    gameModalBody.innerHTML = `
      <div style="text-align:center;padding:18px 8px;">
        <div style="font-size:2.8rem;margin-bottom:8px;">🎉</div>
        <h2 style="margin-bottom:6px;">${title}</h2>
        <p style="font-size:1.05rem;font-weight:800;color:var(--accent);margin-bottom:14px;">${score} / ${total} richtig!</p>
        <div style="display:flex;flex-wrap:wrap;justify-content:center;gap:8px;margin-bottom:16px;">
          ${gotDaily ? `<span class="res-pill heart">❤️ +1</span><span class="res-pill food">🐟 +1</span>` : ""}
          <span class="res-pill seed">🌱 +${seedsWon}</span>
          <span class="res-pill water">💧 +${waterWon}</span>
        </div>
        <button class="next-q-btn" id="replayGameBtn">🔄 Nochmal</button>
        <button class="reveal-btn icon-reveal" id="backGardenBtn" style="margin-top:8px;font-size:0.95rem;">🌻 Garten</button>
      </div>
    `;
    gameModalBody.querySelector("#replayGameBtn").addEventListener("click", replayFn);
    gameModalBody.querySelector("#backGardenBtn").addEventListener("click", closeGameModal);
  }

  function startClozeGame() {
    window.WB.pausePodcastIfRunning();
    gamesSheetModal.classList.add("hidden");
    const pool = getGamePool();
    const eligible = [];
    for (const item of pool) {
      if (!item.ex) continue;
      const { head } = window.WB.parseGermanWord(item);
      const core = (head.split(/[\s,/()]+/)[0] || "").trim();
      if (core.length < 2) continue;
      const safe = core.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const re = new RegExp(`(^|[^A-Za-zÄÖÜäöüß])(${safe}[a-zäöüß]{0,3})(?=$|[^A-Za-zÄÖÜäöüß])`, "i");
      const m = item.ex.match(re);
      if (m) {
        const matchedWord = m[2];
        const blankedHtml = window.WB.escapeHtml(item.ex).replace(window.WB.escapeHtml(matchedWord), `<span class="cloze-blank">_____</span>`);
        eligible.push({ item, matchedWord, blankedHtml });
      }
    }
    if (eligible.length < 4) { window.WB.showToast("⚠️ Mindestens 4 Beispielsätze nötig!"); return; }

    const questions = shuffleArr(eligible).slice(0, Math.min(8, eligible.length));
    let idx = 0, score = 0, combo = 0;

    function renderQ() {
      if (idx >= questions.length) { showGameFinish("cloze", "🧩 Lückentext", score, questions.length, 2, 3, startClozeGame); return; }
      const q = questions[idx];
      if (questions[idx + 1]) window.WB.preloadAudio(questions[idx + 1].item.aex);
      setModalHeader("🧩 Lückentext", idx, questions.length, combo);
      const distractors = shuffleArr(eligible.filter((e) => e.matchedWord.toLowerCase() !== q.matchedWord.toLowerCase())).slice(0, 3).map((e) => e.matchedWord);
      const options = shuffleArr([q.matchedWord, ...distractors]);

      gameModalBody.innerHTML = `
        <div class="quiz-prompt-box">
          <div class="cloze-sentence" id="clozeSent">${q.blankedHtml}</div>
          <div class="quiz-sub-zh" style="margin-bottom:10px;">${window.WB.escapeHtml(q.item.zh)}</div>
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
        const btn = document.createElement("button");
        btn.className = "quiz-opt-btn"; btn.textContent = opt;
        btn.addEventListener("click", () => {
          if (answered) return;
          answered = true;
          if (opt === q.matchedWord) { score++; combo++; btn.classList.add("correct"); window.WB.playSfx("correct"); window.WB.haptic(15); window.WB.recordDailyPractice(); }
          else { combo = 0; btn.classList.add("wrong"); window.WB.playSfx("wrong"); optsEl.querySelectorAll(".quiz-opt-btn").forEach((b) => { if (b.textContent === q.matchedWord) b.classList.add("correct"); }); }
          gameModalBody.querySelector("#clozeSent").innerHTML = window.WB.highlightInExample(q.item);
          gameModalBody.querySelector("#clozeFb").innerHTML = `
            <div class="quiz-feedback"><div style="display:flex;justify-content:center;">${window.WB.renderGermanWordHtml(q.item)}</div>${window.WB.renderAnatomyHtml(q.item)}</div>
            <button class="next-q-btn" id="nextClozeBtn">${idx + 1 < questions.length ? "→" : "🎉"}</button>
          `;
          gameModalBody.querySelector("#nextClozeBtn").addEventListener("click", () => { idx++; renderQ(); });
        });
        optsEl.appendChild(btn);
      });
    }
    gameModal.classList.remove("hidden");
    renderQ();
  }

  function startGenderGame() {
    window.WB.pausePodcastIfRunning();
    gamesSheetModal.classList.add("hidden");
    const nouns = getGamePool().filter((v) => v.g === "der" || v.g === "die" || v.g === "das");
    if (nouns.length < 3) { window.WB.showToast("⚠️ Keine Nomen gefunden!"); return; }

    const questions = shuffleArr(nouns).slice(0, Math.min(10, nouns.length));
    let idx = 0, score = 0, combo = 0;

    function renderQ() {
      if (idx >= questions.length) { showGameFinish("gender", "🎨 Der / Die / Das", score, questions.length, 2, 2, startGenderGame); return; }
      const item = questions[idx];
      window.WB.preloadAudio(item.aw);
      if (questions[idx + 1]) window.WB.preloadAudio(questions[idx + 1].aw);

      const { head } = window.WB.parseGermanWord(item);
      setModalHeader("🎨 Artikel", idx, questions.length, combo);
      gameModalBody.innerHTML = `
        <div class="quiz-prompt-box">
          <div class="gender-noun-big">___ ${window.WB.escapeHtml(head)}</div>
          <div class="quiz-sub-zh">${window.WB.escapeHtml(item.zh)}</div>
        </div>
        <div class="gender-btn-row">
          <button class="g-sort-btn der" data-g="der">der</button>
          <button class="g-sort-btn die" data-g="die">die</button>
          <button class="g-sort-btn das" data-g="das">das</button>
        </div>
        <div id="gFb"></div>
      `;

      let answered = false;
      gameModalBody.querySelectorAll(".g-sort-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
          if (answered) return;
          answered = true;
          const isRight = btn.dataset.g === item.g;
          if (isRight) { score++; combo++; window.WB.playSfx("correct"); window.WB.haptic(15); window.WB.recordDailyPractice(); }
          else { combo = 0; window.WB.playSfx("wrong"); }
          window.WB.playAudioFile(item.aw, item.w);
          gameModalBody.querySelector("#gFb").innerHTML = `
            <div class="quiz-feedback">
              <div style="font-weight:900;margin-bottom:5px;color:${isRight ? "var(--das)" : "var(--die)"};">${isRight ? "✅" : `❌ ${item.g}`}</div>
              <div style="display:flex;justify-content:center;">${window.WB.renderGermanWordHtml(item)}</div>
              ${window.WB.renderAnatomyHtml(item)}
            </div>
            <button class="next-q-btn" id="nextGBtn">${idx + 1 < questions.length ? "→" : "🎉"}</button>
          `;
          gameModalBody.querySelector("#nextGBtn").addEventListener("click", () => { idx++; renderQ(); });
        });
      });
    }
    gameModal.classList.remove("hidden");
    renderQ();
  }

  function startListenGame() {
    window.WB.pausePodcastIfRunning();
    gamesSheetModal.classList.add("hidden");
    const pool = getGamePool().filter((v) => v.zh);
    if (pool.length < 4) { window.WB.showToast("⚠️ Mindestens 4 Wörter nötig!"); return; }

    const questions = shuffleArr(pool).slice(0, Math.min(8, pool.length));
    let idx = 0, score = 0, combo = 0;

    function renderQ() {
      if (idx >= questions.length) { showGameFinish("listen", "🎧 Hör-Blitz", score, questions.length, 2, 3, startListenGame); return; }
      const item = questions[idx];
      if (questions[idx + 1]) window.WB.preloadAudio(questions[idx + 1].aw);
      setModalHeader("🎧 Hör-Blitz", idx, questions.length, combo);
      const distractors = shuffleArr(pool.filter((v) => v.zh !== item.zh)).slice(0, 3);
      const options = shuffleArr([item, ...distractors]);

      gameModalBody.innerHTML = `
        <div class="quiz-prompt-box">
          <div style="display:flex;justify-content:center;gap:10px;">
            <button class="audio-btn primary big-ico" id="hbPlayW"><span class="wave-bars"><i></i><i></i><i></i></span><span>🔊</span></button>
            ${item.ex ? `<button class="audio-btn big-ico" id="hbPlayEx"><span class="wave-bars"><i></i><i></i><i></i></span><span>💬</span></button>` : ""}
          </div>
        </div>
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
        const btn = document.createElement("button");
        btn.className = "quiz-opt-btn"; btn.textContent = opt.zh;
        btn.addEventListener("click", () => {
          if (answered) return;
          answered = true;
          if (opt.id === item.id) { score++; combo++; btn.classList.add("correct"); window.WB.playSfx("correct"); window.WB.haptic(15); window.WB.recordDailyPractice(); }
          else { combo = 0; btn.classList.add("wrong"); window.WB.playSfx("wrong"); optsEl.querySelectorAll(".quiz-opt-btn").forEach((b) => { if (b.textContent === item.zh) b.classList.add("correct"); }); }
          gameModalBody.querySelector("#hbFb").innerHTML = `
            <div class="quiz-feedback">
              <div style="display:flex;justify-content:center;">${window.WB.renderGermanWordHtml(item)}</div>
              ${window.WB.renderAnatomyHtml(item)}
              ${item.ex ? `<div style="font-size:0.85rem;color:var(--muted);margin-top:5px;">${window.WB.highlightInExample(item)}</div>` : ""}
            </div>
            <button class="next-q-btn" id="nextHbBtn">${idx + 1 < questions.length ? "→" : "🎉"}</button>
          `;
          gameModalBody.querySelector("#nextHbBtn").addEventListener("click", () => { idx++; renderQ(); });
        });
        optsEl.appendChild(btn);
      });
    }
    gameModal.classList.remove("hidden");
    renderQ();
  }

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
    gamesSheetModal.classList.add("hidden");
    const eligible = getGamePool().filter((v) => v.ex && v.ex.trim().split(/\s+/).length >= 4 && v.ex.trim().split(/\s+/).length <= 12);
    if (eligible.length < 2) { window.WB.showToast("⚠️ Keine passenden Beispielsätze!"); return; }

    const questions = shuffleArr(eligible).slice(0, Math.min(6, eligible.length));
    let idx = 0, score = 0, combo = 0;

    function renderQ() {
      if (idx >= questions.length) { showGameFinish("sentence", "🫧 Satz-Puzzle", score, questions.length, 3, 3, startSentencePuzzleGame); return; }
      const item = questions[idx];
      if (questions[idx + 1]) window.WB.preloadAudio(questions[idx + 1].aex);
      const targetChunks = splitIntoSmartChunks(item.ex);
      const targetStr = targetChunks.join(" ");
      let pool = shuffleNotSolved(targetChunks), placed = [], solved = false, hadMistake = false;

      setModalHeader("🫧 Satz-Puzzle", idx, questions.length, combo);
      gameModalBody.innerHTML = `
        <div class="quiz-prompt-box" style="padding:13px;">
          <div class="quiz-sub-zh" style="margin-bottom:9px;"><strong>${window.WB.escapeHtml(item.zh)}</strong></div>
          <button class="audio-btn primary ico-only" id="spPlayBtn"><span class="wave-bars"><i></i><i></i><i></i></span><span>💬</span></button>
        </div>
        <div class="sp-tray" id="spTray"></div>
        <div class="sp-pool" id="spPool"></div>
        <div class="sp-actions" id="spActions">
          <button class="audio-btn ico-only" id="spResetBtn">↩️</button>
          <button class="next-q-btn" id="spCheckBtn" style="margin-top:0;flex:1;">✅</button>
        </div>
        <div id="spFb"></div>
      `;

      const playBtn = gameModalBody.querySelector("#spPlayBtn");
      const trayEl = gameModalBody.querySelector("#spTray");
      const poolEl = gameModalBody.querySelector("#spPool");
      const resetBtn = gameModalBody.querySelector("#spResetBtn");
      const checkBtn = gameModalBody.querySelector("#spCheckBtn");
      const fbEl = gameModalBody.querySelector("#spFb");
      playBtn.addEventListener("click", () => window.WB.playAudioFile(item.aex, item.ex, playBtn));
      window.WB.playAudioFile(item.aex, item.ex, playBtn);

      function paintBubbles() {
        trayEl.innerHTML = "";
        if (!placed.length) trayEl.innerHTML = `<span class="sp-placeholder">…</span>`;
        else placed.forEach((b, pos) => {
          const btn = document.createElement("button"); btn.className = "sp-bubble placed"; btn.textContent = b.text;
          btn.addEventListener("click", () => { if (solved) return; window.WB.playSfx("tap"); placed.splice(pos, 1); pool.push(b); paintBubbles(); });
          trayEl.appendChild(btn);
        });
        poolEl.innerHTML = "";
        pool.forEach((b, pos) => {
          const btn = document.createElement("button"); btn.className = "sp-bubble"; btn.textContent = b.text;
          btn.addEventListener("click", () => { if (solved) return; window.WB.playSfx("tap"); pool.splice(pos, 1); placed.push(b); paintBubbles(); });
          poolEl.appendChild(btn);
        });
        checkBtn.disabled = placed.length !== targetChunks.length || solved;
      }

      resetBtn.addEventListener("click", () => { if (solved) return; window.WB.playSfx("tap"); pool = shuffleNotSolved(targetChunks); placed = []; paintBubbles(); });
      checkBtn.addEventListener("click", () => {
        if (solved) return;
        if (placed.map((x) => x.text).join(" ") === targetStr) {
          solved = true; score++; combo = hadMistake ? 1 : combo + 1;
          window.WB.playSfx("correct"); window.WB.haptic(16); window.WB.recordDailyPractice();
          gameModalBody.querySelector("#spActions").classList.add("hidden");
          fbEl.innerHTML = `
            <div class="quiz-feedback">
              <div style="font-size:0.95rem;margin-bottom:7px;">${window.WB.highlightInExample(item)}</div>
              <div style="display:flex;justify-content:center;">${window.WB.renderGermanWordHtml(item)}</div>
              ${window.WB.renderAnatomyHtml(item)}
            </div>
            <button class="next-q-btn" id="nextSpBtn">${idx + 1 < questions.length ? "→" : "🎉"}</button>
          `;
          fbEl.querySelector("#nextSpBtn").addEventListener("click", () => { idx++; renderQ(); });
        } else {
          hadMistake = true; combo = 0; window.WB.playSfx("wrong");
          trayEl.classList.remove("wiggle"); void trayEl.offsetWidth; trayEl.classList.add("wiggle");
          fbEl.innerHTML = `<div class="quiz-feedback" style="color:var(--die);font-weight:700;font-size:0.84rem;">💡 Start: <strong>„${window.WB.escapeHtml(targetChunks[0])}…“</strong></div>`;
        }
      });
      paintBubbles();
    }
    gameModal.classList.remove("hidden");
    renderQ();
  }

  document.getElementById("launchClozeBtn").addEventListener("click", startClozeGame);
  document.getElementById("launchGenderBtn").addEventListener("click", startGenderGame);
  document.getElementById("launchListenBtn").addEventListener("click", startListenGame);
  document.getElementById("launchSentenceBtn").addEventListener("click", startSentencePuzzleGame);

  window.initGardenModule = function () {
    syncCanvasResolution();
    syncDailyGardenLifecycle();
  };

  requestAnimationFrame(gardenLoop);
})();