import re
# CALLS REPORT CARD (Nov 28 2026, Dom: "two different ranks ... what they're actually posting from a projection standpoint, and the
# other resources we're checking - other calls that they're making, on how accurate they are"). The expert report card grades
# point projections; this one grades CALLS - start/sit, sleeper/bust, add/drop, "role growing" - from every source that makes them:
#   * the news sweep logs each named source's calls (YouTube shows, RotoWire, Rotoworld, FantasyPros, Dr. Roto's columns ...)
#     into the Live page's database (live/calls_wNN), and the weekly grading run passes them in as a JSON list;
#   * the Radar's snap-watch "role growing" flags are read straight from this repo's history (dispatch_out/snap_watch.json).
# A call is graded on the player's real points in DK1's scoring once his game(s) are played:
#   start / sleeper / buy      -> HIT if he finishes as a starter at his position that week (QB top 12, RB 24, WR 30, TE 12)
#   sit / bust / fade          -> HIT if he does NOT
#   add / role_up              -> HIT if he finishes as a starter in at least one of his next two games
#   drop / role_down           -> HIT if he finishes as a starter in neither of his next two games
# Kickers and defenses are logged but not graded (no free stat line for them here). Writes dispatch_out/calls_grades.json.
# usage: python3 calls_grade.py <repo> <stats_player_week_2026.csv> <games.csv> [calls.json]
import sys, os, json, subprocess, datetime as dt
import pandas as pd
from zoneinfo import ZoneInfo
REPO, STATS, GAMES = sys.argv[1], sys.argv[2], sys.argv[3]
CALLS = sys.argv[4] if len(sys.argv) > 4 else None
PT = ZoneInfo("America/Los_Angeles")
sys.path.insert(0, os.path.join(REPO, "system/dksys/gather")); from names import norm
TOPN = {"QB": 12, "RB": 24, "WR": 30, "TE": 12}
UP, DOWN = {"start", "sleeper", "buy"}, {"sit", "bust", "fade"}
UP2, DOWN2 = {"add", "role_up"}, {"drop", "role_down"}
def git(*a): return subprocess.run(["git", "-C", REPO, *a], capture_output=True, text=True).stdout
REF = "origin/main" if git("rev-parse", "--verify", "-q", "origin/main").strip() else "HEAD"

s = pd.read_csv(STATS, low_memory=False)
s = s[(s.season == 2026) & (s.season_type == "REG") & s.position.isin(list(TOPN)) & s.player_display_name.notna()].fillna(0).copy()
s["pts"] = (.04*s.passing_yards + 6*s.passing_tds - 2*s.passing_interceptions + .1*s.rushing_yards + 6*s.rushing_tds + .25*s.carries
            + s.receptions + .1*s.receiving_yards + 6*s.receiving_tds - 2*(s.rushing_fumbles_lost + s.receiving_fumbles_lost + s.sack_fumbles_lost)
            + 2*(s.passing_2pt_conversions + s.rushing_2pt_conversions + s.receiving_2pt_conversions))
s["key"] = s.player_display_name.map(norm)
s["prk"] = s.groupby(["week", "position"]).pts.rank(ascending=False, method="min")
s["starter"] = s.apply(lambda r: r.prk <= TOPN[r.position], axis=1)
G = {(k, int(w)): r for k, w, r in zip(s.key, s.week, s.itertuples())}
g = pd.read_csv(GAMES, low_memory=False); g = g[(g.season == 2026) & (g.game_type == "REG")]
FIX = {"LA": "LAR", "WSH": "WAS"}
# a week only counts once ALL its games are played - position ranks from half a week would be wrong
wk_done = {int(w): bool(x.result.notna().all()) for w, x in g.groupby("week")}
games = {}
for r in g.itertuples():
    gt = r.gametime if isinstance(r.gametime, str) and r.gametime else "13:00"
    for t in (r.home_team, r.away_team):
        games.setdefault(FIX.get(t, t), []).append((pd.Timestamp(f"{r.gameday}T{gt}", tz="America/New_York"), int(r.week), wk_done.get(int(r.week), False)))
for t in games: games[t].sort()
def next_games(team, made, n):
    t = FIX.get(team, team)
    return [(w, done) for when, w, done in games.get(t, []) if when > made][:n]

calls = []
# 1) the Radar's snap-watch risers / fallers, from the repo's history (first time each man was flagged)
seen = {}
for line in git("log", "--reverse", "--format=%H %cI", REF, "--", "dispatch_out/snap_watch.json").splitlines():
    sha, when = line.split()
    try: j = json.loads(git("show", f"{sha}:dispatch_out/snap_watch.json"))
    except Exception: continue
    for lab, v in (j.get("flags") or {}).items():
        for x in v:
            k = (norm(x["name"]), x["kind"])
            if k not in seen: seen[k] = dict(src="Radar - snap watch", who=x["name"], pos=x.get("pos"), team=x.get("tm"),
                                             call="role_up" if x["kind"] == "riser" else "role_down", made=when,
                                             note="; ".join(x.get("why") or []) or (f"snaps {x.get('snaps')}" if x.get("snaps") else ""))
calls += list(seen.values())
# 2) the news sweep's logged calls (from the Live page's database)
if CALLS and os.path.exists(CALLS):
    for x in json.load(open(CALLS)):
        if x.get("who") and x.get("call") and x.get("src"): calls.append(x)

rows = []
for c in calls:
    call = str(c["call"]).lower().strip(); pos = (c.get("pos") or "").upper(); k = norm(c["who"])
    m0 = c.get("made") or c.get("made_at")
    try: made = pd.Timestamp(m0)
    except Exception:
        mm = re.match(r"\s*(\d{4}-\d{2}-\d{2}(?:[T ]\d{2}:\d{2}(?::\d{2})?)?)", str(m0 or ""))
        if not mm: continue
        made = pd.Timestamp(mm.group(1))
    made = made.tz_localize("UTC") if made.tzinfo is None else made
    team = c.get("team") or next((r.team for (kk, w), r in G.items() if kk == k), None)
    res, wk_txt, pts = "waiting", "", []
    if pos in ("K", "DEF", "DST") or call not in UP | DOWN | UP2 | DOWN2: res = "not graded"
    elif team:
        if call in UP | DOWN:
            ws = [(int(c["week"]), wk_done.get(int(c["week"]), False))] if c.get("week") else next_games(team, made, 1)
        else: ws = next_games(team, made, 2)
        if ws and all(done for _, done in ws):
            st = []
            for w, _ in ws:
                r = G.get((k, w)); st.append(bool(r.starter) if r is not None else False); pts.append(round(float(r.pts), 1) if r is not None else 0.0)
            hit = (any(st) if call in UP | UP2 else not any(st))
            res = "hit" if hit else "miss"; wk_txt = ",".join(f"W{w}" for w, _ in ws)
        elif ws: wk_txt = ",".join(f"W{w}" for w, _ in ws)
    rows.append(dict(at=made.isoformat(), src=c["src"], who=c["who"], pos=pos, call=call, made=made.astimezone(PT).strftime("%a %b %-d %-I:%M %p"),
                     weeks=wk_txt, pts=pts, result=res, note=(c.get("note") or "")[:140]))
R = pd.DataFrame(rows)
src = []
if len(R):
    for name, d in R.groupby("src"):
        gr = d[d.result.isin(["hit", "miss"])]
        src.append(dict(src=name, calls=int(len(d)), graded=int(len(gr)), hits=int((gr.result == "hit").sum()),
                        rate=round(float((gr.result == "hit").mean() * 100), 0) if len(gr) else None, waiting=int((d.result == "waiting").sum())))
src.sort(key=lambda x: (x["rate"] is None, -(x["rate"] or 0), -x["graded"]))
J = dict(built=dt.datetime.now(PT).strftime("%a %b %-d %Y %-I:%M %p PT"), since="Nov 28 2026 (news-sweep calls); Radar flags since Nov 27",
         rule="start/sleeper hit = a starter at his position that week (QB12 RB24 WR30 TE12, DK1 scoring); sit/bust hit = not; add/role-up hit = a starter in one of his next 2 games; drop/role-down hit = in neither",
         sources=src, recent=sorted(rows, key=lambda r: r["at"], reverse=True)[:40] if rows else [])
json.dump(J, open(os.path.join(REPO, "dispatch_out/calls_grades.json"), "w"), indent=1)
print("CALLS GRADES: " + (" | ".join(f"{x['src']} {x['hits']}/{x['graded']} ({x['waiting']} waiting)" for x in src) or "no calls logged yet"))
