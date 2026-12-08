ALTER TABLE question_authors DROP CONSTRAINT question_authors_teacher_id_fkey;
ALTER TABLE question_authors ADD CONSTRAINT question_authors_teacher_id_fkey
 FOREIGN KEY(teacher_id) REFERENCES users(id) ON DELETE RESTRICT;
