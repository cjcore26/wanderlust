const express = require('express')

const {
    signup,
    login,
    updateProfile,
    changePassword,
    forgotPassword,
    verifyOtp,
    resetPassword,
    deactivateAccount,
    deleteAccount
} = require('../controllers/authController')

const protect = require('../middleware/authMiddleware')

const router = express.Router()

// Signup & Login
router.post('/signup', signup)
router.post('/login', login)

// Profile
router.put('/profile', protect, updateProfile)
router.put('/change-password', protect, changePassword)
router.post('/deactivate', protect, deactivateAccount)
router.post('/delete', protect, deleteAccount)

// Forgot Password & OTP
router.post('/forgot-password', forgotPassword)
router.post('/verify-otp', verifyOtp)
router.post('/reset-password', resetPassword)

module.exports = router