/* 大群対応バトルエンジン・9種ロボット・10種敵・BOSSシネマティック演出 */
window.RB = window.RB || {};

(function () {
  const run = {
    active: false,
    ended: false,
    viewW: 900,
    viewH: 540,
    worldScale: 1,
    w: 900,
    h: 540,
    timeLeft: 14,
    maxTime: 14,
    bonusTimeUsed: 0,
    spawnTimer: 0,
    swarmWaveTimer: 2.5,
    bossTimer: 5,
    combo: 0,
    comboDecay: 0,
    maxComboThisRun: 0,
    kills: 0,
    bossKillsThisRun: 0,
    earnedBits: 0,
    earnedCores: 0,
    earnedQuanta: 0,
    earnedAstra: 0,
    activeChallenge: null,
    challengeClearedNow: false,
    unlockedNewSector: null,
    shake: 0,
    hitstop: 0,
    clock: 0,
    runElapsed: 0,
    wave: 1,
    mouse: { x: 450, y: 270, inside: false, down: false },
    cmdFireTimer: 0,
    cmdOrbitalTimer: 0.4,
    rally: null,
    linkedCount: 0,
    feverLeft: 0,
    lastFeverFloat: -10,
    lastJackpotFloat: -10,
    warningTimer: 0,
    stars: [],
    robots: [],
    nodes: [],
    gems: [],
    projectiles: [],
    beams: [],
    thunders: [],
    wells: [],
    sweeps: [],
    orbitals: [],
    delayedBlasts: [],
    particles: [],
    rings: [],
    floats: [],
    stats: null,
  };

  let canvas = null;
  let c2d = null;
  let arenaFrame = null;
  let canvasDpr = 1;
  let canvasReady = false;
  let autoTimer = null;
  let autoDeadline = 0;

  function abortRun() {
    cancelAutoRedeploy();
    run.active = false;
    run.ended = false;
    run.activeChallenge = null;
    run.challengeClearedNow = false;
    run.unlockedNewSector = null;
    run.mouse.down = false;
    run.mouse.inside = false;
    run.rally = null;
    run.shake = 0;
    run.hitstop = 0;
    if (arenaFrame) arenaFrame.classList.remove("fever");
    const bw = document.getElementById("boss-warning");
    if (bw) bw.classList.remove("show");
    const rs = document.getElementById("run-summary");
    if (rs) rs.classList.remove("show");
    const bh = document.getElementById("boss-hud-bar");
    if (bh) bh.classList.remove("show");
    const cb = document.getElementById("chal-banner-play");
    if (cb) cb.classList.remove("show");
  }

  function cancelAutoRedeploy() {
    if (autoTimer) {
      clearInterval(autoTimer);
      autoTimer = null;
    }
    autoDeadline = 0;
    const btn = document.getElementById("btn-replay-now");
    if (btn && window.RB && window.RB.t) {
      btn.innerHTML = `${window.RB.icon("play")} ${window.RB.t("replayNow")}`;
    }
  }

  function scheduleAutoRedeploy(delayMs = 3000) {
    cancelAutoRedeploy();
    const RB = window.RB;
    if (!RB.state || !RB.state.autoRedeploy || !run.ended) return;
    autoDeadline = Date.now() + delayMs;
    const tick = () => {
      const playEl = document.getElementById("screen-play");
      if (!run.ended || !RB.state.autoRedeploy || !playEl || !playEl.classList.contains("active")) {
        cancelAutoRedeploy();
        return;
      }
      if (document.querySelector(".modal-backdrop.show")) {
        autoDeadline = Math.max(autoDeadline, Date.now() + 1000);
        return;
      }
      const leftMs = autoDeadline - Date.now();
      const btn = document.getElementById("btn-replay-now");
      if (leftMs <= 0) {
        cancelAutoRedeploy();
        startRun(run.challengeClearedNow ? null : (run.activeChallenge || null));
        return;
      }
      if (btn) {
        btn.innerHTML = `${RB.icon("reboot")} ${RB.t("autoCountdown", { s: (leftMs / 1000).toFixed(1) })}`;
      }
    };
    tick();
    autoTimer = setInterval(tick, 100);
  }

  function initArenaDom() {
    canvas = document.getElementById("game-canvas");
    c2d = canvas.getContext("2d");
    arenaFrame = document.getElementById("arena-frame");

    // 背景の流れ星デジタル粒子
    run.stars = [];
    for (let i = 0; i < 36; i++) {
      run.stars.push({
        x: Math.random() * 1800,
        y: Math.random() * 1100,
        spd: 12 + Math.random() * 26,
        sz: 1.2 + Math.random() * 1.8,
        a: 0.12 + Math.random() * 0.28,
      });
    }

    function toWorldPos(e) {
      const rect = (canvas || arenaFrame).getBoundingClientRect();
      const rw = Math.max(1, rect.width);
      const rh = Math.max(1, rect.height);
      return {
        x: Math.max(0, Math.min(run.w, ((e.clientX - rect.left) / rw) * run.w)),
        y: Math.max(0, Math.min(run.h, ((e.clientY - rect.top) / rh) * run.h)),
      };
    }

    arenaFrame.addEventListener("mouseenter", e => {
      const p = toWorldPos(e);
      run.mouse.x = p.x; run.mouse.y = p.y;
      run.mouse.inside = true;
    });
    arenaFrame.addEventListener("mousemove", e => {
      const p = toWorldPos(e);
      run.mouse.x = p.x; run.mouse.y = p.y;
      run.mouse.inside = true;
    });
    arenaFrame.addEventListener("mouseleave", () => {
      run.mouse.inside = false;
      run.mouse.down = false;
    });
    function triggerRallyAt(p) {
      if (!run.stats) return;
      run.mouse.x = p.x; run.mouse.y = p.y;
      run.mouse.inside = true;
      run.mouse.down = true;
      if (run.stats.cMods && run.stats.cMods.noCmd) return;
      run.rally = { x: p.x, y: p.y, life: 1.2 };
      for (const r of run.robots) {
        if (r.role !== "sweeper") r.target = null;
      }
      addRing({ x: p.x, y: p.y, r: Math.max(16, run.stats.cmdAuraRadius * 1.1), maxR: 16, color: "#7df9ff", life: 0.9 });
      window.RB.Audio.rally();
    }

    arenaFrame.addEventListener("mousedown", e => {
      if (!run.active || e.target.closest("button") || e.target.closest("#run-summary")) return;
      triggerRallyAt(toWorldPos(e));
    });
    window.addEventListener("mouseup", () => {
      run.mouse.down = false;
    });

    // スマホ・タブレット向けタッチ操作（指を触れてドラッグでレーザー＆集結＆回収）
    arenaFrame.addEventListener("touchstart", e => {
      if (!run.active || e.target.closest("button") || e.target.closest("#run-summary")) return;
      if (!e.touches.length) return;
      e.preventDefault();
      triggerRallyAt(toWorldPos(e.touches[0]));
    }, { passive: false });
    arenaFrame.addEventListener("touchmove", e => {
      if (!run.active || e.target.closest("button") || e.target.closest("#run-summary")) return;
      if (!e.touches.length) return;
      e.preventDefault();
      const p = toWorldPos(e.touches[0]);
      run.mouse.x = p.x; run.mouse.y = p.y;
      run.mouse.inside = true;
      run.mouse.down = true;
    }, { passive: false });
    const endTouch = e => {
      if (e.touches && e.touches.length > 0) return;
      run.mouse.down = false;
      run.mouse.inside = false;
    };
    arenaFrame.addEventListener("touchend", endTouch);
    arenaFrame.addEventListener("touchcancel", endTouch);
  }

  function resizeCanvas() {
    if (!arenaFrame || !canvas || !c2d) return;
    const rect = canvas.getBoundingClientRect();
    const r = (rect.width >= 10 && rect.height >= 10) ? rect : arenaFrame.getBoundingClientRect();
    const scale = Number.isFinite(run.worldScale) && run.worldScale > 0 ? run.worldScale : 1;
    if (r.width < 10 || r.height < 10) {
      run.viewW = Math.max(320, run.viewW || 900);
      run.viewH = Math.max(240, run.viewH || 540);
      run.w = run.viewW * scale;
      run.h = run.viewH * scale;
      canvasReady = false;
      return;
    }
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    run.viewW = r.width;
    run.viewH = r.height;
    run.w = r.width * scale;
    run.h = r.height * scale;
    canvasDpr = dpr;
    const targetW = Math.max(1, Math.floor(r.width * dpr));
    const targetH = Math.max(1, Math.floor(r.height * dpr));
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }
    c2d.setTransform(dpr, 0, 0, dpr, 0, 0);
    canvasReady = true;

    for (const rb of run.robots) {
      rb.x = Math.max(20, Math.min(run.w - 20, Number.isFinite(rb.x) ? rb.x : run.w / 2));
      rb.y = Math.max(20, Math.min(run.h - 20, Number.isFinite(rb.y) ? rb.y : run.h / 2));
    }
    for (const nd of run.nodes) {
      const m = (nd.r || 15) + 12;
      nd.x = Math.max(m, Math.min(run.w - m, Number.isFinite(nd.x) ? nd.x : run.w / 2));
      nd.y = Math.max(m, Math.min(run.h - m, Number.isFinite(nd.y) ? nd.y : run.h / 2));
    }
  }

  function syncCanvasIfNeeded() {
    if (!arenaFrame || !canvas || !c2d) return false;
    const rect = canvas.getBoundingClientRect();
    if (rect.width < 10 || rect.height < 10) return false;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const targetW = Math.max(1, Math.floor(rect.width * dpr));
    const targetH = Math.max(1, Math.floor(rect.height * dpr));
    if (
      !canvasReady ||
      canvas.width !== targetW ||
      canvas.height !== targetH ||
      Math.abs(rect.width - run.viewW) > 1 ||
      Math.abs(rect.height - run.viewH) > 1 ||
      canvasDpr !== dpr
    ) {
      resizeCanvas();
    }
    return canvasReady;
  }

  function addParticle(p) {
    if (run.particles.length >= 300) run.particles.shift();
    run.particles.push(p);
  }

  function addRing(ring) {
    if (run.rings.length >= 18) run.rings.shift();
    run.rings.push({ sides: 0, lw: 1.6, ...ring });
  }

  function addBeam(b) {
    if (run.beams.length >= 32) run.beams.shift();
    run.beams.push(b);
  }

  function addThunder(tb) {
    if (run.thunders.length >= 44) run.thunders.shift();
    run.thunders.push({ maxLife: tb.life || 0.46, seed: Math.random() * 100, ...tb });
  }

  function addFloat(f, important = false) {
    if (!important && run.floats.length >= 8) return;
    if (run.floats.length >= 14) run.floats.shift();
    run.floats.push(f);
  }

  function addProj(p) {
    if (run.projectiles.length >= 150) run.projectiles.shift();
    run.projectiles.push(p);
  }

  function createRobot(role, idx, total) {
    const ang = (Math.PI * 2 * idx) / Math.max(1, total) + Math.random() * 0.3;
    const dist = 38 + Math.random() * 48;
    return {
      role,
      x: run.w / 2 + Math.cos(ang) * dist,
      y: run.h / 2 + Math.sin(ang) * dist,
      vx: 0,
      vy: 0,
      angle: ang,
      cd: 0.15 + Math.random() * 0.35,
      cd2: 0.6,
      charge: 0,
      target: null,
      recoil: 0,
      bob: Math.random() * Math.PI * 2,
      buffed: false,
      linked: false,
      rushing: false,
    };
  }

  function showBossWarning(isMega) {
    const el = document.getElementById("boss-warning");
    if (!el) return;
    document.getElementById("bw-title").textContent = isMega ? "WARNING // OMEGA TITAN DETECTED" : window.RB.t("bossWarningTitle");
    document.getElementById("bw-sub").textContent = window.RB.t("bossWarningSub");
    el.classList.add("show");
    run.warningTimer = 2.0;
    window.RB.Audio.warning();
  }

  function startRun(challengeObj = null) {
    cancelAutoRedeploy();
    const RB = window.RB;
    const chal = (challengeObj && challengeObj.id && challengeObj.mods) ? challengeObj : null;
    RB.switchScreen("play");
    const s = RB.getStats(chal);
    run.stats = s;
    run.activeChallenge = chal;
    run.challengeClearedNow = false;
    run.worldScale = s.worldScale;
    resizeCanvas();

    run.active = true;
    run.ended = false;
    run.timeLeft = s.duration;
    run.maxTime = s.duration;
    run.bonusTimeUsed = 0;
    run.spawnTimer = 0;
    run.swarmWaveTimer = 1.8;
    run.bossTimer = Math.min(5.2, s.bossInterval * 0.65);
    run.combo = 0;
    run.comboDecay = 0;
    run.maxComboThisRun = 0;
    run.kills = 0;
    run.bossKillsThisRun = 0;
    run.earnedBits = 0;
    run.earnedCores = 0;
    run.earnedQuanta = 0;
    run.earnedAstra = 0;
    run.unlockedNewSector = null;
    run.shake = 0;
    run.hitstop = 0;
    run.runElapsed = 0;
    run.wave = 1;
    run.cmdFireTimer = 0;
    run.cmdOrbitalTimer = 0.4;
    run.mouse.x = run.w / 2;
    run.mouse.y = run.h / 2;
    run.mouse.down = false;
    run.rally = null;
    run.linkedCount = 0;
    run.feverLeft = s.startFeverSec;
    run.lastFeverFloat = -10;
    run.lastJackpotFloat = -10;
    run.warningTimer = 0;

    run.robots = [];
    run.nodes = [];
    run.gems = [];
    run.projectiles = [];
    run.beams = [];
    run.thunders = [];
    run.wells = [];
    run.sweeps = [];
    run.orbitals = [];
    run.delayedBlasts = [];
    run.particles = [];
    run.rings = [];
    run.floats = [];

    arenaFrame.classList.toggle("fever", run.feverLeft > 0);
    document.getElementById("boss-warning").classList.remove("show");
    document.getElementById("run-summary").classList.remove("show");

    const cBanner = document.getElementById("chal-banner-play");
    if (chal) {
      cBanner.classList.add("show");
      document.getElementById("chal-banner-title").textContent = `${RB.pickLang(chal.name)}（${RB.pickLang(chal.rule)}）`;
      document.getElementById("chal-banner-goal").textContent = RB.pickLang(chal.goal);
    } else {
      cBanner.classList.remove("show");
    }

    const roster = [];
    if (!s.cMods.noRobots) {
      const strikerCount = Math.max(1, Math.floor(Number(s.strikers) || 1));
      for (let i = 0; i < strikerCount; i++) roster.push("striker");
      if (!s.cMods.strikerOnly) {
        for (let i = 0; i < s.snipers; i++) roster.push("sniper");
        for (let i = 0; i < s.missiles; i++) roster.push("missile");
        for (let i = 0; i < s.berserkers; i++) roster.push("berserker");
        for (let i = 0; i < s.carriers; i++) roster.push("carrier");
        for (let i = 0; i < s.gravities; i++) roster.push("gravity");
        for (let i = 0; i < s.novas; i++) roster.push("nova");
        for (let i = 0; i < s.titans; i++) roster.push("titan");
        for (let i = 0; i < s.dreadnoughts; i++) roster.push("dreadnought");
      }
      for (let i = 0; i < s.sweepers; i++) roster.push("sweeper");
      if (roster.length === 0) roster.push("striker");
    }
    roster.forEach((role, i) => run.robots.push(createRobot(role, i, roster.length)));

    const initCount = Math.min(14 + s.swarmLv * 16 + s.megaSwarmLv * 12, s.maxNodes);
    for (let i = 0; i < initCount; i++) spawnEnemyNode();

    const secBadge = document.getElementById("play-sector-pill");
    secBadge.textContent = `${s.sector.code} · ${RB.pickLang(s.sector.name)}`;
    secBadge.style.borderColor = s.sector.color;
    secBadge.style.color = s.sector.color;

    renderSquadChips(s, roster);
    updatePlayHud();
    RB.Audio.setMode(true, run.feverLeft > 0);
  }

  function renderSquadChips(s, roster) {
    const ic = window.RB.icon;
    const count = role => roster.filter(x => x === role).length;
    const chips = [];
    if (count("striker") > 0) chips.push(`<span class="unit-chip" style="color:#00e8ff;">${ic("striker")} ×${count("striker")}</span>`);
    if (count("sniper") > 0) chips.push(`<span class="unit-chip" style="color:#a3ff47;">${ic("sniper")} ×${count("sniper")}</span>`);
    if (count("berserker") > 0) chips.push(`<span class="unit-chip" style="color:#ff7a2e;">${ic("berserk")} ×${count("berserker")}</span>`);
    if (count("missile") > 0) chips.push(`<span class="unit-chip" style="color:#ffbe3b;">${ic("missile")} ×${count("missile")}</span>`);
    if (count("carrier") > 0) chips.push(`<span class="unit-chip" style="color:#5ceeff;">${ic("carrier")} ×${count("carrier")}</span>`);
    if (count("gravity") > 0) chips.push(`<span class="unit-chip" style="color:#d470ff;">${ic("gravity")} ×${count("gravity")}</span>`);
    if (count("nova") > 0) chips.push(`<span class="unit-chip" style="color:#ffe45e;">${ic("bolt")} ×${count("nova")}</span>`);
    if (count("titan") > 0) chips.push(`<span class="unit-chip" style="color:#ffdf6b;border-color:#ffbe3b;">${ic("titan")} ×${count("titan")}</span>`);
    if (count("dreadnought") > 0) chips.push(`<span class="unit-chip" style="color:#fff0a8;border-color:#facc15;">${ic("dread")} DREAD ×${count("dreadnought")}</span>`);
    if (count("sweeper") > 0) chips.push(`<span class="unit-chip" style="color:#70c8ff;">${ic("sweeper")} ×${count("sweeper")}</span>`);
    if (chips.length === 0) chips.push(`<span class="unit-chip" style="color:#ff7390;">SOLO COMMANDER</span>`);
    document.getElementById("unit-chips").innerHTML = chips.join("");
  }

  function spawnEnemyNode(forceType = null, pos = null) {
    const s = run.stats;
    if (!forceType && run.nodes.length >= s.maxNodes) return;
    if (run.nodes.length >= s.maxNodes + 36) return;

    let type = forceType || "normal";
    if (!forceType) {
      const specialPool = [
        ["fever", s.feverChance],
        ["monolith", s.monolithChance],
        ["juggernaut", s.juggernautChance],
        ["healer", s.healerChance],
        ["phantom", s.phantomChance],
        ["runner", s.runnerChance],
        ["bomb", s.bombChance],
        ["shield", s.shieldChance],
        ["core", s.coreNodeChance],
        ["gold", s.goldChance],
        ["split", s.splitChance],
      ].filter(([, w]) => w > 0);
      const totalSpecial = specialPool.reduce((sum, [, w]) => sum + w, 0);
      const norm = totalSpecial > 0.84 ? 0.84 / totalSpecial : 1;
      const r = Math.random();
      let acc = 0;
      let matched = false;
      for (const [k, w] of specialPool) {
        acc += w * norm;
        if (r < acc) { type = k; matched = true; break; }
      }
      if (!matched && s.swarmLv > 0 && Math.random() < 0.38) type = "mini";
    }

    const pad = Math.min(46, Math.max(18, Math.floor(Math.min(run.w, run.h) * 0.16)));
    let x = pos ? pos.x : pad + Math.random() * Math.max(10, run.w - pad * 2);
    let y = pos ? pos.y : pad + Math.random() * Math.max(10, run.h - pad * 2);
    if (!pos && type === "boss") {
      x = run.w * (0.24 + Math.random() * 0.52);
      y = run.h * (0.26 + Math.random() * 0.48);
    }

    if (!pos && run.nodes.length < 10 && Math.hypot(x - run.w / 2, y - run.h / 2) < 95) {
      const a = Math.random() * Math.PI * 2;
      x = Math.max(pad, Math.min(run.w - pad, run.w / 2 + Math.cos(a) * 200));
      y = Math.max(pad, Math.min(run.h - pad, run.h / 2 + Math.sin(a) * 150));
    }

    const waveHpMult = 1 + (run.wave - 1) * 0.45;
    const waveLootMult = 1 + (run.wave - 1) * 0.28;
    const hpScale = s.hpMultTotal * waveHpMult;
    const shScale = hpScale * s.shieldMultTotal;
    const isMegaBoss = type === "boss" && s.sector.gimmicks.megaTitan;
    const defs = {
      mini:       { r: 10, hp: 4.8,  sh: 0,   color: "#ff5c7a", bits: 2,   cores: 0, sides: 0 },
      normal:     { r: 15, hp: 9.2,  sh: 0,   color: "#ff3b63", bits: 3,   cores: 0, sides: 0 },
      split:      { r: 21, hp: 24.0, sh: 0,   color: "#22e698", bits: 8,   cores: 0, sides: 8 },
      gold:       { r: 19, hp: 36.0, sh: 0,   color: "#ffbe3b", bits: 18,  cores: 0, sides: 4 },
      runner:     { r: 16, hp: 28.0, sh: 0,   color: "#ffe055", bits: 40,  cores: 0, sides: 3 },
      shield:     { r: 21, hp: 34.0, sh: 48,  color: "#38b6ff", bits: 26,  cores: 0, sides: 6 },
      bomb:       { r: 18, hp: 20.0, sh: 0,   color: "#ff6b2b", bits: 13,  cores: 0, sides: 0 },
      healer:     { r: 19, hp: 34.0, sh: 0,   color: "#38f294", bits: 28,  cores: 0, sides: 4 },
      phantom:    { r: 17, hp: 30.0, sh: 0,   color: "#a78bfa", bits: 32,  cores: 0, sides: 4 },
      juggernaut: { r: 30, hp: 110,  sh: 110, color: "#fb923c", bits: 85,  cores: 2, sides: 8 },
      monolith:   { r: 34, hp: 95,   sh: 65,  color: "#38e8ff", bits: 95,  cores: 1, sides: 8 },
      fever:      { r: 21, hp: 26.0, sh: 0,   color: "#ff66e5", bits: 24,  cores: 0, sides: 5 },
      core:       { r: 20, hp: 42.0, sh: 0,   color: "#c45aff", bits: 12,  cores: 1, sides: 4 },
      boss: {
        r: isMegaBoss ? 58 : 46,
        hp: isMegaBoss ? 1450 : 720,
        sh: s.sector.id >= 2 ? (isMegaBoss ? 680 : 280) : 0,
        color: isMegaBoss ? "#ff2a85" : "#ff4db8",
        bits: isMegaBoss ? 420 : 180,
        cores: isMegaBoss ? 14 : 6,
        sides: isMegaBoss ? 8 : 6,
      },
    };
    const d = defs[type];
    run.nodes.push({
      type, x, y,
      vx: (Math.random() - 0.5) * (type === "mini" ? 45 : 22),
      vy: (Math.random() - 0.5) * (type === "mini" ? 45 : 22),
      r: d.r,
      hp: d.hp * hpScale,
      maxHp: d.hp * hpScale,
      shield: d.sh * shScale,
      maxShield: d.sh * shScale,
      color: d.color,
      bits: Math.round(d.bits * waveLootMult),
      cores: d.cores,
      sides: d.sides,
      isMegaBoss,
      armorLayers: type === "monolith" ? 3 : 0,
      spawnProtect: type === "boss" ? 1.05 : 0.28,
      flash: 0,
      scale: 0.15,
      rot: Math.random() * Math.PI,
      pulseCd: 3.4,
      skillCd: 1.6,
      blinkCd: 0,
      novaChain: 0,
    });
  }

  function spawnSwarmCluster() {
    const s = run.stats;
    const pad = 74;
    const cx = pad + Math.random() * (run.w - pad * 2);
    const cy = pad + Math.random() * (run.h - pad * 2);
    const count = 8 + s.swarmLv * 4 + s.megaSwarmLv * 5;
    for (let i = 0; i < count; i++) {
      if (run.nodes.length >= s.maxNodes) break;
      const a = Math.random() * Math.PI * 2;
      const d = Math.random() * 75;
      let t = Math.random() < 0.65 ? "mini" : "normal";
      if (i === 0 && s.bombChance > 0 && Math.random() < 0.45) t = "bomb";
      else if (i === 1 && s.splitChance > 0 && Math.random() < 0.5) t = "split";
      spawnEnemyNode(t, {
        x: Math.max(30, Math.min(run.w - 30, cx + Math.cos(a) * d)),
        y: Math.max(30, Math.min(run.h - 30, cy + Math.sin(a) * d)),
      });
    }
  }

  function damageNode(node, amount, fromX, fromY, allowChain = true, allowCrit = true) {
    if (!node || node.hp <= 0 || node.spawnProtect > 0) return;
    const s = run.stats;
    let dmg = amount;
    let isCrit = false;

    if (node.type === "boss" || node.type === "juggernaut" || node.type === "monolith" || node.shield > 0) {
      dmg *= s.shieldPierceMult;
    }

    if (allowCrit && s.critChance > 0 && Math.random() < s.critChance) {
      isCrit = true;
      dmg *= s.critMult;
    }

    // シールド優先吸収
    if (node.shield > 0) {
      node.shield -= dmg;
      if (node.shield <= 0) {
        const overflow = -node.shield;
        node.shield = 0;
        node.hp -= overflow;
        addRing({ x: node.x, y: node.y, r: node.r + 4, maxR: node.r + 28, color: "#5ceeff", life: 0.8, sides: 6, lw: 1.8 });
      }
    } else {
      node.hp -= dmg;
    }

    // 要塞モノリス：HPが33%削れるごとに外殻装甲がパキッと割れて破片＆ボーナス資源が噴き出す！
    if (node.type === "monolith" && node.armorLayers > 1 && node.hp > 0) {
      const targetLayers = Math.max(1, Math.ceil((node.hp / node.maxHp) * 3));
      if (targetLayers < node.armorLayers) {
        node.armorLayers = targetLayers;
        addRing({ x: node.x, y: node.y, r: node.r * 0.9, maxR: node.r * 2.4, color: "#7df9ff", life: 0.85, sides: 8, lw: 2.0 });
        for (let k = 0; k < 6; k++) {
          const a = (Math.PI * 2 * k) / 6 + Math.random() * 0.3;
          addParticle({ kind: "shard", x: node.x, y: node.y, vx: Math.cos(a) * 145, vy: Math.sin(a) * 145, size: 6, rot: a, vrot: 10, sides: 4, color: "#7df9ff", life: 0.85 });
        }
        const chunkBits = Math.max(2, Math.round(node.bits * 0.35 * s.valMult));
        if (run.gems.length < 160) {
          for (let g = 0; g < 3; g++) {
            const a = Math.random() * Math.PI * 2;
            run.gems.push({ kind: "bits", x: node.x, y: node.y, px: node.x, py: node.y, vx: Math.cos(a) * 110, vy: Math.sin(a) * 110, val: chunkBits / 3, r: 5.2, color: "#7df9ff" });
          }
        } else {
          run.earnedBits += chunkBits;
        }
        window.RB.Audio.boom(false);
      }
    }

    node.flash = 1;
    node.scale = 1.24;

    const dx = node.x - fromX, dy = node.y - fromY;
    const dist = Math.hypot(dx, dy) || 1;
    const kb = node.type === "boss" ? 6 : 52;
    node.vx += (dx / dist) * kb;
    node.vy += (dy / dist) * kb;

    // ヒット時の鋭い指向性スパーク（パキッと当たる手応え！）
    if (run.particles.length < 240) {
      const baseA = Math.atan2(dy, dx);
      for (let sp = 0; sp < 2; sp++) {
        const a = baseA + (Math.random() - 0.5) * 1.1;
        const spd = 90 + Math.random() * 120;
        addParticle({
          kind: "spark", x: node.x, y: node.y,
          vx: Math.cos(a) * spd, vy: Math.sin(a) * spd,
          size: 2.2, color: isCrit ? "#ffe08a" : "#ffffff", life: 0.45,
        });
      }
    }

    addFloat({
      x: node.x + (Math.random() - 0.5) * 14,
      y: node.y - node.r * 0.6,
      vy: -42,
      text: isCrit ? window.RB.fmt(dmg) + "!" : (dmg < 10 ? dmg.toFixed(1) : window.RB.fmt(dmg)),
      color: isCrit ? "#ffdf6b" : "#e8f2ff",
      size: isCrit ? 13 : 10,
      life: 0.72,
    }, isCrit || node.type === "boss");

    // 電撃チェイン（鋭いジグザグ稲妻アーク）
    if (allowChain && s.chainCount > 0) {
      const targets = run.nodes
        .filter(n => n !== node && n.hp > 0 && n.spawnProtect <= 0 && Math.hypot(n.x - node.x, n.y - node.y) < 135)
        .sort((a, b) => Math.hypot(a.x - node.x, a.y - node.y) - Math.hypot(b.x - node.x, b.y - node.y))
        .slice(0, s.chainCount);
      for (const t of targets) {
        addThunder({ x1: node.x, y1: node.y, x2: t.x, y2: t.y, color: "#5ceeff", life: 0.28, maxLife: 0.28, width: 1.8 });
        damageNode(t, amount * 0.55 * s.chainDmgMult, node.x, node.y, false, false);
        if (s.forkChainLv > 0) {
          const forks = run.nodes
            .filter(f => f !== node && f !== t && f.hp > 0 && f.spawnProtect <= 0 && Math.hypot(f.x - t.x, f.y - t.y) < 120)
            .slice(0, s.forkChainLv);
          for (const fk of forks) {
            addThunder({ x1: t.x, y1: t.y, x2: fk.x, y2: fk.y, color: "#b3f7ff", life: 0.24, maxLife: 0.24, width: 1.4 });
            damageNode(fk, amount * 0.28 * s.chainDmgMult, t.x, t.y, false, false);
          }
        }
      }
    }

    // ファントム敵：ダメージ時にクールダウンが空いていればテレポート回避！
    if (node.type === "phantom" && node.hp > 0 && node.blinkCd <= 0) {
      node.blinkCd = 2.1;
      addRing({ x: node.x, y: node.y, r: 8, maxR: 32, color: "#a78bfa", life: 0.7 });
      const ang = Math.random() * Math.PI * 2;
      const distJump = 95 + Math.random() * 85;
      node.x = Math.max(40, Math.min(run.w - 40, node.x + Math.cos(ang) * distJump));
      node.y = Math.max(40, Math.min(run.h - 40, node.y + Math.sin(ang) * distJump));
      addRing({ x: node.x, y: node.y, r: 28, maxR: 8, color: "#a78bfa", life: 0.7 });
    }

    if (node.hp <= 0) destroyNode(node);
  }

  function destroyNode(node) {
    const RB = window.RB;
    const s = run.stats;
    run.kills++;
    run.combo++;
    if (run.combo > run.maxComboThisRun) run.maxComboThisRun = run.combo;
    run.comboDecay = s.comboDecayTime;

    if (s.killTimeAdd > 0) {
      const maxBonus = s.killTimeMaxBonus;
      if (run.bonusTimeUsed < maxBonus) {
        const add = Math.min(s.killTimeAdd, maxBonus - run.bonusTimeUsed);
        run.bonusTimeUsed += add;
        run.timeLeft = Math.min(run.maxTime * 1.45, run.timeLeft + add);
      }
    }

    // FEVER延長（上限10秒）
    if (run.feverLeft > 0 && s.feverChainLv > 0) {
      run.feverLeft = Math.min(10, run.feverLeft + 0.02 * s.feverChainLv);
    }

    // FEVERプリズム撃破（文字スパムを抑制し、初回突入時のみクリーンに演出！）
    if (node.type === "fever") {
      const wasFever = run.feverLeft > 0.5;
      run.feverLeft = Math.max(run.feverLeft, s.feverDuration);
      RB.state.fevers = (RB.state.fevers || 0) + 1;
      arenaFrame.classList.add("fever");
      RB.Audio.setMode(true, true);
      if (!wasFever || run.clock - run.lastFeverFloat > 4.0) {
        run.lastFeverFloat = run.clock;
        RB.Audio.clear();
        addRing({ x: node.x, y: node.y, r: 16, maxR: 135, color: "#ffdf6b", life: 0.95, sides: 6, lw: 2.0 });
        addFloat({ x: node.x, y: node.y - 18, vy: -26, text: "FEVER TIME!", color: "#ffdf6b", size: 15, life: 1.1 }, true);
      }
    }

    // 分裂クラスター敵
    if (node.type === "split") {
      for (let k = 0; k < 4; k++) {
        const a = (Math.PI * 2 * k) / 4 + Math.random() * 0.4;
        spawnEnemyNode("mini", {
          x: Math.max(24, Math.min(run.w - 24, node.x + Math.cos(a) * 24)),
          y: Math.max(24, Math.min(run.h - 24, node.y + Math.sin(a) * 24)),
        });
      }
    }

    // 爆弾コア敵：0.16秒の目に見える炎の衝撃波が広がってから爆発！（一瞬で消えずドミノ爆発が目で追える！）
    if (node.type === "bomb") {
      const bRad = 165 * s.blastScale;
      if (run.delayedBlasts.length < 24) {
        run.delayedBlasts.push({
          kind: "bomb",
          x: node.x, y: node.y,
          rad: bRad,
          dmg: 12 * s.sector.hpMult * s.bombPowerMult * s.blastDmgMult,
          color: "#ff6b2b",
          timer: 0.16,
          maxTimer: 0.16,
          allowCrit: true,
        });
      }
    }

    // 連鎖引き寄せ爆縮
    if (s.clusterPullLv > 0) {
      const pr = 85 + s.clusterPullLv * 35;
      for (const o of run.nodes) {
        if (o === node || o.hp <= 0) continue;
        const dx = node.x - o.x, dy = node.y - o.y;
        const d = Math.hypot(dx, dy) || 1;
        if (d < pr) {
          o.vx += (dx / d) * 145;
          o.vy += (dy / d) * 145;
        }
      }
    }

    // 雷撃連鎖（帯電した敵が倒れると、近くの敵2〜5体へ稲妻がパチッと飛び移って次々連鎖感電！）
    if (node.novaChain > 0) {
      const nRad = (145 + s.novaSuperLv * 26) * s.blastScale;
      const maxJump = 3 + s.novaSuperLv;
      const nextTargets = run.nodes
        .filter(o => o !== node && o.hp > 0 && Math.hypot(o.x - node.x, o.y - node.y) <= nRad + o.r)
        .sort((a, b) => Math.hypot(a.x - node.x, a.y - node.y) - Math.hypot(b.x - node.x, b.y - node.y))
        .slice(0, maxJump);
      if (nextTargets.length > 0 && run.delayedBlasts.length < 28) {
        run.delayedBlasts.push({
          kind: "thunder",
          x: node.x, y: node.y,
          rad: nRad,
          targets: nextTargets,
          dmg: 2.4 * s.atkMult * s.blastDmgMult,
          color: "#ffe45e",
          timer: 0.16,
          maxTimer: 0.16,
          passChain: node.novaChain - 1,
          seed: Math.random() * 100,
        });
      }
    }

    // BOSS撃破処理：ヒットストップ＆規定数撃破で新セクター解放＆QUANTA/ASTRA直接ドロップ
    if (node.type === "boss") {
      run.bossKillsThisRun++;
      run.hitstop = 0.055;
      if (RB.state.shake) run.shake = Math.min(4.2, Math.max(run.shake, 4.0));
      const curSec = s.sector.id;
      RB.state.sectorBossKills[curSec] = (RB.state.sectorBossKills[curSec] || 0) + 1;
      const req = s.sector.bossReqNext || 1;
      if (!run.activeChallenge && curSec < RB.SECTORS.length - 1 && RB.state.maxSector < curSec + 1 && RB.state.sectorBossKills[curSec] >= req) {
        RB.state.maxSector = curSec + 1;
        run.unlockedNewSector = RB.SECTORS[curSec + 1];
        addFloat({
          x: node.x, y: node.y - 34, vy: -22,
          text: `SECTOR ${curSec + 2} UNLOCKED!`,
          color: "#38f294", size: 17, life: 1.8,
        }, true);
      }
      if (s.sector.quantaDrop > 0) {
        const qGain = Math.max(1, Math.round(s.sector.quantaDrop * (1 + s.bossQuantaLv) * s.quantaMult));
        run.earnedQuanta += qGain;
        addFloat({ x: node.x, y: node.y + 18, vy: -30, text: `+${RB.fmt(qGain)} QUANTA`, color: "#4cf5ff", size: 15, life: 1.5 }, true);
      }
      if (s.sector.astraDrop > 0) {
        const aGain = Math.max(1, Math.round(s.sector.astraDrop * s.bossAstraMult * s.astraMult));
        run.earnedAstra += aGain;
        addFloat({ x: node.x, y: node.y + 34, vy: -26, text: `+${RB.fmt(aGain)} ASTRA`, color: "#ffe08a", size: 15, life: 1.5 }, true);
      }
    }

    const isBig = node.type === "boss" || node.type === "monolith" || node.type === "juggernaut" || node.type === "core" || node.type === "gold" || node.type === "runner" || node.type === "fever";
    RB.Audio.boom(node.type === "boss");

    // 撃破時のパキッと弾ける幾何学リング＆回転シャード破片（ノードバスター級の割れる快感！）
    addRing({
      x: node.x, y: node.y, r: node.r * 0.75,
      maxR: node.type === "boss" ? 130 : node.r * 2.1,
      color: node.color, life: 0.85,
      sides: node.type === "boss" ? 6 : 0,
      lw: node.type === "boss" ? 2.4 : 1.5,
    });
    if (node.type === "boss") {
      addRing({ x: node.x, y: node.y, r: node.r * 0.4, maxR: 88, color: "#ffffff", life: 0.7, sides: 6, lw: 1.6 });
    }

    const pCount = node.type === "boss" ? 22 : isBig ? 9 : 5;
    for (let i = 0; i < pCount; i++) {
      const ang = (Math.PI * 2 * i) / pCount + (Math.random() - 0.5) * 0.45;
      const spd = 85 + Math.random() * (node.type === "boss" ? 240 : 145);
      addParticle({
        kind: "shard",
        x: node.x + Math.cos(ang) * node.r * 0.35,
        y: node.y + Math.sin(ang) * node.r * 0.35,
        vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd,
        size: (node.type === "boss" ? 7 : isBig ? 5.2 : 4.2) + Math.random() * 2.6,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 14,
        sides: i % 2 === 0 ? 3 : 4,
        color: node.color, life: 0.92,
      });
    }

    // 報酬計算
    const feverMult = run.feverLeft > 0 ? s.feverLootMult : 1.0;
    const comboMult = 1 + Math.min(s.comboBonusCap, run.combo * s.comboBonusPerHit);
    let specialMult = 1;
    if (node.type === "gold" || node.type === "runner") specialMult *= s.rarePayoutMult;
    if (node.type === "boss") specialMult *= s.bossLootMult * s.eliteBountyMult;
    if (node.type === "shield" || node.type === "bomb" || node.type === "juggernaut" || node.type === "monolith" || node.type === "healer" || node.type === "phantom") specialMult *= s.eliteBountyMult;

    let jackpot = false;
    if (s.jackpotChance > 0 && Math.random() < s.jackpotChance) {
      jackpot = true;
      specialMult *= 10;
      if (run.clock - run.lastJackpotFloat > 0.85) {
        run.lastJackpotFloat = run.clock;
        addFloat({ x: node.x, y: node.y - 14, vy: -44, text: "JACKPOT x10!", color: "#ffdf6b", size: 13, life: 0.95 }, true);
      }
    }

    let totalBits = Math.max(1, Math.round(node.bits * s.valMult * comboMult * feverMult * specialMult));
    if (s.instantLoot) {
      totalBits = Math.round(totalBits * 1.2);
      run.earnedBits += totalBits * 0.5;
      totalBits *= 0.5;
    }

    const gemCount = node.type === "boss" ? 14 : jackpot ? 8 : Math.min(5, Math.max(1, Math.ceil(node.bits / 4)));
    const perGem = totalBits / gemCount;

    if (run.gems.length >= 160) {
      const host = run.gems[Math.floor(Math.random() * run.gems.length)];
      if (host && host.kind === "bits") {
        host.val += totalBits;
        host.r = Math.min(9.5, host.r + 0.5);
        host.color = "#ffdf6b";
      } else {
        run.earnedBits += totalBits;
      }
    } else {
      for (let i = 0; i < gemCount; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 40 + Math.random() * 95;
        run.gems.push({
          kind: "bits",
          x: node.x, y: node.y, px: node.x, py: node.y,
          vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd,
          val: perGem,
          r: (node.type === "gold" || node.type === "runner" || jackpot) ? 5.6 : 4.2,
          color: (node.type === "gold" || node.type === "runner" || jackpot) ? "#ffbe3b" : "#ff5078",
        });
      }
    }

    if (node.cores > 0) {
      const coreDrop = Math.max(1, Math.round(node.cores * s.coreMult * (node.type === "boss" ? s.bossLootMult : 1)));
      const dropGems = Math.min(8, coreDrop);
      const valPerCore = coreDrop / dropGems;
      for (let i = 0; i < dropGems; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 55 + Math.random() * 100;
        run.gems.push({
          kind: "cores",
          x: node.x, y: node.y,
          vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd,
          val: valPerCore, r: 6.5, color: "#dd75ff",
        });
      }
    }
  }

  function pickTarget(robo, preferHighValue, rallyPt) {
    if (run.nodes.length === 0) return null;
    let best = null, bestScore = Infinity;
    let fallback = null, fallbackScore = Infinity;
    for (const n of run.nodes) {
      if (n.hp <= 0) continue;
      let d = Math.hypot(n.x - robo.x, n.y - robo.y);
      if (rallyPt) {
        const rd = Math.hypot(n.x - rallyPt.x, n.y - rallyPt.y);
        d = rd < 220 ? rd * 0.24 : rd * 1.6 + d * 0.35;
      }
      if (preferHighValue && (n.type === "boss" || n.type === "runner" || n.type === "core" || n.type === "gold")) {
        d *= 0.62;
      }
      if (n.spawnProtect <= 0) {
        if (d < bestScore) { bestScore = d; best = n; }
      } else if (d < fallbackScore) {
        fallbackScore = d; fallback = n;
      }
    }
    return best || fallback;
  }

  function updateRobots(dt) {
    if (!Number.isFinite(dt) || dt <= 0) return;
    const RB = window.RB;
    const s = run.stats;
    if (run.mouse.inside && run.mouse.down) {
      run.rally = { x: run.mouse.x, y: run.mouse.y, life: 1.1 };
    }
    const rallyPt = run.rally;
    const isCommanding = Boolean(run.mouse.inside && run.mouse.down);
    run.linkedCount = 0;

    for (const r of run.robots) {
      r.bob += dt * 7;
      r.recoil = Math.max(0, r.recoil - dt * 10);
      r.rushing = false;

      const feverSpd = run.feverLeft > 0 ? 1.22 : 1.0;
      let spdBuff = feverSpd;
      let dmgBuff = 1.0;
      r.buffed = run.feverLeft > 0;
      r.linked = false;

      const auraCenter = run.mouse.inside ? run.mouse : rallyPt;
      if (auraCenter) {
        const distToAura = Math.hypot(r.x - auraCenter.x, r.y - auraCenter.y);
        const auraR = (isCommanding && s.cmdOverdriveLv > 0)
          ? 2800
          : (isCommanding ? s.cmdAuraRadius * 1.15 : s.cmdAuraRadius);
        if (distToAura <= auraR) {
          const syncBonus = isCommanding ? (1 + s.cmdSyncLv * 0.18) : 1;
          spdBuff = (isCommanding ? s.cmdAuraBoost * 1.22 * syncBonus : s.cmdAuraBoost) * feverSpd;
          dmgBuff = (isCommanding ? (1.25 + s.cmdOverdriveLv * 0.25) : 1.12) * (isCommanding && s.cmdOverclockMod ? 1.8 : 1);
          r.buffed = true;
          if (isCommanding || rallyPt) {
            r.linked = true;
            run.linkedCount++;
          }
        }
      }
      // 見た目の連射速度は最大1.85倍にゆったり抑えて1発1発を見やすくし、超過分の速度強化はすべて追加ダメージ（重い1発）へ自動変換！
      const rawRate = s.spdMult * spdBuff;
      const visualRate = Math.min(1.85, rawRate);
      const speedOverflowDmg = rawRate > 1.85 ? rawRate / 1.85 : 1;
      dmgBuff *= speedOverflowDmg;
      const fireDrain = visualRate / Math.max(0.5, s.spdMult);
      r.cd -= dt * fireDrain;
      r.cd2 -= dt * fireDrain;

      // 機体の飛行速度もゆったり優雅に上限設定（目で追って戦術配置を観戦できる！）
      const flightMult = Math.min(1.28, 1 + Math.log1p(Math.max(0, s.spdMult * spdBuff - 1)) * 0.14);
      const sweeperFlightMult = Math.min(1.45, 1 + Math.log1p(Math.max(0, s.spdMult * s.sweeperSpdMult - 1)) * 0.18);
      const steerTo = (targetAng, rate) => {
        if (!Number.isFinite(targetAng)) return;
        if (!Number.isFinite(r.angle)) r.angle = 0;
        const diff = Math.atan2(Math.sin(targetAng - r.angle), Math.cos(targetAng - r.angle));
        r.angle += diff * Math.min(1, dt * rate);
      };

      if (r.role === "sweeper") {
        let targetGem = null, bestD = Infinity;
        for (const g of run.gems) {
          const d = Math.hypot(g.x - r.x, g.y - r.y);
          if (d < bestD) { bestD = d; targetGem = g; }
        }
        const spd = 165 * sweeperFlightMult * (isCommanding ? 1.18 : 1.0);
        if (targetGem) {
          const dx = targetGem.x - r.x, dy = targetGem.y - r.y;
          const dist = Math.hypot(dx, dy) || 1;
          r.vx += ((dx / dist) * spd - r.vx) * Math.min(1, dt * 5.5);
          r.vy += ((dy / dist) * spd - r.vy) * Math.min(1, dt * 5.5);
          if (Math.hypot(r.vx, r.vy) > 8) steerTo(Math.atan2(r.vy, r.vx), 9);
        } else {
          const base = rallyPt || { x: run.w / 2, y: run.h / 2 };
          const cx = base.x + Math.cos(run.clock * 1.3 + r.bob) * 90;
          const cy = base.y + Math.sin(run.clock * 1.1 + r.bob) * 70;
          r.vx += ((cx - r.x) * 1.8 - r.vx) * Math.min(1, dt * 4);
          r.vy += ((cy - r.y) * 1.8 - r.vy) * Math.min(1, dt * 4);
          if (Math.hypot(r.vx, r.vy) > 8) steerTo(Math.atan2(r.vy, r.vx), 7);
        }
      } else {
        const distToRally = rallyPt ? Math.hypot(rallyPt.x - r.x, rallyPt.y - r.y) : 0;
        const mustRush = Boolean(rallyPt && distToRally > s.cmdAuraRadius * 0.85);

        if (rallyPt && r.target && r.target.hp > 0) {
          if (Math.hypot(r.target.x - rallyPt.x, r.target.y - rallyPt.y) > 225) r.target = null;
        }
        if (!r.target || r.target.hp <= 0) {
          r.target = pickTarget(r, r.role === "sniper" || r.role === "missile" || r.role === "titan" || r.role === "dreadnought", rallyPt);
        }

        if (mustRush) {
          r.rushing = true;
          const dx = rallyPt.x - r.x, dy = rallyPt.y - r.y;
          const d = Math.hypot(dx, dy) || 1;
          const rushSpd = (r.role === "titan" || r.role === "dreadnought" ? 130 : 195) * flightMult;
          r.vx += ((dx / d) * rushSpd - r.vx) * Math.min(1, dt * 5.5);
          r.vy += ((dy / d) * rushSpd - r.vy) * Math.min(1, dt * 5.5);
          steerTo(Math.atan2(dy, dx), 10);
          if (Math.random() < 0.35) {
            addParticle({ x: r.x - (dx / d) * 10, y: r.y - (dy / d) * 10, vx: -r.vx * 0.25, vy: -r.vy * 0.25, size: 2.2, color: "#5ceeff", life: 0.42 });
          }
        }

        const t = r.target;
        if (t) {
          const dx = t.x - r.x, dy = t.y - r.y;
          const dist = Math.hypot(dx, dy) || 1;
          const aimAngle = Math.atan2(dy, dx);
          if (!mustRush) steerTo(aimAngle, 12);

          if (r.role === "striker") {
            if (!mustRush) {
              const ideal = rallyPt ? 78 : 98;
              const moveSpd = 115 * flightMult;
              const dir = dist > ideal + 16 ? 1 : dist < ideal - 24 ? -0.55 : 0;
              r.vx += ((dx / dist) * moveSpd * dir - (dy / dist) * 26 - r.vx) * Math.min(1, dt * 4.5);
              r.vy += ((dy / dist) * moveSpd * dir + (dx / dist) * 26 - r.vy) * Math.min(1, dt * 4.5);
            }
            if (dist < 220 && r.cd <= 0) {
              r.cd = 1.05 / s.spdMult;
              r.recoil = 1;
              RB.Audio.shot("striker");
              const bullets = 1 + s.salvoLv;
              for (let b = 0; b < bullets; b++) {
                const a = aimAngle + (b - (bullets - 1) / 2) * 0.14;
                addProj({
                  kind: "bolt",
                  x: r.x + Math.cos(a) * 12, y: r.y + Math.sin(a) * 12,
                  vx: Math.cos(a) * 460, vy: Math.sin(a) * 460,
                  dmg: 1.45 * s.atkMult * dmgBuff,
                  color: r.buffed ? "#9efaff" : "#00e8ff",
                  r: r.buffed ? 3.4 : 2.8, life: 0.72,
                });
              }
            }
          } else if (r.role === "sniper") {
            if (!mustRush) {
              const ideal = rallyPt ? 125 : 230;
              const moveSpd = 86 * flightMult;
              const dir = dist > ideal + 32 ? 1 : dist < ideal - 40 ? -0.7 : 0;
              r.vx += ((dx / dist) * moveSpd * dir - r.vx) * Math.min(1, dt * 3.5);
              r.vy += ((dy / dist) * moveSpd * dir - r.vy) * Math.min(1, dt * 3.5);
            }
            if (dist < 480) {
              r.charge += dt * visualRate;
              if (r.charge >= 2.15) {
                r.charge = 0;
                r.recoil = 1.4;
                RB.Audio.shot("sniper");
                const dmg = 6.8 * s.atkMult * dmgBuff * (1 + s.sniperPierce * 0.7);
                const len = s.sniperPierce > 0 ? 540 : dist + 14;
                const ex = r.x + Math.cos(aimAngle) * len;
                const ey = r.y + Math.sin(aimAngle) * len;
                addBeam({ kind: "rail", x1: r.x, y1: r.y, x2: ex, y2: ey, color: r.buffed ? "#d8ff8a" : "#a3ff47", life: 1, width: 1.8 });
                if (s.sniperPierce > 0) {
                  for (const n of run.nodes) {
                    if (n.hp <= 0) continue;
                    const proj = (n.x - r.x) * Math.cos(aimAngle) + (n.y - r.y) * Math.sin(aimAngle);
                    if (proj < 0 || proj > len) continue;
                    const perp = Math.abs(-(n.x - r.x) * Math.sin(aimAngle) + (n.y - r.y) * Math.cos(aimAngle));
                    if (perp <= n.r + 11) damageNode(n, dmg, r.x, r.y);
                  }
                } else {
                  damageNode(t, dmg, r.x, r.y);
                }
                if (s.railAftershockLv > 0 && run.delayedBlasts.length < 28) {
                  const blasts = 2 + s.railAftershockLv * 2;
                  for (let b = 1; b <= blasts; b++) {
                    if (run.delayedBlasts.length >= 28) break;
                    const frac = b / (blasts + 1);
                    run.delayedBlasts.push({
                      x: r.x + Math.cos(aimAngle) * len * frac,
                      y: r.y + Math.sin(aimAngle) * len * frac,
                      timer: b * 0.1,
                      maxTimer: b * 0.1,
                      rad: 74 * s.blastScale,
                      dmg: dmg * 0.55 * s.blastDmgMult,
                      color: "#a3ff47",
                    });
                  }
                }
                r.target = null;
              }
            }
          } else if (r.role === "berserker") {
            if (!mustRush) {
              const moveSpd = 158 * flightMult;
              r.vx += ((dx / dist) * moveSpd - r.vx) * Math.min(1, dt * 5.2);
              r.vy += ((dy / dist) * moveSpd - r.vy) * Math.min(1, dt * 5.2);
            }
            if (Math.random() < 0.35) {
              addParticle({ x: r.x - Math.cos(aimAngle) * 10, y: r.y - Math.sin(aimAngle) * 10, vx: -r.vx * 0.25, vy: -r.vy * 0.25, size: 3, color: r.buffed ? "#ffdf6b" : "#ff7a2e", life: 0.5 });
            }
            if (dist <= t.r + 18 && r.cd <= 0) {
              r.cd = 0.85 / s.spdMult;
              r.recoil = 1.2;
              RB.Audio.shot("berserk");
              const dmg = 3.6 * s.atkMult * dmgBuff;
              damageNode(t, dmg, r.x, r.y);
              r.vx = -(dx / dist) * 78;
              r.vy = -(dy / dist) * 78;

              if (s.berserkAuraLv > 0) {
                const rad = (68 + s.berserkAuraLv * 24) * s.blastScale;
                for (let sp = 0; sp < 4; sp++) {
                  const a = Math.random() * Math.PI * 2;
                  addParticle({ kind: "spark", x: t.x, y: t.y, vx: Math.cos(a) * 160, vy: Math.sin(a) * 160, size: 2.5, color: "#ffd166", life: 0.4 });
                }
                for (const o of run.nodes) {
                  if (o !== t && o.hp > 0 && Math.hypot(o.x - t.x, o.y - t.y) <= rad) {
                    damageNode(o, dmg * 0.65 * s.blastDmgMult, t.x, t.y, false, false);
                  }
                }
              }
              if (s.warpBladeLv > 0 && t.hp <= 0) {
                let cx = r.x, cy = r.y;
                for (let w = 0; w < s.warpBladeLv * 2; w++) {
                  const nxt = run.nodes.find(o => o.hp > 0 && o.spawnProtect <= 0 && Math.hypot(o.x - cx, o.y - cy) < 230);
                  if (!nxt) break;
                  addBeam({ kind: "slash", x1: cx, y1: cy, x2: nxt.x, y2: nxt.y, color: "#ff9944", life: 0.9, width: 2.2 });
                  cx = nxt.x; cy = nxt.y;
                  damageNode(nxt, dmg * 0.9, cx, cy, false, true);
                }
                r.x = cx; r.y = cy;
                r.target = null;
              }
            }
          } else if (r.role === "missile") {
            if (!mustRush) {
              const ideal = rallyPt ? 110 : 200;
              const moveSpd = 82 * flightMult;
              const dir = dist > ideal + 25 ? 1 : dist < ideal - 35 ? -0.55 : 0;
              r.vx += ((dx / dist) * moveSpd * dir - r.vx) * Math.min(1, dt * 3.5);
              r.vy += ((dy / dist) * moveSpd * dir - r.vy) * Math.min(1, dt * 3.5);
            }
            if (dist < 420 && r.cd <= 0) {
              r.cd = 2.45 / s.spdMult;
              r.recoil = 1.1;
              RB.Audio.shot("missile");
              const count = 2 + s.salvoLv * 2;
              for (let m = 0; m < count; m++) {
                const a = aimAngle + (Math.random() - 0.5) * 1.4;
                addProj({
                  kind: "missile",
                  x: r.x, y: r.y, px: r.x, py: r.y,
                  vx: Math.cos(a) * 195, vy: Math.sin(a) * 195,
                  dmg: 3.1 * s.atkMult * dmgBuff * s.blastDmgMult,
                  blastR: 60 * s.blastScale,
                  color: "#ffbe3b", r: 3.8, target: t, life: 2.2,
                });
              }
            }
          } else if (r.role === "carrier") {
            // パルス空母：太いレーザー棒を廃止→敵群を気持ちよく切り裂く貫通プラズマ三日月波の扇状弾幕！
            if (!mustRush) {
              const ideal = 210;
              const moveSpd = 66 * flightMult;
              const dir = dist > ideal + 30 ? 1 : dist < ideal - 35 ? -0.45 : 0;
              r.vx += ((dx / dist) * moveSpd * dir - r.vx) * Math.min(1, dt * 3);
              r.vy += ((dy / dist) * moveSpd * dir - r.vy) * Math.min(1, dt * 3);
            }
            if (dist < 500 && r.cd <= 0) {
              r.cd = 2.95 / s.spdMult;
              r.recoil = 1.2;
              RB.Audio.shot("sweep");
              const dmg = 3.4 * s.atkMult * dmgBuff * (1 + s.carrierTwinLv * 0.45);
              const col = r.buffed ? "#a8faff" : "#5ceeff";
              const count = 3 + s.carrierTwinLv * 2;
              const spread = 0.72;
              for (let k = 0; k < count; k++) {
                const a = aimAngle + (k / (count - 1) - 0.5) * spread;
                addProj({
                  kind: "cutter",
                  x: r.x + Math.cos(a) * 14, y: r.y + Math.sin(a) * 14,
                  vx: Math.cos(a) * 430, vy: Math.sin(a) * 430,
                  dmg, color: col, r: 11, life: 1.05, pierce: 4, hitIds: new Set(),
                });
              }
            }
          } else if (r.role === "gravity") {
            if (!mustRush) {
              const ideal = 175;
              const moveSpd = 86 * flightMult;
              const dir = dist > ideal + 25 ? 1 : dist < ideal - 35 ? -0.55 : 0;
              r.vx += ((dx / dist) * moveSpd * dir - r.vx) * Math.min(1, dt * 3.8);
              r.vy += ((dy / dist) * moveSpd * dir - r.vy) * Math.min(1, dt * 3.8);
            }
            if (dist < 420 && r.cd <= 0) {
              r.cd = 4.1 / s.spdMult;
              r.recoil = 1.2;
              RB.Audio.shot("gravity");
              addBeam({ kind: "arc", x1: r.x, y1: r.y, x2: t.x, y2: t.y, color: "#c49bff", life: 0.85, width: 1.6 });
              if (run.wells.length >= 6) {
                const idx = run.wells.findIndex(w => w.collapseLv <= 0 || w.life > 0.5);
                if (idx >= 0) run.wells.splice(idx, 1);
              }
              if (run.wells.length < 6) {
                run.wells.push({
                  x: t.x, y: t.y, r: 190 * s.blastScale * s.gravityRadMult,
                  dmg: 1.55 * s.atkMult * dmgBuff,
                  tick: 0, life: 3.1 * s.gravityDurMult, maxLife: 3.1 * s.gravityDurMult,
                  collapseLv: s.gravityCollapseLv,
                });
              }
            }
          } else if (r.role === "nova") {
            // 雷撃サンダー機：敵群へ接近し、強烈な稲妻（雷撃）を直接浴びせて帯電→電撃連鎖！
            if (!mustRush) {
              const ideal = 95;
              const moveSpd = 135 * flightMult;
              const dir = dist > ideal + 20 ? 1 : dist < ideal - 24 ? -0.4 : 0;
              r.vx += ((dx / dist) * moveSpd * dir - r.vx) * Math.min(1, dt * 4.6);
              r.vy += ((dy / dist) * moveSpd * dir - r.vy) * Math.min(1, dt * 4.6);
            }
            if (dist < 145 && r.cd <= 0) {
              const rad = (145 + s.novaSuperLv * 24) * s.blastScale;
              const maxHits = 5 + s.novaSuperLv * 2;
              const hitList = run.nodes
                .filter(o => o.hp > 0 && o.spawnProtect <= 0 && Math.hypot(o.x - r.x, o.y - r.y) <= rad + o.r)
                .sort((a, b) => Math.hypot(a.x - r.x, a.y - r.y) - Math.hypot(b.x - r.x, b.y - r.y))
                .slice(0, maxHits);
              if (hitList.length > 0) {
                r.cd = 2.25 / s.spdMult;
                r.recoil = 1.25;
                RB.Audio.shot("nova");
                for (const o of hitList) {
                  o.novaChain = Math.max(o.novaChain, 1 + s.novaSuperLv);
                  addThunder({
                    x1: r.x, y1: r.y, x2: o.x, y2: o.y,
                    color: "#ffe45e", life: 0.50, maxLife: 0.50, width: 3.0,
                  });
                  damageNode(o, 4.4 * s.atkMult * dmgBuff * (1 + s.novaSuperLv * 0.45) * s.blastDmgMult, r.x, r.y, false, true);
                }
                r.target = null;
              }
            }
          } else if (r.role === "titan") {
            // 究極決戦機 OMEGA TITAN：太い棒レーザーを廃止→鋭い貫通プラズマ波＋追尾マイクロミサイル斉射！
            if (!mustRush) {
              const ideal = 175;
              const moveSpd = 62 * flightMult;
              const dir = dist > ideal + 25 ? 1 : dist < ideal - 30 ? -0.35 : 0;
              r.vx += ((dx / dist) * moveSpd * dir - r.vx) * Math.min(1, dt * 2.8);
              r.vy += ((dy / dist) * moveSpd * dir - r.vy) * Math.min(1, dt * 2.8);
            }
            const titanMult = Math.max(1, s.titans) * s.titanSynergyMult;
            if (dist < 520 && r.cd <= 0) {
              r.cd = 1.85 / (s.spdMult * (s.titanSynergyMult > 1.5 ? 1.35 : 1));
              r.recoil = 1.25;
              RB.Audio.shot("sweep");
              const fan = 5;
              for (let k = 0; k < fan; k++) {
                const a = aimAngle + (k / (fan - 1) - 0.5) * 0.85;
                addProj({
                  kind: "cutter",
                  x: r.x + Math.cos(a) * 20, y: r.y + Math.sin(a) * 20,
                  vx: Math.cos(a) * 460, vy: Math.sin(a) * 460,
                  dmg: 7.4 * s.atkMult * dmgBuff * titanMult,
                  color: "#7df9ff", r: 13, life: 1.0, pierce: 6, hitIds: new Set(),
                });
              }
            }
            if (dist < 500 && r.cd2 <= 0) {
              r.cd2 = 1.65 / (s.spdMult * (s.titanSynergyMult > 1.5 ? 1.35 : 1));
              RB.Audio.shot("missile");
              for (let m = 0; m < 4; m++) {
                const a = aimAngle + (Math.random() - 0.5) * 1.6;
                addProj({
                  kind: "missile",
                  x: r.x, y: r.y, px: r.x, py: r.y,
                  vx: Math.cos(a) * 230, vy: Math.sin(a) * 230,
                  dmg: 4.8 * s.atkMult * dmgBuff * titanMult * s.blastDmgMult,
                  blastR: 78 * s.blastScale,
                  color: "#7df9ff", r: 4.2, target: t, life: 2.2,
                });
              }
            }
          } else if (r.role === "dreadnought") {
            // 第2合体母艦 SOLAR DREADNOUGHT：太い棒レーザーを廃止→回転する黄金エネルギーチャクラム＋六角太陽ノヴァ！
            if (!mustRush) {
              const ideal = 195;
              const moveSpd = 56 * flightMult;
              const dir = dist > ideal + 25 ? 1 : dist < ideal - 30 ? -0.3 : 0;
              r.vx += ((dx / dist) * moveSpd * dir - r.vx) * Math.min(1, dt * 2.5);
              r.vy += ((dy / dist) * moveSpd * dir - r.vy) * Math.min(1, dt * 2.5);
            }
            const dMult = Math.max(1, s.dreadnoughts) * s.titanSynergyMult * 2.2;
            if (dist < 580 && r.cd <= 0) {
              r.cd = 2.15 / s.spdMult;
              r.recoil = 1.35;
              RB.Audio.shot("sweep");
              [-0.42, 0, 0.42].forEach(off => {
                const a = aimAngle + off;
                addProj({
                  kind: "disc",
                  x: r.x + Math.cos(a) * 24, y: r.y + Math.sin(a) * 24,
                  vx: Math.cos(a) * 350, vy: Math.sin(a) * 350,
                  rot: 0,
                  dmg: 12.0 * s.atkMult * dmgBuff * dMult,
                  color: "#ffe08a", r: 15, life: 1.4, pierce: 8, hitIds: new Set(),
                });
              });
            }
            if (dist < 460 && r.cd2 <= 0) {
              r.cd2 = 2.45 / s.spdMult;
              RB.Audio.shot("nova");
              const nRad = 180 * s.blastScale;
              let bolts = 0;
              for (const o of run.nodes) {
                if (o.hp > 0 && Math.hypot(o.x - t.x, o.y - t.y) <= nRad + o.r) {
                  o.novaChain = Math.max(o.novaChain, 3);
                  if (bolts++ < 6) addThunder({ x1: r.x, y1: r.y, x2: o.x, y2: o.y, color: "#ffe45e", life: 0.52, maxLife: 0.52, width: 3.1 });
                  damageNode(o, 7.5 * s.atkMult * dmgBuff * dMult * s.blastDmgMult, t.x, t.y, false, true);
                }
              }
            }
          }
        } else if (rallyPt && !mustRush) {
          const orbA = run.clock * 1.45 + r.bob;
          const ox = rallyPt.x + Math.cos(orbA) * 66;
          const oy = rallyPt.y + Math.sin(orbA) * 66;
          r.vx += ((ox - r.x) * 2.2 - r.vx) * Math.min(1, dt * 4);
          r.vy += ((oy - r.y) * 2.2 - r.vy) * Math.min(1, dt * 4);
          if (Math.hypot(r.vx, r.vy) > 8) steerTo(Math.atan2(r.vy, r.vx), 8);
        } else if (!mustRush) {
          const orbA = run.clock * 0.95 + r.bob;
          const ox = run.w / 2 + Math.cos(orbA) * 95;
          const oy = run.h / 2 + Math.sin(orbA) * 75;
          r.vx += ((ox - r.x) * 1.4 - r.vx) * Math.min(1, dt * 3.5);
          r.vy += ((oy - r.y) * 1.4 - r.vy) * Math.min(1, dt * 3.5);
          if (Math.hypot(r.vx, r.vy) > 8) steerTo(Math.atan2(r.vy, r.vx), 6);
        }
      }

      if (!Number.isFinite(r.vx)) r.vx = 0;
      if (!Number.isFinite(r.vy)) r.vy = 0;
      if (!Number.isFinite(r.x)) r.x = run.w / 2;
      if (!Number.isFinite(r.y)) r.y = run.h / 2;
      r.x = Math.max(20, Math.min(run.w - 20, r.x + r.vx * dt));
      r.y = Math.max(20, Math.min(run.h - 20, r.y + r.vy * dt));
    }

    // ロボ同士の軽い反発（ステップ上限付き＋反発後に必ず画面内クランプ！）
    for (let i = 0; i < run.robots.length; i++) {
      for (let j = i + 1; j < run.robots.length; j++) {
        const a = run.robots[i], b = run.robots[j];
        const dx = b.x - a.x, dy = b.y - a.y;
        const d = Math.hypot(dx, dy) || 0.1;
        if (d < 28) {
          const p = Math.min(7.5, (28 - d) * 3.5 * dt);
          a.x -= (dx / d) * p; a.y -= (dy / d) * p;
          b.x += (dx / d) * p; b.y += (dy / d) * p;
        }
      }
    }
    for (const r of run.robots) {
      r.x = Math.max(20, Math.min(run.w - 20, Number.isFinite(r.x) ? r.x : run.w / 2));
      r.y = Math.max(20, Math.min(run.h - 20, Number.isFinite(r.y) ? r.y : run.h / 2));
    }
  }

  function updateRun(dt) {
    if (!run.active || !run.stats || !Number.isFinite(dt) || dt <= 0) return;
    const RB = window.RB;

    if (run.hitstop > 0) {
      run.hitstop -= dt;
      return;
    }

    const speed = Number.isFinite(RB.state.speed) && RB.state.speed > 0 ? RB.state.speed : 1;
    const scaledDt = dt * speed;
    run.clock += scaledDt;
    run.runElapsed += scaledDt;
    const nextWave = 1 + Math.floor(run.runElapsed / 12);
    if (nextWave > run.wave) {
      run.wave = nextWave;
      addFloat({ x: run.w / 2, y: run.h * 0.16, vy: -18, text: `WAVE ${run.wave} · ENEMY HP UP!`, color: "#7df9ff", size: 15, life: 1.3 }, true);
    }
    const s = run.stats;

    // 背景粒子
    for (const st of run.stars) {
      st.y += st.spd * scaledDt;
      if (st.y > run.h + 10) { st.y = -10; st.x = Math.random() * run.w; }
    }

    if (run.warningTimer > 0) {
      run.warningTimer -= dt;
      if (run.warningTimer <= 0) document.getElementById("boss-warning").classList.remove("show");
    }

    run.timeLeft -= scaledDt;
    if (run.timeLeft <= 0) {
      run.timeLeft = 0;
      updatePlayHud();
      finishRun(false);
      return;
    }

    if (run.rally) {
      run.rally.life -= scaledDt;
      if (run.rally.life <= 0) run.rally = null;
    }

    if (run.feverLeft > 0) {
      run.feverLeft -= scaledDt;
      if (run.feverLeft <= 0) {
        run.feverLeft = 0;
        arenaFrame.classList.remove("fever");
        RB.Audio.setMode(true, false);
      }
    }

    if (run.combo > 0) {
      run.comboDecay -= scaledDt;
      if (run.comboDecay <= 0) run.combo = 0;
    }

    const feverSpawn = run.feverLeft > 0 ? 2.2 : 1.0;
    run.spawnTimer -= scaledDt * feverSpawn;
    if (run.spawnTimer <= 0) {
      run.spawnTimer = s.spawnInterval;
      const burst = s.swarmLv > 0 ? 1 + s.swarmLv + s.megaSwarmLv : 1;
      for (let b = 0; b < burst; b++) spawnEnemyNode();
    }

    if (s.swarmLv > 0) {
      run.swarmWaveTimer -= scaledDt * feverSpawn;
      if (run.swarmWaveTimer <= 0) {
        run.swarmWaveTimer = Math.max(1.2, 3.5 - s.swarmLv * 0.45 - s.megaSwarmLv * 0.2);
        spawnSwarmCluster();
      }
    }

    // BOSS出現（Sector 5-8はツイン、9-10はトリプルBOSS！）
    if (s.bossUnlocked) {
      run.bossTimer -= scaledDt;
      const bossCount = run.nodes.filter(n => n.type === "boss").length;
      const maxBosses = s.sector.gimmicks.maxBoss || 1;
      if (run.bossTimer <= 0 && bossCount < maxBosses) {
        spawnEnemyNode("boss");
        if (bossCount === 0) showBossWarning(s.sector.gimmicks.megaTitan);
        run.bossTimer = s.bossInterval;
      }
    }

    updateRobots(scaledDt);

    // 司令官の直接参戦レーザー＆軌道爆撃（チャレンジ制約 noCmd 時は無効）
    if (run.mouse.inside && !s.cMods.noCmd) {
      const rate = s.cmdFireRate * (run.mouse.down ? 1.55 : 1.0) * (run.feverLeft > 0 ? 1.6 : 1.0);
      run.cmdFireTimer -= scaledDt;
      if (run.cmdFireTimer <= 0) {
        const targets = run.nodes
          .filter(n => n.hp > 0 && n.spawnProtect <= 0 && Math.hypot(n.x - run.mouse.x, n.y - run.mouse.y) <= s.cmdRange + n.r)
          .sort((a, b) => Math.hypot(a.x - run.mouse.x, a.y - run.mouse.y) - Math.hypot(b.x - run.mouse.x, b.y - run.mouse.y))
          .slice(0, s.cmdMultiLock);
        if (targets.length > 0) {
          run.cmdFireTimer = 1 / rate;
          RB.Audio.shot("striker");
          for (const t of targets) {
            addBeam({
              kind: "cmd",
              x1: run.mouse.x, y1: run.mouse.y, x2: t.x, y2: t.y,
              color: run.mouse.down ? "#9cf8ff" : "#d6f6ff",
              life: 0.85, width: run.mouse.down ? 1.5 : 1.1,
            });
            damageNode(t, s.cmdDamage * (run.mouse.down ? 1.2 : 1.0), run.mouse.x, run.mouse.y);
          }
        }
      }

      if (s.cmdOrbitalLv > 0 && run.mouse.down) {
        run.cmdOrbitalTimer -= scaledDt;
        if (run.cmdOrbitalTimer <= 0) {
          run.cmdOrbitalTimer = Math.max(0.35, (2.1 - s.cmdOrbitalLv * 0.32) * s.cmdOrbitalCdMult);
          const strikes = [{ x: run.mouse.x, y: run.mouse.y }];
          for (let ex = 0; ex < s.cmdApocLv; ex++) {
            const ang = (Math.PI * 2 * ex) / Math.max(1, s.cmdApocLv) + run.clock;
            strikes.push({
              x: Math.max(40, Math.min(run.w - 40, run.mouse.x + Math.cos(ang) * 145)),
              y: Math.max(40, Math.min(run.h - 40, run.mouse.y + Math.sin(ang) * 145)),
            });
          }
          const orad = (135 + s.cmdOrbitalLv * 25) * s.blastScale * s.cmdOrbitalRadMult;
          RB.Audio.shot("orbital");
          if (RB.state.shake) run.shake = Math.min(3.8, Math.max(run.shake, 3.0));
          for (const stPos of strikes) {
            run.orbitals.push({ x: stPos.x, y: stPos.y, r: orad * 0.85, life: 0.42, maxLife: 0.42 });
            addRing({ x: stPos.x, y: stPos.y, r: 16, maxR: orad * 0.85, color: "#7df9ff", life: 0.9, sides: 6, lw: 2.1 });
            for (let sh = 0; sh < 8; sh++) {
              const a = (Math.PI * 2 * sh) / 8 + Math.random() * 0.3;
              const spd = 120 + Math.random() * 140;
              addParticle({
                kind: "shard", x: stPos.x, y: stPos.y,
                vx: Math.cos(a) * spd, vy: Math.sin(a) * spd,
                size: 5.5, rot: a, vrot: 10, sides: 3, color: "#7df9ff", life: 0.72,
              });
            }
            for (const o of run.nodes) {
              if (o.hp > 0 && Math.hypot(o.x - stPos.x, o.y - stPos.y) <= orad + o.r) {
                damageNode(o, s.cmdDamage * (3.8 + s.cmdOrbitalLv * 1.4) * s.blastDmgMult, stPos.x, stPos.y, false, true);
              }
            }
          }
        }
      }
    }

    // ブラックホール重力渦
    for (let i = run.wells.length - 1; i >= 0; i--) {
      const w = run.wells[i];
      w.life -= scaledDt;
      w.tick -= scaledDt;
      const doDmg = w.tick <= 0;
      if (doDmg) w.tick = 0.22;
      for (const n of run.nodes) {
        if (n.hp <= 0) continue;
        const dx = w.x - n.x, dy = w.y - n.y;
        const d = Math.hypot(dx, dy) || 1;
        if (d < w.r) {
          const pull = (n.type === "boss" ? 130 : 490) * scaledDt;
          n.vx += ((dx / d) * pull - (dy / d) * pull * 0.35);
          n.vy += ((dy / d) * pull + (dx / d) * pull * 0.35);
          if (doDmg) damageNode(n, w.dmg, w.x, w.y, false, false);
        }
      }
      if (w.life <= 0) {
        if (w.collapseLv > 0) {
          const rad = w.r * 1.15;
          addRing({ x: w.x, y: w.y, r: 20, maxR: rad * 0.95, color: "#d8a8ff", life: 0.95, sides: 6, lw: 2.4 });
          RB.Audio.shot("nova");
          let links = 0;
          for (const n of run.nodes) {
            if (n.hp > 0 && Math.hypot(n.x - w.x, n.y - w.y) <= rad + n.r) {
              if (links++ < 10) addBeam({ kind: "slash", x1: w.x, y1: w.y, x2: n.x, y2: n.y, color: "#e5c4ff", life: 0.72, width: 1.6 });
              damageNode(n, w.dmg * (5.5 * w.collapseLv) * s.blastDmgMult, w.x, w.y, false, true);
            }
          }
        }
        run.wells.splice(i, 1);
      }
    }

    // 極太スイープビーム
    for (let i = run.sweeps.length - 1; i >= 0; i--) {
      const sw = run.sweeps[i];
      sw.life -= scaledDt;
      const prog = 1 - Math.max(0, sw.life / sw.maxLife);
      const curA = sw.angle + (sw.endAngle - sw.angle) * prog;
      sw.curAngle = curA;
      sw.tick -= scaledDt;
      if (sw.tick <= 0) {
        sw.tick = 0.08;
        const ox = sw.owner.x, oy = sw.owner.y;
        const ca = Math.cos(curA), sa = Math.sin(curA);
        for (const n of run.nodes) {
          if (n.hp <= 0) continue;
          const proj = (n.x - ox) * ca + (n.y - oy) * sa;
          if (proj < 0 || proj > sw.len) continue;
          const perp = Math.abs(-(n.x - ox) * sa + (n.y - oy) * ca);
          if (perp <= n.r + 15) damageNode(n, sw.dmg, ox, oy, false, true);
        }
      }
      if (sw.life <= 0) run.sweeps.splice(i, 1);
    }

    // 時間差爆破（爆弾コア誘爆・雷撃連鎖ホップ・レール余波：目に見える波／稲妻が届いた瞬間に着弾！）
    for (let i = run.delayedBlasts.length - 1; i >= 0; i--) {
      const db = run.delayedBlasts[i];
      db.timer -= scaledDt;
      if (db.timer <= 0) {
        if (db.kind === "thunder") {
          const hitTargets = (db.targets || []).filter(n => n && n.hp > 0);
          if (hitTargets.length > 0) {
            RB.Audio.shot("striker");
            for (const n of hitTargets) {
              if (db.passChain && db.passChain > 0) {
                n.novaChain = Math.max(n.novaChain, db.passChain);
              }
              addThunder({
                x1: db.x, y1: db.y, x2: n.x, y2: n.y,
                color: "#7df9ff", life: 0.46, maxLife: 0.46, width: 2.8,
              });
              for (let sp = 0; sp < 3; sp++) {
                const a = Math.random() * Math.PI * 2;
                addParticle({ kind: "spark", x: n.x, y: n.y, vx: Math.cos(a) * 140, vy: Math.sin(a) * 140, size: 2.4, color: "#ffe45e", life: 0.42 });
              }
              damageNode(n, db.dmg, db.x, db.y, false, true);
            }
          }
          run.delayedBlasts.splice(i, 1);
          continue;
        }
        if (db.kind === "bomb") {
          RB.Audio.boom(false);
          if (RB.state.shake) run.shake = Math.min(3.2, Math.max(run.shake, 2.0));
          for (let sp = 0; sp < 8; sp++) {
            const a = (Math.PI * 2 * sp) / 8 + Math.random() * 0.3;
            addParticle({ kind: "shard", x: db.x, y: db.y, vx: Math.cos(a) * 195, vy: Math.sin(a) * 195, size: 5.5, rot: a, vrot: 11, sides: 3, color: "#ff7a2e", life: 0.65 });
          }
        } else {
          addRing({ x: db.x, y: db.y, r: db.rad * 0.5, maxR: db.rad * 0.98, color: db.color, life: 0.85, sides: 6, lw: 1.9 });
        }
        let rays = 0;
        for (const n of run.nodes) {
          if (n.hp > 0 && Math.hypot(n.x - db.x, n.y - db.y) <= db.rad + n.r) {
            if (db.kind === "bomb" && rays++ < 8) {
              addBeam({
                kind: "slash",
                x1: db.x, y1: db.y, x2: n.x, y2: n.y,
                color: "#ff9248",
                life: 0.72, width: 1.8,
              });
            }
            damageNode(n, db.dmg, db.x, db.y, false, Boolean(db.allowCrit));
          }
        }
        run.delayedBlasts.splice(i, 1);
      }
    }

    for (let i = run.orbitals.length - 1; i >= 0; i--) {
      run.orbitals[i].life -= scaledDt;
      if (run.orbitals[i].life <= 0) run.orbitals.splice(i, 1);
    }

    // 弾・ミサイル・貫通カッター・回転チャクラム
    for (let i = run.projectiles.length - 1; i >= 0; i--) {
      const p = run.projectiles[i];
      p.life -= scaledDt;
      if (p.life <= 0) { run.projectiles.splice(i, 1); continue; }
      p.px = p.x; p.py = p.y;
      if (p.kind === "missile") {
        if (!p.target || p.target.hp <= 0) {
          const alive = run.nodes.filter(n => n.hp > 0);
          p.target = alive.length > 0 ? alive[Math.floor(Math.random() * alive.length)] : null;
        }
        if (p.target) {
          const dx = p.target.x - p.x, dy = p.target.y - p.y;
          const d = Math.hypot(dx, dy) || 1;
          p.vx += (dx / d) * 720 * scaledDt;
          p.vy += (dy / d) * 720 * scaledDt;
          const curS = Math.hypot(p.vx, p.vy) || 1;
          if (curS > 360) { p.vx = (p.vx / curS) * 360; p.vy = (p.vy / curS) * 360; }
        }
        if (Math.random() < 0.28) addParticle({ kind: "spark", x: p.x, y: p.y, vx: -p.vx * 0.12, vy: -p.vy * 0.12, size: 1.8, color: p.color, life: 0.3 });
      } else if (p.kind === "disc") {
        p.rot = (p.rot || 0) + scaledDt * 18;
      }
      p.x += p.vx * scaledDt;
      p.y += p.vy * scaledDt;

      let removeProj = false;
      const isPiercing = p.kind === "cutter" || p.kind === "disc";
      for (const n of run.nodes) {
        if (n.hp <= 0) continue;
        if (isPiercing && p.hitIds && p.hitIds.has(n)) continue;
        if (Math.hypot(n.x - p.x, n.y - p.y) <= n.r + p.r + 3) {
          if (p.kind === "missile") {
            for (let sp = 0; sp < 3; sp++) {
              const a = Math.random() * Math.PI * 2;
              addParticle({ kind: "spark", x: p.x, y: p.y, vx: Math.cos(a) * 130, vy: Math.sin(a) * 130, size: 2.2, color: "#fff3c4", life: 0.35 });
            }
            for (const o of run.nodes) {
              if (o.hp > 0 && Math.hypot(o.x - p.x, o.y - p.y) <= p.blastR + o.r) {
                damageNode(o, p.dmg, p.x, p.y);
              }
            }
            removeProj = true;
            break;
          } else if (isPiercing) {
            if (p.hitIds) p.hitIds.add(n);
            damageNode(n, p.dmg, p.x, p.y);
            p.pierce = (p.pierce || 1) - 1;
            if (p.pierce <= 0) { removeProj = true; break; }
          } else {
            damageNode(n, p.dmg, p.x, p.y);
            removeProj = true;
            break;
          }
        }
      }
      if (removeProj || p.x < -30 || p.x > run.w + 30 || p.y < -30 || p.y > run.h + 30) run.projectiles.splice(i, 1);
    }

    // 敵ノード移動＆特殊AI（逃走トレジャー敵、BOSSノックバック）
    for (let i = run.nodes.length - 1; i >= 0; i--) {
      const n = run.nodes[i];
      if (n.hp <= 0) { run.nodes.splice(i, 1); continue; }
      if (n.spawnProtect > 0) n.spawnProtect = Math.max(0, n.spawnProtect - dt);

      // 逃走トレジャー敵：近くのロボやカーソルから逃げる！
      if (n.type === "runner") {
        let fleeX = 0, fleeY = 0;
        if (run.mouse.inside) {
          const dx = n.x - run.mouse.x, dy = n.y - run.mouse.y;
          const d = Math.hypot(dx, dy) || 1;
          if (d < 170) { fleeX += dx / d; fleeY += dy / d; }
        }
        for (const r of run.robots) {
          if (r.role === "sweeper") continue;
          const dx = n.x - r.x, dy = n.y - r.y;
          const d = Math.hypot(dx, dy) || 1;
          if (d < 130) { fleeX += dx / d; fleeY += dy / d; }
        }
        const fm = Math.hypot(fleeX, fleeY);
        if (fm > 0.01) {
          n.vx += (fleeX / fm) * 420 * scaledDt;
          n.vy += (fleeY / fm) * 420 * scaledDt;
          n.rot = Math.atan2(n.vy, n.vx);
        }
      } else {
        n.rot += scaledDt * (n.type === "boss" ? 0.6 : 1.4);
        // 敵がじわじわ戦場中央方向へ押し寄せて群れを作る（「処理してる感」UP）
        const cdx = run.w / 2 - n.x, cdy = run.h / 2 - n.y;
        const cd = Math.hypot(cdx, cdy) || 1;
        if (cd > 110) {
          n.vx += (cdx / cd) * 20 * scaledDt;
          n.vy += (cdy / cd) * 20 * scaledDt;
        }
      }

      n.x += n.vx * scaledDt;
      n.y += n.vy * scaledDt;
      n.vx *= Math.pow(n.type === "runner" ? 0.25 : 0.35, scaledDt);
      n.vy *= Math.pow(n.type === "runner" ? 0.25 : 0.35, scaledDt);
      n.flash = Math.max(0, n.flash - scaledDt * 7);
      n.scale += (1 - n.scale) * Math.min(1, scaledDt * 12);
      if (n.blinkCd > 0) n.blinkCd -= scaledDt;

      // 再生ヒール敵：周囲155pxの敵のHPを回復！
      if (n.type === "healer") {
        n.skillCd -= scaledDt;
        if (n.skillCd <= 0) {
          n.skillCd = 1.75;
          addRing({ x: n.x, y: n.y, r: n.r, maxR: 155, color: "#38f294", life: 0.75 });
          for (const o of run.nodes) {
            if (o !== n && o.hp > 0 && o.hp < o.maxHp && Math.hypot(o.x - n.x, o.y - n.y) < 155) {
              o.hp = Math.min(o.maxHp, o.hp + o.maxHp * 0.08);
            }
          }
        }
      }

      if (n.x < n.r + 12) { n.x = n.r + 12; n.vx = Math.abs(n.vx); }
      if (n.x > run.w - n.r - 12) { n.x = run.w - n.r - 12; n.vx = -Math.abs(n.vx); }
      if (n.y < n.r + 12) { n.y = n.r + 12; n.vy = Math.abs(n.vy); }
      if (n.y > run.h - n.r - 12) { n.y = run.h - n.r - 12; n.vy = -Math.abs(n.vy); }

      if (n.type === "boss") {
        n.pulseCd -= scaledDt;
        if (n.pulseCd <= 0) {
          n.pulseCd = 3.3;
          addRing({ x: n.x, y: n.y, r: n.r, maxR: 145, color: "#ff4db8", life: 1 });
          for (const r of run.robots) {
            const dx = r.x - n.x, dy = r.y - n.y;
            const d = Math.hypot(dx, dy) || 1;
            if (d < 145) { r.vx += (dx / d) * 230; r.vy += (dy / d) * 230; }
          }
        }
      }
    }

    // 空間ハッシュによる高速ノード押し合い
    const cellSize = 56;
    const grid = new Map();
    for (let i = 0; i < run.nodes.length; i++) {
      const n = run.nodes[i];
      const key = `${Math.floor(n.x / cellSize)},${Math.floor(n.y / cellSize)}`;
      let bucket = grid.get(key);
      if (!bucket) { bucket = []; grid.set(key, bucket); }
      bucket.push(n);
    }
    for (const bucket of grid.values()) {
      for (let i = 0; i < bucket.length; i++) {
        for (let j = i + 1; j < bucket.length; j++) {
          const a = bucket[i], b = bucket[j];
          const dx = b.x - a.x, dy = b.y - a.y;
          const dist = Math.hypot(dx, dy) || 0.1;
          const minD = a.r + b.r + 5;
          if (dist < minD) {
            const push = Math.min(12, (minD - dist) * 2.4 * scaledDt);
            a.x -= (dx / dist) * push; a.y -= (dy / dist) * push;
            b.x += (dx / dist) * push; b.y += (dy / dist) * push;
          }
        }
      }
    }
    for (const n of run.nodes) {
      const m = n.r + 12;
      n.x = Math.max(m, Math.min(run.w - m, n.x));
      n.y = Math.max(m, Math.min(run.h - m, n.y));
    }

    // 資源回収
    for (let i = run.gems.length - 1; i >= 0; i--) {
      const g = run.gems[i];
      let pullX = 0, pullY = 0, bestD = Infinity, pullForce = 520, hasPuller = false;

      if (run.mouse.inside) {
        const dc = Math.hypot(run.mouse.x - g.x, run.mouse.y - g.y);
        if (dc < s.cmdMagnet) {
          bestD = dc; pullX = run.mouse.x; pullY = run.mouse.y;
          pullForce = run.mouse.down ? 1050 : 720; hasPuller = true;
        }
      }
      for (const r of run.robots) {
        const rad = (r.role === "sweeper" ? 170 : 80) + s.magnetAdd;
        const d = Math.hypot(r.x - g.x, r.y - g.y);
        if (d < rad && d < bestD) {
          bestD = d; pullX = r.x; pullY = r.y;
          pullForce = r.role === "sweeper" ? 960 : 540; hasPuller = true;
        }
      }
      if (hasPuller) {
        const dx = pullX - g.x, dy = pullY - g.y;
        const d = Math.hypot(dx, dy) || 1;
        g.vx += (dx / d) * pullForce * scaledDt * 3.2;
        g.vy += (dy / d) * pullForce * scaledDt * 3.2;
        if (d < 24) {
          if (g.kind === "bits") run.earnedBits += g.val;
          else run.earnedCores += g.val;
          RB.Audio.pickup(g.kind === "cores");
          if (run.particles.length < 250) {
            addParticle({ kind: "pop", x: pullX, y: pullY, vx: 0, vy: 0, size: g.kind === "cores" ? 8 : 5.5, color: g.color, life: 0.45 });
          }
          run.gems.splice(i, 1);
          continue;
        }
      }
      g.px = g.x; g.py = g.y;
      g.x += g.vx * scaledDt;
      g.y += g.vy * scaledDt;
      g.vx *= Math.pow(0.18, scaledDt);
      g.vy *= Math.pow(0.18, scaledDt);
    }

    for (let i = run.beams.length - 1; i >= 0; i--) {
      run.beams[i].life -= scaledDt * 11;
      if (run.beams[i].life <= 0) run.beams.splice(i, 1);
    }
    // 雷撃専用タイマー：倍速モードでも一瞬で消えず、約0.45〜0.50秒間バチッと目で追える！
    for (let i = run.thunders.length - 1; i >= 0; i--) {
      run.thunders[i].life -= dt;
      if (run.thunders[i].life <= 0) run.thunders.splice(i, 1);
    }
    for (let i = run.particles.length - 1; i >= 0; i--) {
      const p = run.particles[i];
      p.x += p.vx * scaledDt; p.y += p.vy * scaledDt;
      p.vx *= Math.pow(0.12, scaledDt); p.vy *= Math.pow(0.12, scaledDt);
      if (p.vrot) p.rot = (p.rot || 0) + p.vrot * scaledDt;
      p.life -= scaledDt * (p.kind === "pop" ? 4.2 : 2.8);
      if (p.life <= 0) run.particles.splice(i, 1);
    }
    for (let i = run.rings.length - 1; i >= 0; i--) {
      const r = run.rings[i];
      r.r += (r.maxR - r.r) * Math.min(1, scaledDt * 13);
      r.life -= scaledDt * 4.4;
      if (r.life <= 0) run.rings.splice(i, 1);
    }
    for (let i = run.floats.length - 1; i >= 0; i--) {
      const f = run.floats[i];
      f.y += f.vy * scaledDt;
      f.life -= scaledDt * 2.2;
      if (f.life <= 0) run.floats.splice(i, 1);
    }

    run.shake = Math.max(0, run.shake - dt * 28);
    updatePlayHud();
  }

  function finishRun(isManual = false) {
    if (run.ended || !run.stats) return;
    cancelAutoRedeploy();
    const RB = window.RB;
    run.active = false;
    run.ended = true;
    arenaFrame.classList.remove("fever");
    document.getElementById("boss-warning").classList.remove("show");

    if (run.stats.sweepers > 0 || run.stats.instantLoot) {
      for (const g of run.gems) {
        if (g.kind === "bits") run.earnedBits += g.val;
        else run.earnedCores += g.val;
      }
      run.gems = [];
    }

    const gainedBits = Math.max(0, Math.round(Number(run.earnedBits) || 0));
    const gainedCores = Math.max(0, Math.round(Number(run.earnedCores) || 0));
    const gainedQuanta = Math.max(0, Math.round(Number(run.earnedQuanta) || 0));
    const gainedAstra = Math.max(0, Math.round(Number(run.earnedAstra) || 0));

    const st = RB.state;
    st.bits += gainedBits;
    st.cycleBits += gainedBits;
    st.lifetimeBits += gainedBits;
    if (gainedBits > st.bestRunBits) st.bestRunBits = gainedBits;
    st.cores += gainedCores;
    st.quanta += gainedQuanta;
    st.cycleQuanta += gainedQuanta;
    st.astra += gainedAstra;
    st.runs += 1;
    st.totalKills += run.kills;
    st.bossKills += run.bossKillsThisRun;
    if (run.maxComboThisRun > st.bestCombo) st.bestCombo = run.maxComboThisRun;

    // チャレンジクリア判定
    if (run.activeChallenge && !st.completedChallenges[run.activeChallenge.id]) {
      if (run.activeChallenge.check(run)) {
        st.completedChallenges[run.activeChallenge.id] = Date.now();
        run.challengeClearedNow = true;
        RB.Audio.clear();
      }
    }

    RB.saveState();
    RB.Audio.runEnd();
    RB.Audio.setMode(false, false);
    RB.checkAchievements();
    RB.updateTopBar();

    document.getElementById("sum-kills").textContent = RB.fmt(run.kills);
    document.getElementById("sum-bits").textContent = "+" + RB.fmt(gainedBits);

    const cBox = document.getElementById("sum-cores-box");
    if (st.cores > 0 || gainedCores > 0 || run.stats.coresUnlocked) {
      cBox.style.display = "block";
      document.getElementById("sum-cores").textContent = "+" + RB.fmt(gainedCores);
    } else {
      cBox.style.display = "none";
    }

    const qBox = document.getElementById("sum-quanta-box");
    if (gainedQuanta > 0) {
      qBox.style.display = "block";
      document.getElementById("sum-quanta").textContent = "+" + RB.fmt(gainedQuanta);
    } else {
      qBox.style.display = "none";
    }

    const aBox = document.getElementById("sum-astra-box");
    if (gainedAstra > 0) {
      aBox.style.display = "block";
      document.getElementById("sum-astra").textContent = "+" + RB.fmt(gainedAstra);
    } else {
      aBox.style.display = "none";
    }

    const secBanner = document.getElementById("sum-unlock-banner");
    const nextSecBtn = document.getElementById("btn-next-sector");
    if (run.challengeClearedNow) {
      secBanner.style.display = "inline-block";
      secBanner.textContent = RB.t("chalClearedBanner");
      if (nextSecBtn) nextSecBtn.style.display = "none";
    } else if (run.unlockedNewSector) {
      secBanner.style.display = "inline-block";
      secBanner.textContent = RB.t("sectorUnlocked", { name: `${run.unlockedNewSector.code} · ${RB.pickLang(run.unlockedNewSector.name)}` });
      if (nextSecBtn) {
        nextSecBtn.style.display = "inline-flex";
        nextSecBtn.innerHTML = `${RB.icon("play")} ${RB.t("nextSectorBtn", { code: run.unlockedNewSector.code })}`;
      }
    } else {
      secBanner.style.display = "none";
      if (nextSecBtn) nextSecBtn.style.display = "none";
    }

    const bossBar = document.getElementById("boss-hud-bar");
    if (bossBar) bossBar.classList.remove("show");

    document.getElementById("run-summary").classList.add("show");

    // 時間切れ自然終了＆自動再出撃ONなら3秒後に放置のまま自動再出撃（チャレンジ初クリア／新セクター初解放時は通知を見逃さないよう停止）
    if (!isManual && RB.state.autoRedeploy && !run.challengeClearedNow && !run.unlockedNewSector) {
      scheduleAutoRedeploy(3000);
    }
  }

  function drawRoundRect(x, y, w, h, r) {
    const rad = Math.max(0, Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2));
    c2d.beginPath();
    if (typeof c2d.roundRect === "function") {
      c2d.roundRect(x, y, w, h, rad);
    } else {
      c2d.moveTo(x + rad, y);
      c2d.arcTo(x + w, y, x + w, y + h, rad);
      c2d.arcTo(x + w, y + h, x, y + h, rad);
      c2d.arcTo(x, y + h, x, y, rad);
      c2d.arcTo(x, y, x + w, y, rad);
      c2d.closePath();
    }
  }

  function drawPoly(x, y, r, sides, rot) {
    const safeR = Math.max(0.5, Number.isFinite(r) ? r : 1);
    c2d.beginPath();
    if (sides === 0) {
      c2d.arc(x, y, safeR, 0, Math.PI * 2);
    } else {
      for (let i = 0; i < sides; i++) {
        const a = rot + (Math.PI * 2 * i) / sides;
        const px = x + Math.cos(a) * safeR;
        const py = y + Math.sin(a) * safeR;
        if (i === 0) c2d.moveTo(px, py);
        else c2d.lineTo(px, py);
      }
      c2d.closePath();
    }
  }

  function drawRobot(r) {
    c2d.save();
    c2d.translate(r.x, r.y);

    if (r.role === "sniper" && r.target && r.target.hp > 0 && r.charge > 0.15) {
      c2d.strokeStyle = `rgba(163, 255, 71, ${Math.min(0.85, r.charge * 0.7)})`;
      c2d.lineWidth = 1.2;
      c2d.setLineDash([4, 4]);
      c2d.beginPath(); c2d.moveTo(0, 0); c2d.lineTo(r.target.x - r.x, r.target.y - r.y); c2d.stroke();
      c2d.setLineDash([]);
    }

    if (r.role === "sweeper") {
      c2d.strokeStyle = "rgba(112, 200, 255, 0.2)";
      c2d.lineWidth = 1.2;
      c2d.beginPath(); c2d.arc(0, 0, 26 + Math.sin(r.bob) * 3, 0, Math.PI * 2); c2d.stroke();
    }

    if (r.buffed) {
      // 上品な極細シアン回転アーク（黄色ベタ輪とイナズマを廃止）
      const ar = r.role === "dreadnought" ? 31 : r.role === "titan" ? 27 : 16;
      c2d.strokeStyle = "rgba(125, 249, 255, 0.85)";
      c2d.lineWidth = 1.6;
      c2d.beginPath();
      c2d.arc(0, 0, ar, run.clock * 5, run.clock * 5 + Math.PI * 0.7);
      c2d.stroke();
      c2d.beginPath();
      c2d.arc(0, 0, ar, run.clock * 5 + Math.PI, run.clock * 5 + Math.PI * 1.7);
      c2d.stroke();
    }

    c2d.rotate(r.angle);
    c2d.translate(-r.recoil * 4, 0);

    const flame = (r.rushing ? 12 : 5) + Math.sin(r.bob * 2.5) * 2.5;
    const backX = r.role === "dreadnought" ? -22 : r.role === "titan" ? -20 : r.role === "carrier" ? -16 : -10;
    c2d.fillStyle = r.rushing ? "#aefaff" : r.role === "berserker" ? "#ff7a2e" : "#00e8ff";
    c2d.beginPath();
    c2d.moveTo(backX, -3.5); c2d.lineTo(backX - flame, 0); c2d.lineTo(backX, 3.5);
    c2d.closePath(); c2d.fill();

    if (r.role === "striker") {
      c2d.fillStyle = "#17324d"; c2d.strokeStyle = "#00e8ff"; c2d.lineWidth = 2;
      drawRoundRect(-10, -9, 20, 18, 5); c2d.fill(); c2d.stroke();
      c2d.fillStyle = "#9befff"; c2d.fillRect(8, -6, 6, 3); c2d.fillRect(8, 3, 6, 3);
      c2d.fillStyle = "#00e8ff"; c2d.fillRect(2, -5, 4, 10);
    } else if (r.role === "sniper") {
      c2d.fillStyle = "#1d3317"; c2d.strokeStyle = "#a3ff47"; c2d.lineWidth = 2;
      c2d.beginPath(); c2d.moveTo(11, 0); c2d.lineTo(-10, -9); c2d.lineTo(-7, 0); c2d.lineTo(-10, 9); c2d.closePath(); c2d.fill(); c2d.stroke();
      c2d.fillStyle = "#d3ff9e"; c2d.fillRect(6, -1.8, 13, 3.6);
      c2d.fillStyle = "#a3ff47"; c2d.beginPath(); c2d.arc(1, 0, 3, 0, Math.PI * 2); c2d.fill();
    } else if (r.role === "berserker") {
      c2d.fillStyle = "#3b1c0e"; c2d.strokeStyle = "#ff7a2e"; c2d.lineWidth = 2.2;
      drawRoundRect(-10, -10, 19, 20, 4); c2d.fill(); c2d.stroke();
      c2d.strokeStyle = "#ffd166"; c2d.lineWidth = 3;
      c2d.beginPath(); c2d.moveTo(8, -11); c2d.lineTo(17, 0); c2d.lineTo(8, 11); c2d.stroke();
      c2d.fillStyle = "#ff7a2e"; c2d.fillRect(1, -5, 4, 10);
    } else if (r.role === "missile") {
      c2d.fillStyle = "#36280d"; c2d.strokeStyle = "#ffbe3b"; c2d.lineWidth = 2.2;
      drawPoly(0, 0, 13, 6, 0); c2d.fill(); c2d.stroke();
      c2d.fillStyle = "#ff5e3a"; c2d.fillRect(-5, -13, 9, 5); c2d.fillRect(-5, 8, 9, 5);
      c2d.fillStyle = "#ffbe3b"; c2d.fillRect(3, -4, 4, 8);
    } else if (r.role === "sweeper") {
      c2d.fillStyle = "#142a44"; c2d.strokeStyle = "#70c8ff"; c2d.lineWidth = 2;
      c2d.beginPath(); c2d.arc(0, 0, 10, 0, Math.PI * 2); c2d.fill(); c2d.stroke();
      c2d.fillStyle = "#ffffff";
      c2d.beginPath(); c2d.arc(4, -3.5, 2, 0, Math.PI * 2); c2d.arc(4, 3.5, 2, 0, Math.PI * 2); c2d.fill();
    } else if (r.role === "carrier") {
      c2d.fillStyle = "#0e2b3d"; c2d.strokeStyle = "#5ceeff"; c2d.lineWidth = 2.4;
      drawRoundRect(-16, -13, 30, 26, 6); c2d.fill(); c2d.stroke();
      c2d.fillStyle = "#b8f8ff"; c2d.fillRect(10, -7, 10, 4); c2d.fillRect(10, 3, 10, 4);
      c2d.fillStyle = "#00f0ff"; c2d.beginPath(); c2d.arc(0, 0, 5.5, 0, Math.PI * 2); c2d.fill();
    } else if (r.role === "gravity") {
      c2d.fillStyle = "#1d0c2e"; c2d.strokeStyle = "#d470ff"; c2d.lineWidth = 2.4;
      c2d.beginPath(); c2d.arc(0, 0, 13, 0, Math.PI * 2); c2d.fill(); c2d.stroke();
      c2d.fillStyle = "#000000"; c2d.beginPath(); c2d.arc(0, 0, 6.5, 0, Math.PI * 2); c2d.fill();
      c2d.strokeStyle = "#f2b8ff"; c2d.lineWidth = 1.6;
      c2d.beginPath(); c2d.arc(0, 0, 8.5, 0, Math.PI * 1.4); c2d.stroke();
    } else if (r.role === "nova") {
      // 雷撃サンダー機：双発テスラ放電プロングを備えた電撃メカ！
      c2d.fillStyle = "#0e2238"; c2d.strokeStyle = "#ffe45e"; c2d.lineWidth = 2.3;
      c2d.beginPath();
      c2d.moveTo(12, -7); c2d.lineTo(-10, -11); c2d.lineTo(-13, 0); c2d.lineTo(-10, 11); c2d.lineTo(12, 7);
      c2d.closePath(); c2d.fill(); c2d.stroke();
      c2d.strokeStyle = "#7df9ff"; c2d.lineWidth = 2.2;
      c2d.beginPath(); c2d.moveTo(10, -7); c2d.lineTo(19, -5); c2d.moveTo(10, 7); c2d.lineTo(19, 5); c2d.stroke();
      c2d.fillStyle = "#ffffff"; c2d.beginPath(); c2d.arc(0, 0, 4.5, 0, Math.PI * 2); c2d.fill();
    } else if (r.role === "titan") {
      c2d.fillStyle = "#162436"; c2d.strokeStyle = "#7df9ff"; c2d.lineWidth = 2.8;
      drawPoly(0, 0, 22, 8, Math.PI / 8); c2d.fill(); c2d.stroke();
      c2d.fillStyle = "#ff5e3a"; c2d.fillRect(-10, -21, 16, 6); c2d.fillRect(-10, 15, 16, 6);
      c2d.fillStyle = "#00e8ff"; c2d.fillRect(14, -5, 14, 10);
      c2d.fillStyle = "#ffffff"; c2d.beginPath(); c2d.arc(0, 0, 7.5, 0, Math.PI * 2); c2d.fill();
    } else if (r.role === "dreadnought") {
      // 超巨大星域合体母艦 SOLAR DREADNOUGHT
      c2d.fillStyle = "#261b08"; c2d.strokeStyle = "#ffe08a"; c2d.lineWidth = 3.2;
      c2d.beginPath();
      c2d.moveTo(28, 0); c2d.lineTo(10, -24); c2d.lineTo(-22, -18); c2d.lineTo(-16, 0); c2d.lineTo(-22, 18); c2d.lineTo(10, 24);
      c2d.closePath(); c2d.fill(); c2d.stroke();
      c2d.strokeStyle = "#ffffff"; c2d.lineWidth = 1.6;
      c2d.beginPath(); c2d.moveTo(-10, -14); c2d.lineTo(18, -6); c2d.moveTo(-10, 14); c2d.lineTo(18, 6); c2d.stroke();
      c2d.fillStyle = "#fff5cc"; c2d.beginPath(); c2d.arc(2, 0, 8.5, 0, Math.PI * 2); c2d.fill();
    }

    c2d.restore();
  }

  function renderRun() {
    if ((!run.active && !run.ended) || !run.stats || !c2d) return;
    if (!syncCanvasIfNeeded()) return;
    const s = run.stats;
    c2d.save();
    c2d.setTransform(canvasDpr, 0, 0, canvasDpr, 0, 0);

    c2d.fillStyle = s.sector.bg;
    c2d.fillRect(0, 0, run.viewW, run.viewH);
    c2d.scale(1 / run.worldScale, 1 / run.worldScale);

    if (run.shake > 0.2) {
      c2d.translate((Math.random() - 0.5) * run.shake, (Math.random() - 0.5) * run.shake);
    }

    // 流れる背景デジタル粒子
    c2d.fillStyle = s.sector.color;
    for (const st of run.stars) {
      c2d.globalAlpha = st.a;
      c2d.fillRect(st.x, st.y, st.sz, st.sz * 2.2);
    }
    c2d.globalAlpha = 1;

    // 背景グリッド
    c2d.strokeStyle = run.feverLeft > 0 ? "rgba(255, 190, 59, 0.22)" : s.sector.grid;
    c2d.lineWidth = 1;
    const gStep = run.worldScale > 1.3 ? 64 : 44;
    for (let x = 0; x < run.w; x += gStep) {
      c2d.beginPath(); c2d.moveTo(x, 0); c2d.lineTo(x, run.h); c2d.stroke();
    }
    for (let y = 0; y < run.h; y += gStep) {
      c2d.beginPath(); c2d.moveTo(0, y); c2d.lineTo(run.w, y); c2d.stroke();
    }

    // ブラックホール重力レンズ（ベタ塗り紫円を廃止→漆黒イベントホライズン＋繊細な白/シアン降着円盤＆光ストリーク）
    for (const w of run.wells) {
      const a = Math.min(1, w.life * 1.4);
      c2d.save();
      c2d.translate(w.x, w.y);

      // 吸い込まれる極細の光ストリーク（重力引っ張りの視覚化）
      c2d.strokeStyle = "rgba(180, 238, 255, 0.42)";
      c2d.lineWidth = 1.2;
      c2d.globalAlpha = a;
      for (let k = 0; k < 8; k++) {
        const ang = run.clock * 1.8 + (Math.PI * 2 * k) / 8;
        const phase = (run.clock * 1.5 + k * 0.37) % 1;
        const rOut = w.r * (1 - phase * 0.78);
        const rIn = Math.max(18, rOut - 26);
        c2d.beginPath();
        c2d.moveTo(Math.cos(ang) * rOut, Math.sin(ang) * rOut);
        c2d.lineTo(Math.cos(ang + 0.16) * rIn, Math.sin(ang + 0.16) * rIn);
        c2d.stroke();
      }

      // 回転する細い降着円盤アーク
      c2d.rotate(run.clock * 3.8);
      for (let k = 0; k < 3; k++) {
        const rr = 24 + k * 14;
        c2d.strokeStyle = k === 0 ? "#ffffff" : k === 1 ? "#7df9ff" : "rgba(120, 185, 255, 0.55)";
        c2d.lineWidth = k === 0 ? 1.8 : 1.2;
        c2d.beginPath(); c2d.arc(0, 0, rr, k * 2.1, k * 2.1 + 1.8); c2d.stroke();
        c2d.beginPath(); c2d.arc(0, 0, rr, k * 2.1 + Math.PI, k * 2.1 + Math.PI + 1.5); c2d.stroke();
      }

      // 漆黒の事象の地平面＋極細の白フォトンリング
      c2d.fillStyle = "#020308";
      c2d.beginPath(); c2d.arc(0, 0, 16, 0, Math.PI * 2); c2d.fill();
      c2d.strokeStyle = "rgba(235, 250, 255, 0.92)";
      c2d.lineWidth = 1.6;
      c2d.beginPath(); c2d.arc(0, 0, 17, 0, Math.PI * 2); c2d.stroke();

      // 崩壊ビッグバン直前（残り0.45秒）の収束予兆リング：爆発前に「今潰れて弾ける！」と一目でわかる！
      if (w.collapseLv > 0 && w.life < 0.45) {
        const cr = Math.max(0, w.life / 0.45);
        c2d.strokeStyle = `rgba(224, 175, 255, ${0.95 - cr * 0.45})`;
        c2d.lineWidth = 2.4;
        c2d.beginPath(); c2d.arc(0, 0, 18 + w.r * 0.95 * cr, 0, Math.PI * 2); c2d.stroke();
        c2d.fillStyle = `rgba(216, 168, 255, ${(1 - cr) * 0.22})`;
        c2d.beginPath(); c2d.arc(0, 0, 18 + w.r * 0.95 * cr, 0, Math.PI * 2); c2d.fill();
      }
      c2d.restore();
    }

    // 鋭いジグザグ稲妻（二重発光＋枝分かれ＋着弾閃光スター・しっかり目で追える雷撃演出！）
    function drawThunderBolt(x1, y1, x2, y2, color, width, seed, alpha, drawHitStar = true) {
      const dx = x2 - x1, dy = y2 - y1;
      const len = Math.hypot(dx, dy) || 1;
      const nx = -dy / len, ny = dx / len;
      const segs = 6;
      const pts = [{ x: x1, y: y1 }];
      const amp = Math.min(22, Math.max(9, len * 0.14));
      const snapTick = Math.floor(run.clock * 20);
      for (let s = 1; s < segs; s++) {
        const t = s / segs;
        const j = Math.sin(seed * 13.7 + s * 5.3 + snapTick * 1.9) * amp;
        pts.push({ x: x1 + dx * t + nx * j, y: y1 + dy * t + ny * j });
      }
      pts.push({ x: x2, y: y2 });

      c2d.save();
      c2d.lineCap = "round";
      c2d.lineJoin = "round";

      // 1層目：広い電撃オーラ発光
      c2d.globalAlpha = Math.max(0, alpha * 0.36);
      c2d.strokeStyle = color;
      c2d.lineWidth = width * 4.4;
      c2d.beginPath();
      c2d.moveTo(pts[0].x, pts[0].y);
      for (let s = 1; s < pts.length; s++) c2d.lineTo(pts[s].x, pts[s].y);
      c2d.stroke();

      // 2層目：クッキリ稲妻ボディ＋枝分かれ2本
      c2d.globalAlpha = Math.max(0, alpha * 0.92);
      c2d.strokeStyle = color;
      c2d.lineWidth = width * 2.1;
      c2d.beginPath();
      c2d.moveTo(pts[0].x, pts[0].y);
      for (let s = 1; s < pts.length; s++) c2d.lineTo(pts[s].x, pts[s].y);
      c2d.stroke();

      for (const idx of [2, 4]) {
        const mid = pts[idx];
        if (!mid) continue;
        const forkA = Math.atan2(dy, dx) + ((idx === 2 ? 1 : -1) * (Math.sin(seed * 7.1 + idx) > 0 ? 0.65 : -0.65));
        const fLen = Math.min(30, len * 0.30);
        c2d.lineWidth = width * 1.15;
        c2d.beginPath();
        c2d.moveTo(mid.x, mid.y);
        c2d.lineTo(mid.x + Math.cos(forkA) * fLen * 0.55, mid.y + Math.sin(forkA) * fLen * 0.55);
        c2d.lineTo(mid.x + Math.cos(forkA + 0.3) * fLen, mid.y + Math.sin(forkA + 0.3) * fLen);
        c2d.stroke();
      }

      // 3層目：中心の鋭い純白コア
      c2d.globalAlpha = Math.max(0, alpha);
      c2d.strokeStyle = "#ffffff";
      c2d.lineWidth = Math.max(1.2, width * 1.0);
      c2d.beginPath();
      c2d.moveTo(pts[0].x, pts[0].y);
      for (let s = 1; s < pts.length; s++) c2d.lineTo(pts[s].x, pts[s].y);
      c2d.stroke();

      // 着弾点の鋭い電撃クロス閃光
      if (drawHitStar) {
        const sr = (7 + width * 2.2) * alpha;
        c2d.strokeStyle = "#ffffff";
        c2d.lineWidth = 1.6;
        c2d.beginPath();
        c2d.moveTo(x2 - sr, y2); c2d.lineTo(x2 + sr, y2);
        c2d.moveTo(x2, y2 - sr); c2d.lineTo(x2, y2 + sr);
        c2d.stroke();
      }
      c2d.restore();
    }

    // 爆弾コア＆雷撃連鎖の可視化（爆弾は放射スパーク、雷撃は敵から敵へ走る太く鮮やかな稲妻！）
    for (const db of run.delayedBlasts) {
      const maxT = db.maxTimer || 0.16;
      const prog = Math.max(0.12, Math.min(1, 1 - db.timer / maxT));
      if (db.kind === "thunder") {
        const tgts = db.targets || [];
        for (let ti = 0; ti < tgts.length; ti++) {
          const n = tgts[ti];
          if (!n || n.hp <= 0) continue;
          const tx = db.x + (n.x - db.x) * prog;
          const ty = db.y + (n.y - db.y) * prog;
          drawThunderBolt(db.x, db.y, tx, ty, "#ffe45e", 2.8, (db.seed || 1) + ti * 3.1, 1.0, prog > 0.75);
        }
        continue;
      }
      // 爆弾コアの爆破予兆：オレンジ円は出さず、鋭い放射スパーク線だけ一瞬弾ける！
      if (db.kind === "bomb") {
        const curR = db.rad * prog;
        c2d.save();
        c2d.strokeStyle = "#fff3d1";
        c2d.globalAlpha = Math.max(0.25, 1 - prog * 0.4);
        c2d.lineWidth = 1.6;
        for (let sp = 0; sp < 8; sp++) {
          const sa = (Math.PI * 2 * sp) / 8 + prog * 0.35;
          c2d.beginPath();
          c2d.moveTo(db.x + Math.cos(sa) * curR * 0.45, db.y + Math.sin(sa) * curR * 0.45);
          c2d.lineTo(db.x + Math.cos(sa) * curR * 0.96, db.y + Math.sin(sa) * curR * 0.96);
          c2d.stroke();
        }
        c2d.restore();
      }
    }

    // 集結余韻リング（黄色い蜘蛛の巣リンク線を廃止→上品な極細シアン照準のみ）
    if (run.rally && run.active && !(run.mouse.inside && run.mouse.down)) {
      const p = run.rally;
      c2d.strokeStyle = "rgba(110, 240, 255, 0.28)";
      c2d.lineWidth = 1.2;
      c2d.beginPath(); c2d.arc(p.x, p.y, 26 + Math.sin(run.clock * 10) * 3, 0, Math.PI * 2); c2d.stroke();
    }

    // シャープな幾何学衝撃波リング（六角形＆極細円・高速フェードで視界クリア！）
    for (const r of run.rings) {
      const safeR = Math.max(0.5, Number.isFinite(r.r) ? r.r : 1);
      c2d.strokeStyle = r.color;
      c2d.globalAlpha = Math.max(0, r.life * 0.72);
      c2d.lineWidth = (r.lw || 1.6) * Math.max(0.4, r.life);
      if (r.sides && r.sides > 0) {
        drawPoly(r.x, r.y, safeR, r.sides, run.clock * 0.5);
      } else {
        c2d.beginPath(); c2d.arc(r.x, r.y, safeR, 0, Math.PI * 2);
      }
      c2d.stroke();
    }
    c2d.globalAlpha = 1;

    // 資源の粒（高速吸引時に繊細な光リボン軌跡＋輝くダイヤチップ！）
    c2d.lineCap = "round";
    for (const g of run.gems) {
      const spd = Math.hypot(g.vx, g.vy);
      if (spd > 110 && g.px !== undefined) {
        c2d.strokeStyle = g.color;
        c2d.globalAlpha = 0.42;
        c2d.lineWidth = g.r * 0.7;
        c2d.beginPath();
        c2d.moveTo(g.x - g.vx * 0.04, g.y - g.vy * 0.04);
        c2d.lineTo(g.x, g.y);
        c2d.stroke();
        c2d.globalAlpha = 1;
      }
      c2d.fillStyle = g.color;
      drawPoly(g.x, g.y, g.r * (g.kind === "cores" ? 1.15 : 0.95), 4, Math.PI / 4);
      c2d.fill();
      c2d.fillStyle = "#ffffff";
      c2d.globalAlpha = 0.75;
      c2d.fillRect(g.x - 1, g.y - 1, 2, 2);
      c2d.globalAlpha = 1;
    }

    // 軌道精密ターゲット着弾（縦に画面を塞ぐ太棒を廃止→収束する六角ロックオン照準＋十字閃光！）
    for (const ob of run.orbitals) {
      const ratio = Math.max(0, Math.min(1, ob.life / (ob.maxLife || 0.42)));
      c2d.save();
      c2d.translate(ob.x, ob.y);
      c2d.rotate((1 - ratio) * 1.4);
      c2d.strokeStyle = `rgba(140, 248, 255, ${0.88 * ratio})`;
      c2d.lineWidth = 1.8;
      drawPoly(0, 0, ob.r * (0.28 + 0.72 * ratio), 6, 0);
      c2d.stroke();
      const cs = 16 * ratio;
      c2d.strokeStyle = `rgba(255, 255, 255, ${0.92 * ratio})`;
      c2d.lineWidth = 1.6;
      c2d.beginPath();
      c2d.moveTo(-cs, 0); c2d.lineTo(cs, 0);
      c2d.moveTo(0, -cs); c2d.lineTo(0, cs);
      c2d.stroke();
      c2d.restore();
    }

    // 極細トレーサー・ジグザグ電撃アーク・瞬歩斬撃（太いレーザー棒なし！）
    for (const b of run.beams) {
      const al = Math.max(0, b.life);
      c2d.globalAlpha = al;
      c2d.strokeStyle = b.color;
      c2d.lineWidth = Math.max(0.9, b.width * al);
      if (b.kind === "thunder") {
        drawThunderBolt(b.x1, b.y1, b.x2, b.y2, b.color, b.width, b.seed || b.x1, al);
        continue;
      }
      if (b.kind === "arc") {
        // 3分割の鋭いジグザグ稲妻アーク
        const dx = b.x2 - b.x1, dy = b.y2 - b.y1;
        const len = Math.hypot(dx, dy) || 1;
        const nx = -dy / len, ny = dx / len;
        const j1 = (Math.sin(b.x1 + run.clock * 40) * 9);
        const j2 = (Math.cos(b.y2 + run.clock * 40) * 9);
        c2d.beginPath();
        c2d.moveTo(b.x1, b.y1);
        c2d.lineTo(b.x1 + dx * 0.35 + nx * j1, b.y1 + dy * 0.35 + ny * j1);
        c2d.lineTo(b.x1 + dx * 0.68 - nx * j2, b.y1 + dy * 0.68 - ny * j2);
        c2d.lineTo(b.x2, b.y2);
        c2d.stroke();
      } else if (b.kind === "rail") {
        // スナイパー超極細白芯トレーサー
        c2d.beginPath(); c2d.moveTo(b.x1, b.y1); c2d.lineTo(b.x2, b.y2); c2d.stroke();
        c2d.strokeStyle = "#ffffff";
        c2d.lineWidth = 0.8;
        c2d.beginPath(); c2d.moveTo(b.x1, b.y1); c2d.lineTo(b.x2, b.y2); c2d.stroke();
      } else {
        c2d.beginPath(); c2d.moveTo(b.x1, b.y1); c2d.lineTo(b.x2, b.y2); c2d.stroke();
        if (b.kind === "cmd") {
          c2d.fillStyle = "#ffffff";
          c2d.fillRect(b.x2 - 2, b.y2 - 2, 4, 4);
        }
      }
    }
    c2d.globalAlpha = 1;

    // 敵ノード（ベタ塗り廃止→暗いメタル装甲＋鮮やかなネオン二重エッジ＋内部エネルギー核）
    for (const n of run.nodes) {
      const rad = Math.max(2, n.r * Math.max(0.1, n.scale));
      let col = n.flash > 0.2 ? "#ffffff" : n.color;
      if (n.type === "fever") col = `hsl(${(run.clock * 220 + n.x) % 360}, 95%, 66%)`;
      if (n.type === "bomb" && Math.sin(run.clock * 16 + n.x) > 0.25) col = "#ffb84d";

      // 装甲本体（ダークベース＋ネオン縁取り）
      c2d.fillStyle = n.flash > 0.2 ? "rgba(255,255,255,0.85)" : "#0b1120";
      drawPoly(n.x, n.y, rad, n.sides, n.rot);
      c2d.fill();
      c2d.strokeStyle = col;
      c2d.lineWidth = n.type === "boss" ? 3.4 : 2.1;
      c2d.stroke();

      // 内部エネルギー核（HP量に応じて小さく・暗くなるので削ってる感が明確！）
      const hpRatio = Math.max(0.15, n.hp / n.maxHp);
      c2d.fillStyle = col;
      c2d.globalAlpha = n.flash > 0.2 ? 0.95 : 0.72;
      drawPoly(n.x, n.y, rad * (0.34 + 0.28 * hpRatio), n.sides, -n.rot);
      c2d.fill();
      c2d.globalAlpha = 1;

      // 爆弾コア＆ヒール敵の内部アイコン（爆弾コアは機雷スパイク＋警告枠で一目で「爆弾！」とわかるデザイン）
      if (n.type === "bomb") {
        c2d.strokeStyle = "#ffb84d"; c2d.lineWidth = 2.0;
        for (let sp = 0; sp < 8; sp++) {
          const sa = n.rot + (Math.PI * 2 * sp) / 8;
          c2d.beginPath();
          c2d.moveTo(n.x + Math.cos(sa) * (rad - 1), n.y + Math.sin(sa) * (rad - 1));
          c2d.lineTo(n.x + Math.cos(sa) * (rad + 6), n.y + Math.sin(sa) * (rad + 6));
          c2d.stroke();
        }
        c2d.strokeStyle = "#fff"; c2d.lineWidth = 1.9;
        c2d.beginPath(); c2d.moveTo(n.x - 5, n.y); c2d.lineTo(n.x + 5, n.y); c2d.moveTo(n.x, n.y - 5); c2d.lineTo(n.x, n.y + 5); c2d.stroke();
      } else if (n.type === "healer") {
        c2d.strokeStyle = "#e6fff3"; c2d.lineWidth = 2.4;
        c2d.beginPath(); c2d.moveTo(n.x - 6, n.y); c2d.lineTo(n.x + 6, n.y); c2d.moveTo(n.x, n.y - 6); c2d.lineTo(n.x, n.y + 6); c2d.stroke();
      } else if (n.type === "monolith") {
        // 多層装甲モノリス：残り装甲層数ぶんの八角フレームを描画！
        for (let al = 1; al <= (n.armorLayers || 0); al++) {
          c2d.strokeStyle = al === 3 ? "#9efaff" : al === 2 ? "#38e8ff" : "#00a8cc";
          c2d.lineWidth = 1.8;
          drawPoly(n.x, n.y, rad + al * 4.5, 8, n.rot * (al % 2 === 0 ? -0.7 : 0.7));
          c2d.stroke();
        }
      }

      // 帯電マーク（雷撃チャージが付いた敵の周囲でパチパチ弾ける黄色＆シアンの小稲妻スパーク！）
      if (n.novaChain > 0) {
        c2d.save();
        c2d.strokeStyle = "#ffe45e";
        c2d.lineWidth = 1.6;
        for (let z = 0; z < 3; z++) {
          const za = run.clock * 7 + (Math.PI * 2 * z) / 3 + n.x * 0.1;
          const r1 = rad + 3;
          const r2 = rad + 9;
          const midA = za + 0.25;
          c2d.beginPath();
          c2d.moveTo(n.x + Math.cos(za) * r1, n.y + Math.sin(za) * r1);
          c2d.lineTo(n.x + Math.cos(midA) * (r1 + 3.5), n.y + Math.sin(midA) * (r1 + 3.5));
          c2d.lineTo(n.x + Math.cos(za - 0.12) * r2, n.y + Math.sin(za - 0.12) * r2);
          c2d.stroke();
        }
        c2d.restore();
      }

      // シールドバリアリング
      if (n.shield > 0 && n.maxShield > 0) {
        c2d.strokeStyle = "#5ceeff";
        c2d.lineWidth = 2.6;
        c2d.beginPath();
        c2d.arc(n.x, n.y, Math.max(2, rad + 6), n.rot, n.rot + Math.PI * 2 * Math.max(0, Math.min(1, n.shield / n.maxShield)));
        c2d.stroke();
      }

      // BOSS専用の存在感マーカー＆登場ロックオン演出
      if (n.type === "boss") {
        c2d.save();
        if (n.spawnProtect > 0) {
          const pr = n.spawnProtect / 1.05;
          c2d.strokeStyle = "#ff4db8";
          c2d.lineWidth = 2.4;
          drawPoly(n.x, n.y, rad + 18 + pr * 70, 6, run.clock * 4);
          c2d.stroke();
          c2d.fillStyle = "#ff85c8";
          c2d.font = "900 12px monospace";
          c2d.textAlign = "center";
          c2d.fillText("BOSS ARRIVING", n.x, n.y - rad - 16);
        } else {
          c2d.strokeStyle = "rgba(255, 77, 184, 0.42)";
          c2d.lineWidth = 1.6;
          drawPoly(n.x, n.y, rad + 11, n.sides, -n.rot * 0.6);
          c2d.stroke();
          c2d.fillStyle = "#ff85c8";
          c2d.font = "900 11px monospace";
          c2d.textAlign = "center";
          c2d.fillText(n.isMegaBoss ? "OMEGA TITAN" : "BOSS", n.x, n.y - rad - 10);
        }
        c2d.restore();
      }

      // HPバー
      if (n.hp < n.maxHp || n.type === "boss") {
        const bw = n.r * 2.1;
        c2d.fillStyle = "rgba(0,0,0,0.8)";
        c2d.fillRect(n.x - bw / 2, n.y + n.r + 7, bw, n.type === "boss" ? 6 : 3.5);
        c2d.fillStyle = col;
        c2d.fillRect(n.x - bw / 2, n.y + n.r + 7, bw * Math.max(0, n.hp / n.maxHp), n.type === "boss" ? 6 : 3.5);
      }
    }

    // 弾・ミサイル・三日月プラズマカッター・回転エネルギーチャクラム（キレ抜群の実弾＆斬撃！）
    c2d.lineCap = "round";
    for (const p of run.projectiles) {
      if (p.kind === "bolt") {
        const sp = Math.hypot(p.vx, p.vy) || 1;
        const tx = p.x - (p.vx / sp) * 15, ty = p.y - (p.vy / sp) * 15;
        c2d.strokeStyle = p.color;
        c2d.lineWidth = 2.0;
        c2d.beginPath(); c2d.moveTo(tx, ty); c2d.lineTo(p.x, p.y); c2d.stroke();
        c2d.fillStyle = "#ffffff";
        c2d.beginPath(); c2d.arc(p.x, p.y, 1.5, 0, Math.PI * 2); c2d.fill();
      } else if (p.kind === "cutter") {
        const ang = Math.atan2(p.vy, p.vx);
        c2d.save();
        c2d.translate(p.x, p.y);
        c2d.rotate(ang);
        c2d.strokeStyle = p.color;
        c2d.lineWidth = 2.6;
        c2d.beginPath();
        c2d.arc(-4, 0, p.r, -0.78, 0.78);
        c2d.stroke();
        c2d.strokeStyle = "#ffffff";
        c2d.lineWidth = 1.1;
        c2d.beginPath();
        c2d.arc(-3, 0, p.r * 0.9, -0.58, 0.58);
        c2d.stroke();
        c2d.restore();
      } else if (p.kind === "disc") {
        c2d.save();
        c2d.translate(p.x, p.y);
        c2d.rotate(p.rot || 0);
        c2d.strokeStyle = p.color;
        c2d.lineWidth = 2.2;
        drawPoly(0, 0, p.r, 4, 0);
        c2d.stroke();
        c2d.strokeStyle = "#ffffff";
        c2d.lineWidth = 1.2;
        drawPoly(0, 0, p.r * 0.55, 4, Math.PI / 4);
        c2d.stroke();
        c2d.restore();
      } else {
        // ミサイル：彗星のような軌跡＋鋭い菱形ヘッド
        const sp = Math.hypot(p.vx, p.vy) || 1;
        c2d.strokeStyle = p.color;
        c2d.globalAlpha = 0.5;
        c2d.lineWidth = 1.8;
        c2d.beginPath();
        c2d.moveTo(p.x - (p.vx / sp) * 14, p.y - (p.vy / sp) * 14);
        c2d.lineTo(p.x, p.y);
        c2d.stroke();
        c2d.globalAlpha = 1;
        c2d.fillStyle = "#ffffff";
        drawPoly(p.x, p.y, p.r * 0.9, 4, Math.atan2(p.vy, p.vx));
        c2d.fill();
      }
    }

    // パーティクル（回転する幾何学シャード破片・指向性ヒットスパーク・回収キラキラ！）
    for (const p of run.particles) {
      const al = Math.max(0, p.life);
      c2d.globalAlpha = al;
      if (p.kind === "shard") {
        c2d.save();
        c2d.translate(p.x, p.y);
        c2d.rotate(p.rot || 0);
        const sz = p.size * (0.45 + 0.55 * al);
        c2d.fillStyle = p.color;
        drawPoly(0, 0, sz, p.sides || 3, 0);
        c2d.fill();
        c2d.strokeStyle = "#ffffff";
        c2d.lineWidth = 0.8;
        c2d.stroke();
        c2d.restore();
      } else if (p.kind === "pop") {
        const sz = p.size * (1.2 - al * 0.6);
        c2d.strokeStyle = "#ffffff";
        c2d.lineWidth = 1.2;
        c2d.beginPath();
        c2d.moveTo(p.x - sz, p.y); c2d.lineTo(p.x + sz, p.y);
        c2d.moveTo(p.x, p.y - sz); c2d.lineTo(p.x, p.y + sz);
        c2d.stroke();
      } else {
        c2d.strokeStyle = p.color;
        c2d.lineWidth = Math.max(1.1, p.size * 0.5);
        c2d.beginPath();
        c2d.moveTo(p.x, p.y);
        c2d.lineTo(p.x - p.vx * 0.042, p.y - p.vy * 0.042);
        c2d.stroke();
      }
    }
    c2d.globalAlpha = 1;

    // 雷撃専用レイヤー：敵の上・ロボの直下に最優先でハッキリ描画（前半55%はフル輝度で維持！）
    for (const tb of run.thunders) {
      const ratio = Math.max(0, tb.life / (tb.maxLife || 0.46));
      const al = ratio > 0.45 ? 1.0 : ratio / 0.45;
      drawThunderBolt(tb.x1, tb.y1, tb.x2, tb.y2, tb.color, tb.width || 2.8, tb.seed, al, true);
    }

    for (const r of run.robots) drawRobot(r);

    // CHALLENGE 05（ロボ出撃禁止ルール）時にバグと誤認されないよう戦場内にも明示表示
    if (s.cMods && s.cMods.noRobots && run.active) {
      c2d.save();
      c2d.fillStyle = "rgba(255, 115, 144, 0.82)";
      c2d.font = `800 ${Math.round(13 * run.worldScale)}px monospace`;
      c2d.textAlign = "center";
      const msg = window.RB.state && window.RB.state.lang === "en"
        ? "SOLO COMMANDER CHALLENGE — 0 ROBOTS DEPLOYED (ATTACK WITH CURSOR)"
        : "チャレンジ制約：ロボ出撃禁止モード（カーソル操作で直接攻撃）";
      c2d.fillText(msg, run.w / 2, run.h - 18 * run.worldScale);
      c2d.restore();
    }

    // 司令官レティクル（noCmd チャレンジ時は非表示）
    if (run.mouse.inside && run.active && !s.cMods.noCmd) {
      const mx = run.mouse.x, my = run.mouse.y;
      const isHold = run.mouse.down;

      // 攻撃範囲（ごく控えめな極細リング）
      c2d.strokeStyle = isHold ? "rgba(125, 249, 255, 0.52)" : "rgba(0, 232, 255, 0.25)";
      c2d.lineWidth = isHold ? 1.6 : 1.1;
      c2d.beginPath(); c2d.arc(mx, my, s.cmdRange, 0, Math.PI * 2); c2d.stroke();

      // 集結ホールド時：回転するタクティカル・4隅ロックオンブラケット
      if (isHold) {
        c2d.save();
        c2d.translate(mx, my);
        c2d.rotate(run.clock * 1.4);
        const br = 24 + Math.sin(run.clock * 12) * 2;
        c2d.strokeStyle = "rgba(180, 250, 255, 0.92)";
        c2d.lineWidth = 2;
        for (let q = 0; q < 4; q++) {
          c2d.rotate(Math.PI / 2);
          c2d.beginPath();
          c2d.moveTo(br - 7, -br); c2d.lineTo(br, -br); c2d.lineTo(br, -br + 7);
          c2d.stroke();
        }
        c2d.restore();

        c2d.fillStyle = "rgba(160, 248, 255, 0.92)";
        c2d.font = "800 11px monospace";
        c2d.textAlign = "center";
        c2d.fillText(window.RB.t("rallyLabel", { n: run.linkedCount || 0 }), mx, my + 42);
      }

      // 精密クロスヘア
      c2d.strokeStyle = "#ffffff";
      c2d.lineWidth = 1.6;
      const sz = isHold ? 9 : 7;
      c2d.beginPath();
      c2d.moveTo(mx - sz, my); c2d.lineTo(mx - 3, my);
      c2d.moveTo(mx + 3, my); c2d.lineTo(mx + sz, my);
      c2d.moveTo(mx, my - sz); c2d.lineTo(mx, my - 3);
      c2d.moveTo(mx, my + 3); c2d.lineTo(mx, my + sz);
      c2d.stroke();
      c2d.fillStyle = isHold ? "#7df9ff" : "#ffffff";
      c2d.beginPath(); c2d.arc(mx, my, 2.2, 0, Math.PI * 2); c2d.fill();
    }

    // ダメージ数字
    c2d.textAlign = "center";
    for (const f of run.floats) {
      c2d.globalAlpha = Math.max(0, f.life);
      c2d.fillStyle = f.color;
      c2d.font = `800 ${f.size}px monospace`;
      c2d.fillText(f.text, f.x, f.y);
    }
    c2d.globalAlpha = 1;

    c2d.restore();
  }

  function updatePlayHud() {
    const RB = window.RB;
    const pct = Math.max(0, Math.min(100, (run.timeLeft / Math.max(0.1, run.maxTime)) * 100));
    document.getElementById("timer-fill").style.width = pct + "%";
    const fTag = run.feverLeft > 0 ? `  ·  FEVER ${run.feverLeft.toFixed(1)}s` : "";
    const wTag = run.wave > 1 ? `WAVE ${run.wave}  ·  ` : "";
    document.getElementById("timer-text").textContent = wTag + run.timeLeft.toFixed(1) + "s" + fTag;
    document.getElementById("hud-enemies").textContent = RB.fmt(run.nodes.length);
    document.getElementById("hud-kills").textContent = RB.fmt(run.kills);
    document.getElementById("hud-earned").textContent = "+" + RB.fmt(Math.round(run.earnedBits));
    document.getElementById("hud-combo").textContent = run.combo >= 3 ? `${run.combo} COMBO` : "";

    // アリーナ上部のBOSS専用HPバー更新
    const bossBar = document.getElementById("boss-hud-bar");
    if (bossBar) {
      const bosses = run.active ? run.nodes.filter(n => n.type === "boss" && n.hp > 0) : [];
      if (bosses.length > 0) {
        const b = bosses[0];
        bossBar.classList.add("show");
        const secCode = run.stats.sector.code;
        const label = b.isMegaBoss ? `${secCode} · OMEGA TITAN` : `${secCode} · BOSS`;
        document.getElementById("bh-name").textContent = bosses.length > 1 ? `${label} (×${bosses.length})` : label;
        const shStr = b.shield > 0 ? `SH ${RB.fmt(b.shield)} · ` : "";
        document.getElementById("bh-hp-txt").textContent = `${shStr}HP ${RB.fmt(Math.ceil(b.hp))} / ${RB.fmt(Math.ceil(b.maxHp))}`;
        document.getElementById("bh-hp-fill").style.width = `${Math.max(0, Math.min(100, (b.hp / b.maxHp) * 100))}%`;
        document.getElementById("bh-sh-fill").style.width = b.maxShield > 0 ? `${Math.max(0, Math.min(100, (b.shield / b.maxShield) * 100))}%` : "0%";
      } else {
        bossBar.classList.remove("show");
      }
    }
  }

  window.RB.Game = {
    run,
    initArenaDom,
    resizeCanvas,
    startRun,
    finishRun,
    abortRun,
    cancelAutoRedeploy,
    scheduleAutoRedeploy,
    updateRun,
    renderRun,
  };
})();
