import axios from 'axios'

const baseURL = import.meta.env.VITE_API_BASE_URL

export const api = axios.create({
    baseURL
})

api.interceptors.request.use((config) => {
    const token = localStorage.getItem('token')

    if (token) {
        config.headers.Authorization = `Bearer ${token}`
    }

    return config
})

const checkBackend = () => {
    if (!baseURL) {
        throw new Error('Backend is not connected.')
    }
}

// ================= PROPERTIES =================

export const getProperties = async () => {
    checkBackend()

    const response = await api.get('/properties')

    return response.data.properties.map(property => ({
        ...property,
        id: property._id,
        name: property.title,
        rating: property.rating || 0
    }))
}

export const getProperty = async (id) => {
    checkBackend()

    const response = await api.get(`/properties/${id}`)
    const property = response.data.property

    return {
        ...property,
        id: property._id,
        name: property.title,
        rating: property.rating || 0
    }
}

// ================= AUTHENTICATION =================

export const authRequest = async (path, body) => {
    checkBackend()

    const response = await api.post(`/auth/${path}`, body)

    return response.data
}

// ================= FORGOT PASSWORD =================

export const forgotPassword = async (body) => {
    checkBackend()

    const response = await api.post('/auth/forgot-password', body)

    return response.data
}

export const verifyOtp = async (body) => {
    checkBackend()

    const response = await api.post('/auth/verify-otp', body)

    return response.data
}

export const resetPassword = async (body) => {
    checkBackend()

    const response = await api.post('/auth/reset-password', body)

    return response.data
}

// ================= USER PROFILE =================

export const updateProfile = async (body) => {
    checkBackend()

    const response = await api.put('/auth/profile', body)

    return response.data
}

export const changePassword = async (body) => {
    checkBackend()

    const response = await api.put('/auth/change-password', body)

    return response.data
}

export const deactivateAccount = async (body) => {
    checkBackend()

    const response = await api.post('/auth/deactivate', body)

    return response.data
}

export const deleteAccount = async (body) => {
    checkBackend()

    const response = await api.post('/auth/delete', body)

    return response.data
}

// ================= BOOKINGS =================

export const createBooking = async (body) => {
    checkBackend()

    const response = await api.post('/bookings', body)

    return response.data
}

// Create Payment Order
export const createPaymentOrder = async (bookingId) => {
    const response = await api.post('/bookings/create-order', {
        bookingId
    })

    return response.data
}

// Verify Payment
export const verifyPayment = async (body) => {
    const response = await api.post('/bookings/verify-payment', body)

    return response.data
}

export const getMyBookings = async () => {
    checkBackend()

    const response = await api.get('/bookings/my-bookings')

    return response.data.bookings
}

export const cancelBooking = async (id) => {
    checkBackend()

    const response = await api.patch(`/bookings/${id}/cancel`)

    return response.data
}



// ================= PROPERTY MANAGEMENT =================

export const createProperty = async (body) => {
    checkBackend()

    const response = await api.post('/properties', body)

    return response.data
}

export const getImageKitAuth = async () => {
    checkBackend()

    const response = await api.get('/properties/imagekit-auth')

    return response.data
}

export const getMyProperties = async () => {
    checkBackend()

    const response = await api.get('/properties/my-listings')

    return response.data.properties
}

export const getHostBookings = async () => {
    checkBackend()

    const response = await api.get('/bookings/host-bookings')

    return response.data.bookings
}

export const updateProperty = async (id, body) => {
    checkBackend()

    const response = await api.put(`/properties/${id}`, body)

    return response.data
}

export const deleteProperty = async (id) => {
    checkBackend()

    const response = await api.delete(`/properties/${id}`)

    return response.data
}

// ================= WISHLIST =================

export const getWishlist = async () => {
    checkBackend()

    const response = await api.get('/wishlist')

    return response.data.properties
}

export const addToWishlist = async (propertyId) => {
    checkBackend()

    const response = await api.post(`/wishlist/${propertyId}`)

    return response.data
}

export const removeFromWishlist = async (propertyId) => {
    checkBackend()

    const response = await api.delete(`/wishlist/${propertyId}`)

    return response.data
}

// ================= REVIEWS =================

export const getPropertyReviews = async (propertyId) => {
    checkBackend()

    const response = await api.get(`/reviews/${propertyId}`)

    return response.data.reviews
}

export const createReview = async (propertyId, body) => {
    checkBackend()

    const response = await api.post(`/reviews/${propertyId}`, body)

    return response.data
}

export const deleteReview = async (reviewId) => {
    checkBackend()

    const response = await api.delete(`/reviews/delete/${reviewId}`)

    return response.data
}

// ================= NOTIFICATIONS =================

export const getNotifications = async () => {
    checkBackend()

    const response = await api.get('/notifications')

    return response.data
}

export const markNotificationAsRead = async (id) => {
    checkBackend()

    const response = await api.patch(`/notifications/${id}/read`)

    return response.data
}

export const markAllNotificationsAsRead = async () => {
    checkBackend()

    const response = await api.patch('/notifications/read-all')

    return response.data
}