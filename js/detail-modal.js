"use strict";

  // =========================================================================
  // 6. FICHA DE DETALLE Y RESOLUCIÓN DE PELÍCULAS/SERIES EXTRAÍDAS DE XUPER
  // =========================================================================
  function handleCardActivation(globalIndex) {
    const item = state.filteredChannels[globalIndex];
    if (!item) return;

    // Si es un elemento extraído del portal Xuper (con sinopsis, reparto, póster o episodios), abrir su Ficha
    if (item.isPortalVod) {
      openDetailModal(item, globalIndex);
    } else {
      openPlayer(globalIndex);
    }
  }

  function getConfiguredApiBase() {
    try {
      const qApi = new URLSearchParams(window.location.search).get("api");
      if (qApi && /^https?:\/\//i.test(qApi)) {
        const clean = qApi.replace(/\/+$/, "");
        localStorage.setItem("xuper_api_base", clean);
        return clean;
      }
      if (window.XUPER_API_BASE && /^https?:\/\//i.test(window.XUPER_API_BASE)) {
        return String(window.XUPER_API_BASE).replace(/\/+$/, "");
      }
      const saved = localStorage.getItem("xuper_api_base");
      if (saved && /^https?:\/\//i.test(saved)) return saved.replace(/\/+$/, "");
    } catch (e) {}
    return "";
  }

  async function callLocalXuperService(method, payload, options = {}) {
    const customBase = getConfiguredApiBase();
    const endpoints = [];
    const isHttpsOrigin = window.location.protocol === "https:";
    const isFileOrNative = window.location.protocol === "file:" || Boolean(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());
    if (customBase) endpoints.push(`${customBase}/api/service`);
    if (!isFileOrNative) endpoints.push("/api/service");
    if (!isHttpsOrigin || isFileOrNative) {
      endpoints.push(
        "http://127.0.0.1:8080/api/service",
        "http://localhost:8080/api/service"
      );
    }
    endpoints.push("https://xuper-tv-pro.onrender.com/api/service");

    const uniqueEndpoints = [...new Set(endpoints)];
    const timeoutMs = Number(options.timeoutMs) > 0 ? Number(options.timeoutMs) : 14000;
    let lastError = null;

    for (const url of uniqueEndpoints) {
      let controller = null;
      let timer = null;
      try {
        if (typeof AbortController !== "undefined") {
          controller = new AbortController();
          timer = setTimeout(() => controller.abort(), timeoutMs);
        }
        const res = await fetch(url, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ method, payload }),
          signal: controller ? controller.signal : undefined
        });
        const text = await res.text();
        let data = null;
        try { data = text ? JSON.parse(text) : null; } catch (e) {}
        if (!res.ok) {
          const msg = (data && (data.errorText || data.error || data.message)) || `HTTP ${res.status} (${url})`;
          lastError = new Error(msg);
          continue;
        }
        if (data && typeof data === "object") {
          if (typeof data.proxyPath === "string" && data.proxyPath.startsWith("/") && /^https?:\/\//i.test(url)) {
            const origin = url.replace(/\/api\/service.*$/i, "");
            data.proxyPath = `${origin}${data.proxyPath}`;
          }
          return data;
        }
        lastError = new Error(`Respuesta inválida del servidor (${url})`);
      } catch (err) {
        lastError = err && err.name === "AbortError"
          ? new Error(`Tiempo de espera agotado al contactar el servicio (${method})`)
          : err;
      } finally {
        if (timer) clearTimeout(timer);
      }
    }
    throw lastError || new Error("No se pudo conectar con el servidor de streaming (/api/service).");
  }

  let detailPreviewSeq = 0;

  function stopDetailHeroPreview() {
    detailPreviewSeq++;
    const vid = document.getElementById("detail-preview-video");
    const muteBtn = document.getElementById("btn-detail-preview-mute");
    if (muteBtn) muteBtn.classList.add("hidden");
    if (vid) {
      try {
        vid.ontimeupdate = null;
        vid.onended = null;
        vid.onplaying = null;
        vid.pause();
        vid.removeAttribute("src");
        vid.load();
      } catch (e) {}
      vid.classList.add("hidden");
    }
  }

  function setDetailPreviewMuteIcon(isMuted) {
    const muteBtn = document.getElementById("btn-detail-preview-mute");
    if (!muteBtn) return;
    muteBtn.innerHTML = isMuted
      ? '<svg class="ui-svg" viewBox="0 0 24 24"><path d="M16.5 12A4.5 4.5 0 0 0 14 7.97v2.21l2.45 2.45c.03-.2.05-.41.05-.63zm2.5 0c0 .94-.2 1.82-.54 2.64l1.51 1.51C20.63 14.91 21 13.5 21 12c0-4.28-2.99-7.86-7-8.77v2.06c2.89.86 5 3.54 5 6.71zM4.27 3L3 4.27 7.73 9H3v6h4l5 5v-6.73l4.25 4.25c-.67.52-1.42.93-2.25 1.18v2.06c1.38-.31 2.63-.95 3.69-1.81L19.73 21 21 19.73l-9-9L4.27 3zM12 4L9.91 6.09 12 8.18V4z"/></svg>'
      : '<svg class="ui-svg" viewBox="0 0 24 24"><path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3A4.5 4.5 0 0 0 14 7.97v8.05c1.48-.73 2.5-2.25 2.5-4.02z"/></svg>';
  }

  async function startDetailHeroPreview(item, overrideSeason = null) {
    stopDetailHeroPreview();
    if (!item || !item.isVod || item.isAnimeFlv) return;
    const seq = detailPreviewSeq;
    const vid = document.getElementById("detail-preview-video");
    const muteBtn = document.getElementById("btn-detail-preview-mute");
    if (!vid) return;

    await new Promise((r) => setTimeout(r, 650));
    if (seq !== detailPreviewSeq || dom.detailModal.classList.contains("hidden")) return;

    try {
      let targetId = item.portalId;
      let seriesId;
      if (item.isSeries) {
        if (overrideSeason && Array.isArray(overrideSeason.episodes) && overrideSeason.episodes.length > 0) {
          const ep1 = overrideSeason.episodes[0];
          targetId = ep1.id || ep1.contentId;
          seriesId = overrideSeason.id || item.portalId;
        } else {
          const det = await callLocalXuperService("detail", { contentId: item.portalId, title: item.name });
          if (seq !== detailPreviewSeq) return;
          const ep1 = det && Array.isArray(det.episodes) && det.episodes[0];
          if (!ep1) return;
          targetId = ep1.id || ep1.contentId;
          seriesId = (det.seasons && det.seasons[0] && det.seasons[0].id) || item.portalId;
        }
      }
      if (!targetId) return;

      const res = await callLocalXuperService("resolveSmooth", {
        contentId: targetId,
        seriesContentId: seriesId
      });
      if (seq !== detailPreviewSeq || dom.detailModal.classList.contains("hidden")) return;
      if (!res || !res.returnValue || (!res.proxyPath && !res.url)) return;

      let previewUrl = res.proxyPath || res.url;
      if (previewUrl.includes("/s/")) {
        const jumpSec = item.isSeries ? 240 : 300;
        previewUrl += (previewUrl.includes("?") ? "&" : "?") + "start=" + jumpSec;
      }

      // Intentar el preview con sonido; si el navegador bloquea autoplay,
      // se silencia como respaldo y el botón permite activarlo manualmente.
      vid.muted = false;
      vid.volume = 0.85;
      vid.src = previewUrl;
      vid.onplaying = () => {
        if (seq !== detailPreviewSeq) return;
        vid.classList.remove("hidden");
        if (muteBtn) {
          setDetailPreviewMuteIcon(vid.muted);
          muteBtn.classList.remove("hidden");
          muteBtn.onclick = (e) => {
            e.stopPropagation();
            vid.muted = !vid.muted;
            setDetailPreviewMuteIcon(vid.muted);
          };
        }
      };
      vid.ontimeupdate = () => {
        if (seq !== detailPreviewSeq) return;
        if (vid.currentTime >= 40) {
          stopDetailHeroPreview();
        }
      };
      vid.onended = () => {
        if (seq === detailPreviewSeq) stopDetailHeroPreview();
      };
      vid.ontimeupdate = () => {
        if (seq !== detailPreviewSeq) return;
        if (vid.currentTime >= 40) {
          stopDetailHeroPreview();
        }
      };
      vid.onended = () => {
        if (seq === detailPreviewSeq) stopDetailHeroPreview();
      };
      vid.load();
      const p = vid.play();
      if (p && typeof p.catch === "function") {
        p.catch(() => {
          vid.muted = true;
          vid.volume = 0;
          setDetailPreviewMuteIcon(true);
          vid.play().catch(() => {});
        });
      }
    } catch (e) {}
  }

  async function openDetailModal(item, globalIndex) {
    state.detailItem = item;
    state.detailGlobalIndex = globalIndex;
    state.detailSeasons = [];

    dom.detailPoster.src = item.backdrop || item.poster || "";
    dom.detailKindBadge.textContent = (item.kind || "PELÍCULA").toUpperCase();
    dom.detailScoreBadge.textContent = `${item.score || "8.0"}`;
    const srcInfo = typeof getPlaybackSourceBadgeInfo === "function" ? getPlaybackSourceBadgeInfo(item) : null;
    const baseDur = item.duration || (item.isSeries ? "SERIE HD" : "FULL HD");
    dom.detailDurationBadge.textContent = srcInfo && srcInfo.source ? `${baseDur} • ${srcInfo.source}` : baseDur;
    dom.detailTitle.textContent = item.name;
    dom.detailGenres.innerHTML = `<strong>Géneros:</strong> ${escapeHtml(Array.isArray(item.genres) ? item.genres.join(", ") : item.group || "Estreno")}`;
    dom.detailCast.innerHTML = `<strong>Elenco:</strong> ${escapeHtml(item.actors || "No especificado")}`;
    dom.detailDirector.innerHTML = `<strong>Director:</strong> ${escapeHtml(item.director || "No especificado")}`;
    dom.detailSynopsis.textContent = item.synopsis || "Sin descripción disponible.";

    const isFav = state.favorites.includes(item.id);
    dom.btnDetailFav.textContent = isFav ? "✓" : "+";
    dom.btnDetailFav.classList.toggle("is-fav", isFav);
    const savedProg = state.playbackProgress && state.playbackProgress[item.id];
    if (savedProg && savedProg.timeSec > 10 && (!savedProg.durationSec || savedProg.timeSec < savedProg.durationSec - 20)) {
      item._resumeSaved = savedProg;
      dom.btnDetailPlay.textContent = savedProg.episodeLabel
        ? `▶ Reanudar ${savedProg.episodeLabel} (${formatMediaTime(savedProg.timeSec)})`
        : `▶ Reanudar (${formatMediaTime(savedProg.timeSec)})`;
    } else {
      item._resumeSaved = null;
      dom.btnDetailPlay.textContent = item.isSeries ? "▶ Reproducir Ep. 1" : "▶ Reproducir";
    }

    renderDetailRelatedTitles(item);
    startDetailHeroPreview(item);

    dom.detailEpisodesSection.classList.add("hidden");
    dom.detailSeasonsBar.innerHTML = "";
    dom.detailEpisodesGrid.innerHTML = "";

    dom.detailModal.classList.remove("hidden");
    dom.detailModal.setAttribute("aria-hidden", "false");
    setFocus("detail", 0);
    loadDetailWatchProviders(item);

    // Si es una serie o anime, consultar sus temporadas y episodios al servicio local
    if (item.isAnimeFlv && item.slug) {
      dom.detailEpisodesSection.classList.remove("hidden");
      dom.detailEpisodesGrid.innerHTML = `<span style="color:#ec4899;font-weight:700;">Cargando episodios de AnimeFLV...</span>`;
      try {
        const res = await callLocalXuperService("animeDetail", { slug: item.slug });
        if (res && res.returnValue && Array.isArray(res.episodes) && res.episodes.length > 0) {
          if (res.synopsis) dom.detailSynopsis.textContent = res.synopsis;
          if (Array.isArray(res.genres) && res.genres.length > 0) {
            dom.detailGenres.textContent = res.genres.join(" • ");
          }
          state.detailSeasons = [{
            id: item.slug,
            seasonNumber: 1,
            episodes: res.episodes.map((ep) => ({
              id: ep.episodeUrl,
              number: ep.episodeNum,
              title: ep.title,
              episodeUrl: ep.episodeUrl
            }))
          }];
          renderDetailSeasons(0);
        } else {
          dom.detailEpisodesGrid.innerHTML = `<span style="color:#9ca3af;">Haz clic en "Reproducir" arriba para iniciar el anime.</span>`;
        }
      } catch (e) {
        dom.detailEpisodesGrid.innerHTML = `<span style="color:#9ca3af;">Inicia el servidor local para listar los episodios.</span>`;
      }
    } else if (item.isSeries && item.portalId) {
      dom.detailEpisodesSection.classList.remove("hidden");
      dom.detailEpisodesGrid.innerHTML = `<span style="color:#ff8533;font-weight:700;">⏳ Cargando temporadas y episodios...</span>`;
      try {
        const res = await callLocalXuperService("detail", { contentId: item.portalId, title: item.name });
        if (res && res.returnValue && Array.isArray(res.episodes) && res.episodes.length > 0) {
          const apiSeasons = Array.isArray(res.seasons) && res.seasons.length > 0
            ? res.seasons
            : [{ id: item.portalId, number: 1 }];
          const mergedMap = new Map();
          if (apiSeasons.length <= 1 && Array.isArray(item.groupedSeasons)) {
            item.groupedSeasons.forEach((gs) => {
              mergedMap.set(String(gs.id), {
                id: gs.id,
                seasonNumber: gs.seasonNumber,
                title: gs.title || `Temporada ${gs.seasonNumber}`,
                episodes: gs.id === item.portalId ? res.episodes : []
              });
            });
          }
          const seenSeasonNums = new Set(Array.from(mergedMap.values()).map((x) => Number(x.seasonNumber)));
          apiSeasons.forEach((s, idx) => {
            const sid = String(s.id || item.portalId);
            const sNum = Number(s.number || s.seasonNumber || idx + 1);
            if (!mergedMap.has(sid) && !seenSeasonNums.has(sNum)) {
              seenSeasonNums.add(sNum);
              mergedMap.set(sid, {
                id: s.id || item.portalId,
                seasonNumber: sNum,
                title: s.title || `Temporada ${sNum}`,
                episodes: (s.id === item.portalId || idx === 0) ? res.episodes : (s.episodes || [])
              });
            } else if (mergedMap.has(sid) && (s.id === item.portalId || idx === 0)) {
              mergedMap.get(sid).episodes = res.episodes;
            }
          });
          state.detailSeasons = Array.from(mergedMap.values()).sort((a, b) => (a.seasonNumber || 0) - (b.seasonNumber || 0));
          const activeIdx = Math.max(0, state.detailSeasons.findIndex((s) => s.id === item.portalId));
          renderDetailSeasons(activeIdx);
        } else {
          dom.detailEpisodesGrid.innerHTML = `<span style="color:#9ca3af;">Haz clic en "Reproducir" arriba para iniciar la serie.</span>`;
        }
      } catch (e) {
        dom.detailEpisodesGrid.innerHTML = `<span style="color:#9ca3af;">Inicia el servidor local para listar todos los episodios.</span>`;
      }
    }
  }

  async function loadDetailWatchProviders(item) {
    const section = document.getElementById("detail-watch-section");
    const providerList = document.getElementById("detail-watch-providers");
    const link = document.getElementById("detail-watch-link");
    if (!section || !providerList || !link) return;

    section.classList.remove("hidden");
    providerList.textContent = "Consultando disponibilidad…";
    link.hidden = true;
    link.removeAttribute("href");

    try {
      const result = await callLocalXuperService("watchProviders", {
        title: item.name || item.title,
        year: item.year || "",
        tmdbId: item.tmdbId || "",
        mediaType: item.isSeries ? "tv" : "movie",
        region: "CO"
      }, { timeoutMs: 6500 });
      if (state.detailItem !== item || !providerList.isConnected) return;

      const providers = result && result.returnValue && Array.isArray(result.providers)
        ? result.providers : [];
      providerList.replaceChildren();
      if (!providers.length) {
        providerList.textContent = "No encontramos opciones oficiales para este título en Colombia.";
        return;
      }

      providers.forEach((provider) => {
        const chip = document.createElement("span");
        chip.className = "detail-watch-provider";
        if (provider.logo) {
          const image = document.createElement("img");
          image.src = provider.logo;
          image.alt = "";
          image.loading = "lazy";
          image.onerror = function () { this.remove(); };
          chip.appendChild(image);
        }
        const name = document.createElement("span");
        name.textContent = provider.name || "Servicio de streaming";
        chip.appendChild(name);
        if (provider.offer) {
          const offer = document.createElement("small");
          offer.textContent = provider.offer;
          chip.appendChild(offer);
        }
        providerList.appendChild(chip);
      });

      const pageUrl = String(result.pageUrl || "");
      try {
        const parsed = new URL(pageUrl);
        if (parsed.protocol === "https:" && parsed.hostname === "www.themoviedb.org") {
          link.href = parsed.href;
          link.hidden = false;
        }
      } catch (e) {}
    } catch (e) {
      if (state.detailItem !== item || !providerList.isConnected) return;
      providerList.textContent = "No se pudo consultar la disponibilidad ahora. Inténtalo más tarde.";
    }
  }

  function renderDetailRelatedTitles(item) {
    const sec = document.getElementById("detail-related-section");
    const grid = document.getElementById("detail-related-grid");
    if (!sec || !grid) return;
    grid.innerHTML = "";

    const itemGenres = new Set(Array.isArray(item.genres) ? item.genres : []);
    const candidates = state.allChannels
      .filter((c) => c && c.id !== item.id && c.isVod && (c.poster || c.backdrop))
      .map((c) => {
        const gs = Array.isArray(c.genres) ? c.genres : [];
        let overlap = gs.filter((g) => itemGenres.has(g)).length;
        if (c.section === item.section) overlap += 1;
        return { ch: c, score: overlap };
      })
      .filter((x) => x.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 6);

    if (candidates.length === 0) {
      sec.classList.add("hidden");
      return;
    }

    candidates.forEach(({ ch }) => {
      const card = document.createElement("button");
      card.type = "button";
      card.className = "detail-related-card focusable";
      card.dataset.zone = "detail";
      const thumb = ch.backdrop || ch.poster || "ui/images/apk/bg_vod_default_stage.webp";
      const fallbackThumb = ch.poster || "ui/images/apk/bg_vod_default_stage.webp";
      card.innerHTML = `
        <div class="detail-related-thumb">
          <img src="${escapeHtml(thumb)}" alt="" style="width:100%;height:100%;object-fit:cover;display:block;" onerror="this.onerror=null;this.src='${escapeHtml(fallbackThumb)}';" />
          <span class="detail-related-badge">${escapeHtml(ch.year || (ch.isSeries ? "SERIE" : "HD"))}</span>
        </div>
        <div class="detail-related-meta">
          <strong>${escapeHtml(ch.name)}</strong>
          <p>${escapeHtml((ch.synopsis || ch.group || "").slice(0, 88))}</p>
        </div>
      `;
      card.addEventListener("click", () => {
        const gIdx = state.filteredChannels.indexOf(ch);
        openDetailModal(ch, gIdx >= 0 ? gIdx : state.detailGlobalIndex);
      });
      grid.appendChild(card);
    });
    sec.classList.remove("hidden");
  }

  async function renderDetailSeasons(seasonIdx) {
    state.detailSelectedSeasonIdx = seasonIdx;
    dom.detailSeasonsBar.innerHTML = "";
    dom.detailEpisodesGrid.innerHTML = "";

    state.detailSeasons.forEach((season, idx) => {
      const sBtn = document.createElement("button");
      sBtn.type = "button";
      sBtn.className = `filter-pill focusable ${idx === seasonIdx ? "active-filter" : ""}`;
      sBtn.dataset.zone = "detail";
      sBtn.textContent = season.title || `Temporada ${season.seasonNumber || idx + 1}`;
      sBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        renderDetailSeasons(idx, true);
      });
      dom.detailSeasonsBar.appendChild(sBtn);
    });

    const activeSeason = state.detailSeasons[seasonIdx];
    if (!activeSeason) return;

    // Si el usuario cambió a otra temporada cuyos episodios aún no se han descargado, consultarlos
    if ((!activeSeason.episodes || activeSeason.episodes.length === 0) && activeSeason.id) {
      dom.detailEpisodesGrid.innerHTML = `<span style="color:#007aff;font-weight:700;">Cargando episodios de Temporada ${activeSeason.seasonNumber}...</span>`;
      try {
        const res = await callLocalXuperService("detail", { contentId: activeSeason.id, title: state.detailItem ? state.detailItem.name : "" });
        if (res && res.returnValue && Array.isArray(res.episodes)) {
          activeSeason.episodes = res.episodes;
        }
      } catch (e) {}
      dom.detailEpisodesGrid.innerHTML = "";
    }

    if (arguments[1] === true && state.detailItem) {
      startDetailHeroPreview(state.detailItem, activeSeason);
    }

    const episodes = activeSeason.episodes || [];
    const fallbackThumb = (state.detailItem && (state.detailItem.backdrop || state.detailItem.poster)) || "ui/images/apk/bg_vod_default_stage.webp";

    episodes.forEach((ep, epIdx) => {
      const epBtn = document.createElement("button");
      epBtn.type = "button";
      const epId = ep.id || ep.contentId || ep.episodeUrl;
      const isWatched = Boolean(state.watchedEpisodes && epId && state.watchedEpisodes[epId]);
      epBtn.className = `ep-nf-row focusable ${isWatched ? "is-watched" : ""}`;
      epBtn.dataset.zone = "detail";
      const epNum = ep.number || ep.episodeNumber || epIdx + 1;
      const rawTitle = String(ep.title || ep.name || "").trim();
      const isGenericSeasonTitle = /_\d+$/.test(rawTitle) || /Season\s+\d+\s*[-–]\s*\d+\s*$/i.test(rawTitle);
      const cleanTitle = rawTitle && !isGenericSeasonTitle ? rawTitle : `Episodio ${epNum}`;
      const epThumb = ep.poster || ep.backdrop || fallbackThumb;
      epBtn.innerHTML = `
        <span class="ep-nf-num">${epNum}</span>
        <div class="ep-nf-thumb">
          <img src="${escapeHtml(epThumb)}" alt="" loading="lazy" onerror="this.onerror=null;this.src='${escapeHtml(fallbackThumb)}';" />
          <span class="ep-nf-play">▶</span>
        </div>
        <div class="ep-nf-meta">
          <strong>${escapeHtml(cleanTitle)} ${isWatched ? '<span class="ep-watched-badge">✓ Visto</span>' : ""}</strong>
          <span>Temporada ${activeSeason.seasonNumber || 1} • Episodio ${epNum} • HD</span>
        </div>
      `;
      epBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        playPortalVodItem(state.detailItem, epId, `T${activeSeason.seasonNumber} • Ep. ${epNum}`, activeSeason.id);
      });
      dom.detailEpisodesGrid.appendChild(epBtn);
    });
  }

  function closeDetailModal() {
    stopDetailHeroPreview();
    dom.detailModal.classList.add("hidden");
    dom.detailModal.setAttribute("aria-hidden", "true");
    if (state.detailGlobalIndex >= 0) {
      goToGlobalGridIndex(state.detailGlobalIndex);
    } else {
      setFocus("grid", 0);
    }
  }

  function pickSpanishAudioIndex(audioString) {
    if (!audioString) return 0;
    const parts = String(audioString).split(/[,/]/).map((s) => s.trim().toLowerCase());
    const idx = parts.findIndex((c) => /^(spa|es|esp|lat|cas)/.test(c));
    return idx >= 0 ? idx : 0;
  }

  async function playPortalVodItem(item, episodeContentId = null, episodeLabel = "", customSeriesId = null) {
    if (!item) return;
    stopDetailHeroPreview();

    if (!episodeContentId && item._resumeSaved && item._resumeSaved.episodeId) {
      episodeContentId = item._resumeSaved.episodeId;
      episodeLabel = item._resumeSaved.episodeLabel || "";
      customSeriesId = item._resumeSaved.seriesId || customSeriesId;
      if (Number.isFinite(item._resumeSaved.seasonIdx) && state.detailSeasons[item._resumeSaved.seasonIdx]) {
        state.detailSelectedSeasonIdx = item._resumeSaved.seasonIdx;
      }
    }

    // Si ya tiene una URL directa reproducible, abrir reproductor directamente
    if (item.url && /^https?:\/\//i.test(item.url) && !episodeContentId) {
      dom.detailModal.classList.add("hidden");
      openPlayer(state.detailGlobalIndex);
      return;
    }

    const wasDetailOpen = dom.detailModal && !dom.detailModal.classList.contains("hidden");
    if (!state.catalogReturnState) {
      state.catalogReturnState = {
        currentSection: state.currentSection,
        currentPage: state.currentPage,
        viewMode: state.viewMode,
        searchQuery: state.searchQuery,
        activeGenre: state.activeGenre,
        activeYear: state.activeYear,
        sortBy: state.sortBy,
        scrollTop: dom.contentScroll ? dom.contentScroll.scrollTop : 0,
        fromDetailModal: wasDetailOpen,
        detailItem: item,
        detailGlobalIndex: state.detailGlobalIndex
      };
    }

    dom.detailModal.classList.add("hidden");
    dom.detailModal.setAttribute("aria-hidden", "true");
    dom.playerOverlay.classList.remove("hidden");
    dom.playerOverlay.setAttribute("aria-hidden", "false");
    dom.playerError.classList.add("hidden");

    let displayTitle = episodeLabel ? `${item.name} (${episodeLabel})` : item.name;
    dom.osdChannelNumber.textContent = item.number || "VOD";
    dom.osdChannelTitle.textContent = displayTitle;
    dom.osdChannelGroup.innerHTML = `${escapeHtml(item.group || "Película")} • <span>XUPER VOD HD</span>`;
    if (dom.osdLiveBadge) dom.osdLiveBadge.textContent = "● VOD HD";
    updateOsdFavoriteButton(item.id);
    recordWatchedChannel(item.id);

    showLoading(`Preparando reproducción HD de "${displayTitle}"...`);
    showOsdTemporarily();
    setFocus("player", 0);

    try {
      if (item.isAnimeFlv) {
        let epUrl = typeof episodeContentId === "string" && /^https?:\/\//i.test(episodeContentId) ? episodeContentId : "";
        if (!epUrl) {
          const activeSeason = state.detailSeasons[state.detailSelectedSeasonIdx] || state.detailSeasons[0];
          const firstEp = activeSeason && Array.isArray(activeSeason.episodes) && activeSeason.episodes[0];
          if (firstEp && firstEp.episodeUrl) {
            epUrl = firstEp.episodeUrl;
            displayTitle = `${item.name} (Ep. ${firstEp.number || 1})`;
            dom.osdChannelTitle.textContent = displayTitle;
          } else {
            const det = await callLocalXuperService("animeDetail", { slug: item.slug });
            const ep1 = det && Array.isArray(det.episodes) && det.episodes[0];
            if (ep1 && ep1.episodeUrl) {
              epUrl = ep1.episodeUrl;
              displayTitle = `${item.name} (Ep. ${ep1.episodeNum || 1})`;
              dom.osdChannelTitle.textContent = displayTitle;
            }
          }
        }
        if (!epUrl) throw new Error("No se encontró episodio reproducible.");
        const aRes = await callLocalXuperService("animeResolve", { episodeUrl: epUrl });
        if (!aRes || !aRes.returnValue || !aRes.proxyPath) {
          throw new Error((aRes && aRes.errorText) || "No se pudo resolver el video de AnimeFLV.");
        }
        state.vodBaseUrl = aRes.proxyPath;
        state.vodStartOffsetSec = 0;
        state.vodDurationSec = 0;
        destroyHlsInstance();
        dom.video.pause();
        dom.video.removeAttribute("src");
        startHlsPlayback(aRes.proxyPath, aRes.proxyPath);
        return;
      }

      let targetContentId = episodeContentId || item.portalId;
      let seriesContentId = customSeriesId || (episodeContentId ? item.portalId : undefined);

      // Si es una serie (o en caso de que startPlayVOD indique portal100008), obtener su primer episodio
      if ((item.isSeries || item.type === "series" || item.type === "teleplay") && !episodeContentId) {
        const activeSeason = state.detailSeasons[state.detailSelectedSeasonIdx] || state.detailSeasons[0];
        if (activeSeason && Array.isArray(activeSeason.episodes) && activeSeason.episodes.length > 0) {
          const firstEp = activeSeason.episodes[0];
          targetContentId = firstEp.id || firstEp.contentId;
          seriesContentId = activeSeason.id || item.portalId;
          episodeLabel = `T${activeSeason.seasonNumber || 1} • Ep. ${firstEp.number || 1}`;
          displayTitle = `${item.name} (${episodeLabel})`;
          dom.osdChannelTitle.textContent = displayTitle;
        } else {
          const detailRes = await callLocalXuperService("detail", { contentId: item.portalId, title: item.name });
          const firstEp = detailRes && Array.isArray(detailRes.episodes) && detailRes.episodes[0];
          if (firstEp) {
            targetContentId = firstEp.id || firstEp.contentId;
            seriesContentId = item.portalId;
            episodeLabel = `T1 • Ep. ${firstEp.number || 1}`;
            displayTitle = `${item.name} (${episodeLabel})`;
            dom.osdChannelTitle.textContent = displayTitle;
          }
        }
      }

      const activeSeasonCtx = state.detailSeasons[state.detailSelectedSeasonIdx] || state.detailSeasons[0];
      const epListCtx = (activeSeasonCtx && Array.isArray(activeSeasonCtx.episodes)) ? activeSeasonCtx.episodes : [];
      const foundEpIdx = epListCtx.findIndex((e) => String(e.id || e.contentId || e.episodeUrl) === String(targetContentId));
      state.currentPlaybackContext = {
        item,
        contentId: targetContentId,
        seriesId: seriesContentId,
        seasonIdx: state.detailSelectedSeasonIdx || 0,
        epIdx: foundEpIdx >= 0 ? foundEpIdx : 0,
        episodeLabel: episodeLabel || "",
        isSeries: Boolean(item.isSeries)
      };
      const savedProg = (state.playbackProgress && (state.playbackProgress[targetContentId] || (!item.isSeries && state.playbackProgress[item.id]))) || null;
      state.pendingResumeSec = (savedProg && savedProg.timeSec > 10 && (!savedProg.durationSec || savedProg.timeSec < savedProg.durationSec - 20))
        ? savedProg.timeSec
        : 0;

      // 1. En servidor local, si el título también existe en Magis (sin anuncios y reproductor nativo), probarlo primero
      const isLocalOrigin = location.protocol === "http:" || /^(localhost|127\.0\.0\.1)$/i.test(location.hostname);
      let res = null;
      if (isLocalOrigin && !episodeContentId && item.magisPortalId && !item.isSeries) {
        const mgRes = await callLocalXuperService("resolve", { contentId: item.magisPortalId }).catch(() => null);
        if (mgRes && mgRes.returnValue && (mgRes.proxyPath || mgRes.url) && !mgRes.isEmbed) {
          res = mgRes;
        }
      }
      if (!res) {
        res = await callLocalXuperService("resolve", {
          contentId: targetContentId,
          seriesContentId: seriesContentId
        });
      }

      // Si el portal responde portal100008 (es un contenedor de serie cuyos episodios no se habían pedido aún)
      if ((!res || !res.returnValue) && res && /portal100008/i.test(res.errorText || "")) {
        const detailRes = await callLocalXuperService("detail", { contentId: item.portalId, title: item.name });
        const firstEp = detailRes && Array.isArray(detailRes.episodes) && detailRes.episodes[0];
        if (firstEp) {
          item.isSeries = true;
          targetContentId = firstEp.id || firstEp.contentId;
          seriesContentId = item.portalId;
          displayTitle = `${item.name} (Ep. ${firstEp.number || 1})`;
          dom.osdChannelTitle.textContent = displayTitle;
          res = await callLocalXuperService("resolve", {
            contentId: targetContentId,
            seriesContentId: seriesContentId
          });
        }
      }

      // Respaldo automático: si Magis responde portal200001 o falla en un ID antiguo, buscar el título en MovieZone
      if ((!res || !res.returnValue) && !/^mz_/i.test(String(targetContentId || ""))) {
        showLoading(`Buscando servidor alternativo HD para "${displayTitle}"...`);
        const queries = [item.name, item.alias]
          .filter(Boolean)
          .map((q) => q.replace(/\s+[TS]\d+\s*$/i, "").trim());
        for (const q of [...new Set(queries)]) {
          const searchRes = await callLocalXuperService("search", { value: q, pageNum: 1 }).catch(() => null);
          const mzHit = searchRes && Array.isArray(searchRes.items)
            ? searchRes.items.find((x) => x && /^mz_/i.test(String(x.id || "")))
            : null;
          if (mzHit) {
            targetContentId = mzHit.id;
            seriesContentId = undefined;
            res = await callLocalXuperService("resolve", { contentId: targetContentId });
            if (res && res.returnValue && (res.proxyPath || res.url)) break;
          }
        }
      }

      if (!res || !res.returnValue || (!res.proxyPath && !res.url && !res.embedUrl)) {
        throw new Error((res && res.errorText) || "El servidor VOD no devolvió un enlace válido.");
      }

      if (res.isEmbed && res.embedUrl && typeof openVodEmbedPlayer === "function") {
        state.currentChannelGlobalIndex = state.detailGlobalIndex;
        openVodEmbedPlayer(res.embedUrl, Array.isArray(res.embeds) ? res.embeds : [], displayTitle);
        return;
      }

      let streamUrl = res.proxyPath || res.url;
      const spanishAudioIdx = pickSpanishAudioIndex(res.audio);
      const isRawTsOrHevc =
        /\/stream\.ts(?:\?|$)/i.test(streamUrl) ||
        /hevc|h\.?265/i.test(res.codec || "") ||
        res.mime === "video/mp2t";

      // 2. Si el stream es MPEG-TS o H.265/HEVC, usar resolveSmooth (FFmpeg Relay MP4 H.264/AAC compatible con cualquier navegador y Smart TV)
      if (isRawTsOrHevc) {
        showLoading(`Optimizando video y audio en Español para "${displayTitle}"...`);
        const smoothRes = await callLocalXuperService("resolveSmooth", {
          contentId: targetContentId,
          seriesContentId: seriesContentId,
          audioTrack: spanishAudioIdx
        });
        if (smoothRes && smoothRes.returnValue && (smoothRes.proxyPath || smoothRes.url)) {
          res = smoothRes;
          streamUrl = smoothRes.proxyPath || smoothRes.url;
          if (spanishAudioIdx > 0 && streamUrl.includes("/s/")) {
            streamUrl += (streamUrl.includes("?") ? "&" : "?") + "a=" + spanishAudioIdx;
          }
        } else if (/^https?:\/\/[^/]+:\d+\/media\/[a-f0-9]+\/stream\.ts(?:\?|$)/i.test(streamUrl)) {
          // Respaldo: usar el manifiesto HLS virtual (.m3u8) del proxy si FFmpeg no estuviera disponible
          streamUrl = streamUrl.replace("/stream.ts", "/stream.m3u8");
          if (spanishAudioIdx > 0) {
            streamUrl += (streamUrl.includes("?") ? "&" : "?") + "a=" + spanishAudioIdx;
          }
        }
      }

      state.currentChannelGlobalIndex = state.detailGlobalIndex;
      state.vodBaseUrl = streamUrl;
      state.vodStartOffsetSec = 0;
      state.vodDurationSec = parseDurationToSeconds(res.duration || (state.detailItem && state.detailItem.duration) || 0);

      destroyHlsInstance();
      dom.video.pause();
      dom.video.removeAttribute("src");

      if (res.isHls || /\.m3u8(\?|$)/i.test(streamUrl)) {
        startHlsPlayback(streamUrl, streamUrl);
      } else {
        startNativePlayback(streamUrl);
      }
    } catch (err) {
      const sourceName = item && item.isAnimeFlv
        ? "AnimeFLV"
        : /^mz_/i.test(String(item && item.portalId || ""))
          ? "MovieZone VOD"
          : "Portal VOD";
      if (typeof showClassifiedPlayerError === "function") {
        showClassifiedPlayerError(err, {
          source: sourceName,
          isVod: true,
          isLive: false
        });
      } else {
        showPlayerError(
          "No se pudo abrir este título VOD",
          "La fuente de este título no está disponible en este momento. Prueba con otro título o inténtalo de nuevo.",
          `[${sourceName}] ${err && err.message ? err.message : "Error de conexión con /api/service"}`
        );
      }
    }
  }

