-- Match date within a pinned domestic history. ISO dates sort chronologically.
CREATE INDEX IF NOT EXISTS performance_person_day
ON performance_match(snapshot,player,(line->>'date'));
CREATE INDEX IF NOT EXISTS performance_competition_day
ON performance_match(snapshot,season,league,(line->>'date'));
