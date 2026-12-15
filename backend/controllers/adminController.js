const Complaint = require("../models/Complaint");
const Notification = require("../models/Notification");
const { departments, priorities } = require("../services/complaintTriage");
const { createNotifications } = require("../services/notificationService");

const STATUSES = ["Pending", "Assigned", "In Progress", "Resolved", "Rejected"];
const dateFallback = (complaint) => complaint.createdAt || complaint._id.getTimestamp();
const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const departmentAliases = (department) => ({
    "Sanitation and Solid Waste Management": ["Sanitation and Solid Waste Management", "Sanitation"],
    "Drainage & Sewerage": ["Drainage & Sewerage", "Drainage and Sewerage", "Drainage"],
    "Street Lighting / Electrical": ["Street Lighting / Electrical", "Electrical"]
}[department] || [department]);

const getDashboardStats = async (_req, res) => {
    try {
        const [total, pending, assigned, inProgress, resolved, critical] = await Promise.all([
            Complaint.countDocuments(),
            Complaint.countDocuments({ status: "Pending" }),
            Complaint.countDocuments({ status: "Assigned" }),
            Complaint.countDocuments({ status: "In Progress" }),
            Complaint.countDocuments({ status: "Resolved" }),
            Complaint.countDocuments({ $or: [{ adminAdjustedPriority: "Critical" }, { adminAdjustedPriority: { $exists: false }, priority: "Critical" }] })
        ]);
        return res.json({ total, pending, assigned, inProgress, resolved, critical });
    } catch (error) {
        return res.status(500).json({ message: "Unable to load dashboard statistics", error: error.message });
    }
};

const getAdminComplaints = async (req, res) => {
    try {
        const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
        const limit = Math.min(100, Math.max(1, Number.parseInt(req.query.limit, 10) || 25));
        const filter = {};
        if (req.query.search?.trim()) filter.title = { $regex: escapeRegex(req.query.search.trim()), $options: "i" };
        if (req.query.category && req.query.category !== "All") {
            filter.$or = [{ predictedCategory: req.query.category }, { predictedCategory: { $exists: false }, category: req.query.category }];
        }
        if (req.query.department && req.query.department !== "All") {
            const departmentValues = departmentAliases(req.query.department);
            filter.$and = [...(filter.$and || []), { $or: departmentValues.flatMap((department) => [
                { confirmedDepartment: department },
                { confirmedDepartment: { $exists: false }, adminAdjustedDepartment: department },
                { confirmedDepartment: { $exists: false }, adminAdjustedDepartment: { $exists: false }, assignedDepartment: department },
                { confirmedDepartment: { $exists: false }, adminAdjustedDepartment: { $exists: false }, assignedDepartment: { $exists: false }, department }
            ]) }];
        }
        if (req.query.priority && req.query.priority !== "All") {
            filter.$and = [...(filter.$and || []), { $or: [{ adminAdjustedPriority: req.query.priority }, { adminAdjustedPriority: { $exists: false }, priority: req.query.priority }] }];
        }
        if (req.query.status && req.query.status !== "All") {
            if (!STATUSES.includes(req.query.status)) return res.status(400).json({ message: "Invalid status filter" });
            filter.status = req.query.status;
        }

        const sortDirection = req.query.sort === "oldest" ? 1 : -1;
        const [items, total] = await Promise.all([
            Complaint.find(filter)
                .populate("user", "name email")
                .populate("assignmentInfo.assignedBy", "name email")
                .sort({ createdAt: sortDirection, _id: sortDirection })
                .skip((page - 1) * limit)
                .limit(limit)
                .lean(),
            Complaint.countDocuments(filter)
        ]);
        const complaints = items.map((item) => ({ ...item, createdAt: dateFallback(item) }));
        return res.json({ complaints, pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
    } catch (error) {
        return res.status(500).json({ message: "Unable to load complaints", error: error.message });
    }
};

const getAdminMapComplaints = async (req, res) => {
    const startedAt = Date.now();
    res.set("Cache-Control", "no-store, no-cache, must-revalidate, private");
    res.set("Pragma", "no-cache");
    res.set("Expires", "0");
    try {
        const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
        const limit = Math.min(200, Math.max(1, Number.parseInt(req.query.limit, 10) || 200));
        const filters = [
            { "coordinates.latitude": { $type: "number", $gte: -90, $lte: 90 } },
            { "coordinates.longitude": { $type: "number", $gte: -180, $lte: 180 } }
        ];

        if (req.query.status && req.query.status !== "All") {
            if (!STATUSES.includes(req.query.status)) return res.status(400).json({ message: "Invalid status filter" });
            filters.push({ status: req.query.status });
        }
        if (req.query.department && req.query.department !== "All") {
            const departmentValues = departmentAliases(req.query.department);
            filters.push({ $or: departmentValues.flatMap((department) => [
                { confirmedDepartment: department },
                { confirmedDepartment: { $exists: false }, adminAdjustedDepartment: department },
                { confirmedDepartment: { $exists: false }, adminAdjustedDepartment: { $exists: false }, assignedDepartment: department },
                { confirmedDepartment: { $exists: false }, adminAdjustedDepartment: { $exists: false }, assignedDepartment: { $exists: false }, department }
            ]) });
        }
        if (req.query.priority && req.query.priority !== "All") {
            if (!priorities.includes(req.query.priority)) return res.status(400).json({ message: "Invalid priority filter" });
            filters.push({ $or: [
                { adminAdjustedPriority: req.query.priority },
                { adminAdjustedPriority: { $exists: false }, priority: req.query.priority }
            ] });
        }

        const filter = { $and: filters };
        const [items, total] = await Promise.all([
            Complaint.find(filter)
                .select("_id title coordinates.latitude coordinates.longitude adminAdjustedPriority priority adminAdjustedDepartment assignedDepartment confirmedDepartment department status")
                .sort({ _id: -1 })
                .skip((page - 1) * limit)
                .limit(limit)
                .maxTimeMS(8000)
                .lean(),
            Complaint.countDocuments(filter).maxTimeMS(8000)
        ]);
        const complaints = items.map((item) => ({
            _id: item._id,
            title: item.title,
            latitude: item.coordinates?.latitude,
            longitude: item.coordinates?.longitude,
            priority: item.adminAdjustedPriority || item.priority || "Unknown",
            department: item.confirmedDepartment || item.adminAdjustedDepartment || item.assignedDepartment || item.department || "Unassigned",
            status: item.status || "Pending"
        }));
        console.info("Admin map query completed", {
            elapsedMs: Date.now() - startedAt,
            returned: complaints.length,
            total,
            page,
            limit
        });
        res.set("Server-Timing", `map-query;dur=${Date.now() - startedAt}`);
        return res.status(200).json({
            complaints,
            pagination: { page, limit, total, pages: Math.ceil(total / limit), hasMore: page * limit < total }
        });
    } catch (error) {
        const timedOut = error.code === 50 || error.codeName === "MaxTimeMSExpired";
        console.error("Admin map query failed", {
            elapsedMs: Date.now() - startedAt,
            code: error.code,
            name: error.name,
            timedOut
        });
        return res.status(timedOut ? 504 : 500).json({
            message: timedOut
                ? "Map query exceeded its 8-second database limit. Narrow the filters or retry."
                : "Unable to load complaint map data",
            code: timedOut ? "MAP_QUERY_TIMEOUT" : "MAP_QUERY_FAILED"
        });
    }
};

const getAdminComplaint = async (req, res) => {
    try {
        const complaint = await Complaint.findById(req.params.id)
            .populate("user", "name email")
            .populate("suggestedAuthority")
            .populate("confirmedAuthority")
            .populate("routingConfirmedBy", "name email")
            .populate("routingHistory.updatedBy", "name email")
            .populate("routingHistory.authority", "authorityName departmentName designation jurisdiction officialContactEmail officialContactPhone officialSourceUrl lastVerifiedDate verificationStatus active")
            .populate("statusHistory.updatedBy", "name email")
            .populate("assignmentInfo.assignedBy", "name email")
            .populate("assignmentHistory.assignedBy", "name email")
            .populate("adminNotes.addedBy", "name email");
        if (!complaint) return res.status(404).json({ message: "Complaint not found" });
        const result = complaint.toObject();
        result.createdAt = dateFallback(complaint);
        return res.json(result);
    } catch (error) {
        if (error.name === "CastError") return res.status(400).json({ message: "Invalid complaint ID" });
        return res.status(500).json({ message: "Unable to load complaint details", error: error.message });
    }
};

const assignComplaint = async (req, res) => {
    try {
        const { department, staffMember, note } = req.body;
        if (!departments.includes(department)) return res.status(400).json({ message: "Choose a valid department", departments });
        if (staffMember !== undefined && (typeof staffMember !== "string" || staffMember.trim().length > 160)) {
            return res.status(400).json({ message: "Staff member must be 160 characters or fewer" });
        }
        if (note !== undefined && (typeof note !== "string" || note.trim().length > 2000)) {
            return res.status(400).json({ message: "Admin note must be 2,000 characters or fewer" });
        }
        const complaint = await Complaint.findById(req.params.id);
        if (!complaint) return res.status(404).json({ message: "Complaint not found" });

        const changed = complaint.assignedDepartment !== department;
        const assignedAt = new Date();
        complaint.assignedDepartment = department;
        complaint.department = department; // Keep existing client integrations compatible.
        complaint.assignmentSource = "manual";
        complaint.assignmentInfo = { assignedBy: req.user.id, assignedAt, staffMember: staffMember?.trim() || undefined };
        complaint.assignmentHistory.push({ department, assignedBy: req.user.id, assignedAt, staffMember: staffMember?.trim() || undefined });
        if (complaint.status === "Pending") {
            complaint.statusHistory.push({ status: "Assigned", previousStatus: "Pending", newStatus: "Assigned", updatedBy: req.user.id });
            complaint.status = "Assigned";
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
        return res.json({ message: "Complaint assignment saved", complaint });
    } catch (error) {
        if (error.name === "CastError") return res.status(400).json({ message: "Invalid complaint ID" });
        if (error.name === "ValidationError") return res.status(400).json({ message: "Invalid assignment", error: error.message });
        return res.status(500).json({ message: "Unable to save complaint assignment", error: error.message });
    }
};

const updateAdminStatus = async (req, res) => {
    try {
        const { status, remarks } = req.body;
        if (!STATUSES.includes(status)) return res.status(400).json({ message: "Choose a valid complaint status", statuses: STATUSES });
        if (remarks !== undefined && (typeof remarks !== "string" || remarks.trim().length > 1000)) {
            return res.status(400).json({ message: "Remarks must be 1,000 characters or fewer" });
        }
        const complaint = await Complaint.findById(req.params.id);
        if (!complaint) return res.status(404).json({ message: "Complaint not found" });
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
            const type = status === "Resolved" ? "resolved" : "status_changed";
            await createNotifications([complaint.user], {
                complaint: complaint._id,
                type,
                title: status === "Resolved" ? "Complaint resolved" : "Complaint status updated",
                message: `Your complaint “${complaint.title}” is now ${status}.`
            });
        }
        return res.json({ message: "Complaint status updated", complaint });
    } catch (error) {
        if (error.name === "CastError") return res.status(400).json({ message: "Invalid complaint ID" });
        if (error.name === "ValidationError") return res.status(400).json({ message: "Invalid complaint status", error: error.message });
        return res.status(500).json({ message: "Unable to update complaint status", error: error.message });
    }
};

const updateClassificationOverrides = async (req, res) => {
    try {
        const { department, priority } = req.body;
        if (department !== undefined && !departments.includes(department)) return res.status(400).json({ message: "Choose a valid department", departments });
        if (priority !== undefined && !priorities.includes(priority)) return res.status(400).json({ message: "Choose a valid priority", priorities });
        if (department === undefined && priority === undefined) return res.status(400).json({ message: "Provide a department or priority override" });
        const complaint = await Complaint.findById(req.params.id);
        if (!complaint) return res.status(404).json({ message: "Complaint not found" });
        if (department !== undefined) {
            complaint.adminAdjustedDepartment = department;
            complaint.assignedDepartment = department;
            complaint.department = department;
            complaint.assignmentSource = "manual";
        }
        if (priority !== undefined) complaint.adminAdjustedPriority = priority;
        await complaint.save();
        return res.json({ message: "Admin classification override saved", complaint });
    } catch (error) {
        if (error.name === "CastError") return res.status(400).json({ message: "Invalid complaint ID" });
        if (error.name === "ValidationError") return res.status(400).json({ message: "Invalid classification override", error: error.message });
        return res.status(500).json({ message: "Unable to save classification override", error: error.message });
    }
};

const getAnalytics = async (_req, res) => {
    try {
        const [department, priority, status, trends] = await Promise.all([
            Complaint.aggregate([
                { $group: { _id: { $let: {
                    vars: { department: { $ifNull: ["$assignedDepartment", { $ifNull: ["$department", "Unassigned"] }] } },
                    in: { $cond: [{ $eq: ["$$department", "Drainage"] }, "Drainage and Sewerage", "$$department"] }
                } }, count: { $sum: 1 } } },
                { $sort: { count: -1, _id: 1 } }
            ]),
            Complaint.aggregate([
                { $group: { _id: { $ifNull: ["$adminAdjustedPriority", { $ifNull: ["$priority", "Unclassified"] }] }, count: { $sum: 1 } } },
                { $sort: { count: -1, _id: 1 } }
            ]),
            Complaint.aggregate([
                { $group: { _id: { $ifNull: ["$status", "Pending"] }, count: { $sum: 1 } } },
                { $sort: { count: -1, _id: 1 } }
            ]),
            Complaint.aggregate([
                { $addFields: { trendDate: { $ifNull: ["$createdAt", { $toDate: "$_id" }] } } },
                { $match: { trendDate: { $gte: new Date(new Date().getFullYear(), new Date().getMonth() - 11, 1) } } },
                { $group: { _id: { year: { $year: "$trendDate" }, month: { $month: "$trendDate" } }, count: { $sum: 1 } } },
                { $sort: { "_id.year": 1, "_id.month": 1 } }
            ])
        ]);
        const total = await Complaint.countDocuments();
        const resolved = status.find((item) => item._id === "Resolved")?.count || 0;
        return res.json({
            department,
            priority,
            status,
            resolved,
            unresolved: total - resolved,
            total,
            trends: trends.map((item) => ({ year: item._id.year, month: item._id.month, count: item.count }))
        });
    } catch (error) {
        return res.status(500).json({ message: "Unable to load analytics", error: error.message });
    }
};

const getAdminNotifications = async (req, res) => {
    try {
        const notifications = await Notification.find({ recipient: req.user.id })
            .populate("complaint", "title status")
            .sort({ createdAt: -1 })
            .limit(100)
            .lean();
        return res.json({ notifications, unread: notifications.filter((item) => !item.readAt).length });
    } catch (error) {
        return res.status(500).json({ message: "Unable to load notifications", error: error.message });
    }
};

const markNotificationRead = async (req, res) => {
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

const markAllNotificationsRead = async (req, res) => {
    try {
        await Notification.updateMany({ recipient: req.user.id, readAt: { $exists: false } }, { $set: { readAt: new Date() } });
        return res.json({ message: "All notifications marked as read" });
    } catch (error) {
        return res.status(500).json({ message: "Unable to update notifications", error: error.message });
    }
};

module.exports = {
    getDashboardStats,
    getAdminComplaints,
    getAdminMapComplaints,
    getAdminComplaint,
    assignComplaint,
    updateAdminStatus,
    updateClassificationOverrides,
    getAnalytics,
    getAdminNotifications,
    markNotificationRead,
    markAllNotificationsRead
};
