const express = require('express')

const {
    createBooking,
    createPaymentOrder,
    verifyPayment,
    getMyBookings,
    getHostBookings,
    cancelBooking
} = require('../controllers/bookingController')

const protect = require('../middleware/authMiddleware')

const router = express.Router()

router.post('/', protect, createBooking)
router.post('/create-order', protect, createPaymentOrder)
router.get('/my-bookings', protect, getMyBookings)
router.patch('/:id/cancel', protect, cancelBooking)
router.post('/verify-payment', protect, verifyPayment)
router.get('/host-bookings', protect, getHostBookings)

module.exports = router