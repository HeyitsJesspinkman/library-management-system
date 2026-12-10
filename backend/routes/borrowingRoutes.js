const express = require('express');
const router = express.Router();
const {
  borrowBook,
  getMyBorrowings,
  getAllBorrowings,
  returnBook,
} = require('../controllers/borrowingController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');

// All routes require authentication
router.use(protect);

router.post('/', authorize('student', 'admin'), borrowBook);
router.get('/my', getMyBorrowings);
router.patch('/:id/return', returnBook);

// Admin only
router.get('/', authorize('admin'), getAllBorrowings);

module.exports = router;
