# Slot Booking Application

A full MERN-stack slot booking system for KineticAge's senior wellness and
mobility programs, with ACID-safe concurrency handling to prevent
double-booking.

## Stack

- **MongoDB** (Mongoose) — with multi-document transactions
- **Express.js** — modular routes/controllers/middleware
- **React** (Vite) + Tailwind CSS
- **Node.js**

## Project structure

```
kineticage/
├── backend/
│   ├── config/db.js              # Mongo connection
│   ├── models/                   # User, Service, Slot, Booking, Payment
│   ├── controllers/              # Business logic per resource
│   ├── routes/                   # Express routers
│   ├── middleware/               # JWT auth guard, central error handler
│   ├── utils/                    # token + slot-generation helpers
│   ├── seed/seed.js               # Seeds 5 KineticAge services + slots
│   └── server.js
└── frontend/
    └── src/
        ├── api/axios.js          # Axios instance + auth interceptor
        ├── context/AuthContext.jsx
        ├── components/           # Navbar, cards, ProtectedRoute
        └── pages/                 # Home, Services, SlotBooking, Login,
                                    # Register, BookingConfirmation, Dashboard
```

## Getting started



### 1. Backend

```bash
cd backend
cp .env.example .env      # edit MONGO_URI / JWT_SECRET if needed
npm install
npm run seed               # inserts KineticAge services + generates 3-day slots
npm run dev                 # starts API on http://localhost:5000
```

### 2. Frontend

```bash
cd frontend
cp .env.example .env      # points VITE_API_URL at the backend
npm install
npm run dev                 # starts app on http://localhost:5173
```

Register a new account in the app, browse Services, pick a slot in the
3-day window, choose Prepaid or COD, and confirm.

## How each requirement is met

| Requirement | Where |
|---|---|
| Slots for next 3 days | `utils/generateSlots.js` + `GET /api/slots` regenerates/serves a rolling 3-day window per service |
| KineticAge services | `seed/seed.js` — Senior Wellness Check-In, Mobility & Balance Training, Post-Surgery Physiotherapy, Chair Yoga, Home Safety Assessment |
| Login required to confirm booking | All `/api/bookings` and `/api/payments` routes sit behind `protect` middleware; on the frontend, `/book/:id/confirm` is wrapped in `ProtectedRoute`, which redirects to `/login` and returns the user to the same booking step afterward |
| Dashboard (upcoming/past) | `GET /api/bookings/me` splits by date/status; `Dashboard.jsx` renders tabs, supports cancel and "pay now" |
| Prepaid + COD | `Booking.paymentMethod` enum; `paymentController.js` mock-confirms prepaid payments; COD bookings are confirmed immediately with payment collected at the appointment |
| ACID / no double-booking | See below |

## How ACID is enforced (the core design decision)

Creating a booking touches three things that must move together: the
slot's booked-seat counter, a new `Booking` document, and a `Payment`
record. `bookingController.createBooking` wraps all of it in a MongoDB
session transaction:

```js
const session = await mongoose.startSession();
await session.withTransaction(async () => {
  const slot = await Slot.findOneAndUpdate(
    { _id: slotId, status: 'open', $expr: { $lt: ['$bookedCount', '$capacity'] } },
    { $inc: { bookedCount: 1 } },
    { new: true, session }
  );
  if (!slot) throw new Error('Slot no longer available');
  // ... create Booking + Payment inside the same session
});
```

- **Atomicity** — if the `Booking.create()` insert fails after the slot
  was incremented (e.g. a duplicate-booking unique-index violation),
  `withTransaction` aborts and the slot increment is rolled back
  automatically. Nothing is left half-done.
- **Consistency** — schema validation and unique indexes (e.g. one
  confirmed booking per user per slot) are enforced inside the
  transaction, so the database can never end up with a slot whose
  `bookedCount` disagrees with its actual bookings.
- **Isolation** — the capacity check and the increment happen in a
  *single* atomic `findOneAndUpdate` evaluated server-side. If two
  requests race for the last open seat, MongoDB serializes the
  document update: only one request's filter (`bookedCount < capacity`)
  still matches by the time it's evaluated, so the second reliably gets
  `null` back and is rejected with a 409. This is the actual mechanism
  that prevents overbooking — it holds even without the transaction
  wrapper, which is why the transaction is scoped around it rather than
  relying on a naive "read count, then write" pattern.
- **Durability** — once `commitTransaction` resolves, the writes are
  durable per MongoDB's write concern/journaling.

Cancellation (`cancelBooking`) uses the same pattern in reverse: flip the
booking to `CANCELLED` and `$inc` the slot's `bookedCount` by `-1`, both
inside one transaction.

## Notes / things to extend before production

- Payments use a mock gateway (`paymentController.js`) — swap in a real
  provider (Razorpay/Stripe) and verify signed webhooks instead of a
  client-triggered "confirm" call.
- Add rate limiting / input validation middleware (e.g. `express-validator`
  is already a dependency, just needs wiring into routes) for production
  hardening.
- Add an admin UI for managing services/slots; the API already has
  `POST /api/services` behind `adminOnly`.
