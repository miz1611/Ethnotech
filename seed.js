// Standalone seed script — run with: npm run seed
const fs = require('fs');
const path = require('path');

const DB_PATH = path.join(__dirname, 'travel_booking.db');

// Delete existing DB to force fresh seed
if (fs.existsSync(DB_PATH)) {
  fs.unlinkSync(DB_PATH);
  console.log('Removed existing database.');
}

// Import and run initialization (which seeds on empty DB)
const { initializeDatabase } = require('./db/init');
initializeDatabase().then(() => {
  console.log('Seed complete!');
  process.exit(0);
}).catch(err => {
  console.error('Seed failed:', err);
  process.exit(1);
});
