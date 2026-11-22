"""Build idempotent D1 SQL from salla-products-batch1.json. Re-running updates existing rows (matched by Salla id / category path)."""
import json, re, uuid, time, hashlib

items = json.load(open("salla-products-all.json", encoding="utf-8"))
now = int(time.time() * 1000)
q = lambda v: "NULL" if v is None else "'" + str(v).replace("'", "''") + "'"
slug = lambda s: re.sub(r"^-+|-+$", "", re.sub(r"[^\w]+", "-", s.strip().lower(), flags=re.U)).replace("_", "-")[:120]
stable = lambda key: str(uuid.UUID(hashlib.md5(key.encode()).hexdigest()))  # deterministic ids → re-runnable

# Category tree in first-seen order (top-level sort follows the store's product order)
cats = {}
for it in items:
    for path in it["categoryPaths"]:
        parts = [p.strip() for p in path.split(">")]
        for depth in range(len(parts)):
            key = " > ".join(parts[: depth + 1])
            if key not in cats:
                cats[key] = {"id": stable("cat:" + key), "name": parts[depth], "parent": " > ".join(parts[:depth]) or None, "sort": len(cats)}

ORDER = ["الباقات الترفيهيه", "اشتراك فالكون FALCON", "اشتراك تايقر TAGER", "اشتراك متجر تطبيقات بلس", "سناب يوكي بلس", "قسم خاص لـ سوشل ميديا", "البرمجة والتصميم"]
for key, c in cats.items():
    top = key.split(" > ")[0]
    c["sort"] = (ORDER.index(top) if top in ORDER else 99) * 10 + (key.count(">") and c["sort"] % 10)

sql = []
for key, c in cats.items():
    parent_id = cats[c["parent"]]["id"] if c["parent"] else None
    s = slug(c["name"]) or c["id"][:8]
    sql.append(
        f"INSERT INTO categories (id, parent_id, slug, name_ar, name_en, sort_order, is_active, legacy_id) VALUES ({q(c['id'])}, {q(parent_id)}, {q(s)}, {q(c['name'])}, '', {c['sort']}, 1, {q('salla:' + key)}) "
        f"ON CONFLICT(id) DO UPDATE SET parent_id=excluded.parent_id, name_ar=excluded.name_ar, sort_order=excluded.sort_order;"
    )

TYPE = {"خدمة حسب الطلب": "service", "بطاقة رقمية": "digital_code", "منتج جاهز": "service"}
INPUT = {  # what the service needs from the buyer to be executed (Salla collected it via chat/notes)
    "1975803194": ("رابط المنشور أو المقطع", "https://instagram.com/…"),
    "2146499259": ("رابط الصورة أو الفيديو", "https://instagram.com/…"),
    "344179134": ("رابط البث المباشر", "https://tiktok.com/@…/live"),
    "566573594": ("اسم المستخدم أو رابط الحساب", "@username"),
    "1067347154": ("رابط الفيديو", "https://tiktok.com/@…/video/…"),
    "1042670666": ("رابط الفيديو", "https://tiktok.com/@…/video/…"),
    "1193505499": ("رابط التغريدة", "https://x.com/…/status/…"),
    "714692972": ("رابط التغريدة", "https://x.com/…/status/…"),
    "615400393": ("اسم المستخدم في سناب شات", "username"),
    "604115880": ("اسم المستخدم أو رابط الحساب", "@username"),
}
report = []
for n, it in enumerate(items):
    pid = stable("product:" + it["sallaId"])
    price, sale = it["price"], it["salePrice"]
    cur = sale if sale is not None else price
    compare = price if sale is not None and price and price > sale else None
    status = "active" if it["status"] == "متاح" else "hidden"
    notes = []
    if it["status"] == "غير متاح":
        notes.append("كان «غير متاح» في سلة → مخفي")
    if cur is None and not it["options"]:
        status, cur = "draft", 0
        notes.append("بلا سعر في التصدير → مسودة حتى تحدد السعر")
    clean = lambda l: re.sub(r"\s*\(\s*[\d.,]+\s*(ريال)?\s*\)?\s*$", "", l).strip()
    options = [{"id": stable(f"opt:{it['sallaId']}:{clean(o['label'])}")[:8], "label": clean(o["label"]), "priceHalalas": round(o["price"] * 100), "compareAtHalalas": None} for o in it["options"] if o["price"]]
    skipped = [o["label"] for o in it["options"] if not o["price"]]
    if skipped:
        notes.append("خيار بلا سعر لم يُستورد: " + "، ".join(skipped))
    if options:
        cur = min(o["priceHalalas"] for o in options) / 100
    fields = []
    if it["sallaId"] in INPUT:
        label, ph = INPUT[it["sallaId"]]
        fields = [{"id": "link", "label": label, "required": True, "placeholder": ph}]
    if it["requiresShipping"]:
        notes.append("سلة تذكر أنه يتطلب شحنًا؛ استوردته كخدمة بدون شحن")
    keep_links = [l for l in it["links"] if "yuki-store.com" not in l]
    base_desc = "" if it["description"].startswith("لا يوجد وصف نصي في التصدير") else it["description"]
    desc = base_desc + ("\n\nروابط:\n" + "\n".join(keep_links) if keep_links else "")
    opt_name = re.sub(r"\s*من\s*(ها|هنا)\s*$", "", it["optionName"] or "")
    ptype = TYPE.get(it["sallaType"], "service")
    images = json.dumps([{"url": it["image"], "alt": it["name"]}] if it["image"] else [], ensure_ascii=False)
    s = slug(it["name"])
    sql.append(
        "INSERT INTO products (id, type, status, slug, name_ar, description, price_halalas, compare_at_halalas, delivery_mode, images, option_name, options, input_fields, sort_order, legacy_id, legacy_url, created_at, updated_at) VALUES ("
        f"{q(pid)}, {q(ptype)}, {q(status)}, {q(s)}, {q(it['name'])}, {q(desc)}, {round(cur * 100)}, {('NULL' if compare is None else round(compare * 100))}, 'manual', {q(images)}, {q(opt_name)}, {q(json.dumps(options, ensure_ascii=False))}, {q(json.dumps(fields, ensure_ascii=False))}, {n}, {q(it['sallaId'])}, {q('salla:p' + it['sallaId'])}, {now}, {now}) "
        "ON CONFLICT(id) DO UPDATE SET name_ar=excluded.name_ar, description=excluded.description, price_halalas=excluded.price_halalas, compare_at_halalas=excluded.compare_at_halalas, images=excluded.images, option_name=excluded.option_name, options=excluded.options, input_fields=excluded.input_fields, updated_at=excluded.updated_at;"
    )
    for path in it["categoryPaths"]:
        key = " > ".join(p.strip() for p in path.split(">"))
        sql.append(f"INSERT OR IGNORE INTO product_categories (product_id, category_id) VALUES ({q(pid)}, {q(cats[key]['id'])});")
    report.append({"seq": it["seq"], "sallaId": it["sallaId"], "name": it["name"], "status": status, "price": cur, "compareAt": compare, "type": ptype, "options": len(options), "inputs": len(fields), "categories": it["categoryPaths"], "notes": notes})

sql.append(f"INSERT INTO audit_log (actor_type, actor_name, action, entity_type, after, created_at) VALUES ('system', 'استيراد سلة', 'import.salla_products', 'product', {q(json.dumps({'products': len(items), 'categories': len(cats)}))}, {now});")
open("import-salla.sql", "w", encoding="utf-8").write("\n".join(sql) + "\n")
json.dump(report, open("import-salla-report.json", "w", encoding="utf-8"), ensure_ascii=False, indent=2)
print(len(cats), "categories,", len(items), "products")
for key, c in cats.items(): print("  " * key.count(">") + "- " + c["name"])
for r in report:
    if r["notes"]: print(r["seq"], r["name"], "→", r["notes"])
