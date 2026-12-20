# usage: python3 sync_models.py models_current.json meter.json out.json [state_current.json live_state.json state_out.json]
# Oct 13 (Dom): ONE YAHOO READER. With the three extra file names it also turns the Dispatch's own Yahoo read
# (dispatch_out/live_state_latest.json, written by every build) into Live's live/state - but only when that read is newer
# than what Live already shows, so a game-night Live read is never replaced by an older one. It prints STATE WRITE or STATE SKIP.
# Every run also adds `health` to the models document: the Dispatch's last Yahoo read, its last build, and a failed build if
# one happened since - Live's status light reads it.
# Oct 13 (Dom): THE CHAIN CHECK. With --runlog <folder of the artifact's runlog documents> it also checks the chain by
# success, not by the clock: did the scheduled Yahoo read that should have landed by now actually finish (the read writes
# its runlog), and has a build used it? It prints one line: CHAIN OK / CHAIN WAIT (read done, build not caught up yet) /
# CHAIN REFIRE (the read failed or stalled - start it again, once per slot) / CHAIN BROKEN (it already got its second try).
import json, sys, re, unicodedata
cur = json.load(open(sys.argv[1])); cur = cur.get('data', cur)
M = json.load(open(sys.argv[2]))
KEY = {'DK I':'MOST','DK II':'WINNERS','DK III':'HERS&HIS','DK IV':'NEXTDOOR'}
def norm(n):
    n = unicodedata.normalize('NFKD', n or ''); n = ''.join(c for c in n if not unicodedata.combining(c))
    n = re.sub(r"[.']", '', n).replace('-', ' ').strip(); n = re.sub(r'\s+(jr|sr|ii|iii|iv|v)\.?$', '', n, flags=re.I)
    return ' '.join(n.lower().split())
o = lambda n: f"{n}{'th' if 10 <= n % 100 <= 20 else {1:'st',2:'nd',3:'rd'}.get(n % 10, 'th')}"
pm = {}; pmown = {}
for lab, k in KEY.items():
    L = M['leagues'].get(lab) or {}; d = {}; own = {}
    if not L.get('opp'): continue   # Dec 15: league out of the playoffs - no opponent, nothing to sync (Live keeps its last panel)
    for s in L['starters']['me'] + L['starters']['op']:
        # Oct 28 (Dom): Ratcliffe leads. pm = [RATCLIFFE, GOTHAM] - slot 0 drives the page's lead needle, slot 1 the second.
        # Sleeper is off the meters. K and DEF use Ratcliffe in both (Gotham has no kicker/defense model).
        rc = s.get('ratcliffe'); g = s['gotham'] if s['gotham'] is not None else rc
        if s['pos'] in ('K', 'DEF'): g = rc
        # Oct 31 (Dom): a third expert replaces the engine on the needles - Paul Brenton's ranks, on Ratcliffe's point scale
        # (brenton_points.py). Gotham keeps working behind the scenes (alerts, the Scout). Slot 1 falls back to Gotham only
        # when no Brenton list came through this build.
        # Oct 31 2:50 PM (Dom): Mike Clay (ESPN, clay_points.py) takes that slot - real stat lines scored in each league's rules.
        # Brenton is ranking-only now (brenton_flags), never a number.
        if s.get('clay') is not None: g = s['clay']
        if rc is None and g is None: continue
        ko = s.get('koerner') if s.get('koerner_src') == 'flabs' else None
        ds = None   # Nov 28 (Dom: "let's just get rid of it"): Draft Sharks dropped - slot 5 stays empty   # Nov 24 (Dom): Draft Sharks = lineup check 2 (slot 5)   # Oct 29 (Dom): Koerner (FantasyLabs) is slot 2
        # Nov 24 (Dom: "how do we know his numbers aren't being used?"): no FantasyLabs number = an empty slot, never Ratcliffe's
        # (or Yahoo's) number shown under Koerner's name - the page then marks Koerner NOT POSTED and leaves him out
        vg = s.get('vegas') if s.get('vegas_src') == 'props' else None   # Nov 7 (Dom): Vegas props are slot 3 (Ratcliffe where no prop)
        rb = s.get('rotoballer') if s.get('rotoballer_src') == 'rotoballer' else None   # Nov 8 (Dom): RotoBaller on trial - slot 4 (Ratcliffe where not listed)
        dr = s.get('drroto') if s.get('drroto_src') == 'drroto' else (rc if rc is not None else g)   # Nov 24 (Dom): Dr. Roto = pillar 2 beside Ratcliffe (slot 6)
        # Nov 28 (Dom: "as accurate as possible"): which slots are the expert's OWN number (bit i = slot i) - a stand-in is never shown as his
        own[norm(s['player'])] = sum(1 << i for i, x in enumerate((rc, s.get('clay'), ko, vg, rb, s.get('draftsharks') if s.get('draftsharks_src') == 'draftsharks' else None,
                                                                    s.get('drroto') if s.get('drroto_src') == 'drroto' else None)) if x is not None)
        d[norm(s['player'])] = [rc if rc is not None else g, g, ko, vg if vg is not None else (rc if rc is not None else g), rb if rb is not None else (rc if rc is not None else g), ds, dr]
    # Nov 24: same rule for Vegas and RotoBaller - they stand in Ratcliffe's number only for a man they don't list; when they list
    # NOBODY in this league this week (props not posted yet), the whole slot is empty and the page shows them NOT POSTED
    for _i, _col, _src in ((3, 'vegas', 'props'), (4, 'rotoballer', 'rotoballer'), (5, 'draftsharks', 'draftsharks'), (6, 'drroto', 'drroto')):
        _real = [s for s in L['starters']['me'] + L['starters']['op'] + L.get('bench', []) if s.get(_col + '_src') == _src and s.get(_col) is not None]
        if not _real:
            for _v in d.values(): _v[_i] = None
    pm[k] = d; pmown[k] = own
    lg = cur['leagues'].setdefault(k, {})
    lg['rec'] = L['record']; lg['oppRec'] = L['opp_record']; lg['opp'] = L['opp'].upper()
    lg['pieces'] = L.get('pieces') or []; lg['pieces_set'] = L.get('pieces_set')   # Oct 23 (Dom): Missing Pieces
    lg['experts'] = L.get('experts')
    lg['talk'] = L.get('talk')
    lg['brenton_flags'] = L.get('brenton_flags') or []
    lg['xp'] = L.get('xp')   # Oct 31: every expert on every player that matters (expert_card.py)   # Oct 31: Brenton's ranking check
    lg['plan'] = L.get('plan')
    lg['champ'] = L.get('champ')   # Oct 31 (Dom): Road to the Championship (championship.py)   # Oct 31 (Dom): Road to the Playoffs (playoff_plan.py)   # Oct 31 (Dom): players to talk about - pickups, the 10-15% watch list, holes, blocks (talk_list.py)
    lg['pieces_check'] = L.get('pieces_check')   # Oct 25 (Dom): each piece re-tested against the live roster every build   # Oct 25 (Dom): who the named experts moved up / down (expert_moves.py)
    lg['std'] = ([["DIVISION", o(L['div_rank'])], ["LEAGUE", o(L['rank'])]] if L.get('div_rank')
                 else [["POINTS FOR", o(L['pf_rank'])], ["LEAGUE", o(L['rank'])]])
cur['pm'] = pm; cur['pmown'] = pmown
# Oct 28 (Dom): THE SIMULATOR ON LIVE - playoff odds for the season, this week's chance, and the tested moves, per league card
try:
    import os as _os2
    _sf = _os2.path.join(_os2.path.dirname(_os2.path.abspath(sys.argv[2])), 'sim', 'sim_latest.json')
    SIM = json.load(open(_sf))
    _SK = {'DK I': 'DKI', 'DK II': 'DKII', 'DK III': 'DKIII', 'DK IV': 'DKIV'}
    for lab, k in KEY.items():
        sl = SIM['leagues'].get(_SK[lab])
        if not sl: cur['leagues'].setdefault(k, {})['sim'] = None; continue
        tests = [t for t in sl.get('tests', []) if t.get('d_playoff', 0) >= .005][:3]
        swaps = [w for w in (sl.get('swaps') or [])][:2]
        # Oct 29 (Dom): the playoff tube's tick - where the season's playoff odds stood about a week ago. Each sync keeps
        # one entry per new sim run (when it was first seen, the odds); the tick uses the entry closest to 7 days back,
        # and only once an entry is at least 20 hours old - until that history exists the tube shows no tick.
        import datetime as _dt
        _now = _dt.datetime.now(_dt.timezone.utc); _lg = cur['leagues'].setdefault(k, {})
        _h = [x for x in (_lg.get('sim_hist') or []) if isinstance(x, list) and len(x) == 3]
        if not _h or _h[-1][1] != SIM.get('run'): _h.append([_now.strftime('%Y-%m-%dT%H:%M:%SZ'), SIM.get('run'), sl.get('playoff')])
        _h = [x for x in _h if (_now - _dt.datetime.strptime(x[0], '%Y-%m-%dT%H:%M:%SZ').replace(tzinfo=_dt.timezone.utc)).days <= 21][-400:]
        _lg['sim_hist'] = _h
        # Nov 7 (Dom): playoff-odds badge on the meters - one entry per new Road to the Championship run (the number the meter shows)
        _c = M['leagues'][lab].get('champ') or {}; _cp = (_c.get('base') or {}).get('playoff')
        _ph = [x for x in (_lg.get('po_hist') or []) if isinstance(x, list) and len(x) == 3]
        if _cp is not None and (not _ph or _ph[-1][1] != _c.get('built')): _ph.append([_now.strftime('%Y-%m-%dT%H:%M:%SZ'), _c.get('built'), _cp])
        _lg['po_hist'] = _ph[-200:]
        _old = [x for x in _h if (_now - _dt.datetime.strptime(x[0], '%Y-%m-%dT%H:%M:%SZ').replace(tzinfo=_dt.timezone.utc)).total_seconds() >= 20 * 3600]
        _prev = min(_old, key=lambda x: abs((_now - _dt.datetime.strptime(x[0], '%Y-%m-%dT%H:%M:%SZ').replace(tzinfo=_dt.timezone.utc)).total_seconds() - 7 * 86400)) if _old else None
        cur['leagues'].setdefault(k, {})['sim'] = dict(run=SIM.get('run'), sims=SIM.get('sims'), read=sl.get('standings_read'),
            playoff=sl.get('playoff'), prev=_prev[2] if _prev else None, prev_at=_prev[0] if _prev else None, week=sl.get('week_win'), wins=sl.get('wins'), first=sl.get('first'), opp=sl.get('opp'),
            tests=[dict(add=t['add'], drop=t['drop'], acq=t.get('acq', ''), base=sl.get('playoff'), playoff=t['playoff'], d=t['d_playoff'], dw=t.get('d_week', 0)) for t in tests],
            swaps=swaps)
    print('sim on Live:', {k: round((cur['leagues'][k].get('sim') or {}).get('playoff') or 0, 3) for k in KEY.values()}, 'run', SIM.get('run'))
except Exception as _e: print('sim on Live skipped:', _e)
# Nov 30 2026 (Dom: "go" - switch the Live dial to Best Experts): the PLAYOFFS number on each league tile comes from the expert
# simulator's Best Experts run (top two graded experts by position averaged this week; Ratcliffe + Clay for later weeks), with
# Ratcliffe's run kept beside it for comparison. Read next to the meter when the build has it, else from the repo.
try:
    import os as _os3
    _bf = _os3.path.join(_os3.path.dirname(_os3.path.abspath(sys.argv[2])), 'sim', 'sim_experts_latest.json')
    if _os3.path.exists(_bf): _BE = json.load(open(_bf)); _bwhen = _os3.path.getmtime(_bf)
    else:
        import urllib.request, time as _tm3
        _BE = json.loads(urllib.request.urlopen(f"https://raw.githubusercontent.com/DomFantasy01/dk-feeds/main/dispatch_out/sim/sim_experts_latest.json?t={int(_tm3.time())}", timeout=30).read())
    _SK3 = {'DK I': 'DKI', 'DK II': 'DKII', 'DK III': 'DKIII', 'DK IV': 'DKIV'}
    _SEEDS, _ME = {}, {'DKI': 2, 'DKII': 7, 'DKIII': 2, 'DKIV': 6}
    try:
        _ps = json.load(open(_os3.path.join(_os3.path.dirname(_os3.path.abspath(__file__)), '..', 'config', 'playoff_seeds.json')))
        _SEEDS = {k: {str(t): i + 1 for i, t in enumerate(v['seeds'])} for k, v in _ps.items() if isinstance(v, dict) and 'seeds' in v}
    except Exception as _e4: print('seeds not read:', _e4)
    for lab, k in KEY.items():
        ex = ((_BE.get(_SK3[lab]) or {}).get('experts') or {})
        be, ra = ex.get('Best Experts'), ex.get('Ratcliffe')
        cur['leagues'].setdefault(k, {})['best_sim'] = None if not be else dict(
            playoff=be.get('playoffs'), final=be.get('final'), title=be.get('title'),
            ratcliffe=(ra or {}).get('playoffs'), rule=(_BE.get(_SK3[lab]) or {}).get('best_rule'),
            # Dec 4 (Dom: "it should be exactly with what we discussed ... fix it right now"): ONE Best Experts number everywhere -
            # the dial's chance to win this week now comes from this same simulator run (injury risk on Q/D tags, rivals filling
            # empty seats from the wire, real points already scored), not the page's own quicker calculation.
            week=(lambda ww: ww[min(ww, key=lambda x: int(x))] if ww else None)(be.get('week_win') or {}),
            week_ratcliffe=(lambda ww: ww[min(ww, key=lambda x: int(x))] if ww else None)((ra or {}).get('week_win') or {}),
            # Dec 19 (Dom): every contender's title odds, best first, for the Title Chance race on Live
            field=sorted([dict(id=t, name=(be.get('names') or {}).get(t, t), title=v, final=(be.get('final_all') or {}).get(t), semi=(be.get('semi_all') or {}).get(t),
                               seed=_SEEDS.get(_SK3[lab], {}).get(t), me=(t == str(_ME.get(_SK3[lab], ''))))
                          for t, v in (be.get('title_all') or {}).items()], key=lambda r: -r['title']) or None)
    print('best experts sim on Live:', {k: round(((cur['leagues'][k].get('best_sim') or {}).get('playoff') or 0), 3) for k in KEY.values()})
except Exception as _e: print('best experts sim skipped:', _e)
# Oct 13 5 PM (Dom): BEST LINEUP, BOTH SIDES - the meter now sets each team's best legal lineup from its whole roster.
# Live gets the swaps (out man -> in man, per model) so its Gotham and Sleeper needles count the same best lineups.
# Nov 11 3 PM (Dom): FAAB left (DK I-III) and waiver order (DK IV) on each Scoreboard tile - wire_budget.py, read every build
try:
    import os as _os
    _wbp = _os.path.join(_os.path.dirname(_os.path.abspath(sys.argv[2])), 'wire_budget.json')
    if _os.path.exists(_wbp): _wb = json.load(open(_wbp))
    else:  # Nov 17 (Dom: "Fix"): the game-window task prompts never download it - fetch it from the repo ourselves
        import urllib.request, time as _tm
        _wb = json.loads(urllib.request.urlopen(f"https://raw.githubusercontent.com/DomFantasy01/dk-feeds/main/dispatch_out/wire_budget.json?t={int(_tm.time())}", timeout=30).read())
    for lab, k in KEY.items():
        if _wb.get(lab): cur['leagues'].setdefault(k, {})['wire'] = _wb[lab]
    print('wire budget on Live:', {KEY[l]: (v.get('faab'), v.get('wp')) for l, v in _wb.items() if l in KEY})
except Exception as _e: print('wire budget on Live skipped:', _e)
# every expert's this-week number, in each league's scoring, for a bench man the best lineup brings in (dispatch_out/*_scored.csv:
# next to the meter in the Dispatch build, else the repo's copy on GitHub - the game-window syncs run from a bare folder)
_XC = {}; _TEAM_OF = {}; _POS_OF = {}
def _XS(e):
    if e in _XC: return _XC[e]
    import csv as _csv, io as _io, os as _osx
    d = {}; f = _osx.path.join(_osx.path.dirname(_osx.path.abspath(sys.argv[2])), f'{e}_scored.csv')
    try:
        txt = open(f).read() if _osx.path.exists(f) else (__import__('subprocess').run(['curl', '-sfL', f'https://raw.githubusercontent.com/DomFantasy01/dk-feeds/main/dispatch_out/{e}_scored.csv'], capture_output=True, timeout=25).stdout.decode())
        for r in _csv.DictReader(_io.StringIO(txt)):
            try: d[(r['lg'], norm(r['name']))] = round(float(r['wk']), 2)
            except Exception: continue
            if r.get('team'): _TEAM_OF.setdefault(norm(r['name']), r['team'])
            if r.get('pos'): _POS_OF.setdefault(norm(r['name']), r['pos'].upper().replace('DST', 'DEF'))
    except Exception as _e: print(f'{e} numbers for best-lineup swaps not read:', str(_e)[:80])
    _XC[e] = d; return d
best = {}
for lab, k in KEY.items():
    L = M['leagues'][lab]; bm = L.get('best_moves') or {}
    if not bm: continue
    ent = {}
    for col, tag in (('ratcliffe' if bm.get('ratcliffe') else 'gotham', 'g'), ('gotham', 's')) + ((('koerner', 'k'),) if bm.get('koerner') else ()):   # Oct 28: g = Ratcliffe, s = Gotham; Oct 29: k = Koerner
        ent[tag] = {side: {norm(mv['out']): mv['in_v'] for mv in (bm.get(col) or {}).get(side, []) if mv.get('out')}
                    for side in ('me', 'op')}
    def _lines(side):
        mv = (bm.get('ratcliffe') or bm.get('gotham') or {}).get(side, [])
        ins = [f"{m['into']} ({m['in_v']:.1f})" for m in mv if m.get('into') and m['into'] != '(nobody eligible)']
        outs = [f"{m['out']} ({(m['out_v'] or 0):.1f})" for m in mv if m.get('out') and not m['out'].startswith('(Empty')]
        holes = sum(1 for m in mv if m.get('into') == '(nobody eligible)')
        t = []
        if ins: t.append("start " + ", ".join(ins))
        if outs: t.append("sit " + ", ".join(outs))
        if holes: t.append(f"{holes} seat{'s' if holes > 1 else ''} nobody on the roster can fill")
        return t
    ent['lines'] = {'me': _lines('me'), 'op': _lines('op')}
    # 'set' (the as-set needles) dropped Nov 10: the live/models document sits right at the 256 KB cap, and the page reads 'bestn' now
    # Nov 10 8:41 AM (Dom): "everything ... based on our opponent's best players - and the same with me, not the players I have in":
    # the page's pre-kickoff needles read 'bestn' = each source's chance with BOTH teams' best legal lineups (L['needles']);
    ent['bestn'] = {s_: (L.get('needles') or {}).get(s_) for s_ in ('ratcliffe', 'gotham', 'koerner', 'clay', 'vegas', 'rotoballer', 'draftsharks', 'drroto')}
    # Dec 6 (Dom: "make sure all the other numbers on my dial are correct"): every expert needle that the simulator also runs now
    # shows the SIMULATOR's chance for that expert (same weather, injury risk, rivals' best lineups and real points as the
    # Best Experts number) instead of the Dispatch's quicker spread model - one method for every needle on the dial.
    # Gotham (engine only) keeps the Dispatch's number.
    try:
        _sx = (((globals().get('_BE') or {}).get({'DK I': 'DKI', 'DK II': 'DKII', 'DK III': 'DKIII', 'DK IV': 'DKIV'}[lab]) or {}).get('experts') or {})
        for s_, nm_ in (('ratcliffe', 'Ratcliffe'), ('clay', 'Clay'), ('koerner', 'Koerner'), ('vegas', 'Vegas'), ('rotoballer', 'RotoBaller'), ('drroto', 'DrRoto')):
            ww = (_sx.get(nm_) or {}).get('week_win') or {}
            if ww: ent['bestn'][s_] = round(100 * ww[min(ww, key=lambda x: int(x))], 1)
    except Exception as _e: print('sim needles skipped:', str(_e)[:80])
    # Nov 29 8 AM (Dom: "I thought we were already doing that ... those corrections need to be made today"): rule 19 - every number
    # assumes BOTH teams play their best legal lineup ALL WEEK, not only before the first kickoff. The build's best-lineup step
    # (system/cand/_best.py) already finds the swaps with locking (a man whose game started stays put; a bench man whose game started
    # can't come in). Here each swap goes to the page with EVERY expert's number for the man coming in, so the live dials play it.
    try:
        _sw = {'me': [], 'op': []}
        for _side in ('me', 'op'):
            for mv in (bm.get('ratcliffe') or bm.get('gotham') or {}).get(_side, []):
                _in = mv.get('into')
                if not _in or _in == '(nobody eligible)': continue
                _n = norm(_in); _lg = {'DK I': '1', 'DK II': '2', 'DK III': '3', 'DK IV': '4'}[lab]
                v = {e: _XS(e).get((_lg, _n)) for e in ('ftn', 'clay', 'koerner', 'vegas', 'rotoballer', 'drroto')}
                rc = v['ftn'] if v['ftn'] is not None else mv.get('in_v')
                pm[k][_n] = [rc, v['clay'] if v['clay'] is not None else rc, v['koerner'], v['vegas'] if v['vegas'] is not None else rc,
                             v['rotoballer'] if v['rotoballer'] is not None else rc, None, v['drroto'] if v['drroto'] is not None else rc]
                pmown[k][_n] = sum(1 << i for i, x in enumerate((v['ftn'], v['clay'], v['koerner'], v['vegas'], v['rotoballer'], None, v['drroto'])) if x is not None)
                _sw[_side].append([mv.get('out') or '', _in, round(float(rc or mv.get('in_v') or 0), 2), _TEAM_OF.get(_n, ''), _POS_OF.get(_n, '')])
        ent['swap'] = _sw
    except Exception as _e: print('best-lineup swaps not passed to Live:', str(_e)[:120])
    # Dec 17 (Dom: "make sure DK4 in DK Live is all posted correctly"): the page now picks each side's best lineup itself from the
    # Best Experts number, so it needs every expert's number for EVERY rostered man, bench included - not only the starters and the
    # Ratcliffe-lineup swaps. Swift was benched in Yahoo (Dom's decoy) and had no row, so the page fell back to Yahoo for him.
    try:
        _lsx = json.load(open(sys.argv[5])) if len(sys.argv) > 5 else {}
        _Lx = next((x for x in (_lsx.get('leagues') or []) if x.get('key') == k), None)
        _lg = {'DK I': '1', 'DK II': '2', 'DK III': '3', 'DK IV': '4'}[lab]; _added = 0
        for _side in ('me', 'op'):
            for _q in ((_Lx or {}).get('box') or {}).get(_side, []):
                _n = norm(_q.get('name') or '')
                if not _n or _n.startswith('(empty') or _n in pm[k]: continue
                v = {e: _XS(e).get((_lg, _n)) for e in ('ftn', 'clay', 'koerner', 'vegas', 'rotoballer', 'drroto')}
                if all(x is None for x in v.values()): continue
                rc = v['ftn'] if v['ftn'] is not None else next(x for x in (v['clay'], v['vegas'], v['koerner'], v['rotoballer'], v['drroto']) if x is not None)
                pm[k][_n] = [rc, v['clay'] if v['clay'] is not None else rc, v['koerner'], v['vegas'] if v['vegas'] is not None else rc,
                             v['rotoballer'] if v['rotoballer'] is not None else rc, None, v['drroto'] if v['drroto'] is not None else rc]
                pmown[k][_n] = sum(1 << i for i, x in enumerate((v['ftn'], v['clay'], v['koerner'], v['vegas'], v['rotoballer'], None, v['drroto'])) if x is not None)
                _added += 1
        if _added: print(f'{lab}: bench rows added for the page best lineup: {_added}')
    except Exception as _e: print('bench rows not added:', str(_e)[:120])
    best[k] = ent
cur['best'] = best
# stamp = when the Dispatch built these numbers (Pacific text in meter -> UTC ISO)
from datetime import datetime, timedelta, timezone
t = datetime.strptime(M['built_pt'].replace(' PT', ''), '%a %b %d %Y %I:%M %p')
cur['stamp'] = t.replace(tzinfo=__import__("zoneinfo").ZoneInfo("America/Los_Angeles")).astimezone(timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ')
cur['source'] = f"Week {M['week']}: RATCLIFFE, GOTHAM and KOERNER per player from the Dispatch build of {M['built_pt']} (dispatch_out/meter_wk{M['week']}.json)"
cur['pm_note'] = "Per-player numbers: [RATCLIFFE (FTN, scored in this league's rules), CLAY (Gotham where Clay has none), KOERNER (FantasyLabs, same scoring; Ratcliffe where he has no line), VEGAS (prop stat lines, same scoring; Ratcliffe where no prop)], keyed by norm(name). K and DEF use Ratcliffe in both; a man FTN does not list carries Yahoo in the Ratcliffe slot."
# game weather (Oct 11): the Dispatch build's kickoff forecast, passed through for the Live page's sky pictures.
# A failed fetch or another week's file leaves the last good weather in place.
try:
    import subprocess
    r = subprocess.run(['curl', '-sfL', f"https://raw.githubusercontent.com/DomFantasy01/dk-feeds/main/dispatch_out/weather_wk{M['week']}.json"],
                       capture_output=True, timeout=25)
    Wx = json.loads(r.stdout) if r.returncode == 0 else None
    if Wx and int(Wx.get('week', -1)) == int(M['week']): cur['wx'] = Wx
    else: print('weather not synced (no file for week', M['week'], ')')
except Exception as ex: print('weather not synced:', str(ex)[:60])
# ---- Oct 14 (Dom): THE MOUNTAIN'S CLOCK. The kickoff windows and which team plays in which window come from this week's
# meter, so the now-pole and the two triangles sit at the real point in the week (before Thursday 5:15 they stand at the
# left edge, ahead of the first window). Before this they came from an older weekly sweep and stayed on last week's dates,
# which put the pole past every window - at the far right.
try:
    _wins = M.get('windows') or []
    _built = datetime.strptime(M['built_pt'].replace(' PT', ''), '%a %b %d %Y %I:%M %p')
    _tue = (_built - timedelta(days=(_built.weekday() - 1) % 7)).date()          # the NFL week runs Tuesday to Monday
    _DOFF = {'TUE': 0, 'WED': 1, 'THU': 2, 'FRI': 3, 'SAT': 4, 'SUN': 5, 'MON': 6}
    _kicks = []
    for _w in _wins:
        _d, _hm, _ap = _w.split()[0].upper(), _w.split()[1], _w.split()[2].upper()
        _t = datetime.strptime(f"{_tue + timedelta(days=_DOFF[_d])} {_hm} {_ap}", '%Y-%m-%d %I:%M %p')
        _kicks.append([_t.replace(tzinfo=__import__("zoneinfo").ZoneInfo("America/Los_Angeles")).astimezone(timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ')])
    _tw = {}
    for _L in M['leagues'].values():
        for _p in (_L['starters']['me'] + _L['starters']['op'] + (_L.get('bench') or [])):
            if _p.get('team') and isinstance(_p.get('window'), int): _tw[_p['team'].upper()] = _p['window']
    if _kicks and _tw: cur['kicks'] = _kicks; cur['tw'] = _tw; cur['windows'] = _wins
    print('mountain clock:', len(_kicks), 'windows from', _kicks[0][0] if _kicks else '-', '|', len(_tw), 'teams placed')
except Exception as ex: print('mountain clock not synced:', str(ex)[:80])
# ---- the status light (Oct 13): last good Yahoo read, last build, last failed build
def _raw(path):
    try:
        r = subprocess.run(['curl', '-sfL', 'https://raw.githubusercontent.com/DomFantasy01/dk-feeds/main/' + path], capture_output=True, timeout=25)
        return r.stdout.decode() if r.returncode == 0 else None
    except Exception: return None
def _utc(pt):
    s_ = (pt or '').replace(' PT', '').strip()
    if not re.search(r' \d{4} ', s_): s_ = re.sub(r'^(\w{3} \w{3} \d{1,2}) ', r'\g<1> ' + M['built_pt'].split()[3] + ' ', s_)   # "Tue Oct 13 05:44 AM" has no year
    try: t = datetime.strptime(s_, '%a %b %d %Y %I:%M %p')
    except Exception: return None
    return t.replace(tzinfo=__import__("zoneinfo").ZoneInfo("America/Los_Angeles")).astimezone(timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ')
H = dict(read=_utc(M['sources'].get('yahoo_matchups', {}).get('pulled_pt', '')), build=cur['stamp'], week=M['week'],
         alarms=len(M.get('alarms', [])), checked=datetime.now(timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ'))
bf = _raw('dispatch_out/build_failed.json')
try: H['build_failed'] = json.loads(bf) if bf else None
except Exception: H['build_failed'] = None
rf = _raw('dispatch_out/RADAR_FAILED.txt'); H['radar_failed'] = rf.strip()[:160] if rf else None
# ---- THE CHAIN CHECK (Oct 13)
import glob as _g, os as _os
from zoneinfo import ZoneInfo as _ZI
_PTZ = _ZI('America/Los_Angeles'); _now = datetime.now(timezone.utc)
_prev = (cur.get('health') or {}) if isinstance(cur.get('health'), dict) else {}
H['refired'] = {k: v for k, v in (_prev.get('refired') or {}).items() if k[:10] >= (_now - timedelta(days=2)).strftime('%Y-%m-%d')}
def _slots(day):   # the scheduled Yahoo reads for the Dispatch, Pacific: Mon-Sat 7:50 AM, 12:50 PM, 4:50 PM; Sunday 4:50 AM then hourly 8:50 AM-8:50 PM
    hm = [(4, 50)] + [(h, 50) for h in range(8, 21)] if day.weekday() == 6 else [(7, 50), (12, 50), (16, 50)]
    return [datetime(day.year, day.month, day.day, h, m, tzinfo=_PTZ) for h, m in hm]
def _iso(t): return t.astimezone(timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ')
def _p(s):
    try: return datetime.strptime(s, '%Y-%m-%dT%H:%M:%SZ').replace(tzinfo=timezone.utc)
    except Exception: return None
_lp = _now.astimezone(_PTZ)
_all = sorted(_slots(_lp - timedelta(days=1)) + _slots(_lp))
_due = [t for t in _all if t + timedelta(minutes=20) <= _now]          # a read needs ~15 minutes to read Yahoo and save
_slot = _due[-1] if _due else None
_nxt = [t for t in _all if t > (_slot or _now)]
CH = dict(state='ok', msg='', slot=_iso(_slot) if _slot else None,
          trigger=('trig_01WgYXc4XEj9XbbVThwSAwDV' if _slot and _slot.weekday() == 6 else 'trig_015hLaehaGcf27tiUKipvF9C'))   # which scheduled read to start again
if '--runlog' in sys.argv and _slot:
    _runs = []
    for f in _g.glob(_os.path.join(sys.argv[sys.argv.index('--runlog') + 1], '**', '*.json'), recursive=True):
        try:
            d = json.load(open(f)); d = d.get('data', d)
            if 'Yahoo read' in d.get('task', '') and _p(d.get('started', '')): _runs.append(d)
        except Exception: pass
    _end = _nxt[0] - timedelta(minutes=5) if _nxt else _now
    mine = sorted([r for r in _runs if _slot - timedelta(minutes=5) <= _p(r['started']) < _end], key=lambda r: r['started'])
    lab = _slot.strftime('%-I:%M %p').replace(':00', '') ; key = _iso(_slot)
    last = mine[-1] if mine else None
    rd = _p(H.get('read') or ''); bt = _p(H.get('build') or '')
    if last and last.get('status') == 'ok':
        if rd and rd >= _slot - timedelta(minutes=5): CH.update(state='ok', msg=f"{rd.astimezone(_PTZ).strftime('%-I:%M %p')} read in and built")   # Oct 21: the read's own time, not the schedule slot it covers
        elif _now - (_p(last.get('finished', '')) or _now) > timedelta(minutes=45):
            CH.update(state='broken', msg=f'{lab} read saved, but no build has used it in 45 minutes')
        else: CH.update(state='wait', msg=f'{lab} read saved, waiting for the build')
    else:
        why = ('never started' if not last else
               f"failed at {last.get('step', '?')}: {last.get('error', '')[:120]}" if last.get('status') == 'failed' else
               'stalled (started, never finished)' if _now - _p(last['started']) > timedelta(minutes=35) else None)
        if why is None: CH.update(state='wait', msg=f'{lab} read still running')
        elif key in H['refired']: CH.update(state='broken', msg=f'{lab} read {why}, after a second try at {H["refired"][key]}')
        else: CH.update(state='refire', msg=f'{lab} read {why}'); H['refired'][key] = _iso(_now)   # the task starts the read again now - once per slot
H['chain'] = CH
bf_at = _p(((H.get('build_failed') or {}).get('at')) or '')
if bf_at and (not _p(H['build']) or bf_at > _p(H['build'])) and CH['state'] in ('ok', 'wait'):
    CH.update(state='broken', msg='the last Dispatch build failed at ' + _iso(bf_at))
print('CHAIN', CH['state'].upper(), '-', CH['msg'] or 'no read due yet', ('| start scheduled task ' + CH['trigger']) if CH['state'] == 'refire' else '')
cur['health'] = H
# ---------- Oct 30 (Dom): THE STATUS ROW - one light per piece, in the order everything depends on ----------
# Each piece's last good run (UTC ISO) for the Live page's status row; the page knows each piece's schedule and turns a
# light red when a scheduled run is missed. Radar, Scout and GitHub come from GitHub itself (the sync runs in the cloud).
def _pt2utc(sx):
    try:
        sx = (sx or '').replace(' PT', '').strip()
        if not re.search(r' \d{4} ', sx): sx = re.sub(r'^(\w{3} \w{3} \d{1,2}) ', r'\g<1> ' + M['built_pt'].split()[3] + ' ', sx)
        tt = datetime.strptime(sx, '%a %b %d %Y %I:%M %p')
        return tt.replace(tzinfo=__import__("zoneinfo").ZoneInfo("America/Los_Angeles")).astimezone(timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ')
    except Exception: return None
SRC = M.get('sources') or {}
ST = {'checked': datetime.now(timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ'),
      'yahoo': {'last': _pt2utc((SRC.get('yahoo_rosters') or {}).get('pulled_pt')), 'api': _pt2utc((SRC.get('yahoo_matchups') or {}).get('pulled_pt')),
                'ok': (SRC.get('yahoo_matchups') or {}).get('status') == 'OK'},
      'ratcliffe': {'last': _pt2utc((SRC.get('ratcliffe') or {}).get('pulled_pt')), 'ok': (SRC.get('ratcliffe') or {}).get('status') == 'OK'},
      'koerner': {'last': _pt2utc((SRC.get('koerner') or {}).get('pulled_pt')), 'ok': (SRC.get('koerner') or {}).get('status') == 'OK'},
      'draftsharks': {'last': _pt2utc((SRC.get('draftsharks') or {}).get('pulled_pt')), 'ok': (SRC.get('draftsharks') or {}).get('status') == 'OK'},
      'drroto': {'last': _pt2utc((SRC.get('drroto') or {}).get('pulled_pt')), 'ok': (SRC.get('drroto') or {}).get('status') == 'OK'},
      'build': {'last': cur.get('stamp'), 'alarms': len(M.get('alarms') or []), 'failed': (H.get('build_failed') or {}).get('at') if isinstance(H.get('build_failed'), dict) else None},
      'sync': {'last': datetime.now(timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ')}}
try:
    import urllib.request, time as _tm
    _raw = lambda rel: urllib.request.urlopen(f"https://raw.githubusercontent.com/DomFantasy01/dk-feeds/main/{rel}?t={int(_tm.time())}", timeout=30).read()
    _R = json.loads(_raw(f"dispatch_out/radar_wk{M['week']}.json"))
    ST['radar'] = {'last': (_R.get('built_utc') or '')[:19] + 'Z' if _R.get('built_utc') else None, 'flags': sum(len(v.get('in') or []) for v in (_R.get('leagues') or {}).values())}
    try: _raw('dispatch_out/RADAR_FAILED.txt'); ST['radar']['failed'] = True
    except Exception: ST['radar']['failed'] = False
    _B = json.loads(_raw('dispatch_out/scout_state/scout_board_DKI.json'))
    _rs = re.sub(r',', '', _B.get('run_str') or '')   # "Fri Oct 30 12:02 PM PT"
    ST['scout'] = {'last': _pt2utc(_rs)}
except Exception as _e: ST['radar_scout_error'] = f"{type(_e).__name__}: {_e}"[:160]
try:
    import urllib.request
    _rq = urllib.request.Request("https://api.github.com/repos/DomFantasy01/dk-feeds/actions/runs?per_page=100", headers={"Accept": "application/vnd.github+json", "User-Agent": "dk-live"})
    try:
        _runs = json.loads(urllib.request.urlopen(_rq, timeout=30).read()).get('workflow_runs', [])
    except Exception:
        import subprocess as _sp  # unauthenticated API is rate-limited (403); fall back to the gh tool
        try:
            _runs = json.loads(_sp.run(['gh', 'api', 'repos/DomFantasy01/dk-feeds/actions/runs?per_page=100'], capture_output=True, text=True, timeout=60, check=True).stdout).get('workflow_runs', [])
        except Exception:  # last resort: the run list each build saves to the repo (up to ~2 hours old)
            _runs = json.loads(urllib.request.urlopen('https://raw.githubusercontent.com/DomFantasy01/dk-feeds/main/dispatch_out/gh_runs.json', timeout=30).read()).get('workflow_runs', [])
    _cut = (datetime.now(timezone.utc) - timedelta(hours=24)).strftime('%Y-%m-%dT%H:%M:%SZ')
    _by = {}
    for _r in sorted([r for r in _runs if r.get('status') == 'completed' and r.get('created_at', '') >= _cut], key=lambda r: r['created_at']):
        _by.setdefault(_r['name'], []).append(_r)
    _red, _yel = [], []
    for _nm, _rs2 in _by.items():
        _f = [r for r in _rs2 if r.get('conclusion') == 'failure']
        if not _f: continue
        if _rs2[-1].get('conclusion') == 'failure': _red.append({'name': _nm, 'at': _rs2[-1]['created_at']})
        else: _yel.append({'name': _nm, 'at': _f[-1]['created_at'], 'ok': _rs2[-1]['created_at'], 'n': len(_f)})
    ST['github'] = {'last': max((r['created_at'] for r in _runs), default=None), 'runs24': sum(len(v) for v in _by.values()), 'red': _red, 'yellow': _yel}
except Exception as _e: ST['github'] = {'error': f"{type(_e).__name__}: {_e}"[:160]}
# Oct 30 (Dom): a light blinks while it's being worked on. live_sync/fixing.json lists the pieces being fixed right now,
# e.g. {"radar": {"note": "retry failing on the injury feed", "since": "2026-10-30T23:00:00Z"}}; an empty {} when nothing is
try: ST['fixing'] = json.loads(urllib.request.urlopen('https://raw.githubusercontent.com/DomFantasy01/dk-feeds/main/live_sync/fixing.json', timeout=20).read())
except Exception: ST['fixing'] = {}
# Oct 31 (Dom: "add them all and make this look advanced") - THE CHARTS. Per league `viz`: the simulator's score spread for
# both teams, each remaining week's chance, the whole league's projected wins and playoff odds, and every starter's four
# numbers (Ratcliffe, Koerner, Yahoo, Gotham). `work` + `rosters` come from the build's dispatch_out/viz_extra.json.
try:
    import urllib.request
    _SK2 = {'DK I': 'DKI', 'DK II': 'DKII', 'DK III': 'DKIII', 'DK IV': 'DKIV'}
    try: _SIM2 = SIM
    except NameError: _SIM2 = None
    _r1 = lambda v: None if v is None else round(float(v), 2)
    for lab, k in KEY.items():
        L = M['leagues'][lab]; sl = ((_SIM2 or {}).get('leagues') or {}).get(_SK2[lab]) or {}
        st = lambda side: [dict(s=x.get('slot'), n=x.get('player'), p=x.get('pos'), t=x.get('team'), st=x.get('status') or '',
                                a=_r1(x.get('actual')), r=_r1(x.get('ratcliffe')), k=_r1(x.get('koerner')) if x.get('koerner_src') == 'flabs' else None,
                                y=_r1(x.get('yahoo')), g=_r1(x.get('gotham')), b=_r1(x.get('clay'))) for x in L['starters'][side]]
        cur['leagues'].setdefault(k, {})['viz'] = dict(
            run=(_SIM2 or {}).get('run'), built=M.get('built_pt'), week=sl.get('week_win'), scores=sl.get('scores'),
            weeks=sl.get('weeks'), table=[dict(n=t['name'], w=_r1(t['wins']), p=_r1(t['playoff'])) for t in (sl.get('table') or [])],
            me=st('me'), op=st('op'))
    _vx = json.loads(urllib.request.urlopen('https://raw.githubusercontent.com/DomFantasy01/dk-feeds/main/dispatch_out/viz_extra.json', timeout=20).read())
    cur['work'] = dict(built=_vx.get('built'), weeks=_vx.get('weeks'), p=_vx.get('work') or {})
    cur['rosters'] = dict(read=_vx.get('rosters_read'), t=_vx.get('rosters') or {})
    cur['acc'] = M.get('acc')   # Oct 31: expert accuracy, week by week (expert_card.py)
    cur['byes'] = _vx.get('byes') or {}   # Oct 31 (Dom): bye-week calendar on each league card
    print('charts on Live:', {k: bool(cur['leagues'][k].get('viz')) for k in KEY.values()}, '| workload', len(cur['work']['p']), 'players')
except Exception as _e: print('charts on Live skipped:', str(_e)[:120])
# Nov 5 (Dom): "where we started to where we are now" - each needle's value at the week's first build (dispatch_out/
# week_start.json, kept by dispatch_run.sh). Live draws it as a dotted needle on every meter.
try:
    import os, urllib.request
    _ws = None
    for _p in (os.path.join(os.path.dirname(os.path.abspath(sys.argv[2])), 'week_start.json'),):
        if os.path.exists(_p): _ws = json.load(open(_p))
    if _ws is None or _ws.get('week') != M.get('week'):
        _ws = json.loads(urllib.request.urlopen('https://raw.githubusercontent.com/DomFantasy01/dk-feeds/main/dispatch_out/week_start.json', timeout=20).read())
    if _ws and _ws.get('week') == M.get('week'):
        cur['wk0'] = dict(week=_ws['week'], at=_ws.get('at'), at_src=_ws.get('at_src') or {}, lg={KEY[lab]: v for lab, v in _ws.get('leagues', {}).items() if lab in KEY})
    print('week start on Live:', cur.get('wk0', {}).get('at'))
except Exception as _e: print('week start skipped:', str(_e)[:120])
cur['status'] = ST
# Nov 8 (Dom, Waddle concussion): IN-GAME STATUS. Yahoo does not tag a man hurt mid-game, so Live reads the fast RotoWire
# player-news file (feeds/fast/rotowire_players.json, pulled every few minutes by the inactives watch) for TODAY's items:
# ruled out / won't return = "out" (his dot goes red, no more points counted for him); questionable to return / being
# evaluated / left the game = "trbl" (amber). Keyed by norm(name); each carries the headline, its link and when it was pulled.
def _ingame():
    import os, datetime as _dt
    from zoneinfo import ZoneInfo
    # Nov 22: read whichever copy is newer - the fast copy (inactives watch, every 5 min in its windows) or the regular
    # feed pull's copy (every 30 min all day). Reading only the fast copy left in-game status stuck on Nov 10.
    base = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'feeds')
    R = None
    for f in (os.path.join(base, 'fast', 'rotowire_players.json'), os.path.join(base, 'rotowire_players.json')):
        try: x = json.load(open(f))
        except Exception: continue
        if R is None or (x.get('pulled_utc') or '') > (R.get('pulled_utc') or ''): R = x
    if R is None: return None
    today = _dt.datetime.now(ZoneInfo("America/Los_Angeles")); day = f"{today.strftime('%B')} {today.day}, {today.year}"
    OUT = re.compile(r"ruled out for (the )?(rest|remainder)|won't return|will not return|not return to|out for (the )?(rest|remainder)", re.I)
    TRB = re.compile(r"questionable to return|doubtful to return|being evaluated|evaluated for|checked for|exits|left (the|sunday's|monday's|thursday's|today's) (game|contest)|left the field|carted|injured during|headed to the locker room|went to the locker room", re.I)
    res = {}
    for name, v in (R.get('players') or {}).items():
        for it in (v.get('items') or []):
            if it.get('date') != day: continue
            txt = (it.get('headline') or '') + ' ' + (it.get('text') or '')
            st = 'out' if OUT.search(txt) else 'trbl' if TRB.search(txt) else None
            if st: res[norm(name)] = {'s': st, 'name': name, 'note': it.get('headline') or '', 'link': it.get('link') or '', 'pulled': R.get('pulled_utc')}; break
    return {'day': day, 'pulled': R.get('pulled_utc'), 'players': res}
_ig = _ingame()
if _ig is not None: cur['ingame'] = _ig
# Nov 9 (Dom): the Top 5 pickups per team ride along in the models document (Live reads live/pickups first, this second)
try:
    import os as _os
    _pk = _os.path.join(_os.path.dirname(_os.path.abspath(__file__)), '..', 'dispatch_out', 'pickups.json')
    if _os.path.exists(_pk): cur['pickups'] = json.load(open(_pk))
    else:
        # Nov 9 9:56 AM (Dom: "updated more frequently"): the scheduled Live syncs download only this script, so the
        # pickups file was never next to it and the page only saw the 3-a-day list - fetch the build's copy directly
        import urllib.request as _u, time as _t
        cur['pickups'] = json.loads(_u.urlopen(f"https://raw.githubusercontent.com/DomFantasy01/dk-feeds/main/dispatch_out/pickups.json?t={int(_t.time())}", timeout=30).read())
    for _L in (cur['pickups'].get('leagues') or {}).values(): _L.pop('pool', None)   # Nov 10: the full available pool is only for the change notes - never on Live
    print('pickups on Live:', cur['pickups'].get('built'))
except Exception as _e: print('pickups skipped:', str(_e)[:120])
# Nov 10 (Dom): THE WHEEL rides along - TEST ONLY, shown beside each Diamonds pick, never used for a move
try:
    _wf = _os.path.join(_os.path.dirname(_os.path.abspath(__file__)), '..', 'dispatch_out', 'wheel.json')
    if _os.path.exists(_wf): cur['wheel'] = json.load(open(_wf))
    else:
        import urllib.request as _u, time as _t
        cur['wheel'] = json.loads(_u.urlopen(f"https://raw.githubusercontent.com/DomFantasy01/dk-feeds/main/dispatch_out/wheel.json?t={int(_t.time())}", timeout=30).read())
    print('wheel on Live:', cur['wheel'].get('built'))
except Exception as _e: print('wheel skipped:', str(_e)[:120])
# Nov 22 (Dom: show in each square whether a player is "up or down"): pj0 = every starter's Yahoo projection at the day's
# first sync (PT date), kept all day, so Live can mark who moved since the morning (late news, inactives, weather).
try:
    import datetime as _d9, zoneinfo as _z9
    _ls9 = json.load(open(sys.argv[5])) if len(sys.argv) >= 6 else None
    if _ls9 and _ls9.get('leagues'):
        _today9 = _d9.datetime.now(_z9.ZoneInfo('America/Los_Angeles')).date().isoformat()
        _o9 = cur.get('pj0') or {}
        if _o9.get('d') != _today9 or _o9.get('w') != _ls9.get('week'):
            cur['pj0'] = _o9 = {'d': _today9, 'w': _ls9.get('week'), 't': _ls9.get('stamp'), 'lg': {}}
        for _L9 in _ls9['leagues']:
            _g9 = _o9['lg'].setdefault(_L9['key'], {})
            for _p9 in (_L9.get('players') or []) + (_L9.get('oppPlayers') or []):
                if _p9.get('proj') is not None: _g9.setdefault(_p9['name'], round(float(_p9['proj']), 2))
        print('pj0: morning projections from', _o9.get('t'), '-', sum(len(v) for v in _o9['lg'].values()), 'players')
except Exception as _e9: print('pj0 skipped:', str(_e9)[:120])
# Nov 27 (Dom: "growth ... players taking over for other players" / "do it all"): the SNAP WATCH line for every man in Dom's four
# matchups (both sides) plus the flagged risers, and the week's Vegas LINE MOVES (implied team totals that moved 2+ points), so
# the page's player sheet shows the role trend under the points. Read next to the meter, else from GitHub.
def _rider(fn):
    import os as _os9, urllib.request as _u9, time as _t9
    _pth = _os9.path.join(_os9.path.dirname(_os9.path.abspath(sys.argv[2])), fn)
    try:
        if _os9.path.exists(_pth): return json.load(open(_pth))
        return json.loads(_u9.urlopen(f"https://raw.githubusercontent.com/DomFantasy01/dk-feeds/main/dispatch_out/{fn}?t={int(_t9.time())}", timeout=30).read())
    except Exception as _e: print(fn, 'not read:', str(_e)[:80]); return None
try:
    _sw = _rider('snap_watch.json')
    if _sw:
        import re as _re9
        _nn = lambda n: _re9.sub(r"[^a-z ]", "", _re9.sub(r"\b(jr|sr|ii|iii|iv|v)\b\.?", "", str(n or "").lower().replace("-", " ").replace(".", ""))).strip().replace("  ", " ")
        _want = set()
        try:
            _ls9 = json.load(open(sys.argv[5])) if len(sys.argv) > 5 else {}
            for _L9 in _ls9.get('leagues', []):
                for _p9 in (_L9.get('players') or []) + (_L9.get('oppPlayers') or []): _want.add(_nn(_p9.get('name')))
        except Exception: pass
        for _v9 in (_sw.get('flags') or {}).values(): _want.update(_nn(x['name']) for x in _v9)
        _ln = _sw.get('lines') or {}
        cur['snaps'] = {'built': _sw.get('built'), 'thru': _sw.get('through_week'), 'p': {k: [v['s'], v['t']] for k, v in _ln.items() if k in _want}}
        print('snaps on Live:', len(cur['snaps']['p']), 'players through week', _sw.get('through_week'))
    _gr = _rider('expert_grades.json')   # Nov 28 (Dom): the expert report card
    if _gr: cur['grades'] = _gr
    _cg = _rider('calls_grades.json')    # Nov 28 (Dom): the calls report card (start/sit, sleepers, role flags)
    if _cg: cur['calls'] = dict(_cg, recent=(_cg.get('recent') or [])[:25])
    _lm = _rider('line_moves.json')
    if _lm: cur['lines'] = {'built': _lm.get('built'), 'moves': [{k: m[k] for k in ('team', 'wk', 'opp', 'first', 'now', 'move', 'first_at')} for m in (_lm.get('moves') or [])[:16]]}
except Exception as _e9: print('snaps/lines skipped:', str(_e9)[:120])
# Nov 10 10:05 AM (Dom: "Fix" - the 8:55 AM chain failed: live/models came to 276,313 bytes, the database caps a document at 262,144).
# Size guard: keep the document under 250,000 bytes by shedding the least-needed riders first (the page falls back to live/pickups).
def _size(o): return len(json.dumps(o, ensure_ascii=False, separators=(',', ':')).encode('utf-8'))
CAP = 250000
if _size(cur) > CAP and cur.get('wheel'):   # Nov 11: trim the test wheel before dropping it - spoke reasons go first, the wheels stay
    _w = cur['wheel']
    for _L in (_w.get('leagues') or {}).values():
        for _p in _L.get('picks', []):
            _p.pop('why', None); _p.pop('team', None); _p.pop('grade', None)
    if isinstance(_w.get('record'), dict): _w['record'].pop('rows', None)
    print('size guard: wheel (test) trimmed to', _size(cur))
if _size(cur) > CAP and cur.get('wheel'):
    cur.pop('wheel', None); print('size guard: wheel (test) left off Live')
if _size(cur) > CAP and cur.get('pickups'):
    for _L in (cur['pickups'].get('leagues') or {}).values():
        for _g in _L.get('top', []): _g.pop('why', None); (_g.get('experts') or {}).pop('lines', None)
    print('size guard: trimmed pickup details')
if _size(cur) > CAP and cur.get('pickups'):
    cur['pickups'] = {k_: cur['pickups'].get(k_) for k_ in ('built', 'sources', 'panel')}
    print('size guard: pickups reduced to the expert panel (page uses live/pickups)')
# Nov 18 (Dom: "check that everything's working"): two Tue chains failed with live/models at 262,867-264,111 bytes - the
# four leagues' history lists (sim_hist up to 400 entries, po_hist 200) had grown to ~115 KB. Last guard: thin the history,
# never the current numbers - keep every entry from the last 48 hours, then one entry per 6 hours before that (the 7-day
# tick and the Season odds chart keep their shape), and as a final step one per 12 hours.
def _thin(hist, step_h):
    import datetime as _dt
    _n = _dt.datetime.now(_dt.timezone.utc); out, last = [], None
    for x in hist:
        try: t = _dt.datetime.strptime(x[0], '%Y-%m-%dT%H:%M:%SZ').replace(tzinfo=_dt.timezone.utc)
        except Exception: continue
        if (_n - t).total_seconds() <= 48 * 3600 or last is None or (t - last).total_seconds() >= step_h * 3600:
            out.append(x); last = t
    return out
for _step in (6, 12):
    if _size(cur) <= CAP: break
    for _lg in (cur.get('leagues') or {}).values():
        for _key in ('sim_hist', 'po_hist'):
            if isinstance(_lg.get(_key), list): _lg[_key] = _thin(_lg[_key], _step)
    print(f'size guard: odds history thinned to one per {_step} h (last 48 h kept whole) ->', _size(cur))
if _size(cur) > CAP: print('SIZE WARNING: live/models still', _size(cur), 'bytes')
print('live/models size:', _size(cur), 'bytes (cap 262144)')
# Dec 15: in the playoffs the sim has no regular-season game this week, so its week_win is NaN - not valid JSON, and the
# Live database refuses the whole document. Any NaN/inf becomes null on the way out.
def _nonan(o):
    if isinstance(o, float) and (o != o or o in (float('inf'), float('-inf'))): return None
    if isinstance(o, dict): return {k: _nonan(v) for k, v in o.items()}
    if isinstance(o, list): return [_nonan(v) for v in o]
    return o
cur = _nonan(cur)
json.dump(cur, open(sys.argv[3], 'w'), ensure_ascii=False, separators=(',', ':'), allow_nan=False)
print('synced', {k: len(v) for k, v in pm.items()}, 'built', M['built_pt'], '| health', {k: v for k, v in H.items() if k != 'checked'})
# ---- ONE YAHOO READER (Oct 13): Live's live/state from the Dispatch's read, when that read is newer
if len(sys.argv) >= 7:
    st = json.load(open(sys.argv[4])); st = st.get('data', st)
    try: ls = json.load(open(sys.argv[5]))
    except Exception as ex: print('STATE SKIP - no Dispatch read file:', str(ex)[:80]); raise SystemExit(0)
    old_w, new_w = int(st.get('week') or 0), int(ls.get('week') or 0)
    old_t, new_t = st.get('stamp') or '', ls.get('stamp') or ''
    if not ls.get('leagues') or not new_t or new_w < old_w or (new_w == old_w and new_t <= old_t):
        print(f'STATE SKIP - Live already shows week {old_w} read {old_t}; the Dispatch read is week {new_w} {new_t}')
    else:
        prev = {L.get('key'): L for L in st.get('leagues', [])}
        for L in ls['leagues']:
            p = prev.get(L['key']) or {}
            if p.get('opp') == L.get('opp') and new_w == old_w:
                L['mgr'] = p.get('mgr') or L.get('mgr') or ''
                if L.get('sigma') is None: L['sigma'] = p.get('sigma')
            if L.get('sigma') is None: L['sigma'] = 0
        ls.pop('alert', None)
        # Nov 24 (Dom: "the win probability charts only have one measurement ... boring"): the read-by-read trail was written only by
        # the page, so reads made while Live was closed (overnight, early morning) never reached the charts. Every new read now carries
        # the week's points (Yahoo's chance as set, each expert's best-lineup chance) in live/state as trail_srv; the page merges them in.
        try:
            _tr8 = [x for x in (st.get('trail_srv') or []) if x.get('w') == new_w and x.get('t') != new_t]
            _e8 = {'t': new_t, 'w': new_w, 'lg': {}}
            for _L8 in ls['leagues']:
                _bn = ((cur.get('best') or {}).get(_L8['key']) or {}).get('bestn') or {}
                _e8['lg'][_L8['key']] = {'y': _L8.get('pct'), 'r': _bn.get('ratcliffe'), 'd': _bn.get('draftsharks'), 'c': _bn.get('clay'),
                                         'v': _bn.get('vegas'), 'b': _bn.get('rotoballer'), 'o': _bn.get('drroto'), 'me': _L8.get('score'), 'op': _L8.get('oppScore')}
            ls['trail_srv'] = sorted(_tr8 + [_e8], key=lambda x: x['t'])[-40:]
            print('trail_srv:', len(ls['trail_srv']), 'reads this week')
        except Exception as _e8x: print('trail_srv skipped:', str(_e8x)[:120])
        json.dump(_nonan(ls), open(sys.argv[6], 'w'), ensure_ascii=False)
        print(f'STATE WRITE - week {new_w} read {new_t} replaces week {old_w} read {old_t}')
