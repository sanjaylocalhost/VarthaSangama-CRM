const path = require("path");
require("dotenv").config({ path: path.resolve(__dirname, "../.env") });
const mongoose = require("mongoose");
const connectDB = require("./config/db");
const User = require("./models/User");

async function seed() {
  const name = process.env.ADMIN_NAME || "Admin User";
  const email = (process.env.ADMIN_EMAIL || "admin@kannadanews.local").trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD || "ChangeMe123!";

  try {
    await connectDB();

    const existing = await User.findOne({ email });
    if (existing) {
      console.log(`Admin user already exists: ${email}`);
    } else {
      await User.create({ name, email, password, role: "admin" });
      console.log(`Created admin user: ${email}`);
    }
  } catch (err) {
    console.error("Seed error:", err.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

seed();
