const express = require('express')

const {
    createReview,
    getPropertyReviews,
    deleteReview
} = require('../controllers/reviewController')

const protect = require('../middleware/authMiddleware')

const router = express.Router()

router.get('/:propertyId', getPropertyReviews)
router.post('/:propertyId', protect, createReview)
router.delete('/delete/:id', protect, deleteReview)

module.exports = router