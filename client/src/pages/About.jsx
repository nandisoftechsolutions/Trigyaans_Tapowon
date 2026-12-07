import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import Navbar from '../components/Navbar.jsx';
import Footer from '../components/Footer.jsx';
import SectionHeading from '../components/SectionHeading.jsx';
import { images } from '../data/siteContent.js';
import './About.css';

/* -------------------------------------------------------------------------- */
/* CERTIFICATES — 3 images (URL-encoded spaces)                                */
/* -------------------------------------------------------------------------- */
const CERTIFICATES = [
  {
    title: 'AIWAA Certificate of Recognition',
    image: '/images/certificates/AIWAA%20Certificate%20of%20Recognition.png',
  },
  {
    title: 'Change Maker India',
    image: '/images/certificates/Change%20Maker%20India%20Certificate.png',
  },
  {
    title: 'Elegant World Record Achievement',
    image:
      '/images/certificates/Elegant%20World%20Record%20Achievement%20Certificate.png',
  },
];

/* -------------------------------------------------------------------------- */
/* SCROLL REVEAL                                                              */
/* -------------------------------------------------------------------------- */
function useReveal() {
  const ref = useRef(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const obs = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          obs.disconnect();
        }
      },
      { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }
    );

    obs.observe(el);

    return () => obs.disconnect();
  }, []);

  return [ref, visible];
}

function Reveal({ children, delay = 0 }) {
  const [ref, visible] = useReveal();

  return (
    <div
      ref={ref}
      className={`ab-reveal ${visible ? 'is-visible' : ''}`}
      style={{ transitionDelay: `${delay}ms` }}
    >
      {children}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* STATIC DATA                                                                */
/* -------------------------------------------------------------------------- */
const values = [
  {
    icon: 'bi-heart',
    title: 'Compassion first',
    text: 'Every practice and conversation begins with deep respect for your unique journey and pace.',
  },
  {
    icon: 'bi-lightbulb',
    title: 'Honest clarity',
    text: 'No guarantees, no shortcuts, no false promises — only transparent guidance and grounded reflection.',
  },
  {
    icon: 'bi-shield-check',
    title: 'Safety & responsibility',
    text: 'We honour boundaries, medical realities, and the importance of professional care where it is needed.',
  },
  {
    icon: 'bi-tree',
    title: 'Rooted integration',
    text: 'Real change arrives slowly, through daily practice and gentle consistency — not through intensity.',
  },
];

const milestones = [
  {
    year: '2010',
    title: 'The first exploration',
    text: 'TharaSachin begins a personal journey into traditional healing practices, studying Reiki and meditation.',
  },
  {
    year: '2015',
    title: 'Formal training',
    text: 'Certifications in Theta Healing, Pranic Healing, and Past Life Regression begin shaping the method.',
  },
  {
    year: '2019',
    title: 'The method takes form',
    text: 'After years of one-to-one practice, the three-phase Trigyojas structure emerges from real client work.',
  },
  {
    year: '2024',
    title: 'Trigyaans Tapowon is born',
    text: 'A dedicated programme brings together reflection, guided practice, and integration into a 60-day journey.',
  },
];

/* -------------------------------------------------------------------------- */
/* PAGE                                                                       */
/* -------------------------------------------------------------------------- */
export default function About() {
  const [activeCert, setActiveCert] = useState(null);

  /* Lock body scroll when modal is open */
  useEffect(() => {
    document.body.style.overflow = activeCert ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [activeCert]);

  /* Close modal with Escape */
  useEffect(() => {
    if (!activeCert) return;
    const onKey = (e) => {
      if (e.key === 'Escape') setActiveCert(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeCert]);

  return (
    <>
      <Navbar />

      <main className="about-page">
        {/* ============================== HERO ============================== */}
        <section className="ab-hero">
          <div className="ab-hero-glow" aria-hidden="true" />
          <div className="ab-hero-grid" aria-hidden="true" />

          <div className="container ab-hero-container">
            <div className="row align-items-center gy-5">
              {/* HERO CONTENT */}
              <div className="col-lg-6 ab-hero-copy">
                <div className="eyebrow">
                  <span />
                  ABOUT TRIGYAANS TAPOWON
                </div>

                <h1>
                  A practice rooted
                  <br />
                  <em>in deep listening.</em>
                </h1>

                <p className="ab-hero-lead">
                  Trigyaans Tapowon was born from a simple belief: that lasting
                  change begins when we make space to truly understand ourselves
                  — without urgency, without performance, and without false
                  promises.
                </p>

                <div className="ab-hero-actions">
                  <Link to="/book" className="ab-btn-primary">
                    Begin with a conversation
                    <i
                      className="bi bi-arrow-up-right ms-2"
                      aria-hidden="true"
                    />
                  </Link>

                  <Link to="/stories" className="ab-btn-secondary">
                    Read stories
                  </Link>
                </div>
              </div>

              {/* FOUNDER PORTRAIT + FLOATING BRAND LOGO */}
              <div className="col-lg-6">
                <div className="ab-hero-visual-wrap">
                  <div className="ab-hero-visual">
                    <img
                      src={images.portrait}
                      alt="TharaSachin MMJ, founder of Trigyaans Tapowon"
                      className="ab-hero-portrait-img"
                    />

                    <div className="ab-hero-overlay" aria-hidden="true" />

                    <div className="ab-hero-caption">
                      <span className="ab-caption-mark" aria-hidden="true">
                        ✦
                      </span>

                      <div>
                        <strong>THARASACHIN MMJ</strong>
                        <small>Founder · Trigyojas Architect</small>
                      </div>
                    </div>
                  </div>

                  {/* FLOATING BRAND BADGE */}
                  <div
                    className="ab-floating-brand"
                    aria-label="Trigyaans Tapowon brand logo"
                  >
                    <div className="ab-floating-brand-inner">
                      <div className="ab-floating-logo-frame">
                        <img
                          src="/brand-logo.webp"
                          alt="Trigyaans Tapowon logo"
                        />
                      </div>

                      <div className="ab-floating-brand-text">
                        <span className="ab-floating-brand-name">
                          TRIGYAANS
                        </span>

                        <span className="ab-floating-brand-sub">TAPOWON</span>
                      </div>

                      <span className="ab-floating-brand-tagline">
                        Connecting Within. Growing Beyond.
                      </span>
                    </div>
                  </div>

                  <div className="ab-brand-orbit" aria-hidden="true" />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ============================ MISSION ============================ */}
        <section className="ab-mission section-pad">
          <div className="container">
            <Reveal>
              <SectionHeading
                eyebrow="OUR MISSION"
                title="To make space for honest self-understanding."
                text="We believe personal development is not about becoming someone new — it is about returning to what is already whole within you."
              />
            </Reveal>

            <div className="row g-4 mt-4">
              <div className="col-lg-4">
                <Reveal delay={0}>
                  <div className="ab-mission-card">
                    <div className="ab-mission-num">01</div>
                    <h3>Reflect honestly</h3>
                    <p>
                      We create room for you to see what patterns are truly
                      shaping your life — without judgement or urgency.
                    </p>
                  </div>
                </Reveal>
              </div>

              <div className="col-lg-4">
                <Reveal delay={100}>
                  <div className="ab-mission-card">
                    <div className="ab-mission-num">02</div>
                    <h3>Practice gently</h3>
                    <p>
                      We offer guided practices that fit your pace — small daily
                      steps that build real, sustainable change.
                    </p>
                  </div>
                </Reveal>
              </div>

              <div className="col-lg-4">
                <Reveal delay={200}>
                  <div className="ab-mission-card">
                    <div className="ab-mission-num">03</div>
                    <h3>Integrate fully</h3>
                    <p>
                      We walk beside you as insights become habits, and habits
                      become the way you live each day.
                    </p>
                  </div>
                </Reveal>
              </div>
            </div>
          </div>
        </section>

        {/* ============================ VALUES ============================= */}
        <section className="ab-values section-pad">
          <div className="container">
            <Reveal>
              <SectionHeading
                eyebrow="WHAT WE STAND FOR"
                title="Values that guide every session."
                text="These are not slogans — they are the principles we return to in every conversation, every practice, and every decision."
              />
            </Reveal>

            <div className="row g-4 mt-4">
              {values.map((v, i) => (
                <div className="col-md-6 col-lg-3" key={v.title}>
                  <Reveal delay={i * 100}>
                    <div className="ab-value-card">
                      <div className="ab-value-icon">
                        <i className={`bi ${v.icon}`} aria-hidden="true" />
                      </div>

                      <h3>{v.title}</h3>
                      <p>{v.text}</p>
                    </div>
                  </Reveal>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ============================ GUIDE ============================== */}
        <section className="ab-guide section-pad">
          <div className="container">
            <div className="row align-items-center gy-5">
              <div className="col-lg-5">
                <Reveal>
                  <div className="ab-guide-portrait">
                    <img
                      src={images.portrait}
                      alt="TharaSachin MMJ"
                      className="ab-guide-portrait-img"
                    />

                    <div className="ab-guide-tag">YOUR GUIDE</div>
                  </div>
                </Reveal>
              </div>

              <div className="col-lg-7 ps-lg-5">
                <Reveal delay={100}>
                  <SectionHeading
                    centered={false}
                    eyebrow="MEET YOUR GUIDE"
                    title="TharaSachin MMJ."
                    text="Master Healer · Trigyojas Architect · 18+ years of practice"
                  />
                </Reveal>

                <Reveal delay={150}>
                  <p className="ab-body-large">
                    TharaSachin's journey began not in a classroom, but in the
                    quiet spaces between life's harder questions — the ones that
                    don't have easy answers.
                  </p>

                  <p>
                    What began as personal exploration grew into formal training
                    in Reiki, Theta Healing, Pranic Healing, Past Life
                    Regression, and Magnified Healing. Alongside these, an MBA
                    from Bangalore University gave structure to the intuition.
                  </p>

                  <p>
                    The Trigyojas method emerged from years of one-to-one
                    practice — refined through thousands of conversations, and
                    shaped by the belief that real change must be gentle,
                    grounded, and deeply human.
                  </p>
                </Reveal>

                {/* ============ CERTIFICATES ============ */}
                <Reveal delay={180}>
                  <div className="ab-certificates-block">
                    <div className="ab-certificates-heading">
                      <span className="ab-certificates-eyebrow">
                        <i className="bi bi-award" aria-hidden="true" />
                        RECOGNITION & CERTIFICATIONS
                      </span>
                      <span className="ab-certificates-hint">
                        Click any to view full size
                      </span>
                    </div>

                    <div className="ab-certificates-strip">
                      {CERTIFICATES.map((cert) => (
                        <button
                          key={cert.title}
                          type="button"
                          className="ab-certificate-badge"
                          onClick={() => setActiveCert(cert)}
                          title={cert.title}
                        >
                          <div className="ab-certificate-img-wrap">
                            <img
                              src={cert.image}
                              alt={cert.title}
                              loading="lazy"
                            />
                            <div className="ab-certificate-overlay">
                              <i
                                className="bi bi-arrows-fullscreen"
                                aria-hidden="true"
                              />
                            </div>
                          </div>
                          <span className="ab-certificate-label">
                            {cert.title}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                </Reveal>

                <Reveal delay={200}>
                  <blockquote className="ab-quote">
                    "The first step is to understand where you are, what you
                    need, and whether this approach is a fit."
                  </blockquote>

                  <Link to="/book" className="ab-text-link">
                    Book a conversation
                    <i
                      className="bi bi-arrow-up-right ms-1"
                      aria-hidden="true"
                    />
                  </Link>
                </Reveal>
              </div>
            </div>
          </div>
        </section>

        {/* ============================ JOURNEY ============================ */}
        <section className="ab-journey section-pad">
          <div className="container">
            <Reveal>
              <SectionHeading
                eyebrow="OUR JOURNEY"
                title="A path built over years, not overnight."
                text="Here are the milestones that shaped the method — and the philosophy behind it."
              />
            </Reveal>

            <div className="ab-timeline mt-5">
              {milestones.map((m, i) => (
                <Reveal key={m.year} delay={i * 120}>
                  <div className="ab-timeline-item">
                    <div className="ab-timeline-marker">
                      <span>{m.year}</span>
                    </div>

                    <div className="ab-timeline-content">
                      <h3>{m.title}</h3>
                      <p>{m.text}</p>
                    </div>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        {/* ============================ CTA ================================ */}
        <section className="ab-cta">
          <div className="ab-cta-glow" aria-hidden="true" />

          <div className="container text-center">
            <div className="eyebrow justify-content-center">
              <span />
              YOUR NEXT STEP
            </div>

            <h2>
              Begin with a conversation.
              <br />
              <em>Not a commitment.</em>
            </h2>

            <p>
              A 45-minute discovery call to explore whether this journey is
              right for you — with no obligation to enrol.
            </p>

            <div className="ab-cta-actions">
              <Link to="/book" className="ab-btn-primary">
                Book discovery call · ₹199
                <i
                  className="bi bi-arrow-up-right ms-2"
                  aria-hidden="true"
                />
              </Link>

              <Link to="/contact" className="ab-btn-secondary">
                Or contact us
              </Link>
            </div>
          </div>
        </section>
      </main>

      {/* ==================== CERTIFICATE LIGHTBOX ==================== */}
      {activeCert && (
        <div
          className="ab-certificate-modal"
          onClick={() => setActiveCert(null)}
          role="dialog"
          aria-modal="true"
          aria-label={`Certificate: ${activeCert.title}`}
        >
          <button
            className="ab-certificate-modal-close"
            onClick={() => setActiveCert(null)}
            aria-label="Close certificate"
          >
            <i className="bi bi-x-lg" aria-hidden="true" />
          </button>

          <div
            className="ab-certificate-modal-content"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={activeCert.image}
              alt={activeCert.title}
              className="ab-certificate-modal-img"
            />
            <div className="ab-certificate-modal-footer">
              <span className="ab-certificate-modal-title">
                {activeCert.title}
              </span>
              <span className="ab-certificate-modal-sub">
                TharaSachin MMJ · Trigyaans Tapowon
              </span>
            </div>
          </div>
        </div>
      )}

      <Footer />
    </>
  );
}