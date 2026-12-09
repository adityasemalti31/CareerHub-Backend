const express = require("express");
const mockTestController = require("../controllers/mockTestController");
const { authenticate } = require("../middleware/auth");

const router = express.Router();

router.get("/my/attempts", authenticate, mockTestController.getMyAttempts);
router.get("/", mockTestController.listMockTests);
router.get("/:id", mockTestController.getMockTestById);
router.post("/:id/submit", authenticate, mockTestController.submitMockTest);

module.exports = router;
