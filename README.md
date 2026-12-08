# SwiftParcel — Courier Booking & Tracking System

**Course:** ITUE301: Advanced Web Development Frameworks (Set A)  
**Tech Stack:** React (Vite) · Express.js · MongoDB & Mongoose · JWT · bcrypt · `node-cache` · Node.js `EventEmitter`

---

## 1. Project Structure

```text
├── backend/
│   ├── config/db.js
│   ├── events/parcelEvents.js
│   ├── listeners/notificationListener.js
│   ├── middleware/
│   │   ├── authGuard.js
│   │   ├── authorize.js
│   │   ├── errorHandler.js
│   │   ├── notFound.js
│   │   ├── requestLogger.js
│   │   └── validateParcel.js
│   ├── models/
│   │   ├── Customer.js
│   │   ├── Hub.js
│   │   └── Parcel.js
│   ├── routes/
│   │   ├── authRoutes.js
│   │   ├── hubRoutes.js
│   │   └── parcelRoutes.js
│   ├── utils/cache.js
│   ├── .env.example
│   ├── package.json
│   ├── seed.js
│   └── server.js
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── NavBar.jsx
│   │   │   ├── ParcelCard.jsx
│   │   │   └── ProtectedRoute.jsx
│   │   ├── context/AuthContext.jsx
│   │   ├── pages/
│   │   │   ├── AgentPanel.jsx
│   │   │   ├── BookParcelPage.jsx
│   │   │   ├── LoginPage.jsx
│   │   │   └── MyParcelsPage.jsx
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── .env.example
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
└── README.md
```

---

## 2. MongoDB Setup

1. Start a local MongoDB instance on port `27017` (or create a free cluster on MongoDB Atlas).
2. Copy `backend/.env.example` to `backend/.env` and set `MONGO_URI`, `JWT_SECRET`, and `PORT`:
   ```env
   MONGO_URI=mongodb://localhost:27017/swiftparcel
   JWT_SECRET=your_jwt_secret_here
   PORT=5000
   ```
3. Seed the database with initial hubs (including 1 non-operational hub) and sample customer/agent accounts:
   ```bash
   cd backend
   npm run seed
   ```
   - **Sample Customer:** `customer@swiftparcel.in` / `Customer@123`
   - **Sample Agent:** `agent@swiftparcel.in` / `Agent@123`

---

## 3. Running the Application

### Backend
```bash
cd backend
npm install
npm start        # or: node server.js
```
The API server starts on `http://localhost:5000` (or the `PORT` specified in `backend/.env`).

### Frontend
1. Copy `frontend/.env.example` to `frontend/.env`:
   ```env
   VITE_API_URL=http://localhost:5000
   ```
2. Install dependencies and start the Vite dev server:
   ```bash
   cd frontend
   npm install
   npm run dev
   ```
   To create a production build:
   ```bash
   npm run build
   ```

---

## 4. Task 2 — Lazy Loading & Bundle Size Evidence

`AgentPanel` is loaded dynamically using `React.lazy(() => import('./pages/AgentPanel'))` wrapped in `<Suspense fallback={...}>`.

| Build Mode | Main JS Bundle (`index-*.js`) | Main Gzip Size | Lazy Chunk (`AgentPanel-*.js`) |
| --- | --- | --- | --- |
| Before Lazy Loading (Eager Import) | `176.86 kB` | `57.48 kB` | None (bundled in main) |
| After Lazy Loading (`React.lazy`) | `180.87 kB` | `58.55 kB` | `4.03 kB` (`1.65 kB` gzip) |

*(Vite splits `AgentPanel` into a separate `dist/assets/AgentPanel-C9GEGTei.js` chunk that is downloaded only when `/agent` is visited.)*

---

## 5. Task 3 — Richardson Maturity Model

This API reaches **Level 2** of the Richardson Maturity Model because it exposes distinct resource URIs (`/api/v1/auth`, `/api/v1/hubs`, `/api/v1/parcels`) and uses proper HTTP verbs (`GET`, `POST`, `PATCH`) together with semantically accurate HTTP status codes (`200`, `201`, `400`, `401`, `403`, `404`, `409`, `500`). It does not implement Level 3 HATEOAS hypermedia links in response payloads.

---

## 6. Task 5(b) — Cache Response-Time Evidence (`GET /api/v1/hubs`)

Measured 3 `X-Cache: MISS` and 3 `X-Cache: HIT` response times against MongoDB Atlas:

| Request # | `X-Cache: MISS` (ms) | `X-Cache: HIT` (ms) |
| --- | --- | --- |
| 1 | `49 ms` | `16 ms` |
| 2 | `176 ms` | `10 ms` |
| 3 | `102 ms` | `20 ms` |
| **Average** | **`109 ms`** | **`15.33 ms`** |

**Interpretation:** Cache hits are significantly faster than cache misses because `node-cache` serves the serialized hub list directly from in-process RAM, avoiding network round-trips and database query execution in MongoDB.

---

## 7. Task 5(d) — Scaling Analysis (3 Load-Balanced Instances)

Running 3 backend instances behind a load balancer breaks both `node-cache` and the in-process `EventEmitter` because each instance maintains isolated local memory. With `node-cache`, invalidating `hubs:all` on Instance A during `PATCH /hubs/:id` leaves stale hub data cached on Instances B and C until their 60-second TTL expires, and an in-process `EventEmitter` only triggers listeners on the specific instance that handled `POST /parcels` (losing queued work if that process restarts). To maintain **stateless service design**, replace `node-cache` with a shared distributed cache such as **Redis**, and replace the in-process `EventEmitter` with a durable external message broker or job queue such as **RabbitMQ**, **Redis Pub/Sub**, or **BullMQ**.
