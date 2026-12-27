-- أدوات ضعف السمع وصعوبة النطق
ALTER TABLE recitations ADD COLUMN touch TEXT NOT NULL DEFAULT '';
ALTER TABLE recitations ADD COLUMN note TEXT NOT NULL DEFAULT '';
ALTER TABLE live ADD COLUMN caption TEXT NOT NULL DEFAULT '';
ALTER TABLE live_people ADD COLUMN message TEXT NOT NULL DEFAULT '';
CREATE TABLE my_phrases (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, text TEXT NOT NULL, UNIQUE (user_id, text));
-- رأي الطالب في صعوبة نطق كل حرف: 1 سهل، 2 يحتاج تدريبًا، 3 صعب
CREATE TABLE voice_letters (user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, letter TEXT NOT NULL, level INTEGER NOT NULL, day TEXT NOT NULL, PRIMARY KEY (user_id, letter));
UPDATE needs SET features=json_insert(features,'$[#]','clarity') WHERE key='hoh';
UPDATE needs SET features=json_insert(features,'$[#]','voice') WHERE key IN ('hoh','mute');
UPDATE needs SET features=json_insert(features,'$[#]','flash') WHERE key IN ('deaf','hoh','deafmute');
INSERT OR IGNORE INTO settings (key,value) VALUES ('pt_voice','10');
INSERT INTO tasks (title,event_type,target,points,needs,sort) VALUES ('درّب صوتك على حرف','voice',1,15,'["hoh","mute"]',6);
INSERT INTO content (module,title,ref,sort) VALUES
('phrase','أعطني وقتًا لأتكلم','عن كلامي',21),('phrase','كلامي قد لا يكون واضحًا، انتظرني من فضلك','عن كلامي',22),('phrase','سأكتب لك ما أريد','عن كلامي',23),('phrase','اسألني سؤالًا جوابه نعم أو لا','عن كلامي',24),
('phrase','سمعي ضعيف، انظر إليّ وأنت تتكلم','عن سمعي',25),('phrase','اكتبها لي من فضلك','عن سمعي',26),('phrase','المكان مزعج ولا أسمعك جيدًا','عن سمعي',27),('phrase','سماعتي تحتاج بطارية','عن سمعي',28);
