const mongoose = require('mongoose')

const notificationSchema = new mongoose.Schema(
    {
        recipient: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true
        },

        type: {
            type: String,
            enum: [
                'booking_confirmed',
                'booking_received',
                'booking_cancelled'
            ],
            required: true
        },

        title: {
            type: String,
            required: true,
            trim: true
        },

        message: {
            type: String,
            required: true,
            trim: true
        },

        booking: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Booking',
            default: null
        },

        isRead: {
            type: Boolean,
            default: false
        }
    },
    {
        timestamps: true
    }
)

// Indexes for faster notification queries
notificationSchema.index({ recipient: 1, createdAt: -1 })
notificationSchema.index({ recipient: 1, isRead: 1 })

module.exports = mongoose.model('Notification', notificationSchema)