"""Lager public/data/crossrefs/<boknr>.json fra OpenBible.info sine kryssreferanser (CC BY).

Kilde: https://github.com/scrollmapper/bible_databases (formats/sql/extras/cross_references_*.sql)
Bruk: python3 scripts/build-crossrefs.py <mappe med sql-filene>
Format: {"<kapittel>:<vers>": [[bok, kapittel, fra, til], ...], "<kapittel>": [...]} – beste treff først.
"""
import glob, json, os, re, sys
from collections import defaultdict

BOOKS = """Genesis|Exodus|Leviticus|Numbers|Deuteronomy|Joshua|Judges|Ruth|1 Samuel|2 Samuel|1 Kings|2 Kings|1 Chronicles|2 Chronicles|Ezra|Nehemiah|Esther|Job|Psalms|Proverbs|Ecclesiastes|Song of Solomon|Isaiah|Jeremiah|Lamentations|Ezekiel|Daniel|Hosea|Joel|Amos|Obadiah|Jonah|Micah|Nahum|Habakkuk|Zephaniah|Haggai|Zechariah|Malachi|Matthew|Mark|Luke|John|Acts|Romans|1 Corinthians|2 Corinthians|Galatians|Ephesians|Philippians|Colossians|1 Thessalonians|2 Thessalonians|1 Timothy|2 Timothy|Titus|Philemon|Hebrews|James|1 Peter|2 Peter|1 John|2 John|3 John|Jude|Revelation""".split('|')
NR = {n: i + 1 for i, n in enumerate(BOOKS)}
assert len(NR) == 66
ROW = re.compile(r"VALUES \('([^']+)', (\d+), (\d+), '([^']+)', (\d+), (\d+), (\d+), (-?\d+)\)")
PER_VERSE, PER_CHAPTER = 6, 8

verses = defaultdict(list)
for path in sorted(glob.glob(os.path.join(sys.argv[1], 'cross_references_*.sql'))):
    with open(path, encoding='utf-8') as fh:
        for m in ROW.finditer(fh.read()):
            fb, fc, fv, tb, tc, a, b, votes = m.groups()
            if int(votes) > 0:
                verses[(NR[fb], int(fc), int(fv))].append((int(votes), [NR[tb], int(tc), int(a), max(int(a), int(b))]))

out = defaultdict(dict)
chapters = defaultdict(dict)
for (b, c, v), refs in sorted(verses.items()):
    refs.sort(key=lambda r: -r[0])
    out[b][f'{c}:{v}'] = [r for _, r in refs[:PER_VERSE]]
    for votes, r in refs:
        if (r[0], r[1]) != (b, c):  # kapittellisten viser bare andre kapitler, ett vers per kapittel
            old = chapters[(b, c)].get((r[0], r[1]))
            if not old or votes > old[0]:
                chapters[(b, c)][(r[0], r[1])] = (votes, r)
for (b, c), refs in chapters.items():
    out[b][str(c)] = [r for _, r in sorted(refs.values(), key=lambda x: -x[0])[:PER_CHAPTER]]

target = os.path.join(os.path.dirname(__file__), '..', 'public', 'data', 'crossrefs')
os.makedirs(target, exist_ok=True)
for b in range(1, 67):
    with open(os.path.join(target, f'{b}.json'), 'w', encoding='utf-8') as fh:
        json.dump(out[b], fh, separators=(',', ':'))
print(sum(len(v) for v in out.values()), 'oppslag')
