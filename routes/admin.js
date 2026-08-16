const express = require('express');
const { authenticateToken, requireAdmin } = require('../middleware/auth');
const { queryAll, queryOne, runSql } = require('../db/init');
const router = express.Router();

// GET /api/admin/bookings
router.get('/bookings', authenticateToken, requireAdmin, (req, res) => {
  const db = req.app.locals.db;
  res.json(queryAll(db,
    `SELECT b.*, d.name as destination_name, d.location, u.name as user_name, u.email as user_email
     FROM bookings b JOIN destinations d ON b.destination_id = d.id JOIN users u ON b.user_id = u.id
     ORDER BY b.created_at DESC`
  ));
});

// PUT /api/admin/destinations/:id
router.put('/destinations/:id', authenticateToken, requireAdmin, (req, res) => {
  const db = req.app.locals.db;
  const { name, description, price_per_person, available_slots, image_url, location } = req.body;
  const dest = queryOne(db, 'SELECT * FROM destinations WHERE id = ?', [req.params.id]);
  if (!dest) return res.status(404).json({ error: 'Destination not found.' });

  runSql(db,
    'UPDATE destinations SET name = ?, description = ?, price_per_person = ?, available_slots = ?, image_url = ?, location = ? WHERE id = ?',
    [name || dest.name, description || dest.description, price_per_person !== undefined ? price_per_person : dest.price_per_person,
     available_slots !== undefined ? available_slots : dest.available_slots, image_url || dest.image_url, location || dest.location, req.params.id]
  );
  res.json({ message: 'Destination updated successfully!' });
});

// GET /api/admin/stats
router.get('/stats', authenticateToken, requireAdmin, (req, res) => {
  const db = req.app.locals.db;
  const g = (sql) => { const r = db.exec(sql); return r.length > 0 ? r[0].values[0][0] : 0; };

  res.json({
    totalBookings: g('SELECT COUNT(*) FROM bookings'),
    confirmedBookings: g("SELECT COUNT(*) FROM bookings WHERE status = 'confirmed'"),
    cancelledBookings: g("SELECT COUNT(*) FROM bookings WHERE status = 'cancelled'"),
    totalRevenue: g("SELECT COALESCE(SUM(total_price), 0) FROM bookings WHERE status != 'cancelled'"),
    totalUsers: g('SELECT COUNT(*) FROM users'),
    totalDestinations: g('SELECT COUNT(*) FROM destinations')
  });
});

module.exports = router;
