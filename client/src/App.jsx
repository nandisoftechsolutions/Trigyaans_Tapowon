import React, { useEffect } from 'react';
import { Routes, Route, Link, useLocation } from 'react-router-dom';
import Home from './pages/Home.jsx';
import Book from './pages/Book.jsx';
import Legal from './pages/Legal.jsx';
import './App.css';

/* -------------------------------------------------------------------------- */
/*  SCROLL TO TOP ON ROUTE CHANGE                                              */
/* -------------------------------------------------------------------------- */
function ScrollToTop() {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' in window ? 'instant' : 'auto' });
  }, [pathname]);

  return null;
}

/* -------------------------------------------------------------------------- */
/*  404 — NOT FOUND PAGE                                                       */
/* -------------------------------------------------------------------------- */
function NotFound() {
  return (
    <main className="notfound-page">
      <div className="notfound-container">
        <div className="eyebrow notfound-eyebrow">
          <span /> 404 · PAGE NOT FOUND
        </div>

        <h1 className="notfound-title">
          This path doesn’t exist.
          <br />
          <em>But another one might.</em>
        </h1>

        <p className="notfound-text">
          The page you were looking for may have moved, or the link may be
          incomplete. Return home to continue exploring the Trigyaans Tapowon
          method.
        </p>

        <div className="notfound-actions">
          <Link to="/" className="btn-home">
            Return home <i className="bi bi-arrow-up-right ms-2" />
          </Link>
          <Link to="/book" className="btn-book">
            Book a discovery call
          </Link>
        </div>

        <div className="notfound-links">
          <span>Or explore:</span>
          <Link to="/#method">The Method</Link>
          <span className="notfound-sep">·</span>
          <Link to="/#guide">Your Guide</Link>
          <span className="notfound-sep">·</span>
          <Link to="/#faq">FAQs</Link>
        </div>
      </div>
    </main>
  );
}

/* -------------------------------------------------------------------------- */
/*  APP ROUTER                                                                 */
/* -------------------------------------------------------------------------- */
export default function App() {
  return (
    <>
      <ScrollToTop />

      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/book" element={<Book />} />
        <Route path="/privacy" element={<Legal type="privacy" />} />
        <Route path="/terms" element={<Legal type="terms" />} />
        <Route path="/refund" element={<Legal type="refund" />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </>
  );
}