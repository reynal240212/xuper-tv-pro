"use strict";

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


  const CINEMA_BACKDROPS = [
    "ui/images/apk/bg_vod_default_stage.webp",
    "ui/images/apk/bg_mine_local_header.webp"
  ];

  const DEAD_IMAGE_CDN_RE = /^https?:\/\/(?:cmscjw\.9np35rfp\.xyz|dio3ka\.lpsyujwj\.xyz|[^/]+\.o8za4kpx\.xyz|[^/]+\.s5lm5aydc\.xyz)(?:\/|$)/i;

  function fixImageCdnUrl(url) {
    if (!url) return "";
    const clean = String(url).trim();
    if (!clean || DEAD_IMAGE_CDN_RE.test(clean)) return "";
    return clean;
  }

  function isFallbackBackdropUrl(url) {
    if (!url) return true;
    const clean = String(url).trim();
    return !clean || CINEMA_BACKDROPS.includes(clean) || DEAD_IMAGE_CDN_RE.test(clean);
  }

  function hasRealArtwork(item) {
    if (!item) return false;
    const poster = fixImageCdnUrl(item.poster || "");
    if (poster && !isFallbackBackdropUrl(poster)) return true;
    const backdrop = fixImageCdnUrl(item.backdrop || "");
    if (backdrop && !isFallbackBackdropUrl(backdrop)) return true;
    if (!item.isVod && fixImageCdnUrl(item.logo || "")) return true;
    return false;
  }

  function hasPlayableSource(item) {
    if (!item) return false;
    const url = String(item.url || "").trim();
    if (/^(?:https?:\/\/|\/)/i.test(url)) return true;
    if (item.isVod) {
      if (item.isAnimeFlv) return Boolean(item.slug);
      return Boolean(item.portalId);
    }
    return Boolean(item.channelCode);
  }

  const ADULT_GENRE_RE = /^(?:terror|horror|crimen|crime|thriller|suspenso|suspense|b[eé]lico|war|er[oó]tico|erotic|adulto|adult|\+18|18\+|hentai|ecchi|gore|slasher)$/i;
  const ADULT_CONTENT_RE = /(?:\+18|\b18\+|\btv-ma\b|\bnc-17\b|\bsolo adultos\b|\badult swim\b|\bhentai\b|\becchi\b|\bxxx\b|er[oó]tic[oa]?|\bporno\b|\bslasher\b|\bgore\b|asesino serial|narcotr[aá]fico|\bsicario\b|\bsouth park\b|\brick (?:and|y) morty\b|\bfamily guy\b|\bpadre de familia\b|\bbojack horseman\b|\bsausage party\b|\bfiesta de las salchichas\b|\bhazbin hotel\b|\bhelluva boss\b|\bbig mouth\b|\binvincible\b|\binvencible\b|\bdeadpool\b|\bcastlevania\b|\brobot chicken\b|\bbeavis and butt-?head\b|\bamerican dad\b|\bberserk\b|\btokyo ghoul\b|\bchainsaw man\b|\bgoblin slayer\b|\bhigh school dxd\b|\belfen lied\b|\bdevilman\b|\bthe boys\b|\beuphoria\b|\bgame of thrones\b|\bjuego de tronos\b|\bbreaking bad\b|\bnarcos\b|\bfifty shades\b|\bcincuenta sombras\b|\b365 (?:days|d[ií]as)\b|\bterrifier\b|\bsquid game\b|\bel juego del calamar\b|\bel conjuro\b|\bthe conjuring\b|\bannabelle\b)/i;

  function isAdultOrMatureItem(item) {
    if (!item) return false;
    const genres = Array.isArray(item.genres) ? item.genres : [];
    if (genres.some((g) => ADULT_GENRE_RE.test(String(g || "").trim()))) {
      return true;
    }
    const text = [
      item.name,
      item.alias,
      item.group,
      item.row,
      item.synopsis
    ].filter(Boolean).join(" ");
    return ADULT_CONTENT_RE.test(text);
  }

  function isSafeForKids(item) {
    return Boolean(item && !isAdultOrMatureItem(item));
  }

  window.hasRealArtwork = hasRealArtwork;
  window.hasPlayableSource = hasPlayableSource;
  window.isAdultOrMatureItem = isAdultOrMatureItem;
  window.isSafeForKids = isSafeForKids;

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

      const draftForSafety = {
        name: raw.title,
        alias: raw.alias || raw.title,
        group: translatedGenres[0] || "",
        row: raw.row || "",
        genres: translatedGenres,
        synopsis: raw.synopsis || ""
      };
      if (section === "kids" && isAdultOrMatureItem(draftForSafety)) {
        section = isSeries ? "series" : "movies";
      }

      const primaryGroup = translatedGenres[0] || "Estreno";
      const numIndex = DEFAULT_CHANNELS.length + extracted.length + 1;
      const cleanPoster = fixImageCdnUrl(raw.poster || raw.landscape || "");
      const cleanBackdrop = fixImageCdnUrl(raw.landscape || raw.backdrop || raw.poster || "");
      const itemObj = {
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
        poster: cleanPoster,
        backdrop: cleanBackdrop || CINEMA_BACKDROPS[idx % CINEMA_BACKDROPS.length]
      };
      itemObj.hasRealArtwork = hasRealArtwork(itemObj);
      itemObj.hasPlayableSource = hasPlayableSource(itemObj);
      if (!itemObj.hasRealArtwork || !itemObj.hasPlayableSource) itemObj.featured = false;
      extracted.push(itemObj);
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
        logo: fixImageCdnUrl(ch.logo || ""),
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

    const draftForSafety = {
      name: raw.title || raw.name,
      alias: raw.alias || raw.title || raw.name,
      group: translatedGenres[0] || "",
      row: raw.row || "",
      genres: translatedGenres,
      synopsis: raw.synopsis || ""
    };
    if (section === "kids" && isAdultOrMatureItem(draftForSafety)) {
      section = isSeries ? "series" : "movies";
    }

    const cleanPoster = fixImageCdnUrl(raw.poster || raw.landscape || "");
    const cleanBackdrop = fixImageCdnUrl(raw.landscape || raw.backdrop || raw.poster || "");
    const mapped = {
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
      poster: cleanPoster,
      backdrop: cleanBackdrop || CINEMA_BACKDROPS[idx % CINEMA_BACKDROPS.length]
    };
    mapped.hasRealArtwork = hasRealArtwork(mapped);
    mapped.hasPlayableSource = hasPlayableSource(mapped);
    if (!mapped.hasRealArtwork || !mapped.hasPlayableSource) mapped.featured = false;
    return mapped;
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

  function normalizeTitleForDedup(rawTitle) {
    return String(rawTitle || "")
      .replace(/\s*[\(\[]\s*(?:19\d{2}|20\d{2}|hd|4k|uhd|fhd|1080p|720p|latino|español|espanol|castellano|sub(?:\s*español)?|dual|cam|ts)\s*[\)\]]/gi, "")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, " ")
      .trim();
  }

  function groupSeriesAndDeduplicateVod(channels) {
    const live = [];
    const seenLiveKeys = new Set();
    const vodGroups = new Map();

    channels.forEach((ch) => {
      if (!ch || !ch.name) return;
      if (!hasPlayableSource(ch)) return;
      ch.hasRealArtwork = hasRealArtwork(ch);
      ch.hasPlayableSource = true;
      if (!ch.hasRealArtwork) ch.featured = false;
      if (ch.section === "kids" && isAdultOrMatureItem(ch)) {
        ch.section = ch.isSeries ? "series" : "movies";
      }

      if (!ch.isVod) {
        const liveKey = ch.channelCode
          ? `code::${String(ch.channelCode).toLowerCase()}`
          : `name::${normalizeTitleForDedup(ch.name)}`;
        if (seenLiveKeys.has(liveKey)) return;
        seenLiveKeys.add(liveKey);
        live.push(ch);
        return;
      }
      const parsed = parseSeriesTitleAndSeason(ch.name, ch.isSeries);
      const normKey = normalizeTitleForDedup(parsed.baseName);
      if (!normKey) {
        live.push(ch);
        return;
      }
      const groupKey = `vod::${normKey}`;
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
      // Priorizar entradas con arte real y temporada explícita más baja
      grp.entries.sort((a, b) => {
        const artDiff = Number(Boolean(b.item.hasRealArtwork)) - Number(Boolean(a.item.hasRealArtwork));
        if (artDiff !== 0) return artDiff;
        return (a.seasonNumber || 999) - (b.seasonNumber || 999);
      });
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
          if (!e.item.portalId || e.item.isAnimeFlv) return;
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
        if (isFallbackBackdropUrl(rep.backdrop) && !isFallbackBackdropUrl(e.item.backdrop)) {
          rep.backdrop = e.item.backdrop;
        }
        if ((!rep.synopsis || rep.synopsis === "Disponible en reproducción HD.") && e.item.synopsis) {
          rep.synopsis = e.item.synopsis;
        }
      }
      rep.hasRealArtwork = hasRealArtwork(rep);
      rep.hasPlayableSource = hasPlayableSource(rep);
      if (!rep.hasRealArtwork || !rep.hasPlayableSource) rep.featured = false;
      groupedVod.push(rep);
    });

    return [...live, ...groupedVod];
  }

  function buildInitialRichCatalog() {
    // El snapshot VOD viene incluido antes que este módulo. Pintarlo al inicio
    // evita mostrar solo canales mientras el servicio remoto se despierta.
    const xuperVodSnapshot = extractBestFromXuperPortal();
    const xuperLiveChannels = extractAllLiveChannelsFromXuperExe();
    return groupSeriesAndDeduplicateVod([...xuperVodSnapshot, ...TVPLUS_SPORTS_CHANNELS, ...xuperLiveChannels]);
  }

  const PAGE_SIZE = 16;
  const CORS_PROXY_PREFIX = "https://api.allorigins.win/raw?url=";

  const STORAGE_KEYS = {
    FAVORITES: "xuper_vidaa_favorites_v7",
    MY_LIST: "xuper_vidaa_my_list_v1",
    HISTORY: "xuper_vidaa_history_v7",
    LAST_WATCHED: "xuper_vidaa_last_channel_v7",
    CUSTOM_CHANNELS: "xuper_vidaa_custom_channels_v7",
    CORS_MODE: "xuper_vidaa_cors_mode_v7",
    VIEW_MODE: "xuper_vidaa_view_mode_v7"
  };

