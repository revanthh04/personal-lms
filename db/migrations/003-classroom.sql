CREATE TABLE courses (
  id text PRIMARY KEY DEFAULT gen_random_uuid()::text,
  teacher_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title text NOT NULL CHECK(length(title) BETWEEN 1 AND 150),
  description text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX courses_teacher_idx ON courses(teacher_id);
CREATE TABLE cohorts (
  id text PRIMARY KEY DEFAULT gen_random_uuid()::text,
  course_id text NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  name text NOT NULL,
  UNIQUE(course_id,name)
);
CREATE TABLE enrollments (
  cohort_id text NOT NULL REFERENCES cohorts(id) ON DELETE CASCADE,
  user_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  enrolled_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY(cohort_id,user_id)
);
CREATE INDEX enrollments_user_idx ON enrollments(user_id);
CREATE TABLE lesson_folders (
  id text PRIMARY KEY DEFAULT gen_random_uuid()::text,
  course_id text NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  title text NOT NULL,
  UNIQUE(course_id,title), UNIQUE(id,course_id)
);
CREATE TABLE course_lessons (
  id text PRIMARY KEY DEFAULT gen_random_uuid()::text,
  course_id text NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  folder_id text,
  title text NOT NULL,
  body text NOT NULL,
  published_at timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY(folder_id,course_id) REFERENCES lesson_folders(id,course_id) ON DELETE CASCADE
);
CREATE TABLE assignments (
  id text PRIMARY KEY DEFAULT gen_random_uuid()::text,
  cohort_id text NOT NULL REFERENCES cohorts(id) ON DELETE CASCADE,
  problem_id text NOT NULL REFERENCES problems(id) ON DELETE RESTRICT,
  title text NOT NULL, instructions text NOT NULL DEFAULT '',
  due_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX assignments_cohort_idx ON assignments(cohort_id);
CREATE TABLE assignment_submissions (
  id text PRIMARY KEY DEFAULT gen_random_uuid()::text,
  assignment_id text NOT NULL REFERENCES assignments(id) ON DELETE CASCADE,
  user_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  response text NOT NULL, submitted_at timestamptz NOT NULL DEFAULT now(),
  score integer CHECK(score BETWEEN 0 AND 100), feedback text, graded_at timestamptz,
  UNIQUE(assignment_id,user_id)
);
CREATE TABLE assessments (
  id text PRIMARY KEY DEFAULT gen_random_uuid()::text,
  cohort_id text NOT NULL REFERENCES cohorts(id) ON DELETE CASCADE,
  title text NOT NULL, due_at timestamptz NOT NULL,
  duration_minutes integer NOT NULL CHECK(duration_minutes BETWEEN 1 AND 300),
  max_attempts integer NOT NULL CHECK(max_attempts BETWEEN 1 AND 5),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX assessments_cohort_idx ON assessments(cohort_id);
CREATE TABLE assessment_questions (
  assessment_id text NOT NULL REFERENCES assessments(id) ON DELETE CASCADE,
  problem_id text NOT NULL REFERENCES problems(id) ON DELETE RESTRICT,
  position integer NOT NULL,
  PRIMARY KEY(assessment_id,problem_id), UNIQUE(assessment_id,position)
);
CREATE TABLE assessment_attempts (
  id text PRIMARY KEY DEFAULT gen_random_uuid()::text,
  assessment_id text NOT NULL REFERENCES assessments(id) ON DELETE CASCADE,
  user_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  attempt_number integer NOT NULL,
  started_at timestamptz NOT NULL DEFAULT now(), expires_at timestamptz NOT NULL,
  submitted_at timestamptz, score integer CHECK(score BETWEEN 0 AND 100), feedback text,
  UNIQUE(assessment_id,user_id,attempt_number)
);
CREATE TABLE assessment_answers (
  attempt_id text NOT NULL REFERENCES assessment_attempts(id) ON DELETE CASCADE,
  problem_id text NOT NULL REFERENCES problems(id) ON DELETE RESTRICT,
  response text NOT NULL,
  PRIMARY KEY(attempt_id,problem_id)
);
CREATE TABLE question_authors (
  problem_id text PRIMARY KEY REFERENCES problems(id) ON DELETE CASCADE,
  teacher_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE integration_connections (
  id text PRIMARY KEY DEFAULT gen_random_uuid()::text,
  name text NOT NULL, base_url text NOT NULL UNIQUE, enabled boolean NOT NULL DEFAULT true,
  created_by text REFERENCES users(id) ON DELETE SET NULL
);
CREATE TABLE import_jobs (
  id text PRIMARY KEY DEFAULT gen_random_uuid()::text,
  admin_id text REFERENCES users(id) ON DELETE SET NULL,
  roadmap_id text REFERENCES roadmaps(id) ON DELETE SET NULL,
  record_count integer NOT NULL, created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE course_roadmaps (
  course_id text NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  roadmap_id text PRIMARY KEY REFERENCES roadmaps(id) ON DELETE CASCADE
);
INSERT INTO integration_connections(name,base_url) VALUES
  ('LeetCode','https://leetcode.com'),('takeUforward','https://takeuforward.org');
