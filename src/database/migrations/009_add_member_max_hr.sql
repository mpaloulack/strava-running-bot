-- Migration 009: Add max heart rate to members
-- Neither provider integration gives us this value, so members enter it
-- themselves (/maxhr). NULL means "not set": the leaderboard then shows no
-- heart-rate figure for that member, which makes the display opt-in.
ALTER TABLE members ADD COLUMN max_hr INTEGER;
