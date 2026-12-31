import { useEffect, useState } from 'react'
import { getHostBookings } from '../services/api'

export default function HostBookings() {

    const [bookings, setBookings] = useState([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')

    useEffect(() => {
        const fetchBookings = async () => {
            try {
                const data = await getHostBookings()
                setBookings(data || [])
            } catch (err) {
                console.error('Host bookings error:', err)
                setError('Unable to load bookings.')
            } finally {
                setLoading(false)
            }
        }

        fetchBookings()
    }, [])

    if (loading) {
        return (
            <div className="wrap py-20 text-center">
                Loading bookings...
            </div>
        )
    }

    return (
        <div className="wrap py-10">

            <div className="mb-8">
                <h1 className="text-3xl font-bold text-ink">
                    Booking Management
                </h1>

                <p className="text-slate-500 mt-2">
                    View and manage bookings received for your properties.
                </p>
            </div>

            <div className="rounded-2xl border bg-white p-6 mb-8">
                <p className="text-slate-500">Total Bookings</p>

                <h2 className="text-3xl font-bold mt-2">
                    {bookings.length}
                </h2>
            </div>

            {error ? (
                <div className="rounded-xl border border-red-200 bg-red-50 p-5 text-red-600">
                    {error}
                </div>
            ) : bookings.length === 0 ? (
                <div className="rounded-2xl border p-10 text-center text-slate-500">
                    <h2 className="text-xl font-semibold text-ink">
                        No Bookings Yet
                    </h2>

                    <p className="mt-2">
                        Customer bookings will appear here.
                    </p>
                </div>
            ) : (
                <div className="overflow-x-auto rounded-2xl border">

                    <table className="w-full text-left">

                        <thead className="bg-slate-50">
                            <tr>
                                <th className="p-4">Property</th>
                                <th className="p-4">Customer</th>
                                <th className="p-4">Check In</th>
                                <th className="p-4">Check Out</th>
                                <th className="p-4">Guests</th>
                                <th className="p-4">Total Price</th>
                                <th className="p-4">Status</th>
                            </tr>
                        </thead>

                        <tbody>
                            {bookings.map(booking => (
                                <tr key={booking._id} className="border-t">

                                    <td className="p-4 font-medium">
                                        {booking.property?.title || 'Property'}
                                    </td>

                                    <td className="p-4">
                                        {booking.user?.name || 'Customer'}
                                    </td>

                                    <td className="p-4">
                                        {new Date(booking.checkIn).toLocaleDateString('en-IN')}
                                    </td>

                                    <td className="p-4">
                                        {new Date(booking.checkOut).toLocaleDateString('en-IN')}
                                    </td>

                                    <td className="p-4">
                                        {booking.guests}
                                    </td>

                                    <td className="p-4">
                                        ₹{Number(booking.totalPrice || 0).toLocaleString('en-IN')}
                                    </td>

                                    <td className="p-4 capitalize">
                                        {booking.status?.replace('_', ' ')}
                                    </td>

                                </tr>
                            ))}
                        </tbody>

                    </table>
                </div>
            )}

        </div>
    )
}