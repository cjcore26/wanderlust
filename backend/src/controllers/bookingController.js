const Razorpay = require('razorpay')
const crypto = require('crypto')

const razorpay = new Razorpay({
    key_id: process.env.RAZORPAY_KEY_ID,
    key_secret: process.env.RAZORPAY_KEY_SECRET
})

const Booking = require('../models/Booking')
const Property = require('../models/Property')
const Notification = require('../models/Notification')


// Create Booking
const createBooking = async (req, res) => {
    try {
        const { propertyId, checkIn, checkOut, guests } = req.body

        if (!propertyId || !checkIn || !checkOut || !guests) {
            return res.status(400).json({
                message: 'Please provide all booking details'
            })
        }

        if (!Number.isInteger(Number(guests)) || Number(guests) < 1) {
            return res.status(400).json({
                message: 'Please provide a valid number of guests'
            })
        }

        if (!/^[0-9a-fA-F]{24}$/.test(propertyId)) {
            return res.status(400).json({
                message: 'Invalid property ID'
            })
        }

        const startDate = new Date(checkIn)
        const endDate = new Date(checkOut)

        if (isNaN(startDate.getTime()) || isNaN(endDate.getTime())) {
            return res.status(400).json({
                message: 'Invalid booking dates'
            })
        }

        const start = new Date(
            startDate.getFullYear(),
            startDate.getMonth(),
            startDate.getDate()
        )

        const end = new Date(
            endDate.getFullYear(),
            endDate.getMonth(),
            endDate.getDate()
        )

        const today = new Date()
        today.setHours(0, 0, 0, 0)

        if (start < today || end <= start) {
            return res.status(400).json({
                message: 'Please provide valid check-in and check-out dates'
            })
        }


        const paymentDeadline = new Date(start)
        paymentDeadline.setDate(paymentDeadline.getDate() - 1)
        paymentDeadline.setHours(23, 59, 59, 999)

        if (paymentDeadline <= new Date()) {
            return res.status(400).json({
                message: 'Bookings must be made at least one day before check-in'
            })
        }

        const property = await Property.findOne({
            _id: propertyId,
            $or: [
                { isArchived: false },
                { isArchived: { $exists: false } }
            ]
        }).populate('owner', 'isActive')

        if (
            !property ||
            !property.owner ||
            property.owner.isActive === false
        ) {
            return res.status(404).json({
                message: 'Property not found or currently unavailable'
            })
        }



        if (Number(guests) > property.guests) {
            return res.status(400).json({
                message: `This property allows a maximum of ${property.guests} guests`
            })
        }

        // Expire overdue pending bookings for these dates
        await Booking.updateMany(
            {
                property: propertyId,
                status: 'pending_payment',
                paymentStatus: 'pending',
                paymentDeadline: { $lte: new Date() },
                checkIn: { $lt: end },
                checkOut: { $gt: start }
            },
            {
                $set: { status: 'cancelled' }
            }
        )

        // Check property availability
        const existingBooking = await Booking.findOne({
            property: propertyId,
            status: { $in: ['pending_payment', 'confirmed'] },
            checkIn: { $lt: end },
            checkOut: { $gt: start }
        })

        if (existingBooking) {
            return res.status(409).json({
                message: 'Property is already booked for these dates'
            })
        }

        const nights = Math.round(
            (end - start) / (1000 * 60 * 60 * 24)
        )

        const basePrice = nights * property.price
        const serviceFee = 0
        const totalPrice = basePrice + serviceFee

        // Create pending booking
        const booking = await Booking.create({
            property: propertyId,
            user: req.user._id,
            checkIn: start,
            checkOut: end,
            guests: Number(guests),
            nights,
            basePrice,
            serviceFee,
            totalPrice,
            status: 'pending_payment',
            paymentStatus: 'pending',
            paymentDeadline
        })

        // Notify Host
        try {
            if (property.owner._id.toString() !== req.user._id.toString()) {
                await Notification.create({
                    recipient: property.owner._id,
                    type: 'booking_received',
                    title: 'New Booking Received!',
                    message: `A new booking for ${property.title} is awaiting payment.`,
                    booking: booking._id
                })
            }
        } catch (notificationError) {
            console.error('Notification creation failed:', notificationError)
        }

        res.status(201).json({
            message: 'Booking added successfully. Please complete payment before the deadline.',
            booking
        })

    } catch (error) {
        res.status(500).json({
            message: 'Booking failed',
            error: error.message
        })
    }
}


// Create Razorpay Order
const createPaymentOrder = async (req, res) => {
    try {
        const { bookingId } = req.body

        const booking = await Booking.findOne({
            _id: bookingId,
            user: req.user._id,
            status: 'pending_payment',
            paymentStatus: 'pending'
        })

        if (!booking) {
            return res.status(404).json({
                message: 'Pending booking not found'
            })
        }

        if (booking.paymentDeadline <= new Date()) {
            return res.status(400).json({
                message: 'Payment deadline has expired'
            })
        }

        const order = await razorpay.orders.create({
            amount: Math.round(booking.totalPrice * 100),
            currency: 'INR',
            receipt: booking._id.toString()
        })

        booking.razorpayOrderId = order.id
        await booking.save()

        res.status(200).json({
            message: 'Payment order created',
            orderId: order.id,
            amount: order.amount,
            currency: order.currency,
            keyId: process.env.RAZORPAY_KEY_ID
        })

    } catch (error) {
        res.status(500).json({
            message: 'Payment order creation failed',
            error: error.message
        })
    }
}


// Verify Razorpay Payment

const verifyPayment = async (req, res) => {
    try {
        // Step 1: Get payment details
        const {
            bookingId,
            razorpay_order_id,
            razorpay_payment_id,
            razorpay_signature
        } = req.body

        // Step 2: Validate required fields
        if (
            !bookingId ||
            !razorpay_order_id ||
            !razorpay_payment_id ||
            !razorpay_signature
        ) {
            return res.status(400).json({
                message: 'Missing payment verification details'
            })
        }

        // Step 3: Validate booking ID
        if (!/^[0-9a-fA-F]{24}$/.test(bookingId)) {
            return res.status(400).json({
                message: 'Invalid booking ID'
            })
        }

        // Step 4: Find pending booking belonging to logged-in user
        const booking = await Booking.findOne({
            _id: bookingId,
            user: req.user._id,
            status: 'pending_payment',
            paymentStatus: 'pending'
        })

        if (!booking) {
            return res.status(404).json({
                message: 'Pending booking not found'
            })
        }

        // Step 5: Check payment deadline
        if (booking.paymentDeadline <= new Date()) {
            return res.status(400).json({
                message: 'Payment deadline has expired'
            })
        }

        // Step 6: Check Razorpay Order ID
        if (booking.razorpayOrderId !== razorpay_order_id) {
            return res.status(400).json({
                message: 'Invalid payment order'
            })
        }

        // Step 7: Validate signature format
        if (!/^[a-f0-9]{64}$/i.test(razorpay_signature)) {
            return res.status(400).json({
                message: 'Invalid payment signature format'
            })
        }

        // Step 8: Generate expected signature
        const generatedSignature = crypto
            .createHmac(
                'sha256',
                process.env.RAZORPAY_KEY_SECRET
            )
            .update(`${razorpay_order_id}| ${razorpay_payment_id} `)
            .digest()

        const receivedSignature = Buffer.from(
            razorpay_signature,
            'hex'
        )

        // Step 9: Verify signature safely
        if (
            generatedSignature.length !== receivedSignature.length ||
            !crypto.timingSafeEqual(
                generatedSignature,
                receivedSignature
            )
        ) {
            return res.status(400).json({
                message: 'Payment signature verification failed'
            })
        }

        // Step 10: Fetch payment directly from Razorpay
        const payment = await razorpay.payments.fetch(
            razorpay_payment_id
        )

        // Step 11: Verify actual payment details
        if (
            payment.order_id !== razorpay_order_id ||
            payment.amount !== Math.round(booking.totalPrice * 100) ||
            payment.currency !== 'INR' ||
            payment.status !== 'captured'
        ) {
            return res.status(400).json({
                message: 'Payment is not successfully captured'
            })
        }

        // Step 12: Confirm booking only once
        const updatedBooking = await Booking.findOneAndUpdate(
            {
                _id: booking._id,
                user: req.user._id,
                razorpayOrderId: razorpay_order_id,
                status: 'pending_payment',
                paymentStatus: 'pending',
                paymentDeadline: { $gt: new Date() }
            },
            {
                $set: {
                    paymentStatus: 'paid',
                    status: 'confirmed',
                    razorpayPaymentId: razorpay_payment_id,
                    paidAt: new Date()
                }
            },
            {
                new: true
            }
        )

        if (!updatedBooking) {
            return res.status(409).json({
                message: 'Booking has already been processed or expired'
            })
        }

        // Step 13: Send success response
        return res.status(200).json({
            message: 'Payment successful! Booking confirmed.',
            booking: updatedBooking
        })

    } catch (error) {
        console.error('Payment verification error:', error)

        return res.status(500).json({
            message: 'Payment verification failed',
            error: error.message
        })
    }
}

// Get Host Bookings
const getHostBookings = async (req, res) => {
    try {
        // Find properties owned by logged-in host
        const properties = await Property.find({
            owner: req.user._id
        }).select('_id')

        const propertyIds = properties.map(property => property._id)


        console.log("Logged-in Host ID:", req.user._id)
        console.log("Host Property IDs:", propertyIds)

        // Find bookings for host properties
        const bookings = await Booking.find({
            property: { $in: propertyIds }
        })
            .populate('property')
            .populate('user', 'name email phone')
            .sort({ createdAt: -1 })

        res.status(200).json({
            count: bookings.length,
            bookings
        })

    } catch (error) {
        res.status(500).json({
            message: 'Failed to fetch host bookings',
            error: error.message
        })
    }
}

// Get My Bookings
const getMyBookings = async (req, res) => {
    try {
        const bookings = await Booking.find({
            user: req.user._id
        })
            .populate('property')
            .sort({ createdAt: -1 })

        res.status(200).json({
            count: bookings.length,
            bookings
        })

    } catch (error) {
        res.status(500).json({
            message: 'Failed to fetch bookings',
            error: error.message
        })
    }
}


// Cancel Booking
const cancelBooking = async (req, res) => {
    try {
        const booking = await Booking.findById(req.params.id)

        if (!booking) {
            return res.status(404).json({
                message: 'Booking not found'
            })
        }

        if (booking.user.toString() !== req.user._id.toString()) {
            return res.status(403).json({
                message: 'You cannot cancel this booking'
            })
        }

        if (booking.status === 'cancelled') {
            return res.status(400).json({
                message: 'Booking is already cancelled'
            })
        }

        const updatedBooking = await Booking.findByIdAndUpdate(
            booking._id,
            { status: 'cancelled' },
            { new: true }
        )

        // Notify Host
        try {
            const property = await Property.findById(booking.property)

            if (
                property &&
                property.owner.toString() !== req.user._id.toString()
            ) {
                await Notification.create({
                    recipient: property.owner,
                    type: 'booking_cancelled',
                    title: 'Booking Cancelled',
                    message: `A guest has cancelled their booking for ${property.title}.`,
                    booking: booking._id
                })
            }
        } catch (notificationError) {
            console.error('Cancellation notification failed:', notificationError)
        }

        res.status(200).json({
            message: 'Booking cancelled successfully',
            booking: updatedBooking
        })

    } catch (error) {
        res.status(500).json({
            message: 'Failed to cancel booking',
            error: error.message
        })
    }
}


module.exports = {
    createBooking,
    verifyPayment,
    createPaymentOrder,
    getMyBookings,
    getHostBookings,
    cancelBooking
}