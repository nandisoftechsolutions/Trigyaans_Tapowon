import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import Navbar from '../components/Navbar.jsx';
import Footer from '../components/Footer.jsx';
import { createBooking } from '../lib/api.js';
import './Book.css';

const trustPoints = [
  'Discuss your situation and goals',
  'Understand the Trigyojas method',
  'Honest fit assessment',
  'No obligation to enrol',
];

export default function Book() {
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    preferredTime: '',
    message: '',
    consent: false,
  });
  const [status, setStatus] = useState('idle'); // idle | loading | success
  const [error, setError] = useState('');

  const paymentLink = (import.meta.env.VITE_RAZORPAY_PAYMENT_LINK || '').trim();

  const update = (e) => {
    const { name, type, value, checked } = e.target;
    setForm((prev) => ({ ...prev, [name]: type === 'checkbox' ? checked : value }));
  };

  async function submit(e) {
    e.preventDefault();
    setError('');
    setStatus('loading');

    try {
      await createBooking({ ...form, callType: '45-minute discovery call' });
      setStatus('success');
      if (paymentLink) {
        window.location.assign(paymentLink);
      }
    } catch (err) {
      setError(
        err.response?.data?.message ||
          'We could not submit your request. Please try again.'
      );
      setStatus('idle');
    }
  }

  return (
    <>
      <Navbar />

      <main className="booking-page">
        <div className="container booking-container">
          <div className="row justify-content-center">
            <div className="col-lg-10">

              {/* Back link */}
              <Link to="/" className="booking-back">
                <i className="bi bi-arrow-left" aria-hidden="true" />
                Back to home
              </Link>

              {/* Booking panel */}
              <div className="row g-0 booking-panel">

                {/* ================= SUMMARY / LEFT COLUMN ================= */}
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
                    Payment is collected through the official payment link once
                    configured.
                  </small>
                </div>

                {/* ================= FORM / RIGHT COLUMN ================= */}
                <div className="col-lg-7 booking-form-wrap">
                  <h2>Request your discovery call</h2>
                  <p className="booking-sub">
                    Share your details and the team can follow up about scheduling.
                  </p>

                  {status === 'success' ? (
                    <div className="success-panel">
                      <div className="success-icon">
                        <i className="bi bi-check-lg" aria-hidden="true" />
                      </div>
                      <h3>Request received</h3>
                      <p>
                        Your enquiry has been submitted. The team can contact you
                        to coordinate the call. This is not a payment confirmation
                        or a confirmed appointment.
                      </p>
                      <Link to="/" className="btn-panel-cta">
                        Return to home <i className="bi bi-arrow-up-right ms-2" />
                      </Link>
                    </div>
                  ) : (
                    <form onSubmit={submit} className="booking-form" noValidate={false}>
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
                        />
                      </label>

                      {/* Email + Phone */}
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
                              pattern="[0-9+() -]{8,20}"
                              placeholder="+91"
                              autoComplete="tel"
                            />
                          </label>
                        </div>
                      </div>

                      {/* Preferred time */}
                      <label className="field">
                        <span className="field-label">Preferred time to be contacted</span>
                        <select
                          name="preferredTime"
                          value={form.preferredTime}
                          onChange={update}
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
                        />
                        <span>
                          I agree to be contacted about this discovery-call enquiry
                          and have read the privacy notice.
                        </span>
                      </label>

                      {error && (
                        <div className="form-error" role="alert">
                          <i className="bi bi-exclamation-circle" aria-hidden="true" />
                          {error}
                        </div>
                      )}

                      <button
                        className="btn-submit"
                        disabled={status === 'loading'}
                        type="submit"
                      >
                        {status === 'loading'
                          ? 'Submitting…'
                          : paymentLink
                          ? 'Continue to secure payment · ₹199'
                          : 'Submit enquiry'}
                        <i className="bi bi-arrow-right ms-2" aria-hidden="true" />
                      </button>

                      <p className="form-note">
                        <i className="bi bi-lock" aria-hidden="true" />
                        Your details are used to respond to this enquiry. Do not
                        share sensitive medical or financial information in this
                        form.
                      </p>
                    </form>
                  )}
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