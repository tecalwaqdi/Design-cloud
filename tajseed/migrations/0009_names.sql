UPDATE needs SET label='أسمع بعيني',description='للطالب الذي لا يسمع: إشارة وصورة ولمس',icon='hand',features='["sign","aac","articulation","flash","haptics"]' WHERE key='deaf';
UPDATE needs SET label='أتكلم بطريقتي',description='للطالب الذي لا يتكلم: استماع وكتابة ولمس',icon='aac',features='["audio","aac","articulation","haptics"]' WHERE key='mute';
UPDATE settings SET value='#10283F' WHERE key='color' AND upper(value)='#C8281A';
UPDATE settings SET value='القرآن أقرب إليك' WHERE key='slogan' AND value='القرآن تراه وتلمسه';
-- تدريب الصوت لم يعد ضمن الأدوات الأساسية، فلا تظهر مهمته ولا شارته
UPDATE tasks SET active=0 WHERE event_type='voice' AND title='درّب صوتك على حرف';
UPDATE badges SET active=0 WHERE title='صاحب الصوت';
