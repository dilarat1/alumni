const express = require('express');
const cors = require('cors');
const path = require('path');

const loggerMiddleware = require('./middlewares/logger');
const { attachUser } = require('./middlewares/auth');
const notFoundGuardian = require('./middlewares/notFoundGuardian');
const errorGuardian = require('./middlewares/errorGuardian');
const { runMigrations } = require('./migrate');

const pageRoutes = require('./routes/pages');
const authRoutes = require('./routes/authRoutes');
const adminRoutes = require('./routes/adminRoutes');
const userRoutes = require('./routes/userRoutes');
const announcementRoutes = require('./routes/announcementRoutes');
const jobPostingRoutes = require('./routes/jobPostingRoutes');
const applicationRoutes = require('./routes/applicationRoutes');
const apiRoutes = require('./routes/api');

const app = express();
const PORT = process.env.PORT || 3000;

// Trust Render.com / cloud reverse proxy headers (X-Forwarded-Proto -> https)
app.set('trust proxy', 1);

// Setup View Engine (EJS - MVC View Layer)
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Logger Middleware (runs first on every request)
app.use(loggerMiddleware);

// Core Middlewares
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Global Auth Context Middleware (parses Bearer JWT or cookie -> sets req.user & res.locals.currentUser)
app.use(attachUser);

// Web Page Routes (View Layer)
app.use('/', pageRoutes);
app.use('/', authRoutes);
app.use('/admin', adminRoutes);
app.use('/users', userRoutes);
app.use('/announcements', announcementRoutes);
app.use('/job-postings', jobPostingRoutes);
app.use('/applications', applicationRoutes);

// API Endpoints (JSON / Swagger Layer)
app.use('/api', apiRoutes);

// 404 Guardian Middleware (Unmatched routes -> 404 JSON with reason or redirect to /404)
app.use(notFoundGuardian);

// 5xx Guardian Middleware (Global error handler -> logs/error.logs)
app.use(errorGuardian);

async function startServer() {
  // Automatically apply pending SQL migrations on cloud platforms (e.g. Render.com + TiDB Cloud)
  if (String(process.env.AUTO_MIGRATE || '').toLowerCase() === 'true') {
    try {
      await runMigrations({ exitOnFinish: false });
    } catch (err) {
      console.error('⚠️ [Startup] Auto-migration warning:', err.message);
    }
  }

  app.listen(PORT, () => {
    console.log(`🎓 Alumni API & MVC App running at http://localhost:${PORT}`);
  });
}

startServer();
