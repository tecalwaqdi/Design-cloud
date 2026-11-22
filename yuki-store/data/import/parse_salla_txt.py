"""Parse the per-product Salla export text files into structured JSON (no invented data)."""
import json, re, sys, glob

def parse(path):
    t = open(path, encoding="utf-8").read()
    g = lambda k: (re.search(rf"^{re.escape(k)}:\s*(.*)$", t, re.M) or [None, None])[1]
    num = lambda v: None if v is None or not re.search(r"\d", v) else float(re.search(r"[\d.]+", v).group())
    desc = t.split("الوصف الأصلي للمنتج كما في سلة (دون إضافة معلومات جديدة):", 1)[1]
    desc = re.split(r"\n(روابط مرجعية في الوصف الأصلي:|المصدر: تصدير سلة)", desc)[0].strip()
    links = re.findall(r"^- (https?://\S+)$", t.split("روابط مرجعية في الوصف الأصلي:", 1)[1], re.M) if "روابط مرجعية" in t else []
    opts = []
    if "خيارات المنتج وأسعارها من سلة:" in t:
        block = t.split("خيارات المنتج وأسعارها من سلة:", 1)[1].split("\n\n", 1)[0]
        for m in re.finditer(r"^\d+\.\s*(.+?)\s*\|\s*السعر\s*(.+?)\s*ريال", block, re.M):
            opts.append({"label": m.group(1).strip(), "price": num(m.group(2))})
    option_name = None
    m = re.search(r"حقول الخيارات كما في سلة:\n- (.+?):", t)
    if m: option_name = m.group(1).strip()
    seq = re.search(r"المنتج (\d+) من (\d+)", t)
    return {
        "seq": int(seq.group(1)),
        "name": g("الاسم كما في سلة"),
        "sallaId": g("رقم المنتج في سلة"),
        "categoryPaths": [c.strip() for c in g("القسم/الأقسام الأصلية").split(",")],
        "sallaType": g("نوع المنتج في سلة"),
        "price": num(g("السعر الأصلي (ريال سعودي)")),
        "salePrice": num(g("السعر المخفض في سلة (ريال سعودي)")),
        "status": g("حالة المنتج في سلة"),
        "image": g("رابط صورة المنتج الأصلية"),
        "requiresShipping": g("يتطلب شحنًا في سلة") == "نعم",
        "optionName": option_name,
        "options": opts,
        "description": desc,
        "links": links,
    }

files = sorted(glob.glob(sys.argv[1] + "/*.txt"))
items = sorted((parse(f) for f in files), key=lambda x: x["seq"])
json.dump(items, open("salla-products-batch1.json", "w", encoding="utf-8"), ensure_ascii=False, indent=2)
for i in items:
    print(i["seq"], i["sallaId"], i["status"], i["price"], i["salePrice"], len(i["options"]), i["optionName"], "|", i["name"], "|", i["categoryPaths"])
