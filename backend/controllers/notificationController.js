const Notification = require("../models/Notification");

const getMyNotifications = async (req, res) => {
    try {
        const notifications = await Notification.find({ recipient: req.user.id })
            .populate("complaint", "title status")
            .sort({ createdAt: -1 })
            .limit(50)
            .lean();
        return res.json({ notifications, unread: notifications.filter((item) => !item.readAt).length });
    } catch (error) {
        return res.status(500).json({ message: "Unable to load notifications", error: error.message });
    }
};

const markMyNotificationRead = async (req, res) => {
    try {
        const notification = await Notification.findOneAndUpdate(
            { _id: req.params.id, recipient: req.user.id },
            { $set: { readAt: new Date() } },
            { new: true }
        );
        if (!notification) return res.status(404).json({ message: "Notification not found" });
        return res.json(notification);
    } catch (error) {
        if (error.name === "CastError") return res.status(400).json({ message: "Invalid notification ID" });
        return res.status(500).json({ message: "Unable to update notification", error: error.message });
    }
};

const markMyNotificationsRead = async (req, res) => {
    try {
        await Notification.updateMany({ recipient: req.user.id, readAt: { $exists: false } }, { $set: { readAt: new Date() } });
        return res.json({ message: "All notifications marked as read" });
    } catch (error) {
        return res.status(500).json({ message: "Unable to update notifications", error: error.message });
    }
};

module.exports = { getMyNotifications, markMyNotificationRead, markMyNotificationsRead };
