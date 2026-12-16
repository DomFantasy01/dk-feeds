# EXPERT REPORT CARD (Nov 28 2026, Dom: "regrade everybody based on the top 250" / "it needs to be updated every week on our chart").
# Each week (from Week 8) take the top 250 QB/RB/WR/TE by the experts' average PREGAME number - picked before the games, so nobody
# is graded on who happened to boom - and compare each expert's pregame number with what the player actually scored (nflverse stat
# lines priced in the leagues' scoring: DK1-DK3 share one scoring, DK4 has its own; both counted). Pregame numbers come from the
# git history of each expert's scored file: the last version committed before 5 AM PT on the game's day (Thursday games use
# Thursday's, Sunday/Monday games Sunday's). Ranked head to head against Ratcliffe on the same players. Kickers, defenses and
# Yahoo aren't graded here - no full-list numbers for them. Writes dispatch_out/expert_grades.json (Live's report card).
# usage: python3 expert_grade.py <repo> <stats_player_week_2026.csv> <games.csv>
import sys, os, io, json, subprocess, datetime as dt
import numpy as np, pandas as pd
from zoneinfo import ZoneInfo
REPO, STATS, GAMES = sys.argv[1], sys.argv[2], sys.argv[3]
FIRST, TOP = 8, 250
# Dec 15 2026 (Dom): grade on the LAST THREE completed weeks only (rolling), so the report card follows who is right now
try:
    import pandas as _pd
    _g = _pd.read_csv(GAMES, low_memory=False); _g = _g[(_g.season == 2026) & (_g.game_type == "REG") & _g.result.notna()]
    FIRST = int(os.environ.get("DK_GRADE_FIRST") or max(1, int(_g.week.max()) - 2))
except Exception: pass
sys.path.insert(0, os.path.join(REPO, "system/dksys/gather")); from names import norm
SC = {1: dict(ptd=6, it=-2, ra=.25), 4: dict(ptd=6, it=-1, ra=0.0)}      # same pricing as the forecast model (checked to the cent against Yahoo)
def price(d, p):
    return (.04*d.passing_yards + p["ptd"]*d.passing_tds + p["it"]*d.passing_interceptions + .1*d.rushing_yards + 6*d.rushing_tds
            + p["ra"]*d.carries + d.receptions + .1*d.receiving_yards + 6*d.receiving_tds - 2*(d.rushing_fumbles_lost + d.receiving_fumbles_lost + d.sack_fumbles_lost)
            + 2*(d.passing_2pt_conversions + d.rushing_2pt_conversions + d.receiving_2pt_conversions))
def git(*a): return subprocess.run(["git", "-C", REPO, *a], capture_output=True, text=True).stdout
REF = "origin/main" if git("rev-parse", "--verify", "-q", "origin/main").strip() else "HEAD"
RL, PARSED = {}, {}
def snap(path, before):
    if (path, before) in RL: return RL[(path, before)]
    sha = git("rev-list", "-1", "--before=" + before, REF, "--", path).strip(); out = (None, None)
    if sha:
        when = git("show", "-s", "--format=%cI", sha).strip()
        if (path, sha) not in PARSED:   # Nov 28 fix: keyed by file AND commit - one commit carries several experts' files
            try:
                d = pd.read_csv(io.StringIO(git("show", f"{sha}:{path}"))); d["nk"] = d["name"].astype(str).map(norm)
                if "model_fill" in d: d = d[~d.model_fill.astype(str).str.lower().isin(["true", "1", "yes"])]
                PARSED[(path, sha)] = {(int(a), b): float(v) for a, b, v in zip(d.lg, d.nk, d.wk) if v == v}
            except Exception: PARSED[(path, sha)] = None
        out = (PARSED[(path, sha)], when)
    RL[(path, before)] = out; return out
EX = {"Ratcliffe": "ftn", "Clay": "clay", "Koerner": "koerner", "Vegas": "vegas", "RotoBaller": "rotoballer", "Dr. Roto": "drroto",
      "Yahoo": "yahoo", "Gotham": "gotham"}   # Nov 28: Draft Sharks dropped (Dom); Nov 28 ~1:55 PM (Dom): Yahoo and Gotham graded too
# Yahoo's weekly projections live in yahoo_drop/scout/yproj_dk<N>.txt (week|name|team|pos|proj|own, every read committed since
# Oct 25; Dom's matchup players and the free agents Yahoo lists - not a full top 250, so Yahoo is graded on the players it has).
# Gotham (the engine) is saved each build to dispatch_out/gotham_scored.csv from Nov 28 on - graded once a week of history builds up.
YP = {1: "yahoo_drop/scout/yproj_dk1.txt", 4: "yahoo_drop/scout/yproj_dk4.txt"}
def ysnap(lg, week, before):
    sha = git("rev-list", "-1", "--before=" + before, REF, "--", YP[lg]).strip()
    if not sha: return None, None
    if ("y", sha) not in PARSED:
        m = {}
        for ln in git("show", f"{sha}:{YP[lg]}").splitlines():
            if ln.startswith("#"): continue
            f = ln.split("|")
            if len(f) < 5: continue
            try: m[(int(f[0]), norm(f[1]))] = float(f[4])
            except ValueError: pass
        PARSED[("y", sha)] = m
    return PARSED[("y", sha)], git("show", "-s", "--format=%cI", sha).strip()
g = pd.read_csv(GAMES, low_memory=False); g = g[(g.season == 2026) & (g.game_type == "REG") & (g.week >= FIRST) & g.result.notna()]
cut = {}
for r in g.itertuples():
    for t in (r.home_team, r.away_team): cut[(int(r.week), t)] = f"{r.gameday}T13:00Z"
s = pd.read_csv(STATS, low_memory=False)
s = s[(s.season_type == "REG") & s.position.isin(["QB", "RB", "WR", "TE"]) & s.player_display_name.notna()].fillna(0).copy()
s["key"] = s.player_display_name.map(norm)
rows = []
for lg, p in SC.items():
    pts = price(s, p).values
    hist = {}
    for r, a in sorted(zip(s.itertuples(), pts), key=lambda z: int(z[0].week)):
        prev = hist.setdefault(r.key, [])
        c = cut.get((int(r.week), r.team)) if int(r.week) >= FIRST else None
        # the simple-guess bar (Dom: "use the facts"): his own average over his last 4 games, if he has 2+
        if c: rows.append(dict(lg=lg, week=int(r.week), key=r.key, pos=r.position, cut=c, act=float(a), Naive=(sum(prev[-4:]) / len(prev[-4:]) if len(prev) >= 2 else np.nan)))
        prev.append(float(a))
A = pd.DataFrame(rows)
for ex, f in EX.items():
    path = f"dispatch_out/{f}_scored.csv"; vals = []
    for r in A.itertuples():
        if ex == "Yahoo":
            m, when = ysnap(r.lg, r.week, r.cut)
            ok = m is not None and (pd.Timestamp(r.cut) - pd.Timestamp(when)).total_seconds() <= 6 * 86400
            vals.append(m.get((r.week, r.key), np.nan) if ok else np.nan); continue
        m, when = snap(path, r.cut)
        ok = m is not None and (pd.Timestamp(r.cut) - pd.Timestamp(when)).total_seconds() <= 6 * 86400   # must be that week's read
        vals.append(m.get((r.lg, r.key), np.nan) if ok else np.nan)
    A[ex] = vals
NM = list(EX)
PART = ("Yahoo", "Gotham")   # partial lists - graded head to head on the players they have, never allowed to shrink the shared pool
CORE = [x for x in NM if x not in PART]
A["avg"] = A[CORE].mean(axis=1); A = A[A.avg.notna()].copy()
A["rk"] = A.groupby(["lg", "week"]).avg.rank(ascending=False, method="first")
P = A[A.rk <= TOP]
out = []
for ex in NM:
    d = P[P[ex].notna()]
    if not len(d): continue
    miss = (d[ex] - d.act).abs(); both = d[d.Ratcliffe.notna()]
    vs = 0.0 if ex == "Ratcliffe" else float(((both[ex] - both.act).abs() - (both.Ratcliffe - both.act).abs()).mean())
    n = int(round(len(d) / len(SC)))
    out.append(dict(id=ex.lower().replace(" ", "").replace(".", ""), name=ex, miss=round(float(miss.mean()), 2), n=n,
                    weeks=sorted(int(w) for w in d.week.unique()), within5=int(round((miss <= 5).mean() * 100)),
                    bias=round(float((d[ex] - d.act).mean()), 2), vs_r=round(vs, 2),
                    byweek={str(w): round(float((x[ex] - x.act).abs().mean()), 2) for w, x in d.groupby("week")}, small=n < 200))
# Nov 28 9:51 AM (Dom): "we weren't going to measure against Ratcliffe ... against the facts." Every expert is scored on the SAME
# players - the ones every regular expert (200+ games) projected - by points missed vs what actually happened. No baseline expert.
# Nov 30 fix (Dom: "how accurate is Dr. Roto as of right now?"): an expert with fewer than 3 graded weeks (Dr. Roto, read only in
# Week 12) no longer joins the shared pool - he shrank everyone's comparison to that one week and reshuffled the top two. He is
# graded head to head on his own players (like Yahoo), until he has 3 weeks.
PART = tuple(PART) + tuple(x["name"] for x in out if len(x["weeks"]) < 3 and x["name"] not in PART)
REG = [x["name"] for x in out if not x["small"] and x["name"] not in PART]
C = P.dropna(subset=REG)
for x in out:
    c = C[C[x["name"]].notna()] if x["name"] in REG else P[P[x["name"]].notna()].dropna(subset=REG)
    x["fact"] = round(float((c[x["name"]] - c.act).abs().mean()), 2) if len(c) else None
    x["fact_n"] = int(round(len(c) / len(SC)))
    if x["name"] in PART and len(c):   # head to head: his miss minus the best regular expert's miss on exactly his players
        gap = float((c[x["name"]] - c.act).abs().mean()) - min(float((c[e] - c.act).abs().mean()) for e in REG)
        x["gap"] = round(gap, 2); x["fact"] = round(min(y["fact"] for y in out if y["name"] in REG and y.get("fact") is not None) + gap, 2)
        x["small"] = x["fact_n"] < 200
out.sort(key=lambda x: (x["small"], x["fact"] if x["fact"] is not None else 99))
for i, x in enumerate(out): x["rank"] = i + 1
# BY POSITION (Nov 28, Dom: "deploy the experts where they're the best at ... plug the top two or three in to actually be our
# checks against pickups, drops and future games, including playoffs"). At each position an expert QUALIFIES when he has 50+
# graded games there, beats the simple guess (the player's own last-4-game average), is no more than 0.30 points a player worse
# than Ratcliffe on the same players, and doesn't run more than 1.5 points high or low on average. Ratcliffe still decides;
#   lineup checks   = the best 3 qualifiers besides Ratcliffe (any expert - this week's number is what a lineup needs)
#   pickup checks   = the qualifiers that post numbers for the weeks ahead (Clay, Draft Sharks - Ratcliffe decides with his rest
#                     of season); none qualifying = "thin", and the best forward expert stays on as the check with a warning.
FWD = ("Clay",)
POS = {}
for ps in ("QB", "RB", "WR", "TE"):
    d = P[P.pos == ps]; L = []
    for ex in NM:
        x = d[d[ex].notna()]
        if not len(x): continue
        y = x[x.Naive.notna()]; z = x[x.Ratcliffe.notna()]
        vs_n = float(((y[ex] - y.act).abs() - (y.Naive - y.act).abs()).mean()) if len(y) else None
        vs_r = 0.0 if ex == "Ratcliffe" else (float(((z[ex] - z.act).abs() - (z.Ratcliffe - z.act).abs()).mean()) if len(z) else None)
        n = int(round(len(x) / len(SC))); bias = float((x[ex] - x.act).mean())
        why = [w for w, bad in (("under 50 games", n < 50), ("doesn't beat the simple guess", vs_n is None or vs_n >= 0),
                                ("0.30+ worse than Ratcliffe", vs_r is None or vs_r > .30), (f"runs {abs(bias):.1f} {'high' if bias > 0 else 'low'}", abs(bias) > 1.5)) if bad]
        L.append(dict(name=ex, n=n, miss=round(float((x[ex] - x.act).abs().mean()), 2), vs_r=round(vs_r, 2) if vs_r is not None else None,
                      vs_naive=round(vs_n, 2) if vs_n is not None else None, bias=round(bias, 2), ok=not why, why=why))
    reg = [r["name"] for r in L if r["n"] >= 50 and r["name"] not in PART]; c = d.dropna(subset=reg) if reg else d.iloc[0:0]
    for r in L:
        cc = c if r["name"] in reg else d[d[r["name"]].notna()].dropna(subset=reg)
        r["fact"] = round(float((cc[r["name"]] - cc.act).abs().mean()), 2) if len(cc) else None
        r["fact_n"] = int(round(len(cc) / len(SC)))
        r["_cc"] = cc
    bf = min([r["fact"] for r in L if r["name"] in reg and r["fact"] is not None] or [0])
    for r in L:   # partial lists: put on the same footing - best expert's number + his head-to-head gap on his own players
        cc = r.pop("_cc")
        if r["name"] in PART and len(cc) and reg:
            gap = float((cc[r["name"]] - cc.act).abs().mean()) - min(float((cc[e] - cc.act).abs().mean()) for e in reg)
            r["gap"] = round(gap, 2); r["fact"] = round(bf + gap, 2)
            if r["fact_n"] < 50 and "under 50 games" not in r["why"]: r["why"].append("under 50 head-to-head games")
    for r in L:
        r["why"] = [w for w in r["why"] if not w.startswith("0.30+")]
        if r["fact"] is None or r["fact"] - bf > .30: r["why"].append("0.30+ worse than the best on the same players")
        r["ok"] = not r["why"]
    L.sort(key=lambda r: (not r["ok"], r["fact"] if r["fact"] is not None else 9))
    # Nov 28 2:40 PM (Dom, SETTLED - replaces the 1:55 PM "#1 decides"): at each position the TOP TWO graded experts (by the "fact"
    # grade) are AVERAGED for lineups - never one alone. A 2+ point split between those two on a player = flag before kickoff.
    # averaged = those two; lineup_checks keeps the top three for display. Ratcliffe competes for the spots like everyone else.
    q = [r["name"] for r in L if r["ok"]]
    fq = [r for r in q if r in FWD]
    fb = next((r["name"] for r in L if r["name"] in FWD), None)
    avg = q[:2] or ["Ratcliffe"]
    # Dec 2 2026 6:07 AM (Dom, voice): "bring him in for tight end" - Dr. Roto joins the tight-end average as a THIRD voice
    # beside the top two, ahead of a full grading record (his early TE grade beat the best). Other positions unchanged.
    if ps == "TE" and "Dr. Roto" not in avg and any(r["name"] == "Dr. Roto" for r in L): avg = avg + ["Dr. Roto"]
    POS[ps] = dict(experts=L, averaged=avg, decider=(q[0] if q else "Ratcliffe"), lineup_checks=q[:3], pickup_checks=fq[:2] or ([fb] if fb else []), pickup_thin=not fq,
                   naive_miss=round(float((d.Naive - d.act).abs().mean()), 2) if d.Naive.notna().any() else None, games=int(round(len(d) / len(SC))))
W = sorted(int(w) for w in P.week.unique()); last = W[-1]
partial = g[g.week == last].shape[0] < pd.read_csv(GAMES, low_memory=False).query("season == 2026 and week == @last").shape[0]
J = dict(built=dt.datetime.now(ZoneInfo("America/Los_Angeles")).strftime("%a %b %-d %Y %-I:%M %p PT"),
         weeks=f"Weeks {W[0]}-{last}" + (f" (Week {last}: games played so far)" if partial else ""), pool=f"top {TOP} QB/RB/WR/TE each week",
         scoring="your leagues' scoring (DK1-DK3 share one, DK4 its own - both counted)",
         method=f"Top {TOP} QB/RB/WR/TE each week by the experts' average pregame number; actual points from the NFL stat lines in your scoring; ranked by points missed per player vs what actually happened, every expert on the same players (the ones every regular expert projected).",
         experts=out, positions=POS,
         position_rule="An expert counts at a position with 50+ graded games there, beating the simple guess (the player's own last-4-game average), no more than 0.30 points a player worse than the best expert on the same players, and not running more than 1.5 points high or low.",
         kd_note="Kickers and defenses: no graded results yet - Ratcliffe decides, Clay checks.")
json.dump(J, open(os.path.join(REPO, "dispatch_out/expert_grades.json"), "w"), indent=1)
for ps, v in POS.items(): print(f"  {ps}: averaged {' + '.join(v['averaged'])} |", end=""); print(f" lineup checks {', '.join(v['lineup_checks']) or '-'} | pickup checks {', '.join(v['pickup_checks']) or '-'}{' (thin)' if v['pickup_thin'] else ''} | out: " + ", ".join(f"{r['name']} ({'; '.join(r['why'])})" for r in v['experts'] if not r['ok']))
print(f"EXPERT GRADES {J['weeks']}, {J['pool']}: " + " | ".join(f"{x['rank']} {x['name']} {x['fact']} ({x['fact_n']} same)" for x in out))
