require("dotenv").config();
const mongoose = require("mongoose");
const bcrypt = require("bcrypt");
const User = require("../models/User");

const seedAdmin = async () => {
    const { MONGO_URI, ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
    if (!MONGO_URI || !ADMIN_NAME?.trim() || !ADMIN_EMAIL?.trim() || !ADMIN_PASSWORD) {
        throw new Error("Set MONGO_URI, ADMIN_NAME, ADMIN_EMAIL, and ADMIN_PASSWORD in backend/.env before running the admin seed.");
    }
    if (ADMIN_PASSWORD.length < 12) {
        throw new Error("ADMIN_PASSWORD must be at least 12 characters long.");
    }

    await mongoose.connect(MONGO_URI);
    const email = ADMIN_EMAIL.trim().toLowerCase();
    const escapedEmail = email.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const existing = await User.findOne({ email: new RegExp(`^${escapedEmail}$`, "i") });
    if (existing) {
        if (existing.role !== "admin") {
            throw new Error("That email already belongs to a non-admin account. Choose a dedicated admin email; no account was changed.");
        }
        console.log(`Admin account ${email} already exists; no changes made.`);
        return;
    }

    const password = await bcrypt.hash(ADMIN_PASSWORD, 12);
    await User.create({ name: ADMIN_NAME.trim(), email, password, role: "admin" });
    console.log(`Admin account ${email} created.`);
};

seedAdmin()
    .catch((error) => {
        console.error("Admin seed failed:", error.message);
        process.exitCode = 1;
    })
    .finally(async () => {
        if (mongoose.connection.readyState) await mongoose.disconnect();
    });
