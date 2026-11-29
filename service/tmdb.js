"use strict";

const TMDB_BASE = "https://api.themoviedb.org/3";
const IMG_W500 = "https://image.tmdb.org/t/p/w500";
const IMG_W1280 = "https://image.tmdb.org/t/p/w1280";

const GENRE_NAMES = {
  28: "Acción",
  12: "Aventura",
  16: "Animación",
  35: "Comedia",
  80: "Crimen",
  99: "Documental",
  18: "Drama",
  10751: "Familiar",
  14: "Fantasía",
  36: "Historia",
  27: "Terror",
  10402: "Música",
  9648: "Misterio",
  10749: "Romance",
  878: "Ciencia Ficción",
  53: "Thriller",
  10752: "Guerra",
  37: "Western",
  10759: "Acción y Aventura",
  10762: "Infantil",
  10765: "Sci-Fi & Fantasía"
};

const cache = new Map();
const CACHE_TTL_MS = 10 * 60 * 1000;

function getCredentials() {
  const bearer = String(process.env.TMDB_BEARER_TOKEN || process.env.TMDB_TOKEN || "").trim();
  const apiKey = String(process.env.TMDB_API_KEY || "").trim();
  return { bearer, apiKey, enabled: Boolean(bearer || apiKey) };
}

async function tmdbFetch(endpointPath, params = {}) {
  const creds = getCredentials();
  if (!creds.enabled) throw new Error("TMDB_API_KEY no configurada");

  const qs = new URLSearchParams({ language: "es-MX", ...params });
  if (!creds.bearer && creds.apiKey) qs.set("api_key", creds.apiKey);

  const url = `${TMDB_BASE}${endpointPath}?${qs.toString()}`;
  const now = Date.now();
  const hit = cache.get(url);
  if (hit && now - hit.ts < CACHE_TTL_MS) return hit.data;

  const headers = { Accept: "application/json" };
  if (creds.bearer) headers.Authorization = `Bearer ${creds.bearer}`;

  const res = await fetch(url, { headers });
  if (!res.ok) throw new Error(`TMDB HTTP ${res.status}`);
  const data = await res.json();
  cache.set(url, { ts: now, data });
  return data;
}

function mapTmdbItem(raw, forcedMediaType) {
  const mediaType = forcedMediaType || raw.media_type || (raw.first_air_date ? "tv" : "movie");
  const isSeries = mediaType === "tv";
  const title = raw.title || raw.name || raw.original_title || raw.original_name || "Sin título";
  const dateStr = raw.release_date || raw.first_air_date || "";
  const year = dateStr ? dateStr.slice(0, 4) : "";
  const genres = Array.isArray(raw.genre_ids)
    ? raw.genre_ids.map((id) => GENRE_NAMES[id]).filter(Boolean)
    : Array.isArray(raw.genres)
      ? raw.genres.map((g) => g.name).filter(Boolean)
      : [];

  let category = isSeries ? "series" : "movies";
  if (genres.includes("Animación") || genres.includes("Infantil") || genres.includes("Familiar")) {
    category = raw.original_language === "ja" ? "anime" : "kids";
  }

  return {
    id: `tmdb_${mediaType}_${raw.id}`,
    tmdbId: raw.id,
    mediaType,
    title,
    name: title,
    alias: raw.original_title || raw.original_name || title,
    synopsis: raw.overview || "Sin descripción disponible en español.",
    score: raw.vote_average ? Number(raw.vote_average).toFixed(1) : "8.0",
    year,
    genres: genres.length > 0 ? genres : [isSeries ? "Series" : "Películas"],
    category,
    kind: isSeries ? "serie" : "película",
    type: isSeries ? "teleplay" : "movie",
    isSeries,
    poster: raw.poster_path ? `${IMG_W500}${raw.poster_path}` : "",
    landscape: raw.backdrop_path ? `${IMG_W1280}${raw.backdrop_path}` : (raw.poster_path ? `${IMG_W500}${raw.poster_path}` : ""),
    backdrop: raw.backdrop_path ? `${IMG_W1280}${raw.backdrop_path}` : "",
    row: "TMDB"
  };
}

async function getHome(root = "movies", pageNum = 1) {
  const creds = getCredentials();
  if (!creds.enabled) return { items: [] };

  let ep = "/discover/movie";
  let mediaType = "movie";
  const params = { page: String(pageNum), sort_by: "popularity.desc" };

  if (root === "series") {
    ep = "/discover/tv";
    mediaType = "tv";
  } else if (root === "kids") {
    ep = "/discover/movie";
    params.with_genres = "16,10751";
  } else if (root === "anime") {
    ep = "/discover/tv";
    mediaType = "tv";
    params.with_genres = "16";
    params.with_original_language = "ja";
  }

  const data = await tmdbFetch(ep, params);
  const items = Array.isArray(data.results) ? data.results.map((r) => mapTmdbItem(r, mediaType)) : [];
  return { items, pageNum, total: items.length };
}

async function search(query, pageNum = 1) {
  const creds = getCredentials();
  if (!creds.enabled || !query) return { items: [] };
  const data = await tmdbFetch("/search/multi", { query: String(query), page: String(pageNum) });
  const items = Array.isArray(data.results)
    ? data.results.filter((r) => r.media_type === "movie" || r.media_type === "tv").map((r) => mapTmdbItem(r))
    : [];
  return { items, pageNum, total: items.length };
}

module.exports = {
  isConfigured: () => getCredentials().enabled,
  getHome,
  search
};
