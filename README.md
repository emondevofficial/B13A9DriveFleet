# DriveFleet — Premium Car Rental Platform

DriveFleet is a full-stack car rental web application built with React, Vite, Tailwind CSS, Express.js, Mongoose, MongoDB Atlas, and JWT HTTPOnly cookie authentication.

## Main Features

- **Fleet Discovery & Filtering**: Browse, search by vehicle name or city (escaped `$regex`), filter by body type (`SUV`, `Sedan`, `Hatchback`, `Luxury`, `Electric`, `Sports`) and availability, and sort by price or booking count.
- **Account Authentication & Protected Sessions**: Email/password registration and login with `bcryptjs` password hashing, Google Identity Services integration, HTTPOnly JWT session cookies, and refresh-safe protected routes.
- **Full Vehicle CRUD**: Authenticated owners can list new vehicles, view their added cars, update details and availability, and delete listings with custom confirmation modals and safe booking handling.
- **Booking System**: Reserve available vehicles with pickup date selection, chauffeur preference, and special notes. Server-side validation enforces availability, prevents duplicate bookings on the same date, and atomically increments `booking_count` via `$inc`.
- **Personal Bookings Dashboard**: Responsive table (desktop) and card layout (mobile) for tracking reservation status and cancelling active bookings.
- **Dual Theme & Responsive UI**: Deep navy default theme with a Light/Dark toggle, smooth Framer Motion page transitions, custom 404 page, error boundaries, and toast notifications.

## Technology Stack

- **Frontend**: React 19, Vite, React Router DOM, Tailwind CSS v4, Axios, React Hook Form, Framer Motion, React Hot Toast, Lucide React
- **Backend**: Node.js, Express.js, Mongoose, MongoDB Atlas, JSON Web Token (JWT), HTTPOnly Cookies, bcrypt.js, CORS, dotenv

## Installation & Local Setup

```bash
# Install dependencies
npm install

# Copy environment template
cp .env.example .env

# Run full-stack development server (Express + Vite on port 3000)
npm run dev

# Production build & start
npm run build
npm start
```

## Environment Variables

Configure these in `.env` (or in your hosting platform's environment settings):

```env
VITE_API_URL=
VITE_GOOGLE_CLIENT_ID=
PORT=3000
MONGODB_URI=
CLIENT_URL=
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
```

When `MONGODB_URI` is set, DriveFleet connects directly to MongoDB Atlas through Mongoose. When unset in local preview, it uses a persistent local JSON collection store (`data/drivefleet-store.json`) so all CRUD, authentication, and booking flows work immediately.

## Deployment

- **Frontend (Vercel)**: Deploy with `vercel.json` included for SPA route rewrites and set `VITE_API_URL` to your deployed backend URL.
- **Backend (Render)**: Run `npm run build` and `npm start` with `MONGODB_URI`, `JWT_SECRET`, `CLIENT_URL`, and optional Google OAuth variables configured.
