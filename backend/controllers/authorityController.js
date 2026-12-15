const mongoose = require("mongoose");
const GovernmentAuthority = require("../models/GovernmentAuthority");
const Complaint = require("../models/Complaint");
const { createNotifications } = require("../services/notificationService");
const { DEPARTMENT_CATALOG, PILOT_JURISDICTION, isPointInsideBoundary } = require("../services/governmentRouting");

const hasOwn = (value, key) => Object.prototype.hasOwnProperty.call(value, key);
const isValidUrl = (value) => {
    try {
        const parsed = new URL(value);
        return parsed.protocol === "https:" || parsed.protocol === "http:";
    } catch {
        return false;
    }
};

const validateBoundary = (boundary) => {
    if (boundary === null || boundary === undefined) return true;
    if (!boundary || !["Polygon", "MultiPolygon"].includes(boundary.type) || !Array.isArray(boundary.coordinates)) return false;
    const polygons = boundary.type === "Polygon" ? [boundary.coordinates] : boundary.coordinates;
    if (!polygons.length) return false;
    return polygons.every((polygon) => Array.isArray(polygon) && polygon.length > 0 && polygon.every((ring) => {
        if (!Array.isArray(ring) || ring.length < 4 || !ring.every((point) =>
            Array.isArray(point) && point.length >= 2
            && Number.isFinite(Number(point[0])) && Number(point[0]) >= -180 && Number(point[0]) <= 180
            && Number.isFinite(Number(point[1])) && Number(point[1]) >= -90 && Number(point[1]) <= 90
        )) return false;
        const [first, last] = [ring[0], ring[ring.length - 1]];
        return Number(first[0]) === Number(last[0]) && Number(first[1]) === Number(last[1]);
    }));
};

const validateAuthorityInput = (body, { partial = false } = {}) => {
    const errors = [];
    if (!partial && (!body.authorityName || !body.departmentName)) errors.push("Authority name and department are required.");
    if (hasOwn(body, "authorityName") && (typeof body.authorityName !== "string" || !body.authorityName.trim() || body.authorityName.trim().length > 180)) errors.push("Authority name must be 1–180 characters.");
    if (hasOwn(body, "departmentName") && !DEPARTMENT_CATALOG.some((item) => item.name === body.departmentName)) errors.push("Choose one of the configured pilot departments.");
    if (hasOwn(body, "jurisdiction") && body.jurisdiction !== PILOT_JURISDICTION) errors.push(`Pilot jurisdiction must be “${PILOT_JURISDICTION}”.`);
    if (hasOwn(body, "designation") && (typeof body.designation !== "string" || body.designation.trim().length > 160)) errors.push("Designation must be 160 characters or fewer.");
    if (hasOwn(body, "officialContactEmail") && body.officialContactEmail && (typeof body.officialContactEmail !== "string" || !/^\S+@\S+\.\S+$/.test(body.officialContactEmail.trim()))) errors.push("Official email is invalid.");
    if (hasOwn(body, "officialContactPhone") && body.officialContactPhone && (typeof body.officialContactPhone !== "string" || !/^[+\d\s().-]{5,40}$/.test(body.officialContactPhone.trim()))) errors.push("Official phone number is invalid.");
    if (hasOwn(body, "officialSourceUrl") && body.officialSourceUrl && (typeof body.officialSourceUrl !== "string" || body.officialSourceUrl.length > 2048 || !isValidUrl(body.officialSourceUrl.trim()))) errors.push("Official source must be a valid HTTP or HTTPS URL.");
    if (hasOwn(body, "lastVerifiedDate") && body.lastVerifiedDate !== null) {
        const verifiedDate = new Date(body.lastVerifiedDate);
        if (Number.isNaN(verifiedDate.getTime()) || verifiedDate > new Date()) errors.push("Last verified date must be a valid date no later than today.");
    }
    if (hasOwn(body, "verificationStatus") && !["Pending Verification", "Verified"].includes(body.verificationStatus)) errors.push("Invalid verification status.");
    if (hasOwn(body, "active") && typeof body.active !== "boolean") errors.push("Active must be a boolean.");
    if (body.active === true && body.verificationStatus !== "Verified") errors.push("Only a Verified authority record can be activated.");
    if (hasOwn(body, "supportedCategories")) {
        const validCategories = DEPARTMENT_CATALOG.find((item) => item.name === body.departmentName)?.categories || [];
        if (!Array.isArray(body.supportedCategories) || body.supportedCategories.some((category) => !validCategories.includes(category))) {
            errors.push("Supported categories must match the configured categories for the selected department.");
        }
    }
    if (hasOwn(body, "jurisdictionBoundary") && !validateBoundary(body.jurisdictionBoundary)) errors.push("Jurisdiction boundary must be valid GeoJSON Polygon or MultiPolygon coordinates in longitude, latitude order.");
    if (hasOwn(body, "notes") && (typeof body.notes !== "string" || body.notes.trim().length > 3000)) errors.push("Notes must be 3,000 characters or fewer.");

    if (!partial && (body.verificationStatus === "Verified" || body.active === true)) {
        const source = body.officialSourceUrl;
        const date = body.lastVerifiedDate;
        const boundary = body.jurisdictionBoundary;
        if (!source || !isValidUrl(source)) errors.push("A verified authority requires a valid official source URL.");
        if (!date || Number.isNaN(new Date(date).getTime()) || new Date(date) > new Date()) errors.push("A verified authority requires a valid last verified date.");
        if (!validateBoundary(boundary)) errors.push("A verified authority requires a configured valid jurisdiction boundary.");
    }
    return { errors };
};

const getAuthorityDepartments = async (_req, res) => {
    return res.json({ jurisdiction: PILOT_JURISDICTION, departments: DEPARTMENT_CATALOG });
};

const listAuthorities = async (_req, res) => {
    try {
        const authorities = await GovernmentAuthority.find({ jurisdiction: PILOT_JURISDICTION })
            .sort({ departmentName: 1, authorityName: 1 })
            .lean();
        return res.json({ authorities, departments: DEPARTMENT_CATALOG, jurisdiction: PILOT_JURISDICTION });
    } catch (error) {
        return res.status(500).json({ message: "Unable to load government authority records", error: error.message });
    }
};

const createAuthority = async (req, res) => {
    try {
        const { errors } = validateAuthorityInput(req.body);
        if (errors.length) return res.status(400).json({ message: errors[0], errors });
        const verificationStatus = req.body.verificationStatus || "Pending Verification";
        if (req.body.active === true && verificationStatus !== "Verified") return res.status(400).json({ message: "Only a Verified authority record can be activated." });
        if (verificationStatus === "Verified" && (!req.body.officialSourceUrl || !req.body.lastVerifiedDate || !validateBoundary(req.body.jurisdictionBoundary))) {
            return res.status(400).json({ message: "Verified records require an official source URL, last verified date, and configured jurisdiction boundary." });
        }
        const active = verificationStatus === "Verified" && req.body.active === true;
        const authority = await GovernmentAuthority.create({
            authorityName: req.body.authorityName.trim(),
            departmentName: req.body.departmentName,
            designation: req.body.designation,
            jurisdiction: PILOT_JURISDICTION,
            supportedCategories: req.body.supportedCategories || [],
            officialContactEmail: req.body.officialContactEmail,
            officialContactPhone: req.body.officialContactPhone,
            officialSourceUrl: req.body.officialSourceUrl,
            lastVerifiedDate: req.body.lastVerifiedDate || undefined,
            active,
            verificationStatus,
            jurisdictionBoundary: req.body.jurisdictionBoundary,
            notes: req.body.notes
        });
        return res.status(201).json({ message: "Authority record created", authority });
    } catch (error) {
        if (error.name === "ValidationError") return res.status(400).json({ message: "Invalid authority data", error: error.message });
        return res.status(500).json({ message: "Unable to create authority record", error: error.message });
    }
};

const updateAuthority = async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: "Invalid authority ID" });
        const authority = await GovernmentAuthority.findOne({ _id: req.params.id, jurisdiction: PILOT_JURISDICTION });
        if (!authority) return res.status(404).json({ message: "Authority record not found" });
        const updateFields = ["authorityName", "departmentName", "designation", "supportedCategories", "officialContactEmail", "officialContactPhone", "officialSourceUrl", "lastVerifiedDate", "verificationStatus", "active", "jurisdictionBoundary", "notes"];
        const update = Object.fromEntries(updateFields.filter((field) => hasOwn(req.body, field)).map((field) => [field, req.body[field]]));
        const { errors } = validateAuthorityInput({
            ...update,
            departmentName: update.departmentName || authority.departmentName,
            supportedCategories: update.supportedCategories || authority.supportedCategories
        }, { partial: true });
        if (errors.length) return res.status(400).json({ message: errors[0], errors });

        const nextValues = { ...authority.toObject(), ...update };
        if (nextValues.verificationStatus === "Verified") {
            if (!nextValues.officialSourceUrl || !isValidUrl(nextValues.officialSourceUrl)) return res.status(400).json({ message: "A verified authority requires a valid official source URL." });
            if (!nextValues.lastVerifiedDate || new Date(nextValues.lastVerifiedDate) > new Date()) return res.status(400).json({ message: "A verified authority requires a valid last verified date." });
            if (!validateBoundary(nextValues.jurisdictionBoundary)) return res.status(400).json({ message: "A verified authority requires a valid configured jurisdiction boundary." });
        }
        if (req.body.verificationStatus === "Pending Verification") nextValues.active = false;
        if (req.body.active === true && nextValues.verificationStatus !== "Verified") return res.status(400).json({ message: "Only a verified authority can be activated." });

        fieldsToUpdate(authority, update);
        authority.jurisdiction = PILOT_JURISDICTION;
        authority.active = nextValues.active === true;
        if (authority.active && authority.verificationStatus !== "Verified") return res.status(400).json({ message: "Only a verified authority can be activated." });
        await authority.save();
        return res.json({ message: "Authority record updated", authority });
    } catch (error) {
        if (error.name === "ValidationError") return res.status(400).json({ message: "Invalid authority data", error: error.message });
        return res.status(500).json({ message: "Unable to update authority record", error: error.message });
    }
};

const fieldsToUpdate = (authority, body) => {
    Object.entries(body).forEach(([field, value]) => { authority[field] = value; });
};

const assignComplaintAuthority = async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: "Invalid complaint ID" });
        const { authorityId, departmentName, remarks } = req.body;
        if (!DEPARTMENT_CATALOG.some((department) => department.name === departmentName)) return res.status(400).json({ message: "Choose a configured Kurnool pilot department." });
        if (remarks !== undefined && (typeof remarks !== "string" || remarks.trim().length > 1000)) return res.status(400).json({ message: "Remarks must be 1,000 characters or fewer." });

        const complaint = await Complaint.findById(req.params.id);
        if (!complaint) return res.status(404).json({ message: "Complaint not found" });
        let authority = null;
        if (authorityId) {
            if (!mongoose.isValidObjectId(authorityId)) return res.status(400).json({ message: "Invalid authority ID" });
            const complaintCategory = complaint.predictedCategory || complaint.category;
            if (!complaintCategory) return res.status(400).json({ message: "Complaint category is unavailable. Keep this complaint in manual review." });
            authority = await GovernmentAuthority.findOne({
                _id: authorityId,
                departmentName,
                jurisdiction: PILOT_JURISDICTION,
                active: true,
                verificationStatus: "Verified",
                supportedCategories: complaintCategory
            }).maxTimeMS(3000);
            if (!authority) return res.status(400).json({ message: "Choose an active, verified authority for this department and pilot jurisdiction." });
            if (!isPointInsideBoundary(complaint.coordinates, authority.jurisdictionBoundary)) {
                return res.status(400).json({ message: "The complaint GPS point is not inside the selected authority's configured boundary. Keep it in manual review." });
            }
        } else {
            if (req.body.routingStatus !== "Manual Review Required") return res.status(400).json({ message: "Select an authority or explicitly mark routing for manual review." });
        }

        const routingStatus = authority ? "Assigned" : "Manual Review Required";
        complaint.confirmedDepartment = departmentName;
        complaint.confirmedAuthority = authority?._id;
        complaint.routingConfirmedBy = req.user.id;
        complaint.routingConfirmedAt = new Date();
        complaint.routingStatus = routingStatus;
        complaint.routingReason = authority ? "Confirmed by an administrator after review." : (remarks?.trim() || "Administrator retained the complaint for manual review.");
        complaint.assignedDepartment = authority ? departmentName : undefined;
        complaint.department = authority ? departmentName : complaint.department;
        complaint.assignmentSource = "manual";
        complaint.routingHistory.push({
            department: departmentName,
            authority: authority?._id,
            action: authority ? "Assigned" : "Manual Review",
            status: routingStatus,
            updatedBy: req.user.id,
            remarks: remarks?.trim() || undefined
        });
        if (authority) {
            complaint.assignmentInfo = { assignedBy: req.user.id, assignedAt: complaint.routingConfirmedAt };
            complaint.assignmentHistory.push({ department: departmentName, assignedBy: req.user.id, assignedAt: complaint.routingConfirmedAt });
        }
        await complaint.save();
        if (complaint.user) {
            await createNotifications([complaint.user], {
                complaint: complaint._id,
                type: "assigned",
                title: authority ? "Complaint routed for municipal handling" : "Complaint requires routing review",
                message: authority
                    ? `Your complaint “${complaint.title}” was internally assigned to ${departmentName}.`
                    : `Your complaint “${complaint.title}” requires additional jurisdiction or authority verification.`
            });
        }
        const saved = await Complaint.findById(complaint._id)
            .populate("suggestedAuthority")
            .populate("confirmedAuthority")
            .populate("routingHistory.updatedBy", "name email")
            .populate("routingHistory.authority", "authorityName departmentName verificationStatus");
        return res.json({ message: authority ? "Complaint authority assigned internally" : "Complaint marked for manual review", complaint: saved });
    } catch (error) {
        if (error.name === "ValidationError") return res.status(400).json({ message: "Invalid routing assignment", error: error.message });
        return res.status(500).json({ message: "Unable to save complaint routing", error: error.message });
    }
};

module.exports = {
    getAuthorityDepartments,
    listAuthorities,
    createAuthority,
    updateAuthority,
    assignComplaintAuthority
};
