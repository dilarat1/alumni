const express = require('express');
const router = express.Router();
const AuthController = require('../controllers/AuthController');
const UserProfileController = require('../controllers/UserProfileController');
const { requireAuth } = require('../middlewares/auth');

// Register Page & Functionality (+ Welcome Email)
router.get('/register', AuthController.showRegister);
router.post('/register', AuthController.register);

// Login & Logout
router.get('/login', AuthController.showLogin);
router.post('/login', AuthController.login);
router.get('/logout', AuthController.logout);
router.post('/logout', AuthController.logout);

// Step 5: Reset Password Pages & Functionality (+ Reset Password Email)
router.get('/forgot-password', AuthController.showForgotPassword);
router.post('/forgot-password', AuthController.forgotPassword);
router.get('/reset-password/:token', AuthController.showResetPassword);
router.post('/reset-password/:token', AuthController.resetPassword);

// User-Specific Pages (Protected by Auth Middleware)
router.get('/profile', requireAuth, UserProfileController.showProfile);
router.post('/profile/update', requireAuth, UserProfileController.updateProfile);
router.get('/my-jobs', requireAuth, UserProfileController.showMyJobs);
router.post('/my-jobs', requireAuth, UserProfileController.createMyJob);
router.get('/my-applications', requireAuth, UserProfileController.showMyApplications);

module.exports = router;
