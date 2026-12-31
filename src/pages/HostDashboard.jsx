import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getMyProperties, getHostBookings } from '../services/api'

export default function HostDashboard() {

    const [properties, setProperties] = useState([])
    const [bookings, setBookings] = useState([])
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        const fetchDashboard = async () => {
            try {
                const [propertyData, bookingData] = await Promise.all([
                    getMyProperties(),
                    getHostBookings()
                ])

                setProperties(propertyData || [])
                setBookings(bookingData || [])

            } catch (error) {
                console.error('Dashboard error:', error)
            } finally {
                setLoading(false)
            }
        }

        fetchDashboard()
    }, [])

    const today = new Date()
    today.setHours(0, 0, 0, 0)

    const upcomingBookings = bookings.filter(booking => {
        return (
            booking.status === 'confirmed' &&
            new Date(booking.checkIn) >= today
        )
    })

    const recentBookings = [...bookings].slice(0, 5)

    if (loading) {
        return <div className="wrap py-20 text-center">Loading Dashboard...</div>
    }

    return (
        <div className="wrap py-10">

            <div className="flex flex-wrap justify-between items-center gap-4 mb-8">
                <div>
                    <h1 className="text-3xl font-bold text-ink">
                        Host Dashboard
                    </h1>
                    <p className="text-slate-500 mt-2">
                        Manage your properties and bookings.
                    </p>
                </div>

                <Link
                    to="/host/add-property"
                    className="rounded-xl bg-ink text-white px-5 py-3"
                >
                    + Add Property
                </Link>
            </div>

            {/* Dashboard Statistics */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 mb-10">

                <div className="rounded-2xl border p-6 bg-white">
                    <p className="text-slate-500">Total Properties</p>
                    <h2 className="text-3xl font-bold mt-2">
                        {properties.length}
                    </h2>
                </div>

                <div className="rounded-2xl border p-6 bg-white">
                    <p className="text-slate-500">Total Bookings</p>
                    <h2 className="text-3xl font-bold mt-2">
                        {bookings.length}
                    </h2>
                </div>

                <div className="rounded-2xl border p-6 bg-white">
                    <p className="text-slate-500">Upcoming Bookings</p>
                    <h2 className="text-3xl font-bold mt-2">
                        {upcomingBookings.length}
                    </h2>
                </div>

            </div>

            {/* Quick Actions */}
            <div className="mb-10">
                <h2 className="text-xl font-bold mb-4">Quick Actions</h2>

                <div className="flex flex-wrap gap-4">
                    <Link
                        to="/host/add-property"
                        className="border rounded-xl px-5 py-3"
                    >
                        Add Property
                    </Link>

                    <Link
                        to="/host/my-listings"
                        className="border rounded-xl px-5 py-3"
                    >
                        Manage Listings
                    </Link>

                    <Link
                        to="/host/bookings"
                        className="border rounded-xl px-5 py-3"
                    >
                        Manage Bookings
                    </Link>
                </div>
            </div>

            {/* Recent Bookings */}
            <div>
                <h2 className="text-xl font-bold mb-4">Recent Bookings</h2>

                {recentBookings.length === 0 ? (
                    <div className="rounded-2xl border p-8 text-center text-slate-500">
                        No bookings available yet.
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
                                    <th className="p-4">Status</th>
                                </tr>
                            </thead>

                            <tbody>
                                {recentBookings.map(booking => (
                                    <tr key={booking._id} className="border-t">
                                        <td className="p-4">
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

                                        <td className="p-4 capitalize">
                                            {booking.status.replace('_', ' ')}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

        </div>
    )
}