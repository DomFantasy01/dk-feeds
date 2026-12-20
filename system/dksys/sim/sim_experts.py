"""THE EXPERT PANEL SIMULATOR (Nov 24 2026, Dom: "If he's off, the whole thing's done ... We need a comparison so our checks
and balances make sense" and "you're going to include the 15th through the 17th").

The same season simulator (sim.py), run once per expert, side by side:
  Ratcliffe   this week + his rest-of-season per-game number for Weeks 13-17 (ftn_scored.csv, each league's scoring)
  Clay        week by week through Week 17 (clay_scored.csv)
  DraftSharks week by week (draftsharks_scored.csv)
  Koerner, Vegas, RotoBaller, DrRoto   this week only (DrRoto = Dr. Roto, pillar 2 beside Ratcliffe since Nov 24) (they publish nothing later); later weeks use the system's number
Every player on every roster and on the wire takes that expert's number; where the expert has no number for a man,
the system's own value (the Scout's, Ratcliffe-led) fills in, and the report says how many were filled.

New over sim.py: the playoffs are played. Six seeds (division winners on top where the league does that), seeds 1-2
sit out Week 15, 3v6 and 4v5 in Week 15, reseeded semifinal Week 16 (top seed left plays the lowest), final Week 17.
So every number is three numbers: make the playoffs, reach the final, win the title.

Move scan: every wire player (free agent or waiver) is tested in Dom's dead roster spot (default: his lowest-value
bench man), on the same draws, under every expert. A move is GREEN when it raises title odds under at least two experts
with weekly numbers through Week 17 and lowers it under none of them by more than the gain; SPLIT when experts disagree.
Nothing here is a move - Dom decides.

  python3 sim_experts.py DKI [DKII ...]       env: DK_REPO, DK_SCOUT_DIR, DK_SIMS (default 3000), DK_DROP (name, optional)
"""
import os, sys, json, re, copy, math
import numpy as np, pandas as pd
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import sim

REPO = sim.REPO
N = int(os.environ.get("DK_SIMS", "3000"))
LGN = {"DKI": 1, "DKII": 2, "DKIII": 3, "DKIV": 4}
WEEKS = [str(w) for w in range(12, 18)]
PLAYOFF = (15, 16, 17)
DEFKEY = {"49ers": "SF", "Bears": "CHI", "Bengals": "CIN", "Bills": "BUF", "Broncos": "DEN", "Browns": "CLE", "Buccaneers": "TB",
          "Cardinals": "ARI", "Chargers": "LAC", "Chiefs": "KC", "Colts": "IND", "Commanders": "WAS", "Cowboys": "DAL", "Dolphins": "MIA",
          "Eagles": "PHI", "Falcons": "ATL", "Giants": "NYG", "Jaguars": "JAX", "Jets": "NYJ", "Lions": "DET", "Packers": "GB",
          "Panthers": "CAR", "Patriots": "NE", "Raiders": "LV", "Rams": "LA", "Ravens": "BAL", "Saints": "NO", "Seahawks": "SEA",
          "Steelers": "PIT", "Texans": "HOU", "Titans": "TEN", "Vikings": "MIN"}

def k_(n): return re.sub(r"[^a-z]", "", re.sub(r"\b(jr|sr|ii|iii|iv|v)\b\.?", "", str(n).lower()))

def _read(name):
    f = f"{REPO}/dispatch_out/{name}"
    return pd.read_csv(f) if os.path.exists(f) and os.path.getsize(f) > 60 else pd.DataFrame()

def expert_tables(lgk, now=12):
    """{expert: {(key, pos): {week: value}}} in that league's scoring, plus when each was read.
    Nov 30: the this-week number ("wk") is filed under the week it is FOR - the file's own week column when it has one, else the
    league's current week - not a fixed "12" (in Week 13 the weekly-only experts would otherwise all have been system fill)."""
    lg = LGN[lgk]; out = {}; read = {}; now = int(now)
    def fwk(df):
        for c in ("read_week", "week"):
            if c in df and len(df) and str(df[c].iloc[0]).strip() not in ("", "nan"): return str(int(float(df[c].iloc[0])))
        return str(now)
    def keyed(df, namecol="name", poscol="pos", teamcol="team"):
        df = df[df.lg == lg]
        for r in df.itertuples(index=False):
            d = r._asdict(); pos = "DEF" if str(d[poscol]) in ("DST", "DEF", "D/ST") else str(d[poscol])
            key = str(d.get(teamcol, "")) if pos == "DEF" else k_(d[namecol])
            yield key, pos, d
    C = _read("clay_scored.csv")
    if len(C):
        T = {}
        for key, pos, d in keyed(C):
            v = {w: d[f"w{w}"] for w in WEEKS if f"w{w}" in d}; v.setdefault(str(now), d["wk"])
            T[(key, pos)] = v
        out["Clay"] = T; read["Clay"] = str(C.read.iloc[0])
    D = _read("draftsharks_scored.csv")
    if len(D):
        T = {}
        for key, pos, d in keyed(D):
            T[(key, pos)] = {"12": d["wk"], "13": d["w13"], "14": d["w14"], "15": d["w15"], "16": d["w16"], "17": d["w17"]}
        out["DraftSharks"] = T; read["DraftSharks"] = str(D.read.iloc[0])
    F = _read("ftn_scored.csv")
    if len(F):
        T = {}
        for key, pos, d in keyed(F):
            ros = d.get("ros_pg"); v = {str(now): d["wk"]}
            for w in WEEKS:
                if int(w) > now: v[w] = ros if ros == ros else None       # bye weeks are zeroed later from the system's calendar
            T[(key, pos)] = v
        out["Ratcliffe"] = T; read["Ratcliffe"] = str(F.read_pt.iloc[0])
    for nm, f in (("Koerner", "koerner_scored.csv"), ("Vegas", "vegas_scored.csv"), ("RotoBaller", "rotoballer_scored.csv"), ("DrRoto", "drroto_scored.csv")):   # Nov 24 (Dom): Dr. Roto, pillar 2, this week only
        X = _read(f)
        if len(X):
            T = {}
            wkx = fwk(X)
            for key, pos, d in keyed(X): T[(key, pos)] = {wkx: d["wk"]}
            out[nm] = T; read[nm] = str(X.read_pt.iloc[0] if "read_pt" in X else X.read.iloc[0])
    return out, read

# Nov 28 2:40 PM (Dom, SETTLED; built into the sim Nov 30) - BEST EXPERTS, the same rule as DK Live's main dial (part4.js bestPicks):
# THIS WEEK at each position = the AVERAGE of the top two graded experts there (dispatch_out/expert_grades.json, "fact" grade, qualified
# only); if only one of the two posted a number for the man, his number stands. LATER WEEKS (pickups/drops/playoffs) = the average of
# Ratcliffe's and Clay's rest-of-season numbers (either alone when the other is silent). K/DEF (not graded) = Ratcliffe.
# Every 2+ point split between the two averaged numbers is recorded (BEST_SPLITS) so it can be flagged before kickoff.
GNAME = {"Ratcliffe": "Ratcliffe", "Clay": "Clay", "Koerner": "Koerner", "Vegas": "Vegas", "RotoBaller": "RotoBaller", "Dr. Roto": "DrRoto"}
BEST_SPLITS = []
def top_two():
    try: G = json.load(open(f"{REPO}/dispatch_out/expert_grades.json"))
    except Exception: return {}
    out = {}
    for ps, v in (G.get("positions") or {}).items():
        names = v.get("averaged") or [r["name"] for r in v.get("experts", []) if r.get("ok")][:2]
        out[ps] = [GNAME[n] for n in names if n in GNAME][:3]   # TE carries Dr. Roto as a third voice (Dom, Dec 2)
    return out
def best_table(tables, now):
    TT = top_two(); now = str(int(now)); best = {}; BEST_SPLITS.clear()
    keys = set().union(*[set(T) for T in tables.values()]) if tables else set()
    for k in keys:
        pos = k[1]; v = {}
        two = TT.get(pos) or ["Ratcliffe"]
        xs = [(e, tables[e][k].get(now)) for e in two if e in tables and k in tables[e]]
        xs = [(e, float(x)) for e, x in xs if x is not None and x == x]
        if xs:
            v[now] = sum(x for _, x in xs) / len(xs)
            if len(xs) >= 2:
                lo, hi = min(xs, key=lambda t: t[1]), max(xs, key=lambda t: t[1])
                if hi[1] - lo[1] >= 2: BEST_SPLITS.append(dict(key=k[0], pos=pos, week=now, a=hi, b=lo))
        for w in WEEKS:
            if int(w) <= int(now): continue
            ys = [float(tables[e][k][w]) for e in ("Ratcliffe", "Clay") if e in tables and k in tables[e] and tables[e][k].get(w) is not None and tables[e][k][w] == tables[e][k][w]]
            if ys: v[w] = sum(ys) / len(ys)
        if v: best[k] = v
    return best

# Nov 28 2026 (Dom: "fix that"): the sim still needs a number for every man in the league to play the games, so where an expert
# is silent the system's number stands in - but that stand-in is NOT the expert's opinion. Every man now carries "xown" (the weeks
# this expert really projected him), and a move is only credited to an expert when he projected BOTH the man added and the man
# dropped (or, for start/sit, both men) - otherwise that expert is "no number", left out of the agreement count, never a vote.
def real(p, weeks, need=1):
    """True when this expert posted his own number for p in at least `need` of `weeks`."""
    return sum(1 for w in weeks if w in (p.get("xown") or [])) >= need

def apply_expert(S, table):
    """returns (teams, pool) with every man's weekly values from this expert; system value where the expert is silent.
    A week the system has at 0 (bye, out, IR) stays 0."""
    filled = [0, 0]
    def fix(p):
        p = dict(p); key = DEFKEY.get(p["name"], p["nfl"]) if p["pos"] == "DEF" else k_(p["name"])
        v = table.get((key, p["pos"])); wk = dict(p["wk"]); p["xown"] = []    # the weeks this expert really projected him
        for w in WEEKS:
            sysv = wk.get(w, 0.0)
            ev = None if v is None else v.get(w)
            if ev is None or not (ev == ev) or sysv <= 0:
                filled[1] += 1
                continue
            wk[w] = float(ev); filled[0] += 1; p["xown"].append(w)
        p["wk"] = wk; return p
    teams = {t: [fix(p) for p in R] for t, R in S["teams"].items()}
    pool = [fix(p) for p in S["pool"]]
    return teams, pool, filled

# ---------------------------------------------------------------- opponents fill their holes from the wire
# Dec 3 2026 (Dom: "why didn't you tell me the opponent has problems with his tight end?"): DK3's Week 13 opponent had Bowers OUT,
# Mason Taylor on a bye and Goedert doubtful - the sim gave him a ZERO at tight end and Dom a 70% chance, when any manager grabs
# a free tight end and it is really ~62%. Rule 19 is "assume his BEST lineup": for every rival, any starting seat his own roster
# leaves under 3 points (out, doubtful, bye, empty) gets the best free agent/waiver man for that seat that week - one man per
# week per league, never Dom's team. The fills are listed in res["fills"] so they can be shown and alerted on.
def fill_holes(teams, pool, S, me):
    slots = S["slots"]; now = int(S["now"]); taken = {}; fills = []
    def eff(p, w):
        v = p["wk"].get(str(w), 0.0)
        return v * (1 - sim.ZERO.get(p.get("ytag", ""), 0)) if w == now else v
    out = {t: list(R) for t, R in teams.items()}
    for t in sorted(out, key=int):
        if t == me: continue
        for w in [int(x) for x in WEEKS if int(x) >= now]:
            R = out[t]; lu = sim.best_lineup(R, slots, w)
            for si, i in enumerate(lu):
                have = eff(R[i], w) if i is not None else 0.0
                if have >= 3: continue
                used = taken.setdefault(w, set())
                c = max((q for q in pool if q["name"] not in used and q["pos"] in sim.ok(slots[si]) and q.get("slot") != "IR"),
                        key=lambda q: eff(q, w), default=None)
                if c is None or eff(c, w) - have < 2: continue
                used.add(c["name"])
                f = dict(c, slot="BN", wk={str(w): c["wk"].get(str(w), 0.0)}, fill_for=(R[i]["name"] if i is not None else "empty seat"), fill_week=w)
                f["name"] = c["name"]; out[t] = R + [f]
                fills.append(dict(team=t, week=w, seat=slots[si], hole=(R[i]["name"] if i is not None else "empty"), hole_tag=(R[i].get("ytag", "") if i is not None else ""),
                                  hole_pts=round(have, 1), fill=c["name"], fill_pts=round(eff(c, w), 1), fill_acq=c.get("acq", "")))
    return out, fills

# ---------------------------------------------------------------- the season with the playoffs played
def season_full(L, noise, rosters, n=N, seed=7):
    S = L["S"]; slots = S["slots"]; now = int(S["now"]); me = str(S["me"])
    teams = sorted(rosters, key=int)
    rng = np.random.default_rng(seed)
    nfl = sorted({p["nfl"] for t in teams for p in rosters[t]} | {p["nfl"] for p in S["pool"]})
    W = {t: np.full(n, L["rec"].get(t, {}).get("w", 0), float) for t in teams}
    PF = {t: np.full(n, L["rec"].get(t, {}).get("pf", 0.0)) for t in teams}
    week_win = {}; mywin = {}
    LV = L.get("live") or {}
    def scores(wk, tf, zero):
        sc = {}
        for t in teams:
            lu = sim.now_lineup(rosters[t], slots, wk, LV.get("frac", {}), t == me) if wk == now else sim.best_lineup(rosters[t], slots, wk)
            pl = [rosters[t][i] for i in lu if i is not None]
            means = [(p["wk"].get(str(wk), 0.0), p["pos"], p["nfl"], p.get("ytag", "")) for p in pl]
            arr = sim.draw(noise, rng, means, n, zero_now=zero, tf=tf)
            sc[t] = arr.sum(axis=1)
            # Nov 30 (Dom: "fix your system"): week under way - real points so far count, exactly as sim.py does. Without this the
            # expert sim replayed games already over (Monday night it had DK1 77% to win a week it had lost and 84% playoffs vs 34%).
            if wk == now and t in LV.get("pts", {}):
                fr = np.array([LV["frac"].get(x[2], 0.0) for x in means]) if means else np.zeros(0)
                mu = np.array([max(x[0], 0.0) for x in means]) if means else np.zeros(0)
                dev = ((arr - mu) * np.sqrt(fr)).sum(axis=1) if means else 0.0
                left = float((mu * fr).sum())
                # Dec 4: Yahoo's "points left" no longer overrides the experts (rule 10.2)
                sc[t] = LV["pts"][t] + left + dev
        return sc
    for wk in range(now, max(sim.REG_LAST, now) + 1):   # Dec 15: playoff week too
        tf = {k: v for k, v in zip(nfl, rng.standard_normal((len(nfl), n)))}
        sc = scores(wk, tf, wk == now)
        med = np.median(np.vstack([sc[t] for t in teams]), axis=0) if L["cfg"]["median"] else None
        for a, b in L["sched"].get(wk, []):
            if a not in sc or b not in sc: continue
            wa = (sc[a] > sc[b]).astype(float) + .5 * (sc[a] == sc[b])
            if wk <= sim.REG_LAST: W[a] += wa; W[b] += 1 - wa   # Dec 15: a playoff week never changes the seeds (they're set)
            if me in (a, b): mw = (wa if a == me else 1 - wa); week_win[wk] = float(mw.mean()); mywin[wk] = mw
        if wk > sim.REG_LAST: continue
        if med is not None:
            for t in teams: W[t] += (sc[t] > med).astype(float)
        for t in teams: PF[t] += sc[t]
    T = np.array(teams); key = np.vstack([W[t] for t in teams]) * 1e5 + np.vstack([PF[t] for t in teams])
    # seeds 1-6 per simulation
    order = np.argsort(-key, axis=0)                    # [team, sim] ranks by record
    seeds = np.zeros((6, n), dtype=int)
    divwin = L["cfg"]["division_winners_top_seeds"] and L["divs"]
    dv_idx = {}
    if divwin:
        for i, t in enumerate(teams): dv_idx.setdefault(L["divs"].get(t), []).append(i)
    for c in range(n):
        picked = []
        if divwin:
            winners = [max(idx, key=lambda i: key[i, c]) for d, idx in dv_idx.items() if d is not None]
            picked = sorted(winners, key=lambda i: -key[i, c])
        for i in order[:, c]:
            if len(picked) >= 6: break
            if i not in picked: picked.append(i)
        seeds[:, c] = picked[:6]
    # Dec 15 (Dom): once the playoffs start the seeds are FACT - read them from config/playoff_seeds.json, not the sim's records
    RESEED = True
    try:
        _ps = json.load(open(f"{REPO}/config/playoff_seeds.json")).get(L.get("lgk", ""))
        if _ps and now > sim.REG_LAST:
            for s_, t_ in enumerate(_ps["seeds"][:6]): seeds[s_, :] = teams.index(str(t_))
            RESEED = bool(_ps.get("reseed", True))
    except Exception as _e: print("  (playoff seeds not read:", _e, ")")
    mi = teams.index(me)
    made = (seeds == mi).any(axis=0)
    # playoff weeks
    tfp = {wk: {k: v for k, v in zip(nfl, rng.standard_normal((len(nfl), n)))} for wk in PLAYOFF}
    PS = {wk: scores(wk, tfp[wk], False) for wk in PLAYOFF}
    P = {wk: np.vstack([PS[wk][t] for t in teams]) for wk in PLAYOFF}     # [team, sim]
    cols = np.arange(n)
    def game(wk, a, b):          # a, b: team index arrays per sim -> winner index array
        sa = P[wk][a, cols]; sb = P[wk][b, cols]
        return np.where(sa >= sb, a, b)
    w36 = game(15, seeds[2], seeds[5]); w45 = game(15, seeds[3], seeds[4])
    # reseed: top seed plays the lowest seed left
    seedpos = np.full((len(teams), n), 9)
    for s in range(6): seedpos[seeds[s], cols] = s
    lo = np.where(seedpos[w36, cols] > seedpos[w45, cols], w36, w45); hi = np.where(lo == w36, w45, w36)
    if not RESEED: lo, hi = w45, w36      # fixed bracket: seed 1 gets the 4/5 winner, seed 2 the 3/6 winner
    f1 = game(16, seeds[0], lo); f2 = game(16, seeds[1], hi)
    champ = game(17, f1, f2)
    final = (f1 == mi) | (f2 == mi)
    bye = (seeds[0] == mi) | (seeds[1] == mi); ttl = (champ == mi)
    # Dec 19 (Dom: "add all the contenders ... their title odds, in order"): every team's title and final odds, same draws.
    title_all = {teams[i]: float((champ == i).mean()) for i in range(len(teams)) if (champ == i).any()}
    semi_all = {teams[i]: float(((seeds[0] == i) | (seeds[1] == i) | (lo == i) | (hi == i)).mean()) for i in range(len(teams)) if ((seeds[0] == i) | (seeds[1] == i) | (lo == i) | (hi == i)).any()}
    final_all = {teams[i]: float(((f1 == i) | (f2 == i)).mean()) for i in range(len(teams)) if ((f1 == i) | (f2 == i)).any()}
    # Dec 19: in a playoff week, "this week" must be the PLAYOFF game on the SAME draws as the title odds - before, it came from a
    # separate draw of the schedule, so the win/lose split said "lose this week -> still 17.6% title" (impossible).
    if now in PLAYOFF:
        pw = {15: [(seeds[2], seeds[5], w36), (seeds[3], seeds[4], w45)], 16: [(seeds[0], lo, f1), (seeds[1], hi, f2)]}
        for wk_, gl in pw.items():
            if wk_ < now: continue
            inn = np.zeros(n, bool); won = np.zeros(n, bool)
            for a_, b_, w_ in gl:
                g_ = (a_ == mi) | (b_ == mi); inn |= g_; won |= g_ & (w_ == mi)
            if wk_ == now and inn.mean() > .99:
                week_win[wk_] = float(won.mean()); mywin[wk_] = won.astype(float)
            elif wk_ == now + 1 and now in mywin:
                mywin[wk_] = won.astype(float)
    # Dec 3 (Dom: "if I continue to win, my chances go up and up"): every odd split by this week's result (and this + next),
    # so "what's this game worth" is a number - playoffs / bye / title if you win vs if you lose.
    cond = {}
    def _c(m):
        k = float(m.mean())
        return None if k < .005 else dict(share=round(k, 3), playoffs=float(made[m > .5].mean()), bye=float(bye[m > .5].mean()), title=float(ttl[m > .5].mean()))
    if now in mywin:
        w0 = mywin[now]; cond["win"] = _c(w0); cond["lose"] = _c(1 - w0)
        if now + 1 in mywin:
            w1 = mywin[now + 1]; cond["win_both"] = _c(w0 * w1); cond["win_then_lose"] = _c(w0 * (1 - w1)); cond["lose_both"] = _c((1 - w0) * (1 - w1))
    return dict(playoffs=float(made.mean()), final=float(final.mean()), title=float(ttl.mean()),
                week_win=week_win, seed_bye=float(bye.mean()), cond=cond,
                title_all=title_all, final_all=final_all, semi_all=semi_all, names=L.get("names", {}))

def run_league(lgk, noise, n=N, scan=True, top=None):
    L = sim.load_league(lgk); L["live"] = L.get("live") or {}
    S = L["S"]; me = str(S["me"])
    tables, read = expert_tables(lgk, S["now"])
    order = ["Ratcliffe", "Clay", "Koerner", "Vegas", "RotoBaller", "DrRoto"]     # Draft Sharks dropped Nov 28
    tables = {k: tables[k] for k in order if k in tables}
    # Best Experts first - the number Dom goes by (top two by position averaged; Ratcliffe + Clay for the weeks ahead)
    tables = {"Best Experts": best_table(tables, S["now"]), **tables}; read["Best Experts"] = "top two graded experts by position, averaged"
    res = dict(league=sim.LAB[lgk], read=read, experts={}, moves=[], best_rule=top_two(), best_splits=list(BEST_SPLITS))
    res["weather"] = {t: {k: (round(v, 3) if isinstance(v, float) else v) for k, v in m.items()} for t, m in sim.weather_mults(S["now"]).items()}
    built = {}
    for ex, T in tables.items():
        teams, pool, filled = apply_expert(S, T)
        # Dec 4 (Dom): this week's weather counts in every number, both sides
        WXM = sim.weather_mults(S["now"])
        if WXM:
            teams = {t: sim.apply_weather(R, S["now"], WXM) for t, R in teams.items()}; pool = sim.apply_weather(pool, S["now"], WXM)
        teams, fills = fill_holes(teams, pool, S, me)
        if ex == "Best Experts":
            nw = int(S["now"])
            for f in fills:
                for tag, w in (("this week", nw), ("next week", nw + 1)):
                    if f["week"] == w and any(me in (a, b) and f["team"] in (a, b) for a, b in L.get("sched", {}).get(w, [])): f["vs_dom"] = tag
                f["team_name"] = L.get("names", {}).get(f["team"], f["team"])
            res["fills"] = fills
        built[ex] = (teams, pool)
        b = season_full(L, noise, teams, n)
        b["filled"] = filled
        nw = str(S["now"]); lu = sim.best_lineup(teams[me], S["slots"], int(S["now"])); st = [teams[me][i] for i in lu if i is not None]
        b["own_starters"] = [sum(1 for q in st if nw in (q.get("xown") or [])), len(st)]   # how many of Dom's starters he really projected
        res["experts"][ex] = b
        print(f"  {lgk} {ex:11s} this week {b['week_win'].get(int(S['now']), 0):.0%}  playoffs {b['playoffs']:.1%}  final {b['final']:.1%}  title {b['title']:.1%}  (expert numbers {filled[0]}, system fill {filled[1]}; his own number on {b['own_starters'][0]} of your {b['own_starters'][1]} starters)", flush=True)
    if not scan: return res
    # dead spot: Dom's lowest-value bench man by the system's Weeks 12-17 (DK_DROP overrides)
    mine = S["teams"][me]
    named = {k: v for k, v in (x.split("=", 1) for x in os.environ.get("DK_DROPS", "").split(";") if "=" in x)}
    # default dead spot: his lowest-value skill player (not K/DEF, not IR), starter or bench - e.g. Jennings, Kincaid, Kiner
    drop = named.get(lgk) or os.environ.get("DK_DROP") or min((p for p in mine if p["pos"] not in ("K", "DEF") and p.get("slot") != "IR"),
                                                              key=lambda p: sum(p["wk"].get(w, 0) for w in WEEKS))["name"]
    def worth(p): return sum(p["wk"].get(w, 0) for w in WEEKS)
    cands = sorted(S["pool"], key=worth, reverse=True)[:top] if top else list(S["pool"])
    for p in cands:
        dp = drop
        if p["pos"] in ("DEF", "K"):        # a defense or kicker replaces Dom's weaker one, not the dead bench spot
            same = [q for q in mine if q["pos"] == p["pos"]]
            if same: dp = min(same, key=worth)["name"]
        row = dict(add=p["name"], pos=p["pos"], nfl=p["nfl"], acq=p.get("acq", ""), drop=dp, by={}, no_number=[])
        for ex in tables:
            teams, pool = built[ex]
            pa = next(q for q in pool if q["name"] == p["name"])
            R = {t: list(v) for t, v in teams.items()}
            R[me] = [q for q in R[me] if q["name"] != dp] + [dict(pa, slot="BN")]
            a = season_full(L, noise, R, n)
            base = res["experts"][ex]
            fut = [w for w in WEEKS if int(w) >= int(S["now"])]
            dq = next((q for q in teams[me] if q["name"] == dp), {})
            # Dec 2 (Dom: "what did the sims say"): a drop nobody projects because he's out (Shough, O) is a dead spot, not a
            # missing opinion - every DK1 add came back with no number. Silent on the drop only blocks when he has real points.
            # Only the weeks he can play count (Shough is out until Wk 16: two real weeks is all an expert can give him).
            act = [w for w in fut if dq.get("wk", {}).get(w, 0) > 0]
            dead = not act
            if not (real(pa, fut, min(3, len(fut))) and (dead or real(dq, act, min(3, len(act))))):
                row["no_number"].append(ex); continue      # silent on the add or the drop: not his opinion, not counted
            row["by"][ex] = dict(playoffs=a["playoffs"] - base["playoffs"], title=a["title"] - base["title"],
                                 week=a["week_win"].get(int(S["now"]), 0) - base["week_win"].get(int(S["now"]), 0),
                                 vals={w: round(pa["wk"].get(w, 0), 1) for w in WEEKS})
        row["for"] = [ex for ex, v in row["by"].items() if v["title"] > 0.002 or v["playoffs"] > 0.005]
        row["against"] = [ex for ex, v in row["by"].items() if ex not in row["for"]]
        res["moves"].append(row)
        print(f"   {p['name']:24s} {p['pos']:3s} drop {dp:20s} " +" | ".join(f"{ex[:5]} t{v['title']*100:+.1f} p{v['playoffs']*100:+.1f}" for ex, v in row["by"].items())
              + (f" | no number: {', '.join(row['no_number'])}" if row["no_number"] else ""), flush=True)
    return res

if __name__ == "__main__":
    noise = sim.Noise(f"{REPO}/dispatch_out/scoreboard/graded.csv")
    out = {}
    try: _ACT = [x.replace(" ", "") for x in json.load(open(f"{REPO}/config/active_leagues.json"))["active"]]   # Dec 15 (Dom): only leagues still playing
    except Exception: _ACT = ["DKI", "DKII", "DKIII", "DKIV"]
    for lgk in sys.argv[1:] or _ACT:
        out[lgk] = run_league(lgk, noise)
    od = f"{REPO}/dispatch_out/sim"; os.makedirs(od, exist_ok=True)
    json.dump(out, open(f"{od}/sim_experts_latest.json", "w"), indent=1, default=str)
