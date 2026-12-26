# Wanderlust (frontend)
Requires Node.js 20+.

    npm install
    cp .env.example .env   # set VITE_API_BASE_URL when your API is ready
    npm run dev            # http://localhost:5173
    npm run build

## Backend hookup (src/services/api.js)
- POST /auth/login, /auth/signup, /auth/forgot-password -> {token, user}
- POST /bookings {propertyId, in, out, guests}
- Replace getProperties/getProperty with GET calls, then add loading state in the pages.

## Not built yet
Profile, booking pages and cancellation, host tools, admin dashboard, review form.
