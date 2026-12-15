const express = require("express");
const liveSessionController = require("../controllers/liveSessionController");
const { authenticate } = require("../middleware/auth");

const router = express.Router();

router.get("/", liveSessionController.listLiveSessions);
router.get("/:id", liveSessionController.getLiveSessionById);
router.post("/:id/join", authenticate, liveSessionController.joinLiveSession);

module.exports = router;
