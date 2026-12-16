# KICKER & DEFENSE REPORT CARD (Dec 3 2026, Dom: "I want it built now").
# Same idea as expert_grade.py for QB/RB/WR/TE: every expert's PREGAME number for each kicker and defense (the read that was
# in the repo before that team's game day) against what actually happened, priced in each league's own rules:
#   DK I  - kicks flat (FG under 50 = 3, 50+ = 4), defense DraftKings-style (points-allowed 17/13/10/4/1/-3/-6, 4th-down stops +1)
#   DK II / DK IV - kicks by distance (3/4/5), standard defense (10/7/4/1/0/-1/-4)
#   DK III - no kicker; DraftKings-style defense
# Actual points come from the nflverse play-by-play, the same way the Scout scores kickers and defenses.
# Every expert is graded on the SAME kickers/defenses (the ones every regular expert projected that week). The two best at each
# get averaged by the sims, exactly like the other positions; if no expert qualifies, Ratcliffe + Clay stay.
# usage: python3 kd_grade.py <repo> <play_by_play_2026.csv.gz> <games.csv>
import sys, os, io, json, subprocess, datetime as dt
import pandas as pd, numpy as np
REPO, PBP, GAMES = sys.argv[1], sys.argv[2], sys.argv[3]
FIRST = 8
# Dec 15 2026 (Dom): grade on the LAST THREE completed weeks only (rolling), so the report card follows who is right now
try:
    import pandas as _pd
    _g = _pd.read_csv(GAMES, low_memory=False); _g = _g[(_g.season == 2026) & (_g.game_type == "REG") & _g.result.notna()]
    FIRST = int(os.environ.get("DK_GRADE_FIRST") or max(1, int(_g.week.max()) - 2))
except Exception: pass
sys.path.insert(0, os.path.join(REPO, "system/dksys/gather")); from names import norm
CF = {1: dict(kick="flat", dfn="dk"), 2: dict(kick="dist", dfn="std"), 3: dict(kick=None, dfn="dk"), 4: dict(kick="dist", dfn="std")}
EX = {"Ratcliffe": "ftn", "Clay": "clay", "Koerner": "koerner", "Vegas": "vegas", "RotoBaller": "rotoballer", "Dr. Roto": "drroto"}
TM = {"LAR": "LA", "JAC": "JAX", "WSH": "WAS", "LVR": "LV", "OAK": "LV", "SD": "LAC", "STL": "LA", "GBP": "GB", "KCC": "KC", "NOS": "NO",
      "NEP": "NE", "SFO": "SF", "TBB": "TB", "ARZ": "ARI", "BLT": "BAL", "CLV": "CLE", "HST": "HOU"}
def tm(t): t = str(t).upper().strip(); return TM.get(t, t)
def git(*a): return subprocess.run(["git", "-C", REPO, *a], capture_output=True, text=True).stdout
REF = "origin/main" if git("rev-parse", "--verify", "-q", "origin/main").strip() else "HEAD"

# ---------- actual points
pbp = pd.read_csv(PBP, low_memory=False); pbp = pbp[(pbp.season_type == "REG") & (pbp.week >= FIRST)]
g = pd.read_csv(GAMES, low_memory=False); g = g[(g.season == 2026) & (g.game_type == "REG") & (g.week >= FIRST) & g.result.notna()]
cut = {}
for r in g.itertuples():
    for t in (r.home_team, r.away_team): cut[(int(r.week), tm(t))] = f"{r.gameday}T13:00Z"
def pa_pts(p, dfn):
    if dfn == "dk": return 17 if p == 0 else 13 if p <= 6 else 10 if p <= 13 else 4 if p <= 20 else 1 if p <= 27 else -3 if p <= 34 else -6
    return 10 if p == 0 else 7 if p <= 6 else 4 if p <= 13 else 1 if p <= 20 else 0 if p <= 27 else -1 if p <= 34 else -4
kk = pbp[(pbp.field_goal_attempt == 1) | (pbp.extra_point_attempt == 1)].copy()
kname = {}
for i, n in zip(kk.kicker_player_id, kk.kicker_player_name): kname[i] = n
# full kicker names from the weekly stats file next to the pbp, when present (pbp carries "J.Tucker")
_st = os.path.join(os.path.dirname(PBP), "stats_player_week_2026.csv")
if not os.path.exists(_st): _st = os.path.join(os.path.dirname(PBP), "stats.csv")   # Dec 15: same file under its short name
if os.path.exists(_st):
    s = pd.read_csv(_st, low_memory=False); kname.update(s[s.position == "K"].drop_duplicates("player_id").set_index("player_id").player_display_name.to_dict())
fin = pbp.groupby(["game_id", "week", "home_team", "away_team"]).agg(hs=("total_home_score", "max"), as_=("total_away_score", "max")).reset_index()
allowed = {}
for r in fin.itertuples(): allowed[(tm(r.home_team), int(r.week))] = r.as_; allowed[(tm(r.away_team), int(r.week))] = r.hs
dd = pbp.copy(); dd["ret_td"] = ((dd.touchdown == 1) & (dd.td_team == dd.defteam)).astype(int)
dd["fds"] = ((dd.down == 4) & (dd.fourth_down_failed == 1)).astype(int)
dd["blk"] = dd.field_goal_result.eq("blocked").astype(int) + dd.punt_blocked.fillna(0)
DG = dd.groupby(["defteam", "week"]).agg(sk=("sack", "sum"), it=("interception", "sum"), fr=("fumble_lost", "sum"), td=("ret_td", "sum"),
                                         sf=("safety", "sum"), blk=("blk", "sum"), fds=("fds", "sum")).reset_index()
ACT = []   # (lg, week, key, pos, team, actual)
for lg, c in CF.items():
    if c["kick"]:
        fgm = kk.field_goal_result == "made"
        far = np.where(kk.kick_distance >= 50, 4, 3) if c["kick"] == "flat" else np.where(kk.kick_distance >= 50, 5, np.where(kk.kick_distance >= 40, 4, 3))
        kp = np.where(fgm, far, 0) + np.where(kk.extra_point_result == "good", 1, 0) - np.where(kk.extra_point_attempt.eq(1) & kk.extra_point_result.ne("good"), 1, 0)
        K = kk.assign(kp=kp).groupby(["kicker_player_id", "posteam", "week"]).kp.sum().reset_index()
        for r in K.itertuples():
            ACT.append((lg, int(r.week), norm(kname.get(r.kicker_player_id, "")), "K", tm(r.posteam), float(r.kp)))
    for r in DG.itertuples():
        t = tm(r.defteam); w = int(r.week)
        v = r.sk + 2 * (r.it + r.fr + r.sf + r.blk) + 6 * r.td + (r.fds if c["dfn"] == "dk" else 0) + pa_pts(allowed.get((t, w), 20), c["dfn"])
        ACT.append((lg, w, "DEF:" + t, "DEF", t, float(v)))
A = pd.DataFrame(ACT, columns=["lg", "week", "key", "pos", "team", "act"])
A = A[A.key.str.len() > 0]
A["cut"] = [cut.get((w, t)) for w, t in zip(A.week, A.team)]; A = A[A.cut.notna()].copy()

# ---------- each expert's pregame number (the read in the repo before that team's game day)
RL, PARSED = {}, {}
def snap(path, before):
    if (path, before) in RL: return RL[(path, before)]
    sha = git("rev-list", "-1", "--before=" + before, REF, "--", path).strip(); out = (None, None)
    if sha:
        when = git("show", "-s", "--format=%cI", sha).strip()
        if (path, sha) not in PARSED:
            try:
                d = pd.read_csv(io.StringIO(git("show", f"{sha}:{path}")))
                if "model_fill" in d: d = d[~d.model_fill.astype(str).str.lower().isin(["true", "1", "yes"])]
                m = {}
                for lg_, nm, ps, tmm, v in zip(d.lg, d.name.astype(str), d.pos.astype(str), d.team.astype(str), d.wk):
                    if v != v: continue
                    if ps in ("DEF", "DST", "D/ST"): m[(int(lg_), "DEF:" + tm(tmm))] = float(v)
                    elif ps == "K": m[(int(lg_), norm(nm))] = float(v)
                PARSED[(path, sha)] = m
            except Exception: PARSED[(path, sha)] = None
        out = (PARSED[(path, sha)], when)
    RL[(path, before)] = out; return out
for ex, f in EX.items():
    path = f"dispatch_out/{f}_scored.csv"; vals = []
    for r in A.itertuples():
        m, when = snap(path, r.cut)
        ok = m is not None and (pd.Timestamp(r.cut) - pd.Timestamp(when)).total_seconds() <= 6 * 86400
        vals.append(m.get((r.lg, r.key), np.nan) if ok else np.nan)
    A[ex] = vals
NM = list(EX)

# ---------- grade
POS = {}
for ps in ("K", "DEF"):
    P = A[A.pos == ps]
    have = [e for e in NM if P[e].notna().sum() > 0]
    if not have: continue
    rows = []
    for e in have:
        d = P[P[e].notna()]; miss = (d[e] - d.act).abs()
        rows.append(dict(name=e, n=int(round(len(d) / P.lg.nunique())), weeks=sorted(int(w) for w in d.week.unique()),
                         miss=round(float(miss.mean()), 2), bias=round(float((d[e] - d.act).mean()), 2)))
    # shared pool: experts with 3+ graded weeks and 30+ games; everyone scored on exactly those players
    reg = [r["name"] for r in rows if len(r["weeks"]) >= 3 and r["n"] >= 30]
    C = P.dropna(subset=reg) if reg else P.iloc[0:0]
    for r in rows:
        e = r["name"]
        if e in reg and len(C):
            r["fact"] = round(float((C[e] - C.act).abs().mean()), 2); r["fact_n"] = int(round(len(C) / P.lg.nunique()))
        else:   # head to head on his own players vs the best regular on the same ones
            c = P[P[e].notna()].dropna(subset=reg) if reg else P.iloc[0:0]
            if len(c) and reg:
                gap = float((c[e] - c.act).abs().mean()) - min(float((c[x] - c.act).abs().mean()) for x in reg)
                best = min(rr["fact"] for rr in rows if rr["name"] in reg and rr.get("fact") is not None) if any(rr.get("fact") is not None for rr in rows if rr["name"] in reg) else None
                r["fact"] = round(best + gap, 2) if best is not None else None; r["fact_n"] = int(round(len(c) / P.lg.nunique()))
            else: r["fact"], r["fact_n"] = None, 0
        r["ok"] = r.get("fact") is not None and r["fact_n"] >= 30 and len(r["weeks"]) >= 3 and abs(r["bias"]) <= 2.5
        r["why"] = ([] if r["ok"] else [("fewer than 3 graded weeks" if len(r["weeks"]) < 3 else "fewer than 30 graded games" if (r.get("fact_n") or 0) < 30 else "") + (f"; runs {abs(r['bias']):.1f} {'high' if r['bias'] > 0 else 'low'}" if abs(r["bias"]) > 2.5 else "")])
    rows.sort(key=lambda r: (not r["ok"], r["fact"] if r.get("fact") is not None else 99))
    q = [r["name"] for r in rows if r["ok"]]
    POS[ps] = dict(experts=rows, averaged=(q[:2] if len(q) >= 2 else ["Ratcliffe", "Clay"]), pool=int(round(len(C) / max(P.lg.nunique(), 1))),
                   weeks=sorted(int(w) for w in C.week.unique()) if len(C) else [])

# ---------- write into the report card
f = os.path.join(REPO, "dispatch_out/expert_grades.json")
G = json.load(open(f)) if os.path.exists(f) else {}
G.setdefault("positions", {})
for ps, v in POS.items(): G["positions"][ps] = v
note = []
for ps, v in POS.items():
    note.append(f"{'Kickers' if ps == 'K' else 'Defenses'}: " + (" + ".join(v["averaged"]) + f" averaged (graded on {v['pool']} shared {'kicker games' if ps == 'K' else 'defense games'} per league, Weeks {v['weeks'][0]}-{v['weeks'][-1]})" if v["weeks"] else "not enough shared games yet - Ratcliffe + Clay"))
G["kd_note"] = "; ".join(note) or G.get("kd_note")
G["kd_built"] = dt.datetime.now(dt.timezone(dt.timedelta(hours=-8))).strftime("%a %b %-d %Y %-I:%M %p PT")
json.dump(G, open(f, "w"), indent=1)
for ps, v in POS.items():
    print(f"{ps}: averaged {v['averaged']} | pool {v['pool']} | weeks {v['weeks']}")
    for r in v["experts"]: print(f"   {r['name']:10s} miss on shared {r.get('fact')} (n {r.get('fact_n')}) all {r['miss']} n {r['n']} bias {r['bias']:+.2f} weeks {r['weeks']} {'OK' if r['ok'] else 'no: ' + ' '.join(r['why'])}")
print("KD GRADES:", G["kd_note"])
