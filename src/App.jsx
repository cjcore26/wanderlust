import { Routes, Route } from 'react-router-dom'

import Layout from './layouts/Layout'

import Home from './pages/Home'
import Explore from './pages/Explore'
import Details from './pages/PropertyDetails'
import Wishlist from './pages/Wishlist'
import Auth from './pages/Auth'
import AddProperty from './pages/AddProperty'
import MyListings from './pages/MyListings'
import MyBookings from './pages/MyBookings'
import Profile from './pages/Profile'
import HostDashboard from './pages/HostDashboard'
import HostBookings from './pages/HostBookings'


export default function App() {
    return (
        <Routes>
            <Route element={<Layout />}>
                <Route index element={<Home />} />

                <Route path="/explore" element={<Explore />} />

                <Route path="/property/:id" element={<Details />} />

                <Route path="/wishlist" element={<Wishlist />} />

                <Route path="/host/add-property" element={<AddProperty />} />

                <Route path="/host/my-listings" element={<MyListings />} />

                <Route path="/my-bookings" element={<MyBookings />} />

                <Route path="/login" element={<Auth mode="login" />} />

                <Route path="/signup" element={<Auth mode="signup" />} />

                <Route path="/forgot-password" element={<Auth mode="forgot-password" />} />

                <Route path="/profile/*" element={<Profile />} />

                <Route path="/host/dashboard" element={<HostDashboard />} />

                <Route path="/host/bookings" element={<HostBookings />} />

                <Route
                    path="*"
                    element={
                        <div className="wrap py-24 text-center">
                            <h1 className="text-3xl font-bold text-ink">
                                Page not found
                            </h1>

                            <p className="mt-3 text-slate-600">
                                Use the menu to continue.
                            </p>
                        </div>
                    }
                />
            </Route>
        </Routes>
    )
}