-- Migration 010: record whether an activity is private or hidden on Strava
--
-- The cycling leaderboard leaves those out. `posted` can't tell: it is also 0
-- for activities that were merely too old or too short, and it defaulted to 1
-- for everything stored before migration 008.
--
-- NULL means unknown and is treated as hidden, so nothing leaks before the
-- next /sync fills in the real value. intervals.icu has no such flags.
ALTER TABLE activities ADD COLUMN hidden INTEGER;
UPDATE activities SET hidden = 0 WHERE provider = 'intervals';
UPDATE activities SET hidden = 1 WHERE provider != 'intervals' AND posted = 0;
