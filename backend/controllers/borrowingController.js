const supabase = require('../config/supabase');

// @desc    Borrow a book (uses DB function for concurrency safety)
// @route   POST /api/borrowings
// @access  Private (Student / Admin)
const borrowBook = async (req, res, next) => {
  try {
    const { bookId } = req.body;

    if (!bookId) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a book ID',
      });
    }

    // Call the PostgreSQL function (handles locking + checks)
    const { data, error } = await supabase.rpc('borrow_book', {
      p_user_id: req.user.id,
      p_book_id: bookId,
      p_due_days: 14,
    });

    if (error) {
      console.error('Borrow RPC error:', error);
      return res.status(400).json({
        success: false,
        message: error.message || 'Failed to borrow book',
      });
    }

    // data is the JSON returned by the function
    if (!data || data.success === false) {
      return res.status(400).json({
        success: false,
        message: data?.message || 'Failed to borrow book',
      });
    }

    // Fetch full borrowing record with joins for response
    const { data: borrowing, error: fetchError } = await supabase
      .from('borrowings')
      .select(`
        id,
        borrowed_at,
        due_date,
        returned_at,
        status,
        book:books ( id, title, author, isbn, category ),
        user:users ( id, name, email )
      `)
      .eq('id', data.borrowing_id)
      .single();

    if (fetchError) {
      // Borrow succeeded but join fetch failed – still return success
      return res.status(201).json({
        success: true,
        message: data.message,
        data: { id: data.borrowing_id, due_date: data.due_date },
      });
    }

    res.status(201).json({
      success: true,
      message: data.message,
      data: borrowing,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get my borrowing history
// @route   GET /api/borrowings/my
// @access  Private
const getMyBorrowings = async (req, res, next) => {
  try {
    const { data: borrowings, error } = await supabase
      .from('borrowings')
      .select(`
        id,
        borrowed_at,
        due_date,
        returned_at,
        status,
        book:books ( id, title, author, isbn, category )
      `)
      .eq('user_id', req.user.id)
      .order('borrowed_at', { ascending: false });

    if (error) {
      return res.status(400).json({ success: false, message: error.message });
    }

    res.status(200).json({
      success: true,
      count: borrowings.length,
      data: borrowings,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all borrowings (Admin)
// @route   GET /api/borrowings
// @access  Private/Admin
const getAllBorrowings = async (req, res, next) => {
  try {
    const { status } = req.query;

    let query = supabase
      .from('borrowings')
      .select(`
        id,
        borrowed_at,
        due_date,
        returned_at,
        status,
        book:books ( id, title, author, isbn ),
        user:users ( id, name, email )
      `)
      .order('borrowed_at', { ascending: false });

    if (status) {
      query = query.eq('status', status);
    }

    const { data: borrowings, error } = await query;

    if (error) {
      return res.status(400).json({ success: false, message: error.message });
    }

    res.status(200).json({
      success: true,
      count: borrowings.length,
      data: borrowings,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Return a book (uses DB function)
// @route   PATCH /api/borrowings/:id/return
// @access  Private
const returnBook = async (req, res, next) => {
  try {
    const { data, error } = await supabase.rpc('return_book', {
      p_borrowing_id: req.params.id,
      p_requester_id: req.user.id,
      p_requester_role: req.user.role,
    });

    if (error) {
      console.error('Return RPC error:', error);
      return res.status(400).json({
        success: false,
        message: error.message || 'Failed to return book',
      });
    }

    if (!data || data.success === false) {
      const status =
        data?.message?.includes('not found') ? 404 :
        data?.message?.includes('authorized') ? 403 : 400;

      return res.status(status).json({
        success: false,
        message: data?.message || 'Failed to return book',
      });
    }

    // Fetch updated record
    const { data: borrowing, error: fetchError } = await supabase
      .from('borrowings')
      .select(`
        id,
        borrowed_at,
        due_date,
        returned_at,
        status,
        book:books ( id, title, author, isbn ),
        user:users ( id, name, email )
      `)
      .eq('id', req.params.id)
      .single();

    res.status(200).json({
      success: true,
      message: data.message,
      data: fetchError ? { id: req.params.id } : borrowing,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  borrowBook,
  getMyBorrowings,
  getAllBorrowings,
  returnBook,
};
