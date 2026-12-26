import { useEffect, useRef, useState } from 'react'
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom'

import {
    Compass,
    Heart,
    User,
    Building2,
    CalendarDays,
    Menu,
    Bell,
    CheckCheck,
    Loader2,
    LogOut,
    Settings,
    Home
} from 'lucide-react'

import { useApp } from '../context/AppContext'

import {
    getNotifications,
    markNotificationAsRead,
    markAllNotificationsAsRead
} from '../services/api'

export default function Layout() {
    const { pathname } = useLocation()
    const navigate = useNavigate()
    const { user, logout } = useApp()

    const [accountMenuOpen, setAccountMenuOpen] = useState(false)
    const [notificationOpen, setNotificationOpen] = useState(false)

    const [notifications, setNotifications] = useState([])
    const [unreadCount, setUnreadCount] = useState(0)
    const [loadingNotifications, setLoadingNotifications] = useState(false)

    const accountMenuRef = useRef(null)
    const accountButtonRef = useRef(null)

    // Close menu when route changes
    useEffect(() => {
        window.scrollTo(0, 0)
        setAccountMenuOpen(false)
        setNotificationOpen(false)
    }, [pathname])

    // Close dropdown when clicking outside
    useEffect(() => {
        const handleOutsideClick = (event) => {
            if (
                accountMenuRef.current &&
                !accountMenuRef.current.contains(event.target) &&
                accountButtonRef.current &&
                !accountButtonRef.current.contains(event.target)
            ) {
                setAccountMenuOpen(false)
                setNotificationOpen(false)
            }
        }

        document.addEventListener('mousedown', handleOutsideClick)
        document.addEventListener('touchstart', handleOutsideClick)

        return () => {
            document.removeEventListener('mousedown', handleOutsideClick)
            document.removeEventListener('touchstart', handleOutsideClick)
        }
    }, [])

    // Fetch notifications
    const fetchNotifications = async () => {
        if (!user) {
            setNotifications([])
            setUnreadCount(0)
            return
        }

        try {
            setLoadingNotifications(true)

            const data = await getNotifications()

            setNotifications(data.notifications || [])
            setUnreadCount(data.unreadCount || 0)

        } catch (error) {
            console.error('Failed to fetch notifications:', error)
        } finally {
            setLoadingNotifications(false)
        }
    }

    // Fetch notifications every 30 seconds
    useEffect(() => {
        if (!user) {
            setNotifications([])
            setUnreadCount(0)
            return
        }

        fetchNotifications()

        const interval = setInterval(fetchNotifications, 30000)

        return () => clearInterval(interval)
    }, [user])

    // Mark one notification as read
    const handleMarkAsRead = async (id) => {
        const selectedNotification = notifications.find(
            notification => notification._id === id
        )

        if (!selectedNotification || selectedNotification.isRead) {
            return
        }

        try {
            await markNotificationAsRead(id)

            setNotifications(previous =>
                previous.map(notification =>
                    notification._id === id
                        ? { ...notification, isRead: true }
                        : notification
                )
            )

            setUnreadCount(previous => Math.max(0, previous - 1))

        } catch (error) {
            console.error('Failed to mark notification as read:', error)
        }
    }

    // Mark all notifications as read
    const handleMarkAllAsRead = async () => {
        try {
            await markAllNotificationsAsRead()

            setNotifications(previous =>
                previous.map(notification => ({
                    ...notification,
                    isRead: true
                }))
            )

            setUnreadCount(0)

        } catch (error) {
            console.error('Failed to mark all notifications as read:', error)
        }
    }

    // Logout
    const handleLogout = () => {
        setAccountMenuOpen(false)
        logout()
        navigate('/login')
    }

    const userInitial = user?.name?.charAt(0)?.toUpperCase() || 'U'

    const navLinks = [
        { to: '/explore', label: 'Explore' },
        { to: '/host/my-listings', label: 'My Listings', icon: Building2 },
        { to: '/my-bookings', label: 'My Bookings', icon: CalendarDays },
        { to: '/wishlist', label: 'Wishlist', icon: Heart }
    ]

    return (
        <>
            <header className="sticky top-0 z-40 border-b border-slate-200 bg-white">

                <nav className="wrap flex h-16 items-center justify-between gap-3">

                    {/* Logo */}
                    <Link
                        to="/"
                        className="flex shrink-0 items-center gap-2 font-display text-xl font-extrabold text-lagoon"
                    >
                        <Compass className="text-sun" size={25} />
                        <span>Wanderlust</span>
                    </Link>

                    {/* Desktop Navigation */}
                    <div className="hidden items-center gap-5 text-sm font-semibold lg:flex">

                        {navLinks.map(({ to, label, icon: Icon }) => (
                            <Link
                                key={to}
                                to={to}
                                className="flex items-center gap-1 whitespace-nowrap transition hover:text-lagoon"
                            >
                                {Icon && <Icon size={19} />}
                                {label}
                            </Link>
                        ))}

                    </div>

                    {/* Right Side */}
                    <div className="relative flex shrink-0 items-center gap-3">

                        {/* Become a Host */}
                        {user && (
                            <Link
                                to="/host/add-property"
                                className="hidden items-center rounded-full px-3 py-2 text-sm font-semibold text-ink transition hover:bg-slate-100 sm:flex"
                            >
                                Become a host
                            </Link>
                        )}

                        {/* Account Menu Button */}
                        {user && (
                            <button
                                type="button"
                                ref={accountButtonRef}
                                onClick={() => {
                                    setAccountMenuOpen(previous => !previous)
                                    setNotificationOpen(false)
                                }}
                                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-slate-300 text-ink transition hover:shadow-md"
                                aria-label="Account menu"
                                aria-expanded={accountMenuOpen}
                            >
                                <Menu size={21} />
                            </button>
                        )}

                        {/* Separate Profile Button */}
                        {user && (
                            <Link
                                to="/profile"
                                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-lagoon font-bold text-white transition hover:shadow-md"
                                aria-label="Profile"
                            >
                                {userInitial}
                            </Link>
                        )}

                        {/* Account Dropdown */}
                        {user && accountMenuOpen && (
                            <div
                                ref={accountMenuRef}
                                className="absolute right-0 top-14 z-50 w-[min(320px,calc(100vw-24px))] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl"
                            >

                                {/* User Details */}
                                <div className="border-b border-slate-100 px-5 py-4">
                                    <p className="font-bold text-ink">
                                        {user.name}
                                    </p>

                                    <p className="mt-1 truncate text-sm text-slate-500">
                                        {user.email}
                                    </p>
                                </div>

                                {/* Account Links */}
                                <div className="py-2">

                                    <Link
                                        to="/profile"
                                        onClick={() => setAccountMenuOpen(false)}
                                        className="flex items-center gap-3 px-5 py-3 text-sm font-medium text-ink hover:bg-slate-50"
                                    >
                                        <User size={18} />
                                        Profile
                                    </Link>

                                    <Link
                                        to="/profile"
                                        onClick={() => setAccountMenuOpen(false)}
                                        className="flex items-center gap-3 px-5 py-3 text-sm font-medium text-ink hover:bg-slate-50"
                                    >
                                        <Settings size={18} />
                                        Account Settings
                                    </Link>

                                    <Link
                                        to="/explore"
                                        onClick={() => setAccountMenuOpen(false)}
                                        className="flex items-center gap-3 px-5 py-3 text-sm font-medium text-ink hover:bg-slate-50"
                                    >
                                        <Home size={18} />
                                        Explore
                                    </Link>

                                    <Link
                                        to="/host/my-listings"
                                        onClick={() => setAccountMenuOpen(false)}
                                        className="flex items-center gap-3 px-5 py-3 text-sm font-medium text-ink hover:bg-slate-50"
                                    >
                                        <Building2 size={18} />
                                        My Listings
                                    </Link>

                                    <Link
                                        to="/my-bookings"
                                        onClick={() => setAccountMenuOpen(false)}
                                        className="flex items-center gap-3 px-5 py-3 text-sm font-medium text-ink hover:bg-slate-50"
                                    >
                                        <CalendarDays size={18} />
                                        My Bookings
                                    </Link>

                                    <Link
                                        to="/wishlist"
                                        onClick={() => setAccountMenuOpen(false)}
                                        className="flex items-center gap-3 px-5 py-3 text-sm font-medium text-ink hover:bg-slate-50"
                                    >
                                        <Heart size={18} />
                                        Wishlist
                                    </Link>

                                    {/* Notifications Button */}
                                    <button
                                        type="button"
                                        onClick={() => {
                                            const opening = !notificationOpen
                                            setNotificationOpen(opening)

                                            if (opening) {
                                                fetchNotifications()
                                            }
                                        }}
                                        className="flex w-full items-center gap-3 px-5 py-3 text-sm font-medium text-ink hover:bg-slate-50"
                                    >
                                        <Bell size={18} />

                                        Notifications

                                        {unreadCount > 0 && (
                                            <span className="ml-auto rounded-full bg-red-500 px-2 py-1 text-xs font-bold text-white">
                                                {unreadCount > 99 ? '99+' : unreadCount}
                                            </span>
                                        )}
                                    </button>

                                </div>

                                {/* Notification Panel */}
                                {notificationOpen && (
                                    <div className="border-t border-slate-200">

                                        {/* Notification Header */}
                                        <div className="flex items-center justify-between gap-2 px-4 py-3">

                                            <div>
                                                <h3 className="text-sm font-bold text-ink">
                                                    Notifications
                                                </h3>

                                                <p className="text-xs text-slate-500">
                                                    {unreadCount} unread notifications
                                                </p>
                                            </div>

                                            {unreadCount > 0 && (
                                                <button
                                                    type="button"
                                                    onClick={handleMarkAllAsRead}
                                                    className="flex items-center gap-1 whitespace-nowrap text-xs font-semibold text-lagoon hover:underline"
                                                >
                                                    <CheckCheck size={15} />
                                                    Mark all read
                                                </button>
                                            )}

                                        </div>

                                        {/* Notification List */}
                                        <div className="max-h-72 overflow-y-auto">

                                            {loadingNotifications && notifications.length === 0 ? (

                                                <div className="flex justify-center p-6">
                                                    <Loader2
                                                        className="animate-spin text-lagoon"
                                                        size={24}
                                                    />
                                                </div>

                                            ) : notifications.length === 0 ? (

                                                <div className="px-4 py-7 text-center">
                                                    <Bell
                                                        size={28}
                                                        className="mx-auto mb-2 text-slate-300"
                                                    />

                                                    <p className="text-sm font-semibold text-ink">
                                                        No notifications yet
                                                    </p>
                                                </div>

                                            ) : (

                                                notifications.map(notification => (
                                                    <button
                                                        type="button"
                                                        key={notification._id}
                                                        onClick={() => handleMarkAsRead(notification._id)}
                                                        className={`block w-full border-t border-slate-100 px-4 py-3 text-left transition hover:bg-slate-50 ${
                                                            !notification.isRead
                                                                ? 'bg-blue-50/60'
                                                                : ''
                                                        }`}
                                                    >

                                                        <div className="flex items-start justify-between gap-2">

                                                            <p className="text-sm font-semibold text-ink">
                                                                {notification.title}
                                                            </p>

                                                            {!notification.isRead && (
                                                                <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-blue-600" />
                                                            )}

                                                        </div>

                                                        <p className="mt-1 text-xs leading-relaxed text-slate-600">
                                                            {notification.message}
                                                        </p>

                                                        <div className="mt-2 flex items-center justify-between">

                                                            <span className="text-xs text-slate-400">
                                                                {new Date(notification.createdAt).toLocaleString('en-IN', {
                                                                    day: 'numeric',
                                                                    month: 'short',
                                                                    hour: '2-digit',
                                                                    minute: '2-digit'
                                                                })}
                                                            </span>

                                                            {!notification.isRead && (
                                                                <span className="text-xs font-semibold text-lagoon">
                                                                    Mark as read
                                                                </span>
                                                            )}

                                                        </div>

                                                    </button>
                                                ))

                                            )}

                                        </div>

                                    </div>
                                )}

                                {/* Logout */}
                                <div className="border-t border-slate-100 py-2">

                                    <button
                                        type="button"
                                        onClick={handleLogout}
                                        className="flex w-full items-center gap-3 px-5 py-3 text-sm font-semibold text-red-600 hover:bg-slate-50"
                                    >
                                        <LogOut size={18} />
                                        Log Out
                                    </button>

                                </div>

                            </div>
                        )}

                    </div>

                </nav>

            </header>

            {/* Page Content */}
            <main className="min-h-[70vh]">
                <Outlet />
            </main>

            {/* Footer */}
            <footer className="mt-16 bg-ink py-10 text-white">

                <div className="wrap flex flex-wrap justify-between gap-6">

                    <div>
                        <p className="font-display text-xl font-bold">
                            Wanderlust
                        </p>

                        <p className="mt-1 text-sm text-slate-300">
                            Discover Places. Experience More.
                        </p>
                    </div>

                    <div className="flex flex-wrap gap-6 text-sm">

                        <Link to="/explore" className="transition hover:text-sun">
                            All stays
                        </Link>

                        <Link to="/wishlist" className="transition hover:text-sun">
                            Wishlist
                        </Link>

                        <Link to="/my-bookings" className="transition hover:text-sun">
                            My Bookings
                        </Link>

                        <Link to="/host/add-property" className="transition hover:text-sun">
                            Become a Host
                        </Link>

                        <Link to="/host/my-listings" className="transition hover:text-sun">
                            My Listings
                        </Link>

                        <Link to="/signup" className="transition hover:text-sun">
                            Sign up
                        </Link>

                    </div>

                </div>

            </footer>
        </>
    )
}



