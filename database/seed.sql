-- Optional sample data (run AFTER schema.sql and AFTER creating the admin via seed script)
-- This inserts a few books for demonstration. Safe to re-run (uses ON CONFLICT DO NOTHING on ISBN).

INSERT INTO books (title, author, isbn, category, total_copies, available_copies)
VALUES
  ('Harry Potter and the Philosopher''s Stone', 'J.K. Rowling', '9780747532699', 'Fantasy', 5, 5),
  ('The Hobbit', 'J.R.R. Tolkien', '9780547928221', 'Fantasy', 3, 3),
  ('Clean Code', 'Robert C. Martin', '9780132350884', 'Programming', 4, 4),
  ('Introduction to Algorithms', 'Thomas H. Cormen', '9780262033848', 'Computer Science', 2, 2),
  ('To Kill a Mockingbird', 'Harper Lee', '9780061120084', 'Fiction', 3, 3)
ON CONFLICT (isbn) DO NOTHING;
