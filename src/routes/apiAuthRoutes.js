const express = require('express');
const router = express.Router();
const AuthController = require('../controllers/AuthController');
const { requireAuth } = require('../middlewares/auth');

// REST API Authentication Endpoints (/api/auth/*)
router.post('/register', AuthController.apiRegister);
router.post('/login', AuthController.apiLogin);
router.post('/logout', AuthController.apiLogout);
router.get('/me', requireAuth, AuthController.apiMe);

module.exports = router;
