
# Trigyaans Tapowon — MERN starter

A responsive Luxury Light landing website and MERN API starter for the Trigyaans Tapowon discovery-call funnel.

## Stack
- Frontend: React + Vite + React Router + Bootstrap 5 + custom CSS
- Backend: Node.js + Express
- Database: MongoDB + Mongoose
- Booking: discovery-call lead capture; Razorpay Payment Link can be configured later

## 1. Requirements
- Node.js 20+
- MongoDB local or MongoDB Atlas connection string

## 2. Setup

### Backend
```bash
cd server
cp .env.example .env
npm install
npm run dev
```

### Frontend
In a second terminal:
```bash
cd client
cp .env.example .env
npm install
npm run dev
```

Frontend: http://localhost:5173  
API health: http://localhost:5000/api/health

## 3. Configure later
- Set `MONGODB_URI` in `server/.env`.
- Set `VITE_API_URL` in `client/.env` if your API is hosted separately.
- Add the Razorpay Payment Link to `client/.env` as `VITE_RAZORPAY_PAYMENT_LINK`.
  The booking CTA automatically redirects to it when configured. Until then, the form stores a discovery-call enquiry and shows a confirmation screen.
- Replace the image URLs in `client/src/data/siteContent.js` with approved brand photography.
- Replace testimonial placeholders with verified, consented videos and quotes.

## 4. Important launch checklist
- Verify all claims, credentials, reviews, testimonials, pricing and offer terms with the business owner.
- Do not publish disease cure/reversal claims or imply that the programme replaces medical care.
- Use only real testimonials with written permission. Current testimonial video tiles are clearly marked placeholders.
- Add actual Privacy Policy, Terms and Refund Policy text reviewed for the business.
- Configure HTTPS, production CORS origin, rate limiting, spam protection, database backups and monitoring before launch.
- For a paid checkout, configure the official Razorpay Payment Link and verify payment status using Razorpay's dashboard/webhooks before marking any booking paid. A redirect alone is not proof of payment.

## 5. API
- `GET /api/health`
- `POST /api/bookings` — stores a discovery-call enquiry (not a confirmed paid booking)
