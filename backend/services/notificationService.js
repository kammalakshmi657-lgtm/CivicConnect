const User = require("../models/User");
const Notification = require("../models/Notification");

const createNotifications = async (recipients, notification) => {
    const recipientIds = [...new Set(recipients.filter(Boolean).map((id) => id.toString()))];
    if (!recipientIds.length) return;

    try {
        await Notification.insertMany(recipientIds.map((recipient) => ({
            recipient,
            ...notification
        })));
    } catch (error) {
        // Notification delivery must not roll back a complaint mutation.
        console.error("Unable to persist CivicConnect notifications:", error.message);
    }
};

const notifyAdmins = async (notification) => {
    const admins = await User.find({ role: "admin" }).select("_id").lean();
    await createNotifications(admins.map((admin) => admin._id), notification);
};

module.exports = { createNotifications, notifyAdmins };
