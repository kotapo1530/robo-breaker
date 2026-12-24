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
    mouse: { x: 450, y: 270, inside: false, down: false },
    cmdFireTimer: 0,
    cmdOrbitalTimer: 0.4,
    rally: null,
    linkedCount: 0,
    feverLeft: 0,
    warningTimer: 0,
    stars: [],
    robots: [],
    nodes: [],
    gems: [],
    projectiles: [],
    beams: [],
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
      run.rally = { x: p.x, y: p.y, life: 1.2 };
      for (const r of run.robots) {
        if (r.role !== "sweeper") r.target = null;
      }
      run.rings.push({ x: p.x, y: p.y, r: run.stats.cmdAuraRadius * 1.1, maxR: 16, color: "#7df9ff", life: 0.9 });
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
    if (run.particles.length >= 260) return;
    run.particles.push(p);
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
    run.cmdFireTimer = 0;
    run.cmdOrbitalTimer = 0.4;
    run.mouse.x = run.w / 2;
    run.mouse.y = run.h / 2;
    run.mouse.down = false;
    run.rally = null;
    run.linkedCount = 0;
    run.feverLeft = s.startFeverSec;
    run.warningTimer = 0;

    run.robots = [];
    run.nodes = [];
    run.gems = [];
    run.projectiles = [];
    run.beams = [];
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
    if (count("nova") > 0) chips.push(`<span class="unit-chip" style="color:#ff944d;">${ic("nova")} ×${count("nova")}</span>`);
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
      const r = Math.random();
      let acc = 0;
      if (s.feverChance > 0 && r < (acc += s.feverChance)) type = "fever";
      else if (s.juggernautChance > 0 && r < (acc += s.juggernautChance)) type = "juggernaut";
      else if (s.healerChance > 0 && r < (acc += s.healerChance)) type = "healer";
      else if (s.phantomChance > 0 && r < (acc += s.phantomChance)) type = "phantom";
      else if (s.runnerChance > 0 && r < (acc += s.runnerChance)) type = "runner";
      else if (s.bombChance > 0 && r < (acc += s.bombChance)) type = "bomb";
      else if (s.shieldChance > 0 && r < (acc += s.shieldChance)) type = "shield";
      else if (s.coreNodeChance > 0 && r < (acc += s.coreNodeChance)) type = "core";
      else if (r < (acc += s.goldChance)) type = "gold";
      else if (r < (acc += s.splitChance)) type = "split";
      else if (s.swarmLv > 0 && Math.random() < 0.38) type = "mini";
    }

    const pad = 46;
    let x = pos ? pos.x : pad + Math.random() * (run.w - pad * 2);
    let y = pos ? pos.y : pad + Math.random() * (run.h - pad * 2);

    if (!pos && run.nodes.length < 10 && Math.hypot(x - run.w / 2, y - run.h / 2) < 95) {
      const a = Math.random() * Math.PI * 2;
      x = Math.max(pad, Math.min(run.w - pad, run.w / 2 + Math.cos(a) * 200));
      y = Math.max(pad, Math.min(run.h - pad, run.h / 2 + Math.sin(a) * 150));
    }

    const hpScale = s.hpMultTotal;
    const shScale = hpScale * s.shieldMultTotal;
    const isMegaBoss = type === "boss" && s.sector.gimmicks.megaTitan;
    const defs = {
      mini:       { r: 10, hp: 2.2,  sh: 0,  color: "#ff5c7a", bits: 2,   cores: 0, sides: 0 },
      normal:     { r: 15, hp: 3.6,  sh: 0,  color: "#ff3b63", bits: 3,   cores: 0, sides: 0 },
      split:      { r: 21, hp: 9.5,  sh: 0,  color: "#22e698", bits: 7,   cores: 0, sides: 8 },
      gold:       { r: 19, hp: 13.0, sh: 0,  color: "#ffbe3b", bits: 15,  cores: 0, sides: 4 },
      runner:     { r: 16, hp: 11.0, sh: 0,  color: "#ffe055", bits: 36,  cores: 0, sides: 3 },
      shield:     { r: 21, hp: 13.0, sh: 18, color: "#38b6ff", bits: 22,  cores: 0, sides: 6 },
      bomb:       { r: 18, hp: 7.5,  sh: 0,  color: "#ff6b2b", bits: 11,  cores: 0, sides: 0 },
      healer:     { r: 19, hp: 12.0, sh: 0,  color: "#38f294", bits: 24,  cores: 0, sides: 4 },
      phantom:    { r: 17, hp: 10.5, sh: 0,  color: "#a78bfa", bits: 28,  cores: 0, sides: 4 },
      juggernaut: { r: 29, hp: 36.0, sh: 34, color: "#fb923c", bits: 68,  cores: 2, sides: 8 },
      fever:      { r: 21, hp: 9.0,  sh: 0,  color: "#ff66e5", bits: 20,  cores: 0, sides: 5 },
      core:       { r: 20, hp: 16.0, sh: 0,  color: "#c45aff", bits: 10,  cores: 1, sides: 4 },
      boss: {
        r: isMegaBoss ? 56 : 42,
        hp: isMegaBoss ? 260 : 125,
        sh: s.sector.id >= 2 ? (isMegaBoss ? 140 : 52) : 0,
        color: isMegaBoss ? "#ff2a85" : "#ff4db8",
        bits: isMegaBoss ? 320 : 130,
        cores: isMegaBoss ? 10 : 5,
        sides: isMegaBoss ? 8 : 6,
      },
    };
    const d = defs[type];
    run.nodes.push({
      type, x, y,
      vx: (Math.random() - 0.5) * (type === "mini" ? 65 : 34),
      vy: (Math.random() - 0.5) * (type === "mini" ? 65 : 34),
      r: d.r,
      hp: d.hp * hpScale,
      maxHp: d.hp * hpScale,
      shield: d.sh * shScale,
      maxShield: d.sh * shScale,
      color: d.color,
      bits: d.bits,
      cores: d.cores,
      sides: d.sides,
      isMegaBoss,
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
    run.rings.push({ x: cx, y: cy, r: 95, maxR: 12, color: s.sector.color, life: 0.85 });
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
    if (!node || node.hp <= 0) return;
    const s = run.stats;
    let dmg = amount;
    let isCrit = false;

    if (node.type === "boss" || node.type === "juggernaut" || node.shield > 0) {
      dmg *= s.shieldPierceMult;
    }

    if (allowCrit && s.critChance > 0 && Math.random() < s.critChance) {
      isCrit = true;
      dmg *= s.critMult;
      if (run.rings.length < 48) {
        run.rings.push({ x: node.x, y: node.y, r: node.r, maxR: 58, color: "#ffbe3b", life: 0.9 });
      }
    }

    // シールド優先吸収
    if (node.shield > 0) {
      node.shield -= dmg;
      if (node.shield <= 0) {
        const overflow = -node.shield;
        node.shield = 0;
        node.hp -= overflow;
        run.rings.push({ x: node.x, y: node.y, r: node.r + 6, maxR: node.r + 36, color: "#5ceeff", life: 0.9 });
      }
    } else {
      node.hp -= dmg;
    }

    node.flash = 1;
    node.scale = 1.18;

    const dx = node.x - fromX, dy = node.y - fromY;
    const dist = Math.hypot(dx, dy) || 1;
    const kb = node.type === "boss" ? 8 : 48;
    node.vx += (dx / dist) * kb;
    node.vy += (dy / dist) * kb;

    if (run.floats.length < 36) {
      run.floats.push({
        x: node.x + (Math.random() - 0.5) * 14,
        y: node.y - node.r * 0.6,
        vy: -38,
        text: isCrit ? window.RB.fmt(dmg) + "!" : (dmg < 10 ? dmg.toFixed(1) : window.RB.fmt(dmg)),
        color: isCrit ? "#ffbe3b" : "#e8f2ff",
        size: isCrit ? 14 : 10,
        life: 0.95,
      });
    }

    // 電撃チェイン（分岐サンダーストーム対応）
    if (allowChain && s.chainCount > 0) {
      const targets = run.nodes
        .filter(n => n !== node && n.hp > 0 && Math.hypot(n.x - node.x, n.y - node.y) < 135)
        .sort((a, b) => Math.hypot(a.x - node.x, a.y - node.y) - Math.hypot(b.x - node.x, b.y - node.y))
        .slice(0, s.chainCount);
      for (const t of targets) {
        run.beams.push({ x1: node.x, y1: node.y, x2: t.x, y2: t.y, color: "#7df9ff", life: 0.95, width: 2 });
        damageNode(t, amount * 0.55 * s.chainDmgMult, node.x, node.y, false, false);
        if (s.forkChainLv > 0) {
          const forks = run.nodes
            .filter(f => f !== node && f !== t && f.hp > 0 && Math.hypot(f.x - t.x, f.y - t.y) < 120)
            .slice(0, s.forkChainLv * 2);
          for (const fk of forks) {
            run.beams.push({ x1: t.x, y1: t.y, x2: fk.x, y2: fk.y, color: "#b3f7ff", life: 0.8, width: 1.5 });
            damageNode(fk, amount * 0.35 * s.chainDmgMult, t.x, t.y, false, false);
          }
        }
      }
    }

    // ファントム敵：ダメージ時にクールダウンが空いていればテレポート回避！
    if (node.type === "phantom" && node.hp > 0 && node.blinkCd <= 0) {
      node.blinkCd = 2.1;
      run.rings.push({ x: node.x, y: node.y, r: 8, maxR: 32, color: "#a78bfa", life: 0.7 });
      const ang = Math.random() * Math.PI * 2;
      const distJump = 95 + Math.random() * 85;
      node.x = Math.max(40, Math.min(run.w - 40, node.x + Math.cos(ang) * distJump));
      node.y = Math.max(40, Math.min(run.h - 40, node.y + Math.sin(ang) * distJump));
      run.rings.push({ x: node.x, y: node.y, r: 28, maxR: 8, color: "#a78bfa", life: 0.7 });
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

    // FEVERプリズム撃破
    if (node.type === "fever") {
      run.feverLeft = Math.max(run.feverLeft, s.feverDuration);
      RB.state.fevers = (RB.state.fevers || 0) + 1;
      arenaFrame.classList.add("fever");
      RB.Audio.clear();
      RB.Audio.setMode(true, true);
      run.rings.push({ x: node.x, y: node.y, r: 20, maxR: 270, color: "#ffdf6b", life: 1.2 });
      run.floats.push({ x: node.x, y: node.y - 18, vy: -28, text: "FEVER TIME!!", color: "#ffdf6b", size: 18, life: 1.5 });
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

    // 爆弾コア敵：周囲165pxの敵を巻き込む超大連鎖爆破！
    if (node.type === "bomb") {
      const bRad = 165 * s.blastScale;
      run.rings.push({ x: node.x, y: node.y, r: 16, maxR: bRad, color: "#ff6b2b", life: 1.1 });
      if (RB.state.shake) run.shake = Math.min(3.5, Math.max(run.shake, 2.4));
      for (const o of run.nodes) {
        if (o !== node && o.hp > 0 && Math.hypot(o.x - node.x, o.y - node.y) <= bRad + o.r) {
          damageNode(o, 12 * s.sector.hpMult * s.bombPowerMult * s.blastDmgMult, node.x, node.y, false, true);
        }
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

    // 連鎖ノヴァ誘爆
    if (node.novaChain > 0) {
      const nRad = (96 + s.novaSuperLv * 24) * s.blastScale;
      run.rings.push({ x: node.x, y: node.y, r: 12, maxR: nRad, color: "#ff944d", life: 1 });
      for (const o of run.nodes) {
        if (o !== node && o.hp > 0 && Math.hypot(o.x - node.x, o.y - node.y) <= nRad + o.r) {
          o.novaChain = Math.max(o.novaChain, node.novaChain - 1);
          damageNode(o, 3.0 * s.atkMult * s.blastDmgMult, node.x, node.y, false, false);
        }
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
        run.floats.push({
          x: node.x, y: node.y - 34, vy: -22,
          text: `SECTOR ${curSec + 2} UNLOCKED!`,
          color: "#38f294", size: 17, life: 1.8,
        });
      }
      if (s.sector.quantaDrop > 0 && s.bossQuantaLv > 0) {
        const qGain = Math.max(1, Math.round(s.sector.quantaDrop * s.bossQuantaLv * s.quantaMult));
        run.earnedQuanta += qGain;
        run.floats.push({ x: node.x, y: node.y + 18, vy: -30, text: `+${RB.fmt(qGain)} QUANTA`, color: "#4cf5ff", size: 15, life: 1.5 });
      }
      if (s.sector.astraDrop > 0 && RB.state.ascensions >= 1) {
        const aGain = Math.max(1, Math.round(s.sector.astraDrop * s.bossAstraMult * s.astraMult));
        run.earnedAstra += aGain;
        run.floats.push({ x: node.x, y: node.y + 34, vy: -26, text: `+${RB.fmt(aGain)} ASTRA`, color: "#ffe08a", size: 15, life: 1.5 });
      }
    }

    const isBig = node.type === "boss" || node.type === "core" || node.type === "gold" || node.type === "runner" || node.type === "fever";
    RB.Audio.boom(node.type === "boss");

    if (run.rings.length < 48) {
      run.rings.push({
        x: node.x, y: node.y, r: node.r * 0.7,
        maxR: node.type === "boss" ? 160 : node.r * 2.5,
        color: node.color, life: 0.95,
      });
    }

    const pCount = node.type === "boss" ? 30 : isBig ? 10 : 5;
    for (let i = 0; i < pCount; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 65 + Math.random() * (node.type === "boss" ? 230 : 130);
      addParticle({
        x: node.x, y: node.y,
        vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd,
        size: 3 + Math.random() * (node.type === "boss" ? 5 : 3),
        color: node.color, life: 0.9,
      });
    }

    // 報酬計算
    const feverMult = run.feverLeft > 0 ? s.feverLootMult : 1.0;
    const comboMult = 1 + Math.min(s.comboBonusCap, run.combo * s.comboBonusPerHit);
    let specialMult = 1;
    if (node.type === "gold" || node.type === "runner") specialMult *= s.rarePayoutMult;
    if (node.type === "boss") specialMult *= s.bossLootMult * s.eliteBountyMult;
    if (node.type === "shield" || node.type === "bomb" || node.type === "juggernaut" || node.type === "healer" || node.type === "phantom") specialMult *= s.eliteBountyMult;

    let jackpot = false;
    if (s.jackpotChance > 0 && Math.random() < s.jackpotChance) {
      jackpot = true;
      specialMult *= 10;
      run.floats.push({ x: node.x, y: node.y - 14, vy: -46, text: "JACKPOT x10!", color: "#ffdf6b", size: 15, life: 1.2 });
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
          x: node.x, y: node.y,
          vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd,
          val: perGem,
          r: (node.type === "gold" || node.type === "runner" || jackpot) ? 5.8 : 4.5,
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
      if (d < bestScore) { bestScore = d; best = n; }
    }
    return best;
  }

  function updateRobots(dt) {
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
      // 見た目の連射速度は最大3.2倍に抑え、超過分の速度強化はすべて追加ダメージへ変換！
      const rawRate = s.spdMult * spdBuff;
      const visualRate = Math.min(3.2, rawRate);
      const speedOverflowDmg = rawRate > 3.2 ? rawRate / 3.2 : 1;
      dmgBuff *= speedOverflowDmg;
      const fireDrain = visualRate / Math.max(0.5, s.spdMult);
      r.cd -= dt * fireDrain;
      r.cd2 -= dt * fireDrain;

      // 攻撃の連射速度はspdMultそのまま維持しつつ、機体の飛行速度は目で追える上品な上限にソフトキャップ
      const flightMult = Math.min(1.55, 1 + Math.log1p(Math.max(0, s.spdMult * spdBuff - 1)) * 0.24);
      const sweeperFlightMult = Math.min(1.8, 1 + Math.log1p(Math.max(0, s.spdMult * s.sweeperSpdMult - 1)) * 0.28);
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
            if (dist < 200 && r.cd <= 0) {
              r.cd = 0.78 / s.spdMult;
              r.recoil = 1;
              RB.Audio.shot("striker");
              const bullets = 1 + s.salvoLv;
              for (let b = 0; b < bullets; b++) {
                const a = aimAngle + (b - (bullets - 1) / 2) * 0.14;
                run.projectiles.push({
                  kind: "bolt",
                  x: r.x + Math.cos(a) * 12, y: r.y + Math.sin(a) * 12,
                  vx: Math.cos(a) * 470, vy: Math.sin(a) * 470,
                  dmg: 1.08 * s.atkMult * dmgBuff,
                  color: r.buffed ? "#8cf7ff" : "#00e8ff",
                  r: r.buffed ? 4.0 : 3.4, life: 0.72,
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
            if (dist < 450) {
              r.charge += dt * visualRate;
              if (r.charge >= 1.65) {
                r.charge = 0;
                r.recoil = 1.4;
                RB.Audio.shot("sniper");
                const dmg = 4.8 * s.atkMult * dmgBuff * (1 + s.sniperPierce * 0.7);
                const len = s.sniperPierce > 0 ? 540 : dist + 14;
                const ex = r.x + Math.cos(aimAngle) * len;
                const ey = r.y + Math.sin(aimAngle) * len;
                run.beams.push({ x1: r.x, y1: r.y, x2: ex, y2: ey, color: r.buffed ? "#ffef78" : "#a3ff47", life: 1, width: r.buffed ? 6 : 4.5 });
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
                if (s.railAftershockLv > 0) {
                  const blasts = 2 + s.railAftershockLv * 2;
                  for (let b = 1; b <= blasts; b++) {
                    const frac = b / (blasts + 1);
                    run.delayedBlasts.push({
                      x: r.x + Math.cos(aimAngle) * len * frac,
                      y: r.y + Math.sin(aimAngle) * len * frac,
                      timer: b * 0.1,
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
              r.cd = 0.58 / s.spdMult;
              r.recoil = 1.2;
              RB.Audio.shot("berserk");
              const dmg = 2.6 * s.atkMult * dmgBuff;
              damageNode(t, dmg, r.x, r.y);
              r.vx = -(dx / dist) * 78;
              r.vy = -(dy / dist) * 78;

              if (s.berserkAuraLv > 0) {
                const rad = (68 + s.berserkAuraLv * 24) * s.blastScale;
                run.rings.push({ x: t.x, y: t.y, r: 12, maxR: rad, color: "#ff7a2e", life: 0.95 });
                for (const o of run.nodes) {
                  if (o !== t && o.hp > 0 && Math.hypot(o.x - t.x, o.y - t.y) <= rad) {
                    damageNode(o, dmg * 0.65 * s.blastDmgMult, t.x, t.y, false, false);
                  }
                }
              }
              if (s.warpBladeLv > 0 && t.hp <= 0) {
                let cx = r.x, cy = r.y;
                for (let w = 0; w < s.warpBladeLv * 2; w++) {
                  const nxt = run.nodes.find(o => o.hp > 0 && Math.hypot(o.x - cx, o.y - cy) < 230);
                  if (!nxt) break;
                  run.beams.push({ x1: cx, y1: cy, x2: nxt.x, y2: nxt.y, color: "#ff9944", life: 0.95, width: 3.5 });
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
            if (dist < 390 && r.cd <= 0) {
              r.cd = 1.85 / s.spdMult;
              r.recoil = 1.1;
              RB.Audio.shot("missile");
              const count = 2 + s.salvoLv * 2;
              for (let m = 0; m < count; m++) {
                const a = aimAngle + (Math.random() - 0.5) * 1.4;
                run.projectiles.push({
                  kind: "missile",
                  x: r.x, y: r.y,
                  vx: Math.cos(a) * 195, vy: Math.sin(a) * 195,
                  dmg: 2.35 * s.atkMult * dmgBuff * s.blastDmgMult,
                  blastR: 60 * s.blastScale,
                  color: "#ffbe3b", r: 4.5, target: t, life: 2.2,
                });
              }
            }
          } else if (r.role === "carrier") {
            if (!mustRush) {
              const ideal = 210;
              const moveSpd = 66 * flightMult;
              const dir = dist > ideal + 30 ? 1 : dist < ideal - 35 ? -0.45 : 0;
              r.vx += ((dx / dist) * moveSpd * dir - r.vx) * Math.min(1, dt * 3);
              r.vy += ((dy / dist) * moveSpd * dir - r.vy) * Math.min(1, dt * 3);
            }
            if (dist < 470 && r.cd <= 0) {
              r.cd = 2.65 / s.spdMult;
              r.recoil = 1.3;
              RB.Audio.shot("sweep");
              const dmg = 2.5 * s.atkMult * dmgBuff * (1 + s.carrierTwinLv * 0.6);
              const col = r.buffed ? "#ffef78" : "#5ceeff";
              run.sweeps.push({
                owner: r, angle: aimAngle - 0.68, endAngle: aimAngle + 0.68,
                len: 440 + s.carrierTwinLv * 55, dmg, tick: 0, life: 0.95, maxLife: 0.95, color: col,
              });
              if (s.carrierTwinLv > 0) {
                run.sweeps.push({
                  owner: r, angle: aimAngle + 0.68, endAngle: aimAngle - 0.68,
                  len: 440 + s.carrierTwinLv * 55, dmg, tick: 0, life: 0.95, maxLife: 0.95, color: "#00e8ff",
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
            if (dist < 390 && r.cd <= 0) {
              r.cd = 3.2 / s.spdMult;
              r.recoil = 1.2;
              RB.Audio.shot("gravity");
              run.beams.push({ x1: r.x, y1: r.y, x2: t.x, y2: t.y, color: "#d470ff", life: 1, width: 4 });
              run.wells.push({
                x: t.x, y: t.y, r: 190 * s.blastScale * s.gravityRadMult,
                dmg: 1.55 * s.atkMult * dmgBuff,
                tick: 0, life: 3.1 * s.gravityDurMult, maxLife: 3.1 * s.gravityDurMult,
                collapseLv: s.gravityCollapseLv,
              });
            }
          } else if (r.role === "nova") {
            if (!mustRush) {
              const moveSpd = 135 * flightMult;
              r.vx += ((dx / dist) * moveSpd - r.vx) * Math.min(1, dt * 4.6);
              r.vy += ((dy / dist) * moveSpd - r.vy) * Math.min(1, dt * 4.6);
            }
            if (dist < 84 && r.cd <= 0) {
              r.cd = 1.75 / s.spdMult;
              r.recoil = 1.4;
              RB.Audio.shot("nova");
              const rad = (135 + s.novaSuperLv * 24) * s.blastScale;
              run.rings.push({ x: r.x, y: r.y, r: 14, maxR: rad, color: "#ff944d", life: 1.05 });
              if (RB.state.shake) run.shake = Math.min(3.2, Math.max(run.shake, 1.6));
              for (const o of run.nodes) {
                if (o.hp > 0 && Math.hypot(o.x - r.x, o.y - r.y) <= rad + o.r) {
                  o.novaChain = Math.max(o.novaChain, 2 + s.novaSuperLv);
                  damageNode(o, 4.3 * s.atkMult * dmgBuff * s.blastDmgMult, r.x, r.y, false, true);
                }
              }
              r.target = null;
            }
          } else if (r.role === "titan") {
            // 究極決戦機 OMEGA TITAN：重厚な巡航速度＋極太レーザー＋ホーミング弾幕！
            if (!mustRush) {
              const ideal = 175;
              const moveSpd = 62 * flightMult;
              const dir = dist > ideal + 25 ? 1 : dist < ideal - 30 ? -0.35 : 0;
              r.vx += ((dx / dist) * moveSpd * dir - r.vx) * Math.min(1, dt * 2.8);
              r.vy += ((dy / dist) * moveSpd * dir - r.vy) * Math.min(1, dt * 2.8);
            }
            const titanMult = Math.max(1, s.titans) * s.titanSynergyMult;
            if (dist < 480 && r.cd <= 0) {
              r.cd = 1.15 / (s.spdMult * (s.titanSynergyMult > 1.5 ? 1.4 : 1));
              r.recoil = 1.3;
              RB.Audio.shot("sweep");
              run.sweeps.push({
                owner: r, angle: aimAngle - 0.55, endAngle: aimAngle + 0.55,
                len: 480, dmg: 5.5 * s.atkMult * dmgBuff * titanMult,
                tick: 0, life: 0.72, maxLife: 0.72, color: "#7df9ff",
              });
            }
            if (dist < 460 && r.cd2 <= 0) {
              r.cd2 = 0.85 / (s.spdMult * (s.titanSynergyMult > 1.5 ? 1.4 : 1));
              RB.Audio.shot("missile");
              for (let m = 0; m < 4; m++) {
                const a = aimAngle + (Math.random() - 0.5) * 1.6;
                run.projectiles.push({
                  kind: "missile",
                  x: r.x, y: r.y,
                  vx: Math.cos(a) * 230, vy: Math.sin(a) * 230,
                  dmg: 4.4 * s.atkMult * dmgBuff * titanMult * s.blastDmgMult,
                  blastR: 78 * s.blastScale,
                  color: "#7df9ff", r: 5.2, target: t, life: 2.2,
                });
              }
            }
          } else if (r.role === "dreadnought") {
            // 第2合体母艦 SOLAR DREADNOUGHT：堂々たる旗艦速度＋3方向極太レーザー＋太陽ノヴァ！
            if (!mustRush) {
              const ideal = 195;
              const moveSpd = 56 * flightMult;
              const dir = dist > ideal + 25 ? 1 : dist < ideal - 30 ? -0.3 : 0;
              r.vx += ((dx / dist) * moveSpd * dir - r.vx) * Math.min(1, dt * 2.5);
              r.vy += ((dy / dist) * moveSpd * dir - r.vy) * Math.min(1, dt * 2.5);
            }
            const dMult = Math.max(1, s.dreadnoughts) * s.titanSynergyMult * 2.2;
            if (dist < 560 && r.cd <= 0) {
              r.cd = 1.35 / s.spdMult;
              r.recoil = 1.4;
              RB.Audio.shot("sweep");
              [-0.45, 0, 0.45].forEach(off => {
                run.sweeps.push({
                  owner: r, angle: aimAngle + off - 0.38, endAngle: aimAngle + off + 0.38,
                  len: 540, dmg: 6.5 * s.atkMult * dmgBuff * dMult,
                  tick: 0, life: 0.78, maxLife: 0.78, color: "#ffe08a",
                });
              });
            }
            if (dist < 420 && r.cd2 <= 0) {
              r.cd2 = 1.5 / s.spdMult;
              RB.Audio.shot("nova");
              const nRad = 180 * s.blastScale;
              run.rings.push({ x: t.x, y: t.y, r: 18, maxR: nRad, color: "#ffe08a", life: 1.1 });
              for (const o of run.nodes) {
                if (o.hp > 0 && Math.hypot(o.x - t.x, o.y - t.y) <= nRad + o.r) {
                  o.novaChain = Math.max(o.novaChain, 3);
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
        }
      }

      r.x = Math.max(20, Math.min(run.w - 20, r.x + r.vx * dt));
      r.y = Math.max(20, Math.min(run.h - 20, r.y + r.vy * dt));
    }

    // ロボ同士の軽い反発
    for (let i = 0; i < run.robots.length; i++) {
      for (let j = i + 1; j < run.robots.length; j++) {
        const a = run.robots[i], b = run.robots[j];
        const dx = b.x - a.x, dy = b.y - a.y;
        const d = Math.hypot(dx, dy) || 0.1;
        if (d < 28) {
          const p = (28 - d) * 4 * dt;
          a.x -= (dx / d) * p; a.y -= (dy / d) * p;
          b.x += (dx / d) * p; b.y += (dy / d) * p;
        }
      }
    }
  }

  function updateRun(dt) {
    if (!run.active) return;
    const RB = window.RB;

    if (run.hitstop > 0) {
      run.hitstop -= dt;
      return;
    }

    const scaledDt = dt * RB.state.speed;
    run.clock += scaledDt;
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
      finishRun();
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
          .filter(n => n.hp > 0 && Math.hypot(n.x - run.mouse.x, n.y - run.mouse.y) <= s.cmdRange + n.r)
          .sort((a, b) => Math.hypot(a.x - run.mouse.x, a.y - run.mouse.y) - Math.hypot(b.x - run.mouse.x, b.y - run.mouse.y))
          .slice(0, s.cmdMultiLock);
        if (targets.length > 0) {
          run.cmdFireTimer = 1 / rate;
          RB.Audio.shot("striker");
          for (const t of targets) {
            run.beams.push({
              x1: run.mouse.x, y1: run.mouse.y, x2: t.x, y2: t.y,
              color: run.mouse.down ? "#9cf8ff" : "#e8f8ff",
              life: 1, width: run.mouse.down ? 3.2 : 2.2,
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
          for (let ex = 0; ex < s.cmdApocLv * 2; ex++) {
            const ang = (Math.PI * 2 * ex) / (s.cmdApocLv * 2) + run.clock;
            strikes.push({
              x: Math.max(40, Math.min(run.w - 40, run.mouse.x + Math.cos(ang) * 145)),
              y: Math.max(40, Math.min(run.h - 40, run.mouse.y + Math.sin(ang) * 145)),
            });
          }
          const orad = (135 + s.cmdOrbitalLv * 25) * s.blastScale * s.cmdOrbitalRadMult;
          RB.Audio.shot("orbital");
          if (RB.state.shake) run.shake = Math.min(3.8, Math.max(run.shake, 3.0));
          for (const stPos of strikes) {
            run.orbitals.push({ x: stPos.x, y: stPos.y, r: orad, life: 0.5, maxLife: 0.5 });
            run.rings.push({ x: stPos.x, y: stPos.y, r: 16, maxR: orad, color: "#7df9ff", life: 1.0 });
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
          run.rings.push({ x: w.x, y: w.y, r: 22, maxR: rad, color: "#e879f9", life: 1.1 });
          RB.Audio.shot("nova");
          for (const n of run.nodes) {
            if (n.hp > 0 && Math.hypot(n.x - w.x, n.y - w.y) <= rad + n.r) {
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

    // 時間差爆破
    for (let i = run.delayedBlasts.length - 1; i >= 0; i--) {
      const db = run.delayedBlasts[i];
      db.timer -= scaledDt;
      if (db.timer <= 0) {
        run.rings.push({ x: db.x, y: db.y, r: 8, maxR: db.rad, color: db.color, life: 0.9 });
        for (const n of run.nodes) {
          if (n.hp > 0 && Math.hypot(n.x - db.x, n.y - db.y) <= db.rad + n.r) {
            damageNode(n, db.dmg, db.x, db.y, false, false);
          }
        }
        run.delayedBlasts.splice(i, 1);
      }
    }

    for (let i = run.orbitals.length - 1; i >= 0; i--) {
      run.orbitals[i].life -= scaledDt;
      if (run.orbitals[i].life <= 0) run.orbitals.splice(i, 1);
    }

    // 弾・ミサイル
    for (let i = run.projectiles.length - 1; i >= 0; i--) {
      const p = run.projectiles[i];
      p.life -= scaledDt;
      if (p.life <= 0) { run.projectiles.splice(i, 1); continue; }
      if (p.kind === "missile") {
        if (!p.target || p.target.hp <= 0) {
          p.target = run.nodes[Math.floor(Math.random() * run.nodes.length)] || null;
        }
        if (p.target) {
          const dx = p.target.x - p.x, dy = p.target.y - p.y;
          const d = Math.hypot(dx, dy) || 1;
          p.vx += (dx / d) * 700 * scaledDt;
          p.vy += (dy / d) * 700 * scaledDt;
          const curS = Math.hypot(p.vx, p.vy) || 1;
          if (curS > 335) { p.vx = (p.vx / curS) * 335; p.vy = (p.vy / curS) * 335; }
        }
        if (Math.random() < 0.35) addParticle({ x: p.x, y: p.y, vx: 0, vy: 0, size: 2.4, color: p.color, life: 0.4 });
      }
      p.x += p.vx * scaledDt;
      p.y += p.vy * scaledDt;

      let hit = false;
      for (const n of run.nodes) {
        if (n.hp <= 0) continue;
        if (Math.hypot(n.x - p.x, n.y - p.y) <= n.r + p.r + 3) {
          hit = true;
          if (p.kind === "missile") {
            run.rings.push({ x: p.x, y: p.y, r: 8, maxR: p.blastR, color: p.color, life: 0.9 });
            for (const o of run.nodes) {
              if (o.hp > 0 && Math.hypot(o.x - p.x, o.y - p.y) <= p.blastR + o.r) {
                damageNode(o, p.dmg, p.x, p.y);
              }
            }
          } else {
            damageNode(n, p.dmg, p.x, p.y);
          }
          break;
        }
      }
      if (hit || p.x < 0 || p.x > run.w || p.y < 0 || p.y > run.h) run.projectiles.splice(i, 1);
    }

    // 敵ノード移動＆特殊AI（逃走トレジャー敵、BOSSノックバック）
    for (let i = run.nodes.length - 1; i >= 0; i--) {
      const n = run.nodes[i];
      if (n.hp <= 0) { run.nodes.splice(i, 1); continue; }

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
          run.rings.push({ x: n.x, y: n.y, r: n.r, maxR: 155, color: "#38f294", life: 0.75 });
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
          run.rings.push({ x: n.x, y: n.y, r: n.r, maxR: 145, color: "#ff4db8", life: 1 });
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
            const push = (minD - dist) * 2.4 * scaledDt;
            a.x -= (dx / dist) * push; a.y -= (dy / dist) * push;
            b.x += (dx / dist) * push; b.y += (dy / dist) * push;
          }
        }
      }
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
        g.vx += (dx / d) * pullForce * scaledDt * 3;
        g.vy += (dy / d) * pullForce * scaledDt * 3;
        if (d < 24) {
          if (g.kind === "bits") run.earnedBits += g.val;
          else run.earnedCores += g.val;
          RB.Audio.pickup(g.kind === "cores");
          run.gems.splice(i, 1);
          continue;
        }
      }
      g.x += g.vx * scaledDt;
      g.y += g.vy * scaledDt;
      g.vx *= Math.pow(0.18, scaledDt);
      g.vy *= Math.pow(0.18, scaledDt);
    }

    for (let i = run.beams.length - 1; i >= 0; i--) {
      run.beams[i].life -= scaledDt * 8;
      if (run.beams[i].life <= 0) run.beams.splice(i, 1);
    }
    for (let i = run.particles.length - 1; i >= 0; i--) {
      const p = run.particles[i];
      p.x += p.vx * scaledDt; p.y += p.vy * scaledDt;
      p.vx *= Math.pow(0.14, scaledDt); p.vy *= Math.pow(0.14, scaledDt);
      p.life -= scaledDt * 2.5;
      if (p.life <= 0) run.particles.splice(i, 1);
    }
    for (let i = run.rings.length - 1; i >= 0; i--) {
      const r = run.rings[i];
      r.r += (r.maxR - r.r) * Math.min(1, scaledDt * 11);
      r.life -= scaledDt * 3.2;
      if (r.life <= 0) run.rings.splice(i, 1);
    }
    for (let i = run.floats.length - 1; i >= 0; i--) {
      const f = run.floats[i];
      f.y += f.vy * scaledDt;
      f.life -= scaledDt * 1.8;
      if (f.life <= 0) run.floats.splice(i, 1);
    }

    run.shake = Math.max(0, run.shake - dt * 28);
    updatePlayHud();
  }

  function finishRun() {
    if (run.ended) return;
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
    if (run.challengeClearedNow) {
      secBanner.style.display = "inline-block";
      secBanner.textContent = RB.t("chalClearedBanner");
    } else if (run.unlockedNewSector) {
      secBanner.style.display = "inline-block";
      secBanner.textContent = RB.t("sectorUnlocked", { name: `${run.unlockedNewSector.code} · ${RB.pickLang(run.unlockedNewSector.name)}` });
    } else {
      secBanner.style.display = "none";
    }

    document.getElementById("run-summary").classList.add("show");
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
      const ar = r.role === "titan" ? 27 : 16;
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
    const backX = r.role === "titan" ? -20 : r.role === "carrier" ? -16 : -10;
    c2d.fillStyle = r.rushing ? "#aefaff" : r.role === "berserker" ? "#ff7a2e" : "#00e8ff";
    c2d.beginPath();
    c2d.moveTo(backX, -3.5); c2d.lineTo(backX - flame, 0); c2d.lineTo(backX, 3.5);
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
      c2d.fillStyle = "#a3ff47"; c2d.beginPath(); c2d.arc(1, 0, 3, 0, Math.PI * 2); c2d.fill();
    } else if (r.role === "berserker") {
      c2d.fillStyle = "#3b1c0e"; c2d.strokeStyle = "#ff7a2e"; c2d.lineWidth = 2.2;
      c2d.beginPath(); c2d.roundRect(-10, -10, 19, 20, 4); c2d.fill(); c2d.stroke();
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
      c2d.beginPath(); c2d.roundRect(-16, -13, 30, 26, 6); c2d.fill(); c2d.stroke();
      c2d.fillStyle = "#b8f8ff"; c2d.fillRect(10, -7, 10, 4); c2d.fillRect(10, 3, 10, 4);
      c2d.fillStyle = "#00f0ff"; c2d.beginPath(); c2d.arc(0, 0, 5.5, 0, Math.PI * 2); c2d.fill();
    } else if (r.role === "gravity") {
      c2d.fillStyle = "#1d0c2e"; c2d.strokeStyle = "#d470ff"; c2d.lineWidth = 2.4;
      c2d.beginPath(); c2d.arc(0, 0, 13, 0, Math.PI * 2); c2d.fill(); c2d.stroke();
      c2d.fillStyle = "#000000"; c2d.beginPath(); c2d.arc(0, 0, 6.5, 0, Math.PI * 2); c2d.fill();
      c2d.strokeStyle = "#f2b8ff"; c2d.lineWidth = 1.6;
      c2d.beginPath(); c2d.arc(0, 0, 8.5, 0, Math.PI * 1.4); c2d.stroke();
    } else if (r.role === "nova") {
      c2d.fillStyle = "#3d180a"; c2d.strokeStyle = "#ff944d"; c2d.lineWidth = 2.4;
      drawPoly(0, 0, 14, 8, r.bob * 0.4); c2d.fill(); c2d.stroke();
      c2d.fillStyle = "#ffea80"; c2d.beginPath(); c2d.arc(0, 0, 6, 0, Math.PI * 2); c2d.fill();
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
    if (!run.active && !run.ended) return;
    const s = run.stats;
    c2d.save();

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
      c2d.restore();
    }

    // 集結余韻リング（黄色い蜘蛛の巣リンク線を廃止→上品な極細シアン照準のみ）
    if (run.rally && run.active && !(run.mouse.inside && run.mouse.down)) {
      const p = run.rally;
      c2d.strokeStyle = "rgba(110, 240, 255, 0.28)";
      c2d.lineWidth = 1.2;
      c2d.beginPath(); c2d.arc(p.x, p.y, 26 + Math.sin(run.clock * 10) * 3, 0, Math.PI * 2); c2d.stroke();
    }

    // 衝撃波リング
    for (const r of run.rings) {
      c2d.strokeStyle = r.color;
      c2d.globalAlpha = Math.max(0, r.life * 0.7);
      c2d.lineWidth = 2.2;
      c2d.beginPath(); c2d.arc(r.x, r.y, r.r, 0, Math.PI * 2); c2d.stroke();
    }
    c2d.globalAlpha = 1;

    // 資源の粒
    for (const g of run.gems) {
      c2d.fillStyle = g.color;
      if (g.kind === "cores") {
        drawPoly(g.x, g.y, g.r, 4, Math.PI / 4); c2d.fill();
      } else {
        c2d.fillRect(g.x - g.r / 2, g.y - g.r / 2, g.r, g.r);
      }
    }

    // スイープビーム
    for (const sw of run.sweeps) {
      const ox = sw.owner.x, oy = sw.owner.y;
      const a = sw.curAngle ?? sw.angle;
      const ex = ox + Math.cos(a) * sw.len, ey = oy + Math.sin(a) * sw.len;
      c2d.strokeStyle = sw.color;
      c2d.globalAlpha = 0.25; c2d.lineWidth = 24;
      c2d.beginPath(); c2d.moveTo(ox, oy); c2d.lineTo(ex, ey); c2d.stroke();
      c2d.globalAlpha = 0.92; c2d.lineWidth = 8;
      c2d.beginPath(); c2d.moveTo(ox, oy); c2d.lineTo(ex, ey); c2d.stroke();
      c2d.strokeStyle = "#ffffff"; c2d.lineWidth = 3;
      c2d.beginPath(); c2d.moveTo(ox, oy); c2d.lineTo(ex, ey); c2d.stroke();
    }
    c2d.globalAlpha = 1;

    // 軌道爆撃柱（黄色ベタ棒を廃止→スタイリッシュなシアン＆ホワイトの光柱＋着弾波紋）
    for (const ob of run.orbitals) {
      const ratio = ob.life / ob.maxLife;
      const bw = 22 * ratio;
      c2d.save();
      const grad = c2d.createLinearGradient(ob.x - bw * 2, 0, ob.x + bw * 2, 0);
      grad.addColorStop(0, "rgba(0, 232, 255, 0)");
      grad.addColorStop(0.35, `rgba(92, 238, 255, ${0.42 * ratio})`);
      grad.addColorStop(0.5, `rgba(255, 255, 255, ${0.95 * ratio})`);
      grad.addColorStop(0.65, `rgba(92, 238, 255, ${0.42 * ratio})`);
      grad.addColorStop(1, "rgba(0, 232, 255, 0)");
      c2d.fillStyle = grad;
      c2d.fillRect(ob.x - bw * 2, 0, bw * 4, ob.y);

      c2d.strokeStyle = `rgba(140, 245, 255, ${0.75 * ratio})`;
      c2d.lineWidth = 2;
      c2d.beginPath(); c2d.arc(ob.x, ob.y, ob.r * (1 - ratio * 0.4), 0, Math.PI * 2); c2d.stroke();
      c2d.restore();
    }

    // 通常ビーム
    for (const b of run.beams) {
      c2d.strokeStyle = b.color;
      c2d.globalAlpha = Math.max(0, b.life);
      c2d.lineWidth = b.width * b.life;
      c2d.beginPath(); c2d.moveTo(b.x1, b.y1); c2d.lineTo(b.x2, b.y2); c2d.stroke();
    }
    c2d.globalAlpha = 1;

    // 敵ノード（ベタ塗り廃止→暗いメタル装甲＋鮮やかなネオン二重エッジ＋内部エネルギー核）
    for (const n of run.nodes) {
      const rad = n.r * n.scale;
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

      // 爆弾コア＆ヒール敵の内部アイコン
      if (n.type === "bomb") {
        c2d.strokeStyle = "#fff"; c2d.lineWidth = 1.8;
        c2d.beginPath(); c2d.moveTo(n.x - 5, n.y); c2d.lineTo(n.x + 5, n.y); c2d.moveTo(n.x, n.y - 5); c2d.lineTo(n.x, n.y + 5); c2d.stroke();
      } else if (n.type === "healer") {
        c2d.strokeStyle = "#e6fff3"; c2d.lineWidth = 2.4;
        c2d.beginPath(); c2d.moveTo(n.x - 6, n.y); c2d.lineTo(n.x + 6, n.y); c2d.moveTo(n.x, n.y - 6); c2d.lineTo(n.x, n.y + 6); c2d.stroke();
      }

      // シールドバリアリング
      if (n.shield > 0) {
        c2d.strokeStyle = "#5ceeff";
        c2d.lineWidth = 2.6;
        c2d.beginPath();
        c2d.arc(n.x, n.y, rad + 6, n.rot, n.rot + Math.PI * 2 * (n.shield / n.maxShield));
        c2d.stroke();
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

    // 弾・ミサイル（レーザーボルト線描画でシャープに！）
    c2d.lineCap = "round";
    for (const p of run.projectiles) {
      if (p.kind === "bolt") {
        const sp = Math.hypot(p.vx, p.vy) || 1;
        const tx = p.x - (p.vx / sp) * 14, ty = p.y - (p.vy / sp) * 14;
        c2d.strokeStyle = p.color;
        c2d.lineWidth = p.r * 0.72;
        c2d.beginPath(); c2d.moveTo(tx, ty); c2d.lineTo(p.x, p.y); c2d.stroke();
      } else {
        c2d.fillStyle = p.color;
        c2d.beginPath(); c2d.arc(p.x, p.y, p.r, 0, Math.PI * 2); c2d.fill();
      }
    }

    // パーティクル（速度方向に走るシャープな火花スパーク線！）
    for (const p of run.particles) {
      c2d.globalAlpha = Math.max(0, p.life);
      c2d.strokeStyle = p.color;
      c2d.lineWidth = Math.max(1.2, p.size * 0.55);
      c2d.beginPath();
      c2d.moveTo(p.x, p.y);
      c2d.lineTo(p.x - p.vx * 0.045, p.y - p.vy * 0.045);
      c2d.stroke();
    }
    c2d.globalAlpha = 1;

    for (const r of run.robots) drawRobot(r);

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
    const pct = Math.max(0, Math.min(100, (run.timeLeft / run.maxTime) * 100));
    document.getElementById("timer-fill").style.width = pct + "%";
    const fTag = run.feverLeft > 0 ? `  ·  FEVER ${run.feverLeft.toFixed(1)}s` : "";
    document.getElementById("timer-text").textContent = run.timeLeft.toFixed(1) + "s" + fTag;
    document.getElementById("hud-enemies").textContent = RB.fmt(run.nodes.length);
    document.getElementById("hud-kills").textContent = RB.fmt(run.kills);
    document.getElementById("hud-earned").textContent = "+" + RB.fmt(Math.round(run.earnedBits));
    document.getElementById("hud-combo").textContent = run.combo >= 3 ? `${run.combo} COMBO` : "";
  }

  window.RB.Game = {
    run,
    initArenaDom,
    resizeCanvas,
    startRun,
    finishRun,
    updateRun,
    renderRun,
  };
})();
