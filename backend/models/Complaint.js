const mongoose = require("mongoose");

const complaintSchema = new mongoose.Schema({
    title: {
        type: String,
        required: true,
        trim: true,
        maxlength: 160
    },
    category: {
        type: String,
        trim: true
    },
    predictedCategory: {
        type: String,
        enum: ["Roads", "Garbage", "Drainage", "Water Supply", "Street Light", "Public Health"],
        trim: true
    },
    suggestedDepartment: {
        type: String,
        enum: ["Roads & Engineering", "Sanitation", "Drainage", "Drainage and Sewerage", "Water Supply", "Electrical", "Sanitation and Solid Waste Management", "Drainage & Sewerage", "Street Lighting / Electrical", "Public Health"]
    },
    description: {
        type: String,
        required: true,
        trim: true,
        maxlength: 5000
    },
    location: {
        type: String,
        required: true,
        trim: true,
        maxlength: 300
    },
    coordinates: {
        latitude: { type: Number },
        longitude: { type: Number }
    },
    department: {
        type: String,
        enum: ["Roads & Engineering", "Sanitation", "Drainage", "Water Supply", "Electrical", "Drainage and Sewerage", "Sanitation and Solid Waste Management", "Drainage & Sewerage", "Street Lighting / Electrical", "Public Health"],
    },
    assignedDepartment: {
        type: String,
        enum: ["Roads & Engineering", "Sanitation", "Drainage", "Water Supply", "Electrical", "Drainage and Sewerage", "Sanitation and Solid Waste Management", "Drainage & Sewerage", "Street Lighting / Electrical", "Public Health"]
    },
    adminAdjustedDepartment: {
        type: String,
        enum: ["Roads & Engineering", "Sanitation", "Drainage", "Water Supply", "Electrical", "Drainage and Sewerage", "Sanitation and Solid Waste Management", "Drainage & Sewerage", "Street Lighting / Electrical", "Public Health"]
    },
    suggestedAuthority: { type: mongoose.Schema.Types.ObjectId, ref: "GovernmentAuthority" },
    routingStatus: {
        type: String,
        enum: ["Pending Verification", "Assigned", "Manual Review Required"],
        default: "Manual Review Required"
    },
    routingReason: { type: String, trim: true, maxlength: 500 },
    confirmedDepartment: {
        type: String,
        enum: ["Roads & Engineering", "Sanitation", "Drainage", "Water Supply", "Electrical", "Drainage and Sewerage", "Sanitation and Solid Waste Management", "Drainage & Sewerage", "Street Lighting / Electrical", "Public Health"]
    },
    confirmedAuthority: { type: mongoose.Schema.Types.ObjectId, ref: "GovernmentAuthority" },
    routingConfirmedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    routingConfirmedAt: Date,
    routingHistory: [{
        department: { type: String, trim: true, maxlength: 120 },
        authority: { type: mongoose.Schema.Types.ObjectId, ref: "GovernmentAuthority" },
        action: { type: String, enum: ["Suggested", "Assigned", "Manual Review"] },
        status: { type: String, enum: ["Pending Verification", "Assigned", "Manual Review Required"] },
        updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
        updatedAt: { type: Date, default: Date.now },
        remarks: { type: String, trim: true, maxlength: 1000 }
    }],
    priority: {
        type: String,
        enum: ["Low", "Medium", "High", "Critical"]
    },
    adminAdjustedPriority: {
        type: String,
        enum: ["Low", "Medium", "High", "Critical"]
    },
    classificationConfidence: {
        type: Number,
        min: 0,
        max: 1
    },
    triageModel: {
        type: String
    },
    classificationExplanation: {
        type: String,
        trim: true,
        maxlength: 1000
    },
    classificationStatus: {
        type: String,
        enum: ["classified", "manual_review"],
        default: "manual_review"
    },
    manualReviewRequired: {
        type: Boolean,
        default: true
    },
    manualReviewReason: {
        type: String,
        trim: true,
        maxlength: 500
    },
    images: [{
        url: {
            type: String,
            required: true
        },
        publicId: {
            type: String,
            required: true
        },
        format: String,
        bytes: Number
    }],
    imageReviewStatus: {
        type: String,
        enum: ["pending", "approved", "rejected"],
        default: "pending"
    },
    assignmentSource: {
        type: String,
        enum: ["automatic", "manual"],
        default: "automatic"
    },
    assignmentInfo: {
        assignedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
        assignedAt: Date,
        staffMember: { type: String, trim: true, maxlength: 160 }
    },
    assignmentHistory: [{
        department: { type: String, trim: true },
        assignedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
        assignedAt: { type: Date, default: Date.now },
        staffMember: { type: String, trim: true, maxlength: 160 }
    }],
    adminNotes: [{
        note: { type: String, required: true, trim: true, maxlength: 2000 },
        addedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
        createdAt: { type: Date, default: Date.now }
    }],
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
    },
    status: {
        type: String,
        enum: ["Pending", "Assigned", "In Progress", "Resolved", "Rejected"],
        default: "Pending"
    },
    statusHistory: [{
        status: {
            type: String,
            enum: ["Pending", "Assigned", "In Progress", "Resolved", "Rejected"]
        },
        previousStatus: { type: String, enum: ["Pending", "Assigned", "In Progress", "Resolved", "Rejected"] },
        newStatus: { type: String, enum: ["Pending", "Assigned", "In Progress", "Resolved", "Rejected"] },
        updatedAt: {
            type: Date,
            default: Date.now
        },
        updatedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User"
        },
        remarks: { type: String, trim: true, maxlength: 1000 }
    }]
}, { timestamps: true });

// Candidate lookup combines recent records with complaint text/location search.
complaintSchema.index({ title: "text", description: "text", location: "text" });
complaintSchema.index({ "coordinates.latitude": 1, "coordinates.longitude": 1, createdAt: -1 });

const Complaint = mongoose.model("Complaint", complaintSchema);

module.exports = Complaint;