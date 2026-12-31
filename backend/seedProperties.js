const mongoose = require('mongoose')
require('dotenv').config()

const User = require('./src/models/User')
const Property = require('./src/models/Property')

const categories = [
    'Amazing Views',
    'Cabins',
    'Beachfront',
    'Mountains',
    'Farms',
    'Amazing Pools',
    'Camping',
    'Tiny Homes',
    'Lakefront',
    'Castles',
    'Countryside',
    'Trending'
]

const propertyImages = Array.from({ length: 30 }, (_, i) =>
    `https://ik.imagekit.io/6c17rkzl2/wanderlust-properties/wanderlust-property-${i + 1}.jpg`
)

const rows = `Cliffside Glass Villa,Munnar,7800,0,4.9
Pinewood Cabin,Manali,4200,1,4.8
Palm Shore House,Gokarna,6100,2,4.7
Snowline Chalet,Gulmarg,8900,3,4.9
Mango Grove Farmstay,Ratnagiri,3200,4,4.6
Blue Lagoon Villa,Lonavala,12500,5,4.8
Starfield Tents,Spiti Valley,2100,6,4.7
The Little Loft,Pune,2400,7,4.5
Mirror Lake Lodge,Udaipur,6800,8,4.8
Amber Fort Haveli,Jaipur,14500,9,4.9
Tea Trail Bungalow,Coorg,5400,10,4.7
Sunset Terrace Home,Goa,7200,11,4.9
Valley Edge Retreat,Mahabaleshwar,5600,0,4.6
Cedar Hollow,Kasol,3600,1,4.5
Coral Cottage,Havelock Island,8200,2,4.9
Cloud Nine Homestay,Darjeeling,3900,3,4.7
Vineyard Cottage,Nashik,4800,4,4.6
Courtyard Pool House,Alibaug,11000,5,4.7
Dune Camp,Jaisalmer,4500,6,4.6
Bamboo Pod,Wayanad,2600,7,4.4
Houseboat Serenity,Alleppey,9300,8,4.8
Hilltop Palace Suite,Kumbhalgarh,13200,9,4.8
Paddy View House,Hampi,2900,10,4.6
Old Quarter Studio,Puducherry,3400,11,4.7
Ridge Line Villa,Shimla,6700,0,4.8
Forest Whisper Cabin,Ooty,4100,1,4.6
Fisherman's Veranda,Varkala,3800,2,4.5
Monastery View Rooms,Leh,4400,3,4.8
Lakeside A-Frame,Nainital,5900,8,4.7
Orchard Stone House,Mukteshwar,5100,10,4.9`

async function seedProperties() {
    try {
        await mongoose.connect(process.env.MONGO_URI)
        console.log('MongoDB connected')

        const existing = await Property.countDocuments()

        if (existing > 0) {
            console.log(`${existing} properties already exist. Skipping.`)
            return
        }

        const owner = await User.findOne({
            isActive: { $ne: false }
        })

        if (!owner) {
            console.log('No active user found. Please register first.')
            return
        }

        const properties = rows.split('\n').map((row, i) => {
            const [title, location, price, categoryIndex, rating] = row.split(',')
            const category = categories[Number(categoryIndex)]
            const guests = 2 + (i % 5)

            return {
                title,
                location,
                price: Number(price),
                category,
                rating: Number(rating),
                guests,
                bedrooms: Math.ceil(guests / 2),
                beds: Math.ceil(guests / 2) + (i % 2),
                bathrooms: 1 + (i % 3),
                description: `${title} is a ${category.toLowerCase()} stay in ${location}.`,
                images: [propertyImages[i]],
                amenities: ['Wi-Fi', 'Kitchen', 'Free parking', 'Hot water'],
                owner: owner._id
            }
        })

        const result = await Property.insertMany(properties)
        console.log(`Successfully inserted ${result.length} properties.`)

    } catch (error) {
        console.error('Seeding failed:', error)
    } finally {
        await mongoose.disconnect()
    }
}

seedProperties()