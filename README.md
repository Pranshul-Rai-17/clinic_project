# Dr. Pramod Kumar Rai — Urology Clinic

A bilingual clinic website with online appointment requests, private status tracking and an admin dashboard.

**Live site:** https://drpkraiclinic.netlify.app

![Admin dashboard showing appointment counts and today's appointments](docs/screenshots/dashboard.jpg)

<table>
  <tr>
    <th width="33%">Request an appointment</th>
    <th width="33%">Check its status</th>
    <th width="33%">In Hindi</th>
  </tr>
  <tr>
    <td><img src="docs/screenshots/booking.jpg" alt="Booking form on a phone"></td>
    <td><img src="docs/screenshots/tracking.jpg" alt="Tracking page showing a confirmed appointment"></td>
    <td><img src="docs/screenshots/hindi.jpg" alt="Home page in Hindi on a phone"></td>
  </tr>
</table>

![Home page on a computer](docs/screenshots/home.jpg)

*Patients shown are made up.*

## Why I built it

My father is a urologist in Bhilai, India. His clinic ran entirely on walk-ins, so he never knew how many
patients would come or when he would be free. This site lets patients request an appointment, and shows him
his day in one place.

## What it does

**For patients**
- Browse the clinic's services, timings and FAQ in English or Hindi
- Request an appointment for a date and time slot
- Check its status through a private link, without creating an account

**For the clinic**
- See today's appointments and how many are pending, confirmed, completed or cancelled
- Search by name or phone, and filter by date and status
- Confirm, complete, cancel or reactivate appointments
- Replace a patient's tracking link, which stops the old one working

## Built with

| Part | Technology |
|---|---|
| Frontend | React 18, Vite, Tailwind CSS, React Router, React Hook Form, Framer Motion |
| Backend | Node.js, Express 5, Mongoose |
| Database | MongoDB Atlas |
| Bot protection | Cloudflare Turnstile |
| Hosting | Netlify (frontend), Render (backend) |

## How it fits together

```
Browser ──> Netlify ──────────────> Render ─────────> MongoDB Atlas
            website, and /api       Express API       appointments, admins,
            forwarded and signed                      sessions
```

The website and `/api` share one address, so the admin cookie stays first-party and no CORS setup is needed.

## Decisions worth explaining

- **Duplicate bookings are stopped by the database.** A partial unique index allows one active booking per
  phone number, date and session. Checking first and saving second could let two simultaneous requests through.
  Cancelled bookings are left out of the index, so cancelling frees the session.
- **The API only accepts requests forwarded by the website.** Netlify signs each one, and the backend checks
  the signature before doing any other work.
- **Tracking links are treated like passwords.** Each holds a random 256-bit secret, and only its hash is
  stored. The page shows the status, date and time, never the patient's details.
- **Admin sessions live on the server.** Login uses bcrypt, `HttpOnly` cookies, CSRF tokens and rate limits.
- **The proxy count was measured, not guessed.** Rate limits need the visitor's real address, and there turned
  out to be five proxy hops between the visitor and the server.
- **Dates follow India's calendar**, whatever the server's time zone.

## Run it locally

You need Node.js 24, a MongoDB database (6.0 or later) and a free
[Cloudflare Turnstile](https://developers.cloudflare.com/turnstile/) widget that allows `localhost`.

**1. Install**

```bash
npm install
cd backend
npm install
```

**2. Add your settings.** Copy `.env.example` to `.env` in both the main folder and `backend/`, then fill in:

| File | Setting | Value |
|---|---|---|
| `.env` | `VITE_TURNSTILE_SITE_KEY` | Your Turnstile site key |
| `backend/.env` | `NODE_ENV` | `development` |
| `backend/.env` | `MONGO_URI` | Your database address, including a database name |
| `backend/.env` | `SESSION_SECRET` | At least 32 random characters |
| `backend/.env` | `TURNSTILE_SECRET_KEY` | Your Turnstile secret key |
| `backend/.env` | `TURNSTILE_ALLOWED_HOSTNAMES` | `localhost` |

Never commit a `.env` file.

**3. Start the backend**, from `backend/`:

```bash
npm run dev
```

**4. Start the website**, from the main folder in a second terminal. It opens at http://localhost:5173:

```bash
npm run dev
```

**5. Prepare the database**, once for each new database, from `backend/`. The first command creates an admin
for `/admin`. The second turns on duplicate-booking protection, which is not added automatically:

```bash
npm run create-admin
npm run index:bookings -- --apply
```

## Tests

From `backend/`. These use made-up data and never connect to a database:

```bash
npm run test:dates
npm run test:booking-index
npm run test:booking-repair
npm run test:admin-api
```

`test:auth` and `test:sessions` use the database in `MONGO_URI` and delete what they create. Run them only
against a development database.

## Deployment

Netlify builds the website using `netlify.toml`, and Render runs `backend/`. Both deploy from `main`.
`backend/.env.example` lists the production settings. Set `TRUST_PROXY` to the number of proxies in front of
the server: 5 for this setup. Measure it again if the hosting changes.

## What's next

- OTP verification of the patient's phone number

## Project structure

```
src/
  pages/          public pages, and the dashboard in admin/
  components/     shared interface parts
  data/           clinic details, and English and Hindi text
backend/
  controllers/    booking, tracking and login
  middleware/     signature check, login check, CSRF, rate limits
  models/         appointments and admins
  utils/          booking rules, dates, tracking links
  scripts/        setup commands and tests
```

## Use of this code

This is a real clinic's website. Please don't reuse the doctor's name, photo or clinic details.
