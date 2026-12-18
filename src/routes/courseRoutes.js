const express = require("express");
const courseController = require("../controllers/courseController");
const { authenticate } = require("../middleware/auth");

const router = express.Router();

router.get("/my/enrollments", authenticate, courseController.getMyEnrollments);
router.patch("/:id/progress", authenticate, courseController.updateMyEnrollmentProgress);
router.get("/", courseController.listCourses);
router.get("/:id", courseController.getCourseById);
router.post("/:id/enroll", authenticate, courseController.enrollInCourse);

module.exports = router;
