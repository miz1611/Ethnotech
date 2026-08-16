const initSqlJs = require('sql.js');
const bcrypt = require('bcryptjs');
const path = require('path');
const fs = require('fs');

const DB_PATH = path.join(__dirname, '..', 'travel_booking.db');

async function initializeDatabase() {
  const SQL = await initSqlJs();
  let db;

  // Load existing DB or create new one
  if (fs.existsSync(DB_PATH)) {
    const buffer = fs.readFileSync(DB_PATH);
    db = new SQL.Database(buffer);
  } else {
    db = new SQL.Database();
  }

  // Create tables
  db.run(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      role TEXT DEFAULT 'user',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);
  db.run(`
    CREATE TABLE IF NOT EXISTS destinations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      description TEXT,
      price_per_person REAL NOT NULL,
      available_slots INTEGER NOT NULL,
      image_url TEXT,
      location TEXT,
      rating REAL DEFAULT 4.5
    )
  `);
  db.run(`
    CREATE TABLE IF NOT EXISTS bookings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      destination_id INTEGER NOT NULL,
      check_in TEXT NOT NULL,
      check_out TEXT NOT NULL,
      travelers INTEGER NOT NULL,
      total_price REAL NOT NULL,
      promo_code TEXT,
      status TEXT DEFAULT 'pending',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id),
      FOREIGN KEY (destination_id) REFERENCES destinations(id)
    )
  `);
  db.run(`
    CREATE TABLE IF NOT EXISTS promo_codes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      code TEXT UNIQUE NOT NULL,
      discount_percent INTEGER NOT NULL,
      max_uses INTEGER NOT NULL,
      times_used INTEGER DEFAULT 0,
      expires_at TEXT NOT NULL
    )
  `);
  db.run(`
    CREATE TABLE IF NOT EXISTS reviews (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      destination_id INTEGER NOT NULL,
      reviewer_name TEXT DEFAULT 'Anonymous',
      comment TEXT NOT NULL,
      rating INTEGER DEFAULT 5,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (destination_id) REFERENCES destinations(id)
    )
  `);

  // Seed data only if tables are empty
  const res = db.exec('SELECT COUNT(*) as count FROM users');
  const userCount = res.length > 0 ? res[0].values[0][0] : 0;

  if (userCount === 0) {
    console.log('Seeding database...');

    const adminHash = bcrypt.hashSync('admin123', 10);
    const userHash = bcrypt.hashSync('password123', 10);

    db.run('INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)', ['Admin', 'admin@travelbooking.local', adminHash, 'admin']);
    db.run('INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)', ['John Doe', 'john@example.com', userHash, 'user']);
    db.run('INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)', ['Jane Smith', 'jane@example.com', userHash, 'user']);

    const dests = [
      ['Bali Paradise Retreat', 'Experience the enchanting beauty of Bali with its lush rice terraces, ancient temples, and pristine beaches. Enjoy world-class surfing, vibrant nightlife, and authentic Balinese cuisine in this tropical paradise.', 899.99, 25, 'https://images.unsplash.com/photo-1537996194471-e657df975ab4?w=800', 'Bali, Indonesia', 4.8],
      ['Santorini Sunset Escape', 'Discover the magic of Santorini with its iconic blue-domed churches, breathtaking caldera views, and stunning sunsets. Explore charming villages, savor Mediterranean cuisine, and relax on unique volcanic beaches.', 1299.99, 15, 'https://images.unsplash.com/photo-1613395877344-13d4a8e0d49e?w=800', 'Santorini, Greece', 4.9],
      ['Kyoto Cultural Journey', 'Immerse yourself in the timeless elegance of Kyoto. Visit ancient shrines and temples, stroll through bamboo groves, experience a traditional tea ceremony, and witness the beauty of cherry blossoms or autumn foliage.', 1099.99, 20, 'https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?w=800', 'Kyoto, Japan', 4.7],
      ['Machu Picchu Adventure', 'Trek to the legendary lost city of the Incas perched high in the Andes. Explore mysterious ruins, hike the iconic Inca Trail, and discover the rich history and culture of Peru in this once-in-a-lifetime adventure.', 1499.99, 12, 'https://images.unsplash.com/photo-1587595431973-160d0d94add1?w=800', 'Cusco, Peru', 4.9],
      ['Maldives Luxury Overwater', 'Indulge in the ultimate luxury experience in the Maldives. Stay in stunning overwater villas, snorkel in crystal-clear lagoons teeming with marine life, and enjoy world-class spa treatments on pristine private islands.', 2499.99, 8, 'https://images.unsplash.com/photo-1514282401047-d79a71a590e8?w=800', 'Maldives', 5.0],
      ['Swiss Alps Explorer', 'Conquer the majestic Swiss Alps with breathtaking mountain vistas, charming alpine villages, and thrilling outdoor adventures. Ski pristine slopes, ride scenic trains, and enjoy the finest Swiss chocolate and cheese.', 1799.99, 18, 'https://images.unsplash.com/photo-1531366936337-7c912a4589a7?w=800', 'Interlaken, Switzerland', 4.8]
    ];

    for (const d of dests) {
      db.run('INSERT INTO destinations (name, description, price_per_person, available_slots, image_url, location, rating) VALUES (?, ?, ?, ?, ?, ?, ?)', d);
    }

    db.run('INSERT INTO promo_codes (code, discount_percent, max_uses, times_used, expires_at) VALUES (?, ?, ?, ?, ?)', ['WELCOME20', 20, 100, 0, '2027-12-31']);
    db.run('INSERT INTO promo_codes (code, discount_percent, max_uses, times_used, expires_at) VALUES (?, ?, ?, ?, ?)', ['SUMMER10', 10, 50, 0, '2027-08-31']);
    db.run('INSERT INTO promo_codes (code, discount_percent, max_uses, times_used, expires_at) VALUES (?, ?, ?, ?, ?)', ['VIP50', 50, 1, 0, '2027-06-30']);

    console.log('Database seeded successfully!');
  }

  // Save to disk
  saveDb(db);

  return db;
}

function saveDb(db) {
  const data = db.export();
  const buffer = Buffer.from(data);
  fs.writeFileSync(DB_PATH, buffer);
}

// Helper: sql.js returns results differently — these helpers adapt to the route patterns
function queryAll(db, sql, params = []) {
  const stmt = db.prepare(sql);
  if (params.length) stmt.bind(params);
  const rows = [];
  while (stmt.step()) {
    rows.push(stmt.getAsObject());
  }
  stmt.free();
  return rows;
}

function queryOne(db, sql, params = []) {
  const rows = queryAll(db, sql, params);
  return rows.length > 0 ? rows[0] : null;
}

function runSql(db, sql, params = []) {
  db.run(sql, params);
  saveDb(db);
  const lastId = queryOne(db, 'SELECT last_insert_rowid() as id');
  return { lastInsertRowid: lastId ? lastId.id : 0 };
}

module.exports = { initializeDatabase, queryAll, queryOne, runSql, saveDb };
