const express = require("express");
const authMiddleware = require("../middleware/authMiddleware");
const { getMyNotifications, markMyNotificationRead, markMyNotificationsRead } = require("../controllers/notificationController");

const router = express.Router();
router.use(authMiddleware);
router.get("/", getMyNotifications);
router.patch("/read-all", markMyNotificationsRead);
router.patch("/:id/read", markMyNotificationRead);

module.exports = router;
