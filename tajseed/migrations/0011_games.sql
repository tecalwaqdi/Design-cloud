-- رحلة النور تُحسب من المهام المنجزة، وتحدي الدقيقة ألعاب لمس قصيرة
CREATE TABLE game_scores (user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, game TEXT NOT NULL, best INTEGER NOT NULL, day TEXT NOT NULL, PRIMARY KEY (user_id, game));
INSERT OR IGNORE INTO settings (key,value) VALUES ('pt_game','10');
INSERT INTO tasks (title,event_type,target,points,needs,sort) VALUES ('العب تحدي الدقيقة','game',1,15,'[]',3);
