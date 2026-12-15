const User = require("../models/User");

const adminMiddleware = async (req, res, next) => {
    try {
        const user = await User.findById(req.user.id).select("role").maxTimeMS(5000).lean();
        if (!user) {
            return res.status(401).json({ message: "Account is no longer available" });
        }
        if (user.role !== "admin" || req.user.role !== "admin") {
            return res.status(403).json({ message: "Admin access required" });
        }
        return next();
    } catch (error) {
        if (error.name === "CastError") return res.status(401).json({ message: "Invalid account token" });
        return res.status(500).json({ message: "Unable to verify administrator access" });
    }
};

module.exports = adminMiddleware;