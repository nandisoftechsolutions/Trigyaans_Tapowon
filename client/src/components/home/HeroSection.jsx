import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import './HeroSection.css';

/* -------------------------------------------------------------------------- */
/*  6 HERO SLIDES — each with its own text                                    */
/* -------------------------------------------------------------------------- */
const SLIDES = [
  {
    image: '/hero/hero1.png',
    eyebrow: 'A CONVERSATION THAT STARTS WITH YOU',
    titleLine1: 'Go beyond the pattern.',
    titleLine2: 'Begin with clarity.',
    lead: 'A 45-minute discovery conversation with TharaSachin MMJ to explore what keeps returning in your life and understand whether the 60-day Trigyojas method may be right for you.',
  },
  {
    image: '/hero/hero2.png',
    eyebrow: 'WHERE STILLNESS MEETS INSIGHT',
    titleLine1: 'Make space for a',
    titleLine2: 'different perspective.',
    lead: 'Through reflection and guided practice, uncover the patterns that quietly shape your life — and meet them with clarity, not judgement.',
  },
  {
    image: '/hero/hero3.png',
    eyebrow: 'A PRACTICE ROOTED IN LISTENING',
    titleLine1: 'Return to what',
    titleLine2: 'is already whole.',
    lead: 'The Trigyojas method is not about becoming someone new. It is about remembering the ground you have always been standing on.',
  },
  {
    image: '/hero/hero4.png',
    eyebrow: 'SLOW, INTENTIONAL, HUMAN',
    titleLine1: 'Change arrives',
    titleLine2: 'one gentle step at a time.',
    lead: 'Real transformation does not need urgency. It needs presence, consistency, and a space that honours your pace.',
  },
  {
    image: '/hero/hero5.png',
    eyebrow: 'A JOURNEY BACK TO YOURSELF',
    titleLine1: 'Begin where',
    titleLine2: 'you truly are.',
    lead: 'Every honest journey starts with a simple conversation — where you are seen, heard, and gently guided toward clarity.',
  },
  {
    image: '/hero/hero6.png',
    eyebrow: 'AN INVITATION TO BEGIN',
    titleLine1: 'One conversation.',
    titleLine2: 'A clearer next step.',
    lead: 'Take the first step with no pressure and no obligation — just an honest space to explore what might come next.',
  },
];

const SLIDE_DURATION_MS = 7000;

/* -------------------------------------------------------------------------- */
/*  PARTICLES — floating gold dust                                            */
/* -------------------------------------------------------------------------- */
const PARTICLES = Array.from({ length: 24 }).map((_, i) => ({
  id: i,
  left: Math.random() * 100,
  delay: Math.random() * 12,
  duration: 14 + Math.random() * 10,
  size: 2 + Math.random() * 4,
  opacity: 0.15 + Math.random() * 0.35,
}));

/* -------------------------------------------------------------------------- */
/*  COMPONENT                                                                 */
/* -------------------------------------------------------------------------- */
export default function HeroSection() {
  const [current, setCurrent] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused) return;
    const timer = setInterval(() => {
      setCurrent((i) => (i + 1) % SLIDES.length);
    }, SLIDE_DURATION_MS);
    return () => clearInterval(timer);
  }, [paused]);

  const slide = SLIDES[current];

  return (
    <section className="hero-section hero-slideshow">
      {/* ====== SLIDESHOW BACKGROUND ====== */}
      <div className="hero-slides" aria-hidden="true">
        {SLIDES.map((s, i) => (
          <div
            key={s.image}
            className={`hero-slide ${i === current ? 'is-active' : ''}`}
            style={{ backgroundImage: `url(${s.image})` }}
          />
        ))}
        <div className="hero-slide-overlay" />
        <div className="hero-slide-gradient" />
      </div>

      {/* ====== BACKGROUND DECORATION ====== */}
      <div className="hero-bg-glow" aria-hidden="true" />
      <div className="hero-bg-glow hero-bg-glow-2" aria-hidden="true" />
      <div className="hero-bg-grid" aria-hidden="true" />

      {/* ====== FLOATING GOLD PARTICLES ====== */}
      <div className="hero-particles" aria-hidden="true">
        {PARTICLES.map((p) => (
          <span
            key={p.id}
            className="hero-particle"
            style={{
              left: `${p.left}%`,
              width: `${p.size}px`,
              height: `${p.size}px`,
              opacity: p.opacity,
              animationDelay: `${p.delay}s`,
              animationDuration: `${p.duration}s`,
            }}
          />
        ))}
      </div>

      {/* ====== CONTENT ====== */}
      <div className="container hero-container">
        <div className="row">
          <div className="col-12 col-md-10 col-lg-7 col-xl-6 hero-copy">
            {/* Eyebrow */}
            <div key={`eyebrow-${current}`} className="eyebrow hero-eyebrow hero-anim">
              <span /> {slide.eyebrow}
            </div>

            {/* Title — re-keyed so animation replays per slide */}
            <h1 key={`title-${current}`} className="hero-title">
              <span className="hero-line">
                <span>{slide.titleLine1}</span>
              </span>
              <span className="hero-line">
                <em>{slide.titleLine2}</em>
              </span>
            </h1>

            {/* Lead */}
            <p key={`lead-${current}`} className="hero-lead hero-anim">
              {slide.lead}
            </p>

            {/* Trust row */}
            <div className="hero-trust">
              <div className="hero-trust-stars" aria-label="5 out of 5 stars">
                {[1, 2, 3, 4, 5].map((n) => (
                  <i key={n} className="bi bi-star-fill" aria-hidden="true" />
                ))}
              </div>
              <span className="hero-trust-divider" aria-hidden="true">·</span>
              <span className="hero-trust-text">
                <strong>120+</strong> discovery conversations booked
              </span>
            </div>

            {/* Actions */}
            <div className="hero-actions">
              <Link to="/book" className="btn-hero-primary">
                Book my discovery call
                <i className="bi bi-arrow-up-right ms-2" aria-hidden="true" />
              </Link>
              <span className="price-note">
                <strong>₹199</strong>
                <del>₹2,999</del>
              </span>
            </div>

            {/* Assurance */}
            <div className="hero-assurance">
              <span>
                <i className="bi bi-shield-check" aria-hidden="true" /> No obligation to enrol
              </span>
              <span className="dot-sep" aria-hidden="true" />
              <span>Adults 18+</span>
              <span className="dot-sep" aria-hidden="true" />
              <span>
                <i className="bi bi-clock-history" aria-hidden="true" /> 45 min
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* ====== SLIDE INDICATORS (paused on hover) ====== */}
      <div
        className="hero-indicators"
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
      >
        {SLIDES.map((_, i) => (
          <button
            key={i}
            className={`hero-indicator ${i === current ? 'is-active' : ''} ${paused ? 'is-paused' : ''}`}
            onClick={() => setCurrent(i)}
            aria-label={`Go to slide ${i + 1}`}
            aria-current={i === current ? 'true' : 'false'}
          />
        ))}
      </div>

      {/* ====== SLIDE COUNTER ====== */}
      <div className="hero-counter" aria-hidden="true">
        <span className="hero-counter-current">0{current + 1}</span>
        <span className="hero-counter-sep" />
        <span className="hero-counter-total">0{SLIDES.length}</span>
      </div>

      {/* ====== SCROLL HINT ====== */}
      <div className="hero-scroll-hint" aria-hidden="true">
        <span>Scroll</span>
        <div className="hero-scroll-line" />
      </div>
    </section>
  );
}