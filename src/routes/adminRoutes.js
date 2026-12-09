const express = require("express");
const adminController = require("../controllers/adminController");
const { authenticate, requireAdmin } = require("../middleware/auth");

const router = express.Router();

// Protect every admin panel API with JWT authentication + admin role check
router.use(authenticate, requireAdmin);

// Dashboard overview & analytics
router.get("/dashboard", adminController.getDashboardStats);

// User management
router.get("/users", adminController.listUsers);
router.patch("/users/:id", adminController.updateUser);
router.delete("/users/:id", adminController.deleteUser);

// Course management
router.get("/courses", adminController.listAllCourses);
router.post("/courses", adminController.createCourse);
router.put("/courses/:id", adminController.updateCourse);
router.delete("/courses/:id", adminController.deleteCourse);

// Exam management
router.get("/exams", adminController.listAllExams);
router.post("/exams", adminController.createExam);
router.put("/exams/:id", adminController.updateExam);
router.delete("/exams/:id", adminController.deleteExam);

// Mock test & question bank management
router.get("/mock-tests", adminController.listAllMockTests);
router.post("/mock-tests", adminController.createMockTest);
router.put("/mock-tests/:id", adminController.updateMockTest);
router.delete("/mock-tests/:id", adminController.deleteMockTest);

router.get("/mock-tests/:id/questions", adminController.listMockTestQuestions);
router.post("/mock-tests/:id/questions", adminController.addMockTestQuestion);
router.put("/questions/:questionId", adminController.updateQuestion);
router.delete("/questions/:questionId", adminController.deleteQuestion);

// Current affairs management
router.get("/current-affairs", adminController.listAllCurrentAffairs);
router.post("/current-affairs", adminController.createCurrentAffair);
router.put("/current-affairs/:id", adminController.updateCurrentAffair);
router.delete("/current-affairs/:id", adminController.deleteCurrentAffair);

// Study materials management
router.get("/study-materials", adminController.listAllStudyMaterials);
router.post("/study-materials", adminController.createStudyMaterial);
router.put("/study-materials/:id", adminController.updateStudyMaterial);
router.delete("/study-materials/:id", adminController.deleteStudyMaterial);

// Contact & Franchise inquiries management
router.get("/inquiries/contact", adminController.listContactMessages);
router.patch("/inquiries/contact/:id", adminController.updateContactMessage);
router.delete("/inquiries/contact/:id", adminController.deleteContactMessage);

router.get("/inquiries/franchise", adminController.listFranchiseInquiries);
router.patch("/inquiries/franchise/:id", adminController.updateFranchiseInquiry);
router.delete("/inquiries/franchise/:id", adminController.deleteFranchiseInquiry);

module.exports = router;
