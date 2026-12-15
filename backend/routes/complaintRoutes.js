const express = require("express");

const router = express.Router();

const {
    getAllComplaints,
    getComplaintById,
    createComplaint,
    updateComplaint,
    deleteComplaint,
    updateComplaintStatus,
    previewComplaintTriage,
    assignComplaintDepartment
} = require("../controllers/complaintController");

const authMiddleware = require("../middleware/authMiddleware");
const adminMiddleware = require("../middleware/adminMiddleware");
const complaintImageUpload = require("../middleware/complaintImageUpload");
const { checkDuplicateComplaints } = require("../controllers/duplicateController");


// GET all complaints
router.get(
    "/",
    authMiddleware,
    getAllComplaints
);


// ADMIN TEST ROUTE
router.get(
    "/admin/test",
    authMiddleware,
    adminMiddleware,
    (req, res) => {
        res.json({
            message: "Welcome Admin! You have admin access."
        });
    }
);


// UPDATE COMPLAINT STATUS - ADMIN ONLY
router.post(
    "/classify",
    authMiddleware,
    previewComplaintTriage
);

router.post(
    "/duplicates/check",
    authMiddleware,
    checkDuplicateComplaints
);

router.patch(
    "/:id/department",
    authMiddleware,
    adminMiddleware,
    assignComplaintDepartment
);

router.patch(
    "/:id/status",
    authMiddleware,
    adminMiddleware,
    updateComplaintStatus
);


// GET one complaint
router.get(
    "/:id",
    authMiddleware,
    getComplaintById
);


// CREATE complaint
router.post(
    "/",
    authMiddleware,
    complaintImageUpload,
    createComplaint
);


// UPDATE complaint
router.put(
    "/:id",
    authMiddleware,
    updateComplaint
);


// DELETE complaint
router.delete(
    "/:id",
    authMiddleware,
    deleteComplaint
);


module.exports = router;