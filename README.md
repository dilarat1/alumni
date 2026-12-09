# Alumni Management System

A web application for university alumni, users, career opportunities, and announcements tracking built with **Express.js**, **EJS**, **MySQL / TiDB Cloud**, and **Docker / Render.com**.

> 🌐 **Live System URL (Production):** **[https://alumni-connect-okri.onrender.com](https://alumni-connect-okri.onrender.com)** (Hosted on Render.com + TiDB Cloud Serverless · Health: [/api/health](https://alumni-connect-okri.onrender.com/api/health) · Swagger: [/api/swagger](https://alumni-connect-okri.onrender.com/api/swagger))
> 🏷️ **Brand Identity (`brand.md`):** See [brand.md](./brand.md) ([Section Anchor: #brand-md](#brand-md)) for brand mission, target personas, voice & tone, and visual identity guidelines.
> 🎨 **Design System (`DESIGN.md`):** See [DESIGN.md](./DESIGN.md) / [design.md](./design.md) ([Section Anchor: #design-md](#design-md)) — structured following [VoltAgent/awesome-design-md](https://github.com/VoltAgent/awesome-design-md) & [styles.refero.design](https://styles.refero.design) — for color tokens, typography, component styling, and layout principles.
> 📄 **Data Design Documentation (`DDD.md`):** See the full [Data Design Documentation (DDD.md)](./DDD.md) for detailed schema specifications, ERD, and validation rules.
> 🔑 **Environment Configuration:** See [.example.env](./.example.env) for required environment variables.

---

## 🎨 Brand Identity & Design System

<a id="brand-md"></a>
### 1. Brand Guidelines — [brand.md](./brand.md)
Defines the **AlumniConnect** brand identity, mission, vision, graduate & recruiter personas, editorial voice, and brand color signature.
- 👉 **Read full document:** [<a href="./brand.md">brand.md</a>](./brand.md)

<a id="design-md"></a>
### 2. Design System Specification — [DESIGN.md](./DESIGN.md)
Built on the 9-section AI-native design specification from **[github.com/VoltAgent/awesome-design-md](https://github.com/VoltAgent/awesome-design-md)** and visual references from **[styles.refero.design](https://styles.refero.design)**:
1. **Visual Theme & Atmosphere:** Editorial SaaS & Academic Precision (`#F8FAFC` Alabaster canvas, `#FFFFFF` cards, frosted-glass sticky topbar).
2. **Color Palette & Roles:** Bosphorus Obsidian (`#0F172A`), Academic Royal Indigo (`#4F46E5`), Bosphorus Cyan (`#0284C7`), Campus Emerald (`#059669`), Heritage Amber (`#D97706`), Crimson Rose (`#E11D48`).
3. **Typography Rules:** `Plus Jakarta Sans` (Display/Headings), `Inter` (Body/UI), `JetBrains Mono` (IDs, routes, timestamps).
4. **Component Stylings, Layout Principles, Depth & Elevation, Do's/Don'ts, Responsive Behavior & Agent Prompt Guide.**
- 👉 **Read full document:** [<a href="./DESIGN.md">DESIGN.md</a>](./DESIGN.md) | [<a href="./design.md">design.md</a>](./design.md)

---

## 🏛️ Layered Architecture Documentation (MVC + Service/Provider Pattern)

The project follows a clean **Layered Architecture** combining **Model-View-Controller (MVC)** with the **Controller → Service → Provider** pattern for decoupled external service integrations:

```
┌─────────────┐      ┌───────────────┐      ┌──────────────────┐      ┌───────────────────────────┐
│   Routes    │ ───► │  Controllers  │ ───► │     Services     │ ───► │        Providers          │
│ (HTTP/View) │      │ (Coordination)│      │ (Business Logic) │      │ (External Out-Services)   │
└─────────────┘      └───────┬───────┘      └──────────────────┘      ├───────────────────────────┤
                             │                                        │ • MailtrapProvider (SMTP) │
                             ▼                                        │ • FrankfurterCurrencyAPI  │
                     ┌───────────────┐                                └───────────────────────────┘
                     │ Models & DB   │
                     │ (MySQL 8.0)   │
                     └───────────────┘
```

- **Why `Controller → Service → Provider`?** Controllers stay thin and never depend directly on a third-party SDK. Business logic lives in `src/services/` (e.g., `MailService`, `CurrencyService`), while vendor-specific communication lives in `src/providers/` (e.g., `MailtrapProvider`, `FrankfurterProvider`). Switching from Mailtrap (`Mail A`) to another provider (`Mail B`) requires swapping only the Provider without modifying Controllers or Services.

```
alumni/
├── docker-compose.yml             # Local container orchestration (App & MySQL 8.0)
├── render.yaml                    # Cloud Blueprint for Render.com (Free Web Service + TiDB Cloud)
├── Dockerfile                     # Node.js Alpine runtime image
├── package.json                   # Dependencies (express, ejs, swagger-ui-express, mysql2, cors, nodemailer)
├── init.sql                       # Database initial schema & seeds
├── brand.md                       # Brand identity, mission, personas & voice guidelines
├── DESIGN.md                      # UI/UX Design System (VoltAgent/awesome-design-md & Refero Design)
├── DDD.md                         # Data Design Documentation, ERD, Roles & Domain Validation Rules
├── logs/
│   ├── error.logs                 # Persistent 4xx/5xx error log file
│   └── mail.logs                  # Persistent outgoing email delivery log
├── migrations/                    # Versioned SQL migrations (001 through 009)
├── src/
│   ├── index.js                   # Application entry point, middleware pipeline & routing
│   ├── db.js                      # MySQL connection pool
│   ├── migrate.js                 # Database migration runner
│   ├── seed.js                    # Database factory seeder
│   ├── swagger.json               # OpenAPI 3.0 specification for API & Views
│   │
│   ├── providers/                 # 🔌 PROVIDER LAYER (External Third-Party Connectors)
│   │   ├── MailtrapProvider.js    # Mailtrap.io SMTP provider via Nodemailer
│   │   └── FrankfurterProvider.js # Frankfurter (ECB) live currency exchange rate HTTP provider
│   │
│   ├── services/                  # 🧩 SERVICE LAYER (Domain & Outgoing Service Orchestration)
│   │   ├── MailService.js         # High-level mailing service (welcome, reset password, admin test)
│   │   └── CurrencyService.js     # Live TRY → USD/EUR salary conversion service with caching
│   │
│   ├── middlewares/               # 🛡️ MIDDLEWARE LAYER (Auth, Logging, Validation & Guardians)
│   │   ├── auth.js                # JWT HS256 auth, attachUser, requireAuth (401), requireRole/Admin (403)
│   │   ├── logger.js              # Terminal request logger (time method route restype duration)
│   │   ├── validate.js            # Domain validation rules (JobPosting & User rules)
│   │   ├── notFoundGuardian.js    # 404 Guardian (404 JSON with reason & /404 web redirect)
│   │   ├── errorGuardian.js       # 5xx Guardian (Global error handler & duplicate/JSON handler)
│   │   └── fileLogger.js          # Appends error records & stack traces to logs/error.logs
│   │
│   ├── models/                    # 📦 MODEL LAYER (Business Logic & MySQL Data Storage)
│   │   ├── User.js                # User model + roles + 1:N getJobs relation
│   │   ├── PasswordReset.js       # Password reset tokens model (password_resets table)
│   │   ├── Announcement.js        # Announcement model
│   │   ├── JobPosting.js          # JobPosting model + 1:N getApplications relation
│   │   └── Application.js         # Application model + N:1 JobPosting relation
│   │
│   ├── views/                     # 👁️ VIEW LAYER (User Interface Templates)
│   │   ├── partials/navbar.ejs    # Role-based dynamic navigation bar
│   │   ├── index.ejs / about.ejs  # Homepage & About page
│   │   ├── 404.ejs / 403.ejs      # Generic 404 Not Found & 403 Forbidden pages
│   │   ├── auth/                  # Login, Register, Forgot Password & Reset Password views
│   │   ├── admin/index.ejs        # Admin Panel (RBAC, Mailtrap Mail Test, Exchange Rates, Error Logs)
│   │   ├── user-pages/            # User-specific pages (profile, my-jobs, my-applications)
│   │   ├── users/index.ejs        # Users directory view
│   │   ├── announcements/index.ejs# Announcements management view
│   │   ├── job-postings/          # Job Postings list (with live currency conversion) & detail view
│   │   └── applications/index.ejs # Candidate Applications review dashboard
│   │
│   ├── controllers/               # ⚙️ CONTROLLER LAYER (Request Handling & Coordination)
│   │   ├── AuthController.js             # Register (+ welcome email), Login, Logout, Reset Password (+ reset email)
│   │   ├── AdminController.js            # Admin Panel, RBAC management, Mail Test & Currency Test
│   │   ├── UserProfileController.js      # User-specific pages (/profile, /my-jobs, /my-applications)
│   │   ├── UserController.js / ApiUserController.js
│   │   ├── AnnouncementController.js / ApiAnnouncementController.js
│   │   ├── JobPostingController.js / ApiJobPostingController.js
│   │   └── ApplicationController.js / ApiApplicationController.js
│   │
│   └── routes/                    # 🛣️ ROUTE LAYER (URL mapping to Controllers)
│       ├── authRoutes.js          # Web routes (/register, /login, /logout, /forgot-password, /reset-password/:token, /profile, /my-jobs, /my-applications)
│       ├── adminRoutes.js         # Admin Panel routes (/admin, /admin/mail-test, /admin/users/:id/role)
│       ├── apiAuthRoutes.js       # Auth REST API (/api/auth/register, /login, /logout, /me, /forgot-password, /reset-password)
│       ├── userRoutes.js / apiUserRoutes.js
│       ├── announcementRoutes.js / apiAnnouncementRoutes.js
│       ├── jobPostingRoutes.js / apiJobPostingRoutes.js
│       ├── applicationRoutes.js / apiApplicationRoutes.js
│       ├── pages.js               # General web routes (/, /about, /hello, /sum, /404)
│       └── api.js                 # API mounting, external service endpoints & Swagger router
```

### Detailed Layer Descriptions

#### 1. Model Layer (`src/models/`)
- **`User.js`**: Connected directly to MySQL via connection pool. Implements CRUD, role management (`admin`, `user`, `alumni`, `employer`), and 1:N `getJobs` relation.
- **`PasswordReset.js`**: Persists secure one-time password reset tokens (`password_resets` table) with 1-hour expiration and single-use validation.
- **`Announcement.js`**: Connected directly to MySQL via connection pool for campus & alumni bulletins.
- **`JobPosting.js`**: Manages career vacancies, company details, salaries, and 1:N relations with `applications`.
- **`Application.js`**: Manages candidate submissions, status tracking (`Pending`, `Reviewing`, `Accepted`, `Rejected`), and belongsTo relation with `job_postings`.

#### 2. Controller Layer (`src/controllers/`)
- **`AuthController.js`**: Coordinates user registration (triggering welcome emails via `MailService`), login/logout, and password reset requests/confirmations (triggering reset emails via `MailService`).
- **`AdminController.js`**: Handles the Admin Panel (`/admin`), user role management, **Mailtrap Mail Test** (`POST /admin/mail-test`), and external service diagnostics.
- **`UserProfileController.js`**: Handles user-specific authenticated pages (`/profile`, `/my-jobs`, `/my-applications`).
- **`UserController.js` & `ApiUserController.js`**: Handle web and REST API user CRUD plus nested `/api/users/:id/jobs`.
- **`AnnouncementController.js` & `ApiAnnouncementController.js`**: Handle campus announcements web and JSON CRUD.
- **`JobPostingController.js` & `ApiJobPostingController.js`**: Handle job postings (enriched with live USD/EUR salary equivalents via `CurrencyService`) and nested candidate applications.
- **`ApplicationController.js` & `ApiApplicationController.js`**: Handle candidate application dashboards and REST API CRUD.

#### 3. Service Layer (`src/services/`)
- **`MailService.js`**: Encapsulates all outgoing email workflows (`sendTestEmail`, `sendWelcomeEmail`, `sendPasswordResetEmail`), generates styled HTML + plain-text email templates, delegates delivery to `MailtrapProvider`, and records delivery logs in `logs/mail.logs`.
- **`CurrencyService.js`**: Fetches and caches live `TRY → USD / EUR` exchange rates from `FrankfurterProvider` and parses job posting salary strings (e.g., `₺110,000 - ₺145,000 / month`) into live USD and EUR equivalents.

#### 4. Provider Layer (`src/providers/`)
- **`MailtrapProvider.js`**: Low-level SMTP transport adapter built on `nodemailer`, preconfigured for **Mailtrap.io** (`sandbox.smtp.mailtrap.io:2525`) using `.env` credentials (`MAIL_HOST`, `MAIL_PORT`, `MAIL_USER`, `MAIL_PASS`, `MAIL_FROM`).
- **`FrankfurterProvider.js`**: Low-level HTTP client adapter for the **Frankfurter Exchange Rate API** (`https://api.frankfurter.app`), powered by European Central Bank reference rates.

#### 5. View Layer (`src/views/`)
- **`partials/navbar.ejs`**: Role-aware dynamic navigation bar (`guest`, `user`, `admin`).
- **`auth/`**: `login.ejs`, `register.ejs`, `forgot-password.ejs`, and `reset-password.ejs`.
- **`admin/index.ejs`**: Admin Panel featuring RBAC role controls, **Mailtrap Mail Test**, **Currency Service status**, and recent Guardian error logs.
- **`user-pages/`**: `profile.ejs`, `my-jobs.ejs`, `my-applications.ejs`.
- **`users/index.ejs`**, **`announcements/index.ejs`**, **`job-postings/index.ejs`**, **`job-postings/detail.ejs`**, **`applications/index.ejs`**, **`404.ejs`**, **`403.ejs`**.

#### 6. Route Layer (`src/routes/`)
- Maps incoming HTTP requests to controller actions across direct routes, nested routes (`/api/users/:id/jobs`, `/api/job-postings/:jobPostingId/applications`), auth/admin routes, and external service routes.

#### 7. Middleware & Guardian Layer (`src/middlewares/`)
- **`auth.js`**: HS256 JWT signing/verification, `attachUser`, `requireAuth` (`401`), and `requireRole` / `requireAdmin` (`403`).
- **`logger.js`**: Terminal Logger Middleware writing every request in `time method route restype duration` format (`10:20:30 POST /api/users 201 18ms`).
- **`validate.js`**: Request body validation middleware enforcing `JobPosting` and `User` domain rules.
- **`notFoundGuardian.js`**: 404 Guardian Middleware returning structured `404` JSON responses with `reason` for API routes and redirecting invalid browser requests to `/404`.
- **`errorGuardian.js`**: 5xx Guardian Middleware catching runtime/database errors (`500`), duplicate key conflicts (`409`), and malformed JSON payloads (`400`).
- **`fileLogger.js`**: Writes all `4xx` and `5xx` error entries and stack traces to `logs/error.logs`.

---

## 🌐 External / Outgoing Services (`Out Services`)

AlumniConnect integrates two external services through the **`Controller → Service → Provider`** boundary so third-party dependencies remain cleanly isolated and swappable:

| Outgoing Service | Category | Provider Implementation | Service Class | Triggered Workflows |
|---|---|---|---|---|
| **Mailtrap.io (Sandbox SMTP)** | Mailing | `src/providers/MailtrapProvider.js` (`nodemailer`) | `src/services/MailService.js` | • Admin Panel Mail Test (`POST /admin/mail-test`)<br>• Welcome Email on Registration (`POST /register`, `POST /api/auth/register`)<br>• Password Reset Link (`POST /forgot-password`, `POST /api/auth/forgot-password`) |
| **Frankfurter API (ECB)** | Currency Exchange | `src/providers/FrankfurterProvider.js` (`fetch`) | `src/services/CurrencyService.js` | • Live `TRY → USD / EUR` salary conversions on `/job-postings` & `/job-postings/:id`<br>• Live Exchange Rate widget in Admin Panel (`/admin`)<br>• Public REST API (`GET /api/services/currency`, `GET /api/services/currency/convert?amount=100000`) |

### Mailtrap.io Configuration (`.env`)
1. Register a free account at **[mailtrap.io](https://mailtrap.io)** and open **Email Testing → Inboxes → My Inbox → SMTP Settings (Nodemailer)**.
2. Copy your Sandbox credentials into `.env` (see `.example.env` for reference):
```env
MAIL_HOST=sandbox.smtp.mailtrap.io
MAIL_PORT=2525
MAIL_USER=your_mailtrap_username
MAIL_PASS=your_mailtrap_password
MAIL_FROM="AlumniConnect <noreply@alumniconnect.edu.tr>"
APP_URL=http://localhost:3000
```
3. Log in to `/admin` as an Admin (`dilara` or `admin`) and use the **📧 Mailtrap Mail Test** panel to send a verification email directly to your Mailtrap Inbox.

---

## 🚀 How to Run

Run the entire application with a single command:

```bash
docker compose up --build
```

The application will be available at: **`http://localhost:3000`**

### ☁️ Cloud Deployment (Free Tier: Render.com + TiDB Cloud)

To deploy **AlumniConnect** live on the internet for free without a credit card, the project maps `docker-compose.yml` → **`render.yaml`** and MySQL → **TiDB Cloud Serverless**:

1. **Create Free Cloud MySQL Database on [TiDB Cloud](https://tidbcloud.com):**
   - Sign in with GitHub and create a **TiDB Cloud Serverless (Free)** cluster in **Frankfurt (`eu-central-1`)**.
   - Click **Connect** → copy your **Host** (`gateway01...tidbcloud.com`), **Port** (`4000`), **Username**, and generated **Password**.
2. **Deploy via Blueprint on [Render.com](https://render.com):**
   - Sign in with GitHub → click **New +** → **Blueprint** → select the `dilarat1/alumni` repository.
   - Render automatically reads **[render.yaml](./render.yaml)** and configures the Node.js web service (`buildCommand: npm install`, `startCommand: npm start`, `healthCheckPath: /api/health`, `AUTO_MIGRATE=true`, `DB_SSL=true`).
   - Paste your TiDB Cloud (`DB_HOST`, `DB_USER`, `DB_PASSWORD`) and Mailtrap (`MAIL_USER`, `MAIL_PASS`) secrets when prompted, then click **Apply**.
   - On first boot, `src/db.js` connects securely over TLS 1.2 and `AUTO_MIGRATE=true` automatically creates `alumni_db` and applies all migrations (`001` through `009`) with initial seed data.

### 🔄 Database Migrations

Run database migrations at any time to keep the schema up to date:

```bash
# Inside docker container:
docker compose exec app npm run migrate

# Or directly locally:
npm run migrate
```

Migration files located in `migrations/`:
- `001_create_alumni_table.sql`
- `002_create_users_table.sql`
- `003_create_announcements_table.sql`
- `004_create_job_postings_table.sql`
- `005_create_applications_table.sql`
- `006_add_user_id_to_job_postings.sql`
- `007_update_job_postings_rules.sql`
- `008_add_role_to_users_table.sql`
- `009_create_password_resets_table.sql`

### 🌱 Database Seeding & Factory Pattern

Populate the database with realistic mock data using dedicated **Factory classes**:

```bash
# Inside docker container:
docker compose exec app npm run seed

# Or directly locally:
npm run seed
```

**Factory Classes (`src/factories/`):**
- `UserFactory.js`: Generates random user accounts with usernames, emails, and phone numbers.
- `AlumniFactory.js`: Generates alumni records with departments and graduation years.
- `AnnouncementFactory.js`: Generates campus bulletins with categories and issuing offices.
- `JobPostingFactory.js`: Generates realistic job vacancies with tech employers (Trendyol, Getir, Hepsiburada, Baykar, etc.).
- `ApplicationFactory.js`: Generates candidate job applications with CV links, cover letters, and review statuses.

---

## 🌐 Endpoints & Pages

### 1. View Layer (Web Interfaces in Browser)
| Method | Route | Description |
|---|---|---|
| GET | `/` | Home page with live statistics & dynamic role-based navigation |
| GET | `/register` | **Register Page (User Sign Up Form + Welcome Email via Mailtrap)** |
| POST | `/register` | Register a new user account, send Welcome Email & start JWT session |
| GET | `/login` | **Login Page (Authentication Form + Forgot Password link)** |
| POST | `/login` | Authenticate user credentials & issue JWT cookie |
| GET | `/logout` | **Logout (Clears JWT session cookie & redirects to `/login`)** |
| GET | `/forgot-password` | **Forgot Password Page (Request Password Reset Email)** |
| POST | `/forgot-password` | Generate secure reset token & send Reset Password email via Mailtrap |
| GET | `/reset-password/:token` | **Set New Password Page (Validates token from reset email)** |
| POST | `/reset-password/:token` | Hash & save new password, invalidate single-use reset token |
| GET | `/admin` | **🛡️ Admin Panel (`requireAdmin` — RBAC, Mailtrap Mail Test & Currency Service)** |
| POST | `/admin/mail-test` | **📧 Admin Panel Mail Test (`AdminController → MailService → MailtrapProvider`)** |
| POST | `/admin/users/:id/role` | Update a user's system role (`admin`, `user`, `alumni`, `employer`) |
| POST | `/admin/users/:id/delete` | Delete user from Admin Panel |
| GET | `/profile` | **👤 User-Specific Profile Page (`requireAuth`)** |
| POST | `/profile/update` | Update logged-in user's own profile & password |
| GET | `/my-jobs` | **💼 User-Specific Authored Job Postings Page (`requireAuth`)** |
| POST | `/my-jobs` | Publish a new job posting under logged-in user's account |
| GET | `/my-applications` | **📋 User-Specific Submitted Applications Page (`requireAuth`)** |
| GET | `/users` | **Users Management Interface (MVC View Layer)** |
| POST | `/users` | Create user from HTML form |
| POST | `/users/:id/update` | Update user from HTML form |
| POST | `/users/:id/delete` | Delete user from HTML form |
| GET | `/announcements` | **Announcements Management Interface** |
| POST | `/announcements` | Create announcement from HTML form |
| POST | `/announcements/:id/update` | Update announcement from HTML form |
| POST | `/announcements/:id/delete` | Delete announcement from HTML form |
| GET | `/job-postings` | **Job Postings & Career Opportunities (List + Form)** |
| GET | `/job-postings/:id` | **Job Detail View + Nested Application Form + Applicants** |
| POST | `/job-postings` | Create job posting from HTML form |
| POST | `/job-postings/:id/apply` | Submit application for this job posting |
| POST | `/job-postings/:id/delete` | Delete job posting |
| GET | `/applications` | **Candidate Applications Dashboard (Review Pipeline)** |
| POST | `/applications/:id/status` | Update candidate application status |
| POST | `/applications/:id/delete` | Delete candidate application |
| GET | `/404` | **Generic 404 Not Found Page (Target of invalid browser route redirects)** |
| GET | `/hello` | Hello, World! greeting |
| GET | `/hello/:name` | Dynamic greeting (e.g. `/hello/emre`) |
| GET | `/sum/:n1/:n2` | Sum calculator (e.g. `/sum/10/20` → 30) |
| GET | `/about` | About system page |

### 2. Swagger Documentation
| Method | Route | Description |
|---|---|---|
| GET | `/api/swagger` | **Interactive Swagger UI (OpenAPI 3.0)** |
| GET | `/api/swagger.json` | OpenAPI JSON schema |

### 3. REST API Endpoints (Direct & Nested)

#### Job Postings API (`/api/job-postings` & `/api/jobs`)
- `GET /api/job-postings` - List all job postings
- `GET /api/job-postings/:id` - Get single job posting
- `POST /api/job-postings` - Create new job posting (`title` required & max 120 chars, `company` required, `city` & `description` optional)
- `PUT /api/job-postings/:id` - Full update job posting
- `PATCH /api/job-postings/:id` - Partial update job posting
- `DELETE /api/job-postings/:id` - Delete job posting

#### Nested Applications API (`/api/job-postings/:jobPostingId/applications`)
- `GET /api/job-postings/:jobPostingId/applications` - **Nested:** List all applications for a specific job posting
- `POST /api/job-postings/:jobPostingId/applications` - **Nested:** Submit application directly for a job posting

#### Direct Applications API (`/api/applications`)
- `GET /api/applications` - List all applications (supports query `?job_posting_id=:id`)
- `GET /api/applications/:id` - Get application by ID with parent job details
- `POST /api/applications` - Submit application (direct)
- `PUT /api/applications/:id` - Update application
- `PATCH /api/applications/:id` - Partial update (e.g. status transition)
- `DELETE /api/applications/:id` - Delete application

#### Users API (`/api/users`)
- `GET /api/users` - List all users
- `GET /api/users/:id` - Get user by ID
- `POST /api/users` - Create user
- `PUT /api/users/:id` - Full update (all fields required)
- `PATCH /api/users/:id` - Partial update (only sent fields)
- `DELETE /api/users/:id` - Delete user
- `GET /api/users/:id/jobs` - **Nested:** List all job postings authored by this user
- `POST /api/users/:id/jobs` - **Nested:** Create a new job posting on behalf of this user

#### Announcements API (`/api/announcements`)
- `GET /api/announcements` - List all announcements
- `GET /api/announcements/:id` - Get announcement by ID
- `POST /api/announcements` - Create announcement
- `PUT /api/announcements/:id` - Full update announcement
- `PATCH /api/announcements/:id` - Partial update announcement
- `DELETE /api/announcements/:id` - Delete announcement

#### System & Alumni
- `GET /api/health` - Server uptime & database health check
- `GET /api/alumni` - Alumni listings
- `GET /api/error-test` - Simulated 500 error route for testing the `5xx Guardian` middleware

#### Authentication & Admin REST API (`/api/auth` & `/api/admin`)
- `POST /api/auth/register` (alias `POST /api/register`) - Register new user, dispatch Welcome Email via Mailtrap, and receive signed HS256 JWT token
- `POST /api/auth/login` (alias `POST /api/login`) - Authenticate credentials and receive signed HS256 JWT token (`eyJ...`)
- `POST /api/auth/logout` (alias `POST /api/logout`) - Clear authentication cookie
- `POST /api/auth/forgot-password` (alias `POST /api/forgot-password`) - Generate password reset token and dispatch Reset Password email via Mailtrap
- `POST /api/auth/reset-password` (alias `POST /api/reset-password`) - Validate reset token and update password
- `GET /api/auth/me` (alias `GET /api/me`) - Get authenticated user profile, authored jobs, and applications (`requireAuth`)
- `GET /api/admin` (alias `GET /api/admin/stats`) - Get admin system metrics, service statuses & users list (`requireAuth` + `requireAdmin`)
- `POST /api/admin/mail-test` - Send a test email through Mailtrap from Admin API (`requireAuth` + `requireAdmin`)

#### External Services REST API (`/api/services`)
- `GET /api/services/currency?base=TRY&to=USD,EUR` - Live ECB exchange rates via `CurrencyController → CurrencyService → FrankfurterProvider`
- `GET /api/services/currency/convert?amount=100000&from=TRY&to=USD` - Convert salary/currency amounts live via Frankfurter API

---

## 🔐 Authentication & Role-Based Authorization (RBAC)

### 1. Client-Server Authentication Flow (JWT & Cookie Session)
1. **Sign Up / Login:** The client submits credentials (`username`/`email` + `password`) via `/login`, `/register`, or `/api/auth/login`.
2. **Token Issuance:** The server verifies credentials and returns a signed **HS256 JWT token (`eyJ...`)** (both in JSON `{ token, user }` and in an `HttpOnly` cookie `token=...`).
3. **Authenticated Requests:** Subsequent requests pass `Authorization: Bearer <token>` (Postman/API) or the session cookie (Browser).
4. **Auth Middleware (`src/middlewares/auth.js`):**
   - **`attachUser`**: Decodes the JWT on every request and populates `req.user` and `res.locals.currentUser`.
   - **`requireAuth`**: Returns `401 Unauthorized` (`"I don't know who you are"`) for unauthenticated API calls or redirects browser visitors to `/login`.
   - **`requireRole(...roles)` / `requireAdmin`**: Returns `403 Forbidden` (`{ error: "not allowed", status: 403 }`) or renders `src/views/403.ejs` when the user's role lacks permission.

### 2. System Roles & Admin Assignment
- **`admin`**: Assigned to **`dilara`** (`dilara@alumni.com` / `test123`) and **`admin`** (`admin@alumni.com` / `admin123`) via `008_add_role_to_users_table.sql`. Grants access to the **Admin Panel (`/admin`)**, role assignment (`POST /admin/users/:id/role`), and user deletion (`DELETE /api/users/:id`).
- **`user` / `alumni`**: Default role for registered users. Grants access to user-specific pages (`/profile`, `/my-jobs`, `/my-applications`), job posting creation, and job applications.
- **`employer`**: Hiring partner role for posting jobs and reviewing applications.

### 3. Dynamic Role-Based Navigation (`src/views/partials/navbar.ejs`)
The top navigation bar dynamically adapts its menu items according to `currentUser.role`:
- **Guest (Not Logged In):** `Home`, `Job Postings`, `Announcements`, `About`, `Swagger API`, **`Login`**, **`Register`**.
- **Logged-in User (`user` / `alumni` / `employer`):** `Home`, `Job Postings`, `Announcements`, `Users`, **`My Jobs`**, **`My Applications`**, **`My Profile`**, user role badge (`👤 username (USER)`), and **`Logout`**.
- **Logged-in Admin (`admin`):** All user items plus **`All Applications`**, **`🛡️ Admin Panel` (`/admin`)**, and admin badge (`🛡️ dilara (ADMIN)`).

### 4. Testing Authentication & Authorization (Postman / curl)
```bash
# 1. Login as Dilara (Admin) and get JWT token
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"dilara","password":"test123"}'

# 2. Access protected /api/admin with Admin Bearer Token (200 OK)
curl http://localhost:3000/api/admin \
  -H "Authorization: Bearer <ADMIN_JWT_TOKEN>"

# 3. Access protected /api/admin without token (401 Unauthorized)
curl http://localhost:3000/api/admin

# 4. Access protected /api/admin with regular user token (403 Forbidden - "not allowed")
curl http://localhost:3000/api/admin \
  -H "Authorization: Bearer <USER_JWT_TOKEN>"
```

---

## 🛡️ Validation Rules, Middlewares & Error Logging (`logs/error.logs`)

### 1. Domain Validation Rules (`JobPosting` & `User`)
- **JobPosting:**
  - `title`: **Required**, maximum **120 characters**.
  - `company`: **Required**.
  - `city` (`location`) & `description`: **Optional**.
- **User:**
  - `username`: **Required**, unique.
  - `email`: **Required**, valid email format, unique (`409 Conflict` returned on duplicate).

### 2. Terminal Logger Middleware (`src/middlewares/logger.js`)
Every HTTP request is logged to the terminal upon completion:
```text
time      method  route                         restype  duration
18:02:30  POST    /api/users/1/jobs             400      39ms
18:02:30  POST    /api/users/1/jobs             201      65ms
18:02:30  GET     /api/does-not-exist           404      2ms
18:02:30  GET     /api/error-test               500      2ms
```

### 3. 404 Guardian (`src/middlewares/notFoundGuardian.js`) & Generic `/404` Page
- **API Requests (`/api/*`):** Returns HTTP `404` JSON with an explicit `reason` field:
  ```json
  {
    "error": "Not Found",
    "status": 404,
    "reason": "The requested resource or route 'GET /api/does-not-exist' was not found on this server.",
    "method": "GET",
    "path": "/api/does-not-exist"
  }
  ```
- **Web Browser Requests:** Redirects invalid URLs (e.g. `/invalid-page`) to `/404?from=...&reason=...`, rendering `src/views/404.ejs`.

### 4. 5xx Guardian (`src/middlewares/errorGuardian.js`) & Error Log File (`logs/error.logs`)
- Catches unhandled exceptions (`500`), MySQL duplicate entry errors (`409`), and malformed JSON payloads (`400`).
- Automatically appends error details and stack traces to **`logs/error.logs`**.

### 5. Testing Invalid Requests (Postman / curl)
```bash
# 1. Missing title (400 Bad Request)
curl -X POST http://localhost:3000/api/users/1/jobs -H "Content-Type: application/json" -d '{}'

# 2. Title > 120 characters (400 Bad Request)
curl -X POST http://localhost:3000/api/job-postings -H "Content-Type: application/json" \
  -d '{"title":"This title is intentionally made much longer than one hundred and twenty characters so that the validation rule rejects it immediately with 400","company":"Acme"}'

# 3. Valid JobPosting with optional city & description omitted (201 Created)
curl -X POST http://localhost:3000/api/users/1/jobs -H "Content-Type: application/json" \
  -d '{"title":"Platform Engineer","company":"Insider"}'

# 4. 404 Guardian with reason (404 Not Found)
curl http://localhost:3000/api/does-not-exist

# 5. 5xx Guardian test (500 Internal Server Error -> logged to logs/error.logs)
curl http://localhost:3000/api/error-test
```