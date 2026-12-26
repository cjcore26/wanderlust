import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
    User, Shield, CalendarDays, Heart, Home,
    Trash2, LogOut, Edit, Save, X,
    Eye, EyeOff, ShieldCheck, ChevronRight,
    LockKeyhole, Mail, Phone, Calendar,
    AlertTriangle
} from 'lucide-react'

import { useApp } from '../context/AppContext'

import {
    updateProfile,
    changePassword,
    deactivateAccount,
    deleteAccount
} from '../services/api'


export default function Profile() {

    const { user, setUser, logout } = useApp()
    const navigate = useNavigate()

    const [activeSection, setActiveSection] = useState('personal')

    const [editing, setEditing] = useState(false)
    const [saving, setSaving] = useState(false)

    const [message, setMessage] = useState('')
    const [error, setError] = useState('')

    // Password
    const [passwordFormOpen, setPasswordFormOpen] = useState(false)
    const [changingPassword, setChangingPassword] = useState(false)

    const [showCurrent, setShowCurrent] = useState(false)
    const [showNew, setShowNew] = useState(false)
    const [showConfirm, setShowConfirm] = useState(false)

    const [passwordForm, setPasswordForm] = useState({
        currentPassword: '',
        newPassword: '',
        confirmPassword: ''
    })

    // Profile
    const [form, setForm] = useState({
        name: user?.name || '',
        email: user?.email || '',
        phone: user?.phone || ''
    })

    // Deactivate
    const [showDeactivateModal, setShowDeactivateModal] = useState(false)
    const [deactivating, setDeactivating] = useState(false)
    const [deactivatePassword, setDeactivatePassword] = useState('')
    const [deactivateError, setDeactivateError] = useState('')

    // Delete
    const [showDeleteModal, setShowDeleteModal] = useState(false)
    const [deleting, setDeleting] = useState(false)
    const [deletePassword, setDeletePassword] = useState('')
    const [deleteConfirmation, setDeleteConfirmation] = useState('')
    const [deleteError, setDeleteError] = useState('')


    if (!user) {
        return (
            <div className="min-h-[70vh] flex flex-col items-center justify-center text-center px-4">

                <User size={45} className="text-lagoon" />

                <h1 className="mt-4 text-3xl font-bold">
                    Please Log In
                </h1>

                <p className="mt-3 text-slate-500">
                    Log in to manage your account settings.
                </p>

                <Link to="/login" className="btn mt-6">
                    Log In
                </Link>

            </div>
        )
    }


    // Member Since
    const memberSince = user?.createdAt
        ? new Date(user.createdAt).toLocaleDateString('en-IN', {
            day: 'numeric',
            month: 'long',
            year: 'numeric'
        })
        : 'Member'


    // Profile Completion
    const completion = Math.round(
        [user?.name, user?.email, user?.phone]
            .filter(value => value?.trim()).length / 3 * 100
    )


    // Clear Messages
    const clearMessages = () => {
        setMessage('')
        setError('')
    }


    // Update Profile
    const handleSave = async (e) => {

        e.preventDefault()

        clearMessages()

        if (!form.name.trim() || !form.email.trim()) {
            setError('Please fill in your name and email.')
            return
        }

        const phone = form.phone.trim()

        if (phone && !/^[6-9]\d{9}$/.test(phone)) {
            setError('Enter a valid 10-digit Indian mobile number.')
            return
        }

        try {

            setSaving(true)

            const response = await updateProfile({
                name: form.name.trim(),
                email: form.email.trim(),
                phone
            })

            const updatedUser = {
                ...user,
                ...response.user
            }

            setUser(updatedUser)

            setForm({
                name: updatedUser.name || '',
                email: updatedUser.email || '',
                phone: updatedUser.phone || ''
            })

            setEditing(false)

            setMessage('Profile updated successfully!')

        } catch (err) {

            setError(
                err.response?.data?.message ||
                err.message ||
                'Failed to update profile.'
            )

        } finally {

            setSaving(false)

        }
    }


    // Change Password
    const handlePasswordChange = async (e) => {

        e.preventDefault()

        clearMessages()

        const {
            currentPassword,
            newPassword,
            confirmPassword
        } = passwordForm

        if (!currentPassword || !newPassword || !confirmPassword) {
            setError('Please fill in all password fields.')
            return
        }

        if (newPassword.length < 8) {
            setError('New password must be at least 8 characters.')
            return
        }

        if (newPassword !== confirmPassword) {
            setError('New passwords do not match.')
            return
        }

        if (currentPassword === newPassword) {
            setError('New password must be different from current password.')
            return
        }

        try {

            setChangingPassword(true)

            const response = await changePassword({
                currentPassword,
                newPassword
            })

            setMessage(response.message || 'Password changed successfully!')

            setPasswordForm({
                currentPassword: '',
                newPassword: '',
                confirmPassword: ''
            })

            setPasswordFormOpen(false)

            setShowCurrent(false)
            setShowNew(false)
            setShowConfirm(false)

        } catch (err) {

            setError(
                err.response?.data?.message ||
                err.message ||
                'Failed to change password.'
            )

        } finally {

            setChangingPassword(false)

        }
    }


    // Deactivate Account
    const handleDeactivate = async (e) => {

        e.preventDefault()

        setDeactivateError('')

        if (!deactivatePassword) {
            setDeactivateError('Please enter your password.')
            return
        }

        try {

            setDeactivating(true)

            await deactivateAccount({
                password: deactivatePassword
            })

            logout()

            navigate('/login', {
                state: {
                    message: 'Your account has been deactivated successfully.'
                }
            })

        } catch (err) {

            setDeactivateError(
                err.response?.data?.message ||
                err.message ||
                'Failed to deactivate account.'
            )

        } finally {

            setDeactivating(false)

        }
    }


    // Delete Account
    const handleDeleteAccount = async (e) => {

        e.preventDefault()

        setDeleteError('')

        if (!deletePassword) {
            setDeleteError('Please enter your password.')
            return
        }

        if (deleteConfirmation !== 'DELETE') {
            setDeleteError('Please type DELETE to confirm.')
            return
        }

        try {

            setDeleting(true)

            await deleteAccount({
                password: deletePassword
            })

            logout()

            navigate('/login', {
                state: {
                    message: 'Your account has been permanently removed.'
                }
            })

        } catch (err) {

            setDeleteError(
                err.response?.data?.message ||
                err.message ||
                'Failed to delete account.'
            )

        } finally {

            setDeleting(false)

        }
    }


    // Logout
    const handleLogout = () => {
        logout()
        navigate('/login')
    }


    // Sidebar Navigation
    const navigation = [

        {
            title: 'Account',
            items: [
                { id: 'personal', label: 'Personal Information', icon: User },
                { id: 'security', label: 'Login & Security', icon: Shield }
            ]
        },

        {
            title: 'Your Activity',
            items: [
                { id: 'bookings', label: 'My Bookings', icon: CalendarDays },
                { id: 'wishlist', label: 'My Wishlist', icon: Heart },
                { id: 'listings', label: 'My Listings', icon: Home }
            ]
        },

        {
            title: 'Account Management',
            items: [
                { id: 'management', label: 'Account Management', icon: Trash2 }
            ]
        }

    ]


    const PasswordInput = ({
        label,
        value,
        onChange,
        visible,
        toggle
    }) => (

        <label className="block text-sm font-medium text-slate-700">

            {label}

            <div className="relative mt-2">

                <input
                    required
                    type={visible ? 'text' : 'password'}
                    minLength={label === 'New Password' || label === 'Confirm New Password' ? 8 : undefined}
                    className="w-full rounded-xl border border-slate-300 px-4 py-3 pr-12 outline-none transition focus:border-lagoon focus:ring-2 focus:ring-lagoon/10"
                    value={value}
                    onChange={onChange}
                />

                <button
                    type="button"
                    onClick={toggle}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500"
                >
                    {visible ? <EyeOff size={19} /> : <Eye size={19} />}
                </button>

            </div>

        </label>
    )


    // Page Heading
    const pageTitles = {
        personal: 'Personal Information',
        security: 'Login & Security',
        bookings: 'My Bookings',
        wishlist: 'My Wishlist',
        listings: 'My Listings',
        management: 'Account Management'
    }


    return (

        <div className="min-h-screen bg-white">

            {/* MAIN LAYOUT */}

            <div className="mx-auto grid min-h-[80vh] w-full max-w-7xl grid-cols-1 md:grid-cols-[310px_minmax(0,1fr)]">

                {/* LEFT SIDEBAR */}

                {/* RESPONSIVE SIDEBAR */}

                <aside className="border-b border-slate-200 p-4 md:border-b-0 md:border-r md:p-7">

                    <h1 className="mb-4 text-xl font-bold text-slate-900 md:mb-7 md:text-2xl">
                        Account settings
                    </h1>

                    {/* USER CARD - DESKTOP */}

                    <div className="mb-7 hidden items-center gap-3 rounded-xl bg-slate-50 p-4 md:flex">

                        <div className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-lagoon text-xl font-bold text-white">
                            {user.name?.charAt(0)?.toUpperCase() || 'U'}
                        </div>

                        <div className="min-w-0">
                            <p className="truncate font-bold text-slate-900">
                                {user.name}
                            </p>

                            <p className="truncate text-sm text-slate-500">
                                {user.email}
                            </p>
                        </div>

                    </div>


                    {/* NAVIGATION */}

                    <div className="flex gap-2 overflow-x-auto pb-2 md:block md:space-y-7 md:overflow-visible md:pb-0">

                        {navigation.map(group => (

                            <div key={group.title} className="shrink-0 md:w-full">

                                <p className="mb-3 hidden px-3 text-xs font-bold uppercase tracking-wider text-slate-400 md:block">
                                    {group.title}
                                </p>

                                <div className="flex gap-2 md:block md:space-y-1">

                                    {group.items.map(item => {

                                        const Icon = item.icon

                                        return (

                                            <button
                                                key={item.id}
                                                onClick={() => {
                                                    setActiveSection(item.id)
                                                    clearMessages()
                                                }}
                                                className={`flex shrink-0 items-center gap-2 rounded-xl px-4 py-3 text-sm font-medium transition md:w-full md:gap-3 md:text-left ${activeSection === item.id
                                                    ? 'bg-slate-100 text-slate-950'
                                                    : 'text-slate-600 hover:bg-slate-50'
                                                    }`}
                                            >

                                                <Icon size={19} />

                                                <span className="whitespace-nowrap md:flex-1">
                                                    {item.label}
                                                </span>

                                                {activeSection === item.id && (
                                                    <ChevronRight size={17} className="hidden md:block" />
                                                )}

                                            </button>

                                        )

                                    })}

                                </div>

                            </div>

                        ))}

                    </div>


                    {/* LOGOUT */}

                    <div className="mt-5 hidden border-t border-slate-200 pt-5 md:block">

                        <button
                            onClick={handleLogout}
                            className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold text-rose-600 transition hover:bg-rose-50"
                        >
                            <LogOut size={20} />
                            Log Out
                        </button>

                    </div>

                </aside>


                {/* RIGHT CONTENT */}

                <main className="min-w-0 w-full overflow-x-hidden px-4 py-6 sm:px-8 sm:py-8 md:px-10 lg:px-16">

                    <div className="mx-auto max-w-3xl">


                        {/* PAGE TITLE */}

                        <div className="mb-9">

                            <p className="text-sm font-semibold uppercase tracking-widest text-lagoon">
                                WANDERLUST ACCOUNT
                            </p>

                            <h2 className="mt-2 break-words text-2xl font-bold text-slate-900 sm:text-3xl">

                                {pageTitles[activeSection]}
                            </h2>

                            <p className="mt-2 text-sm leading-6 text-slate-500">
                                Manage your account information and preferences.
                            </p>

                        </div>


                        {/* MESSAGES */}

                        {message && (

                            <div className="mb-6 rounded-xl bg-green-50 p-4 text-sm text-green-700">
                                {message}
                            </div>

                        )}

                        {error && (

                            <div className="mb-6 rounded-xl bg-rose-50 p-4 text-sm text-rose-700">
                                {error}
                            </div>

                        )}


                        {/* PERSONAL INFORMATION */}

                        {activeSection === 'personal' && (

                            <div>

                                <div className="mb-8 flex flex-wrap items-center gap-5">

                                    <div className="grid h-20 w-20 place-items-center rounded-full bg-lagoon text-3xl font-bold text-white">
                                        {user.name?.charAt(0)?.toUpperCase() || 'U'}
                                    </div>

                                    <div>

                                        <h3 className="text-xl font-bold text-slate-900">
                                            {user.name}
                                        </h3>

                                        <p className="mt-1 text-sm text-slate-500">
                                            {user.email}
                                        </p>

                                        <span className="mt-2 inline-flex items-center gap-1 rounded-full bg-green-50 px-3 py-1 text-xs font-semibold text-green-700">
                                            <ShieldCheck size={14} />
                                            Active Member
                                        </span>

                                    </div>

                                </div>


                                {/* PROFILE COMPLETION */}

                                <div className="mb-8 rounded-2xl bg-slate-50 p-5">

                                    <div className="mb-3 flex justify-between text-sm">

                                        <span className="font-semibold">
                                            Profile Completion
                                        </span>

                                        <span className="font-bold text-lagoon">
                                            {completion}%
                                        </span>

                                    </div>

                                    <div className="h-2 overflow-hidden rounded-full bg-slate-200">

                                        <div
                                            className="h-full rounded-full bg-lagoon transition-all"
                                            style={{ width: `${completion}%` }}
                                        />

                                    </div>

                                    <p className="mt-2 text-xs text-slate-500">
                                        Add your phone number to complete your profile.
                                    </p>

                                </div>


                                {/* INFORMATION */}

                                <div className="flex items-center justify-between border-b border-slate-200 pb-5">

                                    <h3 className="text-xl font-bold">
                                        Personal information
                                    </h3>

                                    {!editing && (

                                        <button
                                            onClick={() => {
                                                setForm({
                                                    name: user.name || '',
                                                    email: user.email || '',
                                                    phone: user.phone || ''
                                                })
                                                setEditing(true)
                                                clearMessages()
                                            }}
                                            className="flex items-center gap-2 text-sm font-semibold underline"
                                        >
                                            <Edit size={16} />
                                            Edit
                                        </button>

                                    )}

                                </div>


                                {!editing ? (

                                    <div>

                                        {[
                                            { label: 'Full Name', value: user.name },
                                            { label: 'Email Address', value: user.email },
                                            { label: 'Phone Number', value: user.phone || 'Not provided' },
                                            { label: 'Member Since', value: memberSince }
                                        ].map(item => (

                                            <div
                                                key={item.label}
                                                className="flex items-center justify-between gap-4 border-b border-slate-200 py-6"
                                            >

                                                <div>

                                                    <p className="font-semibold text-slate-900">
                                                        {item.label}
                                                    </p>

                                                    <p className="mt-1 break-all text-sm text-slate-500">
                                                        {item.value}
                                                    </p>

                                                </div>

                                            </div>

                                        ))}

                                    </div>

                                ) : (

                                    <form onSubmit={handleSave} className="space-y-5 pt-6">

                                        <label className="block text-sm font-semibold">

                                            Full Name

                                            <input
                                                required
                                                className="mt-2 w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-lagoon"
                                                value={form.name}
                                                onChange={e => setForm({
                                                    ...form,
                                                    name: e.target.value
                                                })}
                                            />

                                        </label>


                                        <label className="block text-sm font-semibold">

                                            Email Address

                                            <input
                                                required
                                                type="email"
                                                className="mt-2 w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-lagoon"
                                                value={form.email}
                                                onChange={e => setForm({
                                                    ...form,
                                                    email: e.target.value
                                                })}
                                            />

                                        </label>


                                        <label className="block text-sm font-semibold">

                                            Phone Number

                                            <input
                                                type="tel"
                                                inputMode="numeric"
                                                maxLength={10}
                                                placeholder="10-digit mobile number"
                                                className="mt-2 w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-lagoon"
                                                value={form.phone}
                                                onChange={e => setForm({
                                                    ...form,
                                                    phone: e.target.value.replace(/\D/g, '').slice(0, 10)
                                                })}
                                            />

                                        </label>


                                        <div className="flex flex-wrap gap-3 pt-3">

                                            <button
                                                type="submit"
                                                disabled={saving}
                                                className="btn disabled:opacity-50"
                                            >
                                                <Save size={17} className="inline mr-2" />
                                                {saving ? 'Saving...' : 'Save Changes'}
                                            </button>

                                            <button
                                                type="button"
                                                onClick={() => setEditing(false)}
                                                className="rounded-xl border border-slate-300 px-6 py-3 font-semibold"
                                            >
                                                Cancel
                                            </button>

                                        </div>

                                    </form>

                                )}

                            </div>

                        )}


                        {/* LOGIN & SECURITY */}

                        {activeSection === 'security' && (

                            <div>

                                <div className="min-w-0 flex-1">

                                    <h3 className="break-words font-bold">
                                        Password & Security
                                    </h3>

                                    <p className="mt-1 break-words text-sm text-slate-500">
                                        Keep your account safe and secure.
                                    </p>

                                </div>  <div className="mb-8 flex min-w-0 items-center gap-3 rounded-2xl bg-slate-50 p-4 sm:gap-4 sm:p-5">

                                    <div className="grid h-12 w-12 place-items-center rounded-xl bg-white text-lagoon">
                                        <LockKeyhole size={24} />
                                    </div>

                                    <div>

                                        <h3 className="font-bold">
                                            Password & Security
                                        </h3>

                                        <p className="mt-1 text-sm text-slate-500">
                                            Keep your account safe and secure.
                                        </p>

                                    </div>

                                </div>


                                <div className="flex items-center justify-between border-b border-slate-200 py-6">

                                    <div>

                                        <h3 className="font-semibold">
                                            Change Password
                                        </h3>

                                        <p className="mt-1 text-sm text-slate-500">
                                            Update your account password.
                                        </p>

                                    </div>

                                    <button
                                        onClick={() => {
                                            setPasswordFormOpen(!passwordFormOpen)
                                            clearMessages()
                                        }}
                                        className="text-sm font-semibold underline"
                                    >
                                        {passwordFormOpen ? 'Cancel' : 'Update'}
                                    </button>

                                </div>


                                {passwordFormOpen && (

                                    <form
                                        onSubmit={handlePasswordChange}
                                        className="space-y-5 pt-6"
                                    >

                                        <PasswordInput
                                            label="Current Password"
                                            value={passwordForm.currentPassword}
                                            onChange={e => setPasswordForm({
                                                ...passwordForm,
                                                currentPassword: e.target.value
                                            })}
                                            visible={showCurrent}
                                            toggle={() => setShowCurrent(!showCurrent)}
                                        />


                                        <PasswordInput
                                            label="New Password"
                                            value={passwordForm.newPassword}
                                            onChange={e => setPasswordForm({
                                                ...passwordForm,
                                                newPassword: e.target.value
                                            })}
                                            visible={showNew}
                                            toggle={() => setShowNew(!showNew)}
                                        />


                                        <PasswordInput
                                            label="Confirm New Password"
                                            value={passwordForm.confirmPassword}
                                            onChange={e => setPasswordForm({
                                                ...passwordForm,
                                                confirmPassword: e.target.value
                                            })}
                                            visible={showConfirm}
                                            toggle={() => setShowConfirm(!showConfirm)}
                                        />


                                        <button
                                            type="submit"
                                            disabled={changingPassword}
                                            className="btn disabled:opacity-50"
                                        >
                                            {changingPassword ? 'Updating...' : 'Update Password'}
                                        </button>

                                    </form>

                                )}

                            </div>

                        )}


                        {/* MY BOOKINGS */}

                        {activeSection === 'bookings' && (

                            <div className="border-t border-slate-200">

                                <div className="flex items-center justify-between gap-4 border-b border-slate-200 py-6">

                                    <div>

                                        <h3 className="font-semibold">
                                            Your Bookings
                                        </h3>

                                        <p className="mt-1 text-sm text-slate-500">
                                            View and manage your reservations.
                                        </p>

                                    </div>

                                    <Link
                                        to="/my-bookings"
                                        className="text-sm font-semibold underline"
                                    >
                                        View
                                    </Link>

                                </div>

                                <Link
                                    to="/my-bookings"
                                    className="mt-7 inline-flex items-center gap-2 rounded-xl border border-slate-300 px-5 py-3 font-semibold transition hover:bg-slate-50"
                                >
                                    <CalendarDays size={18} />
                                    Go to My Bookings
                                    <ChevronRight size={17} />
                                </Link>

                            </div>

                        )}


                        {/* MY WISHLIST */}

                        {activeSection === 'wishlist' && (

                            <div>

                                <div className="border-b border-slate-200 py-6">

                                    <h3 className="font-semibold">
                                        Saved Properties
                                    </h3>

                                    <p className="mt-1 text-sm text-slate-500">
                                        All the properties you have saved.
                                    </p>

                                </div>

                                <Link
                                    to="/wishlist"
                                    className="mt-7 inline-flex items-center gap-2 rounded-xl border border-slate-300 px-5 py-3 font-semibold transition hover:bg-slate-50"
                                >
                                    <Heart size={18} />
                                    View My Wishlist
                                    <ChevronRight size={17} />
                                </Link>

                            </div>

                        )}


                        {/* MY LISTINGS */}

                        {activeSection === 'listings' && (

                            <div>

                                <div className="border-b border-slate-200 py-6">

                                    <h3 className="font-semibold">
                                        Your Property Listings
                                    </h3>

                                    <p className="mt-1 text-sm text-slate-500">
                                        Manage properties you have listed on Wanderlust.
                                    </p>

                                </div>

                                <Link
                                    to="/host/my-listings"
                                    className="mt-7 inline-flex items-center gap-2 rounded-xl border border-slate-300 px-5 py-3 font-semibold transition hover:bg-slate-50"
                                >
                                    <Home size={18} />
                                    Manage My Listings
                                    <ChevronRight size={17} />
                                </Link>

                            </div>

                        )}


                        {/* ACCOUNT MANAGEMENT */}

                        {activeSection === 'management' && (

                            <div className="space-y-8">


                                {/* DEACTIVATE */}

                                <div className="border-b border-slate-200 pb-8">

                                    <div className="flex items-start gap-4">

                                        <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-amber-50 text-amber-600">
                                            <Shield size={22} />
                                        </div>

                                        <div>

                                            <h3 className="font-bold">
                                                Deactivate Account
                                            </h3>

                                            <p className="mt-2 text-sm leading-6 text-slate-500">
                                                Temporarily deactivate your account.
                                                Your profile and properties will be hidden.
                                                Your existing booking records will be preserved.
                                            </p>

                                            <button
                                                onClick={() => {
                                                    setShowDeactivateModal(true)
                                                    setDeactivatePassword('')
                                                    setDeactivateError('')
                                                }}
                                                className="mt-5 rounded-xl border border-amber-300 px-5 py-3 text-sm font-semibold text-amber-700 transition hover:bg-amber-50"
                                            >
                                                Deactivate Account
                                            </button>

                                        </div>

                                    </div>

                                </div>


                                {/* DELETE */}

                                <div className="rounded-2xl border border-red-200 p-5 sm:p-6">

                                    <div className="flex items-start gap-4">

                                        <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-red-50 text-red-600">
                                            <Trash2 size={22} />
                                        </div>

                                        <div>

                                            <h3 className="font-bold text-red-700">
                                                Permanently Delete Account
                                            </h3>

                                            <p className="mt-2 text-sm leading-6 text-slate-500">
                                                Permanently remove your account from Wanderlust.
                                                Your profile information will be anonymized,
                                                your properties will be archived, and your
                                                existing booking and payment records will be preserved.
                                                This action cannot be undone.
                                            </p>

                                            <button
                                                onClick={() => {
                                                    setShowDeleteModal(true)
                                                    setDeletePassword('')
                                                    setDeleteConfirmation('')
                                                    setDeleteError('')
                                                }}
                                                className="mt-5 flex items-center gap-2 rounded-xl bg-red-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-red-700"
                                            >
                                                <Trash2 size={17} />
                                                Delete Account Permanently
                                            </button>

                                        </div>

                                    </div>

                                </div>

                            </div>

                        )}

                    </div>

                </main>

            </div>


            {/* DEACTIVATE MODAL */}

            {showDeactivateModal && (

                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">

                    <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">

                        <h2 className="text-xl font-bold">
                            Deactivate Account?
                        </h2>

                        <p className="mt-3 text-sm leading-6 text-slate-500">
                            Your account will be temporarily deactivated.
                            Your properties will be hidden, and your existing
                            booking records will be preserved.
                        </p>

                        <form
                            onSubmit={handleDeactivate}
                            className="mt-5 space-y-4"
                        >

                            <label className="block text-sm font-medium">

                                Enter your password

                                <input
                                    type="password"
                                    required
                                    value={deactivatePassword}
                                    onChange={e => setDeactivatePassword(e.target.value)}
                                    className="mt-2 w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-lagoon"
                                />

                            </label>


                            {deactivateError && (
                                <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">
                                    {deactivateError}
                                </p>
                            )}


                            <div className="flex gap-3">

                                <button
                                    type="button"
                                    disabled={deactivating}
                                    onClick={() => setShowDeactivateModal(false)}
                                    className="flex-1 rounded-xl border border-slate-300 py-3 font-semibold"
                                >
                                    Cancel
                                </button>

                                <button
                                    type="submit"
                                    disabled={deactivating}
                                    className="flex-1 rounded-xl bg-amber-600 py-3 font-semibold text-white disabled:opacity-50"
                                >
                                    {deactivating ? 'Deactivating...' : 'Confirm'}
                                </button>

                            </div>

                        </form>

                    </div>

                </div>

            )}


            {/* DELETE MODAL */}

            {showDeleteModal && (

                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">

                    <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">

                        <div className="mb-4 flex items-center gap-3">

                            <div className="grid h-11 w-11 place-items-center rounded-full bg-red-50 text-red-600">
                                <AlertTriangle size={22} />
                            </div>

                            <h2 className="text-xl font-bold text-red-700">
                                Permanently Delete Account?
                            </h2>

                        </div>

                        <p className="text-sm leading-6 text-slate-600">
                            This action cannot be undone. Your account
                            will be permanently disabled and your properties
                            will be archived. Existing booking and payment
                            records will remain preserved.
                        </p>


                        <form
                            onSubmit={handleDeleteAccount}
                            className="mt-5 space-y-4"
                        >

                            <label className="block text-sm font-medium">

                                Enter your password

                                <input
                                    type="password"
                                    required
                                    value={deletePassword}
                                    onChange={e => setDeletePassword(e.target.value)}
                                    className="mt-2 w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-red-500"
                                    placeholder="Enter your current password"
                                />

                            </label>


                            <label className="block text-sm font-medium">

                                Type DELETE to confirm

                                <input
                                    type="text"
                                    required
                                    value={deleteConfirmation}
                                    onChange={e => setDeleteConfirmation(e.target.value)}
                                    className="mt-2 w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-red-500"
                                    placeholder="Type DELETE"
                                />

                            </label>


                            {deleteError && (

                                <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">
                                    {deleteError}
                                </p>

                            )}


                            <div className="flex gap-3">

                                <button
                                    type="button"
                                    disabled={deleting}
                                    onClick={() => setShowDeleteModal(false)}
                                    className="flex-1 rounded-xl border border-slate-300 py-3 font-semibold"
                                >
                                    Cancel
                                </button>

                                <button
                                    type="submit"
                                    disabled={deleting}
                                    className="flex-1 rounded-xl bg-red-600 py-3 font-semibold text-white disabled:opacity-50"
                                >
                                    {deleting ? 'Deleting...' : 'Confirm Delete'}
                                </button>

                            </div>

                        </form>

                    </div>

                </div>

            )}

        </div>

    )

}