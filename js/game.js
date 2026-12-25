/* クリーン＆視認性重視バトルエンジン・純粋ロボット直接戦闘（非ロボ処理＆チカチカ演出を完全排除） */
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
    bossTimer: 6,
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
    clock: 0,
    runElapsed: 0,
    wave: 1,
    lastBossDmgFloat: -10,
    mouse: { x: 450, y: 270, inside: false, down: false },
    cmdFireTimer: 0,
    cmdOrbitalTimer: 0.5,
    rally: null,
    linkedCount: 0,
    feverLeft: 0,
    lastFeverFloat: -10,
    warningTimer: 0,
    stars: [],
    robots: [],
    nodes: [],
    gems: [],
    projectiles: [],
    beams: [],
    particles: [],
    rings: [],
    floats: [],
    stats: null,
  };

  let canvas = null;
  let c2d = null;
  let arenaFrame = null;
  let autoTimer = null;
  let autoDeadline = 0;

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
      if (!run.ended || !RB.state.autoRedeploy) {
        cancelAutoRedeploy();
        return;
      }
      const leftMs = autoDeadline - Date.now();
      const btn = document.getElementById("btn-replay-now");
      if (leftMs <= 0) {
        cancelAutoRedeploy();
        startRun(run.activeChallenge || null);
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

    // 穏やかな背景ドット粒子（チカチカしない低コントラスト）
    run.stars = [];
    for (let i = 0; i < 24; i++) {
      run.stars.push({
        x: Math.random() * 1800,
        y: Math.random() * 1100,
        spd: 8 + Math.random() * 14,
        sz: 1.2 + Math.random() * 1.2,
        a: 0.08 + Math.random() * 0.14,
      });
    }

    function toWorldPos(e) {
      const rect = arenaFrame.getBoundingClientRect();
      return {
        x: Math.max(0, Math.min(run.w, (e.clientX - rect.left) * run.worldScale)),
        y: Math.max(0, Math.min(run.h, (e.clientY - rect.top) * run.worldScale)),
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
      run.mouse.x = p.x; run.mouse.y = p.y;
      run.mouse.inside = true;
      run.mouse.down = true;
      if (run.stats && run.stats.cMods && run.stats.cMods.noCmd) return;
      run.rally = { x: p.x, y: p.y, life: 1.4 };
      for (const r of run.robots) {
        if (r.role !== "sweeper") r.target = null;
      }
      addRing({ x: p.x, y: p.y, r: 44, maxR: 16, color: "#7df9ff", life: 0.75, lw: 1.3 });
      window.RB.Audio.rally();
    }

    arenaFrame.addEventListener("mousedown", e => {
      if (!run.active || e.target.closest("button") || e.target.closest("#run-summary")) return;
      triggerRallyAt(toWorldPos(e));
    });
    window.addEventListener("mouseup", () => {
      run.mouse.down = false;
    });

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
    if (!arenaFrame || !canvas) return;
    const rect = arenaFrame.getBoundingClientRect();
    if (rect.width < 10) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    run.viewW = rect.width;
    run.viewH = rect.height;
    run.w = rect.width * run.worldScale;
    run.h = rect.height * run.worldScale;
    canvas.width = Math.floor(rect.width * dpr);
    canvas.height = Math.floor(rect.height * dpr);
    c2d.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function addParticle(p) {
    if (run.particles.length >= 140) run.particles.shift();
    run.particles.push(p);
  }

  function addRing(ring) {
    if (run.rings.length >= 4) run.rings.shift();
    run.rings.push({ sides: 0, lw: 1.5, ...ring });
  }

  function addBeam(b) {
    if (run.beams.length >= 18) run.beams.shift();
    run.beams.push(b);
  }

  function addFloat(f, important = false) {
    if (!important && run.floats.length >= 3) return;
    if (run.floats.length >= 6) run.floats.shift();
    run.floats.push(f);
  }

  function addProj(p) {
    if (run.projectiles.length >= 90) run.projectiles.shift();
    run.projectiles.push(p);
  }

  function createRobot(role, idx, total) {
    const ang = (Math.PI * 2 * idx) / Math.max(1, total) + 0.25;
    const dist = 48 + (idx % 3) * 26;
    return {
      role,
      x: run.w / 2 + Math.cos(ang) * dist,
      y: run.h / 2 + Math.sin(ang) * dist,
      vx: 0,
      vy: 0,
      angle: ang,
      cd: 0.25 + (idx % 4) * 0.14,
      cd2: 1.0,
      charge: 0,
      target: null,
      recoil: 0,
      bob: idx * 1.1,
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
    run.warningTimer = 1.9;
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
    run.spawnTimer = 0.25;
    run.bossTimer = Math.min(6.0, s.bossInterval * 0.65);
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
    run.runElapsed = 0;
    run.wave = 1;
    run.lastBossDmgFloat = -10;
    run.cmdFireTimer = 0;
    run.cmdOrbitalTimer = 0.5;
    run.mouse.x = run.w / 2;
    run.mouse.y = run.h / 2;
    run.mouse.down = false;
    run.rally = null;
    run.linkedCount = 0;
    run.feverLeft = s.startFeverSec;
    run.lastFeverFloat = -10;
    run.warningTimer = 0;

    run.robots = [];
    run.nodes = [];
    run.gems = [];
    run.projectiles = [];
    run.beams = [];
    run.particles = [];
    run.rings = [];
    run.floats = [];

    arenaFrame.classList.remove("fever");
    document.getElementById("boss-warning").classList.remove("show");
    document.getElementById("run-summary").classList.remove("show");

    const cBanner = document.getElementById("chal-banner-play");
    if (chal) {
      cBanner.classList.add("show");
      document.getElementById("chal-banner-title").textContent = RB.pickLang(chal.name);
      document.getElementById("chal-banner-goal").textContent = RB.pickLang(chal.goal);
    } else {
      cBanner.classList.remove("show");
    }

    const roster = [];
    if (!s.cMods.noRobots) {
      for (let i = 0; i < s.strikers; i++) roster.push("striker");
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
    }
    roster.forEach((role, i) => run.robots.push(createRobot(role, i, roster.length)));

    // 初期配置はスッキリ見やすく（画面中央のロボ隊を囲むように適度に配置）
    const initCount = Math.min(12 + s.swarmLv * 4, s.maxNodes);
    for (let i = 0; i < initCount; i++) spawnEnemyNode();

    const secBadge = document.getElementById("play-sector-pill");
    secBadge.textContent = `${s.sector.code} · ${RB.pickLang(s.sector.name)}`;
    secBadge.style.borderColor = s.sector.color;
    secBadge.style.color = s.sector.color;

    renderSquadChips(s, roster);
    updatePlayHud();
    RB.Audio.setMode(true, false);
  }

  function renderSquadChips(s, roster) {
    const ic = window.RB.icon;
    const count = role => roster.filter(x => x === role).length;
    const chips = [];
    if (count("striker") > 0) chips.push(`<span class="unit-chip" style="color:#00e8ff;">${ic("striker")} ×${count("striker")}</span>`);
    if (count("sniper") > 0) chips.push(`<span class="unit-chip" style="color:#a3ff47;">${ic("sniper")} ×${count("sniper")}</span>`);
    if (count("berserker") > 0) chips.push(`<span class="unit-chip" style="color:#f59e0b;">${ic("berserk")} ×${count("berserker")}</span>`);
    if (count("missile") > 0) chips.push(`<span class="unit-chip" style="color:#ffbe3b;">${ic("missile")} ×${count("missile")}</span>`);
    if (count("carrier") > 0) chips.push(`<span class="unit-chip" style="color:#5ceeff;">${ic("carrier")} ×${count("carrier")}</span>`);
    if (count("gravity") > 0) chips.push(`<span class="unit-chip" style="color:#d470ff;">${ic("gravity")} ×${count("gravity")}</span>`);
    if (count("nova") > 0) chips.push(`<span class="unit-chip" style="color:#38e8c8;">${ic("striker")} ×${count("nova")}</span>`);
    if (count("titan") > 0) chips.push(`<span class="unit-chip" style="color:#ffdf6b;border-color:#ffbe3b;">${ic("titan")} ×${count("titan")}</span>`);
    if (count("dreadnought") > 0) chips.push(`<span class="unit-chip" style="color:#fff0a8;border-color:#facc15;">${ic("dread")} DREAD ×${count("dreadnought")}</span>`);
    if (count("sweeper") > 0) chips.push(`<span class="unit-chip" style="color:#70c8ff;">${ic("sweeper")} ×${count("sweeper")}</span>`);
    if (chips.length === 0) chips.push(`<span class="unit-chip" style="color:#ff7390;">SOLO COMMANDER</span>`);
    document.getElementById("unit-chips").innerHTML = chips.join("");
  }

  function spawnEnemyNode(forceType = null, pos = null) {
    const s = run.stats;
    if (!forceType && run.nodes.length >= s.maxNodes) return;
    if (run.nodes.length >= s.maxNodes + 8) return;

    // 視認性最優先：厳選した6種の幾何学敵のみ（爆弾玉・3連リング・ワープ・回復・虹点滅は完全廃止）
    let type = forceType || "normal";
    if (!forceType) {
      const r = Math.random();
      let acc = 0;
      if (s.feverChance > 0 && r < (acc += s.feverChance)) type = "fever";
      else if (s.juggernautChance > 0 && r < (acc += s.juggernautChance)) type = "juggernaut";
      else if (s.shieldChance > 0 && r < (acc += s.shieldChance)) type = "shield";
      else if (s.coreNodeChance > 0 && r < (acc += s.coreNodeChance)) type = "core";
      else if (r < (acc += s.goldChance)) type = "gold";
    }

    const pad = 54;
    let x = pos ? pos.x : pad + Math.random() * (run.w - pad * 2);
    let y = pos ? pos.y : pad + Math.random() * (run.h - pad * 2);
    if (!pos && type === "boss") {
      x = run.w * (0.28 + Math.random() * 0.44);
      y = run.h * (0.28 + Math.random() * 0.44);
    }

    // 中央のロボット部隊の真上にいきなり湧かないよう余白を確保
    if (!pos && type !== "boss" && Math.hypot(x - run.w / 2, y - run.h / 2) < 125) {
      const a = Math.random() * Math.PI * 2;
      x = Math.max(pad, Math.min(run.w - pad, run.w / 2 + Math.cos(a) * 210));
      y = Math.max(pad, Math.min(run.h - pad, run.h / 2 + Math.sin(a) * 160));
    }

    const waveHpMult = 1 + (run.wave - 1) * 0.55;
    const waveLootMult = 1 + (run.wave - 1) * 0.25;
    const hpScale = s.hpMultTotal * waveHpMult;
    const shScale = hpScale * s.shieldMultTotal;
    const isMegaBoss = type === "boss" && s.sector.gimmicks.megaTitan;

    const defs = {
      normal:     { r: 15, hp: 12,  sh: 0,   color: "#e64565", bits: 4,   cores: 0, sides: 4 },
      gold:       { r: 18, hp: 28,  sh: 0,   color: "#eab308", bits: 20,  cores: 0, sides: 4 },
      shield:     { r: 20, hp: 28,  sh: 22,  color: "#e85d75", bits: 18,  cores: 0, sides: 6 },
      core:       { r: 19, hp: 34,  sh: 0,   color: "#b06bff", bits: 12,  cores: 1, sides: 5 },
      fever:      { r: 18, hp: 24,  sh: 0,   color: "#2de39e", bits: 16,  cores: 0, sides: 4 },
      juggernaut: { r: 28, hp: 92,  sh: 68,  color: "#d49b42", bits: 65,  cores: 2, sides: 8 },
      boss: {
        r: isMegaBoss ? 52 : 42,
        hp: isMegaBoss ? 1200 : (s.sector.id >= 3 ? 520 : 200),
        sh: s.sector.id >= 2 ? (isMegaBoss ? 560 : (s.sector.id >= 3 ? 240 : 95)) : 0,
        color: "#ff2e74",
        bits: isMegaBoss ? 360 : 140,
        cores: isMegaBoss ? 12 : 5,
        sides: isMegaBoss ? 8 : 6,
      },
    };
    const d = defs[type] || defs.normal;
    run.nodes.push({
      type, x, y,
      vx: (Math.random() - 0.5) * 14,
      vy: (Math.random() - 0.5) * 14,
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
      spawnProtect: type === "boss" ? 1.0 : 0.22,
      flash: 0,
      scale: 0.35,
      rot: Math.random() * Math.PI,
    });
  }

  // 純粋直接ダメージ関数（チェイン電撃なし・誘爆なし・全白フラッシュなし・リング連打なし！）
  function damageNode(node, amount, fromX, fromY, allowCrit = true) {
    if (!node || node.hp <= 0 || node.spawnProtect > 0) return;
    const s = run.stats;
    let dmg = amount;
    let isCrit = false;

    if (node.type === "boss" || node.type === "juggernaut" || node.type === "shield" || node.shield > 0) {
      dmg *= s.shieldPierceMult;
    }

    if (allowCrit && s.critChance > 0 && Math.random() < s.critChance) {
      isCrit = true;
      dmg *= s.critMult;
    }

    if (node.shield > 0) {
      node.shield -= dmg;
      if (node.shield <= 0) {
        const overflow = -node.shield;
        node.shield = 0;
        node.hp -= overflow;
      }
    } else {
      node.hp -= dmg;
    }

    // 控えめな輪郭ハイライトのみ（全白チカチカ＆サイズ暴れを完全廃止！）
    node.flash = 0.55;
    node.scale = Math.min(1.06, Math.max(node.scale, 1.05));

    const dx = node.x - fromX, dy = node.y - fromY;
    const dist = Math.hypot(dx, dy) || 1;
    const kb = node.type === "boss" ? 3 : 22;
    node.vx += (dx / dist) * kb;
    node.vy += (dy / dist) * kb;

    // 鋭く控えめな着弾スパーク1〜2本だけ
    if (run.particles.length < 110) {
      const baseA = Math.atan2(dy, dx);
      const a = baseA + (Math.random() - 0.5) * 0.9;
      const spd = 70 + Math.random() * 65;
      addParticle({
        kind: "spark",
        x: node.x - (dx / dist) * node.r * 0.5,
        y: node.y - (dy / dist) * node.r * 0.5,
        vx: Math.cos(a) * spd, vy: Math.sin(a) * spd,
        size: 1.8,
        color: isCrit ? "#fde047" : "#dbeafe",
        life: 0.34,
      });
    }

    // 文字スパム防止：ダメージ数値はBOSS戦のみ間引いて表示
    if (node.type === "boss" && run.clock - run.lastBossDmgFloat > 0.22) {
      run.lastBossDmgFloat = run.clock;
      addFloat({
        x: node.x + (Math.random() - 0.5) * 20,
        y: node.y - node.r * 0.65,
        vy: -28,
        text: isCrit ? window.RB.fmt(dmg) + "!" : (dmg < 10 ? dmg.toFixed(1) : window.RB.fmt(dmg)),
        color: isCrit ? "#fde047" : "#f1f5f9",
        size: isCrit ? 13 : 11,
        life: 0.65,
      }, true);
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

    // オーバードライブ結晶撃破（チカチカ無しで静かに火力テンポ＆報酬UP）
    if (node.type === "fever") {
      run.feverLeft = Math.max(run.feverLeft, s.feverDuration);
      RB.state.fevers = (RB.state.fevers || 0) + 1;
      if (run.clock - run.lastFeverFloat > 4.5) {
        run.lastFeverFloat = run.clock;
        RB.Audio.clear();
        addFloat({ x: node.x, y: node.y - 16, vy: -22, text: "OVERDRIVE", color: "#2de39e", size: 13, life: 0.95 }, true);
      }
    }

    // BOSS撃破処理
    if (node.type === "boss") {
      run.bossKillsThisRun++;
      if (RB.state.shake) run.shake = 1.8;
      const curSec = s.sector.id;
      RB.state.sectorBossKills[curSec] = (RB.state.sectorBossKills[curSec] || 0) + 1;
      const req = s.sector.bossReqNext || 1;
      if (!run.activeChallenge && curSec < RB.SECTORS.length - 1 && RB.state.maxSector < curSec + 1 && RB.state.sectorBossKills[curSec] >= req) {
        RB.state.maxSector = curSec + 1;
        run.unlockedNewSector = RB.SECTORS[curSec + 1];
        addFloat({
          x: node.x, y: node.y - 28, vy: -20,
          text: `SECTOR ${curSec + 2} UNLOCKED!`,
          color: "#38f294", size: 15, life: 1.5,
        }, true);
      }
      if (s.sector.quantaDrop > 0 && s.bossQuantaLv > 0) {
        const qGain = Math.max(1, Math.round(s.sector.quantaDrop * s.bossQuantaLv * s.quantaMult));
        run.earnedQuanta += qGain;
        addFloat({ x: node.x, y: node.y + 14, vy: -24, text: `+${RB.fmt(qGain)} QUANTA`, color: "#4cf5ff", size: 13, life: 1.3 }, true);
      }
      if (s.sector.astraDrop > 0 && RB.state.ascensions >= 1) {
        const aGain = Math.max(1, Math.round(s.sector.astraDrop * s.bossAstraMult * s.astraMult));
        run.earnedAstra += aGain;
        addFloat({ x: node.x, y: node.y + 28, vy: -22, text: `+${RB.fmt(aGain)} ASTRA`, color: "#ffe08a", size: 13, life: 1.3 }, true);
      }
      // BOSS撃破時だけ1本だけ綺麗な六角衝撃波リング
      addRing({ x: node.x, y: node.y, r: node.r * 0.8, maxR: 110, color: "#ff2e74", life: 0.85, sides: 6, lw: 2.0 });
    }

    RB.Audio.boom(node.type === "boss");

    // 撃破時：通常敵はリング無し、3〜4枚のクリーンな幾何学破片が静かに弾けて消えるだけ！
    const pCount = node.type === "boss" ? 12 : (node.type === "juggernaut" || node.type === "shield") ? 5 : 3;
    for (let i = 0; i < pCount; i++) {
      const ang = (Math.PI * 2 * i) / pCount + (Math.random() - 0.5) * 0.4;
      const spd = 55 + Math.random() * (node.type === "boss" ? 140 : 75);
      addParticle({
        kind: "shard",
        x: node.x + Math.cos(ang) * node.r * 0.3,
        y: node.y + Math.sin(ang) * node.r * 0.3,
        vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd,
        size: (node.type === "boss" ? 6.5 : 4.2) + Math.random() * 1.4,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 7,
        sides: i % 2 === 0 ? 3 : 4,
        color: node.color,
        life: 0.72,
      });
    }

    // 報酬計算
    const feverMult = run.feverLeft > 0 ? s.feverLootMult : 1.0;
    const comboMult = 1 + Math.min(s.comboBonusCap, run.combo * s.comboBonusPerHit);
    let specialMult = 1;
    if (node.type === "gold") specialMult *= s.rarePayoutMult;
    if (node.type === "boss") specialMult *= s.bossLootMult * s.eliteBountyMult;
    if (node.type === "shield" || node.type === "juggernaut") specialMult *= s.eliteBountyMult;

    let bonusDrop = false;
    if (s.jackpotChance > 0 && Math.random() < s.jackpotChance) {
      bonusDrop = true;
      specialMult *= 2.5;
    }

    let totalBits = Math.max(1, Math.round(node.bits * s.valMult * comboMult * feverMult * specialMult));
    if (s.instantLoot) {
      totalBits = Math.round(totalBits * 1.2);
      run.earnedBits += totalBits * 0.5;
      totalBits *= 0.5;
    }

    const gemCount = node.type === "boss" ? 10 : bonusDrop ? 4 : Math.min(3, Math.max(1, Math.ceil(node.bits / 8)));
    const perGem = totalBits / gemCount;

    if (run.gems.length >= 120) {
      const host = run.gems[Math.floor(Math.random() * run.gems.length)];
      if (host && host.kind === "bits") {
        host.val += totalBits;
        host.r = Math.min(7.5, host.r + 0.35);
      } else {
        run.earnedBits += totalBits;
      }
    } else {
      for (let i = 0; i < gemCount; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 30 + Math.random() * 65;
        run.gems.push({
          kind: "bits",
          x: node.x, y: node.y, px: node.x, py: node.y,
          vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd,
          val: perGem,
          r: (node.type === "gold" || bonusDrop) ? 4.8 : 3.8,
          color: (node.type === "gold" || bonusDrop) ? "#f5be3b" : "#f45d82",
        });
      }
    }

    if (node.cores > 0) {
      const coreDrop = Math.max(1, Math.round(node.cores * s.coreMult * (node.type === "boss" ? s.bossLootMult : 1)));
      const dropGems = Math.min(6, coreDrop);
      const valPerCore = coreDrop / dropGems;
      for (let i = 0; i < dropGems; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 40 + Math.random() * 70;
        run.gems.push({
          kind: "cores",
          x: node.x, y: node.y, px: node.x, py: node.y,
          vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd,
          val: valPerCore, r: 5.5, color: "#c97aff",
        });
      }
    }
  }

  function pickTarget(robo, preferHighValue, rallyPt) {
    if (run.nodes.length === 0) return null;
    let best = null, bestScore = Infinity;
    for (const n of run.nodes) {
      if (n.hp <= 0) continue;
      let d = Math.hypot(n.x - robo.x, n.y - robo.y);
      if (rallyPt) {
        const rd = Math.hypot(n.x - rallyPt.x, n.y - rallyPt.y);
        d = rd < 220 ? rd * 0.25 : rd * 1.5 + d * 0.35;
      }
      if (preferHighValue && (n.type === "boss" || n.type === "juggernaut" || n.type === "core" || n.type === "gold")) {
        d *= 0.65;
      }
      if (d < bestScore) { bestScore = d; best = n; }
    }
    return best;
  }

  function updateRobots(dt) {
    const RB = window.RB;
    const s = run.stats;
    if (run.mouse.inside && run.mouse.down) {
      run.rally = { x: run.mouse.x, y: run.mouse.y, life: 1.2 };
    }
    const rallyPt = run.rally;
    const isCommanding = Boolean(run.mouse.inside && run.mouse.down);
    run.linkedCount = 0;

    for (const r of run.robots) {
      r.bob += dt * 4.5;
      r.recoil = Math.max(0, r.recoil - dt * 8);
      r.rushing = false;

      const feverSpd = run.feverLeft > 0 ? 1.18 : 1.0;
      let spdBuff = feverSpd;
      let dmgBuff = 1.0;
      r.buffed = false;
      r.linked = false;

      const auraCenter = run.mouse.inside ? run.mouse : rallyPt;
      if (auraCenter) {
        const distToAura = Math.hypot(r.x - auraCenter.x, r.y - auraCenter.y);
        const auraR = (isCommanding && s.cmdOverdriveLv > 0)
          ? 2800
          : (isCommanding ? s.cmdAuraRadius * 1.15 : s.cmdAuraRadius);
        if (distToAura <= auraR) {
          const syncBonus = isCommanding ? (1 + s.cmdSyncLv * 0.14) : 1;
          spdBuff = (isCommanding ? s.cmdAuraBoost * 1.15 * syncBonus : s.cmdAuraBoost) * feverSpd;
          dmgBuff = (isCommanding ? (1.18 + s.cmdOverdriveLv * 0.18) : 1.08) * (isCommanding && s.cmdOverclockMod ? 1.45 : 1);
          r.buffed = isCommanding;
          if (isCommanding || rallyPt) {
            r.linked = true;
            run.linkedCount++;
          }
        }
      }

      // 見た目の連射テンポは最大1.65倍に抑えて1発1発の弾道を見やすく保ち、超過分は1発の重みへ自動変換
      const rawRate = s.spdMult * spdBuff;
      const visualRate = Math.min(1.65, rawRate);
      const speedOverflowDmg = rawRate > 1.65 ? rawRate / 1.65 : 1;
      dmgBuff *= speedOverflowDmg;
      const fireDrain = visualRate / Math.max(0.5, s.spdMult);
      r.cd -= dt * fireDrain;
      r.cd2 -= dt * fireDrain;

      // 機体の巡航速度を滑らかに制御（目で追って戦術配置を観戦できる速度！）
      const flightMult = Math.min(1.22, 1 + Math.log1p(Math.max(0, s.spdMult * spdBuff - 1)) * 0.12);
      const sweeperFlightMult = Math.min(1.38, 1 + Math.log1p(Math.max(0, s.spdMult * s.sweeperSpdMult - 1)) * 0.16);
      const steerTo = (targetAng, rate) => {
        let diff = targetAng - r.angle;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        r.angle += diff * Math.min(1, dt * rate);
      };

      if (r.role === "sweeper") {
        let targetGem = null, bestD = Infinity;
        for (const g of run.gems) {
          const d = Math.hypot(g.x - r.x, g.y - r.y);
          if (d < bestD) { bestD = d; targetGem = g; }
        }
        const spd = 148 * sweeperFlightMult;
        if (targetGem) {
          const dx = targetGem.x - r.x, dy = targetGem.y - r.y;
          const dist = Math.hypot(dx, dy) || 1;
          r.vx += ((dx / dist) * spd - r.vx) * Math.min(1, dt * 4.5);
          r.vy += ((dy / dist) * spd - r.vy) * Math.min(1, dt * 4.5);
          if (Math.hypot(r.vx, r.vy) > 8) steerTo(Math.atan2(r.vy, r.vx), 7);
        } else {
          const base = rallyPt || { x: run.w / 2, y: run.h / 2 };
          const cx = base.x + Math.cos(run.clock * 0.95 + r.bob) * 85;
          const cy = base.y + Math.sin(run.clock * 0.85 + r.bob) * 65;
          r.vx += ((cx - r.x) * 1.5 - r.vx) * Math.min(1, dt * 3.2);
          r.vy += ((cy - r.y) * 1.5 - r.vy) * Math.min(1, dt * 3.2);
          if (Math.hypot(r.vx, r.vy) > 8) steerTo(Math.atan2(r.vy, r.vx), 6);
        }
      } else {
        const distToRally = rallyPt ? Math.hypot(rallyPt.x - r.x, rallyPt.y - r.y) : 0;
        const mustRush = Boolean(rallyPt && distToRally > s.cmdAuraRadius * 0.9);

        if (rallyPt && r.target && r.target.hp > 0) {
          if (Math.hypot(r.target.x - rallyPt.x, r.target.y - rallyPt.y) > 230) r.target = null;
        }
        if (!r.target || r.target.hp <= 0) {
          r.target = pickTarget(r, r.role === "sniper" || r.role === "missile" || r.role === "gravity" || r.role === "titan" || r.role === "dreadnought", rallyPt);
        }

        if (mustRush) {
          r.rushing = true;
          const dx = rallyPt.x - r.x, dy = rallyPt.y - r.y;
          const d = Math.hypot(dx, dy) || 1;
          const rushSpd = (r.role === "titan" || r.role === "dreadnought" ? 112 : 165) * flightMult;
          r.vx += ((dx / d) * rushSpd - r.vx) * Math.min(1, dt * 4.2);
          r.vy += ((dy / d) * rushSpd - r.vy) * Math.min(1, dt * 4.2);
          steerTo(Math.atan2(dy, dx), 8);
        }

        const t = r.target;
        if (t) {
          const dx = t.x - r.x, dy = t.y - r.y;
          const dist = Math.hypot(dx, dy) || 1;
          const aimAngle = Math.atan2(dy, dx);
          if (!mustRush) steerTo(aimAngle, 9);

          const smoothCruise = (ideal, moveSpd, strafe = 0) => {
            if (mustRush) return;
            const dir = dist > ideal + 30 ? 1 : dist < ideal - 32 ? -0.45 : 0;
            const tvx = (dx / dist) * moveSpd * dir - (dy / dist) * strafe;
            const tvy = (dy / dist) * moveSpd * dir + (dx / dist) * strafe;
            r.vx += (tvx - r.vx) * Math.min(1, dt * 3.4);
            r.vy += (tvy - r.vy) * Math.min(1, dt * 3.4);
          };

          if (r.role === "striker") {
            smoothCruise(rallyPt ? 84 : 104, 102 * flightMult, 18);
            if (dist < 230 && r.cd <= 0) {
              r.cd = 0.95 / s.spdMult;
              r.recoil = 0.85;
              RB.Audio.shot("striker");
              const bullets = 1 + s.salvoLv;
              const dmg = 1.75 * s.atkMult * dmgBuff * s.vanguardModMult;
              for (let b = 0; b < bullets; b++) {
                const a = aimAngle + (b - (bullets - 1) / 2) * 0.11;
                addProj({
                  kind: "bolt",
                  x: r.x + Math.cos(a) * 12, y: r.y + Math.sin(a) * 12,
                  vx: Math.cos(a) * 420, vy: Math.sin(a) * 420,
                  dmg, color: "#00e8ff", r: 2.8, life: 0.78,
                });
              }
            }
          } else if (r.role === "sniper") {
            smoothCruise(rallyPt ? 135 : 225, 76 * flightMult, 0);
            if (dist < 490) {
              r.charge += dt * visualRate;
              if (r.charge >= 2.2) {
                r.charge = 0;
                r.recoil = 1.1;
                RB.Audio.shot("sniper");
                const dmg = 7.2 * s.atkMult * dmgBuff * (1 + s.sniperPierce * 0.28) * (1 + s.railAftershockLv * 0.26);
                const len = s.sniperPierce > 0 ? 520 : dist + 14;
                const ex = r.x + Math.cos(aimAngle) * len;
                const ey = r.y + Math.sin(aimAngle) * len;
                addBeam({ kind: "rail", x1: r.x, y1: r.y, x2: ex, y2: ey, color: "#a3ff47", life: 1, width: 1.7 });
                if (s.sniperPierce > 0) {
                  for (const n of run.nodes) {
                    if (n.hp <= 0) continue;
                    const proj = (n.x - r.x) * Math.cos(aimAngle) + (n.y - r.y) * Math.sin(aimAngle);
                    if (proj < 0 || proj > len) continue;
                    const perp = Math.abs(-(n.x - r.x) * Math.sin(aimAngle) + (n.y - r.y) * Math.cos(aimAngle));
                    if (perp <= n.r + 10) damageNode(n, dmg, r.x, r.y);
                  }
                } else {
                  damageNode(t, dmg, r.x, r.y);
                }
                r.target = null;
              }
            }
          } else if (r.role === "berserker") {
            // 純粋な直接近接斬撃のみ（オレンジ爆風リング・瞬間移動連斬は完全廃止！）
            if (!mustRush) {
              const moveSpd = (138 + s.warpBladeLv * 16) * flightMult;
              r.vx += ((dx / dist) * moveSpd - r.vx) * Math.min(1, dt * 4.2);
              r.vy += ((dy / dist) * moveSpd - r.vy) * Math.min(1, dt * 4.2);
            }
            if (dist <= t.r + 20 && r.cd <= 0) {
              r.cd = 0.88 / s.spdMult;
              r.recoil = 1.0;
              RB.Audio.shot("berserk");
              const dmg = 4.2 * s.atkMult * dmgBuff * s.vanguardModMult * (1 + s.berserkAuraLv * 0.28) * (1 + s.warpBladeLv * 0.24);
              // 敵の表面を斬る短い方向性ブレード斬撃線だけ表示
              const px = -Math.sin(aimAngle) * 14, py = Math.cos(aimAngle) * 14;
              addBeam({ kind: "slash", x1: t.x - px, y1: t.y - py, x2: t.x + px, y2: t.y + py, color: "#fbbf24", life: 0.9, width: 2.2 });
              damageNode(t, dmg, r.x, r.y);
              r.vx = -(dx / dist) * 58;
              r.vy = -(dy / dist) * 58;
            }
          } else if (r.role === "missile") {
            // 純粋な追尾ミサイル直撃のみ（周囲を巻き込む巨大オレンジ爆風リングを完全廃止！）
            smoothCruise(rallyPt ? 120 : 200, 74 * flightMult, 0);
            if (dist < 420 && r.cd <= 0) {
              r.cd = 2.35 / s.spdMult;
              r.recoil = 0.95;
              RB.Audio.shot("missile");
              const count = 1 + s.salvoLv;
              const dmg = 4.6 * s.atkMult * dmgBuff * s.heavyWeaponMult;
              for (let m = 0; m < count; m++) {
                const a = aimAngle + (m - (count - 1) / 2) * 0.55;
                addProj({
                  kind: "missile",
                  x: r.x + Math.cos(a) * 10, y: r.y + Math.sin(a) * 10,
                  px: r.x, py: r.y,
                  vx: Math.cos(a) * 185, vy: Math.sin(a) * 185,
                  dmg, color: "#ffbe3b", r: 3.6, target: t, life: 2.4,
                });
              }
            }
          } else if (r.role === "carrier") {
            // パルス巡洋機：クリーンな直進貫通プラズマ弾を2〜4連射
            smoothCruise(205, 66 * flightMult, 12);
            if (dist < 460 && r.cd <= 0) {
              r.cd = 2.2 / s.spdMult;
              r.recoil = 1.0;
              RB.Audio.shot("striker");
              const dmg = 4.0 * s.atkMult * dmgBuff * (1 + s.carrierTwinLv * 0.30);
              const count = 2 + s.carrierTwinLv;
              for (let k = 0; k < count; k++) {
                const a = aimAngle + (k - (count - 1) / 2) * 0.14;
                addProj({
                  kind: "bolt",
                  x: r.x + Math.cos(a) * 16, y: r.y + Math.sin(a) * 16,
                  vx: Math.cos(a) * 450, vy: Math.sin(a) * 450,
                  dmg, color: "#5ceeff", r: 3.8, life: 0.95, pierce: 2, hitIds: new Set(),
                });
              }
            }
          } else if (r.role === "gravity") {
            // 重装ガトリング機：連装ヘビーキャノン直撃連射（変な玉一切なし）
            smoothCruise(170, 74 * flightMult, 0);
            if (dist < 400 && r.cd <= 0) {
              r.cd = 1.75 / s.spdMult;
              r.recoil = 1.05;
              RB.Audio.shot("striker");
              const shots = 2 + s.gravityCollapseLv + (s.gravityModActive ? 1 : 0);
              const gDmg = 3.8 * s.atkMult * dmgBuff * s.heavyWeaponMult * (1 + s.gravityCollapseLv * 0.32) * (s.gravityModActive ? 1.45 : 1);
              for (let k = 0; k < shots; k++) {
                const a = aimAngle + (k - (shots - 1) / 2) * 0.08;
                addProj({
                  kind: "bolt",
                  x: r.x + Math.cos(a) * 14, y: r.y + Math.sin(a) * 14,
                  vx: Math.cos(a) * 470, vy: Math.sin(a) * 470,
                  dmg: gDmg, color: "#c97aff", r: 3.6, life: 0.88,
                });
              }
            }
          } else if (r.role === "nova") {
            // ツインキャノン重装機（旧オレンジ玉を完全撤廃→鋼鉄ティール色の前衛重メカが連装砲で直接射撃！）
            smoothCruise(118, 92 * flightMult, -16);
            if (dist < 280 && r.cd <= 0) {
              r.cd = 1.5 / s.spdMult;
              r.recoil = 1.0;
              RB.Audio.shot("striker");
              const shots = 2 + s.novaSuperLv;
              const vDmg = 3.6 * s.atkMult * dmgBuff * s.heavyWeaponMult * (1 + s.novaSuperLv * 0.35);
              for (let k = 0; k < shots; k++) {
                const off = (k - (shots - 1) / 2) * 7;
                const sx = r.x + Math.cos(aimAngle) * 14 - Math.sin(aimAngle) * off;
                const sy = r.y + Math.sin(aimAngle) * 14 + Math.cos(aimAngle) * off;
                addProj({
                  kind: "bolt",
                  x: sx, y: sy,
                  vx: Math.cos(aimAngle) * 460, vy: Math.sin(aimAngle) * 460,
                  dmg: vDmg, color: "#38e8c8", r: 3.6, life: 0.72,
                });
              }
            }
          } else if (r.role === "titan") {
            // 決戦旗艦 OMEGA TITAN：大型主砲3連ボルト＋追尾ミサイル2発の純粋直接砲撃
            smoothCruise(180, 58 * flightMult, 0);
            const titanMult = s.titanSynergyMult;
            if (dist < 480 && r.cd <= 0) {
              r.cd = 1.85 / s.spdMult;
              r.recoil = 1.1;
              RB.Audio.shot("striker");
              for (let k = -1; k <= 1; k++) {
                const a = aimAngle + k * 0.13;
                addProj({
                  kind: "bolt",
                  x: r.x + Math.cos(a) * 20, y: r.y + Math.sin(a) * 20,
                  vx: Math.cos(a) * 470, vy: Math.sin(a) * 470,
                  dmg: 6.4 * s.atkMult * dmgBuff * titanMult,
                  color: "#7df9ff", r: 4.4, life: 0.95, pierce: 2, hitIds: new Set(),
                });
              }
            }
            if (dist < 460 && r.cd2 <= 0) {
              r.cd2 = 2.4 / s.spdMult;
              RB.Audio.shot("missile");
              for (const off of [-0.5, 0.5]) {
                const a = aimAngle + off;
                addProj({
                  kind: "missile",
                  x: r.x, y: r.y, px: r.x, py: r.y,
                  vx: Math.cos(a) * 205, vy: Math.sin(a) * 205,
                  dmg: 6.2 * s.atkMult * dmgBuff * titanMult * s.heavyWeaponMult,
                  color: "#7df9ff", r: 4.0, target: t, life: 2.3,
                });
              }
            }
          } else if (r.role === "dreadnought") {
            // 決戦母艦 SOLAR DREADNOUGHT：黄金ヘビー主砲＋艦首レール砲の純粋直接砲撃（遠隔AoE輪なし！）
            smoothCruise(195, 52 * flightMult, 0);
            const dMult = s.titanSynergyMult * 1.65;
            if (dist < 520 && r.cd <= 0) {
              r.cd = 2.0 / s.spdMult;
              r.recoil = 1.15;
              RB.Audio.shot("striker");
              for (let k = -1; k <= 1; k++) {
                const a = aimAngle + k * 0.14;
                addProj({
                  kind: "bolt",
                  x: r.x + Math.cos(a) * 24, y: r.y + Math.sin(a) * 24,
                  vx: Math.cos(a) * 480, vy: Math.sin(a) * 480,
                  dmg: 9.2 * s.atkMult * dmgBuff * dMult,
                  color: "#ffe08a", r: 4.6, life: 1.0, pierce: 2, hitIds: new Set(),
                });
              }
            }
            if (dist < 500 && r.cd2 <= 0) {
              r.cd2 = 2.8 / s.spdMult;
              r.recoil = 1.2;
              RB.Audio.shot("sniper");
              const ex = r.x + Math.cos(aimAngle) * (dist + 18);
              const ey = r.y + Math.sin(aimAngle) * (dist + 18);
              addBeam({ kind: "rail", x1: r.x + Math.cos(aimAngle) * 24, y1: r.y + Math.sin(aimAngle) * 24, x2: ex, y2: ey, color: "#ffe08a", life: 1.0, width: 2.2 });
              damageNode(t, 16.0 * s.atkMult * dmgBuff * dMult, r.x, r.y);
            }
          }
        } else if (rallyPt && !mustRush) {
          const orbA = run.clock * 1.1 + r.bob;
          const ox = rallyPt.x + Math.cos(orbA) * 68;
          const oy = rallyPt.y + Math.sin(orbA) * 68;
          r.vx += ((ox - r.x) * 1.8 - r.vx) * Math.min(1, dt * 3.4);
          r.vy += ((oy - r.y) * 1.8 - r.vy) * Math.min(1, dt * 3.4);
          if (Math.hypot(r.vx, r.vy) > 8) steerTo(Math.atan2(r.vy, r.vx), 6);
        }
      }

      r.x = Math.max(24, Math.min(run.w - 24, r.x + r.vx * dt));
      r.y = Math.max(24, Math.min(run.h - 24, r.y + r.vy * dt));
    }

    // ロボ同士のゆったり間隔確保（重なり・ガタつき防止）
    for (let i = 0; i < run.robots.length; i++) {
      for (let j = i + 1; j < run.robots.length; j++) {
        const a = run.robots[i], b = run.robots[j];
        const dx = b.x - a.x, dy = b.y - a.y;
        const d = Math.hypot(dx, dy) || 0.1;
        if (d < 36) {
          const p = (36 - d) * 2.6 * dt;
          a.x -= (dx / d) * p; a.y -= (dy / d) * p;
          b.x += (dx / d) * p; b.y += (dy / d) * p;
        }
      }
    }
  }

  function updateRun(dt) {
    if (!run.active) return;
    const RB = window.RB;
    const scaledDt = dt * RB.state.speed;
    run.clock += scaledDt;
    run.runElapsed += scaledDt;

    const nextWave = 1 + Math.floor(run.runElapsed / 10);
    if (nextWave > run.wave) {
      run.wave = nextWave;
      addFloat({ x: run.w / 2, y: run.h * 0.15, vy: -14, text: `WAVE ${run.wave}`, color: "#93c5fd", size: 14, life: 1.1 }, true);
    }
    const s = run.stats;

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
      if (run.feverLeft <= 0) run.feverLeft = 0;
    }

    if (run.combo > 0) {
      run.comboDecay -= scaledDt;
      if (run.comboDecay <= 0) run.combo = 0;
    }

    // 敵の湧き：一定ペースで1〜2体ずつ綺麗に補充（ドバっと重なるフラッシュ湧き無し）
    run.spawnTimer -= scaledDt;
    if (run.spawnTimer <= 0) {
      run.spawnTimer = s.spawnInterval;
      const burst = run.nodes.length < Math.floor(s.maxNodes * 0.55) ? 2 : 1;
      for (let b = 0; b < burst; b++) spawnEnemyNode();
    }

    // BOSS出現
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

    // 司令官の直接参戦カーソル（プレイヤーがアリーナ内にカーソル／指を置いている時のみ）
    if (run.mouse.inside && !s.cMods.noCmd) {
      const rate = s.cmdFireRate * (run.mouse.down ? 1.35 : 1.0);
      run.cmdFireTimer -= scaledDt;
      if (run.cmdFireTimer <= 0) {
        const targets = run.nodes
          .filter(n => n.hp > 0 && Math.hypot(n.x - run.mouse.x, n.y - run.mouse.y) <= s.cmdRange + n.r)
          .sort((a, b) => Math.hypot(a.x - run.mouse.x, a.y - run.mouse.y) - Math.hypot(b.x - run.mouse.x, b.y - run.mouse.y))
          .slice(0, s.cmdMultiLock);
        if (targets.length > 0) {
          run.cmdFireTimer = 1 / rate;
          RB.Audio.shot("striker");
          for (const t of targets) {
            addBeam({
              kind: "cmd",
              x1: run.mouse.x, y1: run.mouse.y, x2: t.x, y2: t.y,
              color: run.mouse.down ? "#9cf8ff" : "#cbd5e1",
              life: 0.78, width: run.mouse.down ? 1.3 : 1.0,
            });
            damageNode(t, s.cmdDamage * (run.mouse.down ? 1.15 : 1.0), run.mouse.x, run.mouse.y);
          }
        }
      }

      if (s.cmdOrbitalLv > 0 && run.mouse.down) {
        run.cmdOrbitalTimer -= scaledDt;
        if (run.cmdOrbitalTimer <= 0) {
          const targets = run.nodes
            .filter(n => n.hp > 0 && Math.hypot(n.x - run.mouse.x, n.y - run.mouse.y) <= s.cmdRange * 1.35 + n.r)
            .sort((a, b) => Math.hypot(a.x - run.mouse.x, a.y - run.mouse.y) - Math.hypot(b.x - run.mouse.x, b.y - run.mouse.y))
            .slice(0, 1 + s.cmdApocLv);
          if (targets.length > 0) {
            run.cmdOrbitalTimer = Math.max(0.85, (2.2 - s.cmdOrbitalLv * 0.25) * s.cmdOrbitalCdMult);
            RB.Audio.shot("sniper");
            const pDmg = s.cmdDamage * (2.0 + s.cmdOrbitalLv * 0.45) * s.cmdOrbitalDmgMult;
            for (const tg of targets) {
              addBeam({ kind: "rail", x1: run.mouse.x, y1: run.mouse.y, x2: tg.x, y2: tg.y, color: "#7df9ff", life: 0.9, width: 1.9 });
              damageNode(tg, pDmg, run.mouse.x, run.mouse.y, true);
            }
          }
        }
      }
    }

    // 弾・ミサイル更新（100%純粋な直接命中のみ、周囲を巻き込む爆風AoEなし！）
    for (let i = run.projectiles.length - 1; i >= 0; i--) {
      const p = run.projectiles[i];
      p.life -= scaledDt;
      if (p.life <= 0) { run.projectiles.splice(i, 1); continue; }
      p.px = p.x; p.py = p.y;
      if (p.kind === "missile") {
        if (!p.target || p.target.hp <= 0) {
          p.target = run.nodes[Math.floor(Math.random() * run.nodes.length)] || null;
        }
        if (p.target) {
          const dx = p.target.x - p.x, dy = p.target.y - p.y;
          const d = Math.hypot(dx, dy) || 1;
          p.vx += (dx / d) * 640 * scaledDt;
          p.vy += (dy / d) * 640 * scaledDt;
          const curS = Math.hypot(p.vx, p.vy) || 1;
          if (curS > 320) { p.vx = (p.vx / curS) * 320; p.vy = (p.vy / curS) * 320; }
        }
      }
      p.x += p.vx * scaledDt;
      p.y += p.vy * scaledDt;

      let removeProj = false;
      const isPiercing = (p.pierce || 0) > 1;
      for (const n of run.nodes) {
        if (n.hp <= 0) continue;
        if (isPiercing && p.hitIds && p.hitIds.has(n)) continue;
        if (Math.hypot(n.x - p.x, n.y - p.y) <= n.r + p.r + 3) {
          if (isPiercing) {
            if (p.hitIds) p.hitIds.add(n);
            damageNode(n, p.dmg, p.x, p.y);
            p.pierce -= 1;
            if (p.pierce <= 0) { removeProj = true; break; }
          } else {
            damageNode(n, p.dmg, p.x, p.y);
            removeProj = true;
            break;
          }
        }
      }
      if (removeProj || p.x < -30 || p.x > run.w + 30 || p.y < -30 || p.y > run.h + 30) {
        run.projectiles.splice(i, 1);
      }
    }

    // 敵ノード移動（静かで落ち着いた浮遊＆緩やかな中央寄り、点滅・ワープ・回復波なし）
    for (let i = run.nodes.length - 1; i >= 0; i--) {
      const n = run.nodes[i];
      if (n.hp <= 0) { run.nodes.splice(i, 1); continue; }
      if (n.spawnProtect > 0) n.spawnProtect = Math.max(0, n.spawnProtect - dt);

      n.rot += scaledDt * (n.type === "boss" ? 0.35 : 0.65);
      const cdx = run.w / 2 - n.x, cdy = run.h / 2 - n.y;
      const cd = Math.hypot(cdx, cdy) || 1;
      if (cd > 140) {
        n.vx += (cdx / cd) * 14 * scaledDt;
        n.vy += (cdy / cd) * 14 * scaledDt;
      }

      n.x += n.vx * scaledDt;
      n.y += n.vy * scaledDt;
      n.vx *= Math.pow(0.32, scaledDt);
      n.vy *= Math.pow(0.32, scaledDt);
      n.flash = Math.max(0, n.flash - scaledDt * 6);
      n.scale += (1 - n.scale) * Math.min(1, scaledDt * 9);

      if (n.x < n.r + 16) { n.x = n.r + 16; n.vx = Math.abs(n.vx); }
      if (n.x > run.w - n.r - 16) { n.x = run.w - n.r - 16; n.vx = -Math.abs(n.vx); }
      if (n.y < n.r + 16) { n.y = n.r + 16; n.vy = Math.abs(n.vy); }
      if (n.y > run.h - n.r - 16) { n.y = run.h - n.r - 16; n.vy = -Math.abs(n.vy); }
    }

    // ノード同士が重ならないよう丁寧に押し分け（視認性向上）
    const cellSize = 68;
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
          const minD = a.r + b.r + 12;
          if (dist < minD) {
            const push = (minD - dist) * 2.2 * scaledDt;
            a.x -= (dx / dist) * push; a.y -= (dy / dist) * push;
            b.x += (dx / dist) * push; b.y += (dy / dist) * push;
          }
        }
      }
    }

    // 資源回収
    for (let i = run.gems.length - 1; i >= 0; i--) {
      const g = run.gems[i];
      let pullX = 0, pullY = 0, bestD = Infinity, pullForce = 480, hasPuller = false;

      if (run.mouse.inside) {
        const dc = Math.hypot(run.mouse.x - g.x, run.mouse.y - g.y);
        if (dc < s.cmdMagnet) {
          bestD = dc; pullX = run.mouse.x; pullY = run.mouse.y;
          pullForce = run.mouse.down ? 920 : 640; hasPuller = true;
        }
      }
      for (const r of run.robots) {
        const rad = (r.role === "sweeper" ? 175 : 80) + s.magnetAdd;
        const d = Math.hypot(r.x - g.x, r.y - g.y);
        if (d < rad && d < bestD) {
          bestD = d; pullX = r.x; pullY = r.y;
          pullForce = r.role === "sweeper" ? 860 : 500; hasPuller = true;
        }
      }
      if (hasPuller) {
        const dx = pullX - g.x, dy = pullY - g.y;
        const d = Math.hypot(dx, dy) || 1;
        g.vx += (dx / d) * pullForce * scaledDt * 3.0;
        g.vy += (dy / d) * pullForce * scaledDt * 3.0;
        if (d < 22) {
          if (g.kind === "bits") run.earnedBits += g.val;
          else run.earnedCores += g.val;
          RB.Audio.pickup(g.kind === "cores");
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
      run.beams[i].life -= scaledDt * 8.5;
      if (run.beams[i].life <= 0) run.beams.splice(i, 1);
    }
    for (let i = run.particles.length - 1; i >= 0; i--) {
      const p = run.particles[i];
      p.x += p.vx * scaledDt; p.y += p.vy * scaledDt;
      p.vx *= Math.pow(0.14, scaledDt); p.vy *= Math.pow(0.14, scaledDt);
      if (p.vrot) p.rot = (p.rot || 0) + p.vrot * scaledDt;
      p.life -= scaledDt * 2.4;
      if (p.life <= 0) run.particles.splice(i, 1);
    }
    for (let i = run.rings.length - 1; i >= 0; i--) {
      const r = run.rings[i];
      r.r += (r.maxR - r.r) * Math.min(1, scaledDt * 10);
      r.life -= scaledDt * 3.2;
      if (r.life <= 0) run.rings.splice(i, 1);
    }
    for (let i = run.floats.length - 1; i >= 0; i--) {
      const f = run.floats[i];
      f.y += f.vy * scaledDt;
      f.life -= scaledDt * 1.6;
      if (f.life <= 0) run.floats.splice(i, 1);
    }

    run.shake = Math.max(0, run.shake - dt * 20);
    updatePlayHud();
  }

  function finishRun(isManual = false) {
    if (run.ended) return;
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

    const gainedBits = Math.round(run.earnedBits);
    const gainedCores = Math.round(run.earnedCores);
    const gainedQuanta = Math.round(run.earnedQuanta);
    const gainedAstra = Math.round(run.earnedAstra);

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

    if (!isManual && RB.state.autoRedeploy && !run.challengeClearedNow && !run.unlockedNewSector) {
      scheduleAutoRedeploy(3000);
    }
  }

  function drawPoly(x, y, r, sides, rot) {
    c2d.beginPath();
    if (sides === 0) {
      c2d.arc(x, y, r, 0, Math.PI * 2);
    } else {
      for (let i = 0; i < sides; i++) {
        const a = rot + (Math.PI * 2 * i) / sides;
        const px = x + Math.cos(a) * r;
        const py = y + Math.sin(a) * r;
        if (i === 0) c2d.moveTo(px, py);
        else c2d.lineTo(px, py);
      }
      c2d.closePath();
    }
  }

  function drawRobot(r) {
    c2d.save();
    c2d.translate(r.x, r.y);

    // スナイパー照準ライン（狙っている敵が一目でわかる）
    if (r.role === "sniper" && r.target && r.target.hp > 0 && r.charge > 0.2) {
      c2d.strokeStyle = `rgba(163, 255, 71, ${Math.min(0.65, r.charge * 0.4)})`;
      c2d.lineWidth = 1.1;
      c2d.setLineDash([4, 5]);
      c2d.beginPath(); c2d.moveTo(0, 0); c2d.lineTo(r.target.x - r.x, r.target.y - r.y); c2d.stroke();
      c2d.setLineDash([]);
    }

    // 集結ホールド時のみ、控えめな極細シアンリンク弧
    if (r.buffed) {
      const ar = r.role === "titan" || r.role === "dreadnought" ? 26 : 16;
      c2d.strokeStyle = "rgba(125, 249, 255, 0.55)";
      c2d.lineWidth = 1.3;
      c2d.beginPath(); c2d.arc(0, 0, ar, run.clock * 3.5, run.clock * 3.5 + Math.PI * 0.6); c2d.stroke();
      c2d.beginPath(); c2d.arc(0, 0, ar, run.clock * 3.5 + Math.PI, run.clock * 3.5 + Math.PI * 1.6); c2d.stroke();
    }

    c2d.rotate(r.angle);
    c2d.translate(-r.recoil * 3.2, 0);

    // エンジン炎（控えめで自然な推力炎）
    const flame = (r.rushing ? 9 : 4.5) + Math.sin(r.bob * 2) * 1.5;
    const backX = r.role === "dreadnought" ? -20 : r.role === "titan" ? -18 : r.role === "carrier" ? -15 : -10;
    c2d.fillStyle = r.role === "berserker" ? "#f59e0b" : "#38bdf8";
    c2d.beginPath();
    c2d.moveTo(backX, -3); c2d.lineTo(backX - flame, 0); c2d.lineTo(backX, 3);
    c2d.closePath(); c2d.fill();

    if (r.role === "striker") {
      c2d.fillStyle = "#17324d"; c2d.strokeStyle = "#00e8ff"; c2d.lineWidth = 2;
      c2d.beginPath(); c2d.roundRect(-10, -9, 20, 18, 5); c2d.fill(); c2d.stroke();
      c2d.fillStyle = "#9befff"; c2d.fillRect(8, -6, 6, 3); c2d.fillRect(8, 3, 6, 3);
      c2d.fillStyle = "#00e8ff"; c2d.fillRect(2, -5, 4, 10);
    } else if (r.role === "sniper") {
      c2d.fillStyle = "#1d3317"; c2d.strokeStyle = "#a3ff47"; c2d.lineWidth = 2;
      c2d.beginPath(); c2d.moveTo(11, 0); c2d.lineTo(-10, -9); c2d.lineTo(-7, 0); c2d.lineTo(-10, 9); c2d.closePath(); c2d.fill(); c2d.stroke();
      c2d.fillStyle = "#d3ff9e"; c2d.fillRect(6, -1.8, 13, 3.6);
      c2d.fillStyle = "#a3ff47"; c2d.fillRect(-1, -3, 4, 6);
    } else if (r.role === "berserker") {
      c2d.fillStyle = "#33220e"; c2d.strokeStyle = "#f59e0b"; c2d.lineWidth = 2.1;
      c2d.beginPath(); c2d.roundRect(-10, -10, 19, 20, 4); c2d.fill(); c2d.stroke();
      c2d.strokeStyle = "#fde68a"; c2d.lineWidth = 2.6;
      c2d.beginPath(); c2d.moveTo(8, -11); c2d.lineTo(17, 0); c2d.lineTo(8, 11); c2d.stroke();
      c2d.fillStyle = "#f59e0b"; c2d.fillRect(1, -5, 4, 10);
    } else if (r.role === "missile") {
      c2d.fillStyle = "#36280d"; c2d.strokeStyle = "#ffbe3b"; c2d.lineWidth = 2.1;
      drawPoly(0, 0, 12.5, 6, 0); c2d.fill(); c2d.stroke();
      c2d.fillStyle = "#fb7185"; c2d.fillRect(-5, -13, 9, 4.5); c2d.fillRect(-5, 8.5, 9, 4.5);
      c2d.fillStyle = "#ffbe3b"; c2d.fillRect(3, -4, 4, 8);
    } else if (r.role === "sweeper") {
      // 小型菱形コレクター機
      c2d.fillStyle = "#142a44"; c2d.strokeStyle = "#70c8ff"; c2d.lineWidth = 1.7;
      c2d.beginPath();
      c2d.moveTo(9, 0); c2d.lineTo(0, -7); c2d.lineTo(-8, 0); c2d.lineTo(0, 7);
      c2d.closePath(); c2d.fill(); c2d.stroke();
      c2d.fillStyle = "#bfe8ff"; c2d.fillRect(1, -2, 3.5, 4);
    } else if (r.role === "carrier") {
      c2d.fillStyle = "#0e2b3d"; c2d.strokeStyle = "#5ceeff"; c2d.lineWidth = 2.2;
      c2d.beginPath(); c2d.roundRect(-15, -12, 28, 24, 5); c2d.fill(); c2d.stroke();
      c2d.fillStyle = "#b8f8ff"; c2d.fillRect(10, -7, 9, 3.5); c2d.fillRect(10, 3.5, 9, 3.5);
      c2d.fillStyle = "#38bdf8"; c2d.fillRect(-2, -6, 6, 12);
    } else if (r.role === "gravity") {
      // 重装ガトリング機：連装ヘビーキャノン搭載の角型重装メカ
      c2d.fillStyle = "#231238"; c2d.strokeStyle = "#c97aff"; c2d.lineWidth = 2.2;
      c2d.beginPath(); c2d.roundRect(-12, -11, 22, 22, 4); c2d.fill(); c2d.stroke();
      c2d.fillStyle = "#e9b8ff"; c2d.fillRect(9, -8, 10, 3.8); c2d.fillRect(9, 4.2, 10, 3.8);
      c2d.fillStyle = "#c97aff"; c2d.fillRect(-3, -5, 6, 10);
    } else if (r.role === "nova") {
      // ツインキャノン重装機：旧オレンジ丸玉を完全廃止→明確な双発ヘビーブラスター重メカ！
      c2d.fillStyle = "#102d34"; c2d.strokeStyle = "#38e8c8"; c2d.lineWidth = 2.2;
      c2d.beginPath();
      c2d.moveTo(12, -7); c2d.lineTo(-10, -12); c2d.lineTo(-13, 0); c2d.lineTo(-10, 12); c2d.lineTo(12, 7);
      c2d.closePath(); c2d.fill(); c2d.stroke();
      c2d.fillStyle = "#a7f3d0"; c2d.fillRect(9, -8.5, 11, 3.5); c2d.fillRect(9, 5, 11, 3.5);
      c2d.fillStyle = "#38e8c8"; c2d.fillRect(-1, -4.5, 6, 9);
    } else if (r.role === "titan") {
      // 決戦旗艦 OMEGA TITAN（角ばった大型戦艦シルエット）
      c2d.fillStyle = "#162436"; c2d.strokeStyle = "#7df9ff"; c2d.lineWidth = 2.6;
      c2d.beginPath();
      c2d.moveTo(22, 0); c2d.lineTo(8, -18); c2d.lineTo(-18, -15); c2d.lineTo(-14, 0); c2d.lineTo(-18, 15); c2d.lineTo(8, 18);
      c2d.closePath(); c2d.fill(); c2d.stroke();
      c2d.fillStyle = "#fb7185"; c2d.fillRect(-8, -19, 14, 5); c2d.fillRect(-8, 14, 14, 5);
      c2d.fillStyle = "#7df9ff"; c2d.fillRect(12, -4, 12, 8);
      c2d.fillStyle = "#e0f2fe"; c2d.fillRect(-2, -6, 8, 12);
    } else if (r.role === "dreadnought") {
      // 決戦母艦 SOLAR DREADNOUGHT
      c2d.fillStyle = "#261b08"; c2d.strokeStyle = "#ffe08a"; c2d.lineWidth = 2.8;
      c2d.beginPath();
      c2d.moveTo(26, 0); c2d.lineTo(10, -22); c2d.lineTo(-20, -17); c2d.lineTo(-15, 0); c2d.lineTo(-20, 17); c2d.lineTo(10, 22);
      c2d.closePath(); c2d.fill(); c2d.stroke();
      c2d.fillStyle = "#fef08a"; c2d.fillRect(14, -6, 12, 4); c2d.fillRect(14, 2, 12, 4);
      c2d.fillStyle = "#fff5cc"; c2d.fillRect(-2, -6, 9, 12);
    }

    c2d.restore();
  }

  function renderRun() {
    if (!run.active && !run.ended) return;
    const s = run.stats;
    c2d.save();

    c2d.fillStyle = s.sector.bg;
    c2d.fillRect(0, 0, run.viewW, run.viewH);
    c2d.scale(1 / run.worldScale, 1 / run.worldScale);

    if (run.shake > 0.2) {
      c2d.translate((Math.random() - 0.5) * run.shake, (Math.random() - 0.5) * run.shake);
    }

    // 静かな背景粒子
    c2d.fillStyle = s.sector.color;
    for (const st of run.stars) {
      c2d.globalAlpha = st.a;
      c2d.fillRect(st.x, st.y, st.sz, st.sz * 1.8);
    }
    c2d.globalAlpha = 1;

    // 落ち着いた背景グリッド
    c2d.strokeStyle = s.sector.grid;
    c2d.lineWidth = 1;
    const gStep = run.worldScale > 1.3 ? 68 : 48;
    for (let x = 0; x < run.w; x += gStep) {
      c2d.beginPath(); c2d.moveTo(x, 0); c2d.lineTo(x, run.h); c2d.stroke();
    }
    for (let y = 0; y < run.h; y += gStep) {
      c2d.beginPath(); c2d.moveTo(0, y); c2d.lineTo(run.w, y); c2d.stroke();
    }

    // 集結地点マーカー（静かな極細リング）
    if (run.rally && run.active && !(run.mouse.inside && run.mouse.down)) {
      const p = run.rally;
      c2d.strokeStyle = "rgba(110, 240, 255, 0.24)";
      c2d.lineWidth = 1.2;
      c2d.beginPath(); c2d.arc(p.x, p.y, 24, 0, Math.PI * 2); c2d.stroke();
    }

    // BOSS撃破／集結クリック時の控えめなリングのみ
    for (const r of run.rings) {
      c2d.strokeStyle = r.color;
      c2d.globalAlpha = Math.max(0, r.life * 0.6);
      c2d.lineWidth = r.lw || 1.5;
      if (r.sides && r.sides > 0) drawPoly(r.x, r.y, r.r, r.sides, 0);
      else { c2d.beginPath(); c2d.arc(r.x, r.y, r.r, 0, Math.PI * 2); }
      c2d.stroke();
    }
    c2d.globalAlpha = 1;

    // 資源の粒（見やすい小ダイヤ）
    for (const g of run.gems) {
      c2d.fillStyle = g.color;
      drawPoly(g.x, g.y, g.r, 4, Math.PI / 4);
      c2d.fill();
    }

    // 敵ノード（全白チカチカ完全廃止！落ち着いたダーク装甲＋明確な色縁＋HP連動の内部コア＋HPバー）
    for (const n of run.nodes) {
      const rad = n.r * n.scale;
      const col = n.color;

      c2d.fillStyle = "#0b1220";
      drawPoly(n.x, n.y, rad, n.sides, n.rot);
      c2d.fill();

      c2d.strokeStyle = col;
      c2d.lineWidth = n.type === "boss" ? 3.2 : (2.0 + n.flash * 1.1);
      c2d.stroke();

      // 内部エネルギー核（HP減少に合わせて静かに小さくなり、削り具合が一目でわかる）
      const hpRatio = Math.max(0.12, n.hp / n.maxHp);
      c2d.fillStyle = col;
      c2d.globalAlpha = 0.55 + n.flash * 0.25;
      drawPoly(n.x, n.y, rad * (0.28 + 0.34 * hpRatio), n.sides, -n.rot);
      c2d.fill();
      c2d.globalAlpha = 1;

      // シールド装甲枠（金属銀色のシャープな六角フレーム）
      if (n.shield > 0) {
        c2d.strokeStyle = "#cbd5e1";
        c2d.lineWidth = 1.9;
        drawPoly(n.x, n.y, rad + 4.5, 6, n.rot);
        c2d.stroke();
      }

      // BOSSマーカー
      if (n.type === "boss") {
        c2d.save();
        c2d.fillStyle = "#ff85c8";
        c2d.font = "800 11px monospace";
        c2d.textAlign = "center";
        c2d.fillText(n.spawnProtect > 0 ? "BOSS ARRIVING" : (n.isMegaBoss ? "OMEGA TITAN" : "BOSS"), n.x, n.y - rad - 10);
        c2d.restore();
      }

      // HPバー（削れた敵とBOSSは常にクッキリ表示）
      if (n.hp < n.maxHp || n.type === "boss") {
        const bw = n.r * 2.0;
        c2d.fillStyle = "rgba(0,0,0,0.75)";
        c2d.fillRect(n.x - bw / 2, n.y + n.r + 6, bw, n.type === "boss" ? 5 : 3);
        c2d.fillStyle = col;
        c2d.fillRect(n.x - bw / 2, n.y + n.r + 6, bw * Math.max(0, n.hp / n.maxHp), n.type === "boss" ? 5 : 3);
      }
    }

    // 射撃トレーサー・近接斬撃・スナイパーレール（1本ずつクッキリ視認）
    c2d.lineCap = "round";
    for (const b of run.beams) {
      const al = Math.max(0, b.life);
      c2d.globalAlpha = al;
      c2d.strokeStyle = b.color;
      c2d.lineWidth = Math.max(1.0, b.width * al);
      c2d.beginPath(); c2d.moveTo(b.x1, b.y1); c2d.lineTo(b.x2, b.y2); c2d.stroke();
      if (b.kind === "rail") {
        c2d.strokeStyle = "#ffffff";
        c2d.lineWidth = 0.8;
        c2d.beginPath(); c2d.moveTo(b.x1, b.y1); c2d.lineTo(b.x2, b.y2); c2d.stroke();
      }
    }
    c2d.globalAlpha = 1;

    // 弾＆追尾ミサイル（綺麗な直線弾道とミサイル軌跡）
    for (const p of run.projectiles) {
      const sp = Math.hypot(p.vx, p.vy) || 1;
      if (p.kind === "missile") {
        c2d.strokeStyle = p.color;
        c2d.globalAlpha = 0.45;
        c2d.lineWidth = 1.6;
        c2d.beginPath();
        c2d.moveTo(p.x - (p.vx / sp) * 13, p.y - (p.vy / sp) * 13);
        c2d.lineTo(p.x, p.y);
        c2d.stroke();
        c2d.globalAlpha = 1;
        c2d.fillStyle = "#ffffff";
        drawPoly(p.x, p.y, p.r * 0.9, 4, Math.atan2(p.vy, p.vx));
        c2d.fill();
      } else {
        const tx = p.x - (p.vx / sp) * 14, ty = p.y - (p.vy / sp) * 14;
        c2d.strokeStyle = p.color;
        c2d.lineWidth = p.r > 3.5 ? 2.4 : 1.9;
        c2d.beginPath(); c2d.moveTo(tx, ty); c2d.lineTo(p.x, p.y); c2d.stroke();
        c2d.fillStyle = "#ffffff";
        c2d.beginPath(); c2d.arc(p.x, p.y, 1.4, 0, Math.PI * 2); c2d.fill();
      }
    }

    // 撃破破片＆控えめスパーク
    for (const p of run.particles) {
      const al = Math.max(0, p.life);
      c2d.globalAlpha = al;
      if (p.kind === "shard") {
        c2d.save();
        c2d.translate(p.x, p.y);
        c2d.rotate(p.rot || 0);
        const sz = p.size * (0.5 + 0.5 * al);
        c2d.fillStyle = p.color;
        drawPoly(0, 0, sz, p.sides || 3, 0);
        c2d.fill();
        c2d.restore();
      } else {
        c2d.strokeStyle = p.color;
        c2d.lineWidth = 1.2;
        c2d.beginPath();
        c2d.moveTo(p.x, p.y);
        c2d.lineTo(p.x - p.vx * 0.035, p.y - p.vy * 0.035);
        c2d.stroke();
      }
    }
    c2d.globalAlpha = 1;

    // ロボット本体を最前面にクッキリ描画！
    for (const r of run.robots) drawRobot(r);

    // 司令官レティクル
    if (run.mouse.inside && run.active && !s.cMods.noCmd) {
      const mx = run.mouse.x, my = run.mouse.y;
      const isHold = run.mouse.down;

      c2d.strokeStyle = isHold ? "rgba(125, 249, 255, 0.42)" : "rgba(0, 232, 255, 0.2)";
      c2d.lineWidth = isHold ? 1.4 : 1.0;
      c2d.beginPath(); c2d.arc(mx, my, s.cmdRange, 0, Math.PI * 2); c2d.stroke();

      if (isHold) {
        c2d.save();
        c2d.translate(mx, my);
        c2d.rotate(run.clock * 1.1);
        const br = 22;
        c2d.strokeStyle = "rgba(180, 250, 255, 0.85)";
        c2d.lineWidth = 1.8;
        for (let q = 0; q < 4; q++) {
          c2d.rotate(Math.PI / 2);
          c2d.beginPath();
          c2d.moveTo(br - 6, -br); c2d.lineTo(br, -br); c2d.lineTo(br, -br + 6);
          c2d.stroke();
        }
        c2d.restore();

        c2d.fillStyle = "rgba(160, 248, 255, 0.85)";
        c2d.font = "800 11px monospace";
        c2d.textAlign = "center";
        c2d.fillText(window.RB.t("rallyLabel", { n: run.linkedCount || 0 }), mx, my + 38);
      }

      c2d.strokeStyle = "#ffffff";
      c2d.lineWidth = 1.4;
      const sz = isHold ? 8 : 6;
      c2d.beginPath();
      c2d.moveTo(mx - sz, my); c2d.lineTo(mx - 3, my);
      c2d.moveTo(mx + 3, my); c2d.lineTo(mx + sz, my);
      c2d.moveTo(mx, my - sz); c2d.lineTo(mx, my - 3);
      c2d.moveTo(mx, my + 3); c2d.lineTo(mx, my + sz);
      c2d.stroke();
    }

    // 重要フロートのみ（BOSS・WAVE・UNLOCK）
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
    const pct = Math.max(0, Math.min(100, (run.timeLeft / run.maxTime) * 100));
    document.getElementById("timer-fill").style.width = pct + "%";
    const fTag = run.feverLeft > 0 ? `  ·  OVERDRIVE ${run.feverLeft.toFixed(1)}s` : "";
    const wTag = run.wave > 1 ? `WAVE ${run.wave}  ·  ` : "";
    document.getElementById("timer-text").textContent = wTag + run.timeLeft.toFixed(1) + "s" + fTag;
    document.getElementById("hud-enemies").textContent = RB.fmt(run.nodes.length);
    document.getElementById("hud-kills").textContent = RB.fmt(run.kills);
    document.getElementById("hud-earned").textContent = "+" + RB.fmt(Math.round(run.earnedBits));
    document.getElementById("hud-combo").textContent = run.combo >= 3 ? `${run.combo} COMBO` : "";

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
    cancelAutoRedeploy,
    scheduleAutoRedeploy,
    updateRun,
    renderRun,
  };
})();
