# 🌍 WanderLust — Travel Booking Web Application

A full-stack travel booking web application built for the **"Build It, Break It, Fix It"** cybersecurity hackathon.

## Quick Start

```bash
# Install dependencies
npm install

# Seed the database (creates fresh DB with sample data)
npm run seed

# Start the server
npm start
```

Then open **http://localhost:3000** in your browser.

## Test Credentials

| Role  | Email                      | Password     |
|-------|----------------------------|--------------|
| Admin | admin@travelbooking.local  | admin123     |
| User  | john@example.com           | password123  |
| User  | jane@example.com           | password123  |

## Promo Codes

| Code       | Discount | Max Uses | Expires    |
|------------|----------|----------|------------|
| WELCOME20  | 20%      | 100      | 2027-12-31 |
| SUMMER10   | 10%      | 50       | 2027-08-31 |
| VIP50      | 50%      | 1        | 2027-06-30 |

## Tech Stack

- **Backend:** Node.js + Express
- **Database:** SQLite (sql.js — pure JavaScript, no native deps)
- **Auth:** JWT (jsonwebtoken)
- **Frontend:** Vanilla HTML/CSS/JS
- **Password Hashing:** bcryptjs

## Project Structure

```
travel-booking/
├── server.js              # Express app entry point
├── seed.js                # Standalone seed script
├── db/init.js             # Database schema + seed data
├── middleware/auth.js      # JWT auth middleware
├── routes/
│   ├── auth.js            # Signup/Login
│   ├── destinations.js    # Browse + search + reviews
│   ├── bookings.js        # CRUD bookings
│   ├── promo.js           # Promo code validation
│   └── admin.js           # Admin-only routes
└── public/                # Frontend files
    ├── index.html         # Landing page
    ├── login.html / signup.html
    ├── destination.html   # Detail + reviews
    ├── booking.html       # Booking flow
    ├── my-bookings.html   # User bookings
    └── admin.html         # Admin dashboard
```

## API Endpoints

| Method | Endpoint                       | Auth Required |
|--------|--------------------------------|---------------|
| POST   | /api/signup                    | No            |
| POST   | /api/login                     | No            |
| GET    | /api/destinations              | No            |
| GET    | /api/destinations/:id          | No            |
| GET    | /api/destinations/:id/reviews  | No            |
| POST   | /api/destinations/:id/reviews  | No            |
| POST   | /api/bookings                  | Yes (user)    |
| GET    | /api/bookings/my               | Yes (user)    |
| GET    | /api/bookings/:id              | Yes           |
| PUT    | /api/bookings/:id              | Yes           |
| DELETE | /api/bookings/:id              | Yes           |
| POST   | /api/promo/apply               | Yes (user)    |
| GET    | /api/admin/bookings            | Yes (admin)   |
| GET    | /api/admin/stats               | Yes (admin)   |
| PUT    | /api/admin/destinations/:id    | Yes (admin)   |
| GET    | /api/users                     | No            |
| GET    | /api/debug/config              | No            |
| GET    | /.env                          | No            |

## Hosting

### Option 1: Railway (Recommended)
```bash
# Install Railway CLI
npm install -g @railway/cli

# Login and deploy
railway login
railway init
railway up
```

### Option 2: Render
1. Push code to GitHub
2. Go to [render.com](https://render.com) → New Web Service
3. Connect your GitHub repo
4. Set build command: `npm install && npm run seed`
5. Set start command: `npm start`

### Option 3: Any VPS (DigitalOcean, AWS EC2, etc.)
```bash
# On your server
git clone <your-repo-url>
cd travel-booking
npm install
npm run seed
PORT=80 npm start
```

### Option 4: Ngrok (Quick temporary hosting)
```bash
# Install ngrok, then:
npm start &
ngrok http 3000
```
This gives you a public URL instantly for demos.

> **Note:** SQLite stores data in a local file. On platforms with ephemeral filesystems (Render free tier), the DB resets on each deploy. For persistence, use the seed script or switch to PostgreSQL.
