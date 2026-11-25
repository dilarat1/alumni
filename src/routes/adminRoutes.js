const express = require('express');
const router = express.Router();
const AdminController = require('../controllers/AdminController');
const { requireAuth, requireAdmin } = require('../middlewares/auth');

// Step 5: Admin Panel Routes (Protected by requireAuth + requireAdmin)
router.get('/', requireAuth, requireAdmin, AdminController.dashboard);
router.post('/users/:id/role', requireAuth, requireAdmin, AdminController.updateUserRole);
router.post('/users/:id/delete', requireAuth, requireAdmin, AdminController.deleteUser);

module.exports = router;
