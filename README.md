# StayScape — Full-Stack Airbnb Clone (MERN)

A full-stack, production-structured property rental and booking platform built with **React, Vite, Tailwind CSS, Node.js, Express, MongoDB, Mongoose, JWT, Cloudinary, and Leaflet/OpenStreetMap**.

## Core Features

1. **Authentication & Security**
   - Password hashing with `bcryptjs` (12 salt rounds) and JWT bearer authentication (`jsonwebtoken`).
   - Role-based authorization (`guest`, `host`, `admin`) and strict resource ownership validation.
   - Express input validation (`express-validator`), `helmet` security headers, CORS, and API rate limiting.
2. **Property Discovery, Search & Filtering**
   - Home page with category strip, featured stays, popular destinations, and responsive property cards.
   - Explore page with keyword search, date-range availability filtering, guest/bedroom filters, price range, property type, amenities multi-select, sorting, and pagination.
   - Interactive **Leaflet + OpenStreetMap** map with price-pill markers and clickable stay previews.
3. **Booking Engine & Concurrency Safety**
   - Real-time availability checking and blocked-date range calendar (`react-datepicker`).
   - Strictly **server-side pricing** calculation (nightly rate, cleaning fee, 12% service fee).
   - **Atomic per-property booking lock** (`Property.bookingLock` via `findOneAndUpdate`) preventing overlapping and simultaneous double bookings.
   - Guest trip history and booking cancellation flow.
4. **Verified Reviews & Ratings**
   - Star ratings + 6 sub-rating categories (`cleanliness`, `accuracy`, `communication`, `location`, `checkIn`, `value`).
   - Reviews restricted strictly to eligible **completed** bookings (`403 Forbidden` otherwise, `409 Conflict` on duplicate reviews).
   - Automatic MongoDB aggregation recalculation of `ratingAverage` and `reviewCount`.
5. **Host Dashboard & Image Uploads**
   - Portfolio KPIs (total properties, bookings, pending requests, total net revenue) + 6-month revenue chart.
   - Create, edit, and delete listings with interactive map coordinate picking.
   - Multi-image upload (`multer`) with **Cloudinary** cloud storage when configured, or safe local `/uploads` fallback in development.
   - Approve/decline pending booking requests and mark confirmed stays as completed.

---

## Project Structure

```text
Airbnb/
├── client/                  # React + Vite + Tailwind CSS frontend
│   ├── src/
│   │   ├── components/      # Navbar, Footer, PropertyCard, BookingWidget, PropertyMap, ReviewSection, FilterModal, ListingFormModal
│   │   ├── context/         # AuthContext, ToastContext
│   │   ├── hooks/           # useDebounce
│   │   ├── layouts/         # MainLayout
│   │   ├── pages/           # Home, Explore, PropertyDetails, Login, Register, Wishlist, Trips, Profile, HostDashboard
│   │   ├── services/        # Axios API client & endpoint wrappers
│   │   └── utils/           # Currency, date, and image URL formatters
│   └── vercel.json          # Vercel SPA rewrite configuration
├── server/                  # Node.js + Express + Mongoose REST API
│   ├── config/              # MongoDB connection (with dev in-memory fallback) & Cloudinary setup
│   ├── controllers/         # authController, propertyController, bookingController, reviewController, hostController
│   ├── middleware/          # JWT auth/RBAC, multer upload, centralized errorHandler
│   ├── models/              # User, Property, Booking, Review
│   ├── routes/              # authRoutes, propertyRoutes, bookingRoutes, reviewRoutes, hostRoutes
│   ├── services/            # bookingService (concurrency lock + server-side pricing)
│   ├── tests/               # Vitest + Supertest integration tests
│   ├── utils/               # AppError, asyncHandler, seedData, seed CLI
│   ├── validators/          # express-validator schemas
│   └── server.js
└── render.yaml              # Render deployment blueprint
```

---

## Environment Variables

### Backend (`server/.env`)

Copy `server/.env.example` to `server/.env`:

```env
PORT=5000
NODE_ENV=development
MONGO_URI=mongodb://127.0.0.1:27017/stayscape_airbnb
USE_IN_MEMORY_DB=true
AUTO_SEED=true
JWT_SECRET=replace_with_a_strong_64_char_random_secret
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173

# Optional Cloudinary credentials (falls back to local server/uploads when omitted)
CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=
```

### Frontend (`client/.env`)

Copy `client/.env.example` to `client/.env`:

```env
VITE_API_URL=/api
VITE_SERVER_ORIGIN=http://localhost:5000
VITE_GOOGLE_MAPS_API_KEY=
```

---

## Running Locally

### 1. Install Dependencies

```bash
cd server && npm install
cd ../client && npm install
```

### 2. Start Backend & Frontend

In terminal 1 (Backend on port 5000):

```bash
cd server
npm run dev
```

*(When `USE_IN_MEMORY_DB=true` and no external MongoDB is running, the backend starts a local `mongodb-memory-server` instance and seeds 10 properties, demo accounts, sample bookings, and reviews automatically.)*

In terminal 2 (Frontend on port 5173):

```bash
cd client
npm run dev
```

### 3. Demo Credentials

- **Guest:** `guest@stayscape.dev` / `Password123!`
- **Host:** `host@stayscape.dev` / `Password123!`

### 4. Run Automated Tests & Production Build

```bash
# Backend integration tests (Vitest + Supertest + MongoDB Memory Server)
cd server && npm test

# Frontend production build
cd client && npm run build
```

---

## Deployment Guide

1. **Database (MongoDB Atlas):** Create a free M0 cluster, whitelist Render outbound IPs (or `0.0.0.0/0`), and copy the SRV connection string into `MONGO_URI`.
2. **Backend (Render):** Connect the repository, use `render.yaml` (root directory `server`), and set `MONGO_URI`, `JWT_SECRET`, `CLIENT_URL`, and optional `CLOUDINARY_*` environment variables.
3. **Frontend (Vercel):** Import the repository with root directory `client`, set `VITE_API_URL=https://<your-render-service>.onrender.com/api` and `VITE_SERVER_ORIGIN=https://<your-render-service>.onrender.com`, and deploy (`client/vercel.json` handles SPA routing).
