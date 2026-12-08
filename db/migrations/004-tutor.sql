CREATE TABLE study_plans (
  id text PRIMARY KEY DEFAULT gen_random_uuid()::text,
  user_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  period text NOT NULL CHECK (period IN ('daily','weekly')),
  target integer NOT NULL CHECK (target BETWEEN 1 AND 100),
  UNIQUE(user_id,period)
);
CREATE TABLE study_tasks (
  id text PRIMARY KEY DEFAULT gen_random_uuid()::text,
  user_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title text NOT NULL CHECK (length(title) BETWEEN 1 AND 180),
  due_at timestamptz NOT NULL,
  completed_at timestamptz,
  problem_id text REFERENCES problems(id) ON DELETE SET NULL,
  kind text NOT NULL DEFAULT 'practice' CHECK(kind IN ('practice','exam','interview','review'))
);
CREATE INDEX study_tasks_owner_due ON study_tasks(user_id,due_at);
CREATE TABLE revision_schedules (
  user_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  problem_id text NOT NULL REFERENCES problems(id) ON DELETE CASCADE,
  due_at timestamptz NOT NULL DEFAULT now(), review_count integer NOT NULL DEFAULT 0,
  PRIMARY KEY(user_id,problem_id)
);
CREATE TABLE revision_reviews (
  id text PRIMARY KEY DEFAULT gen_random_uuid()::text,
  user_id text NOT NULL,
  problem_id text NOT NULL,
  rating integer NOT NULL CHECK (rating BETWEEN 1 AND 5),
  created_at timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY(user_id,problem_id) REFERENCES revision_schedules(user_id,problem_id) ON DELETE CASCADE
);
CREATE TABLE tutor_conversations (
  id text PRIMARY KEY DEFAULT gen_random_uuid()::text,
  user_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  coach text NOT NULL,
  context_slug text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(user_id,coach,context_slug)
);
CREATE TABLE tutor_messages (
  id text PRIMARY KEY DEFAULT gen_random_uuid()::text,
  conversation_id text NOT NULL REFERENCES tutor_conversations(id) ON DELETE CASCADE,
  role text NOT NULL CHECK(role IN ('user','assistant')),
  content text NOT NULL, origin text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT clock_timestamp()
);
CREATE INDEX tutor_history ON tutor_messages(conversation_id,created_at);
CREATE TABLE ai_usage (
  id text PRIMARY KEY DEFAULT gen_random_uuid()::text,
  user_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(), mode text NOT NULL, model text NOT NULL,
  input_tokens integer, output_tokens integer, estimated_cost_usd numeric(14,8),
  status text NOT NULL CHECK(status IN ('reserved','completed','failed'))
);
CREATE INDEX ai_usage_owner_created ON ai_usage(user_id,created_at);
CREATE TABLE notification_preferences (
  user_id text PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  in_app boolean NOT NULL DEFAULT true
);
CREATE TABLE interview_sessions (
  id text PRIMARY KEY DEFAULT gen_random_uuid()::text,
  user_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  problem_id text NOT NULL REFERENCES problems(id),
  started_at timestamptz NOT NULL DEFAULT now(), due_at timestamptz NOT NULL,
  finished_at timestamptz, reasoning text, complexity text, edge_cases text
);
CREATE UNIQUE INDEX one_active_interview ON interview_sessions(user_id) WHERE finished_at IS NULL;
