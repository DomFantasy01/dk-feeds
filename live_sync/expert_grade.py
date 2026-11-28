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
        if sha not in PARSED:
            try:
                d = pd.read_csv(io.StringIO(git("show", f"{sha}:{path}"))); d["nk"] = d["name"].astype(str).map(norm)
                if "model_fill" in d: d = d[~d.model_fill.astype(str).str.lower().isin(["true", "1", "yes"])]
                PARSED[sha] = {(int(a), b): float(v) for a, b, v in zip(d.lg, d.nk, d.wk) if v == v}
            except Exception: PARSED[sha] = None
        out = (PARSED[sha], when)
    RL[(path, before)] = out; return out
EX = {"Ratcliffe": "ftn", "Clay": "clay", "Koerner": "koerner", "Vegas": "vegas", "RotoBaller": "rotoballer", "Draft Sharks": "draftsharks", "Dr. Roto": "drroto"}
g = pd.read_csv(GAMES, low_memory=False); g = g[(g.season == 2026) & (g.game_type == "REG") & (g.week >= FIRST) & g.result.notna()]
cut = {}
for r in g.itertuples():
    for t in (r.home_team, r.away_team): cut[(int(r.week), t)] = f"{r.gameday}T13:00Z"
s = pd.read_csv(STATS, low_memory=False)
s = s[(s.season_type == "REG") & (s.week >= FIRST) & s.position.isin(["QB", "RB", "WR", "TE"]) & s.player_display_name.notna()].fillna(0)
s["key"] = s.player_display_name.map(norm)
rows = []
for lg, p in SC.items():
    pts = price(s, p)
    for r, a in zip(s.itertuples(), pts):
        c = cut.get((int(r.week), r.team))
        if c: rows.append(dict(lg=lg, week=int(r.week), key=r.key, cut=c, act=float(a)))
A = pd.DataFrame(rows)
for ex, f in EX.items():
    path = f"dispatch_out/{f}_scored.csv"; vals = []
    for r in A.itertuples():
        m, when = snap(path, r.cut)
        ok = m is not None and (pd.Timestamp(r.cut) - pd.Timestamp(when)).total_seconds() <= 6 * 86400   # must be that week's read
        vals.append(m.get((r.lg, r.key), np.nan) if ok else np.nan)
    A[ex] = vals
NM = list(EX)
A["avg"] = A[NM].mean(axis=1); A = A[A.avg.notna()].copy()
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
out.sort(key=lambda x: x["vs_r"])
for i, x in enumerate(out): x["rank"] = i + 1
W = sorted(int(w) for w in P.week.unique()); last = W[-1]
partial = g[g.week == last].shape[0] < pd.read_csv(GAMES, low_memory=False).query("season == 2026 and week == @last").shape[0]
J = dict(built=dt.datetime.now(ZoneInfo("America/Los_Angeles")).strftime("%a %b %-d %Y %-I:%M %p PT"),
         weeks=f"Weeks {W[0]}-{last}" + (f" (Week {last}: games played so far)" if partial else ""), pool=f"top {TOP} QB/RB/WR/TE each week",
         scoring="your leagues' scoring (DK1-DK3 share one, DK4 its own - both counted)",
         method=f"Top {TOP} QB/RB/WR/TE each week by the experts' average pregame number; actual points from the NFL stat lines in your scoring; ranked by points missed per player compared with Ratcliffe on the same players.",
         experts=out)
json.dump(J, open(os.path.join(REPO, "dispatch_out/expert_grades.json"), "w"), indent=1)
print(f"EXPERT GRADES {J['weeks']}, {J['pool']}: " + " | ".join(f"{x['rank']} {x['name']} {x['vs_r']:+.2f} ({x['n']})" for x in out))
