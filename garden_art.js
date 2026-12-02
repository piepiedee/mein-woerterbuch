/* =========================================================
   GARDEN_ART.JS — v3.0 Seasonal Panoramic Pixel Art World
   6 Sky Phases | 4 Seasons + Holidays | 18 Plants & Toys
   10 Cat Personalities | Ducks, Fox, Postman, Rainbow & Bubbles
   ========================================================= */
(function () {
  const WORLD_W = 640;
  const WORLD_H = 260;
  const MEADOW_X = 152;
  const MEADOW_Y = 86;
  const COLS = 9;
  const ROWS = 4;
  const CELL_W = 40;
  const CELL_H = 42;
  const CAT_UNLOCK_COST = 30;
  const FLOWER_TTL_MS = 48 * 3600 * 1000;

  // 10 Collectible High-Res Pixel Cats with Personalities
  const CAT_CATALOG = [
    {
      id: "mimi", name: "Mimi", breed: "Glückskatze", pattern: "calico",
      traitKey: "curious", trait: "Neugierig", traitIco: "🔍",
      base: "#fbf8f2", shade: "#e6ded1", patch1: "#e67e22", patch2: "#3b2c26",
      eye: "#3aa655", nose: "#ff8da1", quote: "Miau! Was blüht denn heute Neues im Garten?",
    },
    {
      id: "nacht", name: "Nacht", breed: "Schwarze Katze", pattern: "solid",
      traitKey: "nocturnal", trait: "Nachtaktiv", traitIco: "🌙",
      base: "#292a32", shade: "#191a20", highlight: "#474b5c",
      eye: "#ffca3a", nose: "#574a52", quote: "Tagsüber schlafe ich — im Mondlicht werde ich wach!",
    },
    {
      id: "schnee", name: "Schnee", breed: "Weiße Katze", pattern: "solid",
      traitKey: "clean", trait: "Sauberkeitsfan", traitIco: "✨",
      base: "#ffffff", shade: "#dfe7f0", highlight: "#ffffff",
      eye: "#48a9f8", nose: "#ffa6b8", quote: "Ich liebe einen makellosen Garten und hohe Plätze!",
    },
    {
      id: "kuerbis", name: "Kürbis", breed: "Rote Tigerkatze", pattern: "tabby",
      traitKey: "foodie", trait: "Verfressen", traitIco: "🐟",
      base: "#f08c3a", shade: "#d16d22", stripe: "#a64a12", belly: "#ffe4c4",
      eye: "#48a842", nose: "#e87a7a", quote: "Wann gibt’s wieder Fisch im Napf?! 🐟",
    },
    {
      id: "nebel", name: "Nebel", breed: "Russisch Blau", pattern: "solid",
      traitKey: "dreamer", trait: "Träumer", traitIco: "☁️",
      base: "#8a99ad", shade: "#6b798c", highlight: "#aebcd0",
      eye: "#4ce08a", nose: "#596370", quote: "Auf der Holzbank lässt es sich wunderbar träumen…",
    },
    {
      id: "keks", name: "Keks", breed: "Siamkatze", pattern: "siamese",
      traitKey: "social", trait: "Gesellig", traitIco: "💞",
      base: "#f5e8d3", shade: "#dfd0b6", point: "#4e3629",
      eye: "#3b9eff", nose: "#3d281d", quote: "Zusammen schnurrt es sich doch doppelt so schön!",
    },
    {
      id: "soeckchen", name: "Söckchen", breed: "Tuxedo-Katze", pattern: "tuxedo",
      traitKey: "playful", trait: "Verspielt", traitIco: "🧶",
      base: "#262830", shade: "#16181e", white: "#ffffff",
      eye: "#88d95b", nose: "#ff9eb2", quote: "Wo ist das Wollknäuel?! Zeit für Action!",
    },
    {
      id: "punkt", name: "Punkt", breed: "Kuhkatze", pattern: "cow",
      traitKey: "hunter", trait: "Jäger", traitIco: "🎯",
      base: "#ffffff", shade: "#e3e6ec", spot: "#2b2d36",
      eye: "#f0a830", nose: "#ff9cb0", quote: "Psst! Ich beobachte gerade die Koi und Enten!",
    },
    {
      id: "zimt", name: "Zimt", breed: "Braune Tabby", pattern: "tabby",
      traitKey: "nature", trait: "Naturfreund", traitIco: "🌿",
      base: "#a6754e", shade: "#825735", stripe: "#4d3019", belly: "#e3cbb3",
      eye: "#e6b84c", nose: "#9e5c5c", quote: "Unter dem Kirschbaum duftet es himmlisch!",
    },
    {
      id: "mochi", name: "Mochi", breed: "Pastell-Calico", pattern: "calico",
      traitKey: "cuddly", trait: "Kuschelig", traitIco: "🤗",
      base: "#fffaf5", shade: "#ebe2d8", patch1: "#f5b095", patch2: "#9fa3b8",
      eye: "#5bc0be", nose: "#ff9eb5", quote: "Tippe irgendwo hin — ich komme gern zu dir!",
    },
  ];

  // 18 Plants, Trees & Cozy Toys/Decor
  const GARDEN_CATALOG = [
    { type: "daisy", name: "Gänseblümchen", ico: "🌼", cost: 1, levelPref: "A1", isPlant: true, isFlower: true },
    { type: "tulip", name: "Tulpe", ico: "🌷", cost: 1, levelPref: "A2", isPlant: true, isFlower: true },
    { type: "sunflower", name: "Sonnenblume", ico: "🌻", cost: 1, levelPref: "B1", isPlant: true, isFlower: true },
    { type: "lavender", name: "Lavendel", ico: "🪻", cost: 2, levelPref: "A2", isPlant: true, isFlower: true },
    { type: "rose", name: "Rose", ico: "🌹", cost: 2, levelPref: "STAR", isPlant: true, isFlower: true },
    { type: "pumpkin", name: "Kürbis", ico: "🎃", cost: 2, levelPref: "B1", isPlant: true, isFlower: true },
    { type: "cherry", name: "Kirschbaum", ico: "🌸", cost: 3, levelPref: "STAR", isPlant: true, isFlower: false },
    { type: "pine", name: "Winter-Tanne", ico: "🎄", cost: 3, levelPref: "A1", isPlant: true, isFlower: false },
    { type: "box", name: "Karton", ico: "📦", cost: 2, isPlant: false, isFlower: false, isToy: true },
    { type: "yarn", name: "Wollknäuel", ico: "🧶", cost: 2, isPlant: false, isFlower: false, isToy: true },
    { type: "cattree", name: "Katzenbaum", ico: "🌳", cost: 3, isPlant: false, isFlower: false, isToy: true },
    { type: "cushion", name: "Kuschelbett", ico: "🛏️", cost: 2, isPlant: false, isFlower: false, isToy: true },
    { type: "bowl", name: "Futternapf", ico: "🐟", cost: 2, isPlant: false, isFlower: false, isToy: true },
    { type: "fountain", name: "Trinkbrunnen", ico: "🌊", cost: 3, isPlant: false, isFlower: false, isToy: true },
    { type: "lantern", name: "Laterne", ico: "🏮", cost: 2, isPlant: false, isFlower: false },
    { type: "birdbath", name: "Vogeltränke", ico: "⛲", cost: 3, isPlant: false, isFlower: false },
    { type: "bench", name: "Holzbank", ico: "🪑", cost: 2, isPlant: false, isFlower: false },
    { type: "mushroom", name: "Glückspilze", ico: "🍄", cost: 1, isPlant: false, isFlower: false },
  ];

  const stars = Array.from({ length: 48 }, (_, i) => ({
    x: (i * 43 + 11) % (WORLD_W - 16) + 8,
    y: (i * 19 + 5) % 56 + 4,
    phase: i * 0.85,
  }));

  const raindrops = Array.from({ length: 52 }, (_, i) => ({
    x: (i * 31) % 540,
    y: (i * 17) % WORLD_H,
    speed: 145 + (i % 4) * 20,
  }));

  const snowflakes = Array.from({ length: 42 }, (_, i) => ({
    x: (i * 29) % 540,
    y: (i * 21) % WORLD_H,
    speed: 22 + (i % 3) * 8,
    phase: i * 0.7,
  }));

  const autumnLeaves = Array.from({ length: 20 }, (_, i) => ({
    x: (i * 37) % WORLD_W,
    y: (i * 23) % WORLD_H,
    sx: 12 + (i % 4) * 3,
    sy: 14 + (i % 3) * 4,
    color: i % 3 === 0 ? "#e67e22" : i % 3 === 1 ? "#d94e34" : "#f1c40f",
    phase: i * 1.1,
  }));

  function R(ctx, x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(Math.floor(x), Math.floor(y), Math.floor(w), Math.floor(h));
  }

  function resolveSeasonAndHoliday(seasonMode, dateObj) {
    if (seasonMode === "spring") return { season: "spring", seasonLabel: "🌸 Frühling", holiday: "easter" };
    if (seasonMode === "summer") return { season: "summer", seasonLabel: "☀️ Sommer", holiday: "" };
    if (seasonMode === "autumn") return { season: "autumn", seasonLabel: "🍂 Herbst", holiday: "" };
    if (seasonMode === "halloween") return { season: "autumn", seasonLabel: "🎃 Halloween", holiday: "halloween" };
    if (seasonMode === "winter") return { season: "winter", seasonLabel: "❄️ Winter", holiday: "" };
    if (seasonMode === "xmas") return { season: "winter", seasonLabel: "🎄 Weihnachten", holiday: "xmas" };

    const m = dateObj.getMonth() + 1;
    const d = dateObj.getDate();
    let season = "autumn";
    let seasonLabel = "🍂 Herbst";
    if (m >= 3 && m <= 5) { season = "spring"; seasonLabel = "🌸 Frühling"; }
    else if (m >= 6 && m <= 8) { season = "summer"; seasonLabel = "☀️ Sommer"; }
    else if (m >= 9 && m <= 11) { season = "autumn"; seasonLabel = "🍂 Herbst"; }
    else { season = "winter"; seasonLabel = "❄️ Winter"; }

    let holiday = "";
    if (m === 2 && d === 14) { holiday = "valentine"; seasonLabel = "💘 Valentinstag"; }
    else if ((m === 3 && d >= 25) || (m === 4 && d <= 20)) { holiday = "easter"; }
    else if ((m === 10 && d >= 27) || (m === 11 && d <= 2)) { holiday = "halloween"; seasonLabel = "🎃 Halloween"; }
    else if (m === 12 && d >= 20 && d <= 26) { holiday = "xmas"; seasonLabel = "🎄 Weihnachten"; }
    else if ((m === 12 && d === 31) || (m === 1 && d <= 2)) { holiday = "newyear"; seasonLabel = "🎆 Silvester"; }

    return { season, seasonLabel, holiday };
  }

  function resolveEnvironment(weatherMode, isDarkTheme, seasonMode = "auto", nowDate = new Date()) {
    const { season, seasonLabel, holiday } = resolveSeasonAndHoliday(seasonMode, nowDate);
    let phase = "day";
    let raining = false;
    let label = "☀️ Es ist sonnig";

    if (weatherMode === "rain") { phase = isDarkTheme ? "twilight" : "day"; raining = true; label = season === "winter" ? "🌨️ Es schneit leicht" : "🌧️ Es regnet leicht"; }
    else if (weatherMode === "dawn") { phase = "dawn"; label = "🌄 Morgendämmerung"; }
    else if (weatherMode === "morning") { phase = "morning"; label = "🌅 Guten Morgen!"; }
    else if (weatherMode === "day") { phase = "day"; label = "☀️ Es ist sonnig"; }
    else if (weatherMode === "sunset") { phase = "sunset"; label = "🌇 Goldene Stunde"; }
    else if (weatherMode === "twilight") { phase = "twilight"; label = "🌆 Abenddämmerung"; }
    else if (weatherMode === "night") { phase = "night"; label = "🌌 Eine klare Nacht"; }
    else if (isDarkTheme) {
      phase = "night"; label = "🌌 Eine klare Nacht";
    } else {
      const hr = nowDate.getHours();
      if (hr >= 5 && hr < 7) { phase = "dawn"; label = "🌄 Morgendämmerung"; }
      else if (hr >= 7 && hr < 11) { phase = "morning"; label = "🌅 Guten Morgen!"; }
      else if (hr >= 11 && hr < 16) { phase = "day"; label = "☀️ Es ist sonnig"; }
      else if (hr >= 16 && hr < 19) { phase = "sunset"; label = "🌇 Goldene Stunde"; }
      else if (hr >= 19 && hr < 21) { phase = "twilight"; label = "🌆 Abenddämmerung"; }
      else { phase = "night"; label = "🌌 Eine klare Nacht"; }
    }

    return { phase, raining, label, season, seasonLabel, holiday };
  }

  /* =========================================================
     1. 9-POSE HIGH-RES PIXEL CAT PAINTER
     ========================================================= */
  function drawPixelCat(ctx, cx, cy, catInfo, opts = {}) {
    const {
      facing = 1, mode = "sit", frame = 0, mood = "happy",
      hopY = 0, blinking = false, time = 0, scale = 1,
    } = opts;

    ctx.save();
    ctx.translate(Math.round(cx), Math.round(cy - hopY));
    ctx.scale(scale * facing, scale);

    const base = catInfo.base;
    const shade = catInfo.shade || base;
    const outline = "#241b18";
    const pawCol = catInfo.white || catInfo.point || base;

    if (mode === "in_box") {
      const peek = Math.round(Math.sin(time * 2.0) * 0.8);
      const hy = -10 + peek;
      R(ctx, -5, hy, 11, 8, outline);
      R(ctx, -4, hy + 1, 9, 6, base);
      R(ctx, -5, hy - 3, 4, 4, outline);
      R(ctx, -4, hy - 2, 2, 3, catInfo.point || catInfo.patch1 || base);
      R(ctx, -3, hy - 1, 1, 2, "#ffb3c6");
      R(ctx, 2, hy - 3, 4, 4, outline);
      R(ctx, 3, hy - 2, 2, 3, catInfo.point || catInfo.patch2 || catInfo.spot || base);
      R(ctx, 3, hy - 1, 1, 2, "#ffb3c6");
      if (catInfo.pattern === "calico") { R(ctx, -4, hy + 1, 4, 3, catInfo.patch1); R(ctx, 2, hy + 1, 3, 3, catInfo.patch2); }
      else if (catInfo.pattern === "siamese") R(ctx, -2, hy + 3, 6, 4, catInfo.point);
      else if (catInfo.pattern === "tabby") { R(ctx, -1, hy + 1, 1, 2, catInfo.stripe); R(ctx, 1, hy + 1, 1, 2, catInfo.stripe); }
      if (blinking) { R(ctx, -2, hy + 4, 2, 1, outline); R(ctx, 2, hy + 4, 2, 1, outline); }
      else {
        R(ctx, -2, hy + 3, 2, 2, catInfo.eye); R(ctx, 2, hy + 3, 2, 2, catInfo.eye);
        R(ctx, -1, hy + 3, 1, 1, "#ffffff");    R(ctx, 3, hy + 3, 1, 1, "#ffffff");
      }
      R(ctx, 0, hy + 5, 2, 1, catInfo.nose);
      R(ctx, -5, -2, 3, 3, outline); R(ctx, -4, -1, 2, 2, pawCol);
      R(ctx, 3, -2, 3, 3, outline);  R(ctx, 4, -1, 2, 2, pawCol);
      ctx.restore();
      return;
    }

    if (mode !== "on_tree") {
      ctx.fillStyle = "rgba(24, 34, 20, 0.24)";
      ctx.fillRect(-9, 6 + hopY * 0.35, 18, 4);
    }

    if (mode === "sleep" || mode === "on_tree") {
      const breath = Math.sin(time * 1.9 + cx) > 0.4 ? -1 : 0;
      R(ctx, -9, -1 + breath, 18, 8 - breath, outline);
      R(ctx, -8, 0 + breath, 16, 6 - breath, base);
      R(ctx, -7, 4, 14, 2, shade);
      R(ctx, -9, -4, 9, 7, outline);
      R(ctx, -8, -3, 7, 5, base);
      R(ctx, -8, -6, 3, 3, outline); R(ctx, -7, -5, 1, 2, catInfo.point || catInfo.patch1 || base);
      R(ctx, -3, -6, 3, 3, outline); R(ctx, -2, -5, 1, 2, catInfo.point || catInfo.patch2 || base);
      if (catInfo.pattern === "calico") { R(ctx, 0, 0 + breath, 5, 3, catInfo.patch1); R(ctx, 4, 2, 4, 3, catInfo.patch2); }
      else if (catInfo.pattern === "tabby") { R(ctx, 0, 0 + breath, 2, 4, catInfo.stripe); R(ctx, 4, 0 + breath, 2, 4, catInfo.stripe); }
      else if (catInfo.pattern === "cow") R(ctx, 1, 0 + breath, 5, 4, catInfo.spot);
      else if (catInfo.pattern === "siamese") { R(ctx, -8, -2, 4, 3, catInfo.point); R(ctx, 6, 1, 3, 3, catInfo.point); }
      R(ctx, -7, -1, 2, 1, outline);
      R(ctx, -4, -1, 2, 1, outline);
      R(ctx, 5, 4, 4, 2, catInfo.point || catInfo.patch2 || shade);
      ctx.restore();
      const zBob = Math.sin(time * 2.2) * 2;
      ctx.fillStyle = "rgba(255,255,255,0.88)";
      ctx.font = "bold 7px sans-serif";
      ctx.fillText("zZ", Math.round(cx + 6), Math.round(cy - 10 + zBob));
      return;
    }

    const tailFreq = mood === "cranky" || mode === "watch" ? 11 : 3.8;
    const wag = Math.round(Math.sin(time * tailFreq) * 2);
    const tailCol = catInfo.point || catInfo.patch2 || catInfo.stripe || base;
    const crouchY = mode === "watch" ? 2 : 0;

    R(ctx, -11, -3 + wag + crouchY, 4, 3, outline);
    R(ctx, -10, -2 + wag + crouchY, 3, 2, tailCol);
    R(ctx, -9, crouchY, 3, 4, outline);
    R(ctx, -8, crouchY, 2, 3, tailCol);

    const walkBob = mode === "walk" ? (frame % 2 === 0 ? 0 : -1) : 0;
    const bodyY = walkBob + crouchY;
    R(ctx, -7, -1 + bodyY, 14, 8 - (mode === "watch" ? 1 : 0), outline);
    R(ctx, -6, bodyY, 12, 6 - (mode === "watch" ? 1 : 0), base);
    R(ctx, -6, 4 + bodyY - (mode === "watch" ? 1 : 0), 12, 2, shade);

    if (catInfo.pattern === "calico") { R(ctx, -5, bodyY, 5, 4, catInfo.patch1); R(ctx, 1, 1 + bodyY, 4, 3, catInfo.patch2); }
    else if (catInfo.pattern === "tabby") {
      R(ctx, -4, bodyY, 2, 4, catInfo.stripe); R(ctx, 0, bodyY, 2, 4, catInfo.stripe);
      R(ctx, 3, 1 + bodyY, 2, 3, catInfo.stripe); R(ctx, -2, 4 + bodyY, 6, 2, catInfo.belly);
    } else if (catInfo.pattern === "tuxedo") R(ctx, 1, 2 + bodyY, 4, 4, catInfo.white);
    else if (catInfo.pattern === "cow") { R(ctx, -5, bodyY, 4, 4, catInfo.spot); R(ctx, 1, 2 + bodyY, 3, 3, catInfo.spot); }
    else if (catInfo.pattern === "solid" && catInfo.highlight) R(ctx, -4, 1 + bodyY, 5, 1, catInfo.highlight);

    const stepL = mode === "walk" ? (frame % 2 === 0 ? 1 : -1) : 0;
    R(ctx, -6 + stepL, 6, 3, 3, outline); R(ctx, -5 + stepL, 6, 2, 2, pawCol);
    if (mode !== "groom") {
      R(ctx, 3 - stepL, 6, 3, 3, outline); R(ctx, 4 - stepL, 6, 2, 2, pawCol);
    }

    const eatDip = mode === "eat" ? (Math.sin(time * 11) > 0 ? 3 : 1) : 0;
    const hy = -9 + bodyY + eatDip;
    R(ctx, -2, hy, 11, 9, outline);
    R(ctx, -1, hy + 1, 9, 7, base);
    R(ctx, -1, hy + 6, 9, 2, shade);

    const earDrop = mode === "watch" ? 1 : 0;
    R(ctx, -2, hy - 3 + earDrop, 4, 4 - earDrop, outline);
    R(ctx, -1, hy - 2 + earDrop, 2, 3 - earDrop, catInfo.point || catInfo.patch1 || base);
    R(ctx, 0, hy - 1 + earDrop, 1, 2 - earDrop, "#ffb3c6");
    R(ctx, 5, hy - 3 + earDrop, 4, 4 - earDrop, outline);
    R(ctx, 6, hy - 2 + earDrop, 2, 3 - earDrop, catInfo.point || catInfo.patch2 || catInfo.spot || base);
    R(ctx, 6, hy - 1 + earDrop, 1, 2 - earDrop, "#ffb3c6");

    if (catInfo.pattern === "calico") { R(ctx, -1, hy + 1, 4, 3, catInfo.patch1); R(ctx, 5, hy + 1, 3, 3, catInfo.patch2); }
    else if (catInfo.pattern === "tabby") { R(ctx, 2, hy + 1, 1, 2, catInfo.stripe); R(ctx, 4, hy + 1, 1, 2, catInfo.stripe); }
    else if (catInfo.pattern === "siamese") R(ctx, 1, hy + 3, 6, 4, catInfo.point);
    else if (catInfo.pattern === "tuxedo") R(ctx, 1, hy + 5, 6, 3, catInfo.white);
    else if (catInfo.pattern === "cow") R(ctx, 5, hy + 1, 3, 3, catInfo.spot);

    if (blinking || mode === "play" || mode === "eat" || mode === "groom") {
      R(ctx, 1, hy + 4, 2, 1, outline);
      R(ctx, 5, hy + 4, 2, 1, outline);
    } else {
      R(ctx, 1, hy + 3, 2, 2, catInfo.eye); R(ctx, 5, hy + 3, 2, 2, catInfo.eye);
      R(ctx, 2, hy + 3, 1, 1, "#ffffff");   R(ctx, 6, hy + 3, 1, 1, "#ffffff");
    }

    if (mood === "cranky") {
      R(ctx, 1, hy + 2, 2, 1, outline); R(ctx, 5, hy + 2, 2, 1, outline); R(ctx, 3, hy + 3, 2, 1, outline);
    }

    R(ctx, 3, hy + 5, 2, 1, catInfo.nose);
    ctx.fillStyle = "rgba(36, 27, 24, 0.45)";
    ctx.fillRect(8, hy + 5, 2, 1);
    ctx.fillRect(-2, hy + 5, 2, 1);

    if (mode === "groom") {
      const lick = Math.round(Math.sin(time * 7) * 1.5);
      R(ctx, 5, hy + 4 + lick, 4, 3, outline);
      R(ctx, 6, hy + 5 + lick, 2, 2, pawCol);
    }

    ctx.restore();

    if (mood === "cranky") {
      const pulse = Math.sin(time * 7) > 0 ? 1 : 0;
      R(ctx, cx + 6, cy - 17 - pulse, 5, 5, "#ff4d5a");
      R(ctx, cx + 7, cy - 16 - pulse, 3, 1, "#ffffff");
      R(ctx, cx + 8, cy - 17 - pulse, 1, 3, "#ffffff");
    } else if (mood === "ecstatic") {
      const sp = Math.sin(time * 4 + cx) * 2;
      R(ctx, cx - 10, cy - 14 + sp, 2, 2, "#ffe066");
      R(ctx, cx + 9, cy - 16 - sp, 2, 2, "#fff5b8");
    } else if (mood === "hungry" && Math.sin(time * 0.9 + cx) > 0.6) {
      R(ctx, cx - 6, cy - 23, 12, 8, "#ffffff");
      ctx.strokeStyle = "#6b5540";
      ctx.lineWidth = 1;
      ctx.strokeRect(Math.floor(cx - 6) + 0.5, Math.floor(cy - 23) + 0.5, 11, 7);
      R(ctx, cx - 3, cy - 20, 5, 2, "#3b93e0");
      R(ctx, cx + 2, cy - 21, 2, 4, "#3b93e0");
    }
  }

  /* =========================================================
     2. FLOWERS, TREES, NEW ASSETS, THIRST DROPS & ROLLING YARN
     ========================================================= */
  function drawGardenPlot(ctx, col, row, plot, time, env, stateObj) {
    const cx = MEADOW_X + col * CELL_W + CELL_W / 2;
    const by = MEADOW_Y + row * CELL_H + CELL_H - 7;
    const isDark = env.phase === "night" || env.phase === "twilight" || env.phase === "sunset";
    const sway = plot.isPlant ? Math.round(Math.sin(time * 2.1 + col * 1.2 + row) * 1.2) : 0;

    ctx.fillStyle = "rgba(25, 45, 20, 0.22)";
    ctx.fillRect(cx - 11, by - 2, 22, 4);

    if (plot.isPlant && plot.wilted) {
      R(ctx, cx - 2, by - 9, 4, 9, "#7d7440");
      R(ctx, cx - 6, by - 6, 4, 2, "#8f8349");
      R(ctx, cx + 2, by - 11, 5, 4, "#a86b58");
      R(ctx, cx + 4, by - 8, 4, 3, "#8a5242");
      const bob = Math.round(Math.sin(time * 5 + col) * 1);
      R(ctx, cx - 2, by - 21 + bob, 4, 6, "#ff5c6a");
      R(ctx, cx - 2, by - 14 + bob, 4, 2, "#ff5c6a");
      return;
    }

    switch (plot.type) {
      case "daisy":
        for (const [dx, dy] of [[-8, -14], [0, -19], [8, -13]]) {
          R(ctx, cx + dx, by + dy + 4, 2, -dy - 4, "#3c8c30");
          R(ctx, cx + dx - 3 + sway, by + dy, 8, 2, "#ffffff");
          R(ctx, cx + dx - 1 + sway, by + dy - 2, 4, 6, "#ffffff");
          R(ctx, cx + dx + sway, by + dy, 2, 2, "#ffd53d");
        }
        break;
      case "tulip":
        for (const [dx, dy, c1, c2] of [[-7, -15, "#e84a5f", "#ff7588"], [1, -20, "#ff6b6b", "#ff9e9e"], [8, -14, "#f0932b", "#ffbe76"]]) {
          R(ctx, cx + dx, by + dy + 5, 2, -dy - 5, "#36822b");
          R(ctx, cx + dx - 3, by - 7, 3, 5, "#5ab848");
          R(ctx, cx + dx - 2 + sway, by + dy, 6, 6, c1);
          R(ctx, cx + dx - 2 + sway, by + dy - 2, 2, 2, c2);
          R(ctx, cx + dx + 2 + sway, by + dy - 2, 2, 2, c2);
          R(ctx, cx + dx + sway, by + dy + 1, 2, 3, c2);
        }
        break;
      case "sunflower":
        R(ctx, cx - 1, by - 22, 3, 22, "#357d29");
        R(ctx, cx - 8, by - 11, 7, 3, "#58b847");
        R(ctx, cx + 2, by - 14, 7, 3, "#6bd156");
        R(ctx, cx - 8 + sway, by - 28, 17, 12, "#f5b82e");
        R(ctx, cx - 6 + sway, by - 30, 13, 16, "#ffe047");
        R(ctx, cx - 3 + sway, by - 26, 7, 7, "#5c3618");
        break;
      case "lavender":
        for (const [dx, dy] of [[-7, -18], [-1, -23], [6, -17]]) {
          R(ctx, cx + dx, by + dy + 8, 2, -dy - 8, "#4c8a47");
          R(ctx, cx + dx - 1 + sway, by + dy, 4, 10, "#8e62d4");
          R(ctx, cx + dx + sway, by + dy - 2, 2, 7, "#b992f5");
        }
        break;
      case "rose":
        R(ctx, cx - 10, by - 14, 20, 12, "#2f6e27");
        R(ctx, cx - 8, by - 18, 16, 12, "#449639");
        for (const [dx, dy] of [[-6, -16], [2, -18], [5, -11], [-2, -10]]) {
          R(ctx, cx + dx + sway, by + dy, 5, 4, "#c92a42");
          R(ctx, cx + dx + 1 + sway, by + dy + 1, 2, 2, "#ff6b81");
        }
        break;
      case "pumpkin":
        R(ctx, cx - 1, by - 17, 3, 5, "#3a7d2c");
        R(ctx, cx - 9, by - 12, 18, 11, "#d96b1f");
        R(ctx, cx - 7, by - 13, 14, 12, "#f0852e");
        R(ctx, cx - 3, by - 13, 6, 12, "#ff9e42");
        if (isDark || env.holiday === "halloween") {
          R(ctx, cx - 5, by - 9, 3, 2, "#ffe66d");
          R(ctx, cx + 2, by - 9, 3, 2, "#ffe66d");
          R(ctx, cx - 4, by - 5, 8, 2, "#ffe66d");
        }
        break;
      case "cherry":
        ctx.fillStyle = "rgba(25, 45, 25, 0.16)";
        ctx.fillRect(cx - 16, by - 3, 32, 6);
        R(ctx, cx - 3, by - 15, 6, 15, "#6e4226");
        R(ctx, cx - 2, by - 15, 2, 15, "#8f5936");
        R(ctx, cx - 7, by - 2, 14, 3, "#54311b");
        R(ctx, cx - 15 + sway, by - 29, 30, 16, env.season === "autumn" ? "#d96b27" : "#e87ea1");
        R(ctx, cx - 13 + sway, by - 34, 26, 17, env.season === "autumn" ? "#f0932b" : "#ffa8c5");
        R(ctx, cx - 8 + sway, by - 36, 16, 11, env.season === "autumn" ? "#ffbe55" : "#ffd4e4");
        if (env.season === "winter") R(ctx, cx - 10 + sway, by - 35, 20, 4, "#ffffff");
        break;
      case "pine": {
        R(ctx, cx - 3, by - 8, 6, 8, "#5e3a1f");
        R(ctx, cx - 13, by - 14, 26, 7, "#1e6338");
        R(ctx, cx - 10, by - 21, 20, 8, "#267a45");
        R(ctx, cx - 6, by - 28, 12, 8, "#2f9454");
        R(ctx, cx - 2, by - 33, 4, 6, "#39ad64");
        if (env.season === "winter") {
          R(ctx, cx - 12, by - 14, 6, 2, "#ffffff");
          R(ctx, cx + 4, by - 21, 6, 2, "#ffffff");
          R(ctx, cx - 2, by - 33, 4, 2, "#ffffff");
        }
        if (env.holiday === "xmas" || isDark) {
          const blink = Math.floor(time * 2.5 + col) % 2 === 0;
          R(ctx, cx - 7, by - 12, 2, 2, blink ? "#ff5252" : "#ffd740");
          R(ctx, cx + 5, by - 18, 2, 2, blink ? "#40c4ff" : "#ff5252");
          R(ctx, cx - 2, by - 25, 2, 2, blink ? "#ffd740" : "#69f0ae");
          R(ctx, cx - 1, by - 36, 3, 3, "#ffe066");
        }
        break;
      }
      case "box":
        R(ctx, cx - 11, by - 14, 22, 14, "#6e4726");
        R(ctx, cx - 10, by - 13, 20, 12, "#d4a96a");
        R(ctx, cx - 10, by - 6, 20, 5, "#bd9053");
        R(ctx, cx - 10, by - 13, 20, 3, "#9c703c");
        R(ctx, cx - 14, by - 14, 4, 4, "#e3bc81");
        R(ctx, cx + 10, by - 14, 4, 4, "#e3bc81");
        R(ctx, cx - 4, by - 8, 8, 4, "#fff8eb");
        break;
      case "yarn":
        R(ctx, cx - 8, by - 6, 16, 6, "#8c5930");
        R(ctx, cx - 7, by - 5, 14, 4, "#c9925c");
        R(ctx, cx - 6, by - 6, 12, 2, "#6e4320");
        break;
      case "cattree":
        R(ctx, cx - 12, by - 4, 24, 4, "#8c5930");
        R(ctx, cx - 2, by - 26, 5, 22, "#d9c29c");
        R(ctx, cx - 11, by - 15, 12, 4, "#b37844");
        R(ctx, cx - 10, by - 16, 10, 2, "#fff3dc");
        R(ctx, cx - 10, by - 28, 21, 5, "#8c5930");
        R(ctx, cx - 9, by - 30, 19, 3, "#ffebd2");
        break;
      case "cushion":
        R(ctx, cx - 13, by - 7, 26, 7, "#9c4158");
        R(ctx, cx - 11, by - 8, 22, 6, "#e87a96");
        R(ctx, cx - 8, by - 7, 16, 4, "#ffb3c6");
        break;
      case "bowl":
        R(ctx, cx - 10, by - 7, 20, 7, "#345980");
        R(ctx, cx - 9, by - 6, 18, 5, "#5998d6");
        R(ctx, cx - 8, by - 7, 16, 3, "#d9e9f7");
        if ((stateObj.bowlFood || 0) > 0) {
          R(ctx, cx - 6, by - 9, 12, 3, "#e68a3e");
          R(ctx, cx - 4, by - 11, 8, 3, "#f5aa56");
          R(ctx, cx - 2, by - 10, 4, 2, "#58b4eb");
        }
        break;
      case "fountain": {
        R(ctx, cx - 11, by - 7, 22, 7, "#3c7ea6");
        R(ctx, cx - 9, by - 8, 18, 4, "#66c2f5");
        R(ctx, cx - 4, by - 14, 8, 7, "#529ec9");
        const sp = Math.floor(time * 6) % 2;
        R(ctx, cx - 1, by - 18 - sp, 2, 4 + sp, "#d9f4ff");
        R(ctx, cx - 4, by - 15 + sp, 2, 2, "#b3e5fc");
        R(ctx, cx + 2, by - 15 + sp, 2, 2, "#b3e5fc");
        break;
      }
      case "mushroom":
        R(ctx, cx - 6, by - 8, 4, 8, "#f5ead6");
        R(ctx, cx - 10, by - 14, 12, 7, "#d93b48");
        R(ctx, cx - 8, by - 16, 8, 3, "#eb525f");
        R(ctx, cx - 7, by - 13, 2, 2, "#ffffff");
        R(ctx, cx - 2, by - 11, 2, 2, "#ffffff");
        R(ctx, cx + 3, by - 6, 3, 6, "#f5ead6");
        R(ctx, cx + 1, by - 10, 8, 5, "#d93b48");
        R(ctx, cx + 4, by - 9, 2, 2, "#ffffff");
        break;
      case "lantern":
        if (isDark) {
          const pulse = 34 + Math.sin(time * 3.5 + col) * 3;
          const grad = ctx.createRadialGradient(cx, by - 17, 3, cx, by - 17, pulse);
          grad.addColorStop(0, "rgba(255, 224, 102, 0.68)");
          grad.addColorStop(0.55, "rgba(255, 190, 70, 0.2)");
          grad.addColorStop(1, "rgba(255, 190, 70, 0)");
          ctx.fillStyle = grad;
          ctx.beginPath(); ctx.arc(cx, by - 17, pulse, 0, Math.PI * 2); ctx.fill();
        }
        R(ctx, cx - 5, by - 3, 10, 3, "#6b7078");
        R(ctx, cx - 2, by - 14, 4, 11, "#8c929c");
        R(ctx, cx - 6, by - 22, 12, 9, "#4d311d");
        R(ctx, cx - 4, by - 20, 8, 6, isDark ? "#fff5b8" : "#ffe694");
        R(ctx, cx - 8, by - 25, 16, 3, "#5e3c24");
        R(ctx, cx - 4, by - 27, 8, 2, "#422918");
        break;
      case "bench":
        R(ctx, cx - 15, by - 15, 30, 5, "#b3733e");
        R(ctx, cx - 15, by - 14, 30, 1, "#d49359");
        R(ctx, cx - 15, by - 9, 30, 4, "#9c6030");
        R(ctx, cx - 14, by - 16, 3, 16, "#59351a");
        R(ctx, cx + 11, by - 16, 3, 16, "#59351a");
        break;
      case "birdbath": {
        const isGold = Boolean(stateObj.achievements && stateObj.achievements.artikel_ass);
        const s1 = isGold ? "#b8861e" : "#8b929c";
        const s2 = isGold ? "#e0b341" : "#a3aab5";
        const s3 = isGold ? "#ffe07d" : "#bcc3cf";
        R(ctx, cx - 7, by - 3, 14, 3, s1);
        R(ctx, cx - 3, by - 13, 6, 10, s2);
        R(ctx, cx - 11, by - 18, 22, 6, s3);
        R(ctx, cx - 9, by - 17, 18, 3, "#66c2f5");
        if (Math.floor(time * 3 + col) % 2 === 0) R(ctx, cx - 4, by - 16, 4, 1, "#ffffff");
        if (Math.sin(time * 0.7 + col * 2) > 0.1) {
          const hop = Math.sin(time * 6) > 0.6 ? -1 : 0;
          R(ctx, cx + 4, by - 22 + hop, 5, 4, "#4aa3e8");
          R(ctx, cx + 3, by - 21 + hop, 2, 1, "#f5b82e");
          R(ctx, cx + 5, by - 21 + hop, 1, 1, "#1e1e1e");
        }
        break;
      }
    }

    // Ebbinghaus Forgetting Curve Thirsty Droplet Indicator on Fading Word Flowers!
    if (plot.isPlant && plot.isFlower && plot.stage >= 2 && plot.isThirsty) {
      const bob = Math.round(Math.sin(time * 4 + col) * 1.5);
      R(ctx, cx + 9, by - 28 + bob, 4, 5, "#3b93e0");
      R(ctx, cx + 10, by - 30 + bob, 2, 2, "#9be0ff");
    }
  }

  function drawRollingYarn(ctx, ball, time) {
    const x = Math.round(ball.x), y = Math.round(ball.y);
    const spin = Math.floor(Math.abs(ball.angle || 0)) % 3;
    ctx.fillStyle = "rgba(25,45,20,0.22)";
    ctx.fillRect(x - 5, y - 1, 10, 3);
    R(ctx, x + 4, y - 2, 5, 1, "#e84a5f");
    R(ctx, x + 8, y - 1 + (Math.sin(time * 5) > 0 ? 0 : -1), 4, 1, "#e84a5f");
    R(ctx, x - 5, y - 8, 10, 8, "#992438");
    R(ctx, x - 4, y - 7, 8, 6, "#e84a5f");
    R(ctx, x - 3 + spin, y - 6, 4, 2, "#ff8799");
    R(ctx, x - 4, y - 3 - (spin % 2), 8, 1, "#b8293d");
  }

  function drawMess(ctx, mess, time) {
    const x = mess.x, y = mess.y;
    if (mess.kind === "poop") {
      R(ctx, x - 5, y, 10, 3, "#5c381c");
      R(ctx, x - 4, y - 3, 8, 3, "#784924");
      R(ctx, x - 2, y - 5, 4, 2, "#8f5a30");
      R(ctx, x - 1, y - 7, 2, 2, "#784924");
      const w = Math.sin(time * 6 + x) > 0 ? 1 : 0;
      ctx.fillStyle = "rgba(130, 180, 70, 0.78)";
      ctx.fillRect(x - 3 + w, y - 10, 1, 2);
      ctx.fillRect(x + 2 - w, y - 11, 1, 2);
    } else {
      R(ctx, x - 6, y, 12, 4, "#f5d758");
      R(ctx, x - 4, y - 1, 8, 5, "#ffe46b");
      R(ctx, x - 2, y + 1, 3, 1, "#fff8c4");
    }
  }

  /* =========================================================
     3. KOI POND, DUCK FAMILY, PORCH & NEW WILDLIFE VISITORS
     ========================================================= */
  function drawKoiPondAndBridge(ctx, time, env, stateObj) {
    const isNight = env.phase === "night" || env.phase === "twilight";
    const isSunset = env.phase === "sunset" || env.phase === "dawn";

    R(ctx, 10, 114, 126, 118, isNight ? "#3c474a" : env.season === "winter" ? "#cedbe0" : "#b8ab92");
    R(ctx, 16, 110, 114, 126, isNight ? "#3c474a" : env.season === "winter" ? "#cedbe0" : "#b8ab92");

    const wDeep = isNight ? "#152b45" : isSunset ? "#3f5f87" : "#2f89c4";
    const wMid = isNight ? "#1e4166" : isSunset ? "#5c7ca3" : "#4aa8e0";
    const wLit = isNight ? "#35668f" : isSunset ? "#f5b87a" : "#78cdf5";
    R(ctx, 16, 118, 114, 110, wDeep);
    R(ctx, 20, 115, 106, 116, wMid);

    if (isNight || isSunset) {
      const refCol = isNight ? "rgba(255, 243, 176, 0.36)" : "rgba(255, 185, 115, 0.38)";
      for (let i = 0; i < 5; i++) {
        const rx = 74 + Math.round(Math.sin(time * 2.5 + i * 1.4) * 4);
        R(ctx, rx, 124 + i * 5, 16 - i * 2, 2, refCol);
      }
    }

    for (let i = 0; i < 6; i++) {
      const sx = 28 + ((i * 23 + Math.floor(time * 6)) % 92);
      R(ctx, sx, 126 + i * 16, 8, 2, wLit);
    }

    const hasGoldenKoi = Boolean(stateObj.achievements && stateObj.achievements.master_50);
    const kois = [
      { cx: 56, cy: 146, rx: 24, ry: 12, sp: 0.65, ph: 0, c1: "#ff6b35", c2: "#ffffff" },
      { cx: 88, cy: 196, rx: 26, ry: 14, sp: -0.5, ph: 2.2, c1: "#ffffff", c2: "#e84a5f" },
    ];
    if (hasGoldenKoi) kois.push({ cx: 70, cy: 170, rx: 32, ry: 18, sp: 0.78, ph: 4.1, c1: "#ffd700", c2: "#fff4a3" });

    for (const k of kois) {
      const ang = time * k.sp + k.ph;
      const kx = Math.round(k.cx + Math.cos(ang) * k.rx);
      const ky = Math.round(k.cy + Math.sin(ang) * k.ry);
      const dir = -Math.sin(ang) * k.sp >= 0 ? 1 : -1;
      const tailWag = Math.sin(time * 9 + k.ph) > 0 ? 1 : -1;
      R(ctx, kx - 4, ky - 2, 8, 4, k.c1);
      R(ctx, kx - 1, ky - 2, 3, 3, k.c2);
      R(ctx, kx - dir * 6, ky - 1 + tailWag, 3, 2, k.c1);
    }

    // Swimming Pond Duck Family (Unlocked via Teich-Freund OR Sunny Spring/Summer Visit)
    if (stateObj.duck && stateObj.duck.active && !isNight) {
      const d = stateObj.duck;
      const drawDuck = (dx, dy, f, isBaby) => {
        ctx.save();
        ctx.translate(Math.round(dx), Math.round(dy));
        ctx.scale(f, 1);
        if (isBaby) {
          R(ctx, -3, -2, 5, 3, "#ffe047");
          R(ctx, 1, -4, 3, 3, "#ffe047");
          R(ctx, 4, -3, 2, 1, "#f58220");
          R(ctx, 3, -3, 1, 1, "#1e1e1e");
        } else {
          R(ctx, -5, -3, 9, 4, "#ffffff");
          R(ctx, 2, -7, 4, 5, "#287d4b");
          R(ctx, 6, -5, 3, 2, "#f5a623");
          R(ctx, 4, -6, 1, 1, "#1e1e1e");
          R(ctx, -6, -4, 3, 2, "#d8e0e8");
        }
        ctx.restore();
      };
      drawDuck(d.x, d.y, d.facing, false);
      drawDuck(d.x - d.facing * 12, d.y + 2, d.facing, true);
      drawDuck(d.x - d.facing * 20, d.y - 1, d.facing, true);
    }

    for (const [px, py] of [[34, 134], [104, 132], [44, 208]]) {
      R(ctx, px - 7, py - 4, 14, 8, isNight ? "#1f5732" : "#3fa64b");
      R(ctx, px - 5, py - 5, 10, 10, isNight ? "#296e40" : "#56c45c");
      R(ctx, px + 3, py - 1, 4, 2, wMid);
    }
    R(ctx, 42, 204, 5, 4, "#ff8fb1");
    R(ctx, 43, 203, 3, 2, "#ffd4e4");

    const frog = stateObj.frog || { hop: 0, ducking: false };
    if (!frog.ducking) {
      const fx = 34, fy = Math.round(132 - (frog.hop || 0));
      R(ctx, fx - 4, fy - 4, 8, 5, "#42b84a");
      R(ctx, fx - 3, fy - 6, 2, 2, "#ffffff");
      R(ctx, fx + 1, fy - 6, 2, 2, "#ffffff");
      R(ctx, fx - 3, fy - 6, 1, 1, "#1e1e1e");
      R(ctx, fx + 1, fy - 6, 1, 1, "#1e1e1e");
    } else {
      ctx.strokeStyle = "rgba(255,255,255,0.6)";
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.ellipse(34, 134, 6 + (time * 8) % 6, 3, 0, 0, Math.PI * 2); ctx.stroke();
    }

    // Wooden Footbridge
    R(ctx, 4, 166, 142, 16, "#784924");
    for (let bx = 8; bx < 142; bx += 8) {
      R(ctx, bx, 167, 6, 14, "#b87a46");
      R(ctx, bx, 167, 6, 2, "#d49a66");
    }
    R(ctx, 6, 159, 138, 3, "#8f582c");
    for (let px = 12; px <= 136; px += 24) {
      R(ctx, px, 157, 4, 11, "#633a1a");
      R(ctx, px, 180, 4, 6, "#633a1a");
    }

    if (!isNight && !env.raining && stateObj.dragonflies) {
      for (const df of stateObj.dragonflies) {
        const dx = Math.round(df.x), dy = Math.round(df.y);
        R(ctx, dx - 3, dy, 6, 1, "#38c6f4");
        if (Math.floor(time * 24 + df.phase) % 2 === 0) R(ctx, dx - 1, dy - 2, 2, 5, "rgba(220,248,255,0.85)");
      }
    }

    if (env.raining && env.season !== "winter") {
      const r1 = (time * 24) % 14;
      ctx.strokeStyle = "rgba(255,255,255,0.45)"; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.ellipse(62, 142, r1, r1 * 0.45, 0, 0, Math.PI * 2); ctx.stroke();
      const r2 = (time * 24 + 7) % 14;
      ctx.beginPath(); ctx.ellipse(94, 206, r2, r2 * 0.45, 0, 0, Math.PI * 2); ctx.stroke();
    }
  }

  function drawCatPorch(ctx, time, env) {
    const isDark = env.phase === "night" || env.phase === "twilight" || env.phase === "sunset";
    const px = 524, py = 104;

    R(ctx, px, py + 44, 108, 96, isDark ? "#593c28" : "#b8824f");
    for (let dy = py + 46; dy < py + 138; dy += 8) R(ctx, px + 2, dy, 104, 6, isDark ? "#6e4b32" : "#cf9863");

    // Seasonal Porch Extra: Summer Picnic Rug or Winter Cocoa Mug!
    if (env.season === "summer") {
      R(ctx, px + 8, py + 58, 28, 20, "#ffffff");
      R(ctx, px + 10, py + 60, 10, 8, "#e84a5f");
      R(ctx, px + 24, py + 68, 10, 8, "#e84a5f");
    } else if (env.season === "winter") {
      R(ctx, px + 16, py + 68, 7, 7, "#c93b47");
      R(ctx, px + 18, py + 64 - (Math.floor(time * 3) % 2), 2, 3, "rgba(255,255,255,0.7)");
    }

    R(ctx, px + 26, py + 92, 56, 22, "#8c2f44");
    R(ctx, px + 28, py + 94, 52, 18, "#e36580");
    R(ctx, px + 32, py + 97, 44, 12, "#ff99b0");

    R(ctx, px + 6, py + 24, 7, 116, "#5c361a");
    R(ctx, px + 95, py + 24, 7, 116, "#5c361a");

    R(ctx, px - 6, py + 12, 120, 16, isDark ? "#6e292b" : "#c94642");
    R(ctx, px, py + 2, 108, 12, isDark ? "#823336" : "#de5b57");
    R(ctx, px + 10, py - 6, 88, 10, isDark ? "#591f21" : "#b33834");
    for (let rx = px; rx < px + 108; rx += 12) R(ctx, rx, py + 14, 2, 12, "rgba(0,0,0,0.18)");

    if (env.season === "winter") {
      R(ctx, px, py + 2, 108, 4, "#f0f7ff");
      R(ctx, px + 12, py - 6, 84, 3, "#ffffff");
    }

    R(ctx, px + 8, py + 28, 92, 1, "#3b2414");
    for (let i = 0; i < 6; i++) {
      const lx = px + 16 + i * 15;
      const ly = py + 30 + (i % 2 === 0 ? 1 : 0);
      const bulbCol = env.holiday === "xmas" ? (i % 2 === 0 ? "#ff6b6b" : "#69f0ae") : "#ffe066";
      if (isDark) {
        const glow = 0.55 + 0.45 * Math.sin(time * 3.5 + i);
        ctx.fillStyle = `rgba(255, 224, 102, ${glow * 0.45})`;
        ctx.beginPath(); ctx.arc(lx + 1, ly + 1, 8, 0, Math.PI * 2); ctx.fill();
      }
      R(ctx, lx, ly, 3, 3, isDark && env.holiday !== "xmas" ? "#fff5b8" : bulbCol);
    }
  }

  function drawSeasonProps(ctx, time, env) {
    if (env.season === "winter") {
      // Cozy Snowman near Porch & Meadow edge!
      const sx = 502, sy = 114;
      R(ctx, sx - 8, sy - 6, 16, 12, "#ffffff");
      R(ctx, sx - 6, sy - 16, 12, 10, "#f2f8ff");
      R(ctx, sx - 4, sy - 23, 8, 7, "#ffffff");
      R(ctx, sx - 5, sy - 25, 10, 2, "#2a2b32");
      R(ctx, sx - 3, sy - 30, 6, 5, "#2a2b32");
      R(ctx, sx - 6, sy - 16, 12, 3, "#d93b48");
      R(ctx, sx + 2, sy - 14, 3, 6, "#d93b48");
      R(ctx, sx - 2, sy - 21, 1, 1, "#1e1e1e");
      R(ctx, sx + 1, sy - 21, 1, 1, "#1e1e1e");
      R(ctx, sx, sy - 19, 4, 2, "#f0852e");
    } else if (env.holiday === "easter") {
      // Hidden Painted Easter Eggs
      for (const [ex, ey, c1, c2] of [[168, 232, "#ff8fb1", "#fff5b8"], [330, 106, "#78d6f5", "#ffffff"], [480, 228, "#b992f5", "#ffe066"]]) {
        R(ctx, ex, ey, 5, 6, c1);
        R(ctx, ex + 1, ey - 1, 3, 8, c1);
        R(ctx, ex, ey + 2, 5, 2, c2);
      }
    } else if (env.holiday === "halloween" || env.season === "autumn") {
      // Porch Pumpkin
      const px = 512, py = 230;
      R(ctx, px - 6, py - 8, 12, 8, "#e67322");
      R(ctx, px - 1, py - 11, 2, 3, "#3a7d2c");
      if (env.holiday === "halloween") {
        R(ctx, px - 3, py - 6, 2, 2, "#ffe66d");
        R(ctx, px + 1, py - 6, 2, 2, "#ffe66d");
        R(ctx, px - 3, py - 3, 6, 1, "#ffe66d");
      }
    }
  }

  function drawBunny(ctx, bn, time) {
    const hop = bn.mode === "nibble" ? 0 : Math.abs(Math.sin(time * (bn.mode === "flee" ? 13 : 6))) * (bn.mode === "flee" ? 6 : 4);
    ctx.save();
    ctx.translate(Math.round(bn.x), Math.round(bn.y - hop));
    ctx.scale(bn.facing, 1);
    R(ctx, -5, -2, 10, 6, "#ffffff");
    R(ctx, -6, 0, 3, 3, "#ececf4");
    const dip = bn.mode === "nibble" ? (Math.sin(time * 8) > 0 ? 2 : 1) : 0;
    R(ctx, 2, -6 + dip, 6, 5, "#ffffff");
    R(ctx, 3, -11 + dip, 2, 5, "#ffffff");
    R(ctx, 5, -10 + dip, 2, 4, "#ffd4e0");
    R(ctx, 6, -5 + dip, 1, 1, "#241b18");
    R(ctx, 7, -3 + dip, 1, 1, "#ff8da1");
    ctx.restore();
    if (bn.mode === "flee") { ctx.fillStyle = "#ff4d5a"; ctx.font = "bold 9px sans-serif"; ctx.fillText("!", Math.round(bn.x), Math.round(bn.y - 16)); }
  }

  function drawHedgehog(ctx, hg, time) {
    ctx.save();
    ctx.translate(Math.round(hg.x), Math.round(hg.y));
    if (hg.curled) {
      R(ctx, -6, -6, 12, 10, "#5c3b22"); R(ctx, -5, -7, 10, 10, "#754d2e");
      R(ctx, -7, -3, 2, 2, "#3d2514"); R(ctx, 5, -3, 2, 2, "#3d2514");
      R(ctx, -2, -8, 2, 2, "#3d2514"); R(ctx, 2, -8, 2, 2, "#3d2514");
      ctx.restore(); return;
    }
    ctx.scale(hg.facing, 1);
    const bob = Math.floor(time * 6) % 2;
    R(ctx, -6, -5 + bob, 11, 7, "#6b472b"); R(ctx, -5, -6 + bob, 9, 2, "#4a2e1a");
    R(ctx, 3, -3 + bob, 5, 4, "#e3c5a3"); R(ctx, 7, -2 + bob, 1, 1, "#1e1e1e");
    R(ctx, 4, -2 + bob, 1, 1, "#1e1e1e"); R(ctx, -4, 2, 2, 2, "#3d2614"); R(ctx, 2, 2, 2, 2, "#3d2614");
    ctx.restore();
  }

  function drawFox(ctx, fx, time) {
    ctx.save();
    ctx.translate(Math.round(fx.x), Math.round(fx.y));
    ctx.scale(fx.facing, 1);
    const bob = fx.mode === "walk" ? (Math.floor(time * 7) % 2) : 0;
    R(ctx, -11, -3 + bob, 6, 4, "#d95d1e");
    R(ctx, -12, -3 + bob, 3, 3, "#ffffff");
    R(ctx, -6, -2 + bob, 11, 6, "#e66b27");
    R(ctx, -5, 4, 2, 3, "#2b201c"); R(ctx, 2, 4, 2, 3, "#2b201c");
    R(ctx, 2, -7 + bob, 7, 6, "#e66b27");
    R(ctx, 4, -4 + bob, 5, 3, "#ffffff");
    R(ctx, 2, -10 + bob, 2, 3, "#2b201c"); R(ctx, 6, -10 + bob, 2, 3, "#2b201c");
    R(ctx, 6, -5 + bob, 1, 1, "#1e1e1e"); R(ctx, 9, -4 + bob, 1, 1, "#1e1e1e");
    ctx.restore();
  }

  function drawPostmanBird(ctx, pb, time) {
    ctx.save();
    ctx.translate(Math.round(pb.x), Math.round(pb.y));
    ctx.scale(pb.facing, 1);
    if (pb.perched) {
      R(ctx, -4, -5, 7, 5, "#6b472b");
      R(ctx, -1, -3, 4, 3, "#e8643a");
      R(ctx, 3, -4, 2, 1, "#f5b82e");
      R(ctx, 1, -4, 1, 1, "#1e1e1e");
    } else {
      const flap = Math.sin(time * 14) > 0 ? -3 : 2;
      R(ctx, -4, -3, 8, 4, "#6b472b");
      R(ctx, -2, -3 + flap, 5, 3, "#8f6342");
      R(ctx, 4, -2, 2, 1, "#f5b82e");
      // Tiny white mail envelope carried!
      R(ctx, -1, 1, 5, 4, "#ffffff");
      R(ctx, 0, 2, 3, 1, "#d93b48");
    }
    ctx.restore();
  }

  function drawLadybug(ctx, lb, time) {
    const x = Math.round(lb.x), y = Math.round(lb.y);
    R(ctx, x - 2, y - 2, 4, 3, "#d92b3a");
    R(ctx, x + (lb.vx >= 0 ? 1 : -2), y - 2, 1, 2, "#1e1e1e");
    R(ctx, x - 1, y - 1, 1, 1, "#1e1e1e");
  }

  /* =========================================================
     4. MASTER PANORAMIC PARALLAX RENDERER
     ========================================================= */
  function drawScenicFrame(ctx, viewW, camX, time, env, stateObj) {
    const isNight = env.phase === "night";
    const isTwilight = env.phase === "twilight";
    const isSunset = env.phase === "sunset";
    const isMorning = env.phase === "morning";
    const isDawn = env.phase === "dawn";
    const isDarkSky = isNight || isTwilight;

    ctx.save();
    ctx.scale(2, 2);

    // ===== LAYER 1: 6 GRADUAL TIME-OF-DAY SKIES =====
    const skyGrad = ctx.createLinearGradient(0, 0, 0, 76);
    if (env.raining) { skyGrad.addColorStop(0, "#5e758f"); skyGrad.addColorStop(1, "#9bb0c4"); }
    else if (isNight) { skyGrad.addColorStop(0, "#0b1122"); skyGrad.addColorStop(1, "#1c2d4f"); }
    else if (isTwilight) { skyGrad.addColorStop(0, "#23254a"); skyGrad.addColorStop(0.6, "#5d436e"); skyGrad.addColorStop(1, "#b86b77"); }
    else if (isSunset) { skyGrad.addColorStop(0, "#5b4a7a"); skyGrad.addColorStop(0.5, "#e07a5f"); skyGrad.addColorStop(1, "#f7c873"); }
    else if (isDawn) { skyGrad.addColorStop(0, "#4a5d8a"); skyGrad.addColorStop(0.55, "#d89aa8"); skyGrad.addColorStop(1, "#ffe5b4"); }
    else if (isMorning) { skyGrad.addColorStop(0, "#6fa8dc"); skyGrad.addColorStop(0.6, "#f7c6c7"); skyGrad.addColorStop(1, "#fff1c9"); }
    else { skyGrad.addColorStop(0, "#4ea8e6"); skyGrad.addColorStop(1, "#bee8ff"); }
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, viewW, 80);

    // Post-Rain Rainbow!
    if ((stateObj.rainbowT || 0) > 0 && !isDarkSky && !env.raining) {
      const alpha = Math.min(0.42, stateObj.rainbowT * 0.12);
      const rCols = ["#ff595e", "#ff924c", "#ffca3a", "#8ac926", "#1982c4", "#6a4c93"];
      ctx.save();
      ctx.globalAlpha = alpha;
      rCols.forEach((col, i) => {
        ctx.strokeStyle = col; ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(viewW * 0.45 - camX * 0.15, 78, 86 - i * 2, Math.PI, Math.PI * 2);
        ctx.stroke();
      });
      ctx.restore();
    }

    if (isDarkSky) {
      for (const st of stars) {
        const sx = st.x - camX * 0.2;
        if (sx < -4 || sx > viewW + 4) continue;
        const tw = (isTwilight ? 0.2 : 0.35) + 0.65 * Math.abs(Math.sin(time * 2.0 + st.phase));
        ctx.fillStyle = `rgba(255, 250, 215, ${tw})`;
        ctx.fillRect(Math.floor(sx), st.y, st.phase % 2 > 1 ? 2 : 1, st.phase % 2 > 1 ? 2 : 1);
      }
      const mx = Math.round(viewW * 0.78 - camX * 0.08);
      R(ctx, mx, 11, 16, 16, "#fff3b0");
      R(ctx, mx + 5, 10, 14, 14, isTwilight ? "#373059" : "#142140");
      if (stateObj.shootingStar) {
        const ss = stateObj.shootingStar;
        ctx.strokeStyle = "rgba(255, 248, 175, 0.85)"; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(ss.x, ss.y); ctx.lineTo(ss.x - 22, ss.y - 8); ctx.stroke();
        R(ctx, ss.x - 2, ss.y - 2, 5, 5, "#ffffff"); R(ctx, ss.x - 1, ss.y - 1, 3, 3, "#ffe066");
      }
      if (env.holiday === "newyear") {
        // Gentle New Year Fireworks bursts!
        for (let f = 0; f < 2; f++) {
          const cycle = (time * 0.8 + f * 1.3) % 2.4;
          if (cycle < 1.2) {
            const fcx = (f === 0 ? 75 : 210) - camX * 0.12;
            const fcy = 24 + f * 10;
            const rad = cycle * 16;
            const col = f === 0 ? "#ff6b81" : "#ffe066";
            for (let a = 0; a < 8; a++) {
              const ang = (a / 8) * Math.PI * 2;
              R(ctx, fcx + Math.cos(ang) * rad, fcy + Math.sin(ang) * rad, 2, 2, col);
            }
          }
        }
      }
    } else if (!env.raining) {
      const sunX = Math.round(viewW * 0.78 - camX * 0.08);
      const sunY = isSunset ? 42 : isDawn ? 44 : isMorning ? 30 : 14;
      const ray = Math.floor(time * 2) % 2;
      R(ctx, sunX, sunY, 16, 16, isSunset || isDawn ? "#ff9e5e" : "#ffe047");
      R(ctx, sunX + 2, sunY + 2, 12, 12, "#fff5ad");
      R(ctx, sunX + 7, sunY - 5 - ray, 2, 3, "#ffe047");
      R(ctx, sunX + 7, sunY + 18 + ray, 2, 3, "#ffe047");
      R(ctx, sunX - 5 - ray, sunY + 7, 3, 2, "#ffe047");
      R(ctx, sunX + 18 + ray, sunY + 7, 3, 2, "#ffe047");
    }

    for (const cl of stateObj.clouds) {
      const dx = cl.x - camX * 0.28;
      const c1 = env.raining ? "rgba(170,185,200,0.88)" : isDarkSky ? "rgba(125,150,195,0.22)" : isSunset || isDawn ? "rgba(255,208,180,0.85)" : "rgba(235,244,252,0.92)";
      const c2 = env.raining ? "rgba(195,208,220,0.88)" : isDarkSky ? "rgba(155,175,220,0.16)" : "#ffffff";
      ctx.fillStyle = c1; ctx.fillRect(Math.floor(dx), cl.y + 5, cl.w, 8);
      ctx.fillStyle = c2; ctx.fillRect(Math.floor(dx + 6), cl.y, cl.w - 12, 7);
    }

    if (!isDarkSky && !env.raining) {
      for (const bd of stateObj.skyBirds) {
        const bx = Math.floor(bd.x - camX * 0.4);
        const by = Math.floor(bd.y + Math.sin(time * 3 + bd.phase) * 2.5);
        const flap = Math.sin(time * 10 + bd.phase) > 0 ? -2 : 1;
        R(ctx, bx, by, 3, 2, bd.color); R(ctx, bx - 2, by + flap, 2, 1, bd.color); R(ctx, bx + 3, by + flap, 2, 1, bd.color);
      }
    }

    // ===== LAYER 2: PARALLAX HILLS & COTTAGES (0.55x) =====
    ctx.save();
    ctx.translate(-Math.round(camX * 0.55), 0);
    const pineCol = isDarkSky ? "#12211d" : env.season === "winter" ? "#3b5954" : env.season === "autumn" ? "#6b5d33" : "#428546";
    for (let tx = -20; tx < 700; tx += 22) {
      const th = 12 + ((tx * 7) % 10);
      R(ctx, tx, 56 - th, 10, th, pineCol);
      R(ctx, tx + 2, 52 - th, 6, 4, pineCol);
      if (env.season === "winter") R(ctx, tx + 2, 52 - th, 6, 2, "#e8f2ff");
    }
    const hill1 = isDarkSky ? "#1a3027" : env.season === "winter" ? "#c2d6e0" : env.season === "autumn" ? "#918c44" : "#62b555";
    const hill2 = isDarkSky ? "#152920" : env.season === "winter" ? "#adc4d1" : env.season === "autumn" ? "#7a7536" : "#51a146";
    R(ctx, -40, 54, 340, 26, hill1);
    R(ctx, 220, 48, 520, 32, hill2);

    const drawHorizonHouse = (hx, hy) => {
      R(ctx, hx, hy, 20, 14, isDarkSky ? "#3f4654" : "#f7ecd5");
      R(ctx, hx - 2, hy - 5, 24, 6, isDarkSky ? "#59282c" : "#d94e4a");
      R(ctx, hx + 2, hy - 9, 16, 4, isDarkSky ? "#471e22" : "#bd3935");
      if (env.season === "winter") R(ctx, hx + 2, hy - 9, 16, 3, "#ffffff");
      R(ctx, hx + 4, hy + 4, 4, 4, isDarkSky || isSunset ? "#ffe066" : "#58b4eb");
      R(ctx, hx + 12, hy + 6, 4, 8, "#6e4424");
      const sm = (time * 6 + hx) % 14;
      ctx.fillStyle = "rgba(255,255,255,0.4)";
      ctx.fillRect(hx + 15, Math.floor(hy - 12 - sm), 3, 2);
    };
    drawHorizonHouse(64, 44);
    drawHorizonHouse(345, 39);
    ctx.restore();

    // ===== LAYER 3: TRUE WORLD SPACE (1.0x Panoramic Camera) =====
    ctx.save();
    ctx.translate(-Math.round(camX), 0);

    const grassBase = isDarkSky
      ? (env.season === "winter" ? "#263842" : "#1d3528")
      : env.season === "winter" ? "#dbeaf2"
      : env.season === "autumn" ? "#9cb048"
      : env.season === "spring" ? "#75c955"
      : "#68ba4d";
    R(ctx, 0, 74, WORLD_W, WORLD_H - 74, grassBase);

    // Picket Fence
    R(ctx, 0, 76, WORLD_W, 9, isDarkSky ? "#1b3324" : env.season === "winter" ? "#9ab5c4" : "#4b963d");
    for (let fx = 4; fx < WORLD_W; fx += 14) {
      R(ctx, fx, 70, 6, 14, isDarkSky ? "#4d382a" : "#c78e58");
      R(ctx, fx + 1, 69, 4, 2, env.season === "winter" ? "#ffffff" : isDarkSky ? "#5e4635" : "#deb07e");
    }
    R(ctx, 0, 74, WORLD_W, 2, isDarkSky ? "#3b2a1f" : "#a36c3b");
    R(ctx, 0, 81, WORLD_W, 2, isDarkSky ? "#3b2a1f" : "#a36c3b");

    drawKoiPondAndBridge(ctx, time, env, stateObj);

    // Center 9x4 Meadow Tiles (Seasonal Tones)
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const x = MEADOW_X + c * CELL_W;
        const y = MEADOW_Y + r * CELL_H;
        const alt = (c + r) % 2 === 0;
        let tileCol;
        if (isDarkSky) tileCol = env.season === "winter" ? (alt ? "#2b404d" : "#2f4754") : (alt ? "#1e3629" : "#223d2e");
        else if (env.season === "winter") tileCol = alt ? "#e4f1f7" : "#d8e9f2";
        else if (env.season === "autumn") tileCol = alt ? "#a6b84f" : "#9aad47";
        else if (env.season === "spring") tileCol = alt ? "#7cd15c" : "#71c452";
        else tileCol = alt ? "#74c756" : "#6bbd4f";
        R(ctx, x, y, CELL_W, CELL_H, tileCol);

        if (r === 2 && (c === 0 || c === 4 || c === 8)) {
          R(ctx, x + 6, y + 8, CELL_W - 12, CELL_H - 16, isDarkSky ? "#3a444d" : "#d8ceba");
          R(ctx, x + 8, y + 10, CELL_W - 16, CELL_H - 20, isDarkSky ? "#4a5661" : "#ebe3d3");
        } else {
          R(ctx, x + ((c * 13 + r * 7) % 26) + 5, y + ((c * 7 + r * 11) % 26) + 6, 2, 3, isDarkSky ? "#2b4d3a" : env.season === "winter" ? "#b8d0de" : "#8ade68");
          if ((c + r * 3) % 5 === 0) R(ctx, x + 30, y + 30, 2, 2, isDarkSky ? "#4a6357" : env.season === "autumn" ? "#e67e22" : "#fff4a3");
        }

        if (stateObj.selectedPlotKey === `${c},${r}`) {
          ctx.strokeStyle = "#ffe066";
          ctx.lineWidth = 2;
          ctx.strokeRect(x + 1, y + 1, CELL_W - 2, CELL_H - 2);
        }
      }
    }

    drawCatPorch(ctx, time, env);
    drawSeasonProps(ctx, time, env);

    for (const mess of stateObj.messes || []) drawMess(ctx, mess, time);

    const drawables = [];
    let hasBloomingCherry = false;

    for (const [key, plot] of Object.entries(stateObj.plots || {})) {
      const [c, r] = key.split(",").map(Number);
      if (plot.type === "cherry" && plot.stage >= 2) hasBloomingCherry = true;
      drawables.push({
        sortY: MEADOW_Y + r * CELL_H + CELL_H - 7,
        draw: () => drawGardenPlot(ctx, c, r, plot, time, env, stateObj),
      });
    }

    for (const yb of stateObj.yarnBalls || []) {
      drawables.push({ sortY: yb.y, draw: () => drawRollingYarn(ctx, yb, time) });
    }
    if (stateObj.ladybug) {
      drawables.push({ sortY: stateObj.ladybug.y, draw: () => drawLadybug(ctx, stateObj.ladybug, time) });
    }
    if (stateObj.fox && stateObj.fox.active) {
      drawables.push({ sortY: stateObj.fox.y + 4, draw: () => drawFox(ctx, stateObj.fox, time) });
    }
    if (stateObj.bunny && stateObj.bunny.active) {
      drawables.push({ sortY: stateObj.bunny.y + 4, draw: () => drawBunny(ctx, stateObj.bunny, time) });
    }
    if (stateObj.hedgehog && stateObj.hedgehog.active) {
      drawables.push({ sortY: stateObj.hedgehog.y + 4, draw: () => drawHedgehog(ctx, stateObj.hedgehog, time) });
    }

    for (const catId of stateObj.activeCats || []) {
      const a = stateObj.catActors[catId];
      const info = CAT_CATALOG.find((c) => c.id === catId);
      if (!a || !info) continue;
      const moodKey = stateObj.getCatMood(catId).key;
      const frame = Math.floor(time * 6) % 4;
      const extraSort = a.mode === "in_box" || a.mode === "on_tree" ? 1 : 6;

      drawables.push({
        sortY: a.y + extraSort,
        draw: () => {
          drawPixelCat(ctx, a.x, a.y, info, {
            facing: a.facing, mode: a.mode, frame, mood: moodKey,
            hopY: a.hopY, blinking: a.blinkT < 0, time, scale: 1,
          });
          if (stateObj.selectedCatId === catId) {
            ctx.strokeStyle = "#ffe066"; ctx.lineWidth = 1.5;
            ctx.beginPath(); ctx.ellipse(a.x, a.y + 6, 13, 5, 0, 0, Math.PI * 2); ctx.stroke();
          }
          if (a.bubbleT > 0 && a.bubble) {
            ctx.font = "bold 7px sans-serif";
            const tw = ctx.measureText(a.bubble).width + 8;
            const bx = Math.max(4, Math.min(WORLD_W - tw - 4, a.x - tw / 2));
            const by = Math.max(10, a.y - 29);
            R(ctx, bx, by, tw, 11, "#fffdf5");
            ctx.strokeStyle = "#5c4028"; ctx.lineWidth = 1;
            ctx.strokeRect(Math.floor(bx) + 0.5, Math.floor(by) + 0.5, Math.floor(tw), 10);
            ctx.fillStyle = "#2b1e16";
            ctx.fillText(a.bubble, Math.floor(bx + 4), Math.floor(by + 8));
          }
        },
      });
    }

    drawables.sort((a, b) => a.sortY - b.sortY);
    for (const d of drawables) d.draw();

    // Postman Bird (flies above ground!)
    if (stateObj.postmanBird && stateObj.postmanBird.active) {
      drawPostmanBird(ctx, stateObj.postmanBird, time);
    }

    // Plant Word Callout Bubbles (Soft Mint Cream, Capped Globally at <=3 Bubbles!)
    for (const pb of stateObj.plantBubbles || []) {
      ctx.font = "bold 7px sans-serif";
      const tw = ctx.measureText(pb.text).width + 9;
      const bx = Math.max(4, Math.min(WORLD_W - tw - 4, pb.x - tw / 2));
      const by = Math.max(10, pb.y - 34);
      R(ctx, bx, by, tw, 11, "#eefaf2");
      ctx.strokeStyle = "#1e6248"; ctx.lineWidth = 1;
      ctx.strokeRect(Math.floor(bx) + 0.5, Math.floor(by) + 0.5, Math.floor(tw), 10);
      ctx.fillStyle = "#154a35";
      ctx.fillText(pb.text, Math.floor(bx + 4), Math.floor(by + 8));
    }

    // Drifting Soap Bubbles
    for (const sb of stateObj.soapBubbles || []) {
      ctx.strokeStyle = "rgba(215, 245, 255, 0.85)";
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(Math.round(sb.x), Math.round(sb.y), sb.r, 0, Math.PI * 2); ctx.stroke();
      R(ctx, sb.x - 1, sb.y - 1, 1, 1, "#ffffff");
    }

    // Seasonal Ambient Particles
    if (env.season === "spring" && (hasBloomingCherry || env.holiday === "valentine")) {
      const pCol = env.holiday === "valentine" ? "#ff6b8b" : (isDarkSky ? "rgba(255,185,215,0.75)" : "#ffb3ce");
      for (const pt of stateObj.sakuraPetals) R(ctx, pt.x, pt.y, 3, 2, pCol);
    } else if (hasBloomingCherry) {
      for (const pt of stateObj.sakuraPetals) R(ctx, pt.x, pt.y, 3, 2, isDarkSky ? "rgba(255,185,215,0.75)" : "#ffb3ce");
    } else if (env.season === "autumn") {
      for (const lf of autumnLeaves) {
        const lx = (lf.x + time * lf.sx + Math.sin(time * 2 + lf.phase) * 8) % WORLD_W;
        const ly = (lf.y + time * lf.sy) % WORLD_H;
        R(ctx, lx, ly, 3, 2, lf.color);
      }
    }

    for (const b of stateObj.butterflies) {
      if (isDarkSky) {
        const glow = 0.4 + 0.6 * Math.sin(time * 4.5 + b.phase);
        ctx.fillStyle = `rgba(255, 240, 120, ${glow})`;
        ctx.fillRect(Math.floor(b.x), Math.floor(b.y), 3, 3);
      } else if (!env.raining && env.season !== "winter") {
        const wing = Math.sin(time * 15 + b.phase) > 0 ? 3 : 2;
        R(ctx, b.x - wing, b.y, wing, 2, b.color); R(ctx, b.x + 1, b.y, wing, 2, b.color); R(ctx, b.x, b.y, 1, 2, "#241b18");
      }
    }

    for (const p of stateObj.particles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.font = "11px sans-serif"; ctx.textAlign = "center";
      ctx.fillText(p.sym, p.x, p.y);
      ctx.restore();
    }

    ctx.restore(); // End World Space

    // ===== LAYER 4: SUNBEAMS, DAWN/SUNSET HAZE, RAIN & SNOW =====
    if (isMorning && !env.raining) {
      ctx.fillStyle = "rgba(255, 242, 195, 0.09)";
      ctx.beginPath(); ctx.moveTo(viewW * 0.65, 0); ctx.lineTo(viewW * 0.9, 0); ctx.lineTo(viewW * 0.4, WORLD_H); ctx.lineTo(viewW * 0.15, WORLD_H); ctx.closePath(); ctx.fill();
    } else if (isDawn && !env.raining) {
      ctx.fillStyle = "rgba(255, 210, 220, 0.1)"; ctx.fillRect(0, 0, viewW, WORLD_H);
    } else if (isSunset) {
      ctx.fillStyle = "rgba(255, 145, 70, 0.11)"; ctx.fillRect(0, 0, viewW, WORLD_H);
    }

    if (env.season === "winter" || env.raining) {
      if (env.season === "winter") {
        ctx.fillStyle = "rgba(255, 255, 255, 0.85)";
        for (const sf of snowflakes) {
          const sx = (sf.x + Math.sin(time * 1.5 + sf.phase) * 10 + viewW * 4) % viewW;
          const sy = (sf.y + time * sf.speed) % WORLD_H;
          ctx.fillRect(Math.floor(sx), Math.floor(sy), 2, 2);
        }
      } else {
        ctx.fillStyle = "rgba(35, 58, 86, 0.14)"; ctx.fillRect(0, 0, viewW, WORLD_H);
        ctx.fillStyle = "rgba(205, 232, 255, 0.72)";
        const rainSpan = viewW + 20;
        for (const rd of raindrops) {
          const rx = ((((rd.x - time * 32) % rainSpan) + rainSpan) % rainSpan) - 10;
          const ry = (rd.y + time * rd.speed) % WORLD_H;
          ctx.fillRect(Math.floor(rx), Math.floor(ry), 1, 6);
        }
      }
    }

    ctx.restore();
  }

  window.GART = {
    WORLD_W, WORLD_H, MEADOW_X, MEADOW_Y, COLS, ROWS, CELL_W, CELL_H,
    CAT_UNLOCK_COST, FLOWER_TTL_MS,
    CAT_CATALOG, GARDEN_CATALOG,
    resolveEnvironment,
    drawPixelCat,
    drawScenicFrame,
  };
})();