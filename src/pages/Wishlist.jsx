import { useEffect, useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { Heart } from 'lucide-react'
import { Grid } from '../components/PropertyCard'
import { useApp } from '../context/AppContext'
import { getWishlist } from '../services/api'

export default function Wishlist() {
    const { user } = useApp()

    const [items, setItems] = useState([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')

    useEffect(() => {
        if (!user) return

        const loadWishlist = async () => {
            try {
                setLoading(true)
                const properties = await getWishlist()

                setItems(properties.map(property => ({
                    ...property,
                    id: property._id,
                    name: property.title
                })))
            } catch (err) {
                setError(err.response?.data?.message || 'Unable to load wishlist.')
            } finally {
                setLoading(false)
            }
        }

        loadWishlist()
    }, [user])

    if (!user) {
        return <Navigate to="/login" replace />
    }

    return (
        <div className="wrap py-8">
            <div className="mb-8">
                <h1 className="text-3xl font-bold text-ink">
                    Your Wishlist
                </h1>

                <p className="mt-2 text-slate-600">
                    {items.length} {items.length === 1 ? 'stay' : 'stays'} saved
                </p>
            </div>

            {loading ? (
                <p className="py-10 text-center">Loading wishlist...</p>
            ) : error ? (
                <p className="py-10 text-center text-rose-600">{error}</p>
            ) : items.length > 0 ? (
                <Grid items={items} />
            ) : (
                <div className="flex flex-col items-center justify-center py-16 text-center">
                    <Heart size={48} className="mb-4 text-slate-300" />

                    <h2 className="mb-2 text-xl font-semibold text-ink">
                        Your wishlist is empty
                    </h2>

                    <p className="mb-6 text-slate-600">
                        You haven't saved any stays yet.
                    </p>

                    <Link to="/explore" className="btn">
                        Explore stays
                    </Link>
                </div>
            )}
        </div>
    )
}