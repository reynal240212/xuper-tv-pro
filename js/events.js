"use strict";

  // =========================================================================
  // 10. EVENTOS DE BÚSQUEDA, ORDENAMIENTO Y MODAL DE LISTAS M3U
  // =========================================================================
  function clearSearchInput(shouldRender = true) {
    if (dom.searchInput) dom.searchInput.value = "";
    state.searchQuery = "";
    if (dom.btnClearSearch) dom.btnClearSearch.classList.add("hidden");
    if (shouldRender) filterAndRenderBento();
  }

  function syncSortPillsUI() {
    document.querySelectorAll(".sort-pill[data-sort]").forEach((btn) => {
      btn.classList.toggle("active-sort", btn.dataset.sort === state.sortBy);
    });
  }

  let remoteSearchTimer = null;
  function setupSearchAndFilterEvents() {
    if (dom.searchInput) {
      dom.searchInput.addEventListener("input", () => {
        const val = dom.searchInput.value.trim().toLowerCase();
        state.searchQuery = val;
        if (dom.btnClearSearch) {
          dom.btnClearSearch.classList.toggle("hidden", val.length === 0);
        }
        filterAndRenderBento();

        if (remoteSearchTimer) clearTimeout(remoteSearchTimer);
        if (val.length >= 3) {
          remoteSearchTimer = setTimeout(async () => {
            try {
              const [res, animeRes] = await Promise.all([
                callLocalXuperService("search", { value: val, pageNum: 1 }).catch(() => null),
                callLocalXuperService("animeSearch", { query: val }).catch(() => null)
              ]);
              const seen = new Set();
              state.allChannels.forEach((c) => {
                if (c.portalId) seen.add(String(c.portalId));
                if (Array.isArray(c.groupedSeasons)) {
                  c.groupedSeasons.forEach((gs) => { if (gs && gs.id) seen.add(String(gs.id)); });
                }
              });
              const added = [];
              if (res && res.returnValue && Array.isArray(res.items)) {
                res.items.forEach((raw, idx) => {
                  if (raw && raw.id && !seen.has(String(raw.id))) {
                    seen.add(String(raw.id));
                    added.push(mapDynamicVodItem(raw, idx));
                  }
                });
              }
              if (animeRes && animeRes.returnValue && Array.isArray(animeRes.items)) {
                const imgApiBase = (window.location.protocol === "file:" || (window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform()))
                  ? "https://xuper-tv-pro.onrender.com"
                  : "";
                animeRes.items.forEach((raw, idx) => {
                  if (raw && raw.slug && !seen.has(String(raw.id))) {
                    seen.add(String(raw.id));
                    added.push({
                      id: raw.id,
                      slug: raw.slug,
                      portalId: raw.id,
                      number: `A${idx + 1}`,
                      name: raw.name,
                      group: "Anime",
                      genres: raw.genres || ["Anime", "Sub Español"],
                      kind: "ANIME",
                      section: "anime",
                      isVod: true,
                      isSeries: true,
                      isPortalVod: true,
                      isAnimeFlv: true,
                      poster: raw.poster ? `${imgApiBase}/api/img?url=${encodeURIComponent(raw.poster)}` : "",
                      backdrop: raw.backdrop ? `${imgApiBase}/api/img?url=${encodeURIComponent(raw.backdrop)}` : (raw.poster ? `${imgApiBase}/api/img?url=${encodeURIComponent(raw.poster)}` : CINEMA_BACKDROPS[idx % CINEMA_BACKDROPS.length])
                    });
                  }
                });
              }
              if (added.length > 0 && state.searchQuery === val) {
                state.allChannels = groupSeriesAndDeduplicateVod([...added, ...state.allChannels]);
                updateBadges();
                filterAndRenderBento();
              }
            } catch (e) {}
          }, 420);
        }
      });
    }

    if (dom.btnClearSearch) {
      dom.btnClearSearch.addEventListener("click", (e) => {
        e.stopPropagation();
        clearSearchInput(true);
      });
    }

    if (dom.btnResetFilters) {
      dom.btnResetFilters.addEventListener("click", (e) => {
        e.stopPropagation();
        state.activeGenre = "ALL";
        state.sortBy = "default";
        syncSortPillsUI();
        clearSearchInput(true);
      });
    }

    document.querySelectorAll(".sort-pill[data-sort]").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        state.sortBy = btn.dataset.sort || "default";
        syncSortPillsUI();
        filterAndRenderBento();
      });
    });

    const backendInput = document.getElementById("backend-api-input");
    const btnSaveBackend = document.getElementById("btn-save-backend-api");
    if (backendInput) {
      backendInput.value = getConfiguredApiBase();
    }
    if (btnSaveBackend && !btnSaveBackend.dataset.bound) {
      btnSaveBackend.dataset.bound = "1";
      btnSaveBackend.addEventListener("click", () => {
        const val = backendInput ? backendInput.value.trim().replace(/\/+$/, "") : "";
        try {
          if (val) localStorage.setItem("xuper_api_base", val);
          else localStorage.removeItem("xuper_api_base");
        } catch (err) {}
        if (dom.modalFeedback) {
          dom.modalFeedback.style.color = "#10b981";
          dom.modalFeedback.textContent = val
            ? `Servidor guardado: ${val}. Reconectando...`
            : "Servidor restaurado a detección automática.";
        }
        hydrateWorkingCatalogFromService();
      });
    }

    if (dom.m3uFileInput) {
      dom.m3uFileInput.addEventListener("change", (event) => {
        const file = event.target.files && event.target.files[0];
        if (!file) return;
        dom.modalFeedback.style.color = "#ff8533";
        dom.modalFeedback.textContent = `⏳ Procesando archivo "${file.name}"...`;

        const reader = new FileReader();
        reader.onload = (e) => {
          applyParsedPlaylist(String(e.target.result || ""), file.name);
        };
        reader.onerror = () => {
          dom.modalFeedback.style.color = "#ef4444";
          dom.modalFeedback.textContent = "Error al leer el archivo local.";
        };
        reader.readAsText(file);
      });
    }
  }

  function openM3uModal() {
    dom.modalFeedback.textContent = "";
    dom.m3uModal.classList.remove("hidden");
    dom.m3uModal.setAttribute("aria-hidden", "false");
    setFocus("modal", 0);
  }
  window.openXuperM3uModal = openM3uModal;

  function closeM3uModal() {
    dom.m3uModal.classList.add("hidden");
    dom.m3uModal.setAttribute("aria-hidden", "true");
    const headerItems = getZoneElements("header");
    const m3uIndex = headerItems.findIndex((el) => el.dataset.action === "open-m3u-modal");
    setFocus("header", m3uIndex >= 0 ? m3uIndex : 0);
  }

  function handleModalKey({ isLeft, isRight, isUp, isDown, isEnter }) {
    const profilesModal = document.getElementById("xuper-profiles-modal");
    if (profilesModal && !profilesModal.classList.contains("hidden")) {
      const items = getZoneElements("modal");
      if (!items.length) return;
      let idx = items.indexOf(document.activeElement);
      if (idx < 0) idx = Math.max(0, Math.min(state.focusIndex.modal, items.length - 1));
      const current = items[idx];
      if (isEnter) {
        current?.click();
        return;
      }
      const direction = isLeft ? "left" : isRight ? "right" : isUp ? "up" : isDown ? "down" : "";
      if (!direction || !current) return;
      const origin = current.getBoundingClientRect();
      const ox = origin.left + origin.width / 2;
      const oy = origin.top + origin.height / 2;
      let bestIndex = -1;
      let bestScore = Infinity;
      items.forEach((candidate, candidateIndex) => {
        if (candidateIndex === idx) return;
        const rect = candidate.getBoundingClientRect();
        const cx = rect.left + rect.width / 2;
        const cy = rect.top + rect.height / 2;
        const dx = cx - ox;
        const dy = cy - oy;
        const primary = direction === "left" ? -dx : direction === "right" ? dx : direction === "up" ? -dy : dy;
        if (primary <= 3) return;
        const secondary = direction === "left" || direction === "right" ? Math.abs(dy) : Math.abs(dx);
        const score = primary + secondary * 1.8;
        if (score < bestScore) { bestScore = score; bestIndex = candidateIndex; }
      });
      if (bestIndex >= 0) setFocus("modal", bestIndex);
      return;
    }

    const items = getZoneElements("modal");
    let idx = state.focusIndex.modal;

    if (idx <= 5) {
      if (isLeft && idx > 0) setFocus("modal", idx - 1);
      else if (isRight && idx < 5) setFocus("modal", idx + 1);
      else if (isUp && idx >= 3) setFocus("modal", idx - 3);
      else if (isDown) {
        if (idx < 3) setFocus("modal", idx + 3);
        else setFocus("modal", 6);
      }
    } else if (idx === 6 || idx === 7) {
      if (isLeft && idx === 7) setFocus("modal", 6);
      else if (isRight && idx === 6) setFocus("modal", 7);
      else if (isUp) setFocus("modal", idx === 6 ? 3 : 5);
      else if (isDown) setFocus("modal", 8);
    } else if (idx === 8) {
      if (isUp) setFocus("modal", 6);
      else if (isDown) setFocus("modal", 9);
    } else {
      if (isLeft && idx > 9) setFocus("modal", idx - 1);
      else if (isRight && idx < items.length - 1) setFocus("modal", idx + 1);
      else if (isUp) setFocus("modal", 8);
    }

    if (isEnter) {
      const el = items[state.focusIndex.modal];
      if (!el) return;
      const action = el.dataset.action;
      if (action === "load-preset" && el.dataset.url) {
        loadPresetM3uUrl(el.dataset.url, el.textContent.trim());
      } else if (action === "trigger-file-input") {
        if (dom.m3uFileInput) dom.m3uFileInput.click();
      } else if (action === "load-m3u-submit") {
        handleM3uSubmit();
      } else if (action === "restore-default-list") {
        restoreDefaultChannels();
      } else if (action === "close-modal") {
        closeM3uModal();
      }
    }
  }

  function handleBackButton() {
    const profilesModal = document.getElementById("xuper-profiles-modal");
    if (profilesModal && !profilesModal.classList.contains("hidden")) {
      const avatarPicker = profilesModal.querySelector("#profile-avatar-picker");
      if (avatarPicker && !avatarPicker.classList.contains("hidden")) profilesModal.querySelector("#profile-avatar-back")?.click();
      else profilesModal.querySelector("#profiles-close-btn")?.click();
      return;
    }
    const shell = document.getElementById("app-container");
    if (shell?.classList.contains("is-mobile-nav-open")) {
      document.getElementById("mobile-menu-toggle")?.click();
      const menuIndex = getZoneElements("header").findIndex((el) => el.dataset.action === "toggle-mobile-menu");
      if (menuIndex >= 0) setFocus("header", menuIndex);
      return;
    }
    if (state.activeZone === "detail") {
      closeDetailModal();
      return;
    }
    if (state.activeZone === "modal") {
      closeM3uModal();
      return;
    }
    if (state.activeZone === "error" || state.activeZone === "player") {
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
      closePlayer();
      return;
    }
    if (state.activeZone === "grid" || state.activeZone === "filters") {
      setFocus("sidebar", state.focusIndex.sidebar);
    }
  }

  function handleQuickFavorite() {
    if (state.activeZone === "grid") {
      const cards = getZoneElements("grid");
      const targetCard = cards[state.focusIndex.grid];
      const globalIdx = targetCard && targetCard.dataset.globalIndex
        ? parseInt(targetCard.dataset.globalIndex, 10)
        : state.currentPage * PAGE_SIZE + state.focusIndex.grid;
      const ch = state.filteredChannels[globalIdx];
      if (ch) {
        toggleChannelFavorite(ch.id);
        renderCurrentBentoPage();
        setFocus("grid", Math.min(state.focusIndex.grid, getZoneElements("grid").length - 1));
      }
    } else if (state.activeZone === "player") {
      const ch = state.filteredChannels[state.currentChannelGlobalIndex];
      if (ch) {
        toggleChannelFavorite(ch.id);
        updateOsdFavoriteButton(ch.id);
      }
    }
  }

  async function fetchM3uWithFallback(url) {
    try {
      const res = await fetch(url);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.text();
    } catch (directError) {
      const proxied = buildProxiedUrl(url);
      const resProxy = await fetch(proxied);
      if (!resProxy.ok) throw new Error(`HTTP ${resProxy.status}`);
      return await resProxy.text();
    }
  }

  async function fetchM3uChannelsViaServerOrDirect(url) {
    try {
      const res = await callLocalXuperService("fetchM3u", { url });
      if (res && res.returnValue && Array.isArray(res.channels) && res.channels.length > 0) {
        return res.channels.map((ch, idx) => ({
          id: `custom-${Date.now()}-${idx}`,
          number: String(idx + 1).padStart(2, "0"),
          name: ch.name || `Canal ${idx + 1}`,
          displayBig: String(ch.name || `CANAL ${idx + 1}`).toUpperCase(),
          group: ch.group || "Lista M3U",
          genres: ["TV en Vivo", ch.group || "Lista M3U"],
          section: "tv",
          score: "9.0",
          featured: idx < 12,
          isVod: false,
          isPortalLive: true,
          url: ch.streamUrl || ch.url || "",
          streamUrl: ch.streamUrl || ch.url || "",
          logo: ch.logo || "",
          backdrop: CINEMA_BACKDROPS[idx % CINEMA_BACKDROPS.length]
        }));
      }
    } catch (e) {}

    const rawText = await fetchM3uWithFallback(url);
    return parseM3U(rawText);
  }

  async function loadPresetM3uUrl(presetUrl, label) {
    dom.modalFeedback.style.color = "#ff8533";
    dom.modalFeedback.textContent = `Descargando "${label}"...`;

    try {
      const parsedChannels = await fetchM3uChannelsViaServerOrDirect(presetUrl);
      applyParsedChannelsList(parsedChannels);
    } catch (err) {
      dom.modalFeedback.style.color = "#ef4444";
      dom.modalFeedback.textContent = `Error al descargar "${label}". Verifica tu conexión.`;
    }
  }

  async function handleM3uSubmit() {
    const urlValue = dom.m3uUrlInput ? dom.m3uUrlInput.value.trim() : "";
    const textValue = dom.m3uTextInput ? dom.m3uTextInput.value.trim() : "";

    if (!urlValue && !textValue) {
      dom.modalFeedback.style.color = "#ff8533";
      dom.modalFeedback.textContent = "Selecciona un catálogo arriba, sube un archivo .m3u o pega una URL.";
      return;
    }

    if (textValue) {
      applyParsedPlaylist(textValue);
      return;
    }

    dom.modalFeedback.style.color = "#ff8533";
    dom.modalFeedback.textContent = "Descargando lista M3U / VOD...";
    try {
      let parsedChannels = await fetchM3uChannelsViaServerOrDirect(urlValue);
      if (parsedChannels.length === 0 && /\.(m3u8|mp4)(\?|$)/i.test(urlValue)) {
        parsedChannels = parseM3U(`#EXTM3U\n#EXTINF:-1 group-title="Stream Directo",Canal / Video Directo\n${urlValue}`);
      }
      applyParsedChannelsList(parsedChannels);
    } catch (err) {
      dom.modalFeedback.style.color = "#ef4444";
      dom.modalFeedback.textContent = "No se pudo descargar la URL. Prueba subiendo el archivo .m3u.";
    }
  }

  function applyParsedPlaylist(rawM3uContent) {
    applyParsedChannelsList(parseM3U(rawM3uContent));
  }

  function applyParsedChannelsList(parsedChannels) {
    if (!parsedChannels || parsedChannels.length === 0) {
      dom.modalFeedback.style.color = "#ef4444";
      dom.modalFeedback.textContent = "No se encontraron señales válidas en la lista.";
      return;
    }

    // Combinar el catálogo base con los nuevos canales cargados y guardar en estado
    const nonCustom = state.allChannels.filter((c) => !String(c.id || "").startsWith("custom-"));
    state.allChannels = [...parsedChannels, ...nonCustom];
    clearSearchInput(false);
    updateBadges();
    selectSection("tv");

    // También mostrarlos en el panel de TV en Vivo inmediatamente
    state.livePanelChannels = parsedChannels;
    if (dom.liveListTitle) {
      dom.liveListTitle.textContent = `Lista Cargada (${parsedChannels.length} canales)`;
    }
    applyLiveChannelListFilter();
    if (state.filteredLivePanelChannels.length > 0) {
      playChannelInLivePreview(0);
    }

    dom.modalFeedback.style.color = "#22c55e";
    dom.modalFeedback.textContent = `¡${parsedChannels.length} señales añadidas al catálogo!`;

    setTimeout(() => {
      dom.m3uModal.classList.add("hidden");
      setFocus("live", 0);
    }, 550);
  }

  function restoreDefaultChannels() {
    state.allChannels = buildInitialRichCatalog();
    try {
      localStorage.removeItem(STORAGE_KEYS.CUSTOM_CHANNELS);
    } catch (e) {}
    if (dom.m3uUrlInput) dom.m3uUrlInput.value = "";
    if (dom.m3uTextInput) dom.m3uTextInput.value = "";
    clearSearchInput(false);
    state.activeGenre = "ALL";

    updateBadges();
    selectSection("featured");
    hydrateWorkingCatalogFromService();

    dom.modalFeedback.style.color = "#22c55e";
    dom.modalFeedback.textContent = `Catálogo (${state.allChannels.length} canales y películas) restaurado.`;

    setTimeout(() => {
      dom.m3uModal.classList.add("hidden");
      setFocus("grid", 0);
    }, 450);
  }

  function parseM3U(content) {
    const lines = (content || "").split(/\r?\n/);
    const channels = [];
    let currentMeta = null;

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line) continue;

      if (line.startsWith("#EXTINF:")) {
        const logoMatch = line.match(/tvg-logo="([^"]+)"/i);
        const groupMatch = line.match(/group-title="([^"]+)"/i);
        const commaIndex = line.lastIndexOf(",");
        const rawName = commaIndex !== -1 ? line.slice(commaIndex + 1).trim() : `Canal ${channels.length + 1}`;

        currentMeta = {
          name: rawName || `Canal ${channels.length + 1}`,
          group: groupMatch && groupMatch[1] ? translateGenre(groupMatch[1].split(";")[0].trim()) : "General",
          logo: logoMatch ? logoMatch[1] : ""
        };
      } else if (!line.startsWith("#") && (line.startsWith("http://") || line.startsWith("https://"))) {
        const number = String(state.allChannels.length + channels.length + 1).padStart(2, "0");
        const isVodFile = /\.(mp4|mkv|avi)(\?|$)/i.test(line);
        const grp = currentMeta ? currentMeta.group : "Directo";
        channels.push({
          id: `m3u-ch-${channels.length + 1}`,
          number: number,
          name: currentMeta ? currentMeta.name : `Canal ${number}`,
          group: grp,
          genres: [grp],
          logo: currentMeta ? currentMeta.logo : "",
          backdrop: CINEMA_BACKDROPS[channels.length % CINEMA_BACKDROPS.length],
          isVod: isVodFile,
          featured: false,
          url: line
        });
        currentMeta = null;
      }
    }

    return channels;
  }

  // =========================================================================
  // 11. SOPORTE DE RATÓN / CLIC PARA PC
  // =========================================================================
  function setupMouseFallback() {
    if (dom.playerOverlay) {
      dom.playerOverlay.addEventListener("mousemove", () => {
        if (state.activeZone === "player") {
          showOsdTemporarily();
        }
      });

      dom.playerOverlay.addEventListener("touchstart", () => {
        if (state.activeZone === "player") {
          showOsdTemporarily();
        }
      });
    }

    document.addEventListener("click", (e) => {
      if (state.activeZone === "player" && !e.target.closest(".focusable")) {
        showOsdTemporarily();
        return;
      }

      const focusable = e.target.closest(".focusable");
      if (!focusable) return;

      const zone = focusable.dataset.zone;
      const idx = parseInt(focusable.dataset.index || "0", 10);
      if (zone === "player") {
        state.activeZone = "player";
        state.focusIndex.player = getZoneElements("player").indexOf(focusable);
        document.querySelectorAll(".tv-focused").forEach((el) => el.classList.remove("tv-focused"));
        focusable.classList.add("tv-focused");
      } else if (zone) setFocus(zone, idx);

      if (zone === "grid") {
        const globalIdx = focusable.dataset.globalIndex
          ? parseInt(focusable.dataset.globalIndex, 10)
          : state.currentPage * PAGE_SIZE + idx;
        handleCardActivation(globalIdx);
      } else if (zone === "sidebar") {
        if (focusable.dataset.section) {
          selectSection(focusable.dataset.section);
        }
      } else if (zone === "header") {
        if (focusable.dataset.action) {
          executeHeaderAction(focusable.dataset.action);
        }
      } else if (zone === "detail") {
        if (focusable.dataset.action) {
          executeDetailAction(focusable.dataset.action);
        }
      } else if (zone === "player") {
        showOsdTemporarily();
        executePlayerAction(focusable.dataset.action);
      } else if (zone === "error") {
        executeErrorAction(focusable.dataset.action);
      } else if (zone === "modal") {
        const action = focusable.dataset.action;
        if (action === "load-preset" && focusable.dataset.url) {
          loadPresetM3uUrl(focusable.dataset.url, focusable.textContent.trim());
        } else if (action === "trigger-file-input") {
          if (dom.m3uFileInput) dom.m3uFileInput.click();
        } else if (action === "load-m3u-submit") {
          handleM3uSubmit();
        } else if (action === "restore-default-list") {
          restoreDefaultChannels();
        } else if (action === "close-modal") {
          closeM3uModal();
        }
      }
    });
  }

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }

  if (dom.contentScroll) {
    let previousNavScrollTop = dom.contentScroll.scrollTop;
    let navScrollFrame = 0;
    dom.contentScroll.addEventListener("scroll", () => {
      const shell = document.getElementById("app-container");
      const currentScrollTop = Math.max(0, dom.contentScroll.scrollTop);
      if (shell) {
        shell.classList.toggle("is-scrolled", currentScrollTop > 20);
        if (window.innerWidth <= 760 && !navScrollFrame) {
          navScrollFrame = window.requestAnimationFrame(() => {
            const delta = currentScrollTop - previousNavScrollTop;
            if (currentScrollTop <= 48 || delta < -6) shell.classList.remove("is-nav-hidden");
            else if (delta > 8 && currentScrollTop > 120) shell.classList.add("is-nav-hidden");
            previousNavScrollTop = currentScrollTop;
            navScrollFrame = 0;
          });
        }
      }
    }, { passive: true });
    window.addEventListener("resize", () => {
      const shell = document.getElementById("app-container");
      if (window.innerWidth > 760 && shell) shell.classList.remove("is-nav-hidden");
    }, { passive: true });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initApp);
  } else {
    initApp();
  }


// Mobile sidebar drawer toggle
(function initMobileSidebarDrawer() {
  const shell = document.querySelector(".xuper-shell");
  const toggleBtn = document.getElementById("mobile-menu-toggle");
  const sidebar = document.querySelector(".xuper-sidebar");
  if (!shell || !toggleBtn || !sidebar) return;

  function closeDrawer() {
    shell.classList.remove("is-mobile-nav-open");
    toggleBtn.setAttribute("aria-expanded", "false");
  }

  toggleBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    const isOpen = shell.classList.toggle("is-mobile-nav-open");
    toggleBtn.setAttribute("aria-expanded", isOpen ? "true" : "false");
    toggleBtn.setAttribute("aria-label", isOpen ? "Cerrar menú" : "Abrir menú");
    if (isOpen) requestAnimationFrame(() => setFocus("sidebar", 0));
  });

  sidebar.addEventListener("click", (e) => {
    if (e.target.closest(".side-item")) {
      closeDrawer();
    }
  });

  if (!sidebar.querySelector(".mobile-sidebar-extra")) {
    const extra = document.createElement("div");
    extra.className = "mobile-sidebar-extra";
    extra.innerHTML = `
      <button type="button" class="side-item focusable" data-zone="sidebar" data-index="9" data-mobile-action="search">
        <span class="side-icon"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg></span>
        <span class="side-label">Buscar</span>
      </button>
      <button type="button" class="side-item focusable" data-zone="sidebar" data-index="10" data-mobile-action="favorites">
        <span class="side-icon"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/></svg></span>
        <span class="side-label">Mi Lista</span>
      </button>
      <button type="button" class="side-item focusable" data-zone="sidebar" data-index="11" data-mobile-action="profiles">
        <span class="side-icon"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg></span>
        <span class="side-label">Perfil y Cuenta</span>
      </button>
    `;
    extra.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-mobile-action]");
      if (!btn) return;
      closeDrawer();
      const action = btn.getAttribute("data-mobile-action");
      if (action === "search") {
        const searchBtn = document.getElementById("btn-search-toggle");
        const searchInput = document.getElementById("search-input");
        if (searchBtn) searchBtn.click();
        if (searchInput) setTimeout(() => searchInput.focus(), 60);
      } else if (action === "favorites") {
        const listBtn = document.querySelector('[data-action="go-my-list"], [data-action="go-favorites"]');
        if (listBtn) listBtn.click();
        else if (typeof selectSection === "function") selectSection("myList");
      } else if (action === "profiles") {
        const profBtn = document.getElementById("btn-profile-switcher");
        if (profBtn) profBtn.click();
      }
    });
    sidebar.appendChild(extra);
  }

  document.addEventListener("click", (e) => {
    if (shell.classList.contains("is-mobile-nav-open") && !sidebar.contains(e.target) && e.target !== toggleBtn) {
      closeDrawer();
    }
  });
})();
