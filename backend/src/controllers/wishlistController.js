const Wishlist = require('../models/Wishlist')
const Property = require('../models/Property')

const getWishlist = async (req, res) => {
    try {
        const wishlist = await Wishlist.findOne({
            user: req.user._id
        }).populate('properties')

        res.status(200).json({
            properties: wishlist ? wishlist.properties : []
        })
    } catch (error) {
        res.status(500).json({
            message: 'Failed to fetch wishlist',
            error: error.message
        })
    }
}

const addToWishlist = async (req, res) => {
    try {
        const { propertyId } = req.params

        const property = await Property.findById(propertyId)

        if (!property) {
            return res.status(404).json({
                message: 'Property not found'
            })
        }

        const wishlist = await Wishlist.findOneAndUpdate(
            { user: req.user._id },
            { $addToSet: { properties: propertyId } },
            { new: true, upsert: true }
        ).populate('properties')

        res.status(200).json({
            message: 'Property added to wishlist',
            wishlist
        })
    } catch (error) {
        res.status(500).json({
            message: 'Failed to add property',
            error: error.message
        })
    }
}

const removeFromWishlist = async (req, res) => {
    try {
        const { propertyId } = req.params

        const wishlist = await Wishlist.findOneAndUpdate(
            { user: req.user._id },
            { $pull: { properties: propertyId } },
            { new: true }
        ).populate('properties')

        res.status(200).json({
            message: 'Property removed from wishlist',
            wishlist
        })
    } catch (error) {
        res.status(500).json({
            message: 'Failed to remove property',
            error: error.message
        })
    }
}

module.exports = {
    getWishlist,
    addToWishlist,
    removeFromWishlist
}