-- التحفيز: بطاقات تشجيع، ومهام خاصة من المعلم، وشارات أقرب منالًا
CREATE TABLE cheers (
  id INTEGER PRIMARY KEY AUTOINCREMENT, student_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, from_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  kind TEXT NOT NULL, note TEXT NOT NULL DEFAULT '', seen INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX cheers_student ON cheers(student_id, seen);
CREATE TABLE assigned (
  id INTEGER PRIMARY KEY AUTOINCREMENT, student_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, teacher_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  title TEXT NOT NULL, event_type TEXT NOT NULL, target INTEGER NOT NULL DEFAULT 1, points INTEGER NOT NULL DEFAULT 20, done_day TEXT, created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX assigned_student ON assigned(student_id, done_day);
UPDATE settings SET value='#0B7A75' WHERE key='color' AND upper(value)='#22409A';
INSERT INTO tasks (title,event_type,target,points,needs,sort) VALUES ('أنهِ درسًا من النورانية','lesson',1,20,'["deaf","hoh","mute","deafmute","lowvision","none"]',7);
INSERT INTO badges (title,description,metric,threshold,points,sort) VALUES
('ثلاثة أيام','تعلّم ثلاثة أيام متتالية','streak',3,30,1),('عشر آيات','أتقن عشر آيات','ayah',10,50,3),
('المراجع','راجع ثلاثين آية','review',30,50,8),('قارئ السور','اقرأ عشر سور','read',10,50,9),
('صاحب الصوت','درّب صوتك على عشرة حروف','voice',10,60,10),('قاموسي','اعرف عشر كلمات بالإشارة','word',10,60,11),
('المسمّع','نل القبول في خمسة تسميعات','recite',5,80,51),('ألف نقطة','اجمع ألف نقطة','points',1000,100,60);
