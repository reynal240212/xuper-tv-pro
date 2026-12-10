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

  const ADULT_GENRE_RE = /^(?:terror|horror|crimen|crime|thriller|suspenso|suspense|b[eé]lico|war|er[oó]tico|erotic|adulto|adult|\+18|18\+|hentai|ecchi|gore|slasher)$/i;
  const ADULT_CONTENT_RE = /(?:\+18|\b18\+|\btv-ma\b|\bnc-17\b|\bsolo adultos\b|\badult swim\b|\bhentai\b|\becchi\b|\bxxx\b|er[oó]tic[oa]?|\bporno\b|\bslasher\b|\bgore\b|asesino serial|narcotr[aá]fico|\bsicario\b|\bsouth park\b|\brick (?:and|y) morty\b|\bfamily guy\b|\bpadre de familia\b|\bbojack horseman\b|\bsausage party\b|\bfiesta de las salchichas\b|\bhazbin hotel\b|\bhelluva boss\b|\bbig mouth\b|\binvincible\b|\binvencible\b|\bdeadpool\b|\bcastlevania\b|\brobot chicken\b|\bbeavis and butt-?head\b|\bamerican dad\b|\bberserk\b|\btokyo ghoul\b|\bchainsaw man\b|\bgoblin slayer\b|\bhigh school dxd\b|\belfen lied\b|\bdevilman\b|\bthe boys\b|\beuphoria\b|\bgame of thrones\b|\bjuego de tronos\b|\bbreaking bad\b|\bnarcos\b|\bfifty shades\b|\bcincuenta sombras\b|\b365 (?:days|d[ií]as)\b|\bterrifier\b|\bsquid game\b|\bel juego del calamar\b|\bel conjuro\b|\bthe conjuring\b|\bannabelle\b)/i;

  function isAdultOrMatureItem(item) {
    if (!item) return false;
    const genres = Array.isArray(item.genres) ? item.genres : [];
    if (genres.some((g) => ADULT_GENRE_RE.test(String(g || "").trim()))) return true;
    const text = [item.name, item.alias, item.group, item.row, item.synopsis].filter(Boolean).join(" ");
    return ADULT_CONTENT_RE.test(text);
  }

  function isSafeForKids(item) {
    return Boolean(item && !isAdultOrMatureItem(item));
  }

  function getPlaybackSourceBadgeInfo(item) {
    if (!item) return { label: "", adFree: false, cls: "", source: "" };
    const isLocal = typeof location !== "undefined" && (location.protocol === "http:" || /^(localhost|127\.0\.0\.1)$/i.test(location.hostname));
    if (!item.isVod) {
      return { label: "0 anuncios", adFree: true, cls: "chip-source-clean", source: "TV en Vivo Directo" };
    }
    if (item.isAnimeFlv) {
      return { label: "0 anuncios", adFree: true, cls: "chip-source-clean", source: "AnimeFLV Directo" };
    }
    const isMz = /^mz_/i.test(String(item.portalId || ""));
    if (isLocal && (!isMz || item.magisPortalId)) {
      return { label: "Magis · 0 ads", adFree: true, cls: "chip-source-clean", source: "Magis Directo (Sin anuncios)" };
    }
    return { label: "Embed", adFree: false, cls: "chip-source-embed", source: "MovieZone (Reproductor Embed)" };
  }

  window.isAdultOrMatureItem = isAdultOrMatureItem;
  window.isSafeForKids = isSafeForKids;
  window.getPlaybackSourceBadgeInfo = getPlaybackSourceBadgeInfo;

  function fixImageCdnUrl(url) {
    if (!url) return "";
    return String(url).replace(/^https?:\/\/(?:dio3ka\.lpsyujwj\.xyz|[^/]+\.o8za4kpx\.xyz|[^/]+\.s5lm5aydc\.xyz)/i, "https://cmscjw.9np35rfp.xyz");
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

  function normalizeDedupTitle(raw) {
    return String(raw || "")
      .replace(/\s*[\(\[]\s*(?:19\d{2}|20\d{2}|hd|4k|uhd|fhd|1080p|720p|latino|español|espanol|castellano|sub(?:\s*español)?|dual|cam)\s*[\)\]]/gi, "")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/\b(?:la\s+pelicula|pelicula|the\s+movie)\b/g, " ")
      .replace(/[^a-z0-9]+/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  function tokenSignature(normTitle) {
    const stop = new Set(["el", "la", "los", "las", "de", "del", "a", "y", "yo", "ti", "te", "the", "of", "to"]);
    const toks = normTitle.split(" ").filter((t) => t && !stop.has(t));
    if (toks.length === 0) return normTitle;
    return [...new Set(toks)].sort().join(" ");
  }

  function groupSeriesAndDeduplicateVod(channels) {
    const live = [];
    const vodGroups = new Map();
    const aliasToGroupKey = new Map();

    channels.forEach((ch) => {
      if (!ch) return;
      if (ch.section === "kids" && isAdultOrMatureItem(ch)) {
        ch.section = ch.isSeries ? "series" : "movies";
      }
      if (!ch.isVod) {
        live.push(ch);
        return;
      }
      const parsed = parseSeriesTitleAndSeason(ch.name, ch.isSeries);
      const normKey = normalizeDedupTitle(parsed.baseName);
      if (!normKey) {
        live.push(ch);
        return;
      }
      const normAlias = ch.alias ? normalizeDedupTitle(parseSeriesTitleAndSeason(ch.alias, ch.isSeries).baseName) : "";
      const sigName = tokenSignature(normKey);
      const sigAlias = normAlias ? tokenSignature(normAlias) : "";
      const candidateKeys = [normKey, normAlias, sigName, sigAlias].filter((k) => k && k.length >= 4);

      let matchedKey = null;
      for (const ck of candidateKeys) {
        const lookup = `vod::${ck}`;
        if (vodGroups.has(lookup)) { matchedKey = lookup; break; }
        if (aliasToGroupKey.has(lookup)) { matchedKey = aliasToGroupKey.get(lookup); break; }
      }

      const groupKey = matchedKey || `vod::${normKey}`;
      if (!vodGroups.has(groupKey)) {
        vodGroups.set(groupKey, {
          baseName: parsed.baseName.replace(/\s*\((?:19|20)\d{2}\)\s*$/, "").trim() || parsed.baseName,
          entries: []
        });
      }
      for (const ck of candidateKeys) {
        aliasToGroupKey.set(`vod::${ck}`, groupKey);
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
      // Priorizar entradas con póster real y de MovieZone (géneros completos), luego temporada más baja
      grp.entries.sort((a, b) => {
        const aMz = /^mz_/i.test(String(a.item.portalId || "")) ? 1 : 0;
        const bMz = /^mz_/i.test(String(b.item.portalId || "")) ? 1 : 0;
        if (bMz !== aMz) return bMz - aMz;
        const aArt = a.item.poster ? 1 : 0;
        const bArt = b.item.poster ? 1 : 0;
        if (bArt !== aArt) return bArt - aArt;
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
          if (!e.hasExplicitSeason && seasonsMap.size >= 1) return;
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
      // Guardar ID alternativo de Magis (si existe) para reproducción nativa sin anuncios en local
      const magisEntry = grp.entries.find((e) => e.item.portalId && !/^mz_/i.test(String(e.item.portalId)) && !e.item.isAnimeFlv);
      if (magisEntry && /^mz_/i.test(String(rep.portalId || ""))) {
        rep.magisPortalId = magisEntry.item.portalId;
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

  const VOD_CACHE_KEY = "xuper_vod_cache_v1";

  function loadCachedVodCatalog() {
    try {
      const raw = localStorage.getItem(VOD_CACHE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed.filter((x) => x && x.isVod && x.name) : [];
    } catch (e) {
      return [];
    }
  }

  function saveCachedVodCatalog(vodItems) {
    if (!Array.isArray(vodItems) || vodItems.length === 0) return;
    try {
      const compact = vodItems.slice(0, 220);
      localStorage.setItem(VOD_CACHE_KEY, JSON.stringify(compact));
    } catch (e) {}
  }

  function buildInitialRichCatalog() {
    const cachedVod = loadCachedVodCatalog();
    const xuperLiveChannels = extractAllLiveChannelsFromXuperExe();
    return groupSeriesAndDeduplicateVod([...cachedVod, ...TVPLUS_SPORTS_CHANNELS, ...xuperLiveChannels]);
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

