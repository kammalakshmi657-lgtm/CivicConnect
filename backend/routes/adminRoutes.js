const express = require("express");
const authMiddleware = require("../middleware/authMiddleware");
const adminMiddleware = require("../middleware/adminMiddleware");
const {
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
} = require("../controllers/adminController");
const {
    getAuthorityDepartments,
    listAuthorities,
    createAuthority,
    updateAuthority,
    assignComplaintAuthority
} = require("../controllers/authorityController");

const router = express.Router();
router.use(authMiddleware, adminMiddleware);

router.get("/dashboard", getDashboardStats);
router.get("/map-complaints", getAdminMapComplaints);
router.get("/authority-departments", getAuthorityDepartments);
router.get("/authorities", listAuthorities);
router.post("/authorities", createAuthority);
router.put("/authorities/:id", updateAuthority);
router.patch("/complaints/:id/authority", assignComplaintAuthority);
router.get("/complaints", getAdminComplaints);
router.get("/complaints/:id", getAdminComplaint);
router.patch("/complaints/:id/assignment", assignComplaint);
router.patch("/complaints/:id/status", updateAdminStatus);
router.patch("/complaints/:id/classification", updateClassificationOverrides);
router.get("/analytics", getAnalytics);
router.get("/notifications", getAdminNotifications);
router.patch("/notifications/read-all", markAllNotificationsRead);
router.patch("/notifications/:id/read", markNotificationRead);

module.exports = router;
