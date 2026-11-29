"use strict";

const LEAGUES = [
  { path: "soccer/mex.1", label: "Liga MX" },
  { path: "soccer/esp.1", label: "LaLiga" },
  { path: "soccer/eng.1", label: "Premier League" },
  { path: "soccer/uefa.champions", label: "Champions League" },
  { path: "soccer/arg.1", label: "Liga Argentina" },
  { path: "soccer/conmebol.libertadores", label: "Libertadores" },
  { path: "basketball/nba", label: "NBA" },
  { path: "racing/f1", label: "Fórmula 1" },
  { path: "mma/ufc", label: "UFC" }
];

let cachedMatches = null;
let cachedAt = 0;
const CACHE_TTL_MS = 5 * 60 * 1000;

async function fetchLeague(league) {
  const url = `https://site.api.espn.com/apis/site/v2/sports/${league.path}/scoreboard`;
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const res = await fetch(url, { signal: controller.signal });
    clearTimeout(timer);
    if (!res.ok) return [];
    const data = await res.json();
    const events = Array.isArray(data && data.events) ? data.events : [];
    return events.map((ev) => {
      const comp = (Array.isArray(ev.competitions) && ev.competitions[0]) || {};
      const competitors = Array.isArray(comp.competitors) ? comp.competitors : [];
      const home = competitors.find((c) => c.homeAway === "home") || competitors[0] || {};
      const away = competitors.find((c) => c.homeAway === "away") || competitors[1] || {};
      const st = (ev.status && ev.status.type) || {};
      const broadcasts = [];
      if (Array.isArray(comp.broadcasts)) {
        comp.broadcasts.forEach((b) => {
          if (Array.isArray(b.names)) {
            b.names.forEach((n) => {
              if (n && !broadcasts.includes(n)) broadcasts.push(n);
            });
          }
        });
      }
      const homeName = (home.team && (home.team.shortDisplayName || home.team.displayName)) || "";
      const awayName = (away.team && (away.team.shortDisplayName || away.team.displayName)) || "";
      const score =
        st.state === "in" || st.state === "post"
          ? `${away.score ?? "0"} - ${home.score ?? "0"}`
          : "";
      return {
        id: `sp-${ev.id}`,
        league: league.label,
        title: awayName && homeName ? `${awayName} vs ${homeName}` : ev.name || ev.shortName || "Evento",
        shortName: ev.shortName || "",
        date: ev.date || "",
        state: st.state || "pre",
        detail: st.shortDetail || st.description || "",
        score,
        broadcasts,
        awayLogo: (away.team && away.team.logo) || "",
        homeLogo: (home.team && home.team.logo) || ""
      };
    });
  } catch (e) {
    return [];
  }
}

async function getAgenda() {
  const now = Date.now();
  if (cachedMatches && now - cachedAt < CACHE_TTL_MS) {
    return cachedMatches;
  }
  const batches = await Promise.all(LEAGUES.map(fetchLeague));
  const all = batches.flat();
  const order = { in: 0, pre: 1, post: 2 };
  all.sort((a, b) => {
    const oa = order[a.state] ?? 1;
    const ob = order[b.state] ?? 1;
    if (oa !== ob) return oa - ob;
    return String(a.date || "").localeCompare(String(b.date || ""));
  });
  cachedMatches = all;
  cachedAt = now;
  return all;
}

module.exports = { getAgenda };
