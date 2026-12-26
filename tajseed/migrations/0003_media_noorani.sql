-- المقاطع المرفوعة، وأصوات بطاقات النورانية
CREATE TABLE media (
  id INTEGER PRIMARY KEY AUTOINCREMENT, key TEXT NOT NULL UNIQUE, name TEXT NOT NULL, type TEXT NOT NULL, ext TEXT NOT NULL, size INTEGER NOT NULL,
  upload_id TEXT, ready INTEGER NOT NULL DEFAULT 0, owner_id INTEGER REFERENCES users(id) ON DELETE SET NULL, created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE cell_media (
  content_id INTEGER NOT NULL REFERENCES content(id) ON DELETE CASCADE, cell TEXT NOT NULL, url TEXT NOT NULL, PRIMARY KEY (content_id, cell)
);
ALTER TABLE content ADD COLUMN captions TEXT NOT NULL DEFAULT '';
UPDATE content SET sort=sort*10 WHERE module='noorani';
INSERT INTO content (module,title,body,data,sort) VALUES
('noorani','الحروف المقطعة','حروف في أوائل السور، يُقرأ كل حرف منها باسمه. استمع إلى معلمك في مقدار المد.','الٓمٓ الٓمٓصٓ الٓر الٓمٓر كٓهيعٓصٓ طه طسٓمٓ طسٓ يسٓ صٓ حمٓ عٓسٓقٓ قٓ نٓ',25),
('noorani','كلمات من القرآن','طبّق ما تعلمته على كلمات من الفاتحة والمعوذات.','بِسۡمِ ٱلرَّحۡمَٰنِ ٱلرَّحِيمِ ٱلۡحَمۡدُ رَبِّ ٱلۡعَٰلَمِينَ مَٰلِكِ يَوۡمِ ٱلدِّينِ إِيَّاكَ نَعۡبُدُ وَإِيَّاكَ نَسۡتَعِينُ ٱهۡدِنَا ٱلصِّرَٰطَ ٱلۡمُسۡتَقِيمَ صِرَٰطَ ٱلَّذِينَ',90);
