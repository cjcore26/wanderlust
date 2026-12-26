import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { SearchBar, CategoryNav } from '../components/Search'
import { Grid } from '../components/PropertyCard'
import { getProperties } from '../services/api'

export default function Home() {
    const [all, setAll] = useState([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')

    useEffect(() => {
        const loadProperties = async () => {
            try {
                const data = await getProperties()
                setAll(data)
            } catch (err) {
                setError(err.response?.data?.message || 'Unable to load properties.')
            } finally {
                setLoading(false)
            }
        }

        loadProperties()
    }, [])

    const sections = [
        ['Featured properties', all.slice(0, 4)],
        ['Recommended stays', [...all].sort((a, b) => b.rating - a.rating).slice(0, 4)],
        ['Trending properties', all.filter(p => p.category === 'Trending').slice(0, 4)]
    ]

    return (
        <>
            <section
                className="bg-lagoon bg-cover bg-center text-white"
                style={{
                    backgroundImage: `linear-gradient(#0f4c5c99, #14282ecc), url("${all[0]?.images?.[0] || ''}")`
                }}
            >
                <div className="wrap py-20 sm:py-32">
                    <h1 className="mb-3 max-w-3xl text-4xl font-extrabold sm:text-6xl">
                        Discover Places. Experience More.
                    </h1>

                    <p className="mb-8 text-lg">
                        Cabins, coastlines and havelis for your next break.
                    </p>

                    <SearchBar />
                </div>
            </section>

            <CategoryNav />

            <section className="wrap py-8">
                <h2 className="mb-4 text-2xl">Popular destinations</h2>

                <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
                    {['Goa', 'Manali', 'Jaipur', 'Alleppey'].map(city => {
                        const property = all.find(p =>
                            p.location?.toLowerCase().includes(city.toLowerCase())
                        )

                        return (
                            <Link
                                key={city}
                                to={`/explore?q=${encodeURIComponent(city)}`}
                                className="relative overflow-hidden rounded-2xl bg-slate-700 bg-cover bg-center p-5 pt-24 font-display text-2xl font-bold text-white"
                                style={{
                                    backgroundImage: property?.images?.[0]
                                        ? `linear-gradient(to top, #14282ecc, transparent), url("${property.images[0]}")`
                                        : 'none'
                                }}
                            >
                                {city}
                            </Link>
                        )
                    })}
                </div>
            </section>

            {loading && (
                <p className="wrap py-10 text-center">Loading properties...</p>
            )}

            {error && (
                <p className="wrap py-10 text-center text-red-600">{error}</p>
            )}

            {!loading && !error && sections.map(([title, items]) => (
                <section key={title} className="wrap py-8">
                    <h2 className="mb-4 text-2xl">{title}</h2>
                    <Grid items={items} />
                </section>
            ))}
        </>
    )
}