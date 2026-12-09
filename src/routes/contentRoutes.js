const express = require("express");
const contentController = require("../controllers/contentController");

const router = express.Router();

router.get("/current-affairs", contentController.listCurrentAffairs);
router.get("/current-affairs/:id", contentController.getCurrentAffairById);
router.get("/study-materials", contentController.listStudyMaterials);
router.post("/contact", contentController.submitContactMessage);
router.post("/franchise", contentController.submitFranchiseInquiry);

module.exports = router;
