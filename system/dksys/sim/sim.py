"""THE SIMULATOR (Oct 28 2026, Dom: "run sims as another test of my teams ... use it with possible pickups or drops").
Plays every remaining regular-season game in each of Dom's four leagues thousands of times, then the playoff cut.

Inputs (all already made by the Dispatch build):
  /home/claude/dksys/scout/sim_input_DK*.json   every team's players with the Scout's value for each week (byes, men out,
                                                backups losing work when a starter returns, Yahoo blended in) + the best
                                                free agents and waiver players, same numbers
  dispatch_out/scoreboard/graded.csv            every projection we have graded against what really happened - this is
                                                where each player's range of outcomes comes from (how far real scores
                                                land from the projection, by position, bigger misses for bigger numbers)
  yahoo_drop/sim/league_schedule.json           each league's matchups through Week 14, playoff settings, team names
  yahoo_drop/_inbox/pull_*.json (newest with a standings file) standings: record, points for, divisions

How one season is played: every team starts its best lineup each week (Dom's rule: assume rivals play their best).
Each starter's score = his weekly value + a miss drawn from real graded misses for his position, sized to his value;
men on the same NFL team move together a little (a shared game factor). Questionable this week: 15% chance of a zero,
doubtful 60%. Wins, points for, the weekly median game (DK IV), division winners (DK I, DK III) decide the 6 seeds.

What-if: the same random draws are replayed with a roster change, so the difference is the move, not luck.
Lineup check: for this week, each legal bench-for-starter swap is replayed to see if it raises the chance to win.
"""
import json, glob, os, re, sys, math, datetime as dt
import numpy as np, pandas as pd

REPO = os.environ.get("DK_REPO", "/home/claude/dk-feeds")
SCOUT = os.environ.get("DK_SCOUT_DIR", "/home/claude/dksys/scout")
N = int(os.environ.get("DK_SIMS", "10000"))
LG = {"DKI": "269381", "DKII": "1519795", "DKIII": "1507991", "DKIV": "864215"}
LAB = {"DKI": "DK I", "DKII": "DK II", "DKIII": "DK III", "DKIV": "DK IV"}
REG_LAST = 14
RHO = 0.20                     # same-NFL-team pull (QB with his receivers, a backfield with its offense)
ZERO = {"Q": .15, "D": .60, "O": 1.0, "IR": 1.0, "SUSP": 1.0}    # this week only: chance a man scores nothing (Oct 31: an OUT man is a zero, whatever the expert files still say)
KDEF_SD = {"K": 4.5, "DEF": 6.5}
FLEX = {"FLEX": ("RB", "WR", "TE"), "SUPERFLEX": ("QB", "RB", "WR", "TE")}
def ok(slot): return FLEX.get(slot, (slot,))

# ---------------------------------------------------------------- the range of outcomes, from graded projections
class Noise:
    def __init__(self, graded, weeks=None):
        g = pd.read_csv(graded)
        if weeks is not None: g = g[g.week.isin(weeks)]
        g = g.dropna(subset=["actual"]).copy()
        g["p"] = g[["gotham", "sleeper", "yahoo"]].mean(axis=1)
        g = g[g.p > 0]
        self.fit, self.pool = {}, {}
        for pos, d in g.groupby("pos"):
            r = (d.actual - d.p).values; p = d.p.values
            # spread grows with the projection: |miss| * sqrt(pi/2) estimates the sd; least squares on a + b*p
            y = np.abs(r) * math.sqrt(math.pi / 2); A = np.vstack([np.ones_like(p), p]).T
            a, b = np.linalg.lstsq(A, y, rcond=None)[0]; a = max(a, 1.5); b = max(b, 0.0)
            z = r / (a + b * p); z = (z - z.mean()) / z.std()
            self.fit[pos] = (float(a), float(b)); self.pool[pos] = z
        self.n = {pos: len(z) for pos, z in self.pool.items()}
    def sd(self, pos, m):
        if pos in KDEF_SD: return np.full_like(m, KDEF_SD[pos], dtype=float)
        a, b = self.fit.get(pos, self.fit.get("WR")); return a + b * m
    def z(self, pos, rng, shape):
        if pos in KDEF_SD or pos not in self.pool: return rng.standard_normal(shape)
        return rng.choice(self.pool[pos], size=shape)

def draw(noise, rng, players, n, zero_now=False, tf=None):
    """players: list of (mean, pos, nfl, ytag). returns array [n, len(players)] of scores."""
    out = np.zeros((n, len(players)))
    for j, (m, pos, nfl, yt) in enumerate(players):
        if m <= 0: continue
        e = noise.z(pos, rng, n)
        if tf is not None and nfl in tf: e = math.sqrt(RHO) * tf[nfl] + math.sqrt(1 - RHO) * e
        s = m + noise.sd(pos, np.array([m]))[0] * e
        s = np.maximum(s, 0.0 if pos == "K" else (-4.0 if pos == "DEF" else -2.0))
        if zero_now and yt in ZERO: s = np.where(rng.random(n) < ZERO[yt], 0.0, s)
        out[:, j] = s
    return out

# ---------------------------------------------------------------- lineups
def best_lineup(players, slots, wk):
    """players: list of dicts with wk values; greedy the way the Scout fills seats (fixed slots first, flex last)."""
    pool = sorted(((p["wk"].get(str(wk), 0.0), p["pos"], i) for i, p in enumerate(players) if p.get("slot") != "IR" or p["wk"].get(str(wk), 0) > 0),
                  reverse=True)
    used, out = set(), []
    order = sorted(range(len(slots)), key=lambda i: slots[i] in FLEX)
    pick = {}
    for si in order:
        s = slots[si]
        c = next(((v, i) for v, pos, i in pool if i not in used and pos in ok(s)), None)
        if c: used.add(c[1]); pick[si] = c[1]
    return [pick.get(si) for si in range(len(slots))]

# ---------------------------------------------------------------- Dec 4 2026 (Dom: "you're going to fix that weather thing now")
# 1) WEATHER: this week's forecast (feeds/weather.json, outdoor games only) scales each man's mean for the current week.
#    Passing (QB/WR/TE) loses with gusts over 20 mph and with rain; kickers lose 1.5x as much; running backs a quarter as much;
#    both defenses in that game gain a quarter as much. Calibrated so the Dec 6 Tennessee storm (gusts 37, 8 mm) = 0.85 passing.
YSLOT = {"W/R/T": "FLEX", "Q/W/R/T": "SUPERFLEX", "W/T": "FLEX", "R/W/T": "FLEX"}
def weather_mults(wk):
    try: W = json.load(open(f"{REPO}/feeds/weather.json"))
    except Exception: return {}
    out = {}
    for g in W.get("games", []):
        parts = g.get("game_id", "").split("_")
        if len(parts) != 4 or int(parts[1]) != int(wk) or g.get("roof") != "outdoors": continue
        gust = float(g.get("gust_mph_max") or 0); mm = float(g.get("precip_in_total_mm") or 0)
        hit = min(0.20, 0.004 * max(0.0, gust - 20) + 0.01 * min(mm, 10.0))
        if hit <= 0.01: continue
        m = dict(QB=1 - hit, WR=1 - hit, TE=1 - hit, K=1 - min(0.30, 1.5 * hit), RB=1 - 0.25 * hit, DEF=1 + 0.25 * hit,
                 game=g["game_id"], gust=gust, mm=mm)
        for t in parts[2:]: out[t] = m
    return out

def apply_weather(players, wk, mults):
    """copies of players with this week's mean scaled by the game's weather; untouched when no forecast hit."""
    w = str(wk); res = []
    for p in players:
        m = mults.get(p.get("nfl"))
        if m and p["pos"] in m and p["wk"].get(w, 0) > 0:
            p = dict(p); p["wk"] = dict(p["wk"]); p["wk"][w] = p["wk"][w] * m[p["pos"]]; p["wx"] = round(m[p["pos"]], 3)
        res.append(p)
    return res

# 2) THIS WEEK'S LINEUP, no Yahoo numbers. Dec 8 2026 (Dom: "You're supposed to figure it with my best lineup too... That's
#    supposed to be a rule"): EVERY team, Dom's included, plays his best lineup, except that a starter whose game has begun is
#    locked in his seat and a benched man whose game has begun can't come in. Before Dec 8 Dom was scored with the lineup set on
#    Yahoo, so bye players left in (Pickens, Dak) counted as zeros while rivals got their best - every headline ran low.
#    The lineup as set on Yahoo is still scored separately (yahoo_lineup) and shown as a "fix your lineup" warning.
#    Replaces Yahoo's live "points left" for Dom's game (rule 10.2: forget Yahoo for this week).
def yahoo_lineup(R, slots):
    """Dom's lineup exactly as set on Yahoo right now (for the "fix your lineup" warning only)."""
    seat = lambda p: YSLOT.get(p.get("slot"), p.get("slot")); pick = {}
    for i, p in enumerate(R):
        s = seat(p)
        if s in ("BN", "IR", None): continue
        for si, sl in enumerate(slots):
            if si not in pick and sl == s: pick[si] = i; break
    return [pick.get(si) for si in range(len(slots))]

def now_lineup(R, slots, wk, frac, mine):
    mine = False      # Dec 8 2026: Dom plays his best lineup like everyone else (see note above)
    started = lambda p: frac.get(p.get("nfl"), 1.0) < 1.0
    seat = lambda p: YSLOT.get(p.get("slot"), p.get("slot"))
    pick = {}; used = set()
    for i, p in enumerate(R):
        s = seat(p)
        if s in ("BN", "IR", None): continue
        if mine or started(p):
            for si, sl in enumerate(slots):
                if si not in pick and sl == s: pick[si] = i; used.add(i); break
    if mine and pick: return [pick.get(si) for si in range(len(slots))]
    free = [si for si in range(len(slots)) if si not in pick]
    cand = [p for i, p in enumerate(R) if i not in used and not started(p)]
    idx = [i for i, p in enumerate(R) if i not in used and not started(p)]
    sub = best_lineup(cand, [slots[si] for si in free], wk)
    for k, si in enumerate(free):
        if sub[k] is not None: pick[si] = idx[sub[k]]
    return [pick.get(si) for si in range(len(slots))]

# ---------------------------------------------------------------- league data
def latest_pull(need=None):
    # Nov 10 (Dom: "Record in the race, wins/losses not listed"): since Monday the pulls carry only matchups, so the newest pull
    # had no standings and every team read 0-0. With `need`, take the newest pull that actually has that file.
    for f in reversed(sorted(glob.glob(f"{REPO}/yahoo_drop/_inbox/pull_*.json"))):
        d = json.load(open(f))
        # Dec 15: a playoff-week standings read is "<league>#NONE" with no rows - it does not count as having standings
        if need is None or any(need in k and "^" in v for k, v in d.get("files", {}).items()): return d
    return None

def standings(lid, names):
    d = latest_pull("standings"); rec = {}; divs = {}; miss = []
    if not d: return rec, divs, "no standings file"
    f = next((v for k, v in d["files"].items() if "standings" in k), "")
    inv = {v.replace("’", "'"): k for k, v in names.items()}
    for line in f.splitlines():
        if not line.startswith(lid + "#"): continue
        div = None
        for item in line.split("#", 1)[1].split("|"):
            x = item.split("^")
            if len(x) < 4: div = item.strip(); continue
            nm = x[1].replace("’", "'"); tid = inv.get(nm)
            if tid is None and nm.startswith("Dark Knight"): tid = next((k for k, v in names.items() if v.startswith("Dark Knight")), None)
            w, l, t = (int(a) for a in x[2].split("-"))
            pf = float(x[4] if lid != "864215" else x[3])
            if tid is None: miss.append((nm, w, l, t, pf, div)); continue
            rec[tid] = dict(w=w, l=l, t=t, pf=pf, name=names[tid]); divs[tid] = div
    # Nov 14 (DK1 "Rolling With Romo" renamed itself "SkeetSkeetSkeetabooo" - the sim lost a 5-4 team's record and division):
    # a renamed team is matched by elimination when exactly one standings row and one team id are left over
    left = [k for k in names if k not in rec]
    if len(miss) == 1 and len(left) == 1:
        nm, w, l, t, pf, div = miss[0]; rec[left[0]] = dict(w=w, l=l, t=t, pf=pf, name=nm); divs[left[0]] = div
    elif miss: print(f"STANDINGS {lid}: unmatched team names {[m[0] for m in miss]} vs ids {left}")
    return rec, divs, d.get("read_pt", "")

def load_league(lgk):
    S = json.load(open(f"{SCOUT}/sim_input_{lgk}.json"))
    f = float(S.get("yb_factor", 1.0))
    for t, R in S["teams"].items():          # even out model-only rivals vs Yahoo-blended Dom (see the Scout's note)
        for p in R:
            if not p.get("yb") and f != 1.0: p["wk"] = {w: round(v * f, 2) for w, v in p["wk"].items()}
    SCH = json.load(open(f"{REPO}/yahoo_drop/sim/league_schedule.json"))
    lid = LG[lgk]; names = SCH["names"][lid]; cfg = SCH["settings"][lid]
    sched = {int(w): [tuple(p.split("-")) for p in s.split()] for w, s in SCH["schedule"][lid].items()}
    rec, divs, stamp = standings(lid, names)
    # this week, for the two teams in Dom's game: Ratcliffe's number leads (Oct 28, Dom) - it is already the Scout's value
    # for every man he projects. Only a man he doesn't list takes the meter's Gotham/Yahoo average (Sleeper is off).
    now = int(S["now"]); me = str(S["me"]); used = 0
    mf = next((f for f in (os.path.join(os.environ.get("DK_METER", ""), f"meter_wk{now}.json"), f"{REPO}/dispatch_out/meter_wk{now}.json") if f and os.path.exists(f)), None)
    # Dec 15 (playoffs): the schedule file stops at Week 14, so a playoff week had no game for Dom and every number came out NaN.
    # Dom's playoff opponent comes from the live matchup read (the meter's "opp" name) and is added as this week's only game.
    # Dec 15 (Dom: "fix the simulator" - DK4 Week 15 was simmed vs Killer Ko-Gees, Yahoo has Team Other): the Yahoo API
    # scoreboard is the truth for this week's game and goes first; the meter's name is only the fallback.
    try:
        _A = json.load(open(f"{REPO}/yahoo_api/latest.json"))["leagues"]
        _AL = next((x for x in _A.values() if str(x.get("league_key", "")).split(".")[-1] == LG[lgk]), None)
        _m = next((m for m in (_AL or {}).get("scoreboard") or [] if str(m.get("week")) == str(now)
                   and any(str(t.get("id")) == me for t in m["teams"])), None)
        if _m:
            _oid = next(str(t["id"]) for t in _m["teams"] if str(t.get("id")) != me)
            if now > REG_LAST or not any(me in g for g in sched.get(now, [])):
                sched[now] = [g for g in sched.get(now, []) if me not in g and _oid not in g] + [(me, _oid)]
    except Exception as _e: print(f"{lgk}: Yahoo API opponent check skipped ({_e})")
    if mf and not any(me in g for g in sched.get(now, [])):
        try:
            _on = (json.load(open(mf))["leagues"].get(LAB[lgk]) or {}).get("opp")
            _inv = {v.replace("’", "'"): k for k, v in names.items()}
            _oid = _inv.get((_on or "").replace("’", "'"))
            if _oid: sched[now] = [(me, str(_oid))]
        except Exception: pass
    if mf:
        M = json.load(open(mf))["leagues"].get(LAB[lgk])
        opp = next((b if a == me else a for a, b in sched.get(now, []) if me in (a, b)), None)
        if M and opp:
            def k_(n): return re.sub(r"[^a-z]", "", re.sub(r"\b(jr|sr|ii|iii|iv)\b\.?", "", n.lower()))
            for side, tid in (("me", me), ("op", opp)):
                blend = {}
                rows = list((M.get("starters") or {}).get(side, [])) + (list(M.get("bench") or []) if side == "me" else [])
                for p in rows:
                    if True:
                        v = [p.get(c) for c in ("gotham", "yahoo") if isinstance(p.get(c), (int, float))]
                        if len(v) >= 2: blend[k_(p["player"])] = sum(v) / len(v)
                for p in S["teams"][tid]:
                    b = blend.get(k_(p["name"]))
                    if b is not None and not p.get("rc") and p["wk"].get(str(now), 0) > 0: p["wk"][str(now)] = round(b, 2); used += 1
    return dict(lgk=lgk, S=S, lid=lid, names=names, cfg=cfg, sched=sched, rec=rec, divs=divs, stamp=stamp, blend_used=used,
                live=live_week(lid, now, LAB[lgk], me, next((b if a == me else a for a, b in sched.get(now, []) if me in (a, b)), None)))

def live_week(lid, now, lab, me, opp):
    """Nov 9 (Dom: "fix it"): once this week's games start, every team's real points count. Monday's brief had DK II at 52%
    and DK IV at 53% to win this week while Yahoo, with Sunday already played, had both at 0% - the sim was replaying
    games that were over.
      points so far, every team  - Yahoo API scoreboard (all matchups)
      what's left, by NFL team   - the nflverse schedule: not kicked off = all of it, final = none, in progress = the share
                                   of about 3h15m still to go (the same clock the live meter uses)
      Dom's own game             - the live meter's Yahoo projected finals for both sides (it knows who is still to play)
    Returns {} before the week starts."""
    try:
        j = json.load(open(f"{REPO}/yahoo_api/latest.json"))
        v = next(x for x in j["leagues"].values() if str(x.get("league_key", "")).endswith(".l." + lid))
        pts = {}
        for m in v.get("scoreboard") or []:
            if str(m.get("week")) != str(now) or m.get("status") not in ("midevent", "postevent"): continue
            for t in m.get("teams", []): pts[str(t["id"])] = float(t.get("points") or 0)
        if not pts: return {}
        frac = {}
        gf = next((f for f in (os.environ.get("DK_GAMES", ""), "/home/claude/dksys/data/latest/games.csv",
                               "/home/claude/dksys/gate/fresh/games.csv") if f and os.path.exists(f)), None)
        G = pd.read_csv(gf, low_memory=False)
        G = G[(G.season == 2026) & (G.game_type == "REG") & (G.week == now)]
        tz = __import__("zoneinfo").ZoneInfo("America/New_York"); nowu = dt.datetime.now(dt.timezone.utc)
        fixT = {"LA": "LAR", "JAC": "JAX", "WSH": "WAS"}
        for r in G.itertuples():
            k = dt.datetime.strptime(f"{r.gameday} {r.gametime}", "%Y-%m-%d %H:%M").replace(tzinfo=tz)
            el = (nowu - k).total_seconds() / 60
            f = 0.0 if not pd.isna(r.result) else 1.0 if el <= 0 else 0.0 if el >= 240 else max(0.03, 1 - el / 195)
            for tm in (r.home_team, r.away_team): frac[tm] = f; frac[fixT.get(tm, tm)] = f
        # Nov 24 2026 (Dom: "Fix it"): Yahoo marks the new week "midevent" with 0.00 points as soon as it opens on Tuesday,
        # so the sim treated Week 12 as under way before any game, used Yahoo's as-set lineups (empty slots and all) and
        # skipped the lineup check - DK I read 84% to win. Live only once at least one of this week's games has kicked off.
        if not frac or all(v >= 1.0 for v in frac.values()):
            return {}
        left = {}
        mf = next((f for f in (os.path.join(os.environ.get("DK_METER", ""), f"meter_wk{now}.json"), f"{REPO}/dispatch_out/meter_wk{now}.json") if f and os.path.exists(f)), None)
        if mf and opp:
            M = json.load(open(mf))["leagues"].get(lab) or {}
            ty = (M.get("totals") or {}).get("yahoo")
            if ty and len(ty) == 2:
                for tid, tot in ((me, ty[0]), (opp, ty[1])):
                    if tid in pts: left[tid] = max(float(tot) - pts[tid], 0.0)
        return dict(pts=pts, frac=frac, left=left)
    except Exception as e:
        print(f"  (live week not read for {lab}: {e} - this week simulated from scratch)")
        return {}

# ---------------------------------------------------------------- one league, all remaining games
def season(L, noise, n=N, seed=7, rosters=None, lineups_override=None):
    """returns dict with per-team playoff %, wins, Dom's weekly win %, score samples for this week."""
    S = L["S"]; slots = S["slots"]; now = int(S["now"]); me = str(S["me"])
    rosters = rosters or S["teams"]
    teams = sorted(rosters, key=int)
    rng = np.random.default_rng(seed)
    nfl_teams = sorted({p["nfl"] for t in teams for p in rosters[t]} | {p["nfl"] for p in S["pool"]})
    W = {t: np.full(n, L["rec"].get(t, {}).get("w", 0), float) for t in teams}
    PF = {t: np.full(n, L["rec"].get(t, {}).get("pf", 0.0)) for t in teams}
    out = dict(week_win={}, week_scores={}, lineups={})
    for wk in range(now, max(REG_LAST, now) + 1):   # Dec 15: a playoff week is played too (Dom's game only)
        tf = {k: v for k, v in zip(nfl_teams, rng.standard_normal((len(nfl_teams), n)))}
        score = {}
        for t in teams:
            LVq = L.get("live") or {}
            lu = (lineups_override or {}).get((t, wk)) or (now_lineup(rosters[t], slots, wk, LVq.get("frac", {}), t == me) if wk == now else best_lineup(rosters[t], slots, wk))
            pl = [rosters[t][i] for i in lu if i is not None]
            means = [(p["wk"].get(str(wk), 0.0), p["pos"], p["nfl"], p.get("ytag", "")) for p in pl]
            arr = draw(noise, rng, means, n, zero_now=(wk == now), tf=tf)
            score[t] = arr.sum(axis=1)
            LV = L.get("live") or {}
            if wk == now and t in LV.get("pts", {}):
                # week under way: real points so far + each man's share still to play; his random swing shrinks with it
                fr = np.array([LV["frac"].get(x[2], 0.0) for x in means]) if means else np.zeros(0)
                mu = np.array([max(x[0], 0.0) for x in means]) if means else np.zeros(0)
                dev = ((arr - mu) * np.sqrt(fr)).sum(axis=1) if means else 0.0
                left = float((mu * fr).sum())
                # Dec 4: Yahoo's "points left" no longer overrides the experts (rule 10.2) - left = expert means x share still to play
                score[t] = LV["pts"][t] + left + dev
            if t == me and wk == now: out["lineups"][wk] = [(slots[k], rosters[t][i]["name"] if i is not None else None) for k, i in enumerate(lu)]
        med = np.median(np.vstack([score[t] for t in teams]), axis=0) if L["cfg"]["median"] else None
        for a, b in L["sched"].get(wk, []):
            if a not in score or b not in score: continue
            wa = (score[a] > score[b]).astype(float) + .5 * (score[a] == score[b])
            W[a] += wa; W[b] += 1 - wa
            if me in (a, b):
                mine = wa if a == me else 1 - wa; out["week_win"][wk] = float(mine.mean())
                if wk == now: out["week_scores"] = dict(me=score[me], opp=score[b if a == me else a], opp_id=(b if a == me else a))
        if med is not None:
            for t in teams: W[t] += (score[t] > med).astype(float)
        for t in teams: PF[t] += score[t]
    # playoff cut: 6 teams; division winners first where the league seeds them on top
    T = np.array(teams); Wm = np.vstack([W[t] for t in teams]); Pm = np.vstack([PF[t] for t in teams])
    key = Wm * 1e5 + Pm                      # wins, then points for
    inn = np.zeros_like(Wm, dtype=bool); seed1 = np.zeros_like(Wm)
    if L["cfg"]["division_winners_top_seeds"] and L["divs"]:
        for dv in set(L["divs"].values()):
            idx = [i for i, t in enumerate(teams) if L["divs"].get(t) == dv]
            if not idx: continue
            wi = np.array(idx)[np.argmax(key[idx], axis=0)]
            inn[wi, np.arange(n)] = True
    order = np.argsort(-key, axis=0)
    for c in range(n):
        k = int(inn[:, c].sum())
        for i in order[:, c]:
            if k >= 6: break
            if not inn[i, c]: inn[i, c] = True; k += 1
    rank = np.argsort(np.argsort(-key, axis=0), axis=0) + 1
    out["teams"] = {t: dict(name=L["names"].get(t, t), playoff=float(inn[i].mean()), wins=float(Wm[i].mean()),
                            first=float((rank[i] == 1).mean())) for i, t in enumerate(teams)}
    out["me"] = me
    return out

def whatif(L, noise, drop, add, n=N, seed=7):
    """replay the same draws with Dom's roster changed: drop a name, add a pool player."""
    S = L["S"]; me = str(S["me"]); R = {t: list(v) for t, v in S["teams"].items()}
    pa = next((p for p in S["pool"] if p["name"] == add), None)
    if pa is None: return None
    R[me] = [p for p in R[me] if p["name"] != drop] + [dict(pa, slot="BN")]
    return season(L, noise, n, seed, rosters=R)

def lineup_swaps(L, noise, n=N, seed=11):
    """this week only: draw every man on Dom's roster and the opponent's best lineup ONCE, then score each legal
    bench-for-starter swap on the same draws (so the difference is the swap, not luck)."""
    S = L["S"]; me = str(S["me"]); now = int(S["now"]); slots = S["slots"]; R = S["teams"][me]
    opp = next((b if a == me else a for a, b in L["sched"].get(now, []) if me in (a, b)), None)
    if opp is None: return None, []
    if L.get("live"): return None, []      # Nov 9: week under way - pregame swap math no longer applies (the live meter handles late swaps)
    rng = np.random.default_rng(seed)
    nfl = sorted({p["nfl"] for p in R} | {p["nfl"] for p in S["teams"][opp]})
    tf = {k: v for k, v in zip(nfl, rng.standard_normal((len(nfl), n)))}
    mine = draw(noise, rng, [(p["wk"].get(str(now), 0.0), p["pos"], p["nfl"], p.get("ytag", "")) for p in R], n, zero_now=True, tf=tf)
    olu = [i for i in best_lineup(S["teams"][opp], slots, now) if i is not None]
    OP = S["teams"][opp]
    theirs = draw(noise, rng, [(OP[i]["wk"].get(str(now), 0.0), OP[i]["pos"], OP[i]["nfl"], OP[i].get("ytag", "")) for i in olu], n, zero_now=True, tf=tf).sum(axis=1)
    lu = best_lineup(R, slots, now); idx = [i for i in lu if i is not None]
    def win(ix): s_ = mine[:, ix].sum(axis=1); return float(((s_ > theirs) + .5 * (s_ == theirs)).mean())
    base = win(idx)
    starters = set(idx); bench = [i for i, p in enumerate(R) if i not in starters and p["wk"].get(str(now), 0) > 0 and p.get("slot") != "IR"]
    res = []
    for k, si in enumerate(lu):
        if si is None: continue
        for b in bench:
            if R[b]["pos"] not in ok(slots[k]): continue
            alt = [b if i == si else i for i in idx]
            w = win(alt)
            res.append(dict(out=R[si]["name"], into=R[b]["name"], slot=slots[k], win=w, delta=w - base,
                            mean_out=R[si]["wk"][str(now)], mean_in=R[b]["wk"][str(now)]))
    return base, sorted(res, key=lambda x: -x["delta"])

# ---------------------------------------------------------------- run all four, write the report
def main():
    noise = Noise(f"{REPO}/dispatch_out/scoreboard/graded.csv")
    od = f"{REPO}/dispatch_out/sim"; os.makedirs(od, exist_ok=True)
    now_pt = dt.datetime.now(__import__("zoneinfo").ZoneInfo("America/Los_Angeles"))
    stamp = f"{now_pt:%a %b} {now_pt.day}, {now_pt.hour % 12 or 12}:{now_pt:%M} {'AM' if now_pt.hour < 12 else 'PM'} PT"
    J = dict(run=stamp, sims=N, noise={p: dict(a=round(a, 2), b=round(b, 3), n=noise.n[p]) for p, (a, b) in noise.fit.items()}, leagues={})
    T = [f"THE SIMULATOR - {stamp} - {N:,} seasons per league, best lineups for everyone, misses drawn from {sum(noise.n.values())} graded projections"]
    try: _ACT = {x.replace(" ", "") for x in json.load(open(f"{REPO}/config/active_leagues.json"))["active"]}   # Dec 15 (Dom): only leagues still playing
    except Exception: _ACT = set(LG)
    for lgk in [k for k in LG if k in _ACT]:
        try: L = load_league(lgk)
        except Exception as e:
            T.append(f"\n{LAB[lgk]}: NOT RUN - {e}"); continue
        S = L["S"]; me = str(S["me"]); now = int(S["now"])
        base = season(L, noise)
        mt = base["teams"][me]; ws = base["week_scores"]
        if now > REG_LAST and any(me in g for g in L["sched"].get(now, [])): mt = dict(mt, playoff=1.0)   # Dec 15: a playoff game means he is in
        wk_win = base["week_win"].get(now, float("nan"))
        p10, p50, p90 = (np.percentile(ws["me"], q) for q in (10, 50, 90)) if ws else (0, 0, 0)
        o10, o50, o90 = (np.percentile(ws["opp"], q) for q in (10, 50, 90)) if ws else (0, 0, 0)
        lw, allswaps = lineup_swaps(L, noise)
        # Dec 8: the lineup as set on Yahoo vs the best lineup - warn when it costs 1+ point of win chance
        set_win = None
        if not L.get("live"):
            try:
                ys = season(L, noise, lineups_override={(me, now): yahoo_lineup(S["teams"][me], S["slots"])})
                set_win = ys["week_win"].get(now)
            except Exception: set_win = None
        swaps = [s for s in allswaps if s["delta"] >= .005][:3]
        # pickups: the Scout's pool players that would start for Dom some week, each with the Scout-style drop (lowest season value)
        mine = S["teams"][me]
        def season_val(p): return sum(v for w, v in p["wk"].items() if int(w) <= REG_LAST)
        drops = sorted([p for p in mine if p.get("slot") != "IR" and p["pos"] not in ("K",)], key=season_val)
        tests = []
        # men the Scout itself flags as unbacked (no Yahoo or Sleeper number agrees) are not tested - garbage in, garbage out
        try:
            wl = json.load(open(f"{SCOUT}/scout_board_{lgk}.json")).get("watch", [])
            unbacked = {m.group(1) for w in wl for m in [re.match(r"Watch: (.+?) \(", w)] if m and ("isn't backed" in w or "only the Scout's model" in w)}
        except Exception: unbacked = set()
        for pa in [p for p in sorted(S["pool"], key=lambda p: -season_val(p)) if p["name"] not in unbacked][:12]:
            same = [d for d in drops if d["pos"] == pa["pos"]] or drops
            dr = same[0]
            r = whatif(L, noise, dr["name"], pa["name"])
            if r is None: continue
            tests.append(dict(add=pa["name"], pos=pa["pos"], nfl=pa["nfl"], acq=pa.get("acq", ""), drop=dr["name"],
                              playoff=r["teams"][me]["playoff"], d_playoff=r["teams"][me]["playoff"] - mt["playoff"],
                              d_week=r["week_win"].get(now, 0) - wk_win))
        tests.sort(key=lambda x: -x["d_playoff"])
        oppid = ws.get("opp_id") if ws else None
        J["leagues"][lgk] = dict(league=LAB[lgk], week=now, standings_read=L["stamp"], week_win=wk_win, playoff=mt["playoff"], wins=mt["wins"],
                                 first=mt["first"], opp=L["names"].get(oppid, oppid), scores=dict(me=[p10, p50, p90], opp=[o10, o50, o90]),
                                 weeks=base["week_win"], swaps=swaps, tests=tests, set_lineup_win=set_win,
                                 table=sorted(base["teams"].values(), key=lambda x: -x["playoff"]))
        T.append(f"\n{LAB[lgk]} - Week {now}{' (under way)' if L.get('live') else ''} vs {L['names'].get(oppid, oppid)}: win {wk_win:.0%}  |  playoffs {mt['playoff']:.0%}, about {mt['wins']:.1f} wins")
        T.append(f"  Your score: 10% chance under {p10:.0f}, middle {p50:.0f}, 10% chance over {p90:.0f}  |  theirs {o10:.0f} / {o50:.0f} / {o90:.0f}")
        T.append("  Rest of the regular season, chance to win each game: " + ", ".join(f"Wk {w} {v:.0%}" for w, v in sorted(base["week_win"].items()) if w > now))
        for s in swaps: T.append(f"  Lineup: start {s['into']} over {s['out']} ({s['slot']}) - win {lw:.0%} -> {s['win']:.0%} (same draws)")
        if set_win is not None and wk_win - set_win >= .01:
            holes = [p["name"] for i, p in enumerate(S["teams"][me]) if i in set(x for x in yahoo_lineup(S["teams"][me], S["slots"]) if x is not None) and p["wk"].get(str(now), 0) <= 0]
            T.append(f"  FIX YOUR LINEUP: as set on Yahoo you're {set_win:.0%} to win, {wk_win:.0%} with your best lineup" + (f" - zero in a starting seat: {', '.join(holes)}" if holes else ""))
        if L.get("live"): T.append("  Week under way - this week's chance counts the points already scored (Yahoo API scoreboard); no pregame swap check")
        elif not swaps: T.append("  Lineup: no bench swap raises your chance this week")
        good = [t for t in tests if t["d_playoff"] >= .01]
        for t in good[:4]: T.append(f"  Move test: add {t['add']} ({t['pos']} {t['nfl']}, {t['acq']}), drop {t['drop']} - playoffs {mt['playoff']:.0%} -> {t['playoff']:.0%}")
        if not good: T.append("  Move test: no free agent or waiver player tested raises your playoff odds by 1 point or more")
    json.dump(J, open(f"{od}/sim_latest.json", "w"), indent=1, default=float)
    open(f"{od}/sim_latest.txt", "w").write("\n".join(T) + "\n")
    print("\n".join(T))

if __name__ == "__main__":
    main()
