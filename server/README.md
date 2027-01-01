# DriveFleet Backend API

RESTful Express.js backend powering the DriveFleet car rental platform.

## Technology Stack

- Node.js & Express.js
- MongoDB Atlas & Mongoose (with persistent local fallback when `MONGODB_URI` is unset)
- JSON Web Token (JWT) stored in HTTPOnly cookies
- bcrypt.js password hashing
- CORS with credentials & CSRF origin protection

## Environment Variables

```env
PORT=3000
MONGODB_URI=
JWT_SECRET=
CLIENT_URL=
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
```

## API Routes

### Authentication
- `GET /api/auth/config` — Public client config (`googleEnabled`, `googleOAuthFlowEnabled`, `googleClientId`, `redirectUri`, `storageMode`)
- `GET /api/auth/url` — Mint single-use PKCE + browser-bound CSRF state cookie and return Google OAuth 2.0 authorization URL
- `GET /auth/callback` (and `/auth/callback/`) — Validate state, exchange authorization code with `GOOGLE_CLIENT_SECRET`, verify Google `id_token`, link/create account by verified email, and issue HTTPOnly JWT cookie
- `POST /api/auth/register` — Register a new user account with password validation
- `POST /api/auth/login` — Authenticate and set HTTPOnly JWT cookie
- `POST /api/auth/google` — Verify Google ID token directly and issue HTTPOnly JWT cookie
- `POST /api/auth/logout` — Clear authentication cookie
- `GET /api/auth/me` — Return the currently authenticated user

### Cars
- `GET /api/cars` — List cars with optional `search`, `type`, `availability`, `sort`, and `limit` query parameters
- `GET /api/cars/my-cars` — List vehicles owned by the authenticated user
- `GET /api/cars/:id` — Fetch a single vehicle by ID
- `POST /api/cars` — Create a new vehicle listing (authenticated)
- `PATCH /api/cars/:id` — Update an owned vehicle listing (authenticated owner only)
- `DELETE /api/cars/:id` — Delete an owned vehicle and mark active bookings cancelled (authenticated owner only)

### Bookings
- `GET /api/bookings/my-bookings` — Return bookings belonging to the authenticated user
- `POST /api/bookings` — Create a booking with conflict check and `$inc` booking counter update
- `PATCH /api/bookings/:id` — Cancel booking (customer) or update status (vehicle owner)
- `DELETE /api/bookings/:id` — Remove a booking record (booking owner only)

### Users
- `GET /api/users/me` — Fetch authenticated profile
- `PATCH /api/users/me` — Update authenticated profile (`name`, `photoURL`)

## Security Features

- Passwords hashed with `bcryptjs` (cost factor 12)
- JWT issued in `HttpOnly; Secure; SameSite=None; Partitioned` cookies
- Server-side ownership checks derived strictly from verified JWT identity
- Escaped `$regex` search queries to prevent ReDoS/NoSQL injection
- URL scheme sanitization on image and avatar URLs
- CSRF validation (`X-Requested-With` / `Origin` host matching) on state-changing routes
