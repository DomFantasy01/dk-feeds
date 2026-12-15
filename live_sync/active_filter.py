#!/usr/bin/env python3
"""Dec 15 2026 (Dom: "I don't want any of them running anymore" - DK1-DK3 missed the playoffs).
Strips leagues that are not in config/active_leagues.json out of the brief.
Usage: active_filter.py <repo>"""
import json, os, re, sys
R = sys.argv[1]
try: ACT = set(json.load(open(f"{R}/config/active_leagues.json"))["active"])
except Exception: sys.exit(0)
ALL = {"DK I": 1, "DK II": 2, "DK III": 3, "DK IV": 4}
OFF = [k for k in ALL if k not in ACT]
if not OFF: sys.exit(0)
pats = []
for k in OFF:
    n = ALL[k]
    pats.append(re.compile(rf"^\s*{re.escape(k)}(?![IV])"))          # "DK I," "DK I:" "DK I -"
    pats.append(re.compile(rf"^\s*DK{n}(?!\d)"))                        # "DK1:"
def off(line): return any(p.match(line) for p in pats)
p = f"{R}/dispatch_out/brief_latest.txt"
if os.path.exists(p):
    lines = open(p).read().split("\n"); out = []; skip = False
    for ln in lines:
        if off(ln): skip = True; continue
        if skip and ln.startswith((" ", "\t")) and ln.strip(): continue   # indented follow-on lines of a dropped league
        skip = False; out.append(ln)
    txt = re.sub(r"\n{3,}", "\n\n", "\n".join(out))
    open(p, "w").write(txt)
    print(f"   brief: only {', '.join(sorted(ACT))} (dropped {', '.join(OFF)})")
