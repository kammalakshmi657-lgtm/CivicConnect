
require("dotenv").config();

const mongoose = require("mongoose");
const express = require("express");
const cors = require("cors");
const multer = require("multer");

const complaintRoutes = require("./routes/complaintRoutes");
const userRoutes = require("./routes/userRoutes");
const adminRoutes = require("./routes/adminRoutes");
const notificationRoutes = require("./routes/notificationRoutes");

const app = express();

app.use(cors());
app.use(express.json());

// Voice recording upload
const voiceUpload = multer({
    storage: multer.memoryStorage(),
    limits: {
        fileSize: 15 * 1024 * 1024
    }
});

// Existing database connection
mongoose.connect(process.env.MONGO_URI)
    .then(() => {
        console.log("MongoDB connected successfully");
    })
    .catch((error) => {
        console.log("MongoDB connection failed:", error);
    });

// Existing routes
app.use("/api/complaints", complaintRoutes);
app.use("/api/users", userRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/notifications", notificationRoutes);

// NEW: Voice transcription route
app.post(
    "/api/voice/transcribe",
    voiceUpload.single("audio"),
    async (req, res) => {
        try {
            if (!req.file) {
                return res.status(400).json({
                    message: "No audio recording received."
                });
            }

            const apiKey = process.env.GEMINI_API_KEY;

            if (!apiKey) {
                return res.status(500).json({
                    message: "Gemini API key is not configured."
                });
            }

            const language = req.body.language || "English";
            const mimeType = req.file.mimetype.split(";")[0];

            const response = await fetch(
                `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({
                        contents: [
                            {
                                parts: [
                                    {
                                        text:
                                            `Listen carefully and transcribe the spoken audio in ${language}. ` +
                                            "Return only the exact spoken words in the original language. " +
                                            "Do not translate or summarize."
                                    },
                                    {
                                        inline_data: {
                                            mime_type: mimeType,
                                            data: req.file.buffer.toString("base64")
                                        }
                                    }
                                ]
                            }
                        ]
                    })
                }
            );

            const data = await response.json();

            if (!response.ok) {
                console.error("Gemini voice error:", data);

                return res.status(500).json({
                    message:
                        data.error?.message || "Gemini could not transcribe the audio."
                });
            }

            const transcript = data.candidates?.[0]?.content?.parts
                ?.map(part => part.text || "")
                .join("")
                .trim();

            if (!transcript) {
                return res.status(422).json({
                    message: "No speech detected. Please record again."
                });
            }

            return res.json({ transcript });

        } catch (error) {
            console.error("Voice transcription error:", error);

            return res.status(500).json({
                message: "Unable to process the voice recording."
            });
        }
    }
);

// Start server
app.listen(5000, () => {
    console.log("CivicConnect server started on port 5000");
});
