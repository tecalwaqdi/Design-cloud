"""Build idempotent D1 SQL for LUFY STORE from the public Salla API snapshot + the saved subscription catalogue.
Re-running updates rows in place (deterministic ids)."""
import json, re, uuid, hashlib, time, os
D = os.path.dirname(os.path.abspath(__file__))
J = lambda f: json.load(open(os.path.join(D, f), encoding="utf-8"))
now = int(time.time() * 1000)
q = lambda v: "NULL" if v is None else "'" + str(v).replace("'", "''") + "'"
stable = lambda k: str(uuid.UUID(hashlib.md5(k.encode()).hexdigest()))
RAW = "https://raw.githubusercontent.com/tecalwaqdi/Design-cloud/claude/lufy-store-cinematic-ad-2w7lpb/product-images/assets/"

# slug, salla category id, display name, image, sort, active
api_cats = {c["url"].rsplit("/c", 1)[1]: c for c in J("cats.json")["data"]}
CATS = [
    ("lufy-tech", "2079984017", "الخدمات التقنية | LUFY TECH", 99, True),
    ("hulk", "576095672", "اشتراكات هولك HULK", 1, True),
    ("alqadi-4k", "2083759289", "اشتراكات القاضي ALQadi 4K", 2, True),
    ("snap-lufy-plus", "835029062", "سناب لوفي بلس", 3, False),
    ("plus-apps", "478408057", "تطبيقات بلس", 4, False),
]
sql, cat_id = [], {}
for slug, sid, name, sort, active in CATS:
    cid = stable("cat:" + sid); cat_id[slug] = cid
    img = api_cats.get(sid, {}).get("image") or (RAW + "tech_main.jpg" if slug == "lufy-tech" else "")
    sql.append(f"INSERT INTO categories (id, parent_id, slug, name_ar, name_en, image_url, sort_order, is_active, legacy_id) VALUES ({q(cid)}, NULL, {q(slug)}, {q(name)}, '', {q(img)}, {sort}, {int(active)}, {q('salla:c' + sid)}) "
               "ON CONFLICT(id) DO UPDATE SET name_ar=excluded.name_ar, image_url=excluded.image_url, sort_order=excluded.sort_order, is_active=excluded.is_active;")

tech = J("c_2079984017.json")["data"][0]
pay = {p["id"]: p for p in J("p1.json")["data"]}
TECH_NAME = "تصميم موقع تعريفي + ربط مع المتاجر + لوحة تحكم"
def tech_desc(n=None):
    if n is None:
        return ("موقع تعريفي احترافي لنشاطك التجاري من LUFY TECH، مربوط مع متجرك الإلكتروني، ومعه لوحة تحكم تدير منها محتوى موقعك بسهولة.\n\n"
                "تشمل الخدمة:\n• تصميم موقع تعريفي احترافي ومتجاوب مع الجوال والكمبيوتر.\n• ربط الموقع مع المتاجر الإلكترونية.\n• لوحة تحكم لإدارة محتوى الموقع.\n\n"
                "السعر وطريقة الدفع:\n• السعر الكامل للخدمة: 3000 ريال.\n• أو على 3 دفعات، كل دفعة 1000 ريال (اطلب منتج «الدفعة الأولى»، ونرسل لك رابط الدفعتين الثانية والثالثة لاحقًا).\n\n"
                "بعد الطلب نتواصل معك لمناقشة متطلبات مشروعك وتفاصيل التنفيذ.\nللاستفسار: واتساب 0577118808.")
    w = ["الأولى", "الثانية", "الثالثة"][n - 1]
    return (f"هذه الدفعة {w} (1000 ريال) من خدمة {TECH_NAME} من LUFY TECH.\n\nالسعر الكامل للخدمة: 3000 ريال، على 3 دفعات (1000 ريال لكل دفعة).\n"
            + ("بعد الدفع نتواصل معك لبدء العمل، ونرسل لك رابط الدفعة الثانية لاحقًا." if n == 1 else "خاصة بالعملاء الذين دفعوا الدفعات السابقة.") + "\nللاستفسار: واتساب 0577118808.")

P = []  # (key, slug, name, price, compare, status, cats, image, desc, ptype, input)
P.append(("salla:143857752", "website-store-integration-dashboard", TECH_NAME, 3000, None, "active", ["lufy-tech"], RAW + "tech_main.jpg", tech_desc(), "service"))
for n, sid in [(1, "1812372316"), (2, "197712222"), (3, "1429791322")]:
    w = ["الأولى", "الثانية", "الثالثة"][n - 1]
    P.append((f"salla:{sid}", f"website-payment-{n}", f"الدفعة {w} — {TECH_NAME}", 1000, None, "hidden", ["lufy-tech"], RAW + f"tech_p{n}.jpg", tech_desc(n), "service"))

SUBCAT = {"hulk": "hulk", "alqadi": "alqadi-4k", "snap": "snap-lufy-plus"}
SLUG = {"hulk_3": "hulk-3-months", "hulk_6": "hulk-6-months", "hulk_12": "hulk-12-months", "alqadi_6": "alqadi-4k-6-months",
        "alqadi_15": "alqadi-4k-15-months", "alqadi_2dev": "alqadi-4k-1-year-2-devices", "snap_plus": "snap-lufy-plus-1-year"}
for s in J("subscriptions-2026-11-16.json"):
    pid = re.search(r"/p(\d+)", s["url"]).group(1)
    cat = SUBCAT[s["id"].split("_")[0]]
    P.append((f"salla:{pid}", SLUG[s["id"]], s["name"], float(s["priceText"]), None, "hidden", [cat], s["image"], s["description"].strip(), "service"))
    if cat in ("hulk", "alqadi-4k"): P[-1] = P[-1][:5] + ("active",) + P[-1][6:]

for i, (key, slug, name, price, comp, status, cats, img, desc, ptype) in enumerate(P):
    pid = stable("product:" + key)
    images = json.dumps([{"url": img, "alt": name}], ensure_ascii=False)
    sql.append("INSERT INTO products (id, type, status, slug, name_ar, description, price_halalas, compare_at_halalas, delivery_mode, images, sort_order, legacy_id, legacy_url, created_at, updated_at) VALUES ("
               f"{q(pid)}, {q(ptype)}, {q(status)}, {q(slug)}, {q(name)}, {q(desc)}, {round(price * 100)}, {'NULL' if comp is None else round(comp * 100)}, 'manual', {q(images)}, {i}, {q(key.split(':')[1])}, {q(key)}, {now}, {now}) "
               "ON CONFLICT(id) DO UPDATE SET name_ar=excluded.name_ar, description=excluded.description, price_halalas=excluded.price_halalas, images=excluded.images, status=excluded.status, updated_at=excluded.updated_at;")
    for c in cats:
        sql.append(f"INSERT OR IGNORE INTO product_categories (product_id, category_id) VALUES ({q(pid)}, {q(cat_id[c])});")

sql.append(f"INSERT INTO coupons (id, code, kind, value, note, is_active, created_at) VALUES ({q(stable('coupon:LUFY10'))}, 'LUFY10', 'percent', 10, 'كود خصم 10% للمتابعين', 1, {now}) ON CONFLICT(code) DO NOTHING;")

theme = {"storeName": {"ar": "لوفي ستور", "en": "LUFY STORE"}, "tagline": "اشتراكات رقمية وخدمات تقنية",
         "logoUrl": "https://cdn.files.salla.network/other/596141193/ffc289ca-b45f-4893-b85e-5ff6a3ebb581-original.jpeg",
         "whatsapp": "966577118808", "fontFamily": "IBM Plex Sans Arabic", "home": {"showTrustStrip": False}, "fontFamily": "IBM Plex Sans Arabic",
         "footerText": "لوفي ستور LUFY STORE متجر للاشتراكات والخدمات الرقمية في السعودية: اشتراكات رقمية، وخدمات LUFY TECH للمواقع والمتاجر، مع دعم مباشر عبر واتساب وتجربة شراء سهلة وآمنة.",
         "announcement": {"enabled": True, "text": "🎁 كود LUFY10 — خصم 10% على طلبك\n💬 دعم مباشر عبر واتساب 0577118808", "bgColor": "#7C3AED", "textColor": "#FFFFFF", "coupon": "LUFY10"}}
sql.append(f"INSERT INTO settings (key, value, updated_at) VALUES ('theme', {q(json.dumps(theme, ensure_ascii=False))}, {now}) ON CONFLICT(key) DO NOTHING;")
sql.append(f"INSERT INTO audit_log (actor_type, actor_name, action, entity_type, after, created_at) VALUES ('system', 'استيراد لوفي', 'import.lufy_products', 'product', {q(json.dumps({'products': len(P), 'categories': len(CATS)}))}, {now});")
open(os.path.join(D, "import-lufy.sql"), "w", encoding="utf-8").write("\n".join(sql) + "\n")
print(len(CATS), "categories,", len(P), "products")
for p in P: print(f"  {p[5]:6} {p[3]:>7} {p[2]}")
