"""WHAT THE SHOWS AND ARTICLES SAID (Dec 10 2026, Dom: "now we're doing YouTube videos, so I haven't heard anything
about the YouTube videos ... which makes me wonder if you're even doing that").

The news sweep reads every YouTube show, article and paid site three+ times a day, but its cards only landed on the Live
page, so Dom never HEARD them and the morning workup never used them. The sweep now also saves its cards to
feeds/sweep_cards.json in this repo; this script puts the newest ones at the very top of brief_latest.txt, so they are
read to Dom with the brief and every recommendation starts from them.

Input : feeds/sweep_cards.json  {"built": "<Pacific time>", "built_utc": "<ISO>", "cards": [{lg, who, color, title, tie, src}]}
Output: a "What the shows and articles said" block right under the brief's first line (replaces the previous block).
usage : python3 brief_shows.py REPO
"""
import sys, os, json, re, datetime as dt

R = sys.argv[1]
SRC = os.path.join(R, "feeds/sweep_cards.json")
BF = os.path.join(R, "dispatch_out/brief_latest.txt")
ORDER = ["DK I", "DK II", "DK III", "DK IV"]
SAY = {"DK I": "DK1", "DK II": "DK2", "DK III": "DK3", "DK IV": "DK4"}
RANK = {"red": 0, "gold": 1, "grey": 2}
MAX_PER_LEAGUE = 6

try:
    D = json.load(open(SRC))
except Exception as e:
    D = None
    note = f"Warning: the news sweep's cards were not found in the repo ({e.__class__.__name__}), so the YouTube and article calls are not in this brief - they are only on the Live page."

lines = []
if D is not None:
    cards = [c for c in (D.get("cards") or []) if c.get("lg") in SAY and (c.get("color") or "grey") != "grey"]
    age_h = None
    try:
        b = dt.datetime.fromisoformat(D["built_utc"].replace("Z", "+00:00"))
        age_h = (dt.datetime.now(dt.timezone.utc) - b).total_seconds() / 3600
    except Exception:
        pass
    head = f"What the shows and articles said (news sweep {D.get('built', '?')}"
    head += f", {age_h:.0f} hours ago" if age_h is not None else ""
    head += "; YouTube shows, paid sites and articles - every line is a talking point, not a move):"
    if age_h is not None and age_h > 14:
        head += f" WARNING - this sweep is {age_h:.0f} hours old; a newer read may have failed."
    lines.append(head)
    if not cards:
        lines.append("Nothing new from the shows or articles that touches your four teams.")
    for lg in ORDER:
        mine = sorted([c for c in cards if c["lg"] == lg], key=lambda c: RANK.get(c.get("color"), 3))[:MAX_PER_LEAGUE]
        if not mine:
            continue
        bits = []
        for c in mine:
            t = (c.get("title") or "").strip().rstrip(".")
            src = re.sub(r"^News sweep - ", "", c.get("src") or "")
            bits.append(f"{'URGENT: ' if c.get('color') == 'red' else ''}{t}" + (f" ({src})" if src else ""))
        lines.append(f"{SAY[lg]}: " + "; ".join(bits) + ".")
else:
    lines.append(note)

block = "\n".join(lines) + "\n\n"
try:
    s = open(BF).read()
except Exception:
    s = ""
first, _, rest = s.partition("\n")
rest = re.sub(r"\n*What the shows and articles said .*?\n\n", "\n\n", rest, count=1, flags=re.S)
rest = re.sub(r"\n*Warning: the news sweep's cards were not found.*?\n\n", "\n\n", rest, count=1, flags=re.S)
open(BF, "w").write(first + "\n\n" + block + rest.lstrip("\n"))
print("SHOWS block added to the top of the brief:", len(lines) - 1, "lines")
