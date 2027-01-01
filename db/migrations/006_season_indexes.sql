CREATE INDEX IF NOT EXISTS performance_club ON performance_match(snapshot,season,league,club);
CREATE INDEX IF NOT EXISTS performance_person ON performance_match(snapshot,player);
CREATE INDEX IF NOT EXISTS performance_role ON performance_match(snapshot,(line->>'role'));
CREATE INDEX IF NOT EXISTS performance_quality ON performance_match(snapshot,(line->>'state'));
CREATE INDEX IF NOT EXISTS performance_date ON performance_snapshot((metadata->>'observed'));
