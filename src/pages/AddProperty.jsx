import { useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { ImagePlus, Home, X } from 'lucide-react'
import { upload } from '@imagekit/javascript'
import { categories } from '../data/properties'
import { useApp } from '../context/AppContext'
import { createProperty, getImageKitAuth } from '../services/api'

export default function AddProperty() {
    const { user } = useApp()
    const navigate = useNavigate()

    const initialForm = {
        name: '',
        location: '',
        category: '',
        price: '',
        guests: 1,
        bedrooms: 1,
        beds: 1,
        bathrooms: 1,
        description: '',
        amenities: ''
    }

    const [form, setForm] = useState(initialForm)
    const [images, setImages] = useState([])
    const [message, setMessage] = useState('')
    const [loading, setLoading] = useState(false)

    if (!user) return <Navigate to="/login" replace />

    const handleChange = e => {
        setForm(previous => ({
            ...previous,
            [e.target.name]: e.target.value
        }))
    }

    // Upload images to ImageKit
    const handleImageChange = async e => {
        const files = Array.from(e.target.files || [])
        const remaining = 3 - images.length

        if (!files.length) return

        if (files.length > remaining) {
            setMessage('You can upload a maximum of 3 photos.')
            e.target.value = ''
            return
        }

        const validTypes = ['image/jpeg', 'image/png', 'image/webp']

        if (files.some(file => !validTypes.includes(file.type))) {
            setMessage('Only JPG, PNG and WEBP images are allowed.')
            e.target.value = ''
            return
        }

        if (files.some(file => file.size > 6 * 1024 * 1024)) {
            setMessage('Each photo must be smaller than or equal to 6 MB.')
            e.target.value = ''
            return
        }

        try {
            setLoading(true)
            setMessage('Uploading photos...')

            const uploadedImages = await Promise.all(
                files.map(async file => {
                    const auth = await getImageKitAuth()

                    const response = await upload({
                        file,
                        fileName: file.name,
                        token: auth.token,
                        signature: auth.signature,
                        expire: auth.expire,
                        publicKey: auth.publicKey,
                        folder: '/wanderlust-properties',
                        useUniqueFileName: true
                    })

                    if (!response.url) {
                        throw new Error('Image URL not received.')
                    }

                    return response.url
                })
            )

            setImages(previous => [...previous, ...uploadedImages])
            setMessage('Photos uploaded successfully!')
        } catch (error) {
            console.error('ImageKit upload error:', error)
            setMessage(
                error.response?.data?.message ||
                error.message ||
                'Photo upload failed. Please try again.'
            )
        } finally {
            setLoading(false)
            e.target.value = ''
        }
    }

    // Remove uploaded image
    const removeImage = index => {
        setImages(previous =>
            previous.filter((_, i) => i !== index)
        )
    }

    // Publish property
    const handleSubmit = async e => {
        e.preventDefault()

        if (!images.length) {
            setMessage('Please upload at least one property photo.')
            return
        }

        try {
            setLoading(true)
            setMessage('Publishing property...')

            await createProperty({
                title: form.name,
                description: form.description,
                location: form.location,
                price: Number(form.price),
                images,
                category: form.category,
                guests: Number(form.guests),
                bedrooms: Number(form.bedrooms),
                beds: Number(form.beds),
                bathrooms: Number(form.bathrooms),
                amenities: form.amenities
                    .split(',')
                    .map(item => item.trim())
                    .filter(Boolean)
            })

            setMessage('Property published successfully!')

            setForm(initialForm)
            setImages([])

            setTimeout(() => {
                navigate('/host/my-listings')
            }, 1000)

        } catch (error) {
            console.error('Property publish error:', error)

            setMessage(
                error.response?.data?.message ||
                'Unable to publish property.'
            )
        } finally {
            setLoading(false)
        }
    }

    return (
        <div className="wrap py-12">
            <div className="mx-auto max-w-3xl">

                {/* Header */}
                <div className="mb-8">
                    <div className="mb-3 flex items-center gap-2 text-lagoon">
                        <Home size={24} />
                        <span className="font-semibold">
                            Wanderlust Host
                        </span>
                    </div>

                    <h1 className="text-3xl font-bold sm:text-4xl">
                        Add your property
                    </h1>

                    <p className="mt-3 text-slate-600">
                        Share your space with travellers around the world.
                    </p>
                </div>

                {/* Form */}
                <form
                    onSubmit={handleSubmit}
                    className="space-y-7 rounded-2xl border border-slate-200 p-5 shadow-sm sm:p-8"
                >

                    {/* Basic Information */}
                    <section className="space-y-4">
                        <h2 className="text-xl font-bold">
                            Basic information
                        </h2>

                        <label className="block">
                            Property name

                            <input
                                required
                                name="name"
                                value={form.name}
                                onChange={handleChange}
                                className="field mt-2"
                                placeholder="Enter property name"
                            />
                        </label>

                        <label className="block">
                            Location

                            <input
                                required
                                name="location"
                                value={form.location}
                                onChange={handleChange}
                                className="field mt-2"
                                placeholder="City, State"
                            />
                        </label>

                        <label className="block">
                            Category

                            <select
                                required
                                name="category"
                                value={form.category}
                                onChange={handleChange}
                                className="field mt-2"
                            >
                                <option value="">
                                    Select category
                                </option>

                                {categories.map(category => (
                                    <option
                                        key={category}
                                        value={category}
                                    >
                                        {category}
                                    </option>
                                ))}
                            </select>
                        </label>

                        <label className="block">
                            Description

                            <textarea
                                required
                                name="description"
                                value={form.description}
                                onChange={handleChange}
                                rows="5"
                                className="field mt-2"
                                placeholder="Describe your property..."
                            />
                        </label>
                    </section>

                    {/* Property Details */}
                    <section className="space-y-4">
                        <h2 className="text-xl font-bold">
                            Property details
                        </h2>

                        <label className="block">
                            Price per night

                            <input
                                required
                                type="number"
                                min="1"
                                name="price"
                                value={form.price}
                                onChange={handleChange}
                                className="field mt-2"
                                placeholder="Enter price"
                            />
                        </label>

                        <div className="grid grid-cols-2 gap-4">
                            {[
                                ['guests', 'Guests'],
                                ['bedrooms', 'Bedrooms'],
                                ['beds', 'Beds'],
                                ['bathrooms', 'Bathrooms']
                            ].map(([name, label]) => (
                                <label key={name} className="block">
                                    {label}

                                    <input
                                        required
                                        type="number"
                                        min="1"
                                        name={name}
                                        value={form[name]}
                                        onChange={handleChange}
                                        className="field mt-2"
                                    />
                                </label>
                            ))}
                        </div>
                    </section>

                    {/* Amenities */}
                    <section className="space-y-4">
                        <h2 className="text-xl font-bold">
                            Amenities
                        </h2>

                        <label className="block">
                            Available amenities

                            <input
                                name="amenities"
                                value={form.amenities}
                                onChange={handleChange}
                                className="field mt-2"
                                placeholder="WiFi, Parking, AC, Swimming Pool"
                            />

                            <span className="mt-1 block text-sm text-slate-500">
                                Separate amenities using commas.
                            </span>
                        </label>
                    </section>

                    {/* Property Photos */}
                    <section className="space-y-4">
                        <div>
                            <h2 className="text-xl font-bold">
                                Property photos
                            </h2>

                            <p className="text-sm text-slate-500">
                                Upload up to 3 photos. Maximum 6 MB per photo.
                            </p>
                        </div>

                        <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-300 bg-mist px-5 py-10 text-center transition hover:border-lagoon">
                            <ImagePlus size={32} className="mb-3 text-lagoon" />

                            <span className="font-semibold">
                                Click to upload photos
                            </span>

                            <span className="mt-1 text-sm text-slate-500">
                                JPG, PNG or WEBP
                            </span>

                            <input
                                type="file"
                                multiple
                                accept="image/jpeg,image/png,image/webp"
                                className="hidden"
                                onChange={handleImageChange}
                                disabled={loading || images.length >= 3}
                            />
                        </label>

                        {/* Image Preview */}
                        {images.length > 0 && (
                            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
                                {images.map((image, index) => (
                                    <div
                                        key={image}
                                        className="group relative overflow-hidden rounded-xl"
                                    >
                                        <img
                                            src={image}
                                            alt={`Property ${index + 1}`}
                                            className="h-36 w-full object-cover"
                                        />

                                        <button
                                            type="button"
                                            onClick={() => removeImage(index)}
                                            disabled={loading}
                                            className="absolute right-2 top-2 rounded-full bg-white p-2 text-red-500 shadow hover:bg-red-50"
                                            aria-label="Remove image"
                                        >
                                            <X size={18} />
                                        </button>
                                    </div>
                                ))}
                            </div>
                        )}

                        <p className="text-sm text-slate-500">
                            {images.length}/3 photos uploaded
                        </p>
                    </section>

                    {/* Message */}
                    {message && (
                        <div
                            className={`rounded-xl p-3 text-sm ${
                                message.includes('failed') ||
                                message.includes('Unable') ||
                                message.includes('Please') ||
                                message.includes('maximum') ||
                                message.includes('Only')
                                    ? 'bg-red-50 text-red-700'
                                    : 'bg-emerald-50 text-emerald-700'
                            }`}
                        >
                            {message}
                        </div>
                    )}

                    {/* Submit */}
                    <button
                        type="submit"
                        disabled={loading}
                        className="w-full rounded-xl bg-slate-900 px-6 py-4 text-base font-bold text-white shadow-md transition-all duration-300 hover:bg-lagoon hover:shadow-lg active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60"
                    >
                        {loading ? 'Please wait...' : 'Publish Property'}
                    </button>

                </form>
            </div>
        </div>
    )
}