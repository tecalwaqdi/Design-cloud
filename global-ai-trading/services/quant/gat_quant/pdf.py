"""Arabic and English PDF reports. Shaping and direction are done by HarfBuzz, so letters join correctly."""
from __future__ import annotations

import re
from pathlib import Path

from fpdf import FPDF
from fpdf.fonts import FontFace
from pydantic import BaseModel

FONTS = Path(__file__).resolve().parent.parent / "fonts"


class Table(BaseModel):
    title: str
    headers: list[str]
    rows: list[list[str]]


class Doc(BaseModel):
    title: str
    subtitle: str = ""
    banner: str = ""
    rtl: bool = True
    facts: list[tuple[str, str]] = []
    tables: list[Table] = []
    footer: str = ""


def ltr(s: str) -> str:
    """Keeps signed numbers and dates in reading order inside Arabic text."""
    return re.sub(r"(?<![\w.])[-+]?\d[\d.,:%-]*", lambda m: "\u200e" + m.group(0) + "\u200e", s)


def render(d: Doc) -> bytes:
    fix = ltr if d.rtl else (lambda s: s)
    align = "R" if d.rtl else "L"

    class P(FPDF):
        def footer(self):
            self.set_y(-12)
            self.set_font("Ar", size=8)
            self.set_text_color(110)
            self.cell(0, 6, f"{d.footer}  {self.page_no()}", align="C")

    p = P(orientation="L" if any(len(t.headers) > 7 for t in d.tables) else "P")
    p.set_auto_page_break(True, 16)
    for style, w in (("", "400"), ("B", "700")):
        p.add_font("Ar", style, FONTS / f"plex-arabic-{w}.ttf")
        p.add_font("La", style, FONTS / f"plex-latin-{w}.ttf")
    p.set_fallback_fonts(["La"], exact_match=False)
    p.set_text_shaping(True, direction="rtl" if d.rtl else "ltr", script="arab" if d.rtl else "latn")
    p.add_page()
    p.set_font("Ar", "B", 17)
    p.multi_cell(0, 10, fix(d.title), align=align, new_x="LMARGIN", new_y="NEXT")
    p.set_font("Ar", size=10)
    p.set_text_color(90)
    if d.subtitle:
        p.multi_cell(0, 6, fix(d.subtitle), align=align, new_x="LMARGIN", new_y="NEXT")
    p.set_text_color(0)
    if d.banner:
        p.ln(2)
        p.set_fill_color(255, 240, 205)
        p.set_font("Ar", "B", 11)
        p.multi_cell(0, 9, d.banner, align="C", fill=True, new_x="LMARGIN", new_y="NEXT")
    p.ln(3)
    p.set_fill_color(255)

    def table(headers: list[str] | None, rows: list[list[str]], size: float):
        p.set_font("Ar", size=size)
        rev = (lambda r: list(reversed(r))) if d.rtl else (lambda r: r)
        with p.table(text_align="RIGHT" if d.rtl else "LEFT", first_row_as_headings=bool(headers), headings_style=FontFace(emphasis="BOLD", fill_color=(235, 238, 243)), line_height=6.5) as t:
            for r in ([headers] if headers else []) + rows:
                row = t.row()
                for c in rev(r):
                    row.cell(fix(str(c)))

    if d.facts:
        table(None, [[a, b] for a, b in d.facts], 10)
    for t in d.tables:
        p.ln(5)
        p.set_font("Ar", "B", 12)
        p.multi_cell(0, 8, fix(t.title), align=align, new_x="LMARGIN", new_y="NEXT")
        if t.rows:
            table(t.headers, t.rows, 8)
        else:
            p.set_font("Ar", size=9)
            p.multi_cell(0, 6, "لا توجد بيانات" if d.rtl else "No data", align=align, new_x="LMARGIN", new_y="NEXT")
    return bytes(p.output())
