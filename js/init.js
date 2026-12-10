"use strict";

  // =========================================================================
  // 4. INICIALIZACIÓN
  // =========================================================================
  function mergeHydratedCatalogItems(incomingItems) {
    if (!Array.isArray(incomingItems) || incomingItems.length === 0) return;
    const liveItems = state.allChannels.filter((c) => !c.isVod);
    const existingVod = state.allChannels.filter((c) => c.isVod);
    state.allChannels = groupSeriesAndDeduplicateVod([...incomingItems, ...liveItems, ...existingVod]);
    updateBadges();
    const playerOpen = dom.playerOverlay && !dom.playerOverlay.classList.contains("hidden");
    if (!playerOpen && state.currentSection !== "tv") {
      selectSection(state.currentSection, false);
    }
  }

  async function hydrateWorkingCatalogFromService() {
    const roots = [
      { root: "movies", section: "movies", pages: [1, 2, 3, 4] },
      { root: "series", section: "series", pages: [1, 2, 3, 4] },
      { root: "kids", section: "kids", pages: [1, 2, 3, 4, 5] },
      { root: "anime", section: "anime", pages: [1, 2] }
    ];
    const extraSearches = [
      { value: "coreano", section: "series" },
      { value: "dorama", section: "series" },
      { value: "cenicienta", section: "kids" },
      { value: "infantil", section: "kids" }
    ];

    const imgApiBase = (window.location.protocol === "file:" || (window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform()))
      ? "https://xuper-tv-pro.onrender.com"
      : "";

    if (dom.catalogStatusText) {
      const liveCount = state.allChannels.filter((c) => !c.isVod).length;
      const vodCount = state.allChannels.filter((c) => c.isVod).length;
      dom.catalogStatusText.textContent = `${liveCount} Canales TV • ${vodCount} Películas & Series · Actualizando...`;
    }

    const processVodBatches = (batches) => {
      const newItems = [];
      const byPortalId = new Map();
      state.allChannels.forEach((c) => { if (c.portalId) byPortalId.set(c.portalId, c); });
      batches.forEach(({ section, items }) => {
        (items || []).forEach((raw, idx) => {
          if (!raw || !raw.id) return;
          const existing = byPortalId.get(raw.id);
          if (existing) {
            const freshPoster = fixImageCdnUrl(raw.poster || raw.landscape || "");
            const freshBackdrop = fixImageCdnUrl(raw.landscape || raw.backdrop || raw.poster || "");
            if (freshPoster && !existing.poster) existing.poster = freshPoster;
            if (freshBackdrop) existing.backdrop = freshBackdrop;
            existing.hasRealArtwork = hasRealArtwork(existing);
            return;
          }
          const mapped = mapDynamicVodItem(raw, idx, section);
          byPortalId.set(raw.id, mapped);
          newItems.push(mapped);
        });
      });
      if (newItems.length > 0) mergeHydratedCatalogItems(newItems);
    };

    const vodTask = Promise.all([
      ...roots.flatMap((r) =>
        r.pages.map((pageNum) =>
          callLocalXuperService("home", { root: r.root, pageNum }, { timeoutMs: 12000 })
            .then((res) => ({ section: r.section, items: (res && Array.isArray(res.items)) ? res.items : [] }))
            .catch(() => ({ section: r.section, items: [] }))
        )
      ),
      ...extraSearches.map((s) =>
        callLocalXuperService("search", { value: s.value, pageNum: 1 }, { timeoutMs: 12000 })
          .then((res) => ({ section: s.section, items: (res && Array.isArray(res.items)) ? res.items : [] }))
          .catch(() => ({ section: s.section, items: [] }))
      )
    ]).then(processVodBatches).catch(() => {});

    const animeTask = callLocalXuperService("animeCatalog", { pages: 15 }, { timeoutMs: 18000 })
      .then((res) => {
        const items = (res && Array.isArray(res.items)) ? res.items : [];
        const animeItems = [];
        items.forEach((raw, idx) => {
          if (!raw || !raw.slug) return;
          if (state.allChannels.some((c) => c.id === raw.id)) return;
          const poster = raw.poster ? `${imgApiBase}/api/img?url=${encodeURIComponent(raw.poster)}` : "";
          const backdrop = raw.backdrop
            ? `${imgApiBase}/api/img?url=${encodeURIComponent(raw.backdrop)}`
            : (poster || CINEMA_BACKDROPS[idx % CINEMA_BACKDROPS.length]);
          animeItems.push({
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
            poster,
            backdrop
          });
        });
        if (animeItems.length > 0) mergeHydratedCatalogItems(animeItems);
      })
      .catch(() => {});

    const sportsTask = callLocalXuperService("sportsAgenda", {}, { timeoutMs: 12000 })
      .then((res) => {
        if (res && Array.isArray(res.matches)) {
          state.sportsMatches = res.matches;
          if (state.currentSection === "sports") {
            selectSection("sports", false);
          }
        }
      })
      .catch(() => {});

    await Promise.allSettled([vodTask, animeTask, sportsTask]);
    updateBadges();
  }

  function runIntroSplash() {
    const splash = document.getElementById("intro-splash");
    const video = document.getElementById("intro-video");
    if (!splash) return;

    try {
      if (sessionStorage.getItem("xuper_intro_done") === "1") {
        if (splash.parentNode) splash.parentNode.removeChild(splash);
        return;
      }
    } catch (e) {}

    let dismissed = false;
    const dismiss = () => {
      if (dismissed) return;
      dismissed = true;
      try {
        sessionStorage.setItem("xuper_intro_done", "1");
      } catch (e) {}
      if (video) {
        try {
          video.pause();
        } catch (e) {}
      }
      splash.classList.add("is-leaving");
      setTimeout(() => {
        if (splash.parentNode) splash.parentNode.removeChild(splash);
      }, 700);
    };

    if (video) {
      video.volume = 0.9;
      video.muted = false;
      const p = video.play();
      if (p && typeof p.catch === "function") {
        p.catch(() => {
          video.muted = true;
          video.play().catch(() => {});
          const unlock = () => {
            if (!dismissed && video) {
              video.muted = false;
              video.volume = 0.9;
            }
          };
          window.addEventListener("pointerdown", unlock, { once: true });
          window.addEventListener("keydown", unlock, { once: true });
        });
      }
      video.addEventListener("ended", dismiss, { once: true });
    }

    setTimeout(dismiss, 6500);
  }

  function initApp() {
    loadStorageData();
    updateClock();
    setInterval(updateClock, 15000);

    selectSection("featured", false);
    setupVideoEvents();
    setupLiveTvPanelEvents();
    setupSearchAndFilterEvents();
    setupPaginationAndInfiniteScroll();
    setupKeyboardNavigation();
    setupMouseFallback();
    hydrateWorkingCatalogFromService();

    if (state.filteredChannels.length > 0) {
      setFocus("grid", 0);
    } else {
      setFocus("sidebar", 0);
    }
  }

  function loadStorageData() {
    try {
      const savedFavs = localStorage.getItem(STORAGE_KEYS.FAVORITES);
      state.favorites = savedFavs ? JSON.parse(savedFavs) : [];

      const savedList = localStorage.getItem(STORAGE_KEYS.MY_LIST);
      state.myList = savedList ? JSON.parse(savedList) : [];

      const savedHistory = localStorage.getItem(STORAGE_KEYS.HISTORY);
      state.historyIds = savedHistory ? JSON.parse(savedHistory) : [];

      const savedProg = localStorage.getItem("xuper_vidaa_progress_v1");
      state.playbackProgress = savedProg ? JSON.parse(savedProg) : {};

      const savedWatchedEps = localStorage.getItem("xuper_vidaa_watched_eps_v1");
      state.watchedEpisodes = savedWatchedEps ? JSON.parse(savedWatchedEps) : {};

      state.lastWatchedId = localStorage.getItem(STORAGE_KEYS.LAST_WATCHED) || null;
      state.corsMode = localStorage.getItem(STORAGE_KEYS.CORS_MODE) || "off";
      state.viewMode = localStorage.getItem(STORAGE_KEYS.VIEW_MODE) || "bento";

      const savedChannels = localStorage.getItem(STORAGE_KEYS.CUSTOM_CHANNELS);
      if (savedChannels) {
        const parsed = JSON.parse(savedChannels);
        state.allChannels = Array.isArray(parsed) && parsed.length > 0 ? groupSeriesAndDeduplicateVod(parsed) : buildInitialRichCatalog();
      } else {
        state.allChannels = buildInitialRichCatalog();
      }
    } catch (err) {
      state.allChannels = buildInitialRichCatalog();
    }

    updateBadges();
    updateCorsModeUI();
    updateViewModeUI();
    updateLastWatchedBanner();
  }

  function updateBadges() {
    if (dom.favCount) dom.favCount.textContent = state.myList.length;
    const liveCount = state.allChannels.filter((c) => !c.isVod).length;
    const vodCount = state.allChannels.filter((c) => c.isVod).length;
    if (dom.catalogStatusText) {
      dom.catalogStatusText.textContent = `${liveCount} Canales TV • ${vodCount} Películas & Series`;
    }
    updateSidebarCounts();
  }

  function updateSidebarCounts() {
    const counts = {
      featured: 0,
      tv: 0,
      movies: 0,
      series: 0,
      kids: 0,
      anime: 0,
      sports: 0,
      explore: state.allChannels.length,
      history: state.historyIds.length,
      myList: state.myList.length
    };

    state.allChannels.forEach((ch) => {
      if (ch.featured) counts.featured++;
      const sec = classifyChannelSection(ch);
      if (counts[sec] !== undefined) counts[sec]++;
    });

    //En TV en Vivo contar todos los canales en directo para acceso rápido
    counts.tv = state.allChannels.filter((c) => !c.isVod).length;

    document.querySelectorAll(".side-count[data-count-for]").forEach((badge) => {
      const key = badge.dataset.countFor;
      if (counts[key] !== undefined) {
        badge.textContent = String(counts[key]);
      }
    });
  }

  function updateViewModeUI() {
    if (dom.viewModeLabel) {
      dom.viewModeLabel.textContent = state.viewMode === "grid" ? "Cuadrícula" : "Bento";
    }
  }

  function toggleViewMode() {
    state.viewMode = state.viewMode === "bento" ? "grid" : "bento";
    try {
      localStorage.setItem(STORAGE_KEYS.VIEW_MODE, state.viewMode);
    } catch (e) {}
    updateViewModeUI();
    renderCurrentBentoPage();
  }

  function updateCorsModeUI() {
    const labels = { off: "Directo", auto: "Auto", always: "ON" };
    if (dom.corsModeLabel) {
      dom.corsModeLabel.textContent = labels[state.corsMode] || "Directo";
    }
  }

  function cycleCorsMode() {
    const order = ["off", "auto", "always"];
    state.corsMode = order[(order.indexOf(state.corsMode) + 1) % order.length];
    try {
      localStorage.setItem(STORAGE_KEYS.CORS_MODE, state.corsMode);
    } catch (e) {}
    updateCorsModeUI();
  }

  function saveFavorites() {
    try {
      localStorage.setItem(STORAGE_KEYS.FAVORITES, JSON.stringify(state.favorites));
    } catch (e) {}
    updateBadges();
  }

  function recordWatchedChannel(channelId) {
    state.lastWatchedId = channelId;
    state.historyIds = [channelId, ...state.historyIds.filter((id) => id !== channelId)].slice(0, 40);
    try {
      localStorage.setItem(STORAGE_KEYS.LAST_WATCHED, channelId);
      localStorage.setItem(STORAGE_KEYS.HISTORY, JSON.stringify(state.historyIds));
    } catch (e) {}
    updateLastWatchedBanner();
    updateSidebarCounts();
    const watchedItem = state.allChannels.find((item) => item.id === channelId);
    if (watchedItem && window.xuperCloud) window.xuperCloud.recordEvent(watchedItem, "started");
  }

  function updateLastWatchedBanner() {
    if (!state.lastWatchedId) {
      dom.lastWatchedBar.classList.add("hidden");
      return;
    }
    const ch = state.allChannels.find((c) => c.id === state.lastWatchedId);
    if (ch) {
      dom.lastWatchedName.textContent = ch.name;
      dom.lastWatchedBar.classList.remove("hidden");
    } else {
      dom.lastWatchedBar.classList.add("hidden");
    }
  }

  function updateClock() {
    const now = new Date();
    let hours = now.getHours();
    const minutes = String(now.getMinutes()).padStart(2, "0");
    const ampm = hours >= 12 ? "PM" : "AM";
    hours = hours % 12 || 12;
    dom.clock.textContent = `${hours}:${minutes} ${ampm}`;
  }

