import { useEffect, useState } from 'react'
import {
    MapContainer,
    TileLayer,
    Marker,
    Popup
} from 'react-leaflet'

const PropertyMap = ({ location }) => {
    const [coordinates, setCoordinates] = useState(null)
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        const getCoordinates = async () => {
            try {
                const cached = localStorage.getItem(`map-${location}`)

                if (cached) {
                    setCoordinates(JSON.parse(cached))
                    return
                }

                const response = await fetch(
                    `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(location)}`
                )

                const data = await response.json()

                if (data.length > 0) {
                    const coords = [
                        Number(data[0].lat),
                        Number(data[0].lon)
                    ]

                    setCoordinates(coords)

                    localStorage.setItem(
                        `map-${location}`,
                        JSON.stringify(coords)
                    )
                }
            } catch (error) {
                console.error('Map loading error:', error)
            } finally {
                setLoading(false)
            }
        }

        getCoordinates()
    }, [location])

    if (loading) {
        return <div className="py-10 text-center">Loading map...</div>
    }

    if (!coordinates) {
        return <div className="py-10 text-center">Location not found.</div>
    }

    return (
        <div className="h-80 w-full overflow-hidden rounded-2xl">
            <MapContainer
                center={coordinates}
                zoom={13}
                scrollWheelZoom={false}
                className="h-full w-full"
            >
                <TileLayer
                    attribution='&copy; OpenStreetMap contributors'
                    url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                />

                <Marker position={coordinates}>
                    <Popup>{location}</Popup>
                </Marker>
            </MapContainer>
        </div>
    )
}

export default PropertyMap