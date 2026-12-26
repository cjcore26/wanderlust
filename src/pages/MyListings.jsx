import { useEffect, useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { Edit, Trash2, Plus, X, Save, MapPin, Eye, Upload } from 'lucide-react'
import { categories } from '../data/properties'
import { useApp } from '../context/AppContext'
import { getMyProperties, updateProperty, deleteProperty } from '../services/api'

export default function MyListings() {
    const { user } = useApp()

    const [properties, setProperties] = useState([])
    const [editing, setEditing] = useState(null)
    const [message, setMessage] = useState('')
    const [images, setImages] = useState([])
    const [loading, setLoading] = useState(true)
    const [saving, setSaving] = useState(false)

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

    useEffect(() => {
        if (user) loadProperties()
    }, [user])

    const loadProperties = async () => {
        try {
            setLoading(true)
            const data = await getMyProperties()
            setProperties(data)
        } catch (error) {
            setMessage(error.response?.data?.message || 'Unable to load properties.')
        } finally {
            setLoading(false)
        }
    }

    if (!user) return <Navigate to="/login" replace />

    const handleEdit = property => {
        setEditing(property._id)

        setForm({
            name: property.title || '',
            location: property.location || '',
            category: property.category || '',
            price: property.price || '',
            guests: property.guests || 1,
            bedrooms: property.bedrooms || 1,
            beds: property.beds || 1,
            bathrooms: property.bathrooms || 1,
            description: property.description || '',
            amenities: Array.isArray(property.amenities) ? property.amenities.join(', ') : ''
        })

        setImages(property.images || [])
        setMessage('')
    }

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

        if (files.some(file => !validTypes.includes(file.type)) || files.some(file => file.size > 2 * 1024 * 1024)) {
            setMessage('Use JPG, PNG or WEBP photos smaller than 2 MB.')
            e.target.value = ''
            return
        }

        try {
            const newImages = await Promise.all(files.map(file =>
                new Promise((resolve, reject) => {
                    const reader = new FileReader()
                    reader.onload = () => resolve(reader.result)
                    reader.onerror = reject
                    reader.readAsDataURL(file)
                })
            ))

            setImages(previous => [...previous, ...newImages])
            setMessage('')
        } catch {
            setMessage('Unable to read selected photos.')
        }

        e.target.value = ''
    }

    const handleUpdate = async e => {
        e.preventDefault()

        if (!images.length) {
            setMessage('Please keep at least one property photo.')
            return
        }

        try {
            setSaving(true)

            await updateProperty(editing, {
                title: form.name,
                location: form.location,
                category: form.category,
                price: Number(form.price),
                guests: Number(form.guests),
                bedrooms: Number(form.bedrooms),
                beds: Number(form.beds),
                bathrooms: Number(form.bathrooms),
                description: form.description,
                amenities: form.amenities.split(',').map(item => item.trim()).filter(Boolean),
                images
            })

            setEditing(null)
            setImages([])
            setMessage('Property updated successfully!')
            await loadProperties()
        } catch (error) {
            setMessage(error.response?.data?.message || 'Unable to update property.')
        } finally {
            setSaving(false)
        }
    }

    const handleDelete = async id => {
        if (!window.confirm('Are you sure you want to delete this property?')) return

        try {
            await deleteProperty(id)
            setProperties(previous => previous.filter(property => property._id !== id))
            setMessage('Property deleted successfully!')
        } catch (error) {
            setMessage(error.response?.data?.message || 'Unable to delete property.')
        }
    }

    const money = amount => '₹' + Number(amount).toLocaleString('en-IN')

    return (
        <div className="wrap py-10">
            <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
                <div>
                    <p className="font-semibold text-lagoon">WANDERLUST HOST</p>
                    <h1 className="mt-2 text-3xl font-bold">My Listings</h1>
                    <p className="mt-2 text-slate-500">Manage your properties in one place.</p>
                </div>

                <Link to="/host/add-property" className="btn flex items-center gap-2">
                    <Plus size={19} />
                    Add Property
                </Link>
            </div>

            <div className="mb-8 rounded-2xl bg-mist p-6">
                <p className="text-sm text-slate-500">Total Properties</p>
                <h2 className="mt-2 text-4xl font-bold text-lagoon">{properties.length}</h2>
            </div>

            {message && <p role="status" className="mb-5 text-sm font-medium text-lagoon">{message}</p>}

            {loading ? (
                <p className="py-10 text-center">Loading your properties...</p>
            ) : properties.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-300 py-16 text-center">
                    <h2 className="text-xl font-bold">No properties yet</h2>
                    <p className="mt-2 text-slate-500">Start by adding your first property.</p>
                    <Link to="/host/add-property" className="btn mt-6 inline-flex items-center gap-2">
                        <Plus size={18} />
                        Add Your First Property
                    </Link>
                </div>
            ) : (
                <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
                    {properties.map(property => (
                        <article key={property._id} className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                            <img src={property.images?.[0]} alt={property.title} className="h-52 w-full object-cover" />

                            <div className="space-y-3 p-5">
                                <div>
                                    <h2 className="text-xl font-bold">{property.title}</h2>
                                    <p className="mt-1 flex items-center gap-1 text-sm text-slate-500">
                                        <MapPin size={15} />
                                        {property.location}
                                    </p>
                                </div>

                                <p className="text-lg font-bold text-lagoon">
                                    {money(property.price)}
                                    <span className="text-sm font-normal text-slate-500"> / night</span>
                                </p>

                                <div className="grid grid-cols-2 gap-2 border-t border-slate-100 pt-4">
                                    <Link to={`/property/${property._id}`} className="flex items-center justify-center gap-2 rounded-xl border border-slate-300 py-2 text-sm font-medium hover:bg-mist">
                                        <Eye size={16} />
                                        View
                                    </Link>

                                    <button onClick={() => handleEdit(property)} className="flex items-center justify-center gap-2 rounded-xl border border-slate-300 py-2 text-sm font-medium hover:bg-mist">
                                        <Edit size={16} />
                                        Edit
                                    </button>

                                    <button onClick={() => handleDelete(property._id)} className="col-span-2 flex items-center justify-center gap-2 rounded-xl border border-rose-200 py-2 text-sm font-medium text-rose-600 hover:bg-rose-50">
                                        <Trash2 size={16} />
                                        Delete Property
                                    </button>
                                </div>
                            </div>
                        </article>
                    ))}
                </div>
            )}

            {editing && (
                <div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-black/50 p-4">
                    <form onSubmit={handleUpdate} className="my-8 max-h-[90vh] w-full max-w-2xl space-y-5 overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
                        <div className="flex items-center justify-between">
                            <h2 className="text-2xl font-bold">Edit Property</h2>
                            <button type="button" onClick={() => {
                                setEditing(null)
                                setImages([])
                            }} aria-label="Close edit form">
                                <X />
                            </button>
                        </div>

                        {[
                            ['name', 'Property Name', 'text'],
                            ['location', 'Location', 'text'],
                            ['price', 'Price per Night', 'number'],
                            ['guests', 'Guests', 'number'],
                            ['bedrooms', 'Bedrooms', 'number'],
                            ['beds', 'Beds', 'number'],
                            ['bathrooms', 'Bathrooms', 'number']
                        ].map(([name, label, type]) => (
                            <label key={name} className="block">
                                {label}
                                <input required name={name} type={type} min={type === 'number' ? '1' : undefined} value={form[name]} onChange={e => setForm({ ...form, [name]: e.target.value })} className="field mt-2" />
                            </label>
                        ))}

                        <label className="block">
                            Category
                            <select required value={form.category} onChange={e => setForm({ ...form, category: e.target.value })} className="field mt-2">
                                <option value="">Select category</option>
                                {categories.map(category => (
                                    <option key={category} value={category}>{category}</option>
                                ))}
                            </select>
                        </label>

                        <label className="block">
                            Description
                            <textarea required rows="4" value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} className="field mt-2" />
                        </label>

                        <label className="block">
                            Amenities
                            <textarea rows="3" value={form.amenities} onChange={e => setForm({ ...form, amenities: e.target.value })} className="field mt-2" placeholder="WiFi, Parking, Kitchen" />
                        </label>

                        <div className="space-y-3">
                            <h3 className="font-bold">Property Photos</h3>

                            <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-dashed border-slate-300 p-5 hover:border-lagoon">
                                <Upload size={20} />
                                Add Photos
                                <input type="file" accept="image/jpeg,image/png,image/webp" multiple className="hidden" disabled={images.length >= 3} onChange={handleImageChange} />
                            </label>

                            <div className="grid grid-cols-3 gap-3">
                                {images.map((image, index) => (
                                    <div key={index} className="relative">
                                        <img src={image} alt={`Property ${index + 1}`} className="h-28 w-full rounded-xl object-cover" />
                                        <button type="button" onClick={() => setImages(previous => previous.filter((_, i) => i !== index))} className="absolute right-1 top-1 rounded-full bg-white p-1 text-rose-600">
                                            <X size={16} />
                                        </button>
                                    </div>
                                ))}
                            </div>

                            <p className="text-sm text-slate-500">{images.length}/3 photos selected.</p>
                        </div>

                        <button type="submit" disabled={saving} className="btn flex w-full items-center justify-center gap-2 disabled:opacity-60">
                            <Save size={18} />
                            {saving ? 'Saving...' : 'Save Changes'}
                        </button>
                    </form>
                </div>
            )}
        </div>
    )
}