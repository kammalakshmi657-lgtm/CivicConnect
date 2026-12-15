const multer = require("multer");

const upload = multer({
    storage: multer.memoryStorage(),
    limits: {
        files: 3,
        fileSize: 5 * 1024 * 1024,
        parts: 16,
        fields: 12,
        fieldSize: 1024 * 1024,
        fieldNameSize: 100
    },
    fileFilter: (req, file, callback) => {
        const allowed = new Set(["image/jpeg", "image/png"]);
        if (!allowed.has(file.mimetype)) {
            const error = new Error("Only JPG, JPEG, and PNG images are allowed.");
            error.code = "INVALID_IMAGE_TYPE";
            return callback(error);
        }
        callback(null, true);
    }
});

const complaintImageUpload = (req, res, next) => {
    upload.array("images", 3)(req, res, (error) => {
        if (!error) return next();

        if (error instanceof multer.MulterError) {
            const tooManyFiles = error.code === "LIMIT_FILE_COUNT" || error.code === "LIMIT_UNEXPECTED_FILE" || error.code === "LIMIT_PART_COUNT";
            const tooLarge = error.code === "LIMIT_FILE_SIZE";
            return res.status(400).json({
                message: tooManyFiles
                    ? "A complaint can include a maximum of 3 images."
                    : tooLarge
                        ? "Each image must be 5 MB or smaller."
                        : "Invalid image upload.",
                code: error.code
            });
        }

        return res.status(400).json({ message: error.message || "Invalid image upload." });
    });
};

module.exports = complaintImageUpload;
