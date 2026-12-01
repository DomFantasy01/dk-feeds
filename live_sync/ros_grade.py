# LOOK-AHEAD REPORT CARD (Nov 30 2026, Dom: "How do we know whether any of them are any good for the rest of the season?" /
# "if they're all in agreement we're probably good. If they're not in agreement, it gives us opportunity to talk").
# Grades the three sources that look past this week - Ratcliffe (rest-of-season per game), Clay (week by week to 17) and Yahoo
# (week by week to 17, RotoWire's projections) - on what they said ABOUT A WEEK AHEAD: for each graded week W, the last copy each
# source had saved at least 8 days before that week's Sunday (git history), against what the player then scored (nflverse stat
# lines priced in the leagues' scoring - DK1-DK3 share one, DK4 its own). Baseline: the player's own average over his previous 4
# games at that time (an honest "no expert" guess). Lower miss = better.
#   all three   - only players all three projected (Yahoo's file holds free agents, Dom's men and that week's opponent)
#   Ratcliffe vs Clay - every player both projected, top 200 a week by their average
# Writes dispatch_out/ros_grades.json.  usage: python3 ros_grade.py <repo> <stats_player_week_2026.csv> <games.csv>
import sys, os, io, json, subprocess, datetime as dt
import numpy as np, pandas as pd
from zoneinfo import ZoneInfo
REPO, STATS, GAMES = sys.argv[1], sys.argv[2], sys.argv[3]
sys.path.insert(0, os.path.join(REPO, "system/dksys/gather")); from names import norm
SC = {1: dict(ptd=6, it=-2, ra=.25), 4: dict(ptd=6, it=-1, ra=0.0)}
def price(d, p):
    return (.04*d.passing_yards + p["ptd"]*d.passing_tds + p["it"]*d.passing_interceptions + .1*d.rushing_yards + 6*d.rushing_tds
            + p["ra"]*d.carries + d.receptions + .1*d.receiving_yards + 6*d.receiving_tds - 2*(d.rushing_fumbles_lost + d.receiving_fumbles_lost + d.sack_fumbles_lost)
            + 2*(d.passing_2pt_conversions + d.rushing_2pt_conversions + d.receiving_2pt_conversions))
def git(*a): return subprocess.run(["git", "-C", REPO, *a], capture_output=True, text=True).stdout
REF = "origin/main" if git("rev-parse", "--verify", "-q", "origin/main").strip() else "HEAD"
def at(path, before):
    sha = git("rev-list", "-1", "--before=" + before, REF, "--", path).strip()
    return (git("show", f"{sha}:{path}"), git("show", "-s", "--format=%cI", sha).strip()) if sha else (None, None)

g = pd.read_csv(GAMES, low_memory=False); g = g[(g.season == 2026) & (g.game_type == "REG")]
done = g[g.result.notna()].groupby("week").size(); total = g.groupby("week").size()
WEEKS = [w for w in range(9, 18) if w in done.index and done[w] >= total[w] - 1]          # weeks (nearly) fully played
sun = {w: pd.to_datetime(g[(g.week == w)].gameday).max() for w in WEEKS}                     # last game day of the week
s = pd.read_csv(STATS, low_memory=False)
s = s[(s.season_type == "REG") & s.position.isin(["QB", "RB", "WR", "TE"])].fillna(0).copy()
s["nk"] = s.player_display_name.astype(str).map(norm)
rows = []
for w in WEEKS:
    before = (sun[w] - pd.Timedelta(days=8)).strftime("%Y-%m-%dT23:59:00-08:00")
    src = {}
    t, wr = at("dispatch_out/ftn_scored.csv", before)
    if t:
        d = pd.read_csv(io.StringIO(t)); d["nk"] = d.name.astype(str).map(norm)
        src["Ratcliffe"] = ({(int(a), b): float(v) for a, b, v in zip(d.lg, d.nk, d.ros_pg) if v == v}, wr)
    t, wc = at("dispatch_out/clay_scored.csv", before)
    if t:
        d = pd.read_csv(io.StringIO(t)); d["nk"] = d.name.astype(str).map(norm)
        if f"w{w}" in d: src["Clay"] = ({(int(a), b): float(v) for a, b, v in zip(d.lg, d.nk, d[f"w{w}"]) if v == v}, wc)
    ym, wy = {}, None
    for lg in SC:
        t, wy = at(f"yahoo_drop/scout/yproj_dk{lg}.txt", before)
        for ln in (t or "").splitlines():
            f = ln.split("|")
            if ln.startswith("#") or len(f) < 5 or f[0] != str(w) or f[3] not in ("QB", "RB", "WR", "TE"): continue
            try: ym[(lg, norm(f[1]))] = float(f[4])
            except ValueError: pass
    if ym: src["Yahoo"] = (ym, wy)
    act = s[s.week == w]; prev = s[(s.week < w) & (s.week >= w - 6)]
    for lg, p in SC.items():
        a = dict(zip(act.nk, price(act, p)))
        pv = prev.assign(pts=price(prev, p)).sort_values("week").groupby("nk").pts.apply(lambda x: x.tail(4).mean()).to_dict()
        keys = set().union(*[{k[1] for k in m if k[0] == lg} for m, _ in src.values()]) if src else set()
        for k in keys:
            if k not in a: continue                                          # bye / didn't play: not graded
            r = dict(week=w, lg=lg, nk=k, act=a[k], Naive=pv.get(k))
            for ex, (m, _) in src.items(): r[ex] = m.get((lg, k))
            rows.append(r)
D = pd.DataFrame(rows)
EXS = [e for e in ("Ratcliffe", "Clay", "Yahoo") if e in D]
def grade(x, names):
    out = {}
    for e in names + ["Naive"]:
        y = x[x[e].notna()]
        out[e] = dict(miss=round(float((y[e] - y.act).abs().mean()), 2), bias=round(float((y[e] - y.act).mean()), 2), n=int(len(y) / len(SC)))
    return out
J = dict(built=dt.datetime.now(ZoneInfo("America/Los_Angeles")).strftime("%a %b %-d %Y %-I:%M %p PT"), weeks=WEEKS,
         method="Each source's numbers as saved at least 8 days before each graded week's Sunday, vs what the player scored (leagues' scoring); Naive = the player's own last-4-game average at that time. Lower miss is better.")
all3 = D.dropna(subset=EXS + ["Naive"])
J["all_three"] = grade(all3, EXS)
rc = D.dropna(subset=["Ratcliffe", "Clay", "Naive"]).copy(); rc["avg"] = (rc.Ratcliffe + rc.Clay) / 2
rc = rc.sort_values("avg", ascending=False).groupby(["week", "lg"]).head(200)
J["ratcliffe_vs_clay"] = grade(rc, ["Ratcliffe", "Clay"])
J["by_week"] = {int(w): grade(x, EXS) for w, x in all3.groupby("week")}
# how often the three disagree by 2+ points, and who was closer when they did
sp = all3.copy(); sp["spread"] = sp[EXS].max(axis=1) - sp[EXS].min(axis=1); big = sp[sp.spread >= 2]
J["splits"] = dict(share=round(float(len(big) / max(len(sp), 1)), 2),
                   closest={e: int((big[EXS].sub(big.act, axis=0).abs().idxmin(axis=1) == e).sum() / len(SC)) for e in EXS})
os.makedirs(os.path.join(REPO, "dispatch_out"), exist_ok=True)
json.dump(J, open(os.path.join(REPO, "dispatch_out", "ros_grades.json"), "w"), indent=1)
print("LOOK-AHEAD GRADES weeks", WEEKS)
for k in ("all_three", "ratcliffe_vs_clay"):
    print(f"  {k}: " + ", ".join(f"{e} {v['miss']} (bias {v['bias']:+}, {v['n']} games)" for e, v in sorted(J[k].items(), key=lambda kv: kv[1]['miss'])))
for w, v in J["by_week"].items(): print(f"  Week {w}: " + ", ".join(f"{e} {x['miss']}" for e, x in v.items()))
print("  splits 2+:", J["splits"])
