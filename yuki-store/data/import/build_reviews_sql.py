"""Salla store-reviews export (CSV) → idempotent D1 SQL. Phones/emails are NOT imported (not needed, private)."""
import csv, json, re, sys, time, uuid, hashlib, datetime

rows = list(csv.DictReader(open(sys.argv[1], encoding="utf-8-sig")))
products = {p["name"].strip(): p["sallaId"] for p in json.load(open("salla-products-all.json", encoding="utf-8"))}
q = lambda v: "NULL" if v is None else "'" + str(v).replace("'", "''") + "'"
stable = lambda k: str(uuid.UUID(hashlib.md5(k.encode()).hexdigest()))

def clean_name(n):
    n = re.sub(r"\s*-\s*$", "", n.strip())
    w = n.split()
    if len(w) % 2 == 0 and w[: len(w) // 2] == w[len(w) // 2 :]:  # "محمد سعد محمد سعد" → once
        n = " ".join(w[: len(w) // 2])
    return n or "عميل"

sql, report = [], {"store": 0, "product": 0, "unmatched": []}
for r in rows:
    order = r["رقم الطلب"].lstrip("#").strip()
    when = int(datetime.datetime.strptime(r["تاريخ التقييم"], "%Y-%m-%d").replace(hour=12).timestamp() * 1000)
    status = "published" if r["حالة النشر"].strip() == "موافق عليه" else "hidden"
    author, rating, body = clean_name(r["اسم العميل"]), int(r["تقييم"]), r["محتوى التقييم"].strip()
    ext = f"store:{order}"
    sql.append(
        "INSERT INTO reviews (id, product_id, author_name, rating, body, is_verified, status, source, legacy_id, created_at) "
        f"SELECT {q(stable(ext))}, NULL, {q(author)}, {rating}, {q(body)}, 1, {q(status)}, 'salla_import', {q(ext)}, {when} "
        f"WHERE NOT EXISTS (SELECT 1 FROM reviews WHERE source='salla_import' AND legacy_id={q(ext)});"
    )
    report["store"] += 1
    other = r["تقييمات أخرى"].strip()
    if other:
        m = re.match(r"^(.*\S)\s+([1-5])$", other)
        name, prating = (m.group(1).strip(), int(m.group(2))) if m else (other, None)
        sid = products.get(name)
        if not sid or not prating:
            report["unmatched"].append(other)
            continue
        ext_p = f"product:{order}:{sid}"
        sql.append(
            "INSERT INTO reviews (id, product_id, author_name, rating, body, is_verified, status, source, legacy_id, created_at) "
            f"SELECT {q(stable(ext_p))}, p.id, {q(author)}, {prating}, {q(body)}, 1, {q(status)}, 'salla_import', {q(ext_p)}, {when} FROM products p "
            f"WHERE p.legacy_id={q(sid)} AND NOT EXISTS (SELECT 1 FROM reviews WHERE source='salla_import' AND legacy_id={q(ext_p)});"
        )
        report["product"] += 1

# refresh cached product ratings
sql.append("UPDATE products SET rating_avg_x100 = coalesce((SELECT round(avg(rating)*100) FROM reviews r WHERE r.product_id=products.id AND r.status='published'),0), rating_count = (SELECT count(*) FROM reviews r WHERE r.product_id=products.id AND r.status='published');")
sql.append(f"INSERT INTO audit_log (actor_type, actor_name, action, entity_type, after, created_at) VALUES ('system', 'استيراد سلة', 'review.import', 'review', {q(json.dumps(report, ensure_ascii=False))}, {int(time.time()*1000)});")
open("import-reviews.sql", "w", encoding="utf-8").write("\n".join(sql) + "\n")
print(json.dumps(report, ensure_ascii=False))
