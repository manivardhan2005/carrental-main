# ⚙️ Velocity Backend REST API

The backend REST API service for **Velocity**, a distributed peer-to-peer car rental platform. Built with **Express 5**, **Node.js 20**, and **MongoDB Atlas**, featuring ACID-compliant booking transactions, ImageKit asset transformations, and Stripe payment integration.

---

## 🛠️ Backend Tech Stack

* **Runtime:** Node.js 20 (LTS)
* **Framework:** Express 5.1.0 with modern asynchronous request pipeline
* **Database & ODM:** MongoDB Atlas with Mongoose 8.x
* **Security & Auth:** JSON Web Tokens (signed with 7-day expiration), bcrypt, `express-rate-limit`, CORS
* **Media & Storage:** ImageKit Node SDK with automatic WebP conversion and Multer disk buffering
* **Payments:** Stripe SDK for session creation and payment verification
* **Testing:** Vitest 5.x with in-memory execution

---

## 📂 Backend Architecture

```plaintext
server/
├── configs/
│   ├── db.js             # Mongoose connection pool to MongoDB Atlas
│   └── imageKit.js       # ImageKit CDN SDK initialization
├── controllers/
│   ├── bookingController.js # ACID booking transactions, availability, and Stripe checkout
│   ├── ownerController.js   # Fleet inventory management, car creation, and analytics
│   └── userController.js    # Authentication, registration, and user profiles
├── middleware/
│   ├── auth.js           # JWT Bearer token cryptographic verification
│   └── multer.js         # Multipart file upload buffering
├── models/
│   ├── Booking.js        # Reservation schema with compound indexes
│   ├── Car.js            # Vehicle schema with text search and location indexing
│   └── User.js           # User schema with RBAC roles (user / owner)
├── routes/
│   ├── bookingRoutes.js  # Endpoints for reservations, payments, and cancellations
│   ├── ownerRoutes.js    # Endpoints for vehicle management and owner dashboards
│   └── userRoutes.js     # Endpoints for auth and catalog browsing
├── scripts/
│   └── seed.js           # Database seeder for demo accounts and sample fleet
├── tests/
│   ├── auth.test.js      # Unit tests for JWT signing, verification, and password hashing
│   └── booking.test.js   # Unit tests for overlap algorithms, conflict rejection, and RBAC
├── Dockerfile            # Container definition for containerized backend
└── server.js             # Express application initialization, rate limiting, and route mounting
```

---

## 🔒 Security & Concurrency Design

### 1. ACID Transaction Engine (`session.withTransaction`)
To eliminate the classic Time-of-Check to Time-of-Use (TOCTOU) race condition during concurrent reservations:
1. Opens a dedicated `mongoose.startSession()`.
2. Executes a session-scoped query for overlapping non-cancelled bookings on the target vehicle.
3. If an overlap is detected, the transaction aborts with an atomic `409 Conflict`.
4. If available, writes the booking record within the same transaction session.

### 2. Rate Limiting & Auth Integrity
* Rate-limiting applied via `express-rate-limit` on `/api/user/*` (100 requests per 15-minute window) to prevent brute-force attacks.
* Cryptographic signature verification with `jwt.verify` prevents token forgery.
* Automatic cleanup of uploaded temporary files (`fs.unlinkSync`) prevents disk exhaustion.

---

## 🧪 Testing & Seeding

```bash
# Run automated Vitest test suite
npm test

# Seed database with demo accounts and sample vehicle inventory
npm run seed

# Start server with Nodemon (Hot reload)
npm run server

# Start server in production mode
npm start
```
