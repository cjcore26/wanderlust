require("dotenv").config();

const mongoose = require("mongoose");
const User = require("./src/models/User");
const Property = require("./src/models/property");

const hosts = [
  "athrav@gmail.com",
  "rohit@gmail.com",
  "tejas@gmail.com",
  "pranav@gmail.com",
  "sajid@gmail.com",
  "travelnest@gmail.com",
];

const propertyTitles = [
  "Cliffside Glass Villa",
  "Pinewood Cabin",
  "Palm Shore House",
  "Snowline Chalet",
  "Mango Grove Farmstay",
  "Blue Lagoon Villa",
  "Starfield Tents",
  "The Little Loft",
  "Mirror Lake Lodge",
  "Amber Fort Haveli",
  "Tea Trail Bungalow",
  "Sunset Terrace Home",
  "Valley Edge Retreat",
  "Cedar Hollow",
  "Coral Cottage",
  "Cloud Nine Homestay",
  "Vineyard Cottage",
  "Courtyard Pool House",
  "Dune Camp",
  "Bamboo Pod",
  "Houseboat Serenity",
  "Hilltop Palace Suite",
  "Paddy View House",
  "Old Quarter Studio",
  "Ridge Line Villa",
  "Forest Whisper Cabin",
  "Fisherman's Veranda",
  "Monastery View Rooms",
  "Lakeside A-Frame",
  "Orchard Stone House",
];

async function changeOwners() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log("MongoDB Connected!");

    const users = await Promise.all(
      hosts.map(email => User.findOne({ email }))
    );

    if (users.some(user => !user)) {
      throw new Error("One or more demo users were not found.");
    }

    for (let i = 0; i < propertyTitles.length; i++) {
      const property = await Property.findOne({
        title: propertyTitles[i],
      });

      if (!property) {
        throw new Error(`Property not found: ${propertyTitles[i]}`);
      }

      const owner = users[i % users.length];

      property.owner = owner._id;
      await property.save();

      console.log(
        `${property.title} → ${owner.name}`
      );
    }

    console.log("\nOwner distribution updated successfully!");
  } catch (error) {
    console.error("Error:", error.message);
  } finally {
    await mongoose.disconnect();
  }
}

changeOwners();