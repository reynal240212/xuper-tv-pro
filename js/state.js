"use strict";

  // =========================================================================
  // 3. ESTADO GLOBAL DE LA APLICACIÓN
  // =========================================================================
  const state = {
    allChannels: [],
    sectionChannels: [],
    filteredChannels: [],
    favorites: [],
    myList: [],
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

    corsMode: "auto",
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
    // Snapshot of the catalog view used to restore the exact layout after playback.
    catalogReturnState: null,
    hlsInstance: null,
    osdTimer: null,
    isOsdVisible: true,

    playbackProgress: {},
    watchedEpisodes: {},
    sportsMatches: [],
    currentPlaybackContext: null,
    pendingResumeSec: 0,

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
    detailMetadataLine: document.getElementById("detail-metadata-line"),
    detailGenres: document.getElementById("detail-genres"),
    detailCast: document.getElementById("detail-cast"),
    detailDirector: document.getElementById("detail-director"),
    detailAudio: document.getElementById("detail-audio"),
    detailSubtitles: document.getElementById("detail-subtitles"),
    detailSynopsis: document.getElementById("detail-synopsis"),
    btnDetailPlay: document.getElementById("btn-detail-play"),
    btnDetailFav: document.getElementById("btn-detail-fav"),
    btnDetailList: document.getElementById("btn-detail-list"),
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
    osdTopTitle: document.getElementById("osd-top-title"),
    osdTopYear: document.getElementById("osd-top-year"),
    osdChannelGroup: document.getElementById("osd-channel-group"),
    osdProxyBadge: document.getElementById("osd-proxy-badge"),
    osdLiveBadge: document.getElementById("osd-live-badge"),
    btnPlayPause: document.getElementById("btn-play-pause"),
    btnPlayerMute: document.getElementById("btn-player-mute"),
    playerVolume: document.getElementById("player-volume"),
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

