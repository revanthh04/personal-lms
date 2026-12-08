CREATE TABLE study_intervals (
  id text PRIMARY KEY DEFAULT gen_random_uuid()::text,
  user_id text NOT NULL REFERENCES users ON DELETE CASCADE,
  problem_id text NOT NULL REFERENCES problems ON DELETE CASCADE,
  started_at timestamptz NOT NULL DEFAULT now(),
  ended_at timestamptz,
  seconds integer NOT NULL DEFAULT 0 CHECK(seconds BETWEEN 0 AND 7200)
);
CREATE UNIQUE INDEX study_interval_active ON study_intervals(user_id) WHERE ended_at IS NULL;
