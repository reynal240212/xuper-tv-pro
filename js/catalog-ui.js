"use strict";

  // =========================================================================
  // 5. SECCIONES, FILTROS POR GÉNERO Y BÚSQUEDA ORDENADA
  // =========================================================================
  const SECTION_TITLES = {
    featured: "Destacados",
    tv: "TV en Vivo",
    movies: "Películas",
    series: "Series",
    kids: "Infantil",
    anime: "Anime",
    sports: "Deportes",
    explore: "Explorar Todo",
    history: "Historial",
    favorites: "Mis Favoritos"
  };

  function classifyChannelSection(ch) {
    if (ch.section) return ch.section;
    const g = `${ch.group || ""} ${ch.name || ""}`.toLowerCase();
    if (/kids|infantil|cartoon|nick|disney|boing|boomerang|junior|baby|chavo|clan|tiguerito/.test(g)) return "kids";
    if (/anime|animation|naruto|one piece|dragon|friki|adn|botflix/.test(g)) return "anime";
    if (/movie|cine|pelicula|film|hbo|cinemax|tcm|warner|western|terror|accion|thriller|squirrel|cindie|bom/.test(g))
      return "movies";
    if (/serie|novela|drama|comedy|sitcom|star|canela/.test(g)) return "series";
    if (/sport|deporte|espn|fox sports|tyc|bein|futbol|bull/.test(g)) return "sports";
    return "tv";
  }

  function isKidsSafeItem(item) {
    return typeof isSafeForKids === "function" ? isSafeForKids(item) : true;
  }

  function getBaseListForSection(sectionId) {
    const kidsProfileOnly = Boolean(window.xuperIsKidsProfileActive && window.xuperIsKidsProfileActive());
    const guardProfile = (list) => kidsProfileOnly ? list.filter(isKidsSafeItem) : list;

    switch (sectionId) {
      case "featured": {
        // Inicio muestra únicamente Películas, Series y Anime (los canales en vivo viven en TV en Vivo y Deportes)
        const vodItems = guardProfile(state.allChannels.filter((c) => c.isVod));
        const vodFeatured = vodItems.filter((c) => c.featured);
        const vodRest = vodItems.filter((c) => !c.featured);
        return [...vodFeatured, ...vodRest];
      }
      case "tv":
        // Todos los canales de TV en Vivo (incluyendo infantiles, cine 24/7, deportes y abiertos)
        return guardProfile(state.allChannels.filter((c) => !c.isVod));
      case "favorites":
        return guardProfile(state.allChannels.filter((c) => state.favorites.includes(c.id)));
      case "history":
        return guardProfile(state.historyIds
          .map((id) => state.allChannels.find((c) => c.id === id))
          .filter(Boolean));
      case "explore":
        return guardProfile([...state.allChannels]);
      default: {
        // Las secciones de catálogo son exclusivamente VOD. Los canales 24/7
        // pertenecen a TV en Vivo y no deben contaminar Películas, Series,
        // Infantil ni Anime.
        const secItems = guardProfile(state.allChannels.filter((c) => {
          if (["movies", "series", "kids", "anime"].includes(sectionId) && !c.isVod) return false;
          if (sectionId === "kids" && !isKidsSafeItem(c)) return false;
          if (classifyChannelSection(c) === sectionId) return true;
          if (sectionId === "kids" && c.isVod && !c.isAnimeFlv) {
            const gs = Array.isArray(c.genres) ? c.genres : [];
            const rowTxt = String(c.row || "").toLowerCase();
            return gs.includes("Infantil") || gs.includes("Familiar") || gs.includes("Animación") || /kids|infantil|cartoon|familia/i.test(rowTxt);
          }
          return false;
        }));
        const portalFirst = secItems.filter((c) => c.isPortalVod);
        const channelsRest = secItems.filter((c) => !c.isPortalVod);
        return [...portalFirst, ...channelsRest];
      }
    }
  }



  function buildDynamicGenreFilterBar(baseItems) {
    if (!dom.filterBar) return;
    dom.filterBar.innerHTML = "";

    const genreCounts = new Map();
    const yearCounts = new Map();
    let liveCount = 0;
    let vodCount = 0;
    let classicCount = 0;

    baseItems.forEach((item) => {
      if (item.isVod) vodCount++;
      else liveCount++;

      const itemGenres = Array.isArray(item.genres) && item.genres.length > 0
        ? item.genres
        : [item.group || "General"];

      itemGenres.forEach((g) => {
        const clean = String(g || "").trim();
        if (!clean) return;
        genreCounts.set(clean, (genreCounts.get(clean) || 0) + 1);
      });

      const yr = parseInt(item.year, 10);
      if (yr >= 2018 && yr <= 2030) {
        yearCounts.set(String(yr), (yearCounts.get(String(yr)) || 0) + 1);
      } else if (yr > 0 && yr < 2018) {
        classicCount++;
      }
    });

    const skipSet = new Set(["General", "Sin Categoría"]);
    if (liveCount > 0 && vodCount > 0) skipSet.add("TV en Vivo");

    const sortedGenres = Array.from(genreCounts.entries())
      .filter(([name]) => !skipSet.has(name))
      .sort((a, b) => a[0].localeCompare(b[0], "es"));

    const genreOptions = [{ id: "ALL", label: "Todos", count: baseItems.length }];
    sortedGenres.forEach(([name, count]) => genreOptions.push({ id: name, label: name, count }));

    const yearOptions = [{ id: "ALL", label: "Todos", count: baseItems.length }];
    Array.from(yearCounts.entries())
      .sort((a, b) => Number(b[0]) - Number(a[0]))
      .forEach(([yr, count]) => yearOptions.push({ id: yr, label: yr, count }));
    if (classicCount > 0) yearOptions.push({ id: "CLASSIC", label: "Clásicos", count: classicCount });

    const typeOptions = [{ id: "ALL", label: "Todos", count: baseItems.length }];
    if (liveCount > 0 && vodCount > 0) {
      typeOptions.push({ id: "__LIVE__", label: "TV en Vivo", count: liveCount });
      typeOptions.push({ id: "__VOD__", label: "Películas y VOD", count: vodCount });
    }

    const sortOptions = [
      { id: "default", label: "Relevancia" },
      { id: "score", label: "Calificación" },
      { id: "az", label: "A - Z" },
      { id: "live", label: "En Directo" }
    ];

    const createDropdown = (key, title, currentLabel, options, activeVal, colsClass, onPick) => {
      const wrap = document.createElement("div");
      wrap.className = `cat-dropdown ${state.openFilterDropdown === key ? "is-open" : ""}`;

      const trigger = document.createElement("button");
      trigger.type = "button";
      trigger.className = `cat-dd-trigger focusable ${activeVal !== "ALL" && activeVal !== "default" ? "has-active" : ""}`;
      trigger.dataset.zone = "filters";
      trigger.innerHTML = `<span>${escapeHtml(currentLabel || title)}</span><svg class="cat-chevron" viewBox="0 0 24 24"><path d="M7 10l5 5 5-5z"/></svg>`;
      trigger.addEventListener("click", (e) => {
        e.stopPropagation();
        const willOpen = state.openFilterDropdown !== key;
        closeAllFilterDropdowns();
        if (willOpen) {
          state.openFilterDropdown = key;
          wrap.classList.add("is-open");
        }
      });

      const menu = document.createElement("div");
      menu.className = `cat-dd-menu ${colsClass || ""}`;
      options.forEach((opt) => {
        const itemBtn = document.createElement("button");
        itemBtn.type = "button";
        itemBtn.className = `cat-dd-item ${activeVal === opt.id ? "is-selected" : ""}`;
        itemBtn.innerHTML = `<span>${escapeHtml(opt.label)}</span>${opt.count !== undefined ? `<small>${opt.count}</small>` : ""}`;
        itemBtn.addEventListener("click", (e) => {
          e.stopPropagation();
          closeAllFilterDropdowns();
          onPick(opt.id);
        });
        menu.appendChild(itemBtn);
      });

      wrap.appendChild(trigger);
      wrap.appendChild(menu);
      return wrap;
    };

    const genreLabel = state.activeGenre !== "ALL" && state.activeGenre !== "__LIVE__" && state.activeGenre !== "__VOD__"
      ? `Género: ${state.activeGenre}`
      : "Género";
    dom.filterBar.appendChild(
      createDropdown("genre", "Género", genreLabel, genreOptions, state.activeGenre, "cols-4", (id) => {
        state.activeGenre = id;
        filterAndRenderBento();
      })
    );

    if (yearOptions.length > 1) {
      const yrLabel = state.activeYear !== "ALL" ? `Año: ${state.activeYear === "CLASSIC" ? "Clásicos" : state.activeYear}` : "Año";
      dom.filterBar.appendChild(
        createDropdown("year", "Año", yrLabel, yearOptions, state.activeYear, "cols-3", (id) => {
          state.activeYear = id;
          filterAndRenderBento();
        })
      );
    }

    if (typeOptions.length > 1) {
      const tVal = state.activeGenre === "__LIVE__" || state.activeGenre === "__VOD__" ? state.activeGenre : "ALL";
      const tLabel = tVal === "__LIVE__" ? "Tipo: TV en Vivo" : tVal === "__VOD__" ? "Tipo: Películas/VOD" : "Tipo";
      dom.filterBar.appendChild(
        createDropdown("type", "Tipo", tLabel, typeOptions, tVal, "cols-1", (id) => {
          state.activeGenre = id;
          filterAndRenderBento();
        })
      );
    }

    const activeSortObj = sortOptions.find((s) => s.id === state.sortBy) || sortOptions[0];
    dom.filterBar.appendChild(
      createDropdown("sort", "Orden", `Orden: ${activeSortObj.label}`, sortOptions, state.sortBy, "cols-1", (id) => {
        state.sortBy = id;
        document.querySelectorAll(".sort-pill").forEach((b) => b.classList.toggle("active-sort", b.dataset.sort === id));
        filterAndRenderBento();
      })
    );

    // Botón rápido para alternar entre Carruseles (Netflix) y Cuadrícula completa
    const viewBtn = document.createElement("button");
    viewBtn.type = "button";
    viewBtn.className = `cat-dd-trigger cat-view-toggle ${state.viewMode === "grid" ? "has-active" : ""}`;
    viewBtn.textContent = state.viewMode === "grid" ? "Vista: Cuadrícula" : "Vista: Carruseles";
    viewBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      state.viewMode = state.viewMode === "grid" ? "bento" : "grid";
      filterAndRenderBento();
    });
    dom.filterBar.appendChild(viewBtn);

    // Botón rápido para limpiar filtros si hay alguno activo
    if (state.activeGenre !== "ALL" || state.activeYear !== "ALL" || state.sortBy !== "default") {
      const clearBtn = document.createElement("button");
      clearBtn.type = "button";
      clearBtn.className = "cat-dd-trigger cat-clear-btn";
      clearBtn.textContent = "✕ Limpiar filtros";
      clearBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        state.activeGenre = "ALL";
        state.activeYear = "ALL";
        state.sortBy = "default";
        filterAndRenderBento();
      });
      dom.filterBar.appendChild(clearBtn);
    }

    if (!window.__xuperDropdownCloseBound) {
      window.__xuperDropdownCloseBound = true;
      document.addEventListener("click", () => closeAllFilterDropdowns());
    }
  }

  function filterAndRenderBento() {
    if (state.currentSection === "tv" && !state.searchQuery) {
      initAndShowLiveTvPanel();
      return;
    }
    stopLivePreviewPlayer();
    if (dom.liveTvPanel) dom.liveTvPanel.classList.add("hidden");
    const pagEl = document.querySelector(".pagination-controls");
    if (pagEl) pagEl.classList.remove("hidden");
    if (dom.filterBar) dom.filterBar.classList.remove("hidden");

    // 1. Si hay texto en el buscador: respetar la sección activa (Películas, Series, Infantil, Anime, Deportes)
    //    y buscar en todo el catálogo cuando estás en Inicio o Explorar.
    const scopedSections = ["movies", "series", "kids", "anime", "sports", "favorites", "history"];
    const searchInActiveSection = Boolean(state.searchQuery && scopedSections.includes(state.currentSection));
    let baseList = state.searchQuery
      ? (searchInActiveSection ? getBaseListForSection(state.currentSection) : [...state.allChannels])
      : getBaseListForSection(state.currentSection);

    if (state.searchQuery) {
      const normalizeQ = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
      const q = state.searchQuery;
      const qNorm = normalizeQ(q);
      const qCompact = qNorm.replace(/\s+/g, "");
      const matchesQuery = (c) => {
        const fields = [c.name, c.alias, c.group, c.actors, c.director, ...(Array.isArray(c.genres) ? c.genres : [])].filter(Boolean);
        for (const f of fields) {
          const low = String(f).toLowerCase();
          if (low.includes(q)) return true;
          const norm = normalizeQ(f);
          if (qNorm && norm.includes(qNorm)) return true;
          if (qCompact.length >= 3 && norm.replace(/\s+/g, "").includes(qCompact)) return true;
        }
        return Boolean(c.number && String(c.number) === q);
      };
      baseList = baseList.filter(matchesQuery);
      const secLabel = searchInActiveSection ? ` en ${SECTION_TITLES[state.currentSection] || state.currentSection}` : "";
      dom.currentSectionTitle.textContent = `Resultados para "${dom.searchInput.value.trim()}"${secLabel} (${baseList.length})`;
    } else {
      dom.currentSectionTitle.textContent = SECTION_TITLES[state.currentSection] || "Catálogo";
    }

    state.sectionChannels = baseList;
    buildDynamicGenreFilterBar(baseList);

    // 2. Aplicar filtro de Género / Sub-categoría / Año
    let list = [...baseList];
    if (state.activeGenre === "__LIVE__") {
      list = list.filter((c) => !c.isVod);
    } else if (state.activeGenre === "__VOD__") {
      list = list.filter((c) => c.isVod);
    } else if (state.activeGenre !== "ALL") {
      list = list.filter((c) => {
        if (Array.isArray(c.genres) && c.genres.includes(state.activeGenre)) return true;
        return c.group === state.activeGenre;
      });
    }

    if (state.activeYear === "CLASSIC") {
      list = list.filter((c) => {
        const y = parseInt(c.year, 10);
        return y > 0 && y < 2018;
      });
    } else if (state.activeYear !== "ALL") {
      list = list.filter((c) => String(c.year || "") === String(state.activeYear));
    }

    // 3. Aplicar Ordenamiento seleccionado
    if (state.sortBy === "score") {
      list.sort((a, b) => (parseFloat(b.score) || 0) - (parseFloat(a.score) || 0));
    } else if (state.sortBy === "az") {
      list.sort((a, b) => String(a.name || "").localeCompare(String(b.name || ""), "es"));
    } else if (state.sortBy === "live") {
      list.sort((a, b) => Number(Boolean(a.isVod)) - Number(Boolean(b.isVod)));
    } else {
      // El portal remoto no garantiza el orden de respuesta. Mantener un
      // orden determinista evita que todas las tarjetas cambien al recargar.
      list.sort((a, b) => {
        const featuredDiff = Number(Boolean(b.featured)) - Number(Boolean(a.featured));
        if (featuredDiff !== 0) return featuredDiff;
        const scoreDiff = (parseFloat(b.score) || 0) - (parseFloat(a.score) || 0);
        if (scoreDiff !== 0) return scoreDiff;
        const typeDiff = Number(Boolean(b.isVod)) - Number(Boolean(a.isVod));
        if (typeDiff !== 0) return typeDiff;
        return String(a.name || "").localeCompare(String(b.name || ""), "es");
      });
    }

    state.filteredChannels = list;
    state.currentPage = 0;
    state.totalPages = Math.max(1, Math.ceil(state.filteredChannels.length / PAGE_SIZE));

    renderCurrentBentoPage();
  }

  function isUniformGridActive() {
    // Usar cuadrícula uniforme de 4 columnas si el usuario la activó, o automáticamente cuando busca/filtra/ordena
    return (
      state.viewMode === "grid" ||
      Boolean(state.searchQuery) ||
      state.activeGenre !== "ALL" ||
      state.activeYear !== "ALL" ||
      state.sortBy !== "default"
    );
  }

  function createBentoCardElement(channel, localIndex, globalIndex) {
    const uniform = isUniformGridActive();
    let sizeClass = "card-poster";
    if (!uniform) {
      if (localIndex < 2) {
        sizeClass = "card-hero";
      } else if (localIndex < 6) {
        sizeClass = "card-medium";
      }
    }

    // Igual que en Xuper .exe: las tarjetas Hero y Medianas usan el arte panorámico (landscape/backdrop),
    // mientras que las tarjetas de catálogo (card-poster) de películas/series usan su Póster Vertical oficial (2:3)
    const isVerticalPoster = Boolean(sizeClass === "card-poster" && channel.isPortalVod && channel.poster);
    if (isVerticalPoster) {
      sizeClass += " is-vertical-poster";
    }

    const isFav = state.favorites.includes(channel.id);
    const backdropUrl = isVerticalPoster
      ? channel.poster
      : (channel.backdrop || channel.poster || CINEMA_BACKDROPS[globalIndex % CINEMA_BACKDROPS.length]);
    const initials = channel.name.replace(/[^a-zA-Z0-9]/g, "").substring(0, 3).toUpperCase() || "TV";
    const bigTitle = channel.displayBig || channel.name.split("(")[0].trim();

    const card = document.createElement("article");
    card.className = `xuper-card ${sizeClass} focusable`;
    card.setAttribute("role", "listitem");
    card.setAttribute("tabindex", "-1");
    card.dataset.zone = "grid";
    card.dataset.index = String(localIndex);
    card.dataset.globalIndex = String(globalIndex);
    card.dataset.channelId = channel.id;

    // Si tiene póster o landscape de película de Xuper, no mostrar marca de agua gigante encima del arte
    let centerLogoHtml = "";
    if (channel.logo) {
      centerLogoHtml = `<div class="card-logo-center"><img src="${escapeHtml(channel.logo)}" alt="" loading="lazy" onerror="this.remove()" /></div>`;
    } else if (!channel.isPortalVod) {
      centerLogoHtml = `<div class="card-logo-center"><span class="card-initials-watermark">${escapeHtml(initials)}</span></div>`;
    }

    const scoreNum = parseFloat(channel.score);
    const scoreBadgeHtml = !isNaN(scoreNum) && scoreNum > 0
      ? `<span class="chip-score">${escapeHtml(scoreNum.toFixed(1))}</span>`
      : "";

    const typeBadgeHtml = channel.isVod
      ? `<span class="chip-vod">${escapeHtml(channel.kind ? channel.kind.toUpperCase() : "VOD HD")}</span>`
      : `<span class="chip-type">● EN VIVO</span>`;

    const sourceInfo = typeof getPlaybackSourceBadgeInfo === "function"
      ? getPlaybackSourceBadgeInfo(channel)
      : null;
    const sourceBadgeHtml = (channel.isVod && sourceInfo && sourceInfo.label)
      ? `<span class="chip-source ${sourceInfo.cls}" title="${escapeHtml(sourceInfo.source)}">${escapeHtml(sourceInfo.label)}</span>`
      : "";

    const subtitleText = Array.isArray(channel.genres) && channel.genres.length > 0
      ? channel.genres.slice(0, 2).join(" • ")
      : channel.group || "General";

    card.innerHTML = `
      <div class="card-backdrop">
        <span class="card-fallback-title">${escapeHtml(channel.name)}</span>
        <img class="card-backdrop-img" src="${escapeHtml(backdropUrl)}" alt="" loading="lazy" onerror="this.remove();" />
      </div>
      ${centerLogoHtml}
      <div class="card-overlay">
        <div class="card-top-badges">
          <span class="chip-num">#${escapeHtml(String(globalIndex + 1).padStart(2, "0"))}</span>
          <div class="card-right-badges">
            ${scoreBadgeHtml}
            ${typeBadgeHtml}
            ${sourceBadgeHtml}
            ${isFav ? '<span class="chip-fav"></span>' : ""}
          </div>
        </div>

        <div class="card-bottom-info">
          ${!uniform && localIndex < 2 ? `<div class="card-big-display-title">${escapeHtml(bigTitle)}</div>` : ""}
          <h3 class="card-title">${escapeHtml(channel.name)}</h3>
          <div class="card-subtitle">
            <span>${escapeHtml(subtitleText)}</span>
            <span>${channel.isPortalVod ? "Ficha ▶" : "OK ▶"}</span>
          </div>
        </div>
      </div>
    `;
    return card;
  }

  let heroAutoTimer = null;
  let heroCarouselItems = [];
  let heroCarouselIdx = 0;
  let heroHoverPaused = false;
  let heroEventsBound = false;

  function stopHeroAutoRotate() {
    if (heroAutoTimer) {
      clearInterval(heroAutoTimer);
      heroAutoTimer = null;
    }
  }

  function renderCatalogSkeletonState() {
    const heroEl = document.getElementById("home-hero");
    if (heroEl) heroEl.classList.add("hidden");
    dom.channelGrid.classList.add("hidden");
    if (dom.loadMoreBar) dom.loadMoreBar.classList.add("hidden");
    dom.emptyState.classList.add("hidden");
    if (dom.netflixRows) {
      const skCards = Array.from({ length: 7 }).map(() => '<div class="sk-card" aria-hidden="true"></div>').join("");
      dom.netflixRows.innerHTML = `
        <div class="sk-hero" aria-hidden="true">
          <div class="sk-hero-line sk-w-sm"></div>
          <div class="sk-hero-line sk-w-lg"></div>
          <div class="sk-hero-line sk-w-md"></div>
          <div class="sk-hero-btns"><span class="sk-btn"></span><span class="sk-btn"></span></div>
        </div>
        <div class="sk-row" aria-hidden="true">
          <div class="sk-row-title"></div>
          <div class="sk-row-track">${skCards}</div>
        </div>
        <div class="sk-row" aria-hidden="true">
          <div class="sk-row-title"></div>
          <div class="sk-row-track">${skCards}</div>
        </div>
      `;
      dom.netflixRows.classList.remove("hidden");
    }
    dom.pageInfoText.textContent = "Cargando catálogo...";
  }

  function renderCurrentBentoPage() {
    if (state.currentSection === "tv" && !state.searchQuery) {
      dom.channelGrid.classList.add("hidden");
      if (dom.netflixRows) dom.netflixRows.classList.add("hidden");
      if (dom.loadMoreBar) dom.loadMoreBar.classList.add("hidden");
      const pagElTv = document.querySelector(".pagination-controls");
      if (pagElTv) pagElTv.classList.add("hidden");
      const heroElTv = document.getElementById("home-hero");
      if (heroElTv) heroElTv.classList.add("hidden");
      return;
    }

    dom.channelGrid.innerHTML = "";
    if (dom.contentScroll) dom.contentScroll.scrollTop = 0;

    const uniform = isUniformGridActive();
    dom.channelGrid.classList.toggle("is-uniform-grid", uniform);

    const total = state.filteredChannels.length;

    if (total === 0) {
      stopHeroAutoRotate();
      const isInitialVodLoading =
        !state.initialHydrationDone &&
        !state.searchQuery &&
        ["featured", "movies", "series", "kids", "anime"].includes(state.currentSection);
      if (isInitialVodLoading) {
        renderCatalogSkeletonState();
        return;
      }
      dom.channelGrid.classList.add("hidden");
      if (dom.netflixRows) dom.netflixRows.classList.add("hidden");
      if (dom.loadMoreBar) dom.loadMoreBar.classList.add("hidden");
      dom.emptyState.classList.remove("hidden");
      dom.pageInfoText.textContent = "0 resultados";
      const heroElEmpty = document.getElementById("home-hero");
      if (heroElEmpty) heroElEmpty.classList.add("hidden");
      return;
    }

    dom.channelGrid.classList.remove("hidden");
    dom.emptyState.classList.add("hidden");

    const startIdx = state.currentPage * PAGE_SIZE;
    const endIdx = Math.min(startIdx + PAGE_SIZE, total);
    state.renderedEndIdx = endIdx;
    const pageItems = state.filteredChannels.slice(startIdx, endIdx);

    updatePaginationStatusText(startIdx, endIdx, total);

    const heroEl = document.getElementById("home-hero");
    if (heroEl) {
      const showHero =
        state.currentPage === 0 &&
        !state.searchQuery &&
        state.currentSection !== "tv" &&
        total > 0;
      if (showHero) {
        const heroCandidates = state.filteredChannels.filter((c) => c.isVod && (c.poster || c.backdrop));
        // El orden del portal remoto puede cambiar entre recargas. Elegir por
        // prioridad/puntuación evita que el hero salte aleatoriamente.
        heroCandidates.sort((a, b) => {
          const featuredDiff = Number(Boolean(b.featured)) - Number(Boolean(a.featured));
          if (featuredDiff !== 0) return featuredDiff;
          const scoreDiff = (parseFloat(b.score) || 0) - (parseFloat(a.score) || 0);
          if (scoreDiff !== 0) return scoreDiff;
          return String(a.name || "").localeCompare(String(b.name || ""));
        });
        heroCarouselItems = (heroCandidates.length > 0 ? heroCandidates : [state.filteredChannels[0]]).slice(0, 5);
        heroCarouselIdx = 0;

        if (heroCarouselItems.length > 0 && heroCarouselItems[0]) {
          const kindEl = document.getElementById("hero-badge-kind");
          const scoreEl = document.getElementById("hero-badge-score");
          const titleEl = document.getElementById("hero-title");
          const synEl = document.getElementById("hero-synopsis");
          const btnWatch = document.getElementById("btn-hero-watch");
          const btnInfo = document.getElementById("btn-hero-info");
          const dotsEl = document.getElementById("home-hero-dots");
          const controlsEl = document.getElementById("hero-carousel-controls");
          const btnPrev = document.getElementById("btn-hero-prev");
          const btnNext = document.getElementById("btn-hero-next");

          const applyHeroSlide = (nextIdx) => {
            if (!heroCarouselItems.length) return;
            heroCarouselIdx = ((nextIdx % heroCarouselItems.length) + heroCarouselItems.length) % heroCarouselItems.length;
            const item = heroCarouselItems[heroCarouselIdx];
            if (!item) return;
            const bgUrl = item.backdrop || item.poster || CINEMA_BACKDROPS[0];
            heroEl.classList.add("is-hero-switching");
            heroEl.style.backgroundImage = `url("${String(bgUrl).replace(/"/g, '\\"')}")`;
            if (kindEl) kindEl.textContent = item.isVod ? (item.kind || "ESTRENO").toUpperCase() : "EN VIVO";
            if (scoreEl) scoreEl.textContent = `${item.score ? `★ ${item.score}` : "DESTACADO"}${item.year ? ` • ${item.year}` : ""}`;
            if (titleEl) titleEl.textContent = item.name || "";
            if (synEl) synEl.textContent = item.synopsis || item.group || "Disponible en reproducción HD.";
            const globalIdx = Math.max(0, state.filteredChannels.indexOf(item));
            if (btnWatch) {
              btnWatch.onclick = (e) => {
                if (e) e.stopPropagation();
                state.detailItem = item;
                state.detailGlobalIndex = globalIdx;
                if (item.isPortalVod) playPortalVodItem(item);
                else openPlayer(globalIdx);
              };
            }
            if (btnInfo) {
              btnInfo.onclick = (e) => {
                if (e) e.stopPropagation();
                state.detailItem = item;
                state.detailGlobalIndex = globalIdx;
                if (item.isPortalVod || item.isVod) openDetailModal(item, globalIdx);
                else openPlayer(globalIdx);
              };
            }
            if (dotsEl) {
              dotsEl.querySelectorAll("button").forEach((dot, dIdx) => {
                const active = dIdx === heroCarouselIdx;
                dot.classList.toggle("is-active", active);
                dot.setAttribute("aria-selected", String(active));
              });
            }
            setTimeout(() => heroEl.classList.remove("is-hero-switching"), 240);
          };

          const startHeroAutoRotate = () => {
            stopHeroAutoRotate();
            if (heroCarouselItems.length <= 1) return;
            heroAutoTimer = setInterval(() => {
              const modalOpen =
                (dom.playerOverlay && !dom.playerOverlay.classList.contains("hidden")) ||
                (dom.detailModal && !dom.detailModal.classList.contains("hidden"));
              if (!heroHoverPaused && !modalOpen && !document.hidden) {
                applyHeroSlide(heroCarouselIdx + 1);
              }
            }, 7500);
          };

          if (controlsEl) {
            controlsEl.classList.toggle("hidden", heroCarouselItems.length <= 1);
          }
          if (dotsEl) {
            dotsEl.innerHTML = heroCarouselItems
              .map((candidate, idx) => `<button type="button" role="tab" class="hero-dot ${idx === 0 ? "is-active" : ""}" aria-selected="${idx === 0 ? "true" : "false"}" aria-label="Destacado ${idx + 1}: ${escapeHtml(candidate.name || "Título")}"></button>`)
              .join("");
            dotsEl.querySelectorAll("button").forEach((dot, idx) => {
              dot.addEventListener("click", (e) => {
                e.stopPropagation();
                applyHeroSlide(idx);
                startHeroAutoRotate();
              });
            });
          }
          if (btnPrev) {
            btnPrev.onclick = (e) => {
              e.stopPropagation();
              applyHeroSlide(heroCarouselIdx - 1);
              startHeroAutoRotate();
            };
          }
          if (btnNext) {
            btnNext.onclick = (e) => {
              e.stopPropagation();
              applyHeroSlide(heroCarouselIdx + 1);
              startHeroAutoRotate();
            };
          }
          if (!heroEventsBound) {
            heroEventsBound = true;
            heroEl.addEventListener("mouseenter", () => { heroHoverPaused = true; });
            heroEl.addEventListener("mouseleave", () => { heroHoverPaused = false; });
            heroEl.addEventListener("keydown", (ev) => {
              if (ev.key === "ArrowLeft") {
                ev.preventDefault();
                applyHeroSlide(heroCarouselIdx - 1);
                startHeroAutoRotate();
              } else if (ev.key === "ArrowRight") {
                ev.preventDefault();
                applyHeroSlide(heroCarouselIdx + 1);
                startHeroAutoRotate();
              }
            });
          }

          applyHeroSlide(0);
          startHeroAutoRotate();
          heroEl.classList.remove("hidden");
        } else {
          stopHeroAutoRotate();
          heroEl.classList.add("hidden");
        }
      } else {
        stopHeroAutoRotate();
        heroEl.classList.add("hidden");
      }
    }

    const useGroupedSearch =
      Boolean(dom.netflixRows) &&
      Boolean(state.searchQuery) &&
      state.viewMode !== "grid" &&
      total > 0;

    const pagControls = document.querySelector(".pagination-controls");
    if (useGroupedSearch) {
      dom.channelGrid.classList.add("hidden");
      if (dom.loadMoreBar) dom.loadMoreBar.classList.add("hidden");
      if (pagControls) pagControls.classList.add("hidden");
      renderGroupedSearchRows();
      return;
    }

    const useNetflixRows =
      Boolean(dom.netflixRows) &&
      state.viewMode !== "grid" &&
      state.currentPage === 0 &&
      !state.searchQuery &&
      state.activeGenre === "ALL" &&
      state.activeYear === "ALL" &&
      state.sortBy === "default" &&
      state.currentSection !== "tv" &&
      state.currentSection !== "history" &&
      total >= 8;

    if (useNetflixRows) {
      dom.channelGrid.classList.add("hidden");
      if (dom.loadMoreBar) dom.loadMoreBar.classList.add("hidden");
      if (pagControls) pagControls.classList.add("hidden");
      renderNetflixCarousels();
      return;
    }

    if (pagControls) pagControls.classList.remove("hidden");

    if (dom.netflixRows) {
      dom.netflixRows.classList.add("hidden");
      dom.netflixRows.innerHTML = "";
    }
    dom.channelGrid.classList.remove("hidden");

    pageItems.forEach((channel, localIndex) => {
      const globalIndex = startIdx + localIndex;

      if (!uniform && localIndex === 6) {
        const divider = document.createElement("div");
        divider.className = "bento-section-header";
        divider.textContent = "Catálogo de Películas, Series y Canales Destacados";
        dom.channelGrid.appendChild(divider);
      }

      const card = createBentoCardElement(channel, localIndex, globalIndex);
      dom.channelGrid.appendChild(card);
    });
  }

  function findSportsChannelForMatch(match) {
    const livePool = state.allChannels.filter((c) => !c.isVod);
    const bText = (Array.isArray(match.broadcasts) ? match.broadcasts.join(" ") : "").toLowerCase();
    const lText = String(match.league || "").toLowerCase();
    const patterns = [];
    if (/espn/.test(bText)) patterns.push(/espn/i);
    if (/fox|fs1/.test(bText)) patterns.push(/fox sports|fs1/i);
    if (/tudn|univision|telemundo|universo/.test(bText)) patterns.push(/tudn|univision|telemundo/i);
    if (/tyc/.test(bText)) patterns.push(/tyc/i);
    if (/dsports|directv/.test(bText)) patterns.push(/dsports|directv/i);
    if (/tnt|nba|abc/.test(bText) || /nba/.test(lText)) patterns.push(/espn|nba/i);
    if (/liga mx/.test(lText)) patterns.push(/tudn|espn|fox sports/i);
    if (/argentina|libertadores/.test(lText)) patterns.push(/tyc|espn|dsports/i);
    patterns.push(/espn en vivo|espn|fox sports|dsports|tudn|tyc/i);

    for (const re of patterns) {
      const hit = livePool.find((c) => re.test(`${c.name || ""} ${c.group || ""}`));
      if (hit) return hit;
    }
    return livePool[0] || null;
  }

  function renderSportsAgendaSection(container) {
    if (!container || !Array.isArray(state.sportsMatches) || state.sportsMatches.length === 0) return;
    if (state.currentSection !== "sports" && state.currentSection !== "featured") return;

    const matchesToShow = state.currentSection === "sports"
      ? state.sportsMatches.slice(0, 18)
      : state.sportsMatches.filter((m) => m.state === "in" || m.state === "pre").slice(0, 12);
    if (matchesToShow.length === 0) return;

    const sec = document.createElement("section");
    sec.className = "netflix-row sports-agenda-row";
    sec.innerHTML = `
      <div class="netflix-row-head">
        <h3 class="netflix-row-title">Programación deportiva de hoy</h3>
        <div class="netflix-row-arrows">
          <button type="button" class="netflix-scroll-btn" data-dir="-1" aria-label="Anterior">◀</button>
          <button type="button" class="netflix-scroll-btn" data-dir="1" aria-label="Siguiente">▶</button>
        </div>
      </div>
    `;

    const track = document.createElement("div");
    track.className = "netflix-row-track sports-agenda-track";

    matchesToShow.forEach((m) => {
      const card = document.createElement("button");
      card.type = "button";
      card.className = `sports-match-card focusable ${m.state === "in" ? "is-live" : ""}`;
      const matchDate = m.date
        ? new Intl.DateTimeFormat("es-CO", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }).format(new Date(m.date))
        : "Horario por confirmar";
      const statusLabel = m.state === "in"
        ? `● EN VIVO ${m.detail ? "• " + m.detail : ""}`
        : (m.state === "post" ? `Final • ${m.score || ""}` : (m.detail || "Próximo"));
      const broadcastLabel = (Array.isArray(m.broadcasts) && m.broadcasts[0]) ? m.broadcasts[0] : "ESPN / Deportes";
      card.innerHTML = `
        <div class="sports-match-top">
          <span class="sports-league-tag">${escapeHtml(m.league)}</span>
          <span class="sports-status-tag ${m.state === "in" ? "is-live" : ""}">${escapeHtml(statusLabel)}</span>
        </div>
        <div class="sports-match-date">${escapeHtml(matchDate)}</div>
        <div class="sports-teams-row">
          <div class="sports-team-logos">
            ${m.awayLogo ? `<img src="${escapeHtml(m.awayLogo)}" alt="" loading="lazy" onerror="this.remove()" />` : ""}
            ${m.homeLogo ? `<img src="${escapeHtml(m.homeLogo)}" alt="" loading="lazy" onerror="this.remove()" />` : ""}
          </div>
          <strong class="sports-match-title">${escapeHtml(m.title)}</strong>
          ${m.score ? `<span class="sports-match-score">${escapeHtml(m.score)}</span>` : ""}
        </div>
        <div class="sports-match-foot">
          <span>📺 ${escapeHtml(broadcastLabel)}</span>
          <div class="sports-foot-actions">
            ${m.eventId && m.sportPath ? '<span class="sports-stats-pill" role="button" tabindex="0">📊 Stats</span>' : ""}
            <span class="sports-watch-cta">Ver canal ▶</span>
          </div>
        </div>
      `;
      const statsPill = card.querySelector(".sports-stats-pill");
      if (statsPill) {
        statsPill.addEventListener("click", (ev) => {
          ev.stopPropagation();
          openSportsMatchStatsModal(m);
        });
      }
      card.addEventListener("click", (e) => {
        e.stopPropagation();
        const ch = findSportsChannelForMatch(m);
        if (!ch) return;
        let gIdx = state.filteredChannels.indexOf(ch);
        if (gIdx < 0) {
          state.filteredChannels.push(ch);
          gIdx = state.filteredChannels.length - 1;
        }
        openPlayer(gIdx);
      });
      track.appendChild(card);
    });

    sec.appendChild(track);
    sec.querySelectorAll(".netflix-scroll-btn").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        const dir = Number(btn.dataset.dir || 1);
        track.scrollBy({ left: dir * 640, behavior: "smooth" });
      });
    });
    container.appendChild(sec);
  }

  async function openSportsMatchStatsModal(match) {
    let modal = document.getElementById("sports-stats-modal");
    if (!modal) {
      modal = document.createElement("div");
      modal.id = "sports-stats-modal";
      modal.className = "modal-overlay hidden";
      modal.innerHTML = `
        <div class="sports-stats-box">
          <div class="sports-stats-head">
            <span id="sports-stats-league" class="sports-league-tag"></span>
            <button type="button" id="sports-stats-close" class="detail-nf-close" aria-label="Cerrar">✕</button>
          </div>
          <div id="sports-stats-body" class="sports-stats-body"></div>
        </div>
      `;
      document.body.appendChild(modal);
      modal.addEventListener("click", (e) => {
        if (e.target === modal) modal.classList.add("hidden");
      });
      modal.querySelector("#sports-stats-close").addEventListener("click", () => {
        modal.classList.add("hidden");
      });
    }

    const leagueEl = modal.querySelector("#sports-stats-league");
    const bodyEl = modal.querySelector("#sports-stats-body");
    leagueEl.textContent = `${match.league} • ${match.state === "in" ? "EN VIVO" : (match.detail || "Estadísticas")}`;
    bodyEl.innerHTML = `<div style="padding:28px;text-align:center;color:#93c5fd;font-weight:700;">Cargando estadísticas del partido...</div>`;
    modal.classList.remove("hidden");

    try {
      const res = await callLocalXuperService("sportsMatchStats", {
        sportPath: match.sportPath,
        eventId: match.eventId
      });
      const stats = (res && Array.isArray(res.stats)) ? res.stats : [];
      const awayName = (res && res.awayTeam) || match.title;
      const homeName = (res && res.homeTeam) || "";
      const awayLogo = (res && res.awayLogo) || match.awayLogo || "";
      const homeLogo = (res && res.homeLogo) || match.homeLogo || "";

      const rowsHtml = stats.length > 0
        ? stats.map((st) => {
            const aNum = parseFloat(String(st.away).replace("%", "")) || 0;
            const hNum = parseFloat(String(st.home).replace("%", "")) || 0;
            const sum = aNum + hNum;
            const aPct = sum > 0 ? Math.round((aNum / sum) * 100) : 50;
            return `
              <div class="sports-stat-row">
                <div class="sports-stat-vals">
                  <span>${escapeHtml(st.away)}</span>
                  <small>${escapeHtml(st.label)}</small>
                  <span>${escapeHtml(st.home)}</span>
                </div>
                <div class="sports-stat-bar">
                  <div class="sports-stat-bar-away" style="width:${aPct}%"></div>
                </div>
              </div>
            `;
          }).join("")
        : `<p style="text-align:center;color:#9ca3af;padding:18px 0;">Estadísticas detalladas disponibles cuando inicia el partido.</p>`;

      bodyEl.innerHTML = `
        <div class="sports-stats-scoreboard">
          <div class="sports-sb-team">
            ${awayLogo ? `<img src="${escapeHtml(awayLogo)}" alt="" />` : ""}
            <strong>${escapeHtml(awayName)}</strong>
          </div>
          <div class="sports-sb-score">${escapeHtml(match.score || "VS")}</div>
          <div class="sports-sb-team">
            ${homeLogo ? `<img src="${escapeHtml(homeLogo)}" alt="" />` : ""}
            <strong>${escapeHtml(homeName)}</strong>
          </div>
        </div>
        <div class="sports-stats-list">${rowsHtml}</div>
        <div style="margin-top:16px;display:flex;justify-content:center;">
          <button type="button" id="sports-stats-watch" class="detail-nf-play">▶ Ver partido en vivo</button>
        </div>
      `;
      const watchBtn = bodyEl.querySelector("#sports-stats-watch");
      if (watchBtn) {
        watchBtn.addEventListener("click", () => {
          modal.classList.add("hidden");
          const ch = findSportsChannelForMatch(match);
          if (!ch) return;
          let gIdx = state.filteredChannels.indexOf(ch);
          if (gIdx < 0) {
            state.filteredChannels.push(ch);
            gIdx = state.filteredChannels.length - 1;
          }
          openPlayer(gIdx);
        });
      }
    } catch (err) {
      bodyEl.innerHTML = `<p style="text-align:center;color:#fca5a5;padding:20px;">No se pudieron obtener estadísticas para este evento.</p>`;
    }
  }

  let activeStandingsLeague = "mex.1";
  let activeSportsSubTab = "live"; // "live" | "vod"
  let sportsLiveRefreshTimer = null;

  function ensureSportsLiveAutoRefresh() {
    if (sportsLiveRefreshTimer) {
      clearInterval(sportsLiveRefreshTimer);
      sportsLiveRefreshTimer = null;
    }
    if (state.currentSection !== "sports" || activeSportsSubTab !== "live") return;
    sportsLiveRefreshTimer = setInterval(async () => {
      if (state.currentSection !== "sports" || activeSportsSubTab !== "live") return;
      if (!dom.playerOverlay.classList.contains("hidden")) return;
      const statsModal = document.getElementById("sports-stats-modal");
      if (statsModal && !statsModal.classList.contains("hidden")) return;
      try {
        const res = await callLocalXuperService("sportsAgenda", {});
        if (res && Array.isArray(res.matches)) {
          state.sportsMatches = res.matches;
          renderNetflixCarousels();
        }
      } catch (e) {}
    }, 45000);
  }

  function renderSportsSubNav(container) {
    if (!container || state.currentSection !== "sports") return;
    const bar = document.createElement("div");
    bar.className = "sports-subnav";
    const liveCount = Array.isArray(state.sportsMatches) ? state.sportsMatches.filter((m) => m.state === "in").length : 0;
    bar.innerHTML = `
      <div class="sports-subnav-tabs">
        <button type="button" class="sports-subtab ${activeSportsSubTab === "live" ? "is-active" : ""}" data-subtab="live">
          ● Centro Deportivo En Vivo ${liveCount > 0 ? `<span class="sports-live-count">${liveCount} EN VIVO</span>` : ""}
        </button>
        <button type="button" class="sports-subtab ${activeSportsSubTab === "vod" ? "is-active" : ""}" data-subtab="vod">
          Películas, Documentales y Canales 24/7
        </button>
      </div>
      ${activeSportsSubTab === "live" ? `
        <div class="sports-live-meta">
          <span class="sports-live-dot"></span>
          <span>Microservicio en vivo • Actualiza cada 45s</span>
          <button type="button" class="sports-refresh-btn" title="Actualizar marcadores ahora">↻</button>
        </div>
      ` : ""}
    `;
    bar.querySelectorAll(".sports-subtab").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        activeSportsSubTab = btn.dataset.subtab || "live";
        renderNetflixCarousels();
      });
    });
    const refBtn = bar.querySelector(".sports-refresh-btn");
    if (refBtn) {
      refBtn.addEventListener("click", async (e) => {
        e.stopPropagation();
        refBtn.textContent = "⏳";
        try {
          const res = await callLocalXuperService("sportsAgenda", {});
          if (res && Array.isArray(res.matches)) {
            state.sportsMatches = res.matches;
          }
        } catch (err) {}
        renderNetflixCarousels();
      });
    }
    container.appendChild(bar);
  }

  async function renderSportsStandingsSection(container) {
    if (!container || state.currentSection !== "sports") return;
    const sec = document.createElement("section");
    sec.className = "netflix-row sports-standings-row";
    const leagues = [
      { id: "mex.1", label: "Liga MX" },
      { id: "esp.1", label: "LaLiga" },
      { id: "eng.1", label: "Premier League" },
      { id: "uefa.champions", label: "Champions" },
      { id: "arg.1", label: "Liga Argentina" },
      { id: "nba", label: "NBA" }
    ];
    sec.innerHTML = `
      <div class="netflix-row-head">
        <h3 class="netflix-row-title">Tablas de Posiciones y Estadísticas</h3>
        <div class="sports-league-tabs">
          ${leagues.map((l) => `<button type="button" class="filter-pill ${activeStandingsLeague === l.id ? "active-filter" : ""}" data-league="${l.id}">${escapeHtml(l.label)}</button>`).join("")}
        </div>
      </div>
      <div class="sports-standings-wrap" id="sports-standings-wrap">
        <div style="padding:18px;color:#93c5fd;font-weight:700;">Cargando tabla de posiciones...</div>
      </div>
    `;
    container.appendChild(sec);

    const loadLeagueTable = async (leagueKey) => {
      activeStandingsLeague = leagueKey;
      sec.querySelectorAll(".sports-league-tabs .filter-pill").forEach((b) => {
        b.classList.toggle("active-filter", b.dataset.league === leagueKey);
      });
      const wrap = sec.querySelector("#sports-standings-wrap");
      if (!wrap) return;
      wrap.innerHTML = `<div style="padding:18px;color:#93c5fd;font-weight:700;">Cargando tabla...</div>`;
      try {
        const res = await callLocalXuperService("sportsStandings", { league: leagueKey });
        const entries = (res && Array.isArray(res.entries)) ? res.entries : [];
        if (entries.length === 0) {
          wrap.innerHTML = `<div style="padding:16px;color:#9ca3af;">Sin datos disponibles para esta competición.</div>`;
          return;
        }
        const isNba = Boolean(res.isNba);
        wrap.innerHTML = `
          <table class="sports-standings-table">
            <thead>
              <tr>
                <th>#</th>
                <th>Equipo</th>
                <th>PJ</th>
                <th>G</th>
                ${isNba ? "" : "<th>E</th>"}
                <th>P</th>
                <th>${isNba ? "DIF" : "DG"}</th>
                <th>${isNba ? "PCT" : "PTS"}</th>
              </tr>
            </thead>
            <tbody>
              ${entries.slice(0, 20).map((e) => `
                <tr>
                  <td>${e.rank}</td>
                  <td class="st-team-cell">
                    ${e.logo ? `<img src="${escapeHtml(e.logo)}" alt="" loading="lazy" onerror="this.remove()" />` : ""}
                    <span>${escapeHtml(e.team)}</span>
                  </td>
                  <td>${escapeHtml(e.gp)}</td>
                  <td>${escapeHtml(e.w)}</td>
                  ${isNba ? "" : `<td>${escapeHtml(e.d)}</td>`}
                  <td>${escapeHtml(e.l)}</td>
                  <td>${escapeHtml(e.gd)}</td>
                  <td class="st-pts-cell">${escapeHtml(e.pts)}</td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        `;
      } catch (err) {
        wrap.innerHTML = `<div style="padding:16px;color:#fca5a5;">No se pudo cargar la tabla.</div>`;
      }
    };

    sec.querySelectorAll(".sports-league-tabs .filter-pill").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        loadLeagueTable(btn.dataset.league);
      });
    });

    loadLeagueTable(activeStandingsLeague);
  }

  function dailyFeaturedRotation(items, limit = 10) {
    if (!Array.isArray(items) || items.length <= limit) return items || [];

    // Same order for the whole day, different order/selection on the next day.
    // This avoids a different catalog on every reload while keeping the section fresh.
    const now = new Date();
    const dayKey = `${now.getFullYear()}-${now.getMonth() + 1}-${now.getDate()}`;
    const hash = (value) => {
      let result = 2166136261;
      for (let i = 0; i < value.length; i += 1) {
        result ^= value.charCodeAt(i);
        result = Math.imul(result, 16777619);
      }
      return result >>> 0;
    };

    const ranked = [...items].sort((a, b) => {
      const aKey = hash(`${dayKey}:${a.id || a.name || ""}`);
      const bKey = hash(`${dayKey}:${b.id || b.name || ""}`);
      return aKey - bKey;
    });
    return ranked.slice(0, limit);
  }

  function renderNetflixCarousels() {
    if (!dom.netflixRows) return;
    dom.netflixRows.innerHTML = "";
    dom.netflixRows.classList.remove("hidden");

    if (state.currentSection === "sports") {
      renderSportsSubNav(dom.netflixRows);
      ensureSportsLiveAutoRefresh();
      if (activeSportsSubTab === "live") {
        renderSportsAgendaSection(dom.netflixRows);
        renderSportsStandingsSection(dom.netflixRows);
        const sportsLiveCh = state.allChannels.filter((c) => !c.isVod && /sport|deporte|espn|fox sports|tudn|tyc|bein|futbol|nba|ufc|f1|dazn|claro sports|win sports/i.test(`${c.name || ""} ${c.group || ""}`));
        if (sportsLiveCh.length > 0) {
          // Mostrar debajo los canales deportivos 24/7 disponibles
          const chSec = document.createElement("section");
          chSec.className = "netflix-row";
          chSec.innerHTML = `<div class="netflix-row-head"><h3 class="netflix-row-title">Canales Deportivos Directos (24/7)</h3></div>`;
          const track = document.createElement("div");
          track.className = "netflix-row-track";
          sportsLiveCh.slice(0, 18).forEach((ch, idx) => {
            let gIdx = state.filteredChannels.indexOf(ch);
            if (gIdx < 0) {
              state.filteredChannels.push(ch);
              gIdx = state.filteredChannels.length - 1;
            }
            const card = createBentoCardElement(ch, idx + 6, gIdx);
            card.className = "xuper-card card-poster is-vertical-poster netflix-card focusable";
            track.appendChild(card);
          });
          chSec.appendChild(track);
          dom.netflixRows.appendChild(chSec);
        }
        return;
      }
    } else if (sportsLiveRefreshTimer) {
      clearInterval(sportsLiveRefreshTimer);
      sportsLiveRefreshTimer = null;
    }

    const all = state.filteredChannels;
    const rows = [];
    const usedIds = new Set();
    const isAnimeItem = (c) =>
      c.section === "anime" ||
      c.isAnimeFlv ||
      /anime|naruto|dragon ball|one piece|bleach|evangelion|shingeki|attack on titan|demon slayer|jujutsu|cowboy bebop|black clover/i.test(c.name || "") ||
      (Array.isArray(c.genres) && c.genres.includes("Animación") && c.isSeries);

    const pushRow = (title, items) => {
      if (!items || items.length === 0) return;
      const fresh = items.filter((it) => !usedIds.has(it.id));
      // Nunca rellenar una fila temática con títulos ya usados en otra fila:
      // eso mezclaba Anime dentro de Documentales cuando había pocos resultados.
      const picked = fresh.slice(0, 18);
      if (picked.length > 0) {
        picked.forEach((it) => usedIds.add(it.id));
        rows.push({ title, items: picked });
      }
    };

    if (state.currentSection === "featured") {
      const byAllId = new Map(state.allChannels.map((c) => [c.id, c]));
      const seenRecent = new Set();
      const recentItems = [];

      // 1. Primero los títulos con progreso guardado (más recientes primero)
      if (state.playbackProgress && typeof state.playbackProgress === "object") {
        Object.entries(state.playbackProgress)
          .filter(([k, v]) => byAllId.has(k) && v && v.timeSec > 5)
          .sort((a, b) => (b[1].updatedAt || 0) - (a[1].updatedAt || 0))
          .forEach(([k]) => {
            if (!seenRecent.has(k)) {
              seenRecent.add(k);
              recentItems.push(byAllId.get(k));
            }
          });
      }

      // 2. Luego el resto del historial visto
      if (Array.isArray(state.historyIds)) {
        state.historyIds.forEach((id) => {
          if (!seenRecent.has(id) && byAllId.has(id)) {
            seenRecent.add(id);
            recentItems.push(byAllId.get(id));
          }
        });
      }

      if (recentItems.length > 0) {
        const pickedRecent = recentItems.slice(0, 18);
        pickedRecent.forEach((it) => usedIds.add(it.id));
        rows.push({ title: "Continuar viendo", items: pickedRecent, isContinueWatching: true });
      }

      // Recommendations learn from favorites and watched titles without
      // making a network request or changing from one reload to the next.
      const preferenceIds = new Set([
        ...(Array.isArray(state.favorites) ? state.favorites : []),
        ...(Array.isArray(state.historyIds) ? state.historyIds.slice(0, 20) : []),
      ]);
      const preferredGenres = new Map();
      preferenceIds.forEach((id) => {
        const item = byAllId.get(id);
        (Array.isArray(item?.genres) ? item.genres : []).forEach((genre) => {
          preferredGenres.set(genre, (preferredGenres.get(genre) || 0) + 1);
        });
      });
      const recommendations = state.allChannels
        .filter((c) => c.isVod && (c.poster || c.backdrop) && !preferenceIds.has(c.id))
        .map((c) => {
          const genreScore = (Array.isArray(c.genres) ? c.genres : [])
            .reduce((score, genre) => score + (preferredGenres.get(genre) || 0), 0);
          return { item: c, score: genreScore * 100 + (parseFloat(c.score) || 0) };
        })
        .sort((a, b) => b.score - a.score || String(a.item.name || "").localeCompare(String(b.item.name || "")))
        .map(({ item }) => item);
      if (recommendations.length >= 6) {
        pushRow("Recomendaciones para ti", recommendations.slice(0, 18));
      }
    }

    if (state.currentSection === "featured") {
      const top10Candidates = state.allChannels
        .filter((c) => c.isVod && c.isPortalVod && (c.poster || c.backdrop))
        .sort((a, b) => (parseFloat(b.score) || 0) - (parseFloat(a.score) || 0))
        .slice(0, 30);
      const top10Items = dailyFeaturedRotation(top10Candidates, 10);
      if (top10Items.length >= 6) {
        rows.push({ title: "Destacados del día · Top 10", items: top10Items, isTop10: true });
      }
    }

    pushRow("Tendencias y Destacados", all.slice(0, 14));

    if (state.currentSection === "featured") {
      pushRow("Estrenos Recientes (2024–2026)", all.filter((c) => {
        const y = parseInt(c.year, 10);
        return (y >= 2024 && y <= 2027) || (c.isPortalVod && !c.isAnimeFlv && c.featured);
      }));
      pushRow("Series para Maratonear", all.filter((c) => c.isSeries && !isAnimeItem(c)));
      pushRow("Anime Destacado", all.filter(isAnimeItem));
      pushRow("K-Dramas y Doramas", state.allChannels.filter((c) => {
        const txt = `${c.row || ""} ${c.name || ""} ${(c.genres || []).join(" ")} ${c.synopsis || ""} ${c.actors || ""}`.toLowerCase();
        return (/drama coreano|dorama|k-drama|novela|telenovela|corea|seúl|seoul|turc|turqu|asian/i.test(txt) || (/romance/i.test(txt) && c.isSeries)) && c.isVod && !isAnimeItem(c);
      }));
      pushRow("Documentales y Naturaleza", state.allChannels.filter((c) => {
        // Clasificar por metadatos de género/grupo, nunca por el título:
        // nombres como "El puente..." o "Don't Look Up" no son documentales.
        const meta = `${c.row || ""} ${(c.genres || []).join(" ")} ${c.group || ""}`.toLowerCase();
        const documentaryMeta = /documental|documentary|biograf|biography|naturaleza|nature|educativ|historia real|historia natural/i.test(meta);
        const fictionMeta = /acción|accion|aventura|animación|animacion|anime|ciencia ficción|ciencia ficcion|comedia|terror|thriller|romance|drama/i.test(meta);
        return c.isVod && !isAnimeItem(c) && documentaryMeta && !fictionMeta;
      }));
      pushRow("Música, Conciertos y Stand-Up", state.allChannels.filter((c) => {
        const txt = `${c.row || ""} ${c.name || ""} ${(c.genres || []).join(" ")}`.toLowerCase();
        return /música|musica|music|musical|concierto|concert|stand-up|standup|live at/i.test(txt) && c.isVod;
      }));
      pushRow("Acción y Aventura", all.filter((c) => Array.isArray(c.genres) && (c.genres.includes("Acción") || c.genres.includes("Aventura"))));
      pushRow("Cine Familiar e Infantil", all.filter((c) => isKidsSafeItem(c) && Array.isArray(c.genres) && (c.genres.includes("Familiar") || c.genres.includes("Animación") || c.genres.includes("Infantil"))));
      pushRow("Drama y Suspenso", all.filter((c) => Array.isArray(c.genres) && (c.genres.includes("Drama") || c.genres.includes("Thriller") || c.genres.includes("Suspenso"))));
      const sportsLive = state.allChannels.filter((c) => !c.isVod && /sport|deporte|espn|fox sports|tudn|tyc|bein|futbol|nba|ufc|f1|dazn|claro sports|win sports/i.test(`${c.name || ""} ${c.group || ""}`));
      if (sportsLive.length > 0) pushRow("Deportes en Vivo", sportsLive);
    } else {
      if (state.currentSection === "series") {
        pushRow("K-Dramas y Doramas", all.filter((c) => {
          const txt = `${c.row || ""} ${c.name || ""} ${(c.genres || []).join(" ")} ${c.synopsis || ""} ${c.actors || ""}`.toLowerCase();
          return /drama coreano|dorama|k-drama|novela|telenovela|corea|seúl|seoul|turc|turqu|asian|romance/i.test(txt) && !isAnimeItem(c);
        }));
      }
      const genreBuckets = new Map();
      all.forEach((item) => {
        const gs = Array.isArray(item.genres) ? item.genres : [item.group || "General"];
        gs.forEach((g) => {
          if (!g || g === "General" || g === "Anime" || g === "Sub Español") return;
          if (!genreBuckets.has(g)) genreBuckets.set(g, []);
          genreBuckets.get(g).push(item);
        });
      });

      const topGenres = Array.from(genreBuckets.entries())
        .filter(([, arr]) => arr.length >= 4)
        .sort((a, b) => b[1].length - a[1].length)
        .slice(0, 5);

      topGenres.forEach(([gName, items]) => pushRow(gName, items));
    }

    if (rows.length < 3) {
      const liveOnes = all.filter((c) => !c.isVod);
      if (liveOnes.length > 0) pushRow("Canales en Vivo", liveOnes);
    }

    rows.forEach((row) => {
      if (state.currentSection === "featured" && row.title === "Deportes en Vivo") {
        renderSportsAgendaSection(dom.netflixRows);
      }
      const sec = document.createElement("section");
      sec.className = "netflix-row";

      const head = document.createElement("div");
      head.className = "netflix-row-head";
      head.innerHTML = `
        <h3 class="netflix-row-title">${escapeHtml(row.title)}</h3>
        <div class="netflix-row-arrows">
          <button type="button" class="netflix-scroll-btn" data-dir="-1" aria-label="Anterior">◀</button>
          <button type="button" class="netflix-scroll-btn" data-dir="1" aria-label="Siguiente">▶</button>
        </div>
      `;

      const track = document.createElement("div");
      track.className = `netflix-row-track ${row.isTop10 ? "is-top10-track" : ""}`;

      row.items.forEach((ch, idx) => {
        let globalIdx = all.indexOf(ch);
        if (globalIdx < 0) {
          all.push(ch);
          globalIdx = all.length - 1;
        }
        const card = createBentoCardElement(ch, idx + 6, globalIdx);
        card.className = `xuper-card card-poster is-vertical-poster netflix-card focusable ${row.isTop10 ? "is-top10-card" : ""}`;

        if (row.isTop10) {
          const rankEl = document.createElement("span");
          rankEl.className = `top10-rank ${idx === 9 ? "is-rank-10" : ""}`;
          rankEl.textContent = String(idx + 1);
          card.prepend(rankEl);
        }

        if (ch.isVod && typeof getPlaybackSourceBadgeInfo === "function") {
          const sInfo = getPlaybackSourceBadgeInfo(ch);
          if (sInfo && sInfo.label) {
            const sPill = document.createElement("span");
            sPill.className = `card-source-pill ${sInfo.cls}`;
            sPill.textContent = sInfo.label;
            sPill.title = sInfo.source || sInfo.label;
            card.appendChild(sPill);
          }
        }

        const isFavNow = state.favorites.includes(ch.id);
        const hoverActions = document.createElement("div");
        hoverActions.className = "nf-hover-actions";
        hoverActions.innerHTML = `
          <button type="button" class="nf-mini-btn is-play" title="Reproducir">▶</button>
          <button type="button" class="nf-mini-btn is-fav ${isFavNow ? "active" : ""}" title="Favoritos">${isFavNow ? "✓" : "+"}</button>
          <button type="button" class="nf-mini-btn is-info" title="Más información">ℹ</button>
        `;
        hoverActions.querySelector(".is-play").addEventListener("click", (ev) => {
          ev.stopPropagation();
          if (ch.isPortalVod) playPortalVodItem(ch);
          else openPlayer(globalIdx);
        });
        hoverActions.querySelector(".is-fav").addEventListener("click", (ev) => {
          ev.stopPropagation();
          toggleFavorite(ch.id);
          const nowFav = state.favorites.includes(ch.id);
          ev.currentTarget.textContent = nowFav ? "✓" : "+";
          ev.currentTarget.classList.toggle("active", nowFav);
        });
        hoverActions.querySelector(".is-info").addEventListener("click", (ev) => {
          ev.stopPropagation();
          handleCardActivation(globalIdx);
        });
        card.appendChild(hoverActions);

        const prog = state.playbackProgress && (state.playbackProgress[ch.id] || (ch.portalId && state.playbackProgress[ch.portalId]));
        if (prog && prog.timeSec > 5) {
          const pct = prog.durationSec > 0 ? Math.min(98, Math.max(6, Math.round((prog.timeSec / prog.durationSec) * 100))) : 25;
          const bar = document.createElement("div");
          bar.className = "nf-progress-track";
          bar.innerHTML = `<div class="nf-progress-fill" style="width:${pct}%"></div>`;
          card.appendChild(bar);
          if (prog.episodeLabel) {
            const epChip = document.createElement("span");
            epChip.className = "continue-ep-chip";
            epChip.textContent = prog.episodeLabel;
            card.appendChild(epChip);
          }
        }
        if (row.isContinueWatching) {
          const removeBtn = document.createElement("button");
          removeBtn.type = "button";
          removeBtn.className = "continue-remove-btn";
          removeBtn.title = "Quitar de Continuar viendo";
          removeBtn.setAttribute("aria-label", `Quitar ${ch.name || "título"} de Continuar viendo`);
          removeBtn.textContent = "✕";
          removeBtn.addEventListener("click", (ev) => {
            ev.stopPropagation();
            removeFromContinueWatching(ch);
          });
          card.appendChild(removeBtn);
        }
        track.appendChild(card);
      });

      head.querySelectorAll(".netflix-scroll-btn").forEach((btn) => {
        btn.addEventListener("click", (e) => {
          e.stopPropagation();
          const dir = Number(btn.dataset.dir) || 1;
          track.scrollBy({ left: dir * Math.max(320, track.clientWidth * 0.78), behavior: "smooth" });
        });
      });

      sec.appendChild(head);
      sec.appendChild(track);
      dom.netflixRows.appendChild(sec);
    });
  }

  function appendMoreCardsToGrid(batchSize = 16) {
    const total = state.filteredChannels.length;
    if (state.renderedEndIdx >= total) {
      if (!state.searchQuery && typeof window.loadMoreRemoteCatalogForSection === "function") {
        window.loadMoreRemoteCatalogForSection(state.currentSection);
      }
      return;
    }

    const startGlobal = state.renderedEndIdx;
    const nextEndGlobal = Math.min(startGlobal + batchSize, total);
    const currentCardsInDom = getZoneElements("grid").length;

    if (currentCardsInDom >= 140) {
      handlePageFlip(1);
      return;
    }

    const extraItems = state.filteredChannels.slice(startGlobal, nextEndGlobal);
    extraItems.forEach((channel, idx) => {
      const localIndex = currentCardsInDom + idx;
      const globalIndex = startGlobal + idx;
      const card = createBentoCardElement(channel, localIndex, globalIndex);
      dom.channelGrid.appendChild(card);
    });

    state.renderedEndIdx = nextEndGlobal;
    const pageStartIdx = state.currentPage * PAGE_SIZE;
    updatePaginationStatusText(pageStartIdx, state.renderedEndIdx, total);
  }

  function updatePaginationStatusText(startIdx, endIdx, total) {
    dom.pageInfoText.textContent = `Página ${state.currentPage + 1} de ${state.totalPages} (${startIdx + 1}-${endIdx} de ${total})`;
    if (dom.loadMoreBar) {
      dom.loadMoreBar.classList.toggle("hidden", endIdx >= total);
    }
  }

  function setupPaginationAndInfiniteScroll() {
    if (dom.btnPrevPage) {
      dom.btnPrevPage.addEventListener("click", (e) => {
        e.stopPropagation();
        handlePageFlip(-1);
      });
    }
    if (dom.btnNextPage) {
      dom.btnNextPage.addEventListener("click", (e) => {
        e.stopPropagation();
        handlePageFlip(1);
      });
    }
    if (dom.btnNextPageBottom) {
      dom.btnNextPageBottom.addEventListener("click", (e) => {
        e.stopPropagation();
        handlePageFlip(1);
      });
    }
    if (dom.btnLoadMore) {
      dom.btnLoadMore.addEventListener("click", (e) => {
        e.stopPropagation();
        appendMoreCardsToGrid(20);
      });
    }

    if (dom.contentScroll) {
      dom.contentScroll.addEventListener("scroll", () => {
        if (state.currentSection === "tv" && !state.searchQuery) return;
        const el = dom.contentScroll;
        if (el.scrollTop + el.clientHeight >= el.scrollHeight - 120) {
          appendMoreCardsToGrid(16);
        }
      });
    }
  }

  function renderGroupedSearchRows() {
    if (!dom.netflixRows) return;
    dom.netflixRows.innerHTML = "";
    dom.netflixRows.classList.remove("hidden");

    const all = state.filteredChannels;
    const q = String(state.searchQuery || "").toLowerCase().trim();
    const isAnimeEntry = (c) => Boolean(c && c.isVod && (c.section === "anime" || c.isAnimeFlv || (Array.isArray(c.genres) && c.genres.includes("Anime"))));

    const sortGroup = (items) => items.slice().sort((a, b) => {
      const aName = String(a.name || "").toLowerCase();
      const bName = String(b.name || "").toLowerCase();
      const aStarts = aName.startsWith(q) ? 1 : 0;
      const bStarts = bName.startsWith(q) ? 1 : 0;
      if (bStarts !== aStarts) return bStarts - aStarts;
      const aHas = aName.includes(q) ? 1 : 0;
      const bHas = bName.includes(q) ? 1 : 0;
      if (bHas !== aHas) return bHas - aHas;
      const yDiff = (parseInt(b.year, 10) || 0) - (parseInt(a.year, 10) || 0);
      if (yDiff !== 0) return yDiff;
      return aName.localeCompare(bName, "es");
    });

    const movies = sortGroup(all.filter((c) => c.isVod && !c.isSeries && !isAnimeEntry(c)));
    const series = sortGroup(all.filter((c) => c.isVod && c.isSeries && !isAnimeEntry(c)));
    const anime = sortGroup(all.filter((c) => isAnimeEntry(c)));
    const live = sortGroup(all.filter((c) => !c.isVod));

    const groups = [
      { title: `Películas (${movies.length})`, items: movies },
      { title: `Series (${series.length})`, items: series },
      { title: `Anime (${anime.length})`, items: anime },
      { title: `TV en Vivo (${live.length})`, items: live }
    ].filter((g) => g.items.length > 0);

    groups.forEach((grp) => {
      const sec = document.createElement("section");
      sec.className = "netflix-row";

      const head = document.createElement("div");
      head.className = "netflix-row-head";
      head.innerHTML = `
        <h3 class="netflix-row-title">${escapeHtml(grp.title)}</h3>
        <div class="netflix-row-arrows">
          <button type="button" class="netflix-scroll-btn" data-dir="-1" aria-label="Anterior">◀</button>
          <button type="button" class="netflix-scroll-btn" data-dir="1" aria-label="Siguiente">▶</button>
        </div>
      `;

      const track = document.createElement("div");
      track.className = "netflix-row-track";

      grp.items.forEach((ch, idx) => {
        const globalIdx = Math.max(0, all.indexOf(ch));
        const card = createBentoCardElement(ch, idx + 6, globalIdx);
        card.className = "xuper-card card-poster is-vertical-poster netflix-card focusable";

        if (ch.isVod && typeof getPlaybackSourceBadgeInfo === "function") {
          const sInfo = getPlaybackSourceBadgeInfo(ch);
          if (sInfo && sInfo.label) {
            const sPill = document.createElement("span");
            sPill.className = `card-source-pill ${sInfo.cls}`;
            sPill.textContent = sInfo.label;
            sPill.title = sInfo.source || sInfo.label;
            card.appendChild(sPill);
          }
        }

        const isFavNow = state.favorites.includes(ch.id);
        const hoverActions = document.createElement("div");
        hoverActions.className = "nf-hover-actions";
        hoverActions.innerHTML = `
          <button type="button" class="nf-mini-btn is-play" title="Reproducir">▶</button>
          <button type="button" class="nf-mini-btn is-fav ${isFavNow ? "active" : ""}" title="Favoritos">${isFavNow ? "✓" : "+"}</button>
          <button type="button" class="nf-mini-btn is-info" title="Más información">ℹ</button>
        `;
        hoverActions.querySelector(".is-play").addEventListener("click", (ev) => {
          ev.stopPropagation();
          if (ch.isPortalVod) playPortalVodItem(ch);
          else openPlayer(globalIdx);
        });
        hoverActions.querySelector(".is-fav").addEventListener("click", (ev) => {
          ev.stopPropagation();
          toggleFavorite(ch.id);
          const nowFav = state.favorites.includes(ch.id);
          ev.currentTarget.textContent = nowFav ? "✓" : "+";
          ev.currentTarget.classList.toggle("active", nowFav);
        });
        hoverActions.querySelector(".is-info").addEventListener("click", (ev) => {
          ev.stopPropagation();
          handleCardActivation(globalIdx);
        });
        card.appendChild(hoverActions);
        track.appendChild(card);
      });

      head.querySelectorAll(".netflix-scroll-btn").forEach((btn) => {
        btn.addEventListener("click", (e) => {
          e.stopPropagation();
          const dir = Number(btn.dataset.dir) || 1;
          track.scrollBy({ left: dir * Math.max(320, track.clientWidth * 0.78), behavior: "smooth" });
        });
      });

      sec.appendChild(head);
      sec.appendChild(track);
      dom.netflixRows.appendChild(sec);
    });
  }

  function removeFromContinueWatching(item) {
    if (!item || !item.id) return;
    if (state.playbackProgress && typeof state.playbackProgress === "object") {
      const entry = state.playbackProgress[item.id];
      delete state.playbackProgress[item.id];
      if (item.portalId) delete state.playbackProgress[item.portalId];
      if (entry && entry.episodeId) delete state.playbackProgress[entry.episodeId];
      try {
        localStorage.setItem("xuper_vidaa_progress_v1", JSON.stringify(state.playbackProgress));
      } catch (e) {}
    }
    if (Array.isArray(state.historyIds)) {
      state.historyIds = state.historyIds.filter((id) => id !== item.id);
      try {
        localStorage.setItem(STORAGE_KEYS.HISTORY, JSON.stringify(state.historyIds));
      } catch (e) {}
    }
    if (state.lastWatchedId === item.id) {
      state.lastWatchedId = state.historyIds[0] || null;
      try {
        if (state.lastWatchedId) localStorage.setItem(STORAGE_KEYS.LAST_WATCHED, state.lastWatchedId);
        else localStorage.removeItem(STORAGE_KEYS.LAST_WATCHED);
      } catch (e) {}
      if (typeof updateLastWatchedBanner === "function") updateLastWatchedBanner();
    }
    if (typeof updateSidebarCounts === "function") updateSidebarCounts();
    if (typeof window.syncProfileToCloud === "function") window.syncProfileToCloud();
    renderCurrentBentoPage();
  }

  function goToGlobalGridIndex(globalIndex) {
    if (state.filteredChannels.length === 0) return;
    const clampedGlobal = Math.max(0, Math.min(globalIndex, state.filteredChannels.length - 1));

    const netflixRowsVisible = dom.netflixRows && !dom.netflixRows.classList.contains("hidden");
    if (netflixRowsVisible) {
      const gridItems = getZoneElements("grid");
      const matchIdx = gridItems.findIndex((el) => parseInt(el.dataset.globalIndex, 10) === clampedGlobal);
      setFocus("grid", matchIdx >= 0 ? matchIdx : 0);
      return;
    }

    const targetPage = Math.floor(clampedGlobal / PAGE_SIZE);
    const localIndex = clampedGlobal % PAGE_SIZE;

    if (targetPage !== state.currentPage) {
      state.currentPage = targetPage;
      renderCurrentBentoPage();
    }
    setFocus("grid", localIndex);
  }

