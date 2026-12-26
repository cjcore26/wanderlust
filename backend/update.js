require("dotenv").config();

const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const User = require("./src/models/User");

const accounts = [
  { email: "pranav@gmail.com", password: "pranavbhise" },
  { email: "rohit@gmail.com", password: "rohitjadhav" },
  { email: "sajid@gmail.com", password: "sajidattar" },
  { email: "travelnest@gmail.com", password: "chaitanyajadhav" },
];

async function updatePasswords() {
  try {
    await mongoose.connect(process.env.MONGO_URI);

    for (const account of accounts) {
      const user = await User.findOne({ email: account.email });

      if (!user) {
        console.log(`Account not found: ${account.email}`);
        continue;
      }

      user.password = await bcrypt.hash(account.password, 10);
      await user.save();

      console.log(`Password updated: ${account.email}`);
    }

    console.log("All password updates completed!");
  } catch (error) {
    console.error(error.message);
  } finally {
    await mongoose.disconnect();
  }
}

updatePasswords();