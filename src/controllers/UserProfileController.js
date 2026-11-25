const UserModel = require('../models/User');
const JobPostingModel = require('../models/JobPosting');
const { hashPassword, signToken } = require('../middlewares/auth');

/**
 * UserProfileController (Step 7: User-Specific Pages)
 * Manages personalized authenticated user views:
 *   - GET /profile & POST /profile/update
 *   - GET /my-jobs & POST /my-jobs
 *   - GET /my-applications
 */
class UserProfileController {
  // GET /profile
  static async showProfile(req, res, next) {
    try {
      const user = await UserModel.getById(req.user.id);
      const myJobs = await UserModel.getJobs(req.user.id);
      const myApplications = await UserModel.getApplicationsByUser(req.user);

      res.render('user-pages/profile', {
        profileUser: user || req.user,
        myJobsCount: myJobs.length,
        myApplicationsCount: myApplications.length,
        success: req.query.success || null,
        error: req.query.error || null
      });
    } catch (err) {
      next(err);
    }
  }

  // POST /profile/update
  static async updateProfile(req, res, next) {
    try {
      const { username, email, phone, password } = req.body || {};
      if (!username || !username.trim() || !email || !email.trim()) {
        return res.redirect('/profile?error=' + encodeURIComponent('Username and email are required.'));
      }

      const updateData = {
        username: username.trim(),
        email: email.trim(),
        phone: phone ? phone.trim() : null
      };
      if (password && password.trim().length > 0) {
        updateData.password = hashPassword(password.trim());
      }

      const updatedUser = await UserModel.patch(req.user.id, updateData);
      if (updatedUser) {
        const refreshedToken = signToken(updatedUser);
        res.setHeader(
          'Set-Cookie',
          `token=${encodeURIComponent(refreshedToken)}; HttpOnly; Path=/; Max-Age=${60 * 60 * 24 * 7}; SameSite=Lax`
        );
      }

      return res.redirect('/profile?success=' + encodeURIComponent('Your profile has been updated.'));
    } catch (err) {
      next(err);
    }
  }

  // GET /my-jobs
  static async showMyJobs(req, res, next) {
    try {
      const myJobs = await UserModel.getJobs(req.user.id);
      res.render('user-pages/my-jobs', {
        myJobs,
        success: req.query.success || null
      });
    } catch (err) {
      next(err);
    }
  }

  // POST /my-jobs (Create job posting automatically assigned to logged-in user)
  static async createMyJob(req, res, next) {
    try {
      const { title, company, city, location, type, description, requirements, salary, contact_email } = req.body || {};
      if (!title || !title.trim() || title.trim().length > 120 || !company || !company.trim()) {
        return res.redirect('/my-jobs?success=' + encodeURIComponent('Title (max 120 chars) and company are required.'));
      }

      await JobPostingModel.create({
        user_id: req.user.id,
        title: title.trim(),
        company: company.trim(),
        city: city !== undefined ? city : location,
        location: location !== undefined ? location : city,
        type,
        description,
        requirements,
        salary,
        contact_email: contact_email || req.user.email
      });

      return res.redirect('/my-jobs?success=' + encodeURIComponent('Job posting published under your account.'));
    } catch (err) {
      next(err);
    }
  }

  // GET /my-applications
  static async showMyApplications(req, res, next) {
    try {
      const myApplications = await UserModel.getApplicationsByUser(req.user);
      res.render('user-pages/my-applications', {
        myApplications
      });
    } catch (err) {
      next(err);
    }
  }
}

module.exports = UserProfileController;
