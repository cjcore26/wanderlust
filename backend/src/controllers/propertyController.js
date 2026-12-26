const Property = require('../models/property')

// Create Property
const createProperty = async (req, res) => {
    try {
        const {
            title,
            description,
            location,
            price,
            images,
            category,
            guests,
            bedrooms,
            beds,
            bathrooms,
            amenities
        } = req.body

        if (!title || !description || !location || price === undefined) {
            return res.status(400).json({
                message: 'Please provide all required property details'
            })
        }

        const property = await Property.create({
            title,
            description,
            location,
            price,
            images,
            category,
            guests,
            bedrooms,
            beds,
            bathrooms,
            amenities,
            owner: req.user._id
        })

        res.status(201).json({
            message: 'Property created successfully',
            property
        })
    } catch (error) {
        res.status(500).json({
            message: 'Failed to create property',
            error: error.message
        })
    }
}


// Get All Active Properties
const getProperties = async (req, res) => {
    try {
        const properties = await Property.find({
            $or: [
                { isArchived: false },
                { isArchived: { $exists: false } }
            ]
        })
            .populate({
                path: 'owner',
                select: 'name email',
                match: {
                    $or: [
                        { isActive: true },
                        { isActive: { $exists: false } }
                    ]
                }
            })
            .sort({ createdAt: -1 })

        const activeProperties = properties.filter(
            property => property.owner !== null
        )

        res.status(200).json({
            count: activeProperties.length,
            properties: activeProperties
        })
    } catch (error) {
        res.status(500).json({
            message: 'Failed to fetch properties',
            error: error.message
        })
    }
}


// Get My Properties
const getMyProperties = async (req, res) => {
    try {
        const properties = await Property.find({
            owner: req.user._id,
            $or: [
                { isArchived: false },
                { isArchived: { $exists: false } }
            ]
        })
            .populate('owner', 'name email')
            .sort({ createdAt: -1 })

        res.status(200).json({
            count: properties.length,
            properties
        })
    } catch (error) {
        res.status(500).json({
            message: 'Failed to fetch your properties',
            error: error.message
        })
    }
}


// Get Single Property
const getProperty = async (req, res) => {
    try {
        const property = await Property.findOne({
            _id: req.params.id,
            $or: [
                { isArchived: false },
                { isArchived: { $exists: false } }
            ]
        })
            .populate({
                path: 'owner',
                select: 'name email',
                match: {
                    $or: [
                        { isActive: true },
                        { isActive: { $exists: false } }
                    ]
                }
            })

        if (!property || !property.owner) {
            return res.status(404).json({
                message: 'Property not found'
            })
        }

        res.status(200).json({ property })
    } catch (error) {
        res.status(500).json({
            message: 'Failed to fetch property',
            error: error.message
        })
    }
}


// Update Property
const updateProperty = async (req, res) => {
    try {
        const property = await Property.findById(req.params.id)

        if (!property || property.isArchived) {
            return res.status(404).json({
                message: 'Property not found'
            })
        }

        if (property.owner.toString() !== req.user._id.toString()) {
            return res.status(403).json({
                message: 'You cannot update this property'
            })
        }

        const allowedFields = [
            'title',
            'description',
            'location',
            'price',
            'images',
            'category',
            'guests',
            'bedrooms',
            'beds',
            'bathrooms',
            'amenities'
        ]

        allowedFields.forEach(field => {
            if (req.body[field] !== undefined) {
                property[field] = req.body[field]
            }
        })

        await property.save()

        res.status(200).json({
            message: 'Property updated successfully',
            property
        })
    } catch (error) {
        res.status(500).json({
            message: 'Failed to update property',
            error: error.message
        })
    }
}


// Delete Property
const deleteProperty = async (req, res) => {
    try {
        const property = await Property.findById(req.params.id)

        if (!property || property.isArchived) {
            return res.status(404).json({
                message: 'Property not found'
            })
        }

        if (property.owner.toString() !== req.user._id.toString()) {
            return res.status(403).json({
                message: 'You cannot delete this property'
            })
        }

        await property.deleteOne()

        res.status(200).json({
            message: 'Property deleted successfully'
        })
    } catch (error) {
        res.status(500).json({
            message: 'Failed to delete property',
            error: error.message
        })
    }
}


module.exports = {
    createProperty,
    getProperties,
    getMyProperties,
    getProperty,
    updateProperty,
    deleteProperty
}