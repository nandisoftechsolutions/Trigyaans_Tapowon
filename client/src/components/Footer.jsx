import React from 'react';
import { Link } from 'react-router-dom';
import './Footer.css';

export default function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="site-footer">
      {/* Decorative gold glow */}
      <div className="footer-glow" aria-hidden="true" />

      <div className="container footer-container py-5">

        {/* =============== TOP CTA ROW =============== */}
        <div className="footer-cta">
          <div className="footer-cta-text">
            <h3>Ready to begin?</h3>
            <p>Book a 45-minute discovery call with TharaSachin MMJ.</p>
          </div>
          <Link to="/book" className="footer-cta-btn">
            Book discovery call <i className="bi bi-arrow-up-right ms-2" aria-hidden="true" />
          </Link>
        </div>

        {/* =============== MAIN GRID =============== */}
        <div className="row g-4 g-lg-5 footer-main">

          {/* Brand */}
          <div className="col-lg-5">
            <Link to="/" className="footer-brand" aria-label="Trigyaans Tapowon Home">
              <span className="footer-logo-wrap">
                <img
                  src="/brand-logo.webp"
                  alt="Trigyaans Tapowon logo"
                  className="footer-logo"
                />
              </span>
              <span className="footer-brand-text">
                <span className="footer-name">TRIGYAANS</span>
                <span className="footer-sub">TAPOWON</span>
              </span>
            </Link>

            <p className="footer-tagline">
              A consciousness practice and personal-development journey —
              guiding you inward, so you can move forward with clarity.
            </p>

            <div className="footer-badge">
              <span className="badge-dot" aria-hidden="true" />
              <span>Crafted with intention, in Karnataka</span>
            </div>
          </div>

          {/* Explore */}
          <div className="col-6 col-lg-2 footer-col">
            <h6>Explore</h6>
            <ul className="footer-links">
              <li><a href="/#method">The Method</a></li>
              <li><a href="/#guide">Your Guide</a></li>
              <li><a href="/#stories">Stories</a></li>
              <li><a href="/#faq">FAQs</a></li>
            </ul>
          </div>

          {/* Information */}
          <div className="col-6 col-lg-2 footer-col">
            <h6>Information</h6>
            <ul className="footer-links">
              <li><Link to="/privacy">Privacy Policy</Link></li>
              <li><Link to="/terms">Terms of Service</Link></li>
              <li><Link to="/refund">Refund Policy</Link></li>
            </ul>
          </div>

          {/* Contact */}
          <div className="col-lg-3 footer-col">
            <h6>Contact</h6>
            <ul className="footer-links footer-contact">
              <li>
                <a href="mailto:mmjtarasachin@gmail.com">
                  <i className="bi bi-envelope" aria-hidden="true" />
                  <span>mmjtarasachin@gmail.com</span>
                </a>
              </li>
              <li>
                <span className="footer-contact-static">
                  <i className="bi bi-geo-alt" aria-hidden="true" />
                  <span>Tumakuru, Karnataka, India</span>
                </span>
              </li>
            </ul>
          </div>
        </div>

        {/* Divider */}
        <hr className="footer-rule" />

        {/* Disclaimer */}
        <p className="footer-disclaimer">
          <strong>Disclaimer:</strong> Trigyaans Tapowon is a consciousness practice
          and personal-development programme, not medical care, advice or treatment.
          It does not diagnose, treat, cure or prevent disease. Experiences vary and
          no outcomes are guaranteed. Consult qualified professionals and do not
          stop, change or delay prescribed treatment because of this programme.
          For adults 18+ only.
        </p>

        {/* Bottom bar */}
        <div className="footer-bottom">
          <div className="footer-bottom-left">
            <span>© {year} Trigyaans Tapowon. All rights reserved.</span>
            <span className="footer-sep" aria-hidden="true">·</span>
            <span>Made with intention in Karnataka, India</span>
          </div>

          <div className="footer-bottom-right">
            <span className="developed-by">
              Developed by{' '}
              <a
                href="https://nandisoftechsolutions.in"
                target="_blank"
                rel="noopener noreferrer"
                className="nandi-link"
              >
                Nandi Softech Solutions
              </a>
            </span>
            <span className="footer-sep" aria-hidden="true">·</span>
            <Link
              to="/admin/login"
              className="footer-admin-link"
              title="Administrator login"
            >
              Admin
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}