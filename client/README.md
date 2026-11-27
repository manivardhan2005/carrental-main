# ⚡ Velocity Frontend Client

The frontend client for **Velocity**, a modern peer-to-peer car rental platform. Engineered with **React 19**, **Vite**, **Tailwind CSS v4**, and **Motion** for high-performance visual polish, smooth route transitions, and responsive mobile-first layouts.

---

## 🛠️ Frontend Tech Stack

* **Core Framework:** React 19.1.0 with Concurrent Mode & modern Hooks
* **Build Tooling:** Vite 7 with Fast HMR and Rollup production bundling
* **Styling Engine:** Tailwind CSS v4 with dynamic utility classes
* **Animations:** Motion (Framer Motion 12.x) for smooth micro-interactions and staggered list reveals
* **Client Routing:** React Router v7 with nested route layouts
* **HTTP Client:** Axios with global base URL and Bearer token interception
* **Feedback & Toasts:** React Hot Toast for non-intrusive status messaging

---

## 📂 Source Code Structure

```plaintext
client/src/
├── assets/             # Brand logos, icons, vehicle mockups, and static assets
├── components/         # Reusable presentation components
│   ├── Banner.jsx      # Promotional call-to-action banner
│   ├── CarCard.jsx     # Vehicle display card with pricing and specs
│   ├── FeaturedSection.jsx # Curated vehicle recommendations
│   ├── Footer.jsx      # Global navigation footer
│   ├── Header.jsx      # Hero landing with quick search widget
│   ├── Loader.jsx      # SVG pulse and skeleton loading indicator
│   ├── Login.jsx       # Modal auth dialog (Sign In / Register toggle)
│   ├── Navbar.jsx      # Dynamic navigation with auth-aware actions
│   ├── Newsletter.jsx  # Marketing subscription input
│   ├── Testimonial.jsx # Social proof and customer reviews
│   └── owner/          # Fleet management component suite
│       ├── NavbarOwner.jsx # Owner workspace top navigation
│       ├── Sidebar.jsx     # Owner navigation sidebar
│       └── Title.jsx       # Standardized page headers
├── context/
│   └── AppContext.jsx  # Global React Context for auth state, vehicle cache, and date selection
├── pages/              # Primary application views
│   ├── CarDetails.jsx  # Vehicle specification & dynamic reservation calculator
│   ├── Cars.jsx        # Vehicle inventory catalog with category pills and search
│   ├── Home.jsx        # Landing page
│   ├── MyBookings.jsx  # Renter reservation management, cancellation, and receipt generator
│   └── owner/          # Fleet owner dashboard
│       ├── AddCar.jsx         # Multi-part vehicle listing form with ImageKit upload
│       ├── Dashboard.jsx      # Fleet metrics, monthly revenue, and recent booking feeds
│       ├── Layout.jsx         # Nested owner layout wrapper
│       ├── ManageBookings.jsx # Reservation approval/rejection lifecycle management
│       └── ManageCars.jsx     # Fleet availability toggling and vehicle de-listing
├── App.jsx             # Route definitions and global layout orchestration
├── index.css           # Global styles and Tailwind CSS v4 directives
└── main.jsx            # React root mount point and Context Provider wrapping
```

---

## 🔑 Key Frontend Architecture & Features

### 1. Centralized State (`AppContext`)
* Manages user session state with automatic token retrieval from `localStorage`.
* Global Axios request interceptor injects `Authorization: Bearer <token>` on all outbound requests.
* Graceful `401 Unauthorized` handling that automatically flushes invalid sessions and cleans up state.

### 2. Live Dynamic Price Calculator
* Located in `CarDetails.jsx`: automatically recalculates rental duration, daily rates, and standard 5% platform service fees in real-time as users select pickup and return dates.
* Strict date validation constraints prevent negative day calculations or past dates.

### 3. Responsive Fleet Catalog & Filter Engine
* Multi-dimensional filtering in `Cars.jsx`:
  * Category quick-filter pills (`All`, `SUV`, `Sedan`, `Luxury`, `Electric`).
  * Real-time keyword search across brand, model, features, and city location.
  * Server-side date-availability verification for filtered date ranges.

### 4. Self-Service Booking & Invoice Engine
* In `MyBookings.jsx`:
  * Direct Stripe checkout continuation for pending payments.
  * Booking cancellation triggering automatic refund workflows.
  * Native browser-based receipt printing formatted cleanly for invoices.

---

## 🚀 Development & Build Scripts

```bash
# Install dependencies
npm install

# Start Vite local development server (HMR enabled)
npm run dev

# Compile production-optimized static bundle
npm run build

# Preview production build locally
npm run preview

# Run ESLint validation
npm run lint
```
