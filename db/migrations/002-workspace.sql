CREATE TABLE IF NOT EXISTS problem_test_cases (
  id text PRIMARY KEY DEFAULT gen_random_uuid()::text,
  problem_id text NOT NULL REFERENCES problems(id) ON DELETE CASCADE,
  position integer NOT NULL CHECK (position >= 0),
  stdin text NOT NULL CHECK (octet_length(stdin) <= 8192),
  expected_output text NOT NULL CHECK (octet_length(expected_output) <= 8192),
  is_hidden boolean NOT NULL DEFAULT true,
  UNIQUE (problem_id, position)
);
CREATE TABLE IF NOT EXISTS code_submissions (
  id text PRIMARY KEY DEFAULT gen_random_uuid()::text,
  user_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  problem_id text NOT NULL REFERENCES problems(id) ON DELETE CASCADE,
  language text NOT NULL CHECK (language IN ('java','python','cpp')),
  code text NOT NULL CHECK (octet_length(code) <= 32768),
  mode text NOT NULL CHECK (mode IN ('run','evaluate')),
  status text NOT NULL CHECK (status IN ('pending','passed','failed','unavailable')),
  created_at timestamptz NOT NULL DEFAULT now(),
  completed_at timestamptz
);
CREATE INDEX IF NOT EXISTS submissions_by_user_problem ON code_submissions(user_id,problem_id,created_at DESC);
CREATE TABLE IF NOT EXISTS submission_results (
  id text PRIMARY KEY DEFAULT gen_random_uuid()::text,
  submission_id text NOT NULL REFERENCES code_submissions(id) ON DELETE CASCADE,
  case_position integer NOT NULL,
  is_hidden boolean NOT NULL,
  verdict text NOT NULL,
  output text NOT NULL DEFAULT '',
  UNIQUE(submission_id,case_position),
  CHECK (NOT is_hidden OR output = '')
);
CREATE TABLE IF NOT EXISTS workspace_run_quota (
  user_id text PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  window_start timestamptz NOT NULL,
  used integer NOT NULL
);
