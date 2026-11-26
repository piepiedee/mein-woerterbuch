/* =========================================================
   DER WÖRTER-GARTEN (SAKURA PETALS + NIGHT GLOW)
   & 4 MINI-GAMES: Lückentext, Der/Die/Das, Hör-Blitz, Satz-Puzzle
   ========================================================= */
(function () {
  const gardenCanvas = document.getElementById("gardenCanvas");
  const gCtx = gardenCanvas.getContext("2d");
  gCtx.imageSmoothingEnabled = false;

  const seedCountPill = document.getElementById("seedCountPill");
  const waterCountPill = document.getElementById("waterCountPill");
  const gardenPanel = document.getElementById("gardenPanel");

  const gameModal = document.getElementById("gameModal");
  const gameModalTitle = document.getElementById("gameModalTitle");
  const gameModalProg = document.getElementById("gameModalProg");
  const gameModalCombo = document.getElementById("gameModalCombo");
  const gameModalBar = document.getElementById("gameModalBar");
  const gameModalBody = document.getElementById("gameModalBody");
  const closeGameModalBtn = document.getElementById("closeGameModalBtn");

  const COLS = 8;
  const ROWS = 5;
  const TILE = 48;

  let selectedPlotKey = null;
  let gameLevelFilter = "ALL";
  let gardenTime = 0;

  const butterflies = [
    { x: 90, y: 75, phase: 0.4, color: "#ffe066" },
    { x: 270, y: 145, phase: 2.8, color: "#ff9ebb" },
  ];
  const sakuraPetals = Array.from({ length: 10 }, (_, i) => ({
    x: (i * 41) % 384,
    y: (i * 29) % 240,
    speedX: 12 + (i % 4) * 4,
    speedY: 14 + (i % 3) * 5,
    phase: i * 1.1,
  }));
  const gardenParticles = [];

  /* =========================================================
     1. COZY 16x16 PIXEL SPRITES
     ========================================================= */
  const GPAL = {
    ".": null,
    g: "#76c957", G: "#63b546", l: "#98e06c", d: "#458831", D: "#2f6321",
    b: "#784924", B: "#4f2e14", w: "#c48a54", W: "#9c6639",
    y: "#ffe047", Y: "#f5b82e", o: "#ff8c42", O: "#d95d24",
    p: "#ff8fb1", P: "#e85d88", k: "#ffd6e5",
    r: "#e84a5f", R: "#b8293d", f: "#ffffff", e: "#2b1e16",
  };

  const GSPRITES_RAW = {
    sprout: [
      "................","................","................","................",
      "................",".....GG..GG.....","....GllGGllG....",".....GGddGG.....",
      ".......dd.......",".......dd.......","......bbbb......",".....bBBBBb.....",
      "....bbbbbbbb....","....dddddddd....","................","................",
    ],
    sunflower: [
      "......yYYy......","....yyYbbYyy....","...yYbbbbbbYy...","...YbbBBBBbbY...",
      "...yYbbbbbbYy...","....yyYbbYyy....","......yYYy......",".......GG.......",
      ".....GGllGG.....","....GllGGllG....",".......dd.......",".......dd.......",
      "......bBBb......",".....dddddd.....","................","................",
    ],
    tulip: [
      "................",".....r..r.r.....","....rrrRrrrr....","....rRRRRRRr....",
      "....rRRRRRRr....",".....rRRRRr.....","......rrrr......",".......GG.......",
      ".....GGllGG.....","....GllGGllG....",".......dd.......",".......dd.......",
      "......bBBb......",".....dddddd.....","................","................",
    ],
    daisy: [
      "................","......ffff......","....ffYYYYff....","...ffYYYYYYff...",
      "....ffYYYYff....","......ffff......",".......GG...ff..",
      ".....GGllGGfYYf.","....GllGGllGff..",".......dd...GG..",".......dd...dd..",
      "......bBBb..dd..",".....ddddddddd..","................","................","................",
    ],
    cherry: [
      "....ppkkkkpp....","..ppkkppppkkpp..",".pkkppPPPPppkkp.",".pkppPPppPPppkp.",
      "pppPPppppppPPppp","ppPPppkkkkppPPpp",".pPPppkkkkppPPp.","..ppPPPPPPPPpp..",
      "....ppPPPPpp....","......bWWb......","......bwwb......","......bwwb......",
      ".....bbwwbb.....","....bbbbbbbb....","....dddddddd....","................",
    ],
    lantern: [
      "......bbbb......",".....bBBBBb.....","....bYYYYYYb....","....bYffffYb....",
      "....bYffffYb....","....bYyyyyYb....",".....bBBBBb.....","......bWWb......",
      "......bwwb......","......bwwb......","......bwwb......",".....bbwwbb.....",
      "....bBBBBBBb....","....dddddddd....","................","................",
    ],
    bench: [
      "................","................","................",".bbbbbbbbbbbbbb.",
      ".bwwwwwwwwwwwwb.",".bWWWWWWWWWWWWb.",".bbbbbbbbbbbbbb.",".bwwwwwwwwwwwwb.",
      ".bWWWWWWWWWWWWb.",".bbbbbbbbbbbbbb.","..bBb......bBb..","..bBb......bBb..",
      "..bBb......bBb..","..ddd......ddd..","................","................",
    ],
    cat: [
      "................","................","....ee....ee....","...eooeeeeooe...",
      "...eoOOOOOOoe...","..eoOeeOOeeOoe..","..eoOOpOOOpOoe..","...eoOOOOOOoe...",
      "....eeeeeeee....","...eoOOOOOOoe...","..eoOOffffOOoe..","..eoOOffffOOoe..",
      "..eoOOOOOOOOoee.","...eeoooooooee..","....eeeeeeee....","................",
    ],
  };

  const gSprites = {};
  for (const [key, grid] of Object.entries(GSPRITES_RAW)) {
    const off = document.createElement("canvas");
    off.width = 16;
    off.height = 16;
    const octx = off.getContext("2d");
    for (let y = 0; y < grid.length; y++) {
      for (let x = 0; x < grid[y].length; x++) {
        const col = GPAL[grid[y][x]];
        if (!col) continue;
        octx.fillStyle = col;
        octx.fillRect(x, y, 1, 1);
      }
    }
    gSprites[key] = off;
  }

  const GARDEN_CATALOG = [
    { type: "daisy", name: "Gänseblümchen", ico: "🌼", cost: 1, levelPref: "A1", isPlant: true },
    { type: "tulip", name: "Tulpe", ico: "🌷", cost: 1, levelPref: "A2", isPlant: true },
    { type: "sunflower", name: "Sonnenblume", ico: "🌻", cost: 1, levelPref: "B1", isPlant: true },
    { type: "cherry", name: "Kirschbaum 🌸", ico: "🌸", cost: 3, levelPref: "STAR", isPlant: true },
    { type: "lantern", name: "Laterne (leuchtet)", ico: "🏮", cost: 2, isPlant: false },
    { type: "bench", name: "Holzbank", ico: "🪑", cost: 2, isPlant: false },
    { type: "cat", name: "Gartenkatze", ico: "🐱", cost: 4, isPlant: false },
  ];

  function getGarden() { return window.WB.state.progress.garden; }

  function refreshGardenHud() {
    const g = getGarden();
    seedCountPill.textContent = `🌱 ${g.seeds}`;
    waterCountPill.textContent = `💧 ${g.water}`;
  }
  window.refreshGardenHud = refreshGardenHud;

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

  function spawnSparkles(col, row, symbol = "✨") {
    const cx = col * TILE + TILE / 2;
    const cy = row * TILE + TILE / 2;
    for (let i = 0; i < 6; i++) {
      gardenParticles.push({
        x: cx + (Math.random() - 0.5) * 24,
        y: cy - 6 + (Math.random() - 0.5) * 14,
        vx: (Math.random() - 0.5) * 20,
        vy: -24 - Math.random() * 20,
        life: 1.1,
        maxLife: 1.1,
        sym: symbol,
      });
    }
  }

  /* =========================================================
     2. GARDEN TAP INTERACTION
     ========================================================= */
  gardenCanvas.addEventListener("pointerdown", (e) => {
    const rect = gardenCanvas.getBoundingClientRect();
    const col = Math.floor(((e.clientX - rect.left) / rect.width) * COLS);
    const row = Math.floor(((e.clientY - rect.top) / rect.height) * ROWS);
    if (col < 0 || col >= COLS || row < 0 || row >= ROWS) return;

    window.WB.playSfx("tap");
    selectedPlotKey = `${col},${row}`;
    renderGardenPanel(col, row);
  });

  function renderGardenPanel(col, row) {
    const key = `${col},${row}`;
    const g = getGarden();
    const plot = g.plots[key];
    gardenPanel.classList.remove("hidden");

    if (!plot) {
      gardenPanel.innerHTML = `
        <div class="gp-head">
          <span class="gp-title">🌱 Feld (${col + 1}, ${row + 1}) bepflanzen oder dekorieren</span>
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
        btn.innerHTML = `<span class="p-ico">${cat.ico}</span><span>${cat.name}</span><span class="p-cost">🌱 ${cat.cost}</span>`;
        btn.addEventListener("click", () => {
          if (g.seeds < cat.cost) return;
          g.seeds -= cat.cost;
          const wordObj = cat.isPlant ? pickWordForPlant(cat.levelPref) : null;
          g.plots[key] = {
            type: cat.type,
            isPlant: cat.isPlant,
            stage: cat.isPlant ? 1 : 2,
            wordId: wordObj ? wordObj.id : null,
          };
          window.WB.saveProgress();
          refreshGardenHud();
          window.WB.playSfx("plant");
          window.WB.haptic(14);
          spawnSparkles(col, row, cat.isPlant ? "🌱" : "✨");
          window.WB.showToast(cat.isPlant ? `${cat.ico} Gepflanzt! Gieße es mit 💧 zum Blühen!` : `${cat.ico} Platziert!`);
          renderGardenPanel(col, row);
        });
        grid.appendChild(btn);
      });
      return;
    }

    const cat = GARDEN_CATALOG.find((c) => c.type === plot.type) || GARDEN_CATALOG[0];
    const wordObj = plot.wordId ? window.WB.state.vocab.find((v) => v.id === plot.wordId) : null;

    if (plot.isPlant && wordObj) {
      const stageLabel = plot.stage >= 2 ? "✨ In voller Blüte" : "🌱 Kleiner Spross (gieß mich!)";
      gardenPanel.innerHTML = `
        <div class="gp-head">
          <span class="gp-title">${cat.ico} ${cat.name} · <small>${stageLabel}</small></span>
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
          window.WB.showToast("💧 Kein Wasser mehr! Spiele ein Mini-Spiel für 💧!");
          return;
        }
        g.water -= 1;
        const bloomedNow = plot.stage < 2;
        plot.stage = 2;
        window.WB.saveProgress();
        refreshGardenHud();
        window.WB.playSfx(bloomedNow ? "fanfare" : "water");
        window.WB.haptic(15);
        spawnSparkles(col, row, bloomedNow ? "🌸" : "💧");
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
          : plot.type === "cat"
          ? "🐱 Schnurrt zufrieden zwischen deinen deutschen Wörtern!"
          : "🪑 Ein gemütlicher Platz für eine Lernpause.";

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
    gardenPanel.classList.add("hidden");
  }

  /* =========================================================
     3. GARDEN RENDERER (DAY, NIGHT GLOW & FALLING SAKURA!)
     ========================================================= */
  function renderGarden(dt) {
    gardenTime += dt;
    const isNight = window.WB.isNight();
    const g = getGarden();
    let hasBloomingCherry = false;

    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const x = c * TILE;
        const y = r * TILE;
        const alt = (c + r) % 2 === 0;

        if (r === 4 && (c === 3 || c === 4)) {
          gCtx.fillStyle = isNight ? "#2f383f" : "#cfc4ae";
          gCtx.fillRect(x, y, TILE, TILE);
          gCtx.fillStyle = isNight ? "#3e4952" : "#e3dac8";
          gCtx.fillRect(x + 6, y + 6, TILE - 12, TILE - 12);
        } else {
          gCtx.fillStyle = isNight ? (alt ? "#1e3328" : "#223a2d") : (alt ? "#73c456" : "#69b94e");
          gCtx.fillRect(x, y, TILE, TILE);
          gCtx.fillStyle = isNight ? "#2b4a39" : "#87d666";
          gCtx.fillRect(x + ((c * 13 + r * 7) % 30) + 6, y + ((c * 5 + r * 11) % 28) + 8, 3, 3);
        }

        if (r === 0) {
          gCtx.fillStyle = isNight ? "#3c2a1e" : "#8c5930";
          gCtx.fillRect(x, 0, TILE, 6);
          gCtx.fillStyle = isNight ? "#523a29" : "#b87a46";
          gCtx.fillRect(x + 6, 0, 6, 10);
          gCtx.fillRect(x + 30, 0, 6, 10);
        }

        if (selectedPlotKey === `${c},${r}`) {
          gCtx.strokeStyle = "#ffe066";
          gCtx.lineWidth = 3;
          gCtx.strokeRect(x + 2, y + 2, TILE - 4, TILE - 4);
        }
      }
    }

    for (const [key, plot] of Object.entries(g.plots)) {
      const [c, r] = key.split(",").map(Number);
      const x = c * TILE;
      const y = r * TILE;
      const sway = plot.isPlant ? Math.sin(gardenTime * 2.6 + c * 1.3 + r) * 1.5 : 0;

      if (plot.type === "cherry" && plot.stage >= 2) hasBloomingCherry = true;

      if (plot.type === "lantern" && isNight) {
        const pulse = 38 + Math.sin(gardenTime * 4 + c) * 4;
        const grad = gCtx.createRadialGradient(x + 24, y + 18, 4, x + 24, y + 18, pulse);
        grad.addColorStop(0, "rgba(255, 224, 102, 0.58)");
        grad.addColorStop(1, "rgba(255, 224, 102, 0)");
        gCtx.fillStyle = grad;
        gCtx.beginPath();
        gCtx.arc(x + 24, y + 18, pulse, 0, Math.PI * 2);
        gCtx.fill();
      }

      const sprKey = plot.isPlant && plot.stage < 2 ? "sprout" : plot.type;
      gCtx.drawImage(gSprites[sprKey] || gSprites.sunflower, Math.round(x + sway), Math.round(y), TILE, TILE);
    }

    // 🌸 Drifting Pink Pixel Sakura Petals whenever you have a blooming Cherry Tree!
    if (hasBloomingCherry) {
      for (const pt of sakuraPetals) {
        pt.x = (pt.x + (pt.speedX + Math.sin(gardenTime * 2 + pt.phase) * 8) * dt) % 384;
        pt.y = (pt.y + pt.speedY * dt) % 240;
        gCtx.fillStyle = isNight ? "rgba(255, 185, 210, 0.72)" : "#ffb6cf";
        gCtx.fillRect(Math.round(pt.x), Math.round(pt.y), 4, 3);
      }
    }

    // Butterflies by Day / Fireflies by Night
    for (const b of butterflies) {
      b.phase += dt * 1.4;
      b.x = (b.x + Math.cos(b.phase * 0.7) * 18 * dt + 384) % 384;
      b.y = Math.max(18, Math.min(220, b.y + Math.sin(b.phase * 1.1) * 14 * dt));

      if (isNight) {
        const glow = 0.45 + 0.55 * Math.sin(gardenTime * 5 + b.phase);
        gCtx.fillStyle = `rgba(255, 238, 120, ${glow})`;
        gCtx.fillRect(Math.round(b.x), Math.round(b.y), 4, 4);
      } else {
        const wing = Math.sin(gardenTime * 15 + b.phase) > 0 ? 4 : 2;
        gCtx.fillStyle = b.color;
        gCtx.fillRect(Math.round(b.x - wing), Math.round(b.y), wing, 3);
        gCtx.fillRect(Math.round(b.x + 1), Math.round(b.y), wing, 3);
        gCtx.fillStyle = "#2b1e16";
        gCtx.fillRect(Math.round(b.x), Math.round(b.y), 1, 3);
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
      gCtx.font = "16px sans-serif";
      gCtx.textAlign = "center";
      gCtx.fillText(p.sym, p.x, p.y);
      gCtx.restore();
    }
  }

  let lastGardenFrame = performance.now();
  function gardenLoop(now) {
    const dt = Math.min(0.05, (now - lastGardenFrame) / 1000);
    lastGardenFrame = now;
    if (document.getElementById("view-garden").classList.contains("active")) renderGarden(dt);
    requestAnimationFrame(gardenLoop);
  }

  /* =========================================================
     4. 4 MINI-GAMES ENGINE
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

  function showGameFinish(title, score, total, seedsWon, waterWon, replayFn) {
    gameModalBar.style.width = "100%";
    gameModalProg.textContent = "Fertig!";
    window.WB.addGardenReward(seedsWon, waterWon);
    window.WB.playSfx("fanfare");
    window.WB.haptic([20, 45, 25]);
    if (score >= Math.ceil(total * 0.5)) window.WB.launchConfetti();

    gameModalBody.innerHTML = `
      <div style="text-align:center;padding:18px 8px;">
        <div style="font-size:2.8rem;margin-bottom:8px;">🎉</div>
        <h2 style="margin-bottom:6px;">${title} geschafft!</h2>
        <p style="font-size:1.05rem;font-weight:800;color:var(--accent);margin-bottom:14px;">${score} / ${total} richtig!</p>
        <div style="display:flex;justify-content:center;gap:10px;margin-bottom:18px;">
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

    if (eligible.length < 4) {
      window.WB.showToast("⚠️ Mindestens 4 Wörter mit Beispielsätzen nötig!");
      return;
    }

    const questions = shuffleArr(eligible).slice(0, Math.min(8, eligible.length));
    let idx = 0, score = 0, combo = 0;

    function renderQ() {
      if (idx >= questions.length) { showGameFinish("🧩 Lückentext", score, questions.length, 2, 3, startClozeGame); return; }
      const q = questions[idx];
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
            combo = 0; btn.classList.add("wrong");
            window.WB.playSfx("wrong");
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

  /* ---------- MINI-GAME 2: 🎨 DER / DIE / DAS SPEED-SORT ---------- */
  function startGenderGame() {
    const nouns = getGamePool().filter((v) => v.g === "der" || v.g === "die" || v.g === "das");
    if (nouns.length < 3) { window.WB.showToast("⚠️ Keine Nomen mit der/die/das gefunden!"); return; }

    const questions = shuffleArr(nouns).slice(0, Math.min(10, nouns.length));
    let idx = 0, score = 0, combo = 0;

    function renderQ() {
      if (idx >= questions.length) { showGameFinish("🎨 Artikel-Blitz", score, questions.length, 2, 2, startGenderGame); return; }
      const item = questions[idx];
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
      if (idx >= questions.length) { showGameFinish("🎧 Hör-Blitz", score, questions.length, 2, 3, startListenGame); return; }
      const item = questions[idx];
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
            combo = 0; btn.classList.add("wrong");
            window.WB.playSfx("wrong");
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

  /* ---------- MINI-GAME 4: 🫧 AUTO SATZ-PUZZLE (WORD ORDER!) ---------- */
  function splitIntoSmartChunks(sentence) {
    const words = sentence.trim().split(/\s+/).filter(Boolean);
    if (words.length <= 6) return words;
    // Group longer 7-12 word sentences neatly into 5-6 cozy mobile bubbles!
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

    if (eligible.length < 2) {
      window.WB.showToast("⚠️ Keine passenden Beispielsätze gefunden!");
      return;
    }

    const questions = shuffleArr(eligible).slice(0, Math.min(6, eligible.length));
    let idx = 0, score = 0, combo = 0;

    function renderQ() {
      if (idx >= questions.length) {
        showGameFinish("🫧 Satz-Puzzle", score, questions.length, 3, 3, startSentencePuzzleGame);
        return;
      }

      const item = questions[idx];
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
          window.WB.playSfx("correct");
          window.WB.haptic(16);
          window.WB.recordDailyPractice();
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
          hadMistake = true;
          combo = 0;
          window.WB.playSfx("wrong");
          trayEl.classList.remove("wiggle");
          void trayEl.offsetWidth;
          trayEl.classList.add("wiggle");
          fbEl.innerHTML = `<div class="quiz-feedback" style="color:var(--die);font-weight:700;font-size:0.86rem;">🌱 Fast! Tipp: Der Satz beginnt mit <strong>„${window.WB.escapeHtml(targetChunks[0])}…“</strong></div>`;
        }
      });

      paintBubbles();
    }

    gameModal.classList.remove("hidden");
    renderQ();
  }

  /* =========================================================
     5. WIRE UP & INIT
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

  window.initGardenModule = function () { refreshGardenHud(); };
  requestAnimationFrame(gardenLoop);
})();