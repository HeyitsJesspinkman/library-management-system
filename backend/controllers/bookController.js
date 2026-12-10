const supabase = require('../config/supabase');

// @desc    Get all books (with optional search / filters)
// @route   GET /api/books
// @access  Public
const getBooks = async (req, res, next) => {
  try {
    const { search, category, available } = req.query;

    let query = supabase.from('books').select('*').order('created_at', { ascending: false });

    if (search) {
      // Search title, author or isbn (ilike)
      query = query.or(
        `title.ilike.%${search}%,author.ilike.%${search}%,isbn.ilike.%${search}%`
      );
    }

    if (category) {
      query = query.ilike('category', `%${category}%`);
    }

    if (available === 'true') {
      query = query.gt('available_copies', 0);
    } else if (available === 'false') {
      query = query.eq('available_copies', 0);
    }

    const { data: books, error } = await query;

    if (error) {
      return res.status(400).json({ success: false, message: error.message });
    }

    res.status(200).json({
      success: true,
      count: books.length,
      data: books,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single book
// @route   GET /api/books/:id
// @access  Public
const getBook = async (req, res, next) => {
  try {
    const { data: book, error } = await supabase
      .from('books')
      .select('*')
      .eq('id', req.params.id)
      .maybeSingle();

    if (error) {
      return res.status(400).json({ success: false, message: error.message });
    }

    if (!book) {
      return res.status(404).json({
        success: false,
        message: 'Book not found',
      });
    }

    res.status(200).json({
      success: true,
      data: book,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create a new book
// @route   POST /api/books
// @access  Private/Admin
const createBook = async (req, res, next) => {
  try {
    const { title, author, isbn, category, total_copies } = req.body;

    if (!title || !author) {
      return res.status(400).json({
        success: false,
        message: 'Title and author are required',
      });
    }

    const copies = Number(total_copies) || 1;
    if (copies < 1) {
      return res.status(400).json({
        success: false,
        message: 'Total copies must be at least 1',
      });
    }

    // Check unique ISBN if provided
    if (isbn) {
      const { data: existing } = await supabase
        .from('books')
        .select('id')
        .eq('isbn', isbn.trim())
        .maybeSingle();

      if (existing) {
        return res.status(400).json({
          success: false,
          message: 'A book with this ISBN already exists',
        });
      }
    }

    const { data: book, error } = await supabase
      .from('books')
      .insert({
        title: title.trim(),
        author: author.trim(),
        isbn: isbn ? isbn.trim() : null,
        category: category ? category.trim() : null,
        total_copies: copies,
        available_copies: copies,
      })
      .select('*')
      .single();

    if (error) {
      return res.status(400).json({ success: false, message: error.message });
    }

    res.status(201).json({
      success: true,
      message: 'Book created successfully',
      data: book,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update a book
// @route   PUT /api/books/:id
// @access  Private/Admin
const updateBook = async (req, res, next) => {
  try {
    const { title, author, isbn, category, total_copies } = req.body;

    // Fetch current book
    const { data: current, error: fetchError } = await supabase
      .from('books')
      .select('*')
      .eq('id', req.params.id)
      .maybeSingle();

    if (fetchError) {
      return res.status(400).json({ success: false, message: fetchError.message });
    }

    if (!current) {
      return res.status(404).json({
        success: false,
        message: 'Book not found',
      });
    }

    // ISBN uniqueness check if changing
    if (isbn && isbn.trim() !== current.isbn) {
      const { data: existing } = await supabase
        .from('books')
        .select('id')
        .eq('isbn', isbn.trim())
        .maybeSingle();

      if (existing) {
        return res.status(400).json({
          success: false,
          message: 'A book with this ISBN already exists',
        });
      }
    }

    const updates = {};
    if (title !== undefined) updates.title = title.trim();
    if (author !== undefined) updates.author = author.trim();
    if (isbn !== undefined) updates.isbn = isbn ? isbn.trim() : null;
    if (category !== undefined) updates.category = category ? category.trim() : null;

    if (total_copies !== undefined) {
      const newTotal = Number(total_copies);
      if (newTotal < 1) {
        return res.status(400).json({
          success: false,
          message: 'Total copies must be at least 1',
        });
      }
      const diff = newTotal - current.total_copies;
      updates.total_copies = newTotal;
      updates.available_copies = Math.max(0, current.available_copies + diff);
      // Cap available at new total
      if (updates.available_copies > newTotal) {
        updates.available_copies = newTotal;
      }
    }

    const { data: book, error } = await supabase
      .from('books')
      .update(updates)
      .eq('id', req.params.id)
      .select('*')
      .single();

    if (error) {
      return res.status(400).json({ success: false, message: error.message });
    }

    res.status(200).json({
      success: true,
      message: 'Book updated successfully',
      data: book,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update book availability
// @route   PATCH /api/books/:id/availability
// @access  Private/Admin
const updateAvailability = async (req, res, next) => {
  try {
    const { available_copies } = req.body;

    if (available_copies === undefined || Number(available_copies) < 0) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid number of available copies (>= 0)',
      });
    }

    const { data: current, error: fetchError } = await supabase
      .from('books')
      .select('*')
      .eq('id', req.params.id)
      .maybeSingle();

    if (fetchError) {
      return res.status(400).json({ success: false, message: fetchError.message });
    }

    if (!current) {
      return res.status(404).json({
        success: false,
        message: 'Book not found',
      });
    }

    const avail = Number(available_copies);
    if (avail > current.total_copies) {
      return res.status(400).json({
        success: false,
        message: 'Available copies cannot exceed total copies',
      });
    }

    const { data: book, error } = await supabase
      .from('books')
      .update({ available_copies: avail })
      .eq('id', req.params.id)
      .select('*')
      .single();

    if (error) {
      return res.status(400).json({ success: false, message: error.message });
    }

    res.status(200).json({
      success: true,
      message: 'Book availability updated',
      data: book,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete a book
// @route   DELETE /api/books/:id
// @access  Private/Admin
const deleteBook = async (req, res, next) => {
  try {
    // Check existence first
    const { data: current, error: fetchError } = await supabase
      .from('books')
      .select('id')
      .eq('id', req.params.id)
      .maybeSingle();

    if (fetchError) {
      return res.status(400).json({ success: false, message: fetchError.message });
    }

    if (!current) {
      return res.status(404).json({
        success: false,
        message: 'Book not found',
      });
    }

    const { error } = await supabase
      .from('books')
      .delete()
      .eq('id', req.params.id);

    if (error) {
      // Likely foreign key restriction if active borrowings exist
      return res.status(400).json({
        success: false,
        message: error.message || 'Cannot delete book (may have active borrowings)',
      });
    }

    res.status(200).json({
      success: true,
      message: 'Book deleted successfully',
      data: {},
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getBooks,
  getBook,
  createBook,
  updateBook,
  updateAvailability,
  deleteBook,
};
