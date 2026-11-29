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
const CACHE_TTL_MS = 45 * 1000; // 45s para marcadores en vivo tipo agenda deportiva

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
        eventId: String(ev.id || ""),
        sportPath: league.path,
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

const STANDINGS_LEAGUES = {
  "mex.1": { path: "soccer/mex.1", label: "Liga MX" },
  "esp.1": { path: "soccer/esp.1", label: "LaLiga" },
  "eng.1": { path: "soccer/eng.1", label: "Premier League" },
  "uefa.champions": { path: "soccer/uefa.champions", label: "Champions League" },
  "arg.1": { path: "soccer/arg.1", label: "Liga Argentina" },
  "nba": { path: "basketball/nba", label: "NBA" }
};
const standingsCache = new Map();

function pickStat(stats, names) {
  if (!Array.isArray(stats)) return "0";
  for (const n of names) {
    const hit = stats.find((s) => s && (s.name === n || s.abbreviation === n));
    if (hit) return hit.displayValue !== undefined ? String(hit.displayValue) : String(hit.value ?? "0");
  }
  return "0";
}

async function getStandings(leagueKey = "mex.1") {
  const cfg = STANDINGS_LEAGUES[leagueKey] || STANDINGS_LEAGUES["mex.1"];
  const now = Date.now();
  const cached = standingsCache.get(cfg.path);
  if (cached && now - cached.ts < 10 * 60 * 1000) return cached.data;

  const url = `https://site.api.espn.com/apis/v2/sports/${cfg.path}/standings`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Standings HTTP ${res.status}`);
  const data = await res.json();
  const group = (Array.isArray(data.children) && data.children[0]) || data;
  const entriesRaw = (group && group.standings && Array.isArray(group.standings.entries)) ? group.standings.entries : [];
  const entries = entriesRaw.map((ent, idx) => {
    const team = ent.team || {};
    const stats = ent.stats || [];
    const logo = (Array.isArray(team.logos) && team.logos[0] && team.logos[0].href) || team.logo || "";
    const rankStr = pickStat(stats, ["rank", "playoffSeed"]);
    return {
      rank: parseInt(rankStr, 10) || idx + 1,
      team: team.shortDisplayName || team.displayName || "Equipo",
      logo,
      gp: pickStat(stats, ["gamesPlayed", "GP"]),
      w: pickStat(stats, ["wins", "W"]),
      d: pickStat(stats, ["ties", "T", "draws"]),
      l: pickStat(stats, ["losses", "L"]),
      gd: pickStat(stats, ["pointDifferential", "GD", "differential"]),
      pts: pickStat(stats, ["points", "PTS", "winPercent", "PCT"])
    };
  });
  const payload = { league: cfg.label, leagueKey, isNba: cfg.path === "basketball/nba", entries };
  standingsCache.set(cfg.path, { ts: now, data: payload });
  return payload;
}

const STAT_LABELS_ES = {
  possessionPct: "Posesión (%)",
  totalShots: "Tiros Totales",
  shotsOnTarget: "Tiros a Puerta",
  wonCorners: "Tiros de Esquina",
  foulsCommitted: "Faltas",
  yellowCards: "Tarjetas Amarillas",
  redCards: "Tarjetas Rojas",
  saves: "Atajadas",
  passPct: "Precisión de Pases (%)",
  fieldGoalPct: "Tiros de Campo (%)",
  threePointFieldGoalPct: "Triples (%)",
  freeThrowPct: "Tiros Libres (%)",
  totalRebounds: "Rebotes",
  assists: "Asistencias",
  turnovers: "Pérdidas"
};

async function getMatchStats(sportPath, eventId) {
  if (!sportPath || !eventId) throw new Error("Falta sportPath o eventId");
  const url = `https://site.api.espn.com/apis/site/v2/sports/${sportPath}/summary?event=${encodeURIComponent(eventId)}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Summary HTTP ${res.status}`);
  const data = await res.json();
  const teamsRaw = (data.boxscore && Array.isArray(data.boxscore.teams)) ? data.boxscore.teams : [];
  const away = teamsRaw[0] || {};
  const home = teamsRaw[1] || {};
  const awayStats = Array.isArray(away.statistics) ? away.statistics : [];
  const homeStats = Array.isArray(home.statistics) ? home.statistics : [];

  const stats = [];
  Object.keys(STAT_LABELS_ES).forEach((key) => {
    const a = awayStats.find((s) => s && s.name === key);
    const h = homeStats.find((s) => s && s.name === key);
    if (a || h) {
      stats.push({
        label: STAT_LABELS_ES[key],
        away: (a && a.displayValue) || "0",
        home: (h && h.displayValue) || "0"
      });
    }
  });

  // Fallback si la competición trae otras métricas
  if (stats.length === 0 && awayStats.length > 0) {
    awayStats.slice(0, 10).forEach((a, i) => {
      const h = homeStats[i] || {};
      stats.push({
        label: a.label || a.name || "Dato",
        away: a.displayValue || "0",
        home: h.displayValue || "0"
      });
    });
  }

  return {
    awayTeam: (away.team && (away.team.shortDisplayName || away.team.displayName)) || "Visita",
    homeTeam: (home.team && (home.team.shortDisplayName || home.team.displayName)) || "Local",
    awayLogo: (away.team && away.team.logo) || "",
    homeLogo: (home.team && home.team.logo) || "",
    stats
  };
}

module.exports = { getAgenda, getStandings, getMatchStats };
