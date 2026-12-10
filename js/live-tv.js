"use strict";

  // =========================================================================
  // 5B. PANEL DE TV EN VIVO ESTILO XUPER .EXE (REPRODUCTOR IZQUIERDA + PAÍSES Y LISTA DERECHA)
  // =========================================================================
  function stopLivePreviewPlayer() {
    if (state.livePreviewHls) {
      try {
        state.livePreviewHls.destroy();
      } catch (e) {}
      state.livePreviewHls = null;
    }
    if (dom.livePreviewVideo) {
      try {
        dom.livePreviewVideo.pause();
        dom.livePreviewVideo.removeAttribute("src");
      } catch (e) {}
    }
  }

  async function initAndShowLiveTvPanel() {
    if (!dom.liveTvPanel) return;

    dom.liveTvPanel.classList.remove("hidden");
    const heroEl = document.getElementById("home-hero");
    if (heroEl) heroEl.classList.add("hidden");
    const pagEl = document.querySelector(".pagination-controls");
    if (pagEl) pagEl.classList.add("hidden");
    dom.channelGrid.classList.add("hidden");
    if (dom.netflixRows) dom.netflixRows.classList.add("hidden");
    if (dom.filterBar) dom.filterBar.classList.add("hidden");
    if (dom.loadMoreBar) dom.loadMoreBar.classList.add("hidden");
    dom.emptyState.classList.add("hidden");

    const PUBLIC_LIVE_LISTS = [
      { id: "tvplus_sports", name: `Deportes En Vivo HD (${TVPLUS_SPORTS_CHANNELS.length})` },
      { id: "m3u_tdt", name: "TDTChannels España / TV Abierta (202)", m3uUrl: "https://www.tdtchannels.com/lists/tv.m3u8" },
      { id: "m3u_spa", name: "TV en Español (En Vivo)", m3uUrl: "https://iptv-org.github.io/iptv/languages/spa.m3u" },
      { id: "m3u_movies", name: "Cine 24/7 (En Vivo)", m3uUrl: "https://iptv-org.github.io/iptv/categories/movies.m3u" },
      { id: "m3u_kids", name: "Infantil y Caricaturas", m3uUrl: "https://iptv-org.github.io/iptv/categories/kids.m3u" },
      { id: "m3u_anim", name: "Animación y Anime", m3uUrl: "https://iptv-org.github.io/iptv/categories/animation.m3u" }
    ];

    // Si aún no hemos cargado las categorías de países de Xuper, inicializarlas
    if (state.liveCategories.length === 0) {
      const totalExeLive = Array.isArray(window.XUPERTV_LIVE_CHANNELS) ? window.XUPERTV_LIVE_CHANNELS.length : 1035;
      state.liveCategories = [
        ...PUBLIC_LIVE_LISTS,
        { id: 76182, name: `Todos Xuper (${totalExeLive})` },
        { id: 76206, name: "Deportes (Xuper)" },
        { id: 76205, name: "Cine y Series (Xuper)" },
        { id: 87034, name: "Vivo Gratis (Xuper)" },
        { id: 77970, name: "Más Popular (Xuper)" }
      ];
      renderLiveCategoriesBar();

      // Consultar las 38 categorías reales (Colombia, México, Argentina, Perú, España, Chile, etc.) al servicio local
      callLocalXuperService("liveCategories", {})
        .then((res) => {
          if (res && res.returnValue && Array.isArray(res.categories) && res.categories.length > 0) {
            const priorityScore = (name) => {
              const n = String(name || "").toLowerCase();
              if (/deport|sport/.test(n)) return 1;
              if (/m[eé]xico/.test(n)) return 2;
              if (/colombia/.test(n)) return 3;
              if (/argentina/.test(n)) return 4;
              if (/espa[nñ]a/.test(n)) return 5;
              if (/ee\.?uu|usa|estados unidos/.test(n)) return 6;
              if (/cine|series|pel[ií]cula/.test(n)) return 7;
              if (/infantil|kids/.test(n)) return 8;
              if (/todos/.test(n)) return 0;
              return 99;
            };
            const officialCats = res.categories
              .map((c) => ({
                id: c.id,
                name: c.name === "ChannelList" || c.id === 76182 ? `Todos Xuper (${totalExeLive})` : c.name
              }))
              .sort((a, b) => priorityScore(a.name) - priorityScore(b.name));
            state.liveCategories = [
              ...PUBLIC_LIVE_LISTS,
              ...officialCats
            ];
            if (dom.liveCatCount) {
              dom.liveCatCount.textContent = `${totalExeLive} canales en ${state.liveCategories.length} categorías`;
            }
            renderLiveCategoriesBar();
          }
        })
        .catch(() => {
          if (dom.liveCatCount) dom.liveCatCount.textContent = `${totalExeLive} canales activos`;
        });
    }

    const isRemoteHttps = location.protocol === "https:" && !/^(localhost|127\.0\.0\.1)$/i.test(location.hostname);
    await loadLiveCategoryChannels(state.activeLiveCatId || (isRemoteHttps ? "m3u_spa" : 76182));
  }

  function renderLiveCategoriesBar() {
    if (!dom.liveCatsBar) return;
    dom.liveCatsBar.innerHTML = "";

    state.liveCategories.forEach((cat) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `filter-pill ${String(state.activeLiveCatId) === String(cat.id) ? "active-filter" : ""}`;
      btn.textContent = cat.name;
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        loadLiveCategoryChannels(cat.id);
      });
      dom.liveCatsBar.appendChild(btn);
    });
  }

  async function loadLiveCategoryChannels(catId) {
    state.activeLiveCatId = catId;
    renderLiveCategoriesBar();

    const activeCatObj = state.liveCategories.find((c) => String(c.id) === String(catId));
    const catName = activeCatObj ? activeCatObj.name : "Canales en Vivo";
    if (dom.liveListTitle) dom.liveListTitle.textContent = `${catName}`;

    // 1. Si es "Todos Xuper (76182)" y tenemos los 1,035 canales extraídos del .exe en window.XUPERTV_LIVE_CHANNELS, mostrarlos TODOS al instante!
    if ((String(catId) === "76182" || catId === "all_exe") && Array.isArray(window.XUPERTV_LIVE_CHANNELS) && window.XUPERTV_LIVE_CHANNELS.length > 0) {
      state.livePanelChannels = window.XUPERTV_LIVE_CHANNELS.map((ch, idx) => ({
        id: `xuper-live-${ch.channelCode || idx}`,
        number: String(idx + 1).padStart(2, "0"),
        name: ch.name || `Canal ${idx + 1}`,
        group: "TV en Vivo Xuper",
        logo: ch.logo || "",
        channelCode: ch.channelCode || "",
        url: "",
        isPortalLive: true
      }));
      if (dom.liveListTitle) {
        dom.liveListTitle.textContent = `Todos los Canales Xuper (${state.livePanelChannels.length} canales)`;
      }
      applyLiveChannelListFilter();
      if (state.filteredLivePanelChannels.length > 0) {
        playChannelInLivePreview(0);
      }
      return;
    }

    if (catId === "tvplus_sports" || catId === "verified") {
      state.livePanelChannels = TVPLUS_SPORTS_CHANNELS.slice();
      applyLiveChannelListFilter();
      if (state.filteredLivePanelChannels.length > 0) {
        playChannelInLivePreview(0);
      }
      return;
    }

    const liveM3uCache = state.liveM3uCache || (state.liveM3uCache = {});
    if (activeCatObj && activeCatObj.m3uUrl) {
      if (liveM3uCache[catId]) {
        state.livePanelChannels = liveM3uCache[catId];
      } else {
        if (dom.liveChannelsList) {
          dom.liveChannelsList.innerHTML = `<div style="padding:18px;color:#ff8533;font-weight:700;">Cargando canales de "${escapeHtml(catName)}"...</div>`;
        }
        try {
          const res = await callLocalXuperService("fetchM3u", { url: activeCatObj.m3uUrl });
          const rawList = (res && Array.isArray(res.channels)) ? res.channels : [];
          liveM3uCache[catId] = rawList.map((ch, idx) => ({
            id: `m3u-${catId}-${idx}`,
            number: String(idx + 1).padStart(2, "0"),
            name: ch.name || `Canal ${idx + 1}`,
            group: ch.group || catName,
            logo: ch.logo || "",
            channelCode: "",
            url: ch.streamUrl || ch.url || "",
            streamUrl: ch.streamUrl || ch.url || "",
            isPortalLive: true
          }));
          state.livePanelChannels = liveM3uCache[catId];
        } catch (err) {
          if (catId === "m3u_spa") {
            return loadLiveCategoryChannels("m3u_tdt");
          }
          if (dom.liveChannelsList) {
            const detail = err && err.message ? ` (${escapeHtml(err.message)})` : "";
            dom.liveChannelsList.innerHTML = `<div style="padding:18px;color:#fca5a5;">No se pudo cargar la lista "${escapeHtml(catName)}"${detail}.</div>`;
          }
          return;
        }
      }
      if (dom.liveListTitle) {
        dom.liveListTitle.textContent = `${catName} (${state.livePanelChannels.length} canales)`;
      }
      applyLiveChannelListFilter();
      if (state.filteredLivePanelChannels.length > 0) {
        playChannelInLivePreview(0);
      }
      return;
    }

    if (dom.liveChannelsList) {
      dom.liveChannelsList.innerHTML = `<div style="padding:18px;color:#ff8533;font-weight:700;">Cargando canales de "${escapeHtml(catName)}"...</div>`;
    }

    try {
      const allFetched = [];
      let pageNum = 1;
      let hasMore = true;

      // Cargar todas las páginas de esa categoría o país (hasta 15 páginas de 50 = 750 canales por país)
      while (hasMore && pageNum <= 15) {
        const res = await callLocalXuperService("liveChannels", {
          columnId: catId,
          pageNum: pageNum,
          pageSize: 50
        });
        const pageCh = (res && Array.isArray(res.channels) && res.channels) || [];
        allFetched.push(...pageCh);
        hasMore = Boolean(res && res.hasMore && pageCh.length > 0);
        pageNum++;
      }

      if (allFetched.length > 0) {
        state.livePanelChannels = allFetched.map((ch, idx) => ({
          id: `xuper-live-${ch.channelCode || idx}`,
          number: String(idx + 1).padStart(2, "0"),
          name: ch.name || `Canal ${idx + 1}`,
          group: catName,
          logo: ch.logo || "",
          channelCode: ch.channelCode || "",
          url: ch.streamUrl || "",
          isPortalLive: Boolean(ch.channelCode && !ch.streamUrl)
        }));
        if (dom.liveListTitle) {
          dom.liveListTitle.textContent = `${catName} (${state.livePanelChannels.length} canales)`;
        }
      } else {
        state.livePanelChannels = DEFAULT_CHANNELS.filter((c) => !c.isVod);
      }
    } catch (err) {
      state.livePanelChannels = DEFAULT_CHANNELS.filter((c) => !c.isVod);
    }

    applyLiveChannelListFilter();
    if (state.filteredLivePanelChannels.length > 0) {
      playChannelInLivePreview(0);
    }
  }

  function applyLiveChannelListFilter() {
    const q = (state.liveChannelSearchQuery || "").trim().toLowerCase();
    if (!q) {
      state.filteredLivePanelChannels = [...state.livePanelChannels];
    } else {
      state.filteredLivePanelChannels = state.livePanelChannels.filter(
        (c) =>
          (c.name && c.name.toLowerCase().includes(q)) ||
          (c.number && String(c.number).includes(q))
      );
    }
    renderLiveChannelsRightList();
  }

  function renderLiveChannelsRightList(limitCount = 80) {
    if (!dom.liveChannelsList) return;
    dom.liveChannelsList.innerHTML = "";

    const total = state.filteredLivePanelChannels.length;
    if (total === 0) {
      dom.liveChannelsList.innerHTML = `<div style="padding:18px;color:#9ca3af;">No se encontraron canales con ese filtro.</div>`;
      return;
    }

    const visibleCount = Math.min(total, limitCount);
    const frag = document.createDocumentFragment();

    for (let idx = 0; idx < visibleCount; idx++) {
      const ch = state.filteredLivePanelChannels[idx];
      const row = document.createElement("button");
      row.type = "button";
      row.className = `live-row-item focusable ${idx === state.currentLivePanelIdx ? "is-current-live" : ""}`;
      row.dataset.zone = "live";
      row.dataset.index = String(idx);

      const logoHtml = ch.logo
        ? `<img class="live-row-logo" src="${escapeHtml(ch.logo)}" alt="" loading="lazy" onerror="this.style.display='none'" />`
        : `<span class="live-row-logo" style="display:flex;align-items:center;justify-content:center;font-weight:900;font-size:0.72rem;color:#ff8533;">TV</span>`;

      row.innerHTML = `
        <span class="live-row-num">${escapeHtml(String(idx + 1).padStart(2, "0"))}</span>
        ${logoHtml}
        <span class="live-row-title">${escapeHtml(ch.name)}</span>
      `;

      row.addEventListener("click", (e) => {
        e.stopPropagation();
        if (state.currentLivePanelIdx === idx) {
          // Si ya está sintonizado en la vista previa, segundo clic lo abre a pantalla completa
          openCurrentLivePreviewFullscreen();
        } else {
          playChannelInLivePreview(idx);
        }
      });

      frag.appendChild(row);
    }

    if (visibleCount < total) {
      const moreBtn = document.createElement("button");
      moreBtn.type = "button";
      moreBtn.className = "page-nav-btn page-nav-btn-accent";
      moreBtn.style.width = "100%";
      moreBtn.style.marginTop = "8px";
      moreBtn.textContent = `Mostrar más canales (${visibleCount} de ${total})`;
      moreBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        renderLiveChannelsRightList(visibleCount + 80);
      });
      frag.appendChild(moreBtn);
    }

    dom.liveChannelsList.appendChild(frag);
  }

  let livePreviewSeq = 0;
  async function playChannelInLivePreview(idx) {
    if (idx < 0 || idx >= state.filteredLivePanelChannels.length) return;
    const mySeq = ++livePreviewSeq;
    state.currentLivePanelIdx = idx;
    const ch = state.filteredLivePanelChannels[idx];
    if (!ch) return;

    document.querySelectorAll("#live-channels-list .live-row-item").forEach((el, i) => {
      el.classList.toggle("is-current-live", i === idx);
    });

    if (dom.liveNowNum) dom.liveNowNum.textContent = String(idx + 1).padStart(2, "0");
    if (dom.liveNowName) dom.liveNowName.textContent = ch.name;
    if (dom.btnLiveFav) {
      dom.btnLiveFav.textContent = state.favorites.includes(ch.id) ? "En Favoritos" : "Favorito";
    }
    if (dom.livePreviewStatus) {
      dom.livePreviewStatus.textContent = `Conectando con ${ch.name}...`;
      dom.livePreviewStatus.classList.remove("hidden");
    }

    stopLivePreviewPlayer();

    let streamUrl = ch.url || "";
    let isHlsHint = false;
    let triedProxyFallback = false;
    const isDirectPublicHttpsM3u = Boolean(ch.streamUrl && /^https:\/\//i.test(ch.streamUrl) && !ch.channelCode);

    try {
      if (ch.isPortalLive && ch.channelCode) {
        const res = await callLocalXuperService("resolveLive", { channelCode: ch.channelCode });
        if (mySeq !== livePreviewSeq) return;
        if (!res || !res.returnValue || (!res.proxyPath && !res.url)) {
          throw new Error((res && res.errorText) || "Señal no disponible en este momento");
        }
        streamUrl = res.proxyPath || res.url;
        isHlsHint = Boolean(res.isHls);
        ch.resolvedUrl = streamUrl;
      } else if (isDirectPublicHttpsM3u) {
        // Para listas públicas HTTPS (IPTV/TDT), intentar directo desde la IP del usuario primero
        // para evitar bloqueos regionales del datacenter; si falla por CORS/red, se reintenta por proxy.
        streamUrl = ch.streamUrl;
        isHlsHint = !/\.(mp4|webm|mkv)(\?|$)/i.test(streamUrl);
        ch.resolvedUrl = streamUrl;
      } else if (ch.isPortalLive && ch.streamUrl) {
        const res = await callLocalXuperService("resolveLive", { streamUrl: ch.streamUrl, name: ch.name }).catch(() => null);
        if (mySeq !== livePreviewSeq) return;
        streamUrl = (res && res.returnValue && (res.proxyPath || res.url)) || ch.streamUrl;
        isHlsHint = Boolean((res && res.isHls) || !/\.(mp4|webm|mkv)(\?|$)/i.test(streamUrl));
        ch.resolvedUrl = streamUrl;
        triedProxyFallback = true;
      }

      if (mySeq !== livePreviewSeq) return;
      if (!streamUrl) throw new Error("Sin URL de transmisión");

      const hideStatus = () => {
        if (mySeq === livePreviewSeq && dom.livePreviewStatus) {
          dom.livePreviewStatus.classList.add("hidden");
        }
      };

      const tryPlayPreview = () => {
        if (mySeq !== livePreviewSeq) return;
        dom.livePreviewVideo.muted = state.livePreviewMuted;
        const p = dom.livePreviewVideo.play();
        if (p && typeof p.catch === "function") {
          p.catch(() => {
            if (mySeq !== livePreviewSeq) return;
            state.livePreviewMuted = true;
            dom.livePreviewVideo.muted = true;
            if (dom.btnLiveMute) dom.btnLiveMute.textContent = "Silenciado";
            dom.livePreviewVideo.play().catch(() => {});
          });
        }
      };

      const startPreviewStream = (targetUrl, useHls) => {
        if (mySeq !== livePreviewSeq) return;
        stopLivePreviewPlayer();
        dom.livePreviewVideo.onplaying = hideStatus;
        dom.livePreviewVideo.oncanplay = hideStatus;
        dom.livePreviewVideo.onerror = () => {
          if (mySeq !== livePreviewSeq || !dom.livePreviewStatus) return;
          const mErr = dom.livePreviewVideo.error;
          const info = typeof classifyPlaybackError === "function"
            ? classifyPlaybackError((mErr && mErr.message) || "Error de video nativo", {
                source: ch.name,
                mediaErrorCode: mErr ? mErr.code : 0,
                isLive: true
              })
            : { badge: "FUENTE CAÍDA", technicalDetail: `La señal de ${ch.name} no entregó video` };
          dom.livePreviewStatus.textContent = `${info.badge}: ${info.technicalDetail}`;
          dom.livePreviewStatus.classList.remove("hidden");
        };

        const shouldUseHls = Boolean(window.Hls && window.Hls.isSupported() && (useHls || /\.m3u8(\?|$)/i.test(targetUrl) || !/\.(mp4|webm|mkv)(\?|$)/i.test(targetUrl)));
        if (shouldUseHls) {
          const hls = new window.Hls({
            enableWorker: false,
            lowLatencyMode: true,
            startFragPrefetch: true,
            liveSyncDurationCount: 1,
            liveMaxLatencyDurationCount: 4,
            maxBufferLength: 8,
            maxMaxBufferLength: 16
          });
          state.livePreviewHls = hls;
          hls.loadSource(targetUrl);
          hls.attachMedia(dom.livePreviewVideo);
          hls.on(window.Hls.Events.MANIFEST_PARSED, () => {
            if (mySeq !== livePreviewSeq) return;
            tryPlayPreview();
          });
          let recoveryAttempts = 0;
          hls.on(window.Hls.Events.ERROR, async (_e, data) => {
            if (mySeq !== livePreviewSeq || !data || !data.fatal) return;
            if (data.type === window.Hls.ErrorTypes.NETWORK_ERROR && isDirectPublicHttpsM3u && !triedProxyFallback) {
              triedProxyFallback = true;
              if (dom.livePreviewStatus) {
                dom.livePreviewStatus.textContent = `Reintentando ${ch.name} vía proxy de servidor...`;
                dom.livePreviewStatus.classList.remove("hidden");
              }
              const pRes = await callLocalXuperService("resolveLive", { streamUrl: ch.streamUrl, name: ch.name }).catch(() => null);
              if (mySeq !== livePreviewSeq) return;
              if (pRes && pRes.returnValue && (pRes.proxyPath || pRes.url)) {
                ch.resolvedUrl = pRes.proxyPath || pRes.url;
                startPreviewStream(ch.resolvedUrl, true);
                return;
              }
            }
            if (recoveryAttempts < 2) {
              recoveryAttempts++;
              if (data.type === window.Hls.ErrorTypes.MEDIA_ERROR) {
                hls.recoverMediaError();
                return;
              }
              if (data.type === window.Hls.ErrorTypes.NETWORK_ERROR) {
                hls.startLoad();
                return;
              }
            }
            if (dom.livePreviewStatus) {
              const httpStatus = (data.response && Number(data.response.code)) || 0;
              const hlsMsg = `${data.details || "NETWORK_ERROR"}${httpStatus ? ` (HTTP ${httpStatus})` : ""}`;
              const info = typeof classifyPlaybackError === "function"
                ? classifyPlaybackError(hlsMsg, { source: ch.name, hlsType: data.type, hlsDetails: data.details, httpStatus, isLive: true })
                : { badge: "FUENTE CAÍDA", technicalDetail: `${ch.name} • ${hlsMsg}` };
              dom.livePreviewStatus.textContent = `${info.badge}: ${info.technicalDetail}`;
              dom.livePreviewStatus.classList.remove("hidden");
            }
          });
        } else {
          dom.livePreviewVideo.src = targetUrl;
          tryPlayPreview();
        }
      };

      startPreviewStream(streamUrl, isHlsHint);
    } catch (err) {
      if (mySeq !== livePreviewSeq) return;
      if (dom.livePreviewStatus) {
        const info = typeof classifyPlaybackError === "function"
          ? classifyPlaybackError(err, { source: ch.name, isLive: true })
          : { badge: "NO DISPONIBLE", technicalDetail: (err && err.message) || ch.name };
        dom.livePreviewStatus.textContent = `${info.badge}: ${info.technicalDetail}`;
        dom.livePreviewStatus.classList.remove("hidden");
      }
    }
  }

  function openCurrentLivePreviewFullscreen() {
    const ch = state.filteredLivePanelChannels[state.currentLivePanelIdx];
    if (!ch) return;
    stopLivePreviewPlayer();

    const playableChannel = {
      ...ch,
      url: ch.resolvedUrl || ch.url
    };

    state.filteredChannels = state.filteredLivePanelChannels.map((c) => ({
      ...c,
      url: c.resolvedUrl || c.url
    }));
    openPlayer(state.currentLivePanelIdx);
  }

  function setupLiveTvPanelEvents() {
    if (dom.liveChannelFilter) {
      dom.liveChannelFilter.addEventListener("input", () => {
        state.liveChannelSearchQuery = dom.liveChannelFilter.value;
        applyLiveChannelListFilter();
      });
    }
    if (dom.btnLivePrev) {
      dom.btnLivePrev.addEventListener("click", (e) => {
        e.stopPropagation();
        const total = state.filteredLivePanelChannels.length;
        if (total > 0) {
          playChannelInLivePreview((state.currentLivePanelIdx - 1 + total) % total);
        }
      });
    }
    if (dom.btnLiveNext) {
      dom.btnLiveNext.addEventListener("click", (e) => {
        e.stopPropagation();
        const total = state.filteredLivePanelChannels.length;
        if (total > 0) {
          playChannelInLivePreview((state.currentLivePanelIdx + 1) % total);
        }
      });
    }
    if (dom.btnLiveMute) {
      dom.btnLiveMute.addEventListener("click", (e) => {
        e.stopPropagation();
        state.livePreviewMuted = !state.livePreviewMuted;
        if (dom.livePreviewVideo) dom.livePreviewVideo.muted = state.livePreviewMuted;
        dom.btnLiveMute.textContent = state.livePreviewMuted ? "Silenciado" : "Sonido";
      });
    }
    if (dom.btnLiveFav) {
      dom.btnLiveFav.addEventListener("click", (e) => {
        e.stopPropagation();
        const ch = state.filteredLivePanelChannels[state.currentLivePanelIdx];
        if (ch) {
          toggleChannelFavorite(ch.id);
          dom.btnLiveFav.textContent = state.favorites.includes(ch.id) ? "En Favoritos" : "Favorito";
        }
      });
    }
    if (dom.btnLiveFull) {
      dom.btnLiveFull.addEventListener("click", (e) => {
        e.stopPropagation();
        openCurrentLivePreviewFullscreen();
      });
    }
    if (dom.livePreviewStage) {
      dom.livePreviewStage.addEventListener("dblclick", () => {
        openCurrentLivePreviewFullscreen();
      });
    }
  }

  function selectSection(sectionId, resetSearch = true) {
    if (resetSearch && state.searchQuery && typeof clearSearchInput === "function") {
      clearSearchInput(false);
    }
    state.currentSection = sectionId;
    const sectionAliases = { kids: "kids", anime: "anime", movies: "movies", tv: "tv", series: "series", sports: "sports", featured: "featured", history: "", explore: "" };
    document.querySelectorAll('.xuper-sidebar [data-section]').forEach((button) => {
      button.classList.toggle("active-section", button.dataset.section === (sectionAliases[sectionId] || sectionId));
    });
    document.querySelectorAll('.topbar-right [data-zone="header"]').forEach((button) => {
      if (button.dataset.action === "go-my-list") button.classList.toggle("active-section", sectionId === "myList");
      if (button.dataset.action === "go-kids") button.classList.toggle("active-section", sectionId === "kids");
    });
    state.activeGenre = "ALL";
    state.activeYear = "ALL";
    state.openFilterDropdown = "";
    document.body.setAttribute("data-section", sectionId || "featured");
    dom.currentSectionTitle.textContent = SECTION_TITLES[sectionId] || "Catálogo";

    document.querySelectorAll(".xuper-sidebar .side-item").forEach((btn) => {
      btn.classList.toggle("active-section", btn.dataset.section === sectionId);
    });

    // Si el usuario entra a "TV en Vivo" y no está buscando texto en el buscador general, abrir el Panel de TV en Vivo estilo Xuper .exe
    if (sectionId === "tv" && !state.searchQuery) {
      initAndShowLiveTvPanel();
      return;
    }

    stopLivePreviewPlayer();
    if (dom.liveTvPanel) dom.liveTvPanel.classList.add("hidden");
    const pagEl = document.querySelector(".pagination-controls");
    if (pagEl) pagEl.classList.remove("hidden");
    if (dom.filterBar) dom.filterBar.classList.remove("hidden");

    filterAndRenderBento();
  }

  function closeAllFilterDropdowns() {
    state.openFilterDropdown = "";
    if (!dom.filterBar) return;
    dom.filterBar.querySelectorAll(".cat-dropdown").forEach((el) => el.classList.remove("is-open"));
  }
