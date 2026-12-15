const jwt = require("jsonwebtoken");

const authMiddleware = (req, res, next) => {

    const authHeader = req.headers.authorization;

    // Check whether Authorization header exists
    if (!authHeader) {
        return res.status(401).json({
            message: "No token provided"
        });
    }

    // Extract token from "Bearer TOKEN"
    const token = authHeader.startsWith("Bearer ")
        ? authHeader.substring(7)
        : null;

    // Check whether token exists
    if (!token) {
        return res.status(401).json({
            message: "Token missing"
        });
    }

    try {

        const decoded = jwt.verify(
            token,
            process.env.JWT_SECRET
        );

        // Store decoded user information in request
        req.user = decoded;

        next();

    } catch {

        return res.status(401).json({
            message: "Invalid or expired token"
        });

    }
};

module.exports = authMiddleware;