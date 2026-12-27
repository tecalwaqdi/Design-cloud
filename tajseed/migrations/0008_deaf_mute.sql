-- نوعان: صم (ومعهم ضعيف السمع) وبكم. وتكبير الخط والتباين متاحان لكل طالب
INSERT INTO needs (key,label,description,icon,modules,features,sort,enabled) SELECT 'deaf','صم','تتعلم بالإشارة والصورة. ولضعيف السمع صوت أقوى.','hand',modules,'["sign","aac","articulation","flash","haptics"]',1,1 FROM needs WHERE key='deafmute';
INSERT INTO needs (key,label,description,icon,modules,features,sort,enabled) SELECT 'mute','بكم','تسمع وتتعلم، وتسمّع باللمس دون كلام.','articulation',modules,'["audio","clarity","aac","voice","articulation","haptics"]',2,1 FROM needs WHERE key='lowsense';
UPDATE users SET prefs=json_set(CASE WHEN json_valid(prefs) THEN prefs ELSE '{}' END,'$.features',json_patch('{"audio":true,"clarity":true,"bigText":true}',coalesce(json_extract(prefs,'$.features'),'{}'))) WHERE need='lowsense';
UPDATE users SET need='deaf' WHERE role='student';
UPDATE content SET needs=(SELECT json_group_array(k) FROM (SELECT DISTINCT CASE value WHEN 'lowsense' THEN 'mute' ELSE 'deaf' END k FROM json_each(content.needs))) WHERE needs!='[]';
UPDATE tasks SET needs=(SELECT json_group_array(k) FROM (SELECT DISTINCT CASE value WHEN 'lowsense' THEN 'mute' ELSE 'deaf' END k FROM json_each(tasks.needs))) WHERE needs!='[]';
UPDATE announcements SET needs=(SELECT json_group_array(k) FROM (SELECT DISTINCT CASE value WHEN 'lowsense' THEN 'mute' ELSE 'deaf' END k FROM json_each(announcements.needs))) WHERE needs!='[]';
DELETE FROM needs WHERE key NOT IN ('deaf','mute');
