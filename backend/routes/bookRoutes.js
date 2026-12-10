const express = require('express');
const router = express.Router();
const {
  getBooks,
  getBook,
  createBook,
  updateBook,
  updateAvailability,
  deleteBook,
} = require('../controllers/bookController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');

// Public
router.get('/', getBooks);
router.get('/:id', getBook);

// Admin only
router.post('/', protect, authorize('admin'), createBook);
router.put('/:id', protect, authorize('admin'), updateBook);
router.patch('/:id/availability', protect, authorize('admin'), updateAvailability);
router.delete('/:id', protect, authorize('admin'), deleteBook);

module.exports = router;
