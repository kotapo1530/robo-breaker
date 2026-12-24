/* ============================================================================
   ROBO BREAKER // CC0 REAL AUDIO ENGINE
   - 100% CC0（パブリックドメイン）人間制作BGM＆効果音ファイル再生エンジン
   - BGM: ハブ曲(Space City) ⇔ バトル曲(Space Battle) クロスフェード＆FEVERテンポUP
   - SE : Web Audio API プリロード再生（ゼロ遅延・同時発音・コンプレッサー付き）
          ※file://直開き時は自動的に HTMLAudioElement プールへフォールバック
============================================================================ */
window.RB = window.RB || {};

(function () {
  const BGM_URLS = {
    hub: "assets/audio/bgm_hub.mp3",
    battle: "assets/audio/bgm_battle.mp3",
  };

  const SFX_URLS = {
    shot_striker: "assets/audio/shot_striker.mp3",
    shot_sniper: "assets/audio/shot_sniper.mp3",
    shot_missile: "assets/audio/shot_missile.mp3",
    shot_berserk: "assets/audio/shot_berserk.ogg",
    shot_sweep: "assets/audio/shot_sweep.mp3",
    shot_gravity: "assets/audio/shot_gravity.mp3",
    shot_orbital: "assets/audio/shot_orbital.mp3",
    explosion: "assets/audio/explosion.ogg",
    boom_small: "assets/audio/boom_small.ogg",
    pickup: "assets/audio/pickup.mp3",
    pickup_core: "assets/audio/pickup_core.mp3",
    rally: "assets/audio/rally.mp3",
    warning: "assets/audio/warning.mp3",
    buy: "assets/audio/buy.mp3",
    reboot: "assets/audio/reboot.mp3",
    achievement: "assets/audio/achievement.mp3",
    run_end: "assets/audio/run_end.mp3",
    clear: "assets/audio/clear.mp3",
  };

  let ctx = null;
  let comp = null;
  let sfxMaster = null;
  const buffers = {};
  let preloaded = false;
  let unlocked = false;

  // BGMプレイヤー2本（クロスフェード用）
  const bgmTracks = {
    hub: createBgmTrack(BGM_URLS.hub),
    battle: createBgmTrack(BGM_URLS.battle),
  };
  let activeMode = "hub"; // "hub" | "battle"
  let isFever = false;
  let fadeTimer = null;

  // SEスロットル＆回収ピッチ階段
  let lastShotMs = 0;
  let lastBoomMs = 0;
  let lastPickupMs = 0;
  let pickupStep = 0;
  const PICKUP_RATES = [0.92, 1.0, 1.08, 1.16, 1.25, 1.35, 1.46, 1.58];

  function createBgmTrack(url) {
    const a = new Audio(url);
    a.loop = true;
    a.preload = "none";
    a.volume = 0;
    return a;
  }

  function ensureWebAudio() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) {
        ctx = new AC();
        comp = ctx.createDynamicsCompressor();
        comp.threshold.value = -12;
        comp.knee.value = 16;
        comp.ratio.value = 6;
        comp.attack.value = 0.004;
        comp.release.value = 0.12;

        sfxMaster = ctx.createGain();
        sfxMaster.gain.value = 0.85;
        sfxMaster.connect(comp);
        comp.connect(ctx.destination);
      }
    }
    if (ctx && ctx.state === "suspended") ctx.resume().catch(() => {});
    return ctx;
  }

  function preloadSfx() {
    if (preloaded) return;
    if (!window.RB.state || !window.RB.state.sfx) return;
    preloaded = true;
    const c = ensureWebAudio();
    if (!c) return;
    for (const [key, url] of Object.entries(SFX_URLS)) {
      fetch(url)
        .then(res => (res.ok ? res.arrayBuffer() : null))
        .then(ab => (ab ? c.decodeAudioData(ab) : null))
        .then(decoded => {
          if (decoded) buffers[key] = decoded;
        })
        .catch(() => {
          // file:// 直開き時はHTMLAudioフォールバックで再生
        });
    }
  }

  function playSfx(key, vol = 0.45, rate = 1.0, maxDur = 0) {
    if (!window.RB.state || !window.RB.state.sfx) return;
    if (!preloaded) preloadSfx();
    const c = ensureWebAudio();
    const buf = buffers[key];
    if (c && buf && c.state === "running") {
      const src = c.createBufferSource();
      const g = c.createGain();
      src.buffer = buf;
      src.playbackRate.value = Math.max(0.5, Math.min(2.2, rate));
      g.gain.setValueAtTime(vol, c.currentTime);
      if (maxDur > 0 && maxDur < buf.duration) {
        g.gain.setValueAtTime(vol, c.currentTime + Math.max(0.02, maxDur - 0.08));
        g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + maxDur);
      }
      src.connect(g);
      g.connect(sfxMaster);
      src.start(c.currentTime);
      if (maxDur > 0) src.stop(c.currentTime + maxDur + 0.02);
      return;
    }

    // フォールバック再生（HTMLAudio）
    const url = SFX_URLS[key];
    if (!url) return;
    try {
      const a = new Audio(url);
      a.volume = Math.max(0, Math.min(1, vol));
      a.playbackRate = Math.max(0.5, Math.min(2.0, rate));
      a.play().catch(() => {});
      if (maxDur > 0) setTimeout(() => { a.pause(); }, maxDur * 1000);
    } catch {}
  }

  function syncBgm() {
    const st = window.RB.state;
    const bgmOn = Boolean(st && st.bgm && unlocked);
    const hubVol = bgmOn && activeMode === "hub" ? 0.34 : 0;
    const batVol = bgmOn && activeMode === "battle" ? (isFever ? 0.42 : 0.36) : 0;

    bgmTracks.battle.playbackRate = isFever ? 1.1 : 1.0;

    if (bgmOn) {
      if (activeMode === "hub" && bgmTracks.hub.paused) bgmTracks.hub.play().catch(() => {});
      if (activeMode === "battle" && bgmTracks.battle.paused) bgmTracks.battle.play().catch(() => {});
    }

    if (fadeTimer) clearInterval(fadeTimer);
    fadeTimer = setInterval(() => {
      let moving = false;
      [
        [bgmTracks.hub, hubVol],
        [bgmTracks.battle, batVol],
      ].forEach(([track, target]) => {
        const diff = target - track.volume;
        if (Math.abs(diff) <= 0.025) {
          track.volume = target;
          if (target === 0 && !track.paused) track.pause();
        } else {
          track.volume = Math.max(0, Math.min(1, track.volume + Math.sign(diff) * 0.035));
          moving = true;
        }
      });
      if (!moving) {
        clearInterval(fadeTimer);
        fadeTimer = null;
      }
    }, 35);
  }

  function unlockAudio() {
    unlocked = true;
    ensureWebAudio();
    preloadSfx();
    syncBgm();
  }

  window.addEventListener("pointerdown", unlockAudio, { once: true });
  window.addEventListener("keydown", unlockAudio, { once: true });

  window.RB.Audio = {
    setMode(battle, fever) {
      const next = battle ? "battle" : "hub";
      const changed = activeMode !== next || isFever !== Boolean(fever);
      activeMode = next;
      isFever = Boolean(fever);
      if (changed || unlocked) syncBgm();
    },

    syncBgm,
    preloadSfx,

    shot(kind) {
      const now = performance.now();
      if (now - lastShotMs < 52) return;
      lastShotMs = now;
      const jitter = 0.94 + Math.random() * 0.12;

      if (kind === "sniper") {
        playSfx("shot_sniper", 0.36, jitter);
      } else if (kind === "missile") {
        playSfx("shot_missile", 0.28, jitter * 0.95);
      } else if (kind === "berserk") {
        playSfx("shot_berserk", 0.3, 1.1 + Math.random() * 0.2);
      } else if (kind === "gravity") {
        playSfx("shot_gravity", 0.42, 0.9, 0.85);
      } else if (kind === "sweep") {
        playSfx("shot_sweep", 0.36, 0.85, 0.7);
      } else if (kind === "nova") {
        playSfx("explosion", 0.38, 1.05, 0.65);
      } else if (kind === "orbital") {
        playSfx("shot_orbital", 0.44, 0.95, 0.9);
        playSfx("explosion", 0.48, 0.82, 0.9);
      } else {
        playSfx("shot_striker", 0.2, jitter * 1.08, 0.22);
      }
    },

    boom(big) {
      const now = performance.now();
      if (!big && now - lastBoomMs < 46) return;
      lastBoomMs = now;
      if (big) {
        playSfx("explosion", 0.62, 0.78);
        playSfx("clear", 0.35, 1.05, 1.1);
      } else {
        playSfx("boom_small", 0.22, 0.95 + Math.random() * 0.25, 0.22);
      }
    },

    pickup(isCore) {
      const now = performance.now();
      if (now - lastPickupMs > 420) pickupStep = 0;
      lastPickupMs = now;
      if (isCore) {
        playSfx("pickup_core", 0.42, 1.05);
      } else {
        const rate = PICKUP_RATES[Math.min(pickupStep++, PICKUP_RATES.length - 1)];
        playSfx("pickup", 0.2, rate, 0.22);
      }
    },

    rally() {
      playSfx("rally", 0.46, 1.05, 0.75);
    },

    warning() {
      playSfx("warning", 0.38, 1.0, 1.35);
    },

    buy() {
      playSfx("buy", 0.44, 1.05);
    },

    reboot() {
      playSfx("reboot", 0.55, 1.0, 1.5);
    },

    achievement() {
      playSfx("achievement", 0.52, 1.0);
    },

    runEnd() {
      playSfx("run_end", 0.42, 0.92);
    },

    clear() {
      playSfx("clear", 0.6, 1.0);
    },
  };
})();
