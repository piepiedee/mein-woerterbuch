/* =========================================================
   GRAMMAR.JS — v6.1 Textbook Core + Zero-API CSV Sentence Miner
   Loads ./grammar.json + Mines WB.state.vocab (A1 / A2 / B1)
   5 Variation Drills + Fehler-Detektiv + Phonetik Echo-Studio
   ========================================================= */
(function () {
  const gamesModeSeg = document.getElementById("gamesModeSeg");
  const wordsGamesPanel = document.getElementById("wordsGamesPanel");
  const kursbuchPanel = document.getElementById("kursbuchPanel");
  const gameFilterDock = document.getElementById("gameFilterDock");

  const kbLevelStrip = document.getElementById("kbLevelStrip");
  const kbUnitGrid = document.getElementById("kbUnitGrid");
  const kbUnitMeta = document.getElementById("kbUnitMeta");
  const kbMasteredCount = document.getElementById("kbMasteredCount");
  const kbCsvToggleBtn = document.getElementById("kbCsvToggleBtn");

  const gameModal = document.getElementById("gameModal");
  const gameModalTitle = document.getElementById("gameModalTitle");
  const gameModalProg = document.getElementById("gameModalProg");
  const gameModalCombo = document.getElementById("gameModalCombo");
  const gameModalBar = document.getElementById("gameModalBar");
  const gameModalBody = document.getElementById("gameModalBody");
  const closeGameModalBtn = document.getElementById("closeGameModalBtn");

  const KB_BADGES = [
    ["kb_transform", "badgeKbTransform"],
    ["kb_cloze", "badgeKbCloze"],
    ["kb_verbs", "badgeKbVerbs"],
    ["kb_prep", "badgeKbPrep"],
    ["kb_phonetik", "badgeKbPhonetik"],
  ];

  const kbState = {
    loaded: false,
    data: { units: [], irregularVerbs: [], prepVerbs: [] },
    mined: { unitsMap: {}, prepVerbs: [], clozes: [], transforms: [], phonetik: [], lastVocabLen: -1 },
    includeCsv: true,
    mode: "words", // "words" | "kursbuch"
    level: "ALL",  // "ALL" | "A1" | "A2" | "B1"
    unitId: "ALL", // "ALL" | "A2_E1" ...
  };

  // Dedicated Echo-Studio state for Phonetik & Redemittel Shadowing
  const kbEchoAudio = new Audio();
  kbEchoAudio.playsInline = true;
  let kbRecorder = null;
  let kbStream = null;
  let kbChunks = [];
  let kbMime = "";
  let kbEchoUrl = null;
  let kbRecording = false;
  let kbAutoStopTimer = null;

  function WB() { return window.WB; }

  function ensureGrammarProgress() {
    if (!WB()) return { mastered: {}, dailyRewards: {} };
    const pr = WB().state.progress;
    if (!pr.grammar) pr.grammar = { mastered: {}, dailyRewards: {} };
    if (!pr.grammar.mastered) pr.grammar.mastered = {};
    return pr.grammar;
  }

  function markGrammarMastered(itemId, isRight, label = "", emoji = "📘") {
    const gp = ensureGrammarProgress();
    if (isRight) {
      gp.mastered[itemId] = (gp.mastered[itemId] || 0) + 1;
    }
    if (label) WB().recordDailyPractice(label, isRight ? emoji : "🔁");
    else WB().saveProgress();
    updateKursbuchMeta();
  }

  function shuffle(arr) {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function esc(str) { return WB().escapeHtml(str); }

  function pickUniqueStrings(candidates, excludeVal, count = 3) {
    const seen = new Set([String(excludeVal || "").toLowerCase()]);
    const out = [];
    for (const c of shuffle(candidates)) {
      const clean = String(c || "").trim();
      const key = clean.toLowerCase();
      if (!clean || seen.has(key)) continue;
      seen.add(key);
      out.push(clean);
      if (out.length >= count) break;
    }
    return out;
  }

  function setModalHeader(title, idx, total, combo) {
    gameModalTitle.textContent = title;
    gameModalProg.textContent = `${Math.min(idx + 1, total)}/${total}`;
    gameModalBar.style.width = `${Math.round((idx / Math.max(1, total)) * 100)}%`;
    if (combo >= 2) {
      gameModalCombo.textContent = `🔥 ×${combo}`;
      gameModalCombo.classList.remove("hidden");
    } else {
      gameModalCombo.classList.add("hidden");
    }
  }

  function closeModalCleanly() {
    stopKbEcho();
    WB().stopAudio();
    gameModal.classList.add("hidden");
  }

  /* =========================================================
     0. ZERO-API DETERMINISTIC CSV SENTENCE MINER
     ========================================================= */
  const FINITE_AUX_RE = /^(ist|sind|war|waren|hat|haben|hatte|wird|werden|kann|kannst|können|muss|musst|müssen|darf|darfst|dürfen|soll|sollst|sollen|will|willst|wollen|macht|kommt|geht|bleibt)[.!?]?$/i;
  const SEP_VERB_INFO_RE = /,\s*(?:sie|er|es)\s+[a-zäöüß]+\s+(ab|an|auf|aus|bei|ein|fern|fest|her|hin|los|mit|nach|vor|weg|zu|zurück|zusammen|weiter)\b/i;
  const PREP_VERB_INFO_RE = /^([a-zäöüß]+)\s*\((sich\s+)?(an|auf|über|für|mit|von|bei|in|um|nach|zu)\)/i;
  const CONN_RE = /^([^,„"()]+),\s+(dass|weil|ob|als|wenn|damit|denn)\s+([^.!?„"()]+[.!?]?)$/i;
  const MODAL_OR_AUX_START_RE = /\b(muss|musst|müssen|kann|kannst|können|darf|darfst|dürfen|soll|sollst|sollen|will|willst|wollen|möchte|möchtest|habe|hast|hat|haben|bin|bist|ist|sind)\b/i;

  function splitClauseChunks(tail) {
    const words = tail.trim().split(/\s+/).filter(Boolean);
    if (words.length <= 5) return words;
    const chunks = [];
    let i = 0;
    while (i < words.length) {
      const rem = words.length - i;
      if (rem >= 4 && (words[i].length <= 4 || chunks.length < 3)) {
        chunks.push(`${words[i]} ${words[i + 1]}`);
        i += 2;
      } else {
        chunks.push(words[i]);
        i += 1;
      }
    }
    return chunks;
  }

  function ensureMinedUpToDate() {
    if (!WB() || !Array.isArray(WB().state.vocab)) return;
    const vocab = WB().state.vocab;
    if (kbState.mined.lastVocabLen === vocab.length) return;
    kbState.mined.lastVocabLen = vocab.length;

    const unitsMap = {};
    const minedPreps = [];
    const seenEx = new Set();
    const seenPrepKeys = new Set();

    for (const pv of kbState.data.prepVerbs) {
      seenPrepKeys.add(`${pv.v.toLowerCase()}|${pv.p.toLowerCase()}|${(pv.ex || "").toLowerCase()}`);
    }

    const ensureMinedUnit = (lvl, uRaw) => {
      const uLabel = uRaw ? WB().formatUnitLabel(uRaw) : "";
      const uid = uLabel ? `${lvl}_${uLabel}` : `${lvl}_CSV`;
      if (!unitsMap[uid]) {
        unitsMap[uid] = {
          id: uid,
          lvl,
          unit: uLabel || "CSV",
          title: uLabel ? `Einheit ${uLabel.replace(/^E/, "")}` : "Wortschatz",
          transforms: [],
          clozes: [],
          phonetik: [],
        };
      }
      return unitsMap[uid];
    };

    const modalTailPool = [];

    for (const item of vocab) {
      const ex = (item.ex || "").trim();
      const w = (item.w || "").trim();
      if (!ex || ex.length < 14 || /[„"()/]|\.\.\./.test(ex)) continue;

      const words = ex.split(/\s+/).filter(Boolean);
      if (words.length < 4 || words.length > 13) continue;

      const exKey = ex.toLowerCase().replace(/[.!?]+$/, "");
      if (seenEx.has(exKey)) continue;
      seenEx.add(exKey);

      const uBucket = ensureMinedUnit(item.lvl || "A2", item.u);
      const zhHint = item.zh ? ` · „${item.zh}“` : "";
      const sourceTag = `📓 Vokabelheft · ${uBucket.lvl} ${uBucket.unit}`;

      // 1. Subclause Connector Miner (dass / weil / ob / als / wenn / damit / denn)
      const connMatch = CONN_RE.exec(ex);
      if (connMatch && words.length >= 5) {
        const mainPart = connMatch[1].trim();
        const conn = connMatch[2].toLowerCase();
        const tail = connMatch[3].trim();
        const tailWords = tail.split(/\s+/);
        if (tailWords.length >= 3 && tailWords.length <= 8) {
          const chunks = splitClauseChunks(tail);
          const lastWord = tailWords[tailWords.length - 1];
          let trap = "";
          if (conn !== "denn" && FINITE_AUX_RE.test(lastWord) && tailWords.length >= 3) {
            const cleanVerb = lastWord.replace(/[.!?]+$/, "");
            const endPunct = (/[.!?]$/.exec(lastWord) || ["."])[0];
            const innerWords = tailWords.slice(0, -1);
            const lastInner = innerWords[innerWords.length - 1].replace(/[.!?]+$/, "");
            innerWords[innerWords.length - 1] = `${lastInner}${endPunct}`;
            trap = `${mainPart}, ${conn} ${innerWords[0]} ${cleanVerb} ${innerWords.slice(1).join(" ")}`.replace(/\s+/g, " ").trim();
          }
          uBucket.transforms.push({
            id: `mc_tr_${item.id}`,
            rule: `${sourceTag} · ${conn}`,
            prompt: `${item.w}${zhHint}`,
            prefix: `${mainPart}, ${conn}`,
            chunks,
            trap,
            tip: conn === "denn"
              ? "Nach denn steht das Verb auf Position 2!"
              : `Nach „${conn}“ steht das konjugierte Verb am Ende!`,
            a: item.aex || "",
            isCsv: true,
          });

          const connOpts = conn === "denn" ? ["denn", "weil", "dass", "ob"]
            : conn === "weil" ? ["weil", "denn", "dass", "als"]
            : conn === "ob" ? ["ob", "dass", "weil", "wenn"]
            : ["dass", "weil", "ob", "wenn"];

          uBucket.clozes.push({
            id: `mc_cn_${item.id}`,
            rule: `${sourceTag} · Konjunktion`,
            s: `${mainPart}, ___ ${tail}`,
            ans: conn,
            opts: connOpts,
            tip: `${item.w}${zhHint}`,
            a: item.aex || "",
            isCsv: true,
          });
          continue;
        }
      }

      // 2. Verb + Preposition Extractor from CSV Headword e.g. "verlieben (sich in)"
      const pvMatch = PREP_VERB_INFO_RE.exec(w);
      if (pvMatch) {
        const verbBase = `${pvMatch[2] ? "sich " : ""}${pvMatch[1]}`;
        const prep = pvMatch[3].toLowerCase();
        const pvKey = `${verbBase.toLowerCase()}|${prep}|${ex.toLowerCase()}`;
        if (!seenPrepKeys.has(pvKey) && blankPrepInSentence(ex, prep).hasBlank) {
          seenPrepKeys.add(pvKey);
          minedPreps.push({
            id: `mc_pv_${item.id}`,
            lvl: item.lvl || "A2",
            unitId: uBucket.id,
            v: verbBase,
            p: prep,
            kasus: ["mit", "von", "bei", "nach", "zu"].includes(prep) ? "Dat" : "Akk/Dat",
            ex,
            a: item.aex || "",
            isCsv: true,
          });
        }
      }

      // 3. Separable Verb Satzklammer Miner (verified from CSV conjugation!)
      const sepMatch = SEP_VERB_INFO_RE.exec(w);
      if (sepMatch) {
        const pref = sepMatch[1].toLowerCase();
        const endRe = new RegExp(`\\s+${pref}([\\.!?]?)$`, "i");
        const endM = endRe.exec(ex);
        if (endM && words.length >= 4) {
          const blanked = ex.replace(endRe, ` ___${endM[1] || ""}`);
          const prefDistractors = pickUniqueStrings(["ab", "an", "auf", "aus", "ein", "mit", "nach", "vor", "zu", "weiter"], pref, 3);
          uBucket.clozes.push({
            id: `mc_sp_${item.id}`,
            rule: `${sourceTag} · Trennbares Verb`,
            s: blanked,
            ans: pref,
            opts: [pref, ...prefDistractors],
            tip: `Trennbares Verb (${w.split(",")[0].trim()}) → Vorsilbe am Satzende!`,
            a: item.aex || "",
            isCsv: true,
          });
          continue;
        }
      }

      // 4. Modal / Perfekt Final-Verb Klammer Candidate
      if (words.length >= 5 && MODAL_OR_AUX_START_RE.test(words.slice(0, -1).join(" "))) {
        const lastRaw = words[words.length - 1];
        const punct = (/[.!?]$/.exec(lastRaw) || [""])[0];
        const cleanEnd = lastRaw.replace(/[.!?]+$/, "");
        if (/^[a-zäöüß]{5,}$/.test(cleanEnd) && (cleanEnd.endsWith("en") || cleanEnd.startsWith("ge") || cleanEnd.endsWith("iert") || cleanEnd.endsWith("t"))) {
          modalTailPool.push({ item, uBucket, ex, cleanEnd, punct, sourceTag, zhHint });
        }
      }

      // 5. Clean Shadowing / Phonetik Addition
      if (words.length >= 5 && words.length <= 10 && item.aex) {
        uBucket.phonetik.push({
          id: `mc_ph_${item.id}`,
          focus: `${sourceTag} · Nachsprechen`,
          s: ex,
          target: item.w.split(",")[0].trim(),
          tip: item.zh || "Auf Satzmelodie und Endungen achten!",
          a: item.aex,
          isCsv: true,
        });
      }
    }

    const allTails = modalTailPool.map((m) => m.cleanEnd);
    for (const m of modalTailPool) {
      const blanked = `${m.ex.slice(0, m.ex.length - (m.cleanEnd.length + m.punct.length))}___${m.punct}`;
      const sameEnding = allTails.filter((t) => m.cleanEnd.endsWith("en") ? t.endsWith("en") : !t.endsWith("en"));
      const distractors = pickUniqueStrings(sameEnding.length >= 6 ? sameEnding : allTails, m.cleanEnd, 3);
      if (distractors.length >= 3) {
        m.uBucket.clozes.push({
          id: `mc_mk_${m.item.id}`,
          rule: `${m.sourceTag} · Satzklammer`,
          s: blanked,
          ans: m.cleanEnd,
          opts: [m.cleanEnd, ...distractors],
          tip: `${m.item.w.split(",")[0].trim()}${m.zhHint}`,
          a: m.item.aex || "",
          isCsv: true,
        });
      }
    }

    kbState.mined.unitsMap = unitsMap;
    kbState.mined.prepVerbs = minedPreps;
  }

  /* =========================================================
     1. KURSBUCH ECHO-STUDIO (iOS-SAFE MEDIA RECORDER)
     ========================================================= */
  function pickRecorderMime() {
    if (typeof MediaRecorder === "undefined" || !MediaRecorder.isTypeSupported) return "";
    for (const m of ["audio/mp4", "audio/webm;codecs=opus", "audio/webm", "audio/ogg"]) {
      if (MediaRecorder.isTypeSupported(m)) return m;
    }
    return "";
  }

  function setAudioSessionType(type) {
    try {
      if (navigator.audioSession && "type" in navigator.audioSession) {
        navigator.audioSession.type = type;
      }
    } catch (_) {}
  }

  function stopKbEcho() {
    clearTimeout(kbAutoStopTimer);
    try { kbEchoAudio.pause(); } catch (_) {}
    if (kbRecorder) {
      kbRecorder.onstop = null;
      kbRecorder.ondataavailable = null;
      if (kbRecording) { try { kbRecorder.stop(); } catch (_) {} }
      kbRecorder = null;
    }
    if (kbStream) {
      kbStream.getTracks().forEach((t) => t.stop());
      kbStream = null;
    }
    setAudioSessionType("playback");
    if (kbEchoUrl) { URL.revokeObjectURL(kbEchoUrl); kbEchoUrl = null; }
    kbRecording = false;
  }

  function playBlobOnEl(url, btnEl) {
    return new Promise((resolve) => {
      let done = false;
      const finish = (st) => {
        if (done) return;
        done = true;
        kbEchoAudio.removeEventListener("ended", onEnd);
        kbEchoAudio.removeEventListener("error", onErr);
        if (btnEl) btnEl.classList.remove("playing");
        resolve(st);
      };
      const onEnd = () => finish("ok");
      const onErr = () => finish("error");
      kbEchoAudio.pause();
      kbEchoAudio.addEventListener("ended", onEnd);
      kbEchoAudio.addEventListener("error", onErr);
      if (btnEl) btnEl.classList.add("playing");
      kbEchoAudio.src = url;
      kbEchoAudio.currentTime = 0;
      kbEchoAudio.playbackRate = 1.0;
      const p = kbEchoAudio.play();
      if (p && p.catch) p.catch(() => finish("blocked"));
    });
  }

  /* =========================================================
     2. KURSBUCH UI SWITCHER, LEVEL & UNIT FILTERS (MERGED!)
     ========================================================= */
  function getMergedUnits() {
    ensureMinedUpToDate();
    const merged = new Map();

    for (const u of kbState.data.units) {
      merged.set(u.id, {
        ...u,
        redemittel: [...u.redemittel],
        transforms: [...u.transforms],
        clozes: [...u.clozes],
        phonetik: [...u.phonetik],
      });
    }

    if (kbState.includeCsv) {
      for (const [uid, mu] of Object.entries(kbState.mined.unitsMap)) {
        if (!merged.has(uid)) {
          merged.set(uid, {
            id: uid,
            lvl: mu.lvl,
            unit: mu.unit,
            title: mu.title,
            redemittel: [],
            transforms: [...mu.transforms],
            clozes: [...mu.clozes],
            phonetik: [...mu.phonetik],
          });
        } else {
          const target = merged.get(uid);
          target.transforms.push(...mu.transforms);
          target.clozes.push(...mu.clozes);
          target.phonetik.push(...mu.phonetik);
        }
      }
    }

    const lvlRank = { A1: 1, A2: 2, B1: 3 };
    return Array.from(merged.values()).sort((a, b) => {
      const ld = (lvlRank[a.lvl] || 9) - (lvlRank[b.lvl] || 9);
      if (ld !== 0) return ld;
      return String(a.unit).localeCompare(String(b.unit), "de", { numeric: true });
    });
  }

  function getAvailableLevels() {
    const lvls = new Set();
    for (const u of getMergedUnits()) lvls.add(u.lvl);
    for (const v of kbState.data.irregularVerbs) lvls.add(v.lvl);
    for (const p of kbState.data.prepVerbs) lvls.add(p.lvl);
    return ["A1", "A2", "B1"].filter((l) => lvls.has(l));
  }

  function getFilteredUnits() {
    return getMergedUnits().filter((u) => {
      if (kbState.level !== "ALL" && u.lvl !== kbState.level) return false;
      if (kbState.unitId !== "ALL" && u.id !== kbState.unitId) return false;
      return true;
    });
  }

  function getFilteredVerbs() {
    if (kbState.level === "ALL") return kbState.data.irregularVerbs;
    const list = kbState.data.irregularVerbs.filter((v) => v.lvl === kbState.level);
    return list.length ? list : kbState.data.irregularVerbs;
  }

  function getFilteredPreps() {
    ensureMinedUpToDate();
    const base = [...kbState.data.prepVerbs];
    if (kbState.includeCsv) {
      const mined = kbState.unitId !== "ALL"
        ? kbState.mined.prepVerbs.filter((p) => p.unitId === kbState.unitId)
        : kbState.mined.prepVerbs;
      base.push(...mined);
    }
    if (kbState.level === "ALL") return base;
    const list = base.filter((p) => p.lvl === kbState.level);
    return list.length ? list : base;
  }

  function refreshKursbuchBadges() {
    if (!WB()) return;
    for (const [k, elId] of KB_BADGES) {
      const el = document.getElementById(elId);
      if (!el) continue;
      const claimed = WB().hasClaimedDailyGame(k);
      el.textContent = claimed ? "✅" : "🎁 +1 ❤️";
      el.classList.toggle("claimed", claimed);
    }
    if (kbCsvToggleBtn) {
      kbCsvToggleBtn.classList.toggle("active", kbState.includeCsv);
      kbCsvToggleBtn.textContent = kbState.includeCsv ? "📓 Vokabelheft: AN" : "📓 Vokabelheft: AUS";
    }
  }

  function renderKursbuchFilters() {
    if (!kbLevelStrip || !kbUnitGrid || !WB()) return;
    const allUnits = getMergedUnits();
    const avail = getAvailableLevels();
    if (kbState.level !== "ALL" && !avail.includes(kbState.level)) kbState.level = "ALL";

    kbLevelStrip.innerHTML = "";
    const makeLvlChip = (lvlKey, label) => {
      const btn = document.createElement("button");
      btn.className = `chip ${kbState.level === lvlKey ? "active" : ""}`;
      btn.textContent = label;
      btn.addEventListener("click", () => {
        WB().playSfx("tap");
        kbState.level = lvlKey;
        kbState.unitId = "ALL";
        renderKursbuchFilters();
      });
      kbLevelStrip.appendChild(btn);
    };
    makeLvlChip("ALL", "Alle");
    for (const l of avail) makeLvlChip(l, l);

    const unitsForLvl = allUnits.filter((u) => kbState.level === "ALL" || u.lvl === kbState.level);
    if (kbState.unitId !== "ALL" && !unitsForLvl.some((u) => u.id === kbState.unitId)) {
      kbState.unitId = "ALL";
    }

    kbUnitGrid.innerHTML = "";
    const allUnitBtn = document.createElement("button");
    allUnitBtn.className = `unit-chip ${kbState.unitId === "ALL" ? "active" : ""}`;
    allUnitBtn.textContent = `Alle (${unitsForLvl.length})`;
    allUnitBtn.addEventListener("click", () => {
      WB().playSfx("tap");
      kbState.unitId = "ALL";
      renderKursbuchFilters();
    });
    kbUnitGrid.appendChild(allUnitBtn);

    for (const u of unitsForLvl) {
      const btn = document.createElement("button");
      btn.className = `unit-chip ${kbState.unitId === u.id ? "active" : ""}`;
      btn.textContent = kbState.level === "ALL" ? `${u.lvl}·${u.unit}` : u.unit;
      btn.title = u.title;
      btn.addEventListener("click", () => {
        WB().playSfx("tap");
        kbState.unitId = u.id;
        renderKursbuchFilters();
      });
      kbUnitGrid.appendChild(btn);
    }

    updateKursbuchMeta();
  }

  function updateKursbuchMeta() {
    if (!kbUnitMeta || !kbMasteredCount || !WB()) return;
    if (!kbState.loaded) {
      kbUnitMeta.textContent = "⏳ Lade Kursbuch-Daten…";
      return;
    }
    const units = getFilteredUnits();
    const gp = ensureGrammarProgress();
    let totalItems = 0;
    let masteredItems = 0;
    let csvCount = 0;

    for (const u of units) {
      const all = [...u.transforms, ...u.clozes, ...u.redemittel, ...u.phonetik];
      totalItems += all.length;
      for (const item of all) {
        if (item.isCsv) csvCount++;
        if (gp.mastered[item.id]) masteredItems++;
      }
    }

    if (kbState.unitId !== "ALL" && units.length === 1) {
      const u = units[0];
      kbUnitMeta.textContent = `📘 ${u.lvl} · ${u.unit}: ${u.title}${csvCount ? ` (+${csvCount} Heft)` : ""}`;
    } else if (units.length) {
      kbUnitMeta.textContent = `📘 ${units.length} Einh.${csvCount ? ` · +${csvCount} Vokabelheft` : ""} · ${kbState.data.irregularVerbs.length} Verben`;
    } else {
      kbUnitMeta.textContent = "⚠️ Noch keine grammar.json";
    }
    kbMasteredCount.textContent = `${masteredItems}/${totalItems} ✅`;
    refreshKursbuchBadges();
  }

  function switchGamesMode(mode) {
    kbState.mode = mode;
    const isKb = mode === "kursbuch";
    if (gamesModeSeg) {
      gamesModeSeg.querySelectorAll(".kb-mode-btn").forEach((b) => {
        b.classList.toggle("active", b.dataset.gmode === mode);
      });
    }
    if (wordsGamesPanel) wordsGamesPanel.classList.toggle("hidden", isKb);
    if (kursbuchPanel) kursbuchPanel.classList.toggle("hidden", !isKb);
    if (gameFilterDock) gameFilterDock.classList.toggle("hidden", isKb);
    if (isKb) {
      renderKursbuchFilters();
      refreshKursbuchBadges();
    }
  }

  if (gamesModeSeg) {
    gamesModeSeg.querySelectorAll(".kb-mode-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        WB().playSfx("tap");
        switchGamesMode(btn.dataset.gmode);
      });
    });
  }

  if (kbCsvToggleBtn) {
    kbCsvToggleBtn.addEventListener("click", () => {
      WB().playSfx("tap");
      kbState.includeCsv = !kbState.includeCsv;
      renderKursbuchFilters();
      WB().showToast(kbState.includeCsv ? "📓 Vokabelheft-Sätze: AN!" : "📘 Nur reines Kursbuch aktiv");
    });
  }

  /* =========================================================
     3. SHARED GAME FINISH SCREEN (+1 ❤️/DAY + QUESTS!)
     ========================================================= */
  function showKbFinish(gameKey, title, score, total, replayFn) {
    stopKbEcho();
    gameModalBar.style.width = "100%";
    gameModalProg.textContent = "Fertig!";
    const passed = score >= Math.ceil(total * 0.5);
    const gotDaily = passed ? WB().claimDailyGameReward(gameKey) : false;

    if (passed) {
      if (gameKey === "kb_transform") WB().recordQuestProgress("build_games", 1);
      WB().recordQuestProgress("play_game", 1);
      WB().playSfx("fanfare");
      WB().haptic([20, 45, 25]);
      WB().launchConfetti();
    } else {
      WB().playSfx("tap");
    }
    refreshKursbuchBadges();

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
        ${!passed ? `<p style="font-size:0.8rem;color:var(--muted);margin-bottom:12px;">Ab 50% gibt’s heute ❤️ +1 & zählt für die Tages-Mission!</p>` : ""}
        ${rewardBadges ? `<div style="display:flex;flex-wrap:wrap;justify-content:center;gap:8px;margin-bottom:16px;">${rewardBadges}</div>` : ""}
        <button class="next-q-btn" id="kbReplayBtn">🔄 Nochmal (Neue Variation!)</button>
        <button class="reveal-btn icon-reveal" id="kbBackBtn" style="margin-top:8px;font-size:0.95rem;">Zurück zum Kursbuch</button>
      </div>
    `;
    gameModalBody.querySelector("#kbReplayBtn").addEventListener("click", replayFn);
    gameModalBody.querySelector("#kbBackBtn").addEventListener("click", closeModalCleanly);
  }

  /* =========================================================
     4. MODE 1: 🔀 SATZ-UMBAU & FEHLER-DETEKTIV (3 VARIATIONS!)
     ========================================================= */
  function startTransformSuperDrill() {
    WB().pausePodcastIfRunning();
    const units = getFilteredUnits();
    const pool = [];
    for (const u of units) {
      for (const t of u.transforms) pool.push({ ...t, unitLabel: `${u.lvl} ${u.unit}` });
    }
    if (pool.length < 1) {
      WB().showToast("⚠️ Keine Satzbau-Aufgaben in dieser Auswahl!");
      return;
    }

    const gp = ensureGrammarProgress();
    const ordered = shuffle(pool).sort((a, b) => (gp.mastered[a.id] ? 1 : 0) - (gp.mastered[b.id] ? 1 : 0));
    const questions = ordered.slice(0, Math.min(6, ordered.length));
    let idx = 0, score = 0, combo = 0;

    function renderQ() {
      if (idx >= questions.length) {
        showKbFinish("kb_transform", "🔀 Satz-Umbau & Detektiv", score, questions.length, startTransformSuperDrill);
        return;
      }
      const item = questions[idx];
      const next = questions[idx + 1];
      if (item.a) WB().preloadAudio(item.a);
      if (next && next.a) WB().preloadAudio(next.a);

      const fullCorrect = item.prefix ? `${item.prefix} ${item.chunks.join(" ")}` : item.chunks.join(" ");
      const modes = ["bubbles"];
      if (item.trap) modes.push("detektiv");
      if (item.chunks.length >= 2) modes.push("endchunk");
      const varMode = modes[Math.floor(Math.random() * modes.length)];

      setModalHeader(`🔀 Satz-Umbau (${item.unitLabel})`, idx, questions.length, combo);

      if (varMode === "detektiv") {
        const opts = shuffle([
          { text: fullCorrect, ok: true },
          { text: item.trap, ok: false },
        ]);
        gameModalBody.innerHTML = `
          <div class="quiz-prompt-box">
            <span class="kb-rule-pill">🔍 Fehler-Detektiv · ${esc(item.rule)}</span>
            <div class="quiz-sub-zh" style="margin:6px 0 4px;">Welcher Satz ist grammatisch <strong>richtig</strong>?</div>
            ${item.prompt ? `<div style="font-size:0.78rem;color:var(--muted);">${esc(item.prompt)}</div>` : ""}
          </div>
          <div class="quiz-options" id="kbDetOpts"></div>
          <div id="kbTrFb"></div>
        `;
        const optsEl = gameModalBody.querySelector("#kbDetOpts");
        let answered = false;
        opts.forEach((opt) => {
          const btn = document.createElement("button");
          btn.className = "quiz-opt-btn";
          btn.textContent = opt.text;
          btn.addEventListener("click", () => {
            if (answered) return;
            answered = true;
            if (opt.ok) {
              score++; combo++; btn.classList.add("correct");
              WB().playSfx("correct"); WB().haptic(15);
            } else {
              combo = 0; btn.classList.add("wrong");
              WB().playSfx("wrong");
              optsEl.querySelectorAll(".quiz-opt-btn").forEach((b) => {
                if (b.textContent === fullCorrect) b.classList.add("correct");
              });
            }
            markGrammarMastered(item.id, opt.ok, item.rule, "🔍");
            WB().playAudioFile(item.a, fullCorrect);
            const fbEl = gameModalBody.querySelector("#kbTrFb");
            fbEl.innerHTML = `
              <div class="quiz-feedback">
                <div style="font-weight:900;color:${opt.ok ? "var(--das)" : "var(--die)"};margin-bottom:4px;">${opt.ok ? "✅ Adlerauge!" : "❌ Falle erkannt!"}</div>
                <div style="font-size:0.9rem;font-weight:800;margin-bottom:4px;">${esc(fullCorrect)}</div>
                ${item.tip ? `<div class="anatomy-chip">💡 ${esc(item.tip)}</div>` : ""}
              </div>
              <button class="next-q-btn" id="kbNextTrBtn">${idx + 1 < questions.length ? "→" : "🎉"}</button>
            `;
            fbEl.querySelector("#kbNextTrBtn").addEventListener("click", () => { idx++; renderQ(); });
          });
          optsEl.appendChild(btn);
        });
        return;
      }

      if (varMode === "endchunk") {
        const lastChunk = item.chunks[item.chunks.length - 1];
        const stemFront = (item.prefix ? `${item.prefix} ` : "") + item.chunks.slice(0, -1).join(" ");
        const distractors = pickUniqueStrings([
          ...pool.map((p) => p.chunks[p.chunks.length - 1]),
          ...item.chunks.slice(0, -1),
        ], lastChunk, 3);
        const opts = shuffle([lastChunk, ...distractors]);

        gameModalBody.innerHTML = `
          <div class="quiz-prompt-box">
            <span class="kb-rule-pill">⚡ Satz-Finish · ${esc(item.rule)}</span>
            ${item.prompt ? `<div style="font-size:0.78rem;color:var(--muted);margin:5px 0;">${esc(item.prompt)}</div>` : ""}
            <div class="cloze-sentence">${esc(stemFront)} <span class="cloze-blank">_____</span></div>
          </div>
          <div class="quiz-options" id="kbEndOpts"></div>
          <div id="kbTrFb"></div>
        `;
        const optsEl = gameModalBody.querySelector("#kbEndOpts");
        let answered = false;
        opts.forEach((opt) => {
          const btn = document.createElement("button");
          btn.className = "quiz-opt-btn";
          btn.textContent = opt;
          btn.addEventListener("click", () => {
            if (answered) return;
            answered = true;
            const isRight = opt === lastChunk;
            if (isRight) { score++; combo++; btn.classList.add("correct"); WB().playSfx("correct"); WB().haptic(15); }
            else {
              combo = 0; btn.classList.add("wrong"); WB().playSfx("wrong");
              optsEl.querySelectorAll(".quiz-opt-btn").forEach((b) => { if (b.textContent === lastChunk) b.classList.add("correct"); });
            }
            markGrammarMastered(item.id, isRight, item.rule, "⚡");
            WB().playAudioFile(item.a, fullCorrect);
            const fbEl = gameModalBody.querySelector("#kbTrFb");
            fbEl.innerHTML = `
              <div class="quiz-feedback">
                <div style="font-weight:800;margin-bottom:4px;">${esc(fullCorrect)}</div>
                ${item.tip ? `<div class="anatomy-chip">💡 ${esc(item.tip)}</div>` : ""}
              </div>
              <button class="next-q-btn" id="kbNextTrBtn">${idx + 1 < questions.length ? "→" : "🎉"}</button>
            `;
            fbEl.querySelector("#kbNextTrBtn").addEventListener("click", () => { idx++; renderQ(); });
          });
          optsEl.appendChild(btn);
        });
        return;
      }

      const targetChunks = item.chunks;
      const targetStr = targetChunks.join(" ");
      let bubblePool = shuffle(targetChunks.map((text, pos) => ({ text, pos })));
      if (bubblePool.map((x) => x.text).join(" ") === targetStr && bubblePool.length > 1) {
        [bubblePool[0], bubblePool[1]] = [bubblePool[1], bubblePool[0]];
      }
      let placed = [], solved = false, hadMistake = false, checkMarks = null;

      gameModalBody.innerHTML = `
        <div class="quiz-prompt-box" style="padding:12px;">
          <span class="kb-rule-pill">🔀 Satz-Umbau · ${esc(item.rule)}</span>
          ${item.prompt ? `<div style="font-size:0.84rem;color:var(--ink-2);margin:6px 0 4px;font-weight:700;">${esc(item.prompt)}</div>` : ""}
          ${item.prefix ? `<div class="kb-prefix-box">${esc(item.prefix)} …</div>` : ""}
        </div>
        <div class="sp-tray" id="kbTrTray"></div>
        <div class="sp-pool" id="kbTrPool"></div>
        <div class="sp-actions" id="kbTrActions">
          <button class="audio-btn ico-only" id="kbTrResetBtn">↩️</button>
          <button class="next-q-btn" id="kbTrCheckBtn" style="margin-top:0;flex:1;">✅ Prüfen</button>
        </div>
        <div id="kbTrFb"></div>
      `;

      const trayEl = gameModalBody.querySelector("#kbTrTray");
      const poolEl = gameModalBody.querySelector("#kbTrPool");
      const resetBtn = gameModalBody.querySelector("#kbTrResetBtn");
      const checkBtn = gameModalBody.querySelector("#kbTrCheckBtn");
      const fbEl = gameModalBody.querySelector("#kbTrFb");

      function paint() {
        trayEl.classList.toggle("wrong", Boolean(checkMarks && !solved));
        trayEl.classList.toggle("correct", solved);
        trayEl.innerHTML = "";
        if (!placed.length) trayEl.innerHTML = `<span class="sp-placeholder">Bausteine in richtiger Reihenfolge antippen…</span>`;
        else placed.forEach((b, pos) => {
          const markClass = checkMarks && checkMarks[pos] ? (checkMarks[pos] === "ok" ? "bubble-ok" : "bubble-bad") : "";
          const btn = document.createElement("button");
          btn.className = `sp-bubble placed ${markClass}`;
          btn.textContent = b.text;
          btn.addEventListener("click", () => {
            if (solved) return;
            WB().playSfx("tap"); checkMarks = null;
            placed.splice(pos, 1); bubblePool.push(b); paint();
          });
          trayEl.appendChild(btn);
        });

        poolEl.innerHTML = "";
        bubblePool.forEach((b, pos) => {
          const btn = document.createElement("button");
          btn.className = "sp-bubble";
          btn.textContent = b.text;
          btn.addEventListener("click", () => {
            if (solved) return;
            WB().playSfx("tap"); checkMarks = null;
            bubblePool.splice(pos, 1); placed.push(b); paint();
          });
          poolEl.appendChild(btn);
        });
        checkBtn.disabled = placed.length !== targetChunks.length || solved;
      }

      resetBtn.addEventListener("click", () => {
        if (solved) return;
        WB().playSfx("tap");
        checkMarks = null;
        bubblePool = shuffle(targetChunks.map((text, pos) => ({ text, pos })));
        placed = [];
        paint();
      });

      checkBtn.addEventListener("click", () => {
        if (solved) return;
        const isRight = placed.map((x) => x.text).join(" ") === targetStr;
        if (isRight) {
          solved = true; checkMarks = placed.map(() => "ok");
          score++; combo = hadMistake ? 1 : combo + 1;
          WB().playSfx("correct"); WB().haptic(16);
          markGrammarMastered(item.id, !hadMistake, item.rule, "🔀");
          paint();
          gameModalBody.querySelector("#kbTrActions").classList.add("hidden");
          WB().playAudioFile(item.a, fullCorrect);
          fbEl.innerHTML = `
            <div class="quiz-feedback">
              <div style="font-weight:900;color:var(--das);margin-bottom:4px;">✅ Perfekt gebaut!</div>
              <div style="font-size:0.94rem;font-weight:800;margin-bottom:5px;">${esc(fullCorrect)}</div>
              ${item.tip ? `<div class="anatomy-chip">💡 ${esc(item.tip)}</div>` : ""}
            </div>
            <button class="next-q-btn" id="kbNextTrBtn">${idx + 1 < questions.length ? "→" : "🎉"}</button>
          `;
          fbEl.querySelector("#kbNextTrBtn").addEventListener("click", () => { idx++; renderQ(); });
        } else {
          hadMistake = true; combo = 0; WB().playSfx("wrong"); WB().haptic([20, 30, 20]);
          checkMarks = placed.map((b, pos) => (b.text === targetChunks[pos] ? "ok" : "bad"));
          paint();
          trayEl.classList.remove("wiggle"); void trayEl.offsetWidth; trayEl.classList.add("wiggle");
          fbEl.innerHTML = `<div class="quiz-feedback"><div style="color:var(--die);font-weight:800;font-size:0.84rem;margin-bottom:3px;">❌ Rot = falsche Position · Tipp:</div>${item.tip ? `<div class="anatomy-chip">💡 ${esc(item.tip)}</div>` : `<div style="font-size:0.86rem;font-weight:700;">${esc(fullCorrect)}</div>`}</div>`;
        }
        fbEl.scrollIntoView({ behavior: "smooth", block: "nearest" });
      });

      paint();
    }

    gameModal.classList.remove("hidden");
    renderQ();
  }

  /* =========================================================
     5. MODE 2: 🎯 GRAMMATIK- & REDEMITTEL-BLITZ
     ========================================================= */
  function startKursbuchClozeDrill() {
    WB().pausePodcastIfRunning();
    const units = getFilteredUnits();
    const pool = [];
    const allRedemittelAnswers = [];

    for (const u of units) {
      for (const r of u.redemittel) allRedemittelAnswers.push(r.gap);
    }

    for (const u of units) {
      for (const c of u.clozes) {
        pool.push({
          id: c.id,
          unitLabel: `${u.lvl} ${u.unit}`,
          rule: c.rule,
          s: c.s,
          ans: c.ans,
          opts: c.opts && c.opts.length >= 2 ? c.opts : [c.ans],
          tip: c.tip,
          a: c.a,
          fullText: c.s.replace(/_{2,}/g, c.ans),
        });
      }
      for (const r of u.redemittel) {
        if (!r.gap || !r.de.includes(r.gap)) continue;
        const blanked = r.de.replace(r.gap, "___");
        const opts = r.opts && r.opts.length >= 2
          ? (r.opts.includes(r.gap) ? r.opts : [r.gap, ...r.opts.slice(0, 3)])
          : [r.gap, ...pickUniqueStrings(allRedemittelAnswers, r.gap, 3)];
        pool.push({
          id: r.id,
          unitLabel: `${u.lvl} ${u.unit}`,
          rule: `💬 ${r.cat}`,
          s: blanked,
          ans: r.gap,
          opts,
          tip: r.tip,
          a: r.a,
          fullText: r.de,
        });
      }
    }

    if (pool.length < 2) {
      WB().showToast("⚠️ Mindestens 2 Grammatik-Lücken in dieser Auswahl nötig!");
      return;
    }

    const gp = ensureGrammarProgress();
    const ordered = shuffle(pool).sort((a, b) => (gp.mastered[a.id] ? 1 : 0) - (gp.mastered[b.id] ? 1 : 0));
    const questions = ordered.slice(0, Math.min(8, ordered.length));
    let idx = 0, score = 0, combo = 0;

    function renderQ() {
      if (idx >= questions.length) {
        showKbFinish("kb_cloze", "🎯 Grammatik- & Redemittel-Blitz", score, questions.length, startKursbuchClozeDrill);
        return;
      }
      const q = questions[idx];
      const next = questions[idx + 1];
      if (q.a) WB().preloadAudio(q.a);
      if (next && next.a) WB().preloadAudio(next.a);

      setModalHeader(`🎯 Grammatik (${q.unitLabel})`, idx, questions.length, combo);
      const sentHtml = esc(q.s).replace(/_{2,}/g, `<span class="cloze-blank">_____</span>`);
      const options = shuffle(q.opts);

      gameModalBody.innerHTML = `
        <div class="quiz-prompt-box">
          <span class="kb-rule-pill">${esc(q.rule)}</span>
          <div class="cloze-sentence" id="kbClozeSent" style="margin-top:7px;">${sentHtml}</div>
          <button class="audio-btn primary ico-only" id="kbClozePlayBtn" aria-label="Anhören"><span class="wave-bars"><i></i><i></i><i></i></span><span>💬</span></button>
        </div>
        <div class="quiz-options" id="kbClozeOpts"></div>
        <div id="kbClozeFb"></div>
      `;

      const playBtn = gameModalBody.querySelector("#kbClozePlayBtn");
      playBtn.addEventListener("click", () => WB().playAudioFile(q.a, q.fullText, playBtn));

      const optsEl = gameModalBody.querySelector("#kbClozeOpts");
      let answered = false;
      options.forEach((opt) => {
        const btn = document.createElement("button");
        btn.className = "quiz-opt-btn";
        btn.textContent = opt;
        btn.addEventListener("click", () => {
          if (answered) return;
          answered = true;
          const isRight = opt === q.ans;
          if (isRight) { score++; combo++; btn.classList.add("correct"); WB().playSfx("correct"); WB().haptic(15); }
          else {
            combo = 0; btn.classList.add("wrong"); WB().playSfx("wrong");
            optsEl.querySelectorAll(".quiz-opt-btn").forEach((b) => { if (b.textContent === q.ans) b.classList.add("correct"); });
          }
          markGrammarMastered(q.id, isRight, q.rule, "🎯");
          const sentEl = gameModalBody.querySelector("#kbClozeSent");
          if (sentEl) sentEl.innerHTML = esc(q.s).replace(/_{2,}/g, `<span class="ex-hl das">${esc(q.ans)}</span>`);
          WB().playAudioFile(q.a, q.fullText, playBtn);

          const fbEl = gameModalBody.querySelector("#kbClozeFb");
          fbEl.innerHTML = `
            <div class="quiz-feedback">
              <div style="font-weight:900;color:${isRight ? "var(--das)" : "var(--die)"};margin-bottom:4px;">${isRight ? "✅ Richtig!" : `❌ Lösung: ${esc(q.ans)}`}</div>
              ${q.tip ? `<div class="anatomy-chip">💡 ${esc(q.tip)}</div>` : ""}
            </div>
            <button class="next-q-btn" id="kbNextClozeBtn">${idx + 1 < questions.length ? "→" : "🎉"}</button>
          `;
          fbEl.querySelector("#kbNextClozeBtn").addEventListener("click", () => { idx++; renderQ(); });
        });
        optsEl.appendChild(btn);
      });
    }

    gameModal.classList.remove("hidden");
    renderQ();
  }

  /* =========================================================
     6. MODE 3: ⚡ STAMMFORMEN-SPRINT (3-FORMEN + HAT/IST)
     ========================================================= */
  function startVerbsSprint() {
    WB().pausePodcastIfRunning();
    const verbs = getFilteredVerbs();
    if (verbs.length < 4) {
      WB().showToast("⚠️ Mindestens 4 Verben in grammar.json nötig!");
      return;
    }

    const gp = ensureGrammarProgress();
    const ordered = shuffle(verbs).sort((a, b) => (gp.mastered[a.id] ? 1 : 0) - (gp.mastered[b.id] ? 1 : 0));
    const questions = ordered.slice(0, Math.min(10, ordered.length));
    let idx = 0, score = 0, combo = 0;

    function renderQ() {
      if (idx >= questions.length) {
        showKbFinish("kb_verbs", "⚡ Stammformen-Sprint", score, questions.length, startVerbsSprint);
        return;
      }
      const v = questions[idx];
      const next = questions[idx + 1];
      const spoken = `${v.inf}, ${v.prt}, ${v.prf}`;
      if (v.a) WB().preloadAudio(v.a);
      if (next && next.a) WB().preloadAudio(next.a);

      const askModes = ["prt", "prf"];
      if (v.p3 && v.p3 !== v.inf) askModes.push("p3");
      const askMode = askModes[idx % askModes.length];

      let target = v.prt;
      let labelAsk = "Präteritum (er/sie)";
      let distractors = [];

      if (askMode === "prt") {
        target = v.prt;
        labelAsk = "Präteritum (ich / er / sie)";
        distractors = pickUniqueStrings(verbs.map((x) => x.prt), target, 3);
      } else if (askMode === "prf") {
        target = v.prf;
        labelAsk = "Perfekt (hat / ist + Partizip II)";
        const swappedAux = v.sein ? v.prf.replace(/^ist\s+/, "hat ") : v.prf.replace(/^hat\s+/, "ist ");
        const others = pickUniqueStrings(verbs.map((x) => x.prf), target, 2);
        distractors = pickUniqueStrings([swappedAux, ...others], target, 3);
      } else {
        target = v.p3;
        labelAsk = "Präsens (er / es / sie)";
        distractors = pickUniqueStrings(verbs.map((x) => x.p3), target, 3);
      }

      const opts = shuffle([target, ...distractors]);
      setModalHeader(`⚡ Verben (${v.lvl})`, idx, questions.length, combo);

      gameModalBody.innerHTML = `
        <div class="quiz-prompt-box">
          <span class="kb-rule-pill">${labelAsk}</span>
          <div class="verb-trio-row">
            <span class="vt-chip">${esc(v.inf)}</span>
            <span class="vt-arrow">→</span>
            <span class="vt-chip ${askMode === "prt" ? "blank" : ""}">${askMode === "prt" ? "???" : esc(v.prt)}</span>
            <span class="vt-arrow">→</span>
            <span class="vt-chip ${askMode === "prf" ? "blank" : ""}">${askMode === "prf" ? "???" : esc(v.prf)}</span>
          </div>
          ${askMode === "p3" ? `<div class="quiz-sub-zh">er / es / sie <strong>_____</strong></div>` : ""}
          <button class="audio-btn primary ico-only" id="kbVerbPlayBtn" style="margin-top:6px;"><span class="wave-bars"><i></i><i></i><i></i></span><span>🔊</span></button>
        </div>
        <div class="quiz-options" id="kbVerbOpts"></div>
        <div id="kbVerbFb"></div>
      `;

      const playBtn = gameModalBody.querySelector("#kbVerbPlayBtn");
      playBtn.addEventListener("click", () => WB().playAudioFile(v.a, spoken, playBtn));

      const optsEl = gameModalBody.querySelector("#kbVerbOpts");
      let answered = false;
      opts.forEach((opt) => {
        const btn = document.createElement("button");
        btn.className = "quiz-opt-btn";
        btn.textContent = opt;
        btn.addEventListener("click", () => {
          if (answered) return;
          answered = true;
          const isRight = opt === target;
          if (isRight) { score++; combo++; btn.classList.add("correct"); WB().playSfx("correct"); WB().haptic(15); }
          else {
            combo = 0; btn.classList.add("wrong"); WB().playSfx("wrong");
            optsEl.querySelectorAll(".quiz-opt-btn").forEach((b) => { if (b.textContent === target) b.classList.add("correct"); });
          }
          markGrammarMastered(v.id, isRight, v.inf, "⚡");
          WB().playAudioFile(v.a, spoken, playBtn);

          const fbEl = gameModalBody.querySelector("#kbVerbFb");
          fbEl.innerHTML = `
            <div class="quiz-feedback">
              <div style="font-weight:900;font-size:0.95rem;">${esc(v.inf)}${v.p3 ? ` (${esc(v.p3)})` : ""} · ${esc(v.prt)} · ${esc(v.prf)}</div>
              ${v.sein ? `<div class="anatomy-chip">💡 Perfekt mit <strong>sein</strong> (*)</div>` : ""}
            </div>
            <button class="next-q-btn" id="kbNextVBtn">${idx + 1 < questions.length ? "→" : "🎉"}</button>
          `;
          fbEl.querySelector("#kbNextVBtn").addEventListener("click", () => { idx++; renderQ(); });
        });
        optsEl.appendChild(btn);
      });
    }

    gameModal.classList.remove("hidden");
    renderQ();
  }

  /* =========================================================
     7. MODE 4: 🔗 VERBEN + PRÄPOSITIONEN (AKK / DAT BLITZ)
     ========================================================= */
  function blankPrepInSentence(ex, prep) {
    if (!ex) return { html: "___", note: "", hasBlank: false };
    const escPrep = prep.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const plainRe = new RegExp(`(^|\\s)${escPrep}(?=\\s|[.,!?]|$)`, "i");
    if (plainRe.test(ex)) {
      return {
        html: esc(ex).replace(new RegExp(`(^|\\s)(${escPrep})(?=\\s|[.,!?]|$)`, "i"), `$1<span class="cloze-blank">___</span>`),
        note: "",
        hasBlank: true,
      };
    }
    const contrMap = {
      von: { re: /\bvom\b/i, hint: "(dem)" },
      an: { re: /\b(am|ans)\b/i, hint: "(dem/das)" },
      in: { re: /\b(im|ins)\b/i, hint: "(dem/das)" },
      zu: { re: /\b(zum|zur)\b/i, hint: "(dem/der)" },
      auf: { re: /\baufs\b/i, hint: "(das)" },
      für: { re: /\bfürs\b/i, hint: "(das)" },
      um: { re: /\bums\b/i, hint: "(das)" },
    };
    const cm = contrMap[prep.toLowerCase()];
    if (cm && cm.re.test(ex)) {
      return {
        html: esc(ex).replace(cm.re, `<span class="cloze-blank">___</span> ${cm.hint}`),
        note: `${prep} + Artikel verschmolzen`,
        hasBlank: true,
      };
    }
    return { html: esc(ex), note: "", hasBlank: false };
  }

  function startPrepVerbsDrill() {
    WB().pausePodcastIfRunning();
    const preps = getFilteredPreps();
    if (preps.length < 4) {
      WB().showToast("⚠️ Mindestens 4 Präpositions-Verben nötig!");
      return;
    }

    const gp = ensureGrammarProgress();
    const ordered = shuffle(preps).sort((a, b) => (gp.mastered[a.id] ? 1 : 0) - (gp.mastered[b.id] ? 1 : 0));
    const questions = ordered.slice(0, Math.min(10, ordered.length));
    const allPreps = Array.from(new Set(preps.map((p) => p.p)));
    let idx = 0, score = 0, combo = 0;

    function renderQ() {
      if (idx >= questions.length) {
        showKbFinish("kb_prep", "🔗 Verben + Präpositionen", score, questions.length, startPrepVerbsDrill);
        return;
      }
      const pv = questions[idx];
      const next = questions[idx + 1];
      if (pv.a) WB().preloadAudio(pv.a);
      if (next && next.a) WB().preloadAudio(next.a);

      const askKasus = idx % 3 === 2 && (pv.kasus === "Akk" || pv.kasus === "Dat");
      setModalHeader(`🔗 Verben + Präp. (${pv.lvl})`, idx, questions.length, combo);

      if (askKasus) {
        gameModalBody.innerHTML = `
          <div class="quiz-prompt-box">
            <span class="kb-rule-pill">🎯 Kasus-Blitz</span>
            <div class="gender-noun-big" style="margin:6px 0;">${esc(pv.v)} + <strong>${esc(pv.p)}</strong></div>
            ${pv.ex ? `<div class="quiz-sub-zh" style="margin-bottom:8px;">„${esc(pv.ex)}“</div>` : ""}
            <button class="audio-btn primary ico-only" id="kbPrepPlayBtn"><span class="wave-bars"><i></i><i></i><i></i></span><span>💬</span></button>
          </div>
          <div class="gender-btn-row" style="grid-template-columns:repeat(2,1fr);">
            <button class="g-sort-btn der" data-k="Akk">Akkusativ</button>
            <button class="g-sort-btn das" data-k="Dat">Dativ</button>
          </div>
          <div id="kbPrepFb"></div>
        `;
        const playBtn = gameModalBody.querySelector("#kbPrepPlayBtn");
        playBtn.addEventListener("click", () => WB().playAudioFile(pv.a, pv.ex || `${pv.v} ${pv.p}`, playBtn));

        let answered = false;
        gameModalBody.querySelectorAll("[data-k]").forEach((btn) => {
          btn.addEventListener("click", () => {
            if (answered) return;
            answered = true;
            const isRight = btn.dataset.k === pv.kasus;
            if (isRight) { score++; combo++; btn.classList.add("correct"); WB().playSfx("correct"); WB().haptic(15); }
            else { combo = 0; btn.classList.add("wrong"); WB().playSfx("wrong"); }
            markGrammarMastered(pv.id, isRight, `${pv.v} + ${pv.p}`, "🔗");
            WB().playAudioFile(pv.a, pv.ex || `${pv.v} ${pv.p}`, playBtn);
            const fbEl = gameModalBody.querySelector("#kbPrepFb");
            fbEl.innerHTML = `
              <div class="quiz-feedback">
                <div style="font-weight:900;color:${isRight ? "var(--das)" : "var(--die)"};margin-bottom:4px;">${isRight ? "✅ Genau!" : `❌ Richtig: ${pv.kasus === "Akk" ? "Akkusativ" : "Dativ"}`}</div>
                <div style="font-size:0.88rem;font-weight:800;">${esc(pv.v)} + ${esc(pv.p)} (${esc(pv.kasus)})</div>
              </div>
              <button class="next-q-btn" id="kbNextPrepBtn">${idx + 1 < questions.length ? "→" : "🎉"}</button>
            `;
            fbEl.querySelector("#kbNextPrepBtn").addEventListener("click", () => { idx++; renderQ(); });
          });
        });
        return;
      }

      const blankInfo = blankPrepInSentence(pv.ex, pv.p);
      const distractors = pickUniqueStrings(allPreps, pv.p, 3);
      const opts = shuffle([pv.p, ...distractors]);

      gameModalBody.innerHTML = `
        <div class="quiz-prompt-box">
          <span class="kb-rule-pill">${pv.isCsv ? "📓 Vokabelheft · " : ""}${esc(pv.v)} + ___ (${esc(pv.kasus)})</span>
          <div class="cloze-sentence" id="kbPrepSent" style="margin-top:7px;">${blankInfo.html}</div>
          <button class="audio-btn primary ico-only" id="kbPrepPlayBtn"><span class="wave-bars"><i></i><i></i><i></i></span><span>💬</span></button>
        </div>
        <div class="quiz-options" style="grid-template-columns:repeat(2,1fr);" id="kbPrepOpts"></div>
        <div id="kbPrepFb"></div>
      `;

      const playBtn = gameModalBody.querySelector("#kbPrepPlayBtn");
      playBtn.addEventListener("click", () => WB().playAudioFile(pv.a, pv.ex || `${pv.v} ${pv.p}`, playBtn));

      const optsEl = gameModalBody.querySelector("#kbPrepOpts");
      let answered = false;
      opts.forEach((opt) => {
        const btn = document.createElement("button");
        btn.className = "quiz-opt-btn";
        btn.style.textAlign = "center";
        btn.textContent = opt;
        btn.addEventListener("click", () => {
          if (answered) return;
          answered = true;
          const isRight = opt === pv.p;
          if (isRight) { score++; combo++; btn.classList.add("correct"); WB().playSfx("correct"); WB().haptic(15); }
          else {
            combo = 0; btn.classList.add("wrong"); WB().playSfx("wrong");
            optsEl.querySelectorAll(".quiz-opt-btn").forEach((b) => { if (b.textContent === pv.p) b.classList.add("correct"); });
          }
          markGrammarMastered(pv.id, isRight, `${pv.v} + ${pv.p}`, "🔗");
          const sentEl = gameModalBody.querySelector("#kbPrepSent");
          if (sentEl && pv.ex) sentEl.textContent = pv.ex;
          WB().playAudioFile(pv.a, pv.ex || `${pv.v} ${pv.p}`, playBtn);

          const fbEl = gameModalBody.querySelector("#kbPrepFb");
          fbEl.innerHTML = `
            <div class="quiz-feedback">
              <div style="font-weight:900;color:${isRight ? "var(--das)" : "var(--die)"};margin-bottom:4px;">${isRight ? "✅ Richtig!" : `❌ Lösung: ${esc(pv.v)} + ${esc(pv.p)}`}</div>
              ${blankInfo.note ? `<div class="anatomy-chip">💡 ${esc(blankInfo.note)}</div>` : ""}
            </div>
            <button class="next-q-btn" id="kbNextPrepBtn">${idx + 1 < questions.length ? "→" : "🎉"}</button>
          `;
          fbEl.querySelector("#kbNextPrepBtn").addEventListener("click", () => { idx++; renderQ(); });
        });
        optsEl.appendChild(btn);
      });
    }

    gameModal.classList.remove("hidden");
    renderQ();
  }

  /* =========================================================
     8. MODE 5: 🎙️ PHONETIK & REDEMITTEL ECHO-STUDIO
     ========================================================= */
  function startPhonetikStudio() {
    WB().pausePodcastIfRunning();
    const units = getFilteredUnits();
    const coreDeck = [];
    const csvDeck = [];
    for (const u of units) {
      for (const p of u.phonetik) {
        const entry = { id: p.id, unitLabel: `${u.lvl} ${u.unit}`, badge: p.isCsv ? p.focus : `🔊 ${p.focus}`, s: p.s, target: p.target, tip: p.tip, a: p.a };
        if (p.isCsv) csvDeck.push(entry);
        else coreDeck.push(entry);
      }
      for (const r of u.redemittel) {
        coreDeck.push({ id: r.id, unitLabel: `${u.lvl} ${u.unit}`, badge: `💬 ${r.cat}`, s: r.de, target: r.gap, tip: r.tip, a: r.a });
      }
    }
    const deck = [...coreDeck, ...shuffle(csvDeck).slice(0, 12)];
    if (!deck.length) {
      WB().showToast("⚠️ Keine Phonetik/Redemittel in dieser Auswahl!");
      return;
    }

    let idx = 0;

    function renderCard() {
      stopKbEcho();
      const item = deck[idx];
      const next = deck[(idx + 1) % deck.length];
      if (item.a) WB().preloadAudio(item.a);
      if (next && next.a) WB().preloadAudio(next.a);

      setModalHeader(`🎙️ Phonetik (${item.unitLabel})`, idx, deck.length, 0);

      gameModalBody.innerHTML = `
        <div class="quiz-prompt-box">
          <span class="kb-rule-pill">${esc(item.badge)}</span>
          <div class="cloze-sentence" style="margin:9px 0 6px;">${esc(item.s)}</div>
          ${item.target ? `<div style="font-size:0.84rem;font-weight:800;color:var(--accent-ink);margin-bottom:5px;">🎯 ${esc(item.target)}</div>` : ""}
          ${item.tip ? `<div class="anatomy-chip">💡 ${esc(item.tip)}</div>` : ""}
        </div>

        <div class="card-audio-row compact-icons" style="margin:10px 0;">
          <button class="audio-btn primary big-ico" id="kbPhPlay" aria-label="Anhören"><span class="wave-bars"><i></i><i></i><i></i></span><span>🔊</span></button>
          <button class="audio-btn echo-ico" id="kbPhRec" aria-label="Aufnehmen">🎤</button>
          <button class="audio-btn echo-self hidden" id="kbPhSelf" aria-label="Meine Stimme">🗣️</button>
          <button class="audio-btn echo-cmp hidden" id="kbPhCmp" aria-label="Vergleich">🔁</button>
        </div>
        <div style="text-align:center;"><span class="echo-status hidden" id="kbPhStatus"></span></div>

        <div class="rate-row" style="grid-template-columns:46px 1fr 46px;margin-top:12px;">
          <button class="rate-btn nav" id="kbPhPrev">‹</button>
          <button class="rate-btn good" id="kbPhDone">✅ Geübt!</button>
          <button class="rate-btn nav" id="kbPhNext">›</button>
        </div>
      `;

      const playBtn = gameModalBody.querySelector("#kbPhPlay");
      const recBtn = gameModalBody.querySelector("#kbPhRec");
      const selfBtn = gameModalBody.querySelector("#kbPhSelf");
      const cmpBtn = gameModalBody.querySelector("#kbPhCmp");
      const statusEl = gameModalBody.querySelector("#kbPhStatus");

      playBtn.addEventListener("click", () => WB().playAudioFile(item.a, item.s, playBtn));

      recBtn.addEventListener("click", async () => {
        if (kbRecording && kbRecorder) {
          clearTimeout(kbAutoStopTimer);
          kbEchoAudio.pause();
          kbRecorder.stop();
          return;
        }
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || typeof MediaRecorder === "undefined") {
          WB().showToast("🎤 Mikrofon wird hier nicht unterstützt.");
          return;
        }
        try {
          WB().stopAudio();
          setAudioSessionType("play-and-record");
          kbStream = await navigator.mediaDevices.getUserMedia({ audio: true });
          if (gameModal.classList.contains("hidden")) {
            kbStream.getTracks().forEach((t) => t.stop()); kbStream = null; setAudioSessionType("playback"); return;
          }
          kbChunks = [];
          kbMime = pickRecorderMime();
          const rec = kbMime ? new MediaRecorder(kbStream, { mimeType: kbMime }) : new MediaRecorder(kbStream);
          kbRecorder = rec;
          rec.ondataavailable = (ev) => { if (ev.data && ev.data.size > 0) kbChunks.push(ev.data); };
          rec.onstop = () => {
            kbRecording = false;
            clearTimeout(kbAutoStopTimer);
            const finalMime = rec.mimeType || kbMime || "audio/mp4";
            if (kbStream) { kbStream.getTracks().forEach((t) => t.stop()); kbStream = null; }
            setAudioSessionType("playback");
            recBtn.classList.remove("recording");
            recBtn.textContent = "🎤";
            if (kbChunks.length > 0) {
              if (kbEchoUrl) URL.revokeObjectURL(kbEchoUrl);
              kbEchoUrl = URL.createObjectURL(new Blob(kbChunks, { type: finalMime }));
              selfBtn.classList.remove("hidden");
              cmpBtn.classList.remove("hidden");
              statusEl.classList.remove("hidden");
              statusEl.textContent = "✅ Aufgenommen! Tippe 🗣️ oder 🔁";
              playBlobOnEl(kbEchoUrl, selfBtn);
            } else {
              statusEl.classList.remove("hidden");
              statusEl.textContent = "⚠️ Zu kurz gesprochen!";
            }
          };
          kbRecording = true;
          rec.start(200);
          WB().haptic(15);
          recBtn.classList.add("recording");
          recBtn.textContent = "⏹️";
          statusEl.classList.remove("hidden");
          statusEl.textContent = "🎙️ Laut nachsprechen! (⏹️ Stopp)";
          kbAutoStopTimer = setTimeout(() => { if (kbRecording && kbRecorder) kbRecorder.stop(); }, 6500);
        } catch (_) {
          setAudioSessionType("playback");
          WB().showToast("🎤 Bitte Mikrofon-Zugriff erlauben!");
        }
      });

      selfBtn.addEventListener("click", () => {
        if (!kbEchoUrl) return;
        statusEl.textContent = "🗣️ Deine Stimme…";
        playBlobOnEl(kbEchoUrl, selfBtn);
      });

      cmpBtn.addEventListener("click", async () => {
        if (!kbEchoUrl) return;
        statusEl.textContent = "🎧 1. Katja…";
        await WB().playAudioFile(item.a, item.s, playBtn);
        await new Promise((r) => setTimeout(r, 240));
        if (!kbEchoUrl || gameModal.classList.contains("hidden")) return;
        statusEl.textContent = "🗣️ 2. Du!";
        await playBlobOnEl(kbEchoUrl, selfBtn);
        statusEl.textContent = "✨ Vergleich fertig!";
      });

      gameModalBody.querySelector("#kbPhPrev").addEventListener("click", () => {
        WB().playSfx("tap");
        idx = (idx - 1 + deck.length) % deck.length;
        renderCard();
      });
      gameModalBody.querySelector("#kbPhNext").addEventListener("click", () => {
        WB().playSfx("tap");
        idx = (idx + 1) % deck.length;
        renderCard();
      });
      gameModalBody.querySelector("#kbPhDone").addEventListener("click", () => {
        WB().playSfx("swipeGood");
        WB().haptic(14);
        markGrammarMastered(item.id, true, item.badge, "🎙️");
        if (idx + 1 >= deck.length) {
          showKbFinish("kb_phonetik", "🎙️ Phonetik & Redemittel", deck.length, deck.length, startPhonetikStudio);
        } else {
          idx++;
          renderCard();
        }
      });
    }

    gameModal.classList.remove("hidden");
    renderCard();
  }

  /* =========================================================
     9. MODE 6: 📚 KOMPAKT-SPICKZETTEL (VERBEN · PRÄP · REGELN)
     ========================================================= */
  function openReferenceSheet() {
    WB().playSfx("tap");
    let tab = "verbs";
    let q = "";

    const prepsList = getFilteredPreps();
    gameModalTitle.textContent = "📚 Kursbuch-Spickzettel";
    gameModalProg.textContent = `${kbState.data.irregularVerbs.length + prepsList.length}`;
    gameModalCombo.classList.add("hidden");
    gameModalBar.style.width = "100%";

    gameModalBody.innerHTML = `
      <div class="seg-group" id="kbRefTabs" style="width:100%;display:grid;grid-template-columns:repeat(3,1fr);margin-bottom:8px;">
        <button class="seg-btn active" data-reftab="verbs">⚡ Verben</button>
        <button class="seg-btn" data-reftab="prep">🔗 Präp.</button>
        <button class="seg-btn" data-reftab="rules">📘 Einheiten</button>
      </div>
      <input type="search" id="kbRefSearch" class="spell-input" style="width:100%;margin-bottom:8px;padding:7px 11px;font-weight:600;" placeholder="Suchen (z. B. fahren, freuen, E6)…" />
      <div class="pod-queue-list" id="kbRefList" style="max-height:52dvh;"></div>
    `;

    const listEl = gameModalBody.querySelector("#kbRefList");
    const searchEl = gameModalBody.querySelector("#kbRefSearch");

    function paintRef() {
      const ql = q.trim().toLowerCase();
      listEl.innerHTML = "";
      const frag = document.createDocumentFragment();

      if (tab === "verbs") {
        const rows = getFilteredVerbs().filter((v) => !ql || v.inf.toLowerCase().includes(ql) || v.prt.toLowerCase().includes(ql) || v.prf.toLowerCase().includes(ql));
        for (const v of rows) {
          const btn = document.createElement("button");
          btn.className = "pod-q-item";
          btn.innerHTML = `
            <div class="pod-q-left">
              <strong>${esc(v.inf)}${v.p3 ? ` <span style="font-weight:600;color:var(--muted);">(${esc(v.p3)})</span>` : ""}</strong>
              <span>${esc(v.prt)} · ${esc(v.prf)}</span>
            </div>
            <div class="pod-q-right">${v.sein ? `<span class="lvl-pill">sein</span>` : ""}<span>🔊</span></div>
          `;
          btn.addEventListener("click", () => WB().playAudioFile(v.a, `${v.inf}, ${v.prt}, ${v.prf}`));
          frag.appendChild(btn);
        }
      } else if (tab === "prep") {
        const rows = getFilteredPreps().filter((p) => !ql || p.v.toLowerCase().includes(ql) || p.p.toLowerCase().includes(ql) || p.ex.toLowerCase().includes(ql));
        for (const p of rows) {
          const btn = document.createElement("button");
          btn.className = "pod-q-item";
          btn.innerHTML = `
            <div class="pod-q-left">
              <strong>${esc(p.v)} + ${esc(p.p)}</strong>
              <span>${esc(p.ex)}</span>
            </div>
            <div class="pod-q-right"><span class="lvl-pill">${esc(p.kasus)}</span><span>🔊</span></div>
          `;
          btn.addEventListener("click", () => WB().playAudioFile(p.a, p.ex || `${p.v} ${p.p}`));
          frag.appendChild(btn);
        }
      } else {
        const units = getFilteredUnits().filter((u) => !ql || u.unit.toLowerCase().includes(ql) || u.title.toLowerCase().includes(ql) || u.transforms.some((t) => t.rule.toLowerCase().includes(ql)) || u.clozes.some((c) => c.rule.toLowerCase().includes(ql)));
        for (const u of units) {
          const rules = Array.from(new Set([...u.transforms.map((t) => t.rule), ...u.clozes.map((c) => c.rule)])).slice(0, 6);
          const btn = document.createElement("button");
          btn.className = "pod-q-item";
          btn.innerHTML = `
            <div class="pod-q-left">
              <strong>${esc(u.lvl)} · ${esc(u.unit)}: ${esc(u.title)}</strong>
              <span>${esc(rules.join(" · "))}</span>
            </div>
            <div class="pod-q-right"><span>🎯</span></div>
          `;
          btn.addEventListener("click", () => {
            WB().playSfx("tap");
            kbState.level = u.lvl;
            kbState.unitId = u.id;
            renderKursbuchFilters();
            closeModalCleanly();
            WB().showToast(`📘 Filter auf ${u.lvl} ${u.unit} (${u.title}) gesetzt!`);
          });
          frag.appendChild(btn);
        }
      }

      if (!frag.childNodes.length) {
        listEl.innerHTML = `<div class="empty-state">Keine Treffer 🌱</div>`;
      } else {
        listEl.appendChild(frag);
      }
    }

    gameModalBody.querySelectorAll("#kbRefTabs .seg-btn").forEach((b) => {
      b.addEventListener("click", () => {
        WB().playSfx("tap");
        tab = b.dataset.reftab;
        gameModalBody.querySelectorAll("#kbRefTabs .seg-btn").forEach((x) => x.classList.toggle("active", x === b));
        paintRef();
      });
    });

    searchEl.addEventListener("input", () => { q = searchEl.value; paintRef(); });
    paintRef();
    gameModal.classList.remove("hidden");
  }

  /* =========================================================
     10. BOOTSTRAP & MODAL CLEANUP
     ========================================================= */
  const bindLaunch = (id, fn) => {
    const el = document.getElementById(id);
    if (el) el.addEventListener("click", fn);
  };

  bindLaunch("kbLaunchTransformBtn", startTransformSuperDrill);
  bindLaunch("kbLaunchClozeBtn", startKursbuchClozeDrill);
  bindLaunch("kbLaunchVerbsBtn", startVerbsSprint);
  bindLaunch("kbLaunchPrepBtn", startPrepVerbsDrill);
  bindLaunch("kbLaunchPhonetikBtn", startPhonetikStudio);
  bindLaunch("kbLaunchRefBtn", openReferenceSheet);

  if (closeGameModalBtn) {
    closeGameModalBtn.addEventListener("click", stopKbEcho);
  }
  document.querySelectorAll(".nav-btn").forEach((btn) => {
    btn.addEventListener("click", stopKbEcho);
  });

  async function initGrammar() {
    try {
      const res = await fetch("./grammar.json", { cache: "no-cache" });
      if (!res.ok) throw new Error("grammar.json not found");
      const json = await res.json();
      kbState.data = {
        units: Array.isArray(json.units) ? json.units : [],
        irregularVerbs: Array.isArray(json.irregularVerbs) ? json.irregularVerbs : [],
        prepVerbs: Array.isArray(json.prepVerbs) ? json.prepVerbs : [],
      };
      kbState.loaded = true;
    } catch (_) {
      kbState.loaded = true;
    }
    ensureMinedUpToDate();
    renderKursbuchFilters();
    refreshKursbuchBadges();
  }

  initGrammar();
})();