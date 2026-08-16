const express = require('express');
const { queryAll, queryOne, runSql } = require('../db/init');
const router = express.Router();

// GET /api/destinations
router.get('/', (req, res) => {
  const db = req.app.locals.db;
  const { search, min_price, max_price } = req.query;

  let query = 'SELECT * FROM destinations WHERE 1=1';
  const params = [];

  // SQL Injection vulnerability: search uses string concatenation
  if (search) {
    query += ` AND (name LIKE '%${search}%' OR description LIKE '%${search}%' OR location LIKE '%${search}%')`;
  }
  if (min_price) { query += ' AND price_per_person >= ?'; params.push(Number(min_price)); }
  if (max_price) { query += ' AND price_per_person <= ?'; params.push(Number(max_price)); }
  query += ' ORDER BY rating DESC';

  try {
    res.json(queryAll(db, query, params));
  } catch (err) {
    // Verbose error disclosure — leaks SQL query and stack trace
    res.status(500).json({
      error: 'Database query failed',
      query: query,
      detail: err.message,
      stack: err.stack
    });
  }
});

// GET /api/destinations/:id
router.get('/:id', (req, res) => {
  const db = req.app.locals.db;
  const dest = queryOne(db, 'SELECT * FROM destinations WHERE id = ?', [req.params.id]);
  if (!dest) return res.status(404).json({ error: 'Destination not found.' });
  res.json(dest);
});

// POST /api/destinations/:id/reviews — add a review (XSS vulnerable)
router.post('/:id/reviews', (req, res) => {
  const db = req.app.locals.db;
  const { reviewer_name, comment, rating } = req.body;

  if (!comment) {
    return res.status(400).json({ error: 'Comment is required.' });
  }

  const dest = queryOne(db, 'SELECT * FROM destinations WHERE id = ?', [req.params.id]);
  if (!dest) return res.status(404).json({ error: 'Destination not found.' });

  // Stored XSS: no sanitization on reviewer_name or comment
  runSql(db,
    'INSERT INTO reviews (destination_id, reviewer_name, comment, rating) VALUES (?, ?, ?, ?)',
    [req.params.id, reviewer_name || 'Anonymous', comment, rating || 5]
  );

  res.status(201).json({ message: 'Review added!', review: { reviewer_name: reviewer_name || 'Anonymous', comment, rating: rating || 5 } });
});

// GET /api/destinations/:id/reviews — get reviews (renders unsanitized HTML)
router.get('/:id/reviews', (req, res) => {
  const db = req.app.locals.db;
  const reviews = queryAll(db,
    'SELECT * FROM reviews WHERE destination_id = ? ORDER BY created_at DESC',
    [req.params.id]
  );
  res.json(reviews);
});

module.exports = router;
