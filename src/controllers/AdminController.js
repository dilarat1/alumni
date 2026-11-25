const fs = require('fs');
const UserModel = require('../models/User');
const JobPostingModel = require('../models/JobPosting');
const ApplicationModel = require('../models/Application');
const AnnouncementModel = require('../models/Announcement');
const { errorLogsPath } = require('../middlewares/fileLogger');

/**
 * AdminController (Step 5: Admin Panel)
 * Accessible exclusively to users with role = 'admin' (e.g., dilara, admin).
 */
class AdminController {
  // GET /admin
  static async dashboard(req, res, next) {
    try {
      const users = await UserModel.getAll();
      const jobs = await JobPostingModel.getAll();
      const applications = await ApplicationModel.getAllWithJob();
      const announcements = await AnnouncementModel.getAll();

      let recentErrorLogs = [];
      if (fs.existsSync(errorLogsPath)) {
        const lines = fs
          .readFileSync(errorLogsPath, 'utf-8')
          .split('\n')
          .filter(l => l.trim() && !l.startsWith('#'));
        recentErrorLogs = lines.slice(-10).reverse();
      }

      const adminUsers = users.filter(u => u.role === 'admin');

      res.render('admin/index', {
        users,
        jobs,
        applications,
        announcements,
        adminUsers,
        recentErrorLogs,
        success: req.query.success || null
      });
    } catch (err) {
      next(err);
    }
  }

  // POST /admin/users/:id/role
  static async updateUserRole(req, res, next) {
    try {
      const { role } = req.body || {};
      const validRoles = ['admin', 'user', 'alumni', 'employer'];
      if (!validRoles.includes(role)) {
        return res.status(400).json({ error: 'Invalid role', reason: 'Role must be admin, user, alumni, or employer' });
      }
      await UserModel.patch(req.params.id, { role });
      return res.redirect(`/admin?success=${encodeURIComponent(`Updated user #${req.params.id} role to '${role}'`)}`);
    } catch (err) {
      next(err);
    }
  }

  // POST /admin/users/:id/delete
  static async deleteUser(req, res, next) {
    try {
      await UserModel.delete(req.params.id);
      return res.redirect(`/admin?success=${encodeURIComponent(`Deleted user #${req.params.id}`)}`);
    } catch (err) {
      next(err);
    }
  }

  // GET /api/admin
  static async apiDashboard(req, res, next) {
    try {
      const users = await UserModel.getAll();
      const jobs = await JobPostingModel.getAll();
      const applications = await ApplicationModel.getAll();
      const announcements = await AnnouncementModel.getAll();

      res.json({
        admin: req.user,
        stats: {
          total_users: users.length,
          admins_count: users.filter(u => u.role === 'admin').length,
          total_jobs: jobs.length,
          total_applications: applications.length,
          total_announcements: announcements.length
        },
        users
      });
    } catch (err) {
      next(err);
    }
  }
}

module.exports = AdminController;
