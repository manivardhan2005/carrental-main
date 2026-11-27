# 🚗 Velocity - Modern Full-Stack Car Rental Platform

[![React 19](https://img.shields.io/badge/React-19.1.0-blue.svg)](https://react.dev/)
[![Node.js](https://img.shields.io/badge/Node.js-20.x-green.svg)](https://nodejs.org/)
[![Express](https://img.shields.io/badge/Express-5.1.0-lightgrey.svg)](https://expressjs.com/)
[![MongoDB](https://img.shields.io/badge/MongoDB-Atlas-brightgreen.svg)](https://www.mongodb.com/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-v4-38B2AC.svg)](https://tailwindcss.com/)
[![Docker](https://img.shields.io/badge/Docker-Ready-2496ED.svg)](https://www.docker.com/)
[![Vitest](https://img.shields.io/badge/Tests-11%20Passed-brightgreen.svg)](https://vitest.dev/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

> A production-grade, peer-to-peer car rental platform engineered with **React 19, Node.js, Express 5, MongoDB Atlas, and Stripe**. Built with ACID-compliant booking transactions, ImageKit asset optimization pipelines, and containerized deployment.

🔗 **Live Production Demo:** [https://carrental-zeta-nine.vercel.app/](https://carrental-zeta-nine.vercel.app/)

---

## 📑 Sub-Module Documentation
* 🖥️ **[Frontend Client Architecture (`client/README.md`)](./client/README.md)** — React 19, Tailwind CSS v4, Motion, and state management.
* ⚙️ **[Backend API Architecture (`server/README.md`)](./server/README.md)** — Express 5 REST API, ACID transactions, and Vitest test suites.

---

## 📌 System Architecture

### 1. High-Level System Architecture
```mermaid
flowchart TD
    subgraph Client["Frontend Client (React 19 + Vite + Tailwind v4)"]
        UI[Renter Discovery & Search UI]
        OwnerDash[Fleet Owner Portal & Analytics]
        StripeCheckout[Stripe Payment Integration]
        PrintEngine[Printable Invoice Engine]
    end

    subgraph Security["API Security Layer"]
        RateLimit[Express IP Rate Limiting]
        JWTAuth[Bearer Token Auth Verification]
        Cors[CORS Policy & Centralized Error Handler]
    end

    subgraph Server["Backend Application (Express 5.x)"]
        BookingEngine[Concurrency-Safe Booking Engine]
        CarService[Vehicle Inventory & Availability]
        StripeService[Payment Gateway & Session Handler]
        FileService[Multer Disk Buffering & Temp File GC]
    end

    subgraph External["External Services & Storage"]
        Mongo[(MongoDB Atlas Database\nCompound & Text Indexes)]
        ImageKit[ImageKit CDN\nWebP Auto-Transform & Resizing]
        StripeAPI[Stripe Payment Gateway]
    end

    Client -->|REST API over HTTPS| Security
    Security --> Server
    Server -->|Mongoose Queries| Mongo
    Server -->|Asset Optimization| ImageKit
    Server -->|Checkout Sessions| StripeAPI
```

---

### 2. ACID Booking & Concurrency Lifecycle
```mermaid
sequenceDiagram
    autonumber
    actor Renter as Renter / Client
    participant API as Express API Server
    participant DB as MongoDB Atlas Session
    participant Stripe as Stripe Gateway

    Renter->>API: POST /api/booking/create (carId, dates, paymentMethod)
    API->>API: Validate dates (picked >= today, returned >= picked)
    API->>DB: startSession() & session.startTransaction()
    API->>DB: findOne({ car, status != 'cancelled', overlap: true }).session(session)
    
    alt Overlap Detected (Double-Booking Conflict)
        DB-->>API: Conflicting reservation found
        API->>DB: abortTransaction()
        API-->>Renter: 409 Conflict: Vehicle already reserved
    else Car Available
        DB-->>API: No overlap confirmed
        API->>DB: Booking.create([bookingData], { session })
        API->>DB: commitTransaction()
        
        alt Payment via Stripe
            API->>Stripe: checkout.sessions.create(amount, bookingRef)
            Stripe-->>API: session.url
            API-->>Renter: 201 Created (checkoutUrl)
            Renter->>Stripe: Complete payment
            Stripe-->>Renter: Redirect to /my-bookings?payment_success=true
        else Pay on Pickup
            API-->>Renter: 201 Created (Reservation Confirmed)
        end
    end
```

---

### 3. Entity-Relationship Diagram (ERD)
```mermaid
erDiagram
    USER ||--o{ CAR : owns
    USER ||--o{ BOOKING : places
    CAR ||--o{ BOOKING : contains

    USER {
        ObjectId _id PK
        string name
        string email UK
        string password "hashed with bcrypt"
        string role "user | owner"
        string image
        date createdAt
    }

    CAR {
        ObjectId _id PK
        ObjectId owner FK
        string brand
        string model
        string category "Sedan | SUV | Luxury | Electric"
        number year
        number pricePerDay
        string location "Indexed"
        string image "ImageKit WebP URL"
        boolean isAvailable
    }

    BOOKING {
        ObjectId _id PK
        ObjectId car FK
        ObjectId user FK
        ObjectId owner FK
        date pickupDate "Compound Indexed"
        date returnDate "Compound Indexed"
        string status "pending | confirmed | cancelled"
        string paymentStatus "pending | paid | refunded"
        string paymentMethod "card | cash_on_pickup"
        number price
        string transactionId
    }
```

---

## 💡 Key Engineering Highlights & Decisions

### 1. ACID Concurrency-Safe Booking Engine
* **Problem:** In rental systems, concurrent reservation attempts for the same vehicle create race conditions (Time-of-Check to Time-of-Use) that can cause double bookings.
* **Solution:** Wrapped the availability verification and reservation creation inside a **MongoDB Session Transaction** (`session.withTransaction`). Active overlap queries run within the transaction:
  $$\text{Overlap} \iff (\text{pickup}_{\text{existing}} \le \text{return}_{\text{new}}) \land (\text{return}_{\text{existing}} \ge \text{pickup}_{\text{new}})$$
  Concurrent requests conflicting with active reservations are aborted atomically and rejected with `409 Conflict`, guaranteeing inventory consistency across distributed requests.

### 2. High-Performance Database Indexing
* Configured MongoDB compound indexes tailored to primary read paths:
  * `{ car: 1, status: 1, pickupDate: 1, returnDate: 1 }` to accelerate date overlap scans.
  * `{ location: 1, isAvailable: 1 }` for fast city/region vehicle discovery.
  * Full-text compound search index across `brand`, `model`, `category`, and `location`.

### 3. Automated Asset Optimization Pipeline
* Integrated **ImageKit CDN** with on-the-fly transformations:
  * Automatic WebP format conversion for modern browsers.
  * Width constraint scaling (`1280px` for vehicle banners, `400px` for avatars).
  * Auto-compression to significantly reduce image download payloads without perceptual quality loss.
  * Guaranteed immediate garbage collection of temporary multipart files on disk via `fs.unlinkSync`.

### 4. Enterprise-Grade Security Practices
* **Expirable JWTs:** Signed with 7-day expiration windows replacing open-ended tokens.
* **Brute-Force Mitigation:** Configured `express-rate-limit` on authentication endpoints (`/api/user/*`).
* **Cryptographic Hashing:** Passwords securely hashed with salted `bcrypt` (work factor 10).
* **Strict Verification:** Upgraded authentication middleware from unverified decoding to cryptographic `jwt.verify`.

---

## ⚡ Quick Demo Credentials

For testing and reviewing both user roles without registering new accounts:

| Role | Email | Password | Access |
| :--- | :--- | :--- | :--- |
| **Fleet Owner / Admin** | `owner@carrental.com` | `OwnerPass@123` | Vehicle management, booking approvals, revenue metrics |
| **Standard Renter** | `renter@carrental.com` | `RenterPass@123` | Browsing fleet, reservation checkout, booking history |

> **Note:** Run `npm run seed` inside the `server/` directory to instantly populate the database with these demo accounts and initial vehicle inventory.

---

## 🛠️ Tech Stack & Tooling

* **Frontend:** React 19, Vite, Tailwind CSS v4, Motion (Framer Motion), React Router v7, React Hot Toast, Axios.
* **Backend:** Node.js 20, Express 5.x, Mongoose ODM, Stripe SDK, ImageKit Node SDK, Multer, bcrypt, JSON Web Tokens.
* **Database & Storage:** MongoDB Atlas, ImageKit CDN.
* **DevOps & QA:** Docker, Docker Compose, Vitest, Nginx, GitHub Actions CI Pipeline.

---

## 📋 REST API Reference

### User & Authentication (`/api/user`)
| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/register` | Public | Register new user account with hashed password |
| `POST` | `/login` | Public | Authenticate user and issue JWT |
| `GET` | `/data` | Bearer | Retrieve authenticated user profile |
| `GET` | `/cars` | Public | Retrieve all available vehicles |

### Reservation & Bookings (`/api/booking`)
| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/check-availability` | Public | Check car availability for date range & city |
| `POST` | `/create` | Bearer | Reserve vehicle with concurrency guard |
| `POST` | `/cancel` | Bearer | Cancel pending/confirmed booking (auto-refunds if paid) |
| `POST` | `/stripe-checkout` | Bearer | Create Stripe session or test-mode verification |
| `POST` | `/verify-payment` | Bearer | Verify and mark booking transaction as paid |
| `GET` | `/user` | Bearer | Fetch rental history for authenticated user |
| `GET` | `/owner` | Owner | Fetch all incoming reservations for fleet owner |
| `POST` | `/change-status` | Owner | Approve (`confirmed`) or reject (`cancelled`) booking |

### Fleet Owner Operations (`/api/owner`)
| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/change-role` | Bearer | Upgrade user role to vehicle owner |
| `POST` | `/add-car` | Owner | List vehicle with multipart image upload & CDN WebP optimization |
| `GET` | `/cars` | Owner | Retrieve vehicles listed by current owner |
| `POST` | `/toggle-car` | Owner | Toggle active availability of a vehicle |
| `POST` | `/delete-car` | Owner | Delist vehicle from inventory |
| `GET` | `/dashboard` | Owner | Aggregate metrics (total cars, bookings, monthly revenue) |

---

## 🚀 Local Development Setup

### Option 1: Native Installation

1. **Clone the repository:**
   ```bash
   git clone https://github.com/manivardhan2005/velocity-car-rental.git
   cd velocity-car-rental
   ```

2. **Configure Environment Variables:**

   **`server/.env`:**
   ```env
   PORT=3000
   MONGODB_URI=your_mongodb_connection_string
   JWT_SECRET=your_jwt_secret_key
   IMAGEKIT_PUBLIC_KEY=your_imagekit_public_key
   IMAGEKIT_PRIVATE_KEY=your_imagekit_private_key
   IMAGEKIT_URL_ENDPOINT=your_imagekit_endpoint
   STRIPE_SECRET_KEY=sk_test_your_stripe_secret_key
   ```

   **`client/.env`:**
   ```env
   VITE_BASE_URL=http://localhost:3000
   VITE_CURRENCY=$
   ```

3. **Install Dependencies & Start Services:**

   **Terminal 1 (Backend):**
   ```bash
   cd server
   npm install
   npm run seed    # (Optional) Seed demo accounts
   npm run server
   ```

   **Terminal 2 (Frontend):**
   ```bash
   cd client
   npm install
   npm run dev
   ```

4. Open [http://localhost:5173](http://localhost:5173) in your browser.

---

### Option 2: Docker Compose (Full Stack)

Run the entire stack (MongoDB + Express Backend + React Nginx Frontend) with a single command:

```bash
docker compose up --build
```

* **Frontend Web:** [http://localhost](http://localhost)
* **Backend REST API:** [http://localhost:3000](http://localhost:3000)
* **Health Endpoint:** [http://localhost:3000/health](http://localhost:3000/health)

---

## 🧪 Automated Testing

Execute the backend test suite using **Vitest**:

```bash
cd server
npm test
```

```text
 ✓ tests/booking.test.js (7 tests)
 ✓ tests/auth.test.js (4 tests)

 Test Files  2 passed (2)
      Tests  11 passed (11)
```

---

## 📄 License

Distributed under the MIT License. See `LICENSE` for more information.
