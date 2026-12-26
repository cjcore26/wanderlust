import { Link, useNavigate } from 'react-router-dom'
import { Heart, Star } from 'lucide-react'
import { useApp } from '../context/AppContext'
import { useState } from 'react'

export const fallback = (e) => {
    e.target.onerror = null
    e.target.src =
        "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='400' height='300'%3E%3Crect width='400' height='300' fill='%230f4c5c'/%3E%3Ctext x='50%25' y='50%25' fill='white' font-size='20' text-anchor='middle' dominant-baseline='middle'%3EImage unavailable%3C/text%3E%3C/svg%3E"
}

export default function PropertyCard({ p }) {
    const { user, saved, toggle } = useApp()
    const navigate = useNavigate()

    const isSaved = saved.includes(p.id)

    const [wishlistLoading, setWishlistLoading] = useState(false)

    const handleWishlist = async () => {
        if (!user) {
            navigate('/login')
            return
        }

        if (wishlistLoading) return

        setWishlistLoading(true)

        try {
            await toggle(p.id)
        } finally {
            setWishlistLoading(false)
        }
    }

    return (
        <article className="group relative">
            <Link to={`/property/${p.id}`}>
                <div className="aspect-[4/3] overflow-hidden rounded-2xl bg-mist">
                    {p.images?.[0] ? (
                        <img
                            src={p.images[0]}
                            onError={fallback}
                            alt={p.name || p.title}
                            loading="lazy"
                            className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                        />
                    ) : (
                        <div className="flex h-full items-center justify-center bg-mist text-slate-500">
                            Property image coming soon
                        </div>
                    )}
                </div>

                <div className="mt-3 flex items-start justify-between gap-2">
                    <h3 className="line-clamp-1 font-semibold text-slate-900">
                        {p.name || p.title}
                    </h3>

                    <span className="flex shrink-0 items-center gap-1 text-sm text-slate-800">
                        <Star size={15} className="fill-sun text-sun" />

                        {p.numReviews > 0
                            ? Number(p.rating).toFixed(1)
                            : 'New'}
                    </span>
                </div>

                {p.numReviews > 0 && (
                    <p className="mt-1 text-xs text-slate-500">
                        {p.numReviews} {p.numReviews === 1 ? 'review' : 'reviews'}
                    </p>
                )}

                <p className="mt-1 text-sm text-slate-600">
                    {p.location}
                </p>

                <p className="mt-1 text-sm text-slate-700">
                    <b className="text-slate-900">
                        ₹{Number(p.price || 0).toLocaleString('en-IN')}
                    </b>
                    {' '}per night
                </p>
            </Link>

            <button
                type="button"
                onClick={handleWishlist}
                disabled={wishlistLoading}
                aria-label={isSaved ? 'Remove from wishlist' : 'Add to wishlist'}
                aria-pressed={isSaved}
                className="absolute right-3 top-3 rounded-full bg-white p-2 shadow-md transition hover:scale-110 hover:bg-rose-50 focus:outline-none focus:ring-2 focus:ring-rose-400"
            >
                <Heart
                    size={19}
                    className={
                        isSaved
                            ? 'fill-rose-500 text-rose-500'
                            : 'text-slate-700'
                    }
                />
            </button>
        </article>
    )
}

export const Grid = ({ items }) => {
    return (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {items.map(property => (
                <PropertyCard
                    key={property.id}
                    p={property}
                />
            ))}
        </div>
    )
}