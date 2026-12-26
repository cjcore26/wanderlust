const User = require('../models/User')
const bcrypt = require('bcryptjs')
const jwt = require('jsonwebtoken')
const crypto = require('crypto')
const transporter = require('../../config/mailer')
const Booking = require('../models/Booking')
const Property = require('../models/Property')

// ================= SIGNUP =================
const signup = async (req, res) => {
    try {
        const { name, email, password, phone } = req.body

        if (!name || !email || !password) {
            return res.status(400).json({
                message: 'Name, email and password are required'
            })
        }

        if (password.length < 8) {
            return res.status(400).json({
                message: 'Password must be at least 8 characters'
            })
        }

        const normalizedEmail = email.toLowerCase().trim()

        const existingUser = await User.findOne({
            email: normalizedEmail
        })

        if (existingUser) {
            return res.status(409).json({
                message: 'Email already registered'
            })
        }

        const hashedPassword = await bcrypt.hash(password, 12)

        const user = await User.create({
            name: name.trim(),
            email: normalizedEmail,
            password: hashedPassword,
            phone
        })

        const token = jwt.sign(
            { id: user._id },
            process.env.JWT_SECRET,
            { expiresIn: '7d' }
        )

        res.status(201).json({
            message: 'Signup successful',
            token,
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                phone: user.phone
            }
        })

    } catch (error) {
        res.status(500).json({
            message: 'Signup failed',
            error: error.message
        })
    }
}


// ================= LOGIN =================
const login = async (req, res) => {
    try {
        const { email, password, reactivate } = req.body

        if (!email || !password) {
            return res.status(400).json({
                message: 'Email and password are required'
            })
        }

        const normalizedEmail = email.toLowerCase().trim()

        const user = await User.findOne({
            email: normalizedEmail
        })

        if (!user) {
            return res.status(401).json({
                message: 'Invalid email or password'
            })
        }

        const isMatch = await bcrypt.compare(password, user.password)

        if (!isMatch) {
            return res.status(401).json({
                message: 'Invalid email or password'
            })
        }

        // Account is deactivated
        if (!user.isActive && !reactivate) {
            return res.status(403).json({
                accountDeactivated: true,
                message: 'Your account is deactivated. Would you like to reactivate it?'
            })
        }

        // Reactivate account only after user confirmation
        if (!user.isActive && reactivate === true) {
            user.isActive = true
            user.deactivatedAt = null
            await user.save()
        }

        const token = jwt.sign(
            { id: user._id },
            process.env.JWT_SECRET,
            { expiresIn: '7d' }
        )

        res.status(200).json({
            message: 'Login successful',
            token,
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                phone: user.phone,
                createdAt: user.createdAt
            }
        })

    } catch (error) {
        res.status(500).json({
            message: 'Login failed',
            error: error.message
        })
    }
}

// ================= UPDATE PROFILE =================
const updateProfile = async (req, res) => {
    try {
        const { name, email, phone } = req.body

        if (!name || !email) {
            return res.status(400).json({
                message: 'Name and email are required'
            })
        }

        const normalizedEmail = email.toLowerCase().trim()

        const existingUser = await User.findOne({
            email: normalizedEmail,
            _id: { $ne: req.user._id }
        })

        if (existingUser) {
            return res.status(409).json({
                message: 'Email is already registered with another account'
            })
        }

        const user = await User.findByIdAndUpdate(
            req.user._id,
            {
                name: name.trim(),
                email: normalizedEmail,
                phone: phone || ''
            },
            {
                new: true,
                runValidators: true
            }
        ).select('-password')

        if (!user) {
            return res.status(404).json({
                message: 'User not found'
            })
        }

        res.status(200).json({
            message: 'Profile updated successfully',
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                phone: user.phone,
                createdAt: user.createdAt
            }
        })

    } catch (error) {
        res.status(500).json({
            message: 'Profile update failed',
            error: error.message
        })
    }
}


// ================= CHANGE PASSWORD =================
const changePassword = async (req, res) => {
    try {
        const { currentPassword, newPassword } = req.body

        if (!currentPassword || !newPassword) {
            return res.status(400).json({
                message: 'Current password and new password are required'
            })
        }

        if (newPassword.length < 8) {
            return res.status(400).json({
                message: 'New password must be at least 8 characters'
            })
        }

        if (currentPassword === newPassword) {
            return res.status(400).json({
                message: 'New password must be different from current password'
            })
        }

        const user = await User.findById(req.user._id)

        if (!user) {
            return res.status(404).json({
                message: 'User not found'
            })
        }

        const isMatch = await bcrypt.compare(
            currentPassword,
            user.password
        )

        if (!isMatch) {
            return res.status(401).json({
                message: 'Current password is incorrect'
            })
        }

        user.password = await bcrypt.hash(newPassword, 12)

        await user.save()

        res.status(200).json({
            message: 'Password changed successfully'
        })

    } catch (error) {
        res.status(500).json({
            message: 'Password change failed',
            error: error.message
        })
    }
}

// ================= FORGOT PASSWORD =================

const forgotPassword = async (req, res) => {
    try {
        const { email } = req.body

        if (!email) {
            return res.status(400).json({
                message: 'Email is required'
            })
        }

        const normalizedEmail = email.toLowerCase().trim()

        const user = await User.findOne({
            email: normalizedEmail
        })

        // Same response whether account exists or not
        if (!user) {
            return res.status(200).json({
                message: 'If the account exists, an OTP will be sent.'
            })
        }

        // 60-second resend cooldown
        if (
            user.resetOtpLastSent &&
            Date.now() - user.resetOtpLastSent.getTime() < 60000
        ) {
            return res.status(429).json({
                message: 'Please wait before requesting another OTP.'
            })
        }

        const otp = crypto.randomInt(100000, 1000000).toString()

        user.resetOtpHash = crypto
            .createHash('sha256')
            .update(otp)
            .digest('hex')

        user.resetOtpExpires = new Date(Date.now() + 5 * 60 * 1000)
        user.resetOtpAttempts = 0
        user.resetOtpLastSent = new Date()
        user.resetVerifiedUntil = null

        await user.save()

        try {
            await transporter.sendMail({
                from: `"Wanderlust" <${process.env.EMAIL_USER}>`,
                to: user.email,
                subject: 'Wanderlust - Password Reset OTP',
                html: `
                    <div style="font-family: Arial; padding: 20px;">
                        <h2>Wanderlust Password Reset</h2>
                        <p>Your password reset OTP is:</p>
                        <h1 style="letter-spacing: 8px;">${otp}</h1>
                        <p>This OTP expires in 5 minutes.</p>
                        <p>If you did not request this, please ignore this email.</p>
                    </div>
                `
            })
        } catch (emailError) {
            user.resetOtpHash = null
            user.resetOtpExpires = null
            user.resetOtpLastSent = null
            await user.save()
            throw emailError
        }

        res.status(200).json({
            message: 'If the account exists, an OTP will be sent.'
        })

    } catch (error) {
        console.error('Forgot Password Error:', error)

        res.status(500).json({
            message: 'Unable to process request'
        })
    }
}


// ================= VERIFY OTP =================

const verifyOtp = async (req, res) => {
    try {
        const { email, otp } = req.body

        if (!email || !otp) {
            return res.status(400).json({
                message: 'Email and OTP are required'
            })
        }

        const user = await User.findOne({
            email: email.toLowerCase().trim()
        })

        if (!user || !user.resetOtpHash || !user.resetOtpExpires) {
            return res.status(400).json({
                message: 'Invalid or expired OTP'
            })
        }

        if (user.resetOtpExpires.getTime() < Date.now()) {
            return res.status(400).json({
                message: 'OTP has expired'
            })
        }

        if (user.resetOtpAttempts >= 5) {
            return res.status(429).json({
                message: 'Too many attempts. Request a new OTP.'
            })
        }

        const enteredHash = crypto
            .createHash('sha256')
            .update(String(otp))
            .digest('hex')

        if (enteredHash !== user.resetOtpHash) {
            user.resetOtpAttempts += 1
            await user.save()

            return res.status(400).json({
                message: 'Invalid OTP'
            })
        }

        user.resetOtpHash = null
        user.resetOtpExpires = null
        user.resetOtpAttempts = 0
        user.resetVerifiedUntil = new Date(Date.now() + 10 * 60 * 1000)

        await user.save()

        res.status(200).json({
            message: 'OTP verified successfully'
        })

    } catch (error) {
        res.status(500).json({
            message: 'OTP verification failed'
        })
    }
}


// ================= RESET PASSWORD =================

const resetPassword = async (req, res) => {
    try {
        const { email, newPassword } = req.body

        if (!email || !newPassword) {
            return res.status(400).json({
                message: 'Email and new password are required'
            })
        }

        if (newPassword.length < 8) {
            return res.status(400).json({
                message: 'Password must be at least 8 characters'
            })
        }

        const user = await User.findOne({
            email: email.toLowerCase().trim()
        })

        if (
            !user ||
            !user.resetVerifiedUntil ||
            user.resetVerifiedUntil.getTime() < Date.now()
        ) {
            return res.status(400).json({
                message: 'Please verify your OTP again'
            })
        }

        user.password = await bcrypt.hash(newPassword, 12)

        user.resetOtpHash = null
        user.resetOtpExpires = null
        user.resetOtpAttempts = 0
        user.resetOtpLastSent = null
        user.resetVerifiedUntil = null

        await user.save()

        res.status(200).json({
            message: 'Password reset successfully'
        })

    } catch (error) {
        res.status(500).json({
            message: 'Password reset failed'
        })
    }
}

// ================= DEACTIVATE ACCOUNT =================
const deactivateAccount = async (req, res) => {
    try {
        const { password } = req.body

        if (!password) {
            return res.status(400).json({
                message: 'Password is required'
            })
        }

        const user = await User.findById(req.user._id)

        if (!user) {
            return res.status(404).json({
                message: 'User not found'
            })
        }

        const isMatch = await bcrypt.compare(password, user.password)

        if (!isMatch) {
            return res.status(401).json({
                message: 'Incorrect password'
            })
        }

        if (!user.isActive) {
            return res.status(400).json({
                message: 'Account is already deactivated'
            })
        }

        // Check properties owned by this user
        const propertyIds = await Property.distinct('_id', {
            owner: user._id
        })

        // Check active bookings on owner's properties
        const activeHostBooking = await Booking.findOne({
            property: { $in: propertyIds },
            $or: [
                {
                    status: 'confirmed',
                    checkOut: { $gt: new Date() }
                },
                {
                    status: 'pending_payment',
                    paymentStatus: 'pending',
                    paymentDeadline: { $gt: new Date() }
                }
            ]
        })

        if (activeHostBooking) {
            return res.status(400).json({
                message: 'You cannot deactivate your account while you have active bookings on your properties. Please complete or resolve those bookings first.'
            })
        }

        user.isActive = false
        user.deactivatedAt = new Date()

        await user.save()

        res.status(200).json({
            message: 'Account deactivated successfully. You have been logged out.'
        })

    } catch (error) {
        res.status(500).json({
            message: 'Account deactivation failed'
        })
    }
}


const deleteAccount = async (req, res) => {
    try {
        const { password } = req.body

        if (!password) {
            return res.status(400).json({
                message: 'Password is required'
            })
        }

        const user = await User.findById(req.user._id)

        if (!user) {
            return res.status(404).json({
                message: 'User not found'
            })
        }

        // Verify password
        const isMatch = await bcrypt.compare(password, user.password)

        if (!isMatch) {
            return res.status(401).json({
                message: 'Incorrect password'
            })
        }

        // Find all properties owned by this user
        const propertyIds = await Property.distinct('_id', {
            owner: user._id
        })

        // Prevent deletion while active host bookings exist
        const activeHostBooking = await Booking.findOne({
            property: { $in: propertyIds },
            $or: [
                {
                    status: 'confirmed',
                    checkOut: { $gt: new Date() }
                },
                {
                    status: 'pending_payment',
                    paymentStatus: 'pending',
                    paymentDeadline: { $gt: new Date() }
                }
            ]
        })

        if (activeHostBooking) {
            return res.status(400).json({
                message: 'You cannot permanently delete your account while you have active bookings. Please resolve them first.'
            })
        }

        // Disable account permanently
        user.name = 'Deleted User'
        user.email = `deleted-${user._id}@deleted.invalid`
        user.phone = ''
        user.password = await bcrypt.hash(
            crypto.randomBytes(32).toString('hex'),
            12
        )

        user.isActive = false
        user.deactivatedAt = new Date()

        // Clear password reset information
        user.resetOtpHash = null
        user.resetOtpExpires = null
        user.resetOtpAttempts = 0
        user.resetOtpLastSent = null
        user.resetVerifiedUntil = null

        await user.save()

        // Archive all properties
        await Property.updateMany(
            { owner: user._id },
            {
                $set: {
                    isArchived: true,
                    archivedAt: new Date()
                }
            }
        )

        return res.status(200).json({
            message: 'Your account has been permanently removed. Your booking and payment records have been preserved.'
        })

    } catch (error) {
        console.error('Delete account error:', error)

        return res.status(500).json({
            message: 'Permanent account deletion failed'
        })
    }
}

// ================= EXPORTS =================
module.exports = {
    signup,
    login,
    updateProfile,
    changePassword,
    forgotPassword,
    verifyOtp,
    resetPassword,
    deactivateAccount,
    deleteAccount
}