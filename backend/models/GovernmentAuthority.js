const mongoose = require("mongoose");

const DEPARTMENTS = [
    "Roads & Engineering",
    "Sanitation and Solid Waste Management",
    "Drainage & Sewerage",
    "Water Supply",
    "Street Lighting / Electrical",
    "Public Health"
];
const CATEGORIES = ["Roads", "Garbage", "Drainage", "Water Supply", "Street Light", "Public Health"];

const governmentAuthoritySchema = new mongoose.Schema({
    authorityName: { type: String, required: true, trim: true, maxlength: 180 },
    departmentName: { type: String, required: true, enum: DEPARTMENTS, index: true },
    designation: { type: String, trim: true, maxlength: 160 },
    jurisdiction: {
        type: String,
        required: true,
        enum: ["Kurnool Municipal Corporation limits"],
        default: "Kurnool Municipal Corporation limits"
    },
    jurisdictionBoundary: {
        type: {
            type: String,
            enum: ["Polygon", "MultiPolygon"]
        },
        coordinates: { type: mongoose.Schema.Types.Mixed }
    },
    supportedCategories: [{ type: String, enum: CATEGORIES }],
    officialContactEmail: { type: String, trim: true, lowercase: true, maxlength: 254 },
    officialContactPhone: { type: String, trim: true, maxlength: 40 },
    officialSourceUrl: { type: String, trim: true, maxlength: 2048 },
    lastVerifiedDate: Date,
    verificationStatus: {
        type: String,
        enum: ["Pending Verification", "Verified"],
        default: "Pending Verification",
        index: true
    },
    active: { type: Boolean, default: false, index: true },
    notes: { type: String, trim: true, maxlength: 3000 }
}, { timestamps: true });

governmentAuthoritySchema.index({ departmentName: 1, active: 1, verificationStatus: 1 });

module.exports = mongoose.model("GovernmentAuthority", governmentAuthoritySchema);
