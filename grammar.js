/* =========================================================
   GRAMMAR.JS — v7.5 Grammatik Core + Zero-API Vokabelheft Miner
   Multi-Select [⬜/☑️] Levels & Units | Smart Stammformen
   Bottom Mode+Filter Dock | 📓 Inside Chip Row | ➡️ Emoji UI
   ========================================================= */
(function () {
  const gamesModeSeg = document.getElementById("gamesModeSeg");
  const wordsGamesPanel = document.getElementById("wordsGamesPanel");
  const grammatikPanel = document.getElementById("grammatikPanel");
  const gameFilterDock = document.getElementById("gameFilterDock");
  const gameFilterToggle = document.getElementById("gameFilterToggle");
  const gameFilterLabel = document.getElementById("gameFilterLabel");
  const gameWordsFilterBody = document.getElementById("gameWordsFilterBody");
  const gameGramFilterBody = document.getElementById("gameGramFilterBody");

  const kbLevelStrip = document.getElementById("kbLevelStrip");
  const kbUnitGrid = document.getElementById("kbUnitGrid");
  const kbUnitMeta = document.getElementById("kbUnitMeta");
  const kbMasteredCount = document.getElementById("kbMasteredCount");
  const kbCsvToggleBtn = document.getElementById("kbCsvToggleBtn");
  const kbFilterClose = document.getElementById("kbFilterClose");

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
    mined: { unitsMap: {}, prepVerbs: [], lastVocabLen: -1 },
    includeCsv: true,
    mode: "words",     // "words" | "grammatik"
    levels: ["ALL"],   // ["ALL"] | ["A1", "A2", ...]
    unitIds: ["ALL"],  // ["ALL"] | ["A2_E1", "A2_E2", ...]
    multi: false,
    unitOpen: false,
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
    if (isRight) gp.mastered[itemId] = (gp.mastered[itemId] || 0) + 1;
    if (label) WB().recordDailyPractice(label, isRight ? emoji : "🔁");
    else WB().saveProgress();
    updateGrammatikMeta();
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

  function openModal() {
    gameModal.classList.remove("hidden");
    if (WB() && WB().syncBulletinLayer) WB().syncBulletinLayer();
  }

  function closeModalCleanly() {
    stopKbEcho();
    if (WB()) WB().stopAudio();
    gameModal.classList.add("hidden");
    if (WB() && WB().syncBulletinLayer) WB().syncBulletinLayer();
  }

  function renderSentWithOptionalTrans(sentenceText, exz, customHtml = "") {
    if (WB() && WB().renderExampleWithTransHtml) {
      return WB().renderExampleWithTransHtml({ ex: sentenceText, exz: exz || "" }, customHtml || esc(sentenceText));
    }
    return customHtml || esc(sentenceText);
  }

  function bindSentTrans(rootEl) {
    if (WB() && WB().bindTransToggles) WB().bindTransToggles(rootEl);
  }

  function renderKbAudioRow(isDialog = false, icon = "💬") {
    if (isDialog) {
      return `<div class="mini-audio-row"><button type="button" class="audio-btn ico-only kb-fb-play-q" aria-label="Frage hören"><span class="wave-bars"><i></i><i></i><i></i></span><span>🗣️</span></button><button type="button" class="audio-btn primary ico-only kb-fb-play-a" aria-label="Antwort hören"><span class="wave-bars"><i></i><i></i><i></i></span><span>💬</span></button></div>`;
    }
    return `<div class="mini-audio-row"><button type="button" class="audio-btn primary ico-only kb-fb-play-a" aria-label="Anhören"><span class="wave-bars"><i></i><i></i><i></i></span><span>${icon}</span></button></div>`;
  }

  function bindKbAudioRow(rootEl, aPath, aTxt, qPath = "", qTxt = "") {
    if (!rootEl) return;
    const qBtn = rootEl.querySelector(".kb-fb-play-q");
    if (qBtn) qBtn.addEventListener("click", (e) => WB().playAudioFile(qPath, qTxt, e.currentTarget));
    const aBtn = rootEl.querySelector(".kb-fb-play-a");
    if (aBtn) aBtn.addEventListener("click", (e) => WB().playAudioFile(aPath, aTxt, e.currentTarget));
  }

  /* =========================================================
     0. ZERO-API DETERMINISTIC VOKABELHEFT SENTENCE MINER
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
      const uid = uLabel ? `${lvl}_${uLabel}` : `${lvl}_VH`;
      if (!unitsMap[uid]) {
        unitsMap[uid] = {
          id: uid,
          lvl,
          unit: uLabel || "Heft",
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
      const shortTag = `📓 ${uBucket.lvl} ${uBucket.unit}`;

      // 1. Subclause Connector Miner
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
            rule: `${shortTag} · ${conn}`,
            prompt: `${item.w}${zhHint}`,
            prefix: `${mainPart}, ${conn}`,
            chunks,
            trap,
            tip: conn === "denn"
              ? "Nach denn steht das Verb auf Position 2!"
              : `Nach „${conn}“ steht das konjugierte Verb am Ende!`,
            a: item.aex || "",
            exz: item.exz || "",
            isCsv: true,
          });

          const connOpts = conn === "denn" ? ["denn", "weil", "dass", "ob"]
            : conn === "weil" ? ["weil", "denn", "dass", "als"]
            : conn === "ob" ? ["ob", "dass", "weil", "wenn"]
            : ["dass", "weil", "ob", "wenn"];

          uBucket.clozes.push({
            id: `mc_cn_${item.id}`,
            rule: `${shortTag} · Konjunktion`,
            s: `${mainPart}, ___ ${tail}`,
            ans: conn,
            opts: connOpts,
            tip: `${item.w}${zhHint}`,
            a: item.aex || "",
            exz: item.exz || "",
            isCsv: true,
          });
          continue;
        }
      }

      // 2. Verb + Preposition Extractor from Headword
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
            exz: item.exz || "",
            a: item.aex || "",
            isCsv: true,
          });
        }
      }

      // 3. Separable Verb Satzklammer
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
            rule: `${shortTag} · Trennbar`,
            s: blanked,
            ans: pref,
            opts: [pref, ...prefDistractors],
            tip: `Trennbares Verb (${w.split(",")[0].trim()}) → Vorsilbe am Satzende!`,
            a: item.aex || "",
            exz: item.exz || "",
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
          modalTailPool.push({ item, uBucket, ex, cleanEnd, punct, shortTag, zhHint });
        }
      }

      // 5. Shadowing / Phonetik Addition
      if (words.length >= 5 && words.length <= 10 && item.aex) {
        uBucket.phonetik.push({
          id: `mc_ph_${item.id}`,
          focus: shortTag,
          s: ex,
          exz: item.exz || "",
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
          rule: `${m.shortTag} · Satzklammer`,
          s: blanked,
          ans: m.cleanEnd,
          opts: [m.cleanEnd, ...distractors],
          tip: `${m.item.w.split(",")[0].trim()}${m.zhHint}`,
          a: m.item.aex || "",
          exz: m.item.exz || "",
          isCsv: true,
        });
      }
    }

    kbState.mined.unitsMap = unitsMap;
    kbState.mined.prepVerbs = minedPreps;
  }

  /* =========================================================
     1. GRAMMATIK ECHO-STUDIO (iOS-SAFE MEDIA RECORDER)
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
     2. BOTTOM MODE + MULTI-SELECT [⬜/☑️] FILTER DOCK SYNC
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
        dialogs: [...(u.dialogs || [])],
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
            dialogs: [],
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
      if (!kbState.levels.includes("ALL") && !kbState.levels.includes(u.lvl)) return false;
      if (!kbState.unitIds.includes("ALL") && !kbState.unitIds.includes(u.id)) return false;
      return true;
    });
  }

  function getFilteredVerbs() {
    if (kbState.levels.includes("ALL")) return kbState.data.irregularVerbs;
    const list = kbState.data.irregularVerbs.filter((v) => kbState.levels.includes(v.lvl));
    return list.length ? list : kbState.data.irregularVerbs;
  }

  function getFilteredPreps() {
    ensureMinedUpToDate();
    const base = [...kbState.data.prepVerbs];
    if (kbState.includeCsv) {
      const mined = !kbState.unitIds.includes("ALL")
        ? kbState.mined.prepVerbs.filter((p) => kbState.unitIds.includes(p.unitId))
        : kbState.mined.prepVerbs;
      base.push(...mined);
    }
    if (kbState.levels.includes("ALL")) return base;
    const list = base.filter((p) => kbState.levels.includes(p.lvl));
    return list.length ? list : base;
  }

  function syncDockFilterLabel() {
    if (!WB()) return;
    if (kbState.mode !== "grammatik") {
      WB().updateAllFilterLabels();
      return;
    }
    if (!gameFilterToggle || !gameFilterLabel) return;
    let lbl = kbState.multi ? "☑️ Alle" : "Alle";
    let active = Boolean(kbState.multi);
    const uAct = kbState.unitIds.filter((x) => x !== "ALL");
    const lAct = kbState.levels.filter((x) => x !== "ALL");
    if (uAct.length === 1) {
      const u = getMergedUnits().find((x) => x.id === uAct[0]);
      lbl = u ? `${u.lvl}·${u.unit}` : uAct[0];
      active = true;
    } else if (uAct.length > 1) {
      lbl = `${uAct.length} Einh.`;
      active = true;
    } else if (lAct.length) {
      lbl = lAct.join("+");
      active = true;
    } else if (!kbState.includeCsv) {
      lbl = "📘";
      active = true;
    }
    gameFilterLabel.textContent = lbl;
    gameFilterToggle.classList.toggle("filtered", active);
  }

  function refreshGrammatikBadges() {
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
      kbCsvToggleBtn.textContent = "📓";
    }
  }

  function renderGrammatikFilters() {
    if (!kbLevelStrip || !kbUnitGrid || !WB()) return;
    const allUnits = getMergedUnits();
    const avail = getAvailableLevels();

    const cleanLvls = kbState.levels.filter((l) => l === "ALL" || avail.includes(l));
    kbState.levels = cleanLvls.length ? cleanLvls : ["ALL"];

    if (kbCsvToggleBtn && kbCsvToggleBtn.parentElement === kbLevelStrip) {
      kbLevelStrip.removeChild(kbCsvToggleBtn);
    }
    kbLevelStrip.innerHTML = "";
    const makeLvlChip = (lvlKey, label) => {
      const isLvl = lvlKey !== "ALL";
      const isAct = kbState.levels.includes(lvlKey);
      const subOpen = isLvl && isAct && kbState.unitOpen;
      const btn = document.createElement("button");
      btn.className = `chip ${isLvl ? "has-sub " : ""}${isAct ? "active " : ""}${subOpen ? "sub-open" : ""}`.trim();
      btn.innerHTML = isLvl ? `${esc(label)} <i class="sub-arrow">🔽</i>` : esc(label);
      btn.addEventListener("click", () => {
        WB().playSfx("tap");
        if (!isLvl) {
          kbState.levels = ["ALL"];
          kbState.unitIds = ["ALL"];
          kbState.unitOpen = false;
        } else {
          const wasActive = kbState.levels.includes(lvlKey);
          kbState.levels = WB().toggleChipValue(kbState.levels, lvlKey, kbState.multi);
          const validUnits = allUnits.filter((u) => kbState.levels.includes("ALL") || kbState.levels.includes(u.lvl)).map((u) => u.id);
          const keptUnits = kbState.unitIds.filter((id) => validUnits.includes(id));
          kbState.unitIds = keptUnits.length ? keptUnits : ["ALL"];
          if (!kbState.multi) {
            kbState.unitOpen = wasActive ? !kbState.unitOpen : true;
            if (!wasActive) kbState.unitIds = ["ALL"];
          } else {
            kbState.unitOpen = kbState.levels.some((l) => l !== "ALL");
          }
        }
        renderGrammatikFilters();
      });
      kbLevelStrip.appendChild(btn);
    };
    makeLvlChip("ALL", "Alle");
    for (const l of avail) makeLvlChip(l, l);
    if (kbCsvToggleBtn) kbLevelStrip.appendChild(kbCsvToggleBtn);

    WB().attachMultiToggleBtn(kbLevelStrip, () => kbState.multi, (on) => {
      kbState.multi = on;
      if (!on) {
        kbState.levels = kbState.levels.length ? [kbState.levels[0]] : ["ALL"];
        kbState.unitIds = kbState.unitIds.length ? [kbState.unitIds[0]] : ["ALL"];
        kbState.unitOpen = kbState.levels.some((l) => l !== "ALL") && !kbState.unitIds.includes("ALL");
      } else {
        kbState.unitOpen = kbState.levels.some((l) => l !== "ALL");
      }
      renderGrammatikFilters();
      WB().showToast(on ? "☑️ Mehrfachauswahl AN" : "◻️ Einzelauswahl AN");
    });

    const unitsForLvl = allUnits.filter((u) => kbState.levels.includes("ALL") || kbState.levels.includes(u.lvl));
    const validIds = new Set(unitsForLvl.map((u) => u.id));
    const cleanUnits = kbState.unitIds.filter((id) => validIds.has(id));
    kbState.unitIds = cleanUnits.length ? cleanUnits : ["ALL"];

    kbUnitGrid.innerHTML = "";
    if (kbState.unitOpen && unitsForLvl.length > 0 && !kbState.levels.includes("ALL")) {
      const allUnitBtn = document.createElement("button");
      allUnitBtn.className = `unit-chip ${kbState.unitIds.includes("ALL") ? "active" : ""}`;
      const singleLevel = kbState.levels.length === 1;
      allUnitBtn.textContent = singleLevel ? `Alle ${kbState.levels[0]}` : "Alle Einh.";
      allUnitBtn.addEventListener("click", () => {
        WB().playSfx("tap");
        kbState.unitIds = ["ALL"];
        renderGrammatikFilters();
      });
      kbUnitGrid.appendChild(allUnitBtn);

      for (const u of unitsForLvl) {
        const btn = document.createElement("button");
        btn.className = `unit-chip ${kbState.unitIds.includes(u.id) ? "active" : ""}`;
        btn.textContent = singleLevel ? u.unit : `${u.lvl}·${u.unit}`;
        btn.title = u.title;
        btn.addEventListener("click", () => {
          WB().playSfx("tap");
          kbState.unitIds = WB().toggleChipValue(kbState.unitIds, u.id, kbState.multi);
          renderGrammatikFilters();
        });
        kbUnitGrid.appendChild(btn);
      }
      kbUnitGrid.classList.remove("hidden");
    } else {
      kbUnitGrid.classList.add("hidden");
    }

    updateGrammatikMeta();
    syncDockFilterLabel();
  }

  function updateGrammatikMeta() {
    if (!kbUnitMeta || !kbMasteredCount || !WB()) return;
    if (!kbState.loaded) {
      kbUnitMeta.textContent = "⏳ Lade Grammatik…";
      return;
    }
    const units = getFilteredUnits();
    const gp = ensureGrammarProgress();
    let totalItems = 0;
    let masteredItems = 0;
    let csvCount = 0;

    for (const u of units) {
      const all = [...u.transforms, ...u.clozes, ...u.redemittel, ...u.phonetik, ...(u.dialogs || [])];
      totalItems += all.length;
      for (const item of all) {
        if (item.isCsv) csvCount++;
        if (gp.mastered[item.id]) masteredItems++;
      }
    }

    if (!kbState.unitIds.includes("ALL") && units.length === 1) {
      const u = units[0];
      kbUnitMeta.textContent = `📘 ${u.lvl} · ${u.unit}: ${u.title}${csvCount ? ` (+${csvCount} 📓)` : ""}`;
    } else if (units.length) {
      kbUnitMeta.textContent = `📘 ${units.length} Einh.${csvCount ? ` · +${csvCount} 📓` : ""} · ${kbState.data.irregularVerbs.length} Verben`;
    } else {
      kbUnitMeta.textContent = "⚠️ Noch keine grammar.json";
    }
    kbMasteredCount.textContent = `${masteredItems}/${totalItems} ✅`;
    refreshGrammatikBadges();
  }

  function switchGamesMode(mode) {
    kbState.mode = mode;
    const isGram = mode === "grammatik";
    if (gamesModeSeg) {
      gamesModeSeg.querySelectorAll(".kb-mode-btn").forEach((b) => {
        b.classList.toggle("active", b.dataset.gmode === mode);
      });
    }
    if (wordsGamesPanel) wordsGamesPanel.classList.toggle("hidden", isGram);
    if (grammatikPanel) grammatikPanel.classList.toggle("hidden", !isGram);
    if (gameWordsFilterBody) gameWordsFilterBody.classList.toggle("hidden", isGram);
    if (gameGramFilterBody) gameGramFilterBody.classList.toggle("hidden", !isGram);
    if (isGram) {
      renderGrammatikFilters();
      refreshGrammatikBadges();
    } else {
      syncDockFilterLabel();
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

  if (kbFilterClose && gameFilterDock) {
    kbFilterClose.addEventListener("click", () => {
      WB().playSfx("tap");
      gameFilterDock.classList.add("collapsed");
    });
  }

  if (kbCsvToggleBtn) {
    kbCsvToggleBtn.addEventListener("click", () => {
      WB().playSfx("tap");
      kbState.includeCsv = !kbState.includeCsv;
      renderGrammatikFilters();
      WB().showToast(kbState.includeCsv ? "📓 Vokabelheft: AN!" : "📘 Nur Grammatik aktiv");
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
    refreshGrammatikBadges();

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
        <button class="reveal-btn icon-reveal" id="kbBackBtn" style="margin-top:8px;font-size:0.95rem;">Zurück zu Grammatik</button>
      </div>
    `;
    gameModalBody.querySelector("#kbReplayBtn").addEventListener("click", replayFn);
    gameModalBody.querySelector("#kbBackBtn").addEventListener("click", closeModalCleanly);
  }

  /* =========================================================
     4. MODE 1: 🔀 SATZ-UMBAU & FEHLER-DETEKTIV (4 VARIATIONS!)
     ========================================================= */
  function buildTapMistakeChallenge(fullCorrect, trap) {
    if (!fullCorrect || !trap) return null;
    const norm = (w) => w.toLowerCase().replace(/[.,!?;:„"()]/g, "");
    const trapWords = trap.trim().split(/\s+/).filter(Boolean);
    const corrWords = fullCorrect.trim().split(/\s+/).filter(Boolean);
    if (trapWords.length < 4 || Math.abs(trapWords.length - corrWords.length) > 1) return null;

    const trapNorm = trapWords.map(norm);
    const corrNorm = corrWords.map(norm);
    const sameBag = trapNorm.length === corrNorm.length && [...trapNorm].sort().join("|") === [...corrNorm].sort().join("|");

    if (sameBag) {
      let firstDiff = -1;
      for (let i = 0; i < trapNorm.length; i++) {
        if (trapNorm[i] !== corrNorm[i]) { firstDiff = i; break; }
      }
      if (firstDiff < 0) return null;
      if (firstDiff + 1 < trapNorm.length && trapNorm[firstDiff] === corrNorm[firstDiff + 1] && trapNorm[firstDiff + 1] === corrNorm[firstDiff]) {
        return { words: trapWords, wrongIndices: [firstDiff, firstDiff + 1] };
      }
      const withoutMoved = [...trapNorm.slice(0, firstDiff), ...trapNorm.slice(firstDiff + 1)];
      const corrMinusWord = [...corrNorm];
      const posInCorr = corrMinusWord.lastIndexOf(trapNorm[firstDiff]);
      if (posInCorr >= 0) {
        corrMinusWord.splice(posInCorr, 1);
        if (withoutMoved.join("|") === corrMinusWord.join("|")) {
          return { words: trapWords, wrongIndices: [firstDiff] };
        }
      }
      return null;
    }

    if (trapNorm.length === corrNorm.length) {
      const diffs = [];
      for (let i = 0; i < trapNorm.length; i++) {
        if (trapNorm[i] !== corrNorm[i]) diffs.push(i);
      }
      if (diffs.length >= 1 && diffs.length <= 2) {
        return { words: trapWords, wrongIndices: diffs };
      }
    }
    return null;
  }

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
      const tapChallenge = item.trap ? buildTapMistakeChallenge(fullCorrect, item.trap) : null;
      const modes = ["bubbles"];
      if (tapChallenge) modes.push("tap_mistake", "tap_mistake");
      else if (item.trap) modes.push("detektiv");
      if (item.chunks.length >= 2) modes.push("endchunk");
      const varMode = modes[Math.floor(Math.random() * modes.length)];

      setModalHeader(`🔀 Satz-Umbau (${item.unitLabel})`, idx, questions.length, combo);

      if (varMode === "tap_mistake" && tapChallenge) {
        gameModalBody.innerHTML = `
          <div class="quiz-prompt-box">
            <span class="kb-rule-pill">👆 Finde den Fehler · ${esc(item.rule)}</span>
            <div class="quiz-sub-zh" style="margin:6px 0 4px;">Tippe das <strong>falsche oder verschobene Wort</strong> an:</div>
            ${item.prompt ? `<div style="font-size:0.78rem;color:var(--muted);">${esc(item.prompt)}</div>` : ""}
            <div class="tap-mistake-tray" id="kbTapTray"></div>
          </div>
          <div id="kbTrFb"></div>
        `;
        const trayEl = gameModalBody.querySelector("#kbTapTray");
        let answered = false;

        tapChallenge.words.forEach((word, wIdx) => {
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "tap-word-chip";
          btn.textContent = word;
          btn.addEventListener("click", () => {
            if (answered) return;
            answered = true;
            const isRight = tapChallenge.wrongIndices.includes(wIdx);
            if (isRight) {
              score++; combo++;
              btn.classList.add("ok");
              WB().playSfx("correct"); WB().haptic(15);
            } else {
              combo = 0;
              btn.classList.add("bad");
              WB().playSfx("wrong");
              trayEl.querySelectorAll(".tap-word-chip").forEach((b, bi) => {
                if (tapChallenge.wrongIndices.includes(bi)) b.classList.add("miss");
              });
            }
            markGrammarMastered(item.id, isRight, item.rule, "👆");
            WB().playAudioFile(item.a, fullCorrect);
            const fbEl = gameModalBody.querySelector("#kbTrFb");
            fbEl.innerHTML = `
              <div class="quiz-feedback">
                <div style="font-weight:900;color:${isRight ? "var(--das)" : "var(--die)"};margin-bottom:4px;">${isRight ? "✅ Fehler geschnappt!" : "❌ Gelb gestrichelt = hier lag der Fehler!"}</div>
                <div style="font-size:0.9rem;font-weight:800;margin-bottom:4px;">${renderSentWithOptionalTrans(fullCorrect, item.exz)}</div>
                ${item.tip ? `<div class="anatomy-chip">💡 ${esc(item.tip)}</div>` : ""}
                ${renderKbAudioRow(false)}
              </div>
              <button class="next-q-btn" id="kbNextTrBtn">${idx + 1 < questions.length ? "➡️" : "🎉"}</button>
            `;
            bindSentTrans(fbEl);
            bindKbAudioRow(fbEl, item.a, fullCorrect);
            fbEl.querySelector("#kbNextTrBtn").addEventListener("click", () => { idx++; renderQ(); });
          });
          trayEl.appendChild(btn);
        });
        return;
      }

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
                <div style="font-size:0.9rem;font-weight:800;margin-bottom:4px;">${renderSentWithOptionalTrans(fullCorrect, item.exz)}</div>
                ${item.tip ? `<div class="anatomy-chip">💡 ${esc(item.tip)}</div>` : ""}
                ${renderKbAudioRow(false)}
              </div>
              <button class="next-q-btn" id="kbNextTrBtn">${idx + 1 < questions.length ? "➡️" : "🎉"}</button>
            `;
            bindSentTrans(fbEl);
            bindKbAudioRow(fbEl, item.a, fullCorrect);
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
                <div style="font-weight:800;margin-bottom:4px;">${renderSentWithOptionalTrans(fullCorrect, item.exz)}</div>
                ${item.tip ? `<div class="anatomy-chip">💡 ${esc(item.tip)}</div>` : ""}
                ${renderKbAudioRow(false)}
              </div>
              <button class="next-q-btn" id="kbNextTrBtn">${idx + 1 < questions.length ? "➡️" : "🎉"}</button>
            `;
            bindSentTrans(fbEl);
            bindKbAudioRow(fbEl, item.a, fullCorrect);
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
              <div style="font-size:0.94rem;font-weight:800;margin-bottom:5px;">${renderSentWithOptionalTrans(fullCorrect, item.exz)}</div>
              ${item.tip ? `<div class="anatomy-chip">💡 ${esc(item.tip)}</div>` : ""}
              ${renderKbAudioRow(false)}
            </div>
            <button class="next-q-btn" id="kbNextTrBtn">${idx + 1 < questions.length ? "➡️" : "🎉"}</button>
          `;
          bindSentTrans(fbEl);
          bindKbAudioRow(fbEl, item.a, fullCorrect);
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

    openModal();
    renderQ();
  }

  /* =========================================================
     5. MODE 2: 🎯 GRAMMATIK- & REDEMITTEL-BLITZ
     ========================================================= */
  function startGrammatikClozeDrill() {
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
          exz: c.exz || "",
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
          exz: r.exz || "",
          fullText: r.de,
        });
      }
      for (const d of u.dialogs || []) {
        pool.push({
          id: d.id,
          unitLabel: `${u.lvl} ${u.unit}`,
          rule: `💬 Dialog · ${d.cat}`,
          isDialog: true,
          q: d.q,
          ans: d.ans,
          opts: d.opts && d.opts.length >= 2 ? d.opts : [d.ans],
          tip: d.tip,
          aq: d.aq || "",
          a: d.a || "",
          exz: d.exz || "",
          fullText: d.ans,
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
        showKbFinish("kb_cloze", "🎯 Grammatik- & Redemittel-Blitz", score, questions.length, startGrammatikClozeDrill);
        return;
      }
      const q = questions[idx];
      const next = questions[idx + 1];
      if (q.a) WB().preloadAudio(q.a);
      if (next && next.a) WB().preloadAudio(next.a);

      setModalHeader(q.isDialog ? `💬 Dialog (${q.unitLabel})` : `🎯 Grammatik (${q.unitLabel})`, idx, questions.length, combo);
      const sentHtml = q.isDialog
        ? `<div class="kb-dialog-bubble">🗣️ „${esc(q.q)}“</div>`
        : `<div class="cloze-sentence" id="kbClozeSent" style="margin-top:7px;">${esc(q.s).replace(/_{2,}/g, `<span class="cloze-blank">_____</span>`)}</div>`;
      const options = shuffle(q.opts);

      gameModalBody.innerHTML = `
        <div class="quiz-prompt-box">
          <span class="kb-rule-pill">${esc(q.rule)}</span>
          ${sentHtml}
          <button class="audio-btn primary ico-only" id="kbClozePlayBtn" aria-label="Anhören"><span class="wave-bars"><i></i><i></i><i></i></span><span>💬</span></button>
        </div>
        <div class="quiz-options" id="kbClozeOpts"></div>
        <div id="kbClozeFb"></div>
      `;

      const playBtn = gameModalBody.querySelector("#kbClozePlayBtn");
      if (q.isDialog) {
        if (q.aq) WB().preloadAudio(q.aq);
        playBtn.addEventListener("click", () => WB().playAudioFile(q.aq, q.q, playBtn));
        WB().playAudioFile(q.aq, q.q, playBtn);
      } else {
        playBtn.addEventListener("click", () => WB().playAudioFile(q.a, q.fullText, playBtn));
      }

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
          if (sentEl) {
            const filledHtml = esc(q.s).replace(/_{2,}/g, `<span class="ex-hl das">${esc(q.ans)}</span>`);
            sentEl.innerHTML = renderSentWithOptionalTrans(q.fullText, q.exz, filledHtml);
            bindSentTrans(sentEl);
          }
          const fbEl = gameModalBody.querySelector("#kbClozeFb");
          fbEl.innerHTML = `
            <div class="quiz-feedback">
              <div style="font-weight:900;color:${isRight ? "var(--das)" : "var(--die)"};margin-bottom:4px;">${isRight ? "✅ Richtig!" : `❌ Lösung: ${esc(q.ans)}`}</div>
              ${q.isDialog && q.exz ? `<div style="font-size:0.86rem;margin-bottom:4px;">${renderSentWithOptionalTrans(`${q.q} — ${q.ans}`, q.exz)}</div>` : ""}
              ${q.tip ? `<div class="anatomy-chip">💡 ${esc(q.tip)}</div>` : ""}
              ${renderKbAudioRow(Boolean(q.isDialog))}
            </div>
            <button class="next-q-btn" id="kbNextClozeBtn">${idx + 1 < questions.length ? "➡️" : "🎉"}</button>
          `;
          bindSentTrans(fbEl);
          bindKbAudioRow(fbEl, q.a, q.fullText, q.aq || "", q.q || "");
          WB().playAudioFile(q.a, q.fullText, fbEl.querySelector(".kb-fb-play-a"));
          fbEl.querySelector("#kbNextClozeBtn").addEventListener("click", () => { idx++; renderQ(); });
        });
        optsEl.appendChild(btn);
      });
    }

    openModal();
    renderQ();
  }

  /* =========================================================
     6. MODE 3: ⚡ STAMMFORMEN-SPRINT (2-PART + HAT/IST + LOOKALIKES + ap3)
     ========================================================= */
  function stripAux(prf) {
    return (prf || "").replace(/^(hat|ist)\s+/i, "").trim();
  }

  function pickLookalikeParticiples(targetVerb, allVerbs, count = 3) {
    const targetP = stripAux(targetVerb.prf);
    const tail3 = targetP.slice(-4);
    const tail2 = targetP.slice(-2);
    const pref2 = targetP.slice(0, 3);

    const scored = [];
    const seen = new Set([targetP.toLowerCase()]);
    for (const ov of allVerbs) {
      const p = stripAux(ov.prf);
      const low = p.toLowerCase();
      if (!p || seen.has(low)) continue;
      seen.add(low);
      let sim = 0;
      if (p.slice(-4) === tail3) sim += 4;
      else if (p.slice(-2) === tail2) sim += 2;
      if (p.slice(0, 3) === pref2) sim += 2;
      if (Math.abs(p.length - targetP.length) <= 2) sim += 1;
      scored.push({ p, sim: sim + Math.random() * 0.8 });
    }
    scored.sort((a, b) => b.sim - a.sim);
    return scored.slice(0, count).map((x) => x.p);
  }

  function pickLookalikePrat(targetVerb, allVerbs, count = 3) {
    const targetPrt = targetVerb.prt || "";
    const pref = targetPrt.slice(0, 2);
    const scored = [];
    const seen = new Set([targetPrt.toLowerCase()]);
    for (const ov of allVerbs) {
      const p = ov.prt || "";
      const low = p.toLowerCase();
      if (!p || seen.has(low)) continue;
      seen.add(low);
      let sim = 0;
      if (p.slice(0, 2) === pref) sim += 3;
      if (Math.abs(p.length - targetPrt.length) <= 2) sim += 1;
      scored.push({ p, sim: sim + Math.random() * 0.9 });
    }
    scored.sort((a, b) => b.sim - a.sim);
    return scored.slice(0, count).map((x) => x.p);
  }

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
      if (v.a) WB().preloadAudio(v.a);
      if (v.ap3) WB().preloadAudio(v.ap3);
      if (next && next.a) WB().preloadAudio(next.a);

      const faces = ["prt", "aux", "part2"];
      if (v.p3 && v.p3 !== v.inf) faces.push("p3");
      const face = faces[idx % faces.length];
      setModalHeader(`⚡ Verben (${v.lvl})`, idx, questions.length, combo);

      if (face === "aux") {
        const barePart = stripAux(v.prf);
        const correctAux = v.sein ? "ist" : "hat";
        gameModalBody.innerHTML = `
          <div class="quiz-prompt-box">
            <span class="kb-rule-pill">Perfekt · hat oder ist?</span>
            <div class="verb-trio-row">
              <span class="vt-chip">${esc(v.inf)}</span>
              <span class="vt-arrow">➡️</span>
              <span class="vt-chip blank">___ ${esc(barePart)}</span>
            </div>
          </div>
          <div class="gender-btn-row" style="grid-template-columns:repeat(2,1fr);">
            <button class="g-sort-btn der" data-aux="hat">hat</button>
            <button class="g-sort-btn das" data-aux="ist">ist</button>
          </div>
          <div id="kbVerbFb"></div>
        `;
        let answered = false;
        gameModalBody.querySelectorAll("[data-aux]").forEach((btn) => {
          btn.addEventListener("click", () => {
            if (answered) return;
            answered = true;
            const isRight = btn.dataset.aux === correctAux;
            if (isRight) { score++; combo++; btn.classList.add("correct"); WB().playSfx("correct"); WB().haptic(15); }
            else { combo = 0; btn.classList.add("wrong"); WB().playSfx("wrong"); }
            markGrammarMastered(v.id, isRight, v.inf, "⚡");
            WB().playAudioFile(v.a, `${v.inf}, ${v.prt}, ${v.prf}`);
            const fbEl = gameModalBody.querySelector("#kbVerbFb");
            fbEl.innerHTML = `
              <div class="quiz-feedback">
                <div style="font-weight:900;color:${isRight ? "var(--das)" : "var(--die)"};margin-bottom:4px;">${isRight ? "✅ Genau!" : `❌ Richtig: ${esc(v.prf)}`}</div>
                <div style="font-size:0.88rem;font-weight:800;">${esc(v.inf)}${v.p3 ? ` (${esc(v.p3)})` : ""} · ${esc(v.prt)} · ${esc(v.prf)}</div>
                ${renderKbAudioRow(false, "🔊")}
              </div>
              <button class="next-q-btn" id="kbNextVBtn">${idx + 1 < questions.length ? "➡️" : "🎉"}</button>
            `;
            bindKbAudioRow(fbEl, v.a, `${v.inf}, ${v.prt}, ${v.prf}`);
            fbEl.querySelector("#kbNextVBtn").addEventListener("click", () => { idx++; renderQ(); });
          });
        });
        return;
      }

      let labelAsk = "Präteritum (ich / er / sie)";
      let rightAns = v.prt;
      let promptRightHtml = `<span class="vt-chip blank">???</span>`;
      let distractors = [];
      let answerAudioPath = v.a;
      let answerSpoken = `${v.inf}, ${v.prt}, ${v.prf}`;

      if (face === "part2") {
        const barePart = stripAux(v.prf);
        labelAsk = `Perfekt · Partizip II (${v.sein ? "ist" : "hat"} + ___)`;
        rightAns = barePart;
        promptRightHtml = `<span class="vt-chip blank">${v.sein ? "ist" : "hat"} ???</span>`;
        distractors = pickLookalikeParticiples(v, verbs, 3);
      } else if (face === "p3") {
        labelAsk = "Präsens (er / es / sie)";
        rightAns = v.p3;
        promptRightHtml = `<span class="vt-chip blank">er/sie ???</span>`;
        distractors = pickUniqueStrings(verbs.filter((x) => x.p3).map((x) => x.p3), rightAns, 3);
        answerAudioPath = v.ap3 || "";
        answerSpoken = `er, es, sie ${v.p3}`;
      } else {
        distractors = pickLookalikePrat(v, verbs, 3);
      }

      const opts = shuffle([rightAns, ...distractors]);

      gameModalBody.innerHTML = `
        <div class="quiz-prompt-box">
          <span class="kb-rule-pill">${labelAsk}</span>
          <div class="verb-trio-row">
            <span class="vt-chip">${esc(v.inf)}</span>
            <span class="vt-arrow">➡️</span>
            ${promptRightHtml}
          </div>
        </div>
        <div class="quiz-options" id="kbVerbOpts"></div>
        <div id="kbVerbFb"></div>
      `;

      const optsEl = gameModalBody.querySelector("#kbVerbOpts");
      let answered = false;
      opts.forEach((opt) => {
        const btn = document.createElement("button");
        btn.className = "quiz-opt-btn";
        btn.textContent = opt;
        btn.addEventListener("click", () => {
          if (answered) return;
          answered = true;
          const isRight = opt === rightAns;
          if (isRight) { score++; combo++; btn.classList.add("correct"); WB().playSfx("correct"); WB().haptic(15); }
          else {
            combo = 0; btn.classList.add("wrong"); WB().playSfx("wrong");
            optsEl.querySelectorAll(".quiz-opt-btn").forEach((b) => { if (b.textContent === rightAns) b.classList.add("correct"); });
          }
          markGrammarMastered(v.id, isRight, v.inf, "⚡");
          WB().playAudioFile(answerAudioPath, answerSpoken);

          const fbEl = gameModalBody.querySelector("#kbVerbFb");
          fbEl.innerHTML = `
            <div class="quiz-feedback">
              <div style="font-weight:900;font-size:0.92rem;margin-bottom:4px;">${esc(v.inf)}${v.p3 ? ` (${esc(v.p3)})` : ""} · ${esc(v.prt)} · ${esc(v.prf)}</div>
              ${v.sein ? `<div class="anatomy-chip">💡 Perfekt mit <strong>sein</strong> (*)</div>` : ""}
              <button type="button" class="audio-btn ico-only" id="kbVerbReplayAudio" style="margin-top:6px;"><span>🔊</span></button>
            </div>
            <button class="next-q-btn" id="kbNextVBtn">${idx + 1 < questions.length ? "➡️" : "🎉"}</button>
          `;
          fbEl.querySelector("#kbVerbReplayAudio").addEventListener("click", (e) => WB().playAudioFile(answerAudioPath, answerSpoken, e.currentTarget));
          fbEl.querySelector("#kbNextVBtn").addEventListener("click", () => { idx++; renderQ(); });
        });
        optsEl.appendChild(btn);
      });
    }

    openModal();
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
            ${pv.ex ? `<div class="quiz-sub-zh" style="margin-bottom:8px;">${renderSentWithOptionalTrans(pv.ex, pv.exz)}</div>` : ""}
            <button class="audio-btn primary ico-only" id="kbPrepPlayBtn"><span class="wave-bars"><i></i><i></i><i></i></span><span>💬</span></button>
          </div>
          <div class="gender-btn-row" style="grid-template-columns:repeat(2,1fr);">
            <button class="g-sort-btn der" data-k="Akk">Akkusativ</button>
            <button class="g-sort-btn das" data-k="Dat">Dativ</button>
          </div>
          <div id="kbPrepFb"></div>
        `;
        bindSentTrans(gameModalBody);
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
                ${renderKbAudioRow(false)}
              </div>
              <button class="next-q-btn" id="kbNextPrepBtn">${idx + 1 < questions.length ? "➡️" : "🎉"}</button>
            `;
            bindKbAudioRow(fbEl, pv.a, pv.ex || `${pv.v} ${pv.p}`);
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
          <span class="kb-rule-pill">${pv.isCsv ? "📓 " : ""}${esc(pv.v)} + ___ (${esc(pv.kasus)})</span>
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
          if (sentEl && pv.ex) {
            sentEl.innerHTML = renderSentWithOptionalTrans(pv.ex, pv.exz);
            bindSentTrans(sentEl);
          }
          WB().playAudioFile(pv.a, pv.ex || `${pv.v} ${pv.p}`, playBtn);

          const fbEl = gameModalBody.querySelector("#kbPrepFb");
          fbEl.innerHTML = `
            <div class="quiz-feedback">
              <div style="font-weight:900;color:${isRight ? "var(--das)" : "var(--die)"};margin-bottom:4px;">${isRight ? "✅ Richtig!" : `❌ Lösung: ${esc(pv.v)} + ${esc(pv.p)}`}</div>
              ${blankInfo.note ? `<div class="anatomy-chip">💡 ${esc(blankInfo.note)}</div>` : ""}
              ${renderKbAudioRow(false)}
            </div>
            <button class="next-q-btn" id="kbNextPrepBtn">${idx + 1 < questions.length ? "➡️" : "🎉"}</button>
          `;
          bindKbAudioRow(fbEl, pv.a, pv.ex || `${pv.v} ${pv.p}`);
          fbEl.querySelector("#kbNextPrepBtn").addEventListener("click", () => { idx++; renderQ(); });
        });
        optsEl.appendChild(btn);
      });
    }

    openModal();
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
        const entry = { id: p.id, unitLabel: `${u.lvl} ${u.unit}`, badge: p.isCsv ? p.focus : `🔊 ${p.focus}`, s: p.s, exz: p.exz || "", target: p.target, tip: p.tip, a: p.a };
        if (p.isCsv) csvDeck.push(entry);
        else coreDeck.push(entry);
      }
      for (const r of u.redemittel) {
        coreDeck.push({ id: r.id, unitLabel: `${u.lvl} ${u.unit}`, badge: `💬 ${r.cat}`, s: r.de, exz: r.exz || "", target: r.gap, tip: r.tip, a: r.a });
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
          <div class="cloze-sentence" id="kbPhSent" style="margin:9px 0 6px;">${renderSentWithOptionalTrans(item.s, item.exz)}</div>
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
          <button class="rate-btn nav" id="kbPhPrev">⬅️</button>
          <button class="rate-btn good" id="kbPhDone">✅ Geübt!</button>
          <button class="rate-btn nav" id="kbPhNext">➡️</button>
        </div>
      `;
      bindSentTrans(gameModalBody.querySelector("#kbPhSent"));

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
          kbAutoStopTimer = setTimeout(() => { if (kbRecording && kbRecorder) kbRecorder.stop(); }, 30000);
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

    openModal();
    renderCard();
  }

  /* =========================================================
     9. MODE 6: 📖 KURZ-SPICKZETTEL (SEIN / SICH FILTERS + 2-LINE VERBS)
     ========================================================= */
  function openReferenceSheet() {
    WB().playSfx("tap");
    let tab = "verbs";
    let verbFilter = "all"; // "all" | "sein" | "sich"
    let q = "";

    const prepsList = getFilteredPreps();
    gameModalTitle.textContent = "📖 Kurz-Spickzettel";
    gameModalProg.textContent = `${kbState.data.irregularVerbs.length + prepsList.length}`;
    gameModalCombo.classList.add("hidden");
    gameModalBar.style.width = "100%";

    gameModalBody.innerHTML = `
      <div class="seg-group" id="kbRefTabs" style="width:100%;display:grid;grid-template-columns:repeat(3,1fr);margin-bottom:8px;">
        <button class="seg-btn active" data-reftab="verbs">⚡ Verben</button>
        <button class="seg-btn" data-reftab="prep">🔗 Präp.</button>
        <button class="seg-btn" data-reftab="rules">📘 Einheiten</button>
      </div>
      <div class="unit-strip" id="kbRefVerbFilters" style="margin-bottom:8px;">
        <button class="unit-chip active" data-vfilt="all">Alle</button>
        <button class="unit-chip" data-vfilt="sein">⭐ sein</button>
        <button class="unit-chip" data-vfilt="sich">🔄 sich</button>
      </div>
      <input type="search" id="kbRefSearch" class="spell-input" style="width:100%;margin-bottom:8px;padding:7px 11px;font-weight:600;" placeholder="Suchen (z. B. fahren, freuen, E6)…" />
      <div class="pod-queue-list" id="kbRefList" style="max-height:50dvh;"></div>
    `;

    const listEl = gameModalBody.querySelector("#kbRefList");
    const searchEl = gameModalBody.querySelector("#kbRefSearch");
    const verbFilterBar = gameModalBody.querySelector("#kbRefVerbFilters");

    function paintRef() {
      verbFilterBar.classList.toggle("hidden", tab !== "verbs");
      const ql = q.trim().toLowerCase();
      listEl.innerHTML = "";
      const frag = document.createDocumentFragment();

      if (tab === "verbs") {
        const rows = getFilteredVerbs().filter((v) => {
          if (verbFilter === "sein" && !v.sein) return false;
          if (verbFilter === "sich" && !/\bsich\b/i.test(v.inf)) return false;
          if (!ql) return true;
          return v.inf.toLowerCase().includes(ql) || (v.p3 || "").toLowerCase().includes(ql) || v.prt.toLowerCase().includes(ql) || v.prf.toLowerCase().includes(ql);
        });
        for (const v of rows) {
          const btn = document.createElement("button");
          btn.className = "pod-q-item";
          btn.innerHTML = `
            <div class="kb-verb-2line">
              <div class="kb-verb-top">${esc(v.inf)}${v.p3 ? ` <span style="font-weight:600;color:var(--muted);">· er/sie ${esc(v.p3)}</span>` : ""}</div>
              <div class="kb-verb-sub">${esc(v.prt)} · ${esc(v.prf)}</div>
            </div>
            <div class="pod-q-right">${v.sein ? `<span class="lvl-unit-pill">sein</span>` : ""}<span>🔊</span></div>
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
            <div class="kb-verb-2line">
              <div class="kb-verb-top">${esc(p.v)} + ${esc(p.p)}</div>
              <div class="kb-verb-sub">${esc(p.ex)}</div>
            </div>
            <div class="pod-q-right"><span class="lvl-unit-pill">${esc(p.kasus)}</span><span>🔊</span></div>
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
            <div class="kb-verb-2line">
              <div class="kb-verb-top">${esc(u.lvl)} · ${esc(u.unit)}: ${esc(u.title)}</div>
              <div class="kb-verb-sub">${esc(rules.join(" · "))}</div>
            </div>
            <div class="pod-q-right"><span>🎯</span></div>
          `;
          btn.addEventListener("click", () => {
            WB().playSfx("tap");
            kbState.levels = [u.lvl];
            kbState.unitIds = [u.id];
            renderGrammatikFilters();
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

    verbFilterBar.querySelectorAll("[data-vfilt]").forEach((b) => {
      b.addEventListener("click", () => {
        WB().playSfx("tap");
        verbFilter = b.dataset.vfilt;
        verbFilterBar.querySelectorAll("[data-vfilt]").forEach((x) => x.classList.toggle("active", x === b));
        paintRef();
      });
    });

    searchEl.addEventListener("input", () => { q = searchEl.value; paintRef(); });
    paintRef();
    openModal();
  }

  /* =========================================================
     10. BOOTSTRAP & MODAL CLEANUP
     ========================================================= */
  const bindLaunch = (id, fn) => {
    const el = document.getElementById(id);
    if (el) el.addEventListener("click", fn);
  };

  bindLaunch("kbLaunchTransformBtn", startTransformSuperDrill);
  bindLaunch("kbLaunchClozeBtn", startGrammatikClozeDrill);
  bindLaunch("kbLaunchVerbsBtn", startVerbsSprint);
  bindLaunch("kbLaunchPrepBtn", startPrepVerbsDrill);
  bindLaunch("kbLaunchPhonetikBtn", startPhonetikStudio);
  bindLaunch("kbLaunchRefBtn", openReferenceSheet);

  if (closeGameModalBtn) {
    closeGameModalBtn.addEventListener("click", closeModalCleanly);
  }
  // Backdrop click also closes the game modal (consistency with the other 4 sheets).
  // Only fires when the click lands on the modal backdrop itself (e.target === gameModal),
  // never on the game sheet inside — so tapping the quiz content can't dismiss it.
  if (gameModal) {
    gameModal.addEventListener("click", (e) => {
      if (e.target === gameModal) closeModalCleanly();
    });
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
      if (WB() && WB().setGrammarData) WB().setGrammarData(kbState.data);
    } catch (_) {
      kbState.loaded = true;
    }
    ensureMinedUpToDate();
    renderGrammatikFilters();
    refreshGrammatikBadges();
  }

  initGrammar();
})();