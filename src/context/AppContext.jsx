import { createContext, useContext, useEffect, useState } from 'react'
import { getWishlist, addToWishlist, removeFromWishlist } from '../services/api'

const AppContext = createContext(null)

export const useApp = () => useContext(AppContext)

export function AppProvider({ children }) {
    const [user, setUser] = useState(() => {
        try {
            return JSON.parse(localStorage.getItem('user')) || null
        } catch {
            return null
        }
    })

    const [saved, setSaved] = useState([])
    const [wishlistLoading, setWishlistLoading] = useState(false)

    useEffect(() => {
        if (user) {
            localStorage.setItem('user', JSON.stringify(user))
        } else {
            localStorage.removeItem('user')
        }
    }, [user])

    useEffect(() => {
        let active = true

        const loadWishlist = async () => {
            if (!user) {
                setSaved([])
                return
            }

            try {
                setWishlistLoading(true)

                const properties = await getWishlist()

                if (active) {
                    setSaved(properties.map(property => property._id))
                }
            } catch (error) {
                console.error('Wishlist loading failed:', error)
                if (active) setSaved([])
            } finally {
                if (active) setWishlistLoading(false)
            }
        }

        loadWishlist()

        return () => {
            active = false
        }
    }, [user])

    const toggle = async (id) => {
        if (!user) return false

        const isSaved = saved.includes(id)

        try {
            if (isSaved) {
                await removeFromWishlist(id)
                setSaved(previous => previous.filter(item => item !== id))
            } else {
                await addToWishlist(id)
                setSaved(previous => [...previous, id])
            }

            return true
        } catch (error) {
            console.error('Wishlist update failed:', error)
            return false
        }
    }

    const logout = () => {
        setUser(null)
        setSaved([])
        localStorage.removeItem('token')
        localStorage.removeItem('user')
    }

    return (
        <AppContext.Provider
            value={{
                user,
                setUser,
                logout,
                saved,
                toggle,
                wishlistLoading
            }}
        >
            {children}
        </AppContext.Provider>
    )
}