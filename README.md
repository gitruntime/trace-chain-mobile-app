# TraceChain Mobile App

A Progressive Web App (PWA) for field operatives to perform real-time supply chain operations -- scanning containers via QR codes, verifying individual meters, tracking trip progress, and recording checkpoint data using device camera and GPS.

Built with **React 18**, **Vite**, and **html5-qrcode** for native camera access.

---

## Table of Contents

- [Features](#features)
- [App Flow](#app-flow)
- [Pages](#pages)
- [Tech Stack](#tech-stack)
- [QR Code Validation](#qr-code-validation)
- [Project Structure](#project-structure)
- [Setup and Installation](#setup-and-installation)
- [Configuration](#configuration)
- [Build and Deployment](#build-and-deployment)

---

## Features

- **Camera QR scanning** -- real-time rear-camera scanning for container and meter QR codes using html5-qrcode
- **GPS location capture** -- automatic geolocation at each scan, used for checkpoint matching
- **Continuous meter verification** -- camera stays active for back-to-back meter scanning within a container
- **Live progress tracking** -- real-time progress bars for meter verification and trip completion
- **Trip monitoring** -- view active trips, checkpoint timelines, and verification summaries
- **Smart QR validation** -- validates TraceChain QR formats and rejects non-system codes
- **Dark/Light theme** -- persistent theme toggle across all screens
- **PWA installable** -- add to home screen with offline manifest support
- **HTTPS enforced** -- required for camera and GPS access on mobile browsers
- **Manual fallback** -- type codes manually when QR labels are damaged or unreadable

---

## App Flow

```
Login Screen
    |
    v
Home Dashboard -----> Quick Stats (Active Trips, Meters, Boxes, Containers, Seals, Alerts)
    |                     |
    |                     v
    |               Active Trip Cards (route, truck, progress bar)
    |
    +----> Scan Container
    |          |
    |          v
    |     Select Location (dropdown or GPS auto-detect)
    |          |
    |          v
    |     Camera QR Scan (or manual entry)
    |          |
    |          v
    |     Scan Result (trip link, checkpoint match, meter count)
    |          |
    |          v
    |     Verify Meters (continuous scan, progress bar, completion state)
    |
    +----> Trips List (filterable: Active, Planned, Completed, All)
    |          |
    |          v
    |     Trip Detail
    |          |
    |          +----> Checkpoint Timeline (visual step tracker)
    |          +----> Verification Summary (per-checkpoint progress)
    |          +----> Container List
    |          +----> Scan at Checkpoint (action button)
    |
    +----> Profile (user info, theme toggle, logout)
```

---

## Pages

| Page             | Path                        | Description                                           |
|------------------|-----------------------------|-------------------------------------------------------|
| Login            | `/login`                    | JWT authentication with demo account quick-access     |
| Home             | `/home`                     | Dashboard with stats, quick actions, active trips     |
| Container Scan   | `/scan`                     | Location select, camera QR scan, scan result          |
| Meter Verify     | `/scan/:scanId/verify`      | Continuous meter scanning with live progress           |
| Trips            | `/trips`                    | Filterable trip list with status badges               |
| Trip Detail      | `/trips/:id`                | Full trip info, checkpoint timeline, verification     |
| Profile          | `/profile`                  | User info, theme toggle, session management           |

### Navigation

- **Top Bar** -- TraceChain branding and theme toggle
- **Bottom Nav** -- 4 tabs: Home, Trips, Scan, Profile
- All routes are protected; unauthenticated access redirects to Login

---

## Tech Stack

| Layer          | Technology                    |
|----------------|-------------------------------|
| Framework      | React 18                      |
| Build Tool     | Vite 5                        |
| Routing        | React Router DOM 6            |
| QR Scanner     | html5-qrcode 2.3              |
| GPS            | Browser Geolocation API       |
| HTTPS (Dev)    | @vitejs/plugin-basic-ssl      |
| Styling        | Custom CSS (no frameworks)    |
| HTTP Client    | Fetch API                     |

---

## QR Code Validation

The mobile app recognizes multiple QR code formats to handle both development and production scenarios:

| Format                     | Type       | Example                    |
|----------------------------|------------|----------------------------|
| `TC-CONT-XXX`             | Container  | TC-CONT-001                |
| `TC-TRK-XXX`              | Truck      | TC-TRK-001                 |
| `TC-MTR-XXX`              | Meter      | TC-MTR-001                 |
| `CONT-XXX`                | Container  | CONT-001                   |
| `TRK-XXX`                 | Truck      | TRK-001                    |
| `MTR-XXX`, `BOX-XXX`      | Meter/Box  | MTR-001, BOX-001           |
| `tracechain-cnt-XXX`      | Container  | tracechain-cnt-abc123      |
| `tracechain-trk-XXX`      | Truck      | tracechain-trk-abc123      |
| `tracechain-mtr-XXX`      | Meter      | tracechain-mtr-abc123      |
| UUID format               | Generic    | 550e8400-e29b-41d4-...     |
| JSON with `type` field     | Parsed     | `{"type":"container",...}`  |
| `tracechain://` protocol  | Parsed     | tracechain://container/id  |

Type-specific validation per page:
- **Container Scan page** -- accepts container and truck QRs, rejects meter QRs
- **Meter Verify page** -- accepts only meter QRs, rejects container and truck QRs

---

## Project Structure

```
mobile/
  index.html                 -- Entry HTML
  package.json               -- Dependencies and scripts
  vite.config.js             -- Vite config (HTTPS, port 5175)
  public/
    manifest.json            -- PWA manifest for installability
  src/
    main.jsx                 -- React DOM render entry
    App.jsx                  -- Router, auth guard, theme/toast providers, bottom nav
    api.js                   -- API service (JWT auth, all endpoint methods)
    qrValidator.js           -- QR code format parser and validator
    index.css                -- Global styles, theme variables, mobile-optimized layout
    pages/
      Login.jsx              -- Login form with demo account buttons
      Home.jsx               -- Stats dashboard, quick actions, active trip cards
      ContainerScan.jsx      -- Location select, camera scan, result, meter handoff
      MeterVerify.jsx        -- Continuous meter scanning, progress, completion state
      Trips.jsx              -- Trip list with status filters
      TripDetail.jsx         -- Trip info, checkpoint timeline, verification summary
      Profile.jsx            -- User card, theme toggle, logout
```

---

## Setup and Installation

### Prerequisites
- Node.js 18+
- npm or yarn
- HTTPS required for camera access on mobile devices (handled automatically in development via `@vitejs/plugin-basic-ssl`)

### Install and Run

```bash
# Clone repository
git clone https://github.com/gitruntime/trace-chain-mobile-app.git
cd trace-chain-mobile-app

# Install dependencies
npm install

# Start development server (HTTPS on port 5175)
npm run dev
```

The app will be available at `https://localhost:5175`.

To access from a mobile device on the same network:
```
https://<your-local-ip>:5175
```

Accept the self-signed certificate warning in the mobile browser.

---

## Configuration

| Variable        | Description                      | Default  |
|-----------------|----------------------------------|----------|
| `VITE_API_URL`  | Backend API base URL             | `/api`   |

Set this at build time or in a `.env` file:

```
VITE_API_URL=https://tracechain-api-dapc.onrender.com/api
```

---

## Build and Deployment

### Production Build

```bash
# Build with production API URL
VITE_API_URL=https://your-api-url.com/api npm run build
```

This generates a `dist/` folder with static files.

### Deployment

Upload the contents of `dist/` to any static hosting provider (Hostinger, Netlify, Vercel, etc.).

For SPA routing, configure the server to serve `index.html` for all routes:

Example `.htaccess` for Apache/Hostinger:
```apache
RewriteEngine On
RewriteBase /
RewriteRule ^index\.html$ - [L]
RewriteCond %{REQUEST_FILENAME} !-f
RewriteCond %{REQUEST_FILENAME} !-d
RewriteRule . /index.html [L]
```

---

## Test Credentials

| Username          | Password       | Role                  | Best For                    |
|-------------------|----------------|-----------------------|-----------------------------|
| `factory_user`    | `factory123`   | factory_operator      | Meter packing operations    |
| `checkpoint_user` | `checkpoint123`| checkpoint_operator   | Container scanning at field |
| `admin`           | `admin123`     | super_admin           | Full access testing         |

---

## Related Repositories

- [TraceChain Backend API](https://github.com/gitruntime/trace-chain-backend) -- FastAPI backend
- [TraceChain Admin Panel](https://github.com/gitruntime/trace-chain-admin) -- Admin dashboard SPA

---

## License

This project was built for the Instinct Hackathon 2026.
