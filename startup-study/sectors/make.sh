#!/bin/bash
# usage: ./make.sh hotels|medical  (two passes so the table of contents gets page numbers)
set -e; cd "$(dirname "$0")"; s=$1
rm -f $s/pages.json
python3 $s.py && node render.cjs $s
python3 - "$s" <<'PY'
import pypdf, re, json, sys
s = sys.argv[1]; r = pypdf.PdfReader(f"{s}/study.pdf"); pages = {}
for i, pg in enumerate(r.pages):
    for m in re.findall(r"@@C(\d+)@@", pg.extract_text() or ""):
        pages.setdefault(m, i + 1)
json.dump(pages, open(f"{s}/pages.json", "w")); print(s, len(r.pages), "pages", pages)
PY
python3 $s.py && node render.cjs $s
