const express = require('express');
const { authenticateToken } = require('../middleware/auth');
const { queryOne } = require('../db/init');
const router = express.Router();

// POST /api/promo/apply
router.post('/apply', authenticateToken, (req, res) => {
  const db = req.app.locals.db;
  const { code, subtotal } = req.body;
  if (!code) return res.status(400).json({ error: 'Promo code is required.' });

  const promo = queryOne(db, 'SELECT * FROM promo_codes WHERE code = ?', [code]);
  if (!promo) return res.status(404).json({ error: 'Invalid promo code.' });

  const now = new Date().toISOString().split('T')[0];
  if (promo.expires_at < now) return res.status(400).json({ error: 'This promo code has expired.' });
  if (promo.times_used >= promo.max_uses) return res.status(400).json({ error: 'This promo code has reached its maximum usage limit.' });

  const discount = promo.discount_percent;
  const discountAmount = subtotal ? (subtotal * discount / 100) : 0;
  const newTotal = subtotal ? (subtotal - discountAmount) : null;

  res.json({ valid: true, code: promo.code, discount_percent: discount, discount_amount: discountAmount, new_total: newTotal, message: `Promo code applied! ${discount}% discount.` });
});

module.exports = router;
