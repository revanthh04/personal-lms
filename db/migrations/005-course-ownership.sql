-- Retain learners' submissions when an instructor closes their own account.
ALTER TABLE courses DROP CONSTRAINT courses_teacher_id_fkey;
ALTER TABLE courses ADD CONSTRAINT courses_teacher_id_fkey
  FOREIGN KEY (teacher_id) REFERENCES users(id) ON DELETE RESTRICT;
