import React, { useEffect } from 'react';
import { Routes, Route, Link, useLocation, useNavigate } from 'react-router-dom';
import Home from './pages/Home.jsx';
import Book from './pages/Book.jsx';
import Legal from './pages/Legal.jsx';

/* 🆕 Admin pages */
import AdminLogin from './pages/admin/Login.jsx';
import AdminDashboard from './pages/admin/Dashboard.jsx';
import AdminBookings from './pages/admin/Bookings.jsx';
import AdminLayout from './components/admin/AdminLayout.jsx';
import ProtectedRoute from './components/admin/ProtectedRoute.jsx';

import './App.css';

/* -------------------------------------------------------------------------- */
/*  SCROLL TO TOP ON ROUTE CHANGE                                              */
/* -------------------------------------------------------------------------- */
function ScrollToTop() {
  const { pathname } = useLocation();

  useEffect(() => {
    // Skip scroll-to-top on admin routes — they have their own scroll containers
    if (pathname.startsWith('/admin')) return;
    window.scrollTo({
      top: 0,
      behavior: 'instant' in window ? 'instant' : 'auto',
    });
  }, [pathname]);

  return null;
}

/* -------------------------------------------------------------------------- */
/*  SECRET ADMIN SHORTCUT — Ctrl+Shift+A (Win) / Cmd+Shift+A (Mac)             */
/* -------------------------------------------------------------------------- */
function AdminShortcut() {
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const handler = (e) => {
      // Trigger: Ctrl+Shift+A or Cmd+Shift+A
      if (
        (e.ctrlKey || e.metaKey) &&
        e.shiftKey &&
        e.key.toLowerCase() === 'a'
      ) {
        e.preventDefault();

        // Already inside /admin? Do nothing.
        if (window.location.pathname.startsWith('/admin')) return;

        // Navigate to login
        navigate('/admin/login');
      }
    };

    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [navigate, location.pathname]);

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
      <AdminShortcut />   {/* 🆕 Secret admin access — Ctrl+Shift+A */}

      <Routes>
        {/* ============ PUBLIC ROUTES ============ */}
        <Route path="/" element={<Home />} />
        <Route path="/book" element={<Book />} />
        <Route path="/privacy" element={<Legal type="privacy" />} />
        <Route path="/terms" element={<Legal type="terms" />} />
        <Route path="/refund" element={<Legal type="refund" />} />

        {/* ============ ADMIN LOGIN (public) ============ */}
        <Route path="/admin/login" element={<AdminLogin />} />

        {/* ============ ADMIN PROTECTED ROUTES ============ */}
        <Route
          path="/admin"
          element={
            <ProtectedRoute>
              <AdminLayout>
                <AdminDashboard />
              </AdminLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/bookings"
          element={
            <ProtectedRoute>
              <AdminLayout>
                <AdminBookings />
              </AdminLayout>
            </ProtectedRoute>
          }
        />

        {/* ============ 404 ============ */}
        <Route path="*" element={<NotFound />} />
      </Routes>
    </>
  );
}