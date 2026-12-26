const express = require('express')

const {
    createProperty,
    getProperties,
    getMyProperties,
    getProperty,
    updateProperty,
    deleteProperty
} = require('../controllers/propertyController')

const protect = require('../middleware/authMiddleware')
const imagekit = require('../../config/imagekit')

const router = express.Router()

router.get('/', getProperties)

// ImageKit secure upload authentication
router.get('/imagekit-auth', protect, (req, res) => {
    try {
        const authenticationParameters =
            imagekit.getAuthenticationParameters()

        res.status(200).json({
            ...authenticationParameters,
            publicKey: process.env.IMAGEKIT_PUBLIC_KEY
        })
    } catch (error) {
        res.status(500).json({
            message: 'Unable to generate ImageKit authentication.'
        })
    }
})

router.get('/my-listings', protect, getMyProperties)
router.get('/:id', getProperty)

router.post('/', protect, createProperty)
router.put('/:id', protect, updateProperty)
router.delete('/:id', protect, deleteProperty)

module.exports = router