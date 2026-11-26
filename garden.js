/* =========================================================
   HIGH-RES PIXEL WÖRTER-GARTEN, 10 ANIMATED CATS,
   2-DAY FLOWERS, TAMAGOTCHI LOOP, CHEAT DOOR & 4 MINI-GAMES
   ========================================================= */
(function () {
  const gardenCanvas = document.getElementById("gardenCanvas");
  const gCtx = gardenCanvas.getContext("2d");
  gCtx.imageSmoothingEnabled = false;

  // Garden HUD & Panels
  const heartCountPill = document.getElementById("heartCountPill");
  const foodCountPill = document.getElementById("foodCountPill");
  const seedCountPill = document.getElementById("seedCountPill");
  const waterCountPill = document.getElementById("waterCountPill");
  const gardenAlertBanner = document.getElementById("gardenAlertBanner");
  const openCatRosterBtn = document.getElementById("openCatRosterBtn");
  const activeCatsCountEl = document.getElementById("activeCatsCount");
  const cleanAllMessBtn = document.getElementById("cleanAllMessBtn");
  const messCountNumEl = document.getElementById("messCountNum");
  const gardenPanel = document.getElementById("gardenPanel");
  const catRosterPanel = document.getElementById("catRosterPanel");

  // Mini-Game Modal
  const gameModal = document.getElementById("gameModal");
  const gameModalTitle = document.getElementById("gameModalTitle");
  const gameModalProg = document.getElementById("gameModalProg");
  const gameModalCombo = document.getElementById("gameModalCombo");
  const gameModalBar = document.getElementById("gameModalBar");
  const gameModalBody = document.getElementById("gameModalBody");
  const closeGameModalBtn = document.getElementById("closeGameModalBtn");

  // Logical High-Res Pixel Canvas (320x210 drawn cleanly at 2x = 640x420!)
  const LW = 320;
  const LH = 210;
  const MEADOW_Y = 66;
  const COLS = 8;
  const ROWS = 4;
  const CELL_W = 40; // 8 * 40 = 320
  const CELL_H = 36; // 4 * 36 = 144 -> 66 + 144 = 210
  const FLOWER_TTL_MS = 48 * 3600 * 1000; // Flowers auto-expire in 2 days!
  const CAT_UNLOCK_COST = 30;
  const MAX_FIELD_CATS = 5;

  let selectedPlotKey = null;
  let selectedCatId = null;
  let gameLevelFilter = "ALL";
  let gTime = 0;

  // Live Runtime Entities (wandering cats, clouds, birds, butterflies, petals, particles)
  const catActors = {}; // { catId: { x, y, vx, vy, facing, mode, timer, hopY, blinkT, bubble, bubbleT } }

  const clouds = [
    { x: 25, y: 12, w: 34, speed: 3.6 },
    { x: 145, y: 8, w: 42, speed: 2.8 },
    { x: 245, y: 18, w: 28, speed: 4.3 },
  ];

  const skyBirds = [
    { x: 40, y: 22, speed: 16, phase: 0, color: "#3b4c63" },
    { x: 190, y: 31, speed: 12, phase: 2.4, color: "#4e637d" },
    { x: 285, y: 16, speed: 19, phase: 4.1, color: "#2d3b4e" },
  ];

  const stars = Array.from({ length: 24 }, (_, i) => ({
    x: (i * 37 + 13) % (LW - 12) + 6,
    y: (i * 19 + 5) % 44 + 4,
    phase: i * 0.9,
  }));

  const butterflies = [
    { x: 75, y: 112, phase: 0.4, color: "#ffe066" },
    { x: 235, y: 158, phase: 2.8, color: "#ff9ebb" },
    { x: 155, y: 185, phase: 4.7, color: "#9ee5ff" },
  ];

  const sakuraPetals = Array.from({ length: 14 }, (_, i) => ({
    x: (i * 29) % LW,
    y: (i * 23) % LH,
    sx: 10 + (i % 4) * 3.5,
    sy: 12 + (i % 3) * 4,
    phase: i * 1.1,
  }));

  const gardenParticles = [];

  /* =========================================================
     1. CATALOGS: 10 UNIQUE CATS & EXPANDED PLANTS/DECO
     ========================================================= */
  const CAT_CATALOG = [
    {
      id: "mimi", name: "Mimi", breed: "Glückskatze (Calico)", pattern: "calico",
      base: "#fbf8f2", shade: "#e6ded1", patch1: "#e67e22", patch2: "#3b2c26",
      eye: "#3aa655", nose: "#ff8da1", quote: "Miau! Lernen wir heute ein neues B1-Wort?",
    },
    {
      id: "nacht", name: "Nacht", breed: "Schwarze Katze", pattern: "solid",
      base: "#292a32", shade: "#191a20", highlight: "#454857",
      eye: "#ffca3a", nose: "#574a52", quote: "Schnurr… im Nachtmodus leuchte ich besonders schön!",
    },
    {
      id: "schnee", name: "Schnee", breed: "Weiße Katze", pattern: "solid",
      base: "#ffffff", shade: "#dfe7f0", highlight: "#ffffff",
      eye: "#48a9f8", nose: "#ffa6b8", quote: "Miau! Ein bisschen Futter und ich schnurre den ganzen Tag!",
    },
    {
      id: "kuerbis", name: "Kürbis", breed: "Rote Tigerkatze", pattern: "tabby",
      base: "#f08c3a", shade: "#d16d22", stripe: "#a64a12", belly: "#ffe4c4",
      eye: "#48a842", nose: "#e87a7a", quote: "Fisch?! Hast du gerade Fisch gesagt?! 🐟",
    },
    {
      id: "nebel", name: "Nebel", breed: "Russisch Blau", pattern: "solid",
      base: "#8a99ad", shade: "#6b798c", highlight: "#aebcd0",
      eye: "#4ce08a", nose: "#596370", quote: "Ganz ruhig… Übung macht den Meister!",
    },
    {
      id: "keks", name: "Keks", breed: "Siamkatze", pattern: "siamese",
      base: "#f5e8d3", shade: "#dfd0b6", point: "#4e3629",
      eye: "#3b9eff", nose: "#3d281d", quote: "Miau! Ich liebe elegante deutsche Sätze!",
    },
    {
      id: "soeckchen", name: "Söckchen", breed: "Tuxedo-Katze", pattern: "tuxedo",
      base: "#262830", shade: "#16181e", white: "#ffffff",
      eye: "#88d95b", nose: "#ff9eb2", quote: "Immer schick mit weißen Söckchen im Garten!",
    },
    {
      id: "punkt", name: "Punkt", breed: "Kuhkatze", pattern: "cow",
      base: "#ffffff", shade: "#e3e6ec", spot: "#2b2d36",
      eye: "#f0a830", nose: "#ff9cb0", quote: "Fang den Schmetterling — oder das nächste Wort!",
    },
    {
      id: "zimt", name: "Zimt", breed: "Braune Tabby", pattern: "tabby",
      base: "#a6754e", shade: "#825735", stripe: "#4d3019", belly: "#e3cbb3",
      eye: "#e6b84c", nose: "#9e5c5c", quote: "Es riecht nach Zimt, Kaffee und guten Vokabeln!",
    },
    {
      id: "mochi", name: "Mochi", breed: "Pastell-Calico", pattern: "calico",
      base: "#fffaf5", shade: "#ebe2d8", patch1: "#f5b095", patch2: "#9fa3b8",
      eye: "#5bc0be", nose: "#ff9eb5", quote: "Miau~ Du schaffst deinen B1-Kurs locker!",
    },
  ];

  // Flowers auto-expire in 2 days (isFlower: true). Trees & Deco stay forever!
  const GARDEN_CATALOG = [
    { type: "daisy", name: "Gänseblümchen", ico: "🌼", cost: 1, levelPref: "A1", isPlant: true, isFlower: true },
    { type: "tulip", name: "Tulpe", ico: "🌷", cost: 1, levelPref: "A2", isPlant: true, isFlower: true },
    { type: "sunflower", name: "Sonnenblume", ico: "🌻", cost: 1, levelPref: "B1", isPlant: true, isFlower: true },
    { type: "lavender", name: "Lavendel", ico: "🪻", cost: 2, levelPref: "A2", isPlant: true, isFlower: true },
    { type: "rose", name: "Rose", ico: "🌹", cost: 2, levelPref: "STAR", isPlant: true, isFlower: true },
    { type: "cherry", name: "Kirschbaum 🌸", ico: "🌸", cost: 3, levelPref: "STAR", isPlant: true, isFlower: false },
    { type: "mushroom", name: "Glückspilze", ico: "🍄", cost: 1, isPlant: false, isFlower: false },
    { type: "lantern", name: "Laterne ✨", ico: "🏮", cost: 2, isPlant: false, isFlower: false },
    { type: "bench", name: "Holzbank", ico: "🪑", cost: 2, isPlant: false, isFlower: false },
    { type: "birdbath", name: "Vogeltränke", ico: "⛲", cost: 3, isPlant: false, isFlower: false },
  ];

  function getGarden() { return window.WB.state.progress.garden; }

  /* =========================================================
     2. DAILY LIFECYCLE: 2-DAY FLOWER EXPIRY & CAT HUNGER/POOPS
     ========================================================= */
  function ensureCatState(catId) {
    const g = getGarden();
    const today = window.WB.todayKey();
    if (!g.catStates[catId]) {
      g.catStates[catId] = {
        lastFedDate: today,
        feedsToday: 0,
        feedsDate: today,
        leftGarden: false,
        lastMessDate: "",
      };
    }
    const cs = g.catStates[catId];
    if (cs.feedsDate !== today) {
      cs.feedsToday = 0;
      cs.feedsDate = today;
    }
    return cs;
  }

  function spawnMessNear(x, y, kind) {
    const g = getGarden();
    if (g.messes.length >= 12) return;
    g.messes.push({
      id: `m_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      x: Math.max(24, Math.min(LW - 24, Math.round(x))),
      y: Math.max(MEADOW_Y + 18, Math.min(LH - 14, Math.round(y))),
      kind: kind || (Math.random() < 0.58 ? "poop" : "pee"),
    });
  }

  function syncDailyGardenLifecycle() {
    const g = getGarden();
    const now = window.WB.nowMs();
    const today = window.WB.todayKey();
    let changed = false;

    // 1. Migrate any legacy plots (from old 8x5 garden or old static "cat" deco)
    const keys = Object.keys(g.plots || {});
    for (const k of keys) {
      const [c, r] = k.split(",").map(Number);
      const plot = g.plots[k];
      if (!plot) continue;

      if (plot.type === "cat") {
        delete g.plots[k];
        g.seeds += 4;
        changed = true;
        continue;
      }

      if (r >= ROWS) {
        delete g.plots[k];
        // Move cleanly to first open tile in rows 0..3
        let moved = false;
        for (let nr = 0; nr < ROWS && !moved; nr++) {
          for (let nc = 0; nc < COLS && !moved; nc++) {
            const nk = `${nc},${nr}`;
            if (!g.plots[nk]) {
              g.plots[nk] = plot;
              moved = true;
            }
          }
        }
        changed = true;
      }
    }

    // 2. Check 2-day auto-expiry on FLOWERS only (not cats, trees, or deco!)
    let expiredCount = 0;
    for (const [k, plot] of Object.entries(g.plots)) {
      const cat = GARDEN_CATALOG.find((x) => x.type === plot.type);
      if (!cat || !cat.isFlower) continue;
      if (!plot.plantedAt) {
        plot.plantedAt = now;
        changed = true;
        continue;
      }
      if (now - plot.plantedAt >= FLOWER_TTL_MS) {
        delete g.plots[k];
        expiredCount++;
        changed = true;
      }
    }
    if (expiredCount > 0) {
      window.WB.showToast(`🥀 ${expiredCount} Blume(n) sind nach 2 Tagen verblüht — pflanz neue Wörter!`);
    }

    // 3. Check Cat Hunger, Cranky Poop/Pee, and >3 Days Departure!
    const leavingNames = [];
    for (const catId of [...g.activeCats]) {
      const cs = ensureCatState(catId);
      const unfedDays = Math.max(0, window.WB.diffDays(today, cs.lastFedDate));

      if (unfedDays > 3) {
        // > 3 days without food: cat dramatically packs up & leaves field!
        cs.leftGarden = true;
        g.activeCats = g.activeCats.filter((id) => id !== catId);
        delete catActors[catId];
        const info = CAT_CATALOG.find((c) => c.id === catId);
        if (info) leavingNames.push(info.name);
        spawnMessNear(60 + Math.random() * 200, MEADOW_Y + 30 + Math.random() * 90, "poop");
        changed = true;
      } else if (unfedDays >= 1 && cs.lastMessDate !== today) {
        // Hungry/Cranky cats make messes! More when cranky (day 2–3)!
        const messAmt = unfedDays >= 2 ? 2 : 1;
        for (let m = 0; m < messAmt; m++) {
          const act = catActors[catId];
          const mx = act ? act.x + (Math.random() - 0.5) * 32 : 40 + Math.random() * 240;
          const my = act ? act.y + 8 + (Math.random() - 0.5) * 16 : MEADOW_Y + 26 + Math.random() * 100;
          spawnMessNear(mx, my, m === 0 ? "poop" : "pee");
        }
        cs.lastMessDate = today;
        changed = true;
      }
    }

    if (leavingNames.length > 0) {
      window.WB.showToast(`😿 ${leavingNames.join(", ")} ist hungrig ausgezogen! Hol sie im Katzen-Haus zurück!`);
    }

    // Spawn runtime actors for active cats
    for (const catId of g.activeCats) {
      if (!catActors[catId]) {
        catActors[catId] = {
          x: 44 + Math.random() * (LW - 88),
          y: MEADOW_Y + 24 + Math.random() * (LH - MEADOW_Y - 40),
          vx: 0,
          vy: 0,
          facing: Math.random() < 0.5 ? 1 : -1,
          mode: "sit",
          timer: 1 + Math.random() * 2.5,
          hopY: 0,
          hopV: 0,
          blinkT: 2 + Math.random() * 4,
          bubble: "",
          bubbleT: 0,
        };
      }
    }
    for (const id of Object.keys(catActors)) {
      if (!g.activeCats.includes(id)) delete catActors[id];
    }

    if (changed) window.WB.saveProgress();
    refreshGardenHud();
  }

  function getCatMood(catId) {
    const cs = ensureCatState(catId);
    const unfedDays = Math.max(0, window.WB.diffDays(window.WB.todayKey(), cs.lastFedDate));
    if (cs.leftGarden) return { key: "left", label: "😿 Ausgezogen", unfedDays };
    if (cs.feedsToday >= 3) return { key: "ecstatic", label: "✨ Superglücklich (3/3)", unfedDays: 0 };
    if (cs.feedsToday >= 1) return { key: "happy", label: `😻 Satt & froh (${cs.feedsToday}/3)`, unfedDays: 0 };
    if (unfedDays >= 2) return { key: "cranky", label: `😾 Grantig! (${unfedDays} T. Hunger)`, unfedDays };
    return { key: "hungry", label: "🐟 Hat heute Hunger", unfedDays };
  }

  function refreshGardenHud() {
    const g = getGarden();
    heartCountPill.textContent = `❤️ ${g.hearts}`;
    foodCountPill.textContent = `🐟 ${g.food}`;
    seedCountPill.textContent = `🌱 ${g.seeds}`;
    waterCountPill.textContent = `💧 ${g.water}`;
    activeCatsCountEl.textContent = String(g.activeCats.length);

    // Mess clean button
    const messCount = (g.messes || []).length;
    messCountNumEl.textContent = String(messCount);
    cleanAllMessBtn.classList.toggle("hidden", messCount === 0);

    // Daily cute warning banner
    const crankyNames = [];
    const hungryNames = [];
    const leftNames = [];

    for (const id of g.unlockedCats) {
      const info = CAT_CATALOG.find((c) => c.id === id);
      if (!info) continue;
      const cs = ensureCatState(id);
      if (cs.leftGarden) {
        leftNames.push(info.name);
      } else if (g.activeCats.includes(id)) {
        const m = getCatMood(id);
        if (m.key === "cranky") crankyNames.push(info.name);
        else if (m.key === "hungry") hungryNames.push(info.name);
      }
    }

    if (leftNames.length > 0) {
      gardenAlertBanner.className = "garden-alert danger";
      gardenAlertBanner.textContent = `😿 ${leftNames.join(", ")} war zu lange hungrig und schmollt beim Nachbarn! Lock sie im Katzen-Haus mit 1 🐟 zurück!`;
    } else if (crankyNames.length > 0) {
      gardenAlertBanner.className = "garden-alert danger";
      gardenAlertBanner.textContent = `😾 Warnung von ${crankyNames.join(", ")}: „Ich bin grantig und mache Häufchen! Wenn du mich nicht bald fütterst, ziehe ich aus!“`;
    } else if (hungryNames.length > 0) {
      gardenAlertBanner.className = "garden-alert";
      gardenAlertBanner.textContent = `🐾 Miau! ${hungryNames.join(", ")} wartet heute noch auf mindestens 1 🐟 Futter!`;
    } else {
      gardenAlertBanner.className = "garden-alert hidden";
    }

    // Update daily reward tags on the 4 mini-game cards
    const badgeMap = [
      ["cloze", "badgeCloze"],
      ["gender", "badgeGender"],
      ["listen", "badgeListen"],
      ["sentence", "badgeSentence"],
    ];
    for (const [key, elId] of badgeMap) {
      const el = document.getElementById(elId);
      if (!el) continue;
      const claimed = window.WB.hasClaimedDailyGame(key);
      el.textContent = claimed ? "✅ Heute geholt" : "🎁 +1 ❤️ +1 🐟";
      el.classList.toggle("claimed", claimed);
    }

    // Cheat Day Status
    const dayStatusEl = document.getElementById("cheatDayStatus");
    if (dayStatusEl) {
      dayStatusEl.textContent = g.dayOffset > 0 ? `Simuliert: +${g.dayOffset} Tag(e)` : "Tag: Heute";
    }
  }
  window.refreshGardenHud = refreshGardenHud;

  /* =========================================================
     3. HIGH-RES PROCEDURAL PIXEL ART RENDERER (CATS, FLOWERS, WORLD)
     ========================================================= */
  function R(ctx, x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(Math.floor(x), Math.floor(y), Math.floor(w), Math.floor(h));
  }

  // High-Res 24x22 Pixel Cat Painter (used on Garden Canvas AND Roster Previews!)
  function drawPixelCat(ctx, cx, cy, catInfo, opts = {}) {
    const {
      facing = 1,
      mode = "sit",
      frame = 0,
      mood = "happy",
      hopY = 0,
      blinking = false,
      time = 0,
      scale = 1,
    } = opts;

    ctx.save();
    ctx.translate(Math.round(cx), Math.round(cy - hopY));
    ctx.scale(scale * facing, scale);

    const base = catInfo.base;
    const shade = catInfo.shade || base;
    const outline = "#241b18";

    // Soft Shadow
    ctx.fillStyle = "rgba(24, 34, 20, 0.24)";
    ctx.fillRect(-9, 6 + hopY * 0.4, 18, 4);

    // SLEEPING CURLED LOAF POSE
    if (mode === "sleep") {
      R(ctx, -9, -1, 18, 8, outline);
      R(ctx, -8, 0, 16, 6, base);
      R(ctx, -7, 4, 14, 2, shade);
      // Curled head
      R(ctx, -9, -4, 9, 7, outline);
      R(ctx, -8, -3, 7, 5, base);
      // Ears
      R(ctx, -8, -6, 3, 3, outline);
      R(ctx, -7, -5, 1, 2, catInfo.point || catInfo.patch1 || base);
      R(ctx, -3, -6, 3, 3, outline);
      R(ctx, -2, -5, 1, 2, catInfo.point || catInfo.patch2 || base);
      // Coat accents on back
      if (catInfo.pattern === "calico") {
        R(ctx, 0, 0, 5, 3, catInfo.patch1);
        R(ctx, 4, 2, 4, 3, catInfo.patch2);
      } else if (catInfo.pattern === "tabby") {
        R(ctx, 0, 0, 2, 4, catInfo.stripe);
        R(ctx, 4, 0, 2, 4, catInfo.stripe);
      } else if (catInfo.pattern === "cow") {
        R(ctx, 1, 0, 5, 4, catInfo.spot);
      } else if (catInfo.pattern === "siamese") {
        R(ctx, -8, -2, 4, 3, catInfo.point);
        R(ctx, 6, 1, 3, 3, catInfo.point);
      }
      // Closed sleepy eyes
      R(ctx, -7, -1, 2, 1, outline);
      R(ctx, -4, -1, 2, 1, outline);
      // Curled tail tip
      R(ctx, 5, 4, 4, 2, catInfo.point || catInfo.patch2 || shade);
      ctx.restore();
      return;
    }

    // Animated Tail (Swishes gently — puffed & fast when cranky!)
    const wag = Math.round(Math.sin(time * (mood === "cranky" ? 12 : 4.5)) * 2);
    const tailCol = catInfo.point || catInfo.patch2 || catInfo.stripe || base;
    R(ctx, -11, -3 + wag, 4, 3, outline);
    R(ctx, -10, -2 + wag, 3, 2, tailCol);
    R(ctx, -9, 0, 3, 4, outline);
    R(ctx, -8, 0, 2, 3, tailCol);

    // Body (Walking vs Sitting vs Playful)
    const walkBob = mode === "walk" ? (frame % 2 === 0 ? 0 : -1) : 0;
    R(ctx, -7, -1 + walkBob, 14, 8, outline);
    R(ctx, -6, 0 + walkBob, 12, 6, base);
    R(ctx, -6, 4 + walkBob, 12, 2, shade);

    // Coat Pattern on Body
    if (catInfo.pattern === "calico") {
      R(ctx, -5, 0 + walkBob, 5, 4, catInfo.patch1);
      R(ctx, 1, 1 + walkBob, 4, 3, catInfo.patch2);
    } else if (catInfo.pattern === "tabby") {
      R(ctx, -4, 0 + walkBob, 2, 4, catInfo.stripe);
      R(ctx, 0, 0 + walkBob, 2, 4, catInfo.stripe);
      R(ctx, 3, 1 + walkBob, 2, 3, catInfo.stripe);
      R(ctx, -2, 4 + walkBob, 6, 2, catInfo.belly);
    } else if (catInfo.pattern === "tuxedo") {
      R(ctx, 1, 2 + walkBob, 4, 4, catInfo.white);
    } else if (catInfo.pattern === "cow") {
      R(ctx, -5, 0 + walkBob, 4, 4, catInfo.spot);
      R(ctx, 1, 2 + walkBob, 3, 3, catInfo.spot);
    } else if (catInfo.pattern === "solid" && catInfo.highlight) {
      R(ctx, -4, 1 + walkBob, 5, 1, catInfo.highlight);
    }

    // Legs / Paws (4-frame walk cycle!)
    const stepL = mode === "walk" ? (frame % 2 === 0 ? 1 : -1) : 0;
    const pawCol = catInfo.white || catInfo.point || base;
    R(ctx, -6 + stepL, 6, 3, 3, outline);
    R(ctx, -5 + stepL, 6, 2, 2, pawCol);
    R(ctx, 3 - stepL, 6, 3, 3, outline);
    R(ctx, 4 - stepL, 6, 2, 2, pawCol);

    // Head (Slightly larger cute chibi proportions!)
    const hy = -9 + walkBob;
    R(ctx, -2, hy, 11, 9, outline);
    R(ctx, -1, hy + 1, 9, 7, base);
    R(ctx, -1, hy + 6, 9, 2, shade);

    // Ears
    R(ctx, -2, hy - 3, 4, 4, outline);
    R(ctx, -1, hy - 2, 2, 3, catInfo.point || catInfo.patch1 || base);
    R(ctx, 0, hy - 1, 1, 2, "#ffb3c6");

    R(ctx, 5, hy - 3, 4, 4, outline);
    R(ctx, 6, hy - 2, 2, 3, catInfo.point || catInfo.patch2 || catInfo.spot || base);
    R(ctx, 6, hy - 1, 1, 2, "#ffb3c6");

    // Head Coat Details
    if (catInfo.pattern === "calico") {
      R(ctx, -1, hy + 1, 4, 3, catInfo.patch1);
      R(ctx, 5, hy + 1, 3, 3, catInfo.patch2);
    } else if (catInfo.pattern === "tabby") {
      R(ctx, 2, hy + 1, 1, 2, catInfo.stripe);
      R(ctx, 4, hy + 1, 1, 2, catInfo.stripe);
    } else if (catInfo.pattern === "siamese") {
      R(ctx, 1, hy + 3, 6, 4, catInfo.point);
    } else if (catInfo.pattern === "tuxedo") {
      R(ctx, 1, hy + 5, 6, 3, catInfo.white);
    } else if (catInfo.pattern === "cow") {
      R(ctx, 5, hy + 1, 3, 3, catInfo.spot);
    }

    // Eyes & Expressions
    if (blinking || mode === "play") {
      // Cute happy ^ ^ or blinking eyes
      R(ctx, 1, hy + 4, 2, 1, outline);
      R(ctx, 5, hy + 4, 2, 1, outline);
    } else {
      R(ctx, 1, hy + 3, 2, 2, catInfo.eye);
      R(ctx, 5, hy + 3, 2, 2, catInfo.eye);
      R(ctx, 2, hy + 3, 1, 1, "#ffffff"); // eye sparkle!
      R(ctx, 6, hy + 3, 1, 1, "#ffffff");
    }

    // Cranky furrowed eyebrows!
    if (mood === "cranky") {
      R(ctx, 1, hy + 2, 2, 1, outline);
      R(ctx, 5, hy + 2, 2, 1, outline);
      R(ctx, 3, hy + 3, 2, 1, outline);
    }

    // Nose & Whiskers
    R(ctx, 3, hy + 5, 2, 1, catInfo.nose);
    ctx.fillStyle = "rgba(36, 27, 24, 0.45)";
    ctx.fillRect(8, hy + 5, 2, 1);
    ctx.fillRect(-2, hy + 5, 2, 1);

    ctx.restore();

    // Unflipped Floating Mood / Sparkle Indicators above cat
    if (mode === "sleep") {
      const zBob = Math.sin(time * 2.5) * 2;
      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 7px sans-serif";
      ctx.fillText("zZ", Math.round(cx + 6), Math.round(cy - 10 + zBob));
    } else if (mood === "cranky") {
      const pulse = Math.sin(time * 8) > 0 ? 1 : 0;
      R(ctx, cx + 6, cy - 17 - pulse, 5, 5, "#ff4d5a");
      R(ctx, cx + 7, cy - 16 - pulse, 3, 1, "#ffffff");
      R(ctx, cx + 8, cy - 17 - pulse, 1, 3, "#ffffff");
    } else if (mood === "ecstatic") {
      const sp = Math.sin(time * 5 + cx) * 2;
      R(ctx, cx - 10, cy - 14 + sp, 2, 2, "#ffe066");
      R(ctx, cx + 9, cy - 16 - sp, 2, 2, "#fff5b8");
    } else if (mood === "hungry" && Math.sin(time * 1.4 + cx) > 0.35) {
      // Subtle hungry fish thought bubble
      R(ctx, cx - 6, cy - 23, 12, 8, "#ffffff");
      ctx.strokeStyle = "#6b5540";
      ctx.lineWidth = 1;
      ctx.strokeRect(Math.floor(cx - 6) + 0.5, Math.floor(cy - 23) + 0.5, 11, 7);
      R(ctx, cx - 3, cy - 20, 5, 2, "#3b93e0");
      R(ctx, cx + 2, cy - 21, 2, 4, "#3b93e0");
    }
  }

  // High-Res Detailed Flowers, Trees & Garden Furniture
  function drawGardenPlot(ctx, col, row, plot, isNight) {
    const cx = col * CELL_W + CELL_W / 2;
    const by = MEADOW_Y + row * CELL_H + CELL_H - 6;
    const sway = plot.isPlant ? Math.round(Math.sin(gTime * 2.3 + col * 1.2 + row) * 1.2) : 0;

    // Ground shadow
    ctx.fillStyle = "rgba(25, 45, 20, 0.22)";
    ctx.fillRect(cx - 10, by - 2, 20, 4);

    // Young Sprout before first watering!
    if (plot.isPlant && plot.stage < 2) {
      R(ctx, cx - 7, by - 3, 14, 4, "#7a4d28");
      R(ctx, cx - 5, by - 5, 10, 3, "#966338");
      R(ctx, cx - 1, by - 11, 2, 7, "#3c8c30");
      R(ctx, cx - 6 + sway, by - 13, 5, 3, "#78d656");
      R(ctx, cx + 1 + sway, by - 14, 5, 3, "#94eb6e");
      return;
    }

    switch (plot.type) {
      case "daisy": {
        const stems = [[-7, -14], [0, -18], [7, -13]];
        for (const [dx, dy] of stems) {
          R(ctx, cx + dx, by + dy + 4, 2, -dy - 4, "#3c8c30");
          R(ctx, cx + dx - 3 + sway, by + dy, 8, 2, "#ffffff");
          R(ctx, cx + dx - 1 + sway, by + dy - 2, 4, 6, "#ffffff");
          R(ctx, cx + dx + sway, by + dy, 2, 2, "#ffd53d");
        }
        break;
      }
      case "tulip": {
        const stems = [[-6, -15, "#e84a5f", "#ff7588"], [1, -19, "#ff6b6b", "#ff9e9e"], [7, -14, "#f0932b", "#ffbe76"]];
        for (const [dx, dy, c1, c2] of stems) {
          R(ctx, cx + dx, by + dy + 5, 2, -dy - 5, "#36822b");
          R(ctx, cx + dx - 3, by - 7, 3, 5, "#5ab848");
          R(ctx, cx + dx - 2 + sway, by + dy, 6, 6, c1);
          R(ctx, cx + dx - 2 + sway, by + dy - 2, 2, 2, c2);
          R(ctx, cx + dx + 2 + sway, by + dy - 2, 2, 2, c2);
          R(ctx, cx + dx + sway, by + dy + 1, 2, 3, c2);
        }
        break;
      }
      case "sunflower": {
        R(ctx, cx - 1, by - 20, 3, 20, "#357d29");
        R(ctx, cx - 7, by - 10, 6, 3, "#58b847");
        R(ctx, cx + 2, by - 13, 6, 3, "#6bd156");
        // Petals & dark seed center
        R(ctx, cx - 7 + sway, by - 26, 15, 11, "#f5b82e");
        R(ctx, cx - 5 + sway, by - 28, 11, 15, "#ffe047");
        R(ctx, cx - 3 + sway, by - 24, 7, 7, "#5c3618");
        R(ctx, cx - 2 + sway, by - 23, 2, 2, "#7d4d25");
        break;
      }
      case "lavender": {
        const stalks = [[-6, -18], [-1, -22], [5, -17]];
        for (const [dx, dy] of stalks) {
          R(ctx, cx + dx, by + dy + 8, 2, -dy - 8, "#4c8a47");
          R(ctx, cx + dx - 1 + sway, by + dy, 4, 9, "#8e62d4");
          R(ctx, cx + dx + sway, by + dy - 2, 2, 6, "#b992f5");
          R(ctx, cx + dx - 1 + sway, by + dy + 4, 2, 2, "#6c42b0");
        }
        break;
      }
      case "rose": {
        R(ctx, cx - 9, by - 13, 18, 11, "#2f6e27");
        R(ctx, cx - 7, by - 16, 14, 11, "#449639");
        const buds = [[-5, -15], [2, -17], [5, -11], [-2, -10]];
        for (const [dx, dy] of buds) {
          R(ctx, cx + dx + sway, by + dy, 5, 4, "#c92a42");
          R(ctx, cx + dx + 1 + sway, by + dy + 1, 2, 2, "#ff6b81");
        }
        break;
      }
      case "cherry": {
        // Lush High-Res Sakura Tree!
        R(ctx, cx - 3, by - 14, 6, 14, "#6e4226");
        R(ctx, cx - 2, by - 14, 2, 14, "#8f5936");
        R(ctx, cx - 6, by - 2, 12, 3, "#54311b");
        // Layered blossom canopy
        R(ctx, cx - 14 + sway, by - 27, 28, 15, "#e87ea1");
        R(ctx, cx - 12 + sway, by - 32, 24, 16, "#ffa8c5");
        R(ctx, cx - 8 + sway, by - 34, 16, 10, "#ffd4e4");
        R(ctx, cx - 10 + sway, by - 22, 6, 4, "#ffd4e4");
        R(ctx, cx + 4 + sway, by - 25, 6, 4, "#ffffff");
        break;
      }
      case "mushroom": {
        // Pair of fairytale red mushrooms
        R(ctx, cx - 6, by - 8, 4, 8, "#f5ead6");
        R(ctx, cx - 10, by - 14, 12, 7, "#d93b48");
        R(ctx, cx - 8, by - 16, 8, 3, "#eb525f");
        R(ctx, cx - 7, by - 13, 2, 2, "#ffffff");
        R(ctx, cx - 2, by - 11, 2, 2, "#ffffff");
        R(ctx, cx + 3, by - 6, 3, 6, "#f5ead6");
        R(ctx, cx + 1, by - 10, 8, 5, "#d93b48");
        R(ctx, cx + 4, by - 9, 2, 2, "#ffffff");
        break;
      }
      case "lantern": {
        if (isNight) {
          const pulse = 28 + Math.sin(gTime * 4 + col) * 3;
          const grad = ctx.createRadialGradient(cx, by - 16, 3, cx, by - 16, pulse);
          grad.addColorStop(0, "rgba(255, 224, 102, 0.65)");
          grad.addColorStop(0.55, "rgba(255, 190, 70, 0.2)");
          grad.addColorStop(1, "rgba(255, 190, 70, 0)");
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(cx, by - 16, pulse, 0, Math.PI * 2);
          ctx.fill();
        }
        R(ctx, cx - 5, by - 3, 10, 3, "#6b7078");
        R(ctx, cx - 2, by - 13, 4, 10, "#8c929c");
        R(ctx, cx - 6, by - 21, 12, 9, "#4d311d");
        R(ctx, cx - 4, by - 19, 8, 6, isNight ? "#fff5b8" : "#ffe694");
        R(ctx, cx - 8, by - 24, 16, 3, "#5e3c24");
        R(ctx, cx - 4, by - 26, 8, 2, "#422918");
        break;
      }
      case "bench": {
        R(ctx, cx - 14, by - 14, 28, 5, "#b3733e");
        R(ctx, cx - 14, by - 13, 28, 1, "#d49359");
        R(ctx, cx - 14, by - 8, 28, 4, "#9c6030");
        R(ctx, cx - 13, by - 15, 3, 15, "#59351a");
        R(ctx, cx + 10, by - 15, 3, 15, "#59351a");
        break;
      }
      case "birdbath": {
        // Stone Birdbath with animated sparkling water + occasional tiny visiting bluebird!
        R(ctx, cx - 7, by - 3, 14, 3, "#8b929c");
        R(ctx, cx - 3, by - 12, 6, 9, "#a3aab5");
        R(ctx, cx - 10, by - 17, 20, 6, "#bcc3cf");
        R(ctx, cx - 8, by - 16, 16, 3, "#66c2f5");
        if (Math.floor(gTime * 3 + col) % 2 === 0) R(ctx, cx - 4, by - 15, 4, 1, "#ffffff");
        // Cute little pixel bluebird occasionally perching on the rim!
        if (Math.sin(gTime * 0.7 + col * 2) > 0.1) {
          const hop = Math.sin(gTime * 6) > 0.6 ? -1 : 0;
          R(ctx, cx + 4, by - 21 + hop, 5, 4, "#4aa3e8");
          R(ctx, cx + 3, by - 20 + hop, 2, 1, "#f5b82e"); // beak
          R(ctx, cx + 5, by - 20 + hop, 1, 1, "#1e1e1e");
        }
        break;
      }
    }
  }

  function drawMess(ctx, mess) {
    const x = mess.x;
    const y = mess.y;
    if (mess.kind === "poop") {
      // Cute comical pixel poop swirl + tiny stink squiggle!
      R(ctx, x - 5, y, 10, 3, "#5c381c");
      R(ctx, x - 4, y - 3, 8, 3, "#784924");
      R(ctx, x - 2, y - 5, 4, 2, "#8f5a30");
      R(ctx, x - 1, y - 7, 2, 2, "#784924");
      const w = Math.sin(gTime * 6 + x) > 0 ? 1 : 0;
      ctx.fillStyle = "rgba(130, 180, 70, 0.75)";
      ctx.fillRect(x - 3 + w, y - 10, 1, 2);
      ctx.fillRect(x + 2 - w, y - 11, 1, 2);
    } else {
      // Tiny golden pee puddle with pixel sparkle
      R(ctx, x - 6, y, 12, 4, "#f5d758");
      R(ctx, x - 4, y - 1, 8, 5, "#ffe46b");
      R(ctx, x - 2, y + 1, 3, 1, "#fff8c4");
    }
  }

  /* =========================================================
     4. SCENIC BACKGROUND + MAIN HIGH-RES ANIMATION LOOP
     ========================================================= */
  function updateCatActors(dt) {
    const g = getGarden();
    for (const catId of g.activeCats) {
      const a = catActors[catId];
      if (!a) continue;
      const mood = getCatMood(catId).key;

      // Hop physics
      if (a.hopY > 0 || a.hopV !== 0) {
        a.hopY += a.hopV * dt;
        a.hopV -= 180 * dt;
        if (a.hopY <= 0) { a.hopY = 0; a.hopV = 0; }
      }

      a.blinkT -= dt;
      if (a.blinkT < -0.15) a.blinkT = 2.4 + Math.random() * 4;
      if (a.bubbleT > 0) a.bubbleT -= dt;

      a.timer -= dt;
      if (a.timer <= 0) {
        // Pick next cute behavior (max-fed cats play & zoomie way more!)
        const roll = Math.random();
        if (mood === "ecstatic" && roll < 0.45) {
          a.mode = "walk";
          const speed = 26;
          const ang = Math.random() * Math.PI * 2;
          a.vx = Math.cos(ang) * speed;
          a.vy = Math.sin(ang) * (speed * 0.65);
          a.facing = a.vx >= 0 ? 1 : -1;
          a.hopV = 58; // playful bunny hop!
          a.timer = 1.6 + Math.random() * 2;
        } else if (roll < 0.5) {
          a.mode = "walk";
          const speed = mood === "cranky" ? 19 : 14;
          const ang = Math.random() * Math.PI * 2;
          a.vx = Math.cos(ang) * speed;
          a.vy = Math.sin(ang) * (speed * 0.6);
          a.facing = a.vx >= 0 ? 1 : -1;
          a.timer = 2.2 + Math.random() * 3.2;
        } else if (roll < 0.8 && mood !== "cranky") {
          a.mode = "sit";
          a.vx = 0; a.vy = 0;
          a.timer = 2.5 + Math.random() * 3.5;
        } else if (mood !== "cranky") {
          a.mode = "sleep";
          a.vx = 0; a.vy = 0;
          a.timer = 4.5 + Math.random() * 4.5;
        } else {
          a.mode = "sit";
          a.vx = 0; a.vy = 0;
          a.timer = 1.8 + Math.random() * 2;
        }
      }

      if (a.mode === "walk") {
        a.x += a.vx * dt;
        a.y += a.vy * dt;
        if (a.x < 18) { a.x = 18; a.vx = Math.abs(a.vx); a.facing = 1; }
        if (a.x > LW - 18) { a.x = LW - 18; a.vx = -Math.abs(a.vx); a.facing = -1; }
        if (a.y < MEADOW_Y + 14) { a.y = MEADOW_Y + 14; a.vy = Math.abs(a.vy); }
        if (a.y > LH - 12) { a.y = LH - 12; a.vy = -Math.abs(a.vy); }
      }
    }
  }

  function renderGarden(dt) {
    gTime += dt;
    updateCatActors(dt);

    const isNight = window.WB.isNight();
    const theme = window.WB.state.theme;
    const g = getGarden();

    gCtx.save();
    gCtx.scale(2, 2); // Crisp 320x210 logical pixels -> 640x420 HD pixel art!

    // ===== 1. ANIMATED SCENIC SKY =====
    const skyGrad = gCtx.createLinearGradient(0, 0, 0, 58);
    if (isNight) {
      skyGrad.addColorStop(0, "#10182b");
      skyGrad.addColorStop(1, "#223354");
    } else if (theme === "cafe") {
      skyGrad.addColorStop(0, "#f2b880");
      skyGrad.addColorStop(1, "#fce5c0");
    } else if (theme === "sakura") {
      skyGrad.addColorStop(0, "#b8d8f8");
      skyGrad.addColorStop(1, "#fde0ec");
    } else {
      skyGrad.addColorStop(0, "#5eb3eb");
      skyGrad.addColorStop(1, "#bde7ff");
    }
    gCtx.fillStyle = skyGrad;
    gCtx.fillRect(0, 0, LW, 60);

    // Stars & Crescent Moon (Night) OR Radiant Sun (Day)
    if (isNight) {
      for (const st of stars) {
        const tw = 0.35 + 0.65 * Math.abs(Math.sin(gTime * 2.2 + st.phase));
        gCtx.fillStyle = `rgba(255, 250, 210, ${tw})`;
        gCtx.fillRect(st.x, st.y, st.phase % 2 > 1 ? 2 : 1, st.phase % 2 > 1 ? 2 : 1);
      }
      // Glowing Crescent Moon
      R(gCtx, 266, 10, 14, 14, "#fff3b0");
      R(gCtx, 270, 9, 12, 12, "#192642");
    } else {
      // Animated Sun with pulsing pixel rays!
      const ray = Math.floor(gTime * 2) % 2;
      R(gCtx, 266, 11, 14, 14, "#ffe047");
      R(gCtx, 268, 13, 10, 10, "#fff59e");
      R(gCtx, 272, 6 - ray, 2, 3, "#ffe047");
      R(gCtx, 272, 27 + ray, 2, 3, "#ffe047");
      R(gCtx, 261 - ray, 17, 3, 2, "#ffe047");
      R(gCtx, 282 + ray, 17, 3, 2, "#ffe047");
    }

    // Drifting Layered Pixel Clouds
    for (const cl of clouds) {
      cl.x = (cl.x + cl.speed * dt) % (LW + 50);
      const drawX = cl.x - 45;
      const cMain = isNight ? "rgba(120, 145, 190, 0.28)" : "rgba(255, 255, 255, 0.92)";
      const cTop = isNight ? "rgba(155, 175, 220, 0.22)" : "#ffffff";
      gCtx.fillStyle = cMain;
      gCtx.fillRect(Math.floor(drawX), cl.y + 4, cl.w, 7);
      gCtx.fillStyle = cTop;
      gCtx.fillRect(Math.floor(drawX + 5), cl.y, cl.w - 10, 6);
    }

    // Flying Pixel Birds (Daytime!)
    if (!isNight) {
      for (const bd of skyBirds) {
        bd.x = (bd.x + bd.speed * dt) % (LW + 30);
        const bx = Math.floor(bd.x - 15);
        const by = Math.floor(bd.y + Math.sin(gTime * 3 + bd.phase) * 2);
        const flap = Math.sin(gTime * 10 + bd.phase) > 0 ? -2 : 1;
        R(gCtx, bx, by, 3, 2, bd.color);
        R(gCtx, bx - 2, by + flap, 2, 1, bd.color);
        R(gCtx, bx + 3, by + flap, 2, 1, bd.color);
      }
    }

    // Distant Rolling Hills + Miniature Red-Roofed German Cottage!
    R(gCtx, 0, 44, 150, 16, isNight ? "#1b3329" : "#61b354");
    R(gCtx, 110, 40, 210, 20, isNight ? "#162b22" : "#519e45");
    // Tiny German Fachwerk Cottage on left hill
    R(gCtx, 32, 34, 18, 12, isNight ? "#3f4654" : "#f7ecd5");
    R(gCtx, 30, 30, 22, 5, isNight ? "#59282c" : "#d94e4a");
    R(gCtx, 33, 27, 16, 3, isNight ? "#471e22" : "#bd3935");
    R(gCtx, 36, 38, 4, 4, isNight ? "#ffe066" : "#58b4eb"); // warm glowing window at night!
    R(gCtx, 43, 39, 4, 7, "#6e4424");
    // Gentle chimney smoke puffs
    const smY = (gTime * 8) % 14;
    gCtx.fillStyle = "rgba(255,255,255,0.45)";
    gCtx.fillRect(46, Math.floor(24 - smY), 3, 2);

    // ===== 2. WOODEN PICKET FENCE & MEADOW =====
    R(gCtx, 0, 56, LW, 10, isNight ? "#1f3826" : "#4e993f");
    for (let fx = 2; fx < LW; fx += 12) {
      R(gCtx, fx, 52, 6, 13, isNight ? "#4d382a" : "#c78e58");
      R(gCtx, fx + 1, 51, 4, 2, isNight ? "#5e4635" : "#deb07e");
    }
    R(gCtx, 0, 56, LW, 2, isNight ? "#3b2a1f" : "#a36c3b");
    R(gCtx, 0, 62, LW, 2, isNight ? "#3b2a1f" : "#a36c3b");

    // 8x4 Interactive Meadow Grid
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const x = c * CELL_W;
        const y = MEADOW_Y + r * CELL_H;
        const alt = (c + r) % 2 === 0;

        R(gCtx, x, y, CELL_W, CELL_H, isNight ? (alt ? "#1e3629" : "#223d2e") : (alt ? "#74c756" : "#6bbd4f"));

        // Stepping stone garden walkway on bottom center
        if (r === 3 && (c === 3 || c === 4)) {
          R(gCtx, x + 5, y + 6, CELL_W - 10, CELL_H - 12, isNight ? "#3a444d" : "#d8ceba");
          R(gCtx, x + 7, y + 8, CELL_W - 14, CELL_H - 16, isNight ? "#4a5661" : "#ebe3d3");
        } else {
          // Subtle grass tufts & micro wildflowers
          R(gCtx, x + ((c * 13 + r * 7) % 26) + 5, y + ((c * 7 + r * 11) % 22) + 5, 2, 3, isNight ? "#2b4d3a" : "#8ade68");
          if ((c + r * 3) % 4 === 0) {
            R(gCtx, x + 31, y + 26, 2, 2, isNight ? "#4a6357" : "#fff4a3");
          }
        }

        if (selectedPlotKey === `${c},${r}`) {
          gCtx.strokeStyle = "#ffe066";
          gCtx.lineWidth = 2;
          gCtx.strokeRect(x + 1, y + 1, CELL_W - 2, CELL_H - 2);
        }
      }
    }

    // ===== 3. POOPS & PEE PUDDLES =====
    for (const mess of g.messes || []) {
      drawMess(gCtx, mess);
    }

    // ===== 4. Y-SORTED PLANTS, TREES & WANDERING CATS! =====
    const drawables = [];
    let hasBloomingCherry = false;

    for (const [key, plot] of Object.entries(g.plots || {})) {
      const [c, r] = key.split(",").map(Number);
      if (plot.type === "cherry" && plot.stage >= 2) hasBloomingCherry = true;
      drawables.push({
        sortY: MEADOW_Y + r * CELL_H + CELL_H - 6,
        draw: () => drawGardenPlot(gCtx, c, r, plot, isNight),
      });
    }

    for (const catId of g.activeCats || []) {
      const a = catActors[catId];
      const info = CAT_CATALOG.find((c) => c.id === catId);
      if (!a || !info) continue;
      const moodKey = getCatMood(catId).key;
      const frame = Math.floor(gTime * 6) % 4;
      drawables.push({
        sortY: a.y + 6,
        draw: () => {
          drawPixelCat(gCtx, a.x, a.y, info, {
            facing: a.facing,
            mode: a.mode,
            frame,
            mood: moodKey,
            hopY: a.hopY,
            blinking: a.blinkT < 0,
            time: gTime,
            scale: 1,
          });
          // Selected cat ring
          if (selectedCatId === catId) {
            gCtx.strokeStyle = "#ffe066";
            gCtx.lineWidth = 1.5;
            gCtx.beginPath();
            gCtx.ellipse(a.x, a.y + 6, 13, 5, 0, 0, Math.PI * 2);
            gCtx.stroke();
          }
          // Cute temporary speech bubble when petted/fed!
          if (a.bubbleT > 0 && a.bubble) {
            gCtx.font = "bold 7px sans-serif";
            const tw = gCtx.measureText(a.bubble).width + 8;
            const bx = Math.max(4, Math.min(LW - tw - 4, a.x - tw / 2));
            const by = Math.max(8, a.y - 29);
            R(gCtx, bx, by, tw, 11, "#fffdf5");
            gCtx.strokeStyle = "#5c4028";
            gCtx.lineWidth = 1;
            gCtx.strokeRect(Math.floor(bx) + 0.5, Math.floor(by) + 0.5, Math.floor(tw), 10);
            gCtx.fillStyle = "#2b1e16";
            gCtx.fillText(a.bubble, Math.floor(bx + 4), Math.floor(by + 8));
          }
        },
      });
    }

    drawables.sort((a, b) => a.sortY - b.sortY);
    for (const d of drawables) d.draw();

    // ===== 5. FALLING SAKURA PETALS, BUTTERFLIES / FIREFLIES & SPARKLES =====
    if (hasBloomingCherry) {
      for (const pt of sakuraPetals) {
        pt.x = (pt.x + (pt.sx + Math.sin(gTime * 2 + pt.phase) * 7) * dt) % LW;
        pt.y = (pt.y + pt.sy * dt) % LH;
        R(gCtx, pt.x, pt.y, 3, 2, isNight ? "rgba(255,185,215,0.75)" : "#ffb3ce");
      }
    }

    for (const b of butterflies) {
      b.phase += dt * 1.4;
      b.x = (b.x + Math.cos(b.phase * 0.7) * 16 * dt + LW) % LW;
      b.y = Math.max(MEADOW_Y + 6, Math.min(LH - 10, b.y + Math.sin(b.phase * 1.1) * 12 * dt));
      if (isNight) {
        const glow = 0.4 + 0.6 * Math.sin(gTime * 5 + b.phase);
        gCtx.fillStyle = `rgba(255, 240, 120, ${glow})`;
        gCtx.fillRect(Math.floor(b.x), Math.floor(b.y), 3, 3);
      } else {
        const wing = Math.sin(gTime * 15 + b.phase) > 0 ? 3 : 2;
        R(gCtx, b.x - wing, b.y, wing, 2, b.color);
        R(gCtx, b.x + 1, b.y, wing, 2, b.color);
        R(gCtx, b.x, b.y, 1, 2, "#241b18");
      }
    }

    for (let i = gardenParticles.length - 1; i >= 0; i--) {
      const p = gardenParticles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
      if (p.life <= 0) { gardenParticles.splice(i, 1); continue; }
      gCtx.save();
      gCtx.globalAlpha = Math.max(0, p.life / p.maxLife);
      gCtx.font = "11px sans-serif";
      gCtx.textAlign = "center";
      gCtx.fillText(p.sym, p.x, p.y);
      gCtx.restore();
    }

    gCtx.restore();
  }

  function spawnSparklesAt(lx, ly, sym = "✨", count = 6) {
    for (let i = 0; i < count; i++) {
      gardenParticles.push({
        x: lx + (Math.random() - 0.5) * 20,
        y: ly - 4 + (Math.random() - 0.5) * 12,
        vx: (Math.random() - 0.5) * 22,
        vy: -20 - Math.random() * 18,
        life: 1.0,
        maxLife: 1.0,
        sym,
      });
    }
  }

  let lastFrame = performance.now();
  function gardenLoop(now) {
    const dt = Math.min(0.05, (now - lastFrame) / 1000);
    lastFrame = now;
    if (document.getElementById("view-garden").classList.contains("active")) {
      renderGarden(dt);
    }
    requestAnimationFrame(gardenLoop);
  }

  /* =========================================================
     5. INTERACTIONS: TAP MESS / CAT / FLOWER / SKY
     ========================================================= */
  gardenCanvas.addEventListener("pointerdown", (e) => {
    const rect = gardenCanvas.getBoundingClientRect();
    const lx = ((e.clientX - rect.left) / rect.width) * LW;
    const ly = ((e.clientY - rect.top) / rect.height) * LH;
    const g = getGarden();

    // 1. Tap on any Poop / Pee Mess -> Sweep Clean Immediately!
    for (let i = 0; i < (g.messes || []).length; i++) {
      const m = g.messes[i];
      if (Math.hypot(lx - m.x, ly - m.y) < 16) {
        g.messes.splice(i, 1);
        window.WB.saveProgress();
        refreshGardenHud();
        window.WB.playSfx("sweep");
        window.WB.haptic(12);
        spawnSparklesAt(m.x, m.y, "✨", 5);
        window.WB.showToast("🧹 Blitzblank sauber gemacht!");
        return;
      }
    }

    // 2. Tap on a Wandering Cat -> Pet & Open Cat Care Panel!
    for (const catId of g.activeCats || []) {
      const a = catActors[catId];
      if (a && Math.hypot(lx - a.x, ly - a.y) < 20) {
        selectedCatId = catId;
        selectedPlotKey = null;
        catRosterPanel.classList.add("hidden");
        const mood = getCatMood(catId).key;
        a.hopV = mood === "ecstatic" ? 80 : 52;
        a.mode = mood === "ecstatic" ? "play" : "sit";
        a.timer = 2.4;
        a.bubble = mood === "cranky" ? "Fütter mich! 😾" : mood === "ecstatic" ? "Schnurr! ♥✨" : "Miau! ♥";
        a.bubbleT = 2.2;
        window.WB.playSfx("meow");
        window.WB.haptic(14);
        spawnSparklesAt(a.x, a.y - 8, mood === "cranky" ? "💢" : "♥", 5);
        renderCatInspectPanel(catId);
        return;
      }
    }

    // 3. Tap on Sky -> Cute Easter Egg!
    if (ly < MEADOW_Y) {
      window.WB.playSfx("tap");
      spawnSparklesAt(lx, ly, window.WB.isNight() ? "⭐" : "☀️", 4);
      return;
    }

    // 4. Tap on Garden Meadow Plot -> Plant or Inspect Flower/Deco!
    const col = Math.floor(lx / CELL_W);
    const row = Math.floor((ly - MEADOW_Y) / CELL_H);
    if (col < 0 || col >= COLS || row < 0 || row >= ROWS) return;

    selectedCatId = null;
    selectedPlotKey = `${col},${row}`;
    catRosterPanel.classList.add("hidden");
    window.WB.playSfx("tap");
    renderGardenPanel(col, row);
  });

  function renderCatInspectPanel(catId) {
    const g = getGarden();
    const info = CAT_CATALOG.find((c) => c.id === catId);
    const cs = ensureCatState(catId);
    const mood = getCatMood(catId);
    if (!info) return;

    const pipsHtml = [1, 2, 3]
      .map((n) => `<span class="feed-pip ${cs.feedsToday >= n ? "filled" : ""}">🐟</span>`)
      .join("");

    gardenPanel.classList.remove("hidden");
    gardenPanel.innerHTML = `
      <div class="gp-head">
        <span class="gp-title">🐾 ${info.name} <small style="color:var(--muted);">· ${info.breed}</small></span>
        <button class="gp-close" id="gpCloseBtn">✕</button>
      </div>
      <div class="cat-inspect-row">
        <canvas class="cat-preview-canvas" id="catInspectCanvas" width="56" height="56"></canvas>
        <div style="flex:1;font-size:0.84rem;line-height:1.45;">
          <div><strong>Stimmung:</strong> ${mood.label}</div>
          <div><strong>Heute gefüttert:</strong> <span class="feed-pips">${pipsHtml}</span> (${cs.feedsToday}/3)</div>
          <div style="color:var(--muted);margin-top:3px;">„${mood.key === "cranky" ? "Fütterst du mich nicht bald, ziehe ich aus! 😾" : info.quote}“</div>
        </div>
      </div>
      <div class="wc-actions" style="flex-wrap:wrap;margin-top:4px;">
        <button class="audio-btn primary" id="feedCatBtn" ${cs.feedsToday >= 3 ? "disabled" : ""}>
          ${cs.feedsToday >= 3 ? "✨ Satt (3/3 Max!)" : `🐟 Füttern (1 🐟 · Vorrat: ${g.food})`}
        </button>
        <button class="audio-btn" id="petCatBtn">🖐️ Streicheln</button>
        <button class="audio-btn" id="swapCatBtn">🏠 Ins Haus</button>
      </div>
    `;

    // Render crisp cat preview
    const pc = gardenPanel.querySelector("#catInspectCanvas");
    const pctx = pc.getContext("2d");
    pctx.imageSmoothingEnabled = false;
    drawPixelCat(pctx, 28, 36, info, { mode: "sit", mood: mood.key, scale: 1.8 });

    gardenPanel.querySelector("#gpCloseBtn").addEventListener("click", closeGardenPanel);

    gardenPanel.querySelector("#feedCatBtn").addEventListener("click", () => {
      if (cs.feedsToday >= 3) return;
      if (g.food < 1) {
        window.WB.playSfx("wrong");
        window.WB.showToast("🐟 Kein Futter! Spiele 1 Mini-Spiel für +1 ❤️ & +1 🐟!");
        return;
      }
      g.food -= 1;
      cs.feedsToday += 1;
      cs.lastFedDate = window.WB.todayKey();
      cs.feedsDate = window.WB.todayKey();
      cs.leftGarden = false;

      const a = catActors[catId];
      if (a) {
        a.hopV = 75;
        a.mode = "play";
        a.timer = 3;
        a.bubble = cs.feedsToday >= 3 ? "YUMMY!! ✨♥" : "Lecker! ♥";
        a.bubbleT = 2.6;
        spawnSparklesAt(a.x, a.y - 10, cs.feedsToday >= 3 ? "✨" : "♥", 7);
      }

      if (cs.feedsToday === 3) {
        g.seeds += 1;
        window.WB.playSfx("fanfare");
        window.WB.showToast(`✨ ${info.name} ist überglücklich (3/3) & schenkt dir +1 🌱 Samen!`);
      } else {
        window.WB.playSfx("meow");
        window.WB.showToast(`🐟 ${info.name} schnurrt zufrieden! (${cs.feedsToday}/3)`);
      }

      window.WB.saveProgress();
      refreshGardenHud();
      renderCatInspectPanel(catId);
    });

    gardenPanel.querySelector("#petCatBtn").addEventListener("click", () => {
      const a = catActors[catId];
      if (a) {
        a.hopV = cs.feedsToday >= 3 ? 85 : 52;
        a.bubble = cs.feedsToday >= 3 ? "Schnurrrr! ✨" : "Miau~ ♥";
        a.bubbleT = 2.2;
        spawnSparklesAt(a.x, a.y - 8, "♥", 5);
      }
      window.WB.playSfx("meow");
      window.WB.haptic(12);
    });

    gardenPanel.querySelector("#swapCatBtn").addEventListener("click", () => {
      g.activeCats = g.activeCats.filter((id) => id !== catId);
      delete catActors[catId];
      window.WB.saveProgress();
      refreshGardenHud();
      closeGardenPanel();
      window.WB.showToast(`🏠 ${info.name} ruht sich im Katzen-Haus aus.`);
    });
  }

  function pickWordForPlant(levelPref) {
    const vocab = window.WB.state.vocab;
    if (!vocab.length) return null;
    const stars = window.WB.state.progress.stars;
    let pool = vocab;
    if (levelPref === "STAR") {
      const starred = vocab.filter((v) => stars[v.id]);
      if (starred.length) pool = starred;
    } else if (levelPref) {
      const filtered = vocab.filter((v) => v.lvl === levelPref);
      if (filtered.length) pool = filtered;
    }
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
          <span class="gp-title">🌱 Feld (${col + 1}, ${row + 1}) bepflanzen</span>
          <button class="gp-close" id="gpCloseBtn">✕</button>
        </div>
        <div class="plant-shop-grid" id="plantShopGrid"></div>
      `;
      gardenPanel.querySelector("#gpCloseBtn").addEventListener("click", closeGardenPanel);

      const grid = gardenPanel.querySelector("#plantShopGrid");
      GARDEN_CATALOG.forEach((cat) => {
        const btn = document.createElement("button");
        btn.className = "plant-opt";
        btn.disabled = g.seeds < cat.cost;
        btn.innerHTML = `
          <span class="p-ico">${cat.ico}</span>
          <span>${cat.name}</span>
          <span class="p-cost">🌱 ${cat.cost}</span>
          <span class="p-exp">${cat.isFlower ? "⏳ 2 Tage" : "♾️ Dauerhaft"}</span>
        `;
        btn.addEventListener("click", () => {
          if (g.seeds < cat.cost) return;
          g.seeds -= cat.cost;
          const wordObj = cat.isPlant ? pickWordForPlant(cat.levelPref) : null;
          g.plots[key] = {
            type: cat.type,
            isPlant: cat.isPlant,
            isFlower: cat.isFlower,
            stage: cat.isPlant ? 1 : 2,
            wordId: wordObj ? wordObj.id : null,
            plantedAt: window.WB.nowMs(),
          };
          window.WB.saveProgress();
          refreshGardenHud();
          window.WB.playSfx("plant");
          window.WB.haptic(14);
          spawnSparklesAt(col * CELL_W + CELL_W / 2, MEADOW_Y + row * CELL_H + 16, cat.isPlant ? "🌱" : "✨", 6);
          window.WB.showToast(cat.isPlant ? `${cat.ico} Gepflanzt! Gieße es mit 💧!` : `${cat.ico} Platziert!`);
          renderGardenPanel(col, row);
        });
        grid.appendChild(btn);
      });
      return;
    }

    const cat = GARDEN_CATALOG.find((c) => c.type === plot.type) || GARDEN_CATALOG[0];
    const wordObj = plot.wordId ? window.WB.state.vocab.find((v) => v.id === plot.wordId) : null;

    let timerBadge = "";
    if (cat.isFlower && plot.plantedAt) {
      const remHrs = Math.max(1, Math.ceil((FLOWER_TTL_MS - (window.WB.nowMs() - plot.plantedAt)) / 3600000));
      timerBadge = `<span class="flower-timer-pill">⏳ noch ${remHrs} Std.</span>`;
    }

    if (plot.isPlant && wordObj) {
      const stageLabel = plot.stage >= 2 ? "✨ Blüht" : "🌱 Spross";
      gardenPanel.innerHTML = `
        <div class="gp-head">
          <span class="gp-title">${cat.ico} ${cat.name} · <small>${stageLabel}</small>${timerBadge}</span>
          <button class="gp-close" id="gpCloseBtn">✕</button>
        </div>
        <div style="margin-bottom:6px;">
          ${window.WB.renderGermanWordHtml(wordObj)}
          ${window.WB.renderAnatomyHtml(wordObj)}
        </div>
        <div style="font-size:0.92rem;font-weight:700;color:var(--ink-2);margin-bottom:4px;">${window.WB.escapeHtml(wordObj.zh)}</div>
        ${wordObj.ex ? `<div style="font-size:0.86rem;color:var(--muted);margin-bottom:10px;">${window.WB.highlightInExample(wordObj)}</div>` : ""}
        <div class="wc-actions" style="flex-wrap:wrap;margin-top:6px;">
          <button class="audio-btn primary" id="gpPlayW"><span class="wave-bars"><i></i><i></i><i></i></span><span>🔊 Wort</span></button>
          ${wordObj.ex ? `<button class="audio-btn" id="gpPlayEx"><span class="wave-bars"><i></i><i></i><i></i></span><span>💬 Satz</span></button>` : ""}
          <button class="audio-btn" id="gpWaterBtn">${plot.stage < 2 ? "💧 Gießen (1 💧)" : "💧 Nochmal gießen"}</button>
          <button class="audio-btn danger" id="gpRemoveBtn">🧹</button>
        </div>
      `;

      gardenPanel.querySelector("#gpCloseBtn").addEventListener("click", closeGardenPanel);
      gardenPanel.querySelector("#gpPlayW").addEventListener("click", (e) => window.WB.playAudioFile(wordObj.aw, wordObj.w, e.currentTarget));
      const exBtn = gardenPanel.querySelector("#gpPlayEx");
      if (exBtn) exBtn.addEventListener("click", (e) => window.WB.playAudioFile(wordObj.aex, wordObj.ex, e.currentTarget));

      gardenPanel.querySelector("#gpWaterBtn").addEventListener("click", () => {
        if (g.water < 1) {
          window.WB.playSfx("wrong");
          window.WB.showToast("💧 Kein Wasser mehr! Spiele ein Mini-Spiel!");
          return;
        }
        g.water -= 1;
        const bloomedNow = plot.stage < 2;
        plot.stage = 2;
        window.WB.saveProgress();
        refreshGardenHud();
        window.WB.playSfx(bloomedNow ? "fanfare" : "water");
        window.WB.haptic(15);
        spawnSparklesAt(col * CELL_W + CELL_W / 2, MEADOW_Y + row * CELL_H + 14, bloomedNow ? "🌸" : "💧", 7);
        window.WB.playAudioFile(wordObj.aw, wordObj.w);
        window.WB.showToast(bloomedNow ? `✨ ${cat.name} blüht jetzt!` : "💧 Frisch gegossen!");
        renderGardenPanel(col, row);
      });

      gardenPanel.querySelector("#gpRemoveBtn").addEventListener("click", () => {
        delete g.plots[key];
        g.seeds += cat.cost;
        window.WB.saveProgress();
        refreshGardenHud();
        window.WB.playSfx("tap");
        window.WB.showToast(`↩️ Entfernt (+${cat.cost} 🌱 zurück)`);
        closeGardenPanel();
      });
    } else {
      const decoText =
        plot.type === "lantern"
          ? "🏮 Leuchtet im Nachtmodus (🌙) warm golden!"
          : plot.type === "birdbath"
          ? "⛲ Kleine blaue Vögel baden hier gern in der Sonne!"
          : plot.type === "mushroom"
          ? "🍄 Süße kleine Glückspilze für deinen Garten."
          : "🪑 Eine gemütliche Holzbank für eine kleine Lernpause.";

      gardenPanel.innerHTML = `
        <div class="gp-head">
          <span class="gp-title">${cat.ico} ${cat.name}</span>
          <button class="gp-close" id="gpCloseBtn">✕</button>
        </div>
        <p style="font-size:0.88rem;color:var(--ink-2);margin-bottom:10px;">${decoText}</p>
        <button class="audio-btn danger" id="gpRemoveBtn">🧹 Entfernen (+${cat.cost} 🌱 zurück)</button>
      `;
      gardenPanel.querySelector("#gpCloseBtn").addEventListener("click", closeGardenPanel);
      gardenPanel.querySelector("#gpRemoveBtn").addEventListener("click", () => {
        delete g.plots[key];
        g.seeds += cat.cost;
        window.WB.saveProgress();
        refreshGardenHud();
        window.WB.playSfx("tap");
        window.WB.showToast(`↩️ Entfernt (+${cat.cost} 🌱 zurück)`);
        closeGardenPanel();
      });
    }
  }

  function closeGardenPanel() {
    selectedPlotKey = null;
    selectedCatId = null;
    gardenPanel.classList.add("hidden");
  }

  /* =========================================================
     6. 🐾 KATZEN-HAUS ROSTER (ADOPT FOR 30 ❤️ & SWAP UP TO 5!)
     ========================================================= */
  function renderCatRosterPanel() {
    const g = getGarden();
    catRosterPanel.classList.remove("hidden");
    closeGardenPanel();

    catRosterPanel.innerHTML = `
      <div class="gp-head">
        <span class="gp-title">🐾 Katzen-Haus (${g.unlockedCats.length}/10 adoptiert · max. ${MAX_FIELD_CATS} im Garten)</span>
        <button class="gp-close" id="crCloseBtn">✕</button>
      </div>
      <div style="font-size:0.78rem;color:var(--muted);margin-bottom:6px;">
        Jede Katze kostet <strong>${CAT_UNLOCK_COST} ❤️ Herzen</strong> (Du hast: <strong>❤️ ${g.hearts}</strong> · Futter: <strong>🐟 ${g.food}</strong>).
      </div>
      <div class="cat-roster-grid" id="catRosterGrid"></div>
    `;

    catRosterPanel.querySelector("#crCloseBtn").addEventListener("click", () => {
      catRosterPanel.classList.add("hidden");
    });

    const grid = catRosterPanel.querySelector("#catRosterGrid");
    for (const info of CAT_CATALOG) {
      const owned = g.unlockedCats.includes(info.id);
      const active = g.activeCats.includes(info.id);
      const cs = owned ? ensureCatState(info.id) : null;
      const sulking = owned && cs.leftGarden;

      const card = document.createElement("div");
      card.className = `cat-card ${active ? "active-field" : ""} ${!owned ? "locked" : ""} ${sulking ? "sulking" : ""}`;

      let statusTxt = "🔒 Noch nicht adoptiert";
      let btnHtml = `<button class="cat-btn" ${g.hearts < CAT_UNLOCK_COST ? "disabled" : ""}>Adoptieren (30 ❤️)</button>`;

      if (sulking) {
        statusTxt = "😿 Schmollend beim Nachbarn";
        btnHtml = `<button class="cat-btn lure" ${g.food < 1 ? "disabled" : ""}>🐟 Zurücklocken (1 🐟)</button>`;
      } else if (active) {
        statusTxt = getCatMood(info.id).label;
        btnHtml = `<button class="cat-btn secondary">🏠 Ins Haus holen</button>`;
      } else if (owned) {
        statusTxt = "🏠 Im Katzen-Haus";
        btnHtml = `<button class="cat-btn" ${g.activeCats.length >= MAX_FIELD_CATS ? "disabled" : ""}>🌻 In den Garten</button>`;
      }

      card.innerHTML = `
        <canvas class="cat-preview-canvas" width="56" height="56"></canvas>
        <strong>${info.name}</strong>
        <span class="cat-breed">${info.breed}</span>
        <span class="cat-state">${statusTxt}</span>
        ${btnHtml}
      `;

      // Paint live high-res cat preview
      const cnv = card.querySelector("canvas");
      const cctx = cnv.getContext("2d");
      cctx.imageSmoothingEnabled = false;
      drawPixelCat(cctx, 28, 36, info, {
        mode: sulking ? "sit" : "sit",
        mood: sulking ? "cranky" : "happy",
        scale: 1.75,
      });

      card.querySelector(".cat-btn").addEventListener("click", () => {
        if (!owned) {
          if (g.hearts < CAT_UNLOCK_COST) return;
          g.hearts -= CAT_UNLOCK_COST;
          g.unlockedCats.push(info.id);
          ensureCatState(info.id);
          if (g.activeCats.length < MAX_FIELD_CATS) g.activeCats.push(info.id);
          window.WB.playSfx("fanfare");
          window.WB.launchConfetti();
          window.WB.showToast(`🎉 Willkommen im Garten, ${info.name}! 🐾`);
        } else if (sulking) {
          if (g.food < 1) return;
          g.food -= 1;
          cs.leftGarden = false;
          cs.lastFedDate = window.WB.todayKey();
          cs.feedsToday = 1;
          cs.feedsDate = window.WB.todayKey();
          if (g.activeCats.length < MAX_FIELD_CATS && !g.activeCats.includes(info.id)) {
            g.activeCats.push(info.id);
          }
          window.WB.playSfx("meow");
          window.WB.showToast(`😻 ${info.name} hat dir verziehen und ist wieder da!`);
        } else if (active) {
          g.activeCats = g.activeCats.filter((id) => id !== info.id);
          delete catActors[info.id];
          window.WB.playSfx("tap");
        } else {
          if (g.activeCats.length >= MAX_FIELD_CATS) {
            window.WB.showToast(`🐾 Maximal ${MAX_FIELD_CATS} Katzen gleichzeitig im Garten!`);
            return;
          }
          g.activeCats.push(info.id);
          window.WB.playSfx("meow");
        }

        window.WB.saveProgress();
        syncDailyGardenLifecycle();
        renderCatRosterPanel();
      });

      grid.appendChild(card);
    }
  }

  openCatRosterBtn.addEventListener("click", () => {
    window.WB.playSfx("tap");
    if (!catRosterPanel.classList.contains("hidden")) {
      catRosterPanel.classList.add("hidden");
    } else {
      renderCatRosterPanel();
    }
  });

  cleanAllMessBtn.addEventListener("click", () => {
    const g = getGarden();
    if (!g.messes || g.messes.length === 0) return;
    for (const m of g.messes) spawnSparklesAt(m.x, m.y, "✨", 4);
    g.messes = [];
    window.WB.saveProgress();
    refreshGardenHud();
    window.WB.playSfx("sweep");
    window.WB.haptic(14);
    window.WB.showToast("🧹 Der ganze Garten glänzt wieder!");
  });

  /* =========================================================
     7. 🐾 SECRET CHEAT DOOR (IN STAND TAB!)
     ========================================================= */
  const secretDoorToggle = document.getElementById("secretDoorToggle");
  const secretCheatDrawer = document.getElementById("secretCheatDrawer");

  secretDoorToggle.addEventListener("click", () => {
    window.WB.playSfx("tap");
    secretCheatDrawer.classList.toggle("hidden");
    refreshGardenHud();
  });

  document.getElementById("cheatAddHearts").addEventListener("click", () => {
    window.WB.addGardenReward(0, 0, 30, 0);
    window.WB.playSfx("correct");
    window.WB.showToast("🗝️ +30 ❤️ Herzen hinzugefügt!");
  });

  document.getElementById("cheatAddFood").addEventListener("click", () => {
    window.WB.addGardenReward(0, 0, 0, 10);
    window.WB.playSfx("correct");
    window.WB.showToast("🗝️ +10 🐟 Futter hinzugefügt!");
  });

  document.getElementById("cheatAddGarden").addEventListener("click", () => {
    window.WB.addGardenReward(10, 10, 0, 0);
    window.WB.playSfx("plant");
    window.WB.showToast("🗝️ +10 🌱 Samen & +10 💧 Wasser!");
  });

  document.getElementById("cheatUnlockAllCats").addEventListener("click", () => {
    const g = getGarden();
    for (const c of CAT_CATALOG) {
      if (!g.unlockedCats.includes(c.id)) g.unlockedCats.push(c.id);
      const cs = ensureCatState(c.id);
      cs.leftGarden = false;
      cs.lastFedDate = window.WB.todayKey();
      if (g.activeCats.length < MAX_FIELD_CATS && !g.activeCats.includes(c.id)) {
        g.activeCats.push(c.id);
      }
    }
    window.WB.saveProgress();
    syncDailyGardenLifecycle();
    window.WB.renderStats();
    window.WB.playSfx("fanfare");
    window.WB.launchConfetti();
    window.WB.showToast("🐾 Alle 10 Katzen freigeschaltet! (5 spielen schon im Garten!)");
  });

  document.getElementById("cheatNextDay").addEventListener("click", () => {
    const g = getGarden();
    g.dayOffset = (g.dayOffset || 0) + 1;
    window.WB.saveProgress();
    syncDailyGardenLifecycle();
    window.WB.renderStats();
    window.WB.playSfx("tap");
    window.WB.showToast(`⏩ Zeitmaschine: +${g.dayOffset} Tag(e) vorgespult!`);
  });

  document.getElementById("cheatResetDay").addEventListener("click", () => {
    const g = getGarden();
    g.dayOffset = 0;
    window.WB.saveProgress();
    syncDailyGardenLifecycle();
    window.WB.renderStats();
    window.WB.playSfx("tap");
    window.WB.showToast("🔄 Zeit wieder auf Heute gesetzt!");
  });

  /* =========================================================
     8. 4 MINI-GAMES (DAILY +1 ❤️ +1 🐟 + INSTANT AUDIO PRELOAD!)
     ========================================================= */
  function shuffleArr(arr) {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function getGamePool() {
    const vocab = window.WB.state.vocab;
    const stars = window.WB.state.progress.stars;
    let pool = vocab;
    if (gameLevelFilter === "A1" || gameLevelFilter === "A2" || gameLevelFilter === "B1") {
      const filtered = vocab.filter((v) => v.lvl === gameLevelFilter);
      if (filtered.length >= 4) pool = filtered;
    } else if (gameLevelFilter === "STAR") {
      const starred = vocab.filter((v) => stars[v.id]);
      if (starred.length >= 4) pool = starred;
    }
    return pool;
  }

  function closeGameModal() {
    window.WB.stopAudio();
    gameModal.classList.add("hidden");
  }
  closeGameModalBtn.addEventListener("click", () => { window.WB.playSfx("tap"); closeGameModal(); });

  function setModalHeader(title, idx, total, combo) {
    gameModalTitle.textContent = title;
    gameModalProg.textContent = `${Math.min(idx + 1, total)} / ${total}`;
    gameModalBar.style.width = `${Math.round((idx / total) * 100)}%`;
    if (combo >= 2) {
      gameModalCombo.textContent = `🔥 ×${combo}`;
      gameModalCombo.classList.remove("hidden");
    } else {
      gameModalCombo.classList.add("hidden");
    }
  }

  function showGameFinish(gameKey, title, score, total, seedsWon, waterWon, replayFn) {
    gameModalBar.style.width = "100%";
    gameModalProg.textContent = "Fertig!";
    window.WB.addGardenReward(seedsWon, waterWon, 0, 0);
    const gotDailyHeartFood = window.WB.claimDailyGameReward(gameKey);

    window.WB.playSfx("fanfare");
    window.WB.haptic([20, 45, 25]);
    if (score >= Math.ceil(total * 0.5)) window.WB.launchConfetti();

    gameModalBody.innerHTML = `
      <div style="text-align:center;padding:18px 8px;">
        <div style="font-size:2.8rem;margin-bottom:8px;">🎉</div>
        <h2 style="margin-bottom:6px;">${title} geschafft!</h2>
        <p style="font-size:1.05rem;font-weight:800;color:var(--accent);margin-bottom:14px;">${score} / ${total} richtig!</p>
        <div style="display:flex;flex-wrap:wrap;justify-content:center;gap:8px;margin-bottom:16px;">
          ${gotDailyHeartFood
            ? `<span class="res-pill heart">❤️ +1 Herz</span><span class="res-pill food">🐟 +1 Futter</span>`
            : `<span class="res-pill" style="background:var(--bg-soft);color:var(--muted);">✅ Tages-❤️ & 🐟 heute schon geholt</span>`}
          <span class="res-pill seed">🌱 +${seedsWon} Samen</span>
          <span class="res-pill water">💧 +${waterWon} Wasser</span>
        </div>
        <button class="next-q-btn" id="replayGameBtn">🔄 Noch eine Runde!</button>
        <button class="reveal-btn" id="backGardenBtn" style="margin-top:8px;">🌻 Zurück zum Garten</button>
      </div>
    `;
    gameModalBody.querySelector("#replayGameBtn").addEventListener("click", replayFn);
    gameModalBody.querySelector("#backGardenBtn").addEventListener("click", closeGameModal);
  }

  /* ---------- MINI-GAME 1: 🧩 LÜCKENTEXT-QUIZ ---------- */
  function startClozeGame() {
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
        const blankedHtml = window.WB.escapeHtml(item.ex).replace(
          window.WB.escapeHtml(matchedWord),
          `<span class="cloze-blank">_____</span>`
        );
        eligible.push({ item, matchedWord, blankedHtml });
      }
    }

    if (eligible.length < 4) { window.WB.showToast("⚠️ Mindestens 4 Wörter mit Beispielsätzen nötig!"); return; }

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
          <button class="audio-btn primary" id="clozePlayBtn"><span class="wave-bars"><i></i><i></i><i></i></span><span>💬 Satz anhören</span></button>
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
        btn.className = "quiz-opt-btn";
        btn.textContent = opt;
        btn.addEventListener("click", () => {
          if (answered) return;
          answered = true;
          const isRight = opt === q.matchedWord;
          if (isRight) {
            score++; combo++; btn.classList.add("correct");
            window.WB.playSfx("correct"); window.WB.haptic(15); window.WB.recordDailyPractice();
          } else {
            combo = 0; btn.classList.add("wrong"); window.WB.playSfx("wrong");
            optsEl.querySelectorAll(".quiz-opt-btn").forEach((b) => { if (b.textContent === q.matchedWord) b.classList.add("correct"); });
          }

          gameModalBody.querySelector("#clozeSent").innerHTML = window.WB.highlightInExample(q.item);
          gameModalBody.querySelector("#clozeFb").innerHTML = `
            <div class="quiz-feedback">
              <div style="display:flex;justify-content:center;">${window.WB.renderGermanWordHtml(q.item)}</div>
              ${window.WB.renderAnatomyHtml(q.item)}
            </div>
            <button class="next-q-btn" id="nextClozeBtn">${idx + 1 < questions.length ? "Weiter →" : "Ergebnis 🎉"}</button>
          `;
          gameModalBody.querySelector("#nextClozeBtn").addEventListener("click", () => { idx++; renderQ(); });
        });
        optsEl.appendChild(btn);
      });
    }

    gameModal.classList.remove("hidden");
    renderQ();
  }

  /* ---------- MINI-GAME 2: 🎨 DER / DIE / DAS BLITZ (PRELOADED AUDIO!) ---------- */
  function startGenderGame() {
    const nouns = getGamePool().filter((v) => v.g === "der" || v.g === "die" || v.g === "das");
    if (nouns.length < 3) { window.WB.showToast("⚠️ Keine Nomen mit der/die/das gefunden!"); return; }

    const questions = shuffleArr(nouns).slice(0, Math.min(10, nouns.length));
    let idx = 0, score = 0, combo = 0;

    function renderQ() {
      if (idx >= questions.length) { showGameFinish("gender", "🎨 Artikel-Blitz", score, questions.length, 2, 2, startGenderGame); return; }
      const item = questions[idx];

      // ⚡ PRELOAD current + next noun audio immediately so clicking der/die/das plays with ZERO lag!
      window.WB.preloadAudio(item.aw);
      if (questions[idx + 1]) window.WB.preloadAudio(questions[idx + 1].aw);

      const { head } = window.WB.parseGermanWord(item);
      setModalHeader("🎨 Der / Die / Das", idx, questions.length, combo);

      gameModalBody.innerHTML = `
        <div class="quiz-prompt-box">
          <div style="font-size:0.78rem;color:var(--muted);font-weight:800;margin-bottom:6px;">WELCHER ARTIKEL PASST?</div>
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
          if (isRight) {
            score++; combo++;
            window.WB.playSfx("correct"); window.WB.haptic(15); window.WB.recordDailyPractice();
          } else {
            combo = 0; window.WB.playSfx("wrong");
          }

          window.WB.playAudioFile(item.aw, item.w);
          gameModalBody.querySelector("#gFb").innerHTML = `
            <div class="quiz-feedback">
              <div style="font-weight:900;margin-bottom:6px;color:${isRight ? "var(--das)" : "var(--die)"};">
                ${isRight ? "✅ Genau richtig!" : `❌ Richtig ist: ${item.g}`}
              </div>
              <div style="display:flex;justify-content:center;">${window.WB.renderGermanWordHtml(item)}</div>
              ${window.WB.renderAnatomyHtml(item)}
            </div>
            <button class="next-q-btn" id="nextGBtn">${idx + 1 < questions.length ? "Weiter →" : "Ergebnis 🎉"}</button>
          `;
          gameModalBody.querySelector("#nextGBtn").addEventListener("click", () => { idx++; renderQ(); });
        });
      });
    }

    gameModal.classList.remove("hidden");
    renderQ();
  }

  /* ---------- MINI-GAME 3: 🎧 HÖR-BLITZ ---------- */
  function startListenGame() {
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
          <div style="font-size:0.82rem;font-weight:800;color:var(--muted);margin-bottom:12px;">HÖR GENAU ZU — WAS BEDEUTET DAS WORT?</div>
          <div style="display:flex;justify-content:center;gap:10px;">
            <button class="audio-btn primary big" id="hbPlayW"><span class="wave-bars"><i></i><i></i><i></i></span><span>🔊 Nochmal hören</span></button>
            ${item.ex ? `<button class="audio-btn big" id="hbPlayEx"><span class="wave-bars"><i></i><i></i><i></i></span><span>💬 Satz-Tipp</span></button>` : ""}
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
        btn.className = "quiz-opt-btn";
        btn.textContent = opt.zh;
        btn.addEventListener("click", () => {
          if (answered) return;
          answered = true;
          const isRight = opt.id === item.id;
          if (isRight) {
            score++; combo++; btn.classList.add("correct");
            window.WB.playSfx("correct"); window.WB.haptic(15); window.WB.recordDailyPractice();
          } else {
            combo = 0; btn.classList.add("wrong"); window.WB.playSfx("wrong");
            optsEl.querySelectorAll(".quiz-opt-btn").forEach((b) => { if (b.textContent === item.zh) b.classList.add("correct"); });
          }

          gameModalBody.querySelector("#hbFb").innerHTML = `
            <div class="quiz-feedback">
              <div style="display:flex;justify-content:center;">${window.WB.renderGermanWordHtml(item)}</div>
              ${window.WB.renderAnatomyHtml(item)}
              ${item.ex ? `<div style="font-size:0.86rem;color:var(--muted);margin-top:6px;">${window.WB.highlightInExample(item)}</div>` : ""}
            </div>
            <button class="next-q-btn" id="nextHbBtn">${idx + 1 < questions.length ? "Weiter →" : "Ergebnis 🎉"}</button>
          `;
          gameModalBody.querySelector("#nextHbBtn").addEventListener("click", () => { idx++; renderQ(); });
        });
        optsEl.appendChild(btn);
      });
    }

    gameModal.classList.remove("hidden");
    renderQ();
  }

  /* ---------- MINI-GAME 4: 🫧 AUTO SATZ-PUZZLE ---------- */
  function splitIntoSmartChunks(sentence) {
    const words = sentence.trim().split(/\s+/).filter(Boolean);
    if (words.length <= 6) return words;
    const chunks = [];
    let i = 0;
    while (i < words.length) {
      const remaining = words.length - i;
      if (remaining >= 4 && (words[i].length <= 4 || chunks.length < 4)) {
        chunks.push(`${words[i]} ${words[i + 1]}`);
        i += 2;
      } else {
        chunks.push(words[i]);
        i += 1;
      }
    }
    return chunks;
  }

  function shuffleNotSolved(chunks) {
    const arr = chunks.map((text, idx) => ({ text, idx }));
    let tries = 0;
    do {
      for (let i = arr.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [arr[i], arr[j]] = [arr[j], arr[i]];
      }
      tries++;
    } while (tries < 12 && arr.map((x) => x.text).join(" ") === chunks.join(" "));
    return arr;
  }

  function startSentencePuzzleGame() {
    const eligible = getGamePool().filter((v) => {
      if (!v.ex) return false;
      const wc = v.ex.trim().split(/\s+/).length;
      return wc >= 4 && wc <= 12;
    });

    if (eligible.length < 2) { window.WB.showToast("⚠️ Keine passenden Beispielsätze gefunden!"); return; }

    const questions = shuffleArr(eligible).slice(0, Math.min(6, eligible.length));
    let idx = 0, score = 0, combo = 0;

    function renderQ() {
      if (idx >= questions.length) { showGameFinish("sentence", "🫧 Satz-Puzzle", score, questions.length, 3, 3, startSentencePuzzleGame); return; }
      const item = questions[idx];
      if (questions[idx + 1]) window.WB.preloadAudio(questions[idx + 1].aex);

      const targetChunks = splitIntoSmartChunks(item.ex);
      const targetStr = targetChunks.join(" ");
      let pool = shuffleNotSolved(targetChunks);
      let placed = [];
      let solved = false;
      let hadMistake = false;

      setModalHeader("🫧 Satz-Puzzle", idx, questions.length, combo);

      gameModalBody.innerHTML = `
        <div class="quiz-prompt-box" style="padding:14px;">
          <div style="font-size:0.78rem;font-weight:800;color:var(--muted);margin-bottom:6px;">BAUE DEN DEUTSCHEN SATZ IN DER RICHTIGEN REIHENFOLGE</div>
          <div class="quiz-sub-zh" style="margin-bottom:10px;">Stichwort: <strong>${window.WB.escapeHtml(item.zh)}</strong></div>
          <button class="audio-btn primary" id="spPlayBtn"><span class="wave-bars"><i></i><i></i><i></i></span><span>💬 Satz anhören</span></button>
        </div>
        <div class="sp-tray" id="spTray"></div>
        <div class="sp-pool" id="spPool"></div>
        <div class="sp-actions" id="spActions">
          <button class="audio-btn" id="spResetBtn">↩️ Reset</button>
          <button class="next-q-btn" id="spCheckBtn" style="margin-top:0;flex:1;">✅ Prüfen</button>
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
        if (placed.length === 0) {
          trayEl.innerHTML = `<span class="sp-placeholder">Tippe die blauen Wort-Blasen unten an…</span>`;
        } else {
          placed.forEach((b, pos) => {
            const btn = document.createElement("button");
            btn.className = "sp-bubble placed";
            btn.textContent = b.text;
            btn.addEventListener("click", () => {
              if (solved) return;
              window.WB.playSfx("tap");
              placed.splice(pos, 1);
              pool.push(b);
              paintBubbles();
            });
            trayEl.appendChild(btn);
          });
        }

        poolEl.innerHTML = "";
        pool.forEach((b, pos) => {
          const btn = document.createElement("button");
          btn.className = "sp-bubble";
          btn.textContent = b.text;
          btn.addEventListener("click", () => {
            if (solved) return;
            window.WB.playSfx("tap");
            pool.splice(pos, 1);
            placed.push(b);
            paintBubbles();
          });
          poolEl.appendChild(btn);
        });

        checkBtn.disabled = placed.length !== targetChunks.length || solved;
      }

      resetBtn.addEventListener("click", () => {
        if (solved) return;
        window.WB.playSfx("tap");
        pool = shuffleNotSolved(targetChunks);
        placed = [];
        paintBubbles();
      });

      checkBtn.addEventListener("click", () => {
        if (solved) return;
        const attempt = placed.map((x) => x.text).join(" ");
        if (attempt === targetStr) {
          solved = true;
          if (!hadMistake) { score++; combo++; }
          else { score++; combo = 1; }
          window.WB.playSfx("correct"); window.WB.haptic(16); window.WB.recordDailyPractice();
          gameModalBody.querySelector("#spActions").classList.add("hidden");
          fbEl.innerHTML = `
            <div class="quiz-feedback">
              <div style="font-weight:900;color:var(--das);margin-bottom:6px;">✅ Perfekter Satzbau!</div>
              <div style="font-size:0.95rem;margin-bottom:8px;">${window.WB.highlightInExample(item)}</div>
              <div style="display:flex;justify-content:center;">${window.WB.renderGermanWordHtml(item)}</div>
              ${window.WB.renderAnatomyHtml(item)}
            </div>
            <button class="next-q-btn" id="nextSpBtn">${idx + 1 < questions.length ? "Weiter →" : "Ergebnis 🎉"}</button>
          `;
          fbEl.querySelector("#nextSpBtn").addEventListener("click", () => { idx++; renderQ(); });
        } else {
          hadMistake = true; combo = 0; window.WB.playSfx("wrong");
          trayEl.classList.remove("wiggle"); void trayEl.offsetWidth; trayEl.classList.add("wiggle");
          fbEl.innerHTML = `<div class="quiz-feedback" style="color:var(--die);font-weight:700;font-size:0.86rem;">🌱 Fast! Tipp: Der Satz beginnt mit <strong>„${window.WB.escapeHtml(targetChunks[0])}…“</strong></div>`;
        }
      });

      paintBubbles();
    }

    gameModal.classList.remove("hidden");
    renderQ();
  }

  /* =========================================================
     9. WIRE UP & BOOTSTRAP
     ========================================================= */
  document.querySelectorAll("#gameLevelRow .chip").forEach((chip) => {
    chip.addEventListener("click", () => {
      window.WB.playSfx("tap");
      document.querySelectorAll("#gameLevelRow .chip").forEach((c) => c.classList.toggle("active", c === chip));
      gameLevelFilter = chip.dataset.glvl;
    });
  });

  document.getElementById("launchClozeBtn").addEventListener("click", startClozeGame);
  document.getElementById("launchGenderBtn").addEventListener("click", startGenderGame);
  document.getElementById("launchListenBtn").addEventListener("click", startListenGame);
  document.getElementById("launchSentenceBtn").addEventListener("click", startSentencePuzzleGame);

  window.initGardenModule = function () {
    syncDailyGardenLifecycle();
  };

  requestAnimationFrame(gardenLoop);
})();