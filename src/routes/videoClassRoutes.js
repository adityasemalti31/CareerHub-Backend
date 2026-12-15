const express = require("express");
const videoClassController = require("../controllers/videoClassController");

const router = express.Router();

router.get("/", videoClassController.listVideoClasses);
router.get("/:id", videoClassController.getVideoClassById);

module.exports = router;
