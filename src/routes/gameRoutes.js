
const express = require('express');
const router = express.Router();
const gameController = require('../controllers/gameController');
const authMiddleware = require('../middleware/auth');

router.use(authMiddleware);

router.get('/status', gameController.getStatus);
router.post('/unlock', gameController.unlockPhysical);
router.post('/submit-flag', gameController.submitFlag);

module.exports = router;
