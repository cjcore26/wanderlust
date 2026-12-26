const mongoose = require('mongoose')
const Review = require('../models/Review')
const Property = require('../models/Property')

const updatePropertyRating = async (propertyId) => {
    const result = await Review.aggregate([
        {
            $match: {
                property: new mongoose.Types.ObjectId(propertyId)
            }
        },
        {
            $group: {
                _id: '$property',
                averageRating: { $avg: '$rating' },
                totalReviews: { $sum: 1 }
            }
        }
    ])

    await Property.findByIdAndUpdate(propertyId, {
        rating: result.length
            ? Number(result[0].averageRating.toFixed(1))
            : 0,
        numReviews: result.length
            ? result[0].totalReviews
            : 0
    })
}

const createReview = async (req, res) => {
    try {
        const { rating, comment } = req.body
        const { propertyId } = req.params

        if (!rating || !comment || !comment.trim()) {
            return res.status(400).json({
                message: 'Rating and comment are required'
            })
        }

        if (
            !Number.isInteger(Number(rating)) ||
            Number(rating) < 1 ||
            Number(rating) > 5
        ) {
            return res.status(400).json({
                message: 'Rating must be between 1 and 5'
            })
        }

        const property = await Property.findById(propertyId)

        if (!property) {
            return res.status(404).json({
                message: 'Property not found'
            })
        }

        const review = await Review.create({
            property: propertyId,
            user: req.user._id,
            rating: Number(rating),
            comment: comment.trim()
        })

        await updatePropertyRating(propertyId)

        res.status(201).json({
            message: 'Review submitted successfully',
            review
        })
    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({
                message: 'You have already reviewed this property'
            })
        }

        res.status(500).json({
            message: 'Failed to submit review',
            error: error.message
        })
    }
}

const getPropertyReviews = async (req, res) => {
    try {
        const reviews = await Review.find({
            property: req.params.propertyId
        })
            .populate('user', 'name')
            .sort({ createdAt: -1 })

        res.status(200).json({
            count: reviews.length,
            reviews
        })
    } catch (error) {
        res.status(500).json({
            message: 'Failed to fetch reviews',
            error: error.message
        })
    }
}

const deleteReview = async (req, res) => {
    try {
        const review = await Review.findById(req.params.id)

        if (!review) {
            return res.status(404).json({
                message: 'Review not found'
            })
        }

        if (review.user.toString() !== req.user._id.toString()) {
            return res.status(403).json({
                message: 'You cannot delete this review'
            })
        }

        const propertyId = review.property

        await review.deleteOne()

        await updatePropertyRating(propertyId)

        res.status(200).json({
            message: 'Review deleted successfully'
        })
    } catch (error) {
        res.status(500).json({
            message: 'Failed to delete review',
            error: error.message
        })
    }
}

module.exports = {
    createReview,
    getPropertyReviews,
    deleteReview
}