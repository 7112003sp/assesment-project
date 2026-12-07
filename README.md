# Sweety – Blood Glucose Tracker

A clean full-stack web application where a diabetes patient can sign up, log in, record up to 4 blood glucose readings per day, and view **Daily**, **Month-to-date**, and **Monthly (previous month)** reports.

Built with **Node.js + Express**, **PostgreSQL**, and **React (Vite)**.

---

## Project Structure

```text
sweety/
├── server/
│   ├── sql/schema.sql             # PostgreSQL tables & constraints
│   ├── src/
│   │   ├── app.js                 # Express app setup
│   │   ├── index.js               # Server entry point
│   │   ├── db.js                  # pg connection pool
│   │   ├── middleware/auth.js     # JWT authentication middleware
│   │   ├── routes/
│   │   │   ├── auth.js            # Register, login, /me
│   │   │   ├── readings.js        # CRUD + pagination + validation
│   │   │   └── reports.js         # Daily, month-to-date, previous month reports
│   │   ├── utils/
│   │   │   ├── validation.js      # Pure validation helpers
│   │   │   └── reports.js         # Date range & summary math helpers
│   │   └── seed.js                # Demo user + sample readings
│   ├── tests/
│   │   ├── validation.test.js     # Unit tests (validation & reports)
│   │   └── api.test.js            # Integration tests (Supertest + PostgreSQL)
│   └── .env.example
└── client/
    ├── src/
    │   ├── App.jsx                # Auth state & dashboard layout
    │   ├── api.js                 # Fetch wrapper with JWT header
    │   └── components/
    │       ├── AuthForm.jsx       # Login / Sign up form
    │       ├── ReadingForm.jsx    # Add / Edit reading with validation
    │       ├── ReadingsList.jsx   # Readings table with Edit, Delete, Pagination
    │       └── ReportsPanel.jsx   # Date picker + 3 report cards
    └── .env.example
```

---

## Prerequisites

- **Node.js** (v18+ recommended)
- **PostgreSQL** (running locally on port `5432`)

---

## 1. Install Dependencies

```bash
# Backend
cd server
npm install

# Frontend
cd ../client
npm install
```

---

## 2. Database Setup

1. Create the main database and test database:

```bash
createdb sweety
createdb sweety_test
```

2. Apply the schema to both databases:

```bash
psql -d sweety -f server/sql/schema.sql
psql -d sweety_test -f server/sql/schema.sql
```

3. Configure environment variables:

```bash
cp server/.env.example server/.env
```

Update `DATABASE_URL`, `TEST_DATABASE_URL`, and `JWT_SECRET` in `server/.env` if your PostgreSQL username/password differs.

4. Seed demo data (creates `demo@sweety.app` / `password123` with sample readings across the current and previous month):

```bash
cd server
npm run seed
```

---

## 3. Run the App

Open two terminals:

**Terminal 1 – Backend API (runs on http://localhost:5001):**
```bash
cd server
npm run dev
```

**Terminal 2 – React Frontend (runs on http://localhost:5173):**
```bash
cd client
npm run dev
```

Open **http://localhost:5173** in your browser. You can register a new account or click **Fill Demo** (`demo@sweety.app` / `password123`).

---

## 4. Run Tests

```bash
cd server
npm test
```

The test suite includes:
- **Unit tests** (`tests/validation.test.js`): glucose value bounds (40–600 whole numbers), future date check, date range calculations (including Jan → Dec rollover), and average rounding to 1 decimal.
- **Integration tests** (`tests/api.test.js`): bcrypt password hashing, user isolation, duplicate slot check, max 4 readings/day enforcement, full CRUD, and reports accuracy.

---

## API Summary

- `POST /api/auth/register` – Register with name, email, password
- `POST /api/auth/login` – Log in and receive a JWT
- `GET /api/auth/me` – Get currently logged-in user
- `GET /api/readings?page=1&limit=10` – List logged-in user's readings (paginated)
- `POST /api/readings` – Add a reading (enforces all validation rules)
- `PUT /api/readings/:id` – Update a reading owned by the user
- `DELETE /api/readings/:id` – Delete a reading owned by the user
- `GET /api/reports?date=YYYY-MM-DD` – Get Daily, Month-to-date, and Monthly (previous month) summaries

---

## Notes

### Assumptions
- **Dates without timezones:** Readings are stored as PostgreSQL `DATE` values and serialized via `TO_CHAR(reading_date, 'YYYY-MM-DD')` so dates never shift across timezones.
- **"Today" check:** The server compares reading dates against the server's local `YYYY-MM-DD` date rather than UTC midnight.
- **Port 5001:** The API uses port `5001` by default instead of `5000` to avoid conflicts with macOS AirPlay Receiver.
- **Database constraints:** In addition to Express/UI validation, PostgreSQL enforces `CHECK (value BETWEEN 40 AND 600)`, `CHECK (slot IN (...))`, and `UNIQUE (user_id, reading_date, slot)`.

### What I Would Improve With More Time
- Add a trend line chart (e.g., Recharts) to visualize glucose spikes over the month.
- Add React Testing Library tests for `ReadingForm` and `ReportsPanel`.
- Add a date filter / CSV export on the readings table so patients can easily share logs with their doctor.
- Pass the user's IANA timezone from the browser when validating "future date" for users traveling across timezones.
