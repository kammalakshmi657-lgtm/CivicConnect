const crypto = require("crypto");
const jwt = require("jsonwebtoken");
const {
    getPotentialDuplicates,
    createDuplicateFingerprint,
    createScreeningToken
} = require("../services/duplicateDetection");

const parseCoordinates = (value) => {
    if (!value) return undefined;
    const coordinates = typeof value === "string" ? JSON.parse(value) : value;
    const latitude = Number(coordinates.latitude);
    const longitude = Number(coordinates.longitude);
    if (!Number.isFinite(latitude) || !Number.isFinite(longitude)
        || latitude < -90 || latitude > 90 || longitude < -180 || longitude > 180) {
        throw new Error("GPS coordinates are invalid.");
    }
    return { latitude, longitude };
};

const checkDuplicateComplaints = async (req, res) => {
    const { title, description, location, classificationToken } = req.body;
    if (typeof title !== "string" || !title.trim() || title.trim().length > 160
        || typeof description !== "string" || !description.trim() || description.trim().length > 5000
        || typeof location !== "string" || !location.trim() || location.trim().length > 300) {
        return res.status(400).json({ message: "Provide a valid title, description, and location before checking for duplicates." });
    }

    let coordinates;
    try {
        coordinates = parseCoordinates(req.body.coordinates);
    } catch (error) {
        return res.status(400).json({ message: error.message || "GPS coordinates are invalid." });
    }

    let category;
    if (classificationToken) {
        if (!process.env.JWT_SECRET) {
            return res.status(503).json({ available: false, matches: [], message: "Duplicate comparison is temporarily unavailable." });
        }
        try {
            const preview = jwt.verify(classificationToken, process.env.JWT_SECRET, {
                audience: "civicconnect-complaint-classification"
            });
            const textHash = crypto.createHash("sha256")
                .update(`${title.trim()}\n${description.trim()}`)
                .digest("hex");
            if (preview.kind !== "complaint-classification"
                || preview.userId !== req.user.id
                || preview.textHash !== textHash) {
                return res.status(409).json({ message: "The AI preview does not match this complaint. Analyze it again before checking for duplicates." });
            }
            category = preview.prediction?.predictedCategory;
        } catch (error) {
            if (error.name === "JsonWebTokenError" || error.name === "TokenExpiredError") {
                return res.status(409).json({ message: "The AI preview expired. Analyze the complaint again before checking for duplicates." });
            }
            return res.status(400).json({ message: "The AI preview is invalid." });
        }
    }

    try {
        const result = await getPotentialDuplicates({
            title: title.trim(),
            description: description.trim(),
            location: location.trim(),
            coordinates,
            category
        });
        const screeningToken = createScreeningToken({
            userId: req.user.id,
            fingerprint: createDuplicateFingerprint({ title, description, location, coordinates }),
            matches: result.matches,
            available: result.available
        });
        return res.status(200).json({ ...result, screeningToken });
    } catch (error) {
        console.error("Duplicate check failed:", error.message);
        return res.status(200).json({
            available: false,
            matches: [],
            message: "Automatic duplicate comparison is temporarily unavailable. You can still submit your complaint."
        });
    }
};

module.exports = { checkDuplicateComplaints };
