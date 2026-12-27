-- البث المباشر داخل الحلقة: الصورة تنتقل بين الأجهزة مباشرة، والخادم ينقل بيانات الاتصال فقط
ALTER TABLE live ADD COLUMN cast_info TEXT NOT NULL DEFAULT '';
ALTER TABLE live ADD COLUMN cast_at INTEGER NOT NULL DEFAULT 0;
CREATE TABLE live_rtc (
  live_id INTEGER NOT NULL REFERENCES live(id) ON DELETE CASCADE, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  cast_id TEXT NOT NULL, oid TEXT NOT NULL, offer TEXT NOT NULL, answer TEXT NOT NULL DEFAULT '', cam INTEGER NOT NULL DEFAULT 0, mic INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (live_id, user_id)
);
