# Library Book Management System (Supabase PostgreSQL)

Full-stack Library Management System for Backend Development CIA practical.

**Database:** Supabase PostgreSQL (no MongoDB / Mongoose)

## Technology Stack

| Layer    | Technology                                      |
|----------|-------------------------------------------------|
| Backend  | Node.js, Express.js, @supabase/supabase-js      |
| Auth     | bcryptjs + jsonwebtoken (JWT)                   |
| Database | Supabase PostgreSQL                             |
| Frontend | React (Vite), Axios, React Router, react-toastify |
| Testing  | Postman collection + environment                |


## Row Level Security (RLS)

The schema enables RLS on `users`, `books`, and `borrowings` and denies all access to `anon` and `authenticated` roles.

Your Express backend uses the **service_role** key, which **bypasses RLS**. This means:
- Direct browser/client access with the anon key cannot read or write tables.
- All data access must go through the Express API.

The `borrow_book` and `return_book` functions are `SECURITY DEFINER` so they can update rows even when RLS is on.

## Project Structure

```
library-management-system/
├── backend/
│   ├── config/supabase.js
│   ├── controllers/
│   ├── middleware/
│   ├── routes/
│   ├── scripts/seedAdmin.js
│   ├── server.js
│   ├── package.json
│   └── .env.example
├── frontend/
│   ├── src/
│   ├── package.json
│   └── .env.example
├── database/
│   ├── schema.sql          ← run this in Supabase SQL Editor
│   └── seed.sql            ← optional sample books
├── postman/
│   ├── Library-Management-API.postman_collection.json
│   └── Library-Management-Local.postman_environment.json
├── README.md
└── .gitignore
```

---

## 1. Supabase Project Setup

You already have a project named **library-management**.

### Where to find credentials

1. Open [https://supabase.com/dashboard](https://supabase.com/dashboard)
2. Select your project **library-management**
3. Go to **Project Settings** (gear icon) → **API**
4. Copy:
   - **Project URL** → `SUPABASE_URL`
   - **service_role** key (under Project API keys) → `SUPABASE_SERVICE_ROLE_KEY`  
     ⚠️ This key is **secret**. Never put it in the frontend or commit it.

### Run the schema

1. In Supabase Dashboard → **SQL Editor** → **New query**
2. Open `database/schema.sql` from this project
3. Paste the entire contents and click **Run**
4. (Optional) Run `database/seed.sql` for sample books

This creates tables: `users`, `books`, `borrowings` plus safe `borrow_book` and `return_book` PostgreSQL functions (with row locking to prevent race conditions).

---

## 2. Backend Setup

```bash
cd backend
npm install
cp .env.example .env
```

Edit `backend/.env`:

```env
PORT=5000
NODE_ENV=development

SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...

JWT_SECRET=any_long_random_secret_string
JWT_EXPIRES_IN=7d

ADMIN_EMAIL=admin@library.com
ADMIN_PASSWORD=Admin@123456
ADMIN_NAME=Library Admin

FRONTEND_URL=http://localhost:5173
```

### Create Admin account

```bash
npm run seed-admin
```

Default credentials:

| Field    | Value             |
|----------|-------------------|
| Email    | admin@library.com |
| Password | Admin@123456      |
| Role     | admin             |

### Start backend

```bash
npm start
# or: npm run dev
```

API: `http://localhost:5000`  
Health: `GET http://localhost:5000/api/health`

---

## 3. Frontend Setup

```bash
cd frontend
npm install
npm run dev
```

App: `http://localhost:5173`

---

## 4. API Endpoints

### Authentication

| Method | Endpoint            | Access  | Notes                          |
|--------|---------------------|---------|--------------------------------|
| POST   | /api/auth/register  | Public  | Always creates **student**     |
| POST   | /api/auth/login     | Public  | Returns JWT                    |
| GET    | /api/auth/me        | Private | Current user (no password)     |

### Books

| Method | Endpoint                      | Access | Notes                |
|--------|-------------------------------|--------|----------------------|
| GET    | /api/books                    | Public | search, category, available |
| GET    | /api/books/:id                | Public |                      |
| POST   | /api/books                    | Admin  |                      |
| PUT    | /api/books/:id                | Admin  |                      |
| PATCH  | /api/books/:id/availability   | Admin  | body: available_copies |
| DELETE | /api/books/:id                | Admin  |                      |

### Borrowings

| Method | Endpoint                      | Access        | Notes                          |
|--------|-------------------------------|---------------|--------------------------------|
| POST   | /api/borrowings               | Student/Admin | body: `{ "bookId": "uuid" }`   |
| GET    | /api/borrowings/my            | Private       | Own history                    |
| GET    | /api/borrowings               | Admin         | All records                    |
| PATCH  | /api/borrowings/:id/return    | Private       | Borrower or Admin              |

**Auth header:** `Authorization: Bearer <token>`

---

## 5. Postman

1. Import `postman/Library-Management-API.postman_collection.json`
2. Import `postman/Library-Management-Local.postman_environment.json`
3. Select the environment
4. Recommended order:
   - Health
   - Register Student → token auto-saved
   - Login Admin → adminToken auto-saved
   - Invalid Login (401)
   - Missing JWT / Invalid JWT (401)
   - Create Book (Admin) → bookId saved
   - Student Create Book (403)
   - Get All Books / Get by ID
   - Update Book / Availability
   - Borrow Book → borrowingId saved
   - My Borrowings
   - All Borrowings (Admin)
   - Student All Borrowings (403)
   - Return Book
   - Duplicate Return (400)
   - Delete Book (after return)

---

## 6. Security Summary (for examiner)

- Public registration **hardcodes** `role = 'student'`. Role from body is ignored.
- Admin created **only** via `npm run seed-admin`.
- Passwords hashed with **bcryptjs** (salt rounds 10). Stored as `password_hash`.
- JWT signed with `JWT_SECRET`; verified in middleware.
- `password_hash` is **never** returned in any response.
- Admin-only routes return **403** for students.
- Missing/invalid token → **401**.
- Borrow/return use PostgreSQL functions with `FOR UPDATE` row locks to prevent concurrent over-borrowing and double-return.

---

## 7. Practical Demonstration Guide

### Part A – Backend (Postman)

1. Start backend (`cd backend && npm start`).
2. Import Postman collection + environment.
3. Show Health → 200.
4. Register student → response shows `role: "student"`.
5. Login admin (seed credentials) → `role: "admin"`, token received.
6. Create book as Admin → 201.
7. Create book as Student → **403**.
8. Borrow book → available_copies decreases.
9. Return book → status `returned`, copies increase.
10. Return again → **400** already returned.
11. Request without token → **401**.

### Part B – Frontend

1. `cd frontend && npm run dev`
2. Register / login as student → Dashboard, browse, borrow, return.
3. Logout → Login as Admin → Add/Edit/Delete books → All Borrowings.

---

## Troubleshooting

| Issue | Fix |
|-------|-----|
| Missing SUPABASE_URL / key | Check backend/.env |
| relation "users" does not exist | Run `database/schema.sql` in SQL Editor |
| JWT errors | Set JWT_SECRET in .env |
| CORS | FRONTEND_URL matches your Vite port (5173) |
| Borrow fails | Ensure schema functions `borrow_book` / `return_book` were created |
| service_role key wrong | Use **service_role** (not anon) from Project Settings → API |

---

## Notes

- No MongoDB, Mongoose, or MongoDB Atlas dependencies remain.
- Live database testing requires your own Supabase credentials; this package does not include any real keys.
- Frontend and backend field names use PostgreSQL style (`available_copies`, `borrowed_at`, `id` as UUID).
