import time, os, urllib.request
# Dark Knight Live alerts (Dom, Oct 13 2026).
# One alert per player per event. Raw feed hits make the alert; Gotham only adds the numbers, it never gates.
# Colors: red = act now, gold = monitor, grey = noted. Green is never an input color: an alert the latest build
# no longer raises is marked resolved and the page shows it green in history.
# Usage: python3 alerts.py radar.json actions.json meter.json alarm.json prev_alerts.json(or -) out.json [--feeds DIR] [--scout DIR]
# Oct 14 11:40 (Dom): GOTHAM DRIVES the wire alerts (it's the only forward-looking source); Yahoo and Sleeper are shown
# beside it, never vote, and the alert is labeled 'all three agree' / 'Gotham + one' / 'Gotham only'. Your own bench is
# checked first (no alert for a free agent your bench already beats). Waiver players are flagged too, labeled as a claim.
# Cards: no raw feed markup, no before/after row without a real after-value, source = where the tip came from,
# and no 'worth knowing, no action' feed cards (a name in a start/sit list is not news).
import json, re, sys, datetime as dt

radar_f, act_f, meter_f, alarm_f, prev_f, out_f = sys.argv[1:7]
J = lambda f: json.load(open(f))
R, A, M = J(radar_f), J(act_f), J(meter_f)
try: AL = J(alarm_f)
except Exception: AL = {}
try: PREV = J(prev_f) if prev_f != "-" else {}
except Exception: PREV = {}
W = M.get("week") or A.get("week")
NOW = dt.datetime.now(dt.timezone.utc).replace(microsecond=0).isoformat()
SRC = "Dark Knight Dispatch"
BUILT = M.get("built_pt") or A.get("built_pt") or ""   # Oct 24: the meter is rebuilt earlier in the same build; the actions file is the previous build's, so it gave a stale second time stamp
FLOOR = 2.0   # Dom's noise floor: a gain under 2 Gotham points is noted, not flagged

def slug(*p): return re.sub(r"[^a-z0-9]+", "-", "-".join(str(x) for x in p).lower()).strip("-")[:90]
def f1(x): return "unknown" if x is None else f"{x:.1f}"
ELIG = {"QB": {"QB"}, "RB": {"RB"}, "WR": {"WR"}, "TE": {"TE"}, "K": {"K"}, "DEF": {"DEF"},
        "W/R/T": {"WR", "RB", "TE"}, "W/R": {"WR", "RB"}, "W/T": {"WR", "TE"},
        "Q/W/R/T": {"QB", "WR", "RB", "TE"}}
def ok(pos, slot): return pos in ELIG.get(slot, {slot})
def g(p): v = p.get("gotham"); return v if isinstance(v, (int, float)) else None
def healthy(p): return (p.get("status") or "").upper() not in ("O", "IR", "IR-R", "NA", "SUSP", "PUP", "D")
import html as _html
def clean(t):   # Oct 14 (Dom): raw feed markup ("<img width=135 ...") never reaches a card, even when the feed cut the tag off
    t = re.sub(r"<[^>]*(?:>|$)", " ", t or "")
    return re.sub(r"\s+", " ", _html.unescape(t)).strip()
SRCN = {"rotoballer": "RotoBaller", "pft": "PFT", "rotowire": "RotoWire", "espn": "ESPN", "espn news": "ESPN news"}
def srcname(x): return SRCN.get((x or "").strip().lower(), x or "")
def feedline(n0): return f"{srcname(n0.get('src'))}, {n0.get('t')}" if n0 else ""

ITEMS = []
# Nov 24 (Dom: click an expert's number on the dial -> that expert's alert cards; "color them differently or name them differently so
# we know ... what these alert cards are"): every card carries xs = the experts it came from (the bar's "Clears the bar ... on A, B"
# line, else experts named in its source/feed), and lab = a short source label shown on the card ("Dr. Roto numbers", "News")
_XN = {"Ratcliffe": "ratcliffe", "Dr. Roto": "drroto", "Draft Sharks": "draftsharks", "Koerner": "koerner", "Clay": "clay", "Vegas": "vegas",
       "RotoBaller": "rotoballer", "Yahoo": "yahoo", "Gotham": "gotham"}
def _xs_of(k):
    rc = " ".join(str(x) for x in (k.get("receipts") or []))
    m = re.search(r"Clears the bar \(15% and 2\+ points this week\) on ([^.]+)\.", rc)
    if m: return [_XN[x.strip()] for x in re.split(r",| only", m.group(1)) if x.strip() in _XN]
    if k.get("kind") != "sweep" and not k.get("feed"): return []      # a system card naming several sources is nobody's card
    t = " ".join(str(k.get(f) or "") for f in ("src", "feed", "feed_title")).replace("Dr Roto", "Dr. Roto")
    if re.search(r"\bFTN\b", t): t += " Ratcliffe"
    return [v for n_, v in _XN.items() if n_ in t and n_ not in ("Yahoo", "Gotham")]
def add(**k):
    k.setdefault("src", SRC); k.setdefault("built", BUILT)
    try:
        k.setdefault("xs", _xs_of(k))
        if not k.get("lab"):
            xs_ = k["xs"]; NM_ = {v: n_ for n_, v in _XN.items()}; k["lab"] = (" + ".join(NM_.get(x, x) for x in xs_[:2]) + " numbers") if xs_ and "Clears the bar" in " ".join(map(str, k.get("receipts") or [])) else \
                ((NM_.get(xs_[0], xs_[0]) + " article") if xs_ else ("News" if k.get("feed") else "System"))
    except Exception: pass
    if k.get("ba") and k["ba"].get("after") is None: k["ba"] = None     # Oct 14 (Dom): "before -> unknown" tells him nothing
    k["what"] = clean(k.get("what"))
    ITEMS.append(k)

# ---------- lineup holes and other ranked actions (from the Dispatch's Action Items) ----------
used = {}   # league -> bench players already proposed as a fill
for it in sorted(A.get("items", []), key=lambda x: x["rank"]):
    lg, who, kind = it["lg"], it["who"], it["kind"]
    L = M["leagues"].get(lg, {}); RL = R["leagues"].get(lg, {})
    color = "red" if it["rank"] == 1 else ("gold" if it["rank"] in (2, 3) else "grey")
    tie, fix, ba, receipts = "", "", None, []
    if it["rank"] == 1:
        st = next((p for p in L.get("starters", {}).get("me", []) if p["player"] == who), None)
        if st:
            slot, hole_g = st["slot"], (g(st) or 0.0)
            pro = "It" if slot == "DEF" else "He"
            tie = f"Your {slot} starter in {lg}. " + (f"{pro} has no game this week, so {pro.lower()} scores 0." if kind == "bye"
                  else f"{pro} scores 0 if left in the lineup.")
            if kind != "bye" and hole_g:
                receipts.append(f"Gotham still has him at {f1(hole_g)} because ESPN and Sleeper don't both list him out yet")
            # bench first: a bench player who fits the slot directly, or by sliding a flex starter into the hole
            cands = []
            for b in L.get("bench", []):
                if b.get("slot") == "IR" or not healthy(b) or g(b) is None or b["player"] in used.get(lg, set()): continue
                if ok(b.get("pos"), slot): cands.append((g(b), b, None))
                for f in L["starters"]["me"]:
                    if f is st or f["slot"] == slot or g(f) is None: continue
                    if ok(f.get("pos"), slot) and ok(b.get("pos"), f["slot"]) and f.get("gs") == "pre":
                        cands.append((g(b), b, f))
            cands.sort(key=lambda c: -c[0])
            wire = [p for p in RL.get("in", []) if ok(p.get("pos"), slot) and g(p) is not None]
            wire.sort(key=lambda p: -g(p))
            tot = ((L.get("totals_set") or L.get("totals") or {}).get("gotham") or [None])[0]   # as set: the meter's totals now assume the best lineup
            if cands:
                gb, b, f = cands[0]
                used.setdefault(lg, set()).add(b["player"])
                fix = (f"Bench: start {b['player']} ({b['pos']}, Gotham {f1(gb)})" +
                       (f" in the {f['slot']} and slide {f['player']} into the {slot}" if f else f" at {slot}") + ".")
                if wire and g(wire[0]) - gb >= FLOOR:
                    fix += f" The wire has better: {wire[0]['name']} (Gotham {f1(g(wire[0]))}), but that costs a pickup."
                elif wire:
                    fix += f" Best on the wire is {wire[0]['name']} (Gotham {f1(g(wire[0]))}), no better."
                after_g = gb
            else:
                fix = f"Nobody on your bench can play {slot}."
                claim = next((x for x in A["items"] if x["lg"] == lg and x["kind"] == "claim"
                              and slot.rstrip("0123456789") in x["what"]), None)
                if wire:
                    fix += f" Wire: {wire[0]['name']} ({wire[0]['pos']}, {wire[0].get('team','')}, Gotham {f1(g(wire[0]))})."
                    after_g = g(wire[0])
                else:
                    fix += " The Scout has no ranked free agent at that spot (unknown) - pick the best one Yahoo shows."
                    after_g = None
                if claim: fix += f" The Scout's waiver pick: {claim['who']}."
            if tot is not None:
                before = tot - hole_g
                ba = {"label": f"{lg} lineup, Gotham points",
                      "before": round(before, 1),
                      "after": None if after_g is None else round(before + after_g, 1)}
            ba_win = "Win chance after the move: unknown until the next build."
        else:
            tie = f"Your starter in {lg}."
            ba_win = ""
        news = next((p for p in RL.get("own", []) if p["name"] == who), None)
        n0 = next((n for n in (news or {}).get("news", []) if n.get("grade") == "bad"), {}) if kind != "bye" else {}
        add(id=slug("w", W, lg, kind, who), color=color, lg=lg, who=who, kind=kind,
            title=it["what"].split(". ")[0] + ".",
            what=it["what"], tie=tie, fix=fix, ba=ba, receipts=receipts + ([ba_win] if ba_win else []),
            by=it.get("by"), feed=feedline(n0), feed_title=(n0 or {}).get("title"))
    else:
        add(id=slug("w", W, lg, kind, who), color=color, lg=lg, who=who, kind=kind,
            title=it["what"].split(". ")[0] + ".", what=it["what"],
            tie=f"{lg} roster move.", fix=it["what"], ba=None, receipts=[], by=it.get("by"), feed="")

covered = {(x["lg"], x["who"]) for x in ITEMS}

def _when(s):
    try: return dt.datetime.fromisoformat((s or "").replace("Z", "+00:00"))
    except Exception: return None
def _pt(d):
    return d.astimezone(__import__("zoneinfo").ZoneInfo("America/Los_Angeles")).strftime("%a %b %-d %-I:%M %p PT")
# ---------- Yahoo's live roster read (the Scout's files): who's taken, who's on waivers ----------
SCOUT = sys.argv[sys.argv.index("--scout") + 1] if "--scout" in sys.argv else None
LGN = {"DK I": 1, "DK II": 2, "DK III": 3, "DK IV": 4}
def _rd(n, kind):
    import os, urllib.request, time
    for d in [SCOUT, os.path.join(os.path.dirname(os.path.abspath(radar_f)), "..", "yahoo_drop", "scout")]:
        if d and os.path.exists(os.path.join(d, f"dk{n}_{kind}.txt")): return open(os.path.join(d, f"dk{n}_{kind}.txt")).read()
    try:
        u = f"https://raw.githubusercontent.com/DomFantasy01/dk-feeds/main/yahoo_drop/scout/dk{n}_{kind}.txt?t={int(time.time())}"
        return urllib.request.urlopen(u, timeout=20).read().decode()
    except Exception: return ""
# Oct 25: Sleeper "Zonovan Knight" = Yahoo/nflverse "Bam Knight" - one man; without this the alerts called Dom's own starter a free agent
_NICK = {"zonovan knight": "bam knight"}
def _nm(s):
    k = re.sub(r"[^a-z ]", "", re.sub(r"\b(jr|sr|ii|iii|iv)\b\.?", "", (s or "").lower())).strip()
    return _NICK.get(k, k)
OWN, MINE = {}, {}
for lg_, n_ in LGN.items():
    ro, wv = _rd(n_, "rosters_live"), _rd(n_, "waivers")
    if not ro: continue
    stamp = (re.search(r"read(?: live)? (\w{3} \w{3} \d+.*? PT)", ro) or [None, "time unknown"])[1]   # Oct 29: the API read says "Yahoo API read Thu ..."
    taken = {_nm(l.split("|")[2]) for l in ro.splitlines() if l and not l.startswith("#") and l.count("|") >= 4}
    wl_ = {}
    for l in wv.splitlines():
        if l.startswith("#"): continue
        for e in l.split("|"):
            if "/" in e: nm_, dte = e.rsplit("/", 1); wl_[_nm(nm_)] = dte.strip()
    OWN[lg_] = (taken, wl_, stamp)
    # Nov 19 (Dom): a "your player" news card must go away once he's off Dom's roster (Gainwell kept showing as "your bench RB" after the drop)
    _me = {"DK I": 2, "DK II": 7, "DK III": 2, "DK IV": 6}.get(lg_)
    MINE[lg_] = {_nm(l.split("|")[2]) for l in ro.splitlines() if l and not l.startswith("#") and l.count("|") >= 4 and l.split("|")[0].strip() == str(_me)}
def blanket(lg):
    """Nov 17 (Dom): Yahoo's API waiver list stops at 400 names. After a week's games every unrostered player is on waivers until
    the weekly run (Yahoo live Mon night: all 'W (Nov 18)'), so a man missing from the capped list is NOT a free agent. A full list
    that all clears on one future day = that blanket period."""
    if lg not in OWN: return None
    wl_ = OWN[lg][1]
    if len(wl_) < 300: return None
    import collections
    d, n = collections.Counter(wl_.values()).most_common(1)[0]
    if n < 0.9 * len(wl_): return None
    try:
        nowpt = dt.datetime.now(__import__("zoneinfo").ZoneInfo("America/Los_Angeles"))
        dd = dt.datetime.strptime(f"{d} {nowpt.year}", "%b %d %Y").date()
        if dd < nowpt.date() - dt.timedelta(days=30): dd = dd.replace(year=dd.year + 1)
    except Exception: return None
    return d if nowpt.date() < dd else None
def ownership(lg, name):
    if lg not in OWN: return None
    taken, wl_, stamp = OWN[lg]; k = _nm(name)
    if k in taken: return ("taken", "", f"rostered by another team, read {stamp}")
    if k in wl_: return ("waivers", wl_[k], f"on waivers until {wl_[k]}, read {stamp}")
    b_ = blanket(lg)
    if b_: return ("waivers", b_, f"on waivers until {b_} - Yahoo's weekly waiver period (every unrostered player clears {b_}; the API list stops at 400 names), read {stamp}")
    return ("free", "", f"not rostered and not on Yahoo's waiver list (the list stops at 400 names - confirm on Yahoo live), read {stamp}")
def agree(ws, fs, wy, fy):   # wire/bench man vs your starter on the two sources that only show, never vote
    parts, votes = [], 0
    for lab, a, b in (("Sleeper", ws, fs), ("Yahoo", wy, fy)):
        if a is None or b is None:
            parts.append(f"{lab} {'not read' if a is None else f'{a:.1f}'} vs {'not read' if b is None else f'{b:.1f}'}"); continue
        parts.append(f"{lab} {a:.1f} vs {b:.1f}"); votes += a > b
    return votes, " \u00b7 ".join(parts)
def wl(lg, name):
    for p in R.get("leagues", {}).get(lg, {}).get("own", []):
        if p.get("name") == name and isinstance(p.get("workload"), str): return p["workload"]
    return "unknown"
# ---------- Oct 29 (Dom): THE ALERT BAR, WHOSE PLAYER, ALL FOUR NUMBERS ----------
# "If just one alerts to that, it's probably adequate." A pickup/start alert fires when ANY ONE source - Ratcliffe (FTN),
# Koerner (FantasyLabs), Yahoo or Gotham - has the man at least 15% AND at least 2 points a week better than the starter
# he'd replace (2 points is Dom's noise line, measured per week he'd start, never a rest-of-season total), or when he
# fills a real hole (bye, out). All four numbers are shown, Ratcliffe first. Under the bar it does not reach Dom -
# a riser with a real reason (a starter ahead of him out, a bigger role, work climbing) gets a separate RISING card.
import os as _o2, csv as _c2
BAR_PCT, BAR_PTS = 0.15, 2.0
_ROOT = _o2.environ.get("DK_ROOT", "/home/claude")
_LGN = {"DK I": "1", "DK II": "2", "DK III": "3", "DK IV": "4"}
_RAW = "https://raw.githubusercontent.com/DomFantasy01/dk-feeds/main/"
def _rawtxt(rel):   # Oct 29: the hourly Live pass runs outside the repo - fall back to GitHub's copy
    import urllib.request, time
    try: return urllib.request.urlopen(f"{_RAW}{rel}?t={int(time.time())}", timeout=40).read().decode()
    except Exception: return ""
_HERE = _o2.path.join(_o2.path.dirname(_o2.path.abspath(radar_f)), "..")
def _ldcsv(f):
    for d in (_ROOT + "/dksys/data/latest/", _o2.path.join(_HERE, "dispatch_out") + "/"):
        if _o2.path.exists(d + f): return list(_c2.DictReader(open(d + f)))
    t = _rawtxt("dispatch_out/" + f)
    return list(_c2.DictReader(t.splitlines())) if t else []
def _fl(v):
    try: return float(v) if v not in ("", None, "nan") else None
    except Exception: return None
RAT, KOR, YPJ, RAT_AT, KOR_AT = {}, {}, {}, "", ""
for r in _ldcsv("ftn_scored.csv"):
    RAT[(str(r.get("lg")), _nm(r.get("name")))] = (_fl(r.get("wk")), _fl(r.get("ros_pg"))); RAT_AT = r.get("read_pt") or RAT_AT
for r in _ldcsv("koerner_scored.csv"):
    KOR[(str(r.get("lg")), _nm(r.get("name")))] = _fl(r.get("wk")); KOR_AT = r.get("read_pt") or KOR_AT
CLY, CLY_AT = {}, ""   # Oct 31 (Dom): Mike Clay (ESPN) is an alert source too - if he spots a man the others miss, Dom hears about it
for r in _ldcsv("clay_scored.csv"):
    CLY[(str(r.get("lg")), _nm(r.get("name")))] = _fl(r.get("wk")); CLY_AT = r.get("read") or CLY_AT
DRO, DRO_AT = {}, ""   # Nov 24 (Dom: "All our experts should be in there for alerts"): Dr. Roto, pillar 2 beside Ratcliffe
for r in _ldcsv("drroto_scored.csv"):
    DRO[(str(r.get("lg")), _nm(r.get("name")))] = _fl(r.get("wk")); DRO_AT = r.get("read") or DRO_AT
VEG, VEG_AT = {}, ""   # Nov 7 (Dom): Vegas props are an alert source too - a disagreement gets flagged so we talk it through
for r in _ldcsv("vegas_scored.csv"):
    VEG[(str(r.get("lg")), _nm(r.get("name")))] = _fl(r.get("wk")); VEG_AT = r.get("read") or VEG_AT
YP_AT = ""
for _n2 in "1234":
    _t2 = ""
    for _d2 in [SCOUT, _o2.path.join(_o2.path.dirname(_o2.path.abspath(radar_f)), "..", "yahoo_drop", "scout")]:
        _p2 = _o2.path.join(_d2 or "", f"yproj_dk{_n2}.txt")
        if _d2 and _o2.path.exists(_p2): _t2 = open(_p2).read(); break
    if not _t2: _t2 = _rawtxt(f"yahoo_drop/scout/yproj_dk{_n2}.txt")
    for l in _t2.splitlines():
        if l.startswith("#"): YP_AT = (re.search(r"read live (.+? PT)", l) or [None, YP_AT])[1]; continue
        x = l.split("|")
        if len(x) >= 5 and str(x[0]) == str(W): YPJ[(_n2, _nm(x[1]))] = _fl(x[4])
GOT = {}
for _lg2, _RL2 in R.get("leagues", {}).items():
    for p in (_RL2.get("in") or []) + (_RL2.get("own") or []):
        if isinstance(p.get("gotham"), (int, float)): GOT[(_LGN.get(_lg2), _nm(p.get("name")))] = p["gotham"]
for _lg2, _L2 in M.get("leagues", {}).items():
    for p in (_L2.get("starters") or {}).get("me", []) + (_L2.get("bench") or []) + (_L2.get("starters") or {}).get("op", []):
        if isinstance(p.get("gotham"), (int, float)): GOT[(_LGN.get(_lg2), _nm(p.get("player")))] = p["gotham"]
def nums(lg, name, p=None):
    """This week's four numbers for a man in one league: Ratcliffe, Koerner, Yahoo, Gotham (None = that source has no number)."""
    n, k, p = _LGN.get(lg), _nm(name), p or {}
    pick = lambda a, b: a if isinstance(a, (int, float)) else b
    return {"ratcliffe": pick(p.get("ratcliffe"), (RAT.get((n, k)) or (None, None))[0]),
            "koerner": pick(p.get("koerner") if p.get("koerner_src", "flabs") == "flabs" else None, KOR.get((n, k))),   # Nov 24: the build fills Yahoo in when Koerner has no number - never count that as Koerner
            "yahoo": pick(p.get("yahoo"), YPJ.get((n, k))),
            "gotham": pick(p.get("gotham"), GOT.get((n, k))),
            "clay": pick(p.get("clay"), CLY.get((n, k))),
            "vegas": pick(p.get("vegas") if p.get("vegas_src", "props") == "props" else None, VEG.get((n, k))),
            "drroto": pick(p.get("drroto") if p.get("drroto_src", "drroto") == "drroto" else None, DRO.get((n, k)))}
NAMES = {"ratcliffe": "Ratcliffe", "drroto": "Dr. Roto", "koerner": "Koerner", "clay": "Clay", "vegas": "Vegas", "yahoo": "Yahoo", "gotham": "Gotham"}
def bar(cn, sn):
    """Sources where the candidate clears 15% AND 2 points a week over the starter. [] = he doesn't reach Dom."""
    out = []
    for s in NAMES:
        a, b = cn.get(s), sn.get(s)
        if isinstance(a, (int, float)) and isinstance(b, (int, float)) and a - b >= BAR_PTS and a >= b * (1 + BAR_PCT): out.append(s)
    return out
def numline(cn, sn, sname="your starter"):
    return "This week, him vs " + sname + ": " + " · ".join(
        f"{NAMES[s]} {f1(cn.get(s)) if cn.get(s) is not None else 'no number'} vs {f1(sn.get(s)) if sn.get(s) is not None else 'no number'}" for s in NAMES)
def barline(ok_):
    return ("Clears the bar (15% and 2+ points this week) on " + ", ".join(NAMES[s] for s in ok_) + ("" if len(ok_) > 1 else " only - one source is enough to talk it through") + ".") if ok_ else ""
def srcages():
    return f"Numbers: Ratcliffe read {RAT_AT or 'unknown'} · Koerner read {KOR_AT or 'unknown'} · Dr. Roto read {DRO_AT or 'unknown'} · Clay read {CLY_AT or 'unknown'} · Vegas read {VEG_AT or 'unknown'} · Yahoo read {YP_AT or 'unknown'} · Gotham built {BUILT or 'unknown'}"
# whose player: Yahoo's API read (yahoo_api/latest.json) names every team in every league
YA = {}
for _d2 in [_o2.path.join(_o2.path.dirname(_o2.path.abspath(radar_f)), "..", "yahoo_api", "latest.json")]:
    try: YA = json.load(open(_d2))
    except Exception:
        try: YA = json.loads(_rawtxt("yahoo_api/latest.json") or "{}")
        except Exception: YA = {}
YA_AT = YA.get("read_pt") or ""
_TEAMOF = {}
for _lk2, _YL in (YA.get("leagues") or {}).items():
    _lab2 = {"DKI": "DK I", "DKII": "DK II", "DKIII": "DK III", "DKIV": "DK IV"}.get(_lk2)
    for _tm in _YL.get("teams") or []:
        for _pl in _tm.get("players") or []:
            _TEAMOF[(_lab2, _nm(_pl.get("name")))] = (_tm.get("id"), _tm.get("name"), _pl.get("slot"), _YL.get("me"))
    for _wv in _YL.get("waivers") or []:
        _TEAMOF.setdefault((_lab2, _nm(_wv.get("name"))), ("W", _wv.get("clears"), None, _YL.get("me")))
def own_tag(lg, name, hint=None):
    """Whose man he is, said first on every card: YOUR PLAYER / OPPONENT / ANOTHER TEAM / FREE AGENT / ON WAIVERS (+ back from IR, new signing)."""
    t = _TEAMOF.get((lg, _nm(name)))
    opp = (M.get("leagues", {}).get(lg) or {}).get("opp") or ""
    if t and t[0] == "W": base = f"On waivers until {t[1]}"
    elif t and t[0] == t[3]: base = "Your player" + (" (IR)" if t[2] == "IR" else " (bench)" if t[2] == "BN" else "")
    elif t and opp and t[1] == opp: base = f"Opponent this week: {opp}"
    elif t: base = f"Another team's player: {t[1]}"
    elif YA and blanket(lg): base = f"On waivers until {blanket(lg)}"   # Nov 17: weekly waiver period - nobody is a free agent
    elif YA: base = "Free agent"
    else: base = "Owner unknown (no Yahoo read)"
    return base + (f" · {hint}" if hint else "")
# Nov 17 (Dom: the Action light went red for handled items - "Drake London Clears Concussion Protocol" came out RED and
# "Travis Kelce: Back in Sunday's game" GOLD on his own starters). A headline saying the player cleared / was activated /
# is back is good news even though it names the injury; unless it also says not / ruled out / setback etc.
RESOLVED = re.compile(r"\b(clears|cleared|clear(?:s|ed)? (?:the )?(?:concussion )?protocol|activated|reinstated|returns? to (?:practice|the lineup|action|game)|back in (?:sunday's |monday's |thursday's |the )?(?:game|lineup|practice)|back at practice|full(?:y)? participa\w*|removed from (?:the )?injury report|no injury designation|will play|is active|good to go|off (?:of )?(?:the )?ir)\b", re.I)
NEGATE = re.compile(r"\b(not|n't|no longer|fails?|failed|ruled out|won't|doubtful|setback|re-?aggravat\w*|carted|leaves?|left|exits?|exited|out for)\b", re.I)
def resolved_news(title): return bool(RESOLVED.search(title or "")) and not NEGATE.search(title or "")
RISERS = []    # (lg, radar item, his numbers, starter's numbers, starter) - under the bar this week; the RISING check weighs them
BENCH_BEATS = {}

# ---------- the Radar: your roster, the wire, your opponent ----------
for lg, RL in R.get("leagues", {}).items():
    L = M["leagues"].get(lg, {})
    for p in RL.get("own", []):
        if (lg, p["name"]) in covered or not p.get("news"): continue
        mk, n0 = p.get("marker", {}), p["news"][0]
        grades = mk.get("grades", [])
        starter = p.get("slot") not in ("BN", "IR")
        if resolved_news(n0.get("title")): continue    # Nov 17 (Dom): "Kelce: Back in Sunday's game" on his own starter needs nothing - no card
        if "bad" in grades and mk.get("color") == "red":
            color = "red" if starter else "grey"
        elif "caution" in grades and mk.get("color") in ("red", "gold"):
            color = "gold" if starter else "grey"
        else:
            continue
        add(id=slug("w", W, lg, "news", p["name"], n0.get("t")), color=color, lg=lg, who=p["name"], kind="news",
            title=(n0.get('title') if p['name'] in (n0.get('title') or '') else f"{p['name']}: {n0.get('title')}"),
            what=n0.get("text") or n0.get("title"),
            tie=(f"Your {p['slot']} starter in {lg}." if starter else f"On your {lg} {'IR' if p.get('slot')=='IR' else 'bench'}; costs you nothing this week."),
            fix=("Check his status before kickoff and have a bench fill ready if he sits." if starter
                 else ("Nothing to do now. Consider IR or a drop if the seat is needed." if "bad" in grades else "Nothing to do now.")),
            ba={"label": f"his Gotham points", "before": g(p), "after": None} if starter else None,
            receipts=[f"Workload last 5: {p.get('workload') or 'unknown'}"], by=None,
            feed=feedline(n0), feed_title=n0.get("title"))
    hole_fill = {}
    for x in ITEMS:
        if x["lg"] == lg and x.get("ba") and x["kind"] in ("out", "bye"):
            hole_fill[x["who"]] = (x["ba"]["after"] or 0) - (x["ba"]["before"] or 0)
    # Oct 14 (Dom): Gotham drives; Yahoo and Sleeper are shown, not counted as votes. Bench first. Waivers flagged as a claim.
    mine = {x["player"]: x for x in L.get("starters", {}).get("me", []) + L.get("bench", [])}
    bench = [x for x in L.get("bench", []) if x.get("slot") != "IR" and healthy(x) and g(x) is not None]
    for p in RL.get("in", []):
        fl = p.get("floor") or {}
        if not fl.get("name"): continue                        # Oct 29: no Gotham gate any more - the bar below asks all four sources
        if fl.get("name") in hole_fill: continue   # that hole's alert already weighs the wire against the bench fill
        own_st = ownership(lg, p["name"])
        if own_st and own_st[0] == "taken": continue           # Yahoo's live read: someone already rosters him
        better = max((x for x in bench if x.get("pos") == p.get("pos") and g(p) is not None and g(x) >= g(p)), key=g, default=None)
        if better:                                             # your bench already beats him: no pickup alert
            BENCH_BEATS.setdefault(lg, []).append((p["name"], better["player"])); continue
        base = fl.get("gotham") or 0
        gain = (g(p) or 0) - base
        n0 = p["news"][0] if p.get("news") else {}
        fp = mine.get(fl.get("name"), {})
        # Oct 16 (Dom): never weigh a pickup against a starter whose game has already started - his score is locked
        # (Sutton's final 3.9 on Thursday read as "Antonio Williams beats him by 3.5").
        if fp.get("gs") not in (None, "pre"): continue
        cn_, sn_ = nums(lg, p["name"], p), nums(lg, fl.get("name"), fp)
        ok_ = bar(cn_, sn_)
        if not ok_: continue                                   # Oct 29 (Dom): under 15% / 2 points on every source - don't tell him
        tag = "clears the bar on " + ", ".join(NAMES[s_] for s_ in ok_)
        cmp_ = numline(cn_, sn_, fl.get("name"))
        if own_st and own_st[0] == "waivers":
            kind_l, how = "On waivers", f"Waiver claim: he clears {own_st[1]}, so you have to win the claim, and adding him means dropping someone."
        elif own_st:
            kind_l, how = "Free agent", "Not on Yahoo's waiver list, so an instant add, but adding him means dropping someone."
        else:
            kind_l, how = "Free agent?", "Yahoo's roster read wasn't available, so it isn't confirmed he's still out there."
        why = [re.sub(r"^opening: (.+?) \u2014 (.+)$", r"Opening: \1 is \2, which frees up work", w) for w in (p.get("why") or [])]
        add(id=slug("w", W, lg, "in", p["name"]), color="gold", lg=lg, who=p["name"],
            kind="wire", title=f"{kind_l}: {p['name']} ({p['pos']}, {p.get('team','')}) over your {fl.get('name')} this week ({tag})",
            what="; ".join(why) or "On the Scout's list.",
            tie=f"Your weakest {p['pos']} option in {lg} is {fl.get('name')}.",
            fix=f"Talk it through: {'claim' if kind_l == 'On waivers' else 'add'} {p['name']} and start him over {fl.get('name')}? {how} Full workup and a live Yahoo check first.",
            ba=None,
            receipts=[cmp_, barline(ok_),
                      f"Workload last 5 (the work Gotham's number is built on): {p.get('workload') or 'unknown'}",
                      f"Yahoo roster read: {own_st[2] if own_st else 'not available'}"],
            by=("before waivers clear " + own_st[1]) if own_st and own_st[0] == "waivers" else None,
            feed=feedline(n0), feed_title=n0.get("title"), src="the Radar's wire list, with Ratcliffe, Koerner, Yahoo and Gotham")
    # your own bench vs your own starters, Gotham-driven like the wire (Oct 14: the bench check's other half)
    used_b = set()
    for st in L.get("starters", {}).get("me", []):
        if st.get("gs") != "pre" or g(st) is None or st.get("slot") in ("QB", "K", "DEF", "Q/W/R/T"): continue
        c, ok_ = None, []
        for x_ in sorted((x for x in bench if x["player"] not in used_b and ok(x.get("pos"), st["slot"])), key=lambda x: -(x.get("ratcliffe") or g(x) or 0)):
            ok_ = bar(nums(lg, x_["player"], x_), nums(lg, st["player"], st))
            if ok_: c = x_; break
        if not c: continue
        used_b.add(c["player"])
        cmp_ = numline(nums(lg, c["player"], c), nums(lg, st["player"], st), st["player"])
        tag = "clears the bar on " + ", ".join(NAMES[s_] for s_ in ok_)
        gain = (c.get("ratcliffe") or g(c) or 0) - (st.get("ratcliffe") or g(st) or 0)
        add(id=slug("w", W, lg, "bench", c["player"], st["player"]), color="gold", lg=lg, who=c["player"], kind="bench",
            title=f"Your bench's {c['player']} over your {st['slot']} {st['player']} this week ({tag})",
            what=f"Ratcliffe has {c['player']} at {f1(c.get('ratcliffe'))} and {st['player']} at {f1(st.get('ratcliffe'))} this week.",
            tie=f"Both are already on your {lg} roster: no pickup, no drop.",
            fix=f"Your call: start {c['player']} over {st['player']}?" + ("" if "ratcliffe" in ok_ else " Ratcliffe doesn't see it - find out why first."),
            ba=None,
            receipts=[cmp_, barline(ok_),
                      "Workload last 5: " + ", ".join(f"{q['player']} {q.get('workload') or wl(lg, q['player'])}" for q in (c, st)).replace(" unknown", " not in this build")],
            by="before kickoff", feed="", src="your bench vs your starters, Ratcliffe, Koerner, Yahoo and Gotham")
    for p in RL.get("opp", []):
        mk = p.get("marker", {})
        if mk.get("color") != "red" or not p.get("news"): continue
        n0 = p["news"][0]
        add(id=slug("w", W, lg, "opp", p["name"], n0.get("t")), color="gold", lg=lg, who=p["name"], kind="opp",
            title=f"Opponent's {p['pos']} " + (n0.get('title') if p['name'] in (n0.get('title') or '') else f"{p['name']}: {n0.get('title')}"), what=n0.get("text") or "",
            tie=f"Starts for {RL.get('opponent')}, your {lg} opponent - bad news for him is good news for you.", fix="Check who he can replace him with, and whether a block is worth a roster spot.",
            ba=None, receipts=[], by=None, feed=feedline(n0), feed_title=n0.get("title"))
for n in AL.get("notes", []):
    m = re.match(r"(DK [IV]+): opponent starter (.+?) \((\w+)\) has no game", n)
    if m:
        lg, who = m.group(1), m.group(2) + (" defense" if " " not in m.group(2) else "")
        add(id=slug("w", W, lg, "oppbye", who), color="gold", lg=lg, who=who, kind="opp",
            title=f"Opponent's {who} has no game this week", what=n, tie=f"Your {lg} opponent must replace him.",
            fix="Check who he can grab, and whether a block is worth a roster spot.", ba=None, receipts=[], by=None, feed="")

# ---------- opponent lineup holes (Dec 3 2026, Dom: "why didn't you tell me the opponent has problems with his tight end?
# Why aren't you alerting me to these things?") ----------
# The expert sim now fills every rival's out/bye/empty starting seat with the best man on the wire (rule 19, best lineup).
# Each fill that lands on THIS week's or NEXT week's opponent becomes a gold card: what his hole is, who he can grab, what it
# does to Dom's chance, and whether a block can work (it can't when the next man on the wire is about as good).
try:
    _sx = os.path.join(os.path.dirname(os.path.abspath(sys.argv[3])), "sim", "sim_experts_latest.json")
    SX = json.load(open(_sx)) if os.path.exists(_sx) else json.loads(urllib.request.urlopen(
        "https://raw.githubusercontent.com/DomFantasy01/dk-feeds/main/dispatch_out/sim/sim_experts_latest.json?t=%d" % int(time.time()), timeout=30).read())
except Exception as e:
    SX = {}; print("opponent holes: sim file not readable -", e)
_LGN = {"DKI": "DK I", "DKII": "DK II", "DKIII": "DK III", "DKIV": "DK IV"}
for _k, _r in (SX or {}).items():
    lg = _LGN.get(_k, _k)
    for f in (_r or {}).get("fills", []):
        if not f.get("vs_dom"): continue
        hole = f.get("hole") or "empty seat"; why = {"O": "ruled out", "D": "doubtful", "IR": "on IR", "Q": "questionable"}.get(f.get("hole_tag") or "", "no game / no points")
        add(id=slug("w", W, lg, "opphole", f.get("week"), f.get("seat"), hole), color="gold", lg=lg, who=f"{f.get('team_name')}: {f.get('seat')}", kind="opphole",
            title=f"Your {f['vs_dom']} opponent {f.get('team_name')} has a hole at {f.get('seat')}: {hole} ({why}, {f1(f.get('hole_pts'))} pts)",
            what=f"His best fill on the wire is {f.get('fill')} ({f1(f.get('fill_pts'))} pts, {f.get('fill_acq') or 'available'}). The win chance on Live already assumes he makes that pickup.",
            tie=("Helps you this week if he doesn't fill it; costs you a little if he does." if f["vs_dom"] == "this week" else "Next week's game: watch whether he fixes it."),
            fix=f"Block only works if {f.get('fill')} is clearly better than the next man on the wire - check before using a roster spot.",
            ba=None, receipts=[f"Expert sim (Best Experts), Week {f.get('week')}: {hole} {f1(f.get('hole_pts'))} -> {f.get('fill')} {f1(f.get('fill_pts'))}"],
            by=None, feed="", src="expert sim - opponent best lineup")

# ---------- raw feed hits (Dom, Oct 13 afternoon): the 30-minute fast lane ----------
# With --feeds DIR, every news item from the last 48 hours in the raw feeds (RotoWire, ESPN news, PFT, RotoBaller,
# ESPN injury list) that names one of YOUR players (starters and bench, all four leagues) or an opponent's starter
# becomes an alert by itself - the feed hit triggers it; Gotham only adds numbers. Starter + bad news = red,
# starter + caution = gold, everything else = noted. Items the Dispatch already raised are not repeated.
FEEDS = sys.argv[sys.argv.index("--feeds") + 1] if "--feeds" in sys.argv else None
# Nov 24 (Dom: DK Live red on Diggs): "had broken free of coverage" read as an injury - football uses of broken/tear excluded
BAD = re.compile(r"\b(released|releases|release|waived|waives|cut by|move on from|moves on from|ruled out|out for|will not play|won't play|placed on (?:injured reserve|ir)|injured reserve|\bIR\b|season-ending|torn|tear(?!\s+(?:through|up|into|it up|apart|off))|fracture|broken(?!\s+(?:free|loose|up|off|out|open|through|tackles?|plays?|coverage|play))|surgery|concussion protocol|carted|suspended|expected to miss|will miss|out (?:multiple|several|indefinitely)|doubtful|high[- ]ankle)", re.I)
CAUTION = re.compile(r"\b(questionable|limited|did not practice|DNP|game-time|day-to-day|week-to-week|uncertain|injur|hamstring|ankle|knee|groin|calf|shoulder|illness|back|quad|foot)\b", re.I)
GOOD = re.compile(r"\b(bigger|heavier|larger|expanded|increased|more) (?:workload|role|work|snaps|touches|usage|opportunit\w*)|\b(lead role|lead back|starting role|in line for|line for more|step into|steps into|takes over|take over|promoted|elevated|activated|returns? to practice|cleared|full practice|no injury designation|expected to play|will start|set to start|draws start|starting job|workhorse|operating as|remains (?:the |his team's |\w+'s )?(?:RB1|WR1|TE1|QB1|starter|lead|top|featured|No\. 1))\b", re.I)
# Nov 25 2026 (Dom: "action is red ... I need this fixed"): "Jonah Coleman is the AFC offensive player of the week" came out RED
# "likely scores little or nothing" because the story's body said he moved up "since returning from injured reserve late last month".
# Injury words describing something already over (back/returned/activated from IR, after missing time) are history, not news -
# they are cut out before the bad/caution check. Honors are good news.
PAST_INJ = re.compile(r"\b(?:since\s+)?(?:return(?:ed|ing|s)?|came back|coming back|back|activated|reinstated|comes? off|came off|healthy)\s+(?:from|off(?: of)?)\s+(?:the\s+)?(?:injured reserve|\bIR\b|(?:an?|his|the)\s+(?:\w+\s+){0,2}injury|injury)|\bafter (?:missing|sitting out) (?:\w+\s+){0,3}(?:games?|weeks?)\b", re.I)
GOOD_HONOR = re.compile(r"\b(player of the (?:week|month)|biggest game|career[- ]high|season[- ]high|top of the (?:running back |receiver |)depth chart|breakout)\b", re.I)
def _norm(s): return re.sub(r"[^a-z ]", "", re.sub(r"\b(jr|sr|ii|iii|iv)\b\.?", "", (s or "").lower())).strip()
if FEEDS:
    import os
    cut = dt.datetime.now(dt.timezone.utc) - dt.timedelta(hours=48)
    news = []
    def _ld(f):
        try: return json.load(open(os.path.join(FEEDS, f)))
        except Exception: return {}
    for f, label in (("rotowire_latest.json", "RotoWire"), ("espn_news.json", "ESPN news"), ("news_extra.json", None)):
        for it in _ld(f).get("items", []):
            news.append({"t": it.get("published_utc"), "src": label or it.get("source") or it.get("src") or "PFT/RotoBaller",
                         "title": clean(it.get("title")), "text": clean(it.get("text"))})
    for p in _ld("espn_injuries.json").get("players", []):
        if (p.get("status") or "").strip().lower() in ("active", ""): continue   # "Active" is not news
        news.append({"t": (p.get("date") or "").replace("Z", ":00Z") if len(p.get("date") or "") == 17 else p.get("date"),
                     "src": "ESPN injury list", "title": f"{p.get('name')}: {p.get('status')} ({p.get('type') or 'injury'})",
                     "text": p.get("detail") or "", "who": p.get("name")})
    def _when(s):
        try: return dt.datetime.fromisoformat((s or "").replace("Z", "+00:00"))
        except Exception: return None
    def _pt(d):
        return d.astimezone(__import__("zoneinfo").ZoneInfo("America/Los_Angeles")).strftime("%a %b %-d %-I:%M %p PT")
    people = []   # (league, name, role, slot, gotham)
    for lg, L in M["leagues"].items():
        for p in L.get("starters", {}).get("me", []): people.append((lg, p["player"], "starter", p["slot"], g(p)))
        for p in L.get("bench", []): people.append((lg, p["player"], "bench", p.get("slot"), g(p)))
        for p in L.get("starters", {}).get("op", []): people.append((lg, p["player"], "opp", p["slot"], g(p)))
    seen_titles, _best = {}, {}
    _built = _when(R.get("built_utc")) or cut
    for x in ITEMS: seen_titles.setdefault((x["lg"], x["who"]), []).append((x.get("feed_title") or "") + " " + (x.get("title") or ""))
    for n in news:
        d = _when(n["t"])
        if not d or d < cut or not n["title"]: continue
        blob = n["title"] + " " + n["text"]
        nb = " " + _norm(blob) + " "
        for lg, name, role, slot, gp in people:
            nn = _norm(name)
            if len(nn.split()) < 2: continue                        # team defenses: a team name matches every story about the team
            if not nn or (" " + nn + " ") not in " " + _norm(n["title"]) + " ": continue   # the player must be in the headline
            if n.get("who") and _norm(n["who"]) != nn: continue
            if any(n["title"][:60] in s for s in seen_titles.get((lg, name), [])): continue
            _bl = re.sub(r"\b(?:running|defensive|line|full|half|quarter)\s*backs?\b|\bback(?:s)? (?:to|in) (?:practice|the lineup|action)\b", " ", PAST_INJ.sub(' ', blob), flags=re.I)   # 'running back' is a position, not a back injury   # Nov 25 (Dom: 'action is red'): 'since returning from injured reserve' is history, not news
            bad, caut = bool(BAD.search(_bl)), bool(CAUTION.search(_bl))
            # Oct 16 (Dom): "Swift: Bigger workload sans Monangai" came out red because the story says MONANGAI was
            # ruled out. The headline is written about its subject: when it carries opportunity language and no bad or
            # caution words of its own, the bad words belong to someone else and this is good news for our man.
            good = bool(GOOD.search(n["title"]) or GOOD_HONOR.search(n["title"])) and not BAD.search(n["title"]) and not CAUTION.search(n["title"])
            if role != "opp" and resolved_news(n["title"]): good = True    # Nov 17: "Clears Concussion Protocol" is good news, not a red alert
            # Nov 19 (Dom's DK II/III): "David Montgomery has no injury designation for Thursday; Woody Marks ruled out"
            # came out RED on Montgomery - the "ruled out" belongs to Marks. When the headline has several clauses, judge
            # the clause that names our man: if HIS clause is clean good news, the bad words elsewhere are about someone else.
            _cl = [c for c in re.split(r"\s*(?:;|\||\u2014|\s-\s|,\s*(?:while|but|with|and)\s|\.\s)\s*", n["title"]) if c.strip()]
            if len(_cl) > 1:
                _mine = [c for c in _cl if nn.split()[-1] in _norm(c).split()]
                if len(_mine) == 1 and not BAD.search(_mine[0]) and not CAUTION.search(_mine[0]) and (
                        resolved_news(_mine[0]) or GOOD.search(_mine[0])):
                    good = True
            if good: bad = caut = False
            if not (bad or caut or (good and role != "opp")): continue     # Oct 14 (Dom): a name in a start/sit list is not news - no 'worth knowing' cards
            sev = 2 if bad else 1 if caut else 0
            k = (lg, name)
            if k in _best and (_best[k][0], _best[k][1]) >= (sev, d): continue
            _best[k] = (sev, d, len(ITEMS))
            if good: color = "grey"   # noted, nothing to do - green stays reserved for a resolved alert
            elif role == "starter": color = "red" if bad else ("gold" if caut else "grey")
            else: color = "grey"
            tie = {"starter": f"Your {slot} starter in {lg}.", "bench": f"On your {lg} {'IR' if slot == 'IR' else 'bench'}.",
                   "opp": f"Starts for your {lg} opponent."}[role]
            gone = bool(re.search(r"\b(released|releases|release|waived|waives|cut by|move on from|moves on from)\b", blob, re.I))
            fix = ("Good news, nothing to do: more work for him." if good else
                   f"His team has let him go, so he scores 0 unless someone signs him. Bench him and pick up another {slot}."
                   if role == "starter" and gone else
                   "Check his status before kickoff; have a bench fill ready."
                   if role == "starter" else "Nothing to do now.")
            add(id=slug("w", W, lg, "feed", name, n["t"]), color=color, lg=lg, who=name, kind="feed",
                title=n["title"] if nn in _norm(n["title"]) else f"{name}: {n['title']}",
                what=(n["text"] or n["title"])[:400], tie=tie, fix=fix,
                ba=None,
                receipts=["Unconfirmed news - the next build checks it against ESPN and Sleeper"],
                by=None, feed=f"{srcname(n['src'])}, {_pt(d)}", feed_title=n["title"], news_t=d.isoformat(),
                src=f"{srcname(n['src'])} (raw feed, pulled every 30 minutes)")
            seen_titles.setdefault((lg, name), []).append(n["title"])
    _keep = {v[2] for v in _best.values()}
    _cov = {(x["lg"], x["who"]) for x in ITEMS if x["kind"] != "feed"}
    ITEMS[:] = [x for i, x in enumerate(ITEMS) if x["kind"] != "feed" or
                (i in _keep and not ((x["lg"], x["who"]) in _cov and _when(x["news_t"]) <= _built))]

# ---------- COMING ONLINE (Dom, Oct 14 noon): players Gotham can't rate yet ----------
# A man who hasn't played this season, hasn't played in 3+ weeks, or just changed teams has no recent games, so Gotham
# has no number for him and the wire alerts above never see him. This section catches him from the forward side:
# Sleeper's projection for this week (it moves the moment a team activates or signs someone) + nflverse's game log
# (who has actually played) + Yahoo's live roster read (is he available). Runs on every alert pass, fetching what it needs.
ONLINE_NOTE = ""
def _raw(rel, binary=False):
    import os, urllib.request, time
    for d in ([FEEDS] if FEEDS else []) + [os.path.join(os.path.dirname(os.path.abspath(radar_f)), "..", "feeds")]:
        p = os.path.join(d, rel)
        if os.path.exists(p): return open(p, "rb").read() if binary else open(p).read()
    u = f"https://raw.githubusercontent.com/DomFantasy01/dk-feeds/main/feeds/{rel}?t={int(time.time())}"
    b = urllib.request.urlopen(u, timeout=40).read()
    return b if binary else b.decode()
def _sleeper_proj(week):
    import csv, io, glob, os
    for d in ([FEEDS] if FEEDS else []) + [os.path.join(os.path.dirname(os.path.abspath(radar_f)), "..", "feeds")]:
        fs = sorted(glob.glob(os.path.join(d, "proj", "sleeper", f"wk{week}_*.csv")))
        if fs: return fs[-1].rsplit("_", 1)[1][:-4], list(csv.DictReader(open(fs[-1])))
    runs = [json.loads(l) for l in _raw("proj/status_log.jsonl").splitlines() if l.strip()]
    for r in reversed(runs):
        if str((r.get("sources", {}).get("sleeper", {}) or {}).get(f"wk{week}", "")).startswith("saved"):
            try: return r["run_utc"], list(csv.DictReader(io.StringIO(_raw(f"proj/sleeper/wk{week}_{r['run_utc']}.csv"))))
            except Exception: continue
    return None, []
try:
    import csv, io, urllib.request
    W_ = int(W)
    _stamp, _rows = _sleeper_proj(W_)
    if not _rows: raise RuntimeError(f"no Sleeper projection file for Week {W_}")
    _raw_g = urllib.request.urlopen(urllib.request.Request(
        "https://github.com/nflverse/nflverse-data/releases/download/stats_player/stats_player_week_2026.csv",
        headers={"User-Agent": "dk"}), timeout=90).read().decode()
    GP, LASTTM = {}, {}
    for r in csv.DictReader(io.StringIO(_raw_g)):
        if r.get("season_type") != "REG": continue
        k = _nm(r.get("player_display_name")); wk = int(r["week"])
        GP.setdefault(k, set()).add(wk)
        if wk >= max(GP[k]): LASTTM[k] = r.get("team")
    GMAX = max((max(v) for v in GP.values()), default=0)
    TW = {}   # Oct 30: the weeks each TEAM actually played - a bye is not a missed game (Herbert, Hampton, Meyers... were flagged off a Week 7 bye)
    for _k, _ws in GP.items():
        if LASTTM.get(_k): TW.setdefault(LASTTM[_k], set()).update(_ws)
    def _missed(k, g):
        t = LASTTM.get(k); tw = TW.get(t) or set(range(1, GMAX + 1))
        return sum(1 for w in tw if w > max(g))
    SP = {}
    try:
        for v in json.loads(_raw("sleeper_players_min.json")).get("players", {}).values():
            if v.get("name"): SP[_nm(v["name"])] = v
    except Exception: pass
    NEWS = []
    for f in ("rotowire_latest.json", "espn_news.json", "news_extra.json"):
        try:
            for it in json.loads(_raw(f)).get("items", []):
                NEWS.append((it.get("published_utc") or "", it.get("source") or it.get("src") or {"rotowire_latest.json": "RotoWire", "espn_news.json": "ESPN news"}.get(f, "PFT/RotoBaller"), clean(it.get("title"))))
        except Exception: pass
    NEWS.sort(reverse=True)
    PROJ = {_nm(r["name"]): r for r in _rows}
    def _pp(name):
        r = PROJ.get(_nm(name))
        try: return float(r["pts_ppr"]) if r and r.get("pts_ppr") not in ("", None) else None
        except Exception: return None
    _t = dt.datetime.strptime(_stamp, "%Y-%m-%dT%H%MZ").replace(tzinfo=dt.timezone.utc)
    _stamp_pt = _t.astimezone(__import__("zoneinfo").ZoneInfo("America/Los_Angeles")).strftime("%a %-I:%M %p PT")
    CAND = []
    for r in _rows:
        if r.get("pos") not in ("QB", "RB", "WR", "TE"): continue
        p = _pp(r["name"])
        if p is None or p < 3: continue
        k = _nm(r["name"]); g = GP.get(k, set())
        _tm = lambda t: {"LA": "LAR", "JAC": "JAX", "WSH": "WAS", "OAK": "LV", "SD": "LAC", "STL": "LAR"}.get(t or "", t or "")
        why = ("hasn't played a game this season" if not g else
               f"no game since Week {max(g)} ({_missed(k, g)} team games missed)" if _missed(k, g) >= 2 else
               f"only one game this season (Week {max(g)}), just back" if len(g) == 1 else
               f"new team: played for {_tm(LASTTM.get(k))}, now {r.get('team')}" if LASTTM.get(k) and r.get("team") and _tm(LASTTM[k]) != _tm(r.get("team")) else None)
        if why: CAND.append((r, p, k, g, why))
    nonline = 0
    for lg, L in M["leagues"].items():
        _me_st = [x for x in ((L.get("starters") or {}).get("me") or []) if isinstance(x, dict) and x.get("player")]   # Nov 3: empty slots come through as None
        mine_ = {_nm(x["player"]): x for x in _me_st + [x for x in (L.get("bench") or []) if isinstance(x, dict) and x.get("player")]}
        for r, p, k, g, why in CAND:
            name, pos, team = r["name"], r["pos"], r.get("team") or ""
            sp = SP.get(k, {}); inj = sp.get("inj") or ""
            news = next(((t, src, ttl) for t, src, ttl in NEWS if (" " + k + " ") in (" " + _nm(ttl) + " ")), None)
            starters = [x for x in L.get("starters", {}).get("me", []) if x.get("pos") == pos and x.get("slot") == pos and x.get("gs") in ("pre", None)]
            weak = min(((x, _pp(x["player"])) for x in starters if _pp(x["player"]) is not None), key=lambda t: t[1], default=(None, None))
            gl = ("Games this season: none" if not g else "Games this season: Week " + ", ".join(str(w) for w in sorted(g))) + f" (nflverse game log, through Week {GMAX})"
            st_line = f"Sleeper injury status: {inj}" if inj else "Sleeper injury status: none listed"
            if k in mine_:
                me = mine_[k]
                if me.get("slot") not in ("BN", "IR") and me in L.get("starters", {}).get("me", []): continue
                where = "IR" if me.get("slot") == "IR" or (me.get("status") or "").startswith("IR") else "bench"
                add(id=slug("w", W, lg, "online", name), color="gold", lg=lg, who=name, kind="online",
                    title=f"Coming back: your {where} player {name} ({pos}, {team}), {why}",
                    what=(news[2] if news else f"Sleeper now projects him {p:.1f} this week."),
                    tie=f"On your {lg} {where}.",
                    fix=(f"Sleeper projects {p:.1f} (PPR) this week" + (f", vs your weakest {pos} starter {weak[0]['player']} at {weak[1]:.1f}" if weak[0] else "") +
                         ". Gotham can't rate him yet (no recent games). " + ("If he's been activated, move him off IR and into a starting spot if he's the better play." if where == "IR" else "Consider starting him if his role is confirmed.")),
                    ba=None, receipts=[gl, st_line, f"Sleeper projection pulled {_stamp_pt}"], by="before kickoff",
                    feed=(f"{srcname(news[1])}, {_pt(_when(news[0]))}" if news and _when(news[0]) else ""), feed_title=(news[2] if news else None),
                    src="Sleeper projection + nflverse game log (Gotham can't rate him yet)")
                nonline += 1; continue
            own_st = ownership(lg, name)
            if not own_st or own_st[0] == "taken": continue
            _st = [x for x in L.get("starters", {}).get("me", []) if ok(pos, x.get("slot")) and x.get("gs") in ("pre", None) and x.get("slot") != "Q/W/R/T"]
            _st = min(_st, key=lambda x: nums(lg, x["player"], x).get("ratcliffe") or 99, default=None)
            cn_ = nums(lg, name); sn_ = nums(lg, _st["player"], _st) if _st else {}
            ok_ = bar(cn_, sn_)
            if not ok_ and not any(v is not None for v in cn_.values()) and weak[0] is not None:   # nobody but Sleeper rates him yet
                ok_ = ["sleeper"] if (p - weak[1] >= BAR_PTS and p >= weak[1] * (1 + BAR_PCT)) else []
            beats = bool(ok_)
            if not beats:
                RISERS.append((lg, {"name": name, "pos": pos, "team": team, "why": [why], "online": True}, cn_, sn_, _st)); continue
            kind_l = "On waivers" if own_st[0] == "waivers" else "Free agent"
            add(id=slug("w", W, lg, "online", name), color="gold" if beats else "grey", lg=lg, who=name, kind="online",
                title=f"Coming online: {name} ({pos}, {team}), {why}. {kind_l}" + (f", clears {own_st[1]}" if own_st[0] == "waivers" else ""),
                what=(news[2] if news else f"Sleeper now projects him {p:.1f} this week; Gotham has no recent games to rate him."),
                tie=((f"Would beat your weakest {pos} starter in {lg}, {weak[0]['player']} ({weak[1]:.1f})." if weak[0] else   # Nov 3: no same-position starter with a Sleeper number (e.g. the spot is a flex) - name the man he was measured against
                      f"Would beat {_st['player']} in your {lg} {_st.get('slot') or 'lineup'} on " + ", ".join(NAMES[s] for s in ok_ if s in NAMES) + "." if _st else
                      f"Clears the bar in {lg}.") if beats else
                     f"Not ahead of your {pos} starters yet" + (f" (weakest: {weak[0]['player']}, {weak[1]:.1f})" if weak[0] else "") + "; worth watching."),
                fix=(f"Your call: {'claim' if own_st[0] == 'waivers' else 'add'} {name} - Sleeper projects {p:.1f} (PPR). Confirm his role in the news first; Gotham can't rate him until he plays. Adding him means dropping someone."
                     if beats else "Nothing to do yet - watch his first game back."),
                ba=None, receipts=[numline(cn_, sn_, _st["player"]) if _st else "", ("Only Sleeper rates him so far" if ok_ == ["sleeper"] else barline(ok_)), gl, st_line, f"Sleeper projection pulled {_stamp_pt}", f"Yahoo roster read: {own_st[2]}"],
                by=(("before waivers clear " + own_st[1]) if own_st[0] == "waivers" else "before kickoff") if beats else None,
                feed=(f"{srcname(news[1])}, {_pt(_when(news[0]))}" if news and _when(news[0]) else ""), feed_title=(news[2] if news else None),
                src="Sleeper projection + nflverse game log (Gotham can't rate him yet)")
            nonline += 1
    ONLINE_NOTE = f"coming online: {len(CAND)} players checked, {nonline} alerts (Sleeper {_stamp_pt}, games through Week {GMAX})"
except Exception as e:
    import traceback as _tb   # Nov 3: name the exact line so a skipped check gets fixed at its cause, not guessed at
    _fr = [f for f in _tb.extract_tb(e.__traceback__) if f.filename.endswith("alerts.py")]
    ONLINE_NOTE = f"coming online check skipped: {type(e).__name__}: {e}" + (f" (alerts.py line {_fr[-1].lineno}: {(_fr[-1].line or '').strip()[:120]})" if _fr else "")

# ---------- THE PRE-KICKOFF CHECK (Dom, Oct 17) ----------
# The Scout puts each starter whose game hasn't started against the best healthy free agent, on this week's numbers,
# defenses and kickers included (the wire alert above never saw them - the Broncos over Seattle went unflagged Oct 15).
# Each flag becomes an alert that stands until its deadline (the earlier of the two kickoffs), then drops off.
PREKICK_NOTE = ""
try:
    import os, urllib.request, time
    _now = dt.datetime.now(dt.timezone.utc)
    _dirs = [os.path.join(os.environ.get("DK_ROOT", "/home/claude"), "dksys", "scout"),
             os.path.join(os.path.dirname(os.path.abspath(act_f)), "scout_state")]
    _n = 0
    for _lk, _lab in (("DKI", "DK I"), ("DKII", "DK II"), ("DKIII", "DK III"), ("DKIV", "DK IV")):
        _b = None
        for _d in _dirs:
            _f = os.path.join(_d, f"scout_board_{_lk}.json")
            if os.path.exists(_f): _b = json.load(open(_f)); break
        if _b is None:
            _b = json.loads(urllib.request.urlopen(f"https://raw.githubusercontent.com/DomFantasy01/dk-feeds/main/dispatch_out/scout_state/scout_board_{_lk}.json?t={int(time.time())}", timeout=40).read())
        for _x in _b.get("prekick", []) or []:
            try: _dl = dt.datetime.fromisoformat(_x["deadline_utc"])
            except Exception: continue
            if _dl <= _now: continue                      # kickoff passed: nothing left to do
            _sn, _cn = _x.get("starter_nums") or {}, _x.get("nums") or {}
            _sn = dict(nums(_lab, _x.get("starter") or "", _sn) if _x.get("starter") else {}, **{k_: v_ for k_, v_ in _sn.items() if v_ is not None})
            _cn = dict(nums(_lab, _x["name"]), **{k_: v_ for k_, v_ in _cn.items() if v_ is not None})
            if not _x.get("empty") and not bar(_cn, _sn): continue   # Oct 29 (Dom): 15% and 2 points on at least one source
            _vs = " \u00b7 ".join(f"{NAMES[k]} {f1(_cn.get(k))} vs {f1(_sn.get(k))}" for k in NAMES if _cn.get(k) is not None or _sn.get(k) is not None)
            add(id=slug("pk", W, _lab, _x["slot"], _x["name"], _x["starter"]), color=_x.get("color", "gold"), lg=_lab, who=_x["name"], kind="prekick",
                title=(f"Before kickoff: {_x['name']} ({_x['pos']}, {_x['team']}) fills your empty {_x['slot']} seat" if _x.get("empty")
                       else f"Before kickoff: {_x['name']} ({_x['pos']}, {_x['team']}) beats your {_x['slot']} {_x['starter']} by {_x['gain']:.1f} this week"),
                what=f"Free agent, on this week's numbers ({_x['basis']})." + (f" Rest of season he adds ~{_x['ros_gain']:.0f} points." if _x.get("ros_gain") else ""),
                tie=f"Your {_x['slot']} starter in {_lab} is {_x['starter']}.",
                fix=f"Your call, before {_x['deadline_pt']}: add {_x['name']} and start him over {_x['starter']}. Adding him means dropping someone - pick the drop with the full workup.",
                ba=({"label": "that lineup spot this week, Ratcliffe points", "before": _sn.get("ratcliffe"), "after": _cn.get("ratcliffe")} if _cn.get("ratcliffe") is not None
                    else {"label": "that lineup spot this week, Sleeper points", "before": _sn.get("sleeper"), "after": _cn.get("sleeper")}),
                receipts=[f"This week: {_vs}", f"Scout check: {_x.get('checked','')}", _x.get("news") or "news: not checked"],
                by="before " + _x["deadline_pt"], src="the Scout's pre-kickoff check (Ratcliffe first, then Yahoo, Gotham, Sleeper)")
            _n += 1
    PREKICK_NOTE = f"pre-kickoff check: {_n} upgrade(s)"
except Exception as e:
    PREKICK_NOTE = f"pre-kickoff check skipped: {type(e).__name__}: {e}"

# ---------- BEFORE LOCK: THE RADAR'S PICKUP FLAGS (Dom, Oct 25) ----------
# "That's why we did this today." The Radar flagged Seth McGowan at 9:47 AM; he was a free agent until the Colts kicked
# off at 10, and nobody put him in front of Dom. Every Radar "in" flag (trending adds, openings from an injury or a trade
# rumor, good news) is checked against the latest Yahoo roster + waiver read: if he is a FREE AGENT and his game has not
# started, he becomes an alert that stands until his kickoff - the window when he can be added free, with no bid.
RADAR_NOTE = ""
try:
    import csv as _csv, io as _io, urllib.request as _ur, os as _os
    _gf = _os.path.join(_os.environ.get("DK_ROOT", "/home/claude"), "dksys", "data", "latest", "games.csv")
    _gtxt = open(_gf).read() if _os.path.exists(_gf) else _ur.urlopen("https://raw.githubusercontent.com/nflverse/nfldata/master/data/games.csv", timeout=60).read().decode()
    _TM = {"LA": "LAR", "JAC": "JAX", "WSH": "WAS", "OAK": "LV", "SD": "LAC", "STL": "LAR"}
    _KO = {}
    for _g in _csv.DictReader(_io.StringIO(_gtxt)):
        if _g.get("season") != "2026" or str(_g.get("week")) != str(W) or not _g.get("gameday"): continue
        try: _t = dt.datetime.strptime(f"{_g['gameday']} {_g.get('gametime') or '13:00'}", "%Y-%m-%d %H:%M").replace(tzinfo=__import__("zoneinfo").ZoneInfo("America/New_York"))  # nflverse times are US Eastern (EDT until Nov 1)
        except Exception: continue
        for _k in ("home_team", "away_team"): _KO[_TM.get(_g[_k], _g[_k])] = _t
    _nowu = dt.datetime.now(dt.timezone.utc); _PT = __import__("zoneinfo").ZoneInfo("America/Los_Angeles")
    _pp_ = (lambda n: (lambda r: float(r["pts_ppr"]) if r and r.get("pts_ppr") not in ("", None) else None)(PROJ.get(_nm(n)))) if "PROJ" in globals() else (lambda n: None)
    _nr = 0
    for lg, RL in R.get("leagues", {}).items():
        L = M["leagues"].get(lg, {}); _shown = 0
        for it in RL.get("in", []) or []:
            name, pos, team = it.get("name"), it.get("pos"), _TM.get(it.get("team") or "", it.get("team") or "")
            if pos not in ("QB", "RB", "WR", "TE") or not name: continue
            own_st = ownership(lg, name)
            if not own_st or own_st[0] != "free": continue          # rostered or on waivers: no free window to catch
            ko = _KO.get(team)
            if not ko or ko <= _nowu: continue                       # bye, or his game has started (he is on waivers now)
            why = "; ".join(it.get("why") or [])
            m_ = re.search(r"Sleeper adds #(\d+)", why); rank = int(m_.group(1)) if m_ else 99
            # Oct 29 (Dom): Ratcliffe, Koerner, Yahoo and Gotham - never Sleeper - against the starter he'd replace
            # (the weakest starter who could hold his seat, flex included, whose game hasn't started)
            starters = [x for x in L.get("starters", {}).get("me", []) if ok(pos, x.get("slot")) and x.get("gs") in ("pre", None) and x.get("slot") not in ("Q/W/R/T",)]
            def _rk(x): v = nums(lg, x["player"], x); return next((v[s_] for s_ in NAMES if v.get(s_) is not None), 99)
            st_ = min(starters, key=_rk, default=None)
            if st_ is None: continue
            cn_, sn_ = nums(lg, name, it), nums(lg, st_["player"], st_)
            ok_ = bar(cn_, sn_)
            if not ok_:
                RISERS.append((lg, it, cn_, sn_, st_)); continue      # under the bar this week: the rising check decides
            ko_pt = ko.astimezone(dt.timezone(dt.timedelta(hours=-8 if dt.date(2026, 11, 1) <= ko.date() < dt.date(2027, 3, 14) else -7))); kot = f"{ko_pt:%a} {ko_pt.hour % 12 or 12}:{ko_pt:%M} {'AM' if ko_pt.hour < 12 else 'PM'} PT"   # Oct 29: Pacific for the GAME's date (clocks fall back Sun Nov 1)
            n0 = (it.get("news") or [{}])[0]
            add(id=slug("rk", W, lg, name), color="gold", lg=lg, who=name, kind="radar_prekick",
                title=f"Before lock ({kot}): {name} ({pos}, {team}) over your {st_['slot']} {st_['player']} this week - clears the bar on " + ", ".join(NAMES[s_] for s_ in ok_),
                what=(n0.get("title") or "") + (f" - {n0.get('text')}" if n0.get("text") else "") + (f" Radar: {why}." if why else ""),
                tie=f"Would start over your {st_['slot']} {st_['player']} in {lg} this week, and he's free to add with no bid until {kot}.",
                fix=f"Free to add (no bid) until kickoff {kot}; waivers after. Talk it through first.",
                ba=None, receipts=[numline(cn_, sn_, st_["player"]), barline(ok_), own_st[2], f"kickoff {kot} (nflverse schedule)", f"Radar flag: {why}"] + ([f"{srcname(n0.get('src'))}, {n0.get('t')}"] if n0.get("t") else []),
                by="before " + kot, deadline_utc=ko.isoformat(), feed=feedline(n0) if n0 else "", feed_title=n0.get("title"),
                src="the Radar, checked on Ratcliffe, Koerner, Yahoo and Gotham")
            _nr += 1; _shown += 1
            if _shown >= 4: break
    RADAR_NOTE = f"radar before-lock: {_nr} free agent(s)"
except Exception as e:
    RADAR_NOTE = f"radar before-lock check skipped: {type(e).__name__}: {e}"

# ---------- Oct 28 (Dom): THE RATCLIFFE ALERTS - "how else do we find out if we don't do that?" ----------
# 1. every Scout pickup that clears the 15% bar (or fills a hole) becomes an alert, so nobody has to go read the boards
# 2. your starters: FTN (Ratcliffe) well under Yahoo this week, or a sharp drop since the last FTN read
# 3. the FTN read itself: stale or missing numbers are an alert, never a silent fallback
FTN_NOTE = ""; FTN_SEEN = {}
try:
    import os, urllib.request, time
    _src = (M.get("sources") or {}).get("ratcliffe") or {}
    if _src.get("status") != "OK":
        add(id=slug("ftn", W, "stale", _src.get("pulled_pt") or "none"), color="red", lg="DK I", who="FTN read", kind="ftn_stale",
            title=f"Ratcliffe's numbers are {_src.get('status','MISSING').lower()}" + (f" - last FTN read {_src.get('pulled_pt')}" if _src.get("pulled_pt") else ""),
            what="The meters, the Scout and the lineup calls are running on old FTN numbers (or Yahoo in their place).",
            tie="Every league (shown under DK I).", fix="Check that your PC is on with Chrome signed in to FTN; the next scheduled read will refresh it.",
            ba=None, receipts=[f"FTN read age: {_src.get('age_h')} h (limit 36 h)"], by="now", src="the FTN read check")
    _dirs = [os.path.join(os.environ.get("DK_ROOT", "/home/claude"), "dksys", "scout"), os.path.join(os.path.dirname(os.path.abspath(act_f)), "scout_state")]
    _np = _ns = 0
    for _lk, _lab in (("DKI", "DK I"), ("DKII", "DK II"), ("DKIII", "DK III"), ("DKIV", "DK IV")):
        _b = None
        for _d in _dirs:
            _f = os.path.join(_d, f"scout_board_{_lk}.json")
            if os.path.exists(_f): _b = json.load(open(_f)); break
        if _b is None:
            _b = json.loads(urllib.request.urlopen(f"https://raw.githubusercontent.com/DomFantasy01/dk-feeds/main/dispatch_out/scout_state/scout_board_{_lk}.json?t={int(time.time())}", timeout=40).read())
        _wl = max(1, 17 - int(W) + 1)
        for _x in (_b.get("adds") or [])[:4]:
            _bp = _x.get("bar_pct")
            if (_x.get("gain") or 0) / _wl < BAR_PTS or (_bp is not None and _bp < 15): continue   # Oct 29 (Dom): Tampa's '2 points through Week 17' is 0.2 a week - noise
            add(id=slug("sc", W, _lab, _x["name"]), color="gold", lg=_lab, who=_x["name"], kind="scout_pickup",
                title=f"Scout pickup: {_x['name']} ({_x['pos']}, {_x['team']}) adds ~{_x['gain'] / _wl:.1f} pts a week (~{_x['gain']:.0f} through Week 17)" + (f", {_bp:.0f}% over the man he'd replace" if _bp is not None else ""),
                what=f"{_x['acq']}. " + (f"Drop to make room: {_x['drop']}. " if _x.get("drop") else "Open bench seat - no drop needed. ")
                     + f"Ratcliffe vs engine: {_x.get('rc','?')}" + (f" ({_x['rc_why']})" if _x.get("rc_why") else "") + ".",
                tie=f"{_lab} roster.", fix="Flag for the full workup and a live Yahoo check before any claim - nothing is a move until we've talked it through.",
                ba=None, receipts=[_x.get("now") or "", "rival check: " + str(_x.get("rivals") or "none")] + [f"check first: {g_}" for g_ in (_x.get("guard") or [])],
                by="before the claim deadline", src="the Scout (Ratcliffe-led, 15% bar)")
            _np += 1
    _prev_seen = PREV.get("ftn_seen") or {}
    for _lab, _L in (M.get("leagues") or {}).items():
        for _s in (_L.get("starters") or {}).get("me", []):
            if _s.get("ratcliffe_src") != "ftn" or _s.get("actual") is not None: continue
            _r, _y = _s.get("ratcliffe"), _s.get("yahoo"); _key = f"{_lab}|{_s['player']}"; FTN_SEEN[_key] = _r
            _old = _prev_seen.get(_key)
            if isinstance(_old, (int, float)) and _r is not None and _old - _r >= 3 and _r <= .75 * _old:
                add(id=slug("fd", W, _lab, _s["player"], round(_r)), color="red", lg=_lab, who=_s["player"], kind="ftn_drop",
                    title=f"Ratcliffe cut your {_s['slot']} {_s['player']} from {_old:.1f} to {_r:.1f}",
                    what="A sharp drop since the last FTN read usually means news - an injury, a role change or a benching.",
                    tie=f"Your {_s['slot']} starter in {_lab}.", fix="Check the news and your bench before his kickoff.",
                    ba={"label": "Ratcliffe this week", "before": _old, "after": _r}, receipts=[f"Yahoo has him at {f1(_y)}"],
                    by="before his kickoff", src="the FTN read")
                _ns += 1
            elif _r is not None and isinstance(_y, (int, float)) and _y >= 6 and _r <= .7 * _y:
                add(id=slug("fy", W, _lab, _s["player"]), color="gold", lg=_lab, who=_s["player"], kind="ftn_low",
                    title=f"Ratcliffe is well under Yahoo on your {_s['slot']} {_s['player']}: {_r:.1f} vs {_y:.1f}",
                    what="When the expert and Yahoo split this much on a starter, find out why before lock.",
                    tie=f"Your {_s['slot']} starter in {_lab}.", fix="Look at the news and your bench options; nothing to do if the reason doesn't hold up.",
                    ba=None, receipts=[f"Gotham has him at {f1(_s.get('gotham'))}"], by="before his kickoff", src="the FTN read vs Yahoo")
                _ns += 1
    FTN_NOTE = f"ratcliffe: {_np} scout pickup(s), {_ns} starter flag(s), read {_src.get('status','MISSING')}"
except Exception as e:
    FTN_NOTE = f"ratcliffe alerts skipped: {type(e).__name__}: {e}"

# ---------- Oct 29 (Dom): RISING PLAYERS - "I don't want to miss people that are up and coming" ----------
# Men under this week's bar still reach Dom when something real is pushing their work up: a starter ahead of him OUT
# (not merely questionable/limited), news of a bigger role, his snaps/targets climbing, Ratcliffe's rest-of-season number
# clearing the bar over the starter he'd replace, or he's just come back / changed teams and an expert already rates him.
# One card per man per league, at most 3 per league, free agents and waiver men only. It's a heads-up to talk through.
RISE_NOTE = ""
try:
    # a ROLE change, not a practice report ("full practice" / "returns to practice" are health news, not more work)
    ROLE = re.compile(r"\b((bigger|heavier|larger|expanded|increased|more|elevated) (workload|role|work|snaps?|snap count|touches|usage|playing time|opportunit\w*)|uptick|lead role|lead back|starting role|takes? over|step(s)? into|in line for|promoted|starting job|will start|set to start|draws start|workhorse|inherits)\b", re.I)
    _OUTRX = re.compile(r"opening: (.+?) — (out|doubtful|ir\b|injured reserve|placed on|traded|released|waived|suspended|season)", re.I)
    def _wlup(w):
        try: v = [float(x) for x in str(w or "").split("/") if x.strip() not in ("", "-")]
        except Exception: return None
        if len(v) < 4: return None
        a, b = sum(v[-2:]) / 2, sum(v[:-2]) / len(v[:-2])
        return (a, b) if a >= 6 and a >= 1.5 * max(b, 1) else None
    _rk2, _seen2 = {}, {(x["lg"], _nm(x["who"])) for x in ITEMS}
    for lg, it, cn_, sn_, st_ in RISERS:
        name = it.get("name"); k = (lg, _nm(name))
        if k in _seen2: continue
        o_ = ownership(lg, name)
        if o_ and o_[0] == "taken": continue
        why_ = "; ".join(it.get("why") or []); rs = []
        m_ = _OUTRX.search(why_)
        if m_: rs.append(f"{m_.group(1)} is {m_.group(2).lower()}, so his work goes up")
        if re.search(r"good news", why_) and ROLE.search((it.get("news") or [{}])[0].get("title") or ""):
            rs.append("news of a bigger role: " + it["news"][0]["title"])
        w_ = _wlup(it.get("workload"))
        if w_: rs.append(f"his work is climbing: {w_[0]:.0f} a game the last two vs {w_[1]:.0f} before (snaps/targets/touches, last games {it.get('workload')})")
        rp = (RAT.get((_LGN.get(lg), _nm(name))) or (None, None))[1]
        sp = (RAT.get((_LGN.get(lg), _nm(st_["player"]))) or (None, None))[1] if st_ else None
        if isinstance(rp, (int, float)) and isinstance(sp, (int, float)) and rp - sp >= BAR_PTS and rp >= sp * (1 + BAR_PCT):
            rs.append(f"Ratcliffe's rest of season has him at {rp:.1f} a game vs {sp:.1f} for {st_['player']}")
        if it.get("online") and any(isinstance(v, (int, float)) and v >= 6 for v in cn_.values()):
            rs.append(why_ + " - and an expert already projects him for real work")
        if not rs: continue
        # Oct 30 (Dom's alert review): a 'riser' projected at 1.9 against a 9.4 starter, or a man sent back to the practice
        # squad, is noise. He must be within reach: some source this week at 60%+ of the starter's number on that source,
        # or Ratcliffe's rest of season at 75%+ of the starter's - and never a practice-squad or released man.
        reach = any(isinstance(cn_.get(s_), (int, float)) and isinstance(sn_.get(s_), (int, float)) and sn_[s_] > 0 and cn_[s_] >= .6 * sn_[s_] for s_ in NAMES)
        if not reach and not (isinstance(rp, (int, float)) and isinstance(sp, (int, float)) and sp > 0 and rp >= .75 * sp): continue
        if re.search(r"practice squad|reverted|waived|released", " ".join((n_.get("title") or "") + " " + (n_.get("text") or "") for n_ in (it.get("news") or [])), re.I): continue
        if (RAT.get((_LGN.get(lg), _nm(name))) or (None, None))[1] is not None and (RAT.get((_LGN.get(lg), _nm(name))) or (None, None))[1] < 4: continue   # Ratcliffe under 4 a game rest of season: not a riser
        best = max([v for v in cn_.values() if isinstance(v, (int, float))] or [0])
        _rk2.setdefault(lg, []).append((len(rs), best, lg, it, cn_, sn_, st_, rs, o_))
    _nr2 = 0
    for lg, L_ in _rk2.items():
        for n_, best, lg, it, cn_, sn_, st_, rs, o_ in sorted(L_, key=lambda t: (-t[0], -t[1]))[:3]:
            name, pos, team = it.get("name"), it.get("pos"), it.get("team") or ""
            add(id=slug("rise", W, lg, name), color="gold", lg=lg, who=name, kind="rising",
                title=f"Rising: {name} ({pos}, {team}) - " + rs[0],
                what="; ".join(rs[1:]) or rs[0],
                tie=(f"Not ahead of your {st_['slot']} {st_['player']} this week, but if this holds he could be in a few weeks - and he's cheapest now." if st_
                     else "Not a starter for you this week; worth catching while he's cheap."),
                fix="Nothing to do yet: talk it through, and give him the full workup if the reason holds.",
                ba=None, receipts=[numline(cn_, sn_, st_["player"]) if st_ else "", "Why he's flagged: " + "; ".join(rs),
                                   ("Yahoo: " + o_[2]) if o_ else ""],
                by=None, src="the rising-player check (Radar, workload, Ratcliffe rest of season)")
            _nr2 += 1
    RISE_NOTE = f"rising: {_nr2} of {len(RISERS)} under-the-bar men"
except Exception as e:
    RISE_NOTE = f"rising check skipped: {type(e).__name__}: {e}"

# Nov 27 (Dom: "Points aren't everything ... I'm looking at growth. Players that are taking over for other players ... do it all"):
# SNAP WATCH cards. From dispatch_out/snap_watch.json (built each Dispatch from free nflverse snap counts + target share):
#  - RISER (free agent / waiver man): snap share or target share jumping, or an injury opening (70%+ of snaps the game the man
#    ahead of him went down). Gold when an expert has him at 8+ a game (Ratcliffe rest of season or Clay's Weeks 15-17), else grey.
#    At most 4 per league, the newest injury openings first.
#  - FALLER (one of Dom's men): his snap share dropping 15+ points while he still plays - the role shrinking before the points do.
# Each card says what moved, who he's taking work from, Ratcliffe's and Clay's numbers in that league's scoring, and Yahoo status.
SNAP_NOTE = ""
try:
    _sw = None
    for _d in (_o2.path.join(_HERE, "dispatch_out"), _ROOT + "/domfantasy01/dk-feeds/dispatch_out"):
        if _o2.path.exists(_o2.path.join(_d, "snap_watch.json")): _sw = json.load(open(_o2.path.join(_d, "snap_watch.json"))); break
    if _sw is None:
        _t = _rawtxt("dispatch_out/snap_watch.json"); _sw = json.loads(_t) if _t else {}
    _seen3 = {(x["lg"], _nm(x["who"]), x.get("kind")) for x in ITEMS}; _nsr = _nsf = 0
    for lg, fl in (_sw.get("flags") or {}).items():
        _nr = 0
        for f in fl:
            name = f["name"]
            if f["kind"] == "riser":
                if _nr >= 4 or (lg, _nm(name), "snaps") in _seen3: continue
                o_ = ownership(lg, name)
                if o_ and o_[0] == "taken": continue
                rr, cp = f.get("ratcliffe_ros"), [x for x in (f.get("clay_po") or []) if isinstance(x, (int, float))]
                cpa = sum(cp) / len(cp) if cp else None
                strong = (isinstance(rr, (int, float)) and rr >= 8) or (cpa is not None and cpa >= 8)
                why = f.get("why") or []
                add(id=slug("snap", W, lg, name), color="gold" if strong else "grey", lg=lg, who=name, kind="snaps",
                    title=f"Role growing: {name} ({f['pos']}, {f['tm']}) - " + (why[0] if why else "snaps up") + (f", taking work from {f['took'].split(' (')[0]}" if f.get("took") else ""),
                    what="; ".join(why[1:]) or (f"Taking work from {f['took']}" if f.get("took") else ""),
                    tie=("An injury opening - the role just changed hands; it lasts as long as the man ahead of him is out." if f.get("opening")
                         else "His role is growing before his points show it - the time to look is now, while he's cheap."),
                    fix="Nothing to do yet: talk it through (role first, then the experts) - never a pickup on snaps alone.",
                    ba=None, receipts=[f"Snaps: {f.get('snaps')}", f"Target share: {f.get('tshare')}",
                                       f"Ratcliffe: this week {f1(f.get('ratcliffe_wk'))}, rest of season {f1(rr)} a game" + (f" · Clay Weeks 15-17: {', '.join(f'{x:.1f}' for x in cp)}" if cp else " · Clay: no numbers"),
                                       ("Yahoo: " + o_[2]) if o_ else f"Yahoo: {f.get('avail')}"],
                    by=None, src=f"the snap watch (nflverse snap counts + target share through Week {_sw.get('through_week')}, built {_sw.get('built')})")
                _nr += 1; _nsr += 1
            elif f["kind"] == "faller":
                add(id=slug("snapdn", W, lg, name), color="gold" if f.get("slot") not in ("BN", "IR") else "grey", lg=lg, who=name, kind="snaps",
                    title=f"Role shrinking: your {name} ({f['pos']}, {f['tm']}) - snap share down {abs(f.get('d_s') or 0)} points, {f.get('last')}% last game" + (f" - {f['took'].split(' (')[0]} taking the work" if f.get("took") else " - nobody on his team picked it up (check injury/game script)"),
                    what=(f"Taking the work: {f['took']}. " if f.get("took") else "") + f"Snaps: {f.get('snaps')} · carries/targets: {f.get('touches')} · target share: {f.get('tshare')}",
                    tie=("He's in your lineup - a shrinking role shows up in the snaps before the points." if f.get("slot") not in ("BN", "IR") else "A bench man losing his role."),
                    fix="Nothing to do yet: watch next game's snaps; if it holds, line up his replacement.",
                    ba=None, receipts=[f"Snaps: {f.get('snaps')}", f"Carries/targets: {f.get('touches')}", f"Taking the work: {f.get('took') or 'nobody flagged'}", f"Target share: {f.get('tshare')}", f"Ratcliffe rest of season: {f1(f.get('ratcliffe_ros'))} a game"],
                    by=None, src=f"the snap watch (through Week {_sw.get('through_week')}, built {_sw.get('built')})")
                _nsf += 1
    SNAP_NOTE = f"snaps: {_nsr} risers, {_nsf} fallers (through Week {_sw.get('through_week')})" if _sw else "snaps: no snap watch file"
except Exception as e:
    SNAP_NOTE = f"snap check skipped: {type(e).__name__}: {e}"
# Nov 27 (Dom: track how the Vegas numbers move during the week): LINE MOVE cards - one of Dom's starters (or this week's
# opponent's) plays for a team whose implied points moved 2+ since the line was first seen this week (line_moves.py).
LINE_NOTE = ""
try:
    _lmv = None
    for _d in (_o2.path.join(_HERE, "dispatch_out"), _ROOT + "/domfantasy01/dk-feeds/dispatch_out"):
        if _o2.path.exists(_o2.path.join(_d, "line_moves.json")): _lmv = json.load(open(_o2.path.join(_d, "line_moves.json"))); break
    if _lmv is None:
        _t = _rawtxt("dispatch_out/line_moves.json"); _lmv = json.loads(_t) if _t else {}
    _TFIX = {"LA": "LAR", "WSH": "WAS", "JAC": "JAX"}
    _mv = {(m["team"], m["wk"]): m for m in (_lmv.get("moves") or []) if m["wk"] == W}
    _nl = 0
    for lg, L in (M.get("leagues") or {}).items():
        for side, who_ in (("me", "your"), ("op", "his")):
            for st in L["starters"].get(side, []):
                if st.get("pos") in ("DEF", "K"): continue
                tm = _TFIX.get(str(st.get("team") or st.get("tm") or "").upper(), str(st.get("team") or st.get("tm") or "").upper())
                m = _mv.get((tm, W))
                if not m: continue
                up = m["move"] > 0; good = up == (side == "me")
                add(id=slug("line", W, lg, st["player"], m["now"]), color="grey", lg=lg, who=st["player"], kind="lines",
                    title=f"Vegas: {who_} {st['player']} - {tm}'s implied points {'up' if up else 'down'} {abs(m['move']):.1f} ({m['first']} -> {m['now']}, {m['opp']})",
                    what=("Good for you" if good else "Bad for you") + f": the betting market {'likes' if up else 'has cooled on'} {tm}'s offense since {m['first_at']}.",
                    tie="A tag beside the experts - never a decider.", fix="Nothing to do - note it for start/sit.", ba=None,
                    receipts=[f"Implied team points: {m['first']} (first seen {m['first_at']}) -> {m['now']}", "Source: " + str(_lmv.get("source"))],
                    by=None, src=f"line moves (built {_lmv.get('built')})")
                _nl += 1
    LINE_NOTE = f"line moves: {len(_mv)} teams moved 2+, {_nl} cards"
except Exception as e:
    LINE_NOTE = f"line moves skipped: {type(e).__name__}: {e}"

# Oct 31 (Dom: "send an alert the minute a questionable starter shows up as inactive, so you'd still have time to swap") -
# THE INACTIVE ALERT. One of Dom's starters on the official inactives list (ESPN's feed, saved every 5 minutes by the
# inactives watch) or tagged Out, while his game hasn't started: red, with the backups from the Pickups panel - his own
# bench first, then the best free agents this week, each with the time he locks. No drop is named; Dom picks it.
INACT_NOTE = ""
try:
    def _nn(x): return re.sub(r"[^a-z0-9]", "", re.sub(r"\b(jr|sr|ii|iii|iv|v)\b\.?", "", str(x).lower()))
    _it = None
    for _p in (_o2.path.join(_HERE, "feeds", "inactives", f"wk{W}.json"), _o2.path.join(_HERE, "..", "feeds", "inactives", f"wk{W}.json")):
        if _o2.path.exists(_p): _it = json.load(open(_p)); break
    if _it is None:
        _t = _rawtxt(f"feeds/inactives/wk{W}.json"); _it = json.loads(_t) if _t else {}
    _inact = {_nn(x.get("name")): x for x in (_it.get("players") or [])}
    _tl = None
    for _p in (_o2.path.join(_HERE, "dispatch_out", "talk_list.json"),):
        if _o2.path.exists(_p): _tl = json.load(open(_p))
    if _tl is None:
        _t = _rawtxt("dispatch_out/talk_list.json"); _tl = json.loads(_t) if _t else {}
    _now = dt.datetime.now(dt.timezone.utc); _ni = 0
    for lg, L in (M.get("leagues") or {}).items():
        _bk = {_nn(b.get("starter")): b for b in ((_tl.get("leagues") or {}).get(lg) or {}).get("backup") or []}
        for st in (L.get("starters") or {}).get("me") or []:
            k = _nn(st.get("player")); hit = _inact.get(k); out_tag = (st.get("status") or "").upper() == "O"
            if hit:   # Nov 1: name AND team, fantasy positions only (Browns LB Justin Jefferson flagged the Vikings WR)
                try:
                    from outlist import inactive_counts as _ic
                    if not _ic(hit, st.get("team")): hit = None
                except Exception:
                    if str(hit.get("pos") or "").upper() not in ("QB", "RB", "WR", "TE", "K", "FB", "PK"): hit = None
            if not hit and not out_tag: continue
            if st.get("actual") is not None: continue                       # his game is on or over
            b = _bk.get(k) or {}
            if b.get("lock_utc"):
                try:
                    if dt.datetime.fromisoformat(b["lock_utc"]) <= _now: continue
                except Exception: pass
            opts = [f"{x['name']} (your bench, Ratcliffe {x.get('wk')})" for x in b.get("bench") or []] + \
                   [f"{x['name']} ({x['pos']}, {x['team']}, free agent, Ratcliffe {x.get('wk')}, locks {x.get('locks')})" for x in (b.get("fa") or [])[:3]]
            why = (f"on the official inactives list ({hit.get('detail') or 'inactive'}, first seen {hit.get('first_seen_utc') or hit.get('tagged_utc')})" if hit
                   else "tagged Out")
            add(id=slug("inact", W, lg, st.get("player")), color="red", lg=lg, who=st.get("player"), kind="inactive",
                title=f"{st.get('player')} is OUT - your {st.get('slot')} in {lg} would score zero",
                what=f"{st.get('player')} ({st.get('pos')}, {st.get('team')}) is {why}. His game: {b.get('locks') or st.get('kickoff') or 'not started'}.",
                tie=f"He is in your {lg} starting lineup at {st.get('slot')}.",
                fix="Swap him out before kickoff. Options: " + ("; ".join(opts) if opts else "no healthy bench man or free agent found - check Yahoo") + ". Adding a free agent means a drop - your pick.",
                ba={"label": "that lineup spot this week, Ratcliffe points", "before": 0.0, "after": ((b.get("bench") or b.get("fa") or [{}])[0]).get("wk")},
                receipts=[f"Inactives: {_it.get('source', 'ESPN injuries feed')}", "Backups: the Pickups panel's BACKUP list (Ratcliffe this week, his league's scoring)"],
                by="before " + (b.get("locks") or "kickoff"), src="the inactives watch (official inactives, every 5 minutes before each window)")
            _ni += 1
    INACT_NOTE = f"inactive starters: {_ni}"
except Exception as e:
    INACT_NOTE = f"inactive check skipped: {type(e).__name__}: {e}"

# ---------- Nov 20 (Dom): experts split - one of our experts 2+ points (and 25%+) off the others on a player. A mark to talk about. ----------
SPLIT_NOTE = ""
try:
    _tl2 = None
    _p2 = _o2.path.join(_HERE, "dispatch_out", "talk_list.json")
    if _o2.path.exists(_p2): _tl2 = json.load(open(_p2))
    if _tl2 is None:
        _t = _rawtxt("dispatch_out/talk_list.json"); _tl2 = json.loads(_t) if _t else {}
    _ns = 0
    for lg, TL in (_tl2.get("leagues") or {}).items():
        for sp in TL.get("splits") or []:
            notes = [x["note"] for x in sp.get("splits") or []]
            if not notes: continue
            fa = sp.get("slot") == "free agent"
            add(id=slug("split", W, lg, sp["name"]), color="grey", lg=lg, who=sp["name"], kind="split",
                title=f"Experts split on {sp['name']}" + (" (free agent)" if fa else ""),
                what="; ".join(notes) + ". Converted to this league's scoring." + (f" FantasyPros rest-of-season rank: {sp.get('pos')}{sp['ros_rank']}." if sp.get("ros_rank") else ""),
                tie=("A free agent on your talk or watch list." if fa else f"On your {lg} roster ({sp.get('slot') or 'bench'})."),
                fix="Talk it through before any move with him - find out which expert is right and why (stale season line, new role, injury news). This mark changes no numbers.",
                receipts=[f"{x['expert']} {x['his']} vs {x['others']} ({x['span']})" for x in sp.get("splits") or []],
                by=None, src="expert split check (2+ points and 25%+)")
            _ns += 1
    SPLIT_NOTE = f"expert splits: {_ns}"
except Exception as e:
    SPLIT_NOTE = f"expert split check skipped: {type(e).__name__}: {e}"

_rpk = {(x["lg"], x["who"]) for x in ITEMS if x.get("kind") == "radar_prekick"}
ITEMS[:] = [x for x in ITEMS if not (x.get("kind") == "wire" and (x["lg"], x["who"]) in _rpk)]
# ---------- Oct 29 (Dom): every card says whose man he is, what it means for him, and where the numbers came from ----------
for x in ITEMS:
    hint = None
    if x.get("kind") == "online":
        t_ = (x.get("title") or "").lower()
        hint = "new team" if "new team" in t_ else "back from injury" if ("no game since" in t_ or "just back" in t_ or "coming back" in t_) else "hasn't played yet" if "hasn't played" in t_ else None
    if x.get("kind") in ("ftn_stale",): x["own"] = "System"; continue
    x["own"] = own_tag(x["lg"], x["who"].replace(" defense", ""), hint)
    if x.get("kind") == "feed":
        role = "starter" if (x.get("tie") or "").startswith("Your ") else "opp" if "opponent" in (x.get("tie") or "") else "bench"
        good = (x.get("fix") or "").startswith("Good news")
        bad = x.get("color") == "red"
        opp = (M.get("leagues", {}).get(x["lg"]) or {}).get("opp") or "your opponent"
        x["tie"] = {("starter", True): x.get("tie", "") + " Good sign: he looks set to play, so no fill needed.",
                    ("starter", False): x.get("tie", "") + (" If he sits, you need a fill in that seat before his kickoff." if not bad else " He likely scores little or nothing: line up a fill now."),
                    ("bench", True): x.get("tie", "") + " Good for him; it changes nothing this week unless you start him.",
                    ("bench", False): x.get("tie", "") + " He isn't in your lineup, so this week's score doesn't change.",
                    ("opp", True): f"Starts for {opp}, your {x['lg']} opponent this week: he looks set to play.",
                    ("opp", False): f"Starts for {opp}, your {x['lg']} opponent this week: if he sits, their score drops."}[(role, good)]
    if x.get("kind") in ("wire", "bench", "radar_prekick", "prekick", "online", "rising") and srcages() not in (x.get("receipts") or []):
        x["receipts"] = [r for r in (x.get("receipts") or []) if r] + [srcages()]

# ---------- merge with what Live already holds ----------
old = {x["id"]: x for x in PREV.get("items", [])}
seen, out = set(), []
for x in ITEMS:
    if x["id"] in seen: continue
    seen.add(x["id"])
    o = old.get(x["id"], {})
    x["first_seen"] = o.get("first_seen") or NOW
    x["last_seen"] = NOW
    x["active"] = True
    out.append(x)
cut = (dt.datetime.now(dt.timezone.utc) - dt.timedelta(days=30)).isoformat()
cut7 = (dt.datetime.now(dt.timezone.utc) - dt.timedelta(days=7)).isoformat()   # Oct 20 (Dom): archived cards clear 7 days after archiving, as the page says
cut7 = (dt.datetime.now(dt.timezone.utc) - dt.timedelta(days=1)).isoformat()   # Oct 29 (Dom): resolved cards are kept one day, then dropped
for i, o in old.items():
    if i in seen: continue
    if o.get("kind") == "sweep":   # Nov 16 (Dom): news-sweep cards stay until he deletes or separates them - the build never resolves them
        _ln = re.escape(((o.get("who") or "").replace(" Jr.", "").replace(" Sr.", "").split() or ["~"])[-1])
        _yours = re.search(_ln + r"\s*\(your (?!week\b|opponent)", o.get("title") or "", re.I)   # "(your ...)" right after HIS name
        if o.get("active") and _yours and o.get("lg") in MINE and MINE[o["lg"]] and _nm(o.get("who")) not in MINE[o["lg"]]:
            o = dict(o, active=False, resolved_at=NOW, resolved_why="he's no longer on your roster")   # the one exception: Dom dropped him
        elif o.get("active") and o.get("lg") in MINE and _nm(o.get("who")) in MINE[o["lg"]] and re.search(r"free agent|on waivers|waivers until", (o.get("title") or "") + " " + (o.get("own") or ""), re.I):
            o = dict(o, active=False, resolved_at=NOW, resolved_why="you picked him up")   # Nov 20: a pickup card goes once he's on Dom's roster (Croskey-Merritt)
        out.append(o); continue
    if o.get("kind") == "feed" and (o.get("fix") or "").startswith("Worth knowing"): continue   # Oct 14 (Dom): retired card type
    if o.get("kind") == "feed" and not FEEDS and o.get("active"):
        pass                                          # a run without the feeds can't judge feed alerts; leave them as they are
    elif o.get("active"):
        o = dict(o, active=False, resolved_at=NOW,   # the latest build no longer raises it - say why (Oct 29, Dom)
                 resolved_why={"feed": "the news is over 48 hours old, or newer news on him replaced it",
                               "radar_prekick": "his game kicked off, someone added him, or he fell under the bar",
                               "prekick": "the kickoff passed or he fell under the bar",
                               "wire": "he fell under the bar or someone added him", "rising": "the reason went away or he was added",
                               "scout_pickup": "the Scout no longer ranks him", "inactive": "his game started or he came off the inactives list", "out": "the lineup hole is filled", "bye": "the lineup hole is filled"
                               }.get(o.get("kind"), "the latest build no longer raises it"))
    if o.get("active") or not o.get("resolved_at") or o["resolved_at"] >= cut7:
        if (o.get("last_seen") or "") >= cut: out.append(o)
# Nov 25 7:32 AM (Dom: "set those alert cards to zero every morning unless there's important items ... only the important items,
# recycle it every morning"; "cards that pass a deadline or ... are not that important shouldn't be in there for more than a day").
# THE MORNING RESET: every card first seen before today's 3 AM PT reset is archived (off the list, out of the counts) unless it is
# still IMPORTANT = red with a deadline still ahead. A card past its deadline is archived right away. reset_at (set once by hand to
# start fresh) moves the line later for that day. Cards first seen after the line stay - those are today's news.
try:
    from zoneinfo import ZoneInfo as _ZI
    _P = _ZI("America/Los_Angeles"); _now = dt.datetime.now(dt.timezone.utc); _lp = _now.astimezone(_P)
    _line = _lp.replace(hour=3, minute=0, second=0, microsecond=0)
    if _lp < _line: _line -= dt.timedelta(days=1)
    _line = _line.astimezone(dt.timezone.utc)
    RESET_AT = PREV.get("reset_at")
    if RESET_AT:
        _ra = dt.datetime.fromisoformat(str(RESET_AT).replace("Z", "+00:00"))
        if _ra > _line and _ra <= _now: _line = _ra
    def _dl(x):
        v = x.get("deadline_utc")
        try: return dt.datetime.fromisoformat(str(v).replace("Z", "+00:00")) if v else None
        except Exception: return None
    _reset = 0
    for _j, _x in enumerate(out):
        if not _x.get("active"): continue
        _d = _dl(_x)
        if _d is not None and _d <= _now:
            out[_j] = dict(_x, active=False, resolved_at=NOW, resolved_why="its deadline passed"); _reset += 1; continue
        _fs = max(str(_x.get("first_seen") or ""), str(_x.get("updated_at") or "")) or None
        try: _fsd = dt.datetime.fromisoformat(str(_fs).replace("Z", "+00:00")) if _fs else None
        except Exception: _fsd = None
        if _fsd is None or _fsd >= _line: continue
        if _x.get("color") == "red" and _d is not None and _d > _now: continue   # still important - stays
        out[_j] = dict(_x, active=False, resolved_at=NOW, resolved_why="morning reset - older than today's 3 AM list (Dom, Nov 25)"); _reset += 1
    RESET_NOTE = f"morning reset: {_reset} archived (line {_line.astimezone(_P).strftime('%a %-I:%M %p')} PT)"
except Exception as _e:
    RESET_NOTE = f"morning reset skipped: {_e}"
RANK = {"red": 0, "gold": 1, "grey": 2}
out.sort(key=lambda x: (not x.get("active"), RANK.get(x["color"], 3), x["lg"], x["who"]))
doc = {"week": W, "built": BUILT, "generated": NOW, "feeds_checked": NOW if FEEDS else PREV.get("feeds_checked"), "source": SRC, "items": out[:300], "online_check": ONLINE_NOTE, "ftn_seen": FTN_SEEN or PREV.get("ftn_seen") or {}, "news_checked": PREV.get("news_checked"), **({"reset_at": PREV["reset_at"]} if PREV.get("reset_at") else {}), **({"news_sources": PREV["news_sources"]} if PREV.get("news_sources") else {})}
# Oct 20 (Dom): SIZE GUARD - the Live database refuses a document over 262,144 bytes, and every hourly run with the
# news feeds came out ~274 KB, so its write was refused and the page sat on the 7:13 AM feeds. Drop the oldest archived
# cards (never an active one) until the document fits with room to spare, and write it compact.
LIMIT = 240000
def _sz(d): return len(json.dumps({"id": "alerts", "data": d}, separators=(",", ":")).encode())
_dropped = 0
while _sz(doc) > LIMIT:
    _old = [i for i, x in enumerate(doc["items"]) if not x.get("active")]
    if not _old: break
    _i = min(_old, key=lambda i: doc["items"][i].get("resolved_at") or doc["items"][i].get("last_seen") or "")
    doc["items"].pop(_i); _dropped += 1
# Nov 23 4:01 AM (Dom: "check DK Live for everything"): a red news-sweep card means "needs you before a deadline" - Sunday
# morning's McConkey card was still red Monday at 4 AM, long after the game. Red sweep cards older than 20 hours drop to gold
# (still on the list until Dom clears them), with a note why.
try:
    _nowr = dt.datetime.now(dt.timezone.utc)
    for _x in doc["items"]:
        if _x.get("kind") == "sweep" and _x.get("color") == "red" and _x.get("first_seen"):
            _fs = dt.datetime.fromisoformat(str(_x["first_seen"]).replace("Z", "+00:00"))
            if (_nowr - _fs).total_seconds() > 20 * 3600:
                _x["color"] = "gold"; _x["aged"] = "red until its game passed - now gold, still on your list"
except Exception as _e: print("red-age skipped:", _e)
# Nov 22 9:22 AM (Dom: the :05 sync's alerts write was refused at 266,637 bytes even after every archived card was dropped).
# The news-sweep cards (kept until Dom clears them) now fill ~210 KB. Second guard: shorten the long text on grey (FYI)
# cards, oldest first - receipts and the tie-in cut to 180 characters; the card, its title and what-to-do stay whole.
# Last guard: drop the oldest grey sweep cards (never red or gold) and say how many.
_trimmed = _gdrop = 0
def _cut(v, n=180): return v if not isinstance(v, str) or len(v) <= n else v[:n].rstrip() + "…"
if _sz(doc) > LIMIT:
    _gi = sorted([i for i, x in enumerate(doc["items"]) if x.get("color") == "grey"], key=lambda i: doc["items"][i].get("first_seen") or "")
    for _i in _gi:
        if _sz(doc) <= LIMIT: break
        x = doc["items"][_i]; _b = json.dumps(x)
        for _f in ("receipts", "tie", "what", "own"):
            if isinstance(x.get(_f), str): x[_f] = _cut(x[_f])
            elif isinstance(x.get(_f), list): x[_f] = [_cut(v) for v in x[_f][:3]]
        if json.dumps(x) != _b: _trimmed += 1
while _sz(doc) > LIMIT:
    _gs = [i for i, x in enumerate(doc["items"]) if x.get("color") == "grey" and x.get("kind") in ("sweep", "split", "news", "feed")]
    if not _gs: break
    doc["items"].pop(min(_gs, key=lambda i: doc["items"][i].get("first_seen") or "")); _gdrop += 1
# Dec 15 2026 (Dom): leagues out of the playoffs are no longer reported - only DK IV
_ACT = {"DK IV"}
try:
    import os as _os
    for _cp in (_os.path.join(_os.path.dirname(_os.path.abspath(__file__)), "..", "config", "active_leagues.json"), "config/active_leagues.json"):
        if _os.path.exists(_cp): _ACT = set(json.load(open(_cp))["active"]); break
except Exception: pass
doc["items"] = [x for x in doc["items"] if not x.get("lg") or x.get("lg") in _ACT or x.get("lg") not in ("DK I", "DK II", "DK III", "DK IV")]
json.dump(doc, open(out_f, "w"), separators=(",", ":"))
SIZE_NOTE = f"size {_sz(doc):,} bytes" + (f", {_dropped} oldest archived cards dropped to fit" if _dropped else "") + (f", {_trimmed} grey cards shortened" if _trimmed else "") + (f", {_gdrop} oldest grey cards dropped" if _gdrop else "") + (" - STILL OVER THE LIMIT" if _sz(doc) > 262144 else "")
act = [x for x in out if x.get("active")]
print("ALERTS", len(act), "active:", {c: sum(1 for x in act if x["color"] == c) for c in RANK},
      "| resolved now:", sum(1 for x in out if x.get("resolved_at") == NOW), "|", RESET_NOTE, "|", ONLINE_NOTE, "|", PREKICK_NOTE, "|", RADAR_NOTE, "|", FTN_NOTE, "|", RISE_NOTE, "|", SNAP_NOTE, "|", LINE_NOTE, "|", INACT_NOTE, "|", SPLIT_NOTE, "|", SIZE_NOTE)
