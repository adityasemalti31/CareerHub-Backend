const express = require("express");
const institutionController = require("../controllers/institutionController");
const { authenticate, requireInstitution } = require("../middleware/auth");

const router = express.Router();

router.use(authenticate, requireInstitution);

router.get("/dashboard", institutionController.getInstitutionDashboard);
router.get("/students", institutionController.listInstitutionStudents);

router.get("/classes", institutionController.listInstitutionClasses);
router.post("/classes", institutionController.createInstitutionClass);
router.post("/classes/:id/lectures", institutionController.addLectureToInstitutionClass);
router.delete("/classes/:id", institutionController.deleteInstitutionClass);

router.get("/live-sessions", institutionController.listInstitutionLiveSessions);
router.post("/live-sessions", institutionController.createInstitutionLiveSession);
router.patch("/live-sessions/:id", institutionController.updateInstitutionLiveSession);
router.delete("/live-sessions/:id", institutionController.deleteInstitutionLiveSession);

router.get("/courses", institutionController.listInstitutionCourses);
router.post("/courses", institutionController.createInstitutionCourse);
router.delete("/courses/:id", institutionController.deleteInstitutionCourse);

router.get("/mock-tests", institutionController.listInstitutionMockTests);
router.post("/mock-tests", institutionController.createInstitutionMockTest);
router.post("/mock-tests/:id/questions", institutionController.addQuestionToInstitutionMockTest);
router.delete("/mock-tests/:id", institutionController.deleteInstitutionMockTest);

module.exports = router;
