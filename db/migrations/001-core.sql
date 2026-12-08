CREATE TABLE roles (
  name text PRIMARY KEY CHECK (name IN ('student','teacher','admin'))
);
INSERT INTO roles VALUES ('student'),('teacher'),('admin');
CREATE TABLE users (
  id text PRIMARY KEY DEFAULT gen_random_uuid()::text,
  name text NOT NULL,
  email text NOT NULL UNIQUE CHECK(email=lower(trim(email))),
  password_hash text NOT NULL,
  role text NOT NULL DEFAULT 'student' REFERENCES roles(name),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE profiles (
  user_id text PRIMARY KEY REFERENCES users ON DELETE CASCADE,
  preferred_language text NOT NULL DEFAULT 'Java',
  daily_minutes integer NOT NULL DEFAULT 30 CHECK(daily_minutes BETWEEN 1 AND 1440),
  leetcode_url text,
  skill_level text NOT NULL DEFAULT 'Foundations',
  goal text NOT NULL DEFAULT 'Implement DSA solutions independently and prepare for interviews'
);
CREATE FUNCTION create_learner_profile() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  INSERT INTO profiles(user_id) VALUES(NEW.id);
  RETURN NEW;
END;
$$;
CREATE TRIGGER create_profile AFTER INSERT ON users FOR EACH ROW EXECUTE FUNCTION create_learner_profile();
CREATE TABLE auth_sessions (
  token_hash text PRIMARY KEY,
  user_id text NOT NULL REFERENCES users ON DELETE CASCADE,
  expires_at timestamptz NOT NULL
);
CREATE INDEX auth_sessions_user ON auth_sessions(user_id);
CREATE INDEX auth_sessions_expiry ON auth_sessions(expires_at);
CREATE TABLE auth_limits (key text PRIMARY KEY, hits integer NOT NULL, resets_at timestamptz NOT NULL);
CREATE TABLE audit_logs (
  id text PRIMARY KEY DEFAULT gen_random_uuid()::text,
  actor_id text REFERENCES users ON DELETE SET NULL,
  action text NOT NULL,
  entity_type text NOT NULL,
  entity_id text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX audit_time ON audit_logs(created_at DESC);
CREATE TABLE topics (
  id text PRIMARY KEY DEFAULT gen_random_uuid()::text, slug text UNIQUE NOT NULL,
  title text NOT NULL, description text NOT NULL DEFAULT ''
);
CREATE TABLE topic_prerequisites (
  topic_id text REFERENCES topics ON DELETE CASCADE, prerequisite_id text REFERENCES topics ON DELETE CASCADE,
  PRIMARY KEY(topic_id, prerequisite_id), CHECK(topic_id <> prerequisite_id)
);
CREATE TABLE lessons (
  id text PRIMARY KEY DEFAULT gen_random_uuid()::text, topic_id text REFERENCES topics ON DELETE CASCADE NOT NULL,
  title text NOT NULL, body text NOT NULL, position integer NOT NULL DEFAULT 0, UNIQUE(topic_id,position)
);
CREATE TABLE roadmaps (
  id text PRIMARY KEY DEFAULT gen_random_uuid()::text, slug text NOT NULL UNIQUE, title text NOT NULL,
  description text NOT NULL DEFAULT '', source_url text
);
CREATE TABLE roadmap_sections (
  id text PRIMARY KEY DEFAULT gen_random_uuid()::text, roadmap_id text NOT NULL REFERENCES roadmaps ON DELETE CASCADE,
  title text NOT NULL, position integer NOT NULL DEFAULT 0, UNIQUE(roadmap_id,position), UNIQUE(roadmap_id,id)
);
CREATE TABLE problems (
  id text PRIMARY KEY DEFAULT gen_random_uuid()::text, slug text UNIQUE NOT NULL, title text NOT NULL,
  description text NOT NULL DEFAULT '', topic_id text NOT NULL REFERENCES topics,
  difficulty text NOT NULL CHECK(difficulty IN ('Easy','Medium','Hard')),
  kind text NOT NULL DEFAULT 'external' CHECK(kind IN ('original','external')),
  estimated_minutes integer NOT NULL DEFAULT 20 CHECK(estimated_minutes > 0),
  starter_java text NOT NULL DEFAULT '', starter_python text NOT NULL DEFAULT '', starter_cpp text NOT NULL DEFAULT ''
);
CREATE INDEX problems_by_topic ON problems(topic_id,difficulty);
CREATE TABLE problem_sources (
  id text PRIMARY KEY DEFAULT gen_random_uuid()::text, problem_id text NOT NULL REFERENCES problems ON DELETE CASCADE,
  name text NOT NULL, url text NOT NULL, UNIQUE(problem_id,url)
);
CREATE TABLE problem_tags (
  problem_id text REFERENCES problems ON DELETE CASCADE, tag text, PRIMARY KEY(problem_id,tag)
);
CREATE TABLE roadmap_problems (
  roadmap_id text NOT NULL, section_id text NOT NULL, problem_id text NOT NULL REFERENCES problems ON DELETE CASCADE,
  position integer NOT NULL DEFAULT 0, PRIMARY KEY(roadmap_id,problem_id),
  UNIQUE(section_id,position), FOREIGN KEY(roadmap_id,section_id) REFERENCES roadmap_sections(roadmap_id,id) ON DELETE CASCADE
);
CREATE TABLE user_problem_progress (
  user_id text REFERENCES users ON DELETE CASCADE, problem_id text REFERENCES problems ON DELETE CASCADE,
  status text NOT NULL DEFAULT 'not_started' CHECK(status IN ('not_started','attempted','stuck','solved','needs_revision','mastered')),
  verification text NOT NULL DEFAULT 'manual' CHECK(verification IN ('manual','imported','verified')),
  confidence integer CHECK(confidence BETWEEN 1 AND 5), attempts integer NOT NULL DEFAULT 0 CHECK(attempts>=0),
  wrong_attempts integer NOT NULL DEFAULT 0 CHECK(wrong_attempts>=0), hint_count integer NOT NULL DEFAULT 0 CHECK(hint_count>=0),
  completed_at timestamptz, updated_at timestamptz NOT NULL DEFAULT now(), PRIMARY KEY(user_id,problem_id)
);
CREATE INDEX progress_history ON user_problem_progress(user_id,updated_at DESC);
CREATE TABLE code_drafts (
  user_id text REFERENCES users ON DELETE CASCADE, problem_id text REFERENCES problems ON DELETE CASCADE,
  language text NOT NULL, code text NOT NULL, updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY(user_id,problem_id,language)
);
CREATE TABLE user_notes (
  id text PRIMARY KEY DEFAULT gen_random_uuid()::text, user_id text NOT NULL REFERENCES users ON DELETE CASCADE,
  problem_id text REFERENCES problems ON DELETE CASCADE, title text NOT NULL DEFAULT '', body text NOT NULL DEFAULT '',
  updated_at timestamptz NOT NULL DEFAULT now(), UNIQUE(user_id,problem_id)
);
CREATE INDEX notes_by_user ON user_notes(user_id,updated_at DESC);
CREATE TABLE bookmarks (
  user_id text REFERENCES users ON DELETE CASCADE, problem_id text REFERENCES problems ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(), PRIMARY KEY(user_id,problem_id)
);
CREATE VIEW learning_analytics AS
SELECT u.id AS user_id, count(p.problem_id) FILTER (WHERE p.status IN ('solved','mastered')) AS solved,
  count(p.problem_id) FILTER (WHERE p.status IN ('solved','mastered') AND p.verification='verified') AS verified_solved,
  coalesce(sum(p.attempts),0) AS attempts, coalesce(sum(p.hint_count),0) AS hints
FROM users u LEFT JOIN user_problem_progress p ON u.id=p.user_id GROUP BY u.id;
