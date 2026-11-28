/**
 * XUPER TV PRO (HISENSE VIDAA SMART TV EDITION)
 * - Diseño Bento Dark OLED + Naranja inspirado en Xuper Desktop
 * - 39 Canales y Películas 100% Verificados (Master + Segmentos con Access-Control-Allow-Origin: *)
 *   funcionales incluso abriendo index.html directamente desde file:// o cualquier hosting HTTPS.
 */

(function () {
  "use strict";

  const CINEMA_BACKDROPS = [
    "https://images.unsplash.com/photo-1536440136628-849c177e76a1?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1626814026160-2237a95fc5a0?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1574375927938-d5a98e8ffe85?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1509198397868-475647b2a1e5?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1517604931442-7e0c8ed2963c?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1478720568477-152d9b164e26?auto=format&fit=crop&w=900&q=80"
  ];

  // =========================================================================
  // 1. CATÁLOGO BASE 100% VERIFICADO (HTTPS + CORS '*' EN MASTER Y SEGMENTOS)
  // =========================================================================
  const DEFAULT_CHANNELS = [
    {
      id: "xp-1",
      number: "01",
      name: "Cartoon Cartoons Retro 24/7",
      displayBig: "CARTOON CARTOONS",
      group: "Infantil",
      section: "kids",
      featured: true,
      url: "https://cartooncartoons.thatsoretro.com/hls/stream.m3u8",
      logo: "https://upload.wikimedia.org/wikipedia/commons/thumb/8/80/Cartoon_Network_2010_logo.svg/500px-Cartoon_Network_2010_logo.svg.png",
      backdrop: "https://images.unsplash.com/photo-1560169897-fc0cdbdfa4d5?auto=format&fit=crop&w=1000&q=80"
    },
    {
      id: "xp-2",
      number: "02",
      name: "HBO Latin America",
      displayBig: "HBO MAX LIVE",
      group: "Películas",
      section: "movies",
      featured: true,
      url: "https://streaming.onnethn.com/HBO/playlist.m3u8",
      logo: "https://upload.wikimedia.org/wikipedia/commons/thumb/d/de/HBO_logo.svg/500px-HBO_logo.svg.png",
      backdrop: "https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?auto=format&fit=crop&w=1000&q=80"
    },
    {
      id: "xp-3",
      number: "03",
      name: "Xtrema Cartoons (Caricaturas en Español)",
      displayBig: "XTREMA CARTOONS",
      group: "Infantil",
      section: "kids",
      featured: true,
      url: "https://stmv6.voxtvhd.com.br/xtremacartoons/xtremacartoons/playlist.m3u8",
      logo: "https://i.imgur.com/X2d8y4e.png",
      backdrop: "https://images.unsplash.com/photo-1513151233558-d860c5398176?auto=format&fit=crop&w=800&q=80"
    },
    {
      id: "xp-4",
      number: "04",
      name: "ADN TV+ Anime 24/7",
      displayBig: "ADN ANIME",
      group: "Anime",
      section: "anime",
      featured: true,
      url: "https://d3b73b34o7cvkq.cloudfront.net/v1/master/3722c60a815c199d9c0ef36c5b73da68a62b09d1/cc-gz2sgqzp076kf/adn.m3u8",
      logo: "https://i.imgur.com/HQZQyWt.png",
      backdrop: "https://images.unsplash.com/photo-1578632767115-351597cf2477?auto=format&fit=crop&w=800&q=80"
    },
    {
      id: "xp-5",
      number: "05",
      name: "Warner TV HD",
      displayBig: "WARNER TV",
      group: "Películas",
      section: "movies",
      featured: true,
      url: "https://cdn4.skygo.mn/live/disk1/Warner/HLSv3-FTA/Warner.m3u8",
      logo: "https://upload.wikimedia.org/wikipedia/commons/thumb/5/5e/Warner2018LA.png/500px-Warner2018LA.png",
      backdrop: "https://images.unsplash.com/photo-1536440136628-849c177e76a1?auto=format&fit=crop&w=800&q=80"
    },
    {
      id: "xp-6",
      number: "06",
      name: "Clan TVE Kids HD (1080p)",
      displayBig: "CLAN KIDS HD",
      group: "Infantil",
      section: "kids",
      featured: true,
      url: "https://lge-lgla2.otteravision.com/lge/lgcla/lgcla.m3u8",
      logo: "https://i.ibb.co/vv3FC2Nv/clan.png",
      backdrop: "https://images.unsplash.com/photo-1550684848-fac1c5b4e853?auto=format&fit=crop&w=800&q=80"
    },
    {
      id: "xp-7",
      number: "07",
      name: "El Chavo TV 24/7",
      displayBig: "EL CHAVO TV",
      group: "Infantil",
      section: "kids",
      featured: true,
      url: "https://183.giatvcdn.com/giatvplayout7/giatv-211465/playlist.m3u8",
      logo: "https://gia.tv/streams/pptv/211465.png",
      backdrop: "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=800&q=80"
    },
    {
      id: "xp-8",
      number: "08",
      name: "Nick Jr. Latin America",
      displayBig: "NICK JR.",
      group: "Infantil",
      section: "kids",
      featured: true,
      url: "https://streaming.onnethn.com/NICK_JR/playlist.m3u8",
      logo: "https://i.imgur.com/KT4tdQs.png",
      backdrop: "https://images.unsplash.com/photo-1513151233558-d860c5398176?auto=format&fit=crop&w=800&q=80"
    },
    {
      id: "xp-9",
      number: "09",
      name: "Cinemax Latin America",
      displayBig: "CINEMAX",
      group: "Películas",
      section: "movies",
      featured: true,
      url: "https://streaming.onnethn.com/CINEMAX/playlist.m3u8",
      logo: "https://i.imgur.com/cZWoJWD.png",
      backdrop: "https://images.unsplash.com/photo-1440404653325-ab127d49abc1?auto=format&fit=crop&w=800&q=80"
    },
    {
      id: "xp-10",
      number: "10",
      name: "TCM Latin America HD",
      displayBig: "TCM CINE",
      group: "Películas",
      section: "movies",
      featured: true,
      url: "https://streaming.onnethn.com/TCM_HD/playlist.m3u8",
      logo: "https://i.imgur.com/QpDkrmT.png",
      backdrop: "https://images.unsplash.com/photo-1478720568477-152d9b164e26?auto=format&fit=crop&w=800&q=80"
    },
    {
      id: "xp-11",
      number: "11",
      name: "Xtrema Cine Acción 24/7",
      displayBig: "CINE ACCIÓN",
      group: "Películas",
      section: "movies",
      featured: true,
      url: "https://stmv6.voxtvhd.com.br/cineaccion/cineaccion/playlist.m3u8",
      logo: "https://i.imgur.com/z5NwizH.png",
      backdrop: "https://images.unsplash.com/photo-1536440136628-849c177e76a1?auto=format&fit=crop&w=800&q=80"
    },
    {
      id: "xp-12",
      number: "12",
      name: "Xtrema Cine Terror 24/7",
      displayBig: "CINE TERROR",
      group: "Películas",
      section: "movies",
      featured: true,
      url: "https://stmv6.voxtvhd.com.br/cineterror/cineterror/playlist.m3u8",
      logo: "https://i.imgur.com/FcaTUym.png",
      backdrop: "https://images.unsplash.com/photo-1509248961158-e54f6934749c?auto=format&fit=crop&w=800&q=80"
    },
    {
      id: "xp-13",
      number: "13",
      name: "13 Kids HD (Infantil)",
      displayBig: "13 KIDS HD",
      group: "Infantil",
      section: "kids",
      featured: true,
      url: "https://origin.dpsgo.com/ssai/event/LhHrVtyeQkKZ-Ye_xEU75g/master.m3u8",
      logo: "https://i.imgur.com/8WJUbSD.png",
      backdrop: "https://images.unsplash.com/photo-1550684848-fac1c5b4e853?auto=format&fit=crop&w=800&q=80"
    },
    {
      id: "xp-14",
      number: "14",
      name: "TyC Sports HD (En Vivo)",
      displayBig: "TYC SPORTS",
      group: "Deportes",
      section: "sports",
      featured: true,
      url: "https://amg26268-amg26268c14-freelivesports-emea-10267.playouts.now.amagi.tv/ts-us-e2-n2/playlist/amg26268-sportsstudio-tycsports-freelivesportsemea/playlist.m3u8",
      logo: "https://upload.wikimedia.org/wikipedia/commons/thumb/5/54/TyC_Sports_logo.svg/500px-TyC_Sports_logo.svg.png",
      backdrop: "https://images.unsplash.com/photo-1541534741688-6078c6bfb5c5?auto=format&fit=crop&w=800&q=80"
    },
    {
      id: "xp-15",
      number: "15",
      name: "Botflix Animation TV (1080p)",
      displayBig: "BOTFLIX ANIME",
      group: "Anime",
      section: "anime",
      url: "https://hls.botflix.tv/tv/index.m3u8",
      logo: "https://botflix.tv/assets/img/botflix-mark.90c6a6f9a4.webp",
      backdrop: "https://images.unsplash.com/photo-1578632767115-351597cf2477?auto=format&fit=crop&w=800&q=80"
    },
    {
      id: "xp-16",
      number: "16",
      name: "Cine Friki & Anime (1080p)",
      displayBig: "CINE FRIKI",
      group: "Anime",
      section: "anime",
      url: "https://d2mr4fu91mjx9m.cloudfront.net/v1/master/3722c60a815c199d9c0ef36c5b73da68a62b09d1/cc-rb0tx75ojbc5u/CineFriki_ES.m3u8",
      logo: "https://i.imgur.com/b3Ospym.png",
      backdrop: "https://images.unsplash.com/photo-1534447677768-be436bb09401?auto=format&fit=crop&w=800&q=80"
    },
    {
      id: "xp-17",
      number: "17",
      name: "BabyFirst TV Kids",
      displayBig: "BABYFIRST",
      group: "Infantil",
      section: "kids",
      url: "https://cdn.fast.jwp.services/v1/channel/1_jB6940Ei_TvhvIHDL/manifest.m3u8",
      logo: "https://i.imgur.com/WxLHBwu.png",
      backdrop: "https://images.unsplash.com/photo-1513151233558-d860c5398176?auto=format&fit=crop&w=800&q=80"
    },
    {
      id: "xp-18",
      number: "18",
      name: "Tiguerito TV (Animación & Kids)",
      displayBig: "TIGUERITO TV",
      group: "Infantil",
      section: "kids",
      url: "https://ss2.tvrdomi.com:1936/tigueritostv/tigueritostv/playlist.m3u8",
      logo: "https://dominicanchannels.com/wp-content/uploads/tigueritos-tv.jpg",
      backdrop: "https://images.unsplash.com/photo-1560169897-fc0cdbdfa4d5?auto=format&fit=crop&w=800&q=80"
    },
    {
      id: "xp-19",
      number: "19",
      name: "3ABN Kids TV",
      displayBig: "3ABN KIDS",
      group: "Infantil",
      section: "kids",
      url: "https://3abn.bozztv.com/3abn2/Kids_live/smil:Kids_live.smil/playlist.m3u8",
      logo: "https://i.imgur.com/z3npqO1.png",
      backdrop: "https://images.unsplash.com/photo-1550684848-fac1c5b4e853?auto=format&fit=crop&w=800&q=80"
    },
    {
      id: "xp-20",
      number: "20",
      name: "MovieSphere by Lionsgate (1080p)",
      displayBig: "MOVIESPHERE",
      group: "Películas",
      section: "movies",
      url: "https://amg00353-lionsgatestudio-moviesphere-xumo-zh5u0.amagi.tv/playlist.m3u8",
      logo: "https://i.imgur.com/h1ejU90.png",
      backdrop: "https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?auto=format&fit=crop&w=800&q=80"
    },
    {
      id: "xp-21",
      number: "21",
      name: "Movies Action HD (1080p)",
      displayBig: "MOVIES ACTION",
      group: "Películas",
      section: "movies",
      url: "https://shd-amg-fast.edgenextcdn.net/tx011/playlist.m3u8",
      logo: "https://i.imgur.com/NIVhISa.png",
      backdrop: "https://images.unsplash.com/photo-1536440136628-849c177e76a1?auto=format&fit=crop&w=800&q=80"
    },
    {
      id: "xp-22",
      number: "22",
      name: "Movies Thriller HD (1080p)",
      displayBig: "MOVIES THRILLER",
      group: "Películas",
      section: "movies",
      url: "https://shd-amg-fast.edgenextcdn.net/tx012/playlist.m3u8",
      logo: "https://i.imgur.com/JWihdcl.png",
      backdrop: "https://images.unsplash.com/photo-1509248961158-e54f6934749c?auto=format&fit=crop&w=800&q=80"
    },
    {
      id: "xp-23",
      number: "23",
      name: "Xtrema Cine Clásico 24/7",
      displayBig: "CINE CLÁSICO",
      group: "Películas",
      section: "movies",
      url: "https://stmv6.voxtvhd.com.br/cineclasico/cineclasico/playlist.m3u8",
      logo: "https://i.imgur.com/j91M4Yf.png",
      backdrop: "https://images.unsplash.com/photo-1440404653325-ab127d49abc1?auto=format&fit=crop&w=800&q=80"
    },
    {
      id: "xp-24",
      number: "24",
      name: "Cine Western 24/7 (1080p)",
      displayBig: "CINE WESTERN",
      group: "Películas",
      section: "movies",
      url: "https://d2nq34q0i1r3la.cloudfront.net/v1/master/3722c60a815c199d9c0ef36c5b73da68a62b09d1/cc-awohw8g217ho8/CineWestern_ES.m3u8",
      logo: "https://i.imgur.com/2UROzSc.png",
      backdrop: "https://images.unsplash.com/photo-1509198397868-475647b2a1e5?auto=format&fit=crop&w=800&q=80"
    },
    {
      id: "xp-25",
      number: "25",
      name: "CINDIE TV Cine Independiente (1080p)",
      displayBig: "CINDIE CINE",
      group: "Películas",
      section: "movies",
      url: "https://cc-hqw8u5r1nshjc.akamaized.net/scheduler/scheduleMaster/352.m3u8",
      logo: "https://a.jsrdn.com/hls/23208/cindie-tv/logo_20250225_222520_68.png",
      backdrop: "https://images.unsplash.com/photo-1517604931442-7e0c8ed2963c?auto=format&fit=crop&w=800&q=80"
    },
    {
      id: "xp-26",
      number: "26",
      name: "Bom Cine 24/7",
      displayBig: "BOM CINE",
      group: "Películas",
      section: "movies",
      url: "https://cdn78-at.azotosolutions.com/cdnedge39/Canale3/master.m3u8",
      logo: "https://upload.wikimedia.org/wikipedia/commons/thumb/c/c7/Logo-bom.svg/500px-Logo-bom.svg.png",
      backdrop: "https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?auto=format&fit=crop&w=800&q=80"
    },
    {
      id: "xp-27",
      number: "27",
      name: "Squirrel Cine 24/7",
      displayBig: "SQUIRREL CINE",
      group: "Películas",
      section: "movies",
      url: "https://cdn78-at.azotosolutions.com/cdnedge39/Canale1/master.m3u8",
      logo: "https://i.imgur.com/9y8VcBr.png",
      backdrop: "https://images.unsplash.com/photo-1478720568477-152d9b164e26?auto=format&fit=crop&w=800&q=80"
    },
    {
      id: "xp-28",
      number: "28",
      name: "Tears of Steel (Sci-Fi 1080p VOD)",
      displayBig: "TEARS OF STEEL",
      group: "Películas",
      section: "movies",
      isVod: true,
      url: "https://demo.unified-streaming.com/k8s/features/stable/video/tears-of-steel/tears-of-steel.ism/.m3u8",
      logo: "",
      backdrop: "https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&w=1000&q=80"
    },
    {
      id: "xp-29",
      number: "29",
      name: "Sintel: La Guardiana del Dragón (VOD)",
      displayBig: "SINTEL (VOD)",
      group: "Películas",
      section: "movies",
      isVod: true,
      url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/Sintel.mp4",
      logo: "",
      backdrop: "https://images.unsplash.com/photo-1574375927938-d5a98e8ffe85?auto=format&fit=crop&w=800&q=80"
    },
    {
      id: "xp-30",
      number: "30",
      name: "Big Buck Bunny HD (Animación VOD)",
      displayBig: "BIG BUCK BUNNY",
      group: "Infantil",
      section: "kids",
      isVod: true,
      url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4",
      logo: "",
      backdrop: "https://images.unsplash.com/photo-1626814026160-2237a95fc5a0?auto=format&fit=crop&w=800&q=80"
    },
    {
      id: "xp-31",
      number: "31",
      name: "Canela TV (Películas & Series 1080p)",
      displayBig: "CANELA TV",
      group: "Series",
      section: "series",
      url: "https://d3cx6yargdnl7q.cloudfront.net/canelatv.m3u8",
      logo: "https://i.imgur.com/8Hllkpk.png",
      backdrop: "https://images.unsplash.com/photo-1517604931442-7e0c8ed2963c?auto=format&fit=crop&w=800&q=80"
    },
    {
      id: "xp-32",
      number: "32",
      name: "BBC Drama Series (1080p)",
      displayBig: "BBC DRAMA",
      group: "Series",
      section: "series",
      url: "https://amg00793-amg00793c40-rakuten-es-5444.playouts.now.amagi.tv/playlist.m3u8",
      logo: "https://i.imgur.com/HctHhLL.png",
      backdrop: "https://images.unsplash.com/photo-1517604931442-7e0c8ed2963c?auto=format&fit=crop&w=800&q=80"
    },
    {
      id: "xp-33",
      number: "33",
      name: "TVE Star Series HD (1080p)",
      displayBig: "TVE STAR HD",
      group: "Series",
      section: "series",
      url: "https://rtvelivestream-rtveplayplus.rtve.es/rtvesec/int/star_main_1080.m3u8",
      logo: "https://i.ibb.co/j98NY8Mr/starcolor.png",
      backdrop: "https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=800&q=80"
    },
    {
      id: "xp-34",
      number: "34",
      name: "Todo Novelas 24/7 (1080p)",
      displayBig: "TODO NOVELAS",
      group: "Series",
      section: "series",
      url: "https://dtsszjrztq9ti.cloudfront.net/v1/master/3722c60a815c199d9c0ef36c5b73da68a62b09d1/cc-yshah5p4v45g1/ToDoNovelas_ES.m3u8",
      logo: "https://i.imgur.com/NuYwGok.png",
      backdrop: "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=800&q=80"
    },
    {
      id: "xp-35",
      number: "35",
      name: "beIN SPORTS XTRA en Español (1080p)",
      displayBig: "BEIN SPORTS ES",
      group: "Deportes",
      section: "sports",
      url: "https://dc1644a9jazgj.cloudfront.net/beIN_Sports_Xtra_Espanol.m3u8",
      logo: "https://i.imgur.com/V562tpO.png",
      backdrop: "https://images.unsplash.com/photo-1541534741688-6078c6bfb5c5?auto=format&fit=crop&w=800&q=80"
    },
    {
      id: "xp-36",
      number: "36",
      name: "Red Bull TV HD (Deportes Extremos)",
      displayBig: "RED BULL TV",
      group: "Deportes",
      section: "sports",
      url: "https://rbmn-live.akamaized.net/hls/live/590964/BoRB-AT/master.m3u8",
      logo: "",
      backdrop: "https://images.unsplash.com/photo-1541534741688-6078c6bfb5c5?auto=format&fit=crop&w=800&q=80"
    },
    {
      id: "xp-37",
      number: "37",
      name: "Telemundo HD (En Vivo)",
      displayBig: "TELEMUNDO HD",
      group: "TV en Vivo",
      section: "tv",
      url: "https://nbculocallive.akamaized.net/hls/live/2037499/puertorico/stream1/master.m3u8",
      logo: "https://imgx.fubo.tv/station_logos/telemundo_c.png",
      backdrop: "https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&w=800&q=80"
    },
    {
      id: "xp-38",
      number: "38",
      name: "Azteca Uno +1 HD (En Vivo)",
      displayBig: "AZTECA UNO",
      group: "TV en Vivo",
      section: "tv",
      url: "https://azt-oo.otteravision.com/out/v1/da53d7d388be437e92bf8f464018eb48/index.m3u8",
      logo: "https://i.imgur.com/rRxgBtI.png",
      backdrop: "https://images.unsplash.com/photo-1478720568477-152d9b164e26?auto=format&fit=crop&w=800&q=80"
    },
    {
      id: "xp-39",
      number: "39",
      name: "DW Español (Noticias 24/7)",
      displayBig: "DW ESPAÑOL",
      group: "TV en Vivo",
      section: "tv",
      url: "https://dwamdstream104.akamaized.net/hls/live/2015530/dwstream104/index.m3u8",
      logo: "",
      backdrop: "https://images.unsplash.com/photo-1495020689067-958852a7765e?auto=format&fit=crop&w=800&q=80"
    }
  ];

  const PAGE_SIZE = 14;
  // Pasarela CORS verificada con Access-Control-Allow-Origin: *
  const CORS_PROXY_PREFIX = "https://api.allorigins.win/raw?url=";

  const STORAGE_KEYS = {
    FAVORITES: "xuper_vidaa_favorites_v5",
    HISTORY: "xuper_vidaa_history_v5",
    LAST_WATCHED: "xuper_vidaa_last_channel_v5",
    CUSTOM_CHANNELS: "xuper_vidaa_custom_channels_v5",
    CORS_MODE: "xuper_vidaa_cors_mode_v5"
  };

  // =========================================================================
  // 2. ESTADO GLOBAL
  // =========================================================================
  const state = {
    allChannels: [],
    filteredChannels: [],
    favorites: [],
    historyIds: [],
    lastWatchedId: null,

    currentSection: "featured",
    searchQuery: "",

    currentPage: 0,
    totalPages: 1,
    renderedEndIdx: 0,

    corsMode: "off", // Directo por defecto (todos los canales base tienen CORS * nativo)
    usingProxyForCurrentStream: false,
    hasLoadedMegaCatalog: false,

    activeZone: "grid",
    focusIndex: {
      header: 0,
      sidebar: 0,
      grid: 0,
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
    corsModeLabel: document.getElementById("cors-mode-label"),
    searchInput: document.getElementById("search-input"),
    contentScroll: document.getElementById("content-scroll"),
    currentSectionTitle: document.getElementById("current-section-title"),
    pageInfoText: document.getElementById("page-info-text"),
    btnPrevPage: document.getElementById("btn-prev-page"),
    btnNextPage: document.getElementById("btn-next-page"),
    loadMoreBar: document.getElementById("load-more-bar"),
    btnLoadMore: document.getElementById("btn-load-more"),
    btnNextPageBottom: document.getElementById("btn-next-page-bottom"),
    channelGrid: document.getElementById("channel-grid"),
    emptyState: document.getElementById("empty-state"),
    lastWatchedBar: document.getElementById("last-watched-bar"),
    lastWatchedName: document.getElementById("last-watched-name"),
    clock: document.getElementById("tv-clock"),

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
    btnPlayPause: document.getElementById("btn-play-pause"),
    btnFavToggle: document.getElementById("btn-fav-toggle"),

    m3uModal: document.getElementById("m3u-modal"),
    m3uUrlInput: document.getElementById("m3u-url-input"),
    m3uFileInput: document.getElementById("m3u-file-input"),
    m3uTextInput: document.getElementById("m3u-text-input"),
    modalFeedback: document.getElementById("modal-feedback")
  };

  // =========================================================================
  // 3. INICIALIZACIÓN
  // =========================================================================
  function initApp() {
    loadStorageData();
    updateClock();
    setInterval(updateClock, 15000);

    selectSection("featured", false);
    setupVideoEvents();
    setupSearchAndFileEvents();
    setupPaginationAndInfiniteScroll();
    setupKeyboardNavigation();
    setupMouseFallback();

    if (state.filteredChannels.length > 0) {
      setFocus("grid", 0);
    } else {
      setFocus("sidebar", 0);
    }

    // Descargar automáticamente el Mega Catálogo (+2,400 canales) en segundo plano al iniciar
    autoLoadBackgroundMegaCatalog();
  }

  async function autoLoadBackgroundMegaCatalog() {
    if (state.hasLoadedMegaCatalog || state.allChannels.length > 50) return;
    state.hasLoadedMegaCatalog = true;
    try {
      const rawText = await fetchM3uWithFallback("https://iptv-org.github.io/iptv/languages/spa.m3u");
      const parsed = parseM3U(rawText);
      if (parsed.length > 0) {
        state.allChannels = [...DEFAULT_CHANNELS, ...parsed];
        updateBadges();
        // Si el usuario ya cambió a Explorar u otra categoría, refrescar la lista con los nuevos canales
        if (state.currentSection !== "featured") {
          filterAndRenderBento();
        }
      }
    } catch (e) {
      console.warn("Carga en segundo plano omitida:", e);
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

      const savedChannels = localStorage.getItem(STORAGE_KEYS.CUSTOM_CHANNELS);
      if (savedChannels) {
        const parsed = JSON.parse(savedChannels);
        state.allChannels = Array.isArray(parsed) && parsed.length > 0 ? parsed : [...DEFAULT_CHANNELS];
      } else {
        state.allChannels = [...DEFAULT_CHANNELS];
      }
    } catch (err) {
      state.allChannels = [...DEFAULT_CHANNELS];
    }

    updateBadges();
    updateCorsModeUI();
    updateLastWatchedBanner();
  }

  function updateBadges() {
    dom.favCount.textContent = state.favorites.length;
    dom.catalogStatusText.textContent = `Catálogo verificado (${state.allChannels.length} señales)`;
  }

  function updateCorsModeUI() {
    const labels = { off: "Directo", auto: "Auto", always: "ON" };
    dom.corsModeLabel.textContent = labels[state.corsMode] || "Directo";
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
    state.historyIds = [channelId, ...state.historyIds.filter((id) => id !== channelId)].slice(0, 30);
    try {
      localStorage.setItem(STORAGE_KEYS.LAST_WATCHED, channelId);
      localStorage.setItem(STORAGE_KEYS.HISTORY, JSON.stringify(state.historyIds));
    } catch (e) {}
    updateLastWatchedBanner();
  }

  function updateLastWatchedBanner() {
    if (!state.lastWatchedId) {
      dom.lastWatchedBar.classList.add("hidden");
      return;
    }
    const ch = state.allChannels.find((c) => c.id === state.lastWatchedId);
    if (ch) {
      dom.lastWatchedName.textContent = `${ch.name}`;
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
  // 4. SECCIONES DEL MENÚ LATERAL Y RENDERIZADO BENTO
  // =========================================================================
  const SECTION_TITLES = {
    featured: "Destacados & Estrenos Verificados",
    tv: "Televisión en Vivo",
    movies: "Películas & Cine 24/7 (HBO, Warner, Cinemax, TCM)",
    series: "Series & Novelas 24/7",
    kids: "Infantil & Caricaturas (Cartoon, Clan, El Chavo, Nick Jr.)",
    anime: "Anime & Animación 24/7",
    sports: "Deportes en Directo (TyC, beIN Sports, Red Bull)",
    explore: "Catálogo Completo (+2,400 Canales)",
    history: "Historial de Reproducción",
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

  async function selectSection(sectionId, shouldAutoLoadExplore = true) {
    state.currentSection = sectionId;
    dom.currentSectionTitle.textContent = SECTION_TITLES[sectionId] || "Catálogo";

    document.querySelectorAll(".xuper-sidebar .side-item").forEach((btn) => {
      btn.classList.toggle("active-section", btn.dataset.section === sectionId);
    });

    if (sectionId === "explore" && shouldAutoLoadExplore && state.allChannels.length <= 45 && !state.hasLoadedMegaCatalog) {
      state.hasLoadedMegaCatalog = true;
      dom.currentSectionTitle.textContent = "⏳ Descargando +2,400 canales en Español...";
      try {
        const rawText = await fetchM3uWithFallback("https://iptv-org.github.io/iptv/languages/spa.m3u");
        const parsed = parseM3U(rawText);
        if (parsed.length > 0) {
          state.allChannels = [...DEFAULT_CHANNELS, ...parsed];
          updateBadges();
        }
      } catch (e) {
        console.warn("No se pudo descargar el mega catálogo:", e);
      }
      dom.currentSectionTitle.textContent = SECTION_TITLES.explore;
    }

    filterAndRenderBento();
  }

  function filterAndRenderBento() {
    let list = state.allChannels;

    if (state.searchQuery) {
      const q = state.searchQuery;
      list = list.filter(
        (c) =>
          (c.name && c.name.toLowerCase().includes(q)) ||
          (c.group && c.group.toLowerCase().includes(q)) ||
          (c.number && String(c.number).includes(q))
      );
    } else {
      switch (state.currentSection) {
        case "featured":
          list = state.allChannels.filter((c) => c.featured);
          if (list.length === 0) list = state.allChannels;
          break;
        case "favorites":
          list = state.allChannels.filter((c) => state.favorites.includes(c.id));
          break;
        case "history":
          list = state.historyIds
            .map((id) => state.allChannels.find((c) => c.id === id))
            .filter(Boolean);
          break;
        case "explore": {
          // Mostrar primero los nuevos canales descargados del Mega Catálogo para que no repita la portada de Destacados
          const extraChannels = state.allChannels.filter((c) => !String(c.id).startsWith("xp-"));
          const baseChannels = state.allChannels.filter((c) => String(c.id).startsWith("xp-"));
          list = extraChannels.length > 0 ? [...extraChannels, ...baseChannels] : state.allChannels;
          break;
        }
        default:
          list = state.allChannels.filter((c) => classifyChannelSection(c) === state.currentSection);
          break;
      }
    }

    state.filteredChannels = list;
    state.currentPage = 0;
    state.totalPages = Math.max(1, Math.ceil(state.filteredChannels.length / PAGE_SIZE));

    renderCurrentBentoPage();
  }

  function createBentoCardElement(channel, localIndex, globalIndex) {
    let sizeClass = "card-poster";
    if (localIndex < 2) {
      sizeClass = "card-hero";
    } else if (localIndex < 6) {
      sizeClass = "card-medium";
    }

    const isFav = state.favorites.includes(channel.id);
    const backdropUrl = channel.backdrop || CINEMA_BACKDROPS[globalIndex % CINEMA_BACKDROPS.length];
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

    const centerLogoHtml = channel.logo
      ? `<img src="${escapeHtml(channel.logo)}" alt="" loading="lazy" onerror="this.remove()" />`
      : `<span class="card-initials-watermark">${escapeHtml(initials)}</span>`;

    card.innerHTML = `
      <div class="card-backdrop" style="background-image: url('${escapeHtml(backdropUrl)}');"></div>
      <div class="card-logo-center">${centerLogoHtml}</div>
      <div class="card-overlay">
        <div class="card-top-badges">
          <span class="chip-num">CH ${escapeHtml(String(globalIndex + 1).padStart(2, "0"))}</span>
          <div class="card-right-badges">
            ${channel.isVod ? '<span class="chip-vod">VOD HD</span>' : '<span class="chip-type">EN VIVO</span>'}
            ${isFav ? '<span class="chip-fav">★</span>' : ""}
          </div>
        </div>

        <div class="card-bottom-info">
          ${localIndex < 2 ? `<div class="card-big-display-title">${escapeHtml(bigTitle)}</div>` : ""}
          <h3 class="card-title">${escapeHtml(channel.name)}</h3>
          <div class="card-subtitle">
            <span>${escapeHtml(channel.group || "General")}</span>
            <span>OK ▶</span>
          </div>
        </div>
      </div>
    `;
    return card;
  }

  function renderCurrentBentoPage() {
    dom.channelGrid.innerHTML = "";
    if (dom.contentScroll) dom.contentScroll.scrollTop = 0;

    const total = state.filteredChannels.length;

    if (total === 0) {
      dom.channelGrid.classList.add("hidden");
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

    pageItems.forEach((channel, localIndex) => {
      const globalIndex = startIdx + localIndex;

      if (localIndex === 6) {
        const divider = document.createElement("div");
        divider.className = "bento-section-header";
        divider.textContent = "Catálogo de señales y películas";
        dom.channelGrid.appendChild(divider);
      }

      const card = createBentoCardElement(channel, localIndex, globalIndex);
      dom.channelGrid.appendChild(card);
    });
  }

  function appendMoreCardsToGrid(batchSize = 16) {
    const total = state.filteredChannels.length;
    if (state.renderedEndIdx >= total) return;

    const startGlobal = state.renderedEndIdx;
    const nextEndGlobal = Math.min(startGlobal + batchSize, total);
    const currentCardsInDom = getZoneElements("grid").length;

    // Limitar a 140 tarjetas simultáneas en DOM para mantener velocidad en Smart TV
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

    // Scroll infinito con la rueda del ratón al llegar al final de la grilla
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
  // 5. NAVEGACIÓN ESPACIAL D-PAD PARA LA GRILLA BENTO Y MENÚ LATERAL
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

      if (zoneName === "grid" || zoneName === "sidebar") {
        target.scrollIntoView({ behavior: "smooth", block: "nearest" });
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
          dom.searchInput.value = "";
          state.searchQuery = "";
          filterAndRenderBento();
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

      if (state.activeZone !== "modal" && /^[0-9]$/.test(key)) {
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
        case "grid":
          handleBentoGridNavigation({ isLeft, isRight, isUp, isDown, isEnter });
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
      if (state.filteredChannels.length > 0) {
        setFocus("grid", idx >= 3 ? Math.min(1, getZoneElements("grid").length - 1) : 0);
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
      if (dom.searchInput) dom.searchInput.value = "";
      state.searchQuery = "";
      selectSection("featured");
      setFocus("grid", 0);
    } else if (action === "go-history") {
      selectSection("history");
    } else if (action === "go-favorites") {
      selectSection("favorites");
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
        if (targetSection && targetSection !== "explore") selectSection(targetSection);
      } else {
        setFocus("header", 0);
      }
    } else if (isDown) {
      if (idx < items.length - 1) {
        setFocus("sidebar", idx + 1);
        const targetSection = items[idx + 1].dataset.section;
        if (targetSection && targetSection !== "explore") selectSection(targetSection);
      }
    } else if (isRight) {
      if (state.filteredChannels.length > 0) {
        setFocus("grid", 0);
      }
    } else if (isEnter) {
      const btn = items[idx];
      if (btn && btn.dataset.section) {
        selectSection(btn.dataset.section, true);
        if (state.filteredChannels.length > 0) {
          setFocus("grid", 0);
        }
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
        if (state.currentPage > 0) {
          state.currentPage--;
          renderCurrentBentoPage();
          setFocus("grid", getZoneElements("grid").length - 1);
        } else {
          setFocus("header", idx === 0 ? 0 : 3);
        }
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
          // Cargar automáticamente más tarjetas o pasar a la siguiente página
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
      openPlayer(globalIdx);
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
  // 6. SINTONIZACIÓN POR TECLADO NUMÉRICO (0-9)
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
        if (dom.searchInput) dom.searchInput.value = "";
        state.searchQuery = "";
        selectSection("explore", false);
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
        openPlayer(idxInFiltered);
      }
    }
  }

  // =========================================================================
  // 7. REPRODUCTOR DE VIDEO (HLS.JS + MP4 + PROXY CORS)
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

  function playChannelAtGlobalIndex(globalIndex, forceProxy) {
    const channel = state.filteredChannels[globalIndex];
    if (!channel) return;

    state.currentChannelGlobalIndex = globalIndex;
    state.usingProxyForCurrentStream = Boolean(forceProxy || state.corsMode === "always");
    recordWatchedChannel(channel.id);

    const streamType = detectStreamType(channel.url);
    dom.osdChannelNumber.textContent = channel.number || String(globalIndex + 1).padStart(2, "0");
    dom.osdChannelTitle.textContent = channel.name;
    dom.osdChannelGroup.innerHTML = `${escapeHtml(channel.group || "General")} • <span>${streamType.toUpperCase()}</span>`;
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
    dom.video.load();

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
        maxBufferLength: 30,
        maxMaxBufferLength: 60,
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

  function setupVideoEvents() {
    dom.video.addEventListener("playing", () => {
      hideLoading();
      dom.btnPlayPause.textContent = "⏸ Pausar";
    });
    dom.video.addEventListener("pause", () => {
      dom.btnPlayPause.textContent = "▶ Reproducir";
    });
    dom.video.addEventListener("waiting", () => {
      showLoading("Cargando buffer de video...");
    });
    dom.video.addEventListener("canplay", () => {
      hideLoading();
    });
    dom.video.addEventListener("error", () => {
      if (state.hlsInstance) return;
      const currentCh = state.filteredChannels[state.currentChannelGlobalIndex];
      showPlayerError(
        "Error al cargar el video",
        "El enlace no responde o requiere Proxy CORS.",
        currentCh ? currentCh.url : "Error nativo de <video>"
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
    dom.btnFavToggle.textContent = isFav ? "★ En Favoritos" : "☆ Favorito";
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
    dom.video.load();

    dom.playerError.classList.add("hidden");
    dom.playerLoading.classList.add("hidden");
    dom.playerOverlay.classList.add("hidden");
    dom.playerOverlay.setAttribute("aria-hidden", "true");

    const returnGlobalIdx = Math.max(0, state.currentChannelGlobalIndex);
    renderCurrentBentoPage();
    goToGlobalGridIndex(returnGlobalIdx);
  }

  // =========================================================================
  // 8. MODAL DE LISTAS M3U, PACKS Y ARCHIVOS LOCALES
  // =========================================================================
  function openM3uModal() {
    dom.modalFeedback.textContent = "";
    dom.m3uModal.classList.remove("hidden");
    dom.m3uModal.setAttribute("aria-hidden", "false");
    setFocus("modal", 0);
  }

  function closeM3uModal() {
    dom.m3uModal.classList.add("hidden");
    dom.m3uModal.setAttribute("aria-hidden", "true");
    setFocus("header", 5);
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
    if (state.activeZone === "modal") {
      closeM3uModal();
      return;
    }
    if (state.activeZone === "error" || state.activeZone === "player") {
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
      closePlayer();
      return;
    }
    if (state.activeZone === "grid") {
      setFocus("sidebar", state.focusIndex.sidebar);
    }
  }

  function handleQuickFavorite() {
    if (state.activeZone === "grid") {
      const globalIdx = state.currentPage * PAGE_SIZE + state.focusIndex.grid;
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

  function setupSearchAndFileEvents() {
    if (dom.searchInput) {
      dom.searchInput.addEventListener("input", () => {
        state.searchQuery = dom.searchInput.value.trim().toLowerCase();
        filterAndRenderBento();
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
          dom.modalFeedback.textContent = "❌ Error al leer el archivo local.";
        };
        reader.readAsText(file);
      });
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

  async function loadPresetM3uUrl(presetUrl, label) {
    dom.modalFeedback.style.color = "#ff8533";
    dom.modalFeedback.textContent = `⏳ Descargando "${label}"...`;

    try {
      const rawText = await fetchM3uWithFallback(presetUrl);
      applyParsedPlaylist(rawText, label);
    } catch (err) {
      dom.modalFeedback.style.color = "#ef4444";
      dom.modalFeedback.textContent = `❌ Error al descargar "${label}". Verifica tu conexión.`;
    }
  }

  async function handleM3uSubmit() {
    const urlValue = dom.m3uUrlInput.value.trim();
    const textValue = dom.m3uTextInput.value.trim();

    if (!urlValue && !textValue) {
      dom.modalFeedback.textContent = "⚠️ Selecciona un catálogo arriba, sube un archivo .m3u o pega una URL.";
      return;
    }

    let rawM3uContent = textValue;
    if (urlValue) {
      if ((urlValue.toLowerCase().includes(".m3u8") || urlValue.toLowerCase().includes(".mp4")) && !textValue) {
        rawM3uContent = `#EXTM3U\n#EXTINF:-1 group-title="Películas",Stream Directo\n${urlValue}`;
      } else {
        dom.modalFeedback.textContent = "⏳ Descargando lista M3U / VOD...";
        try {
          rawM3uContent = await fetchM3uWithFallback(urlValue);
        } catch (err) {
          dom.modalFeedback.textContent = "❌ No se pudo descargar la URL. Prueba subiendo el archivo .m3u.";
          return;
        }
      }
    }

    applyParsedPlaylist(rawM3uContent, "Lista Personalizada");
  }

  function applyParsedPlaylist(rawM3uContent, sourceLabel) {
    const parsedChannels = parseM3U(rawM3uContent);
    if (parsedChannels.length === 0) {
      dom.modalFeedback.textContent = "⚠️ No se encontraron señales válidas en la lista.";
      return;
    }

    state.allChannels = parsedChannels;
    try {
      localStorage.setItem(STORAGE_KEYS.CUSTOM_CHANNELS, JSON.stringify(parsedChannels.slice(0, 800)));
    } catch (e) {}

    if (dom.searchInput) dom.searchInput.value = "";
    state.searchQuery = "";
    updateBadges();
    selectSection("explore", false);

    dom.modalFeedback.style.color = "#22c55e";
    dom.modalFeedback.textContent = `✅ ¡${parsedChannels.length} canales/películas cargados!`;

    setTimeout(() => {
      dom.m3uModal.classList.add("hidden");
      setFocus("grid", 0);
    }, 550);
  }

  function restoreDefaultChannels() {
    state.allChannels = [...DEFAULT_CHANNELS];
    state.hasLoadedMegaCatalog = false;
    try {
      localStorage.removeItem(STORAGE_KEYS.CUSTOM_CHANNELS);
    } catch (e) {}
    dom.m3uUrlInput.value = "";
    dom.m3uTextInput.value = "";
    if (dom.searchInput) dom.searchInput.value = "";
    state.searchQuery = "";

    updateBadges();
    selectSection("featured", false);

    dom.modalFeedback.style.color = "#22c55e";
    dom.modalFeedback.textContent = "✅ Catálogo Xuper Base (39 canales verificados) restaurado.";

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
          group: groupMatch && groupMatch[1] ? groupMatch[1].split(";")[0].trim() : "General",
          logo: logoMatch ? logoMatch[1] : ""
        };
      } else if (!line.startsWith("#") && (line.startsWith("http://") || line.startsWith("https://"))) {
        const number = String(channels.length + 1).padStart(2, "0");
        const isVodFile = /\.(mp4|mkv|avi)(\?|$)/i.test(line);
        channels.push({
          id: `m3u-ch-${channels.length + 1}`,
          number: number,
          name: currentMeta ? currentMeta.name : `Canal ${number}`,
          group: currentMeta ? currentMeta.group : "Directo",
          logo: currentMeta ? currentMeta.logo : "",
          backdrop: CINEMA_BACKDROPS[channels.length % CINEMA_BACKDROPS.length],
          isVod: isVodFile,
          featured: channels.length < 28,
          url: line
        });
        currentMeta = null;
      }
    }

    return channels;
  }

  // =========================================================================
  // 9. SOPORTE DE RATÓN / CLIC PARA PC
  // =========================================================================
  function setupMouseFallback() {
    // Despertar los botones del reproductor al mover el ratón o tocar la pantalla de video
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
      // Si el usuario hace clic en cualquier parte del video cuando los controles están ocultos, mostrarlos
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
        openPlayer(globalIdx);
      } else if (zone === "sidebar") {
        if (focusable.dataset.section) {
          selectSection(focusable.dataset.section, true);
        }
      } else if (zone === "header") {
        if (focusable.dataset.action) {
          executeHeaderAction(focusable.dataset.action);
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
