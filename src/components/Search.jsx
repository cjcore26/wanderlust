import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'

import {
    Eye,
    TreePine,
    Waves,
    Mountain,
    Wheat,
    Droplets,
    Tent,
    House,
    Sailboat,
    Castle,
    Trees,
    Flame
} from 'lucide-react'

import { categories } from '../data/properties'

const icons = [
    Eye,
    TreePine,
    Waves,
    Mountain,
    Wheat,
    Droplets,
    Tent,
    House,
    Sailboat,
    Castle,
    Trees,
    Flame
]

export function SearchBar() {
    const navigate = useNavigate()
    const today = new Date().toLocaleDateString('en-CA')

    const [form, setForm] = useState({
        q: '',
        in: '',
        out: '',
        guests: 1
    })

    const [message, setMessage] = useState('')

    const handleChange = (key) => (e) => {
        const value = key === 'guests'
            ? Number(e.target.value)
            : e.target.value

        setForm(previous => ({
            ...previous,
            [key]: value,
            ...(key === 'in' ? { out: '' } : {})
        }))

        setMessage('')
    }

    const handleSearch = (e) => {
        e.preventDefault()

        if (form.in && form.out && form.out <= form.in) {
            setMessage('Check-out must be after check-in.')
            return
        }

        const params = new URLSearchParams()

        Object.entries(form).forEach(([key, value]) => {
            if (value !== '') {
                params.set(key, value)
            }
        })

        navigate(`/explore?${params.toString()}`)
    }

    return (
        <form
            onSubmit={handleSearch}
            className="grid gap-2 rounded-2xl bg-white p-3 text-ink shadow-xl md:grid-cols-5"
        >
            <input
                className="field"
                type="text"
                aria-label="Location"
                placeholder="Where to?"
                value={form.q}
                onChange={handleChange('q')}
            />

            <input
                className="field"
                type="date"
                aria-label="Check-in"
                min={today}
                value={form.in}
                onChange={handleChange('in')}
            />

            <input
                className="field"
                type="date"
                aria-label="Check-out"
                min={form.in || today}
                value={form.out}
                onChange={handleChange('out')}
            />

            <input
                className="field"
                type="number"
                aria-label="Guests"
                min="1"
                max="6"
                value={form.guests}
                onChange={handleChange('guests')}
            />

            <button type="submit" className="btn">
                Search stays
            </button>

            {message && (
                <p
                    role="alert"
                    className="text-sm text-red-600 md:col-span-5"
                >
                    {message}
                </p>
            )}
        </form>
    )
}

export const CategoryNav = ({ active }) => {
    return (
        <nav className="wrap flex gap-6 overflow-x-auto py-4">
            {categories.map((category, index) => {
                const Icon = icons[index]

                return (
                    <Link
                        key={category}
                        to={`/explore?cat=${encodeURIComponent(category)}`}
                        aria-current={active === category ? 'page' : undefined}
                        className={`
                            flex shrink-0 flex-col items-center gap-1
                            border-b-2 pb-2 text-sm transition
                            ${
                                active === category
                                    ? 'border-sun text-lagoon'
                                    : 'border-transparent text-slate-600 hover:text-lagoon'
                            }
                        `}
                    >
                        <Icon size={22} />
                        <span>{category}</span>
                    </Link>
                )
            })}
        </nav>
    )
}