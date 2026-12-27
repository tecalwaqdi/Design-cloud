-- المنصة لفئتين فقط: صم وبكم، وضعيف السمع وضعيف البصر
INSERT INTO needs (key,label,description,icon,modules,features,sort,enabled) VALUES ('lowsense','ضعيف السمع وضعيف البصر','صوت أوضح، وخط أكبر، وصفحة تُقرأ لك.','ear','["tilawah","hifz","recite","noorani","enrich","live","achievements","suggestions"]','["audio","clarity","bigText","narration","voice","articulation","flash","haptics"]',2,1);
UPDATE needs SET label='صم وبكم',description='كل شيء بالإشارة والصورة واللمس، دون صوت.',icon='hand',sort=1,enabled=1,modules='["tilawah","hifz","recite","noorani","enrich","live","achievements","suggestions"]',features='["sign","aac","articulation","flash","haptics"]' WHERE key='deafmute';
UPDATE users SET need=CASE WHEN need IN ('deaf','mute','deafmute') THEN 'deafmute' ELSE 'lowsense' END WHERE role='student';
UPDATE users SET need='none' WHERE role!='student';
UPDATE content SET needs=(SELECT json_group_array(k) FROM (SELECT DISTINCT CASE WHEN value IN ('deaf','mute','deafmute') THEN 'deafmute' ELSE 'lowsense' END k FROM json_each(content.needs))) WHERE needs!='[]';
UPDATE tasks SET needs=(SELECT json_group_array(k) FROM (SELECT DISTINCT CASE WHEN value IN ('deaf','mute','deafmute') THEN 'deafmute' ELSE 'lowsense' END k FROM json_each(tasks.needs))) WHERE needs!='[]';
UPDATE tasks SET needs='["lowsense"]' WHERE event_type='voice';
UPDATE announcements SET needs=(SELECT json_group_array(k) FROM (SELECT DISTINCT CASE WHEN value IN ('deaf','mute','deafmute') THEN 'deafmute' ELSE 'lowsense' END k FROM json_each(announcements.needs))) WHERE needs!='[]';
DELETE FROM needs WHERE key NOT IN ('deafmute','lowsense');
UPDATE settings SET value='#C8281A' WHERE key='color' AND upper(value)='#0B7A75';
UPDATE settings SET value='القرآن تراه وتلمسه' WHERE key='slogan' AND value='القرآن بالطريقة التي تناسبك';
