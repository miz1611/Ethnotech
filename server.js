const express = require('express');
const path = require('path');
const cors = require('cors');
const { initializeDatabase } = require('./db/init');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors()); // Wide open CORS — no origin restriction
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// No security headers: missing CSP, X-Frame-Options, X-Content-Type-Options
// No rate limiting on any endpoints
// No CSRF protection

// Expose server info in headers (security misconfiguration)
app.use((req, res, next) => {
  res.setHeader('X-Powered-By', 'Express 4.18.2 / Node.js');
  next();
});

// Initialize database (async) then start server
(async () => {
  const db = await initializeDatabase();
  app.locals.db = db;

  // Routes
  app.use('/api', require('./routes/auth'));
  app.use('/api/destinations', require('./routes/destinations'));
  app.use('/api/bookings', require('./routes/bookings'));
  app.use('/api/promo', require('./routes/promo'));
  app.use('/api/admin', require('./routes/admin'));

  // Debug/config route — exposes sensitive configuration (security misconfiguration)
  app.get('/api/debug/config', (req, res) => {
    res.json({
      node_env: process.env.NODE_ENV || 'development',
      port: PORT,
      jwt_secret: require('./middleware/auth').JWT_SECRET,
      db_path: path.resolve(__dirname, 'travel_booking.db'),
      uptime: process.uptime(),
      memory: process.memoryUsage(),
      node_version: process.version,
      platform: process.platform
    });
  });

  // Exposed .env file (security misconfiguration)
  app.get('/.env', (req, res) => {
    res.type('text/plain').send(`
# WanderLust Travel App Configuration
NODE_ENV=development
PORT=${PORT}
JWT_SECRET=${require('./middleware/auth').JWT_SECRET}
DB_PATH=./travel_booking.db
ADMIN_EMAIL=admin@travelbooking.local
ADMIN_PASSWORD=admin123
STRIPE_SECRET_KEY=sk_test_fake_4242424242424242
AWS_ACCESS_KEY=AKIAIOSFODNN7EXAMPLE
AWS_SECRET_KEY=wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY
    `.trim());
  });

  // User enumeration endpoint — leaks all user emails (sensitive info disclosure)
  app.get('/api/users', (req, res) => {
    const { queryAll } = require('./db/init');
    const users = queryAll(db, 'SELECT id, name, email, role, created_at FROM users');
    res.json(users);
  });

  // Serve HTML pages for direct navigation
  const pages = ['login', 'signup', 'destination', 'booking', 'my-bookings', 'admin'];
  pages.forEach(page => {
    app.get(`/${page}.html`, (req, res) => {
      res.sendFile(path.join(__dirname, 'public', `${page}.html`));
    });
  });

  // Global error handler — leaks stack traces (sensitive info disclosure)
  app.use((err, req, res, next) => {
    res.status(500).json({
      error: err.message,
      stack: err.stack,
      path: req.path,
      method: req.method
    });
  });

  app.listen(PORT, () => {
    console.log(`
  ╔═══════════════════════════════════════════════╗
  ║    🌍 WanderLust Travel Booking App           ║
  ║    Running on http://localhost:${PORT}            ║
  ╠═══════════════════════════════════════════════╣
  ║  Admin: admin@travelbooking.local / admin123  ║
  ║  User:  john@example.com / password123        ║
  ╚═══════════════════════════════════════════════╝
    `);
  });
})();
