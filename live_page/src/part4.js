
var XACC = {r: {rk: 4, lead: true}, k: {rk: 2}, c: {}, v: {}, b: {test: true}}, XACC_ASOF = "Nov 8, 9:10 PM PT";
/* Nov 8 (Dom): Clay and Vegas aren't in FantasyPros' contest, so their spot shows our own grade - average points missed per player in the latest graded week (lower is better) */
function xGrade(s2){ try { const nm = {r: "ratcliffe", o: "drroto", d: "draftsharks", k: "koerner", c: "clay", v: "vegas", b: "rotoballer"}[s2], src = (typeof M !== "undefined" && M && M.acc && M.acc.src) || {}, wk = src[nm] || {};
  const ws = Object.keys(wk).map(Number).sort((a, b) => a - b); if (!ws.length) return null; const w = ws[ws.length - 1]; return {w, miss: wk[String(w)][0], n: wk[String(w)][1]}; } catch (e) { return null; } }
/* Dark Knight Live - rebuilt Nov 4-5 2026 after the old page was lost. Nov 5: needs-you panel, alert preview + finder, deadline chips, deep links, keys. Source of truth: dk-feeds/live_page/dark_knight_live.html */
"use strict";
const KEYS = ["MOST", "WINNERS", "HERS&HIS", "NEXTDOOR"];
const DK = {MOST: "DK1", WINNERS: "DK2", "HERS&HIS": "DK3", NEXTDOOR: "DK4"};
const DKP = {MOST: "DK I", WINNERS: "DK II", "HERS&HIS": "DK III", NEXTDOOR: "DK IV"};          /* printed form, as the alerts carry it */
const LGN = {MOST: "Most Important", WINNERS: "Winners & Sinners", "HERS&HIS": "Hers His Ver 2.0", NEXTDOOR: "Murrieta NextDoor"};
const LCOL = {MOST: "var(--l1)", WINNERS: "var(--l2)", "HERS&HIS": "var(--l3)", NEXTDOOR: "var(--l4)"};
const HEX = {MOST: "#5B9BF5", WINNERS: "#F0763A", "HERS&HIS": "#A98BFF", NEXTDOOR: "#4FD6CA"};
const SLUG = {MOST: "dk1", WINNERS: "dk2", "HERS&HIS": "dk3", NEXTDOOR: "dk4"};
const BYPRINT = {"DK I": "MOST", "DK II": "WINNERS", "DK III": "HERS&HIS", "DK IV": "NEXTDOOR"};
const LIVE_SYNC_TASK = "trig_014As1cm2kT6H6bXFSbQvJL6";   /* Refresh = pull the latest Dispatch build into this page */
const RSRV = "Claude Code Remote";

let S = null, M = null, A = null, MK = {}, H = null, TR = null, MV = null, DB = null, PK = null, BR = null;
const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"}[c]));
const f1 = (v) => (v === null || v === undefined || isNaN(v)) ? "–" : Number(v).toFixed(1);
/* Nov 8 (Dom): win probability always two digits - 01%, not 1% */
const wp2 = (v) => (v === null || v === undefined || isNaN(v)) ? "–" : String(Math.round(+v)).padStart(2, "0");
const pc = (v) => (v === null || v === undefined || isNaN(v)) ? "–" : Math.round(v * 100) + "%";
const pcs = (v) => (v === null || v === undefined || isNaN(v)) ? "–" : (v * 100 < 1 && v > 0 ? "<1%" : Math.round(v * 100) + "%");
const sgn = (v, d = 1) => (v > 0 ? "+" : v < 0 ? "−" : "±") + Math.abs(v).toFixed(d);
const norm = (n) => (n || "").normalize("NFKD").replace(/[̀-ͯ]/g, "").replace(/[.']/g, "").replace(/-/g, " ").trim()
  .replace(/\s+(jr|sr|ii|iii|iv|v)\.?$/i, "").toLowerCase().split(/\s+/).join(" ");
const store = {get(k, d){ try { const v = localStorage.getItem("dkl:" + k); return v === null ? d : JSON.parse(v); } catch(_){ return d; } },
               set(k, v){ try { localStorage.setItem("dkl:" + k, JSON.stringify(v)); } catch(_){} }};
/* Nov 22 (Dom: "make it faster"): one formatter per option set, reused - building a new one on every call was most of the page's redraw time */
const PTF = new Map(), PTK = ["weekday", "era", "year", "month", "day", "dayPeriod", "hour", "minute", "second", "fractionalSecondDigits", "timeStyle", "dateStyle"];
const PT = (iso, o) => { try { const k = JSON.stringify(o || {}); let f = PTF.get(k);
  if (!f){ const op = {timeZone: "America/Los_Angeles", ...o}; if (!PTK.some(x => x in op)) Object.assign(op, {year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric"});
    f = new Intl.DateTimeFormat("en-US", op); PTF.set(k, f); }
  const d = new Date(iso); return isNaN(d) ? "Invalid Date" : f.format(d); } catch(_){ return ""; } };
const ptTime = (iso) => PT(iso, {weekday: "short", hour: "numeric", minute: "2-digit"});
const ago = (iso) => { const m = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (!(m >= 0)) return ""; if (m < 1) return "just now"; if (m < 60) return m + " min ago"; const h = Math.floor(m / 60);
  if (h < 24) return h + " hr" + (m % 60 >= 30 && h < 6 ? " " + (m % 60) + " min" : "") + " ago"; const d = Math.floor(h / 24); return d + (d === 1 ? " day" : " days") + " ago"; };
const SMOOTH = () => { try { return matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth"; } catch(_){ return "auto"; } };
const dueMin = (iso) => (new Date(iso).getTime() - Date.now()) / 6e4;
const DUE = (iso) => { const m = Math.round(dueMin(iso)); if (!(m > 0)) return "now"; const d = Math.floor(m / 1440), h = Math.floor(m % 1440 / 60), mi = m % 60;
  return d ? d + "d " + h + "h" : h ? h + "h " + mi + "m" : mi + "m"; };
const KEYOF = {dk1: "MOST", dk2: "WINNERS", dk3: "HERS&HIS", dk4: "NEXTDOOR"};
/* Dec 16 (Dom: "Only dk4 is in play"): DK1-DK3 are out of the playoffs, so the page shows DK4 only.
   To show a league again, add its key back to LIVE_K. */
const LIVE_K = ["NEXTDOOR"], LIVE_N = LIVE_K.map(k => String(KEYS.indexOf(k) + 1));
if (LIVE_K.length === 1) document.documentElement.classList.add("one");
const lgS = (k) => S && S.leagues && LIVE_K.includes(k) ? S.leagues.find(L => L.key === k) : null;
const lgM = (k) => (M && M.leagues && M.leagues[k]) || {};


/* Nov 22 (Dom, voice): WEATHER MARKS on players. Color = how bad: yellow = worth noting (rain chance 30%+, wind 15+, gusts 25+),
   orange = likely to matter (rain 60%+, wind 20+, gusts 30+), red = a real problem for passing (snow, heavy rain, wind 25+, gusts 38+).
   Arrow = what it does to this player: down for QB/WR/TE/K (passing and kicking suffer), up for RB and defense (teams run more,
   offenses make mistakes). Domes and retractable roofs get no mark. More than 48 hours out = "early forecast". A direction, not points. */
/* flex/superflex slots carry no position: take it from the box score by name */
function wxPos(L, p){ if (p.pos) return p.pos; const B = L.box || {}; const r = [...(B.me || []), ...(B.op || [])].find(x => x.name === p.name && x.pos); return r ? r.pos : p.slot; }
const WXC = {y: "#F7C531", o: "#FF9A1F", r: "#FF4D57"};
const WXLV = {y: "Worth noting (3-7%)", o: "Likely to matter (7-12%)", r: "Real problem (12%+)"};
/* Dec 5 (Dom): the umbrella's color now comes from how much the weather actually changes this man's points (the same
   multiplier the win chances use - wxMult): under 3% = no mark, 3-7% yellow, 7-12% orange, 12%+ red; snow is at least orange.
   The arrow follows the real effect (running backs get a small down arrow - wet ball, slower game - defenses go up). */
function wxMk(tm, pos){
  const w = wxOf(tm);
  if (!w || w.roof === "dome" || w.roof === "retract" || w.temp === undefined || w.temp === null) return null;
  const pop = +w.pop || 0, wind = +w.wind || 0, gust = +w.gust || 0, snow = +w.snow || 0;
  const P = String(pos || "").toUpperCase().replace(/^(DST|D\/ST|D)$/, "DEF");
  const m = (typeof wxMult === "function") ? wxMult(tm, P) : 1, imp = m - 1, a = Math.abs(imp);
  let lv = a >= .12 ? "r" : a >= .07 ? "o" : a >= .03 ? "y" : null;
  if (snow > 0 && (lv === null || lv === "y")) lv = "o";
  if (!lv) return null;
  const dir = imp < -.001 ? "dn" : imp > .001 ? "up" : (/^(QB|WR|TE|K)$/.test(P) ? "dn" : /^DEF$/.test(P) ? "up" : "");
  const bits = [snow > 0 ? "snow" : "", pop >= 30 ? `rain ${Math.round(pop)}%` : "", wind >= 15 ? `wind ${Math.round(wind)} mph` : "", gust >= 25 ? `gusts ${Math.round(gust)}` : ""].filter(Boolean);
  const pct = Math.round(a * 100), eff = dir === "dn" ? `${P === "K" ? "hurts kicking" : P === "RB" ? "slows him a little" : "hurts passing"} (${pct ? "-" + pct + "%" : "small"})` : dir === "up" ? `offenses make mistakes - helps defense (+${pct}%)` : "";
  const early = w.ko ? (new Date(w.ko) - Date.now()) > 48 * 3600e3 : false;
  return {lv, dir, txt: bits.join(", "), eff, early, game: w.game || "", mult: m};
}
/* Dec 5 (Dom): points the weather moves for this man - Best Experts number x (multiplier - 1) */
function wxPts(L, p, x){ if (!x || !x.mult || x.mult === 1) return null; let pm = null; try { pm = bestPm(L); } catch(_){}
  const r = pm && pm[norm(p.name)], v = r && r[7] !== null && r[7] !== undefined ? +r[7] : (+p.proj || 0); if (!v) return null;
  const d = v * (x.mult - 1); return Math.abs(d) < .05 ? null : (d > 0 ? "+" : "-") + Math.abs(d).toFixed(1) + " pts"; }
const wxArrow = (x) => x.dir === "up" ? "▲" : x.dir === "dn" ? "▼" : "";
const wxTag = (x) => x ? `<span class="wmk ${x.lv}" title="${esc(WXLV[x.lv] + " - " + x.txt + (x.eff ? " - " + x.eff : ""))}">☂${wxArrow(x)}</span>` : "";
const wxLine = (x) => x ? `<div class="wmkl ${x.lv}">☂ ${esc(x.game)}: ${esc(x.txt)}${x.eff ? ` · ${wxArrow(x)} ${esc(x.eff)}` : ""}${x.early ? " · early forecast" : ""}</div>` : "";
/* Nov 22 (Dom): the league card says up front when your starters are in weather - worst color, and how many it hurts or helps */
function wxChip(L){
  const st = (L.box && L.box.me ? L.box.me : (L.players || [])).filter(r => !/^(BN|IR)/.test(r.slot || "") && !isDone(r) && !isLive(r));
  const xs = st.map(r => wxMk(r.tm, r.pos || r.slot)).filter(Boolean); if (!xs.length) return "";
  const worst = xs.some(x => x.lv === "r") ? "r" : xs.some(x => x.lv === "o") ? "o" : "y";
  const dn = xs.filter(x => x.dir === "dn").length, up = xs.filter(x => x.dir === "up").length;
  return `<span class="wmkc ${worst}" title="${esc(WXLV[worst])}">☂ <b>${xs.length}</b> starter${xs.length > 1 ? "s" : ""} in weather${dn ? ` · ${dn}▼` : ""}${up ? ` · ${up}▲` : ""}</span>`;
}
/* ---------- game state of a man ---------- */
const isDone = (p) => /^(Fin|Final|Bye|No game)/i.test((p.when || "").trim());
const koPast = (p) => { const t = typeof teamKo === "function" ? teamKo(p.tm) : null; return !!t && Date.now() >= t; };
const isLive = (p) => !isDone(p) && /(1st|2nd|3rd|4th|Half|OT|End|Q\d|In progress|Playing)/i.test(p.when || "");   /* Nov 8: the Dispatch read says "In progress" */
/* Nov 8 (Dom, Waddle): in-game status from the fast RotoWire news (models.ingame, written by sync_models.py) - "out" = ruled out
   mid-game (red, no more points counted), "trbl" = questionable to return / being checked (amber). Today's items only. */
const IGD = {m: -1, d: ""};
const igOf = (p) => { const I = M && M.ingame; if (!I || !I.players) return null;
  const mi = Math.floor(Date.now() / 6e4); if (IGD.m !== mi){ IGD.m = mi; IGD.d = PT(new Date().toISOString(), {month: "long", day: "numeric", year: "numeric"}); }
  if (I.day && I.day !== IGD.d) return null;
  return I.players[norm(p.name)] || null; };
const isOut = (p) => /^(O|IR|IR-R|NA|SUSP|PUP|COV)$/i.test((p.status || "").trim()) || ((igOf(p) || {}).s === "out" && !isDone(p));
const pts = (p) => (p.actual === null || p.actual === undefined) ? 0 : +p.actual;
const started = (p) => (isDone(p) && !/^(Bye|No game)/i.test((p.when || "").trim())) || isLive(p);   /* Nov 11 (Dom): a man on bye has not "started" - it was flipping DK4 to LIVE 0.0 TIED before kickoff */
/* each source's projected final for one man: Yahoo's live projection, or the expert's number (pm: [Ratcliffe, Clay, Koerner, Vegas]) */
const SRCI = {r: 0, c: 1, k: 2, v: 3, b: 4, d: 5, o: 6, x: 7};   /* Nov 24 PM (Dom): o = Dr. Roto, pillar 2 beside Ratcliffe */   /* Nov 24 (Dom): d = Draft Sharks, lineup check 2 in Koerner's place */   /* Nov 8: b = RotoBaller (testing) */   /* Nov 7 (Dom): v = Vegas props */
function manFinal(p, src, pm){
  if (isDone(p)) return pts(p);
  if (isOut(p)) return pts(p);
  if (src === "y") return Math.max(pts(p), +p.proj || 0);
  const e = pm && pm[norm(p.name)] ? pm[norm(p.name)][SRCI[src]] : null;
  const base = (e === null || e === undefined) ? (+p.proj || 0) : +e;
  if (!isLive(p)) return base;
  /* Nov 22 3:54 PM (Dom: "DK3 win probability looks off" - Ratcliffe 36% while up ~15 with Daniels still to play): a man in a
     game still had his WHOLE pregame number counted (pts + what's left of it), so Lawrence at 4 points late in the 4th was
     still worth 23. Now: how much of his game is left comes from Yahoo's own live projection against its morning number
     (Yahoo ticks that down with the clock), and the expert's number is scaled to it. */
  const y0 = pj0Of(p.name), yl = +p.proj;
  if (y0 > 0 && !isNaN(yl)) return pts(p) + Math.max(0, yl - pts(p)) * (base / y0);
  return pts(p) + Math.max(0, base - pts(p));
}
function pj0Of(name){ const g = M && M.pj0 && S && M.pj0.w === S.week && M.pj0.lg; if (!g) return 0;
  for (const k in g){ const v = g[k][name]; if (v !== undefined) return +v; } return 0; }
const phi = (z) => { const t = 1 / (1 + 0.2316419 * Math.abs(z)), d = 0.3989423 * Math.exp(-z * z / 2);
  const q = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274)))); return z > 0 ? 1 - q : q; };
/* Nov 28 (Dom: "the main meter ... should say best experts ... if two or three are the greatest at QB, average them; if only one
   is really great, just use his numbers ... it needs to go through this process every single week"): BEST EXPERTS. Each player's
   number = the average of the experts graded best at HIS position on the report card (every expert that qualifies there and is
   within 0.10 points a player of the best one; one clear leader = his number alone). Only an expert's OWN numbers count; if none of
   the best posted one for a player, Ratcliffe's stands in. Kickers and defenses (not graded yet) use Ratcliffe. Regraded with the
   report card, so the picks move by themselves every week. */
const BXI = {Ratcliffe: 0, Clay: 1, Koerner: 2, Vegas: 3, RotoBaller: 4, "Dr. Roto": 6};   /* Yahoo/Gotham are graded on the card; the meter uses them only when they win a position and their numbers are in the model */
function bestPicks(){ const P = (M && M.grades && M.grades.positions) || {}, out = {};
  for (const [pos, v] of Object.entries(P)){ const K = (r) => r.fact !== undefined ? r.fact : r.vs_r; /* Nov 28 (Dom): graded against the facts, every expert on the same players */
    const ok = (v.experts || []).filter(r => r.ok && K(r) !== null && BXI[r.name] !== undefined);
    if (!ok.length) continue;
    /* Nov 28 2:40 PM (Dom, settled: "we average the top two, and if there's a discrepancy of more than two points, then we discuss
       it"): the TOP TWO graded experts at the position are averaged - never one alone, never three. A 2+ point split between them on a
       player is flagged before kickoff (splitFlags). Replaces the 2:05 PM "#1 decides alone" change. */
    out[pos] = ok.slice().sort((a, b) => K(a) - K(b)).slice(0, 2).map(r => r.name); }
  return out; }
/* the 2-point flag: Dom's men not yet played where the two averaged experts are 2+ points apart (both must have posted their own number) */
function splitFlags(){ const BP = bestPicks(), out = []; if (!Object.keys(BP).length) return out;
  for (const k of KEYS){ const L = lgS(k); if (!L) continue; const pm = (M && M.pm && M.pm[L.key]) || {}, PO = (M && M.pmown && M.pmown[L.key]) || {};
    for (const p of L.players){ if (isDone(p) || isLive(p) || /^(Fin|Final)/i.test((p.when || "").trim())) continue; const pos = posOf(L, p), two = BP[pos]; if (!two || two.length < 2) continue;
      const kk = norm(p.name), a = pm[kk], own = PO[kk] || 0; if (!a) continue;
      const v = two.map(n => { const i = BXI[n]; return (own & (1 << i)) && a[i] !== null && a[i] !== undefined ? +a[i] : null; });
      if (v.some(x => x === null)) continue;
      const d = Math.abs(v[0] - v[1]); if (d >= 2) out.push({lg: ({MOST: "DK1", WINNERS: "DK2", "HERS&HIS": "DK3", NEXTDOOR: "DK4"})[k] || k, who: p.name, pos, slot: p.slot, when: p.when, a: two[0], av: v[0], b: two[1], bv: v[1], d, avg: (v[0] + v[1]) / 2}); } }
  return out.sort((x, y) => y.d - x.d); }
function posOf(L, p){ const s = String(p.pos || "").toUpperCase(); if (["QB", "RB", "WR", "TE", "K", "DEF"].includes(s)) return s;
  const x = ((lgM(L.key).xp || {}).players || {})[p.name]; if (x && x.pos) return String(x.pos).toUpperCase().replace("DST", "DEF");
  /* Dec 16: the starters list often carries no position for a flex/superflex man (George Pickens, Caleb Williams) - take it from the
     full roster read (L.box), so he gets his position's two best experts instead of Ratcliffe alone */
  for (const sd of ["me", "op"]){ const q = ((L.box || {})[sd] || []).find(r => norm(r.name) === norm(p.name)); if (q && q.pos){ const z = String(q.pos).toUpperCase().replace("DST", "DEF"); if (["QB", "RB", "WR", "TE", "K", "DEF"].includes(z)) return z; } }
  const sl = String(p.slot || "").toUpperCase(); return ["QB", "RB", "WR", "TE", "K", "DEF"].includes(sl) ? sl : ""; }
/* Dec 5 (Dom): the Best Experts number for every man on both sides, as one model row (index 7 = SRCI.x) - shared by bestModel and the battle chart */
function bestPm(L){ const pm = (M && M.pm && M.pm[L.key]) || {}, PO = (M && M.pmown && M.pmown[L.key]) || {}, BP = bestPicks();
  if (!Object.keys(BP).length) return null; const pmx = {};
  for (const p of [...L.players, ...L.oppPlayers, ...sideList(L, "me"), ...sideList(L, "op")]){ const k = norm(p.name), a = pm[k]; if (!a || pmx[k]) continue;
    const names = BP[posOf(L, p)] || ["Ratcliffe"], own = PO[k] || 0;
    const vals = names.map(n => BXI[n]).filter(i => (own & (1 << i)) && a[i] !== null && a[i] !== undefined).map(i => +a[i]);
    pmx[k] = a.slice(0, 7).concat([vals.length ? vals.reduce((x, y) => x + y, 0) / vals.length : a[0]]); }
  return pmx; }
/* Dec 5 (Dom): this week's weather multiplier for one man, from the build's forecast (M.wx) - outdoor games only */
function wxMult(tm, pos){ const w = M && M.wx && M.wx.teams ? M.wx.teams[String(tm || "").toUpperCase()] : null;
  if (!w || w.roof !== "out") return 1; const mm = (+w.rain || 0) * 25.4, hit = Math.min(.2, .004 * Math.max(0, (+w.gust || 0) - 20) + .01 * Math.min(mm, 10));
  if (hit <= .01) return 1; const P = String(pos || "").toUpperCase();
  return P === "K" ? 1 - Math.min(.3, 1.5 * hit) : P === "RB" ? 1 - .25 * hit : P === "DEF" ? 1 + .25 * hit : (P === "QB" || P === "WR" || P === "TE") ? 1 - hit : 1; }
function bestModel(L){ const pm = (M && M.pm && M.pm[L.key]) || {}, PO = (M && M.pmown && M.pmown[L.key]) || {}, BP = bestPicks();
  if (!Object.keys(BP).length) return null; const pmx = {};
  for (const p of [...sideList(L, "me"), ...sideList(L, "op")]){ const k = norm(p.name), a = pm[k]; if (!a) continue;
    const names = BP[posOf(L, p)] || ["Ratcliffe"], own = PO[k] || 0;
    const vals = names.map(n => BXI[n]).filter(i => (own & (1 << i)) && a[i] !== null && a[i] !== undefined).map(i => +a[i]);
    const v = vals.length ? vals.reduce((x, y) => x + y, 0) / vals.length : a[0];
    pmx[k] = a.slice(0, 7).concat([v]); }
  return liveModel(L, "x", pmx); }
function chance(L, src){
  /* Dec 4 5:27 AM (Dom: "it should be exactly with what we discussed ... fix it right now"): ONE Best Experts number everywhere.
     The simulator's run (top two graded experts by position, injury risk on Q/D tags, rivals filling empty seats from the wire,
     real points already scored) is the number; the page's own quick model is only the fallback when the build has none. */
  if (src === "x"){
    /* Dec 6 (Dom: "can we put that over top of what's already there?"): once any game this week has kicked off, the Best Experts
       chance runs LIVE on every page refresh - real points scored plus each man's remaining Best Experts number - instead of
       holding the pre-game simulator run all day. Before the first kickoff the simulator's number stands. */
    const goLive = [...L.players, ...L.oppPlayers].some(p => isLive(p) || (teamKo(p.tm) && Date.now() >= teamKo(p.tm) && !/^(Fin|Final)/i.test((p.when || "").trim())));
    if (goLive){ const lv = bestModel(L); if (lv !== null && lv !== undefined && !isNaN(lv)) return lv; }
    const bs = (lgM(L.key) || {}).best_sim; if (bs && bs.week !== null && bs.week !== undefined && !isNaN(bs.week)) return Math.round(+bs.week * 1000) / 10; return bestModel(L); }
  if (src === "d") return null;   /* Nov 28 (Dom: "let's just get rid of it"): Draft Sharks dropped */
  const pm = (M && M.pm && M.pm[L.key]) || {};
  const anyStarted = [...L.players, ...L.oppPlayers].some(p => isLive(p) || /^(Fin|Final)/i.test((p.when || "").trim()));   /* Nov 11: a man on BYE is not a started game - it flipped DK4 to the as-set read (opponent's empty kicker) and showed 84% instead of 70% */
  if (!anyStarted && src !== "y"){
    const set = (M && M.best && M.best[L.key] && (M.best[L.key].bestn || M.best[L.key].set)) || {};   /* Nov 10 (Dom): best lineups, both sides */
    const v = src === "r" ? set.ratcliffe : src === "k" ? set.koerner : src === "v" ? set.vegas : src === "b" ? set.rotoballer : src === "d" ? set.draftsharks : src === "o" ? set.drroto : src === "g" ? set.gotham : (set.clay ?? set.gotham);   /* the build's best-lineup number, both sides */
    if (v !== null && v !== undefined) return +v;
  }
  if (src === "y") return +L.pct;
  /* Nov 24 (Dom: "how do we know his numbers aren't being used?"): a source with no number for anyone this week (Koerner before
     FantasyLabs posts) has no chance at all - null, so it shows NOT POSTED and stays out of every calculation */
  if (src !== "g"){ const i = SRCI[src]; if (i !== undefined && !Object.values(pm).some(a => a && a[i] !== null && a[i] !== undefined)) return null; }
  return liveModel(L, src);
}
/* the same spread model run on one source's projected finals; for "y" it gives the chance Yahoo's own projections imply */
/* Nov 29 8 AM (Dom: "I thought we were already doing that"): rule 19 all week, not just before the first kickoff - each side plays its
   BEST legal lineup. The build lists the swaps (M.best[key].swap, with locking); a swap stands only while both men's games are
   still ahead (a starter already playing or done stays; a bench man whose game kicked off can't come in). */
/* Dec 16 1:55 PM (Dom: "use the best players for win probability. 53% is off with S. Tucker on my team"): the best lineup is
   now picked on the page with the BEST EXPERTS number (top two graded experts at each position, averaged) - the same number the
   simulator uses - for both sides, from the full roster read. Until now the page took its swaps from the build's RATCLIFFE lineup,
   so the projections benched Tucker (Ratcliffe 4.5) while the dial's simulator started him (Clay 14.2 + Vegas 12.9). A man whose
   game has started stays where he is; a bench man whose game has started can't come in. Falls back to the build's swaps. */
const SLOTOK = (slot, pos) => { const s = String(slot || "").toUpperCase(), P = String(pos || "").toUpperCase();
  if (["QB", "RB", "WR", "TE", "K", "DEF"].includes(s)) return s === P;
  if (s.includes("/")){ const m = {Q: "QB", W: "WR", R: "RB", T: "TE"}; return s.split("/").map(c => m[c]).includes(P); } return false; };
function bxVal(L, p){ const pm = (M && M.pm && M.pm[L.key]) || {}, PO = (M && M.pmown && M.pmown[L.key]) || {}, BP = bestPicks(), k = norm(p.name), a = pm[k];
  if (a){ const names = BP[posOf(L, p)] || ["Ratcliffe"], own = PO[k] || 0;
    const vals = names.map(n => BXI[n]).filter(i => (own & (1 << i)) && a[i] !== null && a[i] !== undefined).map(i => +a[i]);
    if (vals.length) return vals.reduce((x, y) => x + y, 0) / vals.length; if (a[0] !== null && a[0] !== undefined) return +a[0]; }
  return +(p.yp ?? p.proj ?? p.rp ?? 0) || 0; }
function bestSide(L, side){ const base = side === "me" ? L.players : L.oppPlayers, box = ((L.box || {})[side] || []);
  if (!box.length || !Object.keys(bestPicks()).length) return null;
  const locked = (p) => isDone(p) || isLive(p) || (teamKo(p.tm) && Date.now() >= teamKo(p.tm));
  const asRow = (q) => { const st = base.find(b => norm(b.name) === norm(q.name));
    return st ? st : {name: q.name, tm: q.tm || "", pos: q.pos || "", slot: "", proj: +(q.yp ?? q.rp ?? 0) || 0, actual: q.gs && q.gs !== "pre" ? +q.pts || 0 : null, when: q.when || "", status: q.status || "", best: true}; };
  const seats = base.map(b => ({slot: b.slot, cur: b})), used = new Set(), out = new Array(seats.length).fill(null);
  seats.forEach((st, i) => { const b = st.cur; if (!/^\(Empty/i.test(b.name || "") && locked(b)){ out[i] = b; used.add(norm(b.name)); } });
  const pool = box.filter(q => !/^(IR|IR\+|NA)$/i.test(q.slot || "") && !/^\(Empty/i.test(q.name || "") && !isOut(q) && !used.has(norm(q.name)) && !(q.slot === "BN" && locked(q)))
    .map(q => ({q, v: bxVal(L, q), pos: String(q.pos || "").toUpperCase().replace("DST", "DEF")}));
  const order = seats.map((st, i) => i).filter(i => out[i] === null).sort((a, b) => (String(seats[a].slot).includes("/") ? 1 : 0) - (String(seats[b].slot).includes("/") ? 1 : 0) || String(seats[a].slot).length - String(seats[b].slot).length);
  for (const i of order){ const c = pool.filter(x => !used.has(norm(x.q.name)) && SLOTOK(seats[i].slot, x.pos)).sort((a, b) => b.v - a.v)[0];
    if (c){ used.add(norm(c.q.name)); out[i] = Object.assign({}, asRow(c.q), {slot: seats[i].slot}); } else out[i] = seats[i].cur; }
  return out; }
function sideList(L, side){ const base = side === "me" ? L.players : L.oppPlayers;
  try { const bs = bestSide(L, side); if (bs) return bs; } catch(_){}
  const sw = (((M && M.best && M.best[L.key]) || {}).swap || {})[side] || []; if (!sw.length) return base;
  const out = base.slice();
  for (const [o, inn, v, tm, pos] of sw){ if (tm && teamKo(tm) && Date.now() >= teamKo(tm)) continue;
    const nu = {name: inn, tm: tm || "", pos: pos || "", slot: "", proj: v, actual: null, when: "", status: "", best: true};
    const i = out.findIndex(p => norm(p.name) === norm(o));
    /* Dec 16 (Dom: "the numbers need to be checked"): an EMPTY seat is always filled by the best bench man - an "(Empty)" row reads as
       a finished Bye, so the old guard skipped it and Arnold's kicker seat (Shrader on his bench) counted as 0 */
    if (i >= 0){ const p = out[i]; if (!/^\(Empty/i.test(p.name || "") && (isDone(p) || isLive(p) || (teamKo(p.tm) && Date.now() >= teamKo(p.tm)))) continue; out[i] = Object.assign(nu, {slot: p.slot}); }
    else if (/^\(Empty/i.test(o) || !o) out.push(nu); }
  return out; }
function liveModel(L, src, pmo){
  const pm = pmo || (M && M.pm && M.pm[L.key]) || {}, PL = sideList(L, "me"), OL = sideList(L, "op");
  /* Dec 6 (Dom: "make sure all the other numbers on my dial are correct"): every expert's live needle prices this week's weather
     on the part of a man's game still to play, the same way the Best Experts number does (Yahoo's own needle stays Yahoo's) */
  const wf = (p) => { const v = manFinal(p, src, pm); if (src === "y" || isDone(p) || isOut(p)) return v; const n = pts(p); return n + Math.max(0, v - n) * wxMult(p.tm, posOf(L, p)); };
  const me = PL.reduce((a, p) => a + wf(p), 0), op = OL.reduce((a, p) => a + wf(p), 0);
  const remain = [...PL, ...OL].reduce((a, p) => a + (isDone(p) || isOut(p) ? 0 : Math.max(0, manFinal(p, src, pm) - pts(p))), 0);
  const full = [...PL, ...OL].reduce((a, p) => a + Math.max(1, manFinal(p, src, pm)), 0) || 1;
  const sd = Math.max(1.5, 30 * Math.sqrt(Math.min(1, remain / full)));   /* the spread shrinks as the week is played */
  if (remain < .05) return me > op ? 100 : me < op ? 0 : 50;
  return Math.round(phi((me - op) / sd) * 100);
}
const finals = (L) => ({me: L.players.reduce((a, p) => a + manFinal(p, "y"), 0), op: L.oppPlayers.reduce((a, p) => a + manFinal(p, "y"), 0)});
/* Dec 5 (Dom: "make them correct"): projected finals on the Best Experts number with this week's weather - the same numbers the win chances use.
   Played = real points; a man still to play = real points so far + the rest of his Best Experts number x his game's weather. */
const finalsBest = (L) => { const pm = bestPm(L); if (!pm) return null;
  const f = (p) => { let v = manFinal(p, "x", pm) || 0; if (!isDone(p) && !isOut(p)){ const n = pts(p); v = n + Math.max(0, v - n) * wxMult(p.tm, posOf(L, p)); } return v; };
  return {me: sideList(L, "me").filter(isStarter).reduce((a, p) => a + f(p), 0), op: sideList(L, "op").filter(isStarter).reduce((a, p) => a + f(p), 0)}; };   /* rule 19: each side plays its best legal lineup */
const score = (list) => list.reduce((a, p) => a + pts(p), 0);
/* Nov 8 (Dom): only a seat he can still fix - a man whose game has kicked off can't be swapped, so he is not an empty-seat alert */
const emptySeats = (L) => L.players.filter(p => !isDone(p) && !isLive(p) && !(teamKo(p.tm) && Date.now() >= teamKo(p.tm)) && (isOut(p) || /^D$/i.test(p.status || "") || ((+p.proj || 0) === 0 && !(expertProj(p) > 0) && !isLive(p))));
const leftOf = (list) => list.filter(p => !isDone(p) && !isOut(p));
const settled = (L) => leftOf(L.players).length === 0 && leftOf(L.oppPlayers).length === 0;
function verdict(m){ const a = Math.abs(m);
  if (m >= 0) return a <= 3 ? "SURVIVED" : a <= 15 ? "WON" : a <= 40 ? "WON BIG" : "ROUT";
  return a <= 3 ? "ROBBED" : a <= 15 ? "LOST" : a <= 40 ? "BEATEN" : "BLOWN OUT"; }

/* ---------- alerts ---------- */
const AL_ORD = {red: 0, gold: 1, grey: 2, green: 3};
const AL_TAG = {red: "ACT NOW", gold: "MONITOR", grey: "NOTED", green: "RESOLVED"};
const WEEK = 7 * 864e5;
const mk = (id) => MK[id] || {};
function alertsAll(){ return (A && A.items) || []; }
function aLive(x){ const m = mk(x.id); if (m.deleted || m.cleared) return false;
  /* Nov 16 (Dom): news-sweep cards stay until he deletes or separates them */
  if (x.kind !== "sweep" && Date.now() - new Date(x.first_seen).getTime() > WEEK) return false;
  /* Nov 28 (Dom: "do both of those things"): a red card does NOT disappear just because he's seen it - red means something is still
     waiting on him, so it stays (marked opened) until he deletes or separates it or the system marks it handled. What DOES drop it:
     its deadline has passed (lock / waivers) - after that, acting on it is no longer possible, so it leaves the live list an hour later. */
  if (x.color === "red" && x.deadline_utc && Date.now() - new Date(x.deadline_utc).getTime() > 36e5) return false;
  return x.active !== false || x.color === "green"; }
/* Nov 22 (Dom): separated alerts are kept 2 days (was 7) */
const SEPKEEP = 2 * 864e5;
function aSep(x){ const m = mk(x.id); return !m.deleted && m.cleared && Date.now() - new Date(m.cleared).getTime() <= SEPKEEP; }
const aSort = (a, b) => (AL_ORD[a.color] - AL_ORD[b.color]) || (new Date(b.first_seen) - new Date(a.first_seen));
const aFor = (k, fn) => alertsAll().filter(x => BYPRINT[x.lg] === k && fn(x)).sort(aSort);
function worst(list){ return list.length ? list.slice().sort(aSort)[0].color : "none"; }
async function writeMarks(up){
  Object.assign(MK, up); renderAlertsOnly();
  if (!DB) return;
  try { await DB.doc("live/alert_marks").update(up); }
  catch(_){ try { await DB.doc("live/alert_marks").set(Object.assign({}, MK)); } catch(__){ rmsg("Couldn't save that on the page's database - it will come back on the next load.", 1); } }
}
let ARM = null, ARMT = null;
function armed(id){ if (ARM === id){ ARM = null; clearTimeout(ARMT); return true; }
  ARM = id; clearTimeout(ARMT); ARMT = setTimeout(() => { ARM = null; renderAll(); }, 5000); renderAll(); return false; }
const OPEN = new Set(), SHOWNOTED = new Set();

/* Nov 24 PM (Dom: "click on their number ... it should take you out to his alert cards"; "color them differently or name them differently
   so we know ... what these alert cards are"): every card says where it came from in a small colored label (Ratcliffe blue, Dr. Roto
   violet, news grey), and a league's alerts can be narrowed to one expert's cards by tapping that expert's number on the dial */
const XPAT = {ratcliffe: /Ratcliffe|\bFTN\b/, drroto: /Dr\.? ?Roto|DrRoto/i, draftsharks: /Draft Sharks|Smola/, koerner: /Koerner|FantasyLabs/, clay: /\bClay\b|\bESPN\b/, vegas: /Vegas|props?\b/, rotoballer: /RotoBaller/, yahoo: /Yahoo/, gotham: /Gotham|engine/};
const XNMS = {ratcliffe: "Ratcliffe", drroto: "Dr. Roto", draftsharks: "Draft Sharks", koerner: "Koerner", clay: "Clay", vegas: "Vegas", rotoballer: "RotoBaller", yahoo: "Yahoo", gotham: "Gotham"};
const XF = {};   /* league -> expert filter on the Alerts fold (null = all) */
function xsOf(x){ if (Array.isArray(x.xs)) return x.xs; const rc = (x.receipts || []).join(" "), m = /Clears the bar \(15% and 2\+ points this week\) on ([^.]+)\./.exec(rc);
  if (m) return Object.keys(XNMS).filter(e => m[1].includes(XNMS[e]));
  if (x.kind !== "sweep" && !x.feed) return [];   /* a system card naming several sources is nobody's card */
  const t = [x.src, x.feed, x.feed_title].filter(Boolean).join(" "); return Object.keys(XPAT).filter(e => e !== "yahoo" && e !== "gotham" && XPAT[e].test(t)); }
function xMatch(x, e){ return xsOf(x).includes(e); }
function xLab(x){ if (x.lab) return x.lab; const xs = xsOf(x); if (x.kind === "sweep") return xs.length ? XNMS[xs[0]] + " article" : "News"; return xs.length ? XNMS[xs[0]] + " numbers" : (x.feed ? "News" : "System"); }
/* Nov 25 4:40 PM (Dom: "they all need to go away after I look at them" ... "if there's updates again ... blinking again"): a card he has
   opened is SEEN - once closed it leaves the list (kept under "Show N seen") and comes back blinking only if the card is updated.
   Act-now (red) cards stay in the list until deleted or separated, steady once seen. */
function aSeen(x){ const m = mk(x.id); return !!m.read && !(x.updated_at && Date.parse(x.updated_at) > Date.parse(m.read)); }
const SHOWSEEN = new Set();
function alertCard(x, sep){
  const m = mk(x.id), op = OPEN.has(x.id), d = Math.floor((Date.now() - new Date(x.first_seen).getTime()) / 864e5);
  const age = d >= 1 ? d + (d === 1 ? " DAY" : " DAYS") : "NEW";
  const fresh = !aSeen(x);   /* Nov 25 (Dom): new or updated cards softly pulse until he opens them */
  return `<div class="al ${x.color}${m.read ? " read" : ""}${fresh ? " alnew" : ""}${op ? " open" : ""}" data-aid="${esc(x.id)}" tabindex="0" role="button" aria-expanded="${op}">
    <div class="row"><div class="tag">${AL_TAG[x.color] || "NOTED"}</div>
      <div class="main"><div class="w"><span class="age">${age}</span>${esc(PT(x.first_seen, {month: "short", day: "numeric", hour: "numeric", minute: "2-digit"}))}${x.deadline_utc && dueMin(x.deadline_utc) > 0 ? `<span class="dl${dueMin(x.deadline_utc) < 180 ? " hot" : ""}">${DUE(x.deadline_utc)} LEFT</span>` : ""}</div><div class="t"><span class="xlb x-${esc(xsOf(x)[0] || (x.kind === "sweep" || x.feed ? "news" : "sys"))}">${esc(xLab(x))}</span>${esc(x.title)}</div><div class="w">${esc(x.own || "")}${x.by ? " · " + esc(x.by) : ""}</div></div></div>
    <div class="b">${x.tie ? `<p><b>What it means:</b> ${esc(x.tie)}</p>` : ""}${x.fix ? `<p><b>Next:</b> ${esc(x.fix)}</p>` : ""}
      ${(x.receipts || []).length ? `<ul>${x.receipts.map(r => `<li>${esc(r)}</li>`).join("")}</ul>` : ""}
      <p class="note">Source: ${esc(x.src || "the Dispatch build")}${x.feed ? " · " + esc(x.feed) : ""} · built ${esc(x.built || "")}</p>
      <div class="acts"><button type="button" class="del" data-ado="del">Delete</button>${sep ? "" : `<button type="button" data-ado="sep">Separate</button>`}<button type="button" data-ado="close">Close</button></div></div>
  </div>`;
}
function alertsBlock(k){
  const all = aFor(k, aLive), xf = XF[k], list = xf ? all.filter(x => xMatch(x, xf)) : all;
  const xbar = xf ? `<div class="xfb"><span class="xlb x-${xf}">${esc(XNMS[xf] || xf)}</span><span>${list.length} of ${all.length} open alert${all.length === 1 ? "" : "s"} come from ${esc(XNMS[xf] || xf)}</span><button type="button" class="abtn" data-xfclear="${k}">Show all</button></div>` : "";
  if (!list.length) return xbar + `<div class="empty">${xf ? `No open ${esc(XNMS[xf] || xf)} alerts in ${DK[k]}.` : `No open alerts in ${DK[k]}.`}</div>`;
  const shown = list.filter(x => !aSeen(x) || OPEN.has(x.id) || x.color === "red"), seenL = list.filter(x => !shown.includes(x));
  const seenB = seenL.length ? (SHOWSEEN.has(k) ? seenL.map(x => alertCard(x)).join("") + `<button type="button" class="amore" data-seenf="${k}">Hide the ${seenL.length} you've seen</button>`
       : `<button type="button" class="amore" data-seenf="${k}">Show ${seenL.length} you've already seen</button>`) : "";
  const loud = shown.filter(x => x.color !== "grey"), quiet = shown.filter(x => x.color === "grey");
  const cnt = (c) => list.filter(x => x.color === c).length;
  return xbar + `<div class="ahd"><span class="tal">${cnt("red")} act now · ${cnt("gold")} monitor · ${cnt("grey")} noted</span>
    <button type="button" class="abtn${ARM === "del:" + k ? " arm" : ""}" data-abulk="del:${k}">${ARM === "del:" + k ? "Tap again to delete " + list.length : "Delete all"}</button>
    <button type="button" class="abtn sep${ARM === "sep:" + k ? " arm" : ""}" data-abulk="sep:${k}">${ARM === "sep:" + k ? "Tap again to separate " + list.length : "Separate all"}</button></div>
    <div class="alist">${loud.map(x => alertCard(x)).join("")}
    ${quiet.length ? (SHOWNOTED.has(k) ? quiet.map(x => alertCard(x)).join("") + `<button type="button" class="amore" data-noted="${k}">Hide the ${quiet.length} noted</button>`
       : `<button type="button" class="amore" data-noted="${k}">Show ${quiet.length} noted (under the 2-point line, opponents, bench news)</button>`) : ""}${!shown.length ? `<div class="empty">Nothing new in ${DK[k]} - you've seen every open alert.</div>` : ""}${seenB}</div>`;
}

/* ---------- clearing a league's other items until something real changes ---------- */
const xmk = (id) => MK["x:" + id] || null;
const shown = (id, sig) => { const c = xmk(id); return !c || c.sig !== sig; };
const sigMove = (m) => `${m.drop}|${Math.round((m.d_playoff || 0) * 100 / 3)}|${(m.d_playoff || 0) >= .25}`;
const sigCall = (c) => `${c.status}`;
const sigTrade = (t) => `${(t.give || []).join("+")}>${t.get}|${Math.round((t.d_playoff || 0) * 100 / 3)}`;
const moveId = (k, m) => `mv:${k}:${m.add}`, callId = (k, c) => `call:${k}:${c.starter}`, tradeId = (k, t) => `tr:${k}:${t.get}`;

/* ---------- the trail: one entry per Yahoo read, written by the page ---------- */
function trailEntries(){ const a = (TR && TR.entries) || [], b = (S && S.trail_srv) || [];   /* Nov 24: the sync's own points merged in (reads made while the page was closed) */
  if (!b.length) return a; const seen = new Set(b.map(e => e.t)); return a.filter(e => !seen.has(e.t)).concat(b).sort((x, y) => x.t < y.t ? -1 : x.t > y.t ? 1 : 0); }   /* the sync's point wins over the page's for the same read */
function snap(){
  if (!S || !S.leagues) return null;
  /* Nov 24: a point taken while the experts' data was still last week's (new week's read, old models) recorded 100% for everyone - skip it */
  const mw = /Week (\d+)/.exec((M && M.source) || ""); if (!mw || +mw[1] !== +S.week) return null;
  const e = {t: S.stamp, w: S.week, lg: {}};
  for (const L of S.leagues){
    const pl = {}; for (const p of [...L.players, ...L.oppPlayers]) pl[p.name] = Math.round(pts(p) * 100) / 100;
    e.lg[L.key] = {y: chance(L, "y"), r: chance(L, "r"), k: chance(L, "k"), d: chance(L, "d"), o: chance(L, "o"), c: chance(L, "c"), v: chance(L, "v"), me: +score(L.players).toFixed(2), op: +score(L.oppPlayers).toFixed(2), pl};
  }
  return e;
}
let trailBusy = false;
async function trailAdd(){
  if (!DB || !S || trailBusy || !TR) return;
  const es = trailEntries(); if (es.length && es[es.length - 1].t >= S.stamp) return;
  const e = snap(); if (!e) return;
  const next = es.concat([e]).slice(-160).map((x, i, arr) => i < arr.length - 3 ? {...x, lg: Object.fromEntries(Object.entries(x.lg).map(([k, v]) => [k, {...v, pl: undefined}]))} : x);
  trailBusy = true;
  try { await DB.doc("live/trail").set({entries: JSON.parse(JSON.stringify(next))}); TR = {entries: next}; }
  catch(_){} finally { trailBusy = false; }
}
/* the week's first read (Dom, Nov 5: "where we started to where we are now") */
function weekStart(k, src){ const w0 = M && M.wk0; if (w0 && S && w0.week === S.week && w0.lg && w0.lg[k] && w0.lg[k][src] !== null && w0.lg[k][src] !== undefined) return w0.lg[k][src];
  const e = trailEntries().find(e => S && e.w === S.week && e.lg[k] && e.lg[k][src] !== undefined && e.lg[k][src] !== null); return e ? e.lg[k][src] : null; }
function prevEntry(){ const es = trailEntries().filter(e => S && e.t < S.stamp && e.w === S.week); return es.length ? es[es.length - 1] : null; }

/* ---------- small charts ---------- */
function dial(v, col, id, v0){
  /* Nov 5 v2: the Yahoo needle - graded arc (red-amber-green behind a league-colored fill), 10-point ticks, glowing needle */
  v = Math.max(0, Math.min(100, +v || 0));
  const cx = 60, cy = 54, r = 44, A = (p) => Math.PI * (1 - p), P = (p, rr) => [cx + rr * Math.cos(A(p)), cy - rr * Math.sin(A(p))];
  const arc = (p0, p1, rr) => { const [x0, y0] = P(p0, rr), [x1, y1] = P(p1, rr); return `M${x0.toFixed(1)} ${y0.toFixed(1)} A${rr} ${rr} 0 0 1 ${x1.toFixed(1)} ${y1.toFixed(1)}`; };
  let ticks = ""; for (let t = 0; t <= 10; t++){ const [a0, b0] = P(t / 10, r + 6), [a1, b1] = P(t / 10, r + (t % 5 ? 9 : 11)); ticks += `<line x1="${a0.toFixed(1)}" y1="${b0.toFixed(1)}" x2="${a1.toFixed(1)}" y2="${b1.toFixed(1)}" stroke="${t === 5 ? "#C9CFDB" : "#3A4A6E"}" stroke-width="${t % 5 ? 1 : 1.6}"/>`; }
  const [nx, ny] = P(v / 100, r - 4), g = "g" + (id || "x");
  let ghost = ""; if (v0 !== null && v0 !== undefined && !isNaN(v0) && Math.round(v0) !== Math.round(v)){ const w0 = Math.max(0, Math.min(100, v0)), [gx, gy] = P(w0 / 100, r - 4), up = v > w0;
    ghost = `<path d="${arc(Math.min(w0, v) / 100, Math.max(w0, v) / 100, r + 9)}" stroke="${up ? "#4FD08A" : "#FF6B72"}" stroke-width="2.4" fill="none" stroke-linecap="round"/>
      <line x1="${cx}" y1="${cy}" x2="${gx.toFixed(1)}" y2="${gy.toFixed(1)}" stroke="#C9CFDB" stroke-width="1.6" stroke-dasharray="2.5 2.5" opacity=".75"/><circle cx="${gx.toFixed(1)}" cy="${gy.toFixed(1)}" r="2.6" fill="#0B1222" stroke="#C9CFDB" stroke-width="1.2"/>`; }
  return `<svg viewBox="0 0 120 64" aria-hidden="true"><defs><linearGradient id="${g}" x1="0" x2="1"><stop offset="0" stop-color="#FF4D57"/><stop offset=".5" stop-color="#F7B32B"/><stop offset="1" stop-color="#4FD08A"/></linearGradient>
    <filter id="${g}f" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="1.6"/></filter></defs>${ticks}
    <path d="${arc(0, 1, r)}" stroke="url(#${g})" stroke-opacity=".22" stroke-width="10" fill="none"/>
    <path d="${arc(0, Math.max(.01, v / 100), r)}" stroke="${col}" stroke-width="10" fill="none" stroke-linecap="round"/>${ghost}
    <line x1="${cx}" y1="${cy}" x2="${nx.toFixed(1)}" y2="${ny.toFixed(1)}" stroke="${col}" stroke-width="5" stroke-linecap="round" opacity=".55" filter="url(#${g}f)"/>
    <line x1="${cx}" y1="${cy}" x2="${nx.toFixed(1)}" y2="${ny.toFixed(1)}" stroke="#F4F6FA" stroke-width="2.2" stroke-linecap="round"/><circle cx="${cx}" cy="${cy}" r="4.5" fill="#F4F6FA"/><circle cx="${cx}" cy="${cy}" r="2" fill="${col}"/></svg>`;
}
/* Nov 7 (Dom: "a little round looking glass with the numbers in there ... showing up or down ... make it look creatively excellent"):
   one glass orb per source, stacked top to bottom under the Yahoo dial, Vegas first. The bezel ring starts at the bottom and climbs up the left side like a clock hand (25% = left, 50% = top, 75% = right; Dom, Nov 7)
   and takes its color from the red-amber-green scale; a small dot on the bezel marks where the week started; the number sits
   behind a glass sheen; the week's change rides beside it. */
const heat = (v) => { v = Math.max(0, Math.min(100, +v || 0)); const L = (a, b, t) => Math.round(a + (b - a) * t);
  const [c0, c1, t] = v < 50 ? [[255, 77, 87], [247, 179, 43], v / 50] : [[247, 179, 43], [79, 208, 138], (v - 50) / 50];
  return `rgb(${L(c0[0], c1[0], t)},${L(c0[1], c1[1], t)},${L(c0[2], c1[2], t)})`; };
/* Nov 10 8:35 AM (Dom): a clear, shiny glass bubble - no ring, no needle - with the chance to win inside (green 55%+, amber 45-55, red under 45) */
function glassBubble(v, id){
  v = Math.max(0, Math.min(100, +v || 0)); const g = "gb" + id, col = v >= 55 ? "#3DDC84" : v >= 45 ? "#F7B32B" : "#FF4D57";
  return `<svg viewBox="0 0 48 48" aria-hidden="true"><defs>
    <radialGradient id="${g}a" cx="50%" cy="42%" r="62%"><stop offset="0" stop-color="#2A3A5E" stop-opacity=".55"/><stop offset=".7" stop-color="#16213A" stop-opacity=".75"/><stop offset="1" stop-color="#0A1020" stop-opacity=".95"/></radialGradient>
    <radialGradient id="${g}r" cx="50%" cy="50%" r="50%"><stop offset=".78" stop-color="${col}" stop-opacity="0"/><stop offset="1" stop-color="${col}" stop-opacity=".45"/></radialGradient>
    <linearGradient id="${g}h" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".85"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
    <radialGradient id="${g}b" cx="50%" cy="100%" r="60%"><stop offset="0" stop-color="#fff" stop-opacity=".28"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs>
    <ellipse cx="24" cy="45.5" rx="13" ry="1.8" fill="#000" opacity=".35"/>
    <circle cx="24" cy="23" r="21" fill="url(#${g}a)"/>
    <circle cx="24" cy="23" r="21" fill="url(#${g}r)"/>
    <circle cx="24" cy="23" r="21" fill="none" stroke="rgba(255,255,255,.35)" stroke-width=".8"/>
    <ellipse cx="24" cy="38" rx="12" ry="5" fill="url(#${g}b)"/>
    <ellipse cx="19" cy="11.5" rx="11" ry="6.5" fill="url(#${g}h)" transform="rotate(-18 19 11.5)"/>
    <circle cx="33" cy="13" r="1.6" fill="#fff" opacity=".7"/>
    <text x="24" y="29.5" text-anchor="middle" font-family="Bebas Neue,Arial Narrow,sans-serif" font-size="19" fill="${col}" letter-spacing=".3" style="paint-order:stroke" stroke="#0A1020" stroke-width=".6">${wp2(v)}</text></svg>`;
}
function glassOrb(v, v0, tint, id, gold){
  v = Math.max(0, Math.min(100, +v || 0)); const c = 18, r = 15.2, C = 2 * Math.PI * r, col = heat(v), g = "o" + id;
  let dot = ""; if (v0 !== null && v0 !== undefined && !isNaN(v0)){ const a = (Math.max(0, Math.min(100, v0)) / 100) * 2 * Math.PI + Math.PI / 2;
    dot = `<circle cx="${(c + r * Math.cos(a)).toFixed(2)}" cy="${(c + r * Math.sin(a)).toFixed(2)}" r="1.9" fill="#0B1222" stroke="#EEF1F6" stroke-width=".9"/>`; }
  return `<svg viewBox="0 0 36 36" aria-hidden="true"><defs>
    <radialGradient id="${g}b" cx="50%" cy="38%" r="70%"><stop offset="0" stop-color="#121B30"/><stop offset="1" stop-color="#121B30"/></radialGradient>
    <linearGradient id="${g}s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
    <filter id="${g}f" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="1.3"/></filter></defs>
    ${gold ? `<circle cx="${c}" cy="${c}" r="17.3" fill="none" stroke="#EFD23E" stroke-opacity=".45" stroke-width=".8"/>` : ""}
    <circle cx="${c}" cy="${c}" r="${r}" fill="none" stroke="#1C2A48" stroke-width="2.8"/>
    <line x1="${c}" y1="${c - r - 2.4}" x2="${c}" y2="${c - r + 2.4}" stroke="#8A93A6" stroke-width=".8" opacity=".8"/><line x1="${c}" y1="${c + r - 2.4}" x2="${c}" y2="${c + r + 2.4}" stroke="#8A93A6" stroke-width=".8" opacity=".5"/>
    <circle cx="${c}" cy="${c}" r="${r}" fill="none" stroke="${col}" stroke-width="2.8" stroke-linecap="round" stroke-dasharray="${(C * v / 100).toFixed(2)} ${C.toFixed(2)}" transform="rotate(90 ${c} ${c})" opacity=".55" filter="url(#${g}f)"/>
    <circle cx="${c}" cy="${c}" r="${r}" fill="none" stroke="${col}" stroke-width="2.8" stroke-linecap="round" stroke-dasharray="${(C * v / 100).toFixed(2)} ${C.toFixed(2)}" transform="rotate(90 ${c} ${c})"/>${dot}
    <circle cx="${c}" cy="${c}" r="12.4" fill="url(#${g}b)" stroke="rgba(255,255,255,.16)" stroke-width=".7"/>
    <text x="${c}" y="${c + 4.6}" text-anchor="middle" font-family="Bebas Neue,Arial Narrow,sans-serif" font-size="13.5" fill="#fff" letter-spacing=".3">${wp2(v)}</text></svg>`;
}
/* a small expert needle: half arc, number underneath */
function miniDial(v, col, v0){
  v = Math.max(0, Math.min(100, +v || 0)); const cx = 20, cy = 19, r = 15, A = Math.PI * (1 - v / 100);
  let ghost = ""; if (v0 !== null && v0 !== undefined && !isNaN(v0) && Math.round(v0) !== Math.round(v)){ const B = Math.PI * (1 - Math.max(0, Math.min(100, v0)) / 100);
    ghost = `<line x1="${cx}" y1="${cy}" x2="${(cx + (r - 2) * Math.cos(B)).toFixed(1)}" y2="${(cy - (r - 2) * Math.sin(B)).toFixed(1)}" stroke="#C9CFDB" stroke-width="1.1" stroke-dasharray="1.6 1.6" opacity=".8"/>`; }
  const x1 = cx + r * Math.cos(A), y1 = cy - r * Math.sin(A);
  return `<svg viewBox="0 0 40 22" aria-hidden="true"><path d="M5 19 A15 15 0 0 1 35 19" stroke="#26365A" stroke-width="4.5" fill="none" stroke-linecap="round"/>
    <path d="M5 19 A15 15 0 0 1 ${x1.toFixed(1)} ${y1.toFixed(1)}" stroke="${col}" stroke-width="4.5" fill="none" stroke-linecap="round"/>
    <line x1="${cx}" y1="${cy}" x2="${(cx + (r - 3) * Math.cos(A)).toFixed(1)}" y2="${(cy - (r - 3) * Math.sin(A)).toFixed(1)}" stroke="#EEF1F6" stroke-width="1.4" stroke-linecap="round"/>${ghost}<circle cx="${cx}" cy="${cy}" r="2" fill="#EEF1F6"/></svg>`;
}
/* sparkline of the Yahoo chance read by read this week; 50% line dashed, last point marked */
function spark(vals, col){
  const P = vals.filter(v => v !== null && v !== undefined && !isNaN(v)); if (P.length < 2) return "";
  const W = 100, H = 22, X = (i) => 2 + (W - 4) * i / (P.length - 1), Y = (v) => 2 + (H - 4) * (1 - v / 100);
  const pts = P.map((v, i) => X(i).toFixed(1) + "," + Y(v).toFixed(1)).join(" ");
  return `<svg class="spk" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true"><line x1="2" x2="${W - 2}" y1="${Y(50)}" y2="${Y(50)}" stroke="#3A4A6E" stroke-dasharray="2 2" stroke-width="1" vector-effect="non-scaling-stroke"/>
    <polygon points="2,${H - 2} ${pts} ${X(P.length - 1).toFixed(1)},${H - 2}" fill="${col}" opacity=".18"/><polyline points="${pts}" fill="none" stroke="${col}" stroke-width="1.6" vector-effect="non-scaling-stroke"/>
    <circle cx="${X(P.length - 1).toFixed(1)}" cy="${Y(P[P.length - 1]).toFixed(1)}" r="2.2" fill="#fff"/></svg>`;
}
const bellSvg = `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 1.5c-2.5 0-4.2 2-4.2 4.4v2.6L2.5 11h11l-1.3-2.5V5.9C12.2 3.5 10.5 1.5 8 1.5Z" fill="currentColor"/><path d="M6.3 12.3a1.8 1.8 0 0 0 3.4 0" stroke="currentColor" stroke-width="1.4" fill="none" stroke-linecap="round"/></svg>`;
/* a line chart, 0-100 on Y, any number of series [{pts:[[x,y]], col, dash}] over x labels */
function lineChart(series, xlabels, h = 110){
  const W = 340, Ht = h, pl = 26, pr = 8, pt = 8, pb = 18, n = Math.max(2, xlabels.length);
  const X = (i) => pl + (W - pl - pr) * (n === 1 ? 0 : i / (n - 1)), Y = (v) => pt + (Ht - pt - pb) * (1 - v / 100);
  let g = "";
  for (const v of [0, 50, 100]) g += `<line x1="${pl}" x2="${W - pr}" y1="${Y(v)}" y2="${Y(v)}" stroke="${v === 50 ? "#3A4A6E" : "#1F2E50"}" stroke-width="1" ${v === 50 ? 'stroke-dasharray="3 3"' : ""}/><text x="${pl - 4}" y="${Y(v) + 3}" font-size="8.5" text-anchor="end" fill="#8A93A6" font-family="IBM Plex Mono,monospace">${v}</text>`;
  const step = Math.max(1, Math.ceil(n / 6));
  xlabels.forEach((t, i) => { if (i % step === 0 || i === n - 1) g += `<text x="${X(i)}" y="${Ht - 4}" font-size="8" text-anchor="middle" fill="#8A93A6" font-family="Poppins,sans-serif">${esc(t)}</text>`; });
  for (const s of series){
    const P = s.pts.filter(p => p[1] !== null && p[1] !== undefined && !isNaN(p[1]));
    if (!P.length) continue;
    g += `<polyline fill="none" stroke="${s.col}" stroke-width="${s.w || 2}" ${s.dash ? `stroke-dasharray="${s.dash}"` : ""} stroke-linejoin="round" points="${P.map(p => X(p[0]).toFixed(1) + "," + Y(p[1]).toFixed(1)).join(" ")}"/>`;
    const L = P[P.length - 1]; g += `<circle cx="${X(L[0]).toFixed(1)}" cy="${Y(L[1]).toFixed(1)}" r="3" fill="${s.col}"/>`;
  }
  return `<svg viewBox="0 0 ${W} ${Ht}" role="img">${g}</svg>`;
}
/* WEEKLY PROGRESS (Nov 5 v10, Dom: "it's not win probability once the games start... it's about progress in the games").
   Modeled on the Dispatch overview's mountains. The frame never moves: kickoff windows across the bottom, one fixed height.
   Each window is a triangle peak as tall as the points scored in it (yours in the league color, the opponent's silver);
   windows still to come show only as a faint outline. A gold NOW bar sweeps across the week. Under it, two fixed points
   tracks with a triangle marker at each side's actual points, then every game in this matchup with four quarter boxes
   that light up as quarters finish. No projections printed and no win chance - that lives on the meters. */
const QTXT = (t) => { t = String(t || "");
  if (/^(Fin|Final)/i.test(t)) return {done: 4, live: false};
  if (/OT/i.test(t)) return {done: 4, live: true};
  if (/Half/i.test(t)) return {done: 2, live: true};
  const e = /End\s*(?:of\s*)?(1st|2nd|3rd|4th|Q[1-4])/i.exec(t); if (e) return {done: {"1st": 1, "2nd": 2, "3rd": 3, "4th": 4, q1: 1, q2: 2, q3: 3, q4: 4}[e[1].toLowerCase()], live: true};
  const q = /(1st|2nd|3rd|4th|Q[1-4])/i.exec(t); if (q) return {done: {"1st": 0, "2nd": 1, "3rd": 2, "4th": 3, q1: 0, q2: 1, q3: 2, q4: 3}[q[1].toLowerCase()], live: true};
  return null; };
const TALIAS = {LAR: "LA", LA: "LAR", WSH: "WAS", WAS: "WSH", JAC: "JAX", JAX: "JAC", LV: "OAK", ARZ: "ARI", ARI: "ARZ"};
function wxOf(tm){ const T = (M && M.wx && M.wx.teams) || {}, t = (tm || "").toUpperCase(); return T[t] || T[TALIAS[t]] || null; }
function teamKo(tm){ const w = wxOf(tm); return w && w.ko ? new Date(w.ko).getTime() : null; }
function gameOf(tm){ const w = wxOf(tm); return w ? w.game : null; }
function windowsNow(){
  const ks = ((M && M.kicks) || []).map(x => new Date(Array.isArray(x) ? x[0] : x).getTime()).filter(t => !isNaN(t)).sort((a, b) => a - b);
  const lab = (M && M.windows) || ks.map(t => PT(new Date(t).toISOString(), {weekday: "short", hour: "numeric", minute: "2-digit"}).toUpperCase());
  return {ks, lab}; }
function winIdx(p, ks){
  const t = teamKo(p.tm); if (t !== null && ks.length){ let i = 0; ks.forEach((k, j) => { if (k <= t + 6e4) i = j; }); return i; }
  const lab = (M && M.windows) || [], r = whenRank(p.when); let i = -1; lab.forEach((l, j) => { if (whenRank(l) <= r) i = j; }); return i < 0 ? 0 : i; }
function gameState(game, ko){
  for (const k of KEYS){ const L = lgS(k); if (!L) continue;
    for (const p of [...L.players, ...L.oppPlayers]) if (gameOf(p.tm) === game){ const q = QTXT(p.when); if (q) return q; } }
  if (ko && Date.now() > ko + 3.4 * 36e5) return {done: 4, live: false, est: true};
  if (ko && Date.now() > ko){ const d = Math.min(3, Math.floor((Date.now() - ko) / (50 * 6e4))); return {done: d, live: true, est: true}; }
  return {done: 0, live: false}; }
function progress(L, k){
  const {ks, lab} = windowsNow(); const nW = Math.max(1, lab.length || ks.length);
  const me = score(L.players), op = score(L.oppPlayers), meL = leftOf(L.players).length, opL = leftOf(L.oppPlayers).length, col = HEX[k], id = gid();
  const sum = (list, fn) => { const a = Array(nW).fill(0); for (const p of list){ const i = Math.min(nW - 1, winIdx(p, ks)); a[i] += fn(p); } return a; };
  const playedA = sum(L.players, p => started(p) ? pts(p) : 0), playedB = sum(L.oppPlayers, p => started(p) ? pts(p) : 0);
  const fullA = sum(L.players, p => Math.max(0, started(p) ? pts(p) : manFinal(p, "y"))), fullB = sum(L.oppPlayers, p => Math.max(0, started(p) ? pts(p) : manFinal(p, "y")));
  const W = 340, H = 204, pl = 16, pr = 16, top = 50, base = 136, sp = (W - pl - pr) / Math.max(1, nW - 1), X = (i) => nW === 1 ? W / 2 : pl + i * sp, hw = Math.max(26, sp * .95);
  const sg = Math.max(14, sp * .4);   /* Nov 5 (Dom: "these are just pointed and they look stupid"): smooth hills, not triangles */
  const ridge = (arr) => { const n = 160, pts2 = []; for (let s2 = 0; s2 <= n; s2++){ const x = pl - 8 + (W - pl - pr + 16) * s2 / n; let v = 0; arr.forEach((h, i) => { v += h * Math.exp(-.5 * ((x - X(i)) / sg) ** 2); }); pts2.push([x, v]); } return pts2; };
  const peakOf = (arr) => Math.max(0, ...ridge(arr).map(q => q[1]));
  const yMax = Math.max(20, peakOf(fullA), peakOf(fullB), peakOf(playedA), peakOf(playedB)) * 1.1, Y = (v) => base - (base - top) * v / yMax;
  const area = (arr) => { const r = ridge(arr); return `M${r[0][0].toFixed(1)} ${base} ` + r.map(([x, v]) => `L${x.toFixed(1)} ${Y(v).toFixed(1)}`).join(" ") + ` L${r[r.length - 1][0].toFixed(1)} ${base} Z`; };
  const line = (arr) => ridge(arr).map(([x, v], i) => `${i ? "L" : "M"}${x.toFixed(1)} ${Y(v).toFixed(1)}`).join(" ");
  /* the NOW bar: where this moment sits among the kickoff windows */
  const now = Date.now(); let nx = pl - 8;
  if (ks.length){ if (now >= ks[ks.length - 1] + 3.4 * 36e5) nx = W - pr + 8; else if (now >= ks[0]){ let i = ks.findIndex((t, j) => now >= t && (j === ks.length - 1 || now < ks[j + 1]));
      const t0 = ks[i], t1 = i < ks.length - 1 ? ks[i + 1] : ks[i] + 3.4 * 36e5; nx = X(i) + (i < ks.length - 1 ? sp : 18) * Math.min(1, (now - t0) / (t1 - t0)); } }
  const mg = me - op, anyGo = [...L.players, ...L.oppPlayers].some(started);
  const tMax = Math.ceil(Math.max(60, finals(L).me, finals(L).op, me, op) * 1.15 / 20) * 20, TX = (v) => pl + (W - pl - pr) * Math.min(1, v / tMax);
  const track = (y, v, c, labTxt) => `<text x="${pl}" y="${y - 6}" font-size="8" font-weight="700" fill="${c}" font-family="Poppins,sans-serif" letter-spacing=".08em">${labTxt}</text>
    <rect x="${pl}" y="${y - 2.5}" width="${W - pl - pr}" height="5" rx="2.5" fill="#1C2A48"/><rect x="${pl}" y="${y - 2.5}" width="${Math.max(0, TX(v) - pl).toFixed(1)}" height="5" rx="2.5" fill="${c}"/>
    <path d="M${TX(v).toFixed(1)} ${y + 3} l-5 -9 h10 z" fill="${c}" stroke="#0B1222" stroke-width="1"/>`;
  let ax = ""; lab.forEach((t, i) => { const p2 = String(t).replace(/:00/, "").replace(/ (AM|PM)$/i, (m0) => m0.trim()[0].toLowerCase()); ax += `<text x="${X(i).toFixed(1)}" y="${base + 11}" text-anchor="${i === 0 ? "start" : i === nW - 1 ? "end" : "middle"}" font-size="7.6" fill="#8A93A6" font-family="Poppins,sans-serif">${esc(p2)}</text>`; });
  for (let v = 20; v < yMax; v += yMax > 90 ? 40 : 20) ax += `<line x1="${pl}" x2="${W - pr}" y1="${Y(v).toFixed(1)}" y2="${Y(v).toFixed(1)}" stroke="#17233F" stroke-dasharray="2 3"/><text x="${W - pr}" y="${(Y(v) - 2).toFixed(1)}" text-anchor="end" font-size="7" fill="#4F5B75" font-family="IBM Plex Mono,monospace">${v}</text>`;
  const svg = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(`You ${f1(me)} with ${meL} left, opponent ${f1(op)} with ${opL} left`)}">
    <defs><linearGradient id="${id}a" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="${col}" stop-opacity=".95"/><stop offset="1" stop-color="${col}" stop-opacity=".25"/></linearGradient>
      <linearGradient id="${id}b" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#C9CFDB" stop-opacity=".7"/><stop offset="1" stop-color="#C9CFDB" stop-opacity=".12"/></linearGradient>
      <linearGradient id="${id}fa" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="${col}" stop-opacity=".30"/><stop offset="1" stop-color="#16213A" stop-opacity=".2"/></linearGradient>
      <linearGradient id="${id}fb" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#5C677D" stop-opacity=".45"/><stop offset="1" stop-color="#16213A" stop-opacity=".2"/></linearGradient>
      <linearGradient id="${id}sky" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="${col}" stop-opacity="0"/><stop offset="1" stop-color="${col}" stop-opacity=".10"/></linearGradient>
      <filter id="${id}g" x="-20%" y="-50%" width="140%" height="200%"><feGaussianBlur stdDeviation="2.5"/></filter></defs>
    <rect x="0" y="${top - 10}" width="${W}" height="${base - top + 10}" fill="url(#${id}sky)"/>
    <text x="${pl}" y="15" font-size="22" fill="${col}" font-family="Bebas Neue,Arial Narrow,sans-serif" letter-spacing=".03em">YOU ${f1(me)}</text>
    <text x="${pl}" y="27" font-size="8" fill="#C9CFDB" font-family="Poppins,sans-serif" font-weight="600">${meL} LEFT TO PLAY</text>
    <text x="${W - pr}" y="15" text-anchor="end" font-size="22" fill="#E3E7EF" font-family="Bebas Neue,Arial Narrow,sans-serif" letter-spacing=".03em">OPP ${f1(op)}</text>
    <text x="${W - pr}" y="27" text-anchor="end" font-size="8" fill="#C9CFDB" font-family="Poppins,sans-serif" font-weight="600">${opL} LEFT TO PLAY</text>
    <text x="${W / 2}" y="15" text-anchor="middle" font-size="15" fill="${!anyGo || Math.abs(mg) < .05 ? "#EFD23E" : mg > 0 ? "#4FD08A" : "#FF6B72"}" font-family="Bebas Neue,Arial Narrow,sans-serif" letter-spacing=".05em">${!anyGo || Math.abs(mg) < .05 ? "EVEN" : (mg > 0 ? "UP " : "DOWN ") + Math.abs(mg).toFixed(1)}</text>
    ${ax}<line x1="${pl - 8}" x2="${W - pr + 8}" y1="${base}" y2="${base}" stroke="#2A3A5E"/>
    <path d="${area(fullB)}" fill="url(#${id}fb)"/><path d="${line(fullB)}" fill="none" stroke="#8A93A6" stroke-width="1" opacity=".45"/>
    <path d="${area(fullA)}" fill="url(#${id}fa)"/><path d="${line(fullA)}" fill="none" stroke="${col}" stroke-width="1" opacity=".5"/>
    <path d="${area(playedB)}" fill="url(#${id}b)"/><path d="${line(playedB)}" fill="none" stroke="#E3E7EF" stroke-width="1.4" opacity=".9"/>
    <path d="${area(playedA)}" fill="url(#${id}a)" opacity=".92"/><path d="${line(playedA)}" fill="none" stroke="${col}" stroke-width="5" opacity=".45" filter="url(#${id}g)"/><path d="${line(playedA)}" fill="none" stroke="${col}" stroke-width="2"/>
    ${lab.map((_, i) => `<circle cx="${X(i).toFixed(1)}" cy="${base}" r="2.2" fill="${ks[i] && now >= ks[i] ? "#EFD23E" : "#3A4A6E"}"/>`).join("")}
    <line x1="${nx.toFixed(1)}" x2="${nx.toFixed(1)}" y1="${top - 6}" y2="${base}" stroke="#EFD23E" stroke-width="5" opacity=".35" filter="url(#${id}g)"/>
    <line x1="${nx.toFixed(1)}" x2="${nx.toFixed(1)}" y1="${top - 6}" y2="${base}" stroke="#EFD23E" stroke-width="1.6"/>
    <text x="${Math.max(pl - 6, Math.min(W - pr + 6, nx)).toFixed(1)}" y="${top - 9}" text-anchor="${nx < pl + 20 ? "start" : nx > W - pr - 20 ? "end" : "middle"}" font-size="7.5" font-weight="700" fill="#EFD23E" font-family="Poppins,sans-serif" letter-spacing=".1em">NOW</text>
    ${track(base + 31, me, col, "YOU")}${track(base + 56, op, "#C9CFDB", "OPP")}
    <text x="${W - pr}" y="${base + 25}" text-anchor="end" font-size="7" fill="#4F5B75" font-family="IBM Plex Mono,monospace">0 – ${tMax} pts</text></svg>`;
  /* every game in this matchup, four quarter boxes each */
  const gm = {};
  for (const [side, list] of [["me", L.players], ["op", L.oppPlayers]]) for (const p of list){ const g = gameOf(p.tm) || (p.tm ? p.tm + " game" : null); if (!g) continue;
    const e = gm[g] = gm[g] || {g, ko: teamKo(p.tm), when: p.when, me: 0, op: 0}; e[side]++; }
  const games = Object.values(gm).sort((a, b) => (a.ko ?? 9e15) - (b.ko ?? 9e15) || a.g.localeCompare(b.g));
  const gHtml = games.map(x => { const q = gameState(x.g, x.ko), d = q.done, fin = d >= 4 && !q.live;
    const box = [0, 1, 2, 3].map(i => `<i class="${i < d ? "on" : q.live && i === d ? "go" : ""}"></i>`).join("");
    const kt = x.ko ? PT(new Date(x.ko).toISOString(), {weekday: "short", hour: "numeric", minute: "2-digit"}) : (x.when || "");
    return `<div class="gm${fin ? " fin" : q.live ? " live" : ""}" title="${esc(x.g)} · ${esc(kt)}${fin ? " · final" : q.live ? " · live" : ""} · ${x.me} yours, ${x.op} his"><b>${esc(x.g.replace(/ game$/, "").replace(/ @ /, "@"))}</b><span class="qb">${box}</span><span class="gw">${x.me ? `<span class="me">${x.me}</span>` : ""}${x.me && x.op ? "/" : ""}${x.op ? `<span class="op">${x.op}</span>` : ""}</span></div>`; }).join("");
  return `<div class="chartbox prog"><div class="ct">Weekly progress</div>${svg}
    <div class="gms">${gHtml}</div></div>`;
}
/* score range: p10-p90 bars for both sides on one scale, median marked, live score as a tick */
function rangeChart(sc, live){
  if (!sc || !sc.me || !sc.opp) return "";
  const all = [...sc.me, ...sc.opp, ...(live.me > 0 || live.op > 0 ? [live.me, live.op] : [])].filter(v => v !== null && !isNaN(v));
  const lo = Math.floor(Math.min(...all) / 10) * 10 - 5, hi = Math.ceil(Math.max(...all) / 10) * 10 + 5;
  const W = 340, X = (v) => 10 + (W - 20) * (v - lo) / (hi - lo);
  const row = (y, s, col, lab) => `<text x="10" y="${y - 7}" font-size="9" fill="#C9CFDB" font-family="Poppins,sans-serif" font-weight="700">${lab}</text>
    <rect x="${X(s[0])}" y="${y - 4}" width="${Math.max(2, X(s[2]) - X(s[0]))}" height="9" rx="2" fill="${col}" opacity=".35"/>
    <line x1="${X(s[1])}" x2="${X(s[1])}" y1="${y - 7}" y2="${y + 8}" stroke="${col}" stroke-width="3"/>
    <text x="${X(s[1])}" y="${y + 18}" font-size="8.5" text-anchor="middle" fill="#EEF1F6" font-family="IBM Plex Mono,monospace">${s[1].toFixed(0)}</text>`;
  let g = row(22, sc.me, "#EEF1F6", "YOU") + row(58, sc.opp, "#8A93A6", "OPPONENT");
  for (let v = Math.ceil(lo / 20) * 20; v <= hi; v += 20) g += `<text x="${X(v)}" y="86" font-size="8" text-anchor="middle" fill="#5C677D" font-family="IBM Plex Mono,monospace">${v}</text>`;
  return `<svg viewBox="0 0 ${W} 90" role="img">${g}</svg>`;
}

/* ---------- status line ---------- */
const SCHED = {   /* Pacific schedule the page knows: Yahoo reads and the hourly Live sync */
  yahoo(d){ return d === 0 ? [[3, 50], ...Array.from({length: 13}, (_, i) => [8 + i, 50])] : d === 7 ? [] : [[3, 25], [9, 25], [13, 25], [16, 25], [18, 25], [21, 25]]; },
  /* Nov 8 8:30 PM: the real Live syncs - hourly at :25 (4:25 AM-11:25 PM), plus game-window syncs every 20 min with it:
     Sunday :45 (9:45 AM-8:45 PM) and :05 (10:05 AM-9:05 PM); Monday and Thursday :45 (4:45-8:45 PM) and :05 (5:05-9:05 PM) */
  sync(d){ const R = (a, b, m) => Array.from({length: b - a + 1}, (_, i) => [a + i, m]);
    /* Nov 22 (Dom): Sundays every 10 minutes, 7:55 AM-9:05 PM - :05 :15 :25(hourly) :35 :45 :55. Mon/Thu nights stay every 15.
       Nov 15 (Dom): game windows every 15 minutes - syncs at :05 :20 :35 :50, each right after a build (builds :08 :23 :38 :53) */
    return [...R(4, 23, 25), ...(d === 0 ? [...R(8, 21, 5), ...R(8, 20, 15), ...R(8, 20, 35), ...R(8, 20, 45), ...R(7, 20, 55), ...(((M && M.kicks) || []).some(x => { const t = new Date(Array.isArray(x) ? x[0] : x), n = new Date(); return !isNaN(t) && t.toDateString() === n.toDateString() && t.getHours() < 10; }) ? [...R(6, 7, 20), ...R(6, 7, 35), ...R(6, 6, 50), ...R(7, 7, 5)] : [])] : d === 1 || d === 4 ? [...R(17, 20, 20), ...R(17, 20, 35), ...R(17, 20, 50), ...R(17, 21, 5)] : []), ...offDay(d)]; }
};
/* Nov 15 (Dom: "add Saturdays"): off-day games (Sat, Wed, Fri, Thanksgiving/Christmas day games) get the 15-minute syncs too,
   from 40 min before the first kickoff that day to 3h50m after the last - except where the Sun/Mon/Thu syncs already run */
function offDay(d){ if (d === 0) return []; const f = new Intl.DateTimeFormat("en-US", {timeZone: "America/Los_Angeles", weekday: "short", hour: "numeric", minute: "numeric", hour12: false}), now = Date.now();
  const ms = ((M && M.kicks) || []).map(x => new Date(Array.isArray(x) ? x[0] : x)).filter(t => !isNaN(t) && t - now > -864e5 && t - now < 6 * 864e5).map(t => Object.fromEntries(f.formatToParts(t).map(x => [x.type, x.value])))
    .filter(p => ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(p.weekday) === d).map(p => (+p.hour % 24) * 60 + (+p.minute));
  if (!ms.length) return []; const a = Math.min(...ms) - 40, b = Math.max(...ms) + 230, out = [];
  for (let h = 0; h < 24; h++) for (const mi of [5, 20, 35, 50]){ const m = h * 60 + mi; if (m >= a && m <= b && !((d === 1 || d === 4) && h >= 17)) out.push([h, mi]); }
  return out; }
function pacNow(){ const p = Object.fromEntries(new Intl.DateTimeFormat("en-US", {timeZone: "America/Los_Angeles", weekday: "short", hour: "numeric", minute: "numeric", hour12: false}).formatToParts(new Date()).map(x => [x.type, x.value]));
  return {d: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(p.weekday), m: (+p.hour % 24) * 60 + (+p.minute)}; }
function nextRun(){ const n = pacNow(); let best = null;
  for (let add = 0; add < 2 && best === null; add++){ const d = (n.d + add) % 7;
    for (const [lab, fn] of [["Yahoo read", SCHED.yahoo], ["Live sync", SCHED.sync]]) for (const [h, mi] of fn(d)){ const t = h * 60 + mi + add * 1440;
      if (t > n.m && (best === null || t < best.t)) best = {t, lab}; } }
  if (!best) return ""; const t = best.t % 1440, h = Math.floor(t / 60), mi = t % 60;
  return `${best.t >= 1440 ? "tomorrow " : ""}${(h % 12) || 12}:${String(mi).padStart(2, "0")} ${h < 12 ? "AM" : "PM"} (${best.lab})`; }
/* the next time the Live page gets new data (next Live sync), as "8:45 PM" or "Mon 4:25 AM" */
function nextUpdate(){ const n = pacNow(); let best = null;
  for (let add = 0; add < 3 && best === null; add++){ const d = (n.d + add) % 7; for (const [h, mi] of SCHED.sync(d)){ const t = h * 60 + mi + add * 1440; if (t > n.m && (best === null || t < best)) best = t; } }
  if (best === null) return ""; const t = best % 1440, h = Math.floor(t / 60), mi = t % 60, dd = Math.floor(best / 1440);
  return `${dd ? ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][(n.d + dd) % 7] + " " : ""}${(h % 12) || 12}:${String(mi).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`; }
function nextMins(){ const n = pacNow(); let best = null;   /* minutes to the next scheduled Yahoo read */
  for (let add = 0; add < 2 && best === null; add++){ const d = (n.d + add) % 7; for (const [h, mi] of SCHED.yahoo(d)){ const t = h * 60 + mi + add * 1440; if (t > n.m && (best === null || t < best)) best = t; } }
  return best === null ? null : best - n.m; }
function lastYahooSlotMin(){ const n = pacNow(); let best = null;
  for (let back = 0; back < 2; back++){ const d = (n.d - back + 7) % 7; for (const [h, mi] of SCHED.yahoo(d)){ const t = h * 60 + mi - back * 1440; if (t <= n.m && (best === null || t > best)) best = t; } }
  return best === null ? null : n.m - best; }
function lights(){
  const st = (M && M.status) || {}, age = S ? (Date.now() - new Date(S.stamp).getTime()) / 6e4 : 1e9, since = lastYahooSlotMin();
  let y = "grey"; if (S){ y = age < 14 * 60 ? "green" : age < 26 * 60 ? "yellow" : "red"; if (since !== null && age > since + 75) y = age < 26 * 60 ? "yellow" : "red"; if (st.yahoo && st.yahoo.ok === false) y = "red"; }
  const d = H ? (H.worst === "red" ? "red" : H.worst === "yellow" ? "yellow" : "green") : "grey";
  return {y, d, late: S && since !== null && age > since + 75};
}
/* Nov 17 (Dom): the FEEDS light (renamed from Player News at his call; order Yahoo, Data, Feeds, Action) - the news sweep that reads ten sites four times a day (4 AM, 10 AM, 2 PM, 7 PM PT).
   red = a sweep is late; yellow = a site wasn't read (named) or the sweep saved no site checklist; green = all ten read on time. */
function playerNews(){
  const nc = A && A.news_checked ? new Date(A.news_checked) : null, ns = (A && A.news_sources) || {};
  if (!A) return {c: "grey", t: "no alerts read yet"};
  const pt = new Date(new Date().toLocaleString("en-US", {timeZone: "America/Los_Angeles"})), off = new Date() - pt;
  let due = null;
  for (let dd = 0; dd < 2; dd++) for (const h of [4, 10, 14, 19]){ const t = new Date(pt); t.setDate(t.getDate() - dd); t.setHours(h, 0, 0, 0);
    if (t.getTime() + 50 * 6e4 <= pt.getTime() && (!due || t > due)) due = t; }
  const dueReal = due ? new Date(due.getTime() + off) : null;
  if (!nc || (dueReal && nc < new Date(dueReal.getTime() - 10 * 6e4)))
    return {c: "red", t: `the ${due ? due.toLocaleTimeString("en-US", {hour: "numeric"}) : ""} read is late - last ${nc ? ptTime(nc.toISOString()) : "never"}`};
  /* Nov 23 4:09 AM (Dom: "there's a difference between reading sources and being broken"): red only when OUR system is
     broken (the sweep didn't run, crashed or couldn't save - caught above). A site down or locked on their end keeps the
     light green; the light names each one and why, so we know. */
  const ks = Object.keys(ns), bad = ks.filter(k => !["read", "nothing new"].includes((ns[k] || {}).status || ns[k]));
  if (!ks.length) return {c: "green", t: `read ${ptTime(nc.toISOString())} (no site checklist saved)`, miss: []};
  const miss = bad.map(k => `${k} (${(ns[k] || {}).status || ns[k]}${(ns[k] || {}).note ? ": " + String(ns[k].note).slice(0, 80) : ""})`);
  return {c: "green", t: `${ks.length - bad.length} of ${ks.length} sites read ${ptTime(nc.toISOString())}` + (miss.length ? ` · not reached on their end: ${miss.join("; ")}` : ""), miss};
}
setInterval(() => { try { renderStatus(); } catch(e){} }, 30000);
function renderStatus(){
  const l = lights(); $("#ltY").className = "lt " + l.y; $("#ltD").className = "lt " + l.d;
  { const pn = playerNews(), e = $("#ltP"); if (e){ e.className = "lt " + pn.c; e.title = "Feeds: " + pn.t; } }
  if (!S){ $("#statTxt").innerHTML = "Waiting for the first read."; return; }
  { const nw = new Date().toISOString();   /* Dec 13 (Dom): the status line shows the time NOW (ticks every 30 s); the scores' own read time sits beside it */
    $("#statTxt").innerHTML = `<b>${esc(PT(nw, {weekday: "short"}))}, ${esc(PT(nw, {month: "short", day: "numeric"}))} · ${esc(PT(nw, {hour: "numeric", minute: "2-digit"}))}</b>`
      + (l.late ? ` · <span class="late">scores ${esc(ptTime(S.stamp))} · ${esc(ago(S.stamp))}</span>` : ` <span class="mute">· scores ${esc(PT(S.stamp, {hour: "numeric", minute: "2-digit"}))}</span>`); }
  const kk = nextKick(), hn = $("#hcNext"); if (hn) hn.innerHTML = `Next update ${esc(nextRun())}${kk ? ` · next kickoff in <b>${esc(kk)}</b>` : ""}.`;
  if (FEED_ERR.size) $("#statTxt").innerHTML += ` · <span class="late">Live feed dropped, reconnecting</span>`;
  { const pn = playerNews(); if (pn.miss && pn.miss.length) $("#statTxt").innerHTML += `<div class="fmiss">Feeds ok · not reached on their end: ${esc(pn.miss.map(x => x.split(" (")[0]).join(", "))}</div>`; }
  $("#wk").textContent = "NFL WEEK " + (S.week || "");
  const fb = $("#sfail"), AL = S.alert;
  if (AL && (typeof AL === "string" ? AL.trim() : (AL.msg || AL.message || AL.text || AL.error))){
    const msg = typeof AL === "string" ? AL : (AL.msg || AL.message || AL.text || AL.error);
    const at = typeof AL === "object" ? (AL.at || AL.time || AL.when || "") : "";
    fb.innerHTML = `<b>RUN FAILED${at ? " · " + esc(ptTime(at)) : ""}</b>${esc(msg)}`; fb.hidden = false;
  } else { fb.hidden = true; fb.innerHTML = ""; }
}
let HC_ALL = false;
const FEED_ERR = new Set();
function renderHealth(){
  if ($("#hc").hidden) return; const box = $("#hcBody");
  if (!H){ box.innerHTML = `<div class="hh">No system check on this page yet.</div><p class="note">The chain writes one after every run.</p>`; return; }
  const cut = (s, n) => { s = String(s || ""); return HC_ALL || s.length <= n ? s : s.slice(0, n - 1) + "…"; };
  const groups = {}; for (const r of H.rows || []) (groups[r.group] = groups[r.group] || []).push(r);
  const st = (M && M.status) || {};
  box.innerHTML = `<div class="hh">System check ${esc(H.checked_pt || "")}: ${esc(H.headline || "")}</div>
    <div class="note">Yahoo read ${esc(S ? ptTime(S.stamp) : "–")} · Ratcliffe ${esc(st.ratcliffe ? ptTime(st.ratcliffe.last) : "–")} · Draft Sharks ${esc(st.draftsharks ? ptTime(st.draftsharks.last) : "–")} · build ${esc(st.build ? ptTime(st.build.last) : "–")} · Radar ${esc(st.radar ? ptTime(st.radar.last) : "–")}</div>
    ${Object.entries(groups).map(([g, rs]) => `<div class="hg">${esc(g)}</div>` + rs.map(r =>
      `<div class="hr ${esc(r.status)}"><i></i><div class="row2"><b>${esc(r.name)}</b> <em>${esc([r.when, r.age].filter(Boolean).join(" · "))}</em><br>${esc(cut(r.detail, 160))}</div></div>`).join("")).join("")}
    ${(H.first || []).length ? (HC_ALL ? `<div class="hg">Known issues</div>` + H.first.map(t => `<div class="hr yellow"><i></i><div class="row2">${esc(t)}</div></div>`).join("") : "") : ""}
    <button type="button" class="linkbtn" id="hcAll">${HC_ALL ? "Show less" : "Show all (with known issues)"}</button>`;
}

/* ---------- meters + sticky scoreboard ---------- */
/* Nov 8 v5 (Dom, voice walk-through 11:20-11:40): every row lines up straight across the four meters (CSS subgrid), in order -
   DK tag + full league name (two lines) · bell with red / amber / grey counts · the dial, number below the needle, "Win probability" ·
   score box: actual points, colored by win probability (blinks while your men play), white arrow + margin, a dot per starter
   (red out, blinking amber trouble, blinking green playing, green done, grey not yet - the same colors as the card's boxes) ·
   the four experts as glass orbs with names spelled out and their move since the last read · playoff odds for the season. */
const LASTY = {};
const LGSHORT = {MOST: "Most Important", WINNERS: "Winners & Sinners", "HERS&HIS": "Hers & His", NEXTDOOR: "NextDoor"};
const LGFULL = {MOST: "The Most Important Thing in Life", WINNERS: "Winners & Sinners", "HERS&HIS": "Hers and His Version 2.0", NEXTDOOR: "Murrieta NextDoor"};
/* Nov 10 (Dom): RANKED = average chance to win this week of the top three sources by accuracy (the checked ones) */
function rankedOf(X, OCK){ const IDS = {ratcliffe: "r", drroto: "o", draftsharks: "d", koerner: "k", clay: "c", vegas: "v", rotoballer: "b", yahoo: "y", gotham: "g"};
  /* Nov 12 6:47 AM (Dom): no more averaging - check 1 (Ratcliffe) decides; if he has no number, the next check stands in */
  const top = (OCK || []).map(id => IDS[id]).filter(s3 => X[s3] !== null && X[s3] !== undefined && !isNaN(X[s3])).slice(0, 1);
  return top.length ? {v: X[top[0]], top} : null; }
/* Nov 24 PM (Dom: "Why don't we put two people on the big meter up top? Ratcliffe ... Roto ... you figure out what you want to do"):
   the TWO PILLARS. One bigger arch with two colored bands, no needles: Ratcliffe (decides) = the outer blue band, Dr. Roto (pillar 2)
   = the inner violet band, each filled to its own chance to win this week. Both numbers sit side by side in the middle (Ratcliffe
   left, Dr. Roto right), in the win/close/lose color, and tapping either one opens that expert's alert cards for the league. The
   red/amber/green zone ring, Yahoo's white pointer and the experts' middle tick stay. When the two pillars split by 8+ points the
   gap between the bands is outlined and a TALK tag lights - Dom's rule: when they disagree, we talk it through.
   Under the dial, ONE line: how far each pillar has moved since he first posted this week (Dom: "a point in time since posting" -
   never read-to-read, which can drift), e.g. "RATCLIFFE ▼4 · DR. ROTO ▲2 since Tue 4:22 AM". Then the other experts' chips. */
function winDial(o){
  /* Nov 24 PM v4 (Dom, voice): no "Chance to win" title (the section header already says it), gauge moved up and made bigger and
     deeper - a three-quarter sweep like the Scoreboard dials, thicker red-to-green band, bigger needles. Where each pillar started
     the week = a small triangle just outside the rim in his color (blue Ratcliffe, white Dr. Roto) - no tick marks across the needles.
     Yahoo stays on the gauge as a GOLD DIAMOND on the band (Dom: "Yahoo is really our main system"), tied to the gold-topped Yahoo box. */
  const {k, X, y, ZF, off, F, imp} = o;
  const NM = {x: "Best Experts", r: "Ratcliffe", o: "Dr. Roto", d: "Draft Sharks", k: "Koerner", c: "Clay", v: "Vegas", b: "RotoBaller", y: "Yahoo", g: "Gotham"}, SH = {x: "BEST EXPERTS", r: "RATCLIFFE", o: "DR. ROTO", d: "DRAFTSHRK", k: "KOERNER", c: "CLAY", v: "VEGAS", b: "ROTO", y: "YAHOO", g: "GOTHAM"};
  const XID = {x: "ratcliffe", r: "ratcliffe", o: "drroto", d: "draftsharks", k: "koerner", c: "clay", v: "vegas", b: "rotoballer", y: "yahoo", g: "gotham"};
  const ok = (v) => v !== null && v !== undefined && !isNaN(v), cl = (v) => Math.max(0, Math.min(100, +v));
  const NC = {r: "#43B8FF", o: "#F4F6FA", x: "#F4F6FA"}, GOLD = "#F2C230";
  const lead = ok(X.x) ? X.x : ok(X.r) ? X.r : y, z = ZF(lead), ZC = {win: "#3DDC84", mid: "#F7B32B", lose: "#FF4D57"}, g = "wg" + SLUG[k];
  const cx = 100, cy = 98, R = 72, BW = 13, TH = (q) => (225 - 2.7 * q) * Math.PI / 180, P = (q, rr) => [cx + rr * Math.cos(TH(q)), cy - rr * Math.sin(TH(q))], f = (n) => n.toFixed(1);
  const arc = (p0, p1, rr) => { const [x0, y0] = P(p0, rr), [x1, y1] = P(p1, rr); return `M${f(x0)} ${f(y0)} A${rr} ${rr} 0 ${(p1 - p0) * 2.7 > 180 ? 1 : 0} 1 ${f(x1)} ${f(y1)}`; };
  const band = `<path d="${arc(0, 100, R)}" stroke="#0A0F1C" stroke-width="${BW + 3}" fill="none" stroke-linecap="butt"/><path d="${arc(0, 100, R)}" stroke="url(#${g}sc)" stroke-width="${BW}" fill="none" opacity=".3"/>` +
    (ok(lead) ? `<path d="${arc(0, Math.max(.8, cl(lead)), R)}" stroke="url(#${g}sc)" stroke-width="${BW}" fill="none"/><path d="${arc(0, Math.max(.8, cl(lead)), R + BW / 2 - 1.4)}" stroke="#fff" stroke-opacity=".38" stroke-width="1.1" fill="none"/>` : "");
  let ticks = ""; for (let t = 0; t <= 20; t++){ const maj = t % 5 === 0, [a0, b0] = P(t * 5, R - BW / 2 - 2), [a1, b1] = P(t * 5, R - BW / 2 - (maj ? 10 : 6));
    ticks += `<line x1="${f(a0)}" y1="${f(b0)}" x2="${f(a1)}" y2="${f(b1)}" stroke="${maj ? "#DDE3EE" : "#56658A"}" stroke-width="${maj ? 1.7 : 1}" stroke-linecap="round"/>`; }
  const scl = [0, 25, 50, 75, 100].map(q => { const [lx, ly] = P(q, R - 29); return `<text x="${f(lx)}" y="${f(ly + 3)}" text-anchor="middle" class="wgs">${q}</text>`; }).join("");
  /* where each pillar started the week: a triangle just outside the rim, pointing in */
  const tri = (q, c, rr, sz, tt) => { const t = TH(cl(q)), ux = Math.cos(t), uy = -Math.sin(t), px = -uy, py = ux, [bx, by] = P(cl(q), rr + sz), [qx, qy] = P(cl(q), rr);
    return `<path d="M${f(qx)} ${f(qy)} L${f(bx + px * sz * .62)} ${f(by + py * sz * .62)} L${f(bx - px * sz * .62)} ${f(by - py * sz * .62)} Z" fill="${c}" stroke="#050912" stroke-width=".9" stroke-linejoin="round"><title>${esc(tt)}</title></path>`; };
  const st = (s3) => { const v0 = weekStart(k, s3); return ok(v0) ? tri(v0, NC[s3], R + BW / 2 + 2.5, 7.5, `${NM[s3]} started the week at ${Math.round(v0)}%`) : ""; };
  /* Yahoo: a gold diamond riding the band */
  /* Nov 24 PM (Dom: "make it look like a diamond ... it should be pointing"): the diamond turns with the curve, its point aimed at the center */
  const yd = ok(y) ? (() => { const [qx, qy] = P(cl(y), R), s = 6.2, rot = 90 - TH(cl(y)) * 180 / Math.PI; return `<path d="M${f(qx)} ${f(qy - s * 1.25)} L${f(qx + s * .8)} ${f(qy)} L${f(qx)} ${f(qy + s * 1.25)} L${f(qx - s * .8)} ${f(qy)} Z" transform="rotate(${rot.toFixed(1)} ${f(qx)} ${f(qy)})" fill="${GOLD}" stroke="#050912" stroke-width="1.1"><title>Yahoo: ${Math.round(y)}% chance to win this week</title></path>`; })() : "";
  const needle = (q, len, fill, w, knob) => { const t = TH(cl(q)), ux = Math.cos(t), uy = -Math.sin(t), px = -uy, py = ux, tip = [cx + ux * len, cy + uy * len], tail = [cx - ux * 13, cy - uy * 13], nk = [cx + ux * len * .55, cy + uy * len * .55];
    const body = `M${f(tail[0] + px * w * .55)} ${f(tail[1] + py * w * .55)} L${f(cx + px * w)} ${f(cy + py * w)} L${f(nk[0] + px * w * .42)} ${f(nk[1] + py * w * .42)} L${f(tip[0] + px * (knob ? 1.1 : 0))} ${f(tip[1] + py * (knob ? 1.1 : 0))} L${f(tip[0] - px * (knob ? 1.1 : 0))} ${f(tip[1] - py * (knob ? 1.1 : 0))} L${f(nk[0] - px * w * .42)} ${f(nk[1] - py * w * .42)} L${f(cx - px * w)} ${f(cy - py * w)} L${f(tail[0] - px * w * .55)} ${f(tail[1] - py * w * .55)} Z`;
    return `<path d="${body}" fill="${fill}" stroke="#050912" stroke-width="1.1" stroke-linejoin="round"/>` + (knob ? `<circle cx="${f(tip[0])}" cy="${f(tip[1])}" r="5.2" fill="${fill}" stroke="#050912" stroke-width="1.1"/>` : ""); };
  /* Nov 25 6:53 AM (Dom: "slow the needles down and stagger them ... resetting every 15 minutes"): a 3.2 s sweep; DK1 first, then
     DK2, DK3, DK4 0.5 s apart; inside each gauge Ratcliffe's blue needle leads and Dr. Roto's white one follows 0.7 s later.
     The sweep replays every 15 minutes (wgReplay below). */
  const anim = !window.__wgSwept; if (anim && !window.__wgT) window.__wgT = setTimeout(() => { window.__wgSwept = true; window.__wgT = 0; }, 6500);
  const gi = Math.max(0, (parseInt(String(SLUG[k] || "").replace(/\D/g, ""), 10) || 1) - 1);
  const nd = (s3, len, w, knob) => { if (!ok(X[s3])) return ""; const t = TH(cl(X[s3])), tx = cx + Math.cos(t) * len, ty = cy - Math.sin(t) * len;
    return `<g class="wgN${anim ? " sw" : ""}" style="--r0:${(-cl(X[s3]) * 2.7).toFixed(1)}deg;--d:${(gi * .5 + (s3 === "o" ? .7 : 0)).toFixed(2)}s"><circle cx="${f(tx)}" cy="${f(ty)}" r="${knob ? 8 : 7}" fill="${NC[s3]}" opacity=".55" filter="url(#${g}gw)"/><g filter="url(#${g}sh)">${needle(X[s3], len, `url(#${g}n${s3})`, w, knob)}</g></g>`; };
  const RF = R + BW / 2 + 12;   /* face + bezel radius */
  const split = ok(X.r) && ok(X.o) ? Math.round(X.o - X.r) : null, talk = split !== null && Math.abs(split) >= 8;
  const svg = `<svg class="wgd wgd4" viewBox="0 0 200 165" aria-hidden="true"><defs>
    <clipPath id="${g}cp"><rect x="0" y="-10" width="200" height="${cy + 72}"/></clipPath>
    <linearGradient id="${g}sc" gradientUnits="userSpaceOnUse" x1="${cx - R}" y1="0" x2="${cx + R}" y2="0"><stop offset="0" stop-color="#FF4D57"/><stop offset=".42" stop-color="#FF8A3D"/><stop offset=".5" stop-color="#F7B32B"/><stop offset=".58" stop-color="#B8D94A"/><stop offset="1" stop-color="#3DDC84"/></linearGradient>
    <radialGradient id="${g}face" cx="50%" cy="58%" r="60%"><stop offset="0" stop-color="${ZC[z]}" stop-opacity=".24"/><stop offset=".55" stop-color="#16223F"/><stop offset="1" stop-color="#0A1121"/></radialGradient>
    <linearGradient id="${g}gl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".15"/><stop offset=".42" stop-color="#fff" stop-opacity=".03"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
    <linearGradient id="${g}bz" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#4A5470"/><stop offset=".22" stop-color="#E9EDF5"/><stop offset=".5" stop-color="#7C88A2"/><stop offset=".78" stop-color="#F4F6FA"/><stop offset="1" stop-color="#4A5470"/></linearGradient>
    <linearGradient id="${g}nr" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7FD6FF"/><stop offset="1" stop-color="#1478D4"/></linearGradient>
    <linearGradient id="${g}no" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFFFFF"/><stop offset="1" stop-color="#B9C2D4"/></linearGradient><linearGradient id="${g}nx" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFFFFF"/><stop offset="1" stop-color="#B9C2D4"/></linearGradient>
    <radialGradient id="${g}hub" cx="35%" cy="30%" r="75%"><stop offset="0" stop-color="#FFFFFF"/><stop offset=".45" stop-color="#9AA5BC"/><stop offset="1" stop-color="#2E3852"/></radialGradient>
    <filter id="${g}gw" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="2.8"/></filter>
    <filter id="${g}sh" x="-50%" y="-50%" width="200%" height="200%"><feDropShadow dx="0" dy="1.2" stdDeviation="1.2" flood-color="#000" flood-opacity=".75"/></filter></defs>
    <g clip-path="url(#${g}cp)"><circle cx="${cx}" cy="${cy}" r="${RF + 5.5}" fill="url(#${g}bz)"/><circle cx="${cx}" cy="${cy}" r="${RF + .6}" fill="none" stroke="#0A0F1C" stroke-width="1.2"/><circle cx="${cx}" cy="${cy}" r="${RF}" fill="url(#${g}face)"/>
    ${band}${ticks}${scl}<circle cx="${cx}" cy="${cy}" r="${RF}" fill="url(#${g}gl)"/></g>
    ${(() => { const hw = Math.sqrt((RF + 5.5) ** 2 - 62 ** 2); return `<rect x="${f(cx - hw)}" y="${cy + 60}" width="${f(2 * hw)}" height="4.5" rx="2.2" fill="url(#${g}bz)"/>`; })()}
    <g class="wgkey"><path d="M${cx - 21} ${cy + 39.5} l3.6 -4.4 l3.6 4.4 l-3.6 4.4 Z" fill="${GOLD}" stroke="#050912" stroke-width=".7"/><text x="${cx - 13}" y="${cy + 42.6}">YAHOO</text>
      <path d="M${cx - 27} ${cy + 47.5} l7 0 l-3.5 5.6 Z" fill="${NC.r}" stroke="#050912" stroke-width=".6"/><path d="M${cx - 19} ${cy + 47.5} l7 0 l-3.5 5.6 Z" fill="${NC.o}" stroke="#050912" stroke-width=".6"/><text x="${cx - 9}" y="${cy + 53.2}">STARTED</text></g>
    ${/* Nov 26 1:03 PM (Dom: "Get rid of the phone."): the red phone is off the dials in every league - kept here switched off */ false && talk ? `<g class="wgphb tap${(() => { /* Nov 25 (Dom): the phone pulses when the split is new or changed in the last 24 h */ try { const all0 = store.get("phsig", {}), sig = String(Math.abs(split)), cur = all0[k]; if (!cur || cur.sig !== sig){ all0[k] = {sig, at: Date.now()}; store.set("phsig", all0); return " phnew"; } return Date.now() - cur.at < 864e5 ? " phnew" : ""; } catch(_){ return ""; } })()}" data-xal="${SLUG[k]}" data-xe="${XID.o}" role="button" tabindex="0" aria-label="${esc(`Ratcliffe ${Math.round(X.r)}% vs Dr. Roto ${Math.round(X.o)}% - ${Math.abs(split)} points apart. Talk it through.`)}"><title>${esc(`Ratcliffe ${Math.round(X.r)}% vs Dr. Roto ${Math.round(X.o)}% - ${Math.abs(split)} points apart. Time to talk it through. Tap for both experts' numbers side by side.`)}</title><g transform="translate(140 111) scale(.66) translate(-177.7 -20.3)"><circle cx="177.7" cy="20.3" r="18.2" fill="#FF4D57" stroke="#0A1020" stroke-width="2.2"/><g transform="translate(167.2 9.8) scale(.875)"><path fill="#0A1020" d="M6.62 10.79c1.44 2.83 3.76 5.14 6.59 6.59l2.2-2.2c.27-.27.67-.36 1.02-.24 1.12.37 2.33.57 3.57.57.55 0 1 .45 1 1V20c0 .55-.45 1-1 1-9.39 0-17-7.61-17-17 0-.55.45-1 1-1h3.5c.55 0 1 .45 1 1 0 1.25.2 2.45.57 3.57.11.35.03.74-.25 1.02l-2.2 2.2z"/></g><circle cx="191.3" cy="8.4" r="7.9" fill="#0A1020" stroke="#FF4D57" stroke-width="1.9"/><text x="191.3" y="12.6" text-anchor="middle" class="wgphn">${Math.abs(split)}</text></g></g>` : ""}
    ${st("r")}${yd}${nd("x", R + 1, 8, true)}${nd("r", R + 1, 8)}
    <circle cx="${cx}" cy="${cy}" r="14" fill="${ZC[z]}" opacity=".45" filter="url(#${g}gw)"/><circle cx="${cx}" cy="${cy}" r="11.5" fill="none" stroke="${ZC[z]}" stroke-width="1.8"/><circle cx="${cx}" cy="${cy}" r="10" fill="url(#${g}hub)" stroke="#0A0F1C" stroke-width="1"/><circle cx="${cx}" cy="${cy}" r="3" fill="#0A0F1C"/></svg>`;
  /* Nov 25 3:45 AM (Dom: "I was trying to remove the Talk 9 ... do something cool ... a phone ... in red ... above the gauge"):
     no words - a red, lit phone badge centered above the gauge. Steady glow, no blinking (Dom, Nov 22: "stop everything from blinking").
     Tapping it opens Dr. Roto's sheet: his number beside Ratcliffe's for every starter, so the split is right there. */
  const tag = false && talk ? `<span class="wgph" data-xal="${SLUG[k]}" data-xe="${XID.o}" role="button" tabindex="0" title="${esc(`Ratcliffe ${Math.round(X.r)}% vs Dr. Roto ${Math.round(X.o)}% - ${Math.abs(split)} points apart. Time to talk it through. Tap for both experts' numbers side by side.`)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.62 10.79c1.44 2.83 3.76 5.14 6.59 6.59l2.2-2.2c.27-.27.67-.36 1.02-.24 1.12.37 2.33.57 3.57.57.55 0 1 .45 1 1V20c0 .55-.45 1-1 1-9.39 0-17-7.61-17-17 0-.55.45-1 1-1h3.5c.55 0 1 .45 1 1 0 1.25.2 2.45.57 3.57.11.35.03.74-.25 1.02l-2.2 2.2z"/></svg></span>` : "";
  const key = `<div class="wgk"><span><i class="kd"></i>Yahoo</span><span><i class="kt" style="border-top-color:${NC.r}"></i>where Ratcliffe started</span></div>`;
  /* Nov 25 ~4 AM (Dom: "Dr. Roto ... his number should blink" - "only [when] he breaks, that brings to our attention"): Dr. Roto's big
     number gets the same soft fade as the six boxes (class wgsb), ONLY when he breaks from Ratcliffe by 8+ points - the same gap that
     lights the red phone. When the two agree it sits still. Ratcliffe's own number never blinks - he is the line Roto is measured against. */
  const num = (s3) => { const has = ok(X[s3]), brk = s3 === "o" && talk, tip = has ? `${NM[s3]}${s3 === "r" ? " (blue needle)" : s3 === "x" ? " (white needle - each player projected by the experts graded best at his position on the report card)" : " (pillar 2, white needle - when he and Ratcliffe split, we talk)"}: ${Math.round(X[s3])}% chance to win this week.${brk ? ` ${Math.abs(split)} points ${split > 0 ? "above" : "below"} Ratcliffe's ${Math.round(X.r)}% - he breaks from Ratcliffe, talk it through.` : ""} Tap for ${NM[s3]}'s numbers.` : `${NM[s3]}: this week's numbers not posted yet.`;
    return `<div class="wgn wgn-${s3}${brk ? " wgsb" : ""}" data-xal="${SLUG[k]}" data-xe="${XID[s3]}" role="button" tabindex="0" title="${esc(tip)}"><b class="z-${has ? ZF(X[s3]) : "mid"}">${has ? wp2(X[s3]) + "<small>%</small>" : "–"}</b><span><i style="background:${NC[s3]}"></i>${SH[s3]}</span></div>`; };
  const nums = `<div class="wgr">${num("x")}${num("r")}</div>`;   /* Nov 28 (Dom): the main number is BEST EXPERTS; Ratcliffe beside it; Dr. Roto moves to the chips */
  const LAB = {YAHOO: "YAHOO", DRAFTSHRK: "DSHRK", KOERNER: "KOERN", RATCLIFFE: "RATCL", ROTO: "ROTO", VEGAS: "VEGAS", CLAY: "CLAY", GOTHAM: "GOTHM"};
  /* Nov 25 3:56 AM (Dom: "not enough room in there ... just blink the number ... soft blink"): any of the six boxes 8+ points off
     Ratcliffe (the same gap that lights the big phone) gets class wxph - its number softly fades in and out. Something to talk through. */
  const xoff = (s3) => ok(X[s3]) && ok(X.r) ? Math.round(X[s3] - X.r) : 0;
  const chip = (s3, lab, tipT) => ok(X[s3]) ? `<div class="wxk${s3 === "y" ? " wxy" : ""}${Math.abs(xoff(s3)) >= 8 ? " wxph" : ""}" data-xal="${SLUG[k]}" data-xe="${XID[s3]}" role="button" tabindex="0" title="${esc(tipT)}${Math.abs(xoff(s3)) >= 8 ? ` ${Math.abs(xoff(s3))} points ${xoff(s3) > 0 ? "above" : "below"} Ratcliffe's ${Math.round(X.r)}% - worth talking through.` : ""} Tap for ${esc(NM[s3])}'s numbers."><span><i class="lf">${s3 === "y" ? '<em class="yd">◆</em>' : ""}${lab}</i><i class="ls">${s3 === "y" ? '<em class="yd">◆</em>' : ""}${LAB[lab] || lab}</i></span><b class="z-${ZF(X[s3])}">${wp2(X[s3])}<small>%</small></b></div>` : `<div class="wxk wxn" title="${esc(NM[s3] || lab)}: Week ${S ? S.week : ""} numbers not posted yet - left out until they are"><span><i class="lf">${lab}</i><i class="ls">${LAB[lab] || lab}</i></span><b>–</b><em>NOT<br>POSTED</em></div>`;
  const chk = ["c", "b", "v", "k", "o"].filter(s3 => X[s3] !== undefined);
  const yTip = `Yahoo's chance to win this week: ${Math.round(y)}% (the gold diamond on the gauge)${off ? ` · CHECK: Yahoo's own projections (${f1(F.me)} vs ${f1(F.op)}) work out to about ${imp}%` : ""}.`;
  const chips = chip("y", "YAHOO", yTip) + chk.map(s3 => chip(s3, SH[s3], `${NM[s3]}: ${Math.round(X[s3])}% chance to win this week.`)).join("");
  const say = `${ok(X.r) ? "Ratcliffe " + Math.round(X.r) + "%" : "Ratcliffe not posted"}, ${ok(X.o) ? "Dr. Roto " + Math.round(X.o) + "%" : "Dr. Roto not posted"}, Yahoo ${Math.round(y)}% chance to win this week${talk ? " - Ratcliffe and Dr. Roto split by " + Math.abs(split) + " points: talk it through" : ""}`;
  /* Nov 25 ~4:10 AM (Dom, voice: "do the exact same thing [as the umbrella badge on the scoreboard] ... but the phone ... same size ...
     touch the gauge exactly the same way"): the talk phone is now a badge drawn inside the dial - same on-screen size and spot as the
     scoreboard's weather badge (red circle touching the bezel top-right, phone inside), with the split in points in the small dark
     circle beside it. Steady, like the umbrella. Shows only on an 8+ point Ratcliffe/Dr. Roto split; tap opens Dr. Roto's sheet. */
  return `<div class="wpx wpx4 z-${z}" title="${esc(say)}">${svg}${nums}<div class="wxr wxr6">${chips}</div></div>`;
}
/* Nov 24 PM (Dom: "If I'm clicking on Dr. Roto, I want to see Dr. Roto's alerts ... I want to see his numbers"): tapping an expert's
   number (or any of the six boxes) opens that expert's own sheet for the league - his chance to win and where he started, his alert
   cards (tapping one marks it read, so it shows as opened in the main Alerts list too), his number for every starter on both sides
   in this league's scoring beside Ratcliffe's (2+ apart = flagged), and his line on this league's top pickups. */
const XLET = {ratcliffe: "r", drroto: "o", draftsharks: "d", clay: "c", vegas: "v", rotoballer: "b", koerner: "k", yahoo: "y", gotham: "g"};
function openXpert(slug, xe){ const k = KEYOF[slug], L = lgS(k); if (!L) return; const s3 = XLET[xe] || "r", nm = XNMS[xe] || xe, pm = (M && M.pm && M.pm[L.key]) || {};
  const ok = (v) => v !== null && v !== undefined && !isNaN(v), cv = chance(L, s3), v0 = s3 === "y" ? null : weekStart(k, s3);
  const val = (p, s) => { if (s === "y") return +p.proj || 0; const a = pm[norm(p.name)]; const i = SRCI[s]; return a && i !== undefined && ok(a[i]) ? +a[i] : null; };
  const rows = (list) => list.filter(isStarter).map(p => { const v = val(p, s3), r = s3 === "r" ? null : val(p, "r"), gap = ok(v) && ok(r) && Math.abs(v - r) >= 2;
    return `<div class="xpr${gap ? " gap" : ""}"><span class="ps">${esc(POSAB(p.slot))}</span><span class="pn">${esc(p.name)}<em>${esc(p.tm || "")}</em></span><b>${ok(v) ? f1(v) : "–"}</b>${s3 === "r" ? "" : `<span class="rc">${ok(r) ? "R " + f1(r) : ""}</span>`}</div>`; }).join("");
  const al = aFor(k, aLive).filter(x => xMatch(x, xe));
  const pk = (((PK || (M && M.pickups) || {}).leagues || {})[String(KEYS.indexOf(k) + 1)] || {}).top || [];
  const wire = pk.map(c => { const ln = ((c.experts || {}).lines || []).find(l => l.ex === nm); return ln ? `<div class="xpw"><b>${esc(c.name)}</b> <span class="mute">${esc(c.pos || "")} · ${esc(c.team || "")}</span><br><span class="${ln.ok ? "up" : ln.ok === false ? "dn" : "mute"}">${esc(ln.txt)}</span></div>` : ""; }).filter(Boolean).join("");
  const rd = ((M && M.status && M.status[xe]) || {}).last;
  showSheet(`<div class="gsh"><b>${DK[k]}</b><span>${esc(nm)} <em>vs ${esc(L.opp)}</em></span><button type="button" class="gx" data-shclose aria-label="Close">✕</button></div>
    <div class="gpl"><div class="gnums"><div><span>${esc(nm.toUpperCase())} · CHANCE TO WIN THIS WEEK</span><b class="z-${ok(cv) ? (cv >= 55 ? "win" : cv >= 45 ? "mid" : "lose") : "mid"}">${ok(cv) ? Math.round(cv) + "%" : "not posted"}</b></div>${ok(v0) ? `<div><span>STARTED THE WEEK</span><b>${Math.round(v0)}%</b></div>` : ""}</div>
    <div class="gsec">${esc(nm.toUpperCase())}'S ALERTS · ${al.length}</div>${al.length ? `<div class="alist">${al.map(x => alertCard(x)).join("")}</div>` : `<div class="gwh mute">No open alerts from ${esc(nm)} in ${DK[k]} right now - his numbers are below.</div>`}
    <div class="gsec">YOUR STARTERS · ${esc(nm.toUpperCase())}${s3 === "r" ? "" : " (R = RATCLIFFE)"}</div><div class="xpt">${rows(L.players)}</div>
    <div class="gsec">${esc((L.opp || "HIS").toUpperCase())}'S STARTERS</div><div class="xpt">${rows(L.oppPlayers)}</div>
    ${wire ? `<div class="gsec">ON THE WIRE · ${esc(nm.toUpperCase())} ON THIS LEAGUE'S TOP PICKUPS</div>${wire}` : ""}
    <div class="gft">This week, in ${DK[k]}'s own scoring${s3 === "o" ? " (Dr. Roto converted from DraftKings scoring with Clay's stat lines - close, not exact)" : ""}${rd ? " · " + esc(nm) + " read " + esc(ptTime(rd)) : ""}${s3 === "r" ? "" : " · gold rows = 2+ points off Ratcliffe"}</div></div>
    <div class="gbt"><button type="button" data-alerts="${slug}" data-shclose>All ${DK[k]} alerts</button><button type="button" data-jump="${slug}" data-shclose>Open ${DK[k]} card</button></div>`, HEX[k]);
}
function bigDial(v, col, mark, id, v0, v2){
  /* Nov 11 2:45 PM (Dom: "add more shine, more beauty to that gauge"): glass dial face lit in the league color, glowing gradient
     arc with a gloss line, tapered needles with shadows, metal hub. Same meaning as before: white needle = Yahoo, blue needle =
     RANKED (top three by accuracy), white tick = the experts' middle, dashed ghost needle + thin arc = where Yahoo started the week */
  v = Math.max(0, Math.min(100, +v || 0));
  const cx = 60, cy = 60, r = 44, A = (q) => Math.PI * (1 - q / 100), P = (q, rr) => [cx + rr * Math.cos(A(q)), cy - rr * Math.sin(A(q))], f = (n) => n.toFixed(1);
  const arc = (p0, p1, rr) => { const [x0, y0] = P(p0, rr), [x1, y1] = P(p1, rr); return `M${f(x0)} ${f(y0)} A${rr} ${rr} 0 0 1 ${f(x1)} ${f(y1)}`; };
  const g = "bd" + id;
  let ticks = ""; for (let t = 0; t <= 20; t++){ const maj = t % 10 === 0, mid = t % 2 === 0, [a0, b0] = P(t * 5, r + 8.5), [a1, b1] = P(t * 5, r + (maj ? 14 : mid ? 12 : 10.5));
    ticks += `<line x1="${f(a0)}" y1="${f(b0)}" x2="${f(a1)}" y2="${f(b1)}" stroke="${t === 10 ? "#F4F6FA" : maj ? "#AEB8CE" : mid ? "#56658A" : "#34415F"}" stroke-width="${maj ? 1.5 : mid ? .9 : .6}" stroke-linecap="round"/>`; }
  /* tapered needle: a slim kite from a short tail behind the hub to a sharp tip */
  const needle = (q, len, fill, w) => { const a = A(q), ux = Math.cos(a), uy = -Math.sin(a), px = -uy, py = ux, tip = [cx + ux * len, cy + uy * len], tail = [cx - ux * 7, cy - uy * 7];
    const l = [cx + px * w, cy + py * w], rr = [cx - px * w, cy - py * w];
    return `<path d="M${f(tail[0])} ${f(tail[1])} L${f(l[0])} ${f(l[1])} L${f(tip[0])} ${f(tip[1])} L${f(rr[0])} ${f(rr[1])} Z" fill="${fill}"/>`; };
  let mk = ""; if (mark !== null && mark !== undefined && !isNaN(mark)){ const [a0, b0] = P(mark, r - 7), [a1, b1] = P(mark, r + 7);
    mk = `<line x1="${f(a0)}" y1="${f(b0)}" x2="${f(a1)}" y2="${f(b1)}" stroke="#060A14" stroke-width="4" stroke-linecap="round" opacity=".8"/><line x1="${f(a0)}" y1="${f(b0)}" x2="${f(a1)}" y2="${f(b1)}" stroke="#fff" stroke-width="1.8" stroke-linecap="round"/>`; }
  const ghost = v0 !== null && v0 !== undefined && !isNaN(v0) && Math.round(v0) !== Math.round(v) ? (() => { const w0 = Math.max(0, Math.min(100, +v0)), [gx, gy] = P(w0, r - 9);
    return `<path d="${arc(Math.min(w0, v), Math.max(w0, v), r + 8.5)}" stroke="${v > w0 ? "#4FD08A" : "#FF6B72"}" stroke-width="2" fill="none" stroke-linecap="round" opacity=".95"/>
      <line x1="${cx}" y1="${cy}" x2="${f(gx)}" y2="${f(gy)}" stroke="#D9DEE8" stroke-width="1.3" stroke-dasharray="2.4 2.4" opacity=".7"/><circle cx="${f(gx)}" cy="${f(gy)}" r="2" fill="#0B1222" stroke="#D9DEE8" stroke-width="1"/>`; })() : "";
  const rk = v2 !== null && v2 !== undefined && !isNaN(v2) ? `<g filter="url(#${g}d)">${needle(Math.max(0, Math.min(100, +v2)), r - 6, `url(#${g}nb)`, 2.3)}</g>` : "";
  /* Nov 11 6:45 PM (Dom: "the scale is not visible ... part of the hub is cut off and the top of the meter"): the frame now holds the
     whole bezel and the hub, and the scale reads 0 · 25 · 50 · 75 · 100 just inside the arc, haloed so a needle can't hide it */
  /* Nov 11 6:48 PM (Dom: "% should be outside the scale"): the 0-25-50-75-100 numbers sit OUTSIDE the tick ring, smaller */
  let scl = ""; for (const q of [0, 25, 50, 75, 100]){
    if (q === 0 || q === 100){ const [lx] = P(q, r + 17); scl += `<text x="${f(lx)}" y="69" text-anchor="middle" class="bdsc">${q}</text>`; continue; }
    const [lx, ly] = P(q, r + 24.5), anc = q === 25 ? "end" : q === 75 ? "start" : "middle";
    scl += `<text x="${f(lx + (q === 25 ? 1.5 : q === 75 ? -1.5 : 0))}" y="${f(ly + (q === 50 ? 1.5 : 2))}" text-anchor="${anc}" class="bdsc">${q}</text>`; }
  return `<svg class="bdl" viewBox="-12 -16 144 87" aria-hidden="true"><defs>
    <linearGradient id="${g}" x1="0" x2="1"><stop offset="0" stop-color="#FF4D57"/><stop offset=".5" stop-color="#F7B32B"/><stop offset="1" stop-color="#3DDC84"/></linearGradient>
    <radialGradient id="${g}face" cx="50%" cy="100%" r="100%"><stop offset="0" stop-color="${col}" stop-opacity=".30"/><stop offset=".45" stop-color="#14203C" stop-opacity=".95"/><stop offset="1" stop-color="#0A1020"/></radialGradient>
    <linearGradient id="${g}gl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".16"/><stop offset=".5" stop-color="#fff" stop-opacity=".03"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
    <linearGradient id="${g}s" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#5D6780"/><stop offset=".22" stop-color="#EEF1F7"/><stop offset=".5" stop-color="#8590A8"/><stop offset=".78" stop-color="#F6F8FB"/><stop offset="1" stop-color="#5D6780"/></linearGradient>
    <linearGradient id="${g}nw" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFFFFF"/><stop offset="1" stop-color="#B9C2D4"/></linearGradient>
    <linearGradient id="${g}nb" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#9BE0FF"/><stop offset="1" stop-color="#2E9BEA"/></linearGradient>
    <radialGradient id="${g}hub" cx="35%" cy="30%" r="75%"><stop offset="0" stop-color="#FFFFFF"/><stop offset=".45" stop-color="#9AA5BC"/><stop offset="1" stop-color="#3A4560"/></radialGradient>
    <filter id="${g}f" x="-30%" y="-60%" width="160%" height="220%"><feGaussianBlur stdDeviation="2.4"/></filter>
    <filter id="${g}d" x="-50%" y="-50%" width="200%" height="200%"><feDropShadow dx="0" dy=".8" stdDeviation=".9" flood-color="#000" flood-opacity=".7"/></filter></defs>
    <path d="M${cx - r - 17} ${cy} A${r + 17} ${r + 17} 0 0 1 ${cx + r + 17} ${cy} Z" fill="url(#${g}face)"/>
    <path d="M${cx - r - 17} ${cy} A${r + 17} ${r + 17} 0 0 1 ${cx + r + 17} ${cy} Z" fill="url(#${g}gl)"/>
    <path d="${arc(0, 100, r + 17)}" stroke="url(#${g}s)" stroke-width="1.8" fill="none"/>
    <path d="${arc(0, 100, r + 6.5)}" stroke="#2A3656" stroke-width=".8" fill="none"/>
${ticks}
    <path d="${arc(0, 100, r)}" stroke="#0C1426" stroke-width="10.5" fill="none" stroke-linecap="round"/>
    <path d="${arc(0, 100, r)}" stroke="url(#${g})" stroke-opacity=".16" stroke-width="10.5" fill="none" stroke-linecap="round"/>
    <path d="${arc(0, Math.max(1, v), r)}" stroke="url(#${g})" stroke-width="10.5" fill="none" stroke-linecap="round" filter="url(#${g}f)" opacity=".75"/>
    <path d="${arc(0, Math.max(1, v), r)}" stroke="url(#${g})" stroke-width="9" fill="none" stroke-linecap="round"/>
    <path d="${arc(0, Math.max(1, v), r + 2.6)}" stroke="#fff" stroke-opacity=".38" stroke-width=".9" fill="none" stroke-linecap="round"/>
${scl}
${mk}
    ${ghost}
    ${rk}
    <g filter="url(#${g}d)">${needle(v, r - 4, `url(#${g}nw)`, 2.6)}</g>
    <circle cx="${cx}" cy="${cy}" r="6.6" fill="#0B1222" stroke="url(#${g}s)" stroke-width="1.4"/><circle cx="${cx}" cy="${cy}" r="4.4" fill="url(#${g}hub)"/><circle cx="${cx}" cy="${cy}" r="1.7" fill="${col}"/></svg>`;
}
const isStarter = (p) => !/^(BN|IR|IR\+|NA)$/i.test((p.slot || "").trim());
const isTrouble = (p) => /^(Q|D|GTD|DTD)$/i.test((p.status || "").trim()) || (igOf(p) || {}).s === "trbl";
/* one state for a starter, shared by the meter dots and the card's boxes */
const dotState = (p) => (!isDone(p) && (isOut(p) || (!isLive(p) && (+p.proj || 0) === 0 && !/bye/i.test(p.when || "")))) ? "out" : isTrouble(p) && !isDone(p) ? "trbl" : isLive(p) ? "live" : isDone(p) ? "done" : "pre";
const segs = (list) => list.filter(isStarter).sort((a, b) => SEGORD[dotState(a)] - SEGORD[dotState(b)]).map(p => `<i class="${dotState(p)}" title="${esc((p.slot || "") + " " + p.name + (p.status ? " (" + p.status + ")" : "") + " · " + (p.when || "") + (igOf(p) ? " · " + igOf(p).note + " (RotoWire)" : ""))}"></i>`).join("");
const dots = (list) => list.filter(isStarter).map(p => `<i class="${dotState(p)}" title="${esc((p.slot || "") + " " + p.name + (p.status ? " (" + p.status + ")" : "") + " · " + (p.when || "") + (igOf(p) ? " · " + igOf(p).note + " (RotoWire)" : ""))}"></i>`).join("");
/* Nov 8 1:40 PM (Dom): the scoreboard globe, take 2.
   Your orb's fluid takes the color of Yahoo's chance to win this week (Nov 8 1:45: globe back to black, his orb always gray): green 55% and up, amber 45-55%, red under 45% (FINAL = the real result).
   Inside, two orbs: yours in the league color, his in gray. Solid fluid = points scored, with the wave on top and a soft glowing edge;
   a lighter shade of the same color above it rises to Yahoo's projected final (league scoring). No dotted line.
   Ring = every starter with his position spelled out, yours on the left, his on the right:
   dark green done · light green blinking = playing · amber blinking = something's wrong (Q/D/GTD) ·
   red = out (ruled out) · red blinking = no projection and nobody knows why · gray = still to play. */
/* Nov 10 (Dom, voice): THE PLAYER LIGHTS - one look tells the week. Starters only, his and the opponent's, reset each Tuesday with the new week's lineup.
   green = fine · amber = questionable/doubtful · red = out/IR/suspended/inactive · pink = bye · empty spot or no projection = yellow/red two-tone flash all week
   (and the ACTION light comes on) · solid dark green = his game is over. A light blinks ONLY while that man's game is on (the empty-spot flash is the one exception).
   Statuses come from each Yahoo read. */
const RINGC = {ok: "#6E788C", swap: "#6E788C", live: "#3DDC84", trbl: "#F7B32B", trblon: "#F7B32B", out: "#FF4D57", bye: "#FF7EC8", done: "#1C7A45", empty: "#F7C52B"};
const SEGORD = {swap: 5.5, live: 0, trblon: 1, empty: 2, out: 3, trbl: 4, bye: 5, ok: 6, done: 7};
const isEmptySpot = (p) => !(p.name || "").trim() || /^\(?\s*empty\s*\)?$/i.test((p.name || "").trim());
const isByeMan = (p) => /bye/i.test(p.when || "");
/* Nov 11 (Dom: ACTION red after the claims): Yahoo's per-player read has no number yet for men added after it ran (Estime, Kiner,
   the new defenses), so they looked like empty seats. Any expert number for him in any league means he's a real starter. */
function expertProj(p){ const PM = (M && M.pm) || {}, n = norm(p.name).toLowerCase().replace(/ (jr|sr|ii|iii|iv)$/, "");
  let best = 0; for (const lg of Object.values(PM)){ const e = lg[n] || lg[norm(p.name).toLowerCase()]; if (e) for (const v of e) if (+v > best) best = +v; } return best; }
/* Nov 15 (Dom, voice): lights redesign - gray = fine, still to play (nothing to do) · green blinking = playing now · dark green = done ·
   amber Q/D · red out · pink bye · yellow/red flash = empty spot. An ORANGE RING on a gray light = he can play, but Ratcliffe has a
   bench man 2+ points better at a spot he could fill (from the build's best-lineup swaps) - tap it for the swap. */
function swapNames(k){ const B = M && M.best && M.best[k], g = B && B.g && B.g.me, pm = (M && M.pm && M.pm[k]) || {}, out = new Set();
  if (!g) return out;
  for (const [n, inv] of Object.entries(g)){ const cur = pm[n] ? +pm[n][0] : NaN; if (!isNaN(cur) && +inv - cur >= 2) out.add(n); }
  return out; }
const ringState = (p, k) => {
  if (isEmptySpot(p)) return "empty";
  if (isByeMan(p)) return "bye";
  if (isOut(p)) return "out";
  if (isDone(p)) return "done";
  if (isLive(p)) return isTrouble(p) ? "trblon" : "live";
  if (isTrouble(p)) return "trbl";
  if ((+p.proj || 0) === 0 && !(expertProj(p) > 0)) return "empty";   /* no projection and nobody knows why = a hole, same flash (Nov 11: an expert number counts - a man added this morning has none from Yahoo yet) */
  return k && swapNames(k).has(norm(p.name)) ? "swap" : "ok"; };
const POSAB = (sl) => { const t = (sl || "").toUpperCase().trim(); return /Q\/W\/R\/T|SUPER|^SF/.test(t) ? "SF" : /W\/R\/T|W\/R|FLEX|R\/W/.test(t) ? "FX" : /DEF|D\/ST|DST/.test(t) ? "DEF" : t.replace(/[^A-Z]/g, "").slice(0, 3) || "?"; };
const STWORD = {swap: "fine, but a bench player projects 2+ more (Ratcliffe) - swap?", ok: "fine, still to play", live: "playing now", trbl: "questionable / doubtful", trblon: "playing - questionable tag", out: "out", bye: "on bye", done: "game over", empty: "EMPTY SPOT / no projection - fill it"};
/* Nov 8 2:50 PM (Dom: "maybe we're better making it a box rather than a circle... be creative"): the scoreboard TANKS.
   One card per league: two tall glass tanks side by side - yours fills in your win color (green 55%+, amber 45-55, red under 45 on
   Yahoo's chance to win this week), his in gray. Solid fluid = points scored (gentle wave, rising bubbles, soft glowing edge on top);
   the lighter shade above it = the rest of Yahoo's projected final. Score + projection sit at the top of each tank.
   A position rail runs down the outside of each tank - one segment per starter in lineup order, labeled, tap for his line:
   dark green done, light green pulsing = playing, amber pulsing = problem, red = out, red pulsing = unknown, gray = still to play.
   The card's frame glows in your win color. */
/* Nov 8 4:45 PM (Dom: "something better... rather than a half-assed test tube"): the scoreboard GAUGE.
   One clean dashboard dial per league, 270 degrees, open at the bottom. Outer ring = you (your win color: green 55%+,
   amber 45-55, red under 45 on Yahoo's chance to win this week), inner ring = him (gray). Solid arc = points scored,
   faint arc beyond it = the rest of Yahoo's projected final, white tick = the projection. Center: your actual score
   (green ahead, red behind), his score under it. In the open bottom: the margin pill, ▲ ahead / ▼ behind, colored.
   Under the dial, two position strips (YOU / HIM, lineup order): dark green done, light green pulsing = playing,
   amber = problem, red = out/unknown, gray = still to play. Tap a block for that player, the dial for the league sheet. */
/* Nov 8 5:55 PM (Dom: "hastily improve the graphics, better chart"): gauge v2 - built for the 4-across phone width (~85px a dial).
   Clean 240-degree dial, no texture or blur: thick outer arc = you (win color), thin inner arc = him (gray); faint arc to Yahoo's
   projected final with a white notch at the projection. Big score in the middle, his under it, projected finals under the dial,
   margin pill, then two taller position strips (YOU / OPP) with readable letters. */
/* Nov 8 6:10 PM (Dom: "dress them up, add color, borders, add to it, make it work"): gauge v3 - an instrument dial.
   Framed face (league-color bezel, graduation ticks every 25 pts with 50/100/150 marked), outer arc = you in your win color
   (green 55%+, amber 45-55, red under 45 on Yahoo's chance to win this week; FINAL = real result), inner arc = him in steel blue,
   faint arcs to each side's Yahoo projected final with a notch. Center: LIVE/FINAL/PRE-GAME, your score (green ahead / red behind),
   his score. Under the dial: margin pill, projected finals, players left each side, and the two position strips. */
function scoreGlobe(L, k, o){
  const id = "sg" + SLUG[k], W = 124, H = 190, CX = 62, CY = 62, LC = HEX[k];
  const top = Math.max(o.pMe, o.pOp, o.me, o.op, 1), step = top > 160 ? 50 : 25, sc = Math.ceil(top * 1.05 / step) * step;
  const fin = o.state === "FINAL", y = o.y, pre = o.state === "NOT STARTED", mg = o.me - o.op;
  const zone = fin ? (o.me >= o.op ? "win" : "lose") : y === null || y === undefined || isNaN(y) ? "mid" : y >= 55 ? "win" : y >= 45 ? "mid" : "lose";
  const ZC = {win: "#3DDC84", mid: "#F7B32B", lose: "#FF4D57"}[zone];
  /* Nov 8 8:10 PM (Dom): PRE-GAME before the first kickoff · LIVE while any game in this matchup is being played ·
     "N GAMES LEFT" when nothing is on but games remain (every game with a starter from either side) · WIN green / LOSS red when final */
  const stL = [...L.players, ...L.oppPlayers].filter(isStarter), anyLive = stL.some(isLive);
  const gLeft = new Set(stL.filter(p => !isDone(p) && !isLive(p)).map(p => gameOf(p.tm) || (p.when || "").trim().toLowerCase() || p.tm)).size;
  const gAll = fin ? 0 : new Set(stL.filter(p => !isDone(p)).map(p => gameOf(p.tm) || (p.when || "").trim().toLowerCase() || p.tm)).size;
  const zw = fin ? (o.me >= o.op ? "WIN" : "LOSS") : pre ? "PRE-GAME" : anyLive || !gLeft ? "LIVE" : gLeft + (gLeft === 1 ? " GAME LEFT" : " GAMES LEFT");
  const PAL = {"#3DDC84": ["#0F7A44", "#3DDC84", "#B4F8D2"], "#F7B32B": ["#A35E00", "#F7B32B", "#FFE6A8"],
    "#FF4D57": ["#9C1424", "#FF4D57", "#FFB3B8"], "#7FA3E0": ["#3B5684", "#7FA3E0", "#CFE0FF"]};
  const MC = pre ? "#AEB6C8" : Math.abs(mg) < .05 ? "#F7B32B" : mg > 0 ? "#3DDC84" : "#FF4D57";
  const A0 = 150, SW = 240, rad = (d) => d * Math.PI / 180, pt = (r, d) => [CX + r * Math.cos(rad(d)), CY + r * Math.sin(rad(d))];
  const arc = (r, f0, f1) => { f0 = Math.max(0, Math.min(1, f0)); f1 = Math.max(f0, Math.min(1, f1)); if (f1 - f0 < .002) return "";
    const d0 = A0 + SW * f0, d1 = A0 + SW * f1, [x0, y0] = pt(r, d0), [x1, y1] = pt(r, d1);
    return `M${x0.toFixed(2)} ${y0.toFixed(2)} A ${r} ${r} 0 ${d1 - d0 > 180 ? 1 : 0} 1 ${x1.toFixed(2)} ${y1.toFixed(2)}`; };
  let ticks = "", tlab = ""; for (let v = 0; v <= sc + .01; v += step / 5){ const f = v / sc, d = A0 + SW * f, maj = Math.abs(v % step) < .01 || Math.abs(v % step - step) < .01;
    const [x0, y0] = pt(55.5, d), [x1, y1] = pt(maj ? 59.5 : 57.6, d); ticks += `<line x1="${x0.toFixed(2)}" y1="${y0.toFixed(2)}" x2="${x1.toFixed(2)}" y2="${y1.toFixed(2)}" stroke="${maj ? "#C9D1E2" : "#46557A"}" stroke-width="${maj ? 1.1 : .6}"/>`;
    /* Nov 11 6:40 PM (Dom: "score board meter is covering the graph numbers"): the scale numbers move out to the clear band between the
       rings and the tick marks, and are drawn on top of everything with a dark halo so no ring can cover them */
    if (maj && v > 0 && (v % (step * 2) < .01 || sc / step <= 4)){ const [lx, ly] = pt(52.4, d); tlab += `<text x="${lx.toFixed(2)}" y="${(ly + 1.55).toFixed(2)}" text-anchor="middle" class="gtk">${Math.round(v)}</text>`; } }
  /* Nov 9 noon (Dom): your ring starts in the league color and blends into your win color (green 55%+, gold 45-55, red under 45);
     his starts gray and blends into the mirror - green when he's winning, red when he's losing. True gray track, no blue */
  const ring = (r, sw, val, proj, col, side, c0) => { const [dk, md, lt] = PAL[col], fv = val / sc, fp = Math.max(proj, val) / sc, big = side === "m", on = big ? o.meOn : o.opOn;
    const pa = A0 + SW * Math.min(1, proj / sc), [tx0, ty0] = pt(r - sw / 2 - .4, pa), [tx1, ty1] = pt(r + sw / 2 + .4, pa), [ex, ey] = pt(r, A0 + SW * Math.min(1, fv));
    const [gx0, gy0] = pt(r, A0), gfar = Math.hypot(ex - gx0, ey - gy0) > 6, gx1 = gfar ? ex : gx0 + 6, gy1 = gfar ? ey : gy0;
    return `<linearGradient id="${id}${side}g" gradientUnits="userSpaceOnUse" x1="${gx0.toFixed(2)}" y1="${gy0.toFixed(2)}" x2="${gx1.toFixed(2)}" y2="${gy1.toFixed(2)}"><stop offset="0" stop-color="${c0}"/><stop offset=".35" stop-color="${c0}"/><stop offset="1" stop-color="${md}"/></linearGradient>
      <path d="${arc(r, 0, 1)}" fill="none" stroke="#151617" stroke-width="${sw + 1.6}" stroke-linecap="round"/>
      <path d="${arc(r, 0, 1)}" fill="none" stroke="#25272B" stroke-width="${sw}" stroke-linecap="round"/>
      <path d="${arc(r, fv, fp)}" fill="none" stroke="${md}" stroke-opacity=".28" stroke-width="${sw}" stroke-linecap="round" stroke-dasharray="${big ? "2.2 1.4" : "1.6 1.2"}"/>
      ${val > 0 ? `<path d="${arc(r, 0, fv)}" fill="none" stroke="${md}" stroke-opacity=".35" stroke-width="${sw + 3}" stroke-linecap="round" filter="url(#${id}bl)"/>
      <g filter="url(#${id}ab)"><path d="${arc(r, 0, fv)}" fill="none" stroke="url(#${id}${side}g)" stroke-width="${sw}" stroke-linecap="round"/></g>
      <path d="${arc(r - sw * .3, 0, fv)}" fill="none" stroke="#000" stroke-opacity=".28" stroke-width="${(sw * .22).toFixed(2)}" stroke-linecap="round"/>
      ${big ? `<path d="${arc(r + sw * .28, 0, fv)}" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="${(sw * .16).toFixed(2)}" stroke-linecap="round"/>` : ""}
      ${on ? `<circle class="gcap on" cx="${ex.toFixed(2)}" cy="${ey.toFixed(2)}" r="${(sw / 2 - .6).toFixed(2)}" fill="#fff" fill-opacity=".92"/>` : ""}` : ""}
      <line x1="${tx0.toFixed(2)}" y1="${ty0.toFixed(2)}" x2="${tx1.toFixed(2)}" y2="${ty1.toFixed(2)}" stroke="#fff" stroke-width="${big ? 1.6 : 1.1}" stroke-linecap="round"/>`; };
  /* Nov 22 9:03 AM (Dom): every square reads the same way, top to bottom - his position on top (all in one line),
     the weather umbrella + arrow under it (only when his game has weather), and at the bottom: before his game, how far
     his Yahoo projection moved since the morning (green up / red down, 1+ point), and once he's playing, his points.
     The opponent's team name sits in its own line right above his row. Squares are 17 tall (were 15). */
  const pj0 = (M && M.pj0 && S && M.pj0.w === S.week && M.pj0.lg && M.pj0.lg[L.key]) || null;
  const strip = (list, mine, yy) => { const st = list.filter(isStarter), n = st.length; if (!n) return ""; const x0 = 3, x1 = W - 3, g = .8, bw = (x1 - x0 - g * (n - 1)) / n, bh = 14;   /* Nov 22 9:21 AM (Dom): no TEAM/OPNT labels - full width, two rows */
    const opn = String(L.opp || "").trim(), opl = opn.length > 44 ? opn.slice(0, 43) + "…" : opn;
    return (mine ? `<text x="${x0}" y="${(yy - 1.6).toFixed(1)}" class="gopn" style="fill:${LC}"><tspan style="fill:${LC}">${esc(DK[k])}</tspan></text>` : `<text x="${x0}" y="${(yy - 1.6).toFixed(1)}" class="gopn">vs <tspan>${esc(opl)}</tspan></text>`) + st.map((p, i) => { const s = ringState(p, k), bx = x0 + i * (bw + g), dp = `${SLUG[k]}|${mine ? "m" : "o"}|${i}`;
      const tip = esc((mine ? "Yours: " : "His: ") + (p.slot || "") + " " + p.name + " · " + STWORD[s] + (p.when ? " · " + p.when : ""));
      const tx = (bx + bw / 2).toFixed(2), pz = bw >= 6 ? POSAB(p.slot) : "", played = isDone(p) || isLive(p);
      const w = !played && !koPast(p) ? wxMk(p.tm, wxPos(L, p)) : null;   /* Nov 25 4:40 PM (Dom): tiles flip their weather only until HIS kickoff - by the clock too, not just the last Yahoo read */
      /* Nov 22 9:18 AM (Dom): one number style everywhere, always with its arrow - before his game: Yahoo projection move since
         the morning; playing: his pace vs his projection; finished: his points vs his projection (green beat it, red fell short) */
      /* finished/playing men are judged against Ratcliffe's pregame number (Yahoo's projection turns into his actual once he plays) */
      const rPre = (p) => { const r = (M && M.pm && M.pm[L.key] && M.pm[L.key][norm(p.name)]) || null, e = r ? r[0] : null; return e === null || e === undefined ? (pj0 && pj0[p.name] !== undefined ? pj0[p.name] : null) : +e; };
      const NUM = (v) => Math.abs(v) >= 10 ? String(Math.round(v)) : v.toFixed(1).replace(/\.0$/, "");
      const ARW = (d) => d >= 1 ? `<tspan class="ga up">▲</tspan>` : d <= -1 ? `<tspan class="ga dn">▼</tspan>` : "";
      /* Nov 22 9:23 AM (Dom: "some of the umbrellas are in the middle"): fixed spots in every box - umbrella bottom-left, number bottom-right */
      const BY = (yy + 11.8).toFixed(1), LX = (bx + 1).toFixed(2), RX = (bx + bw - .9).toFixed(2);
      let bot = "";
      /* Nov 22 9:43 AM (Dom: "make it clear what the hell's going on"): a plain word in the box when something's wrong -
         OUT / IR / Q / D / BYE, ZERO (in the lineup but projected 0 - e.g. a backup QB), EMPTY (nobody in the slot) */
      const ST = String(p.status || "").toUpperCase(), sw = s === "out" ? (/IR/.test(ST) ? "IR" : "OUT") : (s === "trbl" || s === "trblon") ? (/^D/.test(ST) ? "D" : /^O/.test(ST) ? "OUT" : "Q") : s === "bye" ? "BYE" : s === "empty" ? (p.name ? "ZERO" : "EMPTY") : "";
      if (sw && (s === "out" || s === "bye" || s === "empty")) bot = `<text class="gsw ${s}" x="${tx}" y="${BY}" text-anchor="middle">${sw}</text>`;
      else if (played){ const v = pts(p), rp = rPre(p), d = rp === null ? 0 : (isDone(p) ? v : Math.max(v, +p.proj || 0)) - rp; bot = `<text class="gnm ${s}" x="${RX}" y="${BY}" text-anchor="end">${ARW(d)}${NUM(v)}</text>`; }
      else { const dv = pj0 && pj0[p.name] !== undefined && p.proj !== undefined && p.proj !== null ? +p.proj - pj0[p.name] : 0, mv = Math.abs(dv) >= 1;
        if (sw) bot += `<text class="gsw ${s}" x="${LX}" y="${BY}" text-anchor="start">${sw}</text>`;
        else if (w) bot += `<text class="gnm pre" x="${LX}" y="${BY}" text-anchor="start"><tspan class="gwxi" style="fill:${WXC[w.lv]}">☂</tspan>${!mv && w.dir ? `<tspan class="gwxi gwxa" style="fill:${WXC[w.lv]}">${w.dir === "up" ? "▲" : "▼"}</tspan>` : ""}</text>`;
        if (mv) bot += `<text class="gnm pre" x="${RX}" y="${BY}" text-anchor="end">${ARW(dv)}${NUM(Math.abs(dv))}</text>`; }
      const ln = (y) => `<line x1="${(bx + 1.2).toFixed(2)}" x2="${(bx + bw - 1.2).toFixed(2)}" y1="${y}" y2="${y}" class="grw"/>`;
      const ttl = [w ? w.game + ": " + w.txt + (w.eff ? " · " + w.eff : "") : "", played ? `${f1(pts(p))} pts${rPre(p) !== null ? ", Ratcliffe had " + f1(rPre(p)) : ""}${isLive(p) ? ", Yahoo now projects " + f1(+p.proj || 0) : ""}` : "", !played && pj0 && pj0[p.name] !== undefined ? `Yahoo proj ${f1(+p.proj || 0)} (morning ${f1(pj0[p.name])})` : ""].filter(Boolean).join(" · ");
      /* Nov 25 ~4:05 AM (Dom, voice: "it should alternate ... one blink you have the umbrella ... the other one it just shows where it
         normally is ... only while games are not playing"; "blink them all ... the least important blinks the slowest"): a box whose game
         has weather flips between its normal look and a full weather card - the box filled in the weather color with a big umbrella and
         his arrow (down = hurts him, up = helps him). Speed says how serious: yellow slow, orange faster, red fastest. Only before his
         game starts - once he's playing, the flip stops (w is only set for men not yet playing). */
      const wf = w ? `<g class="gwxf wf-${w.lv}" pointer-events="none"><rect x="${bx.toFixed(2)}" y="${yy}" width="${bw.toFixed(2)}" height="${bh}" rx="2" fill="${WXC[w.lv]}" stroke="#0A1020" stroke-width=".5"/><text class="gwxbig" x="${(bx + bw / 2 - (w.dir ? 1.4 : 0)).toFixed(2)}" y="${(yy + 10.3).toFixed(1)}" text-anchor="middle">☂</text>${w.dir ? `<text class="gwxbar" x="${(bx + bw / 2 + 3.4).toFixed(2)}" y="${(yy + 10).toFixed(1)}" text-anchor="middle">${w.dir === "up" ? "▲" : "▼"}</text>` : ""}</g>` : "";
      return `<g class="tap seg ${s}${w ? " wxf" : ""}" data-pl="${dp}" role="button" aria-label="${tip}"><rect class="rb" x="${bx.toFixed(2)}" y="${yy}" width="${bw.toFixed(2)}" height="${bh}" rx="2" fill="${RINGC[s]}" filter="url(#${id}ab)"/><rect x="${(bx + .6).toFixed(2)}" y="${yy + .5}" width="${(bw - 1.2).toFixed(2)}" height="${(bh * .3).toFixed(2)}" rx="1.4" fill="#fff" fill-opacity=".22" pointer-events="none"/>
        ${ln(yy + 7)}${pz ? `<text class="gpz ${s}" x="${tx}" y="${(yy + 5.3).toFixed(1)}" text-anchor="middle">${pz}</text>` : ""}${bot}${wf}${ttl ? `<title>${esc(ttl)}</title>` : ""}</g>`; }).join(""); };
  /* Nov 22 (Dom): weather badge on the dial - worst weather among both lineups' starters still to play, count of yours */
  const wxB = (() => { const one = (list) => list.filter(isStarter).filter(p => !isDone(p) && !isLive(p) && !koPast(p)).map(p => wxMk(p.tm, wxPos(L, p))).filter(Boolean);
    const mw = one(L.players), ow = one(L.oppPlayers), all = [...mw, ...ow]; if (!all.length) return "";
    const lv = all.some(x => x.lv === "r") ? "r" : all.some(x => x.lv === "o") ? "o" : "y", dn = mw.filter(x => x.dir === "dn").length, up = mw.filter(x => x.dir === "up").length;
    /* Nov 22 6:32 AM (Dom): the number counts only YOUR starters in orange or red weather - the weather that actually matters */
    const nb = mw.length, nh = ow.length;   /* Dec 5 (Dom): two-sided badge - yours right, his left */
    const tip = `Weather: you ${nb}, him ${nh} (starters whose points it moves 3%+)${mw.length ? ` · yours: ${dn} hurt, ${up} helped` : ""} · worst: ${WXLV[lv]}${all.every(x => x.early) ? " · early forecast" : ""}`;
    /* Nov 25 (Dom: "have them blink if anything's been updated on them in the last 24 hours"): this browser remembers each league's
       weather picture; when it changes, the umbrella softly pulses for 24 hours, then sits still until it changes again */
    const wxNew = (() => { try { const all0 = store.get("wxsig", {}), sig = tip.replace(/ · early forecast/, ""), cur = all0[k];
      /* Nov 26 9:52 AM (Dom: "reset if there's any umbrellas ... reset them all"): one-time reset - each league's umbrella takes today's
         9:42 AM weather as its starting picture and sits still; it pulses again only when that weather changes */
      const RS = store.get("wxreset", {}); if (RS.id !== "2026-11-26a"){ RS.id = "2026-11-26a"; RS.done = []; }
      if (!RS.done.includes(k)){ all0[k] = {sig, at: Date.now(), seen: true}; store.set("wxsig", all0); RS.done.push(k); store.set("wxreset", RS); return false; }
      if (!cur || cur.sig !== sig){ all0[k] = {sig, at: Date.now()}; store.set("wxsig", all0); return true; } return !cur.seen; }   /* Nov 25 4:40 PM (Dom): blinks until he opens it, then still until the weather changes */ catch(_){ return false; } })();
    return `<g class="gwx tap${wxNew ? " wxnew" : ""}" data-wxl="${SLUG[k]}" role="button" aria-label="${esc(tip)}"><title>${esc(tip)}</title><circle cx="110.5" cy="13" r="11.4" fill="${WXC[lv]}" stroke="#0A1020" stroke-width="1.4"/>
      <text x="110.5" y="17.6" text-anchor="middle" class="gwxu">☂</text>${nb ? `<circle cx="119" cy="5.4" r="5" fill="#0A1020" stroke="${WXC[lv]}" stroke-width="1.2"/><text x="119" y="8.1" text-anchor="middle" class="gwxn" style="fill:${WXC[lv]}">${nb}</text>` : ""}${nh ? `<circle cx="102" cy="5.4" r="5" fill="#0A1020" stroke="#8E98AE" stroke-width="1.2"/><text x="102" y="8.1" text-anchor="middle" class="gwxn" style="fill:#C9D1E0">${nh}</text>` : ""}</g>`; })();
  const pmg = o.pMe - o.pOp, sv = f1(o.me), mtxt = pre ? "PROJ " + (Math.abs(pmg) < .05 ? "EVEN" : (pmg > 0 ? "▲" : "▼") + f1(Math.abs(pmg))) : Math.abs(mg) < .05 ? "TIED" : (mg > 0 ? "▲" : "▼") + f1(Math.abs(mg));
  const pw = Math.max(42, mtxt.length * 6.4 + 14), lf = (n) => n === 0 ? "DONE" : n;
  return `<svg class="sglobe sbox sgauge" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(`${DK[k]} score ${f1(o.me)} to ${f1(o.op)}, ${pre ? "not started" : mg >= 0 ? "ahead by " + f1(mg) : "behind by " + f1(-mg)}; projected final (Best Experts + weather) ${f1(o.pMe)} to ${f1(o.pOp)}; ${o.meL} of yours and ${o.opL} of his left; ${zw}`)}"><defs>
    <radialGradient id="${id}fc" cx=".5" cy=".42" r=".6"><stop offset="0" stop-color="#1B2848"/><stop offset=".7" stop-color="#0E1629"/><stop offset="1" stop-color="#080D1A"/></radialGradient>
    <radialGradient id="${id}zg" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="${MC}" stop-opacity=".22"/><stop offset="1" stop-color="${MC}" stop-opacity="0"/></radialGradient>
    <linearGradient id="${id}bz" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${LC}"/><stop offset=".5" stop-color="${LC}" stop-opacity=".35"/><stop offset="1" stop-color="${LC}"/></linearGradient>
    <filter id="${id}bl" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="1.4"/></filter>
    <filter id="${id}ds" x="-20%" y="-20%" width="140%" height="150%"><feGaussianBlur in="SourceAlpha" stdDeviation="2.6"/><feOffset dy="3.2"/><feComponentTransfer><feFuncA type="linear" slope=".75"/></feComponentTransfer><feMerge><feMergeNode/><feMergeNode in="SourceGraphic"/></feMerge></filter>
    <filter id="${id}ab" x="-10%" y="-10%" width="120%" height="130%"><feGaussianBlur in="SourceAlpha" stdDeviation=".7"/><feOffset dy="1.3"/><feComponentTransfer><feFuncA type="linear" slope=".85"/></feComponentTransfer><feMerge><feMergeNode/><feMergeNode in="SourceGraphic"/></feMerge></filter>
    <linearGradient id="${id}mt" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F2F5FB"/><stop offset=".18" stop-color="${LC}"/><stop offset=".5" stop-color="#2A3656"/><stop offset=".82" stop-color="${LC}"/><stop offset="1" stop-color="#0A0F1C"/></linearGradient>
    <linearGradient id="${id}mi" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#05080F"/><stop offset="1" stop-color="#3A4870"/></linearGradient>
    <radialGradient id="${id}in" cx=".5" cy=".5" r=".5"><stop offset=".82" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".6"/></radialGradient>
    <linearGradient id="${id}gl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".2"/><stop offset=".55" stop-color="#fff" stop-opacity=".03"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
    <radialGradient id="${id}ga" cx="50%" cy="42%" r="62%"><stop offset="0" stop-color="#2A3A5E"/><stop offset=".7" stop-color="#16213A"/><stop offset="1" stop-color="#0A1020"/></radialGradient>
    <radialGradient id="${id}gr" cx="50%" cy="50%" r="50%"><stop offset=".74" stop-color="${ZC}" stop-opacity="0"/><stop offset="1" stop-color="${ZC}" stop-opacity=".5"/></radialGradient>
    <linearGradient id="${id}gh" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".5"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
    <radialGradient id="${id}gb" cx="50%" cy="100%" r="60%"><stop offset="0" stop-color="#fff" stop-opacity=".26"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
    <radialGradient id="${id}hb" cx=".38" cy=".3" r=".75"><stop offset="0" stop-color="#2E3D63"/><stop offset=".6" stop-color="#121A30"/><stop offset="1" stop-color="#070B16"/></radialGradient></defs>
    <g filter="url(#${id}ds)"><circle cx="${CX}" cy="${CY}" r="60.6" fill="url(#${id}fc)" stroke="url(#${id}mt)" stroke-width="2.8"/></g>
    <circle cx="${CX}" cy="${CY}" r="58.6" fill="none" stroke="url(#${id}mi)" stroke-width="1"/>
    <circle cx="${CX}" cy="${CY}" r="58.2" fill="url(#${id}in)"/>
    <circle cx="${CX}" cy="${CY}" r="53.6" fill="none" stroke="#24304C" stroke-width=".6"/>
    ${ticks}
    <circle cx="${CX}" cy="${CY}" r="26" fill="url(#${id}zg)"/>
    ${(() => { /* Nov 25 6:57 AM (Dom: "have the score meter fill in from 0 to 100 every 15 minutes staggered and slow"): each ring is
       revealed from the 0 end around to the top of the scale (a mask drawn on over 3.2 s) - DK1 first, then DK2, DK3, DK4 0.5 s apart,
       your outer ring first and his inner ring 0.4 s behind. Plays on first paint and replays every 15 minutes with the needles (wgReplay). */
      const sgi = Math.max(0, (parseInt(String(SLUG[k] || "").replace(/\D/g, ""), 10) || 1) - 1), anim = !window.__sgSwept;
      if (anim && !window.__sgT) window.__sgT = setTimeout(() => { window.__sgSwept = true; window.__sgT = 0; }, 6500);
      const mk = (nm, r, w, dl) => `<mask id="${id}${nm}" maskUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}"><path class="sgF${anim ? " sw" : ""}" d="${arc(r, 0, 1)}" fill="none" stroke="#fff" stroke-width="${w}" stroke-linecap="round" pathLength="100" style="--d:${dl.toFixed(2)}s"/></mask>`;
      return `${mk("mkm", 44, 17, sgi * .5)}${mk("mko", 32.5, 11, sgi * .5 + .4)}<g mask="url(#${id}mkm)">${ring(44, 9.5, o.me, o.pMe, ZC, "m", LC)}</g><g mask="url(#${id}mko)">${ring(32.5, 5, o.op, o.pOp, {win: "#FF4D57", mid: "#F7B32B", lose: "#3DDC84"}[zone], "o", "#8E9196")}</g>`; })()}
    ${tlab}
    <ellipse cx="${CX}" cy="${CY + 28.6}" rx="16" ry="2.2" fill="#000" opacity=".4"/>
    <g filter="url(#${id}ds)"><circle cx="${CX}" cy="${CY + 1}" r="26.5" fill="url(#${id}ga)"/></g>
    <circle cx="${CX}" cy="${CY + 1}" r="26.5" fill="url(#${id}gr)"/>
    <circle cx="${CX}" cy="${CY + 1}" r="26.5" fill="none" stroke="#fff" stroke-opacity=".38" stroke-width=".9"/>
    <ellipse cx="${CX}" cy="${CY + 20}" rx="15" ry="6" fill="url(#${id}gb)" pointer-events="none"/>
    <text x="${CX}" y="${CY - 8}" text-anchor="middle" class="gk g2${anyLive && !fin ? " on" : ""}">${anyLive && !fin ? "LIVE" : "SCORE"}</text>
    <text x="${CX}" y="${CY + 9}" text-anchor="middle" class="gsc g2${o.meOn && !fin ? " on" : ""}">${sv}</text>
    <ellipse cx="${CX - 7}" cy="${CY - 15}" rx="12.5" ry="6.6" fill="url(#${id}gh)" transform="rotate(-18 ${CX - 7} ${CY - 15})" pointer-events="none"/>
    <circle cx="${CX + 15.5}" cy="${CY - 8}" r="1.7" fill="#fff" opacity=".7" pointer-events="none"/>
    <path d="M${CX - 52} ${CY - 6} A 52 52 0 0 1 ${CX + 52} ${CY - 6} Q ${CX} ${CY - 22} ${CX - 52} ${CY - 6} Z" fill="url(#${id}gl)" pointer-events="none"/>
    <path id="${id}c1" d="M${pt(37, 150).map(v => v.toFixed(2)).join(" ")} A 37 37 0 0 0 ${pt(37, 30).map(v => v.toFixed(2)).join(" ")}" fill="none"/>
    <path id="${id}c2" d="M${pt(48.5, 150).map(v => v.toFixed(2)).join(" ")} A 48.5 48.5 0 0 0 ${pt(48.5, 30).map(v => v.toFixed(2)).join(" ")}" fill="none"/>
    <text class="gcv fitarc" data-max="${(2 * Math.PI * 37 / 3 * .84).toFixed(1)}"><textPath href="#${id}c1" startOffset="50%" text-anchor="middle"><tspan class="gco">OPNT${pre ? " PROJ" : ""}</tspan> <tspan class="gcn">${f1(pre ? o.pOp : o.op)}</tspan> <tspan style="fill:${MC}">${mtxt.replace(/^PROJ /, "")}</tspan></textPath></text>
    <text class="gcl fitarc" data-max="${(2 * Math.PI * 48.5 / 3 * .8).toFixed(1)}"><textPath href="#${id}c2" startOffset="50%" text-anchor="middle">${gAll ? gAll + (gAll === 1 ? " GAME LEFT" : " GAMES LEFT") : "FINAL"}</textPath></text>
    <rect x="3" y="${CY + 62}" width="${W - 6}" height="21" rx="4" fill="#0A1122" stroke="#24304C" stroke-width=".7"/>
    <text x="${CX / 2 + 1.5}" y="${CY + 77}" text-anchor="middle" class="gpj">PROJ <tspan style="fill:${ZC}">${Math.round(o.pMe)}</tspan>·<tspan>${Math.round(o.pOp)}</tspan></text>
    <line x1="${CX}" y1="${CY + 65}" x2="${CX}" y2="${CY + 80}" stroke="#24304C" stroke-width=".7"/>
    <text x="${CX * 1.5 - 1.5}" y="${CY + 77}" text-anchor="middle" class="gpj">LEFT <tspan style="fill:${LC}">${lf(o.meL)}</tspan>·<tspan>${lf(o.opL)}</tspan></text>
    ${strip(L.players, true, 152)}${strip(L.oppPlayers, false, 173)}${wxB}</svg>`;
}
/* Nov 8 (Dom): each league name on ONE line - shrink it until it fits its tile, never cut it off */
/* Nov 10 8:00 AM (Dom): keep the four Experts boxes side by side; name + check + points on ONE line, centered - if a box is too
   narrow, drop to one decimal (+6.9), then shrink the names together until every line fits */
function fitExp(){ const xs = [...document.querySelectorAll("#msExp .xo .xtx")]; if (!xs.length) return;
  /* Nov 10 8:04 AM (Dom): one table look - name left, check, points right; ONE font size for every name and number on the page section */
  const bs = xs.map(x => x.querySelector("b")).filter(Boolean), os = xs.map(x => x.querySelector(".opc")).filter(Boolean), all = bs.concat(os);
  all.forEach(e => e.style.removeProperty("font-size")); os.forEach(o => { o.textContent = o.dataset.f2 || o.textContent; });
  const over = () => all.some(e => e.scrollWidth > e.clientWidth + .5);
  if (!over()) return;
  os.forEach(o => { if (o.dataset.f1) o.textContent = o.dataset.f1; });
  let f = parseFloat(getComputedStyle(bs[0]).fontSize) || 7;
  while (over() && f > 4.6){ f -= .2; all.forEach(e => e.style.setProperty("font-size", f + "px", "important")); } }
/* Nov 10 10:10 AM (Dom): the curved wording in the bottom of each scoreboard globe must fit its arc - shrink it until it does */
function fitArcs(){ document.querySelectorAll("#msScore .fitarc").forEach(t => { t.style.removeProperty("font-size"); [...t.querySelectorAll("tspan")].forEach(x => x.style.removeProperty("font-size"));
  const mx = +t.dataset.max || 70; let len = 0; try { len = t.getComputedTextLength(); } catch(_){ return; } if (!len || len <= mx) return;
  const r = mx / len; t.style.setProperty("font-size", (parseFloat(getComputedStyle(t).fontSize) * r).toFixed(2) + "px", "important");
  [...t.querySelectorAll("tspan")].forEach(x => { const f = parseFloat(getComputedStyle(x).fontSize); if (f) x.style.setProperty("font-size", (f * r).toFixed(2) + "px", "important"); }); }); }
function fitNames(){ setTimeout(fitArcs, 0); if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitArcs); setTimeout(fitExp, 0); if (!fitNames.rzx){ fitNames.rzx = 1; addEventListener("resize", () => requestAnimationFrame(fitExp)); } const go = () => { const ns = [...document.querySelectorAll("#msScore .sbh .nm, #msWin .wph .nm, #msExp .wph .nm")]; if (!ns.length) return; ns.forEach(n => n.style.removeProperty("font-size"));
    let f = parseFloat(getComputedStyle(ns[0]).fontSize) || 17; const over = () => ns.some(n => n.scrollWidth > n.clientWidth + .5);
    while (over() && f > 6){ f -= .5; ns.forEach(n => n.style.setProperty("font-size", f + "px", "important")); } };
  const go2 = () => { const ls = []; if (!ls.length) return; ls.forEach(n => n.style.removeProperty("font-size"));
    let f = parseFloat(getComputedStyle(ls[0]).fontSize) || 8; const over = () => ls.some(n => n.scrollWidth > n.clientWidth + .5);
    while (over() && f > 4.5){ f -= .25; ls.forEach(n => n.style.setProperty("font-size", f + "px", "important")); } };
  const both = () => { go(); go2(); };
  both(); if (document.fonts && document.fonts.ready) document.fonts.ready.then(both); if (!fitNames.rz){ fitNames.rz = 1; addEventListener("resize", () => requestAnimationFrame(() => { go(); go2(); })); } }
function meters(){
  if (!S || !S.leagues){ return; }
  /* Nov 25 5:39 PM (Dom: "where there's bad weather games ... it flips back and forth from the tile to the umbrella. But when the games
     start, that's supposed to turn off"): while ANY game is being played, no tile flips - every box holds still on its normal look
     (the small steady umbrella stays). The flip comes back between game windows for the men still to play. */
  try { document.documentElement.classList.toggle("gameon", S.leagues.some(LL => [...(LL.players || []), ...(LL.oppPlayers || [])].some(isLive))); } catch(_){}
  const prev = prevEntry(), ORK = ourRanks(), OMISS = ourMiss(), OCK = ourCheck(), PCK = ourCheckPO(), OBIAS = ourBias(), OPCT = ourPct();
  /* Nov 9 9:56 AM (Dom): every league's Experts box lists the sources in accuracy order - #1 on top down to #7 - with a green check on the
     top three and nothing under the names; tap the box for the detail (How far off they were) */
  const OLAB = {g: "GOTHAM", v: "VEGAS", r: "RATCLIFFE", o: "DR. ROTO", y: "YAHOO", c: "CLAY", b: "ROTOBALLER"};   /* Nov 24 (Dom: "Get rid of Koerner"): Draft Sharks in his place */
  /* Nov 12 4:10 PM (Dom): by role - lineups ✓1 Ratcliffe (decides), ✓2 Koerner, ✓3 Vegas (checks); pickups/playoffs P✓1 Ratcliffe, P✓2 Clay; then the rest by accuracy */
  const CKI = (s2) => { const i = OCK.indexOf(SRCID[s2]); if (i >= 0) return i; const j = PCK.indexOf(SRCID[s2]); return j < 0 ? 99 : 10 + j; };
  /* Nov 28 (Dom: "rearrange all these experts in order of how accurate they are ... the worse accuracy goes to the back"):
     the report card's order, most accurate first; anyone not graded (Gotham) goes last */
  const GRK = {}; (((M && M.grades) || {}).experts || []).forEach(x => { GRK[x.id] = x.rank; });
  const ORBS = Object.keys(OLAB).sort((a, b) => (GRK[SRCID[a]] || 99) - (GRK[SRCID[b]] || 99) || (ORK[SRCID[a]] || 99) - (ORK[SRCID[b]] || 99)).map(s2 => [s2, OLAB[s2]]);
  const TILES = KEYS.map(k => { const L = lgS(k); if (!L) return null;
    const m = lgM(k), y = chance(L, "y"), live = aFor(k, aLive);
    const nA = {red: live.filter(x => x.color === "red").length, gold: live.filter(x => x.color === "gold").length}; nA.grey = live.length - nA.red - nA.gold;
    const X = {x: chance(L, "x"), v: chance(L, "v"), r: chance(L, "r"), o: chance(L, "o"), d: chance(L, "d"), c: chance(L, "c"), b: chance(L, "b"), g: chance(L, "g"), y: chance(L, "y"), k: chance(L, "k")};
    const xs = Object.entries(X).filter(([s3]) => !["b", "g", "y"].includes(s3)).map(([, v]) => v).filter(v => v !== null && !isNaN(v)).sort((a, b) => a - b), xmid = xs.length ? (xs[(xs.length - 1) >> 1] + xs[xs.length >> 1]) / 2 : null;
    const mid5 = [y, ...xs].sort((a, b) => a - b)[2];
    const F = finalsBest(L) || finals(L), imp = liveModel(L, "y"), off = Math.abs(y - imp) >= 20;   /* Dec 5 (Dom): PROJ = Best Experts + weather, not Yahoo */
    /* Nov 30 (Dom): the PLAYOFFS tile shows the Best Experts simulator (top two graded experts by position averaged); Ratcliffe's run is the fallback */
    const BS = m.best_sim && m.best_sim.playoff !== null && m.best_sim.playoff !== undefined ? m.best_sim : null;
    const po = BS ? BS.playoff : m.champ && m.champ.base ? m.champ.base.playoff : (m.sim ? m.sim.playoff : null);
    const goNow = [...L.players, ...L.oppPlayers].some(started), me = score(L.players), op = score(L.oppPlayers), mg = goNow ? me - op : F.me - F.op;
    const onField = L.players.some(isLive), done = settled(L), meL = leftOf(L.players).length, opL = leftOf(L.oppPlayers).length;
    const outs = L.players.filter(isStarter).filter(p => dotState(p) === "out").length;
    const fl = LASTY[k] !== undefined && LASTY[k] !== y; LASTY[k] = y;
    const say = `${DK[k]}, ${LGFULL[k]}: ${y}% win probability this week on Yahoo; experts Vegas ${X.v}%, Ratcliffe ${X.r}%, Draft Sharks ${X.d === null ? "not posted" : X.d + "%"}, Clay ${X.c}%. Score ${f1(me)} to ${f1(op)}${goNow ? "" : " (not started)"}, ${meL} and ${opL} players left. Playoff odds for the season ${pcs(po)}. Alerts: ${nA.red} act now, ${nA.gold} monitor, ${nA.grey} noted${outs ? ". " + outs + " starter" + (outs > 1 ? "s" : "") + " out" : ""}. Opens the league card.`;
    /* Nov 28 (Dom: "as accurate as possible"): how many of this week's starters (both sides) the expert really projected himself -
       where he's silent, Ratcliffe's number stands in, so a low count means that dial is mostly Ratcliffe's */
    const PO = (M && M.pmown && M.pmown[L.key]) || null, ST = [...L.players, ...L.oppPlayers].filter(isStarter);
    const cov = (s2) => { const i = SRCI[s2]; if (!PO || i === undefined || s2 === "r") return null; const n = ST.filter(p => PO[norm(p.name)] !== undefined).length; if (!n) return null;
      const own = ST.filter(p => (PO[norm(p.name)] || 0) & (1 << i)).length; return own < n ? [own, n] : null; };
    const orb = ([s2, nm]) => { if (X[s2] === null || X[s2] === undefined || isNaN(X[s2])) return `<div class="xo xoff" title="${nm}: no numbers for this week yet - the site hasn't posted them. Left out of every number on this page until it does."><svg viewBox="0 0 36 36" aria-hidden="true"><circle cx="18" cy="18" r="15.2" fill="#121B31" stroke="#3A4560" stroke-width="2.4" stroke-dasharray="3 3"/><text x="18" y="22" text-anchor="middle" font-size="11" font-weight="700" fill="#8A93A6" font-family="IBM Plex Mono,monospace">–</text></svg><span class="xtx"><b>${nm}</b><span class="ckw"><i class="okb nil" aria-hidden="true"></i></span><i class="opc npost">NOT POSTED</i></span></div>`;
      const v = X[s2], gap = v - mid5, lvl = Math.abs(gap) >= 5 ? 2 : Math.abs(gap) >= 3 ? 1 : 0, p0 = prev && prev.lg[k] ? prev.lg[k][s2] : null, d = p0 === null || p0 === undefined ? null : Math.round(v - p0);
      return `<div class="xo${lvl ? ` neo ${gap > 0 ? "hi" : "lo"}${lvl === 2 ? " pulse" : ""}` : ""}" title="${nm}: ${ORK[SRCID[s2]] ? "our accuracy rank #" + ORK[SRCID[s2]] + " of " + Object.keys(ORK).length + " (last graded week) · " : ""}${(XACC[s2] || {}).rk ? "FantasyPros 2026 in-season accuracy #" + XACC[s2].rk + " (as of " + XACC_ASOF + ")" : "not in FantasyPros' accuracy contest - our grade: " + (xGrade(s2) ? "missed by " + xGrade(s2).miss.toFixed(1) + " points per player in Week " + xGrade(s2).w + " (" + xGrade(s2).n + " players)" : "not graded yet")} · ${v}% win probability this week${d === null ? "" : ` · ${d === 0 ? "no change" : (d > 0 ? "up " : "down ") + Math.abs(d)} since the ${esc(ptTime(prev.t))} read`}${lvl ? ` · ${Math.abs(Math.round(gap))} points ${gap > 0 ? "above" : "below"} the middle of the five sources` : ""}">
        ${glassOrb(v, null, HEX[k], SLUG[k] + s2, s2 === "v")}<span class="xtx"><b${s2 === "b" || s2 === "d" ? ' class="lng"' : ""}>${nm}</b><span class="ckw">${OCK.includes(SRCID[s2]) ? `<i class="okb okn" aria-label="${CKI(s2) === 0 ? "check 1 - decides" : "check " + (CKI(s2) + 1) + " - checks Ratcliffe"}">&#10003;${CKI(s2) + 1}</i>` : `<i class="okb nil" aria-hidden="true"></i>`}${PCK.includes(SRCID[s2]) ? `<i class="okb okp" title="Pickups and playoffs: ${PCK.indexOf(SRCID[s2]) === 0 ? "P✓1 - rest of season decides" : "P✓" + (PCK.indexOf(SRCID[s2]) + 1) + " - Weeks 15-17 checks Ratcliffe"}"><s>P</s>&#10003;${PCK.indexOf(SRCID[s2]) + 1}</i>` : ""}</span>${cov(s2) ? `<i class="opc cov" title="${nm} posted his own number on ${cov(s2)[0]} of the ${cov(s2)[1]} starters in this game; Ratcliffe's number stands in for the rest">${cov(s2)[0]}/${cov(s2)[1]}</i>` : ""}</span><em class="${d > 0 ? "up" : d < 0 ? "dn" : "z"}">${d === null || d === 0 ? "–" : (d > 0 ? "▲" : "▼") + Math.abs(d)}</em></div>`; };
        const BELL = `<button type="button" class="bel sbel ${live.length ? (nA.red ? "red" : nA.gold ? "gold" : "grey") : "none"}" data-alerts="${SLUG[k]}" aria-label="${DK[k]} alerts: ${live.length ? `${nA.red} act now, ${nA.gold} monitor, ${nA.grey} noted` : "none open"}. Opens the alerts." title="${live.length ? `${nA.red} act now · ${nA.gold} monitor · ${nA.grey} noted - tap to open` : "No open alerts"}">${bellSvg}${live.length ? `<i>${live.length}</i>` : ""}</button>`;
        const yPrev = prev && prev.lg[k] && prev.lg[k].y !== undefined && prev.lg[k].y !== null ? Math.round(prev.lg[k].y) : null;
        const ZF = (v) => v === null || v === undefined || isNaN(v) ? "mid" : v >= 55 ? "win" : v >= 45 ? "mid" : "lose";
        /* Nov 11 2:35 PM (Dom: "worked out from the experts, not Yahoo"): the Scoreboard WEEK number and the fluid color are the RANKED
           chance - the average of the top three sources by accuracy - with Yahoo's own number kept in the tooltip */
        const RK = rankedOf(X, OCK), wk = RK ? Math.round(RK.v) : y, wkP = (() => { /* change since the last read, counted only over the top sources both reads have, so a source missing from the old read can't fake a jump */
          const P0 = prev && prev.lg[k]; if (!RK || !P0) return null; const cm = RK.top.filter(s3 => P0[s3] !== null && P0[s3] !== undefined && !isNaN(P0[s3])); if (!cm.length) return null;
          const a0 = cm.reduce((a, s3) => a + P0[s3], 0) / cm.length, a1 = cm.reduce((a, s3) => a + X[s3], 0) / cm.length; return wk - Math.round(a1 - a0); })();
        /* Nov 11 2:50 PM (Dom): the little week line is gone - each number carries its own arrow: how far it has moved since the first
           read of the week (green up, red down). RANKED counts only the top sources that also had a number at the start of the week */
        const dY = (() => { const w0 = weekStart(k, "y"); return w0 === null || w0 === undefined || isNaN(w0) ? null : Math.round(y - w0); })();
        const dR = (() => { if (!RK) return null; const cm = RK.top.map(s3 => [s3, weekStart(k, s3)]).filter(([, v0]) => v0 !== null && v0 !== undefined && !isNaN(v0)); if (!cm.length) return null;
          return Math.round(cm.reduce((a, [s3]) => a + X[s3], 0) / cm.length - cm.reduce((a, [, v0]) => a + v0, 0) / cm.length); })();
        const wkArrow = (d, who) => d === null ? "" : `<i class="wch ${d > 0 ? "up" : d < 0 ? "dn" : "z"}" title="${who}: ${d === 0 ? "no change" : (d > 0 ? "up " : "down ") + Math.abs(d) + " points"} since the first read of the week">${d === 0 ? "– 0" : (d > 0 ? "▲" : "▼") + Math.abs(d)}</i>`;
        const ZN = settled(L) ? (score(L.players) >= score(L.oppPlayers) ? "win" : "lose") : ZF(wk), PZ = ZF(po === null || po === undefined ? null : po * 100);
        const T = (sec, body) => `<div class="mx ms-${sec}${fl ? " flash" : ""}" style="--lc:${LCOL[k]}" data-jump="${SLUG[k]}" role="button" tabindex="0" aria-label="${esc(say)}">${body}</div>`;
        const tag = `<div class="mtag"><b>${DK[k]}</b><span>${esc(LGSHORT[k])}</span></div>`;
        return {k, a: T("a", `<div class="mxh wph"><div class="r1"><b>${DK[k]}</b>${BELL}</div><span class="nm" title="${esc(LGFULL[k])}">${esc(k === "MOST" ? "Most Important" : k === "HERS&HIS" ? "Hers and His" : LGFULL[k])}</span></div>
      ${winDial({k, X, OCK, y, xmid, dY, dR, ZF, wkArrow, off, F, imp, prev})}`),
          b: T("b", `<div class="sbh"><b>${DK[k]}</b><span class="nm" title="${esc(LGFULL[k])}">${esc(k === "MOST" ? "Most Important" : k === "HERS&HIS" ? "Hers and His" : LGFULL[k])}</span></div><div class="mxs sgw z-${ZN}${onField ? " on" : ""}" data-sheet="${SLUG[k]}" role="button" title="Tap for both lineups and the week's trend. ${goNow ? "Live points (Yahoo). Your fluid color = chance to win this week: green 55%+, amber 45-55%, red under 45%; his is always gray. Solid fluid = points scored; lighter shade above = rest of the projected final. Ring = every starter by position (yours left, his right); a pulsing segment = playing (green), problem (amber) or unknown (red)." : "Not started · projected " + f1(F.me) + " vs " + f1(F.op)}">
        ${scoreGlobe(L, k, {y: wk, meOn: L.players.some(p => isStarter(p) && isLive(p)), opOn: L.oppPlayers.some(p => isStarter(p) && isLive(p)), me: goNow ? me : 0, op: goNow ? op : 0, pMe: F.me, pOp: F.op, meL, opL, state: done ? "FINAL" : goNow ? (onField ? "LIVE" : "IN PROGRESS") : "NOT STARTED"})}</div>
        <div class="sgx z-${ZN}">${(() => { /* Nov 11 3:55 PM (Dom): the Scoreboard tells the score's story - MARGIN replaces WEEK (the chance to win lives only in
          Win Probability now). Before kickoff = Yahoo's projected margin; once games start = the live margin; final = the final margin */
          const mz = Math.abs(mg) < 3 ? "mid" : mg > 0 ? "win" : "lose", mt = Math.round(mg), lab2 = done ? "FINAL" : goNow ? "LIVE" : "PROJ";
          const tip = done ? `Final margin: ${f1(me)} to ${f1(op)}` : goNow ? `Live margin: ${f1(me)} to ${f1(op)} · you have ${meL} left to play, he has ${opL}` : `Projected margin (Best Experts + weather): ${f1(F.me)} to ${f1(F.op)}`;
          /* Dec 5 (Dom: "good idea"): once games start the big number is the SCORE SO FAR (it read as a projection - DK4 showed +6 while
             the projected edge was 11+), so it says SCORE NOW and the projected final edge (Best Experts + weather) sits right under it */
          const pg = Math.round(F.me - F.op), pz = Math.abs(pg) < 3 ? "mid" : pg > 0 ? "win" : "lose", sg = (v) => (v > 0 ? "+" : v < 0 ? "−" : "") + Math.abs(v);
          if (goNow && !done) return `<div title="${esc(tip + ` · projected final (Best Experts + weather): ${f1(F.me)} to ${f1(F.op)}`)}"><span>PROJ EDGE</span><b class="z-${pz}">${sg(pg)}</b></div>`;
          return `<div title="${esc(tip)}"><span>${done ? "FINAL" : "PROJ EDGE"}</span><b class="z-${mz}">${sg(mt)}</b></div>`; })()}
          ${S && +S.week >= 15 && BS && BS.title != null ? `<div title="${esc(`In the playoffs: chance to win the title - Best Experts simulator${BS.final != null ? ` · reach the final ${pcs(BS.final)}` : ""}`)}"><span>TITLE</span><b>${pcs(BS.title)}</b></div>` : `<div title="${BS ? `Playoff odds for the season - Best Experts simulator (top two graded experts by position, averaged)${BS.ratcliffe != null ? ` · Ratcliffe alone ${pcs(BS.ratcliffe)}` : ""}${BS.title != null ? ` · title ${pcs(BS.title)}` : ""}` : "Playoff odds for the season (championship simulator)"}"><span>PLAYOFFS</span><b class="z-${PZ}">${pcs(po)}</b></div>`}${(() => { /* Nov 25 (Dom: "move all three things in that one box"): FAAB/waiver is now the third cell. Nov 11 3 PM (Dom): FAAB left on the front page; DK IV has no FAAB - it runs on waiver order */
          const wb = m.wire; if (!wb) return ""; const at = wb.read ? " · Yahoo read " + esc(wb.read) : "";
          return wb.faab !== null && wb.faab !== undefined
            ? `<div class="sgfa" title="FAAB budget left${wb.wp ? " · waiver order #" + wb.wp + " of " + wb.n : ""}${at}"><span>FAAB</span><b>$${wb.faab}</b></div>`
            : wb.wp ? `<div class="sgfa" title="No FAAB in this league - it runs on waiver order: #${wb.wp} of ${wb.n}${at}"><span>DRAFT</span><b>#${wb.wp}</b></div>` : ""; /* Nov 25 5:05 PM (Dom): DK4 has no FAAB - its third cell reads "DRAFT SPOT" with his waiver order */ })()}</div>`),
          c: T("c", `<div class="mxh wph" data-accgo="1"><div class="r1"><b>${DK[k]}</b></div><span class="nm" title="${esc(LGFULL[k])}">${esc(k === "MOST" ? "Most Important" : k === "HERS&HIS" ? "Hers and His" : LGFULL[k])}</span></div><div class="mxe"><div class="xg">${ORBS.map(orb).join("")}</div></div>`)}; }).filter(Boolean);
  /* Nov 8 9:40 PM (Dom): expert order Ratcliffe (two stars, the one we check against), Koerner, Clay, Vegas; FantasyPros 2026 in-season accuracy rank beside each name */
  const SEC = (id, lab, sub, key) => `<section class="frame msec" id="${id}"><span class="lab">${lab}</span>${sub ? `<span class="lsub">${sub}</span>` : ""}<div class="mgrid g-${key}">${TILES.map(t => t[key]).join("")}</div></section>`;
  /* Nov 9 10:37 AM (Dom): every section label carries its time on the right, Diamonds style: "9:52 AM · Next 10:25" */
  const hm = (t) => String(t || "").replace(/:00 /, ":00 ");
  const TNOW = (stamp) => { const a = stamp ? esc(PT(stamp, {hour: "numeric", minute: "2-digit"})) : "–", n = nextUpdate(); return `${a}${n ? " · Next " + esc(n.replace(/ (AM|PM)$/, "")) : ""}`; };
  $("#meters").innerHTML = SEC("msScore", "Scoreboard", TNOW(S.stamp), "b") + SEC("msWin", "Win Probability", TNOW(S.stamp), "a");   /* Nov 9 11:00 AM (Dom): Scoreboard on top */
  fitNames();
  const ACCT = (() => { const g = ((M && M.acc) || {}).graded; const m = g && /(\d+:\d+ [AP]M)/.exec(g); const n = nextUpdate(); return (m ? m[1] : "–") + (n ? " · Next " + n.replace(/ (AM|PM)$/, "") : ""); })();
  $("#meters2").innerHTML = (() => { try { return battleChart(); } catch(e){ console.error("battleChart", e); return ""; } })() + (() => { try { return byeRaceCard(); } catch(e){ console.error("byeRaceCard", e); return ""; } })() + /* Nov 28 (Dom: "get rid of experts and sources, and just move the report card up ... it's kind of redundancy"): the per-league
       expert dials repeated the win-probability dials, so they're gone; the report card leads, then who decides and who checks */
    `<section class="frame msec" id="msExp"><span class="lab">Expert Report Card</span><span class="lsub">${esc(ACCT)}</span></section>`; { const xs = $("#msExp"); if (xs){ try { xs.insertAdjacentHTML("beforeend", gradeCard()); } catch(e){ console.error("gradeCard", e); } /* Dec 13 (Dom): calls report card removed - took too much space */  const NMX = {ratcliffe: "Ratcliffe", drroto: "Dr. Roto", draftsharks: "Draft Sharks", koerner: "Koerner", clay: "Clay", vegas: "Vegas", rotoballer: "RotoBaller", yahoo: "Yahoo", gotham: "Gotham"}, oc = ourCheck(), pc = ourCheckPO();
      /* Nov 12 4:10 PM (Dom: "put the check marks so I know which ones we're actually using"): the two lists, always in view */
      { const PG = (M && M.grades && M.grades.positions) || null;
        xs.insertAdjacentHTML("beforeend", `<div class="cklg">${PG ? `<p><i class="okb okn">&#10003;</i><b>Who decides what (Nov 28):</b> Lineups - Best Experts: the top two graded experts at each position, averaged: ${(() => { const B = bestPicks(); return ["QB", "RB", "WR", "TE"].filter(p => B[p]).map(p => `<b>${p}</b> ${B[p].join(" + ")}`).join(" · "); })()}; a 2+ point split between them on your player = flagged before kickoff. Pickups, drops and playoffs: Ratcliffe's rest of season decides (best on the rest-of-season test vs the facts: 3.97 missed a game, Clay 4.26), Clay checks${["QB", "RB", "WR", "TE"].some(p => PG[p] && PG[p].pickup_thin) ? " (thin where marked)" : ""}. Kickers and defenses: Ratcliffe for now - not graded yet, so nobody has shown they're better. The lists move by themselves as the grades update.</p>` : ""}${(() => { const x0 = Object.values(M && M.leagues || {}).map(l => l.xp || {}).find(x => x.ds_read || x.ranks_read) || {}; return `<p><i class="okb okp">+</i><b>Reads:</b> Orginski (FTN ranks, flag when off Ratcliffe by 4+ at QB/TE, 6+ RB, 8+ WR) read ${esc(x0.ranks_read || "not yet")} · Gimino (QB and kicker check) read ${esc((Object.values(M && M.leagues || {}).map(l => l.xp || {}).find(x => x.gm_read) || {}).gm_read || "not yet")}.</p>`; })()}</div>`); } }
    fitNames(); }   /* Nov 28: "How far off they were" (last week only) dropped - the report card covers it over five weeks */   /* Nov 8 (Dom): Win probability above Experts; section called just "Experts" */
  const kick = nextKick();
  $("#sch").innerHTML = KEYS.map(k => { const L = lgS(k); if (!L) return ""; const y = chance(L, "y"), pv = prev && prev.lg[k] ? prev.lg[k].y : null;
    const mv = pv === null || pv === undefined ? "" : y === pv ? "" : `<span class="${y > pv ? "up" : "dn"}">${y > pv ? "▲" : "▼"}${Math.abs(y - pv)}</span>`;
    return `<button type="button" class="sc" style="--lc:${LCOL[k]}" data-jump="${SLUG[k]}"><div class="t">${DK[k]}</div><div class="s ${scoreCls(L).split(" ")[0]}">${f1(score(L.players))}–${f1(score(L.oppPlayers))}</div>
      <div class="p"><b>${y}%</b> ${mv}</div><div class="p">${leftOf(L.players).length}/${leftOf(L.oppPlayers).length} left</div></button>`; }).join("");
  $("#sbar").innerHTML = `<span>Yahoo read ${esc(ago(S.stamp))}</span><span>${kick ? "Next kickoff " + esc(kick) : "No games left this week"}</span><button type="button" data-jump="top">Top</button>`;
}
/* Nov 9 (Dom): "Experts rank #, how far off pts or % from last week. Last time graded." Our own grade, in his leagues' scoring,
   each number frozen before kickoff: rank among the panel by last graded week, points missed per player and % off, change vs the week before. */
/* Nov 9 8:20 AM (Dom): "add our rank behind name" - our accuracy rank (same order as the How far off table) behind every source's name */
/* Nov 9 8:55 AM (Dom): one ranking everywhere - the pickup panel ranks all seven on the same players; its top three are the check */
const PNID = {Ratcliffe: "ratcliffe", "Dr. Roto": "drroto", "Draft Sharks": "draftsharks", Koerner: "koerner", Clay: "clay", Vegas: "vegas", RotoBaller: "rotoballer", Yahoo: "yahoo", Gotham: "gotham"};
function panelQ(){ const Q = ((PK || (M && M.pickups) || {}).panel) || null; return Q && Q.order && Q.miss && Object.keys(Q.miss).length ? Q : null; }
function ourRanks(){ const Q = panelQ();
  if (Q) return Object.fromEntries(Q.order.filter(n => Q.miss[n] !== undefined).map((n, i) => [PNID[n] || n.toLowerCase(), i + 1]));
  const src = ((M && M.acc) || {}).src || {}, last = (wk) => { const ws = Object.keys(wk || {}).map(Number).sort((a, b) => a - b); return ws.length ? wk[String(ws[ws.length - 1])][0] : null; };
  const ids = Object.keys(src).filter(id => last(src[id]) !== null).sort((a, b) => last(src[a]) - last(src[b])); return Object.fromEntries(ids.map((id, i) => [id, i + 1])); }
function ourMiss(){ const Q = panelQ(); if (Q) return Object.fromEntries(Object.entries(Q.miss).map(([n, v]) => [PNID[n] || n.toLowerCase(), v]));
  const src = ((M && M.acc) || {}).src || {}; return Object.fromEntries(Object.entries(src).map(([id, wk]) => { const ws = Object.keys(wk).map(Number).sort((a, b) => a - b); return [id, ws.length ? wk[String(ws[ws.length - 1])][0] : undefined]; }).filter(x => x[1] !== undefined)); }
/* Nov 9 9:10 AM (Dom): "instead of off, use a + or - in front" - + = that source usually projected high, - = low; the number is how far off */
function ourBias(){ const Q = panelQ(); return Q && Q.bias ? Object.fromEntries(Object.entries(Q.bias).map(([n, v]) => [PNID[n] || n.toLowerCase(), v])) : {}; }
const pmSign = (miss, bias) => miss.toFixed(2);   /* Nov 28 (Dom read -6.7 vs +6.8 as a 12-point swing): no signs - just points missed */
/* Nov 10 7:57 AM (Dom): the percent is gone - each expert shows points missed per player, + too high / - too low, on the name's line, names centered.
   Nov 10 (Dom, earlier): after each expert's name and check, how far off he was last graded week as a percent with its direction:
   ▲11% = projected players 11% too high, ▼5% = 5% too low (fair across the four leagues' scoring) */
function ourPct(){ const Q = panelQ(); return Q && Q.pct ? Object.fromEntries(Object.entries(Q.pct).filter(([, v]) => v !== null && v !== undefined).map(([n, v]) => [PNID[n] || n.toLowerCase(), v])) : {}; }
const pctTag = (v) => v === undefined || v === null ? "" : Math.round(v) === 0 ? "±0%" : (v > 0 ? "▲" : "▼") + Math.abs(Math.round(v)) + "%";
const pctWhy = (v) => v === undefined || v === null ? "" : Math.round(v) === 0 ? "right on, last graded week" : `projected players ${Math.abs(Math.round(v))}% too ${v > 0 ? "high" : "low"} last graded week`;
function ourCheck(){ const Q = panelQ(); return Q ? (Q.check || []).map(n => PNID[n] || n.toLowerCase()) : []; }
/* Nov 12 4:10 PM (Dom): the second list - pickups, drops and playoffs: P✓1 Ratcliffe's rest of season decides, P✓2 Clay's Weeks 15-17 checks */
function ourCheckPO(){ const Q = panelQ(); return Q ? (Q.check_po || []).map(n => PNID[n] || n.toLowerCase()) : []; }
const SRCID = {r: "ratcliffe", o: "drroto", k: "koerner", c: "clay", v: "vegas", b: "rotoballer", d: "draftsharks", y: "yahoo", g: "gotham"};
/* Nov 25 6:59 AM (Dom: "How about an expert chart at the top of experts and sources"): the expert scorecard - one row per source,
   best on top. Bar = points missed per player over the last four graded weeks, every source graded on the SAME players
   (shorter = closer); ▲ = usually projects too high, ▼ = too low; the little line = his miss week by week (lower = better);
   chips = his job (✓1 decides lineups, Pillar 2, ✓ lineup check, P✓ pickups/playoffs check); right = when we last read him.
   Ratcliffe in his needle blue, Dr. Roto in his needle white. Dr. Roto and Draft Sharks are not on the weekly grade yet. */
/* Nov 25 7:06 AM (Dom, voice: "a little mountain ... when I open up Dark Knight Live ... you'll see it rolling ... some meaningful
   thing in front of that long line of experts"): the EXPERT RIDGE. One mountain per league on a 0-100% "chance to win this week"
   line. Every expert adds a hill centered on his number; where the hills pile up tall, the experts agree - a tall narrow peak = they
   agree, a low wide ridge = they're split. Ratcliffe's own hill is outlined in his needle blue, Dr. Roto's in white, Yahoo is the
   gold diamond on the base line, and the gold peak line marks where most experts land (the top of the mountain, not an average).
   The ridges roll in left to right, DK1 first, and replay every 15 minutes with the needles. Tap a league's ridge for its card. */
/* Nov 25 7:43 AM (Dom: "This Dark Knight Live is really supposed to help me understand where my team's at ... some sort of contraption
   that looks like a chart ... high tech"): the BATTLE METER - one tug-of-war bar per league. Your projected final (Ratcliffe's numbers -
   he decides - plus points already scored) pushes from the left in the league color, his from the right in steel; they meet at the
   glowing seam, and the 50% line in the middle is a dead-even game. The bright inner strip = points already on the board. Under the
   bar: everyone still to play, yours on the left, his on the right, each with Ratcliffe's projection; the two men most likely to swing
   it (biggest projections left, either side) glow gold. Rebuilds with every sync; the bars sweep in on the page's motion tour and a
   slow light runs along each seam. Tap a league to open it. */
/* Nov 26 3:50 PM (Dom: "at the beginning of the animation ... some flickering dots before it goes ... just build each mountain across
   nice and slow ... redo that every five minutes or something ... or stagger them"): the mountains start hidden (no flash of the finished
   chart), then each league builds left to right over 4 s, one league after another (DK1, then DK2 ...), and the whole range rebuilds
   the same way every 5 minutes. Re-renders from data syncs no longer restart the animation, which is what made it flicker. */
window.bmPlay = function(){ if (document.documentElement.classList.contains("calm") || document.documentElement.classList.contains("settled")) { document.querySelectorAll(".bmall .pre").forEach(el => el.classList.remove("pre")); window.__bmPlayed = true; return; }
  const els = document.querySelectorAll(".bmall .bmg, .bmall .bmfin"); if (!els.length) return;
  els.forEach(el => { el.classList.remove("sw"); el.classList.remove("pre"); el.classList.add("pre"); }); void document.body.offsetWidth;
  els.forEach(el => { el.classList.remove("pre"); el.classList.add("sw"); }); window.__bmPlayed = true; };
/* Nov 26 6:52 PM (Dom: "too much animation ... keep the bubbles going ... refill the beakers every minute or so"): the beakers sit still
   (no rolling surface, no refill on every re-render); once a minute they drain and refill together, gently */
window.tbPlay = function(){ if (document.documentElement.classList.contains("calm") || document.documentElement.classList.contains("settled")) return; document.querySelectorAll("svg.tball").forEach(el => { el.classList.remove("fill"); void el.getBoundingClientRect(); el.classList.add("fill"); }); };
if (!window.__tbTimer){ window.__tbTimer = setInterval(() => { if (!document.hidden) window.tbPlay(); }, 60000); setTimeout(() => window.tbPlay(), 1500); }
if (!window.__bmTimer){ window.__bmTimer = setInterval(() => { if (!document.hidden) window.bmPlay(); }, 300000); setTimeout(() => window.bmPlay(), 1200); }
/* Dec 5 5:46 AM (Dom: "a bye-race panel ... why not? That's a good idea"): the DK4 BYE RACE. The top two seeds skip Week 15. Brad's
   Ballers hold one seat almost every time, so the race is Dom vs Dream Killers for the other. Shows his bye chance now, what it becomes
   if he wins both of his games, and each game he needs to go his way - who has to lose, how likely, and how much it moves his bye
   chance - with a live status (WIN / LOSS / PLAYING / NOT STARTED) when the doc carries one. Data: live/byerace, written by Claude's
   checks; the time stamp says how fresh it is. */
/* Dec 5 (Dom: "it's going to need to show me when it's been updated ... and the next update"): the bye-race updater runs hourly at
   :07 past, 11:07 AM-9:07 PM PT on Sun Dec 6 and Mon Dec 7 (Week 13 games) - this names the next run */
function brNext(){ const now = Date.now(), runs = [];
  for (const d of [6, 7]) for (let h = 11; h <= 21; h++) runs.push(Date.UTC(2026, 11, d, h + 8, 7));
  const n = runs.find(t => t > now); if (!n) return "after Week 14 is set";
  return new Date(n).toLocaleString("en-US", {weekday: "short", hour: "numeric", minute: "2-digit", timeZone: "America/Los_Angeles"}); }
function byeRaceCard(){
  const b = BR; if (!b || !b.rows || (S && +S.week >= 15)) return "";   /* Dec 16: the bye race ended with Week 14 - DK4 is in the playoffs, so the box is gone */
  const pc = (v) => v === null || v === undefined || isNaN(v) ? "-" : Math.round(+v * 100) + "%";
  const stc = {WIN: "#3DDC84", LOSS: "#FF4D57", PLAYING: "#F7B32B"};
  const rows = b.rows.map(r => { const st = (r.status || "NOT STARTED").toUpperCase(), good = r.good === undefined ? null : r.good;
    const col = good === true ? "#3DDC84" : good === false ? "#FF4D57" : stc[st] || "#8A93A6";
    return `<div style="display:grid;grid-template-columns:minmax(0,1fr) auto;gap:2px 10px;padding:7px 0;border-top:1px solid var(--hair)">
      <div style="min-width:0;font-size:13px;line-height:1.35;overflow-wrap:anywhere"><b style="color:#fff">${esc(r.need)}</b><br><span class="mute" style="font-size:11.5px">${esc(r.wk)} · ${esc(r.game)} · chance it happens ${pc(r.p)}</span></div>
      <div style="text-align:right;white-space:nowrap"><span class="chip" style="color:${col}">${esc(st)}</span><div style="font:600 11px/1.4 var(--f-num);color:var(--ink2);margin-top:3px">bye ${pc(r.if_yes)} if yes<br>${pc(r.if_no)} if no</div></div></div>`; }).join("");
  return `<section class="frame msec" id="msBye" style="--lc:var(--l4)"><span class="lab">DK4 Bye Race</span><span class="lsub">Updated ${esc(b.asof || "")} · Next ${esc(brNext())}</span>
    <div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;margin:2px 0 6px">
      <div style="text-align:center;background:rgba(255,255,255,.04);border-radius:6px;padding:6px 2px"><b style="display:block;font:400 26px/1 var(--f-disp);color:var(--l4)">${pc(b.bye_now)}</b><span style="font:700 9px/1.2 var(--f-body);letter-spacing:.06em;color:var(--mute)">BYE CHANCE NOW</span></div>
      <div style="text-align:center;background:rgba(255,255,255,.04);border-radius:6px;padding:6px 2px"><b style="display:block;font:400 26px/1 var(--f-disp);color:#3DDC84">${pc(b.bye_win_both)}</b><span style="font:700 9px/1.2 var(--f-body);letter-spacing:.06em;color:var(--mute)">IF YOU WIN BOTH</span></div>
      <div style="text-align:center;background:rgba(255,255,255,.04);border-radius:6px;padding:6px 2px"><b style="display:block;font:400 26px/1 var(--f-disp);color:#fff">${esc(b.gap || "")}</b><span style="font:700 9px/1.2 var(--f-body);letter-spacing:.06em;color:var(--mute)">${esc(b.gap_label || "")}</span></div></div>
    ${rows}<p class="note">${esc(b.note || "")}</p></section>`;
}
function battleChart(){
  /* Nov 26 1:14 PM (Dom: "take the battle meter and turn it into ... a mountain chart or something that's in 3D ... utilizes all the
     space ... make it look super cool and work"): BATTLE MOUNTAINS - one 3D ridge per league across the whole weekend. Left to right
     = every kickoff window of the week (Thu -> Mon night). Each mountain climbs as that side's starters play: height = points piled up
     by that window (Ratcliffe's projection - he decides - or the real score once a man has played). Yours rises in front in your league
     color; his rises behind in steel. Where your ridge is above his, you're ahead at that point of the weekend. The white NOW line
     shows where we are; to its left is real, to its right is still to come. Right edge = projected finals and the margin.
     Tap a league to open its card. Rebuilds with every sync. */
  const DOW = {Wed: 0, Thu: 1, Fri: 2, Sat: 3, Sun: 4, Mon: 5, Tue: 6};
  const koOf = (p) => { const t = teamKo(p.tm); if (t) return t;
    const m = /^(Wed|Thu|Fri|Sat|Sun|Mon|Tue)\w*\s+(\d+):(\d+)\s*(am|pm)/i.exec((p.when || "").trim()); if (!m) return null;
    const d = DOW[m[1].slice(0, 1).toUpperCase() + m[1].slice(1, 3).toLowerCase()]; let h = +m[2] % 12 + (/pm/i.test(m[4]) ? 12 : 0);
    return 1e12 + ((d * 24 + h) * 60 + +m[3]) * 6e4; };   /* relative key only - used for ordering when no kickoff is on file */
  /* Dec 5 5:40 AM (Dom: "if they are all incorrect, make them correct"): the battle chart ran on Ratcliffe alone with no weather (the
     pre-Nov 28 rule), so DK4 showed +6 when the real edge was about +22. Now every man's number is the same BEST EXPERTS number the
     win chances use (top two graded experts at his position, averaged - bestPm) scaled by this week's weather (wxMult, same formula as
     the simulator: gusts over 20 mph and rain cut passing, kickers 1.5x, runners a quarter, defenses gain a quarter). Played = real points. */
  const rows = KEYS.map(k => { const L = lgS(k); if (!L) return null; const pm = bestPm(L) || (M && M.pm ? M.pm[L.key] : null), src = bestPm(L) ? "x" : "r";
    const st = (list) => list.filter(isStarter).map(p => { let f = manFinal(p, src, pm) || 0; if (!isDone(p) && !isOut(p)){ const now = pts(p); f = now + Math.max(0, f - now) * wxMult(p.tm, posOf(L, p)); } return {p, ko: koOf(p), fin: f, now: pts(p)}; });
    return {k, me: st(sideList(L, "me")), op: st(sideList(L, "op")), live: L.players.filter(isStarter).some(isLive)}; }).filter(Boolean);
  if (!rows.length) return "";
  /* one shared timeline: every kickoff window of the week across all four leagues */
  const KOS = [...new Set(rows.flatMap(r => [...r.me, ...r.op].map(x => x.ko).filter(Boolean)))].sort((a, b) => a - b);
  if (!KOS.length) return "";
  const lab = (t) => { if (t > 1e12 + 1e9 && t < 2e12 && t < 1.5e12) {} const d = new Date(t);
    if (t >= 1e12 && t < 1.6e12) return ""; /* relative keys get no clock label */
    const wd = d.toLocaleDateString("en-US", {weekday: "short", timeZone: "America/Los_Angeles"}).toUpperCase();
    const hm = d.toLocaleTimeString("en-US", {hour: "numeric", minute: "2-digit", timeZone: "America/Los_Angeles"}).replace(":00", "").replace(" AM", "A").replace(" PM", "P");
    return wd + " " + hm; };
  const nowT = Date.now(), N = KOS.length, W = 600, H = 132, X0 = 8, X1 = 512, YB = 112, YT = 16, DX = 7, DY = -6;
  const X = (i) => X0 + (X1 - X0) * (N === 1 ? 1 : (i + 1) / N);
  const nowX = (() => { if (nowT < KOS[0]) return X0; let i = KOS.findIndex(t => t > nowT); if (i < 0) return X(N - 1) + 14;
    const a = i === 0 ? X0 : X(i - 1), b = X(i), ta = i === 0 ? KOS[0] - 36e5 : KOS[i - 1]; return a + (b - a) * Math.min(1, Math.max(0, (nowT - ta) / (KOS[i] - ta))); })();
  const series = (list) => { const out = [0]; for (const t of KOS) out.push(list.filter(x => x.ko && x.ko <= t).reduce((a, x) => a + x.fin, 0)); return out; };
  const smooth = (pts) => { /* monotone-ish curve through the window points: a soft ramp into each window */
    let d = `M${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
    for (let i = 1; i < pts.length; i++){ const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], mx = x0 + (x1 - x0) * .55;
      d += ` C${mx.toFixed(1)} ${y0.toFixed(1)} ${(x0 + (x1 - x0) * .7).toFixed(1)} ${y1.toFixed(1)} ${x1.toFixed(1)} ${y1.toFixed(1)}`; }
    return d; };
  const anim = !window.__btSwept; if (anim && !window.__btT) window.__btT = setTimeout(() => { window.__btSwept = true; window.__btT = 0; }, 6500);
  const LN = (n) => (n || "").replace(/\s+(Jr\.?|Sr\.?|II|III|IV|V)$/i, "").split(" ").slice(-1)[0];
  const zc = (v) => Math.abs(v) < 3 ? "#F7B32B" : v > 0 ? "#3DDC84" : "#FF4D57";
  /* Nov 26 1:17 PM (Dom: "combine the charts that I can get everything on one page. Make it look real good"): all four leagues in ONE
     3D mountain range - DK1 at the back, DK4 in front, each ridge rising out of its own band and overlapping the one behind it.
     One shared weekend timeline along the bottom, one NOW line through all four. Your ridge = solid league color; his = the thin grey
     ridge in the same band. Each band's right edge: your projected final, his, and the margin. Tap a band to open that league. */
  /* Nov 26 1:39 PM (Dom: "occupy all the space ... move it more to the right so there's centering"; "make those battle mountains really
     aggressive ... the $100 million winner ... utilize the 3D"): edge-to-edge range (league tags ride inside each band, finals on the
     right), a night sky with stars and a league-colored aurora, a perspective floor grid running to the horizon, every mountain
     extruded with a dark side face for depth, GREEN glow where your ridge stands over his and RED where his stands over yours,
     snow-capped ridges with a light that races along them, glowing summit beacons at the finals, and a light-beam NOW line. */
  const NB = rows.length, PL = 12, PR = 528, BH = 88, LIFT = 60, TOP = 30, W2 = 600, FLOOR = (i) => TOP + LIFT + i * BH, H2 = FLOOR(NB - 1) + 40;
  const X2 = (i) => PL + (PR - PL) * (N === 1 ? 1 : (i + 1) / N);
  const now2 = (() => { if (nowT < KOS[0]) return PL; let i = KOS.findIndex(t => t > nowT); if (i < 0) return PR + 10;
    const a = i === 0 ? PL : X2(i - 1), b = X2(i), ta = i === 0 ? KOS[0] - 36e5 : KOS[i - 1]; return a + (b - a) * Math.min(1, Math.max(0, (nowT - ta) / (KOS[i] - ta))); })();
  const TOPV = Math.max(1, ...rows.flatMap(r => [series(r.me).pop(), series(r.op).pop()]));
  const ED = 6, EU = -5;   /* extrusion: the side face of each mountain */
  /* Nov 26 2:54 PM (Dom: "I can't tell the difference between me and my competitor on the mountains"): MIRROR mountains - each league
     row has a center line; YOUR mountain rises UP from it in your league color, HIS hangs DOWN from it in grey. They can never overlap,
     so there's no mixing the two up. Bigger peak = more points by that point of the weekend. Right side: your final (top), his (bottom),
     margin between. */
  /* Nov 26 3:17 PM (Dom: the texture "looks like concrete. Not mountains. Get some mountains. And there's got to be some separation so I
     can tell what's what"): real mountain ridges - the ridge line is a chain of sharp peaks that follows the score curve, every peak
     has a lit left face and a shadowed right face, the tall peaks of YOUR range carry snow caps. HIS range stands behind yours as a dark
     slate silhouette with no color and no snow, so the two can't be mixed up. */
  const MT = (pp, base, TALL, seed, mine, c, g, flag) => {
    /* Nov 26 5:17 PM (Dom: "Make the mountains like the Alps. Not buildings."): alpine ridges - big peaks spaced unevenly along the
       score curve, each broken up by fractal detail (crags and notches), shaded as triangular rock faces running down from each summit
       (not vertical columns), and white snow on every crag tip that rises above the line, heavier on the high ground. */
    let sd2 = seed * 7919 % 233280 || 1; const rr = () => (sd2 = (sd2 * 9301 + 49297) % 233280) / 233280;
    const yAt = (x) => { for (let i = 1; i < pp.length; i++){ const [x0, y0] = pp[i - 1], [x1, y1] = pp[i]; if (x <= x1){ const t = Math.max(0, Math.min(1, (x - x0) / Math.max(1e-6, x1 - x0))); const e = t * t * (3 - 2 * t); return y0 + (y1 - y0) * e; } } return pp[pp.length - 1][1]; };
    const x0 = pp[0][0], x1 = pp[pp.length - 1][0], top = base - TALL - 10;
    const clampY = (y) => Math.max(top, Math.min(base, y));
    /* major summits and saddles */
    const maj = []; let x = x0, pk = rr() < .5;
    while (x < x1){ const y = yAt(x), h = (base - y) / TALL, A = (mine ? 26 : 22) * (.3 + .7 * Math.min(1, h + .1));   /* Nov 26 5:58 PM (Dom: "spiked mountain ranges 3d"): taller, sharper, closer-set spikes */
      maj.push([x, clampY(pk ? y - A * (.6 + rr() * .4) : y + A * (.35 + rr() * .3)), pk]); pk = !pk; x += 14 + rr() * 16; }
    maj.push([x1, clampY(yAt(x1)), false]);
    /* fractal crags between them */
    let pts = maj.map(p => [p[0], p[1]]);
    for (let lev = 0; lev < 2; lev++){ const nx = [pts[0]];
      for (let i = 1; i < pts.length; i++){ const [ax, ay] = pts[i - 1], [bx, by] = pts[i], len = Math.hypot(bx - ax, by - ay);
        nx.push([(ax + bx) / 2 + (rr() - .5) * len * .08, clampY((ay + by) / 2 + (rr() - .5) * len * (.32 / (lev + 1)))], [bx, by]); }
      pts = nx; }
    const ridge = "M" + pts.map(p => p[0].toFixed(1) + " " + p[1].toFixed(1)).join(" L");
    const body = ridge + ` L${x1} ${base} L${x0} ${base} Z`;
    /* rock faces: from each summit, the shadow side runs down to the next saddle and fans to the foot of the mountain */
    let faces = "";
    for (let i = 0; i < maj.length - 1; i++){ if (!maj[i][2]) continue; const [px, py] = maj[i], [qx, qy] = maj[i + 1];
      const fx = px + (qx - px) * (.35 + rr() * .2), fy = Math.min(base, qy + (base - qy) * .9); faces += `M${px.toFixed(1)} ${py.toFixed(1)} L${qx.toFixed(1)} ${qy.toFixed(1)} L${fx.toFixed(1)} ${fy.toFixed(1)} Z`; }
    /* snow: everything of the ridge that pokes above a line a little under the curve, more on high ground */
    const sl = (xx) => { const y = yAt(xx), h = (base - y) / TALL; return y + (mine ? 1 : -2) - (h > .45 ? -4 * (h - .45) * 2 : 3); };
    let snowLine = "", xs = x0; const sp = []; while (xs <= x1){ sp.push([xs, Math.min(base, sl(xs) + (rr() - .5) * 2.5)]); xs += 4; } sp.push([x1, sl(x1)]);
    snowLine = "M" + sp.map(p => p[0].toFixed(1) + " " + p[1].toFixed(1)).join(" L") + ` L${x1} ${top - 20} L${x0} ${top - 20} Z`;
    const cid = (g || "bmo" + seed) + "sn" + seed;
    /* Nov 26 4:45 PM (Dom: "Dress up the mountains", from another chat, kept): whoever is projected to win plants a summit flag on his highest peak (gold = you, grey = him) */
    let top2 = null; for (const p of pts) if (!top2 || p[1] < top2[1]) top2 = p;
    const fl = flag && top2 ? `<g class="bmflag"><line x1="${top2[0].toFixed(1)}" y1="${top2[1].toFixed(1)}" x2="${top2[0].toFixed(1)}" y2="${(top2[1] - 10).toFixed(1)}" stroke="#E8ECF4" stroke-width=".9"/><path class="bmpen" d="M${top2[0].toFixed(1)} ${(top2[1] - 10).toFixed(1)} l8 2.6 l-8 2.6 Z" fill="${flag}"/></g>` : "";
    return mine
      ? `<defs><clipPath id="${cid}"><path d="${snowLine}"/></clipPath><clipPath id="${cid}b"><path d="${body}"/></clipPath></defs><path d="${body}" fill="url(#${g}m)"/><g clip-path="url(#${cid}b)"><path d="${faces}" fill="url(#bmface)" opacity=".62"/><path d="${body}" fill="url(#bmsnow2)" clip-path="url(#${cid})"/></g><path d="${ridge}" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width=".9" stroke-linejoin="round"/>${fl}`
      : `<defs><clipPath id="${cid}b"><path d="${body}"/></clipPath></defs><path d="${body}" fill="#2A303D"/><g clip-path="url(#${cid}b)"><path d="${faces}" fill="url(#bmface)" opacity=".55"/></g><path d="${ridge}" fill="none" stroke="#8C94A5" stroke-width="1" stroke-linejoin="round" opacity=".85"/>${fl}`;
  };
  const pines = (base, seed, pp) => { let s = seed * 4271 % 233280 || 1; const r = () => (s = (s * 9301 + 49297) % 233280) / 233280; let d = "", x = PL - 10;
    const hAt = (x) => { for (let i = 1; i < pp.length; i++) if (x <= pp[i][0]){ const t = (x - pp[i - 1][0]) / Math.max(1e-6, pp[i][0] - pp[i - 1][0]); return base - (pp[i - 1][1] + (pp[i][1] - pp[i - 1][1]) * t); } return 0; };
    while (x < PR + 4){ if (r() > .3 && hAt(x) > 22){ const h = 3.5 + r() * 4.5, w = h * .34;   /* trees only at the foot of real mountain, never on the flat valley line */
        d += `M${x.toFixed(1)} ${(base - h).toFixed(1)} L${(x + w).toFixed(1)} ${(base - h * .5).toFixed(1)} L${(x + w * .5).toFixed(1)} ${(base - h * .5).toFixed(1)} L${(x + w * 1.3).toFixed(1)} ${base} L${(x - w * 1.3).toFixed(1)} ${base} L${(x - w * .5).toFixed(1)} ${(base - h * .5).toFixed(1)} L${(x - w).toFixed(1)} ${(base - h * .5).toFixed(1)} Z`; }
      x += 3.5 + r() * 6; }
    return `<path d="${d}" fill="#03060D" opacity=".92"/>`; };
  const band = (r, ri) => { const c = HEX[r.k], g = "bm" + SLUG[r.k], fl = FLOOR(ri), mid = fl - BH / 2 + 6, HALF = BH / 2 - 9;
    const base = mid + HALF, TALL = HALF * 2;   /* Nov 26 2:59 PM (Dom: "they should be on a baseline rather than go on its own line"): both mountains stand on one baseline */
    const sm = series(r.me), so = series(r.op), xs = (sr) => sr.map((v, i) => i === 0 ? PL - 12 : X2(i - 1)).concat([PR + 6]);
    const P = (sr) => { const xx = xs(sr), vv = sr.concat([sr[sr.length - 1]]); return vv.map((v, i) => [xx[i], base - TALL * v / TOPV]); };
    const pm = P(sm), po = P(so), fm = sm[sm.length - 1], fo = so[so.length - 1], mg = fm - fo;
    const area = (pp) => smooth(pp) + ` L${PR + 6} ${base} L${PL - 12} ${base} Z`;
    const nm = r.me.reduce((a, x) => a + x.now, 0), no = r.op.reduce((a, x) => a + x.now, 0), started = nm + no > 0;
    const tip = `${DK[r.k]}: projected final (Best Experts + weather) ${f1(fm)} to ${f1(fo)} (${mg >= 0 ? "ahead by " : "behind by "}${f1(Math.abs(mg))})${started ? ` · real score so far ${f1(nm)} to ${f1(no)}` : ""} · tap for the league`;
    const sw = window.__bmPlayed ? " bmg" : " bmg pre";   /* Nov 26 3:50 PM (Dom): no class-driven restart on every re-render - bmPlay() runs the build */   /* Nov 26 3:05 PM (Dom: "build the mountains ... in animation going from the left to the right"): each league's mountains draw in left to right, DK1 first; replays on the motion tour */
    return `<g class="bmb${r.live ? " live" : ""}" data-jump="${SLUG[r.k]}" role="button" tabindex="0" style="--lc:${c};--d:${(ri * 4)}s"><title>${esc(tip)}</title>
      <defs><linearGradient id="${g}m" x1="0" y1="${(base - TALL).toFixed(0)}" x2="0" y2="${base}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="${c}" stop-opacity="1"/><stop offset=".55" stop-color="color-mix(in srgb, ${c} 70%, #0A0F1C)"/><stop offset="1" stop-color="color-mix(in srgb, ${c} 35%, #070B16)"/></linearGradient>
        <linearGradient id="${g}o" x1="0" y1="${mid}" x2="0" y2="${(mid + HALF).toFixed(0)}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#5E6575" stop-opacity=".25"/><stop offset="1" stop-color="#8A90A0" stop-opacity=".55"/></linearGradient>
        <radialGradient id="${g}gl" cx="${((PL + PR) / 2).toFixed(0)}" cy="${base}" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(${((PL + PR) / 2).toFixed(0)} ${base}) scale(${((PR - PL) * .62).toFixed(0)} ${(TALL * 1.05).toFixed(0)}) translate(-${((PL + PR) / 2).toFixed(0)} -${base})"><stop offset="0" stop-color="${c}" stop-opacity=".32"/><stop offset=".6" stop-color="${c}" stop-opacity=".1"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient></defs>
      <rect x="0" y="${mid - HALF - 8}" width="${W2}" height="${HALF * 2 + 16}" fill="transparent"/>
      <g class="${sw.trim()}">
        <rect x="${PL - 12}" y="${(base - TALL - 8).toFixed(1)}" width="${PR - PL + 18}" height="${(TALL + 8).toFixed(1)}" fill="url(#${g}gl)"/>
        <g class="bmback" transform="translate(12 -13)">${MT(po, base, TALL, 3 + ri * 7, false, c, null, mg < 0 ? "#AEB4C0" : null)}</g>
        <g class="bmx" transform="translate(6 -5)">${MT(pm, base, TALL, 11 + ri * 13, true, c, g + "x")}</g>
        ${MT(pm, base, TALL, 11 + ri * 13, true, c, g, mg > 0 ? "#EFD23E" : null)}
        <rect x="${PL - 12}" y="${base - 15}" width="${PR - PL + 18}" height="15" fill="url(#bmmist)"/>
        ${/* Nov 26 5:42 PM (Dom: "Get rid of the people") - the pine tree line read as little people; removed */ ""}
      </g>
      <line x1="${PL - 12}" y1="${base}" x2="${PR + 6}" y2="${base}" class="bmmid"/>
      <text x="${PL + 2}" y="${(mid - HALF + 12).toFixed(1)}" class="bmdk" style="fill:${c}">${DK[r.k]}</text>
      ${started ? `<text x="${PL + 2}" y="${(mid - HALF + 28).toFixed(1)}" class="bmyh">NOW <tspan style="fill:${c}">${f1(nm)}</tspan><tspan class="bmyv">–</tspan>${f1(no)}</text>` : ""}
      <g class="bmfin${window.__bmPlayed ? "" : " pre"}"><text x="${PR + 15}" y="${(base - 38).toFixed(1)}" class="bmf2" style="fill:${c}">${f1(fm)}</text>
      <text x="${PR + 15}" y="${(base - 21).toFixed(1)}" class="bmf2 op">${f1(fo)}</text>
      <text x="${PR + 15}" y="${(base - 3).toFixed(1)}" class="bmm" style="fill:${zc(mg)}">${mg >= 0 ? "▲" : "▼"}${f1(Math.abs(mg))}</text></g></g>`; };
  /* perspective floor: lines run from the bottom edge to a vanishing point above the range */
  const VPX = (PL + PR) / 2, VPY = TOP - 60, FB = FLOOR(NB - 1) + 22;
  const floor = Array.from({length: 17}, (_, i) => { const x = PL - 40 + (PR - PL + 80) * i / 16; return `<line x1="${x.toFixed(1)}" y1="${FB}" x2="${(VPX + (x - VPX) * .18).toFixed(1)}" y2="${VPY}" class="bmfl"/>`; }).join("")
    + [0, .22, .42, .6, .76, .9].map(t => { const y = FB - (FB - TOP + 10) * t * t; return `<line x1="0" y1="${y.toFixed(1)}" x2="${W2}" y2="${y.toFixed(1)}" class="bmfl h" style="opacity:${(.55 - t * .5).toFixed(2)}"/>`; }).join("");
  let sd = 7; const rnd = () => (sd = (sd * 9301 + 49297) % 233280) / 233280;
  const stars = Array.from({length: 46}, () => `<circle cx="${(rnd() * W2).toFixed(1)}" cy="${(rnd() * (TOP + 40)).toFixed(1)}" r="${(rnd() * .9 + .3).toFixed(2)}" class="bmst" style="animation-delay:${(rnd() * 4).toFixed(2)}s"/>`).join("");
  const aur = rows.map((r, i) => `<ellipse cx="${(PL + (PR - PL) * (i + .5) / NB).toFixed(0)}" cy="${TOP + 6}" rx="${(PR - PL) / NB * .9}" ry="26" fill="${HEX[r.k]}" opacity=".10" filter="url(#bmblur)"/>`).join("");
  const ticks = KOS.map((t, i) => `<line x1="${X2(i).toFixed(1)}" y1="${TOP - 2}" x2="${X2(i).toFixed(1)}" y2="${FLOOR(NB - 1)}" class="bmgl"/><text x="${X2(i).toFixed(1)}" y="${H2 - 8}" class="bmtl">${lab(t)}</text>`).join("");
  const nowLine = now2 > PL && now2 < PR + 6 ? `<rect x="${(now2 - 5).toFixed(1)}" y="${TOP - 10}" width="10" height="${FLOOR(NB - 1) - TOP + 12}" fill="url(#bmbeam)" class="bmbeam"/><line x1="${now2.toFixed(1)}" y1="${TOP - 10}" x2="${now2.toFixed(1)}" y2="${FLOOR(NB - 1) + 2}" class="bmnow"/><text x="${now2.toFixed(1)}" y="${TOP - 14}" class="bmnt">NOW</text>` : "";
  const svg = `<svg class="bmall" viewBox="0 0 ${W2} ${H2}" aria-hidden="false" role="img" aria-label="Battle Mountains - all four leagues"><defs>
      <linearGradient id="bmsky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0A1330"/><stop offset=".55" stop-color="#070C1C"/><stop offset="1" stop-color="#03050B"/></linearGradient>
      <linearGradient id="bmbeam" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".22"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
      <filter id="bmblur" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="12"/></filter>
      <pattern id="bmtex" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(35)"><rect width="6" height="6" fill="none"/><line x1="0" y1="0" x2="0" y2="6" stroke="#fff" stroke-opacity=".10" stroke-width="1.2"/></pattern>
      <filter id="bmrock" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency=".055 .11" numOctaves="4" seed="11" result="n"/>
        <feDiffuseLighting in="n" surfaceScale="2.6" lighting-color="#fff" result="l"><feDistantLight azimuth="235" elevation="38"/></feDiffuseLighting>
        <feComponentTransfer in="l" result="lc"><feFuncA type="table" tableValues="0 .9"/><feFuncR type="linear" slope="1.1"/><feFuncG type="linear" slope="1.1"/><feFuncB type="linear" slope="1.15"/></feComponentTransfer>
        <feComposite in="lc" in2="SourceGraphic" operator="in" result="t"/><feBlend in="t" in2="SourceGraphic" mode="multiply"/></filter>
      <linearGradient id="bmsnow" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".9"/><stop offset=".12" stop-color="#fff" stop-opacity=".25"/><stop offset=".25" stop-color="#fff" stop-opacity="0"/></linearGradient>
      <linearGradient id="bmsnow2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFFFFF"/><stop offset="1" stop-color="#DCE6F5"/></linearGradient>
      <linearGradient id="bmlit" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFF4DC" stop-opacity=".2"/><stop offset=".6" stop-color="#FFF4DC" stop-opacity=".05"/><stop offset="1" stop-color="#FFF4DC" stop-opacity="0"/></linearGradient>
      <linearGradient id="bmmist" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#A9B8D6" stop-opacity="0"/><stop offset="1" stop-color="#A9B8D6" stop-opacity=".16"/></linearGradient>
      <linearGradient id="bmface" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#02040A" stop-opacity=".85"/><stop offset="1" stop-color="#02040A" stop-opacity=".15"/></linearGradient>
      <pattern id="bmtex2" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(-35)"><line x1="0" y1="0" x2="0" y2="5" stroke="#AEB4C0" stroke-opacity=".28" stroke-width="1"/><line x1="0" y1="2.5" x2="5" y2="2.5" stroke="#AEB4C0" stroke-opacity=".14" stroke-width=".8"/></pattern>
      <linearGradient id="bmshim" x1="0" y1="0" x2="1" y2="0" gradientUnits="objectBoundingBox"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".45" stop-color="#FFF6D8" stop-opacity="0"/><stop offset=".5" stop-color="#FFF6D8" stop-opacity=".32"/><stop offset=".55" stop-color="#FFF6D8" stop-opacity="0"/><stop offset="1" stop-color="#fff" stop-opacity="0"/>
        <animate attributeName="x1" values="-1;1" dur="14s" repeatCount="indefinite"/><animate attributeName="x2" values="0;2" dur="14s" repeatCount="indefinite"/></linearGradient></defs>
    <rect x="0" y="0" width="${W2}" height="${H2}" fill="url(#bmsky)"/>${ticks}${rows.map(band).join("")}${nowLine}
    <text x="${PR + 15}" y="${TOP - 14}" class="bmhd">YOU / HIM</text></svg>`;
  const big = (list) => list.filter(x => !isDone(x.p) && !isOut(x.p)).sort((a, b) => (b.fin - b.now) - (a.fin - a.now))[0];
  /* Nov 27 7:45 AM (Dom: "the breakers ... make them better"): GAME BREAKERS - each side's two biggest starters still to play, with
     the points they're projected to add (Ratcliffe) and when they kick off */
  const top2 = (list) => list.filter(x => !isDone(x.p) && !isOut(x.p)).sort((a, b) => (b.fin - b.now) - (a.fin - a.now)).slice(0, 2);
  const gbn = (x) => `${esc(LN(x.p.name))} <em>${Math.round(x.fin - x.now)}</em>`;
  /* Nov 27 8:25 AM (Dom: "clean up ... everything looks to be a mess"): one TEAM line and one OPPONENT line per league, no kickoff times */
  const swing = `<span class="gbh">GAME BREAKERS · biggest still to play (projected points)</span>` + rows.map(r => { const bm = top2(r.me), bo = top2(r.op); return `<span><b style="color:${HEX[r.k]}">${DK[r.k]}</b><small>TEAM</small> ${bm.length ? bm.map(gbn).join(" · ") : "done"}<br><small>OPP</small> ${bo.length ? bo.map(gbn).join(" · ") : "done"}</span>`; }).join("");
  const stamp = S && S.stamp ? PT(S.stamp, {hour: "numeric", minute: "2-digit"}) : "–", nx = (() => { try { return nextUpdate(); } catch(_){ return ""; } })();
  const sub = esc(stamp) + (nx ? " · Next " + esc(nx.replace(/ (AM|PM)$/, "")) : "");
  const how = `<div class="bthow">Colored range with snow = you · dark grey range behind = him · right = your final, his final, margin.</div>`; /* Nov 26 1:20 PM (Dom: "reduce all the writing") */
  /* Nov 26 5:54 PM (Dom: "I need something to complement that [page] ... a chart that works. That looks super advanced ... maybe it's made
     out of glass windows or something unique ... super cool, but yet serves a full purpose"): WEEKEND WINDOWS. The rest of the page
     already shows totals and chances; this shows WHERE the points come from. A wall of glass panes - one row per league, one pane per
     kickoff window of the week (Thu 10 AM ... Mon night). Inside each pane two columns of light rise: yours in your league color (left),
     his in grey (right), as tall as the points each side gets in that window (Ratcliffe's projection, or the real score once played).
     A pane you win has a green frame, one he wins a dim red frame; finished windows are solid, windows still to come are frosted glass,
     the window being played now glows gold. Far right: the total margin. The panes fill in one league at a time, slowly. */
  const WN = KOS.length, WL = 50, WR = 538, WGAP = 4, PW = (WR - WL - WGAP * (WN - 1)) / WN, RH = 70, RTOP = 24, WH2 = RTOP + NB * RH + 20;
  const winPts = (list, t) => list.filter(x => x.ko === t).reduce((a, x) => a + (isDone(x.p) || isLive(x.p) ? x.now : x.fin), 0);
  const CELLS = rows.map(r => KOS.map(t => ({t, me: winPts(r.me, t), op: winPts(r.op, t)})));
  const WMAX = Math.max(1, ...CELLS.flat().flatMap(x => [x.me, x.op]));
  const liveT = KOS.filter(t => t <= nowT && nowT < t + 3.6 * 36e5).pop();
  const pane = (x, ri, i, c) => { const px = WL + i * (PW + WGAP), py = RTOP + ri * RH + 4, ph = RH - 10, inner = ph - 18, bw = (PW - 10) / 2;
    const done = x.t + 3.6 * 36e5 < nowT, now = x.t === liveT, hm = inner * x.me / WMAX, ho = inner * x.op / WMAX, empty = x.me + x.op < .05;
    const st = empty ? "e" : x.me > x.op + .05 ? "w" : x.op > x.me + .05 ? "l" : "t";
    return `<g class="wwp ${st}${done ? " done" : ""}${now ? " now" : ""}" style="--i:${ri}">
      <rect x="${px.toFixed(1)}" y="${py}" width="${PW.toFixed(1)}" height="${ph}" rx="5" class="wwg"/>
      ${empty ? "" : `<rect x="${(px + 4).toFixed(1)}" y="${(py + 4 + inner - hm).toFixed(1)}" width="${bw.toFixed(1)}" height="${Math.max(.6, hm).toFixed(1)}" rx="2" fill="${c}" class="wwm"/>
      <rect x="${(px + 6 + bw).toFixed(1)}" y="${(py + 4 + inner - ho).toFixed(1)}" width="${bw.toFixed(1)}" height="${Math.max(.6, ho).toFixed(1)}" rx="2" class="wwo"/>`}
      <path d="M${(px + PW * .18).toFixed(1)} ${py + 1.5} l${(PW * .16).toFixed(1)} 0 l${(-PW * .3).toFixed(1)} ${(ph * .38).toFixed(1)} l${(-PW * .0).toFixed(1)} ${(-ph * .12).toFixed(1)} Z" class="wwsh"/><line x1="${(px + 3).toFixed(1)}" y1="${py + 1.2}" x2="${(px + PW - 3).toFixed(1)}" y2="${py + 1.2}" class="wwtop"/>
      <rect x="${px.toFixed(1)}" y="${py}" width="${PW.toFixed(1)}" height="${ph}" rx="5" class="wwf"/>
      ${empty ? `<text x="${(px + PW / 2).toFixed(1)}" y="${(py + ph / 2 + 3).toFixed(1)}" class="wwz">–</text>` : `<text x="${(px + PW / 2).toFixed(1)}" y="${(py + ph - 4).toFixed(1)}" class="wwn"><tspan style="fill:${c}">${Math.round(x.me)}</tspan><tspan class="wwd">·</tspan><tspan class="wwnh">${Math.round(x.op)}</tspan></text>`}</g>`; };
  const wrows = rows.map((r, ri) => { const c = HEX[r.k], cl = CELLS[ri], fm = series(r.me).pop(), fo = series(r.op).pop(), mg = fm - fo, y = RTOP + ri * RH + RH / 2;
    return `<g class="wwr" data-jump="${SLUG[r.k]}" role="button" tabindex="0"><title>${esc(`${DK[r.k]}: points by kickoff window - you ${f1(fm)} vs him ${f1(fo)} projected · tap for the league`)}</title>
      <text x="6" y="${(y + 2).toFixed(1)}" class="wwk" style="fill:${c}">${DK[r.k]}</text>
      ${cl.map((x, i) => pane(x, ri, i, c)).join("")}
      <text x="597" y="${(y - 6).toFixed(1)}" class="wwt" style="fill:${zc(mg)}">${mg >= 0 ? "▲" : "▼"}${f1(Math.abs(mg))}</text>
      <text x="597" y="${(y + 10).toFixed(1)}" class="wwts">${f1(fm)}–${f1(fo)}</text></g>`; }).join("");
  const heads = KOS.map((t, i) => { const px = WL + i * (PW + WGAP) + PW / 2; return `<text x="${px.toFixed(1)}" y="15" class="wwh${t === liveT ? " now" : ""}">${lab(t)}</text>`; }).join("");
  const wsvg = `<svg class="wwall" viewBox="0 0 600 ${WH2}" role="img" aria-label="Weekend Windows - points by kickoff window, all four leagues"><defs>
      <linearGradient id="wwglass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9FB6E8" stop-opacity=".16"/><stop offset="1" stop-color="#9FB6E8" stop-opacity=".04"/></linearGradient>
      <linearGradient id="wwsheen" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".28"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>
    <rect width="600" height="${WH2}" fill="#05080F"/>${heads}${wrows}<text x="597" y="15" class="wwh" style="text-anchor:end">MARGIN</text></svg>`;
  const whow = `<div class="bthow">Each glass pane = one kickoff window · left light = you, right grey = him · green frame = you win that window · gold = being played now · frosted = still to come.</div>`;
  /* Nov 26 6:07 PM (Dom: "Try glass tubes."): BATTLE TUBES. Each league is a pair of glass tubes: yours on top filled with your league
     color, his underneath filled with grey. The liquid fills left to right up to that side's projected final (Ratcliffe; real score once
     a man has played) on one shared scale, so the longer liquid is winning. The bright, solid liquid is points already scored; the
     lighter liquid ahead of it is what's still to come. Right side: the finals and the margin. The tubes fill slowly, one league at a
     time. The spiked mountains, windows and rings stay in the code, switched off. */
  /* Nov 26 8:55 PM (Dom: "DK2 ... the numbers aren't right ... Yahoo's completely different"): the finals were the last point of the
     kickoff timeline, which skipped every starter with no kickoff on file - Thursday's finished games among them, so his 136 real
     points went missing. The finals now add up every starter: real points once played, Ratcliffe's projection for the rest. */
  const TB = rows.map(r => { const tot = (l) => l.reduce((a, x) => a + (isDone(x.p) ? x.now : Math.max(x.fin, x.now)), 0); return {r, c: HEX[r.k], fm: tot(r.me), fo: tot(r.op),
    nm: r.me.reduce((a, x) => a + x.now, 0), no: r.op.reduce((a, x) => a + x.now, 0)}; });
  /* Nov 26 6:14 PM (Dom: "Tubes vertical vs horizontal"): the tubes stand up - each league gets its own column with two upright glass
     tubes side by side, yours (league color) on the left and his (grey) on the right, the liquid rising from the bottom. Finals sit
     on top of each tube, the DK tag and the margin underneath. */
  const TMAX = Math.max(1, ...TB.flatMap(x => [x.fm, x.fo])) * 1.04, VW = 600, VH = 326, TY0 = 50, TY1 = 238, THT = TY1 - TY0, TWD = 54, TGP = 10;   /* Nov 26 6:37 PM (Dom: "make them ... wider or occupy the space a little better"): 54 wide (was 30) */
  /* Nov 27 8:25 AM (Dom: "everything on mine should be me, everything on him should be him ... I need the final on my side and he
     should have the final on his side" / "is that where the liquid is? Where it is right now?"): the liquid is ONLY the points scored so
     far (it rises as players score); each beaker's own gold dashed line marks that side's projected final, and the number on top is that
     final. No cross lines, no second shade. */
  const vtube = (cx, frac, nfrac, fill, id, me) => { const x = cx - TWD / 2, N = Math.max(0, THT * Math.min(1, nfrac)), H = Math.max(N > 0 ? 6 : 0, N);
    /* Nov 26 6:41 PM (Dom: "Make them beakers"): lab beakers - straight glass sides, flat rounded bottom, a flared lip with a pouring
       spout on top, and white measuring marks up the side */
    const inner = `M${x} ${TY0 + 6} V${TY1 - 7} Q${x} ${TY1} ${x + 7} ${TY1} H${x + TWD - 7} Q${x + TWD} ${TY1} ${x + TWD} ${TY1 - 7} V${TY0 + 6} Z`;
    const outline = `M${x - 4} ${TY0 - 2} Q${x} ${TY0 - 1} ${x} ${TY0 + 6} V${TY1 - 7} Q${x} ${TY1} ${x + 7} ${TY1} H${x + TWD - 7} Q${x + TWD} ${TY1} ${x + TWD} ${TY1 - 7} V${TY0 + 6} Q${x + TWD} ${TY0 - 1} ${x + TWD + 7} ${TY0 - 5}`;
    const marks = [.2, .4, .6, .8].map(f => { const yy = TY1 - THT * f; return `<line x1="${x + TWD - 12}" y1="${yy.toFixed(1)}" x2="${x + TWD - 3}" y2="${yy.toFixed(1)}" class="bkmk"/><line x1="${x + TWD - 8}" y1="${(yy + THT * .1).toFixed(1)}" x2="${x + TWD - 3}" y2="${(yy + THT * .1).toFixed(1)}" class="bkmk s"/>`; }).join("");
    return `<g class="tbt${me ? " me" : ""}"><path d="${inner}" class="tbglass"/>
      <defs><clipPath id="${id}c"><path d="${inner}"/></clipPath></defs>
      <g clip-path="url(#${id}c)"><g class="tbliq v">${H > 0 ? `<rect x="${x}" y="${(TY1 - H).toFixed(1)}" width="${TWD}" height="${H.toFixed(1)}" fill="${fill}" class="tbnow"/>` : ""}
      ${(() => { /* Nov 26 6:37 PM (Dom: "a fluid in there that moves around"): a rolling wave on the liquid's surface and bubbles rising through it */
        const ty = TY1 - H, wl = TWD, d = Array.from({length: 4}, (_, k) => `q${wl / 4} ${-4} ${wl / 2} 0 t${wl / 2} 0`).join(" ");
        const bub = Array.from({length: 4}, (_, k) => { const bx = x + 8 + ((k * 37 + (me ? 11 : 23)) % (TWD - 16)), r = 1.4 + (k % 3) * .9;
          return `<circle cx="${bx}" cy="${TY1 - 4}" r="${r}" class="tbbub" style="--h:${Math.max(0, H - 10).toFixed(0)}px;--bd:${(3.6 + k * 1.3).toFixed(1)}s;--bl:${(k * 1.1 + (me ? 0 : .6)).toFixed(1)}s"/>`; }).join("");
        return `<path d="M${x - wl} ${ty.toFixed(1)} ${d} V${(ty + 8).toFixed(1)} H${x - wl} Z" fill="${fill}" class="tbwave"/><path d="M${x - wl} ${(ty + .8).toFixed(1)} ${d}" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="1.2" class="tbwave"/>${bub}`; })()}</g></g>
      <rect x="${x + 4}" y="${TY0 + 10}" width="${TWD * .16}" height="${THT - 22}" rx="${TWD * .08}" class="tbhi"/>${marks}
      <path d="${outline}" class="tbrim bkrim"/></g>`; };
  const tsvg = `<svg class="tball" viewBox="0 0 ${VW} ${VH}" role="img" aria-label="Battle Tubes - all four leagues"><rect width="${VW}" height="${VH}" fill="#05080F"/>
    ${TB.map((x, i) => { const cx = VW / TB.length * (i + .5), mg = x.fm - x.fo, id = "tb" + SLUG[x.r.k], a = cx - (TWD + TGP) / 2, b = cx + (TWD + TGP) / 2;
      return `<g class="tbr" data-jump="${SLUG[x.r.k]}" role="button" tabindex="0" style="--lc:${x.c};--i:${i}"><title>${esc(`${DK[x.r.k]}: you ${f1(x.fm)} vs your opponent ${f1(x.fo)} projected (Best Experts + weather) · real so far ${f1(x.nm)} to ${f1(x.no)} · tap for the league`)}</title>
        <text x="${a}" y="${TY0 - 10}" class="tbv" text-anchor="middle" style="fill:${x.c}">${f1(x.fm)}</text><text x="${b}" y="${TY0 - 10}" class="tbv op" text-anchor="middle">${f1(x.fo)}</text>
        ${vtube(a, x.fm / TMAX, x.nm / TMAX, x.c, id + "m", true)}${vtube(b, x.fo / TMAX, x.no / TMAX, "#9AA1AE", id + "o", false)}
        ${(() => { /* Nov 26 6:50 PM (Dom: "1, 2"): (1) the chance to win this week etched on your beaker - Ratcliffe's (he decides), the
           ranked average if he hasn't posted; green 55%+, amber 45-55, red under 45; WON/LOST once the week is final. (2) how many starters
           each side still has to play, under each beaker */
          const L = lgS(x.r.k); if (!L) return ""; const fin = settled(L), r0 = chance(L, "r"), rk = (() => { try { return rankedOf({v: chance(L, "v"), r: r0, o: chance(L, "o"), d: chance(L, "d"), c: chance(L, "c"), b: chance(L, "b"), g: chance(L, "g"), y: chance(L, "y"), k: chance(L, "k")}, ourCheck()); } catch(_){ return null; } })();
          const pc0 = r0 !== null && r0 !== undefined && !isNaN(r0) ? r0 : rk ? rk.v : null, who = r0 !== null && r0 !== undefined && !isNaN(r0) ? "Ratcliffe" : "ranked average";
          const won = fin && score(L.players) >= score(L.oppPlayers), zc2 = fin ? (won ? "#3DDC84" : "#FF5A5A") : pc0 === null ? "#9AA1AE" : pc0 >= 55 ? "#3DDC84" : pc0 >= 45 ? "#F5B83D" : "#FF5A5A";
          const ptxt = fin ? (won ? "WON" : "LOST") : pc0 === null ? "–" : Math.round(pc0) + "%";
          const ml = leftOf(L.players).length, ol = leftOf(L.oppPlayers).length, lt = (n) => n ? n + " left" : "done";
          /* Nov 27 8:16 AM (Dom: "the win probability is already there. I don't need that"): the % on the beaker is gone */
          return `<text x="${a}" y="${TY1 + 16}" class="tbnowv" text-anchor="middle" style="fill:${x.c}">${f1(x.nm)}</text><text x="${b}" y="${TY1 + 16}" class="tbnowv op" text-anchor="middle">${f1(x.no)}</text>
            <text x="${a}" y="${TY1 + 28}" class="tbleft${ml ? "" : " z"}" text-anchor="middle">${lt(ml)}</text><text x="${b}" y="${TY1 + 28}" class="tbleft${ol ? "" : " z"}" text-anchor="middle">${lt(ol)}</text>`; })()}
        ${(() => { const ym = TY1 - THT * Math.min(1, x.fm / TMAX), yo = TY1 - THT * Math.min(1, x.fo / TMAX), ml = a - TWD / 2 - 6, mr = a + TWD / 2 + 4, ol = b - TWD / 2 - 4, or2 = b + TWD / 2 + 6;
          return `<g class="tbbeat"><title>${esc(`${DK[x.r.k]}: your team's projected final ${f1(x.fm)} (Best Experts + weather)`)}</title><line x1="${ml}" y1="${ym.toFixed(1)}" x2="${mr}" y2="${ym.toFixed(1)}" class="tbbl"/><path d="M${ml - 5} ${(ym - 3.5).toFixed(1)} l5 3.5 l-5 3.5 Z" class="tbba"/></g>
            <g class="tbbeat"><title>${esc(`${DK[x.r.k]}: the opponent's projected final ${f1(x.fo)} (Best Experts + weather)`)}</title><line x1="${ol}" y1="${yo.toFixed(1)}" x2="${or2}" y2="${yo.toFixed(1)}" class="tbbl"/><path d="M${or2 + 5} ${(yo - 3.5).toFixed(1)} l-5 3.5 l5 3.5 Z" class="tbba"/></g>`; })()}
                <text x="${cx}" y="${TY1 + 52}" class="tbk" text-anchor="middle" style="fill:${x.c}">${DK[x.r.k]}</text>
        <text x="${cx}" y="${TY1 + 75}" class="tbm" text-anchor="middle" style="fill:${zc(mg)}">${mg >= 0 ? "▲" : "▼"}${f1(Math.abs(mg))}</text>
        <text x="${a}" y="${TY0 - 30}" class="tbl" text-anchor="middle">TEAM</text><text x="${b}" y="${TY0 - 30}" class="tbl" text-anchor="middle">OPPONENT</text></g>`; }).join("")}</svg>`;
  /* Nov 27 10:47 AM (Dom: "I don't like it ... make it like plumber's pipes that go on different angles ... and fill up ... Try something
     unique"): BATTLE PIPES - each league is a run of steel pipe with angled elbows; your team's pipe on top (league color), the
     opponent's under it (grey), same route so the lengths compare straight across. The liquid flows in from the valve: solid = points
     scored so far, lighter = what's still projected (Ratcliffe) - its end is the projected final. A gold tick on each pipe marks the
     other side's projected final. Bubbles ride the flow; the pipes drain and refill once a minute. */
  const PMAX = Math.max(1, ...TB.flatMap(x => [x.fm, x.fo])) * 1.03, PPW = 600, PRH = 98, PPH = TB.length * PRH + 8, PX0 = 122, PX1 = 520;
  const proute = (y) => { const d = 15, u = (PX1 - PX0) / 10;
    return [[PX0, y], [PX0 + u * 1.2, y], [PX0 + u * 1.2 + d, y - d], [PX0 + u * 3.2, y - d], [PX0 + u * 3.2 + d, y], [PX0 + u * 5, y], [PX0 + u * 5 + d, y + d * .7],
      [PX0 + u * 7, y + d * .7], [PX0 + u * 7 + d, y], [PX0 + u * 8.6, y], [PX0 + u * 8.6 + d * .8, y - d * .8], [PX1, y - d * .8]]; };
  const pplen = (pts) => { let L = 0; const cum = [0]; for (let k = 1; k < pts.length; k++){ L += Math.hypot(pts[k][0] - pts[k-1][0], pts[k][1] - pts[k-1][1]); cum.push(L); } return {L, cum}; };
  const ppat = (pts, cum, l) => { for (let k = 1; k < pts.length; k++) if (l <= cum[k] || k === pts.length - 1){ const t = Math.max(0, Math.min(1, (l - cum[k-1]) / ((cum[k] - cum[k-1]) || 1))), dx = pts[k][0] - pts[k-1][0], dy = pts[k][1] - pts[k-1][1], m = Math.hypot(dx, dy) || 1;
    return {x: pts[k-1][0] + dx * t, y: pts[k-1][1] + dy * t, nx: -dy / m, ny: dx / m}; } return {x: pts[0][0], y: pts[0][1], nx: 0, ny: 1}; };
  const ppipe = (pts, val, now, other, col, me, idp, i) => { const {L, cum} = pplen(pts), D = "M" + pts.map(q => q[0].toFixed(1) + " " + q[1].toFixed(1)).join(" L"), lf = L * Math.min(1, val / PMAX), ln = L * Math.min(1, now / PMAX);
    const g = ppat(pts, cum, L * Math.min(1, other / PMAX)), gl = 13, joints = pts.slice(1, -1).map(q => `<circle cx="${q[0].toFixed(1)}" cy="${q[1].toFixed(1)}" r="9.2" class="ppj"/>`).join("");
    const bub = lf > 30 ? [0, 1, 2].map(n => `<circle r="${(1.3 + n * .4).toFixed(1)}" class="ppb"><animateMotion dur="${(5.5 + n * 1.3).toFixed(1)}s" begin="${(n * 1.9 + i * .7).toFixed(1)}s" repeatCount="indefinite" path="${D}" keyPoints="0;${(lf / L * .97).toFixed(3)}" keyTimes="0;1" calcMode="linear"/></circle>`).join("") : "";
    return `<g class="ppp${me ? " me" : ""}" style="--lc:${col};--L:${lf.toFixed(1)};--i:${i}">
      <path d="${D}" class="ppo"/>${joints}<path d="${D}" class="ppin"/>
      <path d="${D}" class="ppl pr" stroke="${col}" stroke-dasharray="${lf.toFixed(1)} 9999"/><path d="${D}" class="ppl nw" stroke="${col}" stroke-dasharray="${ln.toFixed(1)} 9999"/>
      ${bub}<path d="${D}" class="ppsh"/>
      <line x1="${(g.x - g.nx * gl).toFixed(1)}" y1="${(g.y - g.ny * gl).toFixed(1)}" x2="${(g.x + g.nx * gl).toFixed(1)}" y2="${(g.y + g.ny * gl).toFixed(1)}" class="ppg"/></g>`; };
  const ppsvg = `<svg class="tball ppall" viewBox="0 0 ${PPW} ${PPH}" role="img" aria-label="Battle Pipes - all four leagues"><rect width="${PPW}" height="${PPH}" fill="#05080F"/>
    ${TB.map((x, i) => { const y0 = i * PRH + 8, yt = y0 + 30, yo = y0 + 74, mg = x.fm - x.fo, L = lgS(x.r.k), ml = L ? leftOf(L.players).length : 0, ol = L ? leftOf(L.oppPlayers).length : 0, lt = (n) => n ? n + " left" : "done";
      const rt = proute(yt), ro = proute(yo), et = rt[rt.length - 1], eo = ro[ro.length - 1], spokes = [0, 45, 90, 135].map(a => `<line x1="-11" y1="0" x2="11" y2="0" transform="rotate(${a})"/>`).join("");
      return `<g class="ppr" data-jump="${SLUG[x.r.k]}" role="button" tabindex="0"><title>${esc(`${DK[x.r.k]}: your team ${f1(x.fm)} vs the opponent ${f1(x.fo)} projected (Best Experts + weather) · scored so far ${f1(x.nm)} to ${f1(x.no)} · tap for the league`)}</title>
        ${i ? `<line x1="8" y1="${y0 - 4}" x2="${PPW - 8}" y2="${y0 - 4}" class="ppdiv"/>` : ""}
        <g class="ppv" transform="translate(30 ${y0 + 30})" style="--lc:${x.c}"><circle r="13" class="ppvw"/>${spokes}<circle r="3.4" class="ppvh"/></g>
        <text x="30" y="${y0 + 66}" class="ppk" text-anchor="middle" style="fill:${x.c}">${DK[x.r.k]}</text>
        <text x="30" y="${y0 + 82}" class="ppm" text-anchor="middle" style="fill:${zc(mg)}">${mg >= 0 ? "▲" : "▼"}${f1(Math.abs(mg))}</text>
        <path d="M43 ${y0 + 30} H${PX0}" class="ppfeed" style="stroke:${x.c}"/><path d="M43 ${y0 + 30} Q${PX0 - 30} ${y0 + 30} ${PX0 - 22} ${yo} H${PX0}" class="ppfeed"/>
        <text x="${PX0 + 2}" y="${yt - 13}" class="ppt">TEAM</text><text x="${PX0 + 2}" y="${yo + 20}" class="ppt">OPPONENT</text>
        ${ppipe(rt, x.fm, x.nm, x.fo, x.c, true, "pt" + i, i)}${ppipe(ro, x.fo, x.no, x.fm, "#9AA1AE", false, "po" + i, i)}
        <rect x="${et[0] - 2}" y="${et[1] - 10}" width="7" height="20" rx="2" class="ppcap"/><rect x="${eo[0] - 2}" y="${eo[1] - 10}" width="7" height="20" rx="2" class="ppcap"/>
        <text x="${et[0] + 12}" y="${et[1] + 3}" class="ppf" style="fill:${x.c}">${f1(x.fm)}</text><text x="${et[0] + 12}" y="${et[1] + 15}" class="ppn">${f1(x.nm)} · ${lt(ml)}</text>
        <text x="${eo[0] + 12}" y="${eo[1] + 3}" class="ppf op">${f1(x.fo)}</text><text x="${eo[0] + 12}" y="${eo[1] + 15}" class="ppn">${f1(x.no)} · ${lt(ol)}</text></g>`; }).join("")}</svg>`;
  /* Nov 27 10:53 AM (Dom: "they still look like shit. How about hourglasses with sand in them ... something unique"): BATTLE
     HOURGLASSES - per league your team's hourglass (league-color sand) beside the opponent's (grey sand). Sand that has fallen into the
     bottom = points scored so far; sand still in the top = points still projected to come (Ratcliffe); all the sand together = the
     projected final, shown as a dashed level in the bottom glass. Gold line = the other side's projected final. Sand trickles through
     the neck while starters are left; once a minute the bottom piles up again. */
  const HMAX = Math.max(1, ...TB.flatMap(x => [x.fm, x.fo])) * 1.04, HVW = 600, HVH = 330, HTOP = 58, HNECK = 150, HBOT = 242, HW = 25, HNW = 2.6;
  /* Nov 27 10:56 AM (Dom: "Make it look like real sand and actually make those more useful"): real sand - golden for your team,
     ash grey for the opponent, grainy texture, a lit top to each pile; the league color is on the frame. More useful: the points
     scored so far are written on the bottom pile, the points still to come (Ratcliffe) on the top sand; sand only POURS while that side
     has a player on the field right now, so a moving glass = your guys are playing; notches on the frame every 50 points. */
  const hglass = (cx, fin, now, other, sand, frame, idh, me, pour) => { const bh = HBOT - HNECK - 4, th = HNECK - HTOP - 4, rest = Math.max(0, fin - now);
    const top = `M${cx - HW} ${HTOP} C${cx - HW} ${HTOP + th * .62} ${cx - HNW - 4} ${HNECK - 14} ${cx - HNW} ${HNECK} L${cx + HNW} ${HNECK} C${cx + HNW + 4} ${HNECK - 14} ${cx + HW} ${HTOP + th * .62} ${cx + HW} ${HTOP} Z`;
    const bot = `M${cx - HNW} ${HNECK} C${cx - HNW - 4} ${HNECK + 14} ${cx - HW} ${HBOT - bh * .62} ${cx - HW} ${HBOT} L${cx + HW} ${HBOT} C${cx + HW} ${HBOT - bh * .62} ${cx + HNW + 4} ${HNECK + 14} ${cx + HNW} ${HNECK} Z`;
    const hb = Math.max(2, bh * Math.min(1, now / HMAX)), hf = bh * Math.min(1, fin / HMAX), ht = th * Math.min(1, rest / HMAX), go = bh * Math.min(1, other / HMAX);
    const ys = HBOT - hb, yf = HBOT - hf, yg = HBOT - go, yt = HNECK - 2 - ht;
    const notch = [50, 100, 150, 200, 250].filter(v => v < HMAX).map(v => { const y = (HBOT - bh * v / HMAX).toFixed(1); return `<line x1="${cx - HW - 7}" y1="${y}" x2="${cx - HW - 1.5}" y2="${y}" class="hgnt"/>`; }).join("");
    const grains = pour ? [0, 1, 2, 3, 4, 5].map(n => `<circle cx="${(cx + (n % 3 - 1) * .7).toFixed(1)}" cy="${HNECK}" r="${n % 2 ? .9 : 1.15}" class="hggr" fill="${sand}" style="--d:${(ys - HNECK).toFixed(1)}px;--g:${(n * .18).toFixed(2)}s"/>`).join("") : "";
    return `<g class="hgg${me ? " me" : ""}${pour ? " pour" : ""}" style="--lc:${frame}"><defs><clipPath id="${idh}t"><path d="${top}"/></clipPath><clipPath id="${idh}b"><path d="${bot}"/></clipPath>
        <linearGradient id="${idh}s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${sand}" stop-opacity="1"/><stop offset="1" stop-color="${sand}" stop-opacity=".78"/></linearGradient></defs>
      <path d="${top}" class="hgglass"/><path d="${bot}" class="hgglass"/>
      <g clip-path="url(#${idh}t)">${ht > .5 ? `<path d="M${cx - HW - 2} ${HNECK + 2} V${(yt + 5).toFixed(1)} Q${cx} ${(yt + 13).toFixed(1)} ${cx + HW + 2} ${(yt + 5).toFixed(1)} V${HNECK + 2} Z" fill="url(#${idh}s)" filter="url(#hgGrain)"/>
        <path d="M${cx - HW - 2} ${(yt + 5).toFixed(1)} Q${cx} ${(yt + 13).toFixed(1)} ${cx + HW + 2} ${(yt + 5).toFixed(1)}" class="hglip"/>` : ""}</g>
      ${pour ? `<line x1="${cx}" y1="${HNECK - 1}" x2="${cx}" y2="${ys.toFixed(1)}" class="hgstream" stroke="${sand}"/>${grains}` : ""}
      <g clip-path="url(#${idh}b)"><g class="hgpile"><path d="M${cx - HW - 2} ${HBOT} V${(ys + 5).toFixed(1)} Q${cx} ${(ys - 7).toFixed(1)} ${cx + HW + 2} ${(ys + 5).toFixed(1)} V${HBOT} Z" fill="url(#${idh}s)" filter="url(#hgGrain)"/>
        <path d="M${cx - HW - 2} ${(ys + 5).toFixed(1)} Q${cx} ${(ys - 7).toFixed(1)} ${cx + HW + 2} ${(ys + 5).toFixed(1)}" class="hglip"/></g>
        <line x1="${cx - HW}" y1="${yf.toFixed(1)}" x2="${cx + HW}" y2="${yf.toFixed(1)}" class="hgfin"/></g>
      <line x1="${cx - HW - 6}" y1="${yg.toFixed(1)}" x2="${cx + HW + 6}" y2="${yg.toFixed(1)}" class="hggoldh"/><line x1="${cx - HW - 6}" y1="${yg.toFixed(1)}" x2="${cx + HW + 6}" y2="${yg.toFixed(1)}" class="hggold"/>
      <path d="${top}" class="hgsheen"/><path d="${bot}" class="hgsheen"/>
      ${rest >= .5 ? `<text x="${cx}" y="${HTOP + 16}" class="hgtx up" text-anchor="middle">+${Math.round(rest)}</text>` : ""}
      <text x="${cx}" y="${HBOT - 6}" class="hgtx dn" text-anchor="middle">${f1(now)}</text>
      <rect x="${cx - HW - 7}" y="${HTOP - 9}" width="${HW * 2 + 14}" height="9" rx="2.5" class="hgcap"/><rect x="${cx - HW - 7}" y="${HBOT}" width="${HW * 2 + 14}" height="9" rx="2.5" class="hgcap"/>
      <rect x="${cx - HW - 5}" y="${HTOP}" width="2.6" height="${HBOT - HTOP}" class="hgpost"/><rect x="${cx + HW + 2.4}" y="${HTOP}" width="2.6" height="${HBOT - HTOP}" class="hgpost"/>${notch}</g>`; };
  const hsvg = `<svg class="tball hgall" viewBox="0 0 ${HVW} ${HVH}" role="img" aria-label="Battle Hourglasses - all four leagues"><rect width="${HVW}" height="${HVH}" fill="#05080F"/>
    <defs><filter id="hgGrain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="1.5" numOctaves="2" seed="7" result="n"/><feColorMatrix in="n" type="saturate" values="0" result="g"/>
      <feComponentTransfer in="g" result="gs"><feFuncR type="linear" slope=".7" intercept=".55"/><feFuncG type="linear" slope=".7" intercept=".55"/><feFuncB type="linear" slope=".7" intercept=".55"/></feComponentTransfer>
      <feBlend in="SourceGraphic" in2="gs" mode="multiply" result="b"/><feComposite in="b" in2="SourceGraphic" operator="in"/></filter></defs>
    ${TB.map((x, i) => { const cx = HVW / TB.length * (i + .5), a = cx - 34, b = cx + 34, mg = x.fm - x.fo, L = lgS(x.r.k), lm = L ? leftOf(L.players) : [], lo = L ? leftOf(L.oppPlayers) : [];
      const pm = lm.filter(isLive).length, po = lo.filter(isLive).length, lt = (l, n) => !l.length ? "done" : n ? `${n} playing · ${l.length} left` : `${l.length} left`;
      return `<g class="hgr" data-jump="${SLUG[x.r.k]}" role="button" tabindex="0" style="--i:${i}"><title>${esc(`${DK[x.r.k]}: your team ${f1(x.fm)} vs the opponent ${f1(x.fo)} projected (Best Experts + weather) · scored so far ${f1(x.nm)} to ${f1(x.no)} · tap for the league`)}</title>
        <text x="${a}" y="16" class="hgl" text-anchor="middle">TEAM</text><text x="${b}" y="16" class="hgl" text-anchor="middle">OPPONENT</text>
        <text x="${a}" y="39" class="hgv" text-anchor="middle" style="fill:${x.c}">${f1(x.fm)}</text><text x="${b}" y="39" class="hgv op" text-anchor="middle">${f1(x.fo)}</text>
        ${hglass(a, x.fm, x.nm, x.fo, "#E0B865", x.c, "hg" + i + "m", true, pm > 0)}${hglass(b, x.fo, x.no, x.fm, "#A8A49B", "#6B7489", "hg" + i + "o", false, po > 0)}
        <text x="${a}" y="${HBOT + 22}" class="hgn${pm ? " on" : ""}" text-anchor="middle">${lt(lm, pm)}</text><text x="${b}" y="${HBOT + 22}" class="hgn${po ? " on" : ""}" text-anchor="middle">${lt(lo, po)}</text>
        <text x="${cx}" y="${HBOT + 50}" class="hgk" text-anchor="middle" style="fill:${x.c}">${DK[x.r.k]}</text>
        <text x="${cx}" y="${HBOT + 72}" class="hgm" text-anchor="middle" style="fill:${zc(mg)}">${mg >= 0 ? "▲" : "▼"}${f1(Math.abs(mg))}</text></g>`; }).join("")}</svg>`;
  /* Nov 27 11:00 AM (Dom: "be creative and put a masterpiece together that looks super cool ... a chart or diagram with animation that
     looks fantastic"): THE CLASH - each league is a beam duel. Your team fires a plasma beam in the league color from the left, the
     opponent fires a silver beam from the right; they meet at the clash point. Where they meet is the read: the clash sits at your share
     of the projected points (Ratcliffe), stretched 2.4x from EVEN so the gaps read, so the further right it is, the harder you're pushing him back - past the center line = you're
     winning. The beams crackle like the bat's lightning, sparks fly off the clash, the margin rides above it. The small ring marks the
     same split on points scored so far. Once a minute both sides re-fire and slam together. */
  const CVW = 600, CLH = 82, CVH = TB.length * CLH + 14, CX0 = 74, CX1 = 526, CMID = (CX0 + CX1) / 2;
  const crng = (seed) => { let v = seed * 9301 + 49297; return () => { v = (v * 9301 + 49297) % 233280; return v / 233280; }; };
  const bolt = (xa, xb, y, seed, amp) => { const r = crng(seed), n = Math.max(2, Math.round(Math.abs(xb - xa) / 13)), pts = [];
    for (let q = 0; q <= n; q++){ const x = xa + (xb - xa) * q / n, off = q === 0 || q === n ? 0 : (r() - .5) * 2 * amp; pts.push(x.toFixed(1) + " " + (y + off).toFixed(1)); } return "M" + pts.join(" L"); };
  const csvg = `<svg class="tball clall" viewBox="0 0 ${CVW} ${CVH}" role="img" aria-label="The Clash - all four leagues"><defs>
      <filter id="clGlow" x="-20%" y="-200%" width="140%" height="500%"><feGaussianBlur stdDeviation="4.5"/></filter>
      <filter id="clGlow2" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="7"/></filter>
      <radialGradient id="clFlare"><stop offset="0" stop-color="#fff" stop-opacity="1"/><stop offset=".25" stop-color="#FFF6D8" stop-opacity=".95"/><stop offset=".6" stop-color="#FFC44D" stop-opacity=".35"/><stop offset="1" stop-color="#FF9A2E" stop-opacity="0"/></radialGradient>
      <pattern id="clGrid" width="20" height="20" patternUnits="userSpaceOnUse"><path d="M20 0H0V20" fill="none" stroke="#12203A" stroke-width=".6"/></pattern></defs>
    <rect width="${CVW}" height="${CVH}" fill="#04070D"/><rect width="${CVW}" height="${CVH}" fill="url(#clGrid)" opacity=".7"/>
    <line x1="${CMID}" y1="6" x2="${CMID}" y2="${CVH - 6}" class="clmid"/>
    ${TB.map((x, i) => { const y = i * CLH + 14 + 34, tot = Math.max(1, x.fm + x.fo), amp = (sh) => Math.max(CX0 + 40, Math.min(CX1 - 40, CMID + (sh - .5) * 2.4 * (CX1 - CX0))), cx = amp(x.fm / tot), nt = x.nm + x.no, nx = nt > 0 ? amp(x.nm / nt) : null, mg = x.fm - x.fo, OC = "#C9D3E3";
      const mine = [1, 2, 3].map(n => bolt(CX0 + 18, cx, y, i * 31 + n, 3.2)), his = [1, 2, 3].map(n => bolt(cx, CX1 - 18, y, i * 57 + n * 7, 3.2));
      const anim = (ds) => `<animate attributeName="d" dur=".7s" repeatCount="indefinite" calcMode="discrete" values="${ds.join(";")};${ds[0]}"/>`;
      const sparks = Array.from({length: 12}, (_, n) => { const r = crng(i * 101 + n), ang = (n / 12) * Math.PI * 2 + r() * .5, d = 16 + r() * 22; return `<circle r="${(1 + r() * 1.3).toFixed(1)}" class="clsp" style="--tx:${(Math.cos(ang) * d).toFixed(1)}px;--ty:${(Math.sin(ang) * d * .8).toFixed(1)}px;--sd:${(r() * 1.6).toFixed(2)}s;--sl:${(1 + r() * .8).toFixed(2)}s"/>`; }).join("");
      return `<g class="clr" data-jump="${SLUG[x.r.k]}" role="button" tabindex="0" style="--lc:${x.c};--i:${i}"><title>${esc(`${DK[x.r.k]}: your team ${f1(x.fm)} vs the opponent ${f1(x.fo)} projected (Best Experts + weather) · scored so far ${f1(x.nm)} to ${f1(x.no)} · tap for the league`)}</title>
        <line x1="${CX0}" y1="${y}" x2="${CX1}" y2="${y}" class="cllane"/>
        <g class="clbeam me"><line x1="${CX0 + 14}" y1="${y}" x2="${cx.toFixed(1)}" y2="${y}" stroke="${x.c}" class="clhalo" filter="url(#clGlow)"/>
          <line x1="${CX0 + 14}" y1="${y}" x2="${cx.toFixed(1)}" y2="${y}" stroke="${x.c}" class="clmain"/><path d="${mine[0]}" stroke="${x.c}" class="clarc">${anim(mine)}</path>
          <line x1="${CX0 + 14}" y1="${y}" x2="${cx.toFixed(1)}" y2="${y}" class="clcore"/></g>
        <g class="clbeam op"><line x1="${cx.toFixed(1)}" y1="${y}" x2="${CX1 - 14}" y2="${y}" stroke="${OC}" class="clhalo" filter="url(#clGlow)"/>
          <line x1="${cx.toFixed(1)}" y1="${y}" x2="${CX1 - 14}" y2="${y}" stroke="${OC}" class="clmain"/><path d="${his[0]}" stroke="${OC}" class="clarc">${anim(his)}</path>
          <line x1="${cx.toFixed(1)}" y1="${y}" x2="${CX1 - 14}" y2="${y}" class="clcore"/></g>
        ${nx !== null ? `<circle cx="${nx.toFixed(1)}" cy="${y}" r="6.5" class="clnow"/>` : ""}
        <g class="clhit" transform="translate(${cx.toFixed(1)} ${y})"><circle r="9" class="clwave" stroke="${x.c}"/><circle r="9" class="clwave w2" stroke="${OC}"/><circle r="30" fill="url(#clFlare)" class="clfl"/><circle r="5.5" class="clcorep"/>${sparks}</g>
        <text x="${cx.toFixed(1)}" y="${y - 20}" class="clmg" text-anchor="middle" style="fill:${zc(mg)}">${mg >= 0 ? "▲" : "▼"}${f1(Math.abs(mg))}</text>
        <g class="clem me" transform="translate(${CX0} ${y})"><circle r="19" fill="${x.c}" filter="url(#clGlow2)" opacity=".55"/><circle r="13" class="clemr" stroke="${x.c}"/><circle r="6" fill="${x.c}" class="clemc"/></g>
        <g class="clem op" transform="translate(${CX1} ${y})"><circle r="19" fill="${OC}" filter="url(#clGlow2)" opacity=".35"/><circle r="13" class="clemr" stroke="${OC}"/><circle r="6" fill="${OC}" class="clemc"/></g>
        <text x="${CX0 - 24}" y="${y - 8}" class="clk" text-anchor="end" style="fill:${x.c}">${DK[x.r.k]}</text>
        <text x="${CX0 - 24}" y="${y + 13}" class="clv" text-anchor="end" style="fill:${x.c}">${f1(x.fm)}</text>
        <text x="${CX1 + 24}" y="${y - 8}" class="clo">OPP</text><text x="${CX1 + 24}" y="${y + 13}" class="clv op">${f1(x.fo)}</text>
        <text x="${CX0 - 24}" y="${y + 26}" class="cln" text-anchor="end">${f1(x.nm)} so far</text><text x="${CX1 + 24}" y="${y + 26}" class="cln">${f1(x.no)} so far</text></g>`; }).join("")}
    <text x="${CMID}" y="${CVH - 2}" class="clmidl" text-anchor="middle">EVEN</text></svg>`;
  /* Nov 27 11:58 AM (Dom: "fix the clash and make that a lot better ... Make it flames or something. Make it cool. It's a graph, it's
     animation ... be creative"): BATTLE FLAMES - each league is two burners. Your team burns real fire (red-orange-gold) on a burner in
     the league color; the opponent burns blue gas fire. Flame height = projected final (Ratcliffe) on the same scale for all eight, so
     the taller fire is winning; the white-hot core = points scored so far. Gold line = the other side's projected final - your fire has
     to clear it. Embers fly while that side has a player on the field right now. The flames lick and flicker, and once a minute they
     all re-ignite. */
  const FMX = Math.max(1, ...TB.flatMap(x => [x.fm, x.fo])) * 1.05, FVW = 600, FVH = 352, FBASE = 262, FHT = 196, FW = 44;
  const flame = (cx, H, w) => `M${(cx - w / 2).toFixed(1)} ${FBASE + 10} C${(cx - w / 2).toFixed(1)} ${(FBASE - H * .42).toFixed(1)} ${(cx - w * .12).toFixed(1)} ${(FBASE - H * .66).toFixed(1)} ${cx.toFixed(1)} ${(FBASE - H).toFixed(1)} C${(cx + w * .1).toFixed(1)} ${(FBASE - H * .62).toFixed(1)} ${(cx + w / 2).toFixed(1)} ${(FBASE - H * .4).toFixed(1)} ${(cx + w / 2).toFixed(1)} ${FBASE + 10} Z`;
  const fire = (cx, val, now, other, burner, me, live, i) => { const H = Math.max(14, FHT * Math.min(1, val / FMX)), Hn = FHT * Math.min(1, now / FMX), yg = FBASE - FHT * Math.min(1, other / FMX);
    const C = me ? ["#C8261B", "#FF6A1A", "#FFB31F", "#FFF1B8"] : ["#1B3FC8", "#2F7BFF", "#7FC4FF", "#EAF6FF"];
    const emb = live ? Array.from({length: 7}, (_, n) => `<circle cx="${(cx + (n - 3) * 4).toFixed(1)}" cy="${(FBASE - H * .55).toFixed(1)}" r="${(1 + (n % 3) * .45).toFixed(2)}" fill="${C[2]}" class="fmem" style="--ex:${((n - 3) * 5).toFixed(0)}px;--ey:${(-(H * .5 + 30)).toFixed(0)}px;--ed:${(n * .37).toFixed(2)}s"/>`).join("") : "";
    return `<g class="fmf${me ? " me" : ""}" style="--i:${i}">
      <ellipse cx="${cx}" cy="${FBASE - 4}" rx="${FW * .9}" ry="10" fill="${C[1]}" opacity=".35" filter="url(#fmBlur)"/>
      <g class="fmfl" style="transform-origin:${cx}px ${FBASE}px"><g filter="url(#fmFire)">
        <path d="${flame(cx, H, FW)}" fill="${C[0]}" opacity=".85"/><path d="${flame(cx, H * .84, FW * .78)}" fill="${C[1]}"/>
        <path d="${flame(cx, H * .62, FW * .55)}" fill="${C[2]}"/>${Hn > 3 ? `<path d="${flame(cx, Math.min(H * .95, Hn), FW * .34)}" fill="${C[3]}" class="fmcore"/>` : ""}</g>
        <path d="${flame(cx, H, FW)}" fill="${C[1]}" opacity=".35" filter="url(#fmBlur)"/></g>
      ${emb}
      <line x1="${cx - FW / 2 - 8}" y1="${yg.toFixed(1)}" x2="${cx + FW / 2 + 8}" y2="${yg.toFixed(1)}" class="fmgh"/><line x1="${cx - FW / 2 - 8}" y1="${yg.toFixed(1)}" x2="${cx + FW / 2 + 8}" y2="${yg.toFixed(1)}" class="fmg"/>
      <path d="M${cx - FW / 2 - 6} ${FBASE} h${FW + 12} l-5 13 h-${FW + 2} Z" class="fmbn" style="stroke:${burner}"/><rect x="${cx - FW / 2 - 8}" y="${FBASE - 2}" width="${FW + 16}" height="4" rx="2" fill="${burner}"/></g>`; };
  const fsvg = `<svg class="tball fmall" viewBox="0 0 ${FVW} ${FVH}" role="img" aria-label="Battle Flames - all four leagues"><defs>
      <filter id="fmFire" x="-60%" y="-40%" width="220%" height="160%"><feTurbulence type="fractalNoise" baseFrequency=".028 .085" numOctaves="2" seed="4" result="n"/>
        <feOffset in="n" dy="0" result="no"><animate attributeName="dy" from="0" to="-180" dur="2.6s" repeatCount="indefinite"/></feOffset>
        <feDisplacementMap in="SourceGraphic" in2="no" scale="10" xChannelSelector="R" yChannelSelector="G"/></filter>
      <filter id="fmBlur" x="-80%" y="-80%" width="260%" height="260%"><feGaussianBlur stdDeviation="7"/></filter>
      <linearGradient id="fmSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#04060B"/><stop offset=".75" stop-color="#0A0B12"/><stop offset="1" stop-color="#1A0E08"/></linearGradient></defs>
    <rect width="${FVW}" height="${FVH}" fill="url(#fmSky)"/>
    ${[50, 100, 150, 200, 250].filter(v => v < FMX).map(v => { const y = (FBASE - FHT * v / FMX).toFixed(1); return `<line x1="6" y1="${y}" x2="${FVW - 6}" y2="${y}" class="fmsc"/><text x="8" y="${(+y - 3).toFixed(1)}" class="fmscl">${v}</text>`; }).join("")}
    ${TB.map((x, i) => { const cx = FVW / TB.length * (i + .5) + 6, a = cx - 31, b = cx + 31, mg = x.fm - x.fo, L = lgS(x.r.k), lm = L ? leftOf(L.players) : [], lo = L ? leftOf(L.oppPlayers) : [];
      const pm = lm.filter(isLive).length, po = lo.filter(isLive).length, lt = (l, n) => !l.length ? "done" : n ? `${n} on field · ${l.length} left` : `${l.length} left`;
      return `<g class="fmr" data-jump="${SLUG[x.r.k]}" role="button" tabindex="0"><title>${esc(`${DK[x.r.k]}: your team ${f1(x.fm)} vs the opponent ${f1(x.fo)} projected (Ratcliffe) · scored so far ${f1(x.nm)} to ${f1(x.no)} · tap for the league`)}</title>
        <text x="${a}" y="15" class="fml" text-anchor="middle">TEAM</text><text x="${b}" y="15" class="fml" text-anchor="middle">OPPONENT</text>
        <text x="${a}" y="38" class="fmv" text-anchor="middle" style="fill:${x.c}">${f1(x.fm)}</text><text x="${b}" y="38" class="fmv op" text-anchor="middle">${f1(x.fo)}</text>
        ${fire(a, x.fm, x.nm, x.fo, x.c, true, pm > 0, i)}${fire(b, x.fo, x.no, x.fm, "#5E6B86", false, po > 0, i)}
        <text x="${a}" y="${FBASE + 28}" class="fmn" text-anchor="middle"><tspan class="fmnb">${f1(x.nm)}</tspan> so far</text><text x="${b}" y="${FBASE + 28}" class="fmn" text-anchor="middle"><tspan class="fmnb">${f1(x.no)}</tspan> so far</text>
        <text x="${a}" y="${FBASE + 40}" class="fmn${pm ? " on" : ""}" text-anchor="middle">${lt(lm, pm)}</text><text x="${b}" y="${FBASE + 40}" class="fmn${po ? " on" : ""}" text-anchor="middle">${lt(lo, po)}</text>
        <text x="${cx}" y="${FBASE + 64}" class="fmk" text-anchor="middle" style="fill:${x.c}">${DK[x.r.k]}</text>
        <text x="${cx}" y="${FBASE + 84}" class="fmm" text-anchor="middle" style="fill:${zc(mg)}">${mg >= 0 ? "▲" : "▼"}${f1(Math.abs(mg))}</text></g>`; }).join("")}</svg>`;
  /* Dec 1 9:41 AM (Dom: "Pills"): BATTLE PILLS - each league is a pair of glossy capsules, your team's on top (league color), the
     opponent's under it (silver). The capsule fills from the left: solid = points scored so far, lighter = still projected (Best Experts + weather),
     where the fill stops = projected final - same scale for every league, so the longer fill is winning. Gold tick = the other side's
     projected final. Little granules drift inside while that side has a player on the field; a sheen sweeps the glass, and once a
     minute every capsule refills. */
  const QMX = Math.max(1, ...TB.flatMap(x => [x.fm, x.fo])) * 1.04, QVW = 600, QRH = 92, QVH = TB.length * QRH + 22, QX0 = 96, QX1 = 512, QH = 24, QR = QH / 2;
  const qx = (v) => QX0 + (QX1 - QX0) * Math.min(1, Math.max(0, v) / QMX);
  const pill = (y, val, now, other, col, me, idq, live, i) => { const xf = qx(val), xn = qx(now), xg = qx(other), top = y - QR;
    const grains = live ? Array.from({length: 8}, (_, n) => `<circle cx="${(QX0 + 8 + n * 9).toFixed(1)}" cy="${(y - 6 + (n % 4) * 4).toFixed(1)}" r="${(1 + (n % 3) * .5).toFixed(1)}" class="qgr" style="--gx:${(Math.max(10, xf - QX0 - 20 - n * 9)).toFixed(0)}px;--gd:${(3 + (n % 4) * .8).toFixed(1)}s;--gl:${(n * .45).toFixed(2)}s"/>`).join("") : "";
    return `<g class="qp${me ? " me" : ""}" style="--lc:${col};--i:${i}"><defs><clipPath id="${idq}"><rect x="${QX0 - QR}" y="${top}" width="${QX1 - QX0 + QH}" height="${QH}" rx="${QR}"/></clipPath>
        <linearGradient id="${idq}g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset=".35" stop-color="#fff" stop-opacity=".08"/><stop offset=".7" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".35"/></linearGradient></defs>
      <rect x="${QX0 - QR}" y="${top}" width="${QX1 - QX0 + QH}" height="${QH}" rx="${QR}" class="qshell"/>
      <g clip-path="url(#${idq})"><g class="qfill"><rect x="${QX0 - QR}" y="${top}" width="${(xf - QX0 + QR).toFixed(1)}" height="${QH}" fill="${col}" opacity=".42"/>
        <rect x="${QX0 - QR}" y="${top}" width="${(Math.max(0, xn - QX0) + QR).toFixed(1)}" height="${QH}" fill="${col}"/>
        <line x1="${xf.toFixed(1)}" y1="${top}" x2="${xf.toFixed(1)}" y2="${top + QH}" stroke="#fff" stroke-opacity=".7" stroke-width="1.4"/></g>
        ${grains}<rect x="${QX0 - QR}" y="${top}" width="${QX1 - QX0 + QH}" height="${QH}" fill="url(#${idq}g)"/><rect x="${QX0 - 60}" y="${top}" width="34" height="${QH}" class="qsheen" transform="skewX(-20)"/></g>
      <line x1="${xg.toFixed(1)}" y1="${top - 5}" x2="${xg.toFixed(1)}" y2="${top + QH + 5}" class="qgh"/><line x1="${xg.toFixed(1)}" y1="${top - 5}" x2="${xg.toFixed(1)}" y2="${top + QH + 5}" class="qg"/>
      <rect x="${QX0 - QR}" y="${top}" width="${QX1 - QX0 + QH}" height="${QH}" rx="${QR}" class="qrim"/></g>`; };
  const qsvg = `<svg class="tball qpall" viewBox="0 0 ${QVW} ${QVH}" role="img" aria-label="Battle Pills - all four leagues"><rect width="${QVW}" height="${QVH}" fill="#05080F"/>
    ${[50, 100, 150, 200, 250].filter(v => v < QMX).map(v => `<line x1="${qx(v).toFixed(1)}" y1="8" x2="${qx(v).toFixed(1)}" y2="${QVH - 14}" class="qsc"/><text x="${qx(v).toFixed(1)}" y="${QVH - 3}" class="qscl" text-anchor="middle">${v}</text>`).join("")}
    ${TB.map((x, i) => { const y0 = i * QRH + 10, yt = y0 + 24, yo = y0 + 58, mg = x.fm - x.fo, L = lgS(x.r.k), lm = L ? leftOf(L.players) : [], lo = L ? leftOf(L.oppPlayers) : [];
      const pm = lm.filter(isLive).length, po = lo.filter(isLive).length, lt = (l, n) => !l.length ? "done" : n ? `${n} on field · ${l.length} left` : `${l.length} left`;
      return `<g class="qr" data-jump="${SLUG[x.r.k]}" role="button" tabindex="0"><title>${esc(`${DK[x.r.k]}: your team ${f1(x.fm)} vs the opponent ${f1(x.fo)} projected (Ratcliffe) · scored so far ${f1(x.nm)} to ${f1(x.no)} · tap for the league`)}</title>
        ${i ? `<line x1="8" y1="${y0 - 6}" x2="${QVW - 8}" y2="${y0 - 6}" class="qdiv"/>` : ""}
        <text x="10" y="${y0 + 34}" class="qk" style="fill:${x.c}">${DK[x.r.k]}</text>
        <text x="10" y="${y0 + 54}" class="qm" style="fill:${zc(mg)}">${mg >= 0 ? "▲" : "▼"}${f1(Math.abs(mg))}</text>
        <text x="${QX0 - QR - 6}" y="${yt + 3}" class="qt" text-anchor="end">TEAM</text><text x="${QX0 - QR - 6}" y="${yo + 3}" class="qt" text-anchor="end">OPP</text>
        ${pill(yt, x.fm, x.nm, x.fo, x.c, true, "qp" + i + "m", pm > 0, i)}${pill(yo, x.fo, x.no, x.fm, "#AEB6C4", false, "qp" + i + "o", po > 0, i)}
        <text x="${QX1 + QR + 8}" y="${yt + 1}" class="qv" style="fill:${x.c}">${f1(x.fm)}</text><text x="${QX1 + QR + 8}" y="${yt + 12}" class="qn${pm ? " on" : ""}">${f1(x.nm)} · ${lt(lm, pm)}</text>
        <text x="${QX1 + QR + 8}" y="${yo + 1}" class="qv op">${f1(x.fo)}</text><text x="${QX1 + QR + 8}" y="${yo + 12}" class="qn${po ? " on" : ""}">${f1(x.no)} · ${lt(lo, po)}</text></g>`; }).join("")}</svg>`;
  return `<section class="frame msec btsec bmsec" id="msBtl"><span class="lab">Battle Pills</span><span class="lsub">${sub}</span><div class="bmw1">${qsvg}</div><div class="bmswg">${swing}</div><div class="bthow">Top capsule = your team · bottom = the opponent · same scale for every league, the longer fill is winning · solid = points scored so far, lighter = still projected (Best Experts + weather), white edge = projected final (number at right) · gold tick = the other side's projected final · granules drift while that side has a player on the field · scale every 50 points.</div></section>`;
}
function ridgeChart(){
  /* Nov 25 7:15 AM (Dom: "combine all them into one chart ... from a 3D look, slightly turned sideways ... super, super cool"): one
     mountain range - DK1 in front, DK4 at the back, each in its league color, standing on a floor marked 0-100% chance to win this
     week, with the 50% coin-flip line glowing gold across the floor. Every expert adds a hill at his number; tall narrow peak = they
     agree, low wide ridge = they're split. Gold pin + % = where most experts land (the top of the mountain, not an average); blue line =
     Ratcliffe's own hill; gold diamond = Yahoo. The ranges rise up back to front and replay on the page's motion tour. */
  const EX = [["r", "Ratcliffe"], ["o", "Dr. Roto"], ["c", "Clay"], ["v", "Vegas"], ["b", "RotoBaller"]];
  const ok = (v) => v !== null && v !== undefined && !isNaN(v), SG = 6.5, hill = (c, q) => Math.exp(-((q - c) ** 2) / (2 * SG * SG));
  const rows = KEYS.map(k => { const L = lgS(k); if (!L) return null; const X = Object.fromEntries(EX.map(([s3]) => [s3, chance(L, s3)]));
    const have = EX.filter(([s3]) => ok(X[s3])); if (have.length < 2) return null; return {k, X, have, y: chance(L, "y")}; }).filter(Boolean);
  if (!rows.length) return "";
  const W = 600, H = 246, Y0 = 224, DY = 40, n = rows.length, anim = !window.__rdSwept;   /* Nov 25 7:32 AM (Dom): turned more sideways - the leagues march up and to the right so no mountain hides another; the 50% line runs lower-left to upper-right */
  if (anim && !window.__rdT) window.__rdT = setTimeout(() => { window.__rdSwept = true; window.__rdT = 0; }, 6500);
  const geo = (d) => { const xl = 58 + d * 92, xr = 318 + d * 92, by = Y0 - d * DY, s = 1 - d * .04; return {xl, xr, by, s, X: (q) => xl + (xr - xl) * Math.max(0, Math.min(100, q)) / 100}; };
  const back = geo(n - 1), front = geo(0);
  let floor = `<polygon points="${front.xl},${front.by} ${front.xr},${front.by} ${back.xr},${back.by} ${back.xl},${back.by}" fill="url(#rdfl)" stroke="rgba(140,170,230,.25)" stroke-width=".8"/>`;
  [0, 25, 50, 75, 100].forEach(q => { const g50 = q === 50; floor += `<line x1="${front.X(q).toFixed(1)}" y1="${front.by}" x2="${back.X(q).toFixed(1)}" y2="${back.by}" stroke="${g50 ? "#F2C230" : "rgba(160,185,235,.18)"}" stroke-width="${g50 ? 1.6 : .7}" ${g50 ? 'filter="url(#rdglow)"' : 'stroke-dasharray="2 3"'}/><text x="${front.X(q).toFixed(1)}" y="${front.by + 13}" text-anchor="middle" class="rdax${g50 ? " g" : ""}">${g50 ? "50% COIN FLIP" : q + "%"}</text>`; });
  for (let d = 0; d < n; d++){ const G = geo(d); floor += `<line x1="${G.xl}" y1="${G.by}" x2="${G.xr}" y2="${G.by}" stroke="rgba(160,185,235,.14)" stroke-width=".7"/>`; }
  let body = "", defs = "";
  rows.map((r, i) => ({r, d: i})).reverse().forEach(({r, d}) => { const G = geo(d), c = HEX[r.k], gid = "rd3" + SLUG[r.k];
    const dens = []; for (let q = 0; q <= 100; q++) dens.push(r.have.reduce((a, [s3]) => a + hill(r.X[s3], q), 0));
    const mx = Math.max(...dens), pk = dens.indexOf(mx), sc = 74 * G.s / Math.max(mx, 2.2);
    const top = (vals) => vals.map((v, q) => `${G.X(q).toFixed(1)} ${(G.by - v * sc).toFixed(1)}`).join(" L");
    const area = `M${G.xl} ${G.by} L${top(dens)} L${G.xr} ${G.by} Z`;
    const one = (s3) => { const cc = r.X[s3], pts = []; for (let q = Math.max(0, Math.floor(cc - 3 * SG)); q <= Math.min(100, Math.ceil(cc + 3 * SG)); q++) pts.push(`${G.X(q).toFixed(1)} ${(G.by - hill(cc, q) * sc).toFixed(1)}`); return "M" + pts.join(" L"); };
    const vs = r.have.map(([s3]) => r.X[s3]), spread = Math.max(...vs) - Math.min(...vs);
    const word = spread <= 8 ? "AGREE" : spread <= 16 ? "MIXED" : "SPLIT", wc = spread <= 8 ? "#3DDC84" : spread <= 16 ? "#F7B32B" : "#FF4D57";
    const tip = `${DK[r.k]} - chance to win this week, by expert: ` + r.have.map(([s3, nm]) => `${nm} ${Math.round(r.X[s3])}%`).join(", ") + (ok(r.y) ? `, Yahoo ${Math.round(r.y)}%` : "") + `. Most experts land near ${pk}%. Spread ${Math.round(spread)} points (${word.toLowerCase()}).`;
    defs += `<linearGradient id="${gid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c}" stop-opacity=".98"/><stop offset=".55" stop-color="${c}" stop-opacity=".55"/><stop offset="1" stop-color="${c}" stop-opacity=".08"/></linearGradient>`;
    const px = G.X(pk), py = G.by - mx * sc;
    body += `<g class="rdgA${anim ? " sw" : ""}" style="--d:${((n - 1 - d) * .45).toFixed(2)}s" data-jump="${SLUG[r.k]}" role="button" tabindex="0"><title>${esc(tip)}</title>
      <path d="${area}" transform="translate(2.5 3.5)" fill="#05080F" opacity=".55"/>
      <path d="${area}" fill="url(#${gid})"/>
      <path d="M${top(dens)}" fill="none" stroke="${c}" stroke-width="1.8" stroke-linejoin="round" filter="url(#rdglow)"/>
      <path d="M${top(dens)}" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width=".6" stroke-linejoin="round"/>
      ${ok(r.X.r) ? `<path d="${one("r")}" fill="none" stroke="#43B8FF" stroke-width="1.5" stroke-linejoin="round" filter="url(#rdglow)"/>` : ""}
      <line x1="${px.toFixed(1)}" y1="${(py - 7).toFixed(1)}" x2="${px.toFixed(1)}" y2="${G.by}" stroke="#F2C230" stroke-width="1.1" stroke-opacity=".9"/>
      <circle cx="${px.toFixed(1)}" cy="${(py - 8).toFixed(1)}" r="2.2" fill="#F2C230" filter="url(#rdglow)"/>
      <text x="${px.toFixed(1)}" y="${(py - 22).toFixed(1)}" text-anchor="middle" class="rdlg" fill="${c}">${DK[r.k]} <tspan class="rdpk">${pk}%</tspan></text><text x="${px.toFixed(1)}" y="${(py - 13).toFixed(1)}" text-anchor="middle" class="rdwd" fill="${wc}">${word} ${Math.round(spread)}</text>
      ${ok(r.y) ? `<path d="M${G.X(r.y).toFixed(1)} ${G.by - 3.5} l3.5 3.5 l-3.5 3.5 l-3.5 -3.5 Z" fill="#F2C230" stroke="#0A1020" stroke-width=".7"/>` : ""}
      </g>`; });
  return `<div class="rdg rd3"><div class="xhd"><b>Expert Range</b><span>chance to win this week · every expert · all four leagues</span></div>
    <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Expert mountain range: how the experts' chances to win this week stack up in each league"><defs>${defs}
      <linearGradient id="rdfl" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#1B2A4C" stop-opacity=".9"/><stop offset="1" stop-color="#0A1222" stop-opacity=".4"/></linearGradient>
      <filter id="rdglow" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="1.6" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>
      ${floor}${body}</svg>
    <p class="xft"><i style="color:#43B8FF">━</i> Ratcliffe · <i style="color:#F2C230">◆</i> Yahoo · <i style="color:#F2C230">●</i> where most experts land · tall narrow peak = the experts agree, low wide ridge = they're split (AGREE within 8 points, MIXED 9-16, SPLIT 17+). Tap a mountain for that league.</p></div>`;
}
function xChart(){
  const Q = panelQ(), A = (M && M.acc) || {}; if (!Q) return "";
  const ID = {Ratcliffe: "ratcliffe", "Dr. Roto": "drroto", "Draft Sharks": "draftsharks", Clay: "clay", Vegas: "vegas", RotoBaller: "rotoballer", Yahoo: "yahoo", Gotham: "gotham"};
  const ranked = (Q.order || []).filter(n => ID[n] && Q.miss[n] !== undefined), wait = ["Dr. Roto"].filter(n => !ranked.includes(n));
  if (!ranked.length) return "";
  const mv = ranked.map(n => Q.miss[n]), lo = Math.min(...mv), hi = Math.max(...mv), base = Math.max(0, Math.floor((lo - .6) * 2) / 2), span = Math.max(.5, hi - base);
  const W = (v) => (14 + 86 * (v - base) / span).toFixed(1);
  const chk = Q.check || [], po = Q.check_po || [], reads = Q.reads || {};
  const chips = (n) => { const out = []; const i = chk.indexOf(n);
    if (i === 0) out.push(`<i class="xc1" title="Lineups: he decides">&#10003;1 DECIDES</i>`); else if (n === "Dr. Roto") out.push(`<i class="xcp" title="Pillar 2 - when he and Ratcliffe split by 8+ points, we talk it through">PILLAR 2</i>`); else if (i > 0) out.push(`<i class="xck" title="Lineup check ${i + 1}">&#10003;${i + 1}</i>`);
    const j = po.indexOf(n); if (j >= 0) out.push(`<i class="xpo" title="${j === 0 ? "Pickups, drops and playoffs: his rest of season decides" : "Pickups and playoffs check: rest of season and Weeks 15-17"}">P&#10003;${j + 1}</i>`); return out.join(""); };
  const spark = (n) => { const wk = (A.src || {})[ID[n]] || {}, ws = Object.keys(wk).map(Number).filter(w => w >= 8).sort((a, b) => a - b); if (ws.length < 2) return `<svg class="xsp" viewBox="0 0 64 20"></svg>`;
    const vs = ws.map(w => wk[String(w)][0]), a = 5, b = 9, x = (i) => 4 + 56 * i / (ws.length - 1), y = (v) => 3 + 14 * (v - a) / (b - a);
    const col = n === "Ratcliffe" ? "#43B8FF" : "#8FA0C4";
    return `<svg class="xsp" viewBox="0 0 64 20" role="img" aria-label="${esc(n + " points missed by week: " + ws.map((w, i) => "Week " + w + " " + vs[i].toFixed(2)).join(", "))}"><title>${esc(ws.map((w, i) => "Wk " + w + ": " + vs[i].toFixed(2)).join(" · "))}</title><polyline points="${vs.map((v, i) => x(i).toFixed(1) + "," + Math.min(18, Math.max(2, y(v))).toFixed(1)).join(" ")}" fill="none" stroke="${col}" stroke-width="1.4" stroke-linejoin="round"/>${vs.map((v, i) => `<circle cx="${x(i).toFixed(1)}" cy="${Math.min(18, Math.max(2, y(v))).toFixed(1)}" r="1.7" fill="${col}"/>`).join("")}</svg>`; };
  const tm = (n) => { const r = reads[n]; const m = r && /(\w{3}) \w{3} \d+(?: \d{4})? (\d+:\d+ [AP]M)/.exec(r); return m ? `${m[1]} ${m[2]}` : (r ? esc(r) : "–"); };
  const row = (n, i) => { const v = Q.miss[n], bi = (Q.bias || {})[n], cls = n === "Ratcliffe" ? " xr" : n === "Dr. Roto" ? " xo" : "";
    return `<div class="xrow${cls}${i === 0 ? " xbest" : ""}" data-xal="dk1" data-xe="${ID[n]}" role="button" tabindex="0" title="${esc(`${n}: #${i + 1} of ${ranked.length}, ${v.toFixed(2)} points missed per player (Weeks ${Q.week}, ${Q.players} players)${bi === undefined ? "" : bi >= 0 ? ", usually projects a little high" : ", usually projects a little low"}. Last read ${reads[n] || "-"}. Tap for his numbers.`)}">
      <span class="xn"><b>${i + 1}</b>${esc(n)}</span><span class="xch">${chips(n)}</span>
      <span class="xbar"><span style="width:${W(v)}%"></span></span><span class="xv">${v.toFixed(2)}${bi === undefined ? "" : `<em class="${bi >= 0 ? "hi" : "lo"}">${bi >= 0 ? "▲" : "▼"}</em>`}</span>${spark(n)}<span class="xt">${tm(n)}</span></div>`; };
  const wrow = (n) => `<div class="xrow xwait${n === "Dr. Roto" ? " xo" : ""}" data-xal="dk1" data-xe="${ID[n]}" role="button" tabindex="0" title="${esc(n + ": not on the weekly grade yet. Last read " + (reads[n] || "-") + ". Tap for his numbers.")}"><span class="xn"><b>–</b>${esc(n)}</span><span class="xch">${chips(n)}</span><span class="xwt">${n === "Dr. Roto" ? "First weekly grade after Week 12 · hand-graded Wks 8-11: start/sit right 69% (Ratcliffe 72%), same typical miss" : "Weekly grade starts after Week 12 · look-ahead check beside Clay"}</span><span class="xt">${tm(n)}</span></div>`;
  return `<div class="xchart"><div class="xhd"><b>Expert scorecard</b><span>Weeks ${esc(String(Q.week))} · same ${esc(String(Q.players))} players · graded ${esc((A.graded || "").replace(/ 2026/, ""))}</span></div>
    <div class="xcols"><span>Points missed per player · shorter = closer</span><span>Wk 8→11</span><span>Last read</span></div>
    ${ranked.map(row).join("")}${wait.map(wrow).join("")}
    <p class="xft">▲ usually projects high · ▼ usually low · &#10003;1 decides lineups · Pillar 2 = Dr. Roto, talk when he splits from Ratcliffe by 8+ · ✓ lineup check · P✓ pickups &amp; playoffs</p></div>`;
}
/* Nov 28 (Dom: "grade all my experts again ... I want to see what happened ... add that right next to the chart that I'm looking at
   these experts on"): the REPORT CARD - all seven experts and Yahoo graded against what your players actually scored (Yahoo's actual
   points, your leagues' scoring), shortest bar = closest. Ranked head-to-head against Ratcliffe on the same players, so a short sample
   (Dr. Roto, Draft Sharks) isn't flattered. From dispatch_out/expert_grades.json via the Live sync. */
/* Nov 28 (Dom: "two different ranks ... what they're actually posting from a projection standpoint, and the other resources ...
   other calls that they're making, on how accurate they are"): the CALLS card - start/sit, sleeper/bust, add/drop and the Radar's
   role flags, each graded after the games (dispatch_out/calls_grades.json via the Live sync). */
function callsCard(){
  const C = (M && M.calls) || null; if (!C) return "";
  const S = C.sources || [], R = (C.recent || []).slice(0, 12);
  const RC = {hit: ["HIT", "#3DDC84"], miss: ["MISS", "#FF6B6B"], waiting: ["WAITING", "#8C97B0"], "not graded": ["NOT GRADED", "#6A7590"]};
  const row = (x, i) => `<div class="crow"><span class="gn"><b>${i + 1}</b>${esc(x.src)}</span><span class="gbar"><span style="width:${x.rate === null ? 0 : Math.max(3, x.rate)}%;background:${x.rate === null ? "transparent" : x.rate >= 60 ? "#3DDC84" : x.rate >= 45 ? "#F5B83D" : "#FF6B6B"}"></span><em>${x.rate === null ? "no results yet" : x.rate + "% right"}</em></span><span class="gs">${x.hits}/${x.graded} graded${x.waiting ? " · " + x.waiting + " waiting" : ""}</span></div>`;
  return `<div class="xchart gcard ccard"><div class="xhd"><b>Calls report card - whose calls come true</b><span>graded ${esc((C.built || "").replace(/ 2026/, ""))} · logging since ${esc(C.since || "")}</span></div>
    ${S.length ? `<div class="ccols"><span>Source</span><span>Share of calls that came true</span><span>Hits / graded</span></div>${S.map(row).join("")}` : `<div class="gwh mute">No calls logged yet.</div>`}
    ${R.length ? `<div class="gsec">LATEST CALLS</div>${R.map(x => `<div class="clc"><i style="color:${(RC[x.result] || RC.waiting)[1]}">${(RC[x.result] || RC.waiting)[0]}</i><b>${esc(x.who)}</b> <span class="mute">${esc(x.pos || "")}</span> · ${esc(x.call.replace("_", " "))} · ${esc(x.src)} <span class="mute">${esc(x.made)}${x.weeks ? " → " + esc(x.weeks) : ""}${(x.pts || []).length ? " (" + x.pts.join(", ") + " pts)" : ""}</span></div>`).join("")}` : ""}
    <p class="xft">A start, sleeper or buy call comes true if he finishes as a starter at his position that week (top 12 QB, 24 RB, 30 WR, 12 TE, in DK1 scoring); a sit or bust call if he doesn't; an add or "role growing" call if he's a starter in one of his next two games. Kickers and defenses are logged, not graded. A week is graded only once all its games are played.</p></div>`;
}
function gradeCard(){
  /* Nov 28 2:45 PM (Dom: "consolidate the expert report card along with the by position deal ... I don't need two of them"): ONE chart.
     Each expert one row: overall grade, then QB / RB / WR / TE - points missed per player vs what actually happened, every expert on the
     same players (smaller = better). Green = one of the TOP TWO at that position, averaged for the Best Experts number. Struck = cut. */
  const G = (M && M.grades) || null; if (!G || !(G.experts || []).length) return "";
  const POS = G.positions || {}, PS = ["QB", "RB", "WR", "TE"].filter(p => POS[p]), BPK = bestPicks();
  const at = (p, n) => ((POS[p] || {}).experts || []).find(r => r.name === n);
  const X = G.experts.slice().sort((a, b) => (a.small - b.small) || ((a.fact ?? 99) - (b.fact ?? 99)));
  const FV = X.filter(x => x.fact != null && !x.small).map(x => x.fact), lo = Math.min(...FV) - .3, hi = Math.max(...FV, lo + .5);
  const W = (v) => Math.max(6, Math.min(100, (v - lo) / (hi - lo) * 100)).toFixed(0);
  const cell = (p, x) => { const r = at(p, x.name); if (!r) return `<td class="gc na">-</td>`;
    const used = (BPK[p] || []).includes(x.name), v = r.fact == null ? r.miss : r.fact;
    return `<td class="gc ${used ? "use" : r.ok ? "ok" : "out"}" title="${esc(`${x.name} at ${p}: missed ${v} a player on the ${r.fact_n || r.n} games everyone projected (${r.miss} over all ${r.n} of his)${used ? " - IN USE, averaged with " + (BPK[p] || []).filter(n => n !== x.name).join("") : r.ok ? " - qualifies" : " - cut: " + (r.why || []).join(", ")}`)}">${Number(v).toFixed(2)}${used ? "<i>&#10003;</i>" : ""}</td>`; };
  const row = (x, i) => `<tr class="${x.small ? "gsmall" : ""}"><td class="gn"><b>${x.small ? "" : i + 1}</b>${esc(x.name)}</td>
      <td class="go"><span class="gbar"><span style="width:${x.fact == null ? 6 : W(x.fact)}%"></span></span><em>${x.fact == null ? "-" : x.fact.toFixed(2)}</em></td>
      ${PS.map(p => cell(p, x)).join("")}<td class="gs">${x.n} · Wk ${x.weeks.length > 1 ? x.weeks[0] + "–" + x.weeks[x.weeks.length - 1] : x.weeks[0]}${x.small ? "<br>too few" : ""}</td></tr>`;
  const SF = splitFlags();
  const flags = `<div class="gsplit"><b>${SF.length ? "&#9888; Experts split 2+ points - talk before kickoff" : "&#10003; No 2+ point splits"}</b>${SF.length ? SF.map(f => `<div class="gsf"><span>${esc(f.lg)}</span><b>${esc(f.who)}</b> ${esc(f.pos)} · ${esc(f.a)} ${f.av.toFixed(1)} vs ${esc(f.b)} ${f.bv.toFixed(1)} <em>(${f.d.toFixed(1)} apart, using ${f.avg.toFixed(1)})</em> <small>${esc(f.when || "")}</small></div>`).join("") : ` <span class="xft">on your players not yet played - the two experts averaged at each position agree within 2 points.</span>`}</div>`;
  return `<div class="xchart gcard"><div class="xhd"><b>Expert report card - who's been right, by position</b><span>${esc(G.weeks || "")} · graded ${esc((G.built || "").replace(/ 2026/, ""))}</span></div>
    <div class="gtw"><table class="gtab"><thead><tr><th>Expert</th><th>Overall</th>${PS.map(p => `<th>${p}</th>`).join("")}<th>Games</th></tr></thead><tbody>${X.map(row).join("")}</tbody>
    <tfoot><tr><td>Averaged</td><td></td>${PS.map(p => `<td class="gk">${(BPK[p] || []).map(esc).join(" +<br>") || "Ratcliffe"}</td>`).join("")}<td></td></tr></tfoot></table></div>
    ${flags}
    <p class="xft">Numbers = points that expert missed per player vs what actually happened (smaller = better), every expert scored on the same players - ${G.pool ? esc(G.pool) + ", " : ""}in your scoring. <b style="color:#3DDC84">Green &#10003;</b> = the top two at that position, averaged for the Best Experts number (a 2+ point split between them on one of your players is flagged above, before kickoff). Grey = qualifies, <s>struck</s> = cut (tap any number for why). Kickers and defenses aren't graded yet - Ratcliffe. Pickups, drops and playoffs: only Ratcliffe and Clay post rest-of-season numbers; on the Oct 31 test vs what players averaged Weeks 8-11 Ratcliffe missed 3.97 a game, Clay 4.26 - Ratcliffe decides, Clay checks. Regraded automatically as games are played.</p></div>`;
}
function accTable(){
  /* Nov 9 8:55 AM (Dom): "How far off they were" folds up into Experts & Sources (closed until tapped); 1-7 best on top,
     "1, Gotham" then points off to two decimals; green check on the top three = the three this week's pickups are averaged on;
     the pickup check's rules live here now, not under Diamonds in the Rough */
  const Q = panelQ(), A = (M && M.acc) || {}, P = PK || (M && M.pickups) || {};
  const LBL = {Ratcliffe: "Ratcliffe", Koerner: "Koerner", Clay: "Clay", Vegas: "Vegas", RotoBaller: "RotoBaller", Yahoo: "Yahoo", Gotham: "Gotham (engine)"};
  const FPR = {Ratcliffe: (XACC.r || {}).rk, Koerner: (XACC.k || {}).rk};
  let rows = [], wk = "", np = "", basis = "";
  if (Q){ wk = Q.week; np = Q.players; basis = Q.basis || "";
    const ranked = Q.order.filter(n => Q.miss[n] !== undefined), rest = Object.keys(LBL).filter(n => !ranked.includes(n));
    rows = ranked.map((n, i) => ({n, r: i + 1, m: Q.miss[n], b: (Q.bias || {})[n], pc: (Q.pct || {})[n], ck: (Q.check || []).includes(n), pk: (Q.check_po || []).indexOf(n), wait: (Q.waiting || {})[n]})).concat(rest.map(n => ({n, r: null})));
  } else { const src = A.src || {}; if (!Object.keys(src).length) return "";
    const lastOf = (w) => { const ws = Object.keys(w || {}).map(Number).sort((a, b) => a - b); return ws.length ? [ws[ws.length - 1], w[String(ws[ws.length - 1])]] : [null, null]; };
    const IDN = {ratcliffe: "Ratcliffe", drroto: "Dr. Roto", draftsharks: "Draft Sharks", koerner: "Koerner", clay: "Clay", vegas: "Vegas", rotoballer: "RotoBaller", yahoo: "Yahoo", gotham: "Gotham"};
    const g = Object.entries(IDN).map(([id, n]) => { const [w, v] = lastOf(src[id]); if (w !== null) wk = w; return {n, m: v ? v[0] : null}; });
    const gr = g.filter(x => x.m !== null).sort((a, b) => a.m - b.m); rows = gr.map((x, i) => ({n: x.n, r: i + 1, m: x.m, ck: false})).concat(g.filter(x => x.m === null).map(x => ({n: x.n, r: null}))); basis = "each source on its own players"; }
  const li = rows.map(x => x.r === null
      ? `<li><span class="n">–,</span><span class="nm">${LBL[x.n] || x.n}</span><span class="of ng">not graded yet</span></li>`
      : `<li class="${x.ck ? "ck" : ""}"><span class="n">${x.r},</span><span class="nm">${LBL[x.n] || x.n}${x.ck ? ` <span class="pk3" title="Lineups this week: 1 Ratcliffe decides; 2 Koerner, 3 Vegas check him - no averaging">&#10003;${(Q.check || []).indexOf(x.n) + 1}</span>` : ""}${x.pk >= 0 ? ` <span class="pk3 pkp" title="Pickups, drops and playoffs: P1 Ratcliffe's rest of season decides; P2 Clay's Weeks 15-17 checks him">P&#10003;${x.pk + 1}</span>` : ""}</span><span class="of" title="${x.b === undefined || x.b === null ? "" : x.b >= 0 ? "usually projected high" : "usually projected low"}"><b>${pmSign(x.m, x.b ?? x.pc)}</b></span>${x.ck && x.wait ? `<em>Week ${esc(String(x.wait))} numbers only so far - the next source steps in until the week-ahead numbers post</em>` : FPR[x.n] ? `<em>FantasyPros #${FPR[x.n]}</em>` : ""}</li>`).join("");
  const top = rows.filter(x => x.ck).map(x => x.n), topP = (Q && Q.check_po) || [];
  return `<details class="fold accf" data-fold="accf"${FOLDS.accf ? " open" : ""}><summary>How far off they were <span class="cnt">${top.length ? "&#10003; " + esc(top.join(", ")) + (topP.length ? " · P&#10003; " + esc(topP.join(", ")) : "") : "Week " + esc(String(wk || "-"))}</span></summary><div class="fb"><div class="acct">
    <div class="ach"><span>Week ${esc(String(wk || "-"))}${np ? ` · ${np} players` : ""}${basis ? " · " + esc(basis) : ""} · graded ${esc(A.graded || "-")}</span></div>
    <ol class="acl">${li}</ol>
    <p>The number = points that expert missed per player that week, in your leagues' scoring (smaller = better). &#10003; = lineups (Ratcliffe decides, Koerner and Vegas check) and P&#10003; = pickups and playoffs (Ratcliffe's rest of season decides, Clay's rest of season and Weeks 15-17 check); 2+ points apart = stop and talk.${Q && (Q.notes || []).length ? " Note: " + esc(Q.notes.join("; ")) : ""}</p>
    <p>Diamonds in the Rough grade, out of 100: value 30, your fit 25 (missing pieces, beats your weakest starter, depth), workload 15, playoffs 15, team record 5, path to the job 10; Out or Doubtful costs 10. &#128680; MUST = 10%+ over the man he'd replace (or fills a missing piece at grade 70+), at least half the sources agree, grade 60+, healthy - blinks and pushes to your phone. &#128293; HOT = grade 60+ or clears 10% without the sources behind it. &#128230; STASH = the starter ahead is fading or a coach talked up his role. &#128064; WATCH = not yet. Checked 4:40 AM, 1:40 PM, 7:40 PM PT${P.built ? " · last " + esc(P.built) : ""}. Talk it through before any claim.</p></div></div></details>`;
}
function nextKick(){ const ks = ((M && M.kicks) || []).map(x => new Date(Array.isArray(x) ? x[0] : x).getTime()).filter(t => t > Date.now()).sort((a, b) => a - b);
  if (!ks.length) return ""; const m = Math.round((ks[0] - Date.now()) / 6e4); const d = Math.floor(m / 1440), h = Math.floor(m % 1440 / 60), mi = m % 60;
  return (d ? d + "d " : "") + (h || d ? h + "h " : "") + mi + "m"; }

/* ---------- folds: closed by default, remembered per device ---------- */
const FOLDS = store.get("folds", {});
const fold = (id, title, cnt, body, hot) => `<details class="fold" data-fold="${id}"${FOLDS[id] ? " open" : ""}><summary>${title}${cnt !== "" && cnt !== undefined ? ` <span class="cnt${hot ? " hot" : ""}">${cnt}</span>` : ""}</summary><div class="fb">${body}</div></details>`;

/* Nov 5 v9 (Dom): the page-wide boards (Climb, On the line, ride, Who's left, Rooting guide, Next up) are gone - each
   league card now carries its own version, and the Rooting guide is dropped. */
function whenRank(w){ const m = /(Wed|Thu|Fri|Sat|Sun|Mon|Tue)\s+(\d+):(\d+)\s*(am|pm)/i.exec(w || ""); if (!m) return 9999;
  const d = {Wed: -1, Thu: 0, Fri: 1, Sat: 2, Sun: 3, Mon: 4, Tue: 5}[m[1].slice(0, 1).toUpperCase() + m[1].slice(1, 3).toLowerCase()];
  return d * 1440 + ((+m[2] % 12) + (/pm/i.test(m[4]) ? 12 : 0)) * 60 + (+m[3]); }

/* ---------- your moves ---------- */
function movesItems(k){ return ((MV && MV.items) || []).filter(x => (!k || BYPRINT[x.lg] === k || x.lg === DK[k]) && !MK["mvd:" + x.id]); }
function movesHtml(k){
  const xs = movesItems(k); if (!xs.length) return `<div class="empty">${k ? "Nothing decided for " + DK[k] + " this week." : "No decided moves on the list."}</div>`;
  const KC = {done: ["DONE", "g"], decide: ["TO DECIDE", "y"], watch: ["WATCH", "n"], act: ["ACT", "r"]};
  return xs.map(x => { const [lab, cls] = KC[x.kind] || ["NOTE", "n"]; const lk = BYPRINT[x.lg] || Object.keys(DK).find(q => DK[q] === x.lg);
    return `<div class="mv"><span class="k">${k ? "" : `<span class="lgtag" style="color:${LCOL[lk] || "var(--ink)"}">${esc(DK[lk] || x.lg)}</span> `}<span class="chip ${cls}">${lab}</span></span><span class="t">${esc(x.text)}${x.due ? ` <span class="mute">· ${esc(x.due)}</span>` : ""}</span><button type="button" class="x" data-mvx="${esc(x.id)}" aria-label="Remove this line">×</button></div>`; }).join("") +
    (k ? "" : `<p class="note">Your decided plan, kept by Claude${MV && MV.updated ? " · updated " + esc(MV.updated) : ""}. × hides a line on every device.</p>`);
}

/* ---------- Nov 5 v9 charts (Dom: "improve the graphics... super cool", "charts are very important") ---------- */
let GID = 0; const gid = () => "z" + (++GID);
const heatCol = (v) => { const t = Math.max(0, Math.min(1, (v - .25) / .5)); const a = [255, 107, 114], b = [247, 197, 49], c = [79, 208, 138];
  const m = t < .5 ? a.map((x, i) => x + (b[i] - x) * t * 2) : b.map((x, i) => x + (c[i] - x) * (t - .5) * 2); return `rgb(${m.map(Math.round).join(",")})`; };
/* area line chart: like lineChart, the first series gets a glowing gradient fill */
function areaChart(series, xlabels, h = 120, fmt = (v) => v){
  const W = 340, pl = 28, pr = 10, pt = 10, pb = 18, n = Math.max(2, xlabels.length), id = gid();
  const X = (i) => pl + (W - pl - pr) * (i / (n - 1)), Y = (v) => pt + (h - pt - pb) * (1 - v / 100);
  let g = `<defs><linearGradient id="${id}" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="${series[0].col}" stop-opacity=".55"/><stop offset="1" stop-color="${series[0].col}" stop-opacity="0"/></linearGradient>
    <filter id="${id}f" x="-20%" y="-50%" width="140%" height="200%"><feGaussianBlur stdDeviation="2.2"/></filter></defs>`;
  for (const v of [0, 25, 50, 75, 100]) g += `<line x1="${pl}" x2="${W - pr}" y1="${Y(v)}" y2="${Y(v)}" stroke="${v === 50 ? "#3A4A6E" : "#17233F"}" ${v === 50 ? 'stroke-dasharray="3 3"' : ""}/>` + (v % 50 === 0 ? `<text x="${pl - 5}" y="${Y(v) + 3}" font-size="8.5" text-anchor="end" fill="#8A93A6" font-family="IBM Plex Mono,monospace">${v}</text>` : "");
  const step = Math.max(1, Math.ceil(n / 6));
  xlabels.forEach((t, i) => { if ((i % step === 0 && n - 1 - i >= step / 2) || i === n - 1) g += `<text x="${X(i)}" y="${h - 4}" font-size="8" text-anchor="${i === n - 1 ? "end" : i === 0 ? "start" : "middle"}" fill="#8A93A6" font-family="Poppins,sans-serif">${esc(t)}</text>`; });
  series.forEach((s, si) => { const P = s.pts.filter(p => p[1] !== null && p[1] !== undefined && !isNaN(p[1])); if (!P.length) return;
    const line = P.map(p => X(p[0]).toFixed(1) + "," + Y(p[1]).toFixed(1)).join(" ");
    if (si === 0){ g += `<polygon points="${X(P[0][0]).toFixed(1)},${Y(0)} ${line} ${X(P[P.length - 1][0]).toFixed(1)},${Y(0)}" fill="url(#${id})"/>`;
      g += `<polyline points="${line}" fill="none" stroke="${s.col}" stroke-width="5" opacity=".45" filter="url(#${id}f)"/>`; }
    g += `<polyline points="${line}" fill="none" stroke="${s.col}" stroke-width="${s.w || 2}" ${s.dash ? `stroke-dasharray="${s.dash}"` : ""} stroke-linejoin="round" stroke-linecap="round"/>`;
    const L = P[P.length - 1]; g += `<circle cx="${X(L[0]).toFixed(1)}" cy="${Y(L[1]).toFixed(1)}" r="${si ? 2.6 : 4}" fill="${s.col}" stroke="#0B1222" stroke-width="1.2"/>`;
    if (si === 0) g += `<text x="${Math.min(W - pr - 2, X(L[0]) - 6).toFixed(1)}" y="${(Y(L[1]) - 8).toFixed(1)}" font-size="11" text-anchor="end" fill="#fff" font-family="Bebas Neue,Arial Narrow,sans-serif" letter-spacing=".04em">${esc(fmt(L[1]))}</text>`; });
  return `<svg viewBox="0 0 ${W} ${h}" role="img">${g}</svg>`;
}
/* the drawn road to the title: five rings (playoffs, round 1, semis, final, title), each filled to its chance, linked by
   tubes as thick as the chance of getting that far; likeliest opponent in each round under its ring */
function bracketChart(c, k){
  const b = c.base || {}, br = c.bracket || {}, col = HEX[k], id = gid();
  const st = [["PLAYOFFS", b.playoff, null], ["ROUND 1", b.playoff, (br.r1 || [])[0]], ["SEMIS", b.semis, (br.r2 || [])[0]], ["FINAL", b.final, (br.final || [])[0]], ["TITLE", b.title, null]];
  if (st.some(s => s[1] === undefined || s[1] === null)) return "";
  const W = 340, H = 146, cy = 54, R = 23, xs = st.map((_, i) => 34 + i * 68);
  let g = `<defs><filter id="${id}" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="3"/></filter>
    <linearGradient id="${id}t" gradientUnits="userSpaceOnUse" x1="0" x2="${W}" y1="0" y2="0"><stop offset="0" stop-color="${col}"/><stop offset="1" stop-color="#EFD23E"/></linearGradient></defs>`;
  for (let i = 0; i < 4; i++){ const w = Math.max(1.5, 14 * (st[i + 1][1] || 0) / Math.max(.01, st[0][1] || .01) ); 
    g += `<line x1="${xs[i] + R}" x2="${xs[i + 1] - R}" y1="${cy}" y2="${cy}" stroke="#1C2A48" stroke-width="14" stroke-linecap="round"/><line x1="${xs[i] + R}" x2="${xs[i + 1] - R}" y1="${cy}" y2="${cy}" stroke="url(#${id}t)" stroke-width="${w.toFixed(1)}" stroke-linecap="round" opacity=".9"/>`; }
  st.forEach(([lab, p, opp], i) => { const x = xs[i], a = Math.max(.001, Math.min(.999, p)), A = -Math.PI / 2 + a * 2 * Math.PI, last = i === 4, cc = last ? "#EFD23E" : col;
    const x1 = x + R * Math.cos(A), y1 = cy + R * Math.sin(A);
    g += `<circle cx="${x}" cy="${cy}" r="${R}" fill="#0E1628" stroke="#24304C" stroke-width="5"/>`;
    g += `<path d="M${x} ${cy - R} A${R} ${R} 0 ${a > .5 ? 1 : 0} 1 ${x1.toFixed(1)} ${y1.toFixed(1)}" fill="none" stroke="${cc}" stroke-width="5" stroke-linecap="round"/>`;
    if (last) g += `<path d="M${x - 7} ${cy - 12} h14 v5 a7 7 0 0 1 -14 0 z M${x - 2} ${cy - 1} h4 v4 h3 v3 h-10 v-3 h3 z" fill="#EFD23E" opacity=".9"/>`;
    g += `<text x="${x}" y="${cy + (last ? 18 : 5)}" text-anchor="middle" font-size="${last ? 11 : 15}" fill="#fff" font-family="Bebas Neue,Arial Narrow,sans-serif" letter-spacing=".03em">${pcs(p)}</text>`;
    g += `<text x="${x}" y="16" text-anchor="middle" font-size="8.5" font-weight="700" fill="${last ? "#EFD23E" : "#C9CFDB"}" font-family="Poppins,sans-serif" letter-spacing=".08em">${lab}</text>`;
    if (opp){ const nm = String(opp.team || ""); g += `<text x="${x}" y="${cy + R + 16}" text-anchor="middle" font-size="7.5" fill="#8A93A6" font-family="Poppins,sans-serif">likeliest</text><text x="${x}" y="${cy + R + 26}" text-anchor="middle" font-size="8" fill="#C9CFDB" font-family="Poppins,sans-serif" font-weight="600">${esc(nm.length > 13 ? nm.slice(0, 12) + "…" : nm)}</text><text x="${x}" y="${cy + R + 36}" text-anchor="middle" font-size="7.5" fill="#8A93A6" font-family="IBM Plex Mono,monospace">${pcs(opp.p)}</text>`; } });
  if (b.first || br.bye) g += `<text x="${xs[1]}" y="${cy + R + 48}" text-anchor="middle" font-size="7.5" fill="#EFD23E" font-family="Poppins,sans-serif">first-round bye ${pcs(br.bye ?? b.first)}</text>`;
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(`Playoffs ${pcs(b.playoff)}, semis ${pcs(b.semis)}, final ${pcs(b.final)}, title ${pcs(b.title)}`)}">${g}</svg>`;
}
/* where you finish: one bar per seed, playoff seeds in the league color, a gold cut line at the last playoff seat */
function seedChart(c, k){
  const s = (c.base || {}).seeds; if (!s || !s.length) return "";
  const N = Math.round((c.race || []).reduce((a, r) => a + (r.playoff || 0), 0)) || 6, W = 340, H = 112, pl = 6, pr = 6, base = 88, top = 26;
  const bw = (W - pl - pr) / s.length, mx = Math.max(...s, .01), id = gid(), best = s.indexOf(Math.max(...s));
  let g = `<defs><linearGradient id="${id}" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="${HEX[k]}"/><stop offset="1" stop-color="${HEX[k]}" stop-opacity=".35"/></linearGradient></defs>`;
  s.forEach((p, i) => { const x = pl + i * bw + 3, h = (base - top) * p / mx, y = base - h, inn = i < N;
    g += `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${(bw - 6).toFixed(1)}" height="${Math.max(1, h).toFixed(1)}" rx="2.5" fill="${inn ? `url(#${id})` : "#3A4664"}"${i === best ? ' stroke="#fff" stroke-width="1.2"' : ""}/>`;
    if (p >= .03) g += `<text x="${(x + (bw - 6) / 2).toFixed(1)}" y="${(y - 3).toFixed(1)}" text-anchor="middle" font-size="7.5" fill="#C9CFDB" font-family="IBM Plex Mono,monospace">${Math.round(p * 100)}</text>`;
    g += `<text x="${(x + (bw - 6) / 2).toFixed(1)}" y="${base + 11}" text-anchor="middle" font-size="8.5" fill="${inn ? "#EEF1F6" : "#6C7790"}" font-family="Bebas Neue,Arial Narrow,sans-serif">${i + 1}</text>`; });
  const cx = pl + N * bw; g += `<line x1="${cx.toFixed(1)}" x2="${cx.toFixed(1)}" y1="6" y2="${base + 2}" stroke="#EFD23E" stroke-width="1.4" stroke-dasharray="3 2"/><text x="${(cx - 4).toFixed(1)}" y="12" text-anchor="end" font-size="7.5" fill="#EFD23E" font-family="Poppins,sans-serif" font-weight="700" letter-spacing=".06em">PLAYOFF LINE</text>`;
  g += `<text x="${W / 2}" y="${H - 2}" text-anchor="middle" font-size="7.5" fill="#6C7790" font-family="Poppins,sans-serif">FINAL SEED · % OF SIMULATED SEASONS</text>`;
  return `<svg viewBox="0 0 ${W} ${H}" role="img">${g}</svg>`;
}
/* how many wins: histogram of simulated final win totals, the usual playoff cut marked */
function winsChart(c, k){
  const h = c.wins_hist; if (!h || !h.length) return ""; const tot = h.reduce((a, v) => a + v, 0) || 1;
  const lo = h.findIndex(v => v > 0), hi = h.length - 1 - [...h].reverse().findIndex(v => v > 0); if (lo < 0) return "";
  const cut = c.line && c.line.median, W = 340, H = 106, pl = 6, pr = 6, base = 84, top = 26, n = hi - lo + 1, bw = (W - pl - pr) / n, mx = Math.max(...h);
  let g = "";
  for (let w = lo; w <= hi; w++){ const p = h[w] / tot, x = pl + (w - lo) * bw + 3, ht = (base - top) * h[w] / mx, ok = cut !== undefined && w >= cut;
    g += `<rect x="${x.toFixed(1)}" y="${(base - ht).toFixed(1)}" width="${(bw - 6).toFixed(1)}" height="${Math.max(1, ht).toFixed(1)}" rx="2.5" fill="${ok ? HEX[k] : "#3A4664"}" opacity="${ok ? 1 : .9}"/>`;
    if (p >= .02) g += `<text x="${(x + (bw - 6) / 2).toFixed(1)}" y="${(base - ht - 3).toFixed(1)}" text-anchor="middle" font-size="7.5" fill="#C9CFDB" font-family="IBM Plex Mono,monospace">${Math.round(p * 100)}</text>`;
    g += `<text x="${(x + (bw - 6) / 2).toFixed(1)}" y="${base + 11}" text-anchor="middle" font-size="9" fill="#EEF1F6" font-family="Bebas Neue,Arial Narrow,sans-serif">${w}</text>`; }
  if (cut !== undefined && cut >= lo && cut <= hi){ const x = pl + (cut - lo) * bw; g += `<line x1="${x.toFixed(1)}" x2="${x.toFixed(1)}" y1="14" y2="${base + 2}" stroke="#EFD23E" stroke-width="1.4" stroke-dasharray="3 2"/><text x="${Math.min(x + 4, 150).toFixed(1)}" y="10" font-size="7.5" fill="#EFD23E" font-family="Poppins,sans-serif" font-weight="700" letter-spacing=".06em">USUAL CUT · ${cut} W${c.line.reach !== undefined ? " · YOU REACH IT " + pcs(c.line.reach) : ""}</text>`; }
  g += `<text x="${W / 2}" y="${H - 2}" text-anchor="middle" font-size="7.5" fill="#6C7790" font-family="Poppins,sans-serif">FINAL WINS · % OF SIMULATED SEASONS</text>`;
  return `<svg viewBox="0 0 ${W} ${H}" role="img">${g}</svg>`;
}
/* on the line: playoff odds now, if you win, if you lose, on one 0-100 track */
function swingChart(c, k){
  const sw = (c.swing || [])[0], now = (c.base || {}).playoff; if (!sw || now === undefined) return "";
  const W = 340, H = 70, X = (v) => 14 + (W - 28) * v, y = 34, id = gid();
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(`Playoff odds ${pc(now)} now, ${pc(sw.po_w)} with a win, ${pc(sw.po_l)} with a loss`)}"><defs><linearGradient id="${id}" x1="0" x2="1"><stop offset="0" stop-color="#FF6B72"/><stop offset="1" stop-color="#4FD08A"/></linearGradient></defs>
    <rect x="14" y="${y - 4}" width="${W - 28}" height="8" rx="4" fill="#1C2A48"/>
    <rect x="${X(sw.po_l).toFixed(1)}" y="${y - 4}" width="${Math.max(2, X(sw.po_w) - X(sw.po_l)).toFixed(1)}" height="8" rx="4" fill="url(#${id})"/>
    ${[0, .5, 1].map(v => `<text x="${X(v)}" y="${H - 4}" text-anchor="middle" font-size="7.5" fill="#6C7790" font-family="IBM Plex Mono,monospace">${v * 100}%</text>`).join("")}
    <circle cx="${X(sw.po_l).toFixed(1)}" cy="${y}" r="6" fill="#FF6B72" stroke="#0B1222" stroke-width="2"/><text x="${X(sw.po_l).toFixed(1)}" y="${y - 11}" text-anchor="middle" font-size="12" fill="#FF6B72" font-family="Bebas Neue,Arial Narrow,sans-serif">LOSE ${pc(sw.po_l)}</text>
    <circle cx="${X(sw.po_w).toFixed(1)}" cy="${y}" r="6" fill="#4FD08A" stroke="#0B1222" stroke-width="2"/><text x="${X(sw.po_w).toFixed(1)}" y="${y - 11}" text-anchor="middle" font-size="12" fill="#4FD08A" font-family="Bebas Neue,Arial Narrow,sans-serif">WIN ${pc(sw.po_w)}</text>
    <path d="M${X(now).toFixed(1)} ${y + 6} l-5 8 h10 z" fill="#fff"/><text x="${X(now).toFixed(1)}" y="${y + 24}" text-anchor="middle" font-size="8" fill="#fff" font-family="Poppins,sans-serif" font-weight="700">NOW ${pc(now)}</text></svg>`;
}
/* the road ahead: one glowing tile per remaining game, colored by your chance to win it */
function roadTiles(c, m){
  const g = (c.path && c.path.length ? c.path : Object.entries((m.viz || {}).weeks || {}).map(([wk, win]) => ({wk, win, opp: ""})));
  if (!g.length) return "";
  return `<div class="road">${g.map(x => { const nm = String(x.opp || ""); return `<div style="--hc:${heatCol(x.win)}" title="${esc(`Week ${x.wk} vs ${nm}: ${pc(x.win)}`)}"><span>WK ${esc(x.wk)}</span><b>${pc(x.win)}</b><em>${esc(nm.length > 11 ? nm.slice(0, 10) + "…" : nm)}</em></div>`; }).join("")}</div>`;
}
/* every expert, every starter: five thin bars per man - Yahoo, Ratcliffe, Koerner, Clay, Vegas - in this league's scoring */
function expertBars(L, m, k){
  const xp = (m.xp && m.xp.players) || {}, rows = [];
  const PMk = (M && M.pm && M.pm[L.key]) || {}, POk = (M && M.pmown && M.pmown[L.key]) || {};
  const ownOf = (p, i) => { const a = PMk[norm(p.name)]; return a && ((POk[norm(p.name)] || 0) & (1 << i)) && a[i] !== null && a[i] !== undefined ? +a[i] : null; };
  for (const p of L.players){ const v = xp[p.name] || {}; const vals = {y: +p.proj || null, r: v.r ?? null, k: null,   /* Nov 28 (Dom): Draft Sharks dropped */ c: v.c ?? null, v: v.v ?? null, o: ownOf(p, 6), b: ownOf(p, 4)};   /* Nov 28 (Dom): Dr. Roto and RotoBaller added - their own numbers only */   /* Nov 24: the k bar is Draft Sharks now (Koerner removed) */
    if ([vals.r, vals.k, vals.c].every(x => x === null)) continue; const ns = [vals.y, vals.r, vals.k, vals.c].filter(x => x !== null); rows.push({n: p.name, slot: p.slot, ...vals, sp: Math.max(...ns) - Math.min(...ns)}); }
  if (!rows.length) return "";
  const mx = Math.max(...rows.flatMap(r => [r.y, r.r, r.k, r.c, r.v, r.o, r.b]).filter(x => x !== null), 5), W = 340, rh = 64, nl = 104, bx = nl + 4, bwid = W - bx - 34;
  const S4 = [["y", "#EEF1F6", "Y"], ["r", HEX[k], "R"], ["o", "#4FD08A", "DR"], ["c", "#8A93A6", "C"], ["v", "#E0A84A", "V"], ["b", "#B48CFF", "RB"]];
  let g = "";
  rows.forEach((r, i) => { const y0 = 4 + i * rh;
    if (i % 2 === 0) g += `<rect x="0" y="${y0 - 2}" width="${W}" height="${rh}" fill="#ffffff" opacity=".025" rx="4"/>`;
    g += `<text x="4" y="${y0 + 11}" font-size="9.5" fill="#fff" font-family="Poppins,sans-serif" font-weight="600">${esc(r.n.length > 17 ? r.n.slice(0, 16) + "…" : r.n)}</text><text x="4" y="${y0 + 22}" font-size="7.5" fill="#8A93A6" font-family="Poppins,sans-serif">${esc(r.slot || "")}${r.sp >= 3 ? ' · <tspan fill="#EFD23E" font-weight="700">SPLIT ' + r.sp.toFixed(1) + "</tspan>" : ""}</text>`;
    S4.forEach(([s, col], j) => { const v = r[s]; if (v === null) return; const y = y0 + 1 + j * 8.6, w = Math.max(1.5, bwid * v / mx);
      g += `<rect x="${bx}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="5.6" rx="2.8" fill="${col}"/><text x="${(bx + w + 3).toFixed(1)}" y="${(y + 5.6).toFixed(1)}" font-size="7.4" fill="#C9CFDB" font-family="IBM Plex Mono,monospace">${v.toFixed(1)}</text>`; }); });
  return `<svg viewBox="0 0 ${W} ${rows.length * rh + 6}" role="img">${g}</svg><div class="key"><span><i style="border-color:#EEF1F6"></i>Yahoo</span><span><i style="border-color:${HEX[k]}"></i>Ratcliffe (leads)</span><span><i style="border-color:#8A93A6"></i>Clay</span><span><i style="border-color:#E0A84A"></i>Vegas</span><span><i style="border-color:#4FD08A"></i>Dr. Roto</span><span><i style="border-color:#B48CFF"></i>RotoBaller</span></div>`;
}
/* Nov 7 (Dom: "wherever there's a discrepancy maybe we should automatically list the players so we know what the hell is really
   going on"; trigger 5 points): when any source's chance to win this week sits 5+ points from the middle of the five, name the
   men behind it - each man's number from that source against the middle of the other sources, both sides, the biggest first. */
function whyDiffer(L, k){
  if (settled(L)) return "";
  const pm = (M && M.pm && M.pm[L.key]) || {}, S5 = [["y", "Yahoo"], ["v", "Vegas"], ["r", "Ratcliffe"], ["c", "Clay"]];
  const ch = Object.fromEntries(S5.map(([s]) => [s, chance(L, s)])), med = (a) => { const b = a.filter(x => x !== null && !isNaN(x)).sort((x, y) => x - y); return b.length ? (b.length % 2 ? b[(b.length - 1) / 2] : (b[b.length / 2 - 1] + b[b.length / 2]) / 2) : null; };
  const mid = med(Object.values(ch)), out = [];
  for (const [s, nm] of S5){
    if (ch[s] === null || ch[s] === undefined || isNaN(ch[s]) || mid === null) continue;   /* Nov 24: a source that hasn't posted is no split */
    const gap = ch[s] - mid; if (Math.abs(gap) < 5) continue;
    const rows = [];
    for (const [list, mine] of [[L.players, true], [L.oppPlayers, false]]) for (const p of list){
      if (isDone(p) || isOut(p)) continue;
      const mv = manFinal(p, s, pm), others = med(S5.filter(([o]) => o !== s).map(([o]) => manFinal(p, o, pm)));
      if (others === null) continue; const d = mv - others, push = mine ? d : -d;   /* push > 0 helps you on this source */
      if (Math.abs(d) >= 1 && Math.sign(push) === Math.sign(gap)) rows.push({p, mine, mv, others, push});
    }
    rows.sort((a, b) => Math.abs(b.push) - Math.abs(a.push));
    if (!rows.length) continue;
    out.push(`<div class="wd"><div class="wh"><b class="${gap > 0 ? "up" : "dn"}">${nm} ${gap > 0 ? "higher" : "lower"}</b> <span>${ch[s]}% vs the others' ~${Math.round(mid)}%</span></div>` +
      rows.slice(0, 3).map(x => `<div class="wr"><span class="wn">${esc(x.p.name)} <em>${x.mine ? "yours" : "opp"}</em></span><span class="wv">${nm.slice(0, 3).toUpperCase()} <b>${f1(x.mv)}</b> · others ${f1(x.others)}</span></div>`).join("") + `</div>`);
  }
  return out.length ? `<div class="sub">Why they differ</div>${out.join("")}<p class="note">Shown when a source is 5+ points from the middle of the five. Each man: that source's points against the middle of the other four, ${DK[k]} scoring.</p>` : "";
}
/* Nov 7 (Dom: "it's gonna let us know if there's a disagreement ... compare it and talk about it"): Vegas against Ratcliffe on
   every man the cards cover. Props run low on touchdowns, so each Vegas number is first lifted by this league's typical
   Vegas-to-Ratcliffe ratio; a man is flagged when the lifted number still differs from Ratcliffe by 25%+ and 2+ points. */
function vegHtml(L, m, k, yv){
  const xp = (m.xp && m.xp.players) || {}, both = Object.entries(xp).filter(([n, v]) => v && v.v != null && v.r != null && v.r > 1 && !v.out && v.pos !== "K");
  if (!both.length) return "";
  const rat = both.map(([, v]) => v.v / v.r).sort((a, b) => a - b), med = rat[Math.floor(rat.length / 2)] || 1;
  const rows = both.map(([n, v]) => { const adj = v.v / med, d = adj - v.r; return {n, v, adj, d, pct: d / v.r}; })
    .filter(x => Math.abs(x.d) >= 2 && Math.abs(x.pct) >= .25).sort((a, b) => Math.abs(b.d) - Math.abs(a.d)).slice(0, 8);
  const gapTxt = (v) => v.vrk ? `Vegas #${v.vrk}${v.vgap ? ` (${v.vgap > 0 ? "+" : ""}${v.vgap} vs experts)` : ""}` : "";
  return `<div class="sub">Vegas vs Ratcliffe${yv != null ? ` · Vegas needle ${yv}%` : ""}</div>` + (rows.length ? rows.map(x => `<div class="mv"><span class="k ${x.d > 0 ? "up" : "dn"}">${x.d > 0 ? "▲ HIGHER" : "▼ LOWER"}</span><span class="t">${esc(x.n)} <span class="mute">${esc(x.v.why || "")} · ${esc(gapTxt(x.v))}</span></span><span class="num">R ${f1(x.v.r)} · V ${f1(x.v.v)}</span></div>`).join("")
    : `<p class="note">No big disagreements: Vegas and Ratcliffe line up on every man the cards cover.</p>`) +
    `<p class="note">Across your men Vegas runs ${Math.abs(Math.round((med - 1) * 100)) < 2 ? "even with" : "about " + Math.abs(Math.round((med - 1) * 100)) + "% " + (med > 1 ? "above" : "below")} Ratcliffe in ${DK[k]} scoring, so each Vegas number is evened out by that before comparing; kickers use the site's own points. Flag = 25%+ and 2+ points apart. Talk it through - Ratcliffe still leads.</p>`;
}
/* who's been closest: season average points missed per man, shortest bar wins */
function accBars(){
  const acc = (M && M.acc && M.acc.src) || {}, rows = Object.entries(acc).filter(([s]) => s !== "koerner").map(([s, wk]) => {   /* Nov 24 (Dom): Koerner removed */ const ws = Object.values(wk); const n = ws.reduce((a, v) => a + (v[1] || 1), 0);
    return {s, avg: ws.reduce((a, v) => a + v[0] * (v[1] || 1), 0) / (n || 1), wks: ws.length, men: n}; }).sort((a, b) => a.avg - b.avg);
  if (!rows.length) return ""; const W = 340, rh = 22, lo = Math.floor(Math.min(...rows.map(r => r.avg)) - 1), hi = Math.ceil(Math.max(...rows.map(r => r.avg)) + .3), X = (v) => 86 + (W - 130) * (v - lo) / (hi - lo);
  const NM = {yahoo: "Yahoo", gotham: "Gotham", ratcliffe: "Ratcliffe", koerner: "Koerner", clay: "Clay", vegas: "Vegas", sleeper: "Sleeper"};
  return `<svg viewBox="0 0 ${W} ${rows.length * rh + 16}" role="img">${rows.map((r, i) => { const y = 4 + i * rh, best = i === 0;
    return `<text x="4" y="${y + 12}" font-size="10" fill="${best ? "#EFD23E" : "#EEF1F6"}" font-family="Poppins,sans-serif" font-weight="600">${esc(NM[r.s] || r.s)}</text>
      <rect x="86" y="${y + 3}" width="${(X(r.avg) - 86).toFixed(1)}" height="11" rx="5.5" fill="${best ? "#EFD23E" : "#3F5785"}"/>
      <text x="${(X(r.avg) + 5).toFixed(1)}" y="${y + 12}" font-size="9" fill="#C9CFDB" font-family="IBM Plex Mono,monospace">${r.avg.toFixed(2)} <tspan fill="#6C7790">· ${r.wks} wk${r.wks > 1 ? "s" : ""}</tspan></text>`; }).join("")}
    <text x="86" y="${rows.length * rh + 13}" font-size="7.5" fill="#6C7790" font-family="Poppins,sans-serif">POINTS MISSED PER MAN · SHORTER = CLOSER</text></svg>`;
}
/* who's left in this league, by kickoff */
function leftHere(L){
  const rows = [...L.players.filter(p => !isDone(p) && !isOut(p)).map(p => ({p, me: true})), ...L.oppPlayers.filter(p => !isDone(p) && !isOut(p)).map(p => ({p, me: false}))];
  if (!rows.length) return `<div class="empty">Nobody left to play.</div>`;
  const by = {}; for (const r of rows){ const w = isLive(r.p) ? "Playing now" : (r.p.when || "Time unknown"); (by[w] = by[w] || []).push(r); }
  return Object.keys(by).sort((a, b) => (a === "Playing now" ? -1 : 0) - (b === "Playing now" ? -1 : 0) || whenRank(a) - whenRank(b)).map(w => `<div class="sub">${esc(w)}</div><div class="lh">${by[w].map(r => `<span class="${r.me ? "me" : "op"}">${esc(r.p.name)} <em>${f1(manFinal(r.p, "y"))}</em></span>`).join("")}</div>`).join("") + `<p class="note">Bright = yours, dim = the opponent's. Number = Yahoo's projected final.</p>`;
}

/* ---------- a league card ---------- */
/* ---------- Nov 8 (Dom): the played strip + box score ----------
   Strip: every starter in lineup order, labeled with his position. Dark green = done, light green blinking neon = playing now,
   gray = not played yet. Tap the strip: the box score for both teams - starters and bench - with each man's stat line, Yahoo
   points (league scoring) and his projection (Yahoo, Ratcliffe where the meter has him). Your bench is flagged when a man
   there is projected 2+ points over the starter at his position (before lock) or outscored him by 2+ (after). */
const SLOTLAB = (s) => ({"W/R/T": "FLEX", "Q/W/R/T": "SFLX", "SUPER": "SFLX", "W/R": "W/R", "DEF": "DEF"})[s] || s || "?";
const bxNorm = (n) => String(n || "").toLowerCase().replace(/ (jr|sr|ii|iii|iv)\.?$/, "").replace(/[^a-z]/g, "");
function bxState(r, L){
  const all = [...(L.players || []), ...(L.oppPlayers || [])], n = bxNorm(r.name);
  const st = all.find(p => bxNorm(p.name) === n);
  if (st) return {g: isStarter(st) ? dotState(st) : isLive(st) ? "live" : isDone(st) ? "done" : "pre", when: st.when || r.when || "", pts: started(st) ? pts(st) : (r.pts || 0), starter: st};
  const tm = String(r.tm || "").toUpperCase();
  for (const LL of (S.leagues || [])) for (const p of [...(LL.players || []), ...(LL.oppPlayers || [])])
    if (String(p.tm || "").toUpperCase() === tm && (isLive(p) || isDone(p))) return {g: isLive(p) ? "live" : "done", when: p.when, pts: r.pts || 0};
  return {g: r.gs === "final" || r.gs === "bye" ? "done" : r.gs === "live" ? "live" : "pre", when: r.when || "", pts: r.pts || 0};
}
/* Nov 8 (Dom): your score is colored by Yahoo's chance to win this week - green 55%+, soft amber 45-55%, red under 45% -
   and blinks while any of your starters is on the field */
const scoreCls = (L) => { const c = chance(L, "y"); if (c === null || c === undefined || isNaN(c)) return "";
  return "sc-" + (c >= 55 ? "g" : c >= 45 ? "a" : "r") + ((L.players || []).some(isLive) ? " sc-live" : ""); };
function boxHtml(k, L){
  const B = L.box && L.box.me && L.box.op ? L.box : null;
  const fallback = (list) => list.map(p => ({slot: p.slot, name: p.name, tm: p.tm, pos: "", status: p.status, pts: p.actual, line: "", yp: p.proj, rp: null, gs: "", when: p.when}));
  const sides = B ? {me: B.me, op: B.op} : {me: fallback(L.players || []), op: fallback(L.oppPlayers || [])};
  const isBench = (r) => /^(BN|IR)/.test(r.slot || "");
  /* Nov 10 (Dom): the same player light beside every name in the box score */
  const lightOf = (r, s) => ringState({name: r.name, status: r.status, proj: r.yp === null || r.yp === undefined ? 1 : r.yp, slot: r.slot,
    when: /bye/i.test(r.when || "") || r.gs === "bye" ? "Bye" : s.g === "live" ? "In progress" : s.g === "done" ? "Final" : (r.when || "")}, k);
  const blocks = (rows) => rows.filter(r => !isBench(r)).map(r => { const s = bxState(r, L), lt = lightOf(r, s);
    const wx = s.g === "pre" ? wxMk(r.tm, r.pos || r.slot) : null;
    return `<i class="bk lt-${lt}${wx ? " wx-" + wx.lv : ""}" title="${esc(r.name)} · ${esc(STW[lt] || "")} · ${esc(s.when)}${wx ? " · weather: " + esc(wx.txt) : ""}">${esc(SLOTLAB(r.slot))}</i>`; }).join("");
  const fid = "bx-" + SLUG[k], open = !!FOLDS[fid];
  /* bench flags, your side only */
  const flags = {};
  if (B){ const st = sides.me.filter(r => !isBench(r) && r.slot !== "IR"), bn = sides.me.filter(r => r.slot === "BN");
    for (const b of bn){ const sb = bxState(b, L); const same = st.filter(s => (s.pos || "") === (b.pos || "") && b.pos); if (!same.length) continue;
      if (sb.g === "pre"){ const pre = same.filter(s => bxState(s, L).g === "pre" && s.yp !== null && s.yp !== undefined);
        if (b.yp !== null && b.yp !== undefined && pre.length){ const w = pre.reduce((a, c) => c.yp < a.yp ? c : a); const d = b.yp - w.yp;
          if (d >= 2) flags[b.name] = {c: "y", t: `Projected ${d.toFixed(1)} more than ${w.name} (${SLOTLAB(w.slot)}) · swap before ${sb.when}`}; } }
      else if (sb.g === "done"){ const dn = same.filter(s => bxState(s, L).g === "done");
        if (dn.length){ const w = dn.reduce((a, c) => bxState(c, L).pts < bxState(a, L).pts ? c : a); const d = sb.pts - bxState(w, L).pts;
          if (d >= 2) flags[b.name] = {c: "r", t: `Outscored ${w.name} (${SLOTLAB(w.slot)}) by ${d.toFixed(1)} · left on the bench`}; } } } }
  const row = (r, mine) => { const s = bxState(r, L), f = mine ? flags[r.name] : null, gotPts = s.g !== "pre", wxR = s.g === "pre" ? wxMk(r.tm, r.pos || r.slot) : null;
    const proj = [r.yp !== null && r.yp !== undefined ? `Yahoo ${f1(r.yp)}` : "", r.rp !== null && r.rp !== undefined ? `Ratcliffe ${f1(r.rp)}` : ""].filter(Boolean).join(" · ") || "no projection";
    const vs = gotPts && r.yp !== null && r.yp !== undefined && s.g === "done" ? ` <em class="${s.pts - r.yp >= 0 ? "up" : "dn"}">${sgn(s.pts - r.yp)}</em>` : "";
    return `<div class="bxr${f ? " fl " + f.c : ""}"><div class="bx1"><i class="bk sm ${s.g}">${esc(SLOTLAB(r.slot))}</i>
      <span class="nm"><i class="ldot ${lightOf(r, s)}" title="${esc(STW[lightOf(r, s)] || "")}"></i><b>${esc(r.name)}</b> <span class="mute">${esc(r.tm || "")}${r.pos && r.pos !== r.slot ? " " + esc(r.pos) : ""}</span>${r.status ? ` <span class="chip r">${esc(r.status)}</span>` : ""}${wxTag(wxR)}</span>
      <span class="pt">${gotPts ? f1(s.pts) : "–"}${vs}</span></div>
      <div class="bx2"><span>${esc(s.g === "live" ? (/^(In progress|Playing)$/i.test(s.when || "") ? "Playing" : "Playing · " + s.when) : s.g === "done" ? (s.when && !/^Final$/i.test(s.when) ? s.when : "Final") : s.when)}</span><span>${proj}</span></div>
      ${r.line ? `<div class="bx3">${esc(r.line)}</div>` : gotPts && B && s.pts ? `<div class="bx3 mute">No stat line in the last Yahoo API read.</div>` : ""}
      ${wxLine(wxR)}${f ? `<div class="bxf">${esc(f.t)}</div>` : ""}</div>`; };
  const team = (rows, name, mine) => { const st = rows.filter(r => !isBench(r)), bn = rows.filter(isBench);
    const tot = st.reduce((a, r) => a + (bxState(r, L).g !== "pre" ? bxState(r, L).pts : 0), 0), ytot = st.reduce((a, r) => a + (+r.yp || 0), 0);
    return `<div class="bxt"><div class="bxh"><b>${esc(name)}</b><span>${f1(tot)} pts · Yahoo proj ${f1(ytot)}</span></div>
      <div class="sub">Starters</div>${st.map(r => row(r, mine)).join("")}
      ${bn.length ? `<div class="sub">Bench${mine && Object.keys(flags).length ? ` · <span class="hot">${Object.keys(flags).length} flagged</span>` : ""}</div>${bn.map(r => row(r, mine)).join("")}` : B ? "" : `<p class="note">Bench and stat lines come with the next Dispatch build.</p>`}</div>`; };
  const nfl = Object.keys(flags).length;
  return `<details class="bxd" data-fold="${fid}"${open ? " open" : ""}><summary aria-label="Box score for both teams">
      <div class="pr"><span class="who">YOU</span><div class="blks">${blocks(sides.me)}</div></div>
      <div class="pr"><span class="who op">OPP</span><div class="blks">${blocks(sides.op)}</div></div>
      <div class="pkey"><span><i class="bk sm lt-ok"></i>To play</span><span><i class="bk sm lt-live"></i>Playing</span><span><i class="bk sm lt-done"></i>Done</span><span><i class="bk sm lt-trbl"></i>Q / D</span><span><i class="bk sm lt-out"></i>Out</span><span><i class="bk sm lt-bye"></i>Bye</span><span><i class="bk sm lt-empty"></i>Empty</span><span><i class="bk sm lt-swap"></i>Swap?</span>${nfl ? `<span class="hot">${nfl} bench flag${nfl > 1 ? "s" : ""}</span>` : ""}<b>Box score ${open ? "▴" : "▾"}</b></div></summary>
    <div class="bxb">${team(sides.me, L.team || "Dark Knight", true)}${team(sides.op, L.opp || "Opponent", false)}
      <p class="note">Points: Yahoo, league scoring${B ? `, Yahoo API read ${esc(B.read || "")}` : ""}. Projections: Yahoo's weekly projection (league scoring) and Ratcliffe's where the meter has him. Live status follows the latest Yahoo read.</p></div></details>`;
}
function card(k){
  const L = lgS(k); if (!L) return "";
  const m = lgM(k), c = m.champ || {}, pm = (M && M.pm && M.pm[k]) || {};
  const me = score(L.players), op = score(L.oppPlayers), F = finals(L), done = settled(L), prev = prevEntry(), pv = prev && prev.lg[k];
  const meL = leftOf(L.players), opL = leftOf(L.oppPlayers);
  /* what it takes */
  let takes = "";
  if (!done){ const need = F.op - me, rest = meL.reduce((a, p) => a + Math.max(0, manFinal(p, "y") - pts(p)), 0);
    const top = meL.slice().sort((a, b) => manFinal(b, "y") - manFinal(a, "y"))[0];
    takes = `<div class="takes">To pass the opponent's projected <b>${f1(F.op)}</b> you need <b>${f1(Math.max(0, need))}</b> more from ${meL.length} men left (Yahoo projects ${f1(rest)}).`;
    if (top && need > 0){ const others = rest - Math.max(0, manFinal(top, "y") - pts(top)), be = need - others + pts(top);
      takes += be <= 0 ? ` If the rest hit their numbers you win even if <b>${esc(top.name)}</b> scores nothing (Yahoo has him at ${f1(manFinal(top, "y"))}).` : ` Breakeven: if the rest hit their numbers, <b>${esc(top.name)}</b> has to score <b>${f1(be)}</b> (Yahoo has him at ${f1(manFinal(top, "y"))}).`; }
    takes += `</div>`; }
  /* empty seats: a starter who can't score */
  const seats = emptySeats(L);
  const seatHtml = seats.length ? `<div class="seat"><div class="h">EMPTY SEAT</div>${seats.map(p => `<div><b>${esc(p.slot)} ${esc(p.name)}</b> ${p.status ? `<span class="chip r">${esc(p.status)}</span>` : ""} · Yahoo ${f1(p.proj)} · locks ${esc(p.when || "?")}</div>`).join("")}</div>` : "";
  /* the four needles with their move since the last read */
  const xr = [["y", "YAHOO"], ["v", "VEGAS"], ["r", "RATCLIFFE"], ["c", "CLAY"]].map(([s, lab]) => { const v = chance(L, s), p0 = pv ? pv[s] : null;
    const mv = p0 === null || p0 === undefined || p0 === v ? "" : `<em class="${v > p0 ? "up" : "dn"}">${v > p0 ? "▲" : "▼"}${Math.abs(v - p0)}</em>`; return v === null ? `<div><b>–</b><span>${lab}</span> <em class="z">not posted</em></div>` : `<div><b>${wp2(v)}%</b><span>${lab}</span> ${mv}</div>`; }).join("");
  const ys = [chance(L, "y"), chance(L, "r"), chance(L, "d"), chance(L, "c")].filter(v => v !== null && !isNaN(v)), yv = chance(L, "v"), split = Math.max(...ys) - Math.min(...ys);
  const anyStart = [...L.players, ...L.oppPlayers].some(started);
  const splitHtml = split >= 20 && opL.length + meL.length > 0 ? `<div class="warn">The sources split by ${split} points on this game${anyStart ? "" : " - check why before kickoff"}.</div>` : "";
  /* points since the last read */
  let since = "";
  if (pv){ const dm = me - pv.me, dop = op - pv.op, moved = [];
    if (pv.pl) for (const [side, list] of [["you", L.players], ["opp", L.oppPlayers]]) for (const p of list){ const was = pv.pl[p.name]; if (was === undefined) continue; const d = pts(p) - was; if (Math.abs(d) >= .5) moved.push({n: p.name, d, side}); }
    moved.sort((a, b) => Math.abs(b.d) - Math.abs(a.d));
    since = `<div class="sub">Since last read · ${sgn(dm)} / ${sgn(dop)}</div>` + (`<div class="takes">Since the ${esc(ptTime(prev.t))} read: you <b class="${dm >= 0 ? "up" : "dn"}">${sgn(dm)}</b> · opponent <b>${sgn(dop)}</b> · net <b class="${dm - dop >= 0 ? "up" : "dn"}">${sgn(dm - dop)}</b> (Yahoo live scores).</div>` +
      (moved.length ? `<div class="sub">Who moved</div>` + moved.map(x => `<div class="mv"><span class="k">${x.side === "you" ? "You" : '<span class="mute">Opp</span>'}</span><span class="t">${esc(x.n)}</span><span class="num ${x.d >= 0 ? "up" : "dn"}">${sgn(x.d)}</span></div>`).join("") : `<p class="note">Nobody moved half a point or more.</p>`)); }
  /* read-by-read chance */
  const es = trailEntries().filter(e => e.w === S.week && e.lg[k]);
  const rbr = es.length >= 2 ? `<div class="chartbox"><div class="ct">Today's ride · chance to win this week, read by read</div>${areaChart([["y", HEX[k], ""], ["r", "#EEF1F6", ""], ["d", "#C9CFDB", "4 3"], ["c", "#8A93A6", "2 3"], ["v", "#E0A84A", "1 2"]].map(([s, col, dash]) => ({col, dash, w: s === "y" ? 2.6 : 1.4, pts: es.map((e, i) => [i, e.lg[k][s]])})), es.map(e => PT(e.t, {weekday: "short", hour: "numeric"}).replace(" ", "")), 130, v => Math.round(v) + "%")}
      <div class="key"><span><i style="border-color:${HEX[k]}"></i>Yahoo</span><span><i style="border-color:#EEF1F6"></i>Ratcliffe</span><span><i class="dot" style="border-color:#C9CFDB"></i>Draft Sharks</span><span><i class="dot" style="border-color:#8A93A6"></i>Clay</span><span><i class="dot" style="border-color:#E0A84A"></i>Vegas</span></div></div>` : "";
  const rng = m.viz && m.viz.scores ? `<div class="chartbox"><div class="ct">Score range · simulator</div>${rangeChart(m.viz.scores, {me, op})}<p class="note">Bar = the middle 80% of ${esc(m.sim ? (m.sim.sims || "").toLocaleString() : "")} simulated games, tick = the median final. ${esc(m.viz.run || "")}.</p></div>` : "";
  /* played bar */
  const bar = (list) => list.map(p => `<i class="${isLive(p) ? "on" : isDone(p) ? "done" : ""}"></i>`).join("");
  const scoreHtml = `<div class="score"><div class="side"><span>${esc(L.team || "Dark Knight")}</span><div class="big ${scoreCls(L)}" title="${chance(L, "y")}% chance to win this week (Yahoo)">${f1(me)}</div></div>
      <div class="mid">${done ? `<div class="vd" style="color:${me >= op ? "var(--up)" : "var(--dn)"}">${verdict(me - op)}</div><small>FINAL · ${sgn(me - op)}</small>` : `<div class="vd">${esc(L.state || "")}</div><small>${meL.length} / ${opL.length} left</small>`}</div>
      <div class="side r"><span>${esc(L.opp)}</span><div class="big" style="color:var(--ink2)">${f1(op)}</div></div></div>
    <div class="proj"><span>Yahoo proj ${f1(F.me)}</span><span>Yahoo proj ${f1(F.op)}</span></div>
    ${boxHtml(k, L)}`;

  /* road to the championship */
  const mvs = (c.moves || []).filter(x => shown(moveId(k, x), sigMove(x)));
  const calls = (c.calls || []).filter(x => shown(callId(k, x), sigCall(x)));
  const trades = (c.trades || []).filter(x => shown(tradeId(k, x), sigTrade(x)));
  const b = c.base || {};
  const road = `<p class="note">${esc(c.rec_now || m.rec || "")} · ${c.stand_now ? "standing " + c.stand_now : ""}${b.wins ? " · " + b.wins.toFixed(1) + " expected wins" : ""}${b.seed ? " · likeliest seed " + b.seed : ""}. Season odds from ${esc(c.note ? "the championship simulator" : "the simulator")}, built ${esc(c.built || "")}.</p>
    <div class="sub">Pickups tested (${mvs.length})</div>${mvs.length ? mvs.map(x => `<div class="pk"><b>Add ${esc(x.add)}</b> (${esc(x.pos || "")} ${esc(x.nfl || "")}, ${esc(x.acq || "")}) · drop ${esc(x.drop)}: playoff odds <b class="${x.d_playoff >= 0 ? "up" : "dn"}">${sgn(x.d_playoff * 100)} pts</b>, title ${sgn((x.d_title || 0) * 100)} pts, ${sgn(x.d_wins || 0, 2)} wins.<br><span class="mute">${esc(x.drop)} ${esc(x.drop_role || "")}${x.block && x.block.rival ? " · blocks " + esc(x.block.rival) : ""}</span></div>`).join("") : `<p class="note">Nothing tested clears the bar right now.</p>`}
    ${(c.not_worth || []).length ? `<p class="note">${c.not_worth.length} other adds tested and not worth it (under half a point of playoff odds).</p>` : ""}
    <div class="sub">Injury calls (${calls.length})</div>${calls.length ? calls.map(x => { const best = (x.options || [])[0];
      return `<div class="pk"><b>${esc(x.starter)}</b> <span class="chip ${/^(O|D)$/.test(x.status) ? "r" : "y"}">${esc(x.status)}</span> locks ${esc(x.locks)}: this week ${pc(x.week_now)} with him, ${pc(x.week_if_out)} if out${best ? `; best fill <b>${esc(best.add)}</b> for ${esc(best.drop)} (${sgn((best.d_week || 0) * 100)} this week)` : ""}. Season playoff odds if he sits: ${pc(x.if_out && x.if_out.playoff)}.</div>`; }).join("") : `<p class="note">No starter on the injury report.</p>`}
    <div class="sub">Trades screened (${trades.length} of ${c.trades_screened || 0})</div>${trades.length ? trades.map(x => `<div class="pk">Give <b>${esc((x.give || []).join(" + "))}</b> for <b>${esc(x.get)}</b>: playoff odds ${sgn(x.d_playoff * 100)} pts, title ${sgn((x.d_title || 0) * 100)} pts.</div>`).join("") : `<p class="note">${esc(c.trade_rules || "No trade clears both sides.")}</p>`}
    ${(c.worth || []).length ? `<div class="sub">What your bench is for</div>` + c.worth.map(x => `<div class="pk"><b>${esc(x.name)}</b> ${esc(x.pos)}: ${esc(x.role)}. Dropping him would ${(x.d_playoff || 0) < -.0005 ? "cost " + Math.abs(x.d_playoff * 100).toFixed(1) + " pts of" : (x.d_playoff || 0) > .0005 ? "add " + (x.d_playoff * 100).toFixed(1) + " pts to" : "barely move"} playoff odds.</div>`).join("") : ""}`;
  const roadCnt = `${mvs.length} pickups · ${calls.length} injury · ${trades.length} trades`;

  /* season analytics */
  const hist = (m.sim_hist || []).map(h => [h[0], h[2]]);
  const acc = (M && M.acc && M.acc.src) || {};
  const accRows = Object.entries(acc).map(([s, wk]) => { const ws = Object.entries(wk); const last = ws[ws.length - 1]; const avg = ws.reduce((a, [, v]) => a + v[0], 0) / (ws.length || 1);
    return [s, last ? last[0] : "", last ? last[1][0] : null, avg, ws.length]; }).sort((a, b) => a[3] - b[3]);
  const byes = {}; for (const r of ((M && M.rosters && M.rosters.t && M.rosters.t[DKP[k]]) || [])){ const wk = (M.byes || {})[r[3]]; if (wk) for (const w of wk) if (w >= (S.week || 0)) (byes[w] = byes[w] || []).push(r[0]); }
  const sw0 = (c.swing || [])[0], sw1 = (c.swing || [])[1];
  const picture = `${bracketChart(c, k) ? `<div class="chartbox"><div class="ct">The bracket · your road to the title</div>${bracketChart(c, k)}<p class="note">Each ring fills to your chance of getting that far; the gold tube thins as the odds drop. Under each round: the opponent you're likeliest to meet there, and how often. ${esc(c.note || "")}.</p></div>` : ""}
    ${seedChart(c, k) ? `<div class="chartbox"><div class="ct">Where you finish</div>${seedChart(c, k)}</div>` : ""}
    ${winsChart(c, k) ? `<div class="chartbox"><div class="ct">How many wins</div>${winsChart(c, k)}</div>` : ""}
    ${(c.race || []).length ? `<div class="sub">The race</div><div class="scroll"><table class="tbl"><tr><th>Team</th><th>Record</th><th>Playoffs</th><th>Title</th></tr>${c.race.map(r => `<tr class="${r.me ? "me" : ""}"><td>${esc(r.team)}</td><td>${esc(r.rec)}</td><td>${pcs(r.playoff)}</td><td>${pcs(r.title)}</td></tr>`).join("")}</table></div>` : ""}`;
  /* Nov 22 (Dom): the "Season odds" fold is gone - its playoff-odds-over-time chart repeated Playoff picture; the road ahead, next game and byes moved into Playoff picture */
  const season = `
    <div class="chartbox"><div class="ct">The road ahead · chance to win each game</div>${roadTiles(c, m)}${b.wins ? `<p class="note">${b.wins.toFixed(1)} expected wins${b.seed ? " · likeliest seed " + b.seed : ""}.</p>` : ""}</div>
    ${sw1 ? `<div class="sub">Week ${sw1.wk} next up</div><div class="pk">vs ${esc(sw1.opp)}: ${pc(sw1.win)} chance to win that game · playoff odds <span class="up">${pc(sw1.po_w)}</span> with a win, <span class="dn">${pc(sw1.po_l)}</span> with a loss.</div>` : ""}
    ${Object.keys(byes).length ? `<div class="sub">Byes ahead</div>${Object.entries(byes).sort((a, b) => a[0] - b[0]).map(([w, ns]) => `<div class="mv"><span class="k">Wk ${w}</span><span class="t">${esc(ns.join(", "))}</span></div>`).join("")}` : ""}`;

  /* expert cards */
  const xp = (m.xp && m.xp.players) || {};
  const xpc = Object.entries(xp).filter(([n, v]) => v && (v.r !== undefined || v.k !== undefined)).map(([n, v]) => { const ns = [v.r, v.k, v.c].filter(x => x !== null && x !== undefined); const sp = ns.length ? Math.max(...ns) - Math.min(...ns) : 0;
    return {n, v, sp}; }).filter((x, i, arr) => arr.findIndex(y => y.v.pos === x.v.pos && y.v.r === x.v.r && y.v.k === x.v.k && y.v.c === x.v.c) === i).sort((a, b) => b.sp - a.sp);
  const eb = expertBars(L, m, k);
  const experts = (eb ? `<div class="chartbox"><div class="ct">Your starters · every expert · ${DK[k]} scoring</div>${eb}</div>` : "") + (accBars() ? `<div class="chartbox"><div class="ct">Who's been closest</div>${accBars()}</div>` : "") + (xpc.length ? `<div class="sub">Every player the experts cover</div><div class="xpc">${xpc.map(({n, v, sp}) => `<div class="c${sp >= 3 ? " split" : ""}"><b>${esc(n)}</b><div class="why">${esc(v.pos || "")} · ${esc(v.why || "")}${sp >= 3 ? " · split " + sp.toFixed(1) : ""}</div>
      <div class="ns"><span>R ${f1(v.r)}</span>${v.k !== null && v.k !== undefined ? `<span>K ${f1(v.k)}</span>` : ""}<span>C ${f1(v.c)}</span><span title="${v.vrk ? "Vegas rank " + v.vrk + (v.vgap ? " (" + (v.vgap > 0 ? "+" : "") + v.vgap + " vs experts)" : "") : "no Vegas prop"}">V ${f1(v.v)}</span><span title="Draft Sharks (free page, converted to ${DK[k]} scoring with Clay's volume - approximate): this week; weeks-ahead average ${f1(v.dr)}">DS ${f1(v.d)}</span>${(v.rk || {}).Orginski ? `<span title="Orginski (FTN) position rank - a flag, not points">O #${v.rk.Orginski}</span>` : ""}${v.g !== null && v.g !== undefined ? `<span title="Chris Gimino (FantasyLabs) - QB and kicker check, ${DK[k]} scoring">G ${f1(v.g)}</span>` : ""}</div>${v.ofl ? `<div class="why" style="color:#E0A84A">&#9873; ${esc(v.ofl)}</div>` : ""}${v.gfl ? `<div class="why" style="color:#E0A84A">&#9873; ${esc(v.gfl)} - talk it through</div>` : ""}</div>`).join("")}</div><p class="note">This week in ${DK[k]} scoring: R = Ratcliffe (FTN, leads), C = Clay (ESPN), V = Vegas (player props, a check - not an expert), DS = Draft Sharks (free projection converted with Clay's volume - a look-ahead check, tap for his weeks-ahead average), O = Orginski's position rank (FTN, a flag only: &#9873; when he's 4+ spots away from Ratcliffe at QB/TE, 6+ at RB, 8+ at WR). G = Gimino (FantasyLabs; quarterbacks and kickers only, a check: &#9873; when he's 2+ points off Ratcliffe). Gold edge = the experts split by 3+ points. ${esc((m.experts || {}).read ? "Ranks read " + m.experts.read : "")}${(m.xp || {}).ds_read ? " · Draft Sharks read " + esc(m.xp.ds_read) : ""}${(m.xp || {}).gm_read ? " · Gimino read " + esc(m.xp.gm_read) : ""}</p>
      ${((m.experts || {}).rising || []).length ? `<div class="sub">Moving up</div>${m.experts.rising.map(t => `<div class="pk">${esc(t)}</div>`).join("")}` : ""}
      ${((m.experts || {}).sliding || []).length ? `<div class="sub">Sliding</div>${m.experts.sliding.map(t => `<div class="pk">${esc(t)}</div>`).join("")}` : ""}` : (eb ? "" : `<div class="empty">No expert numbers for this league yet.</div>`));

  /* weather for the teams in this game */
  const teams = new Set([...L.players, ...L.oppPlayers].filter(p => !isDone(p)).map(p => (p.tm || "").toUpperCase()));
  const WX = (M && M.wx && M.wx.teams) || {}, games = {};
  for (const t of teams){ const w = WX[t]; if (w && !games[w.game]) games[w.game] = w; }
  const wxs = Object.values(games).sort((a, b) => (b.flag - a.flag) || String(a.ko).localeCompare(String(b.ko)));
  const sky = (w) => w.roof === "dome" ? `<svg viewBox="0 0 26 20"><path d="M3 17a10 10 0 0 1 20 0z" fill="#5C677D"/></svg>` : w.snow > 0 ? `<svg viewBox="0 0 26 20"><circle cx="13" cy="9" r="6" fill="#DDE6F5"/><text x="13" y="19" font-size="7" text-anchor="middle" fill="#DDE6F5">✶✶</text></svg>`
    : /rain/.test(w.sky) || w.pop >= 60 ? `<svg viewBox="0 0 26 20"><ellipse cx="13" cy="8" rx="9" ry="5" fill="#8A93A6"/><path d="M8 14l-1 4M13 14l-1 4M18 14l-1 4" stroke="#5B9BF5" stroke-width="1.6"/></svg>`
    : /cloud/.test(w.sky) ? `<svg viewBox="0 0 26 20"><ellipse cx="13" cy="11" rx="10" ry="6" fill="#9AA2B5"/></svg>` : `<svg viewBox="0 0 26 20"><circle cx="13" cy="10" r="6" fill="#F7C531"/></svg>`;
  const wx = wxs.length ? `<div class="wxg">${wxs.map(w => { const gx = wxMk(Object.keys(WX).find(t => WX[t] === w), ""); return `<div class="wc${gx ? " " + gx.lv : ""}">${sky(w)}<div class="t"><b>${esc(w.game)}</b><br>${w.roof === "dome" ? "Dome" : `${Math.round(w.temp)}°F · wind ${Math.round(w.wind)} mph · rain ${w.pop}%`}${gx ? `<br><span class="why">${esc(WXLV[gx.lv])}${gx.early ? " · early forecast" : ""}</span>` : ""}</div></div>`; }).join("")}</div><p class="note">Kickoff forecast, Open-Meteo, pulled ${esc(M.wx ? ptTime(M.wx.pulled) : "")}. Yellow = worth noting, orange = likely to matter, red = a real problem for passing. On each player: ▼ hurts him (QB, WR, TE, K), ▲ helps him (RB, defense). Domes and retractable roofs get no mark. More than 2 days out = early forecast.</p>` : `<div class="empty">No weather for games still to play.</div>`;

  /* clear this league */
  const al = aFor(k, aLive), notes = movesItems(k);
  const clr = `<div class="clr">${[["alerts", "Alerts " + al.length], ["notes", "Notes " + notes.length], ["pickups", "Pickups " + mvs.length], ["calls", "Injury calls " + calls.length], ["trades", "Trades " + trades.length], ["all", "Everything"]].map(([w, lab]) =>
    `<button type="button" class="${ARM === "clr:" + k + ":" + w ? "arm" : ""}" data-clr="${k}:${w}">${ARM === "clr:" + k + ":" + w ? "Tap again" : lab}</button>`).join("")}</div>
    <p class="note">Alerts are deleted for good. Notes, pickups, injury calls and trades are cleared until something real changes (a different drop, a 3-point swing in playoff odds, a new injury status).</p>`;

  const rec = [m.rec ? "Record " + m.rec : "", (m.std || []).map(x => x.join(" ")).join(" · "), m.oppRec ? "opponent " + m.oppRec : ""].filter(Boolean).join(" · ");
  return `<article class="card" id="${SLUG[k]}" style="--lc:${LCOL[k]}">
    <div class="chd"><span class="dkb">${DK[k]}</span><span class="lgname">${esc(LGN[k])}</span><span class="vs">vs</span><span class="opp">${esc(L.opp)}</span></div>
    <div class="recl">${[m.rec ? `<span><b>${esc(m.rec)}</b></span>` : "", ...(m.std || []).map(x => `<span>${esc(x[0].toLowerCase())} <b>${esc(x.slice(1).join(" "))}</b></span>`), m.oppRec ? `<span>opp <b>${esc(m.oppRec)}</b></span>` : "", wxChip(L)].join("")}</div>
    ${scoreHtml}${seatHtml}
    ${fold("num-" + SLUG[k], "The numbers", `Ratcliffe ${chance(L, "r")}% · Draft Sharks ${chance(L, "d") ?? "–"}%${chance(L, "v") === null ? " · Vegas not posted" : " · Vegas " + chance(L, "v") + "%"}${splitHtml ? " · sources split" : ""}`,
      `${takes}<div class="xrow">${xr}</div><p class="note">Chance to win this week, best lineup both sides. Ratcliffe leads every decision number; Vegas is a check.</p>${splitHtml}${whyDiffer(L, k)}${vegHtml(L, m, k, yv)}`, !!splitHtml)}
    ${fold("gm-" + SLUG[k], "Games", `${meL.length} / ${opL.length} left`, progress(L, k))}
    ${fold("wk-" + SLUG[k], "This week", rbr ? "today's ride" : meL.length + opL.length + " left", `${rbr}${rng}${sw0 ? `<div class="chartbox"><div class="ct">On the line · playoff odds for the season</div>${swingChart(c, k)}<p class="note">Title odds ${pcs(sw0.ti_w)} with a win, ${pcs(sw0.ti_l)} with a loss.</p></div>` : ""}${since}<div class="sub">Who's left</div>${leftHere(L)}`)}
    ${fold("road-" + SLUG[k], "Recommendations", roadCnt, road + `<div class="sub">Your moves (${notes.length})</div>` + movesHtml(k), calls.length > 0)}
    ${fold("al-" + SLUG[k], "Alerts", al.length ? `${al.filter(x => x.color === "red").length} act now · ${al.filter(x => x.color === "gold").length} monitor · ${al.filter(x => x.color === "grey").length} noted` : "none", `<div id="alb-${SLUG[k]}">${alertsBlock(k)}</div>`, al.some(x => x.color === "red"))}
    ${fold("pic-" + SLUG[k], "Playoff picture", b.playoff !== undefined ? pcs(b.playoff) + " playoffs · " + pcs(b.title) + " title" : "", picture + season)}
    ${fold("xp-" + SLUG[k], "Experts", xpc.filter(x => x.sp >= 3).length + " splits", experts)}
    ${(() => { const gl = wxs.map(w => wxMk(Object.keys(WX).find(t => WX[t] === w), "")).filter(Boolean); return fold("wx-" + SLUG[k], "Game weather", gl.length ? gl.length + " in weather" + (gl.some(x => x.lv === "r") ? " · red" : gl.some(x => x.lv === "o") ? " · orange" : "") : wxs.length + " games", wx, gl.some(x => x.lv !== "y")); })()}
    ${fold("clr-" + SLUG[k], "Clear " + DK[k], "", clr)}
  </article>`;
}

/* ---------- top alert strip, separated alerts ---------- */
const alertRow = (x) => { const k = BYPRINT[x.lg];
  return `<button type="button" class="${mk(x.id).read ? "" : "unread"}" data-goal="${esc(x.id)}"><span class="dot ${x.color}"></span><span><span class="lgtag" style="color:${LCOL[k] || "var(--ink)"}">${esc(DK[k] || x.lg)}</span> ${esc(x.title)}${x.deadline_utc && dueMin(x.deadline_utc) > 0 ? `<span class="dl${dueMin(x.deadline_utc) < 180 ? " hot" : ""}">${DUE(x.deadline_utc)} LEFT</span>` : ""}</span></button>`; };
/* ---------- needs you: before-lock free agents, act-now alerts, empty seats ---------- */
function needs(){
  const box = $("#need"); if (!box || !S) return;
  const out = [];
  for (const x of alertsAll().filter(aLive)){ const k = BYPRINT[x.lg];
    if (x.kind === "radar_prekick" && x.deadline_utc && dueMin(x.deadline_utc) > 0)
      out.push({k, col: dueMin(x.deadline_utc) < 180 ? "red" : "gold", r: 1, t: dueMin(x.deadline_utc), aid: x.id, cd: DUE(x.deadline_utc), cl: "until lock",
        html: `<b>${esc(x.who || "")}</b> is a free agent you could start. Free to add until ${esc((x.by || "").replace(/^before /i, "") || ptTime(x.deadline_utc))}.`});
    else if (x.color === "red")
      out.push({k, col: "red", r: 0, t: x.deadline_utc ? dueMin(x.deadline_utc) : 0, aid: x.id, cd: x.deadline_utc && dueMin(x.deadline_utc) > 0 ? DUE(x.deadline_utc) : "", cl: "act now", html: esc(x.title)});
  }
  for (const k of KEYS){ const L = lgS(k); if (!L) continue;
    for (const p of L.players.filter(isStarter).filter(p => ringState(p) === "empty" || ringState(p) === "bye"))
      out.push({k, col: "red", r: 0, t: 0, cd: "", cl: "fill before kickoff", html: ringState(p) === "bye"
        ? `<b>${esc(POSAB(p.slot))} ${esc(p.name)}</b> is on bye in your starting lineup - that spot scores 0.`
        : `Empty spot: <b>${esc(POSAB(p.slot))}</b>${p.name && !isEmptySpot(p) ? " " + esc(p.name) + " has no projection" : " has nobody in it"} - fill it before kickoff.`});
    for (const p of emptySeats(L).filter(p => isStarter(p) && ringState(p) !== "empty")) out.push({k, col: "red", r: 0, t: whenRank(p.when), cd: "", cl: p.when ? "locks " + p.when : "",
      html: `Empty seat: <b>${esc(p.slot)} ${esc(p.name)}</b>${p.status ? " (" + esc(p.status) + ")" : ""} won't score. Yahoo has him at ${f1(p.proj)}.`}); }
  out.sort((a, b) => (a.col === "red" ? 0 : 1) - (b.col === "red" ? 0 : 1) || a.r - b.r || a.t - b.t);
  { const n = $("#ltN"); if (n) n.className = "lt " + (out.some(o => o.col === "red") ? "red" : out.length ? "yellow" : "green"); }
  box.innerHTML = out.length ? `<div class="need">${out.map(o => `<button type="button" class="nd ${o.col}" ${o.aid ? `data-goal="${esc(o.aid)}"` : `data-jump="${SLUG[o.k]}"`}><span class="lgtag" style="color:${LCOL[o.k] || "var(--ink)"}">${DK[o.k] || ""}</span><span class="tx">${o.html}</span>${o.cd || o.cl ? `<span class="cd">${esc(o.cd)}<small>${esc(o.cl)}</small></span>` : ""}</button>`).join("")}</div>`
    : `<div class="allclear">Nothing needs you: no free agent to grab before lock, no empty seat, no act-now alert.</div>`;
}
/* open one alert in its league card */
async function goAlert(id){
  const x = alertsAll().find(a => a.id === id); if (!x) return; const k = BYPRINT[x.lg]; if (!k) return;
  const fid = "al-" + SLUG[k]; FOLDS[fid] = true; store.set("folds", FOLDS);
  const d = document.querySelector(`details[data-fold="${fid}"]`); if (d) d.open = true;
  if (x.color === "grey") SHOWNOTED.add(k);
  OPEN.add(id);
  if (!mk(id).read) await writeMarks({[id]: Object.assign({}, mk(id), {read: new Date().toISOString()})}); else renderAlertsOnly();
  const el = [...document.querySelectorAll("#cards .al")].find(e => e.dataset.aid === id); el && el.scrollIntoView({behavior: SMOOTH(), block: "center"});
}
/* find a player */
function findRun(){
  const box = $("#fres"), raw = $("#findq").value.trim(), q = norm(raw); if (q.length < 2){ box.innerHTML = ""; return; }
  const ros = []; for (const k of KEYS){ const L = lgS(k); if (!L) continue;
    for (const p of L.players) if (norm(p.name).includes(q)) ros.push({k, p, mine: true});
    for (const p of L.oppPlayers) if (norm(p.name).includes(q)) ros.push({k, p, mine: false}); }
  const hits = alertsAll().filter(x => (aLive(x) || aSep(x)) && norm([x.who, x.title, x.tie].join(" ")).includes(q)).sort(aSort);
  const mv = ((MV && MV.items) || []).filter(x => norm(x.text).includes(q));
  const html = (ros.length ? `<div class="sub">This week's lineups (${ros.length})</div>` + ros.map(r => `<div class="mv"><span class="k"><span class="lgtag" style="color:${LCOL[r.k]}">${DK[r.k]}</span></span><span class="t"><b>${esc(r.p.name)}</b> <span class="mute">${esc(r.p.slot || "")} ${esc(r.p.tm || "")} · ${r.mine ? "starts for you" : "starts against you"} · ${started(r.p) ? f1(pts(r.p)) + " pts" : "Yahoo " + f1(r.p.proj)}${r.p.status ? " · " + esc(r.p.status) : ""} · ${esc(r.p.when || "")}</span></span></div>`).join("") : "")
    + (hits.length ? `<div class="sub">Alerts (${hits.length})</div><div class="prev">${hits.map(alertRow).join("")}</div>` : "")
    + (mv.length ? `<div class="sub">Your moves (${mv.length})</div>` + mv.map(x => `<div class="mv"><span class="k mute">${esc(x.lg)}</span><span class="t">${esc(x.text)}</span></div>`).join("") : "");
  box.innerHTML = html || `<div class="empty">Nobody on this page matches “${esc(raw)}”.</div>`;
}
/* the floating NEXT button names the league it goes to */
function nextTarget(){ const cs = KEYS.map(k => document.getElementById(SLUG[k])).filter(Boolean); return cs.find(c => c.getBoundingClientRect().top > 100) || cs[0] || null; }
function nextLabel(){ const b = $("#goNext"), nx = nextTarget(); if (!b) return; if (!nx){ b.textContent = "NEXT"; return; }
  const lab = DK[KEYOF[nx.id]] || "NEXT", up = nx.getBoundingClientRect().top <= 100; b.textContent = lab + (up ? " ↑" : " ↓"); b.setAttribute("aria-label", "Jump to " + lab); }
let NL = 0; addEventListener("scroll", () => { if (NL) return; NL = requestAnimationFrame(() => { NL = 0; nextLabel(); }); }, {passive: true});
function jumpTo(id){ const el = document.getElementById(id); if (!el) return; el.scrollIntoView({behavior: SMOOTH(), block: "start"});
  try { history.replaceState(null, "", "#" + id); } catch(_){} }
function scoresText(){ return `Dark Knight Live · NFL Week ${S.week} · ${ptTime(S.stamp)} PT\n` + KEYS.map(k => { const L = lgS(k); if (!L) return ""; const F = finals(L);
  return `${DK[k]} vs ${L.opp}: ${f1(score(L.players))}–${f1(score(L.oppPlayers))} (Yahoo proj ${f1(F.me)}–${f1(F.op)}) · ${chance(L, "y")}% to win`; }).filter(Boolean).join("\n"); }
function astrip(){
  const live = alertsAll().filter(aLive), cnt = (c) => live.filter(x => x.color === c).length;
  const newest = A ? A.generated || A.built : "", unread = live.filter(x => !mk(x.id).read), loud = live.filter(x => x.color !== "grey" && (!aSeen(x) || x.color === "red")).sort((a, b) => (b.deadline_utc && dueMin(b.deadline_utc) > 0 ? 1 : 0) - (a.deadline_utc && dueMin(a.deadline_utc) > 0 ? 1 : 0) || aSort(a, b));
  { const ac = $("#alCnt"); if (ac) { ac.textContent = live.length ? `${cnt("red")} act now · ${cnt("gold")} monitor · ${cnt("grey")} noted` : "none"; ac.className = "cnt" + (cnt("red") ? " hot" : ""); } }
  if (!$("#astrip")) return;   /* Nov 22 (Dom): the "All alerts, every league" fold is gone - each league card has its own */
  $("#astrip").innerHTML = `<div class="astrip"><span class="ttl" style="color:${live.length ? (cnt("red") ? "var(--red)" : cnt("gold") ? "var(--amber)" : "var(--ink)") : "var(--up)"}">${live.length}</span>
    <span class="tal">${cnt("red")} act now · ${cnt("gold")} monitor · ${cnt("grey")} noted${unread.length ? ` · <span class="unr">${unread.length} unread</span>` : ""}${newest ? " · checked " + esc(ago(newest)) : ""}</span>
    ${unread.length ? `<button type="button" class="abtn sep" data-markread="1">Mark all read</button>` : ""}
    <button type="button" class="abtn${ARM === "del:ALL" ? " arm" : ""}" data-abulk="del:ALL">${ARM === "del:ALL" ? "Tap again: delete " + live.length : "Delete all"}</button>
    <button type="button" class="abtn sep${ARM === "sep:ALL" ? " arm" : ""}" data-abulk="sep:ALL">${ARM === "sep:ALL" ? "Tap again: separate " + live.length : "Separate all"}</button></div>
    <div class="note">${KEYS.map(k => { const n = aFor(k, aLive); return `<a href="#${SLUG[k]}" data-jump="${SLUG[k]}" style="color:${LCOL[k]};text-decoration:none;font-weight:700">${DK[k]} ${n.length}</a>`; }).join(" · ")} · Each alert sits in its league's card. Separate keeps it for 2 days at the bottom of the page.</div>
    ${loud.length ? `<div class="prev">${loud.slice(0, 4).map(alertRow).join("")}</div>${loud.length > 4 ? `<p class="note">${loud.length - 4} more act-now and monitor alerts in the league cards.</p>` : ""}` : ""}`;
}
function separated(){
  const xs = alertsAll().filter(aSep).sort(aSort);
  $("#sepCnt").textContent = xs.length ? xs.length + " kept 2 days" : "none";
  $("#sep").innerHTML = xs.length ? `<div class="ahd"><span class="tal">Delete for good:</span><button type="button" class="abtn${ARM === "delsep:ALL" ? " arm" : ""}" data-abulk="delsep:ALL">${ARM === "delsep:ALL" ? "Tap again: delete " + xs.length : "Delete all " + xs.length}</button>
    ${KEYS.map(k => { const n = xs.filter(x => BYPRINT[x.lg] === k).length; return n ? `<button type="button" class="abtn${ARM === "delsep:" + k ? " arm" : ""}" data-abulk="delsep:${k}">${ARM === "delsep:" + k ? "Tap again" : DK[k] + " · " + n}</button>` : ""; }).join("")}</div>
    <div class="alist">${xs.map(x => alertCard(x, true)).join("")}</div>` : `<div class="empty">Nothing separated.</div>`;
}
function renderAlertsOnly(){ astrip(); separated(); needs(); for (const k of KEYS){ const el = document.getElementById("alb-" + SLUG[k]); if (el) el.innerHTML = alertsBlock(k); } meters(); }

function footer(){
  const st = (M && M.status) || {};
  $("#foot").innerHTML = `Yahoo read ${esc(S ? ptTime(S.stamp) + " (" + ago(S.stamp) + ")" : "–")} · Dispatch build ${esc(st.build ? ptTime(st.build.last) : "–")} · Ratcliffe ${esc(st.ratcliffe ? ptTime(st.ratcliffe.last) : "–")} · Draft Sharks ${esc(st.draftsharks ? ptTime(st.draftsharks.last) : "–")} · alerts ${esc(A ? ago(A.generated || A.built) : "–")} · system check ${esc(H ? H.checked_pt : "–")}.<br>
    Every chance on this page is the chance to win this week unless it says playoff odds or title odds. The page's code is saved in the dk-feeds repo (live_page/) so it can always be restored.`;
}

/* ---------- render ---------- */
function renderAll(){
  renderStatus(); renderHealth();
  if (!S || !S.leagues){ return; }
  const y = scrollY; meters(); astrip();
  $("#cards").innerHTML = KEYS.map(card).join("");
  separated(); footer(); needs(); renderPickups();
  if ($("#findq").value.trim()) findRun();
  scrollTo(0, y); nextLabel();
}
document.addEventListener("toggle", (e) => { const d = e.target; if (!d.matches || !d.matches("details[data-fold]")) return; FOLDS[d.dataset.fold] = d.open; store.set("folds", FOLDS);
  if (d.open && d.dataset.pkseen && d.classList.contains("chg")){ const ps = d.dataset.pkseen.split("|"); pkSeen(ps[0], ps[1], ps.slice(2).join("|")); d.classList.remove("chg"); renderPickups(); } }, true);

/* ---------- Nov 9 (Dom): TOP 5 PICKUPS moving forward - why, potential points rest of season, grade out of 100, built for EACH team ----------
   Built by live_sync/pickups.py into live/pickups. One tab per league (remembered). Grade = value 45 + workload 20 +
   playoff schedule 15 + team record 10 + path to the job 10; every part and every source carries its time. */
let PKL = store.get("pkl") || "4"; if (!LIVE_N.includes(PKL)) PKL = LIVE_N[0];
/* Nov 9 8:55 AM (Dom): four boxes across, an icon instead of the word, everything else folded under them; tap a box = that league opens */
let PKOPEN = store.get("pkopen") || ""; if (PKOPEN && !LIVE_N.includes(PKOPEN)) PKOPEN = "";
const PKI = {MUST: "&#128680;", HOT: "&#128293;", STASH: "&#128230;", WATCH: "&#128064;"};
const PKW = {MUST: "must pick up", HOT: "hot", STASH: "stash", WATCH: "watch"};
/* Nov 9 10:11 AM (Dom): "D. Achane" - first initial and last name; a defense stays "Vikings DEF" */
const pkShort = (p) => { const n = String(p.name || ""); if (p.pos === "DEF" || p.pos === "DST" || /DEF$/.test(n)) return n.endsWith("DEF") ? n : (p.team || "") + " DEF";
  const w = n.replace(/ (Jr\.?|Sr\.?|II|III|IV|V)$/, "").split(" "); return w.length > 1 ? w[0][0] + ". " + w.slice(1).join(" ") : n; };
/* Nov 9 noon (Dom): what each grade part means, under its bar */
const PEX = {value: "points he adds over the man he'd replace, in this league's scoring", fit: "how well he fills what this team is short on",
  workload: "his touches and snaps, and which way they're trending", playoffs: "his Weeks 15-17 matchups",
  team: "how good his NFL offense is", path: "the chance more work opens up for him - an injury or a depth-chart change ahead of him"};
/* Nov 9 noon (Dom): his points a game next to the man he'd replace, so the row says right away whether he helps.
   Top-3 sources by last week's accuracy when the build marked them (his Nov 9 rule), otherwise Ratcliffe */
function pkVs(p){ try { const X = (p.experts && p.experts.lines) || [], parse = (x) => { const m = String(x.txt || "").match(/^\s*([\d.]+)\s+vs\s+(.+?)\s+([\d.]+)/); return m ? {a: +m[1], who: m[2], b: +m[3]} : null; };
    let use = X.filter(x => x.check).map(parse).filter(Boolean), lab = "top 3";
    if (!use.length){ const r = X.find(x => /ratcliffe/i.test(x.ex || "")); const pr = r && parse(r); if (pr){ use = [pr]; lab = "Ratcliffe"; } }
    if (!use.length) return null;
    const a = use.reduce((t, u) => t + u.a, 0) / use.length, b = use.reduce((t, u) => t + u.b, 0) / use.length, who = use[0].who;
    const sw = who.split(" "), sn = sw.length > 1 && !/DEF$/.test(who) ? sw[0][0] + ". " + sw.slice(1).join(" ").replace(/ (Jr\.|Sr\.|II|III|IV)$/, "") : who;
    return {up: a > b, txt: `${a.toFixed(1)} a game vs ${b.toFixed(1)} ${esc(sn)} <i>${lab}</i>`}; } catch (e) { return null; } }
/* Nov 11 (Dom): "the player that's going to give me more than 12 points ... in the playoffs, or working his way up" - the row says
   which kind he is: 12+ (Clay has him 12+ a game in Weeks 15-17), CLIMBING (snaps up 10+ points in 3 games, 9.5+ in the playoffs),
   1 WEEK (a win-now fill that fades); red flags for what Dom won't take: a split backfield, a quarterback who is out, an injury */
const PKB = {BUILD: ["b", "12+"], CLIMBING: ["c", "CLIMBING"], "1-WEEK": ["w", "1 WEEK"]};
const pkBuild = (p) => { const b = PKB[p.build], fl = (p.flags || []).map(x => /split/.test(x) ? "SPLIT" : /QB/.test(x) ? "QB OUT" : "HURT");
  return (b ? `<span class="pkbd ${b[0]}" title="${p.build === "BUILD" ? "12+ a game in Weeks 15-17 (Clay)" : p.build === "CLIMBING" ? "workload climbing toward 12+" : "a one-week fill"}">${b[1]}</span>` : "")
    + fl.map(x => `<span class="pkbd x">${x}</span>`).join(""); };
const pkOrb = (g) => { const r = 9, c = 2 * Math.PI * r, f = Math.max(0, Math.min(100, g || 0)) / 100, col = g >= 70 ? "#3FBF7F" : g >= 55 ? "#E5A93B" : "#8592AB";
  return `<svg class="pko" viewBox="0 0 24 24" aria-label="grade ${g} of 100"><circle cx="12" cy="12" r="${r}" fill="#0B1222" stroke="#1C2741" stroke-width="3"/><circle cx="12" cy="12" r="${r}" fill="none" stroke="${col}" stroke-width="3" stroke-linecap="round" stroke-dasharray="${(c * f).toFixed(1)} ${c.toFixed(1)}" transform="rotate(-90 12 12)"/><text x="12" y="15.5" text-anchor="middle" font-size="9.5" font-weight="700" fill="#fff" font-family="IBM Plex Mono,monospace">${g}</text></svg>`; };
/* Nov 9 8:07 AM (Dom): "blink column when changes with recommended pickups" - each device remembers the list it last saw; a man who is new
   to a league's list, or whose tier or place moved, blinks his rank column (and that league's chip and tab) until his row is opened */
const PKSEEN = store.get("pkseen", {});
const pkSig = (p, i) => (p.tier || "WATCH") + "|" + (i + 1) + "|" + (p.grade == null ? "" : p.grade);
/* Nov 9 noon (Dom): no MOVE/TIER codes - say it plainly: new, "WATCH → HOT", or "grade 63 → 70". A list spot changing on its own
   (because someone else moved) means nothing to him, so it isn't flagged - the stored mark just catches up quietly */
/* Nov 11 (Dom: "reset Diamonds in the Rough"): a reset stamp in live/alert_marks (_pk_reset) clears this phone's change marks - every
   pick on the list now counts as seen, and only changes after the reset light up again */
function pkResetCheck(){ const r = MK && MK._pk_reset && MK._pk_reset.at; if (!r) return false;
  if (store.get("pkreset", "") >= r) return false; for (const k of Object.keys(PKSEEN)) delete PKSEEN[k]; store.set("pkseen", PKSEEN); store.set("pkreset", r); return true; }
function pkChanged(n, top){ const seen = PKSEEN[n]; if (!seen){ PKSEEN[n] = Object.fromEntries((top || []).map((p, i) => [p.key, pkSig(p, i)])); store.set("pkseen", PKSEEN); return {}; }
  const out = {}; let dirty = false;
  (top || []).forEach((p, i) => { const o = seen[p.key], sig = pkSig(p, i); if (o === sig) return;
    const T = p.tier || "WATCH"; if (!o){ out[p.key] = "new on the list"; return; }
    const [ot, , og] = o.split("|");
    if (ot !== T) out[p.key] = ot + " → " + T;
    else if (og !== undefined && og !== "" && p.grade != null && +og !== +p.grade) out[p.key] = "grade " + og + " → " + p.grade;
    else { seen[p.key] = sig; dirty = true; } });
  if (dirty) store.set("pkseen", PKSEEN); return out; }
function pkSeen(n, key, sig){ PKSEEN[n] = PKSEEN[n] || {}; PKSEEN[n][key] = sig; store.set("pkseen", PKSEEN); }
/* Nov 10 (Dom): THE WHEEL - five spokes on every pick, TEST ONLY: runs beside the system, never sets a tag or makes a move */
const WSP = [["team", "Team"], ["consensus", "Experts"], ["upside", "Upside"], ["drop", "Drop cost"], ["stakes", "Stakes & opp"]];
function wheelRadar(sp, mini){
  const cx = 60, cy = 58, R = 40, pt = (i, v) => { const a = -Math.PI / 2 + i * 2 * Math.PI / 5, r = R * Math.max(0, Math.min(20, v)) / 20; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; };
  const ring = (v) => WSP.map((_, i) => pt(i, v).map(x => x.toFixed(1)).join(",")).join(" ");
  const poly = WSP.map(([k], i) => pt(i, sp[k] || 0).map(x => x.toFixed(1)).join(",")).join(" ");
  return `<svg class="${mini ? "whmini" : "whr"}" viewBox="${mini ? "16 14 88 88" : "-16 0 152 116"}" aria-hidden="true"><polygon points="${ring(20)}" fill="none" stroke="#2A3A5C"/><polygon points="${ring(10)}" fill="none" stroke="#22304D"/><polygon points="${ring(5)}" fill="rgba(255,82,82,.10)" stroke="rgba(255,82,82,.45)" stroke-dasharray="2 2"/>
    ${WSP.map((_, i) => { const [x, y] = pt(i, 20); return `<line x1="${cx}" y1="${cy}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}" stroke="#22304D"/>`; }).join("")}
    <polygon points="${poly}" fill="rgba(79,195,255,.28)" stroke="#4FC3FF" stroke-width="1.6"/>
    ${WSP.map(([k], i) => { const [x, y] = pt(i, sp[k] || 0); return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="2.6" fill="${(sp[k] || 0) < 5 ? "#FF5252" : "#4FC3FF"}"/>`; }).join("")}
    ${mini ? "" : WSP.map(([, lab], i) => { const [x, y] = pt(i, 26.5); return `<text x="${x.toFixed(1)}" y="${(y + 3).toFixed(1)}" text-anchor="middle" font-size="7.5" fill="#9FB0CF" font-family="IBM Plex Sans,sans-serif">${lab.split(" ")[0]}</text>`; }).join("")}</svg>`;
}
/* Nov 10 5:13 PM (Dom): every player is a WHEEL (5:19 PM: drawn as a cut diamond) - five spokes, each labeled with its name and number, and an orb in the
   middle holding the total out of 100, colored by the call (green GO, amber LEAN, purple STASH, grey PASS, red NO MOVE) */
const WVC = {GO: "#3DDC84", LEAN: "#FFB84D", STASH: "#A98BFF", PASS: "#8A94A8", "NO MOVE": "#FF5252"};
const WLB = {team: "Team", consensus: "Experts", upside: "Upside", drop: "Drop", stakes: "Stakes"};
const wSc = (v) => v < 5 ? "#FF5252" : v < 8 ? "#FFB84D" : v < 14 ? "#4FC3FF" : "#3DDC84";
function bigWheel(w, uid){
  /* Nov 10 5:19 PM (Dom: "some sort of a diamond"): a cut gem seen from above - five facets, one per spoke, each filled out
     from the table by its score (a dark facet = a weak spot), the total in the center table colored by the call. No glare. */
  const sp = w.spokes || {}, vc = WVC[w.verdict] || "#8A94A8", cx = 100, cy = 96, RG = 70, RT = 30;
  const O = (deg, r) => { const a = deg * Math.PI / 180; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; };
  const L = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t], P = (...pts) => pts.map(q => q[0].toFixed(1) + "," + q[1].toFixed(1)).join(" ");
  const shade = (hex, k) => { const n = parseInt(hex.slice(1), 16), f = (c) => Math.max(0, Math.min(255, Math.round(c * k))); return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`; };
  const girdle = [0, 1, 2, 3, 4].map(k => O(-126 + 72 * k, RG + 5)), table = [0, 1, 2, 3, 4].map(k => O(-126 + 72 * k, RT));
  let facets = "", marks = "";
  WSP.forEach(([k], i) => {
    const th = -90 + 72 * i, v = Math.max(0, Math.min(20, sp[k] || 0)), t = Math.max(.06, v / 20), c = wSc(v);
    const A = O(th - 36, RT), B = O(th + 36, RT), C = O(th + 36, RG), D = O(th - 36, RG), Mi = L(A, B, .5), Mo = L(D, C, .5);
    const D2 = L(A, D, t), C2 = L(B, C, t), M2 = L(Mi, Mo, t);
    facets += `<polygon points="${P(A, Mi, Mo, D)}" fill="#1A2440"/><polygon points="${P(Mi, B, C, Mo)}" fill="#131B33"/>
      <polygon points="${P(A, Mi, M2, D2)}" fill="${shade(c, 1)}"/><polygon points="${P(Mi, B, C2, M2)}" fill="${shade(c, .72)}"/>
      <polyline points="${P(D2, M2, C2)}" fill="none" stroke="${shade(c, 1.15)}" stroke-width=".8" opacity=".9"/>
      <line x1="${Mi[0].toFixed(1)}" y1="${Mi[1].toFixed(1)}" x2="${Mo[0].toFixed(1)}" y2="${Mo[1].toFixed(1)}" stroke="#0A1022" stroke-width=".7" opacity=".7"/>
      <polygon points="${P(A, B, C, D)}" fill="none" stroke="#0A1022" stroke-width="1.2"/>`;
    const [bx, by] = O(th, RG * Math.cos(Math.PI / 5) + 15), side = i === 1 || i === 4;
    const [lx, ly] = side ? [bx + (i === 1 ? 14 : -14), by + 4] : O(th, RG * Math.cos(Math.PI / 5) + (i === 0 ? 33 : 34));
    marks += `<circle cx="${bx.toFixed(1)}" cy="${by.toFixed(1)}" r="10.5" fill="#0B1226" stroke="${c}" stroke-width="2"/><text x="${bx.toFixed(1)}" y="${(by + 4).toFixed(1)}" text-anchor="middle" font-size="11" font-weight="700" fill="${c}" font-family="IBM Plex Mono,monospace">${Math.floor(v)}</text>
      <text x="${lx.toFixed(1)}" y="${(ly + (i === 0 ? 3 : side ? 0 : 3)).toFixed(1)}" text-anchor="${i === 1 ? "start" : i === 4 ? "end" : "middle"}" font-size="10.5" font-weight="600" fill="#CFE6FF" font-family="IBM Plex Sans,sans-serif">${WLB[k]}</text>`;
  });
  const tv = table.map((q, k) => `<line x1="${cx}" y1="${cy}" x2="${q[0].toFixed(1)}" y2="${q[1].toFixed(1)}" stroke="${shade(vc, .55)}" stroke-width=".7" opacity=".6"/>`).join("");
  return `<svg class="bwh" viewBox="-22 -6 244 206" role="img" aria-label="${esc(w.name)}: ${w.total} of 100, ${esc(w.verdict)}">
    <defs><radialGradient id="wt${uid}" cx="50%" cy="45%" r="70%"><stop offset="0" stop-color="${shade(vc, 1.12)}"/><stop offset=".7" stop-color="${shade(vc, .85)}"/><stop offset="1" stop-color="${shade(vc, .55)}"/></radialGradient>
      <filter id="ws${uid}" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="4"/></filter></defs>
    <ellipse cx="${cx}" cy="${cy + RG + 4}" rx="${RG * .8}" ry="6" fill="#000" opacity=".55" filter="url(#ws${uid})"/>
    <polygon points="${P(...girdle)}" fill="#0A1022" stroke="#4A5F8C" stroke-width="1.6"/>
    ${facets}
    <polygon points="${P(...table)}" fill="url(#wt${uid})" stroke="${shade(vc, 1.2)}" stroke-width="1.6"/>${tv}
    <polygon points="${P(...[0, 1, 2, 3, 4].map(k => O(-90 + 72 * k, RT * .5)))}" fill="${shade(vc, .9)}" opacity=".55"/>
    <text x="${cx}" y="${cy + 7}" text-anchor="middle" font-size="21" font-weight="800" fill="#fff" stroke="${shade(vc, .35)}" stroke-width="3" paint-order="stroke" font-family="IBM Plex Sans,sans-serif">${w.total}</text>
    ${marks}</svg>`;
}
function wheelBox(n, p){
  const W = M && M.wheel; if (!W || !W.leagues) return "";
  const w = ((W.leagues[n] || {}).picks || []).find(x => x.name === p.name);
  if (!w) return `<div class="whx"><div class="whh"><b>THE WHEEL</b><span class="wht">TEST</span><em>not run on this pick yet</em></div></div>`;
  const m = w.move, pc = (v) => (v >= 0 ? "+" : "") + (v * 100).toFixed(1);
  return `<div class="whx"><div class="whh"><b>THE WHEEL</b><span class="wht">TEST - not used for moves</span><span class="whv v-${w.verdict.replace(" ", "")}">${esc(w.verdict)}</span><span class="whs">${w.total}/100</span></div>
    <div class="whb">${bigWheel(w, "b" + n + p.name.replace(/\W/g, ""))}<ul>${WSP.map(([k, lab]) => `<li class="${(w.spokes[k] || 0) < 5 ? "red" : ""}"><b>${lab}</b><i>${Math.floor(w.spokes[k] || 0)}</i><span>${esc((w.why || {})[k] || "")}</span></li>`).join("")}</ul></div>
    ${m ? `<div class="whm">Played out: add him, drop <b>${esc(m.drop)}</b> - chance to win this week <b>${pc(m.d_week)}</b> · playoff odds for the season <b>${pc(m.d_playoff)}</b> · ${m.ppg >= 0 ? "+" : ""}${m.ppg} pts a game in ${m.games} games he'd start</div>` : ""}
    <div class="whf">${esc(w.vwhy)} · run ${esc(String(W.built || "").replace(/^\w{3} /, "").replace(/ 2026/, ""))}</div></div>`;
}

/* Nov 10 2:24 PM (Dom: "Add to DKLive so I can see it and how it is working"): its own section under Diamonds in the Rough -
   every pick in all four leagues, the wheel's call beside the Diamonds tag, and its graded record once the games are played */
const WYES = {GO: 1, LEAN: 1, MUST: 1, HOT: 1}, WNO = {PASS: 1, "NO MOVE": 1, WATCH: 1};
const wAgree = (t, v) => (t === "STASH" || v === "STASH") ? t === v : !!WYES[t] === !!WYES[v];
let WHL = store.get("whl") || "4", WHP = 0; if (!LIVE_N.includes(WHL)) WHL = LIVE_N[0];
function renderWheel(){
  const el = $("#wheel"); if (!el) return;
  const W = M && M.wheel; if (!W || !W.leagues){ el.innerHTML = ""; return; }
  const all = Object.values(W.leagues).flatMap(L => L.picks || []), ag = all.filter(w => wAgree(w.tier, w.verdict)).length;
  const R = W.record || {}, rec = (a) => a && a[1] ? `${a[0]}-${a[1] - a[0]} <em>(${Math.round(100 * a[0] / a[1])}%)</em>` : `<em>–</em>`;
  const cnt = (v) => all.filter(w => w.verdict === v).length;
  const tabs = LIVE_N.map(n => { const P = (W.leagues[n] || {}).picks || []; const best = P.slice().sort((a, b) => b.total - a.total)[0];
    return `<button type="button" class="whtab${n === WHL ? " on" : ""}" style="--lc:${LCOL[KEYS[+n - 1]]}" data-whl="${n}"><b>DK${n}</b>${best ? `<span class="whv v-${best.verdict.replace(" ", "")}">${esc(best.verdict)}</span><small>${esc(pkShort(best))} ${best.total}</small>` : "<small>none</small>"}</button>`; }).join("");
  const L = W.leagues[WHL] || {picks: []}, P = L.picks || [];
  if (WHP >= P.length) WHP = 0;
  const cards = P.map((w, i) => { const a = wAgree(w.tier, w.verdict);
    return `<button type="button" class="whcard${i === WHP ? " on" : ""}" data-whp="${i}" aria-pressed="${i === WHP}">${bigWheel(w, "s" + WHL + i)}
      <span class="whn"><b>${esc(pkShort(w))}</b><em>${esc([w.pos, w.team].join(" · "))}</em></span>
      <span class="whcmp"><span class="tg t-${esc(w.tier)}">${esc(w.tier)}</span><span class="${a ? "ok" : "no"}">${a ? "=" : "≠"}</span><span class="whv v-${w.verdict.replace(" ", "")}">${esc(w.verdict)}</span></span></button>`; }).join("");
  const w = P[WHP], pc = (v) => (v >= 0 ? "+" : "") + (v * 100).toFixed(1), m = w && w.move;
  const rows = w ? `<div class="whgrid">${cards}</div>
    <div class="whd"><div class="whdh"><b>${esc(w.name)}</b> <em>${esc([w.pos, w.team].join(" · "))}${w.replaces ? " · vs " + esc(w.replaces) : ""}</em></div>
      <ul>${WSP.map(([k, lab]) => `<li class="${(w.spokes[k] || 0) < 5 ? "red" : ""}"><b>${lab}</b><i>${Math.floor(w.spokes[k] || 0)}</i><span>${esc((w.why || {})[k] || "")}</span></li>`).join("")}</ul>
      ${m ? `<div class="whm">Played out: add him, drop <b>${esc(m.drop)}</b> - chance to win this week <b>${pc(m.d_week)}</b> · playoff odds for the season <b>${pc(m.d_playoff)}</b> · ${m.ppg >= 0 ? "+" : ""}${m.ppg} pts a game in ${m.games} games he'd start</div>` : `<div class="whm">Not in the season simulator's player pool - Drop cost and Stakes scored even (10).</div>`}
      <div class="whf">${esc(w.vwhy)}</div></div>` : "";
  const gr = (R.rows || []).length ? `<ul class="whgr">${R.rows.map(r => `<li><b>Wk ${r.wk} DK${r.lg}</b> ${esc(r.name)} ${r.actual[0]} vs ${esc(r.replaces)} ${r.actual[1]} · wheel ${esc(r.wheel)} ${r.wheel_right === undefined ? "–" : r.wheel_right ? "✓" : "✗"} · Diamonds ${esc(r.tier)} ${r.tier_right === undefined ? "–" : r.tier_right ? "✓" : "✗"}</li>`).join("")}</ul>` : "";
  el.innerHTML = `<section class="frame msec whsec" id="msWheel"><span class="lab">The Wheel <i class="wht">TEST</i></span><span class="pkts">${esc(String(W.built || "").replace(/^\w{3} \w{3} \d+ 20\d\d /, "").replace(/ PT$/, ""))}</span>
    <div class="whtop"><div class="whk"><span>Test only</span><b>never used for moves</b></div>
      <div class="whk"><span>Agrees with Diamonds</span><b>${ag} of ${all.length}</b></div>
      <div class="whk"><span>Calls</span><b>${cnt("GO")} GO · ${cnt("LEAN")} LEAN · ${cnt("STASH")} STASH · ${cnt("NO MOVE")} NO MOVE · ${cnt("PASS")} PASS</b></div>
      <div class="whk"><span>Track record</span><b>Wheel ${rec(R.wheel)} · Diamonds ${rec(R.diamonds)}</b><small>${(R.rows || []).length ? "did the pick outscore the starter he'd replace" : `${R.logged || all.length} calls logged for Week ${(R.weeks || []).join(", ") || "-"} - first grade when those games are played`}</small></div></div>
    <div class="whtabs">${tabs}</div>
    <div class="whlist" style="--lc:${LCOL[KEYS[+WHL - 1]]}">${rows || `<div class="empty">No picks for this league.</div>`}</div>
    ${gr}
    <p class="whnote">Five spokes, 20 each: Team (offense, last 3 games, record, workload) · Experts (top-3 average vs the starter he'd replace, sources ahead) · Upside (every game left, Weeks 15-17) · Drop cost (cheapest drop in the season simulator, rivals who'd start him) · Stakes &amp; opponents (this week's win chance weighted by how much the game matters, playoff odds, this week's opponent, rivals). Any spoke under 5 = NO MOVE.</p></section>`;
}
document.addEventListener("click", (e) => { const b = e.target.closest && e.target.closest("[data-whl]"); if (!b) return; WHL = b.dataset.whl; WHP = 0; store.set("whl", WHL); renderWheel(); });
document.addEventListener("click", (e) => { const b = e.target.closest && e.target.closest("[data-whp]"); if (!b) return; WHP = +b.dataset.whp; renderWheel(); });
function renderPickups(){
  const el = $("#pickups"); if (!el) return;
  /* live/pickups is the list the 3-a-day check last sent Dom (so the page matches the notification); the build's copy only fills in before the first one */
  /* Nov 9 9:56 AM (Dom): "updated more frequently, say when it was updated and when the next update is" - the newest list wins:
     every Dispatch build's list (models) or the 3-a-day check's (live/pickups), whichever was built last */
  const bt = (x) => { const t = x && x.built ? Date.parse(String(x.built).replace(/ PT$/, "").replace(/^\w{3} /, "")) : NaN; return isNaN(t) ? 0 : t; };
  const P = [PK, M && M.pickups].filter(Boolean).sort((a, b) => bt(b) - bt(a))[0];
  const TOP = $("#pkTop"); let PKCHIPS = "";
  if (!P || !P.leagues){ el.innerHTML = ""; if (TOP) TOP.innerHTML = ""; return; }
  const TO = {MUST: 0, HOT: 1, STASH: 2, WATCH: 3};
  const tierOf = (p) => p.tier || "WATCH";
  /* Nov 11 (Dom: "Kiner should not be listed - I picked him up"): never list a man already on Dom's roster in that league -
     the newest Yahoo roster read and this week's lineup both count, so a pickup drops off the list as soon as either sees it */
  { const mine = (n) => { const k = KEYS[+n - 1], L = lgS(k), out = new Set();
      for (const r of ((M && M.rosters && M.rosters.t && M.rosters.t[DKP[k]]) || [])) out.add(norm(r[0]).toLowerCase());
      if (L) for (const q of L.players) out.add(norm(q.name).toLowerCase()); return out; };
    for (const n of LIVE_N){ const Lp = P.leagues[n]; if (!Lp || !Lp.top) continue; const own = mine(n);
      if (Lp.top.some(q => own.has(norm(q.name).toLowerCase()))) P.leagues[n] = Object.assign({}, Lp, {top: Lp.top.filter(q => !own.has(norm(q.name).toLowerCase()))}); } }
  const CHG = Object.fromEntries(LIVE_N.map(n => [n, pkChanged(n, (P.leagues[n] || {}).top)]));
  /* top line: each league's best pickup by tier - MUST blinks (Dom, Nov 9: "blink ... pick up asap") */
  {
    const chips = LIVE_N.map(n => { const BO = {BUILD: 0, CLIMBING: 1}, t = ((P.leagues[n] || {}).top || []).slice().sort((a, b) => ((BO[a.build] ?? 2) - (BO[b.build] ?? 2)) || TO[tierOf(a)] - TO[tierOf(b)] || b.grade - a.grade)[0];
      if (!t) return `<button type="button" class="pkc${n === PKOPEN ? " on" : ""}" style="--lc:${LCOL[KEYS[+n - 1]]}" data-pkgo="${n}"><span class="r1"><span class="lg">DK${n}</span></span><span class="who none">none</span></button>`;
      const more = ((P.leagues[n] || {}).top || []).filter(x => tierOf(x) === tierOf(t)).length - 1;
      const nmT = t.pos === "DEF" || /DEF$/.test(t.name) ? (t.name.endsWith("DEF") ? t.name : t.team + " DEF") : t.name.replace(/ (Jr\.|Sr\.|II|III|IV)$/, "");
      return `<button type="button" class="pkc t-${tierOf(t)}${Object.keys(CHG[n]).length ? " chg" : ""}${n === PKOPEN ? " on" : ""}" style="--lc:${LCOL[KEYS[+n - 1]]}" aria-expanded="${n === PKOPEN}" data-pkgo="${n}" title="${esc(PKW[tierOf(t)] + ": " + (t.tier_why || ""))}" aria-label="DK${n} ${esc(PKW[tierOf(t)])}: ${esc(nmT)}"><span class="r1"><span class="lg">DK${n}</span><span class="ic">${PKI[tierOf(t)]}</span></span><span class="r2"><span class="who">${esc(pkShort(t))}</span>${pkOrb(t.grade)}</span></button>`; }).join("");
    const nm = LIVE_N.reduce((a, n) => a + ((P.leagues[n] || {}).top || []).filter(x => tierOf(x) === "MUST").length, 0);
    /* Nov 9 8:21 AM (Dom): one Diamonds in the Rough, down with the list - the league chips ARE the tabs */
    TOP.innerHTML = ""; PKCHIPS = `<div class="pktop${nm ? " hasmust" : ""}"><div class="pkcs">${chips}</div></div>`;
  }
  if (PKOPEN) PKL = PKOPEN;
  const L = P.leagues[PKL] || {top: []}, src = P.sources || {};
  const gc = (g) => g >= 70 ? "g" : g >= 55 ? "a" : "n";
  const ring = (g) => { const r = 15, c = 2 * Math.PI * r, f = Math.max(0, Math.min(100, g)) / 100;
    return `<svg class="pkr ${gc(g)}" viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="${r}" fill="none" stroke="#1C2741" stroke-width="4"/><circle cx="20" cy="20" r="${r}" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-dasharray="${(c * f).toFixed(1)} ${c.toFixed(1)}" transform="rotate(-90 20 20)"/><text x="20" y="24.5" text-anchor="middle" font-size="12" font-weight="700" fill="#fff" font-family="IBM Plex Mono,monospace">${g}</text></svg>`; };
  const PART = [["value", "Value", 30], ["fit", "Your fit", 25], ["workload", "Workload", 15], ["playoffs", "Playoffs", 15], ["team", "Team", 5], ["path", "Path", 10]];
  const C = CHG[PKL] || {};
  const rows = (L.top || []).map((p, i) => { const vs = pkVs(p), T = tierOf(p);
    return `<details class="pk2 t-${T}${C[p.key] ? " chg" : ""}" data-fold="pk-${PKL}-${i}" data-pkseen="${PKL}|${esc(p.key)}|${esc(pkSig(p, i))}"${FOLDS["pk-" + PKL + "-" + i] ? " open" : ""}>
      <summary><span class="rk">${i + 1}</span><span class="nm"><b>${esc(pkShort(p))}<em>${esc([p.pos === "DEF" || p.pos === "DST" ? "" : p.pos, p.team].filter(Boolean).join(" · "))}</em>${pkBuild(p)}</b><span class="pkl2">${vs ? `<span class="pkvs ${vs.up ? "up" : "dn"}">${vs.txt}</span>` : ""}${C[p.key] ? `<span class="pkch">${esc(C[p.key])}</span>` : ""}</span>${p.teamctx && p.teamctx.short ? `<span class="pkl3">${esc(p.teamctx.short)}${p.po != null && p.pos !== "DEF" && p.pos !== "K" ? ` · Wks 15-17 <span class="pon${p.po >= 12 ? " g" : ""}">${p.po.toFixed(1)}</span>` : ""}</span>` : ""}</span>${pkOrb(p.grade)}<span class="ic t-${T}" title="${PKW[T]}">${PKI[T]}</span></summary>
      <div class="pkb"><div class="pkid">${esc(p.name)} · ${esc(p.pos)} · ${esc(p.team)} · <b>${Math.round(p.pts)}</b> pts rest of season · ${esc(String(p.status || ""))}</div>
      <div class="parts">${PART.map(([k, lab, mx]) => `<div><span>${lab}</span><i><b style="width:${Math.round(100 * (p.parts[k] || 0) / mx)}%"></b></i><em>${k === "workload" && (p.pos === "K" || p.pos === "DEF") ? "n/a" : (p.parts[k] || 0) + "/" + mx}</em><small>${PEX[k]}</small></div>`).join("")}</div>
      ${wheelBox(PKL, p)}
      ${p.tier_why ? `<div class="pkwhy t-${tierOf(p)}"><b>${tierOf(p)}</b> ${esc(p.tier_why)}</div>` : ""}
      <ul>${(p.why || []).map(w => `<li>${esc(w)}</li>`).join("")}</ul>
      ${p.experts ? `<div class="pkx2"><b>Every source, most to least accurate</b> - ${esc(p.experts.verdict)} <em>(gold = in this man's top-3 check)</em><ul>${(p.experts.lines || []).map(x => `<li class="${x.ok === true ? "up" : x.ok === false ? "dn" : ""}${x.check ? " ck" : ""}"><span>${x.ok === true ? "▲" : x.ok === false ? "▼" : "·"}</span><b>${esc(x.ex)}</b>${x.rank ? `<small>${esc(x.rank)}</small>` : ""} ${esc(x.txt)}${x.read ? ` <em>read ${esc(x.read.replace(/ 2026/, ""))}</em>` : ""}</li>`).join("")}</ul></div>` : ""}<div class="pst">${esc(p.status || "")}</div></div></details>`; }).join("");
  const PKT = String(P.built || "").replace(/^\w{3} \w{3} \d+ 20\d\d /, "").replace(/ PT$/, ""), NXT = nextUpdate();
  el.innerHTML = `<section class="frame msec pkx" id="msPick"><span class="lab">Diamonds in the Rough</span><span class="pkts">${esc(PKT)}${NXT ? " · Next " + esc(NXT.replace(/ (AM|PM)$/, "")) : ""}</span>
    ${PKCHIPS}
    ${PKOPEN ? `<div class="pkopen" style="--lc:${LCOL[KEYS[+PKL - 1]]}"><div class="pkneed">${(L.needs || []).length ? `<b>${DK[KEYS[+PKL - 1]]} needs:</b> ${L.needs.map(esc).join(" · ")}` : `<b>${DK[KEYS[+PKL - 1]]}:</b> no open missing pieces`}${L.read ? ` <em>· rosters ${esc(L.read)}</em>` : ""}</div>
    ${(L.top || []).length && !(L.top || []).some(q => q.build === "BUILD") ? `<div class="pknone">Nobody available projects 12+ a game in Weeks 15-17 here (Clay)${(L.top || []).some(q => q.build === "CLIMBING") ? " - CLIMBING players are the closest" : ""}.</div>` : ""}
    ${rows || `<div class="empty">Nothing graded for this league yet.</div>`}
    </div>` : ""}</section>`;
  renderWheel();
}
/* Nov 9 10:11 AM (Dom): nothing under the Experts boxes - tap any league's box and the detail opens; tap again and it goes away */
let ACCSHOW = false;
document.addEventListener("click", (e) => { const t = e.target.closest && e.target.closest(".ms-c"); if (!t || !t.closest("#msExp")) return; e.preventDefault(); e.stopImmediatePropagation();
  const f = $(".accf"); if (!f) return; ACCSHOW = !ACCSHOW; f.hidden = !ACCSHOW; f.open = ACCSHOW; if (ACCSHOW) f.scrollIntoView({behavior: "smooth", block: "nearest"}); }, true);
document.addEventListener("click", (e) => { const g = e.target.closest && e.target.closest("[data-pkgo]"); if (g){ const n = g.dataset.pkgo; PKOPEN = PKOPEN === n ? "" : n; store.set("pkopen", PKOPEN); if (PKOPEN){ PKL = n; store.set("pkl", PKL); } renderPickups(); } });
document.addEventListener("click", (e) => { const b = e.target.closest && e.target.closest("[data-pkl]"); if (!b) return; PKL = b.dataset.pkl; store.set("pkl", PKL); renderPickups(); });

/* ---------- events ---------- */
function rmsg(t, bad){ const el = $("#rmsg"); el.textContent = t; el.hidden = false; el.style.background = bad ? "#FBE4E5" : "#F2E6C4"; clearTimeout(rmsg.t); rmsg.t = setTimeout(() => el.hidden = true, 9000); }
document.addEventListener("click", async (e) => {
  const t = e.target.closest ? e.target : e.target.parentElement;
  if (t.closest("[data-shclose]") && (t.closest("[data-alerts]") || t.closest("[data-jump]"))) closeSheet();
  const ga = t.closest("[data-goal]"); if (ga){ e.preventDefault(); await goAlert(ga.dataset.goal); return; }
  const xa = t.closest("[data-xal]"); if (xa){ e.preventDefault(); e.stopPropagation(); openXpert(xa.dataset.xal, xa.dataset.xe); return; }
  const xc = t.closest("[data-xfclear]"); if (xc){ e.preventDefault(); e.stopPropagation(); XF[xc.dataset.xfclear] = null; renderAll(); return; }
  const ab = t.closest("[data-alerts]"); if (ab){ e.preventDefault(); e.stopPropagation(); { const kb = KEYS.find(q => SLUG[q] === ab.dataset.alerts); if (kb && XF[kb]){ XF[kb] = null; renderAll(); } } const id = "al-" + ab.dataset.alerts, d = document.querySelector(`details[data-fold="${id}"]`);
    if (d){ d.open = true; try { FOLDS[id] = true; } catch(_){} d.scrollIntoView({behavior: SMOOTH(), block: "start"}); } else jumpTo(ab.dataset.alerts); return; }
  const wl = t.closest("[data-wxl]"); if (wl){ e.preventDefault(); e.stopPropagation(); try { const kk = KEYS.find(q => SLUG[q] === wl.dataset.wxl), all0 = store.get("wxsig", {}); if (kk && all0[kk]){ all0[kk].seen = Date.now(); store.set("wxsig", all0); } wl.classList.remove("wxnew"); } catch(_){} wxPop(wl.dataset.wxl); return; }
  const pl = t.closest("[data-pl]"); if (pl){ e.preventDefault(); e.stopPropagation(); plPop(pl.dataset.pl); return; }
  const sh = t.closest("[data-sheet]"); if (sh && (sh.tagName === "BUTTON" || !t.closest("#gsheet"))){ e.preventDefault(); e.stopPropagation(); openSheet(sh.dataset.sheet); return; }
  if (t.closest("[data-shclose]") || t.id === "gback"){ e.preventDefault(); closeSheet(); return; }
  const j = t.closest("[data-jump]"); if (j){ e.preventDefault(); const id = j.dataset.jump; if (id === "top") scrollTo({top: 0, behavior: SMOOTH()}); else jumpTo(id); return; }
  if (t.closest("[data-markread]")){ const ts = new Date().toISOString(), up = {}; for (const x of alertsAll().filter(aLive)) if (!mk(x.id).read) up[x.id] = Object.assign({}, mk(x.id), {read: ts});
    await writeMarks(up); rmsg("Marked " + Object.keys(up).length + " alerts read."); return; }
  if (t.id === "copy"){ if (!S){ rmsg("No scores yet - the first read hasn't landed.", 1); return; } const txt = scoresText();
    try { await navigator.clipboard.writeText(txt); rmsg("Copied the four scores."); } catch(_){ rmsg("This view blocked copying. Select the text below:\n\n" + txt, 1); } return; }
  if (t.closest("#stat")){ const b = $("#hc"); b.hidden = !b.hidden; $("#stat").setAttribute("aria-expanded", String(!b.hidden)); renderHealth(); return; }
  if (t.id === "hcAll"){ HC_ALL = !HC_ALL; renderHealth(); return; }
  if (t.id === "goTop"){ scrollTo({top: 0, behavior: SMOOTH()}); return; }
  if (t.id === "goNext"){ const nx = nextTarget(); nx && jumpTo(nx.id); return; }
  if (t.id === "openAll" || t.id === "closeAll"){ const o = t.id === "openAll"; document.querySelectorAll("details[data-fold]").forEach(d => { d.open = o; FOLDS[d.dataset.fold] = o; }); store.set("folds", FOLDS); return; }
  if (t.id === "wake"){ try { if (wakeLock){ await wakeLock.release(); wakeLock = null; t.classList.remove("on"); t.textContent = "Keep screen on"; }
      else { wakeLock = await navigator.wakeLock.request("screen"); t.classList.add("on"); t.textContent = "Screen stays on"; wakeLock.addEventListener("release", () => { wakeLock = null; t.classList.remove("on"); t.textContent = "Keep screen on"; }); } }
    catch(_){ rmsg("This view can't keep the screen on.", 1); } return; }
  if (t.id === "refresh"){ t.disabled = true; t.textContent = "Asking…";
    try { const mcp = await window.claude?.use?.("mcp"); if (!mcp) throw {code: "no_mcp"};
      await mcp.callTool(RSRV, "fire_trigger", {trigger_id: LIVE_SYNC_TASK}); rmsg("Asked for the Live sync - the newest build lands here in about 2 minutes.");
    } catch(err){ rmsg(err && err.code === "no_mcp" ? "Refresh needs the Claude Code Remote connector in this view; the hourly sync keeps running." : "Refresh didn't start (" + ((err && (err.code || err.message)) || "error") + "). The hourly sync keeps running.", 1); }
    finally { setTimeout(() => { t.disabled = false; t.textContent = "Refresh"; }, 4000); } return; }
  const sf = t.closest("[data-seenf]"); if (sf){ const k = sf.dataset.seenf; SHOWSEEN.has(k) ? SHOWSEEN.delete(k) : SHOWSEEN.add(k); renderAlertsOnly(); return; }
  const nb = t.closest("[data-noted]"); if (nb){ const k = nb.dataset.noted; SHOWNOTED.has(k) ? SHOWNOTED.delete(k) : SHOWNOTED.add(k); renderAlertsOnly(); return; }
  const mx = t.closest("[data-mvx]"); if (mx){ await writeMarks({["mvd:" + mx.dataset.mvx]: {at: new Date().toISOString()}}); renderAll(); return; }
  const bulk = t.closest("[data-abulk]"); if (bulk){ const id = bulk.dataset.abulk; if (!armed(id)) return;
    const [op, k] = id.split(":"), ts = new Date().toISOString(), up = {};
    const pool = op === "delsep" ? alertsAll().filter(aSep) : alertsAll().filter(aLive);
    for (const x of pool) if (k === "ALL" || BYPRINT[x.lg] === k) up[x.id] = Object.assign({}, mk(x.id), op === "sep" ? {cleared: ts, read: mk(x.id).read || ts} : {deleted: ts});
    await writeMarks(up); renderAll(); return; }
  const cl = t.closest("[data-clr]"); if (cl){ const id = "clr:" + cl.dataset.clr; if (!armed(id)) return;
    const [k, w] = cl.dataset.clr.split(":"), ts = new Date().toISOString(), up = {}, c = lgM(k).champ || {};
    if (w === "alerts" || w === "all") for (const x of aFor(k, aLive)) up[x.id] = Object.assign({}, mk(x.id), {deleted: ts});
    if (w === "notes" || w === "all") for (const x of movesItems(k)) up["mvd:" + x.id] = {at: ts};
    if (w === "pickups" || w === "all") for (const x of c.moves || []) up["x:" + moveId(k, x)] = {at: ts, sig: sigMove(x)};
    if (w === "calls" || w === "all") for (const x of c.calls || []) up["x:" + callId(k, x)] = {at: ts, sig: sigCall(x)};
    if (w === "trades" || w === "all") for (const x of c.trades || []) up["x:" + tradeId(k, x)] = {at: ts, sig: sigTrade(x)};
    await writeMarks(up); renderAll(); return; }
  const card = t.closest(".al"); if (card){ const id = card.dataset.aid, act = t.closest("[data-ado]");
    if (act){ e.stopPropagation(); const a = act.dataset.ado, ts = new Date().toISOString(); OPEN.delete(id);
      if (a === "close"){ renderAlertsOnly(); return; }
      await writeMarks({[id]: Object.assign({}, mk(id), a === "del" ? {deleted: ts} : {cleared: ts, read: mk(id).read || ts})}); return; }
    if (t.closest(".b") && OPEN.has(id)) return;
    OPEN.has(id) ? OPEN.delete(id) : OPEN.add(id);
    { const sc = document.querySelector(`#gsheet .al[data-aid="${CSS.escape(id)}"]`); if (sc){ sc.classList.toggle("open", OPEN.has(id)); sc.classList.add("read"); } }   /* the expert sheet's copy opens in place; the read mark reaches the main list */
    if (!mk(id).read) await writeMarks({[id]: Object.assign({}, mk(id), {read: new Date().toISOString()})}); else renderAlertsOnly(); return; }
});
/* Nov 25 7:15 AM (Dom: "I want action ... go from one area maybe to another, come back"): the MOTION TOUR. Every 25 seconds the
   page replays one area's animation, in turn: Scoreboard meters fill -> Win Probability needles sweep -> Expert mountains rise -> back
   to the Scoreboard. Each area moves about every 75 seconds, so something is always alive without everything moving at once.
   Paused while the page is in the background. (The numbers themselves change when a new build syncs - about hourly, every 10-15
   minutes during games.) */
window.wgReplay = function(sel){ if (document.documentElement.classList.contains("calm") || document.documentElement.classList.contains("settled")) return; const ns = document.querySelectorAll(sel || ".wgd .wgN, .sgauge .sgF, .btlw .btA, .btlw .btG"); if (!ns.length) return;
  ns.forEach(el => el.classList.remove("sw")); void document.body.offsetWidth; ns.forEach(el => el.classList.add("sw")); };
(() => { const STOPS = [".sgauge .sgF", ".wgd .wgN", ".btlw .btA, .btlw .btG"]; let i = 0;
  setInterval(() => { if (document.hidden) return; window.wgReplay(STOPS[i % STOPS.length]); i++; }, 30000); })();
document.addEventListener("keydown", (e) => { if ((e.key === "Enter" || e.key === " ") && e.target.matches && e.target.matches(".al,.mtr,[data-xal]")){ e.preventDefault(); e.target.click(); } });
document.addEventListener("keydown", (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  if (e.target.matches && e.target.matches("input,textarea,select,[contenteditable]")){ if (e.key === "Escape") e.target.blur(); return; }
  if (/^[1-4]$/.test(e.key)){ e.preventDefault(); jumpTo("dk" + e.key); }
  else if (e.key === "t" || e.key === "T"){ scrollTo({top: 0, behavior: SMOOTH()}); }
  else if (e.key === "n" || e.key === "N"){ const nx = nextTarget(); nx && jumpTo(nx.id); }
  else if (e.key === "/"){ e.preventDefault(); $("#findRow").hidden = false; $("#findq").focus(); }
  else if (e.key === "Escape"){ if (OPEN.size){ OPEN.clear(); renderAlertsOnly(); } const b = $("#hc"); if (!b.hidden){ b.hidden = true; $("#stat").setAttribute("aria-expanded", "false"); } }
});
$("#findq").addEventListener("input", findRun);
/* Nov 9 11:00 AM (Dom): search lives behind the magnifier in the slim button row */
$("#findBtn").addEventListener("click", () => { const r = $("#findRow"), open = r.hidden; r.hidden = !open; $("#findBtn").setAttribute("aria-expanded", String(open)); if (open) $("#findq").focus(); else { $("#findq").value = ""; findRun(); } });
addEventListener("hashchange", () => { const h = location.hash.slice(1); if (/^dk[1-4]$/.test(h)) document.getElementById(h)?.scrollIntoView({behavior: SMOOTH(), block: "start"}); });
let wakeLock = null, HASHED = false;
/* sticky scoreboard once the meters scroll away */
try { new IntersectionObserver(([en]) => { $("#sticky").hidden = en.isIntersecting || !S; }, {threshold: 0}).observe($("#metersFrame")); } catch(_){}
/* Nov 25 2:45 PM (Dom: "when I enlarge my screen ... it takes that whole block and flickers it or it goes black"): the once-a-minute
   refresh rebuilt every gauge, the Battle Meter and the experts box from scratch even when nothing had changed - on a zoomed-in
   screen that full redraw shows as the whole block blinking or going black. Now the big blocks are rebuilt only when the data
   behind them changed (a new Yahoo read, build, alert or mark, or the "next update" time) or every 10 minutes for the clock-driven
   bits; the small status line and the needs-you strip still update every minute. */
let REDRAW_SIG = "", REDRAW_AT = 0;
setInterval(() => { renderStatus(); if (!S) return;
  let sig = ""; try { sig = [S.stamp, M && (M.built_pt || M.built), A && (A.generated || A.built || A.news_checked), Object.keys(MK || {}).length, JSON.stringify(MK || {}).length, typeof nextUpdate === "function" ? nextUpdate() : ""].join("|"); } catch(_){ sig = String(Date.now()); }
  if (sig !== REDRAW_SIG || Date.now() - REDRAW_AT > 600000){ const nw = sig !== REDRAW_SIG; REDRAW_SIG = sig; REDRAW_AT = Date.now(); meters(); if (nw && window.__wake) window.__wake(); }
  needs(); }, 60000);

/* ---------- data ---------- */
(async () => {
  const db = await window.claude?.use?.("db");
  if (!db){ $("#statTxt").innerHTML = `<span class="late">Can't reach the live feed in this view.</span> Open Dark Knight Live from your Claude sidebar or artifact list.`; $("#meters").innerHTML = `<div class="empty" style="grid-column:1/-1">No data in this view.</div>`; return; }
  DB = db;
  const val = (s) => s && (s.data ? s.data() : s);
  const watch = (path, fn) => { try { db.doc(path).onSnapshot(s => { if (FEED_ERR.delete(path)) renderStatus(); fn(val(s)); },
      () => { FEED_ERR.add(path); renderStatus(); setTimeout(() => watch(path, fn), 30000); }); }
    catch(_){ db.doc(path).get().then(s => fn(val(s))).catch(() => {}); } };
  const tm = setTimeout(() => { if (!S) $("#statTxt").innerHTML = `<span class="late">The live feed hasn't answered in 10 seconds.</span> It keeps trying.`; }, 10000);
  try { TR = val(await db.doc("live/trail").get()) || {entries: []}; } catch(_){ TR = {entries: []}; }
  if (!Array.isArray(TR.entries)) TR = {entries: []};
  watch("live/alert_marks", v => { MK = Object.assign({}, v || {}); pkResetCheck(); if (S) renderAll(); renderPickups(); });
  watch("live/moves", v => { MV = v || null; if (S) renderAll(); });
  watch("live/byerace", v => { BR = v || null; if (S) renderAll(); });   /* Dec 5 (Dom): DK4 bye-race box */
  watch("live/pickups", v => { PK = v || null; renderPickups(); });
  watch("live/health", v => { H = v || null; renderStatus(); renderHealth(); });
  watch("live/alerts", v => { A = v || null; renderStatus(); if (S) renderAll(); });
  watch("live/models", v => { if (v){ M = v; if (S){ renderAll(); trailAdd(); } } });
  watch("live/state", v => { if (v && v.leagues){ clearTimeout(tm); S = v; renderAll(); if (M) trailAdd();
    if (!HASHED){ HASHED = true; const h = location.hash.slice(1); if (/^dk[1-4]$/.test(h)) setTimeout(() => document.getElementById(h)?.scrollIntoView({block: "start"}), 60); } } });
})();

/* ---------- Nov 8 2:30 PM (Dom: "make these four 20x better"): globe taps ----------
   Tap a ring segment or position: that player's line in a bottom sheet. Tap the globe: both lineups side by side,
   the week's Yahoo win-chance trend read by read, the gap and projections, with buttons to the alerts and the full card. */
const DORD = {Tue: -2, Wed: -1, Thu: 0, Fri: 1, Sat: 2, Sun: 3, Mon: 4};
const whenKey = (w) => { const m = /^(\w{3})\s+(\d{1,2}):(\d{2})\s*(AM|PM)/i.exec(w || ""); if (!m) return null; let h = +m[2] % 12; if (/pm/i.test(m[4])) h += 12; return (DORD[m[1]] ?? 9) * 1440 + h * 60 + +m[3]; };
function nextUp(L){ const pre = [...L.players, ...L.oppPlayers].filter(p => isStarter(p) && !started(p) && !isOut(p) && whenKey(p.when) !== null);
  if (!pre.length) return ""; pre.sort((a, b) => whenKey(a.when) - whenKey(b.when)); const w = pre[0].when, today = PT(new Date().toISOString(), {weekday: "short"});
  return w.startsWith(today + " ") ? w.slice(today.length + 1) : w; }
const STW = {swap: "Fine · bench man projects 2+ more (Ratcliffe) - swap?", ok: "Fine · still to play", live: "Playing now", trbl: "Questionable / doubtful", trblon: "Playing · questionable tag", out: "Out", bye: "On bye", done: "Game over", empty: "Empty spot / no projection - fill it"};
function sheetHost(){ let b = $("#gback"); if (!b){ b = document.createElement("div"); b.id = "gback"; b.hidden = true; document.body.appendChild(b);
    const sh = document.createElement("div"); sh.id = "gsheet"; sh.setAttribute("role", "dialog"); sh.setAttribute("aria-modal", "true"); sh.hidden = true; document.body.appendChild(sh); }
  return $("#gsheet"); }
function showSheet(html, lc){ const sh = sheetHost(); sh.innerHTML = `<div class="gsg"></div>` + html; sh.style.setProperty("--lc", lc); sh.hidden = false; $("#gback").hidden = false;
  requestAnimationFrame(() => { sh.classList.add("up"); $("#gback").classList.add("up"); }); }
function closeSheet(){ const sh = $("#gsheet"), b = $("#gback"); if (!sh) return; sh.classList.remove("up"); b.classList.remove("up"); setTimeout(() => { sh.hidden = true; b.hidden = true; }, 220); }
document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeSheet(); });
function plRow(p, k){ const s = ringState(p, k), f = manFinal(p, "y");
  /* Nov 27 (Dom: "growth ... players taking over for other players"): his snap share and target share, last four games */
  const sn = (((M || {}).snaps || {}).p || {})[norm(p.name)];
  return `<div class="gpr ${s}"><i></i><span class="ps">${esc(POSAB(p.slot))}</span><span class="pn">${esc(p.name)}<em>${esc([p.tm, p.status].filter(Boolean).join(" · "))}</em>${sn ? `<em class="gsn">Snaps ${esc(sn[0].replace(/W\d+ /g, ""))} · Targets ${esc(sn[1].replace(/W\d+ /g, ""))}</em>` : ""}</span><span class="pp">${f1(pts(p))}<em>${started(p) && !isDone(p) ? "→ " + f1(f) : isDone(p) ? "final" : "proj " + f1(f)}</em></span></div>`; }
/* Nov 22 8:53 AM (Dom: "when I clicked into it, there's nothing there that told me anything about the weather"):
   the player sheet spells out his game's weather - game, rain, temperature, wind/gusts, and what it does to him */
function plWx(L, p){ const w = wxOf(p.tm); if (!w) return "";
  if (w.roof === "dome" || w.roof === "retract") return `<div class="gwh">Weather: <b>${esc(w.game || "")}</b> · ${w.roof === "dome" ? "dome" : "retractable roof"} - no weather effect</div>`;
  if (w.temp === undefined || w.temp === null) return "";
  const x = (isDone(p) || isLive(p) || koPast(p)) ? null : wxMk(p.tm, wxPos(L, p)), c = x ? WXC[x.lv] : "#8E98AE";
  const parts = [`rain ${Math.round(+w.pop || 0)}%`, `${Math.round(+w.temp)}°`, `wind ${Math.round(+w.wind || 0)} mph`, (+w.gust || 0) >= 20 ? `gusts ${Math.round(+w.gust)}` : "", (+w.snow || 0) > 0 ? "snow" : ""].filter(Boolean);
  const eff = x ? (x.eff ? (x.dir === "dn" ? "▼ " : x.dir === "up" ? "▲ " : "") + x.eff : WXLV[x.lv]) : "no real weather effect";
  return `<div class="gwh gwxl" style="border-left:3px solid ${c};padding-left:6px"><span style="color:${c}">☂</span> <b>${esc(w.game || "")}</b>, ${esc(parts.join(", "))} - <b style="color:${c}">${esc(eff)}${x && wxPts(L, p, x) ? " · " + wxPts(L, p, x) : ""}</b>${x ? ` <span class="mute">(${esc(WXLV[x.lv].toLowerCase())})</span>` : ""}${x && x.early ? ` <span class="mute">· early forecast</span>` : ""}</div>`; }
/* Nov 22 9:40 AM (Dom: "I tapped the three umbrellas but I don't see anything"): tapping the dial's umbrella badge lists
   every starter (yours, then his) whose game has weather - game, rain, temperature, wind, and what it does to him */
function wxPop(slug){ const k = KEYOF[slug], L = lgS(k); if (!L) return;
  const rows = (list, mine) => list.filter(isStarter).filter(p => !isDone(p) && !isLive(p) && !koPast(p)).map(p => ({p, x: wxMk(p.tm, wxPos(L, p)), w: wxOf(p.tm)})).filter(r => r.x)
    .sort((a, b) => ({r: 0, o: 1, y: 2}[a.x.lv] - {r: 0, o: 1, y: 2}[b.x.lv]))
    .map(({p, x, w}) => `<div class="gwh" style="border-left:3px solid ${WXC[x.lv]};padding-left:6px;margin:6px 0"><b>${esc(p.name)}</b> <span class="mute">${esc(p.slot || "")} · ${esc(p.tm || "")}</span><br><span style="color:${WXC[x.lv]}">☂</span> ${esc(w.game || "")}, rain ${Math.round(+w.pop || 0)}%, ${Math.round(+w.temp)}°, wind ${Math.round(+w.wind || 0)} mph${(+w.gust || 0) >= 20 ? ", gusts " + Math.round(+w.gust) : ""} - <b style="color:${WXC[x.lv]}">${x.dir === "dn" ? "▼ " : x.dir === "up" ? "▲ " : ""}${esc(x.eff || WXLV[x.lv])}${wxPts(L, p, x) ? " · " + wxPts(L, p, x) : ""}</b> <span class="mute">(${esc(WXLV[x.lv].toLowerCase())}${x.early ? ", early forecast" : ""})</span></div>`).join("");
  const me = rows(L.players, true), op = rows(L.oppPlayers, false), cnt = (h) => (h.match(/class="gwh" style/g) || []).length;
  const net = (list) => list.filter(isStarter).filter(p => !isDone(p) && !isLive(p) && !koPast(p)).reduce((t, p) => { const x = wxMk(p.tm, wxPos(L, p)), d = wxPts(L, p, x); return t + (d ? parseFloat(d) : 0); }, 0);
  const nm = net(L.players), no = net(L.oppPlayers);
  showSheet(`<div class="gsh"><b>${DK[k]}</b><span>Weather · You ${cnt(me)} · Him ${cnt(op)} · points: you ${nm >= 0 ? "+" : ""}${nm.toFixed(1)}, him ${no >= 0 ? "+" : ""}${no.toFixed(1)}</span><button type="button" class="gx" data-shclose aria-label="Close">✕</button></div>
    <div class="gpl"><div class="gsec">YOURS</div>${me || `<div class="gwh mute">None of yours in weather.</div>`}
    <div class="gsec">${esc(L.opp || "HIS")}</div>${op || `<div class="gwh mute">None of his in weather.</div>`}
    <div class="gft">Color = how much the weather changes his points (Best Experts number, same math as the win chances): red 12%+, orange 7-12%, yellow 3-7%; under 3% gets no umbrella. Badge: your count on the right, his on the left. Forecast pulled ${esc(M.wx ? ptTime(M.wx.pulled) : "")}.</div></div>`, HEX[k]);
}
function plPop(key){ const [slug, side, idx] = key.split("|"), k = KEYOF[slug], L = lgS(k); if (!L) return;
  const list = (side === "m" ? L.players : L.oppPlayers).filter(isStarter), p = list[+idx]; if (!p) return; const s = ringState(p, k), ig = igOf(p);
  showSheet(`<div class="gsh"><b>${DK[k]}</b><span>${side === "m" ? "Your" : esc(L.opp) + "'s"} ${esc(p.slot || "")}</span><button type="button" class="gx" data-shclose aria-label="Close">✕</button></div>
    <div class="gpl"><div class="gpn">${esc(p.name)}<em>${esc(p.tm || "")}</em></div>
      <div class="gst ${s}"><i></i>${STW[s]}${p.status ? " · " + esc(p.status) : ""}</div>${s === "swap" ? `<div class="gwh">Ratcliffe best lineup: <b>${esc((((M.best || {})[k] || {}).lines || {}).me ? M.best[k].lines.me.join(" · ") : "")}</b></div>` : ""}
      <div class="gnums"><div><span>POINTS</span><b>${f1(pts(p))}</b></div><div><span>YAHOO PROJ</span><b>${f1(+p.proj || 0)}</b></div><div><span>PROJ FINAL</span><b>${f1(manFinal(p, "y"))}</b></div></div>
      <div class="gwh">Game: <b>${esc(p.when || "-")}</b>${ig ? `<br>${esc(ig.note)} <span class="mute">(RotoWire)</span>` : ""}</div>
      ${plWx(L, p)}${(() => { const b = M && M.pj0 && M.pj0.w === S.week && M.pj0.lg && M.pj0.lg[L.key] ? M.pj0.lg[L.key][p.name] : undefined; if (b === undefined || isDone(p) || isLive(p)) return ""; const dv = (+p.proj || 0) - b; return `<div class="gwh">Yahoo projection: <b>${f1(+p.proj || 0)}</b>, ${Math.abs(dv) < .05 ? "no change" : `<b style="color:${dv > 0 ? "#3DDC84" : "#FF4D57"}">${dv > 0 ? "▲ up" : "▼ down"} ${Math.abs(dv).toFixed(1)}</b>`} since ${esc(PT(M.pj0.t, {hour: "numeric", minute: "2-digit"}))} this morning</div>`; })()}
      <div class="gft">Yahoo read ${esc(PT(S.stamp, {month: "short", day: "numeric", hour: "numeric", minute: "2-digit"}))}</div></div>
    <div class="gbt"><button type="button" data-sheet="${slug}">Both lineups</button><button type="button" data-jump="${slug}" data-shclose>Open ${DK[k]} card</button></div>`, HEX[k]);
}
function trendSvg(k, y){ const es = trailEntries().filter(e => S && e.w === S.week && e.lg && e.lg[k] && e.lg[k].y !== undefined && e.lg[k].y !== null && e.t < S.stamp).map(e => ({t: e.t, y: +e.lg[k].y}));
  es.push({t: S.stamp, y}); const W = 300, H = 74, pad = 6, n = es.length;
  const X = (i) => n < 2 ? W / 2 : pad + i * (W - 2 * pad) / (n - 1), Y = (v) => pad + (100 - v) * (H - 2 * pad) / 100;
  const zc = (v) => v >= 55 ? "#3DDC84" : v >= 45 ? "#F7B32B" : "#FF4D57";
  const line = es.map((e, i) => `${X(i).toFixed(1)},${Y(e.y).toFixed(1)}`).join(" ");
  return `<svg class="gtr" viewBox="0 0 ${W} ${H}" role="img" aria-label="Yahoo chance to win this week, read by read: ${es.map(e => Math.round(e.y) + "%").join(", ")}">
    <rect x="0" y="${Y(55)}" width="${W}" height="${Y(45) - Y(55)}" fill="#F7B32B" opacity=".08"/>
    <line x1="0" x2="${W}" y1="${Y(50)}" y2="${Y(50)}" stroke="#8E98AE" stroke-dasharray="2 3" stroke-width=".8" opacity=".6"/>
    <text x="${W - 2}" y="${Y(50) - 2}" text-anchor="end" class="gtl">50%</text>
    ${n > 1 ? `<polyline points="${line}" fill="none" stroke="${zc(y)}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>` : ""}
    ${es.map((e, i) => `<circle cx="${X(i).toFixed(1)}" cy="${Y(e.y).toFixed(1)}" r="${i === n - 1 ? 3.6 : 1.8}" fill="${zc(e.y)}"><title>${esc(PT(e.t, {weekday: "short", hour: "numeric", minute: "2-digit"}))}: ${Math.round(e.y)}%</title></circle>`).join("")}</svg>
    <div class="gtk"><span>${n > 1 ? esc(PT(es[0].t, {weekday: "short", hour: "numeric", minute: "2-digit"})) + " · " + Math.round(es[0].y) + "%" : "first read"}</span><span>now · <b style="color:${zc(y)}">${wp2(y)}%</b></span></div>`; }
function openSheet(slug){ const k = KEYOF[slug], L = lgS(k); if (!L) return; const y = chance(L, "y"), F = finals(L), me = score(L.players), op = score(L.oppPlayers), mg = me - op;
  const a = L.players.filter(isStarter), b = L.oppPlayers.filter(isStarter), n = Math.max(a.length, b.length), live = aFor(k, aLive);
  showSheet(`<div class="gsh"><b>${DK[k]}</b><span>${esc(k === "MOST" ? "Most Important" : LGFULL[k])} <em>vs ${esc(L.opp)}</em></span><button type="button" class="gx" data-shclose aria-label="Close">✕</button></div>
    <div class="gsc"><div><span>YOU</span><b>${f1(me)}</b><em>proj ${f1(F.me)}</em></div><div class="gm2"><span>GAP</span><b class="${Math.abs(mg) < .05 ? "" : mg > 0 ? "up" : "dn"}">${Math.abs(mg) < .05 ? "EVEN" : (mg > 0 ? "▲ " : "▼ ") + Math.abs(mg).toFixed(1)}</b><em>proj gap ${(F.me - F.op >= 0 ? "+" : "") + (F.me - F.op).toFixed(1)}</em></div><div><span>HIM</span><b>${f1(op)}</b><em>proj ${f1(F.op)}</em></div></div>
    <div class="gsec">YAHOO WIN THIS WEEK · READ BY READ</div>${trendSvg(k, y)}
    <div class="gsec">LINEUPS · ${leftOf(L.players).length} OF YOURS LEFT · ${leftOf(L.oppPlayers).length} OF HIS</div>
    <div class="glu"><div>${a.map(p => plRow(p, k)).join("")}</div><div>${b.map(p => plRow(p, k)).join("")}</div></div>
    <div class="gft">Yahoo read ${esc(PT(S.stamp, {month: "short", day: "numeric", hour: "numeric", minute: "2-digit"}))}${nextUp(L) ? " · next kick " + esc(nextUp(L)) : ""}</div>
    <div class="gbt"><button type="button" data-alerts="${slug}" data-shclose>Alerts${live.length ? " (" + live.length + ")" : ""}</button><button type="button" data-jump="${slug}" data-shclose>Open ${DK[k]} card</button></div>`, HEX[k]);
}
/* Nov 8 (Dom): the floating NEXT/TOP buttons covered Refresh on the first screen - show them only once he has scrolled past the controls */
(function(){ const tb = document.getElementById("topBtns"); if (!tb) return; const f = () => { const c = document.getElementById("ctlTop") || document.getElementById("pickups"); const lim = c ? c.getBoundingClientRect().bottom + scrollY : 700; tb.classList.toggle("off", scrollY < lim - innerHeight + 40); };
  addEventListener("scroll", f, {passive: true}); addEventListener("resize", f); try { new ResizeObserver(f).observe(document.body); } catch (e) { setInterval(f, 2000); } f(); })();

/* Nov 25 3:05 PM (Dom): Battery saver switch in Controls - stays the way he last set it on this device (store = localStorage, safe) */
(function(){ const set = (on) => { document.documentElement.classList.toggle("calm", !!on); document.querySelectorAll("svg").forEach(v => { try { on ? v.pauseAnimations() : v.unpauseAnimations(); } catch(_){} }); const b = document.getElementById("calmBtn");
    if (b){ b.setAttribute("aria-pressed", on ? "true" : "false"); b.textContent = "Battery saver: " + (on ? "on" : "off"); } };
  set(store.get("calm", false));
  document.addEventListener("click", (e) => { const b = e.target.closest && e.target.closest("#calmBtn"); if (!b) return; const on = !document.documentElement.classList.contains("calm"); store.set("calm", on); set(on); });
})();

/* Nov 28 (Dom: "it seems like it's using a lot of my battery"): the page has ~90 looping glows and pulses. They now play for
   20 seconds after the page opens or after you tap / scroll / a new reading lands, then freeze in place (colors stay, the
   motion stops) - the page looks the same, but the phone isn't redrawing it 60 times a second while it sits there. */
(function(){ let t = null; const H = document.documentElement;
  const smil = (on) => document.querySelectorAll("svg").forEach(v => { try { on ? v.unpauseAnimations() : v.pauseAnimations(); } catch(_){} });
  const wake = () => { H.classList.remove("settled"); if (!H.classList.contains("calm")) smil(true); clearTimeout(t); t = setTimeout(() => { H.classList.add("settled"); smil(false); }, 20000); };
  ["pointerdown", "keydown"].forEach(ev => addEventListener(ev, wake, {passive: true}));
  let sc = 0; addEventListener("scroll", () => { if (Date.now() - sc > 3000){ sc = Date.now(); wake(); } }, {passive: true});
  document.addEventListener("visibilitychange", () => { if (!document.hidden) wake(); });
  window.__wake = wake; wake();
  /* Nov 28 (Dom: "when I push the battery saver on, the flames are all still animating"): the flames are SVG <animate> loops,
     which CSS can't stop - so whenever Battery saver is on, or the page has settled, every SVG's own animation clock is paused
     (checked every 2 s, so redrawn cards are caught too) */
  setInterval(() => { if (H.classList.contains("calm") || H.classList.contains("settled")) smil(false); }, 500); })();
