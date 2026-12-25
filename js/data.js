/* ============================================================================
   ROBO BREAKER // 6H FULL EDITION DATA
   - 10 Sectors (Sector 01 - Sector 10)
   - 3-Layer Skill Trees: TECH (59) + QUANTUM (24) + ASCENSION (19) = 102 Nodes
   - 16 Swappable Commander Modules
   - 10 Constrained Tactical Challenges
   - 48 Achievements (+6% permanent BITS each)
============================================================================ */
window.RB = window.RB || {};

(function () {
  const SAVE_KEY = "robo_breaker_full_6h_v2";

  /* =========================
     1. 10 SECTORS (クリーンで視認性重視の王道セクター構成)
  ========================= */
  const SECTORS = [
    {
      id: 0, code: "SECTOR 01", bossReqNext: 1,
      name: { ja: "TRAINING GRID", en: "TRAINING GRID" },
      desc: { ja: "基本戦場。精鋭ロボと司令官操作で最初のBOSSを撃破し次へ進もう。", en: "Starter sector. Master your squad and defeat the first Sector Boss." },
      hpMult: 1.5, rewardMult: 1, coreMult: 1, quantaDrop: 0, astraDrop: 0, mapBonus: 0,
      color: "#00e8ff", bg: "#050912", grid: "rgba(32, 62, 98, 0.22)",
      gimmicks: { shield: 0, juggernaut: 0, maxBoss: 1, megaTitan: false },
      tags: { ja: ["基本ノード", "ゴールド敵", "初級BOSS"], en: ["Standard Nodes", "Gold Nodes", "Sector Boss"] },
    },
    {
      id: 1, code: "SECTOR 02", bossReqNext: 2,
      name: { ja: "ASTEROID VEIN", en: "ASTEROID VEIN" },
      desc: { ja: "小惑星鉱脈。硬い装甲を持つ「アーマー敵」が出現。火力とロボ編成を育てよう。", en: "Asteroid belt introducing tough Armored Nodes. Upgrade firepower and squad roles." },
      hpMult: 4, rewardMult: 2.2, coreMult: 1.5, quantaDrop: 0, astraDrop: 0, mapBonus: 0.14,
      color: "#ffbe3b", bg: "#090806", grid: "rgba(92, 70, 28, 0.20)",
      gimmicks: { shield: 0.14, juggernaut: 0, maxBoss: 1, megaTitan: false },
      tags: { ja: ["報酬 ×2.1", "アーマー敵", "BOSS 2体撃破で次へ"], en: ["Loot x2.1", "Armored Nodes", "2 Boss Kills"] },
    },
    {
      id: 2, code: "SECTOR 03", bossReqNext: 2,
      name: { ja: "IRON RIFT", en: "IRON RIFT" },
      desc: { ja: "重装甲宙域。外周シールドを持つ敵が増加！スナイパーと重装砲撃が活躍する。", en: "Heavy defense zone with Shielded Nodes. Snipers and Heavy Gunners shine here." },
      hpMult: 10, rewardMult: 4.5, coreMult: 2.5, quantaDrop: 0, astraDrop: 0, mapBonus: 0.28,
      color: "#c45aff", bg: "#080612", grid: "rgba(82, 46, 118, 0.22)",
      gimmicks: { shield: 0.20, juggernaut: 0, maxBoss: 1, megaTitan: false },
      tags: { ja: ["報酬 ×4.2", "重シールド編隊", "手応えUP"], en: ["Loot x4.2", "Shield Formation", "Tougher Waves"] },
    },
    {
      id: 3, code: "SECTOR 04", bossReqNext: 3,
      name: { ja: "REACTOR CORE", en: "REACTOR CORE" },
      desc: { ja: "炉心防衛線。ここから敵の耐久が本格化！BOSSからQUANTA抽出が始まり量子転生が本番に。", en: "Fortified core defense line. Prime zone for your first Quantum Reboots." },
      hpMult: 26, rewardMult: 9.5, coreMult: 4, quantaDrop: 1, astraDrop: 0, mapBonus: 0.42,
      color: "#ff6b6b", bg: "#0e0607", grid: "rgba(116, 46, 52, 0.22)",
      gimmicks: { shield: 0.24, juggernaut: 0, maxBoss: 1, megaTitan: false },
      tags: { ja: ["報酬 ×8.5", "高耐久戦線", "BOSSクォンタ"], en: ["Loot x8.5", "Heavy Defense", "Boss Quanta"] },
    },
    {
      id: 4, code: "SECTOR 05", bossReqNext: 3,
      name: { ja: "FORTRESS NEXUS", en: "FORTRESS NEXUS" },
      desc: { ja: "要塞中枢。ツインBOSSが出現する総力戦エリア！ロボット軍団の集中砲火で突破せよ。", en: "Fortress zone featuring Twin Boss encounters! Focus fire with your entire squad." },
      hpMult: 68, rewardMult: 20, coreMult: 7, quantaDrop: 2, astraDrop: 0, mapBonus: 0.56,
      color: "#38f294", bg: "#040d0a", grid: "rgba(28, 96, 68, 0.22)",
      gimmicks: { shield: 0.26, juggernaut: 0, maxBoss: 2, megaTitan: false },
      tags: { ja: ["報酬 ×17", "ツインBOSS", "量子強化推奨"], en: ["Loot x17", "Twin Bosses", "Quantum Recommended"] },
    },
    {
      id: 5, code: "SECTOR 06", bossReqNext: 3,
      name: { ja: "NEBULA FRONT", en: "NEBULA FRONT" },
      desc: { ja: "星雲前線。厚い装甲網を突破すれば、第2転生「星域アセンション」が解禁される！", en: "Deep nebula front line. Reaching here unlocks Tier-2 Stellar Ascension!" },
      hpMult: 180, rewardMult: 42, coreMult: 12, quantaDrop: 4, astraDrop: 0, mapBonus: 0.70,
      color: "#ff5ec4", bg: "#0e050d", grid: "rgba(116, 38, 92, 0.22)",
      gimmicks: { shield: 0.28, juggernaut: 0.06, maxBoss: 2, megaTitan: false },
      tags: { ja: ["報酬 ×35", "重戦車ノード初登場", "アセンション解禁域"], en: ["Loot x35", "Heavy Tanks", "Ascension Gate"] },
    },
    {
      id: 6, code: "SECTOR 07", bossReqNext: 4,
      name: { ja: "TITAN FOUNDRY", en: "TITAN FOUNDRY" },
      desc: { ja: "タイタン工廠。超硬装甲の「ジャガーノート重戦車」が出現！撃破で莫大なCORES＆BITS！", en: "Heavy forge housing armored Juggernaut tanks packed with massive CORES & BITS!" },
      hpMult: 480, rewardMult: 90, coreMult: 20, quantaDrop: 8, astraDrop: 1, mapBonus: 0.84,
      color: "#eab308", bg: "#0e0a04", grid: "rgba(116, 86, 26, 0.22)",
      gimmicks: { shield: 0.28, juggernaut: 0.12, maxBoss: 2, megaTitan: false },
      tags: { ja: ["報酬 ×72", "重装甲ジャガーノート", "ASTRA抽出"], en: ["Loot x72", "Juggernauts", "Astra Drops"] },
    },
    {
      id: 7, code: "SECTOR 08", bossReqNext: 4,
      name: { ja: "VOID SINGULARITY", en: "VOID SINGULARITY" },
      desc: { ja: "虚無特異点。極厚装甲の精鋭敵が待ち受ける高難度戦線。モジュール編成の腕が試される！", en: "Abyssal front with elite heavy nodes. Tailor your Commander Modules to break through." },
      hpMult: 1300, rewardMult: 190, coreMult: 35, quantaDrop: 15, astraDrop: 2, mapBonus: 0.98,
      color: "#7dd3fc", bg: "#040812", grid: "rgba(42, 86, 136, 0.22)",
      gimmicks: { shield: 0.30, juggernaut: 0.15, maxBoss: 2, megaTitan: false },
      tags: { ja: ["報酬 ×148", "精鋭重装甲戦線", "BOSS ASTRA ×2"], en: ["Loot x148", "Elite Heavy Line", "Boss Astra x2"] },
    },
    {
      id: 8, code: "SECTOR 09", bossReqNext: 4,
      name: { ja: "SOLAR CITADEL", en: "SOLAR CITADEL" },
      desc: { ja: "太陽要塞。決戦母艦 SOLAR DREADNOUGHT とMk.II艦隊で挑む最終前哨戦！", en: "Citadel defense line! Deploy your Solar Dreadnought and Mk.II fleet to break through." },
      hpMult: 3500, rewardMult: 400, coreMult: 60, quantaDrop: 28, astraDrop: 4, mapBonus: 1.12,
      color: "#facc15", bg: "#0d0a03", grid: "rgba(118, 96, 24, 0.22)",
      gimmicks: { shield: 0.32, juggernaut: 0.18, maxBoss: 2, megaTitan: false },
      tags: { ja: ["報酬 ×300", "要塞ツインBOSS", "最終前哨戦"], en: ["Loot x300", "Fortress Twin Boss", "Penultimate"] },
    },
    {
      id: 9, code: "SECTOR 10", bossReqNext: 0,
      name: { ja: "OMEGA HORIZON", en: "OMEGA HORIZON" },
      desc: { ja: "最終決戦領域。超巨大オメガ・タイタンが君臨する終着点！撃破して『ETERNAL OMEGA』へ！", en: "The ultimate frontier guarded by Omega Titans. Conquer it to unlock ETERNAL OMEGA!" },
      hpMult: 9500, rewardMult: 850, coreMult: 100, quantaDrop: 50, astraDrop: 8, mapBonus: 1.25,
      color: "#ff2e88", bg: "#0f040a", grid: "rgba(128, 30, 78, 0.22)",
      gimmicks: { shield: 0.34, juggernaut: 0.20, maxBoss: 2, megaTitan: true },
      tags: { ja: ["報酬 ×620", "オメガ・タイタン", "最終領域"], en: ["Loot x620", "Omega Titan", "Final Frontier"] },
    },
  ];

  /* =========================
     2. 16 COMMANDER MODULES (LOADOUT)
  ========================= */
  const MODULES = [
    {
      id: "m_swarm", icon: "swarm", reqText: { ja: "初期解放", en: "Starter" }, unlock: () => true,
      name: { ja: "TARGET RADAR", en: "TARGET RADAR" },
      desc: { ja: "戦場の敵出現テンポと同時上限を適度に引き上げ、稼ぎ効率を高める。", en: "Raises arena enemy cap and spawn pace cleanly for higher farming efficiency." },
      eff: { ja: "敵上限 +18体 / 湧き +25%", en: "Cap +18 / Spawn +25%" },
    },
    {
      id: "m_boss", icon: "boss", reqText: { ja: "初期解放", en: "Starter" }, unlock: () => true,
      name: { ja: "BOSS ASSASSIN", en: "BOSS ASSASSIN" },
      desc: { ja: "セクター突破特化。BOSS・アーマー・ジャガーノートへの直撃ダメージを強化。", en: "Progression specialist: bonus direct damage vs Bosses & Armor." },
      eff: { ja: "対BOSS＆重装甲 ×1.35", en: "vs Boss & Heavy x1.35" },
    },
    {
      id: "m_midas", icon: "star", reqText: { ja: "Sector 2到達", en: "Reach Sector 2" }, unlock: s => s.maxSector >= 1,
      name: { ja: "MIDAS PROTOCOL", en: "MIDAS PROTOCOL" },
      desc: { ja: "ゴールド敵の出現率と報酬を大幅に引き上げる稼ぎ特化モジュール。", en: "Boosts spawn rate and payout of Gold Nodes." },
      eff: { ja: "ゴールド出現×1.8 / 報酬×1.5", en: "Gold Spawn x1.8 / Loot x1.5" },
    },
    {
      id: "m_overclock", icon: "bolt", reqText: { ja: "Sector 2到達", en: "Reach Sector 2" }, unlock: s => s.maxSector >= 1,
      name: { ja: "OVERCLOCK CORE", en: "OVERCLOCK CORE" },
      desc: { ja: "左クリック集結時の味方ロボ火力バフを強化（代わりに基礎時間-15%）。", en: "Boosts Rally squad firepower at the cost of -15% run duration." },
      eff: { ja: "集結火力 ×1.45 / 時間 -15%", en: "Rally Power x1.45 / Time -15%" },
    },
    {
      id: "m_glass", icon: "explosion", reqText: { ja: "Sector 3到達", en: "Reach Sector 3" }, unlock: s => s.maxSector >= 2,
      name: { ja: "GLASS CANNON", en: "GLASS CANNON" },
      desc: { ja: "キル時間延長を封印する代わりに、全部隊と司令官の攻撃力を底上げ！", en: "Disables kill-time extension in exchange for 1.35x direct damage." },
      eff: { ja: "全ダメージ ×1.35 / 時間延長OFF", en: "All DMG x1.35 / No Kill-Time" },
    },
    {
      id: "m_chrono", icon: "hourglass", reqText: { ja: "Sector 3到達", en: "Reach Sector 3" }, unlock: s => s.maxSector >= 2,
      name: { ja: "CHRONO SURGE", en: "CHRONO SURGE" },
      desc: { ja: "出撃時間とコンボ維持時間を延ばし、安定した長期戦を行う。", en: "Adds +8s run time and doubles combo hold duration." },
      eff: { ja: "出撃時間 +8秒 / コンボ維持×2", en: "+8s Run Time / 2x Combo Hold" },
    },
    {
      id: "m_blade", icon: "warp", reqText: { ja: "Sector 4到達", en: "Reach Sector 4" }, unlock: s => s.maxSector >= 3,
      name: { ja: "BLADE DANCER", en: "BLADE DANCER" },
      desc: { ja: "バーサーカーとストライカーの直撃ダメージと機動力を強化。", en: "Boosts Berserker & Striker direct damage and attack cadence." },
      eff: { ja: "近接＆前衛火力 ×1.35 / 速度+15%", en: "Vanguard DMG x1.35 / +15% Spd" },
    },
    {
      id: "m_orbital", icon: "orbital", reqText: { ja: "Sector 4到達", en: "Reach Sector 4" }, unlock: s => s.maxSector >= 3,
      name: { ja: "COMMANDER OVERDRIVE", en: "COMMANDER OVERDRIVE" },
      desc: { ja: "司令官ヘビーパルスの連射間隔を短縮し直撃威力を強化！", en: "Shortens Commander Heavy Pulse cooldown and boosts direct hit damage." },
      eff: { ja: "司令官パルス間隔 0.6x / 火力×1.35", en: "CMD Pulse CD 0.6x / DMG x1.35" },
    },
    {
      id: "m_gravity", icon: "gravity", reqText: { ja: "量子転生 1回", en: "1 Quantum Reboot" }, unlock: s => s.reboots >= 1,
      name: { ja: "HEAVY BARREL", en: "HEAVY BARREL" },
      desc: { ja: "重装ガトリング機の連射弾数と直撃威力を強化する！", en: "Boosts Heavy Gunner burst count and direct cannon impact." },
      eff: { ja: "重装ガトリング火力 ×1.45 / +1弾", en: "Heavy Gunner DMG x1.45 / +1 Shot" },
    },
    {
      id: "m_chain", icon: "bolt", reqText: { ja: "量子転生 1回", en: "1 Quantum Reboot" }, unlock: s => s.reboots >= 1,
      name: { ja: "CRITICAL OPTICS", en: "CRITICAL OPTICS" },
      desc: { ja: "全ロボットの精密照準を強化し、クリティカル率とクリティカル倍率を引き上げる。", en: "Upgrades squad targeting optics for higher crit chance and crit damage." },
      eff: { ja: "クリ率 +12% / クリ倍率 +0.35", en: "Crit +12% / Crit Mult +0.35" },
    },
    {
      id: "m_siphon", icon: "quanta", reqText: { ja: "Sector 5到達", en: "Reach Sector 5" }, unlock: s => s.maxSector >= 4,
      name: { ja: "QUANTUM SIPHON", en: "QUANTUM SIPHON" },
      desc: { ja: "量子転生＆BOSSドロップで得られるQUANTA獲得量を+35%増加！", en: "Increases all QUANTA earned from Reboots and Bosses by +35%." },
      eff: { ja: "QUANTA獲得 ×1.35", en: "QUANTA Gain x1.35" },
    },
    {
      id: "m_core_tap", icon: "core", reqText: { ja: "Sector 5到達", en: "Reach Sector 5" }, unlock: s => s.maxSector >= 4,
      name: { ja: "CORE EXTRACTOR", en: "CORE EXTRACTOR" },
      desc: { ja: "CORESドロップ量を×1.4倍にし、コア結晶ノードの出現率を上げる。", en: "Multiplies CORES dropped by 1.4x and increases Core Node spawns." },
      eff: { ja: "CORES獲得 ×1.4 / 出現UP", en: "CORES x1.4 / More Core Nodes" },
    },
    {
      id: "m_fever_lord", icon: "prism", reqText: { ja: "Sector 6到達", en: "Reach Sector 6" }, unlock: s => s.maxSector >= 5,
      name: { ja: "PRISM RESONATOR", en: "PRISM RESONATOR" },
      desc: { ja: "オーバードライブ結晶の出現率UP＆発動中の報酬ボーナスを強化！", en: "Boosts Overdrive Node spawns and increases Overdrive loot bonus." },
      eff: { ja: "結晶出現×1.8 / 発動報酬 +40%", en: "Prism Spawn x1.8 / +40% Loot" },
    },
    {
      id: "m_titan_sync", icon: "titan", reqText: { ja: "Sector 7到達", en: "Reach Sector 7" }, unlock: s => s.maxSector >= 6,
      name: { ja: "TITAN SYNERGY", en: "TITAN SYNERGY" },
      desc: { ja: "OMEGA TITAN と SOLAR DREADNOUGHT の主砲威力を×1.35倍に強化！", en: "Boosts Omega Titan & Solar Dreadnought main cannon firepower by 1.35x!" },
      eff: { ja: "合体決戦機 主砲火力 ×1.35", en: "Flagship Mechs x1.35 DMG" },
    },
    {
      id: "m_astra_siphon", icon: "astra", reqText: { ja: "アセンション 1回", en: "1 Ascension" }, unlock: s => s.ascensions >= 1,
      name: { ja: "STELLAR HARVESTER", en: "STELLAR HARVESTER" },
      desc: { ja: "星域アセンション＆高セクターBOSSからのASTRA獲得量を×1.35倍！", en: "Boosts all ASTRA earned from Ascensions and Boss drops by 1.35x!" },
      eff: { ja: "ASTRA獲得 ×1.35", en: "ASTRA Gain x1.35" },
    },
    {
      id: "m_omega_core", icon: "crown", reqText: { ja: "実績 25個達成", en: "25 Achievements" }, unlock: s => Object.keys(s.achievements).length >= 25,
      name: { ja: "OMEGA HARMONIC", en: "OMEGA HARMONIC" },
      desc: { ja: "万能の伝説モジュール。全ダメージ・全BITS・全CORESをまとめて×1.25倍！", en: "Legendary all-rounder: boosts all Damage, BITS, and CORES by 1.25x!" },
      eff: { ja: "全火力・BITS・CORES ×1.25", en: "All DMG, BITS & CORES x1.25" },
    },
  ];
  const MODULE_MAP = Object.fromEntries(MODULES.map(m => [m.id, m]));

  /* =========================
     3. 10 TACTICAL CHALLENGES
  ========================= */
  const CHALLENGES = [
    {
      id: "c_no_cmd", sectorReq: 0, sectorId: 0, icon: "striker",
      name: { ja: "CHALLENGE 01: 無人艦隊試験", en: "CHALLENGE 01: AUTONOMOUS TEST" },
      rule: { ja: "制約：司令官の直接攻撃＆集結禁止（ロボの自動戦闘のみ）", en: "Rule: Commander laser & rally disabled (Robots only)" },
      goal: { ja: "目標：1ランで敵を 55体 破壊する（Sector 01）", en: "Goal: Destroy 55 enemies in 1 run (Sector 01)" },
      reward: { ja: "永続報酬：全ロボット火力 ×1.25", en: "Reward: Permanent Robot DMG x1.25" },
      mods: { noCmd: true },
      check: r => r.kills >= 55,
    },
    {
      id: "c_blitz", sectorReq: 1, sectorId: 1, icon: "hourglass",
      name: { ja: "CHALLENGE 02: 8秒電撃戦", en: "CHALLENGE 02: 8-SECOND BLITZ" },
      rule: { ja: "制約：出撃時間 8秒固定（延長無効）", en: "Rule: Fixed 8.0s timer (no extensions)" },
      goal: { ja: "目標：8秒以内に 45体 破壊する（Sector 02）", en: "Goal: Destroy 45 enemies in 8s (Sector 02)" },
      reward: { ja: "永続報酬：基礎出撃時間 +4秒 ＆ 全BITS ×1.2", en: "Reward: +4s Base Time & BITS x1.2" },
      mods: { fixedTime: 8, noKillTime: true },
      check: r => r.kills >= 45,
    },
    {
      id: "c_striker_only", sectorReq: 1, sectorId: 1, icon: "module",
      name: { ja: "CHALLENGE 03: 量産機の意地", en: "CHALLENGE 03: STRIKER PRIDE" },
      rule: { ja: "制約：ストライカー＆回収機のみ出撃（他ロボ出撃不可）", en: "Rule: Only Strikers & Sweepers may deploy" },
      goal: { ja: "目標：Sector 02 でBOSSを 1体 撃破する", en: "Goal: Defeat 1 Boss in Sector 02" },
      reward: { ja: "永続報酬：モジュール装備スロット +1枠！", en: "Reward: +1 Module Slot!" },
      mods: { strikerOnly: true },
      check: r => r.bossKillsThisRun >= 1,
    },
    {
      id: "c_iron_wall", sectorReq: 2, sectorId: 2, icon: "shield",
      name: { ja: "CHALLENGE 04: 鉄壁の重力圏", en: "CHALLENGE 04: IRON RIFT" },
      rule: { ja: "制約：敵HP 3倍 ＆ シールド強度 2倍", en: "Rule: Enemy HP 3x & Shield 2x" },
      goal: { ja: "目標：Sector 03 でBOSSを 1体 撃破する", en: "Goal: Defeat 1 Boss in Sector 03" },
      reward: { ja: "永続報酬：対シールド＆BOSS火力 ×1.35", en: "Reward: vs Shield & Boss DMG x1.35" },
      mods: { hpMult: 3, shieldMult: 2 },
      check: r => r.bossKillsThisRun >= 1,
    },
    {
      id: "c_solo_cmd", sectorReq: 3, sectorId: 3, icon: "cannon",
      name: { ja: "CHALLENGE 05: 司令官単騎無双", en: "CHALLENGE 05: SOLO COMMANDER" },
      rule: { ja: "制約：味方ロボット出撃ゼロ（司令官カーソルだけで戦う）", en: "Rule: 0 Robots deployed (Commander cursor only)" },
      goal: { ja: "目標：Sector 04 で 80体 破壊する", en: "Goal: Destroy 80 enemies in Sector 04" },
      reward: { ja: "永続報酬：司令官キャノン＆軌道爆撃火力 ×1.4", en: "Reward: Commander DMG x1.4" },
      mods: { noRobots: true },
      check: r => r.kills >= 80,
    },
    {
      id: "c_swarm_hell", sectorReq: 4, sectorId: 4, icon: "swarm",
      name: { ja: "CHALLENGE 06: 再生要塞の大群", en: "CHALLENGE 06: SWARM HELL" },
      rule: { ja: "制約：敵HP 2.2倍 ＆ 敵湧き超増加", en: "Rule: Enemy HP 2.2x & Massive Spawns" },
      goal: { ja: "目標：Sector 05 で 180体 破壊する", en: "Goal: Destroy 180 enemies in Sector 05" },
      reward: { ja: "永続報酬：敵上限 +40体 ＆ 全BITS ×1.3", en: "Reward: Enemy Cap +40 & BITS x1.3" },
      mods: { hpMult: 2.2, spawnBoost: 2.2 },
      check: r => r.kills >= 180,
    },
    {
      id: "c_no_fever", sectorReq: 5, sectorId: 5, icon: "module",
      name: { ja: "CHALLENGE 07: 無慈悲な星雲", en: "CHALLENGE 07: COLD NEBULA" },
      rule: { ja: "制約：FEVER無効 ＆ 敵HP 2.5倍", en: "Rule: No FEVER & Enemy HP 2.5x" },
      goal: { ja: "目標：Sector 06 でBOSSを 1体 撃破する", en: "Goal: Defeat 1 Boss in Sector 06" },
      reward: { ja: "永続報酬：モジュール装備スロット +1枠！", en: "Reward: +1 Module Slot!" },
      mods: { noFever: true, hpMult: 2.5 },
      check: r => r.bossKillsThisRun >= 1,
    },
    {
      id: "c_boss_duo", sectorReq: 6, sectorId: 6, icon: "quanta",
      name: { ja: "CHALLENGE 08: タイタン連続狩り", en: "CHALLENGE 08: TITAN GAUNTLET" },
      rule: { ja: "制約：敵HP 2.5倍（タイタン工廠）", en: "Rule: Enemy HP 2.5x (Titan Foundry)" },
      goal: { ja: "目標：Sector 07 で1ラン中にBOSSを 2体 撃破", en: "Goal: Defeat 2 Bosses in 1 run (Sector 07)" },
      reward: { ja: "永続報酬：全QUANTA獲得 ×1.35", en: "Reward: Permanent QUANTA Gain x1.35" },
      mods: { hpMult: 2.5 },
      check: r => r.bossKillsThisRun >= 2,
    },
    {
      id: "c_void_trial", sectorReq: 7, sectorId: 7, icon: "astra",
      name: { ja: "CHALLENGE 09: 虚無の試練", en: "CHALLENGE 09: VOID TRIAL" },
      rule: { ja: "制約：敵HP 3倍 ＆ 司令官直接攻撃禁止", en: "Rule: Enemy HP 3x & No Commander Attack" },
      goal: { ja: "目標：Sector 08 でBOSSを 2体 撃破", en: "Goal: Defeat 2 Bosses in Sector 08" },
      reward: { ja: "永続報酬：全ASTRA獲得 ×1.35", en: "Reward: Permanent ASTRA Gain x1.35" },
      mods: { hpMult: 3, noCmd: true },
      check: r => r.bossKillsThisRun >= 2,
    },
    {
      id: "c_omega_trial", sectorReq: 8, sectorId: 8, icon: "crown",
      name: { ja: "CHALLENGE 10: 太陽要塞・最終試験", en: "CHALLENGE 10: CITADEL APEX" },
      rule: { ja: "制約：敵HP 2.8倍（トリプルBOSS襲来）", en: "Rule: Enemy HP 2.8x (Triple Bosses)" },
      goal: { ja: "目標：Sector 09 で1ラン中にBOSSを 3体 撃破", en: "Goal: Defeat 3 Bosses in 1 run (Sector 09)" },
      reward: { ja: "永続報酬：全火力 ×1.5 ＆ 全BITS ×1.5！", en: "Reward: Permanent DMG x1.5 & BITS x1.5!" },
      mods: { hpMult: 2.8 },
      check: r => r.bossKillsThisRun >= 3,
    },
  ];
  const CHALLENGE_MAP = Object.fromEntries(CHALLENGES.map(c => [c.id, c]));

  /* =========================
     4. TECH TREE (59 NODES)
  ========================= */
  const TECH_TREE = [
    {
      id: "root", parent: null, gx: 0, gy: 0, max: 1, icon: "hq",
      name: { ja: "司令センター", en: "COMMAND HQ" },
      desc: { ja: "ストライカー1機と司令官レーザーを標準配備。上下左右へ伸ばして軍団を育てよう。", en: "Starts with 1 Striker and Commander Laser. Expand outward to build an unstoppable swarm." },
      effect: () => ({ ja: "司令部 稼働中", en: "HQ Online" }),
      currency: "bits", baseCost: 0, costMult: 1,
    },
    // 斜め：司令官＆超ユニーク
    {
      id: "cmd_cannon", parent: "root", gx: -1, gy: -1, max: 5, icon: "cannon", cmd: true,
      name: { ja: "司令官キャノン", en: "CMD CANNON" },
      desc: { ja: "マウス操作で撃つ自分自身のレーザー火力・同時ロック数・範囲を強化。", en: "Upgrades your cursor laser damage, multi-lock count, and firing range." },
      effect: l => ({ ja: `自機ロック ${1 + l}体 / 火力 ×${(1 + l * 0.20).toFixed(2)}`, en: `Locks ${1 + l} / DMG x${(1 + l * 0.20).toFixed(2)}` }),
      currency: "bits", baseCost: 28, costMult: 2.3,
    },
    {
      id: "cmd_orbital", parent: "cmd_cannon", gx: -2, gy: -2, max: 4, icon: "orbital", cmd: true,
      name: { ja: "司令官ヘビーパルス", en: "CMD HEAVY PULSE" },
      desc: { ja: "左クリック長押し中、カーソルから狙った敵へ強力な直撃パルスを放つ！", en: "While holding Left-Click, your cursor fires heavy direct pulse bursts at targeted enemies!" },
      effect: l => l === 0 ? { ja: "未解放", en: "Locked" } : { ja: `${Math.max(0.75, 2.2 - l * 0.3).toFixed(2)}秒毎 / 直撃火力×${(2.2 + l * 0.6).toFixed(1)}`, en: `Every ${Math.max(0.75, 2.2 - l * 0.3).toFixed(2)}s / x${(2.2 + l * 0.6).toFixed(1)} DMG` },
      currency: "bits", baseCost: 850, costMult: 3.8,
    },
    {
      id: "cmd_apocalypse", parent: "cmd_orbital", gx: -3, gy: -3, max: 3, icon: "explosion", unique: true,
      name: { ja: "マルチパルス斉射", en: "MULTI PULSE" },
      desc: { ja: "司令官ヘビーパルスがカーソル内の複数敵へ同時に直撃する！", en: "Commander Heavy Pulse simultaneously strikes extra targeted enemies in range!" },
      effect: l => l === 0 ? { ja: "未解放", en: "Locked" } : { ja: `同時直撃ターゲット +${l}体`, en: `+${l} Heavy Pulse Targets` },
      currency: "both", baseCost: { bits: 12000, cores: 12 }, costMult: 2.4,
    },
    {
      id: "cmd_aura", parent: "root", gx: 1, gy: -1, max: 5, icon: "aura", cmd: true,
      name: { ja: "指揮オーラ", en: "COMMAND AURA" },
      desc: { ja: "カーソル周囲にいる味方ロボを強化！左クリック長押しで集結＆超連射。", en: "Buffs nearby robots. Hold Left-Click to rally your entire squad for massive speed." },
      effect: l => ({ ja: `ロボ速度 +${12 + l * 8}% / 自機吸引 +${l * 26}px`, en: `Ally Spd +${12 + l * 8}% / Magnet +${l * 26}` }),
      currency: "bits", baseCost: 36, costMult: 2.75,
    },
    {
      id: "cmd_overdrive", parent: "cmd_aura", gx: 2, gy: -2, max: 4, icon: "bolt", cmd: true,
      name: { ja: "全域オーバークロック", en: "GLOBAL OVERCLOCK" },
      desc: { ja: "左クリック集結中、戦場全体のロボにバフが届き火力も大幅上乗せ！", en: "Rally buffs reach the entire arena and add bonus damage to all linked robots." },
      effect: l => l === 0 ? { ja: "未解放", en: "Locked" } : { ja: `全域リンク / バフ火力 +${l * 25}%`, en: `Global Link / Buff DMG +${l * 25}%` },
      currency: "bits", baseCost: 920, costMult: 3.8,
    },
    {
      id: "cmd_sync", parent: "cmd_overdrive", gx: 3, gy: -3, max: 3, icon: "warp", unique: true,
      name: { ja: "同期一斉射撃", en: "SYNC VOLLEY" },
      desc: { ja: "左クリック長押し中、全戦闘ロボのクールダウン回復がさらに加速！", en: "Holding Left-Click accelerates weapon recharge across all linked units." },
      effect: l => l === 0 ? { ja: "未解放", en: "Locked" } : { ja: `集結時チャージ速度さらに +${l * 18}%`, en: `Rally Fire Rate +${l * 18}%` },
      currency: "both", baseCost: { bits: 14000, cores: 12 }, costMult: 2.4,
    },
    {
      id: "kill_time", parent: "root", gx: -1, gy: 1, max: 5, icon: "hourglass", unique: true,
      name: { ja: "キル延長エンジン", en: "KILL CHRONO" },
      desc: { ja: "敵を倒すたび出撃バッテリーが回復！（1ラン最大延長上限あり）", en: "Every kill extends remaining run time up to a per-run cap!" },
      effect: l => l === 0 ? { ja: "未解放", en: "Locked" } : { ja: `+${(l * 0.045).toFixed(3)}秒/体 (最大+${(5 + l * 2.4).toFixed(1)}s)`, en: `+${(l * 0.045).toFixed(3)}s/kill (Cap +${(5 + l * 2.4).toFixed(1)}s)` },
      currency: "bits", baseCost: 120, costMult: 3.4,
    },
    {
      id: "cluster_pull", parent: "kill_time", gx: -2, gy: 2, max: 3, icon: "bolt", unique: true,
      name: { ja: "集中砲火プロトコル", en: "FOCUS FIRE" },
      desc: { ja: "ロボット部隊の照準協調を高め、全ロボットの直接射撃ダメージを底上げ！", en: "Coordinates robot targeting to increase all direct robot weapon damage." },
      effect: l => l === 0 ? { ja: "未解放", en: "Locked" } : { ja: `ロボ直接火力 +${l * 14}%`, en: `Robot Direct DMG +${l * 14}%` },
      currency: "bits", baseCost: 520, costMult: 3.6,
    },
    {
      id: "fever_node", parent: "root", gx: 1, gy: 1, max: 4, icon: "prism", unique: true,
      name: { ja: "オーバードライブ結晶", en: "OVERDRIVE CRYSTAL" },
      desc: { ja: "緑のレア結晶が出現！ロボットが破壊すると5秒間、射撃ペースと獲得BITSが上昇！", en: "Spawns clean emerald crystals. Breaking one boosts squad pace and loot cleanly for 5s." },
      effect: l => l === 0 ? { ja: "未解放", en: "Locked" } : { ja: `出現率 ${l * 3}% / 報酬 +${40 + l * 10}%`, en: `${l * 3}% Spawn / +${40 + l * 10}% Loot` },
      currency: "bits", baseCost: 180, costMult: 3.4,
    },
    {
      id: "fever_chain", parent: "fever_node", gx: 2, gy: 2, max: 3, icon: "star", unique: true,
      name: { ja: "オーバードライブ増幅", en: "OVERDRIVE AMP" },
      desc: { ja: "オーバードライブ中の報酬倍率をさらに高める。", en: "Increases bonus loot earned while Overdrive is active." },
      effect: l => l === 0 ? { ja: "未解放", en: "Locked" } : { ja: `発動中報酬さらに +${l * 20}%`, en: `Overdrive Loot +${l * 20}%` },
      currency: "bits", baseCost: 700, costMult: 3.8,
    },
    // 上ルート：精鋭ロボット軍団
    {
      id: "striker_num", parent: "root", gx: 0, gy: -1, max: 3, icon: "striker", robo: true,
      name: { ja: "ストライカー増員", en: "STRIKER UNIT" },
      desc: { ja: "自動で敵に近づき連射する精鋭万能ロボットを増員。", en: "Deploys agile all-rounder Striker bots that chase and rapid-fire nodes." },
      effect: l => ({ ja: `ストライカー: +${l}機`, en: `Strikers: +${l}` }),
      currency: "bits", baseCost: 35, costMult: 3.8,
    },
    {
      id: "sniper", parent: "striker_num", gx: -1, gy: -2, max: 2, icon: "sniper", robo: true,
      name: { ja: "スナイパー機", en: "SNIPER BOT" },
      desc: { ja: "遠距離から狙いを定めて高威力レールガンを撃つ精鋭狙撃ロボ。", en: "Long-range marksman bot firing crisp high-damage railgun shots." },
      effect: l => l === 0 ? { ja: "未配備", en: "Locked" } : { ja: `スナイパー: ${l}機`, en: `Snipers: ${l}` },
      currency: "bits", baseCost: 280, costMult: 4.8,
    },
    {
      id: "missile", parent: "striker_num", gx: 0, gy: -2, max: 2, icon: "missile", robo: true,
      name: { ja: "ミサイル重装機", en: "MISSILE MECH" },
      desc: { ja: "追尾ミサイルを発射し、狙った敵へ確実に直撃させる重装ロボ。", en: "Heavy artillery mech firing curving homing missiles directly into targets." },
      effect: l => l === 0 ? { ja: "未配備", en: "Locked" } : { ja: `ミサイル機: ${l}機`, en: `Missile Mechs: ${l}` },
      currency: "bits", baseCost: 480, costMult: 5.0,
    },
    {
      id: "berserker", parent: "striker_num", gx: 1, gy: -2, max: 2, icon: "berserk", robo: true,
      name: { ja: "突撃バーサーカー", en: "BERSERKER BOT" },
      desc: { ja: "敵へブースター突撃して近接ブレードで一撃ずつ斬り裂く格闘ロボ。", en: "Fast melee bot that charges up to enemies and slices them cleanly." },
      effect: l => l === 0 ? { ja: "未配備", en: "Locked" } : { ja: `バーサーカー: ${l}機`, en: `Berserkers: ${l}` },
      currency: "bits", baseCost: 340, costMult: 4.8,
    },
    {
      id: "sniper_pierce", parent: "sniper", gx: -1, gy: -3, max: 4, icon: "bolt", robo: true,
      name: { ja: "貫通レールガン", en: "PIERCING RAIL" },
      desc: { ja: "スナイパーの射線が直線上の敵を貫通し、直撃威力が跳ね上がる。", en: "Sniper rail shots pierce enemies in line with boosted direct damage." },
      effect: l => l === 0 ? { ja: "未強化", en: "Base" } : { ja: `貫通＋威力 ×${(1 + l * 0.6).toFixed(1)}`, en: `Pierce + DMG x${(1 + l * 0.6).toFixed(1)}` },
      currency: "bits", baseCost: 650, costMult: 3.5,
    },
    {
      id: "rail_aftershock", parent: "sniper_pierce", gx: -2, gy: -3, max: 3, icon: "explosion", unique: true,
      name: { ja: "徹甲レール弾頭", en: "AP RAIL CORE" },
      desc: { ja: "スナイパーのレールガン直撃ダメージが大幅に増加し、重装甲を一撃で貫く！", en: "Boosts Sniper railgun direct hit power dramatically against heavy armor and bosses." },
      effect: l => l === 0 ? { ja: "未解放", en: "Locked" } : { ja: `スナイパー直撃火力 ×${(1 + l * 0.55).toFixed(2)}`, en: `Sniper Direct DMG x${(1 + l * 0.55).toFixed(2)}` },
      currency: "bits", baseCost: 520, costMult: 4.0,
    },
    {
      id: "missile_salvo", parent: "missile", gx: 0, gy: -3, max: 4, icon: "flame", robo: true,
      name: { ja: "一斉弾幕プロトコル", en: "SALVO PROTOCOL" },
      desc: { ja: "ストライカーとミサイル機の同時発射数が増え、火力が一気に上がる！", en: "Adds extra homing missiles per volley and multi-shot for Strikers." },
      effect: l => l === 0 ? { ja: "通常射撃", en: "Base" } : { ja: `ミサイル+${l}発 / ストライカー+${l}弾`, en: `+${l} Missiles / +${l} Bolts` },
      currency: "bits", baseCost: 850, costMult: 3.6,
    },
    {
      id: "berserk_aura", parent: "berserker", gx: 1, gy: -3, max: 4, icon: "berserk", robo: true,
      name: { ja: "高出力ブレード", en: "HEAVY BLADE" },
      desc: { ja: "バーサーカーの近接ブレード直撃威力を大きく高める！", en: "Boosts Berserker direct melee blade damage significantly." },
      effect: l => l === 0 ? { ja: "未解放", en: "Locked" } : { ja: `近接斬撃火力 ×${(1 + l * 0.55).toFixed(2)}`, en: `Melee DMG x${(1 + l * 0.55).toFixed(2)}` },
      currency: "bits", baseCost: 680, costMult: 3.5,
    },
    {
      id: "warp_blade", parent: "berserk_aura", gx: 2, gy: -3, max: 3, icon: "warp", unique: true,
      name: { ja: "突撃スラスター強化", en: "ASSAULT THRUSTER" },
      desc: { ja: "バーサーカーの突撃速度と斬撃火力を強化し、次の敵へ素早く切り込む！", en: "Boosts Berserker dash speed and direct slash power." },
      effect: l => l === 0 ? { ja: "未解放", en: "Locked" } : { ja: `突撃速度+${l * 15}% / 火力×${(1 + l * 0.45).toFixed(2)}`, en: `Dash +${l * 15}% / DMG x${(1 + l * 0.45).toFixed(2)}` },
      currency: "bits", baseCost: 540, costMult: 4.0,
    },
    // 上位3機体＋合体タイタン（全機が純粋な直接射撃メカ！）
    {
      id: "carrier_robo", parent: "sniper_pierce", gx: -1, gy: -4, max: 2, icon: "carrier", robo: true,
      name: { ja: "パルス巡洋機", en: "PULSE CRUISER" },
      desc: { ja: "高威力の貫通プラズマ弾を連射で敵群へ撃ち込む精鋭中距離メカ！", en: "Mid-range cruiser firing piercing plasma bolts cleanly through targets!" },
      effect: l => l === 0 ? { ja: "未配備", en: "Locked" } : { ja: `パルス巡洋機: ${l}隻`, en: `Pulse Cruisers: ${l}` },
      currency: "bits", baseCost: 2400, costMult: 3.2,
    },
    {
      id: "carrier_twin", parent: "carrier_robo", gx: -1, gy: -5, max: 2, icon: "carrier", unique: true,
      name: { ja: "ツインパルス強化", en: "DUAL PULSE CORE" },
      desc: { ja: "パルス巡洋機の射撃弾数と直撃威力を大幅に高める！", en: "Adds extra plasma bolts and increases Pulse Cruiser direct damage." },
      effect: l => l === 0 ? { ja: "3連射", en: "3 Bolts" } : { ja: `弾数 +${l}発 / 火力×${(1 + l * 0.45).toFixed(2)}`, en: `+${l} Bolt / DMG x${(1 + l * 0.45).toFixed(2)}` },
      currency: "both", baseCost: { bits: 22000, cores: 18 }, costMult: 2.8,
    },
    {
      id: "gravity_robo", parent: "missile_salvo", gx: 0, gy: -4, max: 2, icon: "gravity", robo: true,
      name: { ja: "重装ガトリング機", en: "HEAVY GUNNER" },
      desc: { ja: "連装ヘビーキャノンで硬い装甲敵やBOSSを直接撃ち抜く重装甲ガンシップ！", en: "Armored gunship firing heavy armor-piercing cannon volleys directly at targets!" },
      effect: l => l === 0 ? { ja: "未配備", en: "Locked" } : { ja: `重装ガトリング機: ${l}機`, en: `Heavy Gunners: ${l}` },
      currency: "bits", baseCost: 3200, costMult: 3.2,
    },
    {
      id: "gravity_collapse", parent: "gravity_robo", gx: 0, gy: -5, max: 2, icon: "gravity", unique: true,
      name: { ja: "重装ツインバレル", en: "TWIN BARREL" },
      desc: { ja: "重装ガトリング機の同時発射数と直撃威力をさらに強化！", en: "Upgrades Heavy Gunner volleys with extra heavy shells and higher impact!" },
      effect: l => l === 0 ? { ja: "3連射", en: "3-Shot Burst" } : { ja: `弾数 +${l}発 / 火力×${(1 + l * 0.45).toFixed(2)}`, en: `+${l} Shell / DMG x${(1 + l * 0.45).toFixed(2)}` },
      currency: "both", baseCost: { bits: 28000, cores: 20 }, costMult: 2.8,
    },
    {
      id: "nova_robo", parent: "berserk_aura", gx: 1, gy: -4, max: 2, icon: "striker", robo: true,
      name: { ja: "ツインキャノン重装機", en: "ASSAULT MECH" },
      desc: { ja: "近中距離まで踏み込み、連装ヘビーブラスターで敵を直接撃ち抜く前衛重ロボ！", en: "Heavy frontline mech advancing to fire dual heavy blasters directly into targets!" },
      effect: l => l === 0 ? { ja: "未配備", en: "Locked" } : { ja: `ツインキャノン重装機: ${l}機`, en: `Assault Mechs: ${l}` },
      currency: "bits", baseCost: 2800, costMult: 3.2,
    },
    {
      id: "nova_super", parent: "nova_robo", gx: 1, gy: -5, max: 2, icon: "bolt", unique: true,
      name: { ja: "高圧ツイン砲身", en: "HEAVY TWIN CANNON" },
      desc: { ja: "ツインキャノン重装機の直撃火力と連射弾数を大きく引き上げる！", en: "Boosts Assault Mech direct twin-cannon impact and extra shot power!" },
      effect: l => l === 0 ? { ja: "通常砲身", en: "Standard" } : { ja: `直撃火力 ×${(1 + l * 0.5).toFixed(1)} / +${l}弾`, en: `Direct DMG x${(1 + l * 0.5).toFixed(1)} / +${l} Shot` },
      currency: "both", baseCost: { bits: 24000, cores: 18 }, costMult: 2.8,
    },
    {
      id: "titan_mech", parent: "gravity_collapse", gx: 0, gy: -6, max: 1, icon: "titan", robo: true, unique: true,
      name: { ja: "合体機 OMEGA TITAN", en: "OMEGA TITAN MECH" },
      desc: { ja: "全ロボ技術の結晶！大型主砲と追尾ミサイルで硬い敵やBOSSを直接撃ち抜く決戦旗艦！", en: "Flagship mech firing heavy main cannons and homing missiles directly at foes!" },
      effect: l => l > 0 ? { ja: "決戦機 OMEGA TITAN 出撃中！", en: "OMEGA TITAN DEPLOYED!" } : { ja: "究極合体ロボ解禁", en: "Unlock Flagship Titan" },
      currency: "both", baseCost: { bits: 120000, cores: 90 }, costMult: 1,
    },
    // 右ルート：経済・回収・レア敵
    {
      id: "val", parent: "root", gx: 1, gy: 0, max: 8, icon: "diamond",
      name: { ja: "資源精製", en: "BIT REFINERY" },
      desc: { ja: "敵を破壊したときの基本BITSドロップ価値を高める。", en: "Increases base BITS value dropped by destroyed nodes." },
      effect: l => ({ ja: `ドロップ価値 ×${(1 + l * 0.15).toFixed(2)}`, en: `Loot Value x${(1 + l * 0.15).toFixed(2)}` }),
      currency: "bits", baseCost: 22, costMult: 2.2,
    },
    {
      id: "sweeper", parent: "val", gx: 2, gy: -1, max: 3, icon: "sweeper", robo: true,
      name: { ja: "回収ドローン", en: "SWEEPER DRONE" },
      desc: { ja: "飛び散った資源の粒を丁寧に回収して回る小型ドローン機。", en: "Sleek collector drones that gather dropped resources cleanly." },
      effect: l => l === 0 ? { ja: "未配備", en: "Locked" } : { ja: `回収ドローン: ${l}機`, en: `Sweepers: ${l}` },
      currency: "bits", baseCost: 110, costMult: 4.0,
    },
    {
      id: "sweeper_mag", parent: "sweeper", gx: 3, gy: -1, max: 4, icon: "magnet",
      name: { ja: "超磁力バキューム", en: "MAGNET FIELD" },
      desc: { ja: "回収ドローンと戦闘ロボの吸引範囲と回収移動速度を大幅強化。", en: "Expands vacuum radius and boost speed of collector drones." },
      effect: l => ({ ja: `吸引 +${l * 55}px / 速度 +${l * 35}%`, en: `Range +${l * 55} / Spd +${l * 35}%` }),
      currency: "bits", baseCost: 120, costMult: 2.8,
    },
    {
      id: "mega_vacuum", parent: "sweeper_mag", gx: 4, gy: -1, max: 2, icon: "vortex",
      name: { ja: "全域ワープ回収", en: "GLOBAL VACUUM" },
      desc: { ja: "画面中に散らばる何百個もの資源を一瞬で吸い上げる超回収装置。", en: "Pulls dropped loot from across the entire battlefield effortlessly." },
      effect: l => l === 0 ? { ja: "未解放", en: "Locked" } : l === 1 ? { ja: "超広域吸引 (+350px)", en: "Wide Vacuum (+350px)" } : { ja: "戦場全域オート吸引 ON", en: "Global Auto-Vacuum ON" },
      currency: "bits", baseCost: 750, costMult: 4.5,
    },
    {
      id: "auto_collector", parent: "mega_vacuum", gx: 4, gy: -2, max: 1, icon: "quanta", unique: true,
      name: { ja: "即時転送リンク", en: "INSTANT LOOT LINK" },
      desc: { ja: "敵を倒した瞬間に50%の資源が直接口座へ加算＋残りも光速吸引！", en: "50% of all dropped loot is instantly banked on kill, plus warp-speed pickup!" },
      effect: l => l > 0 ? { ja: "即時口座転送 ON (+20%ボーナス)", en: "Instant Bank ON (+20% Bonus)" } : { ja: "究極回収システム", en: "Ultimate Loot Bank" },
      currency: "both", baseCost: { bits: 18000, cores: 14 }, costMult: 1,
    },
    {
      id: "gold", parent: "val", gx: 2, gy: 0, max: 5, icon: "star",
      name: { ja: "ゴールド鉱脈", en: "GOLD VEINS" },
      desc: { ja: "少し硬いが報酬5倍の黄金ノードが出現する。", en: "Spawns tough Golden Nodes worth 5x normal BITS." },
      effect: l => l === 0 ? { ja: "未解放", en: "Locked" } : { ja: `出現率 ${l * 7}%`, en: `${l * 7}% Spawn Rate` },
      currency: "bits", baseCost: 150, costMult: 3.1,
    },
    {
      id: "treasure_radar", parent: "gold", gx: 3, gy: 0, max: 4, icon: "sniper",
      name: { ja: "トレジャー探知機", en: "TREASURE RADAR" },
      desc: { ja: "逃走トレジャー敵やゴールド敵の価値と出現率を大幅に引き上げる。", en: "Boosts spawn rate and payout of Gold Nodes and Treasure Runners." },
      effect: l => ({ ja: `レア敵報酬 ×${(1 + l * 0.6).toFixed(2)}`, en: `Rare Payout x${(1 + l * 0.6).toFixed(2)}` }),
      currency: "bits", baseCost: 680, costMult: 3.4,
    },
    {
      id: "jackpot_crit", parent: "treasure_radar", gx: 4, gy: 0, max: 4, icon: "diamond", unique: true,
      name: { ja: "ボーナスドロップ解析", en: "BONUS SALVAGE" },
      desc: { ja: "敵撃破時に確率で×2.5倍の追加BITSを回収できる！", en: "Chance on kill to salvage 2.5x bonus BITS!" },
      effect: l => l === 0 ? { ja: "未解放", en: "Locked" } : { ja: `2.5倍発生率 ${l * 5}%`, en: `${l * 5}% for 2.5x Loot` },
      currency: "both", baseCost: { bits: 9000, cores: 8 }, costMult: 2.5,
    },
    {
      id: "overdrive_drop", parent: "val", gx: 2, gy: 1, max: 5, icon: "flame",
      name: { ja: "連続撃破ボーナス", en: "COMBO PAYOUT" },
      desc: { ja: "部隊の連続破壊コンボに応じて獲得BITSが着実に増える。", en: "Steadily increases BITS earned based on your active kill combo." },
      effect: l => l === 0 ? { ja: "未解放", en: "Locked" } : { ja: `1コンボ +${(l * 1.0).toFixed(1)}% (最大+${l * 25}%)`, en: `+${(l * 1.0).toFixed(1)}%/combo (Max +${l * 25}%)` },
      currency: "bits", baseCost: 340, costMult: 3.2,
    },
    {
      id: "combo_keep", parent: "overdrive_drop", gx: 3, gy: 1, max: 4, icon: "hourglass",
      name: { ja: "コンボ維持コンデンサ", en: "COMBO CAPACITOR" },
      desc: { ja: "コンボの受付時間を延長し、コンボ報酬の上限を引き上げる。", en: "Extends combo decay window and raises maximum combo bonus cap." },
      effect: l => ({ ja: `維持 +${l * 1.2}秒 / 上限倍率 ×${(1 + l * 0.35).toFixed(2)}`, en: `+${l * 1.2}s Hold / Cap x${(1 + l * 0.35).toFixed(2)}` }),
      currency: "bits", baseCost: 780, costMult: 3.5,
    },
    {
      id: "bounty_hunter", parent: "combo_keep", gx: 4, gy: 1, max: 4, icon: "boss",
      name: { ja: "大型バウンティ契約", en: "TITAN BOUNTY" },
      desc: { ja: "BOSS・アーマー敵・ジャガーノート撃破時の報酬を大きく引き上げる！", en: "Boosts loot multiplier against Bosses, Armored Nodes & Juggernauts." },
      effect: l => ({ ja: `大型敵報酬 ×${(1 + l * 0.25).toFixed(2)}`, en: `Elite Loot x${(1 + l * 0.25).toFixed(2)}` }),
      currency: "both", baseCost: { bits: 8000, cores: 7 }, costMult: 2.5,
    },
    // 左ルート：時間・機体スペック・戦場展開
    {
      id: "time", parent: "root", gx: -1, gy: 0, max: 6, icon: "battery",
      name: { ja: "大容量バッテリー", en: "MEGA BATTERY" },
      desc: { ja: "ロボット部隊の1回の出撃稼働時間を延ばす。", en: "Extends the base duration of each deployment." },
      effect: l => ({ ja: `基礎出撃時間 +${l * 3}秒`, en: `Base Run Time +${l * 3}s` }),
      currency: "bits", baseCost: 26, costMult: 2.6,
    },
    {
      id: "robo_atk", parent: "time", gx: -2, gy: -1, max: 8, icon: "wrench",
      name: { ja: "全機体 武装強化", en: "SQUAD FIREPOWER" },
      desc: { ja: "すべてのロボットと司令官の攻撃力を底上げする。", en: "Boosts attack damage for all robots and your Commander." },
      effect: l => ({ ja: `攻撃力 ×${(1 + l * 0.14).toFixed(2)}`, en: `Damage x${(1 + l * 0.14).toFixed(2)}` }),
      currency: "bits", baseCost: 55, costMult: 2.25,
    },
    {
      id: "armor_pierce", parent: "robo_atk", gx: -3, gy: -1, max: 5, icon: "shield",
      name: { ja: "対アーマー徹甲弾", en: "ARMOR BREAKER" },
      desc: { ja: "シールド敵・ジャガーノート・BOSSへの直撃ダメージを増やす。", en: "Deals bonus direct damage to armored nodes, Juggernauts, and Bosses." },
      effect: l => ({ ja: `対重装甲＆BOSS ×${(1 + l * 0.15).toFixed(2)}`, en: `vs Armor/Boss x${(1 + l * 0.15).toFixed(2)}` }),
      currency: "bits", baseCost: 520, costMult: 2.5,
    },
    {
      id: "plasma_ammo", parent: "armor_pierce", gx: -4, gy: -1, max: 4, icon: "flame",
      name: { ja: "高貫通ヘビー弾頭", en: "HEAVY WARHEADS" },
      desc: { ja: "ミサイル・重装ガトリング・ツインキャノンの直撃威力をさらに強化！", en: "Boosts direct shell and missile firepower across heavy robots." },
      effect: l => ({ ja: `重武装直撃火力 ×${(1 + l * 0.14).toFixed(2)}`, en: `Heavy Weapon DMG x${(1 + l * 0.14).toFixed(2)}` }),
      currency: "both", baseCost: { bits: 7500, cores: 7 }, costMult: 2.5,
    },
    {
      id: "robo_spd", parent: "time", gx: -2, gy: 0, max: 6, icon: "speed",
      name: { ja: "ブースター強化", en: "TURBO THRUSTERS" },
      desc: { ja: "全ロボットの巡航速度と射撃テンポを引き上げる。", en: "Smoothly improves cruising speed and attack cadence across your squad." },
      effect: l => ({ ja: `射撃＆機動力 +${l * 10}%`, en: `Fire & Move +${l * 10}%` }),
      currency: "bits", baseCost: 75, costMult: 2.75,
    },
    {
      id: "hyper_ai", parent: "robo_spd", gx: -3, gy: 0, max: 4, icon: "brain",
      name: { ja: "精密照準AI", en: "PRECISION AI" },
      desc: { ja: "全ロボットの直接射撃にクリティカルヒット確率を付与！", en: "Grants direct critical strike chance to all robot attacks." },
      effect: l => l === 0 ? { ja: "未解放", en: "Locked" } : { ja: `クリティカル率 +${l * 7}%`, en: `Crit Chance +${l * 7}%` },
      currency: "bits", baseCost: 980, costMult: 3.4,
    },
    {
      id: "chain_overload", parent: "hyper_ai", gx: -4, gy: 0, max: 3, icon: "bolt", unique: true,
      name: { ja: "弱点集中ロック", en: "WEAKPOINT LOCK" },
      desc: { ja: "ロボットのクリティカル発生時、直撃ダメージ倍率をさらに引き上げる！", en: "Increases robot critical hit damage multiplier on direct shots." },
      effect: l => l === 0 ? { ja: "未解放", en: "Locked" } : { ja: `クリティカル倍率 +${(l * 0.22).toFixed(2)}`, en: `Crit Mult +${(l * 0.22).toFixed(2)}` },
      currency: "both", baseCost: { bits: 11000, cores: 10 }, costMult: 2.6,
    },
    {
      id: "spawn", parent: "time", gx: -2, gy: 1, max: 5, icon: "swarm",
      name: { ja: "敵出現テンポ強化", en: "TARGET FLOW" },
      desc: { ja: "戦場に現れる敵の補充テンポと同時上限を適度に増やす。", en: "Steadily raises enemy replacement rate and arena target count." },
      effect: l => ({ ja: `湧き +${l * 15}% / 上限 +${l * 5}体`, en: `Spawn +${l * 15}% / Cap +${l * 5}` }),
      currency: "bits", baseCost: 90, costMult: 2.8,
    },
    {
      id: "swarm_mode", parent: "spawn", gx: -3, gy: 1, max: 4, icon: "swarm",
      name: { ja: "戦域ズームアウト拡張", en: "ARENA EXPANSION" },
      desc: { ja: "戦場マップを見やすく広げ、より多くの敵とロボットが伸び伸び戦えるようにする。", en: "Expands battlefield dimensions cleanly so your squad has room to maneuver." },
      effect: l => l === 0 ? { ja: "通常戦場", en: "Normal" } : { ja: `戦場×${(1 + l * 0.14).toFixed(2)} / 上限+${l * 8}体`, en: `Scale x${(1 + l * 0.14).toFixed(2)} / Cap +${l * 8}` },
      currency: "bits", baseCost: 900, costMult: 3.4,
    },
    {
      id: "mega_swarm", parent: "swarm_mode", gx: -4, gy: 1, max: 3, icon: "swarm",
      name: { ja: "広域前線展開", en: "FRONTIER EXPANSION" },
      desc: { ja: "敵の上限と補充をさらに増やし、見やすい大編隊戦を展開する。", en: "Expands frontline enemy cap cleanly for larger readable battles." },
      effect: l => ({ ja: `敵上限さらに +${l * 10}体`, en: `Cap +${l * 10} Targets` }),
      currency: "both", baseCost: { bits: 9000, cores: 8 }, costMult: 2.6,
    },
    {
      id: "split_node", parent: "swarm_mode", gx: -3, gy: 2, max: 4, icon: "shield",
      name: { ja: "重装甲ターゲット索敵", en: "HEAVY TARGET SCAN" },
      desc: { ja: "報酬の高いアーマー敵の出現率を増やし、1体あたりの稼ぎを高める。", en: "Increases spawn rate of rewarding Armored Nodes." },
      effect: l => l === 0 ? { ja: "未解放", en: "Locked" } : { ja: `アーマー敵出現 +${l * 5}%`, en: `+${l * 5}% Armored Nodes` },
      currency: "bits", baseCost: 620, costMult: 3.2,
    },
    {
      id: "bomb_factory", parent: "split_node", gx: -4, gy: 2, max: 4, icon: "wrench", unique: true,
      name: { ja: "装甲粉砕チューン", en: "ARMOR SHREDDER" },
      desc: { ja: "全ロボットのアーマー敵＆BOSSへの直接貫通ダメージをさらに強化！", en: "Boosts all robot direct firepower against Armored Nodes and Bosses." },
      effect: l => l === 0 ? { ja: "未解放", en: "Locked" } : { ja: `対装甲＆BOSS火力 +${l * 14}%`, en: `vs Armor/Boss +${l * 14}%` },
      currency: "both", baseCost: { bits: 7200, cores: 6 }, costMult: 2.5,
    },
    // 下ルート：第2通貨CORES・BOSS・セクター増幅
    {
      id: "core_unlock", parent: "root", gx: 0, gy: 1, max: 1, icon: "core",
      name: { ja: "コア結晶スキャン", en: "CORE SCANNER" },
      desc: { ja: "紫色のレアノードが出現し、上位通貨「CORES」を抽出できるようになる。", en: "Unlocks purple Core Nodes that drop CORES for multiplier tech." },
      effect: l => l > 0 ? { ja: "CORES抽出解放済み", en: "CORES Unlocked" } : { ja: "第2通貨ルート解放", en: "Unlock CORES" },
      currency: "bits", baseCost: 900, costMult: 1,
    },
    {
      id: "core_atk", parent: "core_unlock", gx: -1, gy: 2, max: 8, icon: "reactor",
      name: { ja: "量子リアクター", en: "CORE REACTOR" },
      desc: { ja: "CORESを使い、全部隊と司令官の攻撃力を乗算で引き上げる。", en: "Multiplies all squad and Commander damage." },
      effect: l => ({ ja: `全ダメージ ×${Math.pow(1.14, l).toFixed(2)}`, en: `Total DMG x${Math.pow(1.14, l).toFixed(2)}` }),
      currency: "cores", baseCost: 6, costMult: 2.3,
    },
    {
      id: "core_crit_dmg", parent: "core_atk", gx: -1, gy: 3, max: 5, icon: "bolt",
      name: { ja: "クリティカル精密炉", en: "CRIT AMPLIFIER" },
      desc: { ja: "クリティカル発生時の直撃ダメージ倍率を引き上げる。", en: "Increases critical hit damage multiplier." },
      effect: l => ({ ja: `クリ倍率 ×${(2.0 + l * 0.35).toFixed(2)}`, en: `Crit Multiplier x${(2.0 + l * 0.35).toFixed(2)}` }),
      currency: "cores", baseCost: 14, costMult: 2.3,
    },
    {
      id: "core_val", parent: "core_unlock", gx: 1, gy: 2, max: 8, icon: "diamond",
      name: { ja: "軌道精錬所", en: "ORBITAL REFINERY" },
      desc: { ja: "CORESを使い、獲得するBITSを乗算で増やす。", en: "Multiplies all BITS income." },
      effect: l => ({ ja: `獲得BITS ×${Math.pow(1.15, l).toFixed(2)}`, en: `BITS Gain x${Math.pow(1.15, l).toFixed(2)}` }),
      currency: "cores", baseCost: 6, costMult: 2.3,
    },
    {
      id: "core_drop_rate", parent: "core_val", gx: 1, gy: 3, max: 5, icon: "core",
      name: { ja: "高純度コア抽出", en: "PURE CORES" },
      desc: { ja: "コア結晶ノードとBOSSからドロップするCORES量を増やす。", en: "Increases CORES dropped from Core Nodes and Bosses." },
      effect: l => ({ ja: `CORES獲得 ×${(1 + l * 0.25).toFixed(2)}`, en: `CORES Gain x${(1 + l * 0.25).toFixed(2)}` }),
      currency: "cores", baseCost: 14, costMult: 2.4,
    },
    {
      id: "boss_unlock", parent: "core_unlock", gx: 0, gy: 2, max: 1, icon: "boss",
      name: { ja: "BOSSノード襲来", en: "SECTOR BOSS" },
      desc: { ja: "各セクターの巨大BOSSが出現！規定数撃破で次のセクターが解放される！", en: "Spawns Sector Bosses! Defeat required Bosses to unlock higher Sectors!" },
      effect: l => l > 0 ? { ja: "BOSS出現中", en: "Boss Active" } : { ja: "セクター進行＆大量報酬", en: "Unlocks Sector Progression" },
      currency: "cores", baseCost: 6, costMult: 1,
    },
    {
      id: "boss_rush", parent: "boss_unlock", gx: 0, gy: 3, max: 4, icon: "boss",
      name: { ja: "BOSS連続襲来", en: "BOSS RUSH" },
      desc: { ja: "BOSSの再出現間隔が短くなり、撃破報酬が増加する！", en: "Bosses arrive faster and drop increased rewards." },
      effect: l => ({ ja: `BOSS湧き短縮 / 報酬 ×${(1 + l * 0.45).toFixed(2)}`, en: `Faster Boss / Loot x${(1 + l * 0.45).toFixed(2)}` }),
      currency: "cores", baseCost: 22, costMult: 2.9,
    },
    {
      id: "sector_amplifier", parent: "boss_rush", gx: 0, gy: 4, max: 5, icon: "sector",
      name: { ja: "セクター倍率増幅器", en: "SECTOR AMP" },
      desc: { ja: "セクター2以降の報酬倍率をさらに引き上げる！", en: "Further multiplies the reward bonus of higher Sectors." },
      effect: l => ({ ja: `セクター報酬さらに ×${(1 + l * 0.12).toFixed(2)}`, en: `Sector Bonus x${(1 + l * 0.12).toFixed(2)}` }),
      currency: "cores", baseCost: 35, costMult: 2.4,
    },
    {
      id: "omega_protocol", parent: "sector_amplifier", gx: 0, gy: 5, max: 6, icon: "crown",
      name: { ja: "オメガ・プロトコル", en: "OMEGA PROTOCOL" },
      desc: { ja: "通常技術ツリーの極致。全火力×1.18＆全報酬×1.18の乗算強化！", en: "Pinnacle of standard tech: multiplies both damage and loot by 1.18x per level." },
      effect: l => ({ ja: `全火力＆全報酬 ×${Math.pow(1.18, l).toFixed(2)}`, en: `DMG & Loot x${Math.pow(1.18, l).toFixed(2)}` }),
      currency: "both", baseCost: { bits: 80000, cores: 80 }, costMult: 2.2,
    },
  ];

  /* =========================
     5. QUANTUM TREE (24 NODES / TIER-1 PRESTIGE)
  ========================= */
  const QUANTUM_TREE = [
    {
      id: "q_root", parent: null, gx: 0, gy: 0, max: 1, icon: "quanta",
      name: { ja: "量子特異点", en: "QUANTUM CORE" },
      desc: { ja: "量子転生（QUANTUM REBOOT）で得たQUANTAで、永続メタ強化を解放しよう。", en: "Permanent Tier-1 meta-upgrades powered by QUANTA." },
      effect: () => ({ ja: "量子コア 稼働中", en: "Quantum Core Online" }),
      currency: "quanta", baseCost: 0, costMult: 1,
    },
    {
      id: "q_start_bits", parent: "q_root", gx: 0, gy: -1, max: 6, icon: "diamond",
      name: { ja: "開幕ワープ資金", en: "WARP SEED" },
      desc: { ja: "転生直後から初期BITSを所持した状態でスタートし、序盤を高速突破！", en: "Start every Reboot with bonus BITS to blast past early upgrades." },
      effect: l => l === 0 ? { ja: "初期 0 BITS", en: "Start 0 BITS" } : { ja: `転生時 初期 ${window.RB.fmt(l * l * 250)} BITS`, en: `Start w/ ${window.RB.fmt(l * l * 250)} BITS` },
      currency: "quanta", baseCost: 2, costMult: 2.4,
    },
    {
      id: "q_start_squad", parent: "q_start_bits", gx: -1, gy: -2, max: 1, icon: "striker",
      name: { ja: "量子常駐ストライカー", en: "ETERNAL STRIKER" },
      desc: { ja: "転生直後からストライカーが+1機常駐配備された状態で出撃できる。", en: "Permanently adds +1 extra Striker right after Reboot." },
      effect: l => ({ ja: `常駐ストライカー +${l}機`, en: `Permanent Striker +${l}` }),
      currency: "quanta", baseCost: 5, costMult: 1,
    },
    {
      id: "q_mod_slot", parent: "q_start_squad", gx: -2, gy: -2, max: 1, icon: "module", unique: true,
      name: { ja: "モジュール拡張ポート", en: "MODULE PORT +1" },
      desc: { ja: "戦術モジュールの装備可能スロットを +1枠 拡張する！", en: "Permanently unlocks +1 Commander Module slot!" },
      effect: l => l > 0 ? { ja: "モジュール枠 +1 解放済み", en: "+1 Module Slot Active" } : { ja: "装備枠 +1", en: "+1 Module Slot" },
      currency: "quanta", baseCost: 18, costMult: 1,
    },
    {
      id: "q_start_sweep", parent: "q_start_bits", gx: 1, gy: -2, max: 1, icon: "sweeper",
      name: { ja: "量子常駐回収機", en: "ETERNAL SWEEPER" },
      desc: { ja: "転生直後から回収ドローンが常駐配備され、1周目から資源を回収！", en: "Permanently deploys a Sweeper Drone immediately after Reboot." },
      effect: l => ({ ja: `常駐回収ドローン +${l}機`, en: `Permanent Sweeper +${l}` }),
      currency: "quanta", baseCost: 5, costMult: 1,
    },
    {
      id: "q_chal_amp", parent: "q_start_sweep", gx: 2, gy: -2, max: 3, icon: "challenge", unique: true,
      name: { ja: "チャレンジ戦術増幅", en: "CHALLENGE MASTERY" },
      desc: { ja: "達成したチャレンジ1個ごとに、全火力と全報酬がさらに +8% される！", en: "Grants +8% damage & loot per completed Tactical Challenge!" },
      effect: l => l === 0 ? { ja: "未解放", en: "Locked" } : { ja: `チャレンジ1個につき +${l * 8}%`, en: `+${l * 8}% per Challenge` },
      currency: "quanta", baseCost: 16, costMult: 2.8,
    },
    {
      id: "q_titan_evo", parent: "q_start_bits", gx: 0, gy: -2, max: 1, icon: "titan", unique: true,
      name: { ja: "常駐タイタン展開", en: "ETERNAL TITAN" },
      desc: { ja: "究極決戦機 OMEGA TITAN が転生直後から常時出撃する！", en: "Permanently deploys OMEGA TITAN flagship from run 1!" },
      effect: l => l === 0 ? { ja: "未解放", en: "Locked" } : { ja: "常駐タイタン配備中", en: "Permanent Titan Active" },
      currency: "quanta", baseCost: 35, costMult: 1,
    },
    {
      id: "q_clone_army", parent: "q_titan_evo", gx: 0, gy: -3, max: 3, icon: "reactor", unique: true,
      name: { ja: "量子エリート改装", en: "QUANTUM ELITE FRAME" },
      desc: { ja: "機体数を増やさず、全ロボットの直接射撃火力を1段階ずつ高純度強化する！", en: "Upgrades every robot's direct weapon output cleanly without cluttering the screen!" },
      effect: l => l === 0 ? { ja: "未解放", en: "Locked" } : { ja: `全ロボ直接火力 ×${(1 + l * 0.28).toFixed(2)}`, en: `All Robot DMG x${(1 + l * 0.28).toFixed(2)}` },
      currency: "quanta", baseCost: 90, costMult: 3.4,
    },
    {
      id: "q_bits_mult", parent: "q_root", gx: 1, gy: 0, max: 10, icon: "diamond",
      name: { ja: "量子精製炉", en: "QUANTUM MINT" },
      desc: { ja: "全セクターでの獲得BITSを永続で乗算倍増させる！", en: "Permanently multiplies all BITS gained across every sector." },
      effect: l => ({ ja: `永続BITS ×${Math.pow(1.16, l).toFixed(2)}`, en: `Permanent BITS x${Math.pow(1.16, l).toFixed(2)}` }),
      currency: "quanta", baseCost: 2, costMult: 2.2,
    },
    {
      id: "q_quanta_gain", parent: "q_bits_mult", gx: 2, gy: -1, max: 8, icon: "quanta",
      name: { ja: "クォンタ収穫増幅", en: "QUANTA HARVEST" },
      desc: { ja: "量子転生とBOSSドロップで手に入るQUANTA量を大幅に増やす。", en: "Increases QUANTA earned from Reboots and high-sector Boss drops." },
      effect: l => ({ ja: `QUANTA獲得 ×${(1 + l * 0.25).toFixed(2)}`, en: `QUANTA Gain x${(1 + l * 0.25).toFixed(2)}` }),
      currency: "quanta", baseCost: 5, costMult: 2.4,
    },
    {
      id: "q_core_mult", parent: "q_bits_mult", gx: 2, gy: 0, max: 6, icon: "core",
      name: { ja: "コア合成アクセラレータ", en: "CORE SYNTH" },
      desc: { ja: "獲得するCORESを永続で倍増させる。", en: "Permanently multiplies all CORES earned." },
      effect: l => ({ ja: `永続CORES ×${Math.pow(1.2, l).toFixed(2)}`, en: `Permanent CORES x${Math.pow(1.2, l).toFixed(2)}` }),
      currency: "quanta", baseCost: 5, costMult: 2.4,
    },
    {
      id: "q_cost_cut", parent: "q_bits_mult", gx: 2, gy: 1, max: 5, icon: "wrench",
      name: { ja: "技術コスト圧縮", en: "COST COMPRESSION" },
      desc: { ja: "通常TECH TREEの全アップグレード価格を永続で大幅割引！", en: "Permanently discounts all upgrade costs in the Tech Tree." },
      effect: l => ({ ja: `通常ツリー価格 -${l * 12}%`, en: `Tech Tree Costs -${l * 12}%` }),
      currency: "quanta", baseCost: 6, costMult: 3.2,
    },
    {
      id: "q_passive_bits", parent: "q_core_mult", gx: 3, gy: 0, max: 5, icon: "battery", unique: true,
      name: { ja: "量子マイニング", en: "QUANTUM MINER" },
      desc: { ja: "ツリー画面で考えている間も、毎秒自動でBITSを採掘し続ける！", en: "Automatically generates BITS every second while browsing menus!" },
      effect: l => l === 0 ? { ja: "未解放", en: "Locked" } : { ja: `毎秒ベストランの ${l * 4}% 採掘`, en: `Mines ${l * 4}% Best Run/s` },
      currency: "quanta", baseCost: 14, costMult: 3.5,
    },
    {
      id: "q_atk_mult", parent: "q_root", gx: -1, gy: 0, max: 10, icon: "reactor",
      name: { ja: "量子出力アンプ", en: "QUANTUM POWER" },
      desc: { ja: "全ロボットと司令官の攻撃力を永続で乗算倍増させる！", en: "Permanently multiplies all damage across every run." },
      effect: l => ({ ja: `永続ダメージ ×${Math.pow(1.16, l).toFixed(2)}`, en: `Permanent DMG x${Math.pow(1.16, l).toFixed(2)}` }),
      currency: "quanta", baseCost: 2, costMult: 2.2,
    },
    {
      id: "q_spd_mult", parent: "q_atk_mult", gx: -2, gy: -1, max: 6, icon: "speed",
      name: { ja: "時間圧縮ドライブ", en: "CHRONO DRIVE" },
      desc: { ja: "全ロボの移動・攻撃テンポを永続で高速化する。", en: "Permanently boosts attack and movement speed of all units." },
      effect: l => ({ ja: `永続速度 +${l * 10}%`, en: `Permanent Speed +${l * 10}%` }),
      currency: "quanta", baseCost: 5, costMult: 3.1,
    },
    {
      id: "q_time_add", parent: "q_atk_mult", gx: -2, gy: 0, max: 6, icon: "hourglass",
      name: { ja: "永久電池セル", en: "QUANTUM CELL" },
      desc: { ja: "すべての出撃の基礎稼働時間を永続で延長する。", en: "Permanently adds extra base seconds to every deployment." },
      effect: l => ({ ja: `永続出撃時間 +${l * 4}秒`, en: `Permanent Time +${l * 4}s` }),
      currency: "quanta", baseCost: 4, costMult: 2.9,
    },
    {
      id: "q_speed_3x", parent: "q_atk_mult", gx: -2, gy: 1, max: 1, icon: "speed", unique: true,
      name: { ja: "3倍速ハイパー観戦", en: "3x HYPER SPEED" },
      desc: { ja: "バトル画面の観戦スピード切替に「3x」を解禁する！", en: "Unlocks 3x ultra-fast battle speed toggle!" },
      effect: l => l > 0 ? { ja: "3x モード解放済み", en: "3x Speed Unlocked" } : { ja: "1x / 2x / 3x 切替", en: "Unlock 3x Toggle" },
      currency: "quanta", baseCost: 8, costMult: 1,
    },
    {
      id: "q_swarm_cap", parent: "q_time_add", gx: -3, gy: 0, max: 4, icon: "swarm",
      name: { ja: "戦域ターゲット拡張", en: "TARGET CAPACITY" },
      desc: { ja: "戦場の最大敵上限を永続で+8体ずつ広げる。", en: "Permanently raises arena enemy cap by +8 per level." },
      effect: l => ({ ja: `永続 敵上限 +${l * 8}体`, en: `Permanent Cap +${l * 8}` }),
      currency: "quanta", baseCost: 12, costMult: 3.3,
    },
    {
      id: "q_cmd_god", parent: "q_root", gx: 0, gy: 1, max: 5, icon: "cannon",
      name: { ja: "司令官・量子覚醒", en: "COMMANDER ASCEND" },
      desc: { ja: "プレイヤー自身の火力×1.25・同時ロック+2・指揮オーラ強化！", en: "Boosts Commander damage x1.25, adds +2 locks, and amplifies Aura." },
      effect: l => ({ ja: `司令官火力 ×${Math.pow(1.25, l).toFixed(2)} / ロック+${l * 2}`, en: `CMD DMG x${Math.pow(1.25, l).toFixed(2)} / +${l * 2} Locks` }),
      currency: "quanta", baseCost: 5, costMult: 2.5,
    },
    {
      id: "q_fever_perm", parent: "q_cmd_god", gx: -1, gy: 2, max: 4, icon: "prism", unique: true,
      name: { ja: "開幕フィーバー突入", en: "INSTANT FEVER" },
      desc: { ja: "出撃開始と同時にFEVER TIMEが自動発動してロケットスタート！", en: "Automatically triggers FEVER TIME at the start of every deployment!" },
      effect: l => l === 0 ? { ja: "未解放", en: "Locked" } : { ja: `開幕 ${l * 3.5}秒間 FEVER`, en: `Start w/ ${l * 3.5}s FEVER` },
      currency: "quanta", baseCost: 16, costMult: 3.5,
    },
    {
      id: "q_boss_quanta", parent: "q_cmd_god", gx: 1, gy: 2, max: 5, icon: "boss", unique: true,
      name: { ja: "BOSSクォンタ抽出", en: "BOSS QUANTA TAP" },
      desc: { ja: "セクター4以上のBOSS撃破で直接QUANTAがドロップ！", en: "Bosses in Sector 4+ directly drop QUANTA on defeat!" },
      effect: l => l === 0 ? { ja: "未解放", en: "Locked" } : { ja: `BOSS直接QUANTA ×${l}`, en: `Direct Boss Quanta x${l}` },
      currency: "quanta", baseCost: 18, costMult: 3.5,
    },
    {
      id: "q_singularity", parent: "q_cmd_god", gx: 0, gy: 2, max: 5, icon: "quanta",
      name: { ja: "特異点オーバーロード", en: "SINGULARITY CORE" },
      desc: { ja: "全セクターの報酬と全火力を同時に×1.22倍する究極量子コア！", en: "Multiplies both total damage and total loot by 1.22x per level!" },
      effect: l => ({ ja: `全火力＆全報酬 ×${Math.pow(1.22, l).toFixed(2)}`, en: `DMG & Loot x${Math.pow(1.22, l).toFixed(2)}` }),
      currency: "quanta", baseCost: 25, costMult: 2.6,
    },
    {
      id: "q_astra_gate", parent: "q_singularity", gx: 0, gy: 3, max: 1, icon: "astra", unique: true,
      name: { ja: "星域アセンション門", en: "ASCENSION GATE" },
      desc: { ja: "第3層「ASCENSION（星域転生）」の封印を解き、ASTRA獲得倍率を×1.35倍！", en: "Unlocks full power of Tier-2 Stellar Ascension and boosts ASTRA gain x1.35!" },
      effect: l => l > 0 ? { ja: "星域アセンション開放 (ASTRA ×1.35)", en: "Ascension Boosted (ASTRA x1.35)" } : { ja: "第3層ブレイクスルー", en: "Tier-2 Breakthrough" },
      currency: "quanta", baseCost: 180, costMult: 1,
    },
    {
      id: "q_infinite_q", parent: "q_astra_gate", gx: 0, gy: 4, max: 10, icon: "infinity",
      name: { ja: "量子オーバーフロー", en: "QUANTUM OVERFLOW" },
      desc: { ja: "余剰QUANTAを注ぎ込み、全火力×1.15＆全報酬×1.15をさらに積む！", en: "Channel excess QUANTA for 1.15x damage & loot per level!" },
      effect: l => ({ ja: `量子倍率 ×${Math.pow(1.15, l).toFixed(2)}`, en: `Overflow Mult x${Math.pow(1.15, l).toFixed(2)}` }),
      currency: "quanta", baseCost: 240, costMult: 2.2,
    },
  ];

  /* =========================
     6. ASCENSION TREE (19 NODES / TIER-2 PRESTIGE / ASTRA)
  ========================= */
  const ASCENSION_TREE = [
    {
      id: "a_root", parent: null, gx: 0, gy: 0, max: 1, icon: "astra",
      name: { ja: "星域玉座", en: "ASTRA THRONE" },
      desc: { ja: "第2転生（STELLAR ASCENSION）で得るASTRAを使い、Sector 10と完全クリアへ到達せよ！", en: "Tier-2 Celestial Prestige tree. Conquer Sector 10 and unlock ETERNAL OMEGA!" },
      effect: () => ({ ja: "星域玉座 起動中", en: "Astra Throne Active" }),
      currency: "astra", baseCost: 0, costMult: 1,
    },
    // 上：Mk.II進化・第2合体決戦機 SOLAR DREADNOUGHT・5枠目モジュール
    {
      id: "a_mk2", parent: "a_root", gx: 0, gy: -1, max: 4, icon: "striker",
      name: { ja: "全ロボ Mk.II 進化", en: "FLEET MK.II EVO" },
      desc: { ja: "全ロボットのフレームを星域合金へ刷新！基礎火力×1.30倍＆機体が強化！", en: "Reforges every robot to Mk.II+ alloy: 1.30x base damage per rank!" },
      effect: l => ({ ja: `全ロボフレーム火力 ×${Math.pow(1.3, l).toFixed(2)}`, en: `Fleet Frame DMG x${Math.pow(1.3, l).toFixed(2)}` }),
      currency: "astra", baseCost: 2, costMult: 2.6,
    },
    {
      id: "a_dreadnought", parent: "a_mk2", gx: 0, gy: -2, max: 1, icon: "dread", robo: true, unique: true,
      name: { ja: "決戦母艦 DREADNOUGHT", en: "SOLAR DREADNOUGHT" },
      desc: { ja: "第2の超巨大合体母艦！高出力ヘビーボルトと貫通レール主砲でBOSSを正面から撃ち抜く！", en: "Deploys the colossal Solar Dreadnought firing heavy golden bolts & piercing rail cannons!" },
      effect: l => l === 0 ? { ja: "未配備", en: "Locked" } : { ja: "SOLAR DREADNOUGHT 常駐配備中", en: "Solar Dreadnought Active" },
      currency: "astra", baseCost: 12, costMult: 1,
    },
    {
      id: "a_titan_legion", parent: "a_mk2", gx: -1, gy: -2, max: 3, icon: "titan",
      name: { ja: "決戦旗艦オーバークロック", en: "FLAGSHIP OVERCLOCK" },
      desc: { ja: "OMEGA TITAN と SOLAR DREADNOUGHT の主砲威力を大きく引き上げる！", en: "Boosts Omega Titan & Solar Dreadnought main battery firepower significantly!" },
      effect: l => ({ ja: `決戦機 主砲火力 ×${(1 + l * 0.4).toFixed(1)}`, en: `Flagship DMG x${(1 + l * 0.4).toFixed(1)}` }),
      currency: "astra", baseCost: 10, costMult: 3.6,
    },
    {
      id: "a_mod_slot5", parent: "a_mk2", gx: 1, gy: -2, max: 1, icon: "module", unique: true,
      name: { ja: "モジュール5枠目解放", en: "5TH MODULE SLOT" },
      desc: { ja: "戦術モジュールの最終スロットを開放し、夢の5枚シナジービルドを可能に！", en: "Unlocks the ultimate 5th Commander Module slot!" },
      effect: l => l > 0 ? { ja: "最大5スロット解放済み", en: "5th Slot Active" } : { ja: "モジュール枠 +1", en: "+1 Module Slot" },
      currency: "astra", baseCost: 18, costMult: 1,
    },
    {
      id: "a_god_fleet", parent: "a_dreadnought", gx: 0, gy: -3, max: 3, icon: "crown", unique: true,
      name: { ja: "星間無敵艦隊", en: "CELESTIAL ARMADA" },
      desc: { ja: "全部隊の攻撃速度+18%・クリ率+10%・全ダメージ×1.25の星間艦隊ドクトリン！", en: "+18% attack speed, +10% crit chance, and 1.25x damage for the entire armada!" },
      effect: l => ({ ja: `速度+${l * 15}% / クリ+${l * 10}% / 火力×${Math.pow(1.25, l).toFixed(2)}`, en: `Spd +${l * 15}% / Crit +${l * 10}% / x${Math.pow(1.25, l).toFixed(2)}` }),
      currency: "astra", baseCost: 30, costMult: 2.8,
    },
    // 右：ASTRA/QUANTA/BITS 指数経済
    {
      id: "a_loot_exp", parent: "a_root", gx: 1, gy: 0, max: 6, icon: "diamond",
      name: { ja: "星域精錬マトリクス", en: "STELLAR MINT" },
      desc: { ja: "全セクターでの獲得BITSを星域倍率（×1.28/Lv）で引き上げる！", en: "Multiplies all BITS earned by 1.28x per level!" },
      effect: l => ({ ja: `星域BITS ×${Math.pow(1.28, l).toFixed(2)}`, en: `Stellar BITS x${Math.pow(1.28, l).toFixed(2)}` }),
      currency: "astra", baseCost: 1, costMult: 2.4,
    },
    {
      id: "a_quanta_keep", parent: "a_loot_exp", gx: 2, gy: -1, max: 5, icon: "quanta",
      name: { ja: "量子記憶継承", en: "QUANTUM MEMORY" },
      desc: { ja: "アセンション直後からQUANTAを所持した状態でスタート＆QUANTA獲得+25%/Lv！", en: "Start Ascensions with bonus QUANTA and +25% QUANTA gain per level!" },
      effect: l => ({ ja: `初期QUANTA ${l * l * 15} / QUANTA×${(1 + l * 0.25).toFixed(2)}`, en: `Start ${l * l * 15} Q / Gain x${(1 + l * 0.25).toFixed(2)}` }),
      currency: "astra", baseCost: 4, costMult: 2.6,
    },
    {
      id: "a_astra_gain", parent: "a_loot_exp", gx: 2, gy: 0, max: 6, icon: "astra",
      name: { ja: "星域収穫アンプ", en: "ASTRA HARVEST" },
      desc: { ja: "アセンションと高セクターBOSSから手に入るASTRA獲得量を大幅増強！", en: "Boosts ASTRA harvested from Ascensions and Boss drops!" },
      effect: l => ({ ja: `ASTRA獲得 ×${(1 + l * 0.3).toFixed(1)}`, en: `ASTRA Gain x${(1 + l * 0.3).toFixed(1)}` }),
      currency: "astra", baseCost: 4, costMult: 2.6,
    },
    {
      id: "a_auto_tech", parent: "a_loot_exp", gx: 2, gy: 1, max: 4, icon: "battery", unique: true,
      name: { ja: "星域スターターパック", en: "STELLAR BOOTSTRAP" },
      desc: { ja: "アセンション直後から大量のBITS＆CORESを持ち、1分で前線復帰できる！", en: "Begin every Ascension with massive starter BITS & CORES!" },
      effect: l => l === 0 ? { ja: "未解放", en: "Locked" } : { ja: `開始時 ${window.RB.fmt(l * l * 4000)} BITS & ${l * 15} CORES`, en: `Start ${window.RB.fmt(l * l * 4000)} BITS & ${l * 15} CORES` },
      currency: "astra", baseCost: 6, costMult: 2.8,
    },
    // 左：超火力・タイタン特攻・4倍速
    {
      id: "a_dmg_exp", parent: "a_root", gx: -1, gy: 0, max: 6, icon: "reactor",
      name: { ja: "恒星炉心出力", en: "SOLAR REACTOR" },
      desc: { ja: "全ロボットと司令官の攻撃力を星域倍率（×1.28/Lv）で引き上げる！", en: "Multiplies all damage by 1.28x per level!" },
      effect: l => ({ ja: `星域ダメージ ×${Math.pow(1.28, l).toFixed(2)}`, en: `Stellar DMG x${Math.pow(1.28, l).toFixed(2)}` }),
      currency: "astra", baseCost: 1, costMult: 2.4,
    },
    {
      id: "a_boss_slayer", parent: "a_dmg_exp", gx: -2, gy: -1, max: 4, icon: "boss",
      name: { ja: "タイタン処刑プロトコル", en: "TITAN EXECUTIONER" },
      desc: { ja: "BOSS・ジャガーノート・シールドへの特攻ダメージを×1.28/Lvで強化！", en: "Multiplies damage against Bosses, Juggernauts & Shields by 1.28x per level!" },
      effect: l => ({ ja: `対BOSS＆重装甲さらに ×${Math.pow(1.28, l).toFixed(2)}`, en: `vs Boss/Armor x${Math.pow(1.28, l).toFixed(2)}` }),
      currency: "astra", baseCost: 5, costMult: 2.6,
    },
    {
      id: "a_chrono_lord", parent: "a_dmg_exp", gx: -2, gy: 0, max: 4, icon: "hourglass",
      name: { ja: "時間支配エンジン", en: "CHRONO SOVEREIGN" },
      desc: { ja: "出撃時間+8秒＆キル延長の上限を+8秒ずつ開放する！", en: "+8s run time and +8s max kill-time extension cap per level!" },
      effect: l => ({ ja: `時間 +${l * 8}秒 / 延長上限 +${l * 8}秒`, en: `+${l * 8}s Time / +${l * 8}s Cap` }),
      currency: "astra", baseCost: 4, costMult: 3.2,
    },
    {
      id: "a_speed_4x", parent: "a_dmg_exp", gx: -2, gy: 1, max: 1, icon: "speed", unique: true,
      name: { ja: "4倍速ハイパードライブ", en: "4x HYPERDRIVE" },
      desc: { ja: "バトル画面の観戦スピード切替に究極の「4x」を解禁する！", en: "Unlocks 4x ultra-fast battle speed toggle!" },
      effect: l => l > 0 ? { ja: "4x モード解放済み", en: "4x Speed Unlocked" } : { ja: "1x / 2x / 3x / 4x 切替", en: "Unlock 4x Toggle" },
      currency: "astra", baseCost: 7, costMult: 1,
    },
    // 下：司令官星域覚醒・最終完全クリア目標
    {
      id: "a_cmd_stellar", parent: "a_root", gx: 0, gy: 1, max: 4, icon: "cannon",
      name: { ja: "司令官・星域覚醒", en: "STELLAR COMMANDER" },
      desc: { ja: "司令官のレーザー＆軌道爆撃の火力を×1.35倍ずつ強化！", en: "Multiplies Commander laser & Orbital Strike damage by 1.35x per level!" },
      effect: l => ({ ja: `司令官火力 ×${Math.pow(1.35, l).toFixed(2)}`, en: `Commander DMG x${Math.pow(1.35, l).toFixed(2)}` }),
      currency: "astra", baseCost: 3, costMult: 2.7,
    },
    {
      id: "a_boss_astra", parent: "a_cmd_stellar", gx: -1, gy: 2, max: 4, icon: "astra", unique: true,
      name: { ja: "BOSS星域抽出炉", en: "BOSS ASTRA TAP" },
      desc: { ja: "Sector 7〜10のBOSS撃破時に直接ドロップするASTRA量を倍増！", en: "Doubles direct ASTRA dropped by Sector 7-10 Bosses!" },
      effect: l => ({ ja: `BOSS直接ASTRA ×${1 + l * 1.5}`, en: `Direct Boss Astra x${1 + l * 1.5}` }),
      currency: "astra", baseCost: 14, costMult: 3.8,
    },
    {
      id: "a_chal_master", parent: "a_cmd_stellar", gx: 1, gy: 2, max: 3, icon: "challenge", unique: true,
      name: { ja: "覇者の戦術体系", en: "WARLORD DOCTRINE" },
      desc: { ja: "チャレンジ達成1個ごとに全火力＆全報酬がさらに+12%加算！", en: "Adds +12% total damage & loot per completed Tactical Challenge!" },
      effect: l => l === 0 ? { ja: "未解放", en: "Locked" } : { ja: `チャレンジ1個につき +${l * 12}%`, en: `+${l * 12}% per Challenge` },
      currency: "astra", baseCost: 14, costMult: 2.8,
    },
    {
      id: "a_eternal_omega", parent: "a_cmd_stellar", gx: 0, gy: 2, max: 1, icon: "crown", final: true,
      name: { ja: "ETERNAL OMEGA", en: "ETERNAL OMEGA" },
      desc: { ja: "6時間フル製品版の最終クリア目標！（要：Sector 10のBOSS撃破済み＋300 ASTRA）", en: "Final Victory Node! Requires Sector 10 Boss defeated + 300 ASTRA!" },
      effect: l => l > 0 ? { ja: "完全制覇達成！", en: "FULL GAME COMPLETED!" } : { ja: "要: Sector 10 BOSS撃破 & 300 ASTRA", en: "Req: Sector 10 Boss + 300 ASTRA" },
      currency: "astra", baseCost: 300, costMult: 1,
      reqCheck: st => (st.sectorBossKills[9] || 0) >= 1,
    },
    {
      id: "a_beyond", parent: "a_eternal_omega", gx: 0, gy: 3, max: 30, icon: "infinity",
      name: { ja: "BEYOND HORIZON", en: "BEYOND HORIZON" },
      desc: { ja: "クリア後のエンドレス強化！買うたびに全火力×1.18・全報酬×1.18！", en: "Post-game endless scaling: 1.18x all damage & loot per level!" },
      effect: l => ({ ja: `超越倍率 ×${Math.pow(1.18, l).toFixed(2)}`, en: `Beyond Mult x${Math.pow(1.18, l).toFixed(2)}` }),
      currency: "astra", baseCost: 220, costMult: 1.9,
    },
  ];

  /* =========================
     7. 48 ACHIEVEMENTS (+6% BITS EACH)
  ========================= */
  const ACHIEVEMENTS = [
    { id: "a_run1", icon: "play", name: { ja: "初陣", en: "First Sortie" }, desc: { ja: "初めて部隊を出撃させる", en: "Complete 1 deployment" }, check: s => s.runs >= 1 },
    { id: "a_run15", icon: "play", name: { ja: "歴戦の司令官", en: "Veteran Commander" }, desc: { ja: "通算15回出撃する", en: "Complete 15 deployments" }, check: s => s.runs >= 15 },
    { id: "a_run50", icon: "play", name: { ja: "不屈の艦隊", en: "Relentless Fleet" }, desc: { ja: "通算50回出撃する", en: "Complete 50 deployments" }, check: s => s.runs >= 50 },
    { id: "a_run120", icon: "play", name: { ja: "百戦錬磨", en: "Century Commander" }, desc: { ja: "通算120回出撃する", en: "Complete 120 deployments" }, check: s => s.runs >= 120 },
    { id: "a_k100", icon: "striker", name: { ja: "ノードハンター", en: "Node Hunter" }, desc: { ja: "累計100体破壊", en: "Destroy 100 nodes" }, check: s => s.totalKills >= 100 },
    { id: "a_k2k", icon: "swarm", name: { ja: "大群粉砕者", en: "Swarm Crusher" }, desc: { ja: "累計2,000体破壊", en: "Destroy 2,000 nodes" }, check: s => s.totalKills >= 2000 },
    { id: "a_k20k", icon: "explosion", name: { ja: "殲滅マシーン", en: "Annihilator" }, desc: { ja: "累計20,000体破壊", en: "Destroy 20,000 nodes" }, check: s => s.totalKills >= 20000 },
    { id: "a_k100k", icon: "nova", name: { ja: "銀河の掃除屋", en: "Galactic Sweeper" }, desc: { ja: "累計100,000体破壊", en: "Destroy 100,000 nodes" }, check: s => s.totalKills >= 100000 },
    { id: "a_b1k", icon: "diamond", name: { ja: "最初の1K", en: "First Thousand" }, desc: { ja: "累計1,000 BITS獲得", en: "Earn 1K lifetime BITS" }, check: s => s.lifetimeBits >= 1e3 },
    { id: "a_b1m", icon: "diamond", name: { ja: "2.5万の軍資金", en: "War Chest" }, desc: { ja: "累計25K BITS獲得", en: "Earn 25K lifetime BITS" }, check: s => s.lifetimeBits >= 25000 },
    { id: "a_b1b", icon: "diamond", name: { ja: "25万の要塞資産", en: "Quarter Million" }, desc: { ja: "累計250K BITS獲得", en: "Earn 250K lifetime BITS" }, check: s => s.lifetimeBits >= 250000 },
    { id: "a_b1t", icon: "crown", name: { ja: "マルチミリオネア", en: "Multi-Millionaire" }, desc: { ja: "累計2.5M BITS獲得", en: "Earn 2.5M lifetime BITS" }, check: s => s.lifetimeBits >= 2500000 },
    { id: "a_b1qa", icon: "crown", name: { ja: "銀河財閥", en: "Galactic Tycoon" }, desc: { ja: "累計25M BITS獲得", en: "Earn 25M lifetime BITS" }, check: s => s.lifetimeBits >= 25000000 },
    { id: "a_b1qi", icon: "astra", name: { ja: "星域経済圏", en: "Stellar Economy" }, desc: { ja: "累計250M BITS獲得", en: "Earn 250M lifetime BITS" }, check: s => s.lifetimeBits >= 250000000 },
    { id: "a_sq5", icon: "striker", name: { ja: "小隊編成", en: "Squad Formed" }, desc: { ja: "部隊総数5機到達", en: "Deploy 5+ units" }, check: (s, st) => st.totalUnits >= 5 },
    { id: "a_sq14", icon: "carrier", name: { ja: "精鋭中隊", en: "Mecha Squadron" }, desc: { ja: "部隊総数9機到達", en: "Deploy 9+ units" }, check: (s, st) => st.totalUnits >= 9 },
    { id: "a_sq24", icon: "titan", name: { ja: "星間精鋭艦隊", en: "Grand Armada" }, desc: { ja: "部隊総数13機到達", en: "Deploy 13+ units" }, check: (s, st) => st.totalUnits >= 13 },
    { id: "a_car", icon: "carrier", name: { ja: "パルス巡洋機", en: "Pulse Cruiser" }, desc: { ja: "パルス巡洋機を配備", en: "Unlock Pulse Cruiser" }, check: s => (s.levels.carrier_robo || 0) >= 1 },
    { id: "a_grav", icon: "gravity", name: { ja: "重装砲撃開始", en: "Heavy Gunner" }, desc: { ja: "重装ガトリング機を配備", en: "Unlock Heavy Gunner" }, check: s => (s.levels.gravity_robo || 0) >= 1 },
    { id: "a_nova", icon: "striker", name: { ja: "ツインキャノン", en: "Assault Mech" }, desc: { ja: "ツインキャノン重装機を配備", en: "Unlock Assault Mech" }, check: s => (s.levels.nova_robo || 0) >= 1 },
    { id: "a_tit", icon: "titan", name: { ja: "究極決戦機", en: "Titan Awakened" }, desc: { ja: "OMEGA TITAN を解放", en: "Unlock OMEGA TITAN" }, check: s => (s.levels.titan_mech || 0) >= 1 || (s.qLevels.q_titan_evo || 0) >= 1 },
    { id: "a_dread", icon: "dread", name: { ja: "太陽母艦降臨", en: "Solar Dreadnought" }, desc: { ja: "SOLAR DREADNOUGHT を解放", en: "Unlock Solar Dreadnought" }, check: s => (s.aLevels.a_dreadnought || 0) >= 1 },
    { id: "a_s2", icon: "sector", name: { ja: "鉱脈突入", en: "Asteroid Vein" }, desc: { ja: "Sector 02 解放", en: "Unlock Sector 02" }, check: s => s.maxSector >= 1 },
    { id: "a_s3", icon: "sector", name: { ja: "重力突破", en: "Gravity Rift" }, desc: { ja: "Sector 03 解放", en: "Unlock Sector 03" }, check: s => s.maxSector >= 2 },
    { id: "a_s4", icon: "sector", name: { ja: "炉心制圧", en: "Reactor Core" }, desc: { ja: "Sector 04 解放", en: "Unlock Sector 04" }, check: s => s.maxSector >= 3 },
    { id: "a_s5", icon: "sector", name: { ja: "要塞攻略", en: "Fortress Nexus" }, desc: { ja: "Sector 05 解放", en: "Unlock Sector 05" }, check: s => s.maxSector >= 4 },
    { id: "a_s6", icon: "sector", name: { ja: "星雲到達", en: "Nebula Swarm" }, desc: { ja: "Sector 06 解放", en: "Unlock Sector 06" }, check: s => s.maxSector >= 5 },
    { id: "a_s7", icon: "sector", name: { ja: "工廠侵攻", en: "Titan Foundry" }, desc: { ja: "Sector 07 解放", en: "Unlock Sector 07" }, check: s => s.maxSector >= 6 },
    { id: "a_s8", icon: "sector", name: { ja: "虚無の果て", en: "Void Singularity" }, desc: { ja: "Sector 08 解放", en: "Unlock Sector 08" }, check: s => s.maxSector >= 7 },
    { id: "a_s9", icon: "sector", name: { ja: "太陽要塞突破", en: "Solar Citadel" }, desc: { ja: "Sector 09 解放", en: "Unlock Sector 09" }, check: s => s.maxSector >= 8 },
    { id: "a_s10", icon: "sector", name: { ja: "最終地平線", en: "Omega Horizon" }, desc: { ja: "Sector 10 解放", en: "Unlock Sector 10" }, check: s => s.maxSector >= 9 },
    { id: "a_s10b", icon: "boss", name: { ja: "オメガ・スレイヤー", en: "Omega Slayer" }, desc: { ja: "Sector 10 のBOSSを撃破", en: "Defeat Sector 10 Boss" }, check: s => (s.sectorBossKills[9] || 0) >= 1 },
    { id: "a_boss1", icon: "boss", name: { ja: "初BOSS撃破", en: "Boss Slayer" }, desc: { ja: "初めてBOSSを撃破", en: "Defeat 1 Boss" }, check: s => s.bossKills >= 1 },
    { id: "a_boss25", icon: "boss", name: { ja: "タイタン狩り", en: "Titan Hunter" }, desc: { ja: "累計25体のBOSS撃破", en: "Defeat 25 Bosses" }, check: s => s.bossKills >= 25 },
    { id: "a_boss100", icon: "boss", name: { ja: "BOSS100体斬り", en: "Boss Centurion" }, desc: { ja: "累計100体のBOSS撃破", en: "Defeat 100 Bosses" }, check: s => s.bossKills >= 100 },
    { id: "a_c50", icon: "flame", name: { ja: "50コンボ", en: "Combo 50" }, desc: { ja: "50コンボ達成", en: "Reach 50 combo" }, check: s => s.bestCombo >= 50 },
    { id: "a_c250", icon: "flame", name: { ja: "250コンボの嵐", en: "Storm 250" }, desc: { ja: "250コンボ達成", en: "Reach 250 combo" }, check: s => s.bestCombo >= 250 },
    { id: "a_c1000", icon: "flame", name: { ja: "千連撃の極み", en: "Combo 1,000" }, desc: { ja: "1,000コンボ達成", en: "Reach 1,000 combo" }, check: s => s.bestCombo >= 1000 },
    { id: "a_fev", icon: "prism", name: { ja: "フィーバー突入", en: "Fever Pitch" }, desc: { ja: "FEVER TIME発動", en: "Trigger FEVER TIME" }, check: s => s.fevers >= 1 },
    { id: "a_mod1", icon: "module", name: { ja: "モジュール換装", en: "Tactical Loadout" }, desc: { ja: "モジュールを2つ同時装備", en: "Equip 2 modules" }, check: s => (s.equippedModules || []).length >= 2 },
    { id: "a_mod5", icon: "module", name: { ja: "フルスロット編成", en: "5-Slot Architect" }, desc: { ja: "モジュールを5つ同時装備", en: "Equip 5 modules" }, check: s => (s.equippedModules || []).length >= 5 },
    { id: "a_ch1", icon: "challenge", name: { ja: "初チャレンジ制覇", en: "Challenger" }, desc: { ja: "チャレンジを1つ達成", en: "Complete 1 Challenge" }, check: s => Object.keys(s.completedChallenges || {}).length >= 1 },
    { id: "a_ch5", icon: "challenge", name: { ja: "戦術マスター", en: "Tactical Master" }, desc: { ja: "チャレンジを5つ達成", en: "Complete 5 Challenges" }, check: s => Object.keys(s.completedChallenges || {}).length >= 5 },
    { id: "a_ch10", icon: "challenge", name: { ja: "全チャレンジ完全制覇", en: "Apex Tactician" }, desc: { ja: "全10チャレンジを制覇", en: "Complete all 10 Challenges" }, check: s => Object.keys(s.completedChallenges || {}).length >= 10 },
    { id: "a_reb1", icon: "reboot", name: { ja: "次元の扉", en: "First Reboot" }, desc: { ja: "初めて量子転生を実行", en: "Perform 1 Quantum Reboot" }, check: s => s.reboots >= 1 },
    { id: "a_reb5", icon: "quanta", name: { ja: "量子マスター", en: "Quantum Master" }, desc: { ja: "量子転生を5回実行", en: "Perform 5 Reboots" }, check: s => s.reboots >= 5 },
    { id: "a_asc1", icon: "astra", name: { ja: "星域への昇華", en: "First Ascension" }, desc: { ja: "初めて星域アセンションを実行", en: "Perform 1 Stellar Ascension" }, check: s => s.ascensions >= 1 },
    { id: "a_clear", icon: "crown", name: { ja: "ETERNAL OMEGA", en: "ETERNAL OMEGA" }, desc: { ja: "最終目標 ETERNAL OMEGA を解放", en: "Unlock ETERNAL OMEGA" }, check: s => (s.aLevels.a_eternal_omega || 0) >= 1 },
  ];

  const TECH_MAP = Object.fromEntries(TECH_TREE.map(n => [n.id, n]));
  const QUANTUM_MAP = Object.fromEntries(QUANTUM_TREE.map(n => [n.id, n]));
  const ASCENSION_MAP = Object.fromEntries(ASCENSION_TREE.map(n => [n.id, n]));

  /* =========================
     8. STATE, PRESTIGE FORMULAS, STATS
  ========================= */
  function createInitialState() {
    return {
      bits: 0,
      cores: 0,
      quanta: 0,
      astra: 0,
      cycleBits: 0,
      cycleQuanta: 0,
      lifetimeBits: 0,
      bestRunBits: 0,
      levels: { root: 1 },
      qLevels: { q_root: 1 },
      aLevels: { a_root: 1 },
      equippedModules: [],
      completedChallenges: {},
      selectedSector: 0,
      maxSector: 0,
      sectorBossKills: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
      achievements: {},
      runs: 0,
      reboots: 0,
      ascensions: 0,
      totalKills: 0,
      bossKills: 0,
      bestCombo: 0,
      fevers: 0,
      startTime: Date.now(),
      cleared: false,
      lang: "ja",
      sfx: true,
      bgm: true,
      bgmVol: 0.5,
      sfxVol: 0.35,
      crt: false,
      shake: false,
      speed: 1,
      autoRedeploy: true,
      v3CleanVisual: true,
    };
  }

  function clampLevels(obj, map) {
    const out = {};
    for (const [k, v] of Object.entries(obj || {})) {
      const node = map[k];
      out[k] = node ? Math.min(node.max, Math.max(0, Number(v) || 0)) : v;
    }
    return out;
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return createInitialState();
      const p = JSON.parse(raw);
      const bk = Array.isArray(p.sectorBossKills) && p.sectorBossKills.length === 10
        ? p.sectorBossKills
        : [0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
      const merged = {
        ...createInitialState(),
        ...p,
        levels: clampLevels({ root: 1, ...(p.levels || {}) }, TECH_MAP),
        qLevels: clampLevels({ q_root: 1, ...(p.qLevels || {}) }, QUANTUM_MAP),
        aLevels: clampLevels({ a_root: 1, ...(p.aLevels || {}) }, ASCENSION_MAP),
        equippedModules: Array.isArray(p.equippedModules) ? p.equippedModules : [],
        completedChallenges: { ...(p.completedChallenges || {}) },
        achievements: { ...(p.achievements || {}) },
        sectorBossKills: bk,
        bgmVol: typeof p.bgmVol === "number" ? Math.max(0, Math.min(1, p.bgmVol)) : 0.5,
        sfxVol: typeof p.sfxVol === "number" ? Math.max(0, Math.min(1, p.sfxVol)) : 0.35,
      };
      // 旧セーブからの移行時のみ、チカチカ原因のCRT＆画面揺れを1回だけOFFへ自動調整
      if (!p.v3CleanVisual) {
        merged.crt = false;
        merged.shake = false;
        merged.v3CleanVisual = true;
      }
      return merged;
    } catch {
      return createInitialState();
    }
  }

  function saveState() {
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(window.RB.state)); } catch {}
  }

  function fmt(n) {
    if (!isFinite(n)) return "MAX";
    const abs = Math.abs(n);
    if (abs >= 1e33) return n.toExponential(2).replace("+", "");
    if (abs >= 1e30) return (n / 1e30).toFixed(2) + "No";
    if (abs >= 1e27) return (n / 1e27).toFixed(2) + "Oc";
    if (abs >= 1e24) return (n / 1e24).toFixed(2) + "Sp";
    if (abs >= 1e21) return (n / 1e21).toFixed(2) + "Sx";
    if (abs >= 1e18) return (n / 1e18).toFixed(2) + "Qi";
    if (abs >= 1e15) return (n / 1e15).toFixed(2) + "Qa";
    if (abs >= 1e12) return (n / 1e12).toFixed(2) + "T";
    if (abs >= 1e9) return (n / 1e9).toFixed(2) + "B";
    if (abs >= 1e6) return (n / 1e6).toFixed(2) + "M";
    if (abs >= 1e4) return (n / 1e3).toFixed(1) + "K";
    return Math.floor(n).toLocaleString();
  }

  function lv(id) { return window.RB.state.levels[id] || 0; }
  function qlv(id) { return window.RB.state.qLevels[id] || 0; }
  function alv(id) { return window.RB.state.aLevels[id] || 0; }
  function hasMod(id) { return (window.RB.state.equippedModules || []).includes(id); }
  function hasChal(id) { return Boolean((window.RB.state.completedChallenges || {})[id]); }

  function getMaxModuleSlots() {
    let slots = 2; // 最初から2枠で組み替えの楽しさを体験
    if (hasChal("c_striker_only")) slots++;
    if (hasChal("c_no_fever")) slots++;
    if (qlv("q_mod_slot") > 0) slots++;
    if (alv("a_mod_slot5") > 0) slots++;
    return Math.min(5, slots);
  }

  function calcPendingQuanta() {
    const s = window.RB.state;
    if (s.cycleBits < 20000) return 0;
    const base = Math.floor(Math.pow(s.cycleBits / 10000, 0.35));
    const mult = (1 + qlv("q_quanta_gain") * 0.25)
      * (1 + alv("a_quanta_keep") * 0.25)
      * (hasMod("m_siphon") ? 1.4 : 1)
      * (hasChal("c_boss_duo") ? 1.35 : 1);
    return Math.max(1, Math.floor(base * mult));
  }

  function calcPendingAstra() {
    const s = window.RB.state;
    if (s.cycleQuanta < 400 || s.maxSector < 5) return 0;
    const base = Math.floor(Math.pow(s.cycleQuanta / 220, 0.42));
    const mult = (1 + alv("a_astra_gain") * 0.3)
      * (qlv("q_astra_gate") > 0 ? 1.35 : 1)
      * (hasMod("m_astra_siphon") ? 1.4 : 1)
      * (hasChal("c_void_trial") ? 1.35 : 1);
    return Math.max(1, Math.floor(base * mult));
  }

  function getStats(activeChallenge = null) {
    const st = window.RB.state;
    const secId = activeChallenge ? activeChallenge.sectorId : st.selectedSector;
    const sec = SECTORS[secId] || SECTORS[0];
    const achCount = Object.keys(st.achievements).length;
    const chalCount = Object.keys(st.completedChallenges).length;
    const achMult = 1 + achCount * 0.03;
    const chalMetaMult = (1 + chalCount * qlv("q_chal_amp") * 0.08) * (1 + chalCount * alv("a_chal_master") * 0.12);

    // ロボット本来の気持ちいい強さを維持（さっきの快適パワー＋クリーンな直接戦闘！）
    const qAtk = Math.pow(1.16, qlv("q_atk_mult")) * Math.pow(1.22, qlv("q_singularity")) * Math.pow(1.15, qlv("q_infinite_q")) * (1 + qlv("q_clone_army") * 0.35);
    const qVal = Math.pow(1.16, qlv("q_bits_mult")) * Math.pow(1.22, qlv("q_singularity")) * Math.pow(1.15, qlv("q_infinite_q"));
    const aAtk = Math.pow(1.28, alv("a_dmg_exp")) * Math.pow(1.30, alv("a_mk2")) * Math.pow(1.25, alv("a_god_fleet")) * Math.pow(1.18, alv("a_beyond"));
    const aVal = Math.pow(1.28, alv("a_loot_exp")) * Math.pow(1.18, alv("a_beyond"));
    const omegaMult = Math.pow(1.18, lv("omega_protocol"));

    const chalDmgBonus = (hasChal("c_no_cmd") ? 1.25 : 1) * (hasChal("c_omega_trial") ? 1.5 : 1);
    const chalLootBonus = (hasChal("c_blitz") ? 1.2 : 1) * (hasChal("c_swarm_hell") ? 1.3 : 1) * (hasChal("c_omega_trial") ? 1.5 : 1);
    const modDmgBonus = (hasMod("m_glass") ? 1.5 : 1) * (hasMod("m_omega_core") ? 1.35 : 1);
    const modLootBonus = (hasMod("m_omega_core") ? 1.35 : 1);

    const atkMult = (1 + lv("robo_atk") * 0.14) * Math.pow(1.14, lv("core_atk")) * (1 + lv("cluster_pull") * 0.14) * omegaMult * qAtk * aAtk * chalMetaMult * chalDmgBonus * modDmgBonus;
    const spdMult = (1 + lv("robo_spd") * 0.10) * (1 + qlv("q_spd_mult") * 0.10) * (1 + alv("a_god_fleet") * 0.15) * (hasMod("m_blade") ? 1.15 : 1);

    const secReward = sec.id === 0 ? 1 : sec.rewardMult * (1 + lv("sector_amplifier") * 0.15);
    const valMult = (1 + lv("val") * 0.15) * Math.pow(1.15, lv("core_val")) * omegaMult * qVal * aVal * secReward * achMult * chalMetaMult * chalLootBonus * modLootBonus;
    const coreMult = sec.coreMult * (1 + lv("core_drop_rate") * 0.3) * Math.pow(1.2, qlv("q_core_mult")) * (hasMod("m_core_tap") ? 1.5 : 1) * (hasMod("m_omega_core") ? 1.35 : 1);

    const strikers = 1 + lv("striker_num") + qlv("q_start_squad");
    const snipers = lv("sniper");
    const missiles = lv("missile");
    const berserkers = lv("berserker");
    const carriers = lv("carrier_robo");
    const gravities = lv("gravity_robo");
    const novas = lv("nova_robo");
    const titans = Math.min(2, lv("titan_mech") + qlv("q_titan_evo"));
    const dreadnoughts = alv("a_dreadnought");
    const sweepers = lv("sweeper") + qlv("q_start_sweep");

    const swarmLv = lv("swarm_mode");
    const megaVac = lv("mega_vacuum");
    const costDisc = Math.max(0.35, 1 - qlv("q_cost_cut") * 0.12);

    let duration = 14 + lv("time") * 3 + qlv("q_time_add") * 4 + alv("a_chrono_lord") * 8 + (hasChal("c_blitz") ? 4 : 0) + (hasMod("m_chrono") ? 8 : 0);
    if (hasMod("m_overclock")) duration *= 0.85;

    const cMods = (activeChallenge && activeChallenge.mods) || {};
    if (cMods.fixedTime) duration = cMods.fixedTime;

    const hpMultTotal = sec.hpMult * (cMods.hpMult || 1);
    const shieldMultTotal = cMods.shieldMult || 1;
    const spawnBoost = (hasMod("m_swarm") ? 1.25 : 1) * (cMods.spawnBoost || 1);

    return {
      sector: sec,
      challenge: activeChallenge,
      cMods,
      hpMultTotal,
      shieldMultTotal,
      achCount,
      achMult,
      costDisc,
      duration,
      atkMult,
      spdMult,
      valMult,
      coreMult,
      quantaMult: (1 + qlv("q_quanta_gain") * 0.25) * (1 + alv("a_quanta_keep") * 0.25) * (hasMod("m_siphon") ? 1.35 : 1) * (hasChal("c_boss_duo") ? 1.35 : 1),
      astraMult: (1 + alv("a_astra_gain") * 0.3) * (qlv("q_astra_gate") > 0 ? 1.35 : 1) * (hasMod("m_astra_siphon") ? 1.35 : 1) * (hasChal("c_void_trial") ? 1.35 : 1),
      worldScale: Math.min(2.3, 1 + (sec.mapBonus || 0) + swarmLv * 0.14 + lv("mega_swarm") * 0.08),
      swarmLv,
      megaSwarmLv: lv("mega_swarm"),
      shieldChance: Math.min(0.45, (sec.gimmicks.shield || 0) + lv("split_node") * 0.05),
      juggernautChance: sec.gimmicks.juggernaut || 0,
      shieldPierceMult: (1 + lv("armor_pierce") * 0.18) * (1 + lv("bomb_factory") * 0.15) * Math.pow(1.28, alv("a_boss_slayer")) * (hasMod("m_boss") ? 1.45 : 1) * (hasChal("c_iron_wall") ? 1.35 : 1),
      heavyWeaponMult: 1 + lv("plasma_ammo") * 0.14,
      vanguardModMult: hasMod("m_blade") ? 1.35 : 1,
      killTimeAdd: (hasMod("m_glass") || cMods.noKillTime) ? 0 : lv("kill_time") * 0.04,
      killTimeMaxBonus: 5 + lv("kill_time") * 2.0 + alv("a_chrono_lord") * 8,
      feverChance: cMods.noFever ? 0 : lv("fever_node") * 0.03 * (hasMod("m_fever_lord") ? 1.8 : 1),
      feverDuration: 5.0,
      feverLootMult: 1.4 + lv("fever_node") * 0.10 + lv("fever_chain") * 0.20 + (hasMod("m_fever_lord") ? 0.40 : 0),
      startFeverSec: cMods.noFever ? 0 : qlv("q_fever_perm") * 3.0,
      railAftershockLv: lv("rail_aftershock"),
      warpBladeLv: lv("warp_blade"),
      carrierTwinLv: lv("carrier_twin"),
      gravityCollapseLv: lv("gravity_collapse"),
      gravityModActive: hasMod("m_gravity"),
      novaSuperLv: lv("nova_super"),
      titanSynergyMult: (1 + alv("a_titan_legion") * 0.4) * (hasMod("m_titan_sync") ? 1.35 : 1),
      cmdDamage: 1.15 * (1 + lv("cmd_cannon") * 0.20) * Math.pow(1.22, qlv("q_cmd_god")) * Math.pow(1.30, alv("a_cmd_stellar")) * (hasChal("c_solo_cmd") ? 1.4 : 1) * atkMult,
      cmdFireRate: 1.30 * Math.min(1.6, spdMult),
      cmdRange: 88 + lv("cmd_cannon") * 16 + qlv("q_cmd_god") * 14,
      cmdMultiLock: Math.min(4, 1 + Math.floor(lv("cmd_cannon") / 2) + qlv("q_cmd_god")),
      cmdMagnet: 76 + lv("cmd_aura") * 26 + lv("sweeper_mag") * 40 + (megaVac === 1 ? 350 : megaVac >= 2 ? 2800 : 0),
      cmdAuraRadius: 120 + lv("cmd_aura") * 20 + qlv("q_cmd_god") * 22,
      cmdAuraBoost: 1.10 + lv("cmd_aura") * 0.06 + qlv("q_cmd_god") * 0.08,
      cmdOverdriveLv: lv("cmd_overdrive"),
      cmdOverclockMod: hasMod("m_overclock"),
      cmdSyncLv: lv("cmd_sync"),
      cmdOrbitalLv: lv("cmd_orbital"),
      cmdOrbitalCdMult: hasMod("m_orbital") ? 0.6 : 1,
      cmdOrbitalDmgMult: hasMod("m_orbital") ? 1.35 : 1,
      cmdApocLv: lv("cmd_apocalypse"),
      strikers, snipers, missiles, berserkers, sweepers, carriers, gravities, novas, titans, dreadnoughts,
      totalUnits: strikers + snipers + missiles + berserkers + sweepers + carriers + gravities + novas + titans + dreadnoughts,
      sniperPierce: lv("sniper_pierce"),
      salvoLv: lv("missile_salvo"),
      berserkAuraLv: lv("berserk_aura"),
      magnetAdd: lv("sweeper_mag") * 55 + (megaVac === 1 ? 350 : megaVac >= 2 ? 2800 : 0),
      sweeperSpdMult: 1 + lv("sweeper_mag") * 0.30 + megaVac * 0.25,
      instantLoot: lv("auto_collector") > 0,
      goldChance: lv("gold") * 0.06 * (hasMod("m_midas") ? 1.8 : 1),
      coreNodeChance: (lv("core_unlock") > 0 ? 0.08 : 0) * (hasMod("m_core_tap") ? 1.5 : 1),
      rarePayoutMult: (1 + lv("treasure_radar") * 0.35) * (hasMod("m_midas") ? 1.5 : 1),
      jackpotChance: lv("jackpot_crit") * 0.05,
      comboBonusPerHit: lv("overdrive_drop") * 0.01,
      comboBonusCap: lv("overdrive_drop") * 0.25 * (1 + lv("combo_keep") * 0.35),
      comboDecayTime: (2.6 + lv("combo_keep") * 1.2) * (hasMod("m_chrono") ? 2.0 : 1),
      eliteBountyMult: 1 + lv("bounty_hunter") * 0.25,
      spawnInterval: (0.52 / (1 + lv("spawn") * 0.25 + swarmLv * 0.35 + lv("mega_swarm") * 0.25)) / spawnBoost,
      maxNodes: Math.min(115, 22 + lv("spawn") * 7 + swarmLv * 14 + lv("mega_swarm") * 16 + qlv("q_swarm_cap") * 10 + (hasMod("m_swarm") ? 22 : 0) + (hasChal("c_swarm_hell") ? 30 : 0)),
      critChance: Math.min(0.85, lv("hyper_ai") * 0.10 + alv("a_god_fleet") * 0.10 + (hasMod("m_chain") ? 0.12 : 0)),
      critMult: 2.0 + lv("core_crit_dmg") * 0.35 + lv("chain_overload") * 0.25 + (hasMod("m_chain") ? 0.35 : 0),
      coresUnlocked: lv("core_unlock") > 0,
      bossUnlocked: lv("boss_unlock") > 0 || st.maxSector > 0,
      bossInterval: Math.max(7.5, 13.5 - lv("boss_rush") * 1.4),
      bossLootMult: 1 + lv("boss_rush") * 0.45,
      bossQuantaLv: qlv("q_boss_quanta"),
      bossAstraMult: 1 + alv("a_boss_astra") * 1.5,
      maxSpeed: alv("a_speed_4x") > 0 ? 4 : qlv("q_speed_3x") > 0 ? 3 : 2,
      passivePct: qlv("q_passive_bits") * 0.04,
      mk2Active: alv("a_mk2") > 0,
    };
  }

  function getTreeMeta(layer) {
    if (layer === "quantum") return { list: QUANTUM_TREE, map: QUANTUM_MAP, getLv: qlv };
    if (layer === "ascension") return { list: ASCENSION_TREE, map: ASCENSION_MAP, getLv: alv };
    return { list: TECH_TREE, map: TECH_MAP, getLv: lv };
  }

  function getNodeCost(node, layer) {
    const cur = getTreeMeta(layer).getLv(node.id);
    const disc = layer === "tech" ? getStats().costDisc : 1;
    if (node.currency === "both") {
      return {
        bits: Math.max(1, Math.floor(node.baseCost.bits * Math.pow(node.costMult, cur) * disc)),
        cores: Math.max(1, Math.floor(node.baseCost.cores * Math.pow(node.costMult, cur) * disc)),
        quanta: 0, astra: 0,
      };
    }
    const raw = Math.max(1, Math.floor(node.baseCost * Math.pow(node.costMult, cur) * disc));
    if (node.currency === "astra") return { bits: 0, cores: 0, quanta: 0, astra: raw };
    if (node.currency === "quanta") return { bits: 0, cores: 0, quanta: raw, astra: 0 };
    if (node.currency === "cores") return { bits: 0, cores: raw, quanta: 0, astra: 0 };
    return { bits: raw, cores: 0, quanta: 0, astra: 0 };
  }

  function canAfford(node, layer) {
    const cur = getTreeMeta(layer).getLv(node.id);
    if (cur >= node.max) return false;
    if (node.reqCheck && !node.reqCheck(window.RB.state)) return false;
    const c = getNodeCost(node, layer);
    const st = window.RB.state;
    return st.bits >= c.bits && st.cores >= c.cores && st.quanta >= c.quanta && st.astra >= c.astra;
  }

  function isVisible(node, layer) {
    if (!node.parent) return true;
    return getTreeMeta(layer).getLv(node.parent) > 0;
  }

  window.RB.SECTORS = SECTORS;
  window.RB.MODULES = MODULES;
  window.RB.MODULE_MAP = MODULE_MAP;
  window.RB.CHALLENGES = CHALLENGES;
  window.RB.CHALLENGE_MAP = CHALLENGE_MAP;
  window.RB.TECH_TREE = TECH_TREE;
  window.RB.QUANTUM_TREE = QUANTUM_TREE;
  window.RB.ASCENSION_TREE = ASCENSION_TREE;
  window.RB.TECH_MAP = TECH_MAP;
  window.RB.QUANTUM_MAP = QUANTUM_MAP;
  window.RB.ASCENSION_MAP = ASCENSION_MAP;
  window.RB.ACHIEVEMENTS = ACHIEVEMENTS;
  window.RB.state = loadState();
  window.RB.createInitialState = createInitialState;
  window.RB.saveState = saveState;
  window.RB.fmt = fmt;
  window.RB.lv = lv;
  window.RB.qlv = qlv;
  window.RB.alv = alv;
  window.RB.hasMod = hasMod;
  window.RB.hasChal = hasChal;
  window.RB.getMaxModuleSlots = getMaxModuleSlots;
  window.RB.getTreeMeta = getTreeMeta;
  window.RB.getStats = getStats;
  window.RB.getNodeCost = getNodeCost;
  window.RB.canAfford = canAfford;
  window.RB.isVisible = isVisible;
  window.RB.calcPendingQuanta = calcPendingQuanta;
  window.RB.calcPendingAstra = calcPendingAstra;
})();
