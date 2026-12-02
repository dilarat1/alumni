const fs = require('fs');
const UserModel = require('../models/User');
const JobPostingModel = require('../models/JobPosting');
const ApplicationModel = require('../models/Application');
const AnnouncementModel = require('../models/Announcement');
const MailService = require('../services/MailService');
const CurrencyService = require('../services/CurrencyService');
const { errorLogsPath } = require('../middlewares/fileLogger');

/**
 * AdminController (Step 5 Auth + Step 4 Mail Test)
 * Accessible exclusively to users with role = 'admin' (e.g., dilara, admin).
 * Follows Controller -> Service -> Provider pattern for external services.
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

      const mailStatus = MailService.getStatus();
      const recentMailLogs = MailService.getRecentLogs(10);
      const currencyData = await CurrencyService.getRates('TRY', ['USD', 'EUR']);
      const adminUsers = users.filter(u => u.role === 'admin');

      res.render('admin/index', {
        users,
        jobs,
        applications,
        announcements,
        adminUsers,
        recentErrorLogs,
        mailStatus,
        recentMailLogs,
        currencyData,
        success: req.query.success || null,
        error: req.query.error || null
      });
    } catch (err) {
      next(err);
    }
  }

  // POST /admin/mail-test (Step 4: Mail test in Admin Panel)
  static async sendTestMail(req, res, next) {
    try {
      const { to, subject, message } = req.body || {};
      const recipient = (to || (req.user && req.user.email) || '').trim();

      if (!recipient) {
        return res.redirect('/admin?error=' + encodeURIComponent('Recipient email address is required for Mail Test.'));
      }

      const result = await MailService.sendTestEmail({
        to: recipient,
        subject,
        message,
        triggeredBy: req.user ? req.user.username : 'admin'
      });

      const modeLabel =
        result.mode === 'mailtrap-smtp'
          ? 'Mailtrap Live SMTP'
          : 'Mailtrap Sandbox Preview (add MAIL_USER/MAIL_PASS in .env for live Mailtrap inbox delivery)';

      return res.redirect(
        `/admin?success=${encodeURIComponent(`Test email dispatched to ${recipient} via ${modeLabel}! Message ID: ${result.messageId}`)}`
      );
    } catch (err) {
      return res.redirect('/admin?error=' + encodeURIComponent(`Mail test failed: ${err.message}`));
    }
  }

  // POST /api/admin/mail-test (REST API Mail Test)
  static async apiSendTestMail(req, res, next) {
    try {
      const { to, subject, message } = req.body || {};
      const recipient = (to || (req.user && req.user.email) || '').trim();

      if (!recipient) {
        return res.status(400).json({
          error: 'Validation failed',
          reason: 'Recipient email address (to) is required'
        });
      }

      const result = await MailService.sendTestEmail({
        to: recipient,
        subject,
        message,
        triggeredBy: req.user ? req.user.username : 'admin'
      });

      return res.status(200).json({
        message: 'Test email sent successfully',
        delivery: result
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
        services: {
          mail: MailService.getStatus(),
          currency: await CurrencyService.getRates('TRY', ['USD', 'EUR'])
        },
        users
      });
    } catch (err) {
      next(err);
    }
  }
}

module.exports = AdminController;
