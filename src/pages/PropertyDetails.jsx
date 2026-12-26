import { useEffect, useState } from 'react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import { MapPin, Star, Users, BedDouble, Bath } from 'lucide-react'
import {
    getProperty,
    createBooking,
    createPaymentOrder,
    verifyPayment,
    getPropertyReviews,
    createReview,
    deleteReview
} from '../services/api'
import { fallback } from '../components/PropertyCard'
import { useApp } from '../context/AppContext'
import PropertyMap from '../components/PropertyMap'

export default function Details() {
    const { id } = useParams()
    const navigate = useNavigate()
    const { user } = useApp()

    const [property, setProperty] = useState(null)
    const [pageLoading, setPageLoading] = useState(true)
    const [pageError, setPageError] = useState('')

    const [form, setForm] = useState({
        in: '',
        out: '',
        guests: 1
    })

    const [reviews, setReviews] = useState([])
    const [rating, setRating] = useState(0)
    const [comment, setComment] = useState('')
    const [reviewMessage, setReviewMessage] = useState('')
    const [reviewLoading, setReviewLoading] = useState(false)

    const [message, setMessage] = useState('')
    const [loading, setLoading] = useState(false)

    useEffect(() => {
        const loadData = async () => {
            try {
                const [propertyData, reviewData] = await Promise.all([
                    getProperty(id),
                    getPropertyReviews(id)
                ])

                setProperty(propertyData)
                setReviews(reviewData)
            } catch (error) {
                setPageError(
                    error.response?.data?.message || 'Unable to load property.'
                )
            } finally {
                setPageLoading(false)
            }
        }

        loadData()
    }, [id])

    if (pageLoading) {
        return <div className="wrap py-20 text-center">Loading property...</div>
    }

    if (pageError || !property) {
        return (
            <div className="wrap py-20">
                <h1 className="mb-3 text-2xl font-bold">
                    {pageError || 'Stay not found'}
                </h1>
                <Link to="/explore" className="underline">
                    Browse all stays
                </Link>
            </div>
        )
    }

    const today = new Date().toLocaleDateString('en-CA')

    const nights = form.in && form.out
        ? Math.max(0, Math.round(
            (new Date(form.out) - new Date(form.in)) / 864e5
        ))
        : 0

    const subtotal = nights * property.price
    const total = subtotal

    const money = amount => '₹' + amount.toLocaleString('en-IN')

    const handleChange = (key, value) => {
        setForm(previous => ({
            ...previous,
            [key]: value,
            ...(key === 'in' ? { out: '' } : {})
        }))

        setMessage('')
    }

    const loadReviews = async () => {
        try {
            const data = await getPropertyReviews(id)
            setReviews(data)
        } catch (error) {
            console.error('Failed to load reviews:', error)
        }
    }

    const handleReviewSubmit = async (e) => {
        e.preventDefault()

        if (!user) {
            navigate('/login')
            return
        }

        if (!comment.trim()) {
            setReviewMessage('Please write a comment.')
            return
        }

        try {
            setReviewLoading(true)
            setReviewMessage('')

            await createReview(id, {
                rating,
                comment: comment.trim()
            })

            setComment('')
            setRating(0)
            setReviewMessage('Review submitted successfully!')

            await loadReviews()
        } catch (error) {
            setReviewMessage(
                error.response?.data?.message || 'Unable to submit review.'
            )
        } finally {
            setReviewLoading(false)
        }
    }

    const handleDeleteReview = async (reviewId) => {
        if (!window.confirm('Delete your review?')) return

        try {
            await deleteReview(reviewId)
            await loadReviews()
        } catch (error) {
            setReviewMessage(
                error.response?.data?.message || 'Unable to delete review.'
            )
        }
    }

    const handleBooking = async (e) => {
        e.preventDefault()

        if (!user) {
            navigate('/login')
            return
        }

        if (!form.in || !form.out || nights <= 0) {
            setMessage('Please select valid dates.')
            return
        }

        if (form.guests > property.guests) {
            setMessage(`Maximum ${property.guests} guests allowed.`)
            return
        }

        try {
            setLoading(true)
            setMessage('Creating booking...')

            // Step 1: Create Booking
            const bookingData = await createBooking({
                propertyId: property._id || property.id,
                checkIn: form.in,
                checkOut: form.out,
                guests: form.guests
            })

            const bookingId = bookingData.booking._id

            // Step 2: Create Razorpay Order
            const order = await createPaymentOrder(bookingId)

            // Step 3: Open Razorpay Checkout
            const options = {
                key: order.keyId,
                amount: order.amount,
                currency: order.currency,
                name: 'Wanderlust',
                description: `Booking for ${property.name}`,
                order_id: order.orderId,

                handler: async function (response) {
                    try {
                        // Step 4: Verify Payment
                        await verifyPayment({
                            bookingId,
                            razorpay_order_id: response.razorpay_order_id,
                            razorpay_payment_id: response.razorpay_payment_id,
                            razorpay_signature: response.razorpay_signature
                        })

                        setMessage('Payment successful! Booking confirmed.')

                        setForm({
                            in: '',
                            out: '',
                            guests: 1
                        })
                    } catch (error) {
                        setMessage(
                            error.response?.data?.message ||
                            'Payment verification failed.'
                        )
                    } finally {
                        setLoading(false)
                    }
                },

                modal: {
                    ondismiss: () => {
                        setMessage('Payment cancelled. Your booking is pending.')
                        setLoading(false)
                    }
                }
            }

            const paymentObject = new window.Razorpay(options)
            paymentObject.open()

        } catch (error) {
            setMessage(
                error.response?.data?.message || 'Unable to process booking.'
            )
            setLoading(false)
        }
    }

    return (
        <div className="wrap py-6">
            <h1 className="mb-3 text-3xl font-bold">
                {property.name}
            </h1>

            <div className="mb-5 flex flex-wrap items-center gap-3 text-slate-600">
                <span className="flex items-center gap-1">
                    <MapPin size={18} />
                    {property.location}
                </span>

                <span className="flex items-center gap-1">
                    <Star size={18} className="fill-sun text-sun" />
                    {property.rating || 'New'}
                </span>
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {property.images?.length > 0 ? (
                    property.images.map((image, index) => (
                        <img
                            key={`${image}-${index}`}
                            src={image}
                            onError={fallback}
                            alt={`${property.name} photo ${index + 1}`}
                            className={`h-64 w-full rounded-xl object-cover ${index === 0
                                ? 'sm:col-span-2 lg:col-span-2 lg:h-[26rem]'
                                : 'lg:h-[26rem]'
                                }`}
                        />
                    ))
                ) : (
                    <div className="grid h-64 place-items-center rounded-xl bg-mist text-slate-500 sm:col-span-2 lg:col-span-3">
                        Property images coming soon
                    </div>
                )}
            </div>

            <div className="mt-8 grid gap-10 lg:grid-cols-[1fr_22rem]">
                <div className="space-y-6">
                    <div className="flex flex-wrap gap-5 border-b border-slate-200 pb-5 text-sm">
                        <span className="flex items-center gap-2">
                            <Users size={18} />
                            {property.guests} guests
                        </span>

                        <span className="flex items-center gap-2">
                            <BedDouble size={18} />
                            {property.bedrooms} bedrooms
                        </span>

                        <span className="flex items-center gap-2">
                            <Bath size={18} />
                            {property.bathrooms} bathrooms
                        </span>
                    </div>

                    <p className="leading-7 text-slate-700">
                        {property.description}
                    </p>

                    <p>
                        Hosted by <b>{property.owner?.name || 'Wanderlust Host'}</b>
                    </p>

                    <div>
                        <h2 className="mb-4 text-xl font-bold">Amenities</h2>

                        {property.amenities?.length > 0 ? (
                            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                                {property.amenities.map((amenity, index) => (
                                    <div
                                        key={index}
                                        className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-medium text-slate-700"
                                    >
                                        {amenity}
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <p className="text-slate-500">No amenities added by the host.</p>
                        )}
                    </div>

                    <div className="mb-4 flex items-center gap-2">
                        <Star className="fill-sun text-sun" size={22} />
                        <span className="text-xl font-bold">
                            {property.numReviews > 0
                                ? Number(property.rating).toFixed(1)
                                : 'New'}
                        </span>
                        <span className="text-sm text-slate-500">
                            ({property.numReviews || 0} reviews)
                        </span>
                    </div>

                    <div>
                        <h2 className="mb-4 text-xl font-bold">
                            Reviews ({reviews.length})
                        </h2>

                        {user && (
                            <form
                                onSubmit={handleReviewSubmit}
                                className="mb-6 space-y-4 rounded-2xl border border-slate-200 p-5"
                            >
                                <h3 className="font-semibold">Write a Review</h3>

                                <div>
                                    <p className="mb-2 text-sm font-medium">Your Rating</p>

                                    <div className="flex items-center gap-2">
                                        {[1, 2, 3, 4, 5].map((value) => (
                                            <button
                                                key={value}
                                                type="button"
                                                onClick={() => setRating(value)}
                                                className="transition-transform hover:scale-110"
                                                aria-label={`Rate ${value} out of 5 stars`}
                                            >
                                                <Star
                                                    size={32}
                                                    className={
                                                        value <= rating
                                                            ? "fill-yellow-400 text-yellow-400"
                                                            : "fill-none text-slate-300"
                                                    }
                                                />
                                            </button>
                                        ))}

                                        <span className="ml-2 text-sm font-medium text-slate-600">
                                            {rating}/5
                                        </span>
                                    </div>
                                </div>

                                <textarea
                                    value={comment}
                                    onChange={e => setComment(e.target.value)}
                                    placeholder="Share your experience..."
                                    className="field min-h-28"
                                    required
                                />

                                <button
                                    type="submit"
                                    disabled={reviewLoading}
                                    className="btn disabled:opacity-50"
                                >
                                    {reviewLoading ? 'Submitting...' : 'Submit Review'}
                                </button>

                                {reviewMessage && (
                                    <p className="text-sm text-lagoon">
                                        {reviewMessage}
                                    </p>
                                )}
                            </form>
                        )}

                        {reviews.length === 0 ? (
                            <p className="text-slate-500">
                                No reviews available yet.
                            </p>
                        ) : (
                            <div className="space-y-4">
                                {reviews.map(review => (
                                    <div
                                        key={review._id}
                                        className="rounded-xl border border-slate-200 p-4"
                                    >
                                        <div className="flex items-center justify-between">
                                            <div>
                                                <p className="font-semibold">
                                                    {review.user?.name || 'Guest'}
                                                </p>

                                                <p className="mt-1 flex items-center gap-1 text-sun">
                                                    <Star size={16} className="fill-sun" />
                                                    {review.rating}/5
                                                </p>
                                            </div>

                                            {user?.id === review.user?._id && (
                                                <button
                                                    onClick={() => handleDeleteReview(review._id)}
                                                    className="text-sm text-rose-600 hover:underline"
                                                >
                                                    Delete
                                                </button>
                                            )}
                                        </div>

                                        <p className="mt-3 text-slate-600">
                                            {review.comment}
                                        </p>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                    <div>
                        <h2 className="mb-4 text-xl font-bold">
                            Where you'll be
                        </h2>

                        <PropertyMap location={property.location} />
                    </div>
                </div>

                <form
                    onSubmit={handleBooking}
                    className="h-fit space-y-4 rounded-2xl border border-slate-200 p-5 shadow-lg lg:sticky lg:top-20"
                >
                    <p className="text-2xl font-bold">
                        {money(property.price)}
                        <span className="text-sm font-normal text-slate-500">
                            {' '}per night
                        </span>
                    </p>

                    <label className="block text-sm font-medium">
                        Check-in
                        <input
                            required
                            type="date"
                            min={today}
                            className="field mt-1"
                            value={form.in}
                            onChange={e => handleChange('in', e.target.value)}
                        />
                    </label>

                    <label className="block text-sm font-medium">
                        Check-out
                        <input
                            required
                            type="date"
                            min={form.in
                                ? new Date(new Date(form.in).getTime() + 864e5).toLocaleDateString('en-CA')
                                : today
                            }
                            className="field mt-1"
                            value={form.out}
                            onChange={e => handleChange('out', e.target.value)}
                        />
                    </label>

                    <label className="block text-sm font-medium">
                        Guests
                        <select
                            className="field mt-1"
                            value={form.guests}
                            onChange={e => handleChange('guests', Number(e.target.value))}
                        >
                            {Array.from(
                                { length: property.guests },
                                (_, index) => (
                                    <option key={index} value={index + 1}>
                                        {index + 1} {index === 0 ? 'Guest' : 'Guests'}
                                    </option>
                                )
                            )}
                        </select>
                    </label>

                    {nights > 0 && (
                        <div className="space-y-2 border-t border-slate-200 pt-4 text-sm">
                            <p className="flex justify-between">
                                <span>{money(property.price)} × {nights} nights</span>
                                <span>{money(subtotal)}</span>
                            </p>


                            <p className="flex justify-between border-t border-slate-200 pt-3 text-base font-bold">
                                <span>Total</span>
                                <span>{money(total)}</span>
                            </p>
                        </div>
                    )}

                    <button
                        type="submit"
                        disabled={loading}
                        className="btn w-full disabled:opacity-60"
                    >
                        {loading ? 'Processing...' : 'Reserve'}
                    </button>

                    {message && (
                        <p role="status" className="text-sm font-medium text-slate-700">
                            {message}
                        </p>
                    )}

                    <Link
                        to="/my-bookings"
                        className="block text-center text-sm text-lagoon underline"
                    >
                        View My Bookings
                    </Link>
                </form>
            </div>
        </div>
    )
}