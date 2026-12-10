
-- Library Management System - Supabase PostgreSQL Schema

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- USERS TABLE
CREATE TABLE IF NOT EXISTS public.users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'student'
        CHECK (role IN ('student', 'admin')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_users_email
ON public.users(email);

CREATE INDEX IF NOT EXISTS idx_users_role
ON public.users(role);


-- BOOKS TABLE
CREATE TABLE IF NOT EXISTS public.books (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title TEXT NOT NULL,
    author TEXT NOT NULL,
    isbn TEXT UNIQUE,
    category TEXT,
    total_copies INTEGER NOT NULL DEFAULT 1
        CHECK (total_copies >= 1),
    available_copies INTEGER NOT NULL DEFAULT 1
        CHECK (available_copies >= 0),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT available_lte_total
        CHECK (available_copies <= total_copies)
);

CREATE INDEX IF NOT EXISTS idx_books_title
ON public.books(title);

CREATE INDEX IF NOT EXISTS idx_books_author
ON public.books(author);

CREATE INDEX IF NOT EXISTS idx_books_isbn
ON public.books(isbn);

CREATE INDEX IF NOT EXISTS idx_books_category
ON public.books(category);


-- UPDATE BOOK TIMESTAMP
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS books_updated_at ON public.books;

CREATE TRIGGER books_updated_at
BEFORE UPDATE ON public.books
FOR EACH ROW
EXECUTE FUNCTION public.set_updated_at();


-- BORROWINGS TABLE
CREATE TABLE IF NOT EXISTS public.borrowings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL
        REFERENCES public.users(id) ON DELETE CASCADE,
    book_id UUID NOT NULL
        REFERENCES public.books(id) ON DELETE RESTRICT,
    borrowed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    due_date TIMESTAMPTZ NOT NULL,
    returned_at TIMESTAMPTZ,
    status TEXT NOT NULL DEFAULT 'borrowed'
        CHECK (status IN ('borrowed', 'returned', 'overdue'))
);

CREATE INDEX IF NOT EXISTS idx_borrowings_user
ON public.borrowings(user_id);

CREATE INDEX IF NOT EXISTS idx_borrowings_book
ON public.borrowings(book_id);

CREATE INDEX IF NOT EXISTS idx_borrowings_status
ON public.borrowings(status);

CREATE UNIQUE INDEX IF NOT EXISTS idx_active_borrow_unique
ON public.borrowings(user_id, book_id)
WHERE status = 'borrowed';


-- SAFE BORROW BOOK FUNCTION
CREATE OR REPLACE FUNCTION public.borrow_book(
    p_user_id UUID,
    p_book_id UUID,
    p_due_days INTEGER DEFAULT 14
)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_available INTEGER;
    v_borrowing_id UUID;
    v_due_date TIMESTAMPTZ;
BEGIN
    IF p_due_days < 1 THEN
        RETURN json_build_object(
            'success', false,
            'message', 'Due days must be at least 1'
        );
    END IF;

    SELECT available_copies
    INTO v_available
    FROM public.books
    WHERE id = p_book_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RETURN json_build_object(
            'success', false,
            'message', 'Book not found'
        );
    END IF;

    IF v_available < 1 THEN
        RETURN json_build_object(
            'success', false,
            'message', 'Book is currently not available'
        );
    END IF;

    IF EXISTS (
        SELECT 1
        FROM public.borrowings
        WHERE user_id = p_user_id
          AND book_id = p_book_id
          AND status = 'borrowed'
    ) THEN
        RETURN json_build_object(
            'success', false,
            'message', 'You have already borrowed this book'
        );
    END IF;

    v_due_date := NOW() + make_interval(days => p_due_days);

    UPDATE public.books
    SET available_copies = available_copies - 1
    WHERE id = p_book_id;

    INSERT INTO public.borrowings (
        user_id,
        book_id,
        due_date,
        status
    )
    VALUES (
        p_user_id,
        p_book_id,
        v_due_date,
        'borrowed'
    )
    RETURNING id INTO v_borrowing_id;

    RETURN json_build_object(
        'success', true,
        'message', 'Book borrowed successfully',
        'borrowing_id', v_borrowing_id,
        'due_date', v_due_date
    );
END;
$$;


-- SAFE RETURN BOOK FUNCTION
CREATE OR REPLACE FUNCTION public.return_book(
    p_borrowing_id UUID,
    p_requester_id UUID,
    p_requester_role TEXT
)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_borrowing RECORD;
BEGIN
    SELECT *
    INTO v_borrowing
    FROM public.borrowings
    WHERE id = p_borrowing_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RETURN json_build_object(
            'success', false,
            'message', 'Borrowing record not found'
        );
    END IF;

    IF v_borrowing.user_id <> p_requester_id
       AND p_requester_role <> 'admin' THEN
        RETURN json_build_object(
            'success', false,
            'message', 'Not authorized to return this book'
        );
    END IF;

    IF v_borrowing.status = 'returned' THEN
        RETURN json_build_object(
            'success', false,
            'message', 'Book has already been returned'
        );
    END IF;

    UPDATE public.borrowings
    SET status = 'returned',
        returned_at = NOW()
    WHERE id = p_borrowing_id;

    UPDATE public.books
    SET available_copies = LEAST(
        available_copies + 1,
        total_copies
    )
    WHERE id = v_borrowing.book_id;

    RETURN json_build_object(
        'success', true,
        'message', 'Book returned successfully',
        'borrowing_id', p_borrowing_id
    );
END;
$$;


-- ENABLE ROW LEVEL SECURITY
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.books ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.borrowings ENABLE ROW LEVEL SECURITY;


-- RESTRICT DIRECT ACCESS
DROP POLICY IF EXISTS deny_all_users ON public.users;
DROP POLICY IF EXISTS deny_all_books ON public.books;
DROP POLICY IF EXISTS deny_all_borrowings ON public.borrowings;

CREATE POLICY deny_all_users
ON public.users
FOR ALL TO anon, authenticated
USING (false)
WITH CHECK (false);

CREATE POLICY deny_all_books
ON public.books
FOR ALL TO anon, authenticated
USING (false)
WITH CHECK (false);

CREATE POLICY deny_all_borrowings
ON public.borrowings
FOR ALL TO anon, authenticated
USING (false)
WITH CHECK (false);


-- RESTRICT FUNCTION EXECUTION
REVOKE EXECUTE ON FUNCTION public.borrow_book(UUID, UUID, INTEGER)
FROM PUBLIC, anon, authenticated;

REVOKE EXECUTE ON FUNCTION public.return_book(UUID, UUID, TEXT)
FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.borrow_book(UUID, UUID, INTEGER)
TO service_role;

GRANT EXECUTE ON FUNCTION public.return_book(UUID, UUID, TEXT)
TO service_role;


-- RELOAD SUPABASE API SCHEMA CACHE
NOTIFY pgrst, 'reload schema';
