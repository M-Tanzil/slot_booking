const express = require('express');
const { confirmPayment, getPaymentByBooking } = require('../controllers/paymentController');
const { protect } = require('../middleware/auth');

const router = express.Router();

router.use(protect);

router.post('/:bookingId/confirm', confirmPayment);
router.get('/:bookingId', getPaymentByBooking);

module.exports = router;
