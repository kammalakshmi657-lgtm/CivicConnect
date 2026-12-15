const Complaint = require("../models/Complaint");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");
const { classifyComplaint, departments } = require("../services/complaintTriage");
const { validateComplaintImages, uploadComplaintImages, deleteComplaintImages } = require("../services/cloudinaryService");
const { notifyAdmins, createNotifications } = require("../services/notificationService");
const { suggestGovernmentRouting } = require("../services/governmentRouting");
const {
    getPotentialDuplicates,
    createDuplicateFingerprint,
    createScreeningToken,
    verifyScreeningToken
} = require("../services/duplicateDetection");

const parseCoordinates = (value) => {
    if (!value) return undefined;
    let coordinates = value;
    if (typeof value === "string") {
        try {
            coordinates = JSON.parse(value);
        } catch {
            throw new Error("GPS coordinates are invalid.");
        }
    }
    const latitude = Number(coordinates.latitude);
    const longitude = Number(coordinates.longitude);
    if (!Number.isFinite(latitude) || !Number.isFinite(longitude)
        || latitude < -90 || latitude > 90 || longitude < -180 || longitude > 180) {
        throw new Error("GPS coordinates are invalid.");
    }
    return { latitude, longitude };
};

const getClassificationError = (error) => {
    if (error.code === "AI_NOT_CONFIGURED") {
        return "Gemini AI is not configured. Configure GEMINI_API_KEY or submit this complaint for manual review.";
    }
    if (error.code === "INVALID_CLASSIFICATION_INPUT") return error.message;
    if (error.code === "AI_PREVIEW_EXPIRED") return "Your AI preview expired or no longer matches the complaint text. Analyze the complaint again before submitting.";
    return "Gemini classification is temporarily unavailable or invalid. Retry, or submit this complaint for manual review.";
};


// ==================================================
// 1. GET - Get complaints
// ==================================================

const getAllComplaints = async (req, res) => {

    try {

        let complaints;

        // Admin can see all complaints
        if (req.user.role === "admin") {

            complaints = await Complaint.find().populate("user", "name email").sort({ createdAt: -1, _id: -1 });

        }
        // Normal user can see only their complaints
        else {

            complaints = await Complaint.find({
                user: req.user.id
            }).select("-adminNotes -assignmentHistory");

        }

        res.status(200).json(complaints);

    } catch (error) {

        res.status(500).json({
            message: "Error fetching complaints",
            error: error.message
        });

    }

};


// ==================================================
// 2. GET - Get one complaint by ID
// ==================================================

const getComplaintById = async (req, res) => {

    try {

        const complaint = await Complaint.findById(req.params.id)
            .select(req.user.role === "admin" ? "" : "-adminNotes -assignmentHistory");

        if (!complaint) {

            return res.status(404).json({
                message: "Complaint not found"
            });

        }

        // Normal user can access only their own complaint
        if (
            req.user.role !== "admin" &&
            complaint.user.toString() !== req.user.id
        ) {

            return res.status(403).json({
                message: "You are not allowed to access this complaint"
            });

        }

        res.status(200).json(complaint);

    } catch (error) {

        if (error.name === "CastError") {

            return res.status(400).json({
                message: "Invalid complaint ID"
            });

        }

        res.status(500).json({
            message: "Error fetching complaint",
            error: error.message
        });

    }

};


// ==================================================
// 3. POST - Create a new complaint
// ==================================================

const createComplaint = async (req, res) => {

    let uploadedImages = [];
    try {

        const { title, description, location } = req.body;

        if (!title?.trim() || !description?.trim() || !location?.trim()
            || title.trim().length > 160 || description.trim().length > 5000 || location.trim().length > 300) {
            return res.status(400).json({
                message: "Provide a title (max 160 characters), description (max 5,000 characters), and location (max 300 characters)."
            });
        }

        const requestedImageCount = req.files?.length || 0;
        if (requestedImageCount && (!process.env.CLOUDINARY_CLOUD_NAME
            || !process.env.CLOUDINARY_API_KEY || !process.env.CLOUDINARY_API_SECRET)) {
            return res.status(503).json({
                message: "Cloudinary image storage is not configured. Configure Cloudinary or remove the selected images and retry.",
                code: "CLOUDINARY_NOT_CONFIGURED"
            });
        }

        try {
            await validateComplaintImages(req.files || []);
        } catch (error) {
            return res.status(400).json({
                message: error.message || "Unable to validate complaint images.",
                code: error.code || "INVALID_IMAGE"
            });
        }

        let coordinates;
        try {
            coordinates = parseCoordinates(req.body.coordinates);
        } catch (error) {
            return res.status(400).json({ message: error.message });
        }

        let triage = null;
        const manualReviewRequested = req.body.manualReviewRequested === "true";
        if (!manualReviewRequested) {
            try {
                const classificationToken = req.body.classificationToken;
                if (!classificationToken || !process.env.JWT_SECRET) {
                    const error = new Error("An AI preview is required before submission.");
                    error.code = "AI_PREVIEW_EXPIRED";
                    throw error;
                }

                let preview;
                try {
                    preview = jwt.verify(classificationToken, process.env.JWT_SECRET, {
                        audience: "civicconnect-complaint-classification"
                    });
                } catch {
                    const error = new Error("AI preview expired. Analyze the complaint again before submitting.");
                    error.code = "AI_PREVIEW_EXPIRED";
                    throw error;
                }
                const textHash = crypto.createHash("sha256")
                    .update(`${title.trim()}\n${description.trim()}`)
                    .digest("hex");
                if (preview.kind !== "complaint-classification"
                    || preview.userId !== req.user.id
                    || preview.textHash !== textHash) {
                    const error = new Error("AI preview does not match this complaint.");
                    error.code = "AI_PREVIEW_EXPIRED";
                    throw error;
                }
                triage = preview.prediction;
            } catch (error) {
                const status = error.code === "INVALID_CLASSIFICATION_INPUT" ? 400
                    : error.code === "AI_PREVIEW_EXPIRED" ? 409
                        : 503;
                return res.status(status).json({
                    message: getClassificationError(error),
                    code: error.code || "AI_UNAVAILABLE",
                    manualReviewAvailable: true
                });
            }
        }

        const duplicateFingerprint = createDuplicateFingerprint({ title, description, location, coordinates });
        const duplicateScreening = verifyScreeningToken({
            token: req.body.duplicateCheckToken,
            userId: req.user.id,
            fingerprint: duplicateFingerprint
        });
        const allowSeparateComplaint = req.body.allowSeparateComplaint === "true";
        if (allowSeparateComplaint && !duplicateScreening) {
            return res.status(409).json({
                message: "Check for possible duplicates again before continuing with a separate complaint.",
                code: "DUPLICATE_CHECK_REQUIRED"
            });
        }

        let duplicateResult;
        if (duplicateScreening) {
            duplicateResult = {
                available: duplicateScreening.available,
                matches: duplicateScreening.matches || []
            };
        } else {
            try {
                duplicateResult = await getPotentialDuplicates({
                    title: title.trim(),
                    description: description.trim(),
                    location: location.trim(),
                    coordinates,
                    category: triage?.predictedCategory
                });
            } catch (error) {
                console.error("Duplicate comparison failed during complaint submission:", error.message);
                duplicateResult = { available: false, matches: [] };
            }
        }

        if (duplicateResult.matches.length && !allowSeparateComplaint) {
            const screeningToken = createScreeningToken({
                userId: req.user.id,
                fingerprint: duplicateFingerprint,
                matches: duplicateResult.matches,
                available: duplicateResult.available
            });
            return res.status(409).json({
                message: "This complaint may describe an existing report. Review it before submitting, or continue as a separate complaint.",
                code: "POTENTIAL_DUPLICATES",
                matches: duplicateResult.matches,
                screeningToken
            });
        }

        try {
            uploadedImages = await uploadComplaintImages(req.files || []);
        } catch (error) {
            const isConfigurationError = error.code === "CLOUDINARY_NOT_CONFIGURED";
            return res.status(isConfigurationError ? 503 : 400).json({
                message: isConfigurationError
                    ? "Image storage is not configured. Configure Cloudinary or remove the selected images and retry."
                    : error.message || "Unable to validate or upload complaint images.",
                code: error.code || "IMAGE_UPLOAD_FAILED"
            });
        }

        const manualReviewRequired = manualReviewRequested || !triage || triage.manualReviewRequired;
        const classification = triage ? {
            category: triage.predictedCategory,
            predictedCategory: triage.predictedCategory,
            suggestedDepartment: triage.suggestedDepartment,
            department: manualReviewRequired ? null : triage.suggestedDepartment,
            priority: manualReviewRequested ? undefined : triage.priority,
            classificationConfidence: manualReviewRequested ? undefined : triage.confidence,
            classificationExplanation: triage.explanation,
            triageModel: triage.triageModel,
            classificationStatus: manualReviewRequired ? "manual_review" : "classified",
            manualReviewRequired,
            manualReviewReason: manualReviewRequired
                ? (manualReviewRequested
                    ? "Citizen requested manual review."
                    : `AI confidence (${Math.round(triage.confidence * 100)}%) is below the review threshold.`)
                : undefined,
            ...(manualReviewRequested ? {
                category: "Manual review",
                predictedCategory: undefined,
                suggestedDepartment: undefined
            } : {})
        } : {
            category: "Manual review",
            predictedCategory: undefined,
            suggestedDepartment: undefined,
            department: null,
            classificationStatus: "manual_review",
            manualReviewRequired: true,
            manualReviewReason: "Citizen requested manual review because AI classification was unavailable."
        };

        const governmentRouting = await suggestGovernmentRouting({
            category: triage?.predictedCategory,
            department: triage?.suggestedDepartment,
            coordinates,
            aiManualReviewRequired: !triage || triage.manualReviewRequired || manualReviewRequested
        });

        const complaint = await Complaint.create({

            title: title.trim(),
            description: description.trim(),
            location: location.trim(),
            coordinates,
            ...classification,
            suggestedDepartment: governmentRouting.suggestedDepartment || classification.suggestedDepartment,
            suggestedAuthority: governmentRouting.suggestedAuthority || undefined,
            routingStatus: governmentRouting.routingStatus,
            routingReason: governmentRouting.routingReason,
            routingHistory: [{
                department: governmentRouting.suggestedDepartment || undefined,
                authority: governmentRouting.suggestedAuthority || undefined,
                action: governmentRouting.suggestedAuthority ? "Suggested" : "Manual Review",
                status: governmentRouting.routingStatus,
                updatedBy: req.user.id,
                remarks: governmentRouting.routingReason
            }],
            images: uploadedImages,

            status: "Pending",
            statusHistory: [{ status: "Pending", newStatus: "Pending", updatedBy: req.user.id }],

            // Take user ID from JWT
            user: req.user.id

        });

        await notifyAdmins({
            complaint: complaint._id,
            type: "new_complaint",
            title: "New complaint submitted",
            message: `A new complaint was submitted: ${complaint.title}.`
        }).catch((error) => console.error("Unable to notify administrators:", error.message));

        res.status(201).json({

            message: "Complaint created successfully",

            complaint: complaint

        });

    } catch (error) {

        if (uploadedImages.length) await deleteComplaintImages(uploadedImages).catch(() => {});

        if (error.name === "ValidationError") {

            return res.status(400).json({

                message: "Invalid complaint data",

                error: error.message

            });

        }

        res.status(500).json({

            message: "Error creating complaint",

        });

    }

};


// ==================================================
// 4. PUT - Update a complaint
// ==================================================

const updateComplaint = async (req, res) => {

    try {

        const complaint = await Complaint.findById(
            req.params.id
        );

        if (!complaint) {

            return res.status(404).json({
                message: "Complaint not found"
            });

        }

        // Normal user can update only their own complaint
        if (
            req.user.role !== "admin" &&
            complaint.user.toString() !== req.user.id
        ) {

            return res.status(403).json({
                message: "You are not allowed to update this complaint"
            });

        }

        // Keep classification, assignment and status fields server/admin controlled.
        const { title, description, location, coordinates } = req.body;
        const textChanged = (title !== undefined && title !== complaint.title)
            || (description !== undefined && description !== complaint.description);
        if (title !== undefined) complaint.title = title;
        if (description !== undefined) complaint.description = description;
        if (location !== undefined) complaint.location = location;
        if (coordinates !== undefined) complaint.coordinates = coordinates;

        if (textChanged) {
            try {
                const triage = await classifyComplaint({
                    title: complaint.title,
                    description: complaint.description
                });
                complaint.category = triage.predictedCategory;
                complaint.predictedCategory = triage.predictedCategory;
                complaint.suggestedDepartment = triage.suggestedDepartment;
                complaint.department = complaint.assignmentSource === "manual"
                    ? complaint.department
                    : (triage.manualReviewRequired ? undefined : triage.suggestedDepartment);
                complaint.priority = triage.priority;
                complaint.classificationConfidence = triage.confidence;
                complaint.classificationExplanation = triage.explanation;
                complaint.triageModel = triage.triageModel;
                complaint.classificationStatus = triage.manualReviewRequired ? "manual_review" : "classified";
                complaint.manualReviewRequired = triage.manualReviewRequired;
                if (complaint.assignmentSource !== "manual") {
                    complaint.manualReviewReason = triage.manualReviewRequired
                        ? `AI confidence (${Math.round(triage.confidence * 100)}%) is below the review threshold.`
                        : undefined;
                    complaint.assignmentSource = "automatic";
                } else {
                    complaint.manualReviewRequired = false;
                    complaint.classificationStatus = "classified";
                    complaint.manualReviewReason = undefined;
                }
            } catch {
                complaint.category = "Manual review";
                complaint.predictedCategory = undefined;
                complaint.suggestedDepartment = undefined;
                complaint.department = undefined;
                complaint.priority = undefined;
                complaint.classificationConfidence = undefined;
                complaint.classificationExplanation = undefined;
                complaint.triageModel = undefined;
                complaint.classificationStatus = "manual_review";
                complaint.manualReviewRequired = true;
                complaint.manualReviewReason = "Complaint text changed but Gemini classification is unavailable. Reassign after manual review.";
                complaint.assignmentSource = "automatic";
            }
        }

        await complaint.save();

        res.status(200).json({

            message: "Complaint updated successfully",

            complaint: complaint

        });

    } catch (error) {

        if (error.name === "ValidationError") {

            return res.status(400).json({

                message: "Invalid complaint data",

                error: error.message

            });

        }

        if (error.name === "CastError") {

            return res.status(400).json({

                message: "Invalid complaint ID"

            });

        }

        res.status(500).json({

            message: "Error updating complaint",

            error: error.message

        });

    }

};


// ==================================================
// 5. DELETE - Delete a complaint
// ==================================================

const deleteComplaint = async (req, res) => {

    try {

        const complaint = await Complaint.findById(
            req.params.id
        );

        if (!complaint) {

            return res.status(404).json({
                message: "Complaint not found"
            });

        }

        // Normal user can delete only their own complaint
        if (
            req.user.role !== "admin" &&
            complaint.user.toString() !== req.user.id
        ) {

            return res.status(403).json({

                message: "You are not allowed to delete this complaint"

            });

        }

        await Complaint.findByIdAndDelete(req.params.id);
        await deleteComplaintImages(complaint.images || []).catch((error) => {
            console.error("Unable to remove complaint images from Cloudinary:", error.message);
        });

        res.status(200).json({

            message: "Complaint deleted successfully",

            complaint: complaint

        });

    } catch (error) {

        if (error.name === "CastError") {

            return res.status(400).json({

                message: "Invalid complaint ID"

            });

        }

        res.status(500).json({

            message: "Error deleting complaint",

            error: error.message

        });

    }

};


// ==================================================
// 6. PATCH - Admin updates complaint status
// ==================================================

const updateComplaintStatus = async (req, res) => {

    try {

        const { status, remarks } = req.body;

        if (!["Pending", "Assigned", "In Progress", "Resolved", "Rejected"].includes(status)) {
            return res.status(400).json({ message: "Invalid status" });
        }
        if (remarks !== undefined && (typeof remarks !== "string" || remarks.trim().length > 1000)) {
            return res.status(400).json({ message: "Remarks must be 1,000 characters or fewer" });
        }

        const complaint = await Complaint.findById(
            req.params.id
        );

        if (!complaint) {

            return res.status(404).json({

                message: "Complaint not found"

            });

        }

        const previousStatus = complaint.status;
        if (previousStatus !== status || remarks?.trim()) {
            complaint.statusHistory.push({
                status,
                previousStatus,
                newStatus: status,
                updatedBy: req.user.id,
                remarks: remarks?.trim() || undefined
            });
        }
        complaint.status = status;

        await complaint.save();

        if (previousStatus !== status && complaint.user) {
            await createNotifications([complaint.user], {
                complaint: complaint._id,
                type: status === "Resolved" ? "resolved" : "status_changed",
                title: status === "Resolved" ? "Complaint resolved" : "Complaint status updated",
                message: `Your complaint “${complaint.title}” is now ${status}.`
            });
        }

        res.status(200).json({

            message: "Complaint status updated successfully",

            complaint: complaint

        });

    } catch (error) {

        if (error.name === "ValidationError") {

            return res.status(400).json({

                message: "Invalid status",

                error: error.message

            });

        }

        if (error.name === "CastError") {

            return res.status(400).json({

                message: "Invalid complaint ID"

            });

        }

        res.status(500).json({

            message: "Error updating complaint status",

            error: error.message

        });

    }

};


const previewComplaintTriage = async (req, res) => {
    const { title, description } = req.body;
    if (!title?.trim() || !description?.trim() || title.trim().length > 160 || description.trim().length > 5000) {
        return res.status(400).json({ message: "Both title and description are required. Title is limited to 160 characters and description to 5,000 characters." });
    }

    try {
        const prediction = await classifyComplaint({ title, description });
        const textHash = crypto.createHash("sha256")
            .update(`${title.trim()}\n${description.trim()}`)
            .digest("hex");
        const classificationToken = jwt.sign({
            kind: "complaint-classification",
            userId: req.user.id,
            textHash,
            prediction
        }, process.env.JWT_SECRET, {
            expiresIn: "15m",
            audience: "civicconnect-complaint-classification"
        });
        return res.status(200).json({ ...prediction, classificationToken });
    } catch (error) {
        return res.status(error.code === "INVALID_CLASSIFICATION_INPUT" ? 400 : 503).json({
            message: getClassificationError(error),
            code: error.code || "AI_UNAVAILABLE",
            manualReviewAvailable: true
        });
    }
};

const assignComplaintDepartment = async (req, res) => {
    try {
        const { department, staffMember, note } = req.body;
        if (!departments.includes(department)) {
            return res.status(400).json({ message: "Choose a valid department", departments });
        }
        if (staffMember !== undefined && (typeof staffMember !== "string" || staffMember.trim().length > 160)) {
            return res.status(400).json({ message: "Staff member must be 160 characters or fewer" });
        }
        if (note !== undefined && (typeof note !== "string" || note.trim().length > 2000)) {
            return res.status(400).json({ message: "Admin note must be 2,000 characters or fewer" });
        }

        const complaint = await Complaint.findById(req.params.id);
        if (!complaint) {
            return res.status(404).json({ message: "Complaint not found" });
        }

        const changed = complaint.assignedDepartment !== department;
        const assignedAt = new Date();
        complaint.department = department;
        complaint.assignedDepartment = department;
        complaint.assignmentInfo = { assignedBy: req.user.id, assignedAt, staffMember: staffMember?.trim() || undefined };
        complaint.assignmentHistory.push({ department, assignedBy: req.user.id, assignedAt, staffMember: staffMember?.trim() || undefined });
        complaint.assignmentSource = "manual";
        complaint.manualReviewRequired = false;
        complaint.manualReviewReason = undefined;
        if (complaint.classificationStatus === "manual_review") {
            complaint.classificationStatus = "classified";
        }
        if (complaint.status === "Pending") {
            complaint.status = "Assigned";
            complaint.statusHistory.push({ status: "Assigned", previousStatus: "Pending", newStatus: "Assigned", updatedBy: req.user.id });
        }
        if (note?.trim()) complaint.adminNotes.push({ note: note.trim(), addedBy: req.user.id });
        await complaint.save();

        if (changed && complaint.user) {
            await createNotifications([complaint.user], {
                complaint: complaint._id,
                type: "assigned",
                title: "Complaint assigned",
                message: `Your complaint “${complaint.title}” was assigned to ${department}.`
            });
        }

        return res.status(200).json({ message: "Complaint department reassigned", complaint });
    } catch (error) {
        if (error.name === "CastError") {
            return res.status(400).json({ message: "Invalid complaint ID" });
        }
        return res.status(500).json({
            message: "Unable to reassign complaint",
            error: error.message
        });
    }
};

// ==================================================
// EXPORT
// ==================================================

module.exports = {

    getAllComplaints,

    getComplaintById,

    createComplaint,

    updateComplaint,

    deleteComplaint,

    updateComplaintStatus,
    previewComplaintTriage,
    assignComplaintDepartment

};