-- التسميع المصوّر، وقاموس الإشارة (content.module='dict')، وحساب ولي الأمر
CREATE TABLE recitations (
  id INTEGER PRIMARY KEY AUTOINCREMENT, student_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  surah INTEGER NOT NULL, from_ayah INTEGER NOT NULL, to_ayah INTEGER NOT NULL, url TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new','ok','again')), reply TEXT NOT NULL DEFAULT '', reply_url TEXT NOT NULL DEFAULT '',
  marks TEXT NOT NULL DEFAULT '[]', reviewer_id INTEGER REFERENCES users(id) ON DELETE SET NULL, reviewed_at TEXT, seen INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX recitations_student ON recitations(student_id, id);
CREATE INDEX recitations_status ON recitations(status);
-- مقاطع التسميع خاصة: لا يفتحها إلا الطالب ومعلمه وولي أمره والإدارة
ALTER TABLE media ADD COLUMN private INTEGER NOT NULL DEFAULT 0;
CREATE TABLE guardians (
  parent_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, student_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at TEXT NOT NULL DEFAULT (datetime('now')), PRIMARY KEY (parent_id, student_id)
);
CREATE INDEX guardians_student ON guardians(student_id);
CREATE TABLE link_codes (student_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE, code TEXT NOT NULL UNIQUE, expires_at INTEGER NOT NULL);
UPDATE needs SET modules=json_insert(modules,'$[#]','recite');
INSERT INTO settings (key,value) VALUES ('pt_recite','20'),('pt_word','5');
INSERT INTO badges (title,description,metric,threshold,points,sort) VALUES ('أول تسميع','قبل معلمك أول تسميع لك','recite',1,20,50);
