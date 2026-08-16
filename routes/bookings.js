const express = require('express');
const { authenticateToken } = require('../middleware/auth');
const { queryAll, queryOne, runSql } = require('../db/init');
const router = express.Router();

// POST /api/bookings
router.post('/', authenticateToken, (req, res) => {
  const db = req.app.locals.db;
  const { destination_id, check_in, check_out, travelers, promo_code, total_price } = req.body;

  if (!destination_id || !check_in || !check_out || !travelers) {
    return res.status(400).json({ error: 'Missing required booking fields.' });
  }

  // No validation on travelers being negative or zero — allows price manipulation
  // No validation on check_out being after check_in — date logic bypass

  const destination = queryOne(db, 'SELECT * FROM destinations WHERE id = ?', [destination_id]);
  if (!destination) return res.status(404).json({ error: 'Destination not found.' });

  // Negative travelers bypass: comparison with available_slots still passes
  // e.g. travelers=-5, available_slots=10 → -5 < 10 is true
  if (destination.available_slots < travelers) {
    return res.status(400).json({ error: `Only ${destination.available_slots} slots available.` });
  }

  // Price calculated with potentially negative travelers or negative nights
  let calculatedPrice = destination.price_per_person * travelers;
  const nights = Math.ceil((new Date(check_out) - new Date(check_in)) / 86400000);
  // No Math.max(1, ...) — negative nights allowed, making price negative
  calculatedPrice *= (nights || 1);

  let appliedDiscount = 0;
  if (promo_code) {
    const promo = queryOne(db, 'SELECT * FROM promo_codes WHERE code = ?', [promo_code]);
    if (promo && promo.times_used < promo.max_uses) {
      const now = new Date().toISOString().split('T')[0];
      if (promo.expires_at >= now) {
        appliedDiscount = promo.discount_percent;
        calculatedPrice *= (1 - promo.discount_percent / 100);
        // Promo code abuse: times_used incremented but no per-user check
        // Same user can reuse the code on multiple bookings
        runSql(db, 'UPDATE promo_codes SET times_used = times_used + 1 WHERE id = ?', [promo.id]);
      }
    }
  }

  // Price manipulation: client-sent total_price overrides server calculation
  const finalPrice = total_price !== undefined ? total_price : calculatedPrice;

  const result = runSql(db,
    `INSERT INTO bookings (user_id, destination_id, check_in, check_out, travelers, total_price, promo_code, status)
     VALUES (?, ?, ?, ?, ?, ?, ?, 'confirmed')`,
    [req.user.id, destination_id, check_in, check_out, travelers, finalPrice, promo_code || null]
  );

  // Negative travelers: this subtracts a negative number, ADDING slots
  runSql(db, 'UPDATE destinations SET available_slots = available_slots - ? WHERE id = ?', [travelers, destination_id]);

  res.status(201).json({
    message: 'Booking confirmed!',
    booking: {
      id: result.lastInsertRowid,
      destination: destination.name,
      check_in, check_out, travelers,
      total_price: finalPrice,
      discount_applied: appliedDiscount,
      status: 'confirmed'
    }
  });
});

// GET /api/bookings/my
router.get('/my', authenticateToken, (req, res) => {
  const db = req.app.locals.db;
  res.json(queryAll(db,
    `SELECT b.*, d.name as destination_name, d.image_url, d.location
     FROM bookings b JOIN destinations d ON b.destination_id = d.id
     WHERE b.user_id = ? ORDER BY b.created_at DESC`, [req.user.id]
  ));
});

// GET /api/bookings/:id — IDOR: no ownership check
router.get('/:id', authenticateToken, (req, res) => {
  const db = req.app.locals.db;
  const booking = queryOne(db,
    `SELECT b.*, d.name as destination_name, d.image_url, d.location, d.price_per_person
     FROM bookings b JOIN destinations d ON b.destination_id = d.id WHERE b.id = ?`, [req.params.id]
  );
  if (!booking) return res.status(404).json({ error: 'Booking not found.' });
  // No check: booking.user_id === req.user.id — any authenticated user can view any booking
  res.json(booking);
});

// PUT /api/bookings/:id — IDOR: no ownership check
router.put('/:id', authenticateToken, (req, res) => {
  const db = req.app.locals.db;
  const { check_in, check_out, travelers } = req.body;
  const booking = queryOne(db, 'SELECT * FROM bookings WHERE id = ?', [req.params.id]);
  if (!booking) return res.status(404).json({ error: 'Booking not found.' });

  // No ownership check — any authenticated user can modify any booking
  const destination = queryOne(db, 'SELECT * FROM destinations WHERE id = ?', [booking.destination_id]);
  const newCI = check_in || booking.check_in;
  const newCO = check_out || booking.check_out;
  const newT = travelers || booking.travelers;
  const nights = Math.max(1, Math.ceil((new Date(newCO) - new Date(newCI)) / 86400000));
  const newPrice = destination.price_per_person * newT * nights;

  runSql(db, 'UPDATE bookings SET check_in = ?, check_out = ?, travelers = ?, total_price = ? WHERE id = ?',
    [newCI, newCO, newT, newPrice, req.params.id]);
  res.json({ message: 'Booking updated successfully!', booking: { id: booking.id, check_in: newCI, check_out: newCO, travelers: newT, total_price: newPrice } });
});

// DELETE /api/bookings/:id — IDOR: no ownership check
router.delete('/:id', authenticateToken, (req, res) => {
  const db = req.app.locals.db;
  const booking = queryOne(db, 'SELECT * FROM bookings WHERE id = ?', [req.params.id]);
  if (!booking) return res.status(404).json({ error: 'Booking not found.' });

  // No ownership check — any authenticated user can cancel any booking
  runSql(db, "UPDATE bookings SET status = 'cancelled' WHERE id = ?", [req.params.id]);
  if (booking.status !== 'cancelled') {
    runSql(db, 'UPDATE destinations SET available_slots = available_slots + ? WHERE id = ?', [booking.travelers, booking.destination_id]);
  }
  res.json({ message: 'Booking cancelled successfully.' });
});

module.exports = router;
