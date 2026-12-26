const mongoose = require('mongoose')
const bcrypt = require('bcryptjs')
const fs = require('fs')
const path = require('path')
require('dotenv').config()

const User = require('./src/models/User')
const Property = require('./src/models/Property')
const imagekit = require('./config/imagekit')

const categories = [
    'Amazing Views', 'Cabins', 'Beachfront', 'Mountains',
    'Farms', 'Amazing Pools', 'Camping', 'Tiny Homes',
    'Lakefront', 'Castles', 'Countryside', 'Trending'
]

// Six actual login accounts
const demoUsers = [
    {
        name: 'Vihaan Deshmukh',
        email: 'vihaan@gmail.com',
        password: 'vihaandeshmukh'
    },
    {
        name: 'Siddharth Khanna',
        email: 'siddharth@gmail.com',
        password: 'siddharthkhanna'
    },
    {
        name: 'Arun Kapoor',
        email: 'arun@gmail.com',
        password: 'arunkapoor'
    },
    {
        name: 'Rohan Malhotra',
        email: 'rohan@gmail.com',
        password: 'rohanmalhotra'
    },
    {
        name: 'Karan Mehta',
        email: 'karan@gmail.com',
        password: 'karanmehta'
    },
    {
        name: 'Aditya Kulkarni',
        email: 'aditya@gmail.com',
        password: 'adityakulkarni'
    }
]

// Alternative host display names
const alternativeHosts = [
    'Aarav',
    'Meera',
    'Kabir',
    'Ananya',
    'Rohan'
]

const rows = `
Cliffside Glass Villa,Munnar,7800,0,4.9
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
Orchard Stone House,Mukteshwar,5100,10,4.9
`.trim().split('\n')

async function seedProperties() {
    try {
        await mongoose.connect(process.env.MONGO_URI)
        console.log('MongoDB Connected')

        // Create or find six users
        const users = []

        for (const data of demoUsers) {
            let user = await User.findOne({ email: data.email })

            if (!user) {
                const hashedPassword = await bcrypt.hash(data.password, 10)

                user = await User.create({
                    name: data.name,
                    email: data.email,
                    password: hashedPassword
                })

                console.log('Created user:', data.email)
            } else {
                console.log('User exists:', data.email)
            }

            users.push(user)
        }

        // Migrate 30 properties
        for (let i = 0; i < rows.length; i++) {
            const [title, location, price, categoryIndex, rating] =
                rows[i].split(',')

            const guests = 2 + (i % 5)

            const imagePath = path.join(
                __dirname,
                '..',
                'src',
                'assets',
                'properties',
                `property-${i + 1}.jpg`
            )

            if (!fs.existsSync(imagePath)) {
                throw new Error(`Image missing: ${imagePath}`)
            }

            console.log(`Processing ${i + 1}/30: ${title}`)

            // Upload existing local image
            const uploadResult = await imagekit.upload({
                file: fs.readFileSync(imagePath),
                fileName: `wanderlust-property-${i + 1}.jpg`,
                folder: '/wanderlust-properties',
                useUniqueFileName: false
            })

            const propertyData = {
                title,
                description: `${title} is a ${categories[Number(categoryIndex)].toLowerCase()} stay in ${location}, with space for ${guests} guests, a comfortable living area and a quiet spot to enjoy the surroundings.`,
                location,
                price: Number(price),
                images: [uploadResult.url],
                category: categories[Number(categoryIndex)],
                guests,
                bedrooms: Math.ceil(guests / 2),
                beds: Math.ceil(guests / 2) + (i % 2),
                bathrooms: 1 + (i % 3),
                amenities: [
                    'Wi-Fi',
                    'Kitchen',
                    'Free parking',
                    'Hot water',
                    i % 2 ? 'Breakfast' : 'Workspace'
                ],
                rating: Number(rating),
                numReviews: 0,
                owner: users[i % users.length]._id
            }

            await Property.findOneAndUpdate(
                { title, location },
                { $set: propertyData },
                { upsert: true, new: true, runValidators: true }
            )

            console.log(`Saved: ${title}`)
            console.log(`Login owner: ${users[i % users.length].name}`)
            console.log(`Alternative display host: ${alternativeHosts[i % alternativeHosts.length]}`)
        }

        console.log('\nMigration completed successfully!')
        console.log('6 users and 30 properties processed.')

    } catch (error) {
        console.error('Migration failed:', error)
    } finally {
        await mongoose.disconnect()
    }
}

seedProperties()
