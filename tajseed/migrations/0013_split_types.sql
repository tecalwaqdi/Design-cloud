-- كل نوع له واجهته: الصوت والمخارج لمن لا يتكلم، والإشارة والتنبيه بالضوء لمن لا يسمع
UPDATE needs SET features=(SELECT json_group_array(value) FROM json_each(needs.features) WHERE value NOT IN ('audio','clarity','narration','voice','articulation')) WHERE key='deaf';
UPDATE needs SET features=(SELECT json_group_array(value) FROM json_each(needs.features) WHERE value NOT IN ('sign','flash')) WHERE key='mute';
UPDATE tasks SET needs='["mute"]' WHERE event_type IN ('voice','letter');
UPDATE tasks SET needs='["deaf"]' WHERE event_type IN ('sign','word');
UPDATE content SET needs='["deaf"]' WHERE module='fact' AND needs='[]' AND title IN ('لغة الإشارة لغة كاملة','لكل بلد إشاراته','وجهك يتكلم معك','يوم عالمي للغات الإشارة','كيف تنادي من لا يسمع؟','انظر إلى من تكلّمه','الضوء يساعد على الفهم','للحروف إشارات أيضًا');
INSERT INTO content (module,title,body,needs,sort) VALUES
('fact','التواصل أكبر من الكلام','الكتابة والصورة والإيماءة ونظرة العين كلها طرق تقول بها ما تريد.','["mute"]',1),
('fact','لوحتك تتكلم عنك','اكتب عبارتك في لوحة التواصل، ثم اعرضها كبيرة أو دع الجهاز ينطقها.','["mute"]',2),
('fact','خذ وقتك','من حقك أن تكمل رسالتك على مهلك. قل لمن أمامك: انتظرني قليلًا.','["mute"]',3),
('fact','احفظ عباراتك','العبارة التي تحتاجها كل يوم احفظها، فتجدها بلمسة واحدة.','["mute"]',4),
('fact','النفَس قبل الصوت','نفَس هادئ وعميق قبل التمرين يريح صوتك. وإن تعبت فتوقف.','["mute"]',5),
('fact','الاستماع تعلّم','استمع إلى الآية مرات قبل أن تحفظها، وتابع الكلمات بعينك.','["mute"]',6);
