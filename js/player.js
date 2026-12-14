"use strict";

  // =========================================================================
  // 9. REPRODUCTOR DE VIDEO (HLS.JS + MP4 + PROXY CORS)
  // =========================================================================
  function detectStreamType(url) {
    const cleanUrl = (url || "").split("?")[0].toLowerCase();
    if (cleanUrl.endsWith(".mp4") || cleanUrl.endsWith(".webm") || cleanUrl.endsWith(".mkv")) {
      return "mp4";
    }
    return "hls";
  }

  function buildProxiedUrl(rawUrl) {
    if (!rawUrl) return rawUrl;
    if (rawUrl.startsWith(CORS_PROXY_PREFIX)) return rawUrl;
    return `${CORS_PROXY_PREFIX}${encodeURIComponent(rawUrl)}`;
  }

  // -------------------------------------------------------------------------
  // Modo de imagen: Ajustar (contain) / Rellenar (cover) / Estirar (fill)
  // Muchos canales y series antiguas son 4:3; con "Ajustar" aparecen barras
  // negras a los lados. "Rellenar" ocupa toda la pantalla recortando bordes.
  // -------------------------------------------------------------------------
  const FIT_MODES = [
    { id: "contain", label: "AJUSTAR", hint: "Ajustar imagen: respeta el formato original (puede dejar barras)" },
    { id: "cover", label: "RELLENAR", hint: "Rellenar pantalla: ocupa todo el ancho recortando arriba y abajo" },
    { id: "fill", label: "ESTIRAR", hint: "Estirar imagen: ocupa toda la pantalla deformando el formato" }
  ];
  const FIT_STORAGE_KEY = "xuper_fit_mode_v1";
  let fitBadgeTimer = null;

  function getFitModeIndex() {
    try {
      const saved = localStorage.getItem(FIT_STORAGE_KEY);
      const idx = FIT_MODES.findIndex((mode) => mode.id === saved);
      if (idx >= 0) return idx;
    } catch (e) { /* almacenamiento no disponible */ }
    return 0;
  }

  function applyFitMode(index, showBadge) {
    const mode = FIT_MODES[index] || FIT_MODES[0];
    if (dom.video) {
      dom.video.classList.toggle("fit-cover", mode.id === "cover");
      dom.video.classList.toggle("fit-fill", mode.id === "fill");
    }
    const badge = document.getElementById("osd-fit-badge");
    if (badge) {
      badge.textContent = mode.label;
      if (showBadge) {
        badge.classList.remove("hidden");
        if (fitBadgeTimer) clearTimeout(fitBadgeTimer);
        fitBadgeTimer = setTimeout(() => badge.classList.add("hidden"), 2200);
      }
    }
    const btn = document.getElementById("btn-fit-mode");
    if (btn) btn.title = mode.hint;
    try { localStorage.setItem(FIT_STORAGE_KEY, mode.id); } catch (e) { /* ignore */ }
    return mode;
  }

  function cycleFitMode() {
    applyFitMode((getFitModeIndex() + 1) % FIT_MODES.length, true);
    showOsdTemporarily();
  }

  function requestPlayerOrientation(orientation) {
    const capacitor = window.Capacitor;
    const isNativeApp = !!(
      capacitor &&
      typeof capacitor.isNativePlatform === 'function' &&
      capacitor.isNativePlatform()
    );
    const nativePlugin = isNativeApp && capacitor.Plugins && capacitor.Plugins.XuperUpdater;

    if (nativePlugin && typeof nativePlugin.setPlayerOrientation === 'function') {
      try {
        const operation = nativePlugin.setPlayerOrientation({ orientation });
        if (operation && typeof operation.catch === 'function') operation.catch(() => {});
        return;
      } catch (_) {}
    }

    const screenOrientation = window.screen && window.screen.orientation;
    if (orientation === 'landscape' && screenOrientation && typeof screenOrientation.lock === 'function') {
      const operation = screenOrientation.lock('landscape');
      if (operation && typeof operation.catch === 'function') operation.catch(() => {});
    } else if (orientation !== 'landscape' && screenOrientation && typeof screenOrientation.unlock === 'function') {
      try { screenOrientation.unlock(); } catch (_) {}
    }
  }

  function openPlayer(globalIndex) {
    if (globalIndex < 0 || globalIndex >= state.filteredChannels.length) return;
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
      };
    }
    dom.playerOverlay.classList.remove("hidden");
    dom.playerOverlay.setAttribute("aria-hidden", "false");
    requestPlayerOrientation('landscape');
    playChannelAtGlobalIndex(globalIndex, state.corsMode === "always");
  }

  function suggestNextTitle(watchedItem, watchedSeconds) {
    if (!watchedItem || watchedSeconds < 90 || !Array.isArray(state.allChannels)) return;
    const today = new Date().toISOString().slice(0, 10);
    const promptKey = `xuper-recommendation-prompt:${today}`;
    try {
      if (localStorage.getItem(promptKey)) return;
    } catch (e) {}

    const watchedGenres = new Set(Array.isArray(watchedItem.genres) ? watchedItem.genres : []);
    const candidates = state.allChannels
      .filter((item) => item.isVod && item.id !== watchedItem.id && (item.poster || item.backdrop))
      .map((item) => {
        const matchingGenres = (Array.isArray(item.genres) ? item.genres : [])
          .filter((genre) => watchedGenres.has(genre)).length;
        const sameType = Boolean(item.isSeries) === Boolean(watchedItem.isSeries) ? 15 : 0;
        return { item, score: matchingGenres * 100 + sameType + (parseFloat(item.score) || 0) };
      })
      .sort((a, b) => b.score - a.score)[0];
    if (!candidates) return;

    try { localStorage.setItem(promptKey, candidates.item.id); } catch (e) {}
    let globalIndex = state.filteredChannels.indexOf(candidates.item);
    if (globalIndex < 0) {
      state.filteredChannels.push(candidates.item);
      globalIndex = state.filteredChannels.length - 1;
    }
    setTimeout(() => openDetailModal(candidates.item, globalIndex), 250);
  }

  async function playChannelAtGlobalIndex(globalIndex, forceProxy) {
    const channel = state.filteredChannels[globalIndex];
    if (!channel) return;

    // Si el usuario cambió de canal hacia una película del portal Xuper, resolverla dinámicamente
    if (channel.isPortalVod && !channel.url) {
      state.detailItem = channel;
      state.detailGlobalIndex = globalIndex;
      playPortalVodItem(channel);
      return;
    }

    state.vodBaseUrl = "";
    state.vodStartOffsetSec = 0;
    state.vodDurationSec = 0;

    state.currentChannelGlobalIndex = globalIndex;
    state.usingProxyForCurrentStream = Boolean(forceProxy || state.corsMode === "always");
    recordWatchedChannel(channel.id);

    // Si es uno de los 1,035 canales en vivo del .exe (channelCode) y aún no tiene URL resuelta, resolverla en vivo
    if (channel.isPortalLive && channel.channelCode && !channel.url) {
      dom.osdChannelNumber.textContent = channel.number || String(globalIndex + 1).padStart(2, "0");
      dom.osdChannelTitle.textContent = channel.name;
      dom.osdChannelGroup.innerHTML = `${escapeHtml(channel.group || "TV en Vivo")} • <span>XUPER LIVE HD</span>`;
      if (dom.osdLiveBadge) dom.osdLiveBadge.textContent = "● EN DIRECTO";
      updateOsdFavoriteButton(channel.id);
      dom.playerError.classList.add("hidden");
      showLoading(`Sintonizando canal "${channel.name}"...`);
      showOsdTemporarily();
      setFocus("player", 0);

      try {
        const res = await callLocalXuperService("resolveLive", { channelCode: channel.channelCode });
        if (!res || !res.returnValue || (!res.proxyPath && !res.url)) {
          throw new Error((res && res.errorText) || "La señal de este canal no está disponible en este momento.");
        }
        channel.url = res.proxyPath || res.url;
      } catch (err) {
        showClassifiedPlayerError(err, {
          source: channel.channelCode ? `Live (${channel.channelCode})` : channel.name,
          isLive: true,
          url: channel.url || ""
        });
        return;
      }
    }

    const streamType = detectStreamType(channel.url);
    dom.osdChannelNumber.textContent = channel.number || String(globalIndex + 1).padStart(2, "0");
    dom.osdChannelTitle.textContent = channel.name;
    dom.osdChannelGroup.innerHTML = `${escapeHtml(channel.group || "General")} • <span>${streamType.toUpperCase()}</span>`;
    if (dom.osdLiveBadge) {
      dom.osdLiveBadge.textContent = channel.isVod ? "● VOD HD" : "● EN DIRECTO";
    }
    dom.osdProxyBadge.classList.toggle("hidden", !state.usingProxyForCurrentStream);
    updateOsdFavoriteButton(channel.id);

    dom.playerError.classList.add("hidden");
    showLoading(
      state.usingProxyForCurrentStream
        ? "Conectando vía Proxy CORS HTTPS..."
        : "Iniciando reproducción HD..."
    );
    showOsdTemporarily();
    setFocus("player", 0);

    destroyHlsInstance();
    dom.video.pause();
    dom.video.removeAttribute("src");

    let targetUrl = channel.url;
    const isMixedContent = window.location.protocol === "https:" && channel.url.startsWith("http://");

    if (isMixedContent && state.corsMode === "off" && !forceProxy) {
      showPlayerError(
        "Enlace HTTP en entorno HTTPS",
        "Este canal usa http://. Selecciona 'Reintentar con Proxy CORS' para reproducirlo.",
        `URL: ${channel.url}`
      );
      return;
    }

    if (state.usingProxyForCurrentStream || (isMixedContent && state.corsMode !== "off")) {
      state.usingProxyForCurrentStream = true;
      dom.osdProxyBadge.classList.remove("hidden");
      targetUrl = buildProxiedUrl(channel.url);
    }

    if (streamType === "hls") {
      startHlsPlayback(targetUrl, channel.url);
    } else {
      startNativePlayback(targetUrl);
    }
  }

  function startHlsPlayback(effectiveUrl, originalUrl) {
    if (window.Hls && window.Hls.isSupported()) {
      const hls = new window.Hls({
        enableWorker: true,
        lowLatencyMode: false,
        startFragPrefetch: true,
        liveSyncDurationCount: 3,
        liveMaxLatencyDurationCount: 10,
        maxBufferLength: 30,
        maxMaxBufferLength: 60,
        backBufferLength: 30,
        fragLoadingMaxRetry: 6,
        manifestLoadingTimeOut: 14000,
        levelLoadingTimeOut: 14000
      });

      state.hlsInstance = hls;
      hls.loadSource(effectiveUrl);
      hls.attachMedia(dom.video);

      hls.on(window.Hls.Events.MANIFEST_PARSED, () => {
        dom.video.play().catch(() => {});
      });

      let mediaRecoverAttempts = 0;
      hls.on(window.Hls.Events.ERROR, (_event, data) => {
        if (!data.fatal) return;

        const httpStatus = (data.response && Number(data.response.code)) || 0;
        const statusText = (data.response && data.response.text) || "";
        const hlsDetail = [
          data.details || data.type || "HLS_ERROR",
          httpStatus ? `HTTP ${httpStatus}${statusText ? ` ${statusText}` : ""}` : "",
          data.reason || ""
        ].filter(Boolean).join(" · ");

        switch (data.type) {
          case window.Hls.ErrorTypes.NETWORK_ERROR:
            if (state.corsMode === "auto" && !state.usingProxyForCurrentStream && httpStatus !== 451 && httpStatus !== 404) {
              playChannelAtGlobalIndex(state.currentChannelGlobalIndex, true);
              return;
            }
            showClassifiedPlayerError(hlsDetail, {
              source: "HLS",
              hlsType: data.type,
              hlsDetails: data.details,
              httpStatus,
              url: originalUrl,
              isLive: isCurrentStreamLive(),
              isVod: !isCurrentStreamLive(),
              allowProxy: true
            });
            break;
          case window.Hls.ErrorTypes.MEDIA_ERROR:
            if (mediaRecoverAttempts < 1) {
              mediaRecoverAttempts += 1;
              hls.recoverMediaError();
              return;
            }
            showClassifiedPlayerError(hlsDetail, {
              source: "HLS",
              hlsType: data.type,
              hlsDetails: data.details || "MEDIA_ERROR",
              url: originalUrl,
              isLive: isCurrentStreamLive(),
              isVod: !isCurrentStreamLive()
            });
            break;
          default:
            showClassifiedPlayerError(hlsDetail, {
              source: "HLS",
              hlsType: data.type,
              hlsDetails: data.details || "FATAL_ERROR",
              url: originalUrl,
              isLive: isCurrentStreamLive(),
              isVod: !isCurrentStreamLive()
            });
            break;
        }
      });
    } else if (dom.video.canPlayType("application/vnd.apple.mpegurl")) {
      startNativePlayback(effectiveUrl);
    } else {
      showClassifiedPlayerError("El navegador no soporta streams HLS (.m3u8).", {
        source: "HLS",
        forceCategory: "incompatible_format",
        url: originalUrl,
        isLive: isCurrentStreamLive(),
        isVod: !isCurrentStreamLive()
      });
    }
  }

  function startNativePlayback(url) {
    dom.video.src = url;
    dom.video.play().catch(() => {});
  }

  function parseDurationToSeconds(val) {
    if (typeof val === "number" && Number.isFinite(val) && val > 0) return val;
    const str = String(val || "").trim();
    if (!str) return 0;
    if (/^\d+$/.test(str)) return Number(str);
    const minMatch = str.match(/(\d+)\s*min/i);
    if (minMatch) return Number(minMatch[1]) * 60;
    const hm = str.match(/(\d+)\s*h\s*(\d+)?\s*m?/i);
    if (hm) return Number(hm[1]) * 3600 + (Number(hm[2] || 0) * 60);
    const parts = str.split(":").map(Number);
    if (parts.length === 3 && parts.every(Number.isFinite)) return parts[0] * 3600 + parts[1] * 60 + parts[2];
    if (parts.length === 2 && parts.every(Number.isFinite)) return parts[0] * 60 + parts[1];
    return 0;
  }

  function formatMediaTime(seconds) {
    if (!Number.isFinite(seconds) || seconds < 0) return "00:00";
    const s = Math.floor(seconds);
    const hrs = Math.floor(s / 3600);
    const mins = Math.floor((s % 3600) / 60);
    const secs = s % 60;
    const pad = (n) => String(n).padStart(2, "0");
    return hrs > 0 ? `${hrs}:${pad(mins)}:${pad(secs)}` : `${pad(mins)}:${pad(secs)}`;
  }

  function isCurrentStreamLive() {
    if (state.currentPlaybackContext) return false;
    const ch = state.filteredChannels && state.filteredChannels[state.currentChannelGlobalIndex];
    return Boolean(ch && !ch.isVod);
  }

  function getEffectiveVodDuration() {
    if (isCurrentStreamLive()) return 0;
    if (state.vodDurationSec > 0) return state.vodDurationSec;
    if (state.vodBaseUrl && state.vodBaseUrl.includes("/s/")) return 7200;
    const d = dom.video ? dom.video.duration : 0;
    return Number.isFinite(d) && d > 0 && d < 86400 ? d : 0;
  }

  function getEffectiveVodCurrentTime() {
    const offset = state.vodStartOffsetSec || 0;
    return offset + (dom.video ? (dom.video.currentTime || 0) : 0);
  }

  function seekToVodSecond(targetSec) {
    if (!dom.video) return;
    const knownDur = state.vodDurationSec > 0 ? state.vodDurationSec : 0;
    const clamped = knownDur > 0 ? Math.max(0, Math.min(knownDur - 1, targetSec)) : Math.max(0, targetSec);

    if (state.vodBaseUrl && state.vodBaseUrl.includes("/s/")) {
      const rel = clamped - (state.vodStartOffsetSec || 0);
      const vidDur = dom.video.duration;
      if (rel >= 0 && Number.isFinite(vidDur) && rel < vidDur - 1) {
        dom.video.currentTime = rel;
        updatePlayerProgressUI();
        return;
      }
      state.vodStartOffsetSec = Math.floor(clamped);
      const sep = state.vodBaseUrl.includes("?") ? "&" : "?";
      const seekUrl = `${state.vodBaseUrl}${sep}start=${state.vodStartOffsetSec}`;
      showLoading(`Saltando a ${formatMediaTime(state.vodStartOffsetSec)}...`);
      destroyHlsInstance();
      dom.video.pause();
      dom.video.src = seekUrl;
      dom.video.load();
      dom.video.play().catch(() => {});
      updatePlayerProgressUI();
      return;
    }

    if (Number.isFinite(dom.video.duration) && dom.video.duration > 0) {
      dom.video.currentTime = clamped;
      updatePlayerProgressUI();
    }
  }

  function updatePlayerProgressUI() {
    if (!dom.video) return;
    const isLive = isCurrentStreamLive();
    if (dom.playerOverlay) {
      dom.playerOverlay.classList.toggle("is-live-mode", isLive);
      dom.playerOverlay.classList.toggle("is-vod-mode", !isLive);
    }
    const cur = getEffectiveVodCurrentTime();
    const dur = getEffectiveVodDuration();
    const isVodFinite = !isLive && dur > 0;
    if (dom.playerTimeCurrent) {
      dom.playerTimeCurrent.textContent = isLive ? "● EN VIVO" : formatMediaTime(cur);
    }
    if (dom.playerTimeTotal) {
      if (isLive) {
        dom.playerTimeTotal.textContent = "DIRECTO";
      } else if (state.vodBaseUrl && state.vodBaseUrl.includes("/s/") && !(state.vodDurationSec > 0)) {
        dom.playerTimeTotal.textContent = "VOD HD";
      } else {
        dom.playerTimeTotal.textContent = isVodFinite ? formatMediaTime(dur) : "EN VIVO";
      }
    }
    const pct = isVodFinite ? Math.max(0, Math.min(100, (cur / dur) * 100)) : 100;
    if (dom.playerProgressFill) {
      dom.playerProgressFill.style.width = `${pct.toFixed(2)}%`;
    }
    if (dom.playerSeek && !state.isDraggingSeek) {
      dom.playerSeek.value = pct.toFixed(1);
      dom.playerSeek.disabled = !isVodFinite;
    }
  }

  function setPlayPauseIcon(isPlaying) {
    if (!dom.btnPlayPause) return;
    dom.btnPlayPause.innerHTML = isPlaying
      ? '<svg class="ui-svg" viewBox="0 0 24 24"><path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z"/></svg>'
      : '<svg class="ui-svg" viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>';
  }

  function setMuteIcon(isMuted) {
    if (!dom.btnPlayerMute) return;
    dom.btnPlayerMute.innerHTML = isMuted
      ? '<svg class="ui-svg" viewBox="0 0 24 24"><path d="M16.5 12A4.5 4.5 0 0 0 14 7.97v2.21l2.45 2.45c.03-.2.05-.41.05-.63zm2.5 0c0 .94-.2 1.82-.54 2.64l1.51 1.51C20.63 14.91 21 13.5 21 12c0-4.28-2.99-7.86-7-8.77v2.06c2.89.86 5 3.54 5 6.71zM4.27 3L3 4.27 7.73 9H3v6h4l5 5v-6.73l4.25 4.25c-.67.52-1.42.93-2.25 1.18v2.06c1.38-.31 2.63-.95 3.69-1.81L19.73 21 21 19.73l-9-9L4.27 3zM12 4L9.91 6.09 12 8.18V4z"/></svg>'
      : '<svg class="ui-svg" viewBox="0 0 24 24"><path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3A4.5 4.5 0 0 0 14 7.97v8.05c1.48-.73 2.5-2.25 2.5-4.02z"/></svg>';
  }

  let lastProgressSaveMs = 0;
  function savePlaybackProgress(force = false) {
    const ctx = state.currentPlaybackContext;
    if (!ctx || !ctx.item || !dom.video) return;
    const now = Date.now();
    if (!force && now - lastProgressSaveMs < 4000) return;
    const cur = Math.floor(getEffectiveVodCurrentTime());
    const dur = Math.floor(getEffectiveVodDuration());
    if (!Number.isFinite(cur) || cur < 5) return;
    lastProgressSaveMs = now;

    if (!state.playbackProgress) state.playbackProgress = {};
    const entry = {
      timeSec: cur,
      durationSec: dur > 0 ? dur : 0,
      episodeId: ctx.isSeries ? ctx.contentId : null,
      episodeLabel: ctx.episodeLabel || "",
      seriesId: ctx.seriesId || null,
      seasonIdx: ctx.seasonIdx || 0,
      epIdx: ctx.epIdx || 0,
      updatedAt: now
    };
    if (dur > 60 && cur >= dur - 20) {
      delete state.playbackProgress[ctx.item.id];
      if (ctx.contentId) delete state.playbackProgress[ctx.contentId];
    } else {
      state.playbackProgress[ctx.item.id] = entry;
      if (ctx.contentId) state.playbackProgress[ctx.contentId] = entry;
    }
    try {
      localStorage.setItem("xuper_vidaa_progress_v1", JSON.stringify(state.playbackProgress));
    } catch (e) {}
    if (typeof window.syncProfileToCloud === "function") window.syncProfileToCloud();
    if (window.xuperCloud) window.xuperCloud.recordEvent(ctx.item, cur >= dur - 20 && dur > 60 ? "completed" : "progress", cur, dur);
  }

  function clearPlaybackProgress(ctx) {
    if (!ctx || !state.playbackProgress) return;
    if (ctx.item && ctx.item.id) delete state.playbackProgress[ctx.item.id];
    if (ctx.contentId) {
      delete state.playbackProgress[ctx.contentId];
      if (ctx.isSeries) {
        if (!state.watchedEpisodes) state.watchedEpisodes = {};
        state.watchedEpisodes[ctx.contentId] = true;
        try {
          localStorage.setItem("xuper_vidaa_watched_eps_v1", JSON.stringify(state.watchedEpisodes));
        } catch (e) {}
      }
    }
    try {
      localStorage.setItem("xuper_vidaa_progress_v1", JSON.stringify(state.playbackProgress));
    } catch (e) {}
    if (typeof window.syncProfileToCloud === "function") window.syncProfileToCloud();
  }

  function applyPendingResumeIfAny() {
    if (!(state.pendingResumeSec > 10) || !dom.video) return;
    const targetSec = state.pendingResumeSec;
    state.pendingResumeSec = 0;
    if (state.vodBaseUrl && state.vodBaseUrl.includes("/s/")) {
      seekToVodSecond(targetSec);
    } else {
      try {
        dom.video.currentTime = targetSec;
      } catch (e) {}
    }
  }

  function tryAutoPlayNextEpisode() {
    const ctx = state.currentPlaybackContext;
    if (!ctx || !ctx.isSeries || !Array.isArray(state.detailSeasons) || state.detailSeasons.length === 0) return false;
    const sIdx = ctx.seasonIdx || 0;
    const season = state.detailSeasons[sIdx];
    const eps = (season && Array.isArray(season.episodes)) ? season.episodes : [];
    const nextIdx = (ctx.epIdx || 0) + 1;

    if (nextIdx < eps.length) {
      const nextEp = eps[nextIdx];
      const epNum = nextEp.number || nextEp.episodeNumber || nextIdx + 1;
      const epId = nextEp.id || nextEp.contentId || nextEp.episodeUrl;
      showLoading(`Reproduciendo siguiente episodio (Ep. ${epNum})...`);
      playPortalVodItem(ctx.item, epId, `T${season.seasonNumber || sIdx + 1} • Ep. ${epNum}`, season.id);
      return true;
    }
    const nextSeason = state.detailSeasons[sIdx + 1];
    if (nextSeason && Array.isArray(nextSeason.episodes) && nextSeason.episodes.length > 0) {
      state.detailSelectedSeasonIdx = sIdx + 1;
      const nextEp = nextSeason.episodes[0];
      const epNum = nextEp.number || nextEp.episodeNumber || 1;
      const epId = nextEp.id || nextEp.contentId || nextEp.episodeUrl;
      showLoading(`Reproduciendo Temporada ${nextSeason.seasonNumber || sIdx + 2} • Ep. ${epNum}...`);
      playPortalVodItem(ctx.item, epId, `T${nextSeason.seasonNumber || sIdx + 2} • Ep. ${epNum}`, nextSeason.id);
      return true;
    }
    return false;
  }

  function setupVideoEvents() {
    let waitingTimer = null;
    const clearWaitingTimer = () => {
      if (waitingTimer) {
        clearTimeout(waitingTimer);
        waitingTimer = null;
      }
    };
    dom.video.addEventListener("playing", () => {
      clearWaitingTimer();
      hideLoading();
      setPlayPauseIcon(true);
      applyPendingResumeIfAny();
      updatePlayerProgressUI();
    });
    dom.video.addEventListener("pause", () => {
      clearWaitingTimer();
      setPlayPauseIcon(false);
      savePlaybackProgress(true);
    });
    dom.video.addEventListener("timeupdate", () => {
      updatePlayerProgressUI();
      savePlaybackProgress(false);
    });
    dom.video.addEventListener("durationchange", updatePlayerProgressUI);
    dom.video.addEventListener("loadedmetadata", () => {
      applyPendingResumeIfAny();
      updatePlayerProgressUI();
    });
    dom.video.addEventListener("ended", () => {
      const ctx = state.currentPlaybackContext;
      clearPlaybackProgress(ctx);
      if (!tryAutoPlayNextEpisode()) {
        setPlayPauseIcon(false);
      }
    });
    if (dom.playerSeek) {
      dom.playerSeek.addEventListener("input", () => {
        state.isDraggingSeek = true;
        const dur = getEffectiveVodDuration();
        if (dur > 0) {
          const pct = Number(dom.playerSeek.value) || 0;
          const previewSec = (pct / 100) * dur;
          if (dom.playerTimeCurrent) dom.playerTimeCurrent.textContent = formatMediaTime(previewSec);
          if (dom.playerProgressFill) dom.playerProgressFill.style.width = `${pct.toFixed(2)}%`;
        }
      });
      dom.playerSeek.addEventListener("change", () => {
        state.isDraggingSeek = false;
        const dur = getEffectiveVodDuration();
        if (dur > 0) {
          const pct = Number(dom.playerSeek.value) || 0;
          seekToVodSecond((pct / 100) * dur);
        }
      });
    }
    dom.video.addEventListener("waiting", () => {
      clearWaitingTimer();
      waitingTimer = setTimeout(() => {
        if (!dom.video.paused && dom.video.readyState < 3) {
          showLoading("Cargando buffer de video...");
        }
      }, 800);
    });
    dom.video.addEventListener("canplay", () => {
      clearWaitingTimer();
      hideLoading();
    });
    dom.video.addEventListener("error", () => {
      if (state.hlsInstance) return;
      if (dom.playerOverlay.classList.contains("hidden")) return;
      if (!dom.video.getAttribute("src")) return;
      const currentCh = state.filteredChannels[state.currentChannelGlobalIndex];
      const mediaErr = dom.video.error;
      const mediaErrCode = mediaErr ? Number(mediaErr.code) : 0;
      const mediaErrLabels = {
        1: "MEDIA_ERR_ABORTED (reproducción interrumpida)",
        2: "MEDIA_ERR_NETWORK (error de red al descargar el flujo)",
        3: "MEDIA_ERR_DECODE (códec o archivo dañado/incompatible)",
        4: "MEDIA_ERR_SRC_NOT_SUPPORTED (formato o contenedor no soportado)"
      };
      const rawDetail = (mediaErr && mediaErr.message)
        ? `${mediaErrLabels[mediaErrCode] || "Error nativo"}: ${mediaErr.message}`
        : (mediaErrLabels[mediaErrCode] || "Error nativo de <video>");
      showClassifiedPlayerError(rawDetail, {
        source: currentCh ? currentCh.name : "Video nativo",
        mediaErrorCode: mediaErrCode,
        url: dom.video.getAttribute("src") || (currentCh && currentCh.url) || "",
        isLive: isCurrentStreamLive(),
        isVod: !isCurrentStreamLive(),
        allowProxy: mediaErrCode === 2
      });
    });
  }

  function destroyHlsInstance() {
    if (state.hlsInstance) {
      try {
        state.hlsInstance.destroy();
      } catch (e) {}
      state.hlsInstance = null;
    }
  }

  function showLoading(message) {
    dom.loadingText.textContent = message || "Cargando...";
    const ch = state.currentChannel || state.currentVodItem;
    const bgUrl = ch && (ch.backdrop || ch.poster || ch.logo);
    if (bgUrl) {
      dom.playerLoading.style.setProperty("--loading-bg", `url("${bgUrl}")`);
    } else {
      dom.playerLoading.style.removeProperty("--loading-bg");
    }
    dom.playerLoading.classList.remove("hidden");
  }

  function hideLoading() {
    dom.playerLoading.classList.add("hidden");
  }

  function classifyPlaybackError(errOrDetail, context = {}) {
    const rawMessage = String(
      (errOrDetail && typeof errOrDetail === "object" && (errOrDetail.message || errOrDetail.errorText))
        ? (errOrDetail.message || errOrDetail.errorText)
        : (errOrDetail || "")
    ).trim();
    const httpStatus = Number(context.httpStatus || 0);
    const mediaCode = Number(context.mediaErrorCode || 0);
    const hlsDetails = String(context.hlsDetails || "");
    const combined = `${rawMessage} ${hlsDetails}`.trim();

    const isRegionBlocked =
      context.forceCategory === "region_blocked" ||
      httpStatus === 451 ||
      /portal100024|no está disponible en tu región|rechazó la activación desde la región|bloqueo por país|geo[- ]?block|region[- ]?block|not available in your (region|country)|所在区域|黑名单/i.test(combined);

    const isIncompatibleFormat =
      !isRegionBlocked && (
        context.forceCategory === "incompatible_format" ||
        mediaCode === 3 ||
        mediaCode === 4 ||
        Boolean(context.hlsType && window.Hls && window.Hls.ErrorTypes && context.hlsType === window.Hls.ErrorTypes.MEDIA_ERROR) ||
        /manifestIncompatibleCodecsError|bufferAddCodecError|fragParsingError|MEDIA_ERR_DECODE|MEDIA_ERR_SRC_NOT_SUPPORTED|no soportado|formato.*incompatible|códec|codec|hevc|h\.?265|unsupported/i.test(combined)
      );

    const providerLine = rawMessage || hlsDetails || "Sin respuesta del proveedor.";
    const sourcePrefix = context.source ? `[${context.source}] ` : "";

    if (isRegionBlocked) {
      return {
        category: "region_blocked",
        badge: "BLOQUEO REGIONAL",
        title: "Bloqueo regional del proveedor",
        message: "El proveedor rechazó la reproducción desde la región del servidor. Cambiar de perfil o activar el proxy CORS no modifica esta restricción.",
        technicalDetail: `${sourcePrefix}${providerLine}`,
        hideProxyRetry: true,
        hideNextSignal: Boolean(context.isVod)
      };
    }

    if (isIncompatibleFormat) {
      return {
        category: "incompatible_format",
        badge: "FORMATO INCOMPATIBLE",
        title: "Formato o códec incompatible",
        message: "Este navegador o dispositivo no pudo decodificar el formato de video o audio de esta señal.",
        technicalDetail: `${sourcePrefix}${providerLine}`,
        hideProxyRetry: true,
        hideNextSignal: false
      };
    }

    return {
      category: "source_down",
      badge: "FUENTE CAÍDA",
      title: context.isLive ? "Fuente caída o sin respuesta" : "Fuente no disponible",
      message: "El proveedor no respondió o el enlace dejó de estar activo. Puedes reintentar o probar con otro título o señal.",
      technicalDetail: `${sourcePrefix}${providerLine}`,
      hideProxyRetry: Boolean(context.isVod && !context.allowProxy),
      hideNextSignal: false
    };
  }

  function showClassifiedPlayerError(errOrDetail, context = {}) {
    const info = classifyPlaybackError(errOrDetail, context);
    showPlayerError(info.title, info.message, info.technicalDetail, {
      badge: info.badge,
      category: info.category,
      hideProxyRetry: info.hideProxyRetry,
      hideNextSignal: info.hideNextSignal
    });
    return info;
  }

  window.classifyPlaybackError = classifyPlaybackError;
  window.showClassifiedPlayerError = showClassifiedPlayerError;

  function focusDefaultPlayerControl() {
    const items = getZoneElements("player");
    if (!items.length) return;
    const playIdx = items.findIndex((el) => el.dataset.action === "toggle-play");
    setFocus("player", playIdx >= 0 ? playIdx : 0);
  }
  window.focusDefaultPlayerControl = focusDefaultPlayerControl;

  function showPlayerError(title, message, technicalDetail, options = {}) {
    hideLoading();
    destroyHlsInstance();
    dom.video.pause();

    dom.playerError.querySelectorAll('.error-actions [data-action]').forEach((button) => {
      button.hidden = false;
    });
    const badgeEl = dom.playerError.querySelector('.error-badge-tag');
    if (badgeEl) {
      badgeEl.textContent = options.badge || "SEÑAL NO DISPONIBLE";
      badgeEl.dataset.errorCategory = options.category || "source_down";
    }
    const proxyRetry = dom.playerError.querySelector('[data-action="retry-with-proxy"]');
    const nextSignal = dom.playerError.querySelector('[data-action="next-channel-error"]');
    if (proxyRetry && options.hideProxyRetry) proxyRetry.hidden = true;
    if (nextSignal && options.hideNextSignal) nextSignal.hidden = true;

    dom.errorTitle.textContent = title;
    dom.errorMessage.textContent = message;
    dom.errorTechnical.textContent = technicalDetail || "";
    dom.playerError.classList.remove("hidden");
    setFocus("error", 0);
  }

  function showOsdTemporarily() {
    state.isOsdVisible = true;
    dom.playerOsd.classList.remove("osd-hidden");
    if (state.osdTimer) clearTimeout(state.osdTimer);
    state.osdTimer = setTimeout(() => {
      const isHoveringButtons = dom.playerOsd.querySelector(".player-btn:hover");
      const isLoading = !dom.playerLoading.classList.contains("hidden");
      if (state.activeZone === "player" && !dom.video.paused && !isHoveringButtons && !isLoading) {
        state.isOsdVisible = false;
        dom.playerOsd.classList.add("osd-hidden");
      } else if (state.activeZone === "player") {
        showOsdTemporarily();
      }
    }, 8000);
  }

  function handlePlayerNavigation({ isLeft, isRight, isUp, isDown, isEnter }) {
    const items = getZoneElements("player");
    if (items.length === 0) return;
    let idx = items.indexOf(document.activeElement);
    if (idx < 0) idx = Math.max(0, Math.min(state.focusIndex.player || 0, items.length - 1));
    const isLive = isCurrentStreamLive();
    const backIdx = items.findIndex((el) => el.dataset.action === "close-player");
    const playIdx = items.findIndex((el) => el.dataset.action === "toggle-play");

    if (!state.isOsdVisible) {
      showOsdTemporarily();
      if (isLive && isUp) {
        changeChannelRelative(1);
        return;
      }
      if (isLive && isDown) {
        changeChannelRelative(-1);
        return;
      }
      setFocus("player", playIdx >= 0 ? playIdx : 0);
      return;
    }

    showOsdTemporarily();

    if (isLeft && idx > 0) {
      setFocus("player", idx - 1);
    } else if (isRight && idx < items.length - 1) {
      setFocus("player", idx + 1);
    } else if (isUp) {
      if (backIdx >= 0 && idx !== backIdx) {
        setFocus("player", backIdx);
      } else if (isLive) {
        changeChannelRelative(1);
      }
    } else if (isDown) {
      if (backIdx >= 0 && idx === backIdx) {
        setFocus("player", playIdx >= 0 ? playIdx : Math.min(1, items.length - 1));
      } else if (isLive) {
        changeChannelRelative(-1);
      }
    } else if (isEnter) {
      const btn = items[idx];
      if (btn) executePlayerAction(btn.dataset.action);
    }
  }

  function handleErrorNavigation({ isLeft, isRight, isUp, isDown, isEnter }) {
    const items = getZoneElements("error");
    if (items.length === 0) return;
    let idx = items.indexOf(document.activeElement);
    if (idx < 0) idx = Math.max(0, Math.min(state.focusIndex.error || 0, items.length - 1));

    if ((isLeft || isUp) && idx > 0) setFocus("error", idx - 1);
    else if ((isRight || isDown) && idx < items.length - 1) setFocus("error", idx + 1);
    else if (isEnter) {
      const btn = items[idx];
      if (btn) executeErrorAction(btn.dataset.action);
    }
  }

  function executeErrorAction(action) {
    if (action === "retry-stream") playChannelAtGlobalIndex(state.currentChannelGlobalIndex, false);
    else if (action === "retry-with-proxy") playChannelAtGlobalIndex(state.currentChannelGlobalIndex, true);
    else if (action === "next-channel-error") changeChannelRelative(1);
    else if (action === "close-player") closePlayer();
  }

  function executePlayerAction(action) {
    switch (action) {
      case "toggle-play":
        if (dom.video.paused) dom.video.play().catch(() => {});
        else dom.video.pause();
        break;
      case "seek-back-60":
        seekToVodSecond(getEffectiveVodCurrentTime() - 60);
        break;
      case "seek-back":
        seekToVodSecond(getEffectiveVodCurrentTime() - 10);
        break;
      case "seek-forward":
        seekToVodSecond(getEffectiveVodCurrentTime() + 10);
        break;
      case "seek-forward-60":
        seekToVodSecond(getEffectiveVodCurrentTime() + 60);
        break;
      case "toggle-mute":
        dom.video.muted = !dom.video.muted;
        setMuteIcon(dom.video.muted);
        break;
      case "prev-channel":
        changeChannelRelative(-1);
        break;
      case "next-channel":
        changeChannelRelative(1);
        break;
      case "toggle-favorite": {
        const ch = state.filteredChannels[state.currentChannelGlobalIndex];
        if (ch) {
          toggleChannelFavorite(ch.id);
          updateOsdFavoriteButton(ch.id);
        }
        break;
      }
      case "force-proxy-current":
        playChannelAtGlobalIndex(state.currentChannelGlobalIndex, !state.usingProxyForCurrentStream);
        break;
      case "cycle-fit":
        cycleFitMode();
        break;
      case "toggle-fullscreen":
        toggleFullscreen();
        break;
      case "close-player":
        closePlayer();
        break;
    }
  }

  function changeChannelRelative(delta) {
    const total = state.filteredChannels.length;
    if (total <= 1) return;
    const nextGlobalIndex = (state.currentChannelGlobalIndex + delta + total) % total;
    playChannelAtGlobalIndex(nextGlobalIndex, state.corsMode === "always");
  }

  function toggleChannelFavorite(channelId) {
    const idx = state.favorites.indexOf(channelId);
    if (idx >= 0) state.favorites.splice(idx, 1);
    else state.favorites.push(channelId);
    saveFavorites();
  }

  function updateOsdFavoriteButton(channelId) {
    if (!dom.btnFavToggle) return;
    const isFav = state.favorites.includes(channelId);
    dom.btnFavToggle.classList.toggle("is-fav", isFav);
    dom.btnFavToggle.setAttribute("title", isFav ? "Quitar de Favoritos" : "Agregar a Favoritos");
    dom.btnFavToggle.innerHTML = `<svg class="ui-svg" viewBox="0 0 24 24"><path d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z"/></svg>`;
  }

  function toggleFullscreen() {
    const elem = dom.playerOverlay;
    const isNativeApp = !!(
      window.Capacitor &&
      typeof window.Capacitor.isNativePlatform === 'function' &&
      window.Capacitor.isNativePlatform()
    );

    if (isNativeApp) {
      const entering = !elem.classList.contains('is-player-fullscreen');
      elem.classList.toggle('is-player-fullscreen', entering);
      requestPlayerOrientation('landscape');
      return;
    }

    if (!document.fullscreenElement) {
      if (elem.requestFullscreen) elem.requestFullscreen().catch(() => {});
      else if (elem.webkitRequestFullscreen) elem.webkitRequestFullscreen();
    } else if (document.exitFullscreen) {
      document.exitFullscreen().catch(() => {});
    }
  }

  function closeVodEmbedPlayer() {
    const frame = document.getElementById("vod-embed-frame");
    if (frame && frame.parentNode) frame.parentNode.removeChild(frame);
    const bar = document.getElementById("vod-embed-bar");
    if (bar && bar.parentNode) bar.parentNode.removeChild(bar);
    if (dom.video) dom.video.classList.remove("hidden");
    if (dom.playerOsd) dom.playerOsd.classList.remove("hidden");
  }

  function formatEmbedServerLabel(entry, idx) {
    const raw = String((entry && entry.label) || "").trim();
    const langMatch = raw.match(/\b(latino|español|castellano|sub(?:\s*español)?|ingl[eé]s|dual)\b/i);
    const qualMatch = raw.match(/\b(4k|uhd|full\s*hd|1080p|720p|hd)\b/i);
    const lang = langMatch ? langMatch[1] : "Latino";
    const qual = qualMatch ? qualMatch[1].replace(/full\s*hd/i, "HD").toUpperCase() : "HD";
    return `Servidor ${idx + 1} · ${lang.charAt(0).toUpperCase() + lang.slice(1).toLowerCase()} ${qual}`;
  }

  function hasNextSeriesEpisode() {
    const ctx = state.currentPlaybackContext;
    if (!ctx || !ctx.isSeries || !Array.isArray(state.detailSeasons) || state.detailSeasons.length === 0) return false;
    const sIdx = ctx.seasonIdx || 0;
    const season = state.detailSeasons[sIdx];
    const eps = (season && Array.isArray(season.episodes)) ? season.episodes : [];
    if ((ctx.epIdx || 0) + 1 < eps.length) return true;
    const nextSeason = state.detailSeasons[sIdx + 1];
    return Boolean(nextSeason && Array.isArray(nextSeason.episodes) && nextSeason.episodes.length > 0);
  }

  function openVodEmbedPlayer(embedUrl, embeds, title) {
    hideLoading();
    destroyHlsInstance();
    closeVodEmbedPlayer();
    if (dom.video) {
      dom.video.pause();
      dom.video.removeAttribute("src");
      dom.video.classList.add("hidden");
    }
    if (dom.playerError) dom.playerError.classList.add("hidden");
    if (dom.playerOsd) dom.playerOsd.classList.add("hidden");

    const list = Array.isArray(embeds) && embeds.length > 0
      ? embeds
      : [{ url: embedUrl, label: "Latino · HD" }];

    const bar = document.createElement("div");
    bar.id = "vod-embed-bar";
    bar.className = "vod-embed-bar";

    const leftGroup = document.createElement("div");
    leftGroup.className = "vod-embed-left";

    const backBtn = document.createElement("button");
    backBtn.type = "button";
    backBtn.className = "vod-embed-btn vod-embed-back";
    backBtn.setAttribute("aria-label", "Volver");
    backBtn.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z"/></svg><span>Volver</span>`;
    backBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      closePlayer();
    });
    leftGroup.appendChild(backBtn);

    const rawTitle = String(title || "Reproduciendo VOD").trim();
    const epMatch = rawTitle.match(/\s*\((T\d+\s*•\s*Ep\.\s*\d+|Ep\.\s*\d+)\)\s*$/i);
    const mainTitle = epMatch ? rawTitle.slice(0, epMatch.index).trim() : rawTitle;
    const epBadgeText = epMatch ? epMatch[1] : "";

    const titleWrap = document.createElement("div");
    titleWrap.className = "vod-embed-title-wrap";
    const titleEl = document.createElement("span");
    titleEl.className = "vod-embed-title";
    titleEl.textContent = mainTitle;
    titleWrap.appendChild(titleEl);
    if (epBadgeText) {
      const epPill = document.createElement("span");
      epPill.className = "vod-embed-ep-pill";
      epPill.textContent = epBadgeText;
      titleWrap.appendChild(epPill);
    }
    leftGroup.appendChild(titleWrap);
    bar.appendChild(leftGroup);

    const rightGroup = document.createElement("div");
    rightGroup.className = "vod-embed-right";

    const serversWrap = document.createElement("div");
    serversWrap.className = "vod-embed-servers";
    serversWrap.setAttribute("role", "tablist");
    serversWrap.setAttribute("aria-label", "Servidores de video");

    const frame = document.createElement("iframe");
    frame.id = "vod-embed-frame";
    frame.className = "vod-embed-frame";
    frame.setAttribute("allowfullscreen", "true");
    frame.setAttribute("allow", "autoplay; fullscreen; encrypted-media; picture-in-picture");
    frame.setAttribute("referrerpolicy", "no-referrer-when-downgrade");
    let currentUrl = list[0].url || embedUrl;
    frame.src = currentUrl;

    list.forEach((entry, idx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.role = "tab";
      btn.className = `vod-embed-srv ${idx === 0 ? "is-active" : ""}`;
      btn.textContent = formatEmbedServerLabel(entry, idx);
      btn.title = entry.label || btn.textContent;
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        serversWrap.querySelectorAll(".vod-embed-srv").forEach((b) => b.classList.remove("is-active"));
        btn.classList.add("is-active");
        currentUrl = entry.url;
        frame.src = currentUrl;
      });
      serversWrap.appendChild(btn);
    });
    rightGroup.appendChild(serversWrap);

    if (hasNextSeriesEpisode()) {
      const nextEpBtn = document.createElement("button");
      nextEpBtn.type = "button";
      nextEpBtn.className = "vod-embed-btn vod-embed-next";
      nextEpBtn.title = "Siguiente episodio";
      nextEpBtn.innerHTML = `<span>Siguiente Ep.</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 18l8.5-6L6 6v12zM16 6v12h2V6h-2z"/></svg>`;
      nextEpBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        tryAutoPlayNextEpisode();
      });
      rightGroup.appendChild(nextEpBtn);
    }

    const reloadBtn = document.createElement("button");
    reloadBtn.type = "button";
    reloadBtn.className = "vod-embed-icon-btn";
    reloadBtn.title = "Recargar reproductor";
    reloadBtn.setAttribute("aria-label", "Recargar reproductor");
    reloadBtn.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M17.65 6.35A7.958 7.958 0 0 0 12 4c-4.42 0-7.99 3.58-7.99 8s3.57 8 7.99 8c3.73 0 6.84-2.55 7.73-6h-2.08A5.99 5.99 0 0 1 12 18c-3.31 0-6-2.69-6-6s2.69-6 6-6c1.66 0 3.14.69 4.22 1.78L13 11h7V4l-2.35 2.35z"/></svg>`;
    reloadBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      frame.src = currentUrl;
    });
    rightGroup.appendChild(reloadBtn);

    const fsBtn = document.createElement("button");
    fsBtn.type = "button";
    fsBtn.className = "vod-embed-icon-btn";
    fsBtn.title = "Pantalla completa";
    fsBtn.setAttribute("aria-label", "Pantalla completa");
    fsBtn.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 14H5v5h5v-2H7v-3zm-2-4h2V7h3V5H5v5zm12 7h-3v2h5v-5h-2v3zM14 5v2h3v3h2V5h-5z"/></svg>`;
    fsBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      toggleFullscreen();
    });
    rightGroup.appendChild(fsBtn);

    bar.appendChild(rightGroup);
    dom.playerOverlay.appendChild(bar);
    dom.playerOverlay.appendChild(frame);
  }

  window.openVodEmbedPlayer = openVodEmbedPlayer;
  window.closeVodEmbedPlayer = closeVodEmbedPlayer;

  function closePlayer() {
    dom.playerOverlay.classList.remove('is-player-fullscreen');
    requestPlayerOrientation('default');
    const watchedItem = state.currentPlaybackContext && state.currentPlaybackContext.item;
    const watchedSeconds = getEffectiveVodCurrentTime();
    savePlaybackProgress(true);
    state.currentPlaybackContext = null;
    state.pendingResumeSec = 0;
    if (state.osdTimer) clearTimeout(state.osdTimer);
    closeVodEmbedPlayer();
    destroyHlsInstance();
    dom.video.pause();
    dom.video.removeAttribute("src");

    dom.playerError.classList.add("hidden");
    dom.playerLoading.classList.add("hidden");
    dom.playerOverlay.classList.add("hidden");
    dom.playerOverlay.setAttribute("aria-hidden", "true");

    const returnState = state.catalogReturnState;
    state.catalogReturnState = null;
    if (returnState) {
      state.currentSection = returnState.currentSection;
      state.currentPage = returnState.currentPage;
      state.viewMode = returnState.viewMode;
      state.searchQuery = returnState.searchQuery;
      state.activeGenre = returnState.activeGenre;
      state.activeYear = returnState.activeYear;
      state.sortBy = returnState.sortBy;
    }

    if (state.currentSection === "tv" && !state.searchQuery) {
      playChannelInLivePreview(state.currentLivePanelIdx || 0);
      setFocus("live", state.currentLivePanelIdx || 0);
      return;
    }

    if (returnState && returnState.fromDetailModal && returnState.detailItem && typeof openDetailModal === "function") {
      const targetIdx = Number.isFinite(returnState.detailGlobalIndex) && returnState.detailGlobalIndex >= 0
        ? returnState.detailGlobalIndex
        : Math.max(0, state.currentChannelGlobalIndex);
      renderCurrentBentoPage();
      if (dom.contentScroll) dom.contentScroll.scrollTop = returnState.scrollTop || 0;
      openDetailModal(returnState.detailItem, targetIdx);
      return;
    }

    const returnGlobalIdx = Math.max(0, state.currentChannelGlobalIndex);
    renderCurrentBentoPage();
    if (returnState && dom.contentScroll) dom.contentScroll.scrollTop = returnState.scrollTop || 0;
    goToGlobalGridIndex(returnGlobalIdx);
    suggestNextTitle(watchedItem, watchedSeconds);
  }

  // Aplica al arrancar el modo de imagen guardado (Ajustar / Rellenar / Estirar).
  applyFitMode(getFitModeIndex(), false);

