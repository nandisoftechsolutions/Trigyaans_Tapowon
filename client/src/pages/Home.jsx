import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import Navbar from '../components/Navbar.jsx';
import Footer from '../components/Footer.jsx';
import SectionHeading from '../components/SectionHeading.jsx';
import { images, testimonials, faqs } from '../data/siteContent.js';
import { publicVideos } from '../lib/adminApi';
import './Home.css';

/* -------------------------------------------------------------------------- */
/*  STATIC DATA                                                                */
/* -------------------------------------------------------------------------- */
const phases = [
  ['01', 'Dissolve', 'Explore the patterns and experiences you would like to work on, and understand the foundations of the method.'],
  ['02', 'Awaken', 'Learn the guided practices and reflective tools that form the programme’s daily process.'],
  ['03', 'Embody', 'Build consistency and integrate useful practices into everyday life, at a pace that is sustainable for you.'],
];

const modules = [
  ['01', 'Root-cause conversation', 'A structured intake to understand your goals, context and areas of concern.'],
  ['02', 'Daily guided practice', 'A suggested 30–45 minute daily routine, explained before you decide to enrol.'],
  ['03', 'Weekly group sessions', 'Group learning and reflection, subject to programme schedule.'],
  ['04', 'WhatsApp support', 'A channel to ask programme-related questions and receive guidance.'],
  ['05', 'Completion milestone', 'A closing reflection and acknowledgement of your programme participation.'],
  ['06', 'Integration support', 'A period of follow-up support to help you maintain your chosen practices.'],
];

const trustStats = [
  ['18+', 'Years of practice*'],
  ['100+', 'Healing modalities*'],
  ['60', 'Day programme'],
  ['45 min', 'Discovery conversation'],
];

const problemCards = [
  ['bi-heart-pulse', 'Health and wellbeing', 'You have questions about recurring experiences and want to explore supportive personal practices alongside appropriate professional care.'],
  ['bi-people', 'Relationships', 'You notice familiar communication patterns and want to reflect on your responses, boundaries and relationships.'],
  ['bi-graph-up-arrow', 'Work and money', 'You feel ready to review your habits, decisions and beliefs around work, goals and financial wellbeing.'],
];

const storyImages = [images.nature, images.bowl, images.method, images.hero];

/* -------------------------------------------------------------------------- */
/*  API BASE — for building absolute URLs for uploaded videos                   */
/* -------------------------------------------------------------------------- */
const API_BASE = (import.meta.env.VITE_API_URL || '').replace(/\/api$/, '');

/* -------------------------------------------------------------------------- */
/*  SCROLL REVEAL HOOK                                                         */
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

function Reveal({ children, delay = 0, className = '' }) {
  const [ref, visible] = useReveal();
  return (
    <div
      ref={ref}
      className={`reveal ${visible ? 'is-visible' : ''} ${className}`}
      style={{ transitionDelay: `${delay}ms` }}
    >
      {children}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  FAQ SUB-COMPONENT                                                          */
/* -------------------------------------------------------------------------- */
function FAQ() {
  const [active, setActive] = useState(0);

  return (
    <div className="faq-list">
      {faqs.map(([q, a], i) => (
        <div className={`faq-item ${active === i ? 'active' : ''}`} key={q}>
          <button
            onClick={() => setActive(active === i ? -1 : i)}
            aria-expanded={active === i}
            aria-controls={`faq-panel-${i}`}
            id={`faq-trigger-${i}`}
          >
            <span>{q}</span>
            <i
              className={`bi ${active === i ? 'bi-dash' : 'bi-plus'}`}
              aria-hidden="true"
            />
          </button>
          {active === i && (
            <p
              id={`faq-panel-${i}`}
              role="region"
              aria-labelledby={`faq-trigger-${i}`}
            >
              {a}
            </p>
          )}
        </div>
      ))}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  HOME PAGE                                                                  */
/* -------------------------------------------------------------------------- */
export default function Home() {
  /* ---- Videos state ---- */
  const [videos, setVideos] = useState([]);
  const [videosLoading, setVideosLoading] = useState(true);
  const [activeVideo, setActiveVideo] = useState(null);

  useEffect(() => {
    publicVideos
      .list()
      .then((data) => setVideos((data.items || []).slice(0, 4)))
      .catch(() => setVideos([]))
      .finally(() => setVideosLoading(false));
  }, []);

  /* Close modal on Escape */
  useEffect(() => {
    if (!activeVideo) return;
    const onKey = (e) => {
      if (e.key === 'Escape') setActiveVideo(null);
    };
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [activeVideo]);

  /* ---- Helper: resolve video thumbnail ---- */
  function videoThumb(v, index) {
    if (v.embed?.thumbnail) {
      return v.embed.thumbnail.startsWith('/')
        ? `${API_BASE}${v.embed.thumbnail}`
        : v.embed.thumbnail;
    }
    if (v.thumbnailUrl) {
      return v.thumbnailUrl.startsWith('/')
        ? `${API_BASE}${v.thumbnailUrl}`
        : v.thumbnailUrl;
    }
    return storyImages[index % storyImages.length];
  }

  /* ---- Helper: play handler ---- */
  function handlePlay(v) {
    if (v.embed?.isExternal) {
      window.open(
        v.embed.watchUrl || v.embed.embedUrl,
        '_blank',
        'noopener'
      );
    } else {
      setActiveVideo(v);
    }
  }

  return (
    <>
      <Navbar />
      <main>

        {/* ============================== HERO ============================== */}
        <section className="hero-section">
          <div className="hero-bg-glow" aria-hidden="true" />
          <div className="hero-bg-grid" aria-hidden="true" />

          <div className="container hero-container">
            <div className="row align-items-center gy-5">
              <div className="col-lg-6 hero-copy">
                <div className="eyebrow">
                  <span /> A CONVERSATION THAT STARTS WITH YOU
                </div>
                <h1>
                  Go beyond the pattern.
                  <br />
                  <em>Begin with clarity.</em>
                </h1>
                <p className="hero-lead">
                  A 45-minute discovery conversation with TharaSachin MMJ to explore
                  what keeps returning in your life and understand whether the 60-day
                  Trigyojas method may be right for you.
                </p>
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
                <div className="hero-assurance">
                  <span><i className="bi bi-shield-check" aria-hidden="true" /> No obligation to enrol</span>
                  <span className="dot-sep" aria-hidden="true" />
                  <span>Adults 18+</span>
                </div>
              </div>

              <div className="col-lg-6">
                <div className="hero-visual">
                  <img
                    src={images.hero}
                    alt="Peaceful nature and warm morning light"
                  />
                  <div className="hero-visual-overlay" aria-hidden="true" />
                  <div className="hero-caption">
                    <span className="caption-star" aria-hidden="true">✦</span>
                    <div>
                      <strong>TRIGYOJAS METHOD</strong>
                      <small>A guided personal-development journey</small>
                    </div>
                  </div>
                  <div className="hero-side-note" aria-hidden="true">
                    PAUSE · REFLECT · BEGIN
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ============================ TRUST STRIP ======================== */}
        <section className="trust-strip">
          <div className="container">
            <div className="trust-grid">
              {trustStats.map(([n, l]) => (
                <div className="trust-item" key={l}>
                  <div className="trust-number">{n}</div>
                  <div className="trust-label">{l}</div>
                </div>
              ))}
            </div>
            <p className="trust-footnote">
              *Experience and modality figures are supplied by the programme and
              should be verified before publication.
            </p>
          </div>
        </section>

        {/* ============================ PROBLEM ============================ */}
        <section className="section-pad problem-section">
          <div className="container">
            <Reveal>
              <SectionHeading
                eyebrow="A MOMENT TO REFLECT"
                title="When the same patterns keep returning."
                text="Sometimes the first useful step is making space to understand what you are experiencing and what kind of support may be appropriate."
              />
            </Reveal>

            <div className="row g-4 mt-4">
              {problemCards.map(([icon, title, desc], i) => (
                <div className="col-md-4" key={title}>
                  <Reveal delay={i * 100}>
                    <article className="problem-card">
                      <div className="card-index" aria-hidden="true">
                        0{i + 1}
                      </div>
                      <div className="icon-disc">
                        <i className={`bi ${icon}`} aria-hidden="true" />
                      </div>
                      <h3>{title}</h3>
                      <p>{desc}</p>
                    </article>
                  </Reveal>
                </div>
              ))}
            </div>

            <Reveal delay={200}>
              <p className="center-quote">
                “A thoughtful next step begins with an honest conversation.”
              </p>
            </Reveal>
          </div>
        </section>

        {/* ============================ METHOD ============================= */}
        <section className="method-section section-pad" id="method">
          <div className="container">
            <div className="row align-items-center gy-5">
              <div className="col-lg-5">
                <Reveal>
                  <div className="image-frame">
                    <img src={images.method} alt="Quiet meditation space" />
                    <span className="image-stamp">
                      THE
                      <br />
                      TRIGYOJAS
                      <br />
                      METHOD
                    </span>
                  </div>
                </Reveal>
              </div>

              <div className="col-lg-7 ps-lg-5">
                <Reveal delay={100}>
                  <SectionHeading
                    centered={false}
                    eyebrow="THE APPROACH"
                    title="Three phases. One considered journey."
                    text="The Trigyojas method is presented as a sequence of reflection, guided practice and integration. During the discovery call, you can ask how each phase works and decide whether it aligns with your needs."
                  />
                </Reveal>

                <div className="phase-list">
                  {phases.map(([n, t, d], i) => (
                    <Reveal key={n} delay={150 + i * 100}>
                      <div className="phase-row">
                        <span className="phase-num">{n}</span>
                        <div className="phase-body">
                          <h3>{t}</h3>
                          <p>{d}</p>
                        </div>
                      </div>
                    </Reveal>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ============================ STORIES (REAL VIDEOS) ============== */}
        <section className="section-pad stories-section" id="stories">
          <div className="container">
            <Reveal>
              <SectionHeading
                eyebrow="CLIENT EXPERIENCES"
                title="Stories, shared in their own words."
                text="Hear from people about their individual experiences. Results and perspectives differ from person to person."
              />
            </Reveal>

            {videosLoading ? (
              <div className="stories-home-loading">Loading stories…</div>
            ) : videos.length > 0 ? (
              <div className="row g-4 mt-4">
                {videos.map((v, i) => (
                  <div className="col-md-6 col-lg-3" key={v._id}>
                    <Reveal delay={i * 100}>
                      <button
                        className="video-card"
                        onClick={() => handlePlay(v)}
                        type="button"
                        aria-label={`Play video: ${v.title}`}
                      >
                        <div
                          className="video-placeholder"
                          style={{
                            backgroundImage: `linear-gradient(180deg, transparent 30%, rgba(26,18,11,.78) 100%), url(${videoThumb(v, i)})`,
                          }}
                        >
                          <span className="play-button">
                            <i className="bi bi-play-fill" aria-hidden="true" />
                          </span>
                          {v.duration && (
                            <small className="video-badge">{v.duration}</small>
                          )}
                        </div>
                        <div className="video-info">
                          <h3>{v.title}</h3>
                          {v.description && <p>{v.description}</p>}
                          {(v.authorName || v.authorLocation) && (
                            <small className="video-author">
                              {v.authorName}
                              {v.authorName && v.authorLocation && ' · '}
                              {v.authorLocation}
                            </small>
                          )}
                        </div>
                      </button>
                    </Reveal>
                  </div>
                ))}
              </div>
            ) : (
              /* Fallback — if no videos, show original placeholders */
              <div className="row g-4 mt-4">
                {testimonials.map((t, i) => (
                  <div className="col-md-6 col-lg-3" key={t.title}>
                    <Reveal delay={i * 100}>
                      <div className="video-card">
                        <div
                          className="video-placeholder"
                          style={{
                            backgroundImage: `linear-gradient(180deg, transparent 30%, rgba(26,18,11,.78) 100%), url(${storyImages[i]})`,
                          }}
                        >
                          <span className="play-button">
                            <i className="bi bi-play-fill" aria-hidden="true" />
                          </span>
                          <small className="video-badge">VIDEO COMING SOON</small>
                        </div>
                        <div className="video-info">
                          <h3>{t.title}</h3>
                          <p>{t.description}</p>
                        </div>
                      </div>
                    </Reveal>
                  </div>
                ))}
              </div>
            )}

            <Reveal delay={200}>
              <div className="stories-home-cta">
                <Link to="/stories" className="btn-view-all-stories">
                  View all stories
                  <i className="bi bi-arrow-right ms-2" aria-hidden="true" />
                </Link>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ============================ GUIDE ============================== */}
        <section className="guide-section section-pad" id="guide">
          <div className="container">
            <div className="row align-items-center gy-5">
              <div className="col-lg-5">
                <Reveal>
                  <div className="portrait-wrap">
                    <img
                      src={images.portrait}
                      alt="Portrait placeholder for TharaSachin MMJ"
                    />
                    <div className="portrait-tag">YOUR GUIDE</div>
                  </div>
                </Reveal>
              </div>

              <div className="col-lg-7 ps-lg-5">
                <Reveal delay={100}>
                  <SectionHeading
                    centered={false}
                    eyebrow="MEET YOUR GUIDE"
                    title="TharaSachin MMJ."
                    text="Master Healer · Trigyojas Architect · 18+ years of practice (credentials and experience to be verified before publication)."
                  />
                </Reveal>
                <Reveal delay={150}>
                  <p className="body-large">
                    The discovery call is a space to share your context, understand the
                    method and ask direct questions before making a decision.
                  </p>
                  <p>
                    TharaSachin’s stated background includes Reiki, Theta Healing, Pranic
                    Healing, Past Life Regression and Magnified Healing, alongside an MBA
                    from Bangalore University. Please confirm qualifications and preferred
                    professional description before launch.
                  </p>
                </Reveal>
                <Reveal delay={200}>
                  <blockquote className="guide-quote">
                    “The first step is to understand where you are, what you need, and
                    whether this approach is a fit.”
                  </blockquote>
                  <Link to="/book" className="text-link">
                    Get to know the method
                    <i className="bi bi-arrow-up-right ms-1" aria-hidden="true" />
                  </Link>
                </Reveal>
              </div>
            </div>
          </div>
        </section>

        {/* ============================ MODULES ============================ */}
        <section className="section-pad modules-section">
          <div className="container">
            <Reveal>
              <SectionHeading
                eyebrow="INSIDE THE PROGRAMME"
                title="A structured 60-day experience."
                text="Explore the elements described by the programme. Confirm the exact delivery, schedule, support and terms during your discovery call."
              />
            </Reveal>

            <div className="row g-3 mt-4">
              {modules.map(([n, t, d], i) => (
                <div className="col-md-6 col-lg-4" key={n}>
                  <Reveal delay={i * 80}>
                    <div className="module-card">
                      <span className="module-num">{n}</span>
                      <h3>{t}</h3>
                      <p>{d}</p>
                    </div>
                  </Reveal>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ============================ FIT ================================ */}
        <section className="fit-section section-pad">
          <div className="container">
            <Reveal>
              <SectionHeading
                eyebrow="IS IT RIGHT FOR YOU?"
                title="A good fit starts with honest expectations."
                text="The call is a chance for both sides to decide whether the programme is appropriate."
              />
            </Reveal>

            <div className="row g-4 mt-4">
              <div className="col-lg-6">
                <Reveal>
                  <div className="fit-card fit-yes">
                    <h3>
                      <i className="bi bi-check-circle" aria-hidden="true" />
                      You may be ready if…
                    </h3>
                    {[
                      'You are open to reflection and personal responsibility',
                      'You can set aside consistent time for a daily practice',
                      'You want to understand the method before enrolling',
                      'You are comfortable asking questions and assessing fit',
                    ].map((x) => (
                      <p key={x}>
                        <i className="bi bi-check2" aria-hidden="true" />
                        {x}
                      </p>
                    ))}
                  </div>
                </Reveal>
              </div>
              <div className="col-lg-6">
                <Reveal delay={100}>
                  <div className="fit-card fit-no">
                    <h3>
                      <i className="bi bi-info-circle" aria-hidden="true" />
                      This may not be right if…
                    </h3>
                    {[
                      'You expect a guaranteed or instant result',
                      'You want a substitute for medical or mental-health care',
                      'You cannot commit to the programme expectations',
                      'You feel pressured to make a decision immediately',
                    ].map((x) => (
                      <p key={x}>
                        <i className="bi bi-dash" aria-hidden="true" />
                        {x}
                      </p>
                    ))}
                  </div>
                </Reveal>
              </div>
            </div>
          </div>
        </section>

        {/* ============================ BOOKING BAND ======================= */}
        <section className="booking-band">
          <div className="booking-band-glow" aria-hidden="true" />
          <div className="container">
            <div className="row align-items-center gy-4">
              <div className="col-lg-8">
                <div className="eyebrow light">
                  <span /> YOUR FIRST STEP
                </div>
                <h2>
                  One conversation.
                  <br />
                  <em>A clearer next step.</em>
                </h2>
                <p>
                  A 45-minute discovery call to explore your situation, understand the
                  method and assess fit — with no obligation to enrol.
                </p>
              </div>
              <div className="col-lg-4 text-lg-end">
                <div className="band-price">
                  ₹199 <small><del>₹2,999</del></small>
                </div>
                <Link to="/book" className="btn-band-cta">
                  Book my discovery call
                  <i className="bi bi-arrow-up-right ms-2" aria-hidden="true" />
                </Link>
                <small className="d-block mt-3 band-note">
                  Secure payment link will be connected before launch.
                </small>
              </div>
            </div>
          </div>
        </section>

        {/* ============================ FAQ ================================ */}
        <section className="section-pad faq-section" id="faq">
          <div className="container">
            <div className="row g-5">
              <div className="col-lg-4">
                <Reveal>
                  <SectionHeading
                    centered={false}
                    eyebrow="GOOD TO KNOW"
                    title="Questions, answered honestly."
                    text="If something is not covered here, bring it to the discovery call."
                  />
                </Reveal>
              </div>
              <div className="col-lg-8">
                <Reveal delay={100}>
                  <FAQ />
                </Reveal>
              </div>
            </div>
          </div>
        </section>

        {/* ============================ FINAL CTA ========================== */}
        <section className="final-cta">
          <div className="final-cta-glow" aria-hidden="true" />
          <div className="container text-center">
            <div className="eyebrow justify-content-center">
              <span /> BEGIN WITH A CONVERSATION
            </div>
            <h2>
              Make space for a
              <br />
              <em>different perspective.</em>
            </h2>
            <p>
              Explore the Trigyojas method with no pressure and no obligation to enrol.
            </p>
            <Link to="/book" className="btn-final-cta">
              Book your 45-minute call · ₹199
              <i className="bi bi-arrow-up-right ms-2" aria-hidden="true" />
            </Link>
            <div className="final-meta">
              45-minute conversation <i className="bi bi-dot" aria-hidden="true" />
              Adults 18+ <i className="bi bi-dot" aria-hidden="true" />
              Individual experiences vary
            </div>
          </div>
        </section>

      </main>

      <Footer />

      <Link to="/book" className="mobile-book-cta">
        Book discovery call · ₹199
        <i className="bi bi-arrow-up-right" aria-hidden="true" />
      </Link>

      {/* ============================ VIDEO MODAL ========================== */}
      {activeVideo && (
        <div
          className="story-modal"
          onClick={() => setActiveVideo(null)}
          role="dialog"
          aria-modal="true"
          aria-label={activeVideo.title}
        >
          <button
            className="story-modal-close"
            onClick={() => setActiveVideo(null)}
            aria-label="Close video"
          >
            <i className="bi bi-x-lg" aria-hidden="true" />
          </button>
          <div
            className="story-modal-content"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="story-modal-video">
              <video
                src={
                  activeVideo.embed?.embedUrl?.startsWith('/')
                    ? `${API_BASE}${activeVideo.embed.embedUrl}`
                    : activeVideo.embed?.embedUrl
                }
                controls
                autoPlay
                style={{ width: '100%', height: '100%' }}
              />
            </div>
            <div className="story-modal-info">
              <h3>{activeVideo.title}</h3>
              {activeVideo.description && <p>{activeVideo.description}</p>}
              {(activeVideo.authorName || activeVideo.authorLocation) && (
                <small>
                  {activeVideo.authorName}
                  {activeVideo.authorName && activeVideo.authorLocation && ' · '}
                  {activeVideo.authorLocation}
                </small>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}