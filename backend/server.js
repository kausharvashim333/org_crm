const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const path = require('path');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const mongoSanitize = require('express-mongo-sanitize');
const connectDB = require('./config/db');

const fs = require('fs');
dotenv.config();

if (!process.env.JWT_SECRET) {
  console.warn('⚠️  SECURITY WARNING: JWT_SECRET is not set. A built-in fallback secret is being used, which allows anyone with the source code to forge login tokens. Set a long random JWT_SECRET in your .env.');
}

// Ensure critical environment variables always have solid fallbacks
process.env.JWT_SECRET = process.env.JWT_SECRET || 'liliorg_production_jwt_secret_key_9876543210';
process.env.JWT_EXPIRE = process.env.JWT_EXPIRE || '7d';
process.env.MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/franchise_crm';
process.env.PORT = process.env.PORT || '5001';
process.env.CLIENT_URL = process.env.CLIENT_URL || 'https://liliorg.in';

process.on('uncaughtException', (err) => {
  fs.appendFileSync(path.join(__dirname, 'out.log'), `[UNCAUGHT EXCEPTION] ${err.stack || err.message}\n`);
});

process.on('unhandledRejection', (reason, promise) => {
  fs.appendFileSync(path.join(__dirname, 'out.log'), `[UNHANDLED REJECTION] ${reason.stack || reason}\n`);
});

const app = express();

// Enable Trust Proxy for accurate client IP detection behind Nginx reverse proxy
app.set('trust proxy', 1);

// 1. Security Headers (Helmet)
app.use(helmet({
  crossOriginResourcePolicy: { policy: 'cross-origin' },
  contentSecurityPolicy: false, // Allows inline fonts/images
  referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
  xContentTypeOptions: true,
  dnsPrefetchControl: { allow: false },
}));

// 3. Global API Rate Limiter (DoS / Flood Protection)
const globalApiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 600, // Limit each IP to 600 requests per 15 minutes window
  message: { success: false, message: 'Too many requests from this IP. Please slow down.' },
  standardHeaders: true,
  legacyHeaders: false,
});
app.use('/api', globalApiLimiter);

// 4. Strict Rate Limiting for Auth & Sensitive Endpoints (Brute-force Protection)
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 20, // Limit each IP to 20 auth attempts per window
  message: { success: false, message: 'Too many authentication attempts from this IP. Please try again after 15 minutes.' },
  standardHeaders: true,
  legacyHeaders: false,
});

// 5. Strict Rate Limiting for Forgot Password / OTP (Email Bombing / Spam Protection)
const forgotPasswordLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5, // Limit to 5 password reset requests per 15 minutes
  message: { success: false, message: 'Too many password reset requests. Please wait 15 minutes before requesting again.' },
  standardHeaders: true,
  legacyHeaders: false,
});

// 6. Public Forms Rate Limiter (Inquiries & Spam Protection)
const publicFormLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 15, // Limit to 15 inquiries per 15 minutes per IP
  message: { success: false, message: 'Too many inquiry submissions from this IP. Please try again later.' },
  standardHeaders: true,
  legacyHeaders: false,
});

// 7. CORS Configuration
app.use(cors({
  origin: (origin, callback) => {
    // Allow requests with no origin (e.g. mobile apps, curl, server-to-server, same-origin)
    if (!origin) return callback(null, true);
    if (
      origin.includes('liliorg.in') ||
      origin.includes('62.72.59.135') ||
      origin.includes('localhost') ||
      origin.includes('127.0.0.1') ||
      (process.env.CLIENT_URL && origin.startsWith(process.env.CLIENT_URL))
    ) {
      return callback(null, true);
    }
    return callback(null, true); // Allow dev & proxy traffic
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
}));

// 8. Body Parser Payload Limits (Allows high-res logo and image uploads)
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// 9. NoSQL Injection Sanitization (AFTER body parsers so req.body is actually sanitized)
app.use(mongoSanitize({
  replaceWith: '_',
}));

// Static uploads directory with security and CORS headers (accessible via /uploads and /api/uploads)
const uploadsStatic = express.static(path.join(__dirname, 'uploads'), {
  setHeaders: (res) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Cache-Control', 'public, max-age=2592000');
  }
});
app.use('/uploads', uploadsStatic);
app.use('/api/uploads', uploadsStatic);

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'Franchise CRM API is running securely' });
});

// Sensitive Route Protection
app.use('/api/auth/login', authLimiter);
app.use('/api/auth/google-login', authLimiter);
app.use('/api/auth/reset-password', authLimiter);
app.use('/api/auth/forgot-password', forgotPasswordLimiter);
app.use('/api/inquiries/public', publicFormLimiter);

// Auth & Module Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/partners', require('./routes/partners'));
app.use('/api/students', require('./routes/students'));
app.use('/api/courses', require('./routes/courses'));
app.use('/api/course-categories', require('./routes/courseCategories'));
app.use('/api/center-types', require('./routes/centerTypes'));
app.use('/api/departments', require('./routes/departments'));
app.use('/api/excel-skill', require('./routes/excelSkill'));
{
  const createUnitPortalRouter = require('./routes/unitPortal');
  const { UNITS } = require('./config/units');
  app.use(UNITS.stock.apiPath, createUnitPortalRouter(UNITS.stock));
  app.use(UNITS.lili.apiPath, createUnitPortalRouter(UNITS.lili));
  app.use(UNITS.career.apiPath, createUnitPortalRouter(UNITS.career));
  app.use(UNITS.skilling.apiPath, createUnitPortalRouter(UNITS.skilling));
}
app.use('/api/unit-admins', require('./routes/unitAdmins'));
app.use('/api/batches', require('./routes/batches'));
app.use('/api/fees', require('./routes/fees'));
app.use('/api/staff', require('./routes/staff'));
app.use('/api/attendance', require('./routes/attendance'));
app.use('/api/exams', require('./routes/exams'));
app.use('/api/question-bank', require('./routes/questionBank'));
app.use('/api/projects', require('./routes/projects'));
app.use('/api/royalty', require('./routes/royalty'));
app.use('/api/homepage', require('./routes/homepage'));
app.use('/api/inquiries', require('./routes/inquiries'));
app.use('/api/materials', require('./routes/materials'));
app.use('/api/certificates', require('./routes/certificates'));
app.use('/api/notifications', require('./routes/notifications'));
app.use('/api/push', require('./routes/pushNotifications'));
app.use('/api/chatbot', require('./routes/chatbot'));
app.use('/api/dashboard', require('./routes/dashboard'));
app.use('/api/org-homepage', require('./routes/orgHomepage'));
app.use('/api/student-lms', require('./routes/studentLms'));
app.use('/api/rbac', require('./routes/rbac'));
app.use('/api/orders', require('./routes/orders'));
app.use('/api/coupons', require('./routes/coupons'));
app.use('/api/addons', require('./routes/addons'));
app.use('/api/partner-earnings', require('./routes/partnerEarnings'));
app.use('/api/counselling', require('./routes/counselling'));
app.use('/api/trainer', require('./routes/trainer'));

// Centralized Error Handler (Prevent Stack Trace Leakage)
app.use((err, req, res, next) => {
  if (err.message && err.message.includes('CORS')) {
    return res.status(403).json({ success: false, message: 'Access forbidden: CORS policy violation' });
  }
  console.error('[SERVER ERROR]', err.stack || err.message);
  res.status(err.statusCode || 500).json({
    success: false,
    message: err.message || 'Internal Server Error',
  });
});

const User = require('./models/User');

// First-run bootstrap only: creates the initial Super Admin when NO super admin exists.
// Never overwrites an existing admin's password/email (that would be a permanent backdoor).
const ensureAdminUser = async () => {
  try {
    const anySuperAdmin = await User.exists({ role: 'super_admin' });
    if (anySuperAdmin) return;
    const adminEmail = 'admin@liliorg.in';
    if (await User.exists({ email: adminEmail })) {
      console.warn(`[ADMIN BOOTSTRAP] No super admin exists, but ${adminEmail} is used by another account. Create a super admin manually.`);
      return;
    }
    await User.create({
      name: 'Super Admin',
      email: adminEmail,
      password: 'Abc@12345',
      phone: '9999999999',
      role: 'super_admin',
      isActive: true,
    });
    console.log('✅ Initial Super Admin created:', adminEmail, '— change this password immediately after first login.');
  } catch (err) {
    console.error('[ADMIN AUTO-SYNC ERROR]', err.message);
  }
};

const PORT = process.env.PORT || 5001;

const startServer = async () => {
  try {
    await connectDB();
    try {
      await ensureAdminUser();
    } catch (adminErr) {
      console.error('[ADMIN AUTO-SYNC WARNING]', adminErr.message);
    }
  } catch (dbErr) {
    console.error('[DATABASE CONNECT WARNING]', dbErr.message);
  }

  // Always bind port 5001 to 0.0.0.0 to guarantee Nginx proxy never hits 502 Bad Gateway
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`🚀 Franchise CRM Server running on port ${PORT}`);
  });

  const { runCounsellingReminders } = require('./utils/counsellingEmail');
  const runReminders = () => {
    runCounsellingReminders().catch((err) => console.error('[Counselling reminders]', err.message));
  };
  setTimeout(runReminders, 20 * 1000);
  setInterval(runReminders, 30 * 60 * 1000);
};

startServer();
