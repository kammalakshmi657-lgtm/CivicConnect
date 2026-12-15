const mongoose = require("mongoose");

const notificationSchema = new mongoose.Schema({
    recipient: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true,
        index: true
    },
    complaint: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Complaint"
    },
    type: {
        type: String,
        enum: ["new_complaint", "assigned", "status_changed", "resolved"],
        required: true
    },
    title: { type: String, required: true, trim: true, maxlength: 160 },
    message: { type: String, required: true, trim: true, maxlength: 500 },
    readAt: Date
}, { timestamps: true });

module.exports = mongoose.model("Notification", notificationSchema);
