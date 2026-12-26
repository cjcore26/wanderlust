const Notification = require('../models/Notification')

// Get My Notifications
const getMyNotifications = async (req, res) => {
    try {
        const notifications = await Notification.find({
            recipient: req.user._id
        })
            .populate('booking')
            .sort({ createdAt: -1 })

        const unreadCount = await Notification.countDocuments({
            recipient: req.user._id,
            isRead: false
        })

        res.status(200).json({
            notifications,
            unreadCount
        })

    } catch (error) {
        res.status(500).json({
            message: 'Failed to fetch notifications',
            error: error.message
        })
    }
}

// Mark One Notification as Read
const markAsRead = async (req, res) => {
    try {
        const notification = await Notification.findOneAndUpdate(
            {
                _id: req.params.id,
                recipient: req.user._id
            },
            { isRead: true },
            { new: true }
        )

        if (!notification) {
            return res.status(404).json({
                message: 'Notification not found'
            })
        }

        res.status(200).json({
            message: 'Notification marked as read',
            notification
        })

    } catch (error) {
        res.status(500).json({
            message: 'Failed to update notification',
            error: error.message
        })
    }
}

// Mark All Notifications as Read
const markAllAsRead = async (req, res) => {
    try {
        await Notification.updateMany(
            {
                recipient: req.user._id,
                isRead: false
            },
            { isRead: true }
        )

        res.status(200).json({
            message: 'All notifications marked as read'
        })

    } catch (error) {
        res.status(500).json({
            message: 'Failed to update notifications',
            error: error.message
        })
    }
}

module.exports = {
    getMyNotifications,
    markAsRead,
    markAllAsRead
}