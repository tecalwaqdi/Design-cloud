# Startup study: working notes for Claude

The user is founding a software, marketing and field-tech company (Saudi market, SAR). Claude acts as their
advisor and colleague from zero to launch. Reply in Arabic.

Read `AGREEMENTS.md` first: it is the single source of truth for decisions (name not chosen yet, approved
prices, costs, timing, design). Append new decisions there with a date.

Hard rules:
- This project is independent: never use the LUFY name, its purple, or styles from other projects
  (e.g. QITAA's navy/amber, Readex Pro, IBM Plex). No company name in deliverables until the user picks one.
- Design: A4 portrait report, navy gradient (#0A1636 to #2A4A8C), accent #22407E, Almarai font, RTL.
  Darker text only, no small light-gray text. Number ranges follow Arabic reading order (smaller first,
  i.e. each number isolated, not the whole range forced LTR).
- Prices must stay modest (SMB market). Costs list only tools (500–1,000/month) and symbolic campaigns
  (300–700/month); never list registration fees, devices or an accountant.

Report build (in `report/`):
1. `python3 build.py` then `node render.cjs` (needs Playwright + Chromium).
2. Table-of-contents page numbers: each chapter carries a hidden `@@C<n>@@` marker. After a first render,
   extract page numbers with pypdf (search page text for the markers), save to `pages.json`, then run
   `python3 build.py pages.json` and `node render.cjs` again.
3. The published page is the artifact https://claude.ai/artifact/JFHXy8reJv2wY3venofyXe
   (slug 8ba9f59a-ede5-4905-b0ec-0774fe64da81): republish `report/index.html` to it.

Sector starter plans (in `sectors/`): simple 4-week plans with NO prices for the two clients we have, a hotel-apartments
operator (`hotels.py`) and a medical complex (`medical.py`), sharing `lib.py` and `style.css` (same approved design). Build with `./make.sh hotels|medical`.
Artifacts: hotels slug bc74ad07-0b98-4c62-82a2-0d685002a162, medical slug 6063dc74-90f4-402b-8adb-b84b6e23e0c2;
republish `<sector>/index.html`. Legal guide: `legal.py`, slug 5e7cefd5-9a39-46bc-9582-e65c5ad4e066 (no government fees). Scope: software and marketing only; field work comes later.
