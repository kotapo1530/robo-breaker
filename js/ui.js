/* ハブUI（3層ツリー・10セクター・16戦術モジュール・10制約チャレンジ・48実績・日英切替・メインループ） */
window.RB = window.RB || {};

(function () {
  const GRID_GAP = 132;
  let currentScreen = "hub";
  let currentTab = "tech";
  let hovered = null; // { node, layer }
  let touchSelected = null; // { node, layer }
  let lastTouchTs = 0;
  function isRecentTouch() { return performance.now() - lastTouchTs < 800; }
  function clearTouchSelection() {
    touchSelected = null;
    const tt = document.getElementById("node-tooltip");
    tt.classList.remove("show");
    tt.classList.remove("touch-mode");
    document.getElementById("tt-touch-actions").classList.remove("show");
    document.querySelectorAll(".skill-node.touch-selected").forEach(el => el.classList.remove("touch-selected"));
  }
  const seenSets = {
    tech: new Set(),
    quantum: new Set(),
    ascension: new Set(),
  };
  let lastBought = null;

  const cams = {
    tech:      { x: 0, y: 0, zoom: 0.86, defZoom: 0.86, dragging: false, sx: 0, sy: 0, ox: 0, oy: 0 },
    quantum:   { x: 0, y: 0, zoom: 0.90, defZoom: 0.90, dragging: false, sx: 0, sy: 0, ox: 0, oy: 0 },
    ascension: { x: 0, y: 0, zoom: 0.92, defZoom: 0.92, dragging: false, sx: 0, sy: 0, ox: 0, oy: 0 },
  };

  function setupTreeCamera(key, vpId, worldId) {
    const vp = document.getElementById(vpId);
    const world = document.getElementById(worldId);
    const cam = cams[key];

    function apply() {
      world.style.transform = `translate(${cam.x}px, ${cam.y}px) scale(${cam.zoom})`;
    }
    cam.apply = apply;

    vp.addEventListener("mousedown", e => {
      if (
        e.target.closest(".skill-node") ||
        e.target.closest("button") ||
        e.target.closest("#quantum-reboot-box") ||
        e.target.closest("#astra-reboot-box")
      ) return;
      cam.dragging = true;
      cam.sx = e.clientX; cam.sy = e.clientY;
      cam.ox = cam.x; cam.oy = cam.y;
      vp.classList.add("dragging");
    });
    window.addEventListener("mousemove", e => {
      if (!cam.dragging) return;
      cam.x = cam.ox + (e.clientX - cam.sx);
      cam.y = cam.oy + (e.clientY - cam.sy);
      apply();
    });
    window.addEventListener("mouseup", () => {
      if (cam.dragging) {
        cam.dragging = false;
        vp.classList.remove("dragging");
      }
    });
    vp.addEventListener("wheel", e => {
      e.preventDefault();
      cam.zoom = Math.max(0.36, Math.min(1.5, cam.zoom * (e.deltaY < 0 ? 1.1 : 0.91)));
      apply();
    }, { passive: false });

    // スマホ向けタッチ移動＆2本指ピンチズーム
    let tMode = null; // "pan" | "pinch"
    let tMoved = false;
    let tStartX = 0, tStartY = 0, tOx = 0, tOy = 0;
    let pinchStartDist = 0, pinchStartZoom = 1;

    vp.addEventListener("touchstart", e => {
      lastTouchTs = performance.now();
      if (
        e.target.closest("button") ||
        e.target.closest("#quantum-reboot-box") ||
        e.target.closest("#astra-reboot-box")
      ) return;
      tMoved = false;
      if (e.touches.length === 1) {
        tMode = "pan";
        tStartX = e.touches[0].clientX;
        tStartY = e.touches[0].clientY;
        tOx = cam.x;
        tOy = cam.y;
      } else if (e.touches.length === 2) {
        e.preventDefault();
        tMode = "pinch";
        pinchStartDist = Math.hypot(
          e.touches[0].clientX - e.touches[1].clientX,
          e.touches[0].clientY - e.touches[1].clientY
        ) || 1;
        pinchStartZoom = cam.zoom;
      }
    }, { passive: false });

    vp.addEventListener("touchmove", e => {
      lastTouchTs = performance.now();
      if (tMode === "pan" && e.touches.length === 1) {
        const dx = e.touches[0].clientX - tStartX;
        const dy = e.touches[0].clientY - tStartY;
        if (Math.hypot(dx, dy) > 8) tMoved = true;
        if (tMoved) {
          e.preventDefault();
          cam.x = tOx + dx;
          cam.y = tOy + dy;
          apply();
        }
      } else if (tMode === "pinch" && e.touches.length === 2) {
        e.preventDefault();
        tMoved = true;
        const d = Math.hypot(
          e.touches[0].clientX - e.touches[1].clientX,
          e.touches[0].clientY - e.touches[1].clientY
        ) || 1;
        cam.zoom = Math.max(0.36, Math.min(1.5, pinchStartZoom * (d / pinchStartDist)));
        apply();
      }
    }, { passive: false });

    vp.addEventListener("touchend", e => {
      lastTouchTs = performance.now();
      if (e.touches.length === 0) {
        if (!tMoved && !e.target.closest(".skill-node") && !e.target.closest("#node-tooltip")) {
          clearTouchSelection();
        }
        tMode = null;
      }
    });

    apply();
  }

  function renderTree(layer) {
    const RB = window.RB;
    const meta = RB.getTreeMeta(layer);
    const list = meta.list;
    const map = meta.map;
    const getLv = meta.getLv;
    const seen = seenSets[layer] || seenSets.tech;

    const linesId = layer === "quantum" ? "quantum-lines" : layer === "ascension" ? "ascension-lines" : "tech-lines";
    const nodesId = layer === "quantum" ? "quantum-nodes" : layer === "ascension" ? "ascension-nodes" : "tech-nodes";
    const linesEl = document.getElementById(linesId);
    const nodesEl = document.getElementById(nodesId);
    const offset = 2400;

    linesEl.innerHTML = "";
    nodesEl.innerHTML = "";

    for (const n of list) {
      if (!n.parent || !RB.isVisible(n, layer)) continue;
      const p = map[n.parent];
      if (!p) continue;
      const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
      line.setAttribute("x1", p.gx * GRID_GAP + offset);
      line.setAttribute("y1", p.gy * GRID_GAP + offset);
      line.setAttribute("x2", n.gx * GRID_GAP + offset);
      line.setAttribute("y2", n.gy * GRID_GAP + offset);
      const cls = ["tree-edge"];
      if (layer === "quantum") cls.push("quanta");
      else if (layer === "ascension") cls.push("astra");
      else if (n.currency === "cores" || n.currency === "both" || n.id === "core_unlock") cls.push("core");
      if (getLv(n.id) > 0) cls.push("active");
      line.setAttribute("class", cls.join(" "));
      linesEl.appendChild(line);
    }

    let visibleCount = 0;
    for (const n of list) {
      if (!RB.isVisible(n, layer)) continue;
      visibleCount++;
      const cur = getLv(n.id);
      const isRoot = !n.parent;

      const el = document.createElement("div");
      el.className = "skill-node";
      el.dataset.nodeId = n.id;
      if (isRoot) el.classList.add("root-node");
      if (layer === "quantum") el.classList.add("quanta-node");
      if (layer === "ascension") el.classList.add("astra-node");
      if (n.robo) el.classList.add("robo-node");
      if (n.cmd) el.classList.add("cmd-node");
      if (n.unique) el.classList.add("unique-node");
      if (layer === "tech" && (n.currency === "cores" || n.id === "core_unlock")) el.classList.add("core-node");
      if (n.final) el.classList.add("final-node");

      if (cur >= n.max && !isRoot) el.classList.add("maxed");
      else if (!isRoot && RB.canAfford(n, layer)) el.classList.add("can-buy");
      if (touchSelected && touchSelected.node.id === n.id && touchSelected.layer === layer) {
        el.classList.add("touch-selected");
      }

      if (!seen.has(n.id)) {
        seen.add(n.id);
        el.classList.add("newly-unlocked");
      } else if (lastBought === n.id) {
        el.classList.add("just-bought");
      }

      el.style.left = (n.gx * GRID_GAP) + "px";
      el.style.top = (n.gy * GRID_GAP) + "px";

      const lvText = isRoot
        ? (layer === "quantum" ? "Q-CORE" : layer === "ascension" ? "ASTRA" : "HQ")
        : cur >= n.max ? "MAX" : `${cur} / ${n.max}`;
      el.innerHTML = `
        <div class="n-icon">${RB.icon(n.icon)}</div>
        <div class="n-name">${RB.pickLang(n.name)}</div>
        <div class="n-lv mono">${lvText}</div>
      `;

      el.addEventListener("mouseenter", () => {
        if (isRecentTouch()) return;
        hovered = { node: n, layer };
        showTooltip(n, layer, false);
      });
      el.addEventListener("mouseleave", () => {
        if (isRecentTouch()) return;
        if (hovered && hovered.node.id === n.id) {
          hovered = null;
          document.getElementById("node-tooltip").classList.remove("show");
        }
      });
      el.addEventListener("click", e => {
        e.stopPropagation();
        if (isRecentTouch()) {
          if (touchSelected && touchSelected.node.id === n.id && touchSelected.layer === layer) {
            buyNode(n, layer);
          } else {
            touchSelected = { node: n, layer };
            document.querySelectorAll(".skill-node.touch-selected").forEach(x => x.classList.remove("touch-selected"));
            el.classList.add("touch-selected");
            showTooltip(n, layer, true);
          }
          return;
        }
        buyNode(n, layer);
      });

      nodesEl.appendChild(el);
    }

    if (layer === "quantum") {
      document.getElementById("q-progress").textContent = `${visibleCount} / ${list.length}`;
      renderRebootBox();
    } else if (layer === "ascension") {
      document.getElementById("a-progress").textContent = `${visibleCount} / ${list.length}`;
      renderAscendBox();
    } else {
      document.getElementById("tech-progress").textContent = `${visibleCount} / ${list.length}`;
    }

    if (hovered && hovered.layer === layer) showTooltip(hovered.node, hovered.layer, false);
    else if (touchSelected && touchSelected.layer === layer) showTooltip(touchSelected.node, touchSelected.layer, true);
    lastBought = null;
  }

  function refreshTreeAffordability(layer) {
    const RB = window.RB;
    const meta = RB.getTreeMeta(layer);
    const nodesId = layer === "quantum" ? "quantum-nodes" : layer === "ascension" ? "ascension-nodes" : "tech-nodes";
    const nodesEl = document.getElementById(nodesId);
    if (!nodesEl) return;
    nodesEl.querySelectorAll(".skill-node").forEach(el => {
      const id = el.dataset.nodeId;
      const n = meta.map[id];
      if (!n || !n.parent) return;
      const cur = meta.getLv(n.id);
      const isMax = cur >= n.max;
      el.classList.toggle("maxed", isMax);
      el.classList.toggle("can-buy", !isMax && RB.canAfford(n, layer));
    });
    if (hovered && hovered.layer === layer) showTooltip(hovered.node, hovered.layer, false);
    else if (touchSelected && touchSelected.layer === layer) showTooltip(touchSelected.node, touchSelected.layer, true);
  }

  function showTooltip(n, layer, forTouch = false) {
    const RB = window.RB;
    const cur = RB.getTreeMeta(layer).getLv(n.id);
    const cost = RB.getNodeCost(n, layer);
    const tt = document.getElementById("node-tooltip");

    document.getElementById("tt-name").innerHTML = `${RB.icon(n.icon)} ${RB.pickLang(n.name)}`;
    document.getElementById("tt-lv").textContent = !n.parent ? "CORE" : `Lv ${cur} / ${n.max}`;
    document.getElementById("tt-desc").textContent = RB.pickLang(n.desc);
    document.getElementById("tt-effect").textContent = RB.pickLang(n.effect(cur));

    const costEl = document.getElementById("tt-cost");
    if (!n.parent) {
      costEl.innerHTML = `<span style="color:var(--cyan);">${RB.t("hqActive")}</span>`;
    } else if (cur >= n.max) {
      costEl.innerHTML = `<span style="color:var(--green);">${RB.t("maxLevel")}</span>`;
    } else {
      const parts = [];
      if (cost.bits > 0) {
        const ok = RB.state.bits >= cost.bits;
        parts.push(`<span class="mono" style="color:${ok ? "#ff7390" : "#627496"}">${RB.icon("bits")} ${RB.fmt(cost.bits)} BITS</span>`);
      }
      if (cost.cores > 0) {
        const ok = RB.state.cores >= cost.cores;
        parts.push(`<span class="mono" style="color:${ok ? "#db8fff" : "#627496"}">${RB.icon("core")} ${RB.fmt(cost.cores)} CORES</span>`);
      }
      if (cost.quanta > 0) {
        const ok = RB.state.quanta >= cost.quanta;
        parts.push(`<span class="mono" style="color:${ok ? "#7ef9ff" : "#627496"}">${RB.icon("quanta")} ${RB.fmt(cost.quanta)} QUANTA</span>`);
      }
      if (cost.astra > 0) {
        const ok = RB.state.astra >= cost.astra;
        parts.push(`<span class="mono" style="color:${ok ? "#ffe08a" : "#627496"}">${RB.icon("astra")} ${RB.fmt(cost.astra)} ASTRA</span>`);
      }
      if (n.reqCheck && !n.reqCheck(RB.state)) {
        parts.push(`<span style="color:var(--red);font-size:11px;width:100%;">${RB.t("reqSector10Boss")}</span>`);
      }
      costEl.innerHTML = parts.join(" + ");
    }
    const tAct = document.getElementById("tt-touch-actions");
    const tBuy = document.getElementById("tt-buy-btn");
    tt.classList.toggle("touch-mode", Boolean(forTouch));
    if (forTouch) {
      tAct.classList.add("show");
      const canBuy = Boolean(n.parent) && RB.canAfford(n, layer);
      tBuy.disabled = !canBuy;
      tBuy.textContent = !n.parent ? RB.t("hqActive") : cur >= n.max ? RB.t("maxLevel") : RB.t("buyBtn");
    } else {
      tAct.classList.remove("show");
    }
    tt.classList.add("show");
  }

  function buyNode(n, layer) {
    const RB = window.RB;
    if (!n.parent || !RB.canAfford(n, layer)) return;
    const cost = RB.getNodeCost(n, layer);
    RB.state.bits -= cost.bits;
    RB.state.cores -= cost.cores;
    RB.state.quanta -= cost.quanta;
    RB.state.astra -= cost.astra;

    if (layer === "quantum") RB.state.qLevels[n.id] = RB.qlv(n.id) + 1;
    else if (layer === "ascension") RB.state.aLevels[n.id] = RB.alv(n.id) + 1;
    else RB.state.levels[n.id] = RB.lv(n.id) + 1;

    lastBought = n.id;
    RB.saveState();
    checkAchievements();
    updateTopBar();
    renderTree(layer);

    if (n.final) {
      RB.state.cleared = true;
      RB.saveState();
      RB.Audio.clear();
      openClearModal();
    } else {
      RB.Audio.buy();
    }
  }

  function renderRebootBox() {
    const RB = window.RB;
    const pending = RB.calcPendingQuanta();
    const btn = document.getElementById("btn-do-reboot");
    document.getElementById("reboot-title").innerHTML = `${RB.icon("reboot")} ${RB.t("rebootTitle")}`;
    document.getElementById("reboot-desc").textContent = RB.t("rebootDesc");
    if (pending > 0) {
      btn.disabled = false;
      btn.textContent = RB.t("rebootReady", { n: RB.fmt(pending) });
    } else {
      btn.disabled = true;
      const need = Math.max(1, 20000 - RB.state.cycleBits);
      btn.textContent = RB.t("rebootNeed", { n: RB.fmt(need) });
    }
  }

  let pendingConfirmAction = null;

  function openConfirmModal(title, body, okLabel, onOk) {
    pendingConfirmAction = onOk;
    document.getElementById("cfm-title").textContent = title;
    document.getElementById("cfm-body").textContent = body;
    document.getElementById("btn-confirm-ok").textContent = okLabel;
    document.getElementById("btn-confirm-cancel").textContent = window.RB.t("closeBtn");
    document.getElementById("modal-confirm").classList.add("show");
  }

  function closeConfirmModal() {
    pendingConfirmAction = null;
    document.getElementById("modal-confirm").classList.remove("show");
  }

  function executeQuantumReboot() {
    const RB = window.RB;
    const pending = RB.calcPendingQuanta();
    if (pending <= 0) return;
    openConfirmModal(
      RB.t("rebootTitle"),
      RB.t("rebootConfirm", { n: RB.fmt(pending) }),
      RB.t("rebootReady", { n: RB.fmt(pending) }),
      () => {
        const gain = RB.calcPendingQuanta();
        if (gain <= 0) return;
        RB.state.quanta += gain;
        RB.state.cycleQuanta += gain;
        RB.state.reboots += 1;
        const seedLv = RB.qlv("q_start_bits");
        const bootLv = RB.alv("a_auto_tech");
        const seedBits = seedLv * seedLv * 250;
        const bootBits = bootLv * bootLv * 2000;
        RB.state.bits = Math.max(seedBits, bootBits);
        RB.state.cores = bootLv * 10;
        RB.state.cycleBits = 0;
        RB.state.levels = { root: 1 };
        seenSets.tech.clear();
        hovered = null;
        clearTouchSelection();

        RB.saveState();
        RB.Audio.reboot();
        checkAchievements();
        updateTopBar();
        renderTree("quantum");
        renderTree("tech");
      }
    );
  }

  function renderAscendBox() {
    const RB = window.RB;
    const pending = RB.calcPendingAstra();
    const btn = document.getElementById("btn-do-ascend");
    document.getElementById("ascend-title").innerHTML = `${RB.icon("astra")} ${RB.t("ascendTitle")}`;
    document.getElementById("ascend-desc").textContent = RB.t("ascendDesc");
    if (pending > 0) {
      btn.disabled = false;
      btn.textContent = RB.t("ascendReady", { n: RB.fmt(pending) });
    } else {
      btn.disabled = true;
      btn.textContent = RB.t("ascendNeed", { n: `${RB.fmt(RB.state.cycleQuanta)}/400` });
    }
  }

  function executeStellarAscension() {
    const RB = window.RB;
    const pending = RB.calcPendingAstra();
    if (pending <= 0) return;
    openConfirmModal(
      RB.t("ascendTitle"),
      RB.t("ascendConfirm", { n: RB.fmt(pending) }),
      RB.t("ascendReady", { n: RB.fmt(pending) }),
      () => {
        const gain = RB.calcPendingAstra();
        if (gain <= 0) return;
        RB.state.astra += gain;
        RB.state.ascensions += 1;

        const qKeepLv = RB.alv("a_quanta_keep");
        const startQ = qKeepLv * qKeepLv * 15;
        const bootLv = RB.alv("a_auto_tech");
        RB.state.quanta = startQ;
        RB.state.cycleQuanta = startQ;
        RB.state.bits = bootLv * bootLv * 4000;
        RB.state.cores = bootLv * 15;
        RB.state.cycleBits = 0;
        RB.state.levels = { root: 1 };
        RB.state.qLevels = { q_root: 1 };
        seenSets.tech.clear();
        seenSets.quantum.clear();
        hovered = null;
        clearTouchSelection();

        RB.saveState();
        RB.Audio.reboot();
        checkAchievements();
        updateTopBar();
        renderTree("ascension");
        renderTree("quantum");
        renderTree("tech");
      }
    );
  }

  function renderSectors() {
    const RB = window.RB;
    const st = RB.state;
    const grid = document.getElementById("sector-grid");
    document.getElementById("sec-head-title").textContent = RB.t("sectorsTitle");
    document.getElementById("sec-head-sub").textContent = RB.t("sectorsSub");

    grid.innerHTML = "";
    for (const sec of RB.SECTORS) {
      const unlocked = sec.id <= st.maxSector;
      const selected = sec.id === st.selectedSector;
      const card = document.createElement("div");
      card.className = `sector-card ${unlocked ? "unlocked" : "locked"} ${selected ? "selected" : ""}`;
      card.style.borderTopColor = unlocked ? sec.color : "";

      const badge = selected ? RB.t("selected") : unlocked ? RB.t("selectSec") : RB.t("locked");
      const tags = RB.pickLang(sec.tags).map(tg => `<span class="sec-tag">${tg}</span>`).join("");
      let reqHtml = "";
      if (!unlocked) {
        const prev = RB.SECTORS[sec.id - 1];
        const reqK = (prev && prev.bossReqNext) || 1;
        const curK = st.sectorBossKills[sec.id - 1] || 0;
        reqHtml = `<div class="sec-unlock-req">${RB.t("sectorReqKills", { n: sec.id, k: reqK, c: curK })}</div>`;
      }

      card.innerHTML = `
        <div class="sec-top">
          <div>
            <div class="sec-num mono" style="color:${sec.color};">${sec.code}</div>
            <div class="sec-name">${RB.pickLang(sec.name)}</div>
          </div>
          <span class="sec-badge">${badge}</span>
        </div>
        <p class="sec-desc">${RB.pickLang(sec.desc)}</p>
        <div class="sec-stats mono">
          <div class="sec-stat"><span>${RB.t("hpMult")}</span><strong>×${RB.fmt(sec.hpMult)}</strong></div>
          <div class="sec-stat"><span>${RB.t("rewardMult")}</span><strong style="color:#ff7390;">×${RB.fmt(sec.rewardMult)}</strong></div>
          <div class="sec-stat"><span>${RB.t("bossTarget")}</span><strong style="color:var(--cyan);">${st.sectorBossKills[sec.id] || 0}</strong></div>
        </div>
        <div class="sec-tags">${tags}</div>
        ${reqHtml}
      `;

      if (unlocked) {
        card.addEventListener("click", () => {
          st.selectedSector = sec.id;
          RB.saveState();
          RB.Audio.buy();
          updateTopBar();
          renderSectors();
        });
      }
      grid.appendChild(card);
    }
  }

  function renderLoadout() {
    const RB = window.RB;
    const st = RB.state;
    const maxSlots = RB.getMaxModuleSlots();
    st.equippedModules = [...new Set((st.equippedModules || []).filter(id => RB.MODULE_MAP[id]))].slice(0, maxSlots);

    document.getElementById("loadout-head-title").textContent = `${RB.t("loadoutTitle")} (${st.equippedModules.length} / ${maxSlots})`;
    document.getElementById("loadout-head-sub").textContent = RB.t("loadoutSub");

    const slotsEl = document.getElementById("mod-slots");
    slotsEl.innerHTML = "";
    for (let i = 0; i < 5; i++) {
      const slot = document.createElement("div");
      if (i < maxSlots) {
        const modId = st.equippedModules[i];
        const m = modId ? RB.MODULE_MAP[modId] : null;
        if (m) {
          slot.className = "mod-slot filled";
          slot.innerHTML = `
            <span style="color:var(--cyan);font-size:20px;">${RB.icon(m.icon)}</span>
            <div style="flex:1;min-width:0;">
              <div style="font-size:12px;font-weight:800;color:var(--text);">${RB.pickLang(m.name)}</div>
              <div style="font-size:10px;color:var(--green);">${RB.pickLang(m.eff)}</div>
            </div>
            <span class="mono" style="font-size:11px;color:var(--muted);">×</span>
          `;
          slot.addEventListener("click", () => {
            st.equippedModules.splice(i, 1);
            RB.saveState();
            RB.Audio.buy();
            updateTopBar();
            renderLoadout();
          });
        } else {
          slot.className = "mod-slot";
          slot.innerHTML = `
            <span style="color:var(--muted);font-size:18px;">${RB.icon("module")}</span>
            <div>
              <div class="mono" style="font-size:10px;color:var(--muted);">SLOT ${i + 1}</div>
              <div style="font-size:11px;color:var(--muted);">${RB.t("slotEmpty")}</div>
            </div>
          `;
        }
      } else {
        slot.className = "mod-slot locked";
        slot.innerHTML = `
          <span style="color:var(--muted);font-size:18px;">${RB.icon("module")}</span>
          <div>
            <div class="mono" style="font-size:10px;color:var(--muted);">SLOT ${i + 1}</div>
            <div style="font-size:10px;color:var(--muted);">${RB.t("slotLocked")}</div>
          </div>
        `;
      }
      slotsEl.appendChild(slot);
    }

    const grid = document.getElementById("mod-grid");
    grid.innerHTML = "";
    for (const m of RB.MODULES) {
      const unlocked = m.unlock(st);
      const isEq = RB.hasMod(m.id);
      const card = document.createElement("div");
      card.className = `mod-card ${isEq ? "equipped" : ""} ${unlocked ? "" : "locked"}`;
      const badgeText = isEq ? RB.t("equipped") : unlocked ? RB.t("equipBtn") : RB.t("locked");
      const badgeColor = isEq ? "var(--green)" : unlocked ? "var(--cyan)" : "var(--muted)";

      card.innerHTML = `
        <div class="mod-top">
          <div class="mod-name"><span style="color:${badgeColor};">${RB.icon(m.icon)}</span>${RB.pickLang(m.name)}</div>
          <span class="sec-badge" style="border-color:${badgeColor};color:${badgeColor};">${badgeText}</span>
        </div>
        <div class="mod-desc">${RB.pickLang(m.desc)}</div>
        <div class="mod-eff mono">${RB.pickLang(m.eff)}</div>
        ${unlocked ? "" : `<div class="mod-req">${RB.pickLang(m.reqText)}</div>`}
      `;

      if (unlocked) {
        card.addEventListener("click", () => {
          const idx = st.equippedModules.indexOf(m.id);
          if (idx >= 0) {
            st.equippedModules.splice(idx, 1);
          } else if (st.equippedModules.length < maxSlots) {
            st.equippedModules.push(m.id);
          } else {
            return;
          }
          RB.saveState();
          RB.Audio.buy();
          checkAchievements();
          updateTopBar();
          renderLoadout();
        });
      }
      grid.appendChild(card);
    }
  }

  function renderChallenges() {
    const RB = window.RB;
    const st = RB.state;
    const doneCount = Object.keys(st.completedChallenges || {}).length;
    document.getElementById("chal-head-title").textContent = `${RB.t("chalTitle")} (${doneCount} / ${RB.CHALLENGES.length})`;
    document.getElementById("chal-head-sub").textContent = RB.t("chalSub");

    const grid = document.getElementById("chal-grid");
    grid.innerHTML = "";
    for (const c of RB.CHALLENGES) {
      const unlocked = st.maxSector >= c.sectorReq;
      const done = Boolean((st.completedChallenges || {})[c.id]);
      const card = document.createElement("div");
      card.className = `chal-card ${done ? "done" : ""} ${unlocked ? "" : "locked"}`;
      const sec = RB.SECTORS[c.sectorId] || RB.SECTORS[0];
      const badge = done ? RB.t("chalDone") : unlocked ? sec.code : RB.t("chalLocked", { n: c.sectorReq + 1 });
      const badgeColor = done ? "var(--gold)" : unlocked ? sec.color : "var(--muted)";

      card.innerHTML = `
        <div class="sec-top">
          <div class="mod-name" style="font-size:13px;">
            <span style="color:${badgeColor};font-size:16px;">${RB.icon(c.icon)}</span>
            <span>${RB.pickLang(c.name)}</span>
          </div>
          <span class="sec-badge" style="border-color:${badgeColor};color:${badgeColor};">${badge}</span>
        </div>
        <div class="chal-rule">${RB.pickLang(c.rule)}</div>
        <div class="chal-goal">${RB.pickLang(c.goal)}</div>
        <div class="chal-rew">${RB.pickLang(c.reward)}</div>
        <button class="chal-btn" ${unlocked ? "" : "disabled"}>${RB.icon("play")} ${RB.t("chalStart")}</button>
      `;

      if (unlocked) {
        card.querySelector(".chal-btn").addEventListener("click", () => {
          RB.Game.startRun(c);
        });
      }
      grid.appendChild(card);
    }
  }

  function renderAchievements() {
    const RB = window.RB;
    const st = RB.state;
    const doneCount = Object.keys(st.achievements).length;
    document.getElementById("ach-head-title").textContent = `${RB.t("achTitle")} (${doneCount} / ${RB.ACHIEVEMENTS.length})`;
    document.getElementById("ach-head-sub").textContent = RB.t("achSub", { pct: doneCount * 3 });

    const grid = document.getElementById("ach-grid");
    grid.innerHTML = "";
    for (const a of RB.ACHIEVEMENTS) {
      const done = Boolean(st.achievements[a.id]);
      const card = document.createElement("div");
      card.className = `ach-card ${done ? "done" : ""}`;
      card.innerHTML = `
        <div class="ach-icon">${RB.icon(a.icon)}</div>
        <div>
          <div class="ach-name">${RB.pickLang(a.name)}</div>
          <div class="ach-desc">${RB.pickLang(a.desc)}</div>
          <div class="ach-bonus">${done ? "✓ BITS +3%" : "LOCKED"}</div>
        </div>
      `;
      grid.appendChild(card);
    }
  }

  function showToast(ach) {
    const RB = window.RB;
    const stack = document.getElementById("toast-stack");
    const el = document.createElement("div");
    el.className = "toast";
    el.innerHTML = `
      <div class="t-ic">${RB.icon(ach.icon)}</div>
      <div>
        <div class="t-kicker">${RB.t("achToastKicker")}</div>
        <div class="t-title">${RB.pickLang(ach.name)}</div>
        <div class="t-sub">${RB.t("achToastBonus")}</div>
      </div>
    `;
    stack.appendChild(el);
    setTimeout(() => { el.style.opacity = "0"; el.style.transition = "opacity 0.3s"; }, 3400);
    setTimeout(() => el.remove(), 3800);
  }

  function checkAchievements() {
    const RB = window.RB;
    const st = RB.state;
    const stats = RB.getStats();
    let unlockedAny = false;
    for (const a of RB.ACHIEVEMENTS) {
      if (st.achievements[a.id]) continue;
      if (a.check(st, stats)) {
        st.achievements[a.id] = Date.now();
        unlockedAny = true;
        showToast(a);
      }
    }
    if (unlockedAny) {
      RB.saveState();
      RB.Audio.achievement();
    }
  }

  function switchTab(tab) {
    currentTab = tab;
    document.querySelectorAll(".nav-tab").forEach(b => b.classList.toggle("active", b.dataset.tab === tab));
    document.querySelectorAll(".hub-pane").forEach(p => p.classList.toggle("active", p.id === `pane-${tab}`));
    clearTouchSelection();
    hovered = null;

    const showCenter = tab === "tech" || tab === "quantum" || tab === "ascension";
    document.getElementById("btn-center").style.display = showCenter ? "inline-flex" : "none";

    if (tab === "tech" || tab === "quantum" || tab === "ascension") renderTree(tab);
    else if (tab === "sectors") renderSectors();
    else if (tab === "loadout") renderLoadout();
    else if (tab === "challenges") renderChallenges();
    else if (tab === "achievements") renderAchievements();
  }

  function switchScreen(name) {
    currentScreen = name;
    document.getElementById("screen-play").classList.toggle("active", name === "play");
    document.getElementById("screen-hub").classList.toggle("active", name === "hub");
    clearTouchSelection();
    hovered = null;
    if (name === "hub") {
      if (window.RB.Game && window.RB.Game.cancelAutoRedeploy) window.RB.Game.cancelAutoRedeploy();
      window.RB.Audio.setMode(false, false);
      switchTab(currentTab);
    }
  }

  function updateTopBar() {
    const RB = window.RB;
    const st = RB.state;
    const s = RB.getStats();

    document.getElementById("ui-squad").textContent = s.totalUnits + RB.t("unitSuffix");
    document.getElementById("ui-bits").textContent = RB.fmt(st.bits);
    document.getElementById("ui-cores").textContent = RB.fmt(st.cores);

    document.getElementById("pill-cores").classList.toggle("hidden", !(st.cores > 0 || RB.lv("core_unlock") > 0));
    const pendingQ = RB.calcPendingQuanta();
    document.getElementById("ui-quanta").textContent = pendingQ > 0 ? `${RB.fmt(st.quanta)} (+${RB.fmt(pendingQ)})` : RB.fmt(st.quanta);
    document.getElementById("pill-quanta").classList.toggle("hidden", !(st.quanta > 0 || st.reboots > 0 || pendingQ > 0));
    const pendingA = RB.calcPendingAstra();
    document.getElementById("ui-astra").textContent = pendingA > 0 ? `${RB.fmt(st.astra)} (+${RB.fmt(pendingA)})` : RB.fmt(st.astra);
    document.getElementById("pill-astra").classList.toggle("hidden", !(st.astra > 0 || st.ascensions > 0 || pendingA > 0));

    // タブバッジ＆転生パルス通知
    const qTab = document.getElementById("tab-btn-quantum");
    qTab.classList.toggle("pulse-tab", pendingQ > 0 && currentTab !== "quantum");
    document.getElementById("badge-quanta").textContent = pendingQ > 0 ? `+${RB.fmt(pendingQ)}` : RB.fmt(st.quanta);

    const aTab = document.getElementById("tab-btn-ascension");
    aTab.classList.toggle("pulse-astra", pendingA > 0 && currentTab !== "ascension");
    document.getElementById("badge-astra").textContent = pendingA > 0 ? `+${RB.fmt(pendingA)}` : RB.fmt(st.astra);

    const sTab = document.getElementById("tab-btn-sectors");
    if (sTab) sTab.classList.toggle("pulse-tab", st.selectedSector < st.maxSector && currentTab !== "sectors");
    document.getElementById("badge-sectors").textContent = `${st.maxSector + 1}/${RB.SECTORS.length}`;
    document.getElementById("badge-mods").textContent = `${(st.equippedModules || []).length}/${RB.getMaxModuleSlots()}`;
    document.getElementById("badge-chal").textContent = `${Object.keys(st.completedChallenges || {}).length}/${RB.CHALLENGES.length}`;
    document.getElementById("badge-ach").textContent = `${Object.keys(st.achievements).length}/${RB.ACHIEVEMENTS.length}`;

    // 現在セクターチップ
    document.getElementById("hub-sec-dot").style.background = s.sector.color;
    document.getElementById("hub-sec-name").textContent = `${s.sector.code} · ${RB.pickLang(s.sector.name)}`;

    // トップボタン状態
    const sfxBtn = document.getElementById("btn-sfx");
    sfxBtn.innerHTML = `${RB.icon(st.sfx ? "soundOn" : "soundOff")} ${RB.t(st.sfx ? "sfxOn" : "sfxOff")}`;
    sfxBtn.classList.toggle("on", st.sfx);

    const bgmBtn = document.getElementById("btn-bgm");
    bgmBtn.innerHTML = `${RB.icon("music")} ${RB.t(st.bgm ? "bgmOn" : "bgmOff")}`;
    bgmBtn.classList.toggle("on", st.bgm);

    const mixBtn = document.getElementById("btn-mixer");
    mixBtn.innerHTML = `${RB.icon("sliders")} ${RB.t("volBtn")}`;

    syncVolumeUi();

    const shkBtn = document.getElementById("btn-shake");
    shkBtn.innerHTML = `${RB.icon("shake")} ${RB.t(st.shake ? "shakeOn" : "shakeOff")}`;
    shkBtn.classList.toggle("on", st.shake);

    document.getElementById("btn-lang").innerHTML = `${RB.icon("lang")} ${st.lang.toUpperCase()}`;
    document.getElementById("btn-settings").innerHTML = `${RB.icon("gear")} ${RB.t("settings")}`;

    const autoBtn = document.getElementById("btn-auto-run");
    if (autoBtn) {
      autoBtn.innerHTML = `${RB.icon("reboot")} ${RB.t(st.autoRedeploy ? "autoOn" : "autoOff")}`;
      autoBtn.classList.toggle("on", Boolean(st.autoRedeploy));
    }

    const spdBtn = document.getElementById("btn-speed");
    if (!Number.isFinite(st.speed) || st.speed < 1) st.speed = 1;
    if (st.speed > s.maxSpeed) st.speed = s.maxSpeed;
    spdBtn.innerHTML = `${RB.icon("speed")} ${st.speed}x`;
    spdBtn.classList.toggle("gold", st.speed > 1);

    document.body.classList.toggle("crt", st.crt);
  }

  function applyStaticLabels() {
    const RB = window.RB;
    document.getElementById("brand-ver").textContent = RB.t("brandSub");
    document.getElementById("lbl-tab-tech").textContent = RB.t("tabTech");
    document.getElementById("lbl-tab-quantum").textContent = RB.t("tabQuantum");
    document.getElementById("lbl-tab-astra").textContent = RB.t("tabAstra");
    document.getElementById("lbl-tab-sectors").textContent = RB.t("tabSectors");
    document.getElementById("lbl-tab-loadout").textContent = RB.t("tabLoadout");
    document.getElementById("lbl-tab-chal").textContent = RB.t("tabChallenges");
    document.getElementById("lbl-tab-ach").textContent = RB.t("tabAch");
    document.getElementById("btn-start-run").innerHTML = `${RB.icon("play")} ${RB.t("launchBtn")}`;
    document.getElementById("btn-center").innerHTML = `${RB.icon("center")} ${RB.t("centerBtn")}`;
    document.getElementById("btn-end-run").textContent = RB.t("recallBtn");
    document.getElementById("lbl-hud-enemies").textContent = RB.t("enemiesLbl");
    document.getElementById("lbl-hud-kills").textContent = RB.t("killsLbl");
    document.getElementById("lbl-hud-earned").textContent = RB.t("earnedLbl");
    document.getElementById("play-hint-txt").textContent = RB.t("playHint");
    document.getElementById("sum-title").textContent = RB.t("runDone");
    document.getElementById("sum-lbl-kills").textContent = RB.t("sumKills");
    document.getElementById("sum-lbl-bits").textContent = RB.t("sumBits");
    document.getElementById("sum-lbl-cores").textContent = RB.t("sumCores");
    document.getElementById("btn-to-hub").innerHTML = `${RB.icon("hq")} ${RB.t("toHub")}`;
    document.getElementById("btn-replay-now").innerHTML = `${RB.icon("play")} ${RB.t("replayNow")}`;
    document.getElementById("tech-leg-1").textContent = RB.t("treeLegend1");
    document.getElementById("tech-leg-2").textContent = RB.t("treeLegend2");
    document.getElementById("tech-leg-tag").textContent = RB.t("treeLegendTag");
    document.getElementById("q-leg-1").textContent = RB.t("qLegend1");
    document.getElementById("q-leg-2").textContent = RB.t("qLegend2");
    document.getElementById("a-leg-1").textContent = RB.t("aLegend1");
    document.getElementById("a-leg-2").textContent = RB.t("aLegend2");
    document.getElementById("mixer-title").textContent = RB.t("mixerTitle");
    document.getElementById("mix-lbl-bgm").textContent = RB.t("bgmVolLabel");
    document.getElementById("mix-lbl-sfx").textContent = RB.t("sfxVolLabel");
    updateTopBar();
    if (currentScreen === "hub") switchTab(currentTab);
  }

  function syncVolumeUi() {
    const st = window.RB.state;
    const bPct = Math.round((typeof st.bgmVol === "number" ? st.bgmVol : 0.5) * 100);
    const sPct = Math.round((typeof st.sfxVol === "number" ? st.sfxVol : 0.35) * 100);
    const ids = [
      ["mix-bgm-vol", "mix-bgm-pct", bPct],
      ["set-bgm-vol", "set-bgm-pct", bPct],
      ["mix-sfx-vol", "mix-sfx-pct", sPct],
      ["set-sfx-vol", "set-sfx-pct", sPct],
    ];
    for (const [slId, pctId, val] of ids) {
      const sl = document.getElementById(slId);
      const pc = document.getElementById(pctId);
      if (sl) sl.value = String(val);
      if (pc) pc.textContent = `${val}%`;
    }
  }

  function setBgmVolume(pct) {
    const RB = window.RB;
    const v = Math.max(0, Math.min(1, Number(pct) / 100));
    RB.state.bgmVol = v;
    if (v > 0 && !RB.state.bgm) RB.state.bgm = true;
    RB.Audio.unlockAudio();
    RB.saveState();
    RB.Audio.syncVolumes();
    updateTopBar();
  }

  function setSfxVolume(pct) {
    const RB = window.RB;
    const v = Math.max(0, Math.min(1, Number(pct) / 100));
    RB.state.sfxVol = v;
    if (v > 0 && !RB.state.sfx) {
      RB.state.sfx = true;
      RB.Audio.preloadSfx();
    }
    RB.saveState();
    RB.Audio.syncVolumes();
    updateTopBar();
  }

  function openSettingsModal() {
    const RB = window.RB;
    const st = RB.state;
    const sec = Math.max(0, Math.floor((Date.now() - st.startTime) / 1000));
    const m = Math.floor(sec / 60), s = sec % 60;
    document.getElementById("set-title").textContent = RB.t("settingsTitle");
    document.getElementById("set-lbl-bgm-vol").textContent = RB.t("bgmVolLabel");
    document.getElementById("set-lbl-sfx-vol").textContent = RB.t("sfxVolLabel");
    syncVolumeUi();
    document.getElementById("set-lbl-crt").textContent = RB.t("crtLabel");
    document.getElementById("set-lbl-shake").textContent = RB.t("shakeLabel");
    document.getElementById("set-lbl-lang").textContent = RB.t("langLabel");
    document.getElementById("set-lbl-stats").textContent = RB.t("statsLabel");
    document.getElementById("set-btn-crt").textContent = st.crt ? "ON" : "OFF";
    document.getElementById("set-btn-shake").textContent = st.shake ? "ON" : "OFF";
    document.getElementById("set-btn-lang").textContent = st.lang === "ja" ? "日本語 → EN" : "English → JP";
    document.getElementById("set-stats-val").textContent =
      `${m}m ${s}s · Runs:${st.runs} · Kills:${RB.fmt(st.totalKills)} · Boss:${st.bossKills} · Reboots:${st.reboots} · Asc:${st.ascensions} · Chal:${Object.keys(st.completedChallenges || {}).length}/10`;
    document.getElementById("btn-wipe-save").textContent = RB.t("resetBtn");
    document.getElementById("btn-close-settings").textContent = RB.t("closeBtn");
    document.getElementById("modal-settings").classList.add("show");
  }

  function openClearModal() {
    const RB = window.RB;
    const st = RB.state;
    const sec = Math.max(1, Math.floor((Date.now() - st.startTime) / 1000));
    const m = Math.floor(sec / 60), s = sec % 60;
    document.getElementById("clr-title").textContent = RB.t("clearTitle");
    document.getElementById("clr-sub").textContent = RB.t("clearSub");
    document.getElementById("clr-lbl-time").textContent = RB.t("clearTime");
    document.getElementById("clr-lbl-runs").textContent = RB.t("clearRuns");
    document.getElementById("clr-lbl-kills").textContent = RB.t("clearKills");
    document.getElementById("clr-time").textContent = `${m}:${String(s).padStart(2, "0")}`;
    document.getElementById("clr-runs").textContent = st.runs;
    document.getElementById("clr-kills").textContent = RB.fmt(st.totalKills);
    document.getElementById("btn-continue").textContent = RB.t("continueBtn");
    document.getElementById("modal-clear").classList.add("show");
  }

  function wipeAllSave() {
    const RB = window.RB;
    openConfirmModal(
      RB.t("resetBtn"),
      RB.t("resetConfirm"),
      RB.t("resetBtn"),
      () => {
        if (RB.Game && RB.Game.abortRun) RB.Game.abortRun();
        RB.state = RB.createInitialState();
        RB.saveState();
        seenSets.tech.clear();
        seenSets.quantum.clear();
        seenSets.ascension.clear();
        hovered = null;
        clearTouchSelection();
        document.getElementById("modal-settings").classList.remove("show");
        document.getElementById("modal-clear").classList.remove("show");
        applyStaticLabels();
        switchScreen("hub");
        switchTab("tech");
      }
    );
  }

  function init() {
    const RB = window.RB;
    RB.Game.initArenaDom();
    setupTreeCamera("tech", "vp-tech", "world-tech");
    setupTreeCamera("quantum", "vp-quantum", "world-quantum");
    setupTreeCamera("ascension", "vp-ascension", "world-ascension");

    // サブナビタブ
    document.querySelectorAll(".nav-tab").forEach(btn => {
      btn.addEventListener("click", () => switchTab(btn.dataset.tab));
    });
    document.getElementById("hub-sector-chip").addEventListener("click", () => switchTab("sectors"));

    // 起動＆戦闘ボタン（Eventオブジェクト誤渡し防止のためラムダで包む）
    document.getElementById("btn-start-run").addEventListener("click", () => RB.Game.startRun(null));
    document.getElementById("btn-replay-now").addEventListener("click", () => {
      const chal = RB.Game.run.challengeClearedNow ? null : (RB.Game.run.activeChallenge || null);
      RB.Game.startRun(chal);
    });
    document.getElementById("btn-next-sector").addEventListener("click", () => {
      const next = RB.Game.run.unlockedNewSector;
      if (next) {
        RB.state.selectedSector = next.id;
        RB.saveState();
        updateTopBar();
      }
      RB.Game.startRun(null);
    });
    document.getElementById("btn-to-hub").addEventListener("click", () => switchScreen("hub"));
    document.getElementById("btn-end-run").addEventListener("click", () => RB.Game.finishRun(true));
    document.getElementById("btn-auto-run").addEventListener("click", () => {
      RB.state.autoRedeploy = !RB.state.autoRedeploy;
      RB.saveState();
      updateTopBar();
      if (currentScreen === "play" && RB.Game.run.ended) {
        if (RB.state.autoRedeploy) RB.Game.scheduleAutoRedeploy(3000);
        else RB.Game.cancelAutoRedeploy();
      }
    });
    document.getElementById("btn-do-reboot").addEventListener("click", executeQuantumReboot);
    document.getElementById("btn-do-ascend").addEventListener("click", executeStellarAscension);
    document.getElementById("btn-confirm-ok").addEventListener("click", () => {
      const fn = pendingConfirmAction;
      closeConfirmModal();
      if (fn) fn();
    });
    document.getElementById("btn-confirm-cancel").addEventListener("click", closeConfirmModal);
    document.getElementById("pill-quanta").addEventListener("click", () => {
      if (currentScreen === "hub") switchTab("quantum");
    });
    document.getElementById("pill-astra").addEventListener("click", () => {
      if (currentScreen === "hub") switchTab("ascension");
    });

    document.getElementById("btn-center").addEventListener("click", () => {
      const k = (currentTab === "quantum" || currentTab === "ascension") ? currentTab : "tech";
      cams[k].x = 0; cams[k].y = 0; cams[k].zoom = cams[k].defZoom;
      cams[k].apply();
    });

    document.getElementById("btn-speed").addEventListener("click", () => {
      const maxS = RB.getStats().maxSpeed;
      RB.state.speed = RB.state.speed >= maxS ? 1 : RB.state.speed + 1;
      RB.saveState();
      updateTopBar();
    });

    // ツールチップのスマホ購入／閉じるボタン
    document.getElementById("tt-buy-btn").addEventListener("click", e => {
      e.stopPropagation();
      if (touchSelected) buyNode(touchSelected.node, touchSelected.layer);
    });
    document.getElementById("tt-close-btn").addEventListener("click", e => {
      e.stopPropagation();
      clearTouchSelection();
    });

    // トップバー設定＆リアルタイム音量ミキサー
    document.getElementById("btn-sfx").addEventListener("click", () => {
      RB.state.sfx = !RB.state.sfx;
      if (RB.state.sfx && RB.state.sfxVol <= 0.001) RB.state.sfxVol = 0.35;
      RB.saveState();
      if (RB.state.sfx) RB.Audio.preloadSfx();
      RB.Audio.syncVolumes();
      updateTopBar();
    });
    document.getElementById("btn-bgm").addEventListener("click", () => {
      RB.state.bgm = !RB.state.bgm;
      if (RB.state.bgm && RB.state.bgmVol <= 0.001) RB.state.bgmVol = 0.5;
      RB.Audio.unlockAudio();
      RB.saveState();
      RB.Audio.syncVolumes();
      RB.Audio.syncBgm();
      updateTopBar();
    });

    const mixerEl = document.getElementById("audio-mixer");
    document.getElementById("btn-mixer").addEventListener("click", e => {
      e.stopPropagation();
      mixerEl.classList.toggle("show");
      syncVolumeUi();
    });
    document.getElementById("btn-mixer-close").addEventListener("click", () => mixerEl.classList.remove("show"));
    document.addEventListener("click", e => {
      if (mixerEl.classList.contains("show") && !e.target.closest("#audio-mixer") && !e.target.closest("#btn-mixer")) {
        mixerEl.classList.remove("show");
      }
    });

    for (const id of ["mix-bgm-vol", "set-bgm-vol"]) {
      document.getElementById(id).addEventListener("input", e => setBgmVolume(e.target.value));
    }
    for (const id of ["mix-sfx-vol", "set-sfx-vol"]) {
      const el = document.getElementById(id);
      el.addEventListener("input", e => setSfxVolume(e.target.value));
      el.addEventListener("change", () => RB.Audio.buy());
    }
    document.getElementById("btn-shake").addEventListener("click", () => { RB.state.shake = !RB.state.shake; RB.Game.run.shake = 0; RB.saveState(); updateTopBar(); });
    document.getElementById("btn-lang").addEventListener("click", () => {
      RB.state.lang = RB.state.lang === "ja" ? "en" : "ja";
      RB.saveState();
      applyStaticLabels();
    });
    document.getElementById("btn-settings").addEventListener("click", openSettingsModal);

    // 設定モーダル内ボタン
    document.getElementById("set-btn-crt").addEventListener("click", () => { RB.state.crt = !RB.state.crt; RB.saveState(); updateTopBar(); openSettingsModal(); });
    document.getElementById("set-btn-shake").addEventListener("click", () => { RB.state.shake = !RB.state.shake; RB.Game.run.shake = 0; RB.saveState(); updateTopBar(); openSettingsModal(); });
    document.getElementById("set-btn-lang").addEventListener("click", () => {
      RB.state.lang = RB.state.lang === "ja" ? "en" : "ja";
      RB.saveState();
      applyStaticLabels();
      openSettingsModal();
    });
    document.getElementById("btn-wipe-save").addEventListener("click", wipeAllSave);
    document.getElementById("btn-close-settings").addEventListener("click", () => document.getElementById("modal-settings").classList.remove("show"));
    document.getElementById("btn-continue").addEventListener("click", () => document.getElementById("modal-clear").classList.remove("show"));

    // 開発者テスト用ショートカット（設定モーダル内の折りたたみ）
    document.getElementById("dev-add-bits").addEventListener("click", () => {
      RB.state.bits += 200000; RB.state.cycleBits += 200000; RB.state.lifetimeBits += 200000;
      RB.saveState(); checkAchievements(); updateTopBar(); if (currentScreen === "hub") switchTab(currentTab);
    });
    document.getElementById("dev-add-cores").addEventListener("click", () => {
      RB.state.cores += 100;
      RB.saveState(); updateTopBar(); if (currentScreen === "hub") switchTab(currentTab);
    });
    document.getElementById("dev-add-quanta").addEventListener("click", () => {
      RB.state.quanta += 500; RB.state.cycleQuanta += 500;
      RB.saveState(); checkAchievements(); updateTopBar(); if (currentScreen === "hub") switchTab(currentTab);
    });
    document.getElementById("dev-add-astra").addEventListener("click", () => {
      RB.state.astra += 100;
      RB.saveState(); checkAchievements(); updateTopBar(); if (currentScreen === "hub") switchTab(currentTab);
    });
    document.getElementById("dev-unlock-sectors").addEventListener("click", () => {
      RB.state.maxSector = RB.SECTORS.length - 1;
      RB.saveState(); checkAchievements(); updateTopBar(); if (currentScreen === "hub") switchTab(currentTab);
    });

    // SPACEキーでテンポ良く出撃＆帰還、ESCでモーダルを閉じる
    window.addEventListener("keydown", e => {
      if (e.code === "Escape") {
        if (document.getElementById("modal-confirm").classList.contains("show")) closeConfirmModal();
        else if (document.getElementById("modal-settings").classList.contains("show")) document.getElementById("modal-settings").classList.remove("show");
        else if (mixerEl.classList.contains("show")) mixerEl.classList.remove("show");
        return;
      }
      if (e.code !== "Space" || e.repeat) return;
      if (document.querySelector(".modal-backdrop.show")) return;
      e.preventDefault();
      if (currentScreen === "hub") RB.Game.startRun(null);
      else if (currentScreen === "play" && RB.Game.run.ended) switchScreen("hub");
    });

    window.addEventListener("resize", () => {
      if (currentScreen === "play") RB.Game.resizeCanvas();
    });

    // 量子マイニング（ハブ画面中の自動放置採掘：DOMを再構築せず購入可能状態だけ軽量更新！）
    let passiveTick = 0;
    setInterval(() => {
      if (currentScreen !== "hub") return;
      const s = RB.getStats();
      if (s.passivePct > 0 && RB.state.bestRunBits > 0) {
        const gain = Math.max(1, Math.floor(RB.state.bestRunBits * s.passivePct));
        RB.state.bits += gain;
        RB.state.cycleBits += gain;
        RB.state.lifetimeBits += gain;
        passiveTick++;
        if (passiveTick % 5 === 0) {
          RB.saveState();
          checkAchievements();
        }
        updateTopBar();
        if (currentTab === "tech") refreshTreeAffordability("tech");
        else if (currentTab === "quantum") renderRebootBox();
      }
    }, 1000);

    // メインゲームループ（例外で停止しない安全設計＋負dt防止）
    let lastTs = performance.now();
    function frame(ts) {
      requestAnimationFrame(frame);
      const dt = Number.isFinite(ts) ? Math.max(0, Math.min(0.05, (ts - lastTs) / 1000)) : 0;
      if (Number.isFinite(ts)) lastTs = ts;
      if (currentScreen === "play") {
        try {
          if (!document.querySelector(".modal-backdrop.show")) {
            RB.Game.updateRun(dt);
          }
          RB.Game.renderRun();
        } catch (err) {
          console.error("[ROBO BREAKER loop error]", err);
        }
      }
    }

    // ロゴ・アイコン初期差し込み
    document.getElementById("brand-logo").innerHTML = RB.icon("titan");
    document.getElementById("ic-squad").innerHTML = RB.icon("striker");
    document.getElementById("ic-bits").innerHTML = RB.icon("bits");
    document.getElementById("ic-cores").innerHTML = RB.icon("core");
    document.getElementById("ic-quanta").innerHTML = RB.icon("quanta");
    document.getElementById("ic-astra").innerHTML = RB.icon("astra");
    document.getElementById("ic-tab-tech").innerHTML = RB.icon("hq");
    document.getElementById("ic-tab-quantum").innerHTML = RB.icon("quanta");
    document.getElementById("ic-tab-astra").innerHTML = RB.icon("astra");
    document.getElementById("ic-tab-sectors").innerHTML = RB.icon("sector");
    document.getElementById("ic-tab-loadout").innerHTML = RB.icon("module");
    document.getElementById("ic-tab-chal").innerHTML = RB.icon("challenge");
    document.getElementById("ic-tab-ach").innerHTML = RB.icon("trophy");

    applyStaticLabels();
    requestAnimationFrame(frame);
  }

  window.RB.switchScreen = switchScreen;
  window.RB.switchTab = switchTab;
  window.RB.updateTopBar = updateTopBar;
  window.RB.checkAchievements = checkAchievements;

  window.addEventListener("DOMContentLoaded", init);
})();
