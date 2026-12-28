-- سرعة: لا تُعاد قراءة سجل الطالب كاملًا مع كل ضغطة
CREATE INDEX events_user_day ON events(user_id, day);
-- مجموع كل نوع لكل طالب، تحدّثه القاعدة نفسها
CREATE TABLE event_totals (
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type TEXT NOT NULL, n INTEGER NOT NULL, points INTEGER NOT NULL,
  PRIMARY KEY (user_id, type)
) WITHOUT ROWID;
INSERT INTO event_totals SELECT user_id, type, COUNT(*), SUM(points) FROM events GROUP BY user_id, type;
CREATE TRIGGER events_add AFTER INSERT ON events BEGIN
  INSERT INTO event_totals VALUES (NEW.user_id, NEW.type, 1, NEW.points) ON CONFLICT DO UPDATE SET n = n + 1, points = points + excluded.points;
END;
CREATE TRIGGER events_del AFTER DELETE ON events BEGIN
  UPDATE event_totals SET n = n - 1, points = points - OLD.points WHERE user_id = OLD.user_id AND type = OLD.type;
END;
