import { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
    authRequest,
    forgotPassword,
    verifyOtp,
    resetPassword
} from '../services/api'
import { useApp } from '../context/AppContext'

export default function Auth({ mode }) {
    const navigate = useNavigate()
    const { setUser } = useApp()

    const [message, setMessage] = useState('')
    const [loading, setLoading] = useState(false)
    const [resending, setResending] = useState(false)
    const [countdown, setCountdown] = useState(0)

    const [step, setStep] = useState(1)
    const [email, setEmail] = useState('')
    const [otp, setOtp] = useState('')
    const [newPassword, setNewPassword] = useState('')
    const [confirmPassword, setConfirmPassword] = useState('')

    // Account Reactivation States
    const [showReactivation, setShowReactivation] = useState(false)
    const [pendingCredentials, setPendingCredentials] = useState(null)

    useEffect(() => {
        if (countdown <= 0) return

        const timer = setInterval(() => {
            setCountdown(prev => Math.max(0, prev - 1))
        }, 1000)

        return () => clearInterval(timer)
    }, [countdown])

    const titles = {
        login: 'Log in',
        signup: 'Create account',
        'forgot-password': 'Reset password'
    }

    const title = titles[mode] || 'Authentication'

    const handleResendOtp = async () => {
        setMessage('')
        setResending(true)

        try {
            await forgotPassword({ email })
            setOtp('')
            setCountdown(60)
            setMessage('A new OTP has been sent to your email.')
        } catch (error) {
            setMessage(
                error.response?.data?.message ||
                error.message ||
                'Unable to resend OTP. Please try again.'
            )
        } finally {
            setResending(false)
        }
    }

    // Reactivate Account
    const handleReactivate = async () => {
        if (!pendingCredentials) return

        setLoading(true)
        setMessage('')

        try {
            const data = await authRequest('login', {
                ...pendingCredentials,
                reactivate: true
            })

            if (data.token) {
                localStorage.setItem('token', data.token)
                setUser(data.user)

                setShowReactivation(false)
                setPendingCredentials(null)

                navigate('/')
            } else {
                setMessage(data.message || 'Reactivation failed.')
            }

        } catch (error) {
            setMessage(
                error.response?.data?.message ||
                error.message ||
                'Unable to reactivate account.'
            )
        } finally {
            setLoading(false)
        }
    }

    const handleCancelReactivation = () => {
        setShowReactivation(false)
        setPendingCredentials(null)
        setMessage('Account reactivation cancelled.')
    }

    const handleSubmit = async (e) => {
        e.preventDefault()

        setMessage('')
        setLoading(true)
        setShowReactivation(false)

        const body = Object.fromEntries(new FormData(e.target))

        try {
            if (mode === 'forgot-password') {
                if (step === 1) {
                    await forgotPassword({ email })

                    setStep(2)
                    setCountdown(60)
                    setMessage('If your account exists, an OTP has been sent to your email.')
                }

                else if (step === 2) {
                    await verifyOtp({ email, otp })

                    setStep(3)
                    setMessage('OTP verified successfully!')
                }

                else if (step === 3) {
                    if (newPassword !== confirmPassword) {
                        setMessage('Passwords do not match.')
                        return
                    }

                    await resetPassword({
                        email,
                        newPassword
                    })

                    setMessage('Password reset successfully! Please login.')

                    setTimeout(() => {
                        navigate('/login')
                    }, 1500)
                }

                return
            }

            const data = await authRequest(mode, body)

            if (data.token) {
                localStorage.setItem('token', data.token)
                setUser(data.user)
                navigate('/')
            } else {
                setMessage(data.message || 'Request completed successfully.')
            }

        } catch (error) {

            // Check whether account is deactivated
            if (
                mode === 'login' &&
                error.response?.data?.accountDeactivated
            ) {
                setPendingCredentials({
                    email: body.email,
                    password: body.password
                })

                setShowReactivation(true)

                setMessage(
                    'Your account is deactivated. Would you like to reactivate it?'
                )
            } else {
                setMessage(
                    error.response?.data?.message ||
                    error.message ||
                    'Something went wrong. Please try again.'
                )
            }

        } finally {
            setLoading(false)
        }
    }

    return (
        <form
            onSubmit={handleSubmit}
            className="mx-auto max-w-md space-y-4 px-4 py-16"
        >
            <h1 className="text-3xl font-bold text-ink">
                {title}
            </h1>

            {mode === 'forgot-password' && (
                <p className="text-sm text-slate-500">
                    {step === 1 && 'Enter your registered email to receive an OTP.'}
                    {step === 2 && 'Enter the 6-digit OTP sent to your email.'}
                    {step === 3 && 'Create your new password.'}
                </p>
            )}

            {mode === 'signup' && (
                <input
                    className="field"
                    name="name"
                    type="text"
                    placeholder="Full name"
                    autoComplete="name"
                    required
                />
            )}

            {mode === 'forgot-password' ? (
                <>
                    {step === 1 && (
                        <input
                            className="field"
                            type="email"
                            placeholder="Registered email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            required
                        />
                    )}

                    {step === 2 && (
                        <>
                            <input
                                className="field"
                                type="text"
                                placeholder="Enter 6-digit OTP"
                                value={otp}
                                onChange={(e) =>
                                    setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))
                                }
                                maxLength={6}
                                inputMode="numeric"
                                required
                            />

                            <div className="flex items-center justify-between text-sm">
                                <span className="text-slate-500">
                                    {countdown > 0
                                        ? `Resend OTP in ${countdown}s`
                                        : "Didn't receive the OTP?"}
                                </span>

                                <button
                                    type="button"
                                    onClick={handleResendOtp}
                                    disabled={countdown > 0 || resending || loading}
                                    className="font-semibold underline disabled:cursor-not-allowed disabled:opacity-40"
                                >
                                    {resending ? 'Sending...' : 'Resend OTP'}
                                </button>
                            </div>
                        </>
                    )}

                    {step === 3 && (
                        <>
                            <input
                                className="field"
                                type="password"
                                placeholder="New password (8+ characters)"
                                value={newPassword}
                                onChange={(e) => setNewPassword(e.target.value)}
                                minLength={8}
                                required
                            />

                            <input
                                className="field"
                                type="password"
                                placeholder="Confirm new password"
                                value={confirmPassword}
                                onChange={(e) => setConfirmPassword(e.target.value)}
                                minLength={8}
                                required
                            />
                        </>
                    )}
                </>
            ) : (
                <>
                    <input
                        className="field"
                        name="email"
                        type="email"
                        placeholder="Email"
                        autoComplete="email"
                        required
                    />

                    <input
                        className="field"
                        name="password"
                        type="password"
                        placeholder="Password (8+ characters)"
                        minLength={8}
                        autoComplete={
                            mode === 'login'
                                ? 'current-password'
                                : 'new-password'
                        }
                        required
                    />
                </>
            )}

            <button
                type="submit"
                className="btn w-full disabled:cursor-not-allowed disabled:opacity-60"
                disabled={loading}
            >
                {loading
                    ? 'Please wait...'
                    : mode === 'forgot-password'
                        ? step === 1
                            ? 'Send OTP'
                            : step === 2
                                ? 'Verify OTP'
                                : 'Reset Password'
                        : title
                }
            </button>

            {message && (
                <p role="status" className="text-sm text-slate-700">
                    {message}
                </p>
            )}

            {/* Reactivation Confirmation */}
            {showReactivation && mode === 'login' && (
                <div className="space-y-3 rounded-xl border border-amber-300 bg-amber-50 p-4">

                    <h3 className="font-semibold text-amber-900">
                        Reactivate Your Account?
                    </h3>

                    <p className="text-sm text-amber-800">
                        Your account is currently deactivated.
                        Would you like to reactivate it?
                        Your existing properties and booking records
                        will remain preserved.
                    </p>

                    <button
                        type="button"
                        onClick={handleReactivate}
                        disabled={loading}
                        className="btn w-full disabled:opacity-60"
                    >
                        {loading ? 'Reactivating...' : 'Yes, Reactivate Account'}
                    </button>

                    <button
                        type="button"
                        onClick={handleCancelReactivation}
                        disabled={loading}
                        className="w-full rounded-xl border border-slate-300 py-3 font-semibold hover:bg-white disabled:opacity-60"
                    >
                        No, Cancel
                    </button>

                </div>
            )}

            {mode === 'forgot-password' && step > 1 && (
                <button
                    type="button"
                    onClick={() => {
                        setStep(step - 1)
                        setMessage('')
                    }}
                    className="text-sm underline"
                >
                    Go Back
                </button>
            )}

            <div className="flex justify-between gap-4 text-sm underline">
                <Link to={mode === 'login' ? '/signup' : '/login'}>
                    {mode === 'login' ? 'Create account' : 'Back to log in'}
                </Link>

                {mode === 'login' && (
                    <Link to="/forgot-password">
                        Forgot password?
                    </Link>
                )}
            </div>
        </form>
    )
}