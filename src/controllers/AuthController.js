const crypto = require('crypto');
const UserModel = require('../models/User');
const PasswordResetModel = require('../models/PasswordReset');
const MailService = require('../services/MailService');
const { signToken, hashPassword, verifyPassword } = require('../middlewares/auth');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function setAuthCookie(res, token) {
  res.setHeader(
    'Set-Cookie',
    `token=${encodeURIComponent(token)}; HttpOnly; Path=/; Max-Age=${60 * 60 * 24 * 7}; SameSite=Lax`
  );
}

function clearAuthCookie(res) {
  res.setHeader('Set-Cookie', 'token=; HttpOnly; Path=/; Max-Age=0; SameSite=Lax');
}

function getAppBaseUrl(req) {
  if (process.env.APP_URL) return process.env.APP_URL.replace(/\/$/, '');
  const host = req.get('host') || 'localhost:3000';
  return `${req.protocol || 'http'}://${host}`;
}

/**
 * AuthController
 * Handles Register (+ Welcome Email via MailService), Login/Logout,
 * and Forgot/Reset Password (+ Reset Email via MailService).
 * Follows Controller -> Service -> Provider pattern.
 */
class AuthController {
  // GET /register
  static showRegister(req, res) {
    res.render('auth/register', {
      error: req.query.error || null,
      formData: {}
    });
  }

  // POST /register (Web Form + Step 5 Welcome Email)
  static async register(req, res, next) {
    try {
      const { username, email, password, confirm_password, phone, role } = req.body || {};

      if (!username || !username.trim()) {
        return res.status(400).render('auth/register', {
          error: 'Username is required.',
          formData: req.body
        });
      }
      if (!email || !EMAIL_REGEX.test(email.trim())) {
        return res.status(400).render('auth/register', {
          error: 'A valid email address is required.',
          formData: req.body
        });
      }
      if (!password || password.length < 4) {
        return res.status(400).render('auth/register', {
          error: 'Password must be at least 4 characters long.',
          formData: req.body
        });
      }
      if (confirm_password !== undefined && password !== confirm_password) {
        return res.status(400).render('auth/register', {
          error: 'Password and confirmation do not match.',
          formData: req.body
        });
      }

      const existing =
        (await UserModel.findByUsernameOrEmail(username.trim())) ||
        (await UserModel.findByUsernameOrEmail(email.trim()));
      if (existing) {
        return res.status(409).render('auth/register', {
          error: 'Username or email is already registered.',
          formData: req.body
        });
      }

      const hashedPassword = hashPassword(password);
      const newUser = await UserModel.create({
        username: username.trim(),
        email: email.trim(),
        password: hashedPassword,
        phone: phone ? phone.trim() : null,
        role: role || 'user'
      });

      // Step 5: Send Welcome Email via MailService -> MailtrapProvider
      let mailNote = '';
      try {
        const delivery = await MailService.sendWelcomeEmail(newUser);
        mailNote = ` Welcome email dispatched via ${delivery.provider}.`;
      } catch (mailErr) {
        console.error('Welcome email dispatch warning:', mailErr.message);
      }

      const token = signToken(newUser);
      setAuthCookie(res, token);

      const target = newUser.role === 'admin' ? '/admin' : '/profile';
      return res.redirect(
        `${target}?success=${encodeURIComponent(`Welcome, ${newUser.username}! Your account has been created.${mailNote}`)}`
      );
    } catch (err) {
      next(err);
    }
  }

  // GET /login
  static showLogin(req, res) {
    res.render('auth/login', {
      error: req.query.error || null,
      success: req.query.success || null,
      redirect: req.query.redirect || ''
    });
  }

  // POST /login (Web Form)
  static async login(req, res, next) {
    try {
      const { username, email, password, redirect } = req.body || {};
      const identifier = (username || email || '').trim();

      if (!identifier || !password) {
        return res.status(400).render('auth/login', {
          error: 'Please enter both username/email and password.',
          success: null,
          redirect: redirect || ''
        });
      }

      const user = await UserModel.findByUsernameOrEmail(identifier);
      if (!user || !verifyPassword(password, user.password)) {
        return res.status(401).render('auth/login', {
          error: 'Invalid username/email or password.',
          success: null,
          redirect: redirect || ''
        });
      }

      const token = signToken(user);
      setAuthCookie(res, token);

      if (redirect && redirect.startsWith('/')) {
        return res.redirect(redirect);
      }
      const target = user.role === 'admin' ? '/admin' : '/profile';
      return res.redirect(`${target}?success=${encodeURIComponent(`Welcome back, ${user.username}!`)}`);
    } catch (err) {
      next(err);
    }
  }

  // GET /logout & POST /logout
  static logout(req, res) {
    clearAuthCookie(res);
    return res.redirect('/login?success=' + encodeURIComponent('You have been logged out successfully.'));
  }

  // Step 5 (Reset Password): GET /forgot-password
  static showForgotPassword(req, res) {
    res.render('auth/forgot-password', {
      error: req.query.error || null,
      success: req.query.success || null,
      previewResetUrl: null
    });
  }

  // Step 5 (Reset Password): POST /forgot-password
  static async forgotPassword(req, res, next) {
    try {
      const identifier = (req.body.email || req.body.username || '').trim();
      if (!identifier) {
        return res.status(400).render('auth/forgot-password', {
          error: 'Please enter your registered email address or username.',
          success: null,
          previewResetUrl: null
        });
      }

      const user = await UserModel.findByUsernameOrEmail(identifier);
      if (!user) {
        return res.status(404).render('auth/forgot-password', {
          error: `No account found matching '${identifier}'.`,
          success: null,
          previewResetUrl: null
        });
      }

      const token = crypto.randomBytes(32).toString('hex');
      const expiresAt = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

      await PasswordResetModel.create({
        user_id: user.id,
        email: user.email,
        token,
        expires_at: expiresAt
      });

      const resetUrl = `${getAppBaseUrl(req)}/reset-password/${token}`;
      const delivery = await MailService.sendPasswordResetEmail({ user, resetUrl, token });

      const modeHint =
        delivery.mode === 'mailtrap-smtp'
          ? 'Check your Mailtrap Inbox for the reset link.'
          : 'Mailtrap sandbox preview logged to logs/mail.logs (configure MAIL_USER/MAIL_PASS in .env for live Mailtrap delivery).';

      return res.render('auth/forgot-password', {
        error: null,
        success: `Password reset email sent to ${user.email}! ${modeHint}`,
        previewResetUrl: delivery.mode === 'sandbox-preview' ? resetUrl : null
      });
    } catch (err) {
      next(err);
    }
  }

  // Step 5 (Reset Password): GET /reset-password/:token
  static async showResetPassword(req, res, next) {
    try {
      const { token } = req.params;
      const record = await PasswordResetModel.findValidByToken(token);
      if (!record) {
        return res.status(400).render('auth/reset-password', {
          token,
          valid: false,
          error: 'This password reset link is invalid, expired, or has already been used.',
          email: null
        });
      }

      return res.render('auth/reset-password', {
        token,
        valid: true,
        error: null,
        email: record.email
      });
    } catch (err) {
      next(err);
    }
  }

  // Step 5 (Reset Password): POST /reset-password/:token
  static async resetPassword(req, res, next) {
    try {
      const { token } = req.params;
      const { password, confirm_password } = req.body || {};

      const record = await PasswordResetModel.findValidByToken(token);
      if (!record) {
        return res.status(400).render('auth/reset-password', {
          token,
          valid: false,
          error: 'This password reset link is invalid, expired, or has already been used.',
          email: null
        });
      }

      if (!password || password.length < 4) {
        return res.status(400).render('auth/reset-password', {
          token,
          valid: true,
          error: 'New password must be at least 4 characters long.',
          email: record.email
        });
      }

      if (confirm_password !== undefined && password !== confirm_password) {
        return res.status(400).render('auth/reset-password', {
          token,
          valid: true,
          error: 'Password and confirmation do not match.',
          email: record.email
        });
      }

      const hashedPassword = hashPassword(password);
      await UserModel.patch(record.user_id, { password: hashedPassword });
      await PasswordResetModel.markUsed(record.id);

      return res.redirect(
        '/login?success=' + encodeURIComponent('Password reset successful! You can now log in with your new password.')
      );
    } catch (err) {
      next(err);
    }
  }

  // POST /api/auth/register & POST /api/register (+ Welcome Email via MailService)
  static async apiRegister(req, res, next) {
    try {
      const { username, email, password, phone, role } = req.body || {};

      if (!username || typeof username !== 'string' || !username.trim()) {
        return res.status(400).json({ error: 'username required', reason: 'username is required' });
      }
      if (!email || typeof email !== 'string' || !EMAIL_REGEX.test(email.trim())) {
        return res.status(400).json({ error: 'bad email', reason: 'A valid email address is required' });
      }
      if (!password || String(password).length < 4) {
        return res.status(400).json({ error: 'password required', reason: 'password must be at least 4 characters' });
      }

      const hashedPassword = hashPassword(password);
      const newUser = await UserModel.create({
        username: username.trim(),
        email: email.trim(),
        password: hashedPassword,
        phone: phone || null,
        role: role || 'user'
      });

      // Step 5: Send Welcome Email via MailService -> MailtrapProvider
      let mailDelivery = null;
      try {
        mailDelivery = await MailService.sendWelcomeEmail(newUser);
      } catch (mailErr) {
        mailDelivery = { success: false, error: mailErr.message };
      }

      const token = signToken(newUser);
      setAuthCookie(res, token);

      return res.status(201).json({
        message: 'User registered successfully',
        token,
        user: newUser,
        mail: mailDelivery
      });
    } catch (err) {
      next(err);
    }
  }

  // POST /api/auth/forgot-password & POST /api/forgot-password
  static async apiForgotPassword(req, res, next) {
    try {
      const identifier = ((req.body && (req.body.email || req.body.username)) || '').trim();
      if (!identifier) {
        return res.status(400).json({
          error: 'Validation failed',
          reason: 'email or username is required'
        });
      }

      const user = await UserModel.findByUsernameOrEmail(identifier);
      if (!user) {
        return res.status(404).json({
          error: 'User not found',
          status: 404,
          reason: `No user exists with email or username '${identifier}'`
        });
      }

      const token = crypto.randomBytes(32).toString('hex');
      const expiresAt = new Date(Date.now() + 60 * 60 * 1000);

      await PasswordResetModel.create({
        user_id: user.id,
        email: user.email,
        token,
        expires_at: expiresAt
      });

      const resetUrl = `${getAppBaseUrl(req)}/reset-password/${token}`;
      const mailDelivery = await MailService.sendPasswordResetEmail({ user, resetUrl, token });

      return res.status(200).json({
        message: 'Password reset email dispatched',
        email: user.email,
        reset_url: resetUrl,
        reset_token: token,
        expires_at: expiresAt.toISOString(),
        mail: mailDelivery
      });
    } catch (err) {
      next(err);
    }
  }

  // POST /api/auth/reset-password & POST /api/reset-password
  static async apiResetPassword(req, res, next) {
    try {
      const { token, password, new_password } = req.body || {};
      const finalPassword = password || new_password;

      if (!token || !finalPassword) {
        return res.status(400).json({
          error: 'Validation failed',
          reason: 'token and password are required'
        });
      }

      if (String(finalPassword).length < 4) {
        return res.status(400).json({
          error: 'Validation failed',
          reason: 'password must be at least 4 characters'
        });
      }

      const record = await PasswordResetModel.findValidByToken(token);
      if (!record) {
        return res.status(400).json({
          error: 'Invalid or expired reset token',
          reason: 'The provided reset token is invalid, expired, or already used'
        });
      }

      const hashedPassword = hashPassword(finalPassword);
      await UserModel.patch(record.user_id, { password: hashedPassword });
      await PasswordResetModel.markUsed(record.id);

      return res.status(200).json({
        message: 'Password has been reset successfully'
      });
    } catch (err) {
      next(err);
    }
  }

  // POST /api/auth/login & POST /api/login
  static async apiLogin(req, res, next) {
    try {
      const { username, email, password } = req.body || {};
      const identifier = (username || email || '').trim();

      if (!identifier || !password) {
        return res.status(400).json({
          error: 'Validation failed',
          reason: 'username (or email) and password are required'
        });
      }

      const user = await UserModel.findByUsernameOrEmail(identifier);
      if (!user || !verifyPassword(password, user.password)) {
        return res.status(401).json({
          error: 'Unauthorized',
          status: 401,
          reason: 'Invalid username/email or password'
        });
      }

      const safeUser = {
        id: user.id,
        username: user.username,
        email: user.email,
        phone: user.phone,
        role: user.role || 'user',
        created_at: user.created_at
      };
      const token = signToken(safeUser);
      setAuthCookie(res, token);

      return res.json({
        message: 'Login successful',
        token,
        user: safeUser
      });
    } catch (err) {
      next(err);
    }
  }

  // POST /api/auth/logout & POST /api/logout
  static apiLogout(req, res) {
    clearAuthCookie(res);
    return res.json({ message: 'Logged out successfully' });
  }

  // GET /api/auth/me & GET /api/me
  static async apiMe(req, res, next) {
    try {
      const jobs = await UserModel.getJobs(req.user.id);
      const applications = await UserModel.getApplicationsByUser(req.user);
      return res.json({
        user: req.user,
        jobs,
        applications
      });
    } catch (err) {
      next(err);
    }
  }
}

module.exports = AuthController;
