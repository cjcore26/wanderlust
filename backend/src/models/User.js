const mongoose = require('mongoose')

const userSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true,
        trim: true
    },
    email: {
        type: String,
        required: true,
        unique: true,
        lowercase: true,
        trim: true
    },
    password: {
        type: String,
        required: true
    },
    phone: {
        type: String,
        default: ''
    },

    isActive: {
        type: Boolean,
        default: true
    },
    deactivatedAt: {
        type: Date,
        default: null
    },
    // Password Reset Fields
    resetOtpHash: {
        type: String,
        default: null
    },
    resetOtpExpires: {
        type: Date,
        default: null
    },
    resetOtpAttempts: {
        type: Number,
        default: 0
    },
    resetOtpLastSent: {
        type: Date,
        default: null
    },
    resetVerifiedUntil: {
        type: Date,
        default: null
    }

}, {
    timestamps: true
})

module.exports = mongoose.model('User', userSchema)