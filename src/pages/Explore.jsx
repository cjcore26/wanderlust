import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'

import { CategoryNav } from '../components/Search'
import { Grid } from '../components/PropertyCard'
import { getProperties } from '../services/api'

export default function Explore() {
    const [searchParams, setSearchParams] = useSearchParams()

    const [properties, setProperties] = useState([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')

    useEffect(() => {
        const loadProperties = async () => {
            try {
                const data = await getProperties()
                setProperties(data)
            } catch (err) {
                setError(err.response?.data?.message || 'Unable to load properties.')
            } finally {
                setLoading(false)
            }
        }

        loadProperties()
    }, [])

    const getFilter = (key) => searchParams.get(key) || ''

    const updateFilter = (key, value) => {
        const params = new URLSearchParams(searchParams)

        if (value) {
            params.set(key, value)
        } else {
            params.delete(key)
        }

        setSearchParams(params, { replace: true })
    }

    const searchQuery = getFilter('q').toLowerCase()
    const category = getFilter('cat')
    const maxPrice = getFilter('max')
    const guests = Number(getFilter('guests')) || 0
    const sort = getFilter('sort')

    const filteredProperties = properties.filter(property => {
        const matchesSearch = `${property.name || ''} ${property.location || ''}`
            .toLowerCase()
            .includes(searchQuery)

        const matchesCategory = !category || property.category === category
        const matchesPrice = !maxPrice || property.price <= Number(maxPrice)
        const matchesGuests = (property.guests || 1) >= guests

        return matchesSearch && matchesCategory && matchesPrice && matchesGuests
    })

    if (sort === 'low') {
        filteredProperties.sort((a, b) => a.price - b.price)
    } else if (sort === 'high') {
        filteredProperties.sort((a, b) => b.price - a.price)
    } else if (sort === 'rating') {
        filteredProperties.sort((a, b) => b.rating - a.rating)
    }

    const clearFilters = () => {
        setSearchParams({})
    }

    return (
        <>
            <CategoryNav active={category} />

            <div className="wrap py-4">
                <div className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    <input
                        className="field"
                        type="text"
                        aria-label="Search properties"
                        placeholder="Search name or place"
                        value={getFilter('q')}
                        onChange={e => updateFilter('q', e.target.value)}
                    />

                    <select
                        className="field"
                        aria-label="Maximum price"
                        value={maxPrice}
                        onChange={e => updateFilter('max', e.target.value)}
                    >
                        <option value="">Any price</option>

                        {[3000, 5000, 8000, 12000].map(price => (
                            <option key={price} value={price}>
                                Up to ₹{price.toLocaleString('en-IN')}
                            </option>
                        ))}
                    </select>

                    <select
                        className="field"
                        aria-label="Sort properties"
                        value={sort}
                        onChange={e => updateFilter('sort', e.target.value)}
                    >
                        <option value="">Recommended</option>
                        <option value="low">Price: low to high</option>
                        <option value="high">Price: high to low</option>
                        <option value="rating">Top rated</option>
                    </select>
                </div>

                <div className="mb-5 flex items-center justify-between gap-3">
                    <p className="font-medium text-slate-800">
                        {filteredProperties.length} stays found
                    </p>

                    <button
                        type="button"
                        onClick={clearFilters}
                        className="text-sm font-medium text-lagoon underline hover:text-slate-900"
                    >
                        Clear filters
                    </button>
                </div>

                {loading && (
                    <p className="py-16 text-center">Loading properties...</p>
                )}

                {error && (
                    <p className="py-16 text-center text-red-600">{error}</p>
                )}

                {!loading && !error && (
                    filteredProperties.length > 0 ? (
                        <Grid items={filteredProperties} />
                    ) : (
                        <div className="py-16 text-center">
                            <h2 className="mb-2 text-xl font-semibold text-slate-900">
                                No stays found
                            </h2>

                            <p className="mb-5 text-slate-600">
                                No properties match your search. Try changing your filters.
                            </p>

                            <button
                                type="button"
                                onClick={clearFilters}
                                className="btn"
                            >
                                Clear filters
                            </button>
                        </div>
                    )
                )}
            </div>
        </>
    )
}