"use strict";

var UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36";

var catalogCache = { items: null, at: 0 };
var detailCache = new Map();

function decodeHtmlEntities(str) {
  return String(str || "")
    .replace(/&#039;|&#39;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&#(\d+);/g, function (_, n) {
      return String.fromCharCode(Number(n));
    })
    .trim();
}

async function fetchText(url) {
  var res = await fetch(url, {
    headers: {
      "User-Agent": UA,
      Referer: "https://animeflv.or.at/",
    },
  });
  if (!res.ok) throw new Error("AnimeFLV HTTP " + res.status);
  return await res.text();
}

function parseDirectoryCards(html) {
  var items = [];
  var seen = new Set();
  var bodyIdx = html.indexOf("<body");
  var body = bodyIdx >= 0 ? html.slice(bodyIdx) : html;
  var re =
    /<a\s+class="thumbnail-link"\s+href="https?:\/\/animeflv\.or\.at\/anime\/([^"\/]+)\/?"[\s\S]*?<img[^>]+src="([^"]+)"[^>]*alt="([^"]*)"[\s\S]*?<h2[^>]*class="entry-title[^"]*"[^>]*>([\s\S]*?)<\/h2>/gi;
  var m;
  while ((m = re.exec(body)) !== null) {
    var slug = m[1];
    if (!slug || seen.has(slug)) continue;
    seen.add(slug);
    var poster = m[2];
    var title = decodeHtmlEntities(m[4].replace(/<[^>]+>/g, "")) || decodeHtmlEntities(m[3]);
    if (!title) continue;
    items.push({
      id: "aflv:" + slug,
      slug: slug,
      name: title,
      poster: poster,
      backdrop: poster,
      genres: ["Anime", "Sub Español"],
      kind: "ANIME",
      isSeries: true,
      isVod: true,
      isAnimeFlv: true,
    });
  }
  return items;
}

function parseDetailGenres(html) {
  var genres = [];
  var gRe = /<span[^>]*class="genre-tag"[^>]*>([\s\S]*?)<\/span>/gi;
  var gm;
  while ((gm = gRe.exec(html)) !== null) {
    var g = decodeHtmlEntities(gm[1].replace(/<[^>]+>/g, ""));
    if (g && genres.indexOf(g) === -1) genres.push(g);
  }
  return genres;
}

async function getCatalog(pages) {
  var count = Math.max(1, Math.min(20, Number(pages) || 15));
  if (catalogCache.items && Date.now() - catalogCache.at < 15 * 60 * 1000) {
    return catalogCache.items;
  }
  var dirUrls = [];
  for (var p = 1; p <= count; p++) {
    dirUrls.push(p === 1 ? "https://animeflv.or.at/anime/" : "https://animeflv.or.at/anime/page/" + p + "/");
  }
  var dirHtmls = await Promise.all(
    dirUrls.map(function (u) {
      return fetchText(u).catch(function () { return ""; });
    })
  );

  var bySlug = new Map();
  dirHtmls.forEach(function (h) {
    if (!h) return;
    parseDirectoryCards(h).forEach(function (it) {
      if (!bySlug.has(it.slug)) {
        it.genres = ["Anime"];
        bySlug.set(it.slug, it);
      }
    });
  });

  var all = Array.from(bySlug.values());
  var batchSize = 16;
  for (var i = 0; i < Math.min(all.length, 72); i += batchSize) {
    var slice = all.slice(i, i + batchSize);
    await Promise.all(
      slice.map(function (it) {
        return fetchText("https://animeflv.or.at/anime/" + it.slug + "/")
          .then(function (detHtml) {
            var gs = parseDetailGenres(detHtml);
            if (gs.length > 0) it.genres = gs;
          })
          .catch(function () {});
      })
    );
  }

  if (all.length > 0) {
    catalogCache = { items: all, at: Date.now() };
  }
  return all;
}

async function searchAnime(query) {
  var q = String(query || "").trim();
  if (!q) return [];
  var html = await fetchText("https://animeflv.or.at/?s=" + encodeURIComponent(q));
  return parseDirectoryCards(html);
}

async function getDetail(slug) {
  if (!slug) throw new Error("slug requerido");
  var cleanSlug = String(slug).replace(/^aflv:/, "").replace(/[^a-z0-9-_]/gi, "");
  var cached = detailCache.get(cleanSlug);
  if (cached && Date.now() - cached.at < 15 * 60 * 1000) {
    return cached.data;
  }
  var url = "https://animeflv.or.at/anime/" + cleanSlug + "/";
  var html = await fetchText(url);

  var titleMatch = html.match(/<h1[^>]*class="anime-title"[^>]*>([\s\S]*?)<\/h1>/i);
  var title = titleMatch ? decodeHtmlEntities(titleMatch[1].replace(/<[^>]+>/g, "")) : cleanSlug;

  var synMatch = html.match(/<div[^>]*class="anime-synopsis"[^>]*>[\s\S]*?<p>([\s\S]*?)<\/p>/i);
  var synopsis = synMatch ? decodeHtmlEntities(synMatch[1].replace(/<[^>]+>/g, "")) : "";

  var genres = ["Anime"];
  var gRe = /<span[^>]*class="genre-tag"[^>]*>([\s\S]*?)<\/span>/gi;
  var gm;
  while ((gm = gRe.exec(html)) !== null) {
    var g = decodeHtmlEntities(gm[1].replace(/<[^>]+>/g, ""));
    if (g && genres.indexOf(g) === -1) genres.push(g);
  }

  var maxEpMatch = html.match(/data-max-episode="(\d+)"/i);
  var maxEp = maxEpMatch ? Math.max(1, parseInt(maxEpMatch[1], 10)) : 12;
  var episodes = [];
  for (var i = 1; i <= maxEp; i++) {
    episodes.push({
      id: "aflv:" + cleanSlug + ":ep:" + i,
      episodeNum: i,
      title: "Episodio " + i,
      episodeUrl: "https://animeflv.or.at/" + cleanSlug + "-episodio-" + i + "/",
    });
  }

  var data = {
    slug: cleanSlug,
    title: title,
    synopsis: synopsis,
    genres: genres,
    episodes: episodes,
  };
  detailCache.set(cleanSlug, { data: data, at: Date.now() });
  return data;
}

async function resolveEpisode(episodeUrl) {
  if (!episodeUrl) throw new Error("episodeUrl requerido");
  var html = await fetchText(episodeUrl);
  var re = /data-(?:video|src|embed|url)="([^"]+)"/gi;
  var candidates = [];
  var m;
  while ((m = re.exec(html)) !== null) {
    try {
      var decoded = Buffer.from(m[1], "base64").toString("utf8");
      if (/^https?:\/\//i.test(decoded)) candidates.push(decoded);
    } catch (e) {}
  }
  var zilla = candidates.find(function (u) {
    return /player\.zilla-networks\.com\/m3u8\//i.test(u) || /\.m3u8(\?|$)/i.test(u);
  });
  if (!zilla) {
    throw new Error("No se encontró stream HLS directo para este episodio.");
  }
  return {
    url: zilla,
    headers: {
      "User-Agent": UA,
      Referer: "https://animeflv.or.at/",
    },
    isHls: true,
    candidates: candidates,
  };
}

module.exports = {
  getCatalog: getCatalog,
  searchAnime: searchAnime,
  getDetail: getDetail,
  resolveEpisode: resolveEpisode,
};
