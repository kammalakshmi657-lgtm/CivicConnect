const mongoose = require("mongoose");

const userSchema = new mongoose.Schema({

    name: {
        type: String,
        required: true
    },

    email: {
        type: String,
        required: true,
        unique: true
    },

    password: {
        type: String,
        required: true
    },

    role: {
        type: String,
        // "user" is retained for existing accounts/tokens; new registrations are citizens.
        enum: ["citizen", "user", "admin"],
        default: "citizen"
    },

   

}, { timestamps: true });

module.exports = mongoose.model("User", userSchema);