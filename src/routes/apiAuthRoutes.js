const express = require('express');
const router = express.Router();
const AuthController = require('../controllers/AuthController');
const { requireAuth } = require('../middlewares/auth');

// REST API Authentication Endpoints (/api/auth/*)
router.post('/register', AuthController.apiRegister);
router.post('/login', AuthController.apiLogin);
router.post('/logout', AuthController.apiLogout);
router.get('/me', requireAuth, AuthController.apiMe);

// Step 5: Password Reset REST API Endpoints
router.post('/forgot-password', AuthController.apiForgotPassword);
router.post('/reset-password', AuthController.apiResetPassword);

module.exports = router;
