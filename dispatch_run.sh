#!/bin/bash
# DARK KNIGHT DISPATCH - scheduled build v3 (Oct 9 2026): everything the Oct 8 script did (front page, all Dispatch pages,
# calendar, Radar, scheduled Yahoo reads) PLUS THE SCOUT for all four leagues inside the Dispatch. Runs on GitHub's computer from .github/workflows/dispatch.yml.
# Order (Dom's rule): refresh data -> verify -> build. Stops at the first failure, so a broken step never prints an old page as new.
# ROOT is /home/claude on Claude's workspace and on the runner (the bundle is unpacked there), so the code runs unchanged.
set -euo pipefail
ROOT=${DK_ROOT:-/home/claude}; REPO=${GITHUB_WORKSPACE:-$(pwd)}; GF=${DK_GFONTS:-/usr/share/fonts/truetype/google-fonts}
echo "== 0 unpack code + saved data into $ROOT"
if [ ! -d "$ROOT" ]; then sudo mkdir -p "$ROOT" && sudo chown "$(id -u)" "$ROOT"; fi
# Oct 21 (Dom): ONE SYSTEM. All the code and its starting data live as plain files in system/ - no zip bundle, no overlay,
# no patch scripts run at build time. What is in system/ is exactly what runs. (The old patch scripts sit in retired/, never run.)
cp -r "$REPO/system/." "$ROOT/"; echo "   code from system/ (the one copy of the code)"
export PYTHONPATH="$ROOT/_pyfix${PYTHONPATH:+:$PYTHONPATH}"   # Nov 8: zero-length dial arcs no longer crash the build (see system/_pyfix)
OUTD=${DK_OUTD:-/mnt/user-data/outputs}
[ -d "$OUTD" ] || { sudo mkdir -p "$OUTD" && sudo chown "$(id -u)" "$OUTD"; }   # old page code writes practice files here
[ -f "$OUTD/dkl_db/live/state.json" ] || { mkdir -p "$OUTD/dkl_db/live" && echo '{"leagues":[],"week":0}' > "$OUTD/dkl_db/live/state.json"; }   # and reads this (practice page only)
mkdir -p "$ROOT/dksys/data/latest/pbp" "$ROOT/dksys/data/latest/meter" "$ROOT/dksys/data/archive" "$ROOT/cand/global/out" "$ROOT/cand/fonts" "$ROOT/domfantasy01"
ln -sfn "$REPO" "$ROOT/domfantasy01/dk-feeds"                   # the feed job's own files (Sleeper, injuries) live in this repo
echo "== 0b Yahoo through the Yahoo API (no Chrome) - a failed read keeps the last good one and says so"
if [ -n "${YAHOO_CLIENT_ID:-}" ] && [ -f "$REPO/yahoo_auth/token.enc" ] && [ -f "$REPO/yahoo_api/yahoo_api_pull.py" ]; then
  python3 "$REPO/yahoo_api/yahoo_api_pull.py" read "$REPO" || echo "!! Yahoo API read FAILED - using the last good Yahoo read"
else echo "   Yahoo API not approved yet - using the last Yahoo read in the repo"; fi
if [ -d "$REPO/yahoo_drop" ]; then cp -r "$REPO/yahoo_drop/." "$ROOT/dksys/data/latest/yahoo/"; echo "   newer Yahoo pulls from yahoo_drop/ applied"; fi
if [ -d "$REPO/yahoo_drop/scout" ]; then cp -r "$REPO/yahoo_drop/scout/." "$ROOT/dksys/scout/"; echo "   newer Yahoo rosters/waivers for the Scout applied"; fi
if [ -d "$REPO/dispatch_out/scout_state" ]; then cp -r "$REPO/dispatch_out/scout_state/." "$ROOT/dksys/scout/"; echo "   Scout memory restored (life cycle + archive)"; fi
python3 - "$REPO" "$ROOT" <<'PYIN'
# the scheduled Yahoo read (Oct 8) commits one bundle per read to yahoo_drop/_inbox/ - unpack them oldest first so the newest wins
import sys, json, glob, os
R, ROOT = sys.argv[1], sys.argv[2]; fs = sorted(glob.glob(R + "/yahoo_drop/_inbox/pull_*.json"))
# Dec 15: in the playoffs Yahoo's league home has no standings table, so a read saves "<league>#NONE". Every reader
# (meter, Scout, sim, front page, field position) expects rows, so a league with none keeps the rows of the newest
# earlier read that had them (the final regular-season table - Yahoo freezes it for the playoffs) and says so.
rows = {}; filled = []
for f in fs:
    d = json.load(open(f))
    for p, c in d["files"].items():
        if ".." in p or p.startswith("/"): continue
        if "standings_" in os.path.basename(p):
            out = []
            for ln in c.splitlines():
                if not ln.startswith("#") and "#" in ln:
                    lid = ln.split("#", 1)[0]
                    if "^" in ln: rows[lid] = (ln, d.get("read_pt"))
                    elif lid in rows: ln = rows[lid][0]; filled.append((p, lid, rows[lid][1]))
                out.append(ln)
            c = "\n".join(out) + ("\n" if c.endswith("\n") else "")
        o = os.path.join(ROOT, "dksys/data/latest/yahoo", p); os.makedirs(os.path.dirname(o), exist_ok=True); open(o, "w").write(c)
for p, lid, rd in filled[-8:]:
    print(f"   standings {p}: league {lid} had no table (playoffs) - kept the rows read {rd}")
if fs: print("   scheduled Yahoo reads unpacked:", len(fs), "| newest", os.path.basename(fs[-1]), "read", json.load(open(fs[-1])).get("read_pt"))
PYIN
echo "== 0c the named experts' rankings (Oct 25, Dom): pulled fresh every build - on game days they update after the inactives"
python3 "$REPO/pull_experts.py" "$REPO" | head -2 || echo "!! expert pull failed - the panel uses the last saved lists"
echo "== 1 fonts"
F=https://raw.githubusercontent.com/google/fonts/main/ofl
curl -sfL -o "$ROOT/cand/fonts/BebasNeue-Regular.ttf" $F/bebasneue/BebasNeue-Regular.ttf
if [ -w "$(dirname "$GF")" ] || [ -d "$GF" -a -w "$GF" ]; then S=""; else S=sudo; fi
$S mkdir -p "$GF"; for w in Regular Medium Bold Light SemiBold; do $S curl -sfL -o "$GF/Poppins-$w.ttf" $F/poppins/Poppins-$w.ttf; done
echo "== 2 NFL data (nflverse)"
cd "$ROOT/dksys" && python3 gather/pull_nflverse.py && python3 gather/pull_pbp.py
N=https://github.com/nflverse/nflverse-data/releases/download; mkdir -p gate/fresh
NF="python3 $ROOT/dksys/gather/nfl_fetch.py"   # Nov 8: retries + last good copy - an nflverse outage no longer stops the build
$NF $N/stats_player/stats_player_week_2025.csv data/latest/stats_week_2025.csv
$NF $N/pbp/play_by_play_2026.csv.gz gate/fresh/play_by_play_2026.csv.gz          # the Scout's inputs (Oct 9)
$NF $N/stats_player/stats_player_week_2026.csv gate/fresh/stats_player_week_2026.csv
$NF $N/injuries/injuries_2026.csv gate/fresh/injuries_2026.csv
$NF $N/rosters/roster_2026.csv gate/fresh/roster_2026.csv
$NF $N/snap_counts/snap_counts_2026.csv gate/fresh/snap_counts_2026.csv
echo "== 2b Yahoo API overlay (Oct 30, Dom): the API's newer win %, totals, lineups and points laid over the last Chrome read"
if [ -f "$REPO/yahoo_api/latest.json" ]; then python3 "$REPO/yahoo_api/api_overlay.py" "$REPO" "$ROOT/dksys/data/latest/yahoo" "$ROOT/dksys/data/latest/games.csv"; fi
echo "== 3 Gotham";      (cd engine && python3 gotham.py | head -2)
echo "== 4 meter data";  (cd meter && python3 meter_data.py | grep -E "^METER|^DK|^ALARMS|^  !")
WB=$(ls "$ROOT"/dksys/data/latest/meter/meter_wk*.json | sed 's/.*_wk\([0-9]*\)\.json/\1/' | sort -n | tail -1)
python3 "$REPO/live_sync/clay_points.py" "$REPO" "$WB" "$ROOT/dksys/data/latest/meter/meter_wk$WB.json" || echo "!! CLAY skipped - Gotham keeps the third slot"   # Oct 31 2:50 PM (Dom): Mike Clay (ESPN) is the numbers check
python3 "$REPO/live_sync/vegas_points.py" "$REPO" "$WB" "$ROOT/dksys/data/latest/meter/meter_wk$WB.json" || echo "!! VEGAS skipped - the meters print without the Vegas needle"   # Nov 7 (Dom): the Vegas needle - prop stat lines scored in each league's rules
python3 "$REPO/live_sync/rotoballer_points.py" "$REPO" "$WB" "$ROOT/dksys/data/latest/meter/meter_wk$WB.json" || echo "!! ROTOBALLER skipped - the meters print without the RotoBaller needle"   # Nov 8 (Dom): RotoBaller on trial ("use it and evaluate later")
# Nov 28 (Dom: "let's just get rid of it"): Draft Sharks dropped - was: "$REPO/live_sync/ds_meter.py" "$REPO" "$ROOT/dksys/data/latest/meter/meter_wk$WB.json"   # Nov 24 (Dom): Draft Sharks replaces Koerner as lineup check 2
python3 "$REPO/live_sync/drroto_points.py" "$REPO" "$ROOT/dksys/data/latest/meter/meter_wk$WB.json" || echo "!! DR. ROTO needle skipped"   # Nov 24 (Dom): Dr. Roto = pillar 2 beside Ratcliffe on the big dial
# Nov 4: Brenton removed (Dom) - python3 "$REPO/live_sync/brenton_points.py" "$REPO" "$ROOT/dksys/data/latest/meter/meter_wk$WB.json" "$ROOT/dksys/data/latest/ftn_scored.csv" || echo "!! BRENTON ranking check skipped"   # Brenton: ranking check only
echo "== 4b expert moves (Oct 25, Dom): who the named experts moved up or down since the last pull and since last week"
WM=$(ls "$ROOT"/dksys/data/latest/meter/meter_wk*.json | sed 's/.*_wk\([0-9]*\)\.json/\1/' | sort -n | tail -1)
DK_ROOT="$ROOT" python3 "$ROOT/dksys/scout/expert_moves.py" "$REPO" --meter "$ROOT/dksys/data/latest/meter/meter_wk$WM.json" > "$ROOT/expert_moves.log" 2>&1 && head -3 "$ROOT/expert_moves.log" || { echo "!! EXPERT MOVES FAILED - the Dispatch prints without them"; tail -5 "$ROOT/expert_moves.log"; }
DK_ROOT="$ROOT" python3 "$ROOT/dksys/scout/pieces_check.py" "$REPO" --pieces "$ROOT/cand/missing_pieces.json" --meter "$ROOT/dksys/data/latest/meter/meter_wk$WM.json" > "$ROOT/pieces_check.log" 2>&1 && head -1 "$ROOT/pieces_check.log" || { echo "!! MISSING PIECES CHECK FAILED"; tail -5 "$ROOT/pieces_check.log"; }
echo "== 5 front page";  (cd "$ROOT/cand/global" && python3 global33.py | grep "V33 DATA")
echo "== 5b THE SCOUT, all four leagues"
# Oct 24: a Scout crash used to pass silently (the old board was copied back as if new). Now it is logged loudly and
# written to dispatch_out/SCOUT_FAILED.txt, which a good run clears.
rm -f "$REPO/dispatch_out/SCOUT_FAILED.txt"
ACTIVE_L=$(python3 -c "import json;print(' '.join(x.replace(' ','') for x in json.load(open('$REPO/config/active_leagues.json'))['active']))" 2>/dev/null || echo "DKI DKII DKIII DKIV")   # Dec 15 (Dom): only leagues still playing
for L in $ACTIVE_L; do
  if (cd "$ROOT/dksys/scout" && python3 scout_engine.py $L --quiet) > "$ROOT/scout_$L.log" 2>&1; then echo "   Scout $L ok"
  else echo "!! SCOUT $L FAILED - its board is the last good one"; tail -4 "$ROOT/scout_$L.log"; { echo "Scout $L failed at $(date -u +%FT%TZ):"; tail -4 "$ROOT/scout_$L.log"; } >> "$REPO/dispatch_out/SCOUT_FAILED.txt"; fi
done
echo "== 5b2 THE SIMULATOR (Oct 28, Dom): every remaining game played 10,000 times, lineup swaps and move tests"
WS=$(ls "$ROOT"/dksys/data/latest/meter/meter_wk*.json | sed 's/.*_wk\([0-9]*\)\.json/\1/' | sort -n | tail -1)
DK_REPO="$REPO" DK_SCOUT_DIR="$ROOT/dksys/scout" DK_METER="$ROOT/dksys/data/latest/meter" python3 "$ROOT/dksys/sim/sim.py" > "$ROOT/sim.log" 2>&1 && head -2 "$ROOT/sim.log" || { echo "!! SIMULATOR FAILED - the brief prints without it"; tail -5 "$ROOT/sim.log"; }
# Nov 24 2026 (Dom: "If he's off, the whole thing's done ... we need a comparison"): the same simulator under each expert
# side by side (Best Experts = top two by position averaged, then Ratcliffe, Clay, Koerner, Vegas, RotoBaller, Dr. Roto), playoffs Weeks 15-17 played, whole wire scanned
DK_REPO="$REPO" DK_SCOUT_DIR="$ROOT/dksys/scout" DK_METER="$ROOT/dksys/data/latest/meter" DK_SIMS=3000 python3 "$ROOT/dksys/sim/sim_experts.py" > "$ROOT/sim_experts.log" 2>&1 && grep -E "this week" "$ROOT/sim_experts.log" | head -24 || { echo "!! EXPERT SIMULATOR FAILED"; tail -5 "$ROOT/sim_experts.log"; }
mkdir -p "$REPO/dispatch_out/sim/inputs"; cp "$ROOT"/dksys/scout/sim_input_DK*.json "$REPO/dispatch_out/sim/inputs/" 2>/dev/null || true   # Oct 31 (Dom: the playoff plan) - the sim's inputs saved so move-by-move playoff tests can be rerun
echo "== 5c alerts for the Field Report's alert mark (Oct 14, Dom): same code and feeds as Live's alerts, kept build to build"
WA=$(ls "$ROOT"/dksys/data/latest/meter/meter_wk*.json | sed 's/.*_wk\([0-9]*\)\.json/\1/' | sort -n | tail -1)
python3 "$REPO/live_sync/alerts.py" "$REPO/dispatch_out/radar_wk$WA.json" "$REPO/dispatch_out/actions_latest.json" "$ROOT/dksys/data/latest/meter/meter_wk$WA.json" "$ROOT/dksys/data/latest/meter/alarm_wk$WA.json" "$REPO/dispatch_out/alerts_build.json" "$REPO/dispatch_out/alerts_build.json" --feeds "$REPO/feeds" || echo "!! alert marks skipped this build - the Field Report prints without them"
echo "== 6 the other pages"; W0=$(ls "$ROOT"/dksys/data/latest/meter/meter_wk*.json | sed 's/.*_wk\([0-9]*\)\.json/\1/' | sort -n | tail -1)
(cd "$ROOT/cand/redesign" && python3 fieldpos24.py "$ROOT/cand/global/out/DK_Dispatch_wk${W0}_pages.pdf" | grep -E "^=====|V23 LIVE|^CALENDAR|^POST-MORTEM|^OUTLOOK" | cut -c1-120)
python3 -m pip install -q pypdf 2>/dev/null || pip install -q pypdf
python3 - "$ROOT" "$W0" <<'PYEOF'
import sys; from pypdf import PdfReader, PdfWriter
R,W=sys.argv[1],sys.argv[2]; w=PdfWriter()
w.add_page(PdfReader(f"{R}/cand/global/out/DK_Mountains_wk{W}.pdf").pages[0])
for p in PdfReader(f"{R}/cand/global/out/DK_Dispatch_wk{W}_pages.pdf").pages: w.add_page(p)
w.write(f"{R}/cand/global/out/Dark_Knight_Dispatch_Wk{W}.pdf"); print("assembled",len(w.pages),"pages")
PYEOF
if [ -f "$ROOT/cand/_footer_pass.py" ]; then python3 "$ROOT/cand/_footer_pass.py" "$ROOT/cand/global/out/Dark_Knight_Dispatch_Wk${W0}.pdf"; fi   # one footer on every page, Page N of M (Dom, Oct 10)
W=$(ls "$ROOT"/dksys/data/latest/meter/meter_wk*.json | sed 's/.*_wk\([0-9]*\)\.json/\1/' | sort -n | tail -1)
mkdir -p "$REPO/dispatch_out"
cp "$ROOT/cand/global/out/DK_Mountains_wk$W.pdf" "$REPO/dispatch_out/DK_Mountains_Wk${W}_latest.pdf"
cp "$ROOT/cand/global/out/Dark_Knight_Dispatch_Wk$W.pdf" "$REPO/dispatch_out/Dark_Knight_Dispatch_Wk${W}_latest.pdf"
# Oct 31 (Dom: "that's the perfect way to do it"): the Dispatch link is ONE page of graphics - the overview with all four
# leagues' meters and mountains; the brief carries the words. The full multi-page edition is still saved beside it.
cp "$ROOT/cand/global/out/Dark_Knight_Dispatch_Wk$W.pdf" "$REPO/dispatch_out/Dark_Knight_Dispatch_full_latest.pdf"
cp "$ROOT/cand/global/out/DK_Mountains_wk$W.pdf" "$ROOT/cand/global/out/Dark_Knight_Dispatch_onepage.pdf"
if [ -f "$ROOT/cand/_footer_pass.py" ]; then python3 "$ROOT/cand/_footer_pass.py" "$ROOT/cand/global/out/Dark_Knight_Dispatch_onepage.pdf" || true; fi
cp "$ROOT/cand/global/out/Dark_Knight_Dispatch_onepage.pdf" "$REPO/dispatch_out/Dark_Knight_Dispatch_onepage_latest.pdf"
# Nov 5 (Dom: "the dispatch is missing everything underneath the four charts"): the fixed link now opens the FULL edition -
# the overview with the four leagues on page 1, then Calls, each league's Field Report, Scout and Positions, and The Marks.
# The one-page overview is still saved beside it (Dark_Knight_Dispatch_onepage_latest.pdf).
cp "$ROOT/cand/global/out/Dark_Knight_Dispatch_Wk$W.pdf" "$REPO/dispatch_out/Dark_Knight_Dispatch_latest.pdf"   # one fixed link that never changes week to week (Oct 9)
cp "$ROOT/dksys/data/latest/meter/meter_wk$W.json" "$ROOT/dksys/data/latest/meter/alarm_wk$W.json" "$REPO/dispatch_out/"
# Nov 5 (Dom): the week's starting needles - written once, at the first build of a new week, kept all week (Live's dotted needles)
python3 - "$REPO/dispatch_out/meter_wk$W.json" "$REPO/dispatch_out/week_start.json" <<'PYWS' || echo "week start file skipped"
import json, sys, os
m = json.load(open(sys.argv[1])); out = sys.argv[2]
old = json.load(open(out)) if os.path.exists(out) else {}
S = {'yahoo': 'y', 'ratcliffe': 'r', 'koerner': 'k', 'clay': 'c', 'vegas': 'v', 'rotoballer': 'b', 'draftsharks': 'd', 'drroto': 'o'}
if old.get('week') != m['week']:
    lg = {lab: {S[s]: L['needles'].get(s) for s in S} for lab, L in m['leagues'].items()}
    at_src = {S[s]: m['built_pt'] for s in S if any(v.get(S[s]) is not None for v in lg.values())}
    json.dump({'week': m['week'], 'at': m['built_pt'], 'at_src': at_src, 'leagues': lg}, open(out, 'w'), indent=1)
    print('week start set:', m['built_pt'])
else:
    # Nov 24 (Dom: "a point in time since posting"): a source that posts its week AFTER the week's first build (Dr. Roto on Tuesday,
    # Vegas props mid-week) gets its starting mark at the first build that has it, with its own time - never a blank, never moved after
    ch = []; A = old.setdefault('at_src', {})
    for s, c in S.items():
        if A.get(c): continue
        if any((L or {}).get(c) is not None for L in old['leagues'].values()): A[c] = old['at']; continue   # it had a mark at the first build
        vals = {lab: L['needles'].get(s) for lab, L in m['leagues'].items()}
        if all(v is None for v in vals.values()): continue                                             # still not posted
        for lab, v in vals.items(): old['leagues'].setdefault(lab, {})[c] = v
        A[c] = m['built_pt']; ch.append(c)
    json.dump(old, open(out, 'w'), indent=1)
    if ch: print('week start added for', ch, m['built_pt'])
PYWS
cp "$ROOT/dksys/data/latest/ftn_scored.csv" "$ROOT/dksys/data/latest/koerner_scored.csv" "$REPO/dispatch_out/" 2>/dev/null || echo "no scored expert files this build"   # Oct 29: the hourly alert pass reads Ratcliffe and Koerner from here
cp "$ROOT/dksys/data/latest/gimino_scored.csv" "$REPO/dispatch_out/" 2>/dev/null || echo "no Gimino file this build"   # Nov 25 (Dom): Gimino QB/K check for the expert cards
cp "$ROOT/dksys/data/latest/weather_wk$W.json" "$REPO/dispatch_out/" 2>/dev/null || echo "no weather file this build"   # game weather for Dark Knight Live (Oct 11)
rm -f "$REPO"/dispatch_out/DK_League_Pages_Wk*_latest.pdf                     # the Oct 9 v2 test file: the Scout now lives inside the Dispatch
mkdir -p "$REPO/dispatch_out/scout_state"                                       # the Scout's memory rides back to the repo with the pages
cp "$ROOT"/dksys/scout/scout_state_DK*.json "$ROOT"/dksys/scout/scout_archive_DK*.jsonl "$ROOT"/dksys/scout/scout_board_DK*.json "$REPO/dispatch_out/scout_state/"
if [ -f "$ROOT/cand/scoreboard.py" ]; then python3 "$ROOT/cand/scoreboard.py" "$REPO" || echo "!! SCOREBOARD FAILED - the Dispatch above still saved"; fi   # the checks-and-balances engine (Dom, Oct 11)
echo "== 6b SNAP WATCH (Nov 27, Dom: growth, players taking over for other players) - snap share + target share, free nflverse"
python3 "$REPO/live_sync/snap_watch.py" "$REPO" "$ROOT/dksys/gate/fresh/snap_counts_2026.csv" "$ROOT/dksys/gate/fresh/stats_player_week_2026.csv" > "$ROOT/snap_watch.log" 2>&1 && head -1 "$ROOT/snap_watch.log" || { echo "!! SNAP WATCH skipped - the Radar runs without it"; tail -3 "$ROOT/snap_watch.log"; }
python3 "$REPO/live_sync/line_moves.py" "$REPO" "$ROOT/dksys/data/latest/games.csv" > "$ROOT/line_moves.log" 2>&1 && head -1 "$ROOT/line_moves.log" || { echo "!! LINE MOVES skipped"; tail -3 "$ROOT/line_moves.log"; }
# Nov 28 (Dom: "regrade everybody based on the top 250 ... it needs to be updated every week on our chart"): the expert report
# card, regraded at most every 6 hours (new games only land a few times a week). Needs the experts' file history, so the shallow
# build clone is deepened back to Week 8 first.
# Nov 28 (Dom: "we're going to make sure that we're saving all these numbers"): every expert's full list - this week, rest of
# season and every week ahead - is kept for good in dispatch_out/archive/<Pacific date>/<expert>_scored.csv.gz (the day's last
# read; earlier days were backfilled from the repo history back to Oct 29). The grading reads history from here and from git.
# Nov 28 ~2 PM (Dom: Yahoo and Gotham graded on the top 250 too): save Gotham's whole this-week list (eng_wk, the engine's raw
# number before the meter's Yahoo ceiling) each build as dispatch_out/gotham_scored.csv, so expert_grade.py can grade it from git
# history like the experts. lg 1-4 = DK1-DK4.
python3 - "$ROOT/dksys/engine" "$REPO/dispatch_out/gotham_scored.csv" <<'PYG' || echo "!! Gotham list not saved"
import sys, os, pandas as pd
E, out = sys.argv[1], sys.argv[2]; rows = []
for i, lab in enumerate(("DKI", "DKII", "DKIII", "DKIV"), 1):
    f = os.path.join(E, f"gotham_{lab}.csv")
    if not os.path.exists(f): continue
    d = pd.read_csv(f)
    for r in d.itertuples(): rows.append(dict(lg=i, key=r.k, name=r.player, team=r.team, pos=r.pos, wk=r.eng_wk, week=getattr(r, "week", None)))
if rows: pd.DataFrame(rows).to_csv(out, index=False); print(f"   Gotham list saved for grading: {len(rows)} rows")
PYG
AD="$REPO/dispatch_out/archive/$(TZ=America/Los_Angeles date +%Y-%m-%d)"; mkdir -p "$AD"
for f in ftn clay koerner vegas rotoballer drroto gimino gotham; do [ -f "$REPO/dispatch_out/${f}_scored.csv" ] && gzip -c "$REPO/dispatch_out/${f}_scored.csv" > "$AD/${f}_scored.csv.gz"; done
GR="$REPO/dispatch_out/expert_grades.json"
# Nov 28 fix: age comes from the file's last COMMIT, not its disk time - a fresh build checkout stamps every file "now", so the
# old stat check never saw the card as stale and the grades never rebuilt on their own (stuck at the 9:52 AM hand build).
# Dec 2 fix: the build checkout is shallow (one commit), so "git log" stamped the card with the newest commit time and it
# never looked older than 6 h - grades froze at Tue 4:45 AM. Age now comes from the card's own "built" stamp.
GR_T=$(python3 -c "import json,datetime as d,zoneinfo as z,sys;b=json.load(open(sys.argv[1]))['built'];print(int(d.datetime.strptime(b.replace(' PT',''),'%a %b %d %Y %I:%M %p').replace(tzinfo=z.ZoneInfo('America/Los_Angeles')).timestamp()))" "$GR" 2>/dev/null); GR_T=${GR_T:-0}
if [ ! -f "$GR" ] || [ $(( $(date +%s) - GR_T )) -gt 21600 ] || ! grep -q '"pool"' "$GR"; then
  git -C "$REPO" fetch -q --shallow-since=2026-10-25 origin main 2>/dev/null || git -C "$REPO" fetch -q --unshallow origin main 2>/dev/null || true
  python3 "$REPO/live_sync/expert_grade.py" "$REPO" "$ROOT/dksys/gate/fresh/stats_player_week_2026.csv" "$ROOT/dksys/data/latest/games.csv" > "$ROOT/expert_grade.log" 2>&1 && tail -1 "$ROOT/expert_grade.log" || { echo "!! EXPERT GRADES skipped - the last report card stays"; tail -3 "$ROOT/expert_grade.log"; }
  # Dec 3 (Dom: "I want it built now"): kickers and defenses graded the same way, merged into the same report card - must run after expert_grade.py
  python3 "$REPO/live_sync/kd_grade.py" "$REPO" "$ROOT/dksys/gate/fresh/play_by_play_2026.csv.gz" "$ROOT/dksys/data/latest/games.csv" > "$ROOT/kd_grade.log" 2>&1 && tail -1 "$ROOT/kd_grade.log" || { echo "!! KD GRADES skipped - kickers/defenses keep the last card"; tail -3 "$ROOT/kd_grade.log"; }
  # Nov 30 (Dom): the LOOK-AHEAD report card - Ratcliffe, Clay and Yahoo graded on what they said a week+ ahead (dispatch_out/ros_grades.json)
  python3 "$REPO/live_sync/ros_grade.py" "$REPO" "$ROOT/dksys/gate/fresh/stats_player_week_2026.csv" "$ROOT/dksys/data/latest/games.csv" > "$ROOT/ros_grade.log" 2>&1 && head -3 "$ROOT/ros_grade.log" || { echo "!! LOOK-AHEAD GRADES skipped"; tail -3 "$ROOT/ros_grade.log"; }
fi
# Nov 28 (Dom): the CALLS report card - the Radar's role flags (from this repo's history) plus the news sweep's logged calls
# (dispatch_out/calls_log.json, written by the weekly grading run from the Live page's database)
python3 "$REPO/live_sync/calls_grade.py" "$REPO" "$ROOT/dksys/gate/fresh/stats_player_week_2026.csv" "$ROOT/dksys/data/latest/games.csv" "$REPO/dispatch_out/calls_log.json" > "$ROOT/calls_grade.log" 2>&1 && tail -1 "$ROOT/calls_grade.log" || { echo "!! CALLS GRADES skipped"; tail -3 "$ROOT/calls_grade.log"; }
echo "== 7 the Radar (live news, per league)"
if (cd "$ROOT/dksys/radar" && python3 radar_data.py && python3 radar_pages.py "$REPO/dispatch_out/DK_Radar_Wk${W}_latest.pdf"); then
  cp "$ROOT/dksys/data/latest/radar/radar_wk$W.json" "$REPO/dispatch_out/"; rm -f "$REPO/dispatch_out/RADAR_FAILED.txt"
else
  echo "Radar build FAILED at $(date -u +%FT%TZ) - the Dispatch above still saved; see the run log" > "$REPO/dispatch_out/RADAR_FAILED.txt"; echo "!! RADAR FAILED"
fi
echo "== 8 the state file (Oct 19, Dom): one file Claude reads instead of scraping Yahoo"
python3 "$REPO/state/build_state.py" "$REPO" "$ROOT" || echo "!! STATE FILE FAILED - the Dispatch above still saved"
echo "== 9 MORNING CHECK (Oct 24, Dom): expert lane (Justin Boone), new-arrival gate (traded/signed/dropped), transaction review"
# Its own lane beside the Scout - the Scout's workload filters never touch it. Reads yahoo_drop/morning/ (the 5 AM Chrome read).
# First the EXPERT PANEL: six named voices (Boone, ESPN, CBS, FFToday, Sleeper, Yahoo) + the full workup; only names it passes reach the brief.
curl -sfL -o "$ROOT/dksys/gate/fresh/games.csv" https://raw.githubusercontent.com/nflverse/nfldata/master/data/games.csv || echo "!! schedule download failed - the panel prints without byes and playoff matchups"
python3 "$REPO/live_sync/sharp_totals.py" "$REPO" || true   # Nov 14 (Dom): Sharp betting totals - playoff offense tag on pickups
python3 "$REPO/live_sync/pickups.py" "$ROOT/dksys/gate/fresh" "$REPO/dispatch_out/pickups.json" > "$ROOT/pickups.log" 2>&1 && echo "   top 5 pickups graded for each team" || { echo "!! TOP 5 PICKUPS skipped - Live keeps the last list"; tail -5 "$ROOT/pickups.log"; }   # Nov 9 (Dom): top 5 pickups per team on Live
python3 "$ROOT/dksys/scout/expert_panel.py" "$REPO" --stats "$ROOT/dksys/gate/fresh/stats_player_week_2026.csv" --snaps "$ROOT/dksys/gate/fresh/snap_counts_2026.csv" --games "$ROOT/dksys/gate/fresh/games.csv" > "$ROOT/expert_panel.log" 2>&1 && head -2 "$ROOT/expert_panel.log" || { echo "!! EXPERT PANEL FAILED"; tail -5 "$ROOT/expert_panel.log"; rm -f "$REPO/dispatch_out/expert_panel.json"; }
if python3 "$ROOT/dksys/scout/morning_review.py" "$REPO" > "$ROOT/morning_review.log" 2>&1; then head -2 "$ROOT/morning_review.log"; else echo "!! MORNING CHECK FAILED - the Dispatch above still saved"; tail -5 "$ROOT/morning_review.log"; fi
DK_ROOT="$ROOT" python3 "$ROOT/dksys/scout/expert_moves.py" "$REPO" --meter "$REPO/dispatch_out/meter_wk$W.json" --brief > "$ROOT/expert_moves2.log" 2>&1 && echo "   expert moves added to the brief" || { echo "!! EXPERT MOVES (brief) FAILED"; tail -5 "$ROOT/expert_moves2.log"; }
DK_ROOT="$ROOT" python3 "$ROOT/dksys/scout/pieces_check.py" "$REPO" --pieces "$ROOT/cand/missing_pieces.json" --meter "$REPO/dispatch_out/meter_wk$W.json" --brief > "$ROOT/pieces_check2.log" 2>&1 && echo "   missing pieces check added to the brief" || { echo "!! MISSING PIECES CHECK (brief) FAILED"; tail -5 "$ROOT/pieces_check2.log"; }
python3 "$REPO/live_sync/brief_scoreboard.py" "$REPO/dispatch_out/scoreboard/scoreboard.txt" "$REPO/dispatch_out/brief_latest.txt" || echo "!! SCOREBOARD section skipped"   # Oct 27 (Dom): the weekly projection check, heard in the brief
python3 "$REPO/live_sync/brief_waiver_experts.py" "$REPO" "$REPO/dispatch_out/brief_latest.txt" || echo "!! WAIVER EXPERTS section skipped"   # Oct 27 (Dom): experts before claims
python3 "$REPO/live_sync/brief_ratcliffe.py" "$REPO" "$REPO/dispatch_out/brief_latest.txt" || echo "!! RATCLIFFE section skipped"   # Oct 28 (Dom): Ratcliffe leads, the engine beside him
python3 "$REPO/live_sync/brief_sim.py" "$REPO/dispatch_out/sim/sim_latest.txt" "$REPO/dispatch_out/brief_latest.txt" || echo "!! SIMULATOR section skipped"   # Oct 28 (Dom): sims as another test
python3 "$REPO/live_sync/brief_prekick.py" "$REPO/dispatch_out/alerts_build.json" "$REPO/dispatch_out/brief_latest.txt" || echo "!! BEFORE LOCK section skipped"
python3 "$REPO/live_sync/clay_points.py" "$REPO" "$W" "$REPO/dispatch_out/meter_wk$W.json" --no-read || echo "!! CLAY (Live copy) skipped"
python3 "$REPO/live_sync/vegas_points.py" "$REPO" "$W" "$REPO/dispatch_out/meter_wk$W.json" --no-read || echo "!! VEGAS (Live copy) skipped"
python3 "$REPO/live_sync/rotoballer_points.py" "$REPO" "$W" "$REPO/dispatch_out/meter_wk$W.json" --no-read || echo "!! ROTOBALLER (Live copy) skipped"
# Nov 28 (Dom: "let's just get rid of it"): Draft Sharks dropped - was: "$REPO/live_sync/ds_meter.py" "$REPO" "$REPO/dispatch_out/meter_wk$W.json"
python3 "$REPO/live_sync/drroto_points.py" "$REPO" "$REPO/dispatch_out/meter_wk$W.json" || echo "!! DR. ROTO (Live copy) skipped"
# Nov 4: Brenton removed (Dom) - python3 "$REPO/live_sync/brenton_points.py" "$REPO" || echo "!! BRENTON ranking check skipped"
python3 "$REPO/live_sync/talk_list.py" "$REPO" --brief || echo "!! PLAYERS TO TALK ABOUT section skipped"   # Oct 31 (Dom): pickups, watch list, holes, blocks - first thing in the brief and on Live
python3 "$REPO/live_sync/brief_shows.py" "$REPO" || echo "!! SHOWS AND ARTICLES section skipped"   # Dec 10 (Dom): the YouTube/article calls from the news sweep, read first in the brief
python3 "$REPO/live_sync/championship.py" "$REPO" || echo "!! ROAD TO THE CHAMPIONSHIP skipped - Live keeps the last plan"   # Oct 31 (Dom): the playoff plan, DK I first
python3 "$REPO/live_sync/wire_budget.py" "$REPO" || echo "!! wire budget (FAAB / waiver order) not read"   # Nov 11 (Dom): FAAB on Live
python3 "$REPO/live_sync/wheel.py" "$REPO" "$ROOT/dksys/gate/fresh/games.csv" > "$ROOT/wheel.log" 2>&1 && echo "   the wheel (TEST) scored every Diamonds pick" || { echo "!! THE WHEEL (test) skipped"; tail -5 "$ROOT/wheel.log"; }   # Nov 10 (Dom): five-spoke wheel, test only - never decides a move
python3 "$REPO/live_sync/expert_card.py" "$REPO" || echo "!! EXPERT CARDS skipped"   # Oct 31 (Dom): every expert, points and ranks, on every player that matters
python3 "$REPO/live_sync/active_filter.py" "$REPO" || echo "!! active-league filter skipped"   # Dec 15 (Dom): only DK IV is still playing
echo "DONE week $W"
