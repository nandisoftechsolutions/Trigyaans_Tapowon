import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import Navbar from '../components/Navbar.jsx';
import Footer from '../components/Footer.jsx';
import { createBooking } from '../lib/api.js';
import './Book.css';

/* -------------------------------------------------------------------------- */
/*  API BASE URL                                                              */
/* -------------------------------------------------------------------------- */
const API = (import.meta.env.VITE_API_URL || '/api').replace(/\/$/, '');

/* -------------------------------------------------------------------------- */
/*  STATIC DATA                                                               */
/* -------------------------------------------------------------------------- */
const trustPoints = [
  'Discuss your situation and goals',
  'Understand the Trigyojas method',
  'Honest fit assessment',
  'No obligation to enrol',
];

/* -------------------------------------------------------------------------- */
/*  VALIDATION HELPERS                                                        */
/* -------------------------------------------------------------------------- */
/**
 * Accepts digits, spaces, +, -, (, ) — but requires at least 8 digits total.
 * Mirrors the backend regex so client + server stay in sync.
 */
function isValidPhone(phone) {
  if (typeof phone !== 'string') return false;
  const trimmed = phone.trim();
  if (!/^[0-9+()\-\s]{8,20}$/.test(trimmed)) return false;
  const digits = trimmed.replace(/\D/g, '');
  return digits.length >= 8 && digits.length <= 15;
}

/* -------------------------------------------------------------------------- */
/*  RAZORPAY SCRIPT LOADER                                                    */
/* -------------------------------------------------------------------------- */
function loadRazorpayScript() {
  return new Promise((resolve) => {
    if (window.Razorpay) {
      resolve(true);
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

/* -------------------------------------------------------------------------- */
/*  COMPONENT                                                                 */
/* -------------------------------------------------------------------------- */
export default function Book() {
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    preferredTime: '',
    message: '',
    consent: false,
  });
  const [status, setStatus] = useState('idle'); // idle | loading | paying | success
  const [error, setError] = useState('');

  const update = (e) => {
    const { name, type, value, checked } = e.target;
    setForm((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));
  };

  /* ----------------------------------------------------------------------- */
  /*  PAYMENT VERIFICATION                                                  */
  /* ----------------------------------------------------------------------- */
  async function handlePaymentSuccess(response, bookingId) {
    try {
      const verifyRes = await fetch(`${API}/razorpay/verify`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          razorpay_order_id: response.razorpay_order_id,
          razorpay_payment_id: response.razorpay_payment_id,
          razorpay_signature: response.razorpay_signature,
          bookingId,
          customer: {
            name: form.name,
            email: form.email,
            phone: form.phone,
          },
        }),
      });

      const contentType = verifyRes.headers.get('content-type');
      if (!contentType || !contentType.includes('application/json')) {
        const text = await verifyRes.text();
        console.error('Non-JSON verify response:', text.slice(0, 300));
        throw new Error('Payment verification service unreachable.');
      }

      const data = await verifyRes.json();
      if (!verifyRes.ok || !data.success) {
        throw new Error(data.message || 'Payment verification failed');
      }

      setStatus('success');
    } catch (err) {
      console.error('Verify error:', err);
      setError(
        err.message || 'Payment verification failed. Please contact support.'
      );
      setStatus('idle');
    }
  }

  /* ----------------------------------------------------------------------- */
  /*  FORM SUBMIT — booking + payment                                        */
  /* ----------------------------------------------------------------------- */
  async function submit(e) {
    e.preventDefault();
    setError('');

    // ✅ Client-side validation (replaces the broken HTML pattern)
    if (!form.name.trim() || form.name.trim().length < 2) {
      setError('Please enter your full name.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }
    if (!isValidPhone(form.phone)) {
      setError(
        'Please enter a valid phone number (8–15 digits; may include +, -, (), and spaces).'
      );
      return;
    }
    if (!form.consent) {
      setError('Please provide consent to be contacted.');
      return;
    }

    // 1. Load Razorpay script
    const loaded = await loadRazorpayScript();
    if (!loaded) {
      setError(
        'Unable to load payment gateway. Please check your connection and try again.'
      );
      return;
    }

    setStatus('loading');

    try {
      // 2. Create booking in backend
      const booking = await createBooking({
        ...form,
        callType: '45-minute discovery call',
      });
      const bookingId =
        booking?._id || booking?.bookingId || booking?.id || '';

      // 3. Create Razorpay order
      const orderRes = await fetch(`${API}/razorpay/create-order`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amount: 19900,
          currency: 'INR',
          receipt: `bk_${bookingId || Date.now()}`,
          notes: {
            bookingId: String(bookingId),
            name: form.name,
            email: form.email,
            phone: form.phone,
          },
        }),
      });

      const orderContentType = orderRes.headers.get('content-type');
      if (
        !orderContentType ||
        !orderContentType.includes('application/json')
      ) {
        const text = await orderRes.text();
        console.error('Non-JSON order response:', text.slice(0, 300));
        throw new Error(
          orderRes.status === 404
            ? 'Payment service not reachable. Please try again shortly.'
            : 'Unexpected server response. Please try again.'
        );
      }

      const orderData = await orderRes.json();

      if (!orderRes.ok || !orderData.order_id) {
        throw new Error(orderData.message || 'Unable to create payment order');
      }

      // 4. Open Razorpay Checkout
      setStatus('paying');

      const options = {
        key: orderData.key_id,
        amount: orderData.amount,
        currency: orderData.currency,
        order_id: orderData.order_id,
        name: 'Trigyaans Tapowon',
        description: '45-minute discovery call',
        prefill: {
          name: form.name,
          email: form.email,
          contact: form.phone,
        },
        notes: {
          bookingId: String(bookingId),
        },
        theme: { color: '#d4af37' },
        handler: (response) => handlePaymentSuccess(response, bookingId),
        modal: {
          ondismiss: () => setStatus('idle'),
        },
      };

      const rzp = new window.Razorpay(options);

      rzp.on('payment.failed', (response) => {
        setError(
          response.error?.description ||
            'Payment failed. Please try again or use a different method.'
        );
        setStatus('idle');
      });

      rzp.open();
    } catch (err) {
      console.error('Submit error:', err);
      setError(err.message || 'Something went wrong. Please try again.');
      setStatus('idle');
    }
  }

  /* ----------------------------------------------------------------------- */
  /*  SUCCESS SCREEN                                                        */
  /* ----------------------------------------------------------------------- */
  if (status === 'success') {
    return (
      <>
        <Navbar />
        <main className="booking-page">
          <div className="container booking-container">
            <div
              className="success-panel"
              style={{
                maxWidth: 560,
                margin: '4rem auto',
                padding: '3rem 2rem',
              }}
            >
              <div className="success-icon">
                <i className="bi bi-check-lg" aria-hidden="true" />
              </div>
              <h3>Payment successful</h3>
              <p>
                Your discovery call payment has been received. The team will
                contact you shortly to arrange a time.
              </p>
              <Link to="/" className="btn-panel-cta">
                Return to home <i className="bi bi-arrow-up-right ms-2" />
              </Link>
            </div>
          </div>
        </main>
        <Footer />
      </>
    );
  }

  /* ----------------------------------------------------------------------- */
  /*  MAIN FORM                                                             */
  /* ----------------------------------------------------------------------- */
  const isBusy = status === 'loading' || status === 'paying';

  return (
    <>
      <Navbar />
      <main className="booking-page">
        <div className="container booking-container">
          <div className="row justify-content-center">
            <div className="col-lg-10">
              <Link to="/" className="booking-back">
                <i className="bi bi-arrow-left" aria-hidden="true" /> Back to
                home
              </Link>

              <div className="row g-0 booking-panel">
                {/* ============= LEFT SUMMARY ============= */}
                <div className="col-lg-5 booking-summary">
                  <div className="summary-orb" aria-hidden="true" />
                  <div className="eyebrow light">
                    <span /> PERSONAL DISCOVERY
                  </div>
                  <h1>
                    Your next step
                    <br />
                    <em>starts here.</em>
                  </h1>
                  <p className="summary-lead">
                    A one-to-one 45-minute discovery call with TharaSachin MMJ.
                  </p>
                  <div className="summary-price">
                    ₹199 <del>₹2,999</del>
                  </div>
                  <ul className="summary-list">
                    {trustPoints.map((point) => (
                      <li key={point}>
                        <i className="bi bi-check2" aria-hidden="true" />
                        {point}
                      </li>
                    ))}
                  </ul>
                  <small className="summary-note">
                    Secure payment processed by Razorpay.
                  </small>
                </div>

                {/* ============= RIGHT FORM ============= */}
                <div className="col-lg-7 booking-form-wrap">
                  <h2>Request your discovery call</h2>
                  <p className="booking-sub">
                    Share your details and proceed to secure payment.
                  </p>

                  <form onSubmit={submit} className="booking-form" noValidate>
                    {/* Full name */}
                    <label className="field">
                      <span className="field-label">Full name</span>
                      <input
                        name="name"
                        value={form.name}
                        onChange={update}
                        required
                        minLength={2}
                        maxLength={80}
                        placeholder="Your name"
                        autoComplete="name"
                        disabled={isBusy}
                      />
                    </label>

                    {/* Email + phone */}
                    <div className="row g-3">
                      <div className="col-md-6">
                        <label className="field">
                          <span className="field-label">Email address</span>
                          <input
                            type="email"
                            name="email"
                            value={form.email}
                            onChange={update}
                            required
                            maxLength={120}
                            placeholder="you@example.com"
                            autoComplete="email"
                            disabled={isBusy}
                          />
                        </label>
                      </div>
                      <div className="col-md-6">
                        <label className="field">
                          <span className="field-label">Phone number</span>
                          <input
                            type="tel"
                            name="phone"
                            value={form.phone}
                            onChange={update}
                            required
                            placeholder="+91 98765 43210"
                            autoComplete="tel"
                            disabled={isBusy}
                          />
                        </label>
                      </div>
                    </div>

                    {/* Preferred time */}
                    <label className="field">
                      <span className="field-label">
                        Preferred time to be contacted
                      </span>
                      <select
                        name="preferredTime"
                        value={form.preferredTime}
                        onChange={update}
                        disabled={isBusy}
                      >
                        <option value="">Select a preference</option>
                        <option>Morning</option>
                        <option>Afternoon</option>
                        <option>Evening</option>
                        <option>Flexible</option>
                      </select>
                    </label>

                    {/* Message */}
                    <label className="field">
                      <span className="field-label">
                        What would you like to discuss?{' '}
                        <span className="optional">(optional)</span>
                      </span>
                      <textarea
                        name="message"
                        value={form.message}
                        onChange={update}
                        rows={3}
                        maxLength={1000}
                        placeholder="Share only what you feel comfortable sharing."
                        disabled={isBusy}
                      />
                    </label>

                    {/* Consent */}
                    <label className="consent">
                      <input
                        type="checkbox"
                        name="consent"
                        checked={form.consent}
                        onChange={update}
                        required
                        disabled={isBusy}
                      />
                      <span>
                        I agree to be contacted about this discovery-call
                        enquiry and have read the privacy notice.
                      </span>
                    </label>

                    {/* Error */}
                    {error && (
                      <div className="form-error" role="alert">
                        <i
                          className="bi bi-exclamation-circle"
                          aria-hidden="true"
                        />
                        {error}
                      </div>
                    )}

                    {/* Submit */}
                    <button
                      className="btn-submit"
                      disabled={isBusy}
                      type="submit"
                    >
                      {status === 'loading' && (
                        <>
                          <span
                            className="spinner-border spinner-border-sm me-2"
                            role="status"
                            aria-hidden="true"
                          />
                          Preparing payment…
                        </>
                      )}
                      {status === 'paying' && (
                        <>
                          <span
                            className="spinner-border spinner-border-sm me-2"
                            role="status"
                            aria-hidden="true"
                          />
                          Waiting for payment…
                        </>
                      )}
                      {status === 'idle' && (
                        <>
                          Pay ₹199 &amp; book call
                          <i
                            className="bi bi-arrow-right ms-2"
                            aria-hidden="true"
                          />
                        </>
                      )}
                    </button>

                    <p className="form-note">
                      <i className="bi bi-lock" aria-hidden="true" />
                      Payment is securely processed by Razorpay. Your card
                      details are never stored on our servers.
                    </p>
                  </form>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}