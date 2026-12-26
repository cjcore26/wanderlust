const Booking = require('../models/Booking')
const Property = require('../models/Property')
const Notification = require('../models/Notification')

const cancelExpiredBookings = async () => {
    try {
        const expiredBookings = await Booking.find({
            status: 'pending_payment',
            paymentStatus: 'pending',
            paymentDeadline: { $lte: new Date() }
        })

        for (const booking of expiredBookings) {
            // Prevent duplicate cancellation
            const updatedBooking = await Booking.findOneAndUpdate(
                {
                    _id: booking._id,
                    status: 'pending_payment',
                    paymentStatus: 'pending'
                },
                {
                    $set: { status: 'cancelled' }
                },
                { new: true }
            )

            if (!updatedBooking) continue

            try {
                const property = await Property.findById(booking.property)

                if (
                    property &&
                    property.owner.toString() !== booking.user.toString()
                ) {
                    await Notification.create({
                        recipient: property.owner,
                        type: 'booking_cancelled',
                        title: 'Booking Automatically Cancelled',
                        message: `The booking for ${property.title} was cancelled because payment was not completed before the deadline.`,
                        booking: booking._id
                    })
                }
            } catch (notificationError) {
                console.error(
                    'Automatic cancellation notification failed:',
                    notificationError
                )
            }

            console.log(`Booking ${booking._id} automatically cancelled.`)
        }
    } catch (error) {
        console.error('Booking scheduler error:', error)
    }
}

const startBookingScheduler = () => {
    console.log('Booking scheduler started.')

    // Check immediately when server starts
    cancelExpiredBookings()

    // Check every 1 minute
    setInterval(cancelExpiredBookings, 60 * 1000)
}

module.exports = startBookingScheduler