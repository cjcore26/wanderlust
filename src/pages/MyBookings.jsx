import { useEffect, useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import {
    CalendarDays,
    MapPin,
    Clock,
    XCircle,
    CreditCard
} from 'lucide-react'

import { useApp } from '../context/AppContext'
import { getMyBookings, cancelBooking } from '../services/api'

export default function MyBookings() {
    const { user } = useApp()

    const [bookings, setBookings] = useState([])
    const [loading, setLoading] = useState(true)
    const [message, setMessage] = useState('')

    useEffect(() => {
        if (user) loadBookings()
    }, [user])

    const loadBookings = async () => {
        try {
            setLoading(true)
            const data = await getMyBookings()
            setBookings(data)
        } catch (error) {
            setMessage(
                error.response?.data?.message ||
                'Unable to load bookings.'
            )
        } finally {
            setLoading(false)
        }
    }

    if (!user) return <Navigate to="/login" replace />

    const handleCancel = async id => {
        if (!window.confirm('Are you sure you want to cancel this booking?')) {
            return
        }

        try {
            await cancelBooking(id)
            await loadBookings()
            setMessage('Booking cancelled successfully.')
        } catch (error) {
            setMessage(
                error.response?.data?.message ||
                'Unable to cancel booking.'
            )
        }
    }

    const money = amount =>
        '₹' + Number(amount || 0).toLocaleString('en-IN')

    const formatDate = date =>
        new Date(date).toLocaleDateString('en-IN', {
            day: 'numeric',
            month: 'short',
            year: 'numeric'
        })

    const formatDateTime = date =>
        new Date(date).toLocaleString('en-IN', {
            day: 'numeric',
            month: 'short',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        })

    const getStatusStyle = status => {
        switch (status) {
            case 'confirmed':
                return 'bg-green-100 text-green-700'

            case 'pending_payment':
                return 'bg-amber-100 text-amber-700'

            default:
                return 'bg-rose-100 text-rose-700'
        }
    }

    const getStatusLabel = status => {
        switch (status) {
            case 'confirmed':
                return 'Confirmed'

            case 'pending_payment':
                return 'Payment Pending'

            default:
                return 'Cancelled'
        }
    }

    return (
        <div className="wrap py-12">

            <div className="mb-8">
                <p className="font-semibold text-lagoon">
                    WANDERLUST
                </p>

                <h1 className="mt-2 text-3xl font-bold">
                    My Bookings
                </h1>

                <p className="mt-2 text-slate-500">
                    Manage your trips and reservations.
                </p>
            </div>

            <div className="mb-8 rounded-2xl bg-mist p-6">
                <p className="text-sm text-slate-500">
                    Total Bookings
                </p>

                <h2 className="mt-2 text-4xl font-bold text-lagoon">
                    {bookings.length}
                </h2>
            </div>

            {message && (
                <p role="status" className="mb-5 text-sm font-medium text-lagoon">
                    {message}
                </p>
            )}

            {loading ? (
                <p className="py-10 text-center">
                    Loading your bookings...
                </p>
            ) : bookings.length === 0 ? (

                <div className="rounded-2xl border border-dashed border-slate-300 py-16 text-center">

                    <CalendarDays
                        size={45}
                        className="mx-auto text-lagoon"
                    />

                    <h2 className="mt-4 text-xl font-bold">
                        No bookings yet
                    </h2>

                    <p className="mt-2 text-slate-500">
                        Your upcoming trips will appear here.
                    </p>

                    <Link to="/explore" className="btn mt-6 inline-block">
                        Explore Properties
                    </Link>

                </div>

            ) : (

                <div className="space-y-5">

                    {bookings.map(booking => {
                        const property = booking.property || {}
                        const status = booking.status?.toLowerCase()

                        const nights = Math.max(
                            0,
                            Math.ceil(
                                (new Date(booking.checkOut) -
                                    new Date(booking.checkIn)) / 86400000
                            )
                        )

                        return (

                            <article
                                key={booking._id}
                                className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
                            >

                                <div className="grid md:grid-cols-[240px_1fr]">

                                    {property.images?.[0] ? (
                                        <img
                                            src={property.images[0]}
                                            alt={property.title}
                                            className="h-52 w-full object-cover md:h-full"
                                        />
                                    ) : (
                                        <div className="grid h-52 place-items-center bg-mist text-slate-500 md:h-full">
                                            Property image unavailable
                                        </div>
                                    )}

                                    <div className="space-y-4 p-5">

                                        <div className="flex flex-wrap items-start justify-between gap-3">

                                            <div>
                                                <h2 className="text-xl font-bold">
                                                    {property.title || 'Property'}
                                                </h2>

                                                <p className="mt-1 flex items-center gap-1 text-sm text-slate-500">
                                                    <MapPin size={15} />
                                                    {property.location}
                                                </p>
                                            </div>

                                            <span className={`rounded-full px-3 py-1 text-sm font-semibold ${getStatusStyle(status)}`}>
                                                {getStatusLabel(status)}
                                            </span>

                                        </div>

                                        <div className="grid gap-3 text-sm sm:grid-cols-2">

                                            <p className="flex items-center gap-2">
                                                <CalendarDays size={17} />
                                                Check-in: {formatDate(booking.checkIn)}
                                            </p>

                                            <p className="flex items-center gap-2">
                                                <CalendarDays size={17} />
                                                Check-out: {formatDate(booking.checkOut)}
                                            </p>

                                            <p className="flex items-center gap-2">
                                                <Clock size={17} />
                                                {nights} nights
                                            </p>

                                            <p>
                                                Guests: {booking.guests}
                                            </p>

                                        </div>

                                        {status === 'pending_payment' && (
                                            <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">

                                                <p className="font-semibold text-amber-800">
                                                    Payment Required
                                                </p>

                                                <p className="mt-2 text-sm text-amber-700">
                                                    Complete your payment before:
                                                </p>

                                                <p className="mt-1 font-bold text-amber-900">
                                                    {formatDateTime(booking.paymentDeadline)}
                                                </p>

                                                <button
                                                    disabled
                                                    className="mt-4 flex cursor-not-allowed items-center gap-2 rounded-xl bg-slate-300 px-5 py-3 text-sm font-semibold text-slate-600"
                                                >
                                                    <CreditCard size={17} />
                                                    Pay Now (Coming Soon)
                                                </button>

                                            </div>
                                        )}

                                        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">

                                            <p className="text-lg font-bold text-lagoon">
                                                {money(booking.totalPrice)}
                                            </p>

                                            {status !== 'cancelled' && (
                                                <button
                                                    onClick={() => handleCancel(booking._id)}
                                                    className="flex items-center gap-2 rounded-xl border border-rose-200 px-4 py-2 text-sm font-medium text-rose-600 hover:bg-rose-50"
                                                >
                                                    <XCircle size={17} />
                                                    Cancel Booking
                                                </button>
                                            )}

                                        </div>

                                    </div>

                                </div>

                            </article>

                        )
                    })}

                </div>

            )}

        </div>
    )
}