import html, re, json, sys, os
HERE = os.path.dirname(os.path.abspath(__file__))

LAT = r"[A-Za-z][A-Za-z0-9.#'’\-]*(?:(?: ?[+/] ?| )[A-Za-z][A-Za-z0-9.#'’\-]*)*"
NUM = r"\d[\d,.]*(?:[A-Za-z]+)?[%+]*"
TOK = re.compile(f"{LAT}|{NUM}")


def _iso(s):
    out, last = [], 0
    for m in TOK.finditer(s):
        tok, trail = m.group(0), ""
        while tok and tok[-1] in ".,:-":
            trail = tok[-1] + trail
            tok = tok[:-1]
        out.append(html.escape(s[last:m.start()]))
        if tok:
            out.append(f'<bdi dir="ltr">{html.escape(tok)}</bdi>')
        out.append(html.escape(trail))
        last = m.end()
    out.append(html.escape(s[last:]))
    return "".join(out)


def t(s):
    parts = s.split("**")
    return "".join(f"<b>{_iso(p)}</b>" if i % 2 else _iso(p) for i, p in enumerate(parts))


PAGES = {}
chapters, body = [], []


def chapter(title, lead):
    n = len(chapters) + 1
    chapters.append(title)
    body.append(f'<section class="ch" id="c{n}"><span class="mk">@@C{n}@@</span>'
                f'<p class="chn">{t("الفصل " + str(n))}</p><h1>{t(title)}</h1><p class="lead">{t(lead)}</p>')


def end():
    body.append("</section>")


def h2(s):
    body.append(f"<h2>{t(s)}</h2>")


def p(s, cls=""):
    body.append(f'<p class="{cls}">{t(s)}</p>')


def ul(items, cls=""):
    body.append(f'<ul class="{cls}">' + "".join(f"<li>{t(i)}</li>" for i in items) + "</ul>")


def table(head, rows, cls="", widths=None):
    cg = "<colgroup>" + "".join(f'<col style="width:{w}%">' for w in widths) + "</colgroup>" if widths else ""
    th = "".join(f"<th>{t(h)}</th>" for h in head)
    tr = "".join("<tr>" + "".join(
        f'<td data-l="{html.escape(head[i])}">{t(c)}</td>' for i, c in enumerate(r)) + "</tr>" for r in rows)
    body.append(f'<table class="{cls}">{cg}<thead><tr>{th}</tr></thead><tbody>{tr}</tbody></table>')


def box(title, text, cls=""):
    body.append(f'<div class="box {cls}"><p class="bt">{t(title)}</p><p>{t(text)}</p></div>')


def stats(items):
    body.append('<div class="stats">' + "".join(
        f'<div><b>{t(a)}</b><span>{t(b)}</span></div>' for a, b in items) + "</div>")


def grid(cards, cls="g2"):
    body.append(f'<div class="{cls}">' + "".join(
        f'<div class="card"><p class="bt">{t(a)}</p>' + (
            "<ul>" + "".join(f"<li>{t(x)}</li>" for x in b) + "</ul>" if isinstance(b, list) else f"<p>{t(b)}</p>")
        + "</div>" for a, b in cards) + "</div>")


def tiers(name, rows):
    head = ["", "أساسي", "قياسي", "متقدم"]
    th = (f'<th></th><th>{t("أساسي")}</th><th class="hot">{t("قياسي")}<small>{t("الأكثر طلباً")}</small></th>'
          f'<th>{t("متقدم")}</th>')
    tr = ""
    for k, v in rows:
        cls = ' class="price"' if k.startswith("السعر") else ""
        tr += f"<tr{cls}><td>{t(k)}</td>" + "".join(
            f'<td data-l="{head[i+1]}"{" class=\"hot\"" if i == 1 else ""}>{t(x)}</td>' for i, x in enumerate(v)) + "</tr>"
    body.append(f'<div class="svc"><h2>{t(name)}</h2><table class="tiers"><colgroup><col style="width:16%"><col style="width:28%"><col style="width:28%"><col style="width:28%"></colgroup>'
                f"<thead><tr>{th}</tr></thead><tbody>{tr}</tbody></table></div>")



def assemble(slug, title, kicker, l1, l2, sub, search):
    global PAGES
    pf = os.path.join(HERE, slug, 'pages.json')
    PAGES = json.load(open(pf)) if os.path.exists(pf) else {}
    toc = '<ol class="toc">' + "".join(
        f'<li><a href="#c{i+1}"><span class="tn">{t(str(i+1))}</span><span class="tt">{t(c)}</span><i></i><span class="tp">{t(str(PAGES.get(str(i+1), "")))}</span></a></li>'
        for i, c in enumerate(chapters)) + "</ol>"

    cover = f'''<section class="cover"><div class="cv-pat">{"".join(f'<i style="--o:{o}"></i>' for o in [.9,.35,.6,.2,.75,.4,.15,.55,.3,.8,.25,.5])}</div>
<div class="cv-in"><p class="cv-k">{t(kicker)}</p>
<h1 class="cv-t">{t(l1)}<br>{t(l2)}</h1>
<p class="cv-s">{t(sub)}</p></div>
<div class="cv-ft"><div><span>{t("إعداد وتقديم")}</span><b>{t("م. أسامة الوقدي")}</b></div><div><span>{t("التاريخ")}</span><b>{t("ديسمبر 2026")}</b></div></div></section>'''
    tocsec = f'<section class="tocp"><p class="chn">{t("المحتويات")}</p><h1>{t("فهرس الدراسة")}</h1>{toc}</section>'

    css = open(os.path.join(HERE, "style.css")).read().replace("@@FOOT@@", title)
    doc = f'''<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{title}</title>
<meta name="claude:search" content="{search}">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Almarai:wght@300;400;700;800&display=swap" rel="stylesheet">
<style>{css}</style>
</head>
<body>
<main class="doc">
{cover}
{tocsec}
{"".join(body)}
</main>
</body>
</html>'''
    open(os.path.join(HERE, slug, "index.html"), "w").write(doc)
    print(slug, len(chapters), "chapters")
