/* ============================================================================
   ROBO BREAKER // CC0 REAL AUDIO ENGINE (MIXED & VOLUME-CONTROLLED)
   - 100% CC0（パブリックドメイン）人間制作BGM＆効果音ファイル再生エンジン
   - BGM: ハブ曲(Space City) ⇔ バトル曲(Space Battle) クロスフェード＆FEVERテンポUP
   - SE : Web Audio API プリロード再生（最大同時発音数制限・ローパス・コンプレッサー・
          大群戦向けスロットル制御付きで200体処理中でも耳に優しいサウンド）
   - 音量: BGM / SE 独立リアルタイム音量スライダー（0〜100%）対応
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

  const MAX_VOICES = 8;

  let ctx = null;
  let comp = null;
  let sfxFilter = null;
  let sfxMaster = null;
  const buffers = {};
  let preloaded = false;
  let unlocked = false;
  let activeVoices = 0;
  let fallbackVoices = 0;

  // BGMプレイヤー2本（クロスフェード用・初回クリックまで遅延読込）
  const bgmTracks = {
    hub: createBgmTrack(BGM_URLS.hub),
    battle: createBgmTrack(BGM_URLS.battle),
  };
  let activeMode = "hub"; // "hub" | "battle"
  let isFever = false;
  let fadeTimer = null;

  // 大群戦でもうるさくならないカテゴリ別クールダウン管理
  let lastShotMs = 0;
  let lastBoomMs = 0;
  let lastBigBoomMs = 0;
  let lastPickupMs = 0;
  let pickupStep = 0;
  const PICKUP_RATES = [0.92, 1.0, 1.08, 1.15, 1.24, 1.33, 1.42, 1.52];

  function getBgmVol() {
    const st = window.RB.state;
    return st && typeof st.bgmVol === "number" ? Math.max(0, Math.min(1, st.bgmVol)) : 0.5;
  }

  function getSfxVol() {
    const st = window.RB.state;
    return st && typeof st.sfxVol === "number" ? Math.max(0, Math.min(1, st.sfxVol)) : 0.35;
  }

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
        comp.threshold.value = -16;
        comp.knee.value = 18;
        comp.ratio.value = 8;
        comp.attack.value = 0.003;
        comp.release.value = 0.14;

        // 高域の耳に刺さる成分を丸めるローパスフィルタ
        sfxFilter = ctx.createBiquadFilter();
        sfxFilter.type = "lowpass";
        sfxFilter.frequency.value = 6200;
        sfxFilter.Q.value = 0.7;

        sfxMaster = ctx.createGain();
        sfxMaster.gain.value = getSfxVol();

        sfxMaster.connect(sfxFilter);
        sfxFilter.connect(comp);
        comp.connect(ctx.destination);
      }
    }
    if (ctx && ctx.state === "suspended") ctx.resume().catch(() => {});
    if (sfxMaster && ctx) {
      sfxMaster.gain.setTargetAtTime(getSfxVol(), ctx.currentTime, 0.02);
    }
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

  function playSfx(key, vol = 0.35, rate = 1.0, maxDur = 0, priority = false) {
    const st = window.RB.state;
    const sv = getSfxVol();
    if (!st || !st.sfx || sv <= 0.001) return;
    if (!preloaded) preloadSfx();

    const cap = priority ? MAX_VOICES + 3 : MAX_VOICES;
    if (activeVoices >= cap) return;

    const c = ensureWebAudio();
    const buf = buffers[key];
    if (c && buf && c.state === "running") {
      const src = c.createBufferSource();
      const g = c.createGain();
      src.buffer = buf;
      src.playbackRate.value = Math.max(0.5, Math.min(2.0, rate));
      // 短いフェードイン＆フェードアウトでブチッというノイズを防ぐ
      const now = c.currentTime;
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(vol, now + 0.008);
      const dur = maxDur > 0 && maxDur < buf.duration ? maxDur : buf.duration;
      const endAt = now + Math.max(0.04, dur / Math.max(0.5, rate));
      g.gain.setValueAtTime(vol, Math.max(now + 0.015, endAt - 0.05));
      g.gain.exponentialRampToValueAtTime(0.0001, endAt);

      src.connect(g);
      g.connect(sfxMaster);
      activeVoices++;
      src.onended = () => {
        activeVoices = Math.max(0, activeVoices - 1);
      };
      src.start(now);
      if (maxDur > 0) src.stop(endAt + 0.02);
      return;
    }

    // フォールバック再生（HTMLAudio・こちらも同時上限あり）
    if (fallbackVoices >= 4) return;
    const url = SFX_URLS[key];
    if (!url) return;
    try {
      const a = new Audio(url);
      a.volume = Math.max(0, Math.min(1, vol * sv));
      a.playbackRate = Math.max(0.5, Math.min(2.0, rate));
      fallbackVoices++;
      let finished = false;
      const done = () => {
        if (finished) return;
        finished = true;
        fallbackVoices = Math.max(0, fallbackVoices - 1);
      };
      a.onended = done;
      a.onerror = done;
      a.play().catch(done);
      if (maxDur > 0) setTimeout(() => { try { a.pause(); } catch {} done(); }, maxDur * 1000);
    } catch {}
  }

  function targetBgmVolumes() {
    const st = window.RB.state;
    const bv = getBgmVol();
    const bgmOn = Boolean(st && st.bgm && unlocked && bv > 0.001);
    const hubBase = Math.min(0.85, 0.56 * bv);
    const batBase = Math.min(0.85, (isFever ? 0.64 : 0.58) * bv);
    return {
      bgmOn,
      hubVol: bgmOn && activeMode === "hub" ? hubBase : 0,
      batVol: bgmOn && activeMode === "battle" ? batBase : 0,
    };
  }

  function syncBgm(immediate = false) {
    const { bgmOn, hubVol, batVol } = targetBgmVolumes();
    try { bgmTracks.battle.playbackRate = isFever ? 1.08 : 1.0; } catch {}

    if (bgmOn) {
      if (activeMode === "hub" && bgmTracks.hub.paused) bgmTracks.hub.play().catch(() => {});
      if (activeMode === "battle" && bgmTracks.battle.paused) bgmTracks.battle.play().catch(() => {});
    }

    if (immediate) {
      if (fadeTimer) { clearInterval(fadeTimer); fadeTimer = null; }
      bgmTracks.hub.volume = hubVol;
      bgmTracks.battle.volume = batVol;
      if (hubVol === 0 && !bgmTracks.hub.paused) bgmTracks.hub.pause();
      if (batVol === 0 && !bgmTracks.battle.paused) bgmTracks.battle.pause();
      return;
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

  function syncVolumes() {
    if (sfxMaster && ctx) {
      sfxMaster.gain.setTargetAtTime(getSfxVol(), ctx.currentTime, 0.015);
    }
    if (unlocked) syncBgm(true);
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
    syncVolumes,
    preloadSfx,
    unlockAudio,

    shot(kind) {
      const now = performance.now();
      if (now - lastShotMs < 130) return;
      lastShotMs = now;
      const jitter = 0.94 + Math.random() * 0.12;

      if (kind === "sniper") {
        playSfx("shot_sniper", 0.24, jitter, 0.24);
      } else if (kind === "missile") {
        playSfx("shot_missile", 0.18, jitter * 0.95, 0.22);
      } else if (kind === "berserk") {
        playSfx("shot_berserk", 0.18, 1.1 + Math.random() * 0.15, 0.18);
      } else if (kind === "gravity") {
        playSfx("shot_gravity", 0.26, 0.9, 0.55);
      } else if (kind === "sweep") {
        playSfx("shot_sweep", 0.22, 0.88, 0.45);
      } else if (kind === "nova") {
        playSfx("explosion", 0.24, 1.05, 0.42);
      } else if (kind === "orbital") {
        playSfx("shot_orbital", 0.28, 0.95, 0.65);
      } else {
        playSfx("shot_striker", 0.15, jitter * 1.06, 0.16);
      }
    },

    boom(big) {
      const now = performance.now();
      if (big) {
        if (now - lastBigBoomMs < 240) return;
        lastBigBoomMs = now;
        playSfx("explosion", 0.44, 0.8, 0.8, true);
        playSfx("clear", 0.22, 1.04, 0.85, true);
      } else {
        if (now - lastBoomMs < 115) return;
        lastBoomMs = now;
        playSfx("boom_small", 0.18, 0.96 + Math.random() * 0.2, 0.18);
      }
    },

    pickup(isCore) {
      const now = performance.now();
      if (!isCore && now - lastPickupMs < 88) return;
      if (isCore && now - lastPickupMs < 65) return;
      if (now - lastPickupMs > 460) pickupStep = 0;
      lastPickupMs = now;
      if (isCore) {
        playSfx("pickup_core", 0.28, 1.04, 0.22);
      } else {
        const rate = PICKUP_RATES[Math.min(pickupStep++, PICKUP_RATES.length - 1)];
        playSfx("pickup", 0.15, rate, 0.16);
      }
    },

    rally() {
      playSfx("rally", 0.32, 1.04, 0.55, true);
    },

    warning() {
      playSfx("warning", 0.3, 1.0, 1.1, true);
    },

    buy() {
      playSfx("buy", 0.34, 1.04, 0.25, true);
    },

    reboot() {
      playSfx("reboot", 0.44, 1.0, 1.25, true);
    },

    achievement() {
      playSfx("achievement", 0.4, 1.0, 0.9, true);
    },

    runEnd() {
      playSfx("run_end", 0.34, 0.94, 0.8, true);
    },

    clear() {
      playSfx("clear", 0.48, 1.0, 1.4, true);
    },
  };
})();
