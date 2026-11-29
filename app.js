/**
 * XUPER TV PRO (HISENSE VIDAA SMART TV EDITION) - NUESTRA APLICACIÓN
 * - Nuestra interfaz propia con Diseño Bento + Modo Cuadrícula Ordenada (4x4)
 * - Integra LO MEJOR extraído de Xuper Desktop:
 *   1. Los 39 Canales de TV en Vivo 100% verificados (CORS '*' nativo en master + segmentos)
 *   2. Las +610 Películas, Series, Infantil y Anime de Xuper (window.XUPERTV_PORTAL) con pósters HD,
 *      calificación , géneros, reparto, director y sinopsis.
 *   3. Búsqueda ultra-ordenada con filtros por género/categoría, ordenamiento (Relevancia, Calificación,
 *      A-Z, En Vivo 1°), contadores en tiempo real y ficha de detalle con selector de episodios.
 */

(function () {
  "use strict";

  const CINEMA_BACKDROPS = [
    "ui/images/apk/bg_vod_default_stage.webp",
    "ui/images/apk/bg_mine_local_header.webp"
  ];

  function fixImageCdnUrl(url) {
    if (!url) return "";
    return String(url).replace(/^https?:\/\/dio3ka\.lpsyujwj\.xyz/i, "https://cmscjw.9np35rfp.xyz");
  }

  // Traducción limpia de géneros del inglés al español para la barra de filtros ordenada
  const GENRE_TRANSLATIONS = {
    Action: "Acción",
    Adventure: "Aventura",
    Animation: "Animación",
    Anime: "Anime",
    Comedy: "Comedia",
    Crime: "Crimen",
    Documentary: "Documental",
    Drama: "Drama",
    Family: "Familiar",
    Fantasy: "Fantasía",
    History: "Historia",
    Horror: "Terror",
    Kids: "Infantil",
    Mistery: "Misterio",
    Mystery: "Misterio",
    Music: "Música",
    Romance: "Romance",
    "Sci-Fi": "Ciencia Ficción",
    "Science Fiction": "Ciencia Ficción",
    Suspense: "Suspenso",
    Thriller: "Thriller",
    War: "Bélico",
    Western: "Western"
  };

  function translateGenre(rawGenre) {
    if (!rawGenre) return "General";
    const clean = String(rawGenre).trim();
    return GENRE_TRANSLATIONS[clean] || clean;
  }

  // =========================================================================
  // 1. CATÁLOGO OFICIAL EXCLUSIVO DE XUPER
  // =========================================================================
  const DEFAULT_CHANNELS = [];

  // 2. EXTRACCIÓN DE LO MEJOR DE XUPER DESKTOP (window.XUPERTV_PORTAL)
  // =========================================================================
  function extractBestFromXuperPortal() {
    const portal = window.XUPERTV_PORTAL;
    if (!portal || !Array.isArray(portal.items)) return [];

    const extracted = [];
    const seenIds = new Set();

    portal.items.forEach((raw, idx) => {
      if (!raw || !raw.id || !raw.title || seenIds.has(raw.id)) return;
      seenIds.add(raw.id);

      const cat = String(raw.category || "").toLowerCase();
      const kind = String(raw.kind || "").toLowerCase();
      const isSeries =
        cat === "serie" ||
        kind === "serie" ||
        raw.type === "series" ||
        raw.type === "teleplay" ||
        /\b[TS]\d+\s*$/i.test(raw.title || "") ||
        /\b[TS]\d+\s*$/i.test(raw.alias || "");

      let section = "movies";
      if (cat === "infantil" || kind === "infantil") {
        section = "kids";
      } else if (cat === "anime" || kind === "anime") {
        section = "anime";
      } else if (isSeries) {
        section = "series";
      } else {
        section = "movies";
      }

      const translatedGenres = Array.isArray(raw.genres) && raw.genres.length > 0
        ? raw.genres.map(translateGenre)
        : [section === "kids" ? "Infantil" : section === "anime" ? "Anime" : section === "series" ? "Series" : "Películas"];

      const primaryGroup = translatedGenres[0] || "Estreno";
      const numIndex = DEFAULT_CHANNELS.length + extracted.length + 1;

      extracted.push({
        id: `xuper-vod-${raw.id}`,
        portalId: raw.id,
        number: String(numIndex).padStart(2, "0"),
        name: raw.title,
        alias: raw.alias || raw.title,
        displayBig: raw.title.toUpperCase(),
        group: primaryGroup,
        genres: translatedGenres,
        section: section,
        kind: isSeries ? "serie" : (raw.kind || "película"),
        type: isSeries ? "series" : (raw.type || "movie"),
        isSeries: isSeries,
        score: raw.score && raw.score !== "—" ? String(raw.score) : "8.0",
        duration: raw.duration || "",
        director: raw.director || "No especificado",
        actors: raw.actors || "Reparto principal",
        synopsis: raw.synopsis || "Contenido oficial del catálogo Xuper TV HD.",
        row: raw.row || "",
        featured: cat === "destacado" || idx < 36,
        isVod: true,
        isPortalVod: true,
        url: raw.streamUrl || "",
        logo: "",
        poster: fixImageCdnUrl(raw.poster || raw.landscape || ""),
        backdrop: fixImageCdnUrl(raw.landscape || raw.backdrop || raw.poster || "") || CINEMA_BACKDROPS[idx % CINEMA_BACKDROPS.length]
      });
    });

    return extracted;
  }

  function extractAllLiveChannelsFromXuperExe() {
    const rawList = window.XUPERTV_LIVE_CHANNELS;
    if (!Array.isArray(rawList) || rawList.length === 0) return [];

    return rawList.map((ch, idx) => {
      const nameStr = String(ch.name || `Canal ${idx + 1}`);
      const lower = nameStr.toLowerCase();
      let section = "tv";
      let group = "TV en Vivo Xuper";
      if (/espn|fox sports|tyc|win sports|directv sports|bein|gol|tnt sports|ufc|nba|nfl|mlb|f1|dazn|deporte|sport|liga|futbol|fútbol/.test(lower)) {
        section = "sports";
        group = "Deportes";
      } else if (/cartoon|nick|disney|discovery kids|boomerang|clan|baby|kids|junior|infantil|toons|tooncast|pakapaka|bitme/.test(lower)) {
        section = "kids";
        group = "Infantil";
      } else if (/anime|dragon ball|naruto|one piece|locomotion|senpai|adult swim/.test(lower)) {
        section = "anime";
        group = "Anime";
      } else if (/hbo|cinemax|star channel|warner|tnt|space|fx|cinecanal|golden|de pelicula|paramount|universal|sony|axn|amc|studio universal|tcm|syfy|multipremier|cinelatino|cine|movie/.test(lower)) {
        section = "movies";
        group = "Cine & Series 24/7";
      } else if (/novela|tlnovelas|pasiones|las estrellas|rcn|caracol|telemundo|univision|comedy central|distrito comedia|e!|lifetime|a&e/.test(lower)) {
        section = "series";
        group = "Series & Entretenimiento";
      }

      const num = DEFAULT_CHANNELS.length + idx + 1;
      return {
        id: `xuper-live-${ch.channelCode || idx}`,
        channelCode: ch.channelCode,
        number: String(num).padStart(2, "0"),
        name: nameStr,
        displayBig: nameStr.toUpperCase(),
        group: group,
        genres: ["TV en Vivo", group],
        section: section,
        score: ch.uhd ? "9.5" : "9.0",
        featured: false,
        isVod: false,
        isPortalLive: true,
        url: "",
        logo: ch.logo || "",
        backdrop: CINEMA_BACKDROPS[idx % CINEMA_BACKDROPS.length]
      };
    });
  }

  const TVPLUS_SPORTS_CHANNELS = [
    { code: "tvplus:espn", name: "ESPN En Vivo HD" },
    { code: "tvplus:espn2", name: "ESPN 2 En Vivo HD" },
    { code: "tvplus:espn3", name: "ESPN 3 En Vivo HD" },
    { code: "tvplus:espn4", name: "ESPN 4 En Vivo HD" },
    { code: "tvplus:espn5", name: "ESPN 5 En Vivo HD" },
    { code: "tvplus:espnpremiumlat", name: "ESPN Premium En Vivo" },
    { code: "tvplus:espnmexico", name: "ESPN México En Vivo" },
    { code: "tvplus:directvsports", name: "DSports / DirecTV Sports" },
    { code: "tvplus:directvsports2", name: "DSports 2 En Vivo" },
    { code: "tvplus:directvsportsplus", name: "DSports + En Vivo" },
    { code: "tvplus:tycsports", name: "TyC Sports En Vivo" },
    { code: "tvplus:tudn", name: "TUDN En Vivo" },
    { code: "tvplus:foxsports", name: "Fox Sports En Vivo" },
    { code: "tvplus:liga1", name: "Liga 1 Perú En Vivo" },
    { code: "tvplus:liga1max", name: "Liga 1 Max En Vivo" },
    { code: "tvplus:skysportslaliga", name: "Sky Sports La Liga" },
    { code: "tvplus:movistarligadecampeones", name: "Movistar Liga de Campeones" },
    { code: "tvplus:aztecadeportes", name: "Azteca Deportes" },
    { code: "tvplus:beinsportsxtra", name: "beIN Sports Xtra" }
  ].map((ch, idx) => ({
    id: `xuper-live-${ch.code}`,
    channelCode: ch.code,
    number: String(idx + 1).padStart(2, "0"),
    name: ch.name,
    displayBig: ch.name.toUpperCase(),
    group: "Deportes En Vivo",
    genres: ["TV en Vivo", "Deportes"],
    section: "sports",
    score: "9.5",
    featured: idx < 6,
    isVod: false,
    isPortalLive: true,
    url: "",
    logo: "",
    backdrop: CINEMA_BACKDROPS[idx % CINEMA_BACKDROPS.length]
  }));

  function mapDynamicVodItem(raw, idx, forceSection) {
    const cat = String(raw.category || "").toLowerCase();
    const kind = String(raw.kind || "").toLowerCase();
    const isSeries =
      cat === "serie" ||
      cat === "series" ||
      kind === "serie" ||
      raw.type === "series" ||
      raw.type === "teleplay" ||
      /^mz_(tvshows|animes)_/i.test(String(raw.id || ""));

    let section = forceSection || "movies";
    if (!forceSection) {
      if (cat === "infantil" || kind === "infantil" || cat === "kids") section = "kids";
      else if (cat === "anime" || kind === "anime") section = "anime";
      else if (isSeries) section = "series";
    }

    const translatedGenres = Array.isArray(raw.genres) && raw.genres.length > 0
      ? raw.genres.map(translateGenre)
      : [section === "kids" ? "Infantil" : section === "anime" ? "Anime" : section === "series" ? "Series" : "Películas"];

    return {
      id: `xuper-vod-${raw.id}`,
      portalId: raw.id,
      number: String(idx + 1).padStart(2, "0"),
      name: raw.title || raw.name,
      alias: raw.alias || raw.title || raw.name,
      displayBig: String(raw.title || raw.name || "").toUpperCase(),
      group: translatedGenres[0] || "Estreno",
      genres: translatedGenres,
      section: section,
      kind: isSeries ? "serie" : (raw.kind || "película"),
      type: isSeries ? "teleplay" : (raw.type || "movie"),
      isSeries: isSeries,
      score: raw.score && raw.score !== "—" ? String(raw.score) : "8.2",
      duration: raw.duration || "",
      director: raw.director || "No especificado",
      actors: raw.actors || "Reparto principal",
      synopsis: raw.synopsis || "Disponible en reproducción HD.",
      row: raw.row || "",
      featured: idx < 18,
      isVod: true,
      isPortalVod: true,
      url: raw.streamUrl || "",
      logo: "",
      poster: fixImageCdnUrl(raw.poster || raw.landscape || ""),
      backdrop: fixImageCdnUrl(raw.landscape || raw.backdrop || raw.poster || "") || CINEMA_BACKDROPS[idx % CINEMA_BACKDROPS.length]
    };
  }

  function parseSeriesTitleAndSeason(rawName, isSeries) {
    const name = String(rawName || "").trim();
    const seasonRe = /(?:\s*[-–:|]?\s*|\s+)(?:Season|Temporada|Temp\.?|T|S)\s*0*(\d{1,2})\s*$/i;
    const m = name.match(seasonRe);
    if (m) {
      const base = name.slice(0, m.index).replace(/[-–:|,\s]+$/, "").trim();
      const sNum = parseInt(m[1], 10);
      if (base.length >= 2 && Number.isFinite(sNum) && sNum > 0) {
        return { baseName: base, seasonNumber: sNum, hasExplicitSeason: true };
      }
    }
    return { baseName: name, seasonNumber: isSeries ? 1 : 0, hasExplicitSeason: false };
  }

  function groupSeriesAndDeduplicateVod(channels) {
    const live = [];
    const vodGroups = new Map();

    channels.forEach((ch) => {
      if (!ch) return;
      if (!ch.isVod) {
        live.push(ch);
        return;
      }
      const parsed = parseSeriesTitleAndSeason(ch.name, ch.isSeries);
      const normKey = parsed.baseName
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[^a-z0-9]+/g, " ")
        .trim();
      if (!normKey) {
        live.push(ch);
        return;
      }
      const groupKey = `${ch.isAnimeFlv ? "animeflv" : "vod"}::${normKey}`;
      if (!vodGroups.has(groupKey)) {
        vodGroups.set(groupKey, {
          baseName: parsed.baseName,
          entries: []
        });
      }
      vodGroups.get(groupKey).entries.push({
        item: ch,
        seasonNumber: parsed.seasonNumber,
        hasExplicitSeason: parsed.hasExplicitSeason
      });
    });

    const groupedVod = [];
    vodGroups.forEach((grp) => {
      if (grp.entries.length === 1) {
        groupedVod.push(grp.entries[0].item);
        return;
      }
      // Sort by explicit season number first, then original order
      grp.entries.sort((a, b) => (a.seasonNumber || 999) - (b.seasonNumber || 999));
      const anySeries = grp.entries.some((e) => e.item.isSeries || e.hasExplicitSeason);
      const rep = Object.assign({}, grp.entries[0].item);

      if (anySeries) {
        const hasAnyExplicit = grp.entries.some((e) => e.hasExplicitSeason);
        if (hasAnyExplicit) {
          rep.name = grp.baseName;
          rep.alias = grp.baseName;
          rep.displayBig = grp.baseName.toUpperCase();
        }
        rep.isSeries = true;
        const seasonsMap = new Map();
        let nextSeq = 1;
        grp.entries.forEach((e) => {
          if (!e.item.portalId) return;
          let sNum = e.hasExplicitSeason ? e.seasonNumber : nextSeq;
          while (seasonsMap.has(sNum)) sNum++;
          nextSeq = Math.max(nextSeq, sNum + 1);
          seasonsMap.set(sNum, {
            id: e.item.portalId,
            seasonNumber: sNum,
            title: `Temporada ${sNum}`
          });
        });
        if (seasonsMap.size > 1) {
          rep.groupedSeasons = Array.from(seasonsMap.values()).sort((a, b) => a.seasonNumber - b.seasonNumber);
        }
      }
      // Pick best poster/backdrop if rep is missing one
      for (const e of grp.entries) {
        if (!rep.poster && e.item.poster) rep.poster = e.item.poster;
        if (!rep.backdrop && e.item.backdrop) rep.backdrop = e.item.backdrop;
        if ((!rep.synopsis || rep.synopsis === "Disponible en reproducción HD.") && e.item.synopsis) {
          rep.synopsis = e.item.synopsis;
        }
      }
      groupedVod.push(rep);
    });

    return [...live, ...groupedVod];
  }

  function buildInitialRichCatalog() {
    const portalItems = extractBestFromXuperPortal();
    const xuperLiveChannels = extractAllLiveChannelsFromXuperExe();
    return groupSeriesAndDeduplicateVod([...TVPLUS_SPORTS_CHANNELS, ...xuperLiveChannels, ...portalItems]);
  }

  const PAGE_SIZE = 16;
  const CORS_PROXY_PREFIX = "https://api.allorigins.win/raw?url=";

  const STORAGE_KEYS = {
    FAVORITES: "xuper_vidaa_favorites_v7",
    HISTORY: "xuper_vidaa_history_v7",
    LAST_WATCHED: "xuper_vidaa_last_channel_v7",
    CUSTOM_CHANNELS: "xuper_vidaa_custom_channels_v7",
    CORS_MODE: "xuper_vidaa_cors_mode_v7",
    VIEW_MODE: "xuper_vidaa_view_mode_v7"
  };

  // =========================================================================
  // 3. ESTADO GLOBAL DE LA APLICACIÓN
  // =========================================================================
  const state = {
    allChannels: [],
    sectionChannels: [],
    filteredChannels: [],
    favorites: [],
    historyIds: [],
    lastWatchedId: null,

    currentSection: "featured",
    activeGenre: "ALL",
    activeYear: "ALL",
    openFilterDropdown: "",
    sortBy: "default", // "default" | "score" | "az" | "live"
    viewMode: "bento", // "bento" | "grid"
    searchQuery: "",

    currentPage: 0,
    totalPages: 1,
    renderedEndIdx: 0,

    corsMode: "off",
    usingProxyForCurrentStream: false,
    hasLoadedMegaCatalog: false,

    // Modal de Ficha de Detalle (Películas y Series de Xuper)
    detailItem: null,
    detailGlobalIndex: -1,
    detailSeasons: [],
    detailSelectedSeasonIdx: 0,

    // Panel Especial de TV en Vivo (Estilo Xuper .exe)
    liveCategories: [],
    activeLiveCatId: 76182,
    livePanelChannels: [],
    filteredLivePanelChannels: [],
    currentLivePanelIdx: 0,
    livePreviewHls: null,
    livePreviewMuted: false,
    liveChannelSearchQuery: "",

    activeZone: "grid",
    focusIndex: {
      header: 0,
      sidebar: 0,
      filters: 0,
      grid: 0,
      live: 0,
      detail: 0,
      player: 0,
      error: 0,
      modal: 0
    },

    currentChannelGlobalIndex: -1,
    hlsInstance: null,
    osdTimer: null,
    isOsdVisible: true,

    numpadBuffer: "",
    numpadTimer: null
  };

  const dom = {
    numpadOsd: document.getElementById("numpad-osd"),
    numpadDigits: document.getElementById("numpad-digits"),
    numpadPreview: document.getElementById("numpad-preview"),

    favCount: document.getElementById("fav-count"),
    catalogStatusText: document.getElementById("catalog-status-text"),
    viewModeLabel: document.getElementById("view-mode-label"),
    corsModeLabel: document.getElementById("cors-mode-label"),
    searchInput: document.getElementById("search-input"),
    btnClearSearch: document.getElementById("btn-clear-search"),
    contentScroll: document.getElementById("content-scroll"),
    currentSectionTitle: document.getElementById("current-section-title"),
    filterBar: document.getElementById("filter-bar"),
    pageInfoText: document.getElementById("page-info-text"),
    btnPrevPage: document.getElementById("btn-prev-page"),
    btnNextPage: document.getElementById("btn-next-page"),
    loadMoreBar: document.getElementById("load-more-bar"),
    btnLoadMore: document.getElementById("btn-load-more"),
    btnNextPageBottom: document.getElementById("btn-next-page-bottom"),
    channelGrid: document.getElementById("channel-grid"),
    netflixRows: document.getElementById("netflix-rows"),
    emptyState: document.getElementById("empty-state"),
    btnResetFilters: document.getElementById("btn-reset-filters"),
    lastWatchedBar: document.getElementById("last-watched-bar"),
    lastWatchedName: document.getElementById("last-watched-name"),
    clock: document.getElementById("tv-clock"),

    // Modal de Ficha de Detalle (Películas y Series)
    detailModal: document.getElementById("detail-modal"),
    detailPoster: document.getElementById("detail-poster"),
    detailKindBadge: document.getElementById("detail-kind-badge"),
    detailScoreBadge: document.getElementById("detail-score-badge"),
    detailDurationBadge: document.getElementById("detail-duration-badge"),
    detailTitle: document.getElementById("detail-title"),
    detailGenres: document.getElementById("detail-genres"),
    detailCast: document.getElementById("detail-cast"),
    detailDirector: document.getElementById("detail-director"),
    detailSynopsis: document.getElementById("detail-synopsis"),
    btnDetailPlay: document.getElementById("btn-detail-play"),
    btnDetailFav: document.getElementById("btn-detail-fav"),
    detailEpisodesSection: document.getElementById("detail-episodes-section"),
    detailSeasonsBar: document.getElementById("detail-seasons-bar"),
    detailEpisodesGrid: document.getElementById("detail-episodes-grid"),

    // Reproductor
    playerOverlay: document.getElementById("player-overlay"),
    video: document.getElementById("video-element"),
    playerLoading: document.getElementById("player-loading"),
    loadingText: document.getElementById("loading-text"),
    playerError: document.getElementById("player-error"),
    errorTitle: document.getElementById("error-title"),
    errorMessage: document.getElementById("error-message"),
    errorTechnical: document.getElementById("error-technical"),
    playerOsd: document.getElementById("player-osd"),
    osdChannelNumber: document.getElementById("osd-channel-number"),
    osdChannelTitle: document.getElementById("osd-channel-title"),
    osdChannelGroup: document.getElementById("osd-channel-group"),
    osdProxyBadge: document.getElementById("osd-proxy-badge"),
    osdLiveBadge: document.getElementById("osd-live-badge"),
    btnPlayPause: document.getElementById("btn-play-pause"),
    btnPlayerMute: document.getElementById("btn-player-mute"),
    btnFavToggle: document.getElementById("btn-fav-toggle"),
    playerSeek: document.getElementById("player-seek"),
    playerProgressFill: document.getElementById("player-progress-fill"),
    playerTimeCurrent: document.getElementById("player-time-current"),
    playerTimeTotal: document.getElementById("player-time-total"),

    // Modal M3U
    m3uModal: document.getElementById("m3u-modal"),
    m3uUrlInput: document.getElementById("m3u-url-input"),
    m3uFileInput: document.getElementById("m3u-file-input"),
    m3uTextInput: document.getElementById("m3u-text-input"),
    modalFeedback: document.getElementById("modal-feedback"),

    // Panel Especial de TV en Vivo (Estilo Xuper .exe)
    liveTvPanel: document.getElementById("live-tv-panel"),
    livePreviewStage: document.getElementById("live-preview-stage"),
    livePreviewVideo: document.getElementById("live-preview-video"),
    livePreviewStatus: document.getElementById("live-preview-status"),
    liveNowNum: document.getElementById("live-now-num"),
    liveNowName: document.getElementById("live-now-name"),
    btnLivePrev: document.getElementById("btn-live-prev"),
    btnLiveNext: document.getElementById("btn-live-next"),
    btnLiveMute: document.getElementById("btn-live-mute"),
    btnLiveFav: document.getElementById("btn-live-fav"),
    btnLiveFull: document.getElementById("btn-live-full"),
    liveCatCount: document.getElementById("live-cat-count"),
    liveCatsBar: document.getElementById("live-cats-bar"),
    liveListTitle: document.getElementById("live-list-title"),
    liveChannelFilter: document.getElementById("live-channel-filter"),
    liveChannelsList: document.getElementById("live-channels-list")
  };

  // =========================================================================
  // 4. INICIALIZACIÓN
  // =========================================================================
  async function hydrateWorkingCatalogFromService() {
    const roots = [
      { root: "movies", section: "movies" },
      { root: "series", section: "series" },
      { root: "anime", section: "anime" }
    ];
    try {
      const results = await Promise.all([
        ...roots.map((r) =>
          callLocalXuperService("home", { root: r.root, pageNum: 1 })
            .then((res) => ({ section: r.section, items: (res && Array.isArray(res.items)) ? res.items : [] }))
            .catch(() => ({ section: r.section, items: [] }))
        ),
        callLocalXuperService("animeCatalog", { pages: 15 })
          .then((res) => ({ section: "anime", isAnimeFlv: true, items: (res && Array.isArray(res.items)) ? res.items : [] }))
          .catch(() => ({ section: "anime", isAnimeFlv: true, items: [] }))
      ]);

      const newItems = [];
      const byPortalId = new Map();
      state.allChannels.forEach((c) => { if (c.portalId) byPortalId.set(c.portalId, c); });
      results.forEach(({ section, isAnimeFlv, items }) => {
        if (isAnimeFlv) {
          items.forEach((raw, idx) => {
            if (!raw || !raw.slug) return;
            if (state.allChannels.some((c) => c.id === raw.id)) return;
            newItems.push({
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
              poster: raw.poster ? `/api/img?url=${encodeURIComponent(raw.poster)}` : "",
              backdrop: raw.backdrop ? `/api/img?url=${encodeURIComponent(raw.backdrop)}` : (raw.poster ? `/api/img?url=${encodeURIComponent(raw.poster)}` : CINEMA_BACKDROPS[idx % CINEMA_BACKDROPS.length])
            });
          });
          return;
        }
        items.forEach((raw, idx) => {
          if (!raw || !raw.id) return;
          const existing = byPortalId.get(raw.id);
          if (existing) {
            const freshPoster = fixImageCdnUrl(raw.poster || raw.landscape || "");
            const freshBackdrop = fixImageCdnUrl(raw.landscape || raw.backdrop || raw.poster || "");
            if (freshPoster && !existing.poster) existing.poster = freshPoster;
            if (freshBackdrop) existing.backdrop = freshBackdrop;
            return;
          }
          const mapped = mapDynamicVodItem(raw, idx, section);
          byPortalId.set(raw.id, mapped);
          newItems.push(mapped);
        });
      });

      if (newItems.length > 0) {
        // Colocar primero los títulos activos de MovieZone para que reproduzcan de inmediato
        const liveItems = state.allChannels.filter((c) => !c.isVod);
        const existingVod = state.allChannels.filter((c) => c.isVod);
        state.allChannels = groupSeriesAndDeduplicateVod([...newItems, ...liveItems, ...existingVod]);
        updateBadges();
        if (state.currentSection !== "tv") {
          selectSection(state.currentSection, false);
        }
      }
    } catch (e) {
      /* Silencioso si el servicio local no está levantado */
    }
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

      const savedHistory = localStorage.getItem(STORAGE_KEYS.HISTORY);
      state.historyIds = savedHistory ? JSON.parse(savedHistory) : [];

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
    if (dom.favCount) dom.favCount.textContent = state.favorites.length;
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
      history: state.historyIds.length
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

  function getBaseListForSection(sectionId) {
    switch (sectionId) {
      case "featured": {
        // Intercalar los mejores estrenos VOD de Xuper (Películas y Series) con canales top en vivo para que Destacados muestre ambos en primera fila
        const vodFeatured = state.allChannels.filter((c) => c.isVod && c.featured);
        const liveFeatured = state.allChannels.filter((c) => !c.isVod && c.featured);
        const mixed = [];
        // En el Hero Bento (2 primeras tarjetas): 1 canal top + 1 película estreno de Xuper
        if (liveFeatured[0]) mixed.push(liveFeatured[0]);
        if (vodFeatured[0]) mixed.push(vodFeatured[0]);
        // En las 4 tarjetas medianas: 2 películas/series de Xuper + 2 canales top
        if (vodFeatured[1]) mixed.push(vodFeatured[1]);
        if (liveFeatured[1]) mixed.push(liveFeatured[1]);
        if (vodFeatured[2]) mixed.push(vodFeatured[2]);
        if (liveFeatured[2]) mixed.push(liveFeatured[2]);
        const usedIds = new Set(mixed.map((m) => m.id));
        const restVod = vodFeatured.filter((c) => !usedIds.has(c.id));
        const restLive = liveFeatured.filter((c) => !usedIds.has(c.id));
        return [...mixed, ...restVod, ...restLive];
      }
      case "tv":
        // Todos los canales de TV en Vivo (incluyendo infantiles, cine 24/7, deportes y abiertos)
        return state.allChannels.filter((c) => !c.isVod);
      case "favorites":
        return state.allChannels.filter((c) => state.favorites.includes(c.id));
      case "history":
        return state.historyIds
          .map((id) => state.allChannels.find((c) => c.id === id))
          .filter(Boolean);
      case "explore":
        return [...state.allChannels];
      default: {
        // En Películas, Series, Infantil y Anime poner primero las películas/series de Xuper con póster HD y luego los canales 24/7 de esa temática
        const secItems = state.allChannels.filter((c) => classifyChannelSection(c) === sectionId);
        const portalFirst = secItems.filter((c) => c.isPortalVod);
        const channelsRest = secItems.filter((c) => !c.isPortalVod);
        return [...portalFirst, ...channelsRest];
      }
    }
  }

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
            const officialCats = res.categories.map((c) => ({
              id: c.id,
              name: c.name === "ChannelList" || c.id === 76182 ? `Todos Xuper (${totalExeLive})` : c.name
            }));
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
    await loadLiveCategoryChannels(state.activeLiveCatId || (isRemoteHttps ? "m3u_tdt" : 76182));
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
          if (dom.liveChannelsList) {
            dom.liveChannelsList.innerHTML = `<div style="padding:18px;color:#fca5a5;">No se pudo cargar la lista "${escapeHtml(catName)}".</div>`;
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
    try {
      if (ch.isPortalLive && ch.channelCode) {
        const res = await callLocalXuperService("resolveLive", { channelCode: ch.channelCode });
        if (mySeq !== livePreviewSeq) return;
        if (!res || !res.returnValue || (!res.proxyPath && !res.url)) {
          throw new Error((res && res.errorText) || "Señal no disponible en este momento");
        }
        streamUrl = res.proxyPath || res.url;
        ch.resolvedUrl = streamUrl;
      } else if (ch.isPortalLive && ch.streamUrl) {
        const res = await callLocalXuperService("resolveLive", { streamUrl: ch.streamUrl, name: ch.name }).catch(() => null);
        if (mySeq !== livePreviewSeq) return;
        streamUrl = (res && res.returnValue && (res.proxyPath || res.url)) || ch.streamUrl;
        ch.resolvedUrl = streamUrl;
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

      dom.livePreviewVideo.onplaying = hideStatus;
      dom.livePreviewVideo.oncanplay = hideStatus;

      if (window.Hls && window.Hls.isSupported() && /\.m3u8(\?|$)/i.test(streamUrl)) {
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
        hls.loadSource(streamUrl);
        hls.attachMedia(dom.livePreviewVideo);
        hls.on(window.Hls.Events.MANIFEST_PARSED, () => {
          if (mySeq !== livePreviewSeq) return;
          tryPlayPreview();
          hideStatus();
        });
        let recoveryAttempts = 0;
        hls.on(window.Hls.Events.ERROR, (_e, data) => {
          if (mySeq !== livePreviewSeq || !data || !data.fatal) return;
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
            dom.livePreviewStatus.textContent = `Señal temporalmente sin respuesta (${ch.name}${data.details ? " • " + data.details : ""})`;
            dom.livePreviewStatus.classList.remove("hidden");
          }
        });
      } else {
        dom.livePreviewVideo.src = streamUrl;
        tryPlayPreview();
        hideStatus();
      }
    } catch (err) {
      if (mySeq !== livePreviewSeq) return;
      if (dom.livePreviewStatus) {
        dom.livePreviewStatus.textContent = `No se pudo sintonizar ${ch.name}`;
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

  function selectSection(sectionId) {
    state.currentSection = sectionId;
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

    // 1. Si hay texto en el buscador, buscar en TODO el catálogo para máxima efectividad
    let baseList = state.searchQuery
      ? [...state.allChannels]
      : getBaseListForSection(state.currentSection);

    if (state.searchQuery) {
      const q = state.searchQuery;
      baseList = baseList.filter((c) => {
        const titleMatch = c.name && c.name.toLowerCase().includes(q);
        const aliasMatch = c.alias && c.alias.toLowerCase().includes(q);
        const groupMatch = c.group && c.group.toLowerCase().includes(q);
        const genreMatch = Array.isArray(c.genres) && c.genres.some((g) => g.toLowerCase().includes(q));
        const actorMatch = c.actors && c.actors.toLowerCase().includes(q);
        const directorMatch = c.director && c.director.toLowerCase().includes(q);
        const numMatch = c.number && String(c.number) === q;
        return titleMatch || aliasMatch || groupMatch || genreMatch || actorMatch || directorMatch || numMatch;
      });
      dom.currentSectionTitle.textContent = `Resultados para "${dom.searchInput.value.trim()}" (${baseList.length})`;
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

    const subtitleText = Array.isArray(channel.genres) && channel.genres.length > 0
      ? channel.genres.slice(0, 2).join(" • ")
      : channel.group || "General";

    card.innerHTML = `
      <div class="card-backdrop" style="background-image: url('${escapeHtml(backdropUrl)}');"></div>
      ${centerLogoHtml}
      <div class="card-overlay">
        <div class="card-top-badges">
          <span class="chip-num">#${escapeHtml(String(globalIndex + 1).padStart(2, "0"))}</span>
          <div class="card-right-badges">
            ${scoreBadgeHtml}
            ${typeBadgeHtml}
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

  function renderCurrentBentoPage() {
    dom.channelGrid.innerHTML = "";
    if (dom.contentScroll) dom.contentScroll.scrollTop = 0;

    const uniform = isUniformGridActive();
    dom.channelGrid.classList.toggle("is-uniform-grid", uniform);

    const total = state.filteredChannels.length;

    if (total === 0) {
      dom.channelGrid.classList.add("hidden");
    if (dom.netflixRows) dom.netflixRows.classList.add("hidden");
      if (dom.loadMoreBar) dom.loadMoreBar.classList.add("hidden");
      dom.emptyState.classList.remove("hidden");
      dom.pageInfoText.textContent = "0 resultados";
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
        const heroItem =
          state.filteredChannels.find((c) => c.isVod && c.poster) ||
          state.filteredChannels[0];
        if (heroItem) {
          heroEl.style.backgroundImage = `url('${heroItem.backdrop || heroItem.poster || ""}')`;
          const kindEl = document.getElementById("hero-badge-kind");
          const scoreEl = document.getElementById("hero-badge-score");
          const titleEl = document.getElementById("hero-title");
          const synEl = document.getElementById("hero-synopsis");
          const btnWatch = document.getElementById("btn-hero-watch");
          const btnInfo = document.getElementById("btn-hero-info");
          if (kindEl) kindEl.textContent = heroItem.isVod ? (heroItem.kind || "ESTRENO").toUpperCase() : "EN VIVO";
          if (scoreEl) scoreEl.textContent = heroItem.score || "8.5";
          if (titleEl) titleEl.textContent = heroItem.name;
          if (synEl) synEl.textContent = heroItem.synopsis || heroItem.group || "Disponible en reproducción HD.";
          const heroGlobalIdx = state.filteredChannels.indexOf(heroItem);
          if (btnWatch) {
            btnWatch.onclick = () => {
              if (heroItem.isPortalVod) playPortalVodItem(heroItem);
              else openPlayer(heroGlobalIdx);
            };
          }
          if (btnInfo) {
            btnInfo.onclick = () => {
              if (heroItem.isPortalVod) openDetailModal(heroItem, heroGlobalIdx);
              else openPlayer(heroGlobalIdx);
            };
          }
          heroEl.classList.remove("hidden");
        } else {
          heroEl.classList.add("hidden");
        }
      } else {
        heroEl.classList.add("hidden");
      }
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

    const pagControls = document.querySelector(".pagination-controls");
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

  function renderNetflixCarousels() {
    if (!dom.netflixRows) return;
    dom.netflixRows.innerHTML = "";
    dom.netflixRows.classList.remove("hidden");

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
      const picked = fresh.length >= 6 ? fresh.slice(0, 18) : [...fresh, ...items.filter((it) => usedIds.has(it.id))].slice(0, 18);
      if (picked.length > 0) {
        picked.forEach((it) => usedIds.add(it.id));
        rows.push({ title, items: picked });
      }
    };

    if (state.currentSection === "featured" && Array.isArray(state.historyIds) && state.historyIds.length > 0) {
      const byId = new Map(all.map((c) => [c.id, c]));
      const recentItems = state.historyIds.map((id) => byId.get(id)).filter(Boolean);
      if (recentItems.length > 0) {
        pushRow("Continuar viendo", recentItems);
      }
    }

    pushRow("Tendencias y Destacados", all.slice(0, 14));

    if (state.currentSection === "featured") {
      pushRow("Series para Maratonear", all.filter((c) => c.isSeries && !isAnimeItem(c)));
      pushRow("Anime Destacado", all.filter(isAnimeItem));
      pushRow("Acción y Aventura", all.filter((c) => Array.isArray(c.genres) && (c.genres.includes("Acción") || c.genres.includes("Aventura"))));
      pushRow("Cine Familiar e Infantil", all.filter((c) => Array.isArray(c.genres) && (c.genres.includes("Familiar") || c.genres.includes("Animación") || c.genres.includes("Infantil"))));
      pushRow("Drama y Suspenso", all.filter((c) => Array.isArray(c.genres) && (c.genres.includes("Drama") || c.genres.includes("Thriller") || c.genres.includes("Suspenso"))));
    } else {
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
      track.className = "netflix-row-track";

      row.items.forEach((ch, idx) => {
        const globalIdx = all.indexOf(ch);
        const card = createBentoCardElement(ch, idx + 6, globalIdx >= 0 ? globalIdx : idx);
        card.className = "xuper-card card-poster is-vertical-poster netflix-card focusable";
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
    if (state.renderedEndIdx >= total) return;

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
        const el = dom.contentScroll;
        if (el.scrollTop + el.clientHeight >= el.scrollHeight - 120) {
          appendMoreCardsToGrid(16);
        }
      });
    }
  }

  function goToGlobalGridIndex(globalIndex) {
    if (state.filteredChannels.length === 0) return;
    const clampedGlobal = Math.max(0, Math.min(globalIndex, state.filteredChannels.length - 1));
    const targetPage = Math.floor(clampedGlobal / PAGE_SIZE);
    const localIndex = clampedGlobal % PAGE_SIZE;

    if (targetPage !== state.currentPage) {
      state.currentPage = targetPage;
      renderCurrentBentoPage();
    }
    setFocus("grid", localIndex);
  }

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

  async function callLocalXuperService(method, payload) {
    const customBase = getConfiguredApiBase();
    const endpoints = [];
    if (customBase) endpoints.push(`${customBase}/api/service`);
    endpoints.push(
      "/api/service",
      "http://192.168.101.5:8080/api/service",
      "https://furthermore-exhibit-corporation-grades.trycloudflare.com/api/service",
      "http://127.0.0.1:8080/api/service",
      "http://localhost:8080/api/service"
    );
    let lastError = null;

    for (const url of endpoints) {
      if (url.startsWith("/") && window.location.protocol === "file:") continue;
      try {
        const res = await fetch(url, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ method, payload })
        });
        if (!res.ok) continue;
        const data = await res.json();
        return data;
      } catch (err) {
        lastError = err;
      }
    }
    throw lastError || new Error("El servidor local (node server.js) no está activo en el puerto 8080.");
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
        if (vid.currentTime >= 45) {
          stopDetailHeroPreview();
        }
      };
      vid.onended = () => {
        if (seq === detailPreviewSeq) stopDetailHeroPreview();
      };
      vid.ontimeupdate = () => {
        if (seq !== detailPreviewSeq) return;
        if (vid.currentTime >= 45) {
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
    dom.detailDurationBadge.textContent = item.duration || (item.isSeries ? "SERIE HD" : "FULL HD");
    dom.detailTitle.textContent = item.name;
    dom.detailGenres.innerHTML = `<strong>Géneros:</strong> ${escapeHtml(Array.isArray(item.genres) ? item.genres.join(", ") : item.group || "Estreno")}`;
    dom.detailCast.innerHTML = `<strong>Elenco:</strong> ${escapeHtml(item.actors || "No especificado")}`;
    dom.detailDirector.innerHTML = `<strong>Director:</strong> ${escapeHtml(item.director || "No especificado")}`;
    dom.detailSynopsis.textContent = item.synopsis || "Sin descripción disponible.";

    const isFav = state.favorites.includes(item.id);
    dom.btnDetailFav.textContent = isFav ? "✓" : "+";
    dom.btnDetailFav.classList.toggle("is-fav", isFav);
    dom.btnDetailPlay.textContent = item.isSeries ? "▶ Reproducir Ep. 1" : "▶ Reproducir";

    renderDetailRelatedTitles(item);
    startDetailHeroPreview(item);

    dom.detailEpisodesSection.classList.add("hidden");
    dom.detailSeasonsBar.innerHTML = "";
    dom.detailEpisodesGrid.innerHTML = "";

    dom.detailModal.classList.remove("hidden");
    dom.detailModal.setAttribute("aria-hidden", "false");
    setFocus("detail", 0);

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
      card.className = "detail-related-card";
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
      sBtn.className = `filter-pill ${idx === seasonIdx ? "active-filter" : ""}`;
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
      epBtn.className = "ep-nf-row";
      const epNum = ep.number || ep.episodeNumber || epIdx + 1;
      const rawTitle = String(ep.title || ep.name || "").trim();
      const cleanTitle = rawTitle && !/_\d+$/.test(rawTitle) ? rawTitle : `Episodio ${epNum}`;
      const epThumb = ep.poster || ep.backdrop || fallbackThumb;
      epBtn.innerHTML = `
        <span class="ep-nf-num">${epNum}</span>
        <div class="ep-nf-thumb">
          <img src="${escapeHtml(epThumb)}" alt="" loading="lazy" onerror="this.onerror=null;this.src='${escapeHtml(fallbackThumb)}';" />
          <span class="ep-nf-play">▶</span>
        </div>
        <div class="ep-nf-meta">
          <strong>${escapeHtml(cleanTitle)}</strong>
          <span>Temporada ${activeSeason.seasonNumber || 1} • Episodio ${epNum} • HD</span>
        </div>
      `;
      epBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        playPortalVodItem(state.detailItem, ep.id || ep.contentId, `T${activeSeason.seasonNumber} • Ep. ${epNum}`, activeSeason.id);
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

    // Si ya tiene una URL directa reproducible, abrir reproductor directamente
    if (item.url && /^https?:\/\//i.test(item.url) && !episodeContentId) {
      dom.detailModal.classList.add("hidden");
      openPlayer(state.detailGlobalIndex);
      return;
    }

    dom.detailModal.classList.add("hidden");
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
          displayTitle = `${item.name} (Ep. ${firstEp.number || 1})`;
          dom.osdChannelTitle.textContent = displayTitle;
        } else {
          const detailRes = await callLocalXuperService("detail", { contentId: item.portalId, title: item.name });
          const firstEp = detailRes && Array.isArray(detailRes.episodes) && detailRes.episodes[0];
          if (firstEp) {
            targetContentId = firstEp.id || firstEp.contentId;
            seriesContentId = item.portalId;
            displayTitle = `${item.name} (Ep. ${firstEp.number || 1})`;
            dom.osdChannelTitle.textContent = displayTitle;
          }
        }
      }

      // 1. Intentar resolver para conocer pistas de audio (priorizar Español) y subtítulos
      let res = await callLocalXuperService("resolve", {
        contentId: targetContentId,
        seriesContentId: seriesContentId
      });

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

      if (!res || !res.returnValue || (!res.proxyPath && !res.url)) {
        throw new Error((res && res.errorText) || "El servidor VOD no devolvió un enlace válido.");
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
      showPlayerError(
        "No se pudo abrir este título VOD",
        "Verifica que el servidor local (http://localhost:8080) esté activo o prueba con otro título del catálogo.",
        `Detalle: ${err && err.message ? err.message : "Error de conexión con /api/service"}`
      );
    }
  }

  // =========================================================================
  // 7. NAVEGACIÓN ESPACIAL D-PAD (CONTROL REMOTO Y TECLADO)
  // =========================================================================
  function getZoneElements(zoneName) {
    return Array.from(document.querySelectorAll(`.focusable[data-zone="${zoneName}"]`));
  }

  function setFocus(zoneName, index) {
    const elements = getZoneElements(zoneName);
    if (elements.length === 0) return;

    const clampedIndex = Math.max(0, Math.min(index, elements.length - 1));
    state.activeZone = zoneName;
    state.focusIndex[zoneName] = clampedIndex;

    document.querySelectorAll(".tv-focused").forEach((el) => el.classList.remove("tv-focused"));

    const target = elements[clampedIndex];
    if (target) {
      target.classList.add("tv-focused");
      target.focus({ preventScroll: true });

      if (zoneName === "grid" || zoneName === "sidebar" || zoneName === "filters") {
        target.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "nearest" });
      }
    }
  }

  function setupKeyboardNavigation() {
    window.addEventListener("keydown", (event) => {
      const key = event.key;
      const code = event.keyCode || event.which;

      const activeEl = document.activeElement;
      const activeTag = activeEl ? activeEl.tagName : "";
      const isTypingInSearch = activeEl === dom.searchInput;
      const isTypingInModal = state.activeZone === "modal" && (activeTag === "INPUT" || activeTag === "TEXTAREA");

      if (isTypingInSearch) {
        if (key === "ArrowDown" || code === 40) {
          event.preventDefault();
          if (state.filteredChannels.length > 0) setFocus("grid", 0);
          return;
        }
        if (key === "ArrowLeft" || code === 37) {
          if (dom.searchInput.selectionStart === 0) {
            event.preventDefault();
            setFocus("header", 2);
            return;
          }
        }
        if (key === "ArrowRight" || code === 39) {
          if (dom.searchInput.selectionStart === dom.searchInput.value.length) {
            event.preventDefault();
            setFocus("header", 4);
            return;
          }
        }
        if (key === "Escape" || code === 27 || code === 461) {
          event.preventDefault();
          clearSearchInput();
          if (state.filteredChannels.length > 0) setFocus("grid", 0);
          return;
        }
        return;
      }

      if (isTypingInModal) {
        if (key === "Escape" || code === 27 || code === 461) {
          event.preventDefault();
          closeM3uModal();
          return;
        }
        if (key === "ArrowUp" || code === 38 || key === "ArrowDown" || code === 40) {
          event.preventDefault();
          const isUpKey = key === "ArrowUp" || code === 38;
          handleModalKey({ isLeft: false, isRight: false, isUp: isUpKey, isDown: !isUpKey, isEnter: false });
          return;
        }
        return;
      }

      if (state.activeZone !== "modal" && state.activeZone !== "detail" && /^[0-9]$/.test(key)) {
        event.preventDefault();
        handleNumericInput(key);
        return;
      }

      const isLeft = key === "ArrowLeft" || code === 37;
      const isUp = key === "ArrowUp" || code === 38;
      const isRight = key === "ArrowRight" || code === 39;
      const isDown = key === "ArrowDown" || code === 40;
      const isEnter = key === "Enter" || code === 13;
      const isBack =
        key === "Escape" ||
        key === "Backspace" ||
        key === "BrowserBack" ||
        key === "GoBack" ||
        code === 27 ||
        code === 8 ||
        code === 461 ||
        code === 10009;

      const isPageNext = key === "PageDown" || key === "ChannelDown" || code === 34 || code === 428;
      const isPagePrev = key === "PageUp" || key === "ChannelUp" || code === 33 || code === 427;
      const isFavoriteShortcut = key === "f" || key === "F" || key === "ColorF0Red" || code === 403;

      if (isLeft || isRight || isUp || isDown || isEnter || isBack || isPageNext || isPagePrev || isFavoriteShortcut) {
        event.preventDefault();
      }

      if (isEnter && state.numpadBuffer.length > 0) {
        commitNumericTuning();
        return;
      }

      if (isFavoriteShortcut) {
        handleQuickFavorite();
        return;
      }

      if (isPageNext || isPagePrev) {
        handlePageFlip(isPageNext ? 1 : -1);
        return;
      }

      if (isBack) {
        handleBackButton();
        return;
      }

      switch (state.activeZone) {
        case "header":
          handleHeaderNavigation({ isLeft, isRight, isDown, isEnter });
          break;
        case "sidebar":
          handleSidebarNavigation({ isUp, isDown, isRight, isEnter });
          break;
        case "filters":
          handleFiltersNavigation({ isLeft, isRight, isUp, isDown, isEnter });
          break;
        case "grid":
          handleBentoGridNavigation({ isLeft, isRight, isUp, isDown, isEnter });
          break;
        case "live":
          handleLiveListNavigation({ isLeft, isUp, isDown, isEnter });
          break;
        case "detail":
          handleDetailNavigation({ isLeft, isRight, isEnter });
          break;
        case "player":
          handlePlayerNavigation({ isLeft, isRight, isUp, isDown, isEnter });
          break;
        case "error":
          handleErrorNavigation({ isLeft, isRight, isEnter });
          break;
        case "modal":
          handleModalKey({ isLeft, isRight, isUp, isDown, isEnter });
          break;
      }
    });
  }

  function handleHeaderNavigation({ isLeft, isRight, isDown, isEnter }) {
    const items = getZoneElements("header");
    let idx = state.focusIndex.header;

    if (isLeft && idx > 0) {
      setFocus("header", idx - 1);
    } else if (isRight && idx < items.length - 1) {
      setFocus("header", idx + 1);
    } else if (isDown) {
      const filterItems = getZoneElements("filters");
      if (filterItems.length > 0) {
        setFocus("filters", 0);
      } else if (state.filteredChannels.length > 0) {
        setFocus("grid", 0);
      } else {
        setFocus("sidebar", state.focusIndex.sidebar);
      }
    } else if (isEnter) {
      const btn = items[idx];
      if (!btn) return;
      executeHeaderAction(btn.dataset.action);
    }
  }

  function executeHeaderAction(action) {
    if (action === "reset-home") {
      clearSearchInput(false);
      state.activeGenre = "ALL";
      state.sortBy = "default";
      syncSortPillsUI();
      selectSection("featured");
      setFocus("grid", 0);
    } else if (action === "go-history") {
      selectSection("history");
    } else if (action === "go-favorites") {
      selectSection("favorites");
    } else if (action === "toggle-view-mode") {
      toggleViewMode();
    } else if (action === "toggle-cors-mode") {
      cycleCorsMode();
    } else if (action === "open-m3u-modal") {
      openM3uModal();
    }
  }

  function handleSidebarNavigation({ isUp, isDown, isRight, isEnter }) {
    const items = getZoneElements("sidebar");
    let idx = state.focusIndex.sidebar;

    if (isUp) {
      if (idx > 0) {
        setFocus("sidebar", idx - 1);
        const targetSection = items[idx - 1].dataset.section;
        if (targetSection) selectSection(targetSection);
      } else {
        setFocus("header", 0);
      }
    } else if (isDown) {
      if (idx < items.length - 1) {
        setFocus("sidebar", idx + 1);
        const targetSection = items[idx + 1].dataset.section;
        if (targetSection) selectSection(targetSection);
      }
    } else if (isRight) {
      if (state.currentSection === "tv" && !state.searchQuery && getZoneElements("live").length > 0) {
        setFocus("live", state.currentLivePanelIdx || 0);
      } else if (state.filteredChannels.length > 0) {
        setFocus("grid", 0);
      } else if (getZoneElements("filters").length > 0) {
        setFocus("filters", 0);
      }
    } else if (isEnter) {
      const btn = items[idx];
      if (btn && btn.dataset.section) {
        selectSection(btn.dataset.section);
        if (btn.dataset.section === "tv" && getZoneElements("live").length > 0) {
          setFocus("live", 0);
        } else if (state.filteredChannels.length > 0) {
          setFocus("grid", 0);
        }
      }
    }
  }

  function handleLiveListNavigation({ isLeft, isUp, isDown, isEnter }) {
    const items = getZoneElements("live");
    let idx = state.focusIndex.live;

    if (isLeft) {
      setFocus("sidebar", state.focusIndex.sidebar);
    } else if (isUp && idx > 0) {
      setFocus("live", idx - 1);
      playChannelInLivePreview(idx - 1);
    } else if (isDown && idx < items.length - 1) {
      setFocus("live", idx + 1);
      playChannelInLivePreview(idx + 1);
    } else if (isEnter) {
      if (state.currentLivePanelIdx === idx) {
        openCurrentLivePreviewFullscreen();
      } else {
        playChannelInLivePreview(idx);
      }
    }
  }

  function handleFiltersNavigation({ isLeft, isRight, isUp, isDown, isEnter }) {
    const items = getZoneElements("filters");
    let idx = state.focusIndex.filters;

    if (isLeft) {
      if (idx > 0) setFocus("filters", idx - 1);
      else setFocus("sidebar", state.focusIndex.sidebar);
    } else if (isRight && idx < items.length - 1) {
      setFocus("filters", idx + 1);
    } else if (isUp) {
      setFocus("header", 0);
    } else if (isDown) {
      if (state.filteredChannels.length > 0) setFocus("grid", 0);
    } else if (isEnter) {
      const btn = items[idx];
      if (btn && btn.dataset.genre) {
        state.activeGenre = btn.dataset.genre;
        filterAndRenderBento();
        setFocus("filters", idx);
      }
    }
  }

  function handleBentoGridNavigation({ isLeft, isRight, isUp, isDown, isEnter }) {
    const cards = getZoneElements("grid");
    const count = cards.length;
    if (count === 0) {
      setFocus("sidebar", state.focusIndex.sidebar);
      return;
    }

    let idx = state.focusIndex.grid;
    const uniform = isUniformGridActive();

    if (uniform) {
      // Navegación exacta para cuadrícula uniforme de 4 columnas
      if (isLeft) {
        if (idx % 4 === 0) {
          setFocus("sidebar", state.focusIndex.sidebar);
        } else {
          setFocus("grid", idx - 1);
        }
      } else if (isRight) {
        if (idx < count - 1) {
          setFocus("grid", idx + 1);
        } else if (state.currentPage < state.totalPages - 1) {
          state.currentPage++;
          renderCurrentBentoPage();
          setFocus("grid", 0);
        }
      } else if (isUp) {
        if (idx < 4) {
          const filterItems = getZoneElements("filters");
          if (filterItems.length > 0) setFocus("filters", 0);
          else setFocus("header", 0);
        } else {
          setFocus("grid", idx - 4);
        }
      } else if (isDown) {
        if (idx + 4 < count) {
          setFocus("grid", idx + 4);
        } else if (state.renderedEndIdx < state.filteredChannels.length) {
          appendMoreCardsToGrid(16);
          const updatedCount = getZoneElements("grid").length;
          if (idx + 4 < updatedCount) setFocus("grid", idx + 4);
        } else if (state.currentPage < state.totalPages - 1) {
          state.currentPage++;
          renderCurrentBentoPage();
          setFocus("grid", 0);
        }
      } else if (isEnter) {
        const targetCard = cards[idx];
        const globalIdx = targetCard && targetCard.dataset.globalIndex
          ? parseInt(targetCard.dataset.globalIndex, 10)
          : state.currentPage * PAGE_SIZE + idx;
        handleCardActivation(globalIdx);
      }
      return;
    }

    // Navegación Bento (2 Hero + filas de 4 tarjetas)
    if (isLeft) {
      if (idx === 0 || (idx >= 2 && (idx - 2) % 4 === 0)) {
        setFocus("sidebar", state.focusIndex.sidebar);
      } else if (idx > 0) {
        setFocus("grid", idx - 1);
      }
    } else if (isRight) {
      if (idx < count - 1) {
        setFocus("grid", idx + 1);
      } else if (state.currentPage < state.totalPages - 1) {
        state.currentPage++;
        renderCurrentBentoPage();
        setFocus("grid", 0);
      }
    } else if (isUp) {
      if (idx === 0 || idx === 1) {
        const filterItems = getZoneElements("filters");
        if (filterItems.length > 0) setFocus("filters", 0);
        else setFocus("header", idx === 0 ? 0 : 3);
      } else if (idx === 2 || idx === 3) {
        setFocus("grid", 0);
      } else if (idx === 4 || idx === 5) {
        setFocus("grid", Math.min(1, count - 1));
      } else if (idx >= 6) {
        setFocus("grid", idx - 4);
      }
    } else if (isDown) {
      if (idx === 0) {
        if (count > 2) setFocus("grid", 2);
      } else if (idx === 1) {
        if (count > 4) setFocus("grid", 4);
        else if (count > 2) setFocus("grid", count - 1);
      } else if (idx >= 2) {
        if (idx + 4 < count) {
          setFocus("grid", idx + 4);
        } else if (state.renderedEndIdx < state.filteredChannels.length) {
          appendMoreCardsToGrid(16);
          const updatedCount = getZoneElements("grid").length;
          if (idx + 4 < updatedCount) {
            setFocus("grid", idx + 4);
          } else if (state.currentPage < state.totalPages - 1) {
            state.currentPage++;
            renderCurrentBentoPage();
            setFocus("grid", 0);
          }
        } else if (state.currentPage < state.totalPages - 1) {
          state.currentPage++;
          renderCurrentBentoPage();
          setFocus("grid", 0);
        }
      }
    } else if (isEnter) {
      const targetCard = cards[idx];
      const globalIdx = targetCard && targetCard.dataset.globalIndex
        ? parseInt(targetCard.dataset.globalIndex, 10)
        : state.currentPage * PAGE_SIZE + idx;
      handleCardActivation(globalIdx);
    }
  }

  function handleDetailNavigation({ isLeft, isRight, isEnter }) {
    const items = getZoneElements("detail");
    let idx = state.focusIndex.detail;

    if (isLeft && idx > 0) setFocus("detail", idx - 1);
    else if (isRight && idx < items.length - 1) setFocus("detail", idx + 1);
    else if (isEnter) {
      const btn = items[idx];
      if (btn) executeDetailAction(btn.dataset.action);
    }
  }

  function executeDetailAction(action) {
    if (action === "play-detail-item") {
      playPortalVodItem(state.detailItem);
    } else if (action === "fav-detail-item") {
      if (state.detailItem) {
        toggleChannelFavorite(state.detailItem.id);
        const isFav = state.favorites.includes(state.detailItem.id);
        dom.btnDetailFav.textContent = isFav ? "✓" : "+";
        dom.btnDetailFav.classList.toggle("is-fav", isFav);
        renderCurrentBentoPage();
      }
    } else if (action === "close-detail-modal") {
      closeDetailModal();
    }
  }

  function handlePageFlip(delta) {
    if (state.activeZone === "player") {
      changeChannelRelative(delta > 0 ? -1 : 1);
      return;
    }
    if (state.totalPages <= 1) return;
    const nextPage = Math.max(0, Math.min(state.currentPage + delta, state.totalPages - 1));
    if (nextPage !== state.currentPage) {
      state.currentPage = nextPage;
      renderCurrentBentoPage();
      setFocus("grid", 0);
    }
  }

  // =========================================================================
  // 8. SINTONIZACIÓN POR TECLADO NUMÉRICO (0-9)
  // =========================================================================
  function handleNumericInput(digitChar) {
    if (state.numpadBuffer.length >= 4) state.numpadBuffer = "";
    state.numpadBuffer += digitChar;

    dom.numpadDigits.textContent = state.numpadBuffer;
    const targetNum = parseInt(state.numpadBuffer, 10);

    const matchIndex = state.allChannels.findIndex((c, idx) => parseInt(c.number || String(idx + 1), 10) === targetNum);
    if (matchIndex >= 0) {
      dom.numpadPreview.textContent = state.allChannels[matchIndex].name;
      dom.numpadPreview.style.color = "#22c55e";
    } else {
      dom.numpadPreview.textContent = "No encontrado";
      dom.numpadPreview.style.color = "#ff6b00";
    }

    dom.numpadOsd.classList.remove("hidden");

    if (state.numpadTimer) clearTimeout(state.numpadTimer);
    state.numpadTimer = setTimeout(() => {
      commitNumericTuning();
    }, 1300);
  }

  function commitNumericTuning() {
    if (state.numpadTimer) {
      clearTimeout(state.numpadTimer);
      state.numpadTimer = null;
    }
    const raw = state.numpadBuffer;
    state.numpadBuffer = "";
    dom.numpadOsd.classList.add("hidden");

    if (!raw) return;
    const targetNum = parseInt(raw, 10);
    if (isNaN(targetNum) || targetNum <= 0) return;

    let idxInFiltered = state.filteredChannels.findIndex(
      (c, i) => parseInt(c.number || String(i + 1), 10) === targetNum
    );

    if (idxInFiltered === -1) {
      const existsInAll = state.allChannels.some((c, i) => parseInt(c.number || String(i + 1), 10) === targetNum);
      if (existsInAll) {
        clearSearchInput(false);
        state.activeGenre = "ALL";
        selectSection("explore");
        idxInFiltered = state.filteredChannels.findIndex(
          (c, i) => parseInt(c.number || String(i + 1), 10) === targetNum
        );
      }
    }

    if (idxInFiltered >= 0) {
      if (state.activeZone === "player" || state.activeZone === "error") {
        playChannelAtGlobalIndex(idxInFiltered, false);
      } else {
        goToGlobalGridIndex(idxInFiltered);
        handleCardActivation(idxInFiltered);
      }
    }
  }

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

  function openPlayer(globalIndex) {
    if (globalIndex < 0 || globalIndex >= state.filteredChannels.length) return;
    dom.playerOverlay.classList.remove("hidden");
    dom.playerOverlay.setAttribute("aria-hidden", "false");
    playChannelAtGlobalIndex(globalIndex, state.corsMode === "always");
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
        showPlayerError(
          "Canal Temporalmente No Disponible",
          "El servidor del canal no respondió o requiere el servidor local activo.",
          `Canal: ${channel.name} (${channel.channelCode})`
        );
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

      hls.on(window.Hls.Events.ERROR, (_event, data) => {
        if (!data.fatal) return;

        switch (data.type) {
          case window.Hls.ErrorTypes.NETWORK_ERROR:
            if (state.corsMode === "auto" && !state.usingProxyForCurrentStream) {
              playChannelAtGlobalIndex(state.currentChannelGlobalIndex, true);
              return;
            }
            showPlayerError(
              "Señal No Disponible o Con Restricción Regional",
              "El servidor externo de este canal no respondió o bloquea conexiones directas desde el navegador. Puedes pasar al siguiente canal.",
              `Detalle HLS: ${data.details || "NETWORK_ERROR"} (${originalUrl})`
            );
            break;
          case window.Hls.ErrorTypes.MEDIA_ERROR:
            hls.recoverMediaError();
            break;
          default:
            showPlayerError(
              "Stream No Compatible",
              "El decodificador no pudo procesar este flujo de video.",
              `Detalle HLS: ${data.details || "FATAL_ERROR"}`
            );
            break;
        }
      });
    } else if (dom.video.canPlayType("application/vnd.apple.mpegurl")) {
      startNativePlayback(effectiveUrl);
    } else {
      showPlayerError("HLS No Soportado", "No se encontró soporte para streams .m3u8.", originalUrl);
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

  function getEffectiveVodDuration() {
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
    const cur = getEffectiveVodCurrentTime();
    const dur = getEffectiveVodDuration();
    const isVodFinite = dur > 0;
    if (dom.playerTimeCurrent) {
      dom.playerTimeCurrent.textContent = formatMediaTime(cur);
    }
    if (dom.playerTimeTotal) {
      if (state.vodBaseUrl && state.vodBaseUrl.includes("/s/") && !(state.vodDurationSec > 0)) {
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
      updatePlayerProgressUI();
    });
    dom.video.addEventListener("pause", () => {
      clearWaitingTimer();
      setPlayPauseIcon(false);
    });
    dom.video.addEventListener("timeupdate", updatePlayerProgressUI);
    dom.video.addEventListener("durationchange", updatePlayerProgressUI);
    dom.video.addEventListener("loadedmetadata", updatePlayerProgressUI);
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
      showPlayerError(
        "Error al cargar el video",
        "El enlace no responde o requiere el servidor local activo.",
        currentCh ? currentCh.url || currentCh.name : "Error nativo de <video>"
      );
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
    dom.playerLoading.classList.remove("hidden");
  }

  function hideLoading() {
    dom.playerLoading.classList.add("hidden");
  }

  function showPlayerError(title, message, technicalDetail) {
    hideLoading();
    destroyHlsInstance();
    dom.video.pause();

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
    let idx = state.focusIndex.player;

    if (!state.isOsdVisible) {
      showOsdTemporarily();
      if (isUp) changeChannelRelative(1);
      else if (isDown) changeChannelRelative(-1);
      return;
    }

    showOsdTemporarily();

    if (isLeft && idx > 0) setFocus("player", idx - 1);
    else if (isRight && idx < items.length - 1) setFocus("player", idx + 1);
    else if (isUp) changeChannelRelative(1);
    else if (isDown) changeChannelRelative(-1);
    else if (isEnter) {
      const btn = items[idx];
      if (btn) executePlayerAction(btn.dataset.action);
    }
  }

  function handleErrorNavigation({ isLeft, isRight, isEnter }) {
    const items = getZoneElements("error");
    let idx = state.focusIndex.error;

    if (isLeft && idx > 0) setFocus("error", idx - 1);
    else if (isRight && idx < items.length - 1) setFocus("error", idx + 1);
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
    const isFav = state.favorites.includes(channelId);
    dom.btnFavToggle.textContent = isFav ? "En Favoritos" : "Favorito";
  }

  function toggleFullscreen() {
    const elem = dom.playerOverlay;
    if (!document.fullscreenElement) {
      if (elem.requestFullscreen) elem.requestFullscreen().catch(() => {});
      else if (elem.webkitRequestFullscreen) elem.webkitRequestFullscreen();
    } else if (document.exitFullscreen) {
      document.exitFullscreen().catch(() => {});
    }
  }

  function closePlayer() {
    if (state.osdTimer) clearTimeout(state.osdTimer);
    destroyHlsInstance();
    dom.video.pause();
    dom.video.removeAttribute("src");

    dom.playerError.classList.add("hidden");
    dom.playerLoading.classList.add("hidden");
    dom.playerOverlay.classList.add("hidden");
    dom.playerOverlay.setAttribute("aria-hidden", "true");

    if (state.currentSection === "tv" && !state.searchQuery) {
      playChannelInLivePreview(state.currentLivePanelIdx || 0);
      setFocus("live", state.currentLivePanelIdx || 0);
      return;
    }

    const returnGlobalIdx = Math.max(0, state.currentChannelGlobalIndex);
    renderCurrentBentoPage();
    goToGlobalGridIndex(returnGlobalIdx);
  }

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
              const res = await callLocalXuperService("search", { value: val, pageNum: 1 });
              if (res && res.returnValue && Array.isArray(res.items) && res.items.length > 0) {
                const seen = new Set();
                state.allChannels.forEach((c) => {
                  if (c.portalId) seen.add(String(c.portalId));
                  if (Array.isArray(c.groupedSeasons)) {
                    c.groupedSeasons.forEach((gs) => { if (gs && gs.id) seen.add(String(gs.id)); });
                  }
                });
                const added = [];
                res.items.forEach((raw, idx) => {
                  if (raw && raw.id && !seen.has(String(raw.id))) {
                    seen.add(String(raw.id));
                    added.push(mapDynamicVodItem(raw, idx));
                  }
                });
                if (added.length > 0 && state.searchQuery === val) {
                  state.allChannels = groupSeriesAndDeduplicateVod([...added, ...state.allChannels]);
                  updateBadges();
                  filterAndRenderBento();
                }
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

  function closeM3uModal() {
    dom.m3uModal.classList.add("hidden");
    dom.m3uModal.setAttribute("aria-hidden", "true");
    setFocus("header", 6);
  }

  function handleModalKey({ isLeft, isRight, isUp, isDown, isEnter }) {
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
      if (zone) setFocus(zone, idx);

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

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initApp);
  } else {
    initApp();
  }
})();
