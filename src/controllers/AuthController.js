const UserModel = require('../models/User');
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

/**
 * AuthController
 * Handles Step 2 (Register page & functionality) and Step 3 (Login & Logout)
 * for both Web EJS Views and JSON REST API endpoints.
 */
class AuthController {
  // GET /register
  static showRegister(req, res) {
    res.render('auth/register', {
      error: req.query.error || null,
      formData: {}
    });
  }

  // POST /register (Web Form)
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

      const token = signToken(newUser);
      setAuthCookie(res, token);

      const target = newUser.role === 'admin' ? '/admin' : '/profile';
      return res.redirect(`${target}?success=${encodeURIComponent(`Welcome, ${newUser.username}! Your account has been created.`)}`);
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

  // POST /api/auth/register & POST /api/register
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

      const token = signToken(newUser);
      setAuthCookie(res, token);

      return res.status(201).json({
        message: 'User registered successfully',
        token,
        user: newUser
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
