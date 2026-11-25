const express = require('express');
const router = express.Router();
const AuthController = require('../controllers/AuthController');
const UserProfileController = require('../controllers/UserProfileController');
const { requireAuth } = require('../middlewares/auth');

// Step 2: Register Page & Functionality
router.get('/register', AuthController.showRegister);
router.post('/register', AuthController.register);

// Step 3: Login & Logout
router.get('/login', AuthController.showLogin);
router.post('/login', AuthController.login);
router.get('/logout', AuthController.logout);
router.post('/logout', AuthController.logout);

// Step 7: User-Specific Pages (Protected by Auth Middleware)
router.get('/profile', requireAuth, UserProfileController.showProfile);
router.post('/profile/update', requireAuth, UserProfileController.updateProfile);
router.get('/my-jobs', requireAuth, UserProfileController.showMyJobs);
router.post('/my-jobs', requireAuth, UserProfileController.createMyJob);
router.get('/my-applications', requireAuth, UserProfileController.showMyApplications);

module.exports = router;
