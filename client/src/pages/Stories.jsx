import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Navbar from '../components/Navbar.jsx';
import Footer from '../components/Footer.jsx';
import { publicVideos } from '../lib/adminApi';
import './Stories.css';

export default function Stories() {
  const [videos, setVideos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeVideo, setActiveVideo] = useState(null);

  useEffect(() => {
    publicVideos
      .list()
      .then((data) => setVideos(data.items || []))
      .catch(() => setError('Unable to load stories right now.'))
      .finally(() => setLoading(false));
  }, []);

  // Close modal on Escape
  useEffect(() => {
    const handler = (e) => {
      if (e.key === 'Escape') setActiveVideo(null);
    };
    if (activeVideo) {
      window.addEventListener('keydown', handler);
      document.body.style.overflow = 'hidden';
    }
    return () => {
      window.removeEventListener('keydown', handler);
      document.body.style.overflow = '';
    };
  }, [activeVideo]);

  return (
    <>
      <Navbar />
      <main className="stories-page">
        <section className="stories-hero">
          <div className="stories-hero-bg" aria-hidden="true" />
          <div className="container">
            <div className="eyebrow">
              <span /> CLIENT EXPERIENCES
            </div>
            <h1>
              Stories, shared
              <br />
              <em>in their own words.</em>
            </h1>
            <p className="stories-lead">
              Hear from people about their individual experiences. Results and
              perspectives differ from person to person.
            </p>
          </div>
        </section>

        <section className="stories-grid-section">
          <div className="container">
            {loading && <div className="stories-state">Loading stories…</div>}
            {error && <div className="stories-state stories-error">{error}</div>}

            {!loading && !error && videos.length === 0 && (
              <div className="stories-state">
                <p>No stories published yet. Check back soon.</p>
              </div>
            )}

            {!loading && !error && videos.length > 0 && (
              <div className="stories-grid">
                {videos.map((v) => (
                  <button
                    key={v._id}
                    className="story-card"
                    onClick={() => setActiveVideo(v)}
                    aria-label={`Play video: ${v.title}`}
                  >
                    <div
                      className="story-thumb"
                      style={{
                        backgroundImage: v.embed?.thumbnail
                          ? `linear-gradient(180deg, transparent 30%, rgba(26,18,11,.85) 100%), url(${v.embed.thumbnail})`
                          : `linear-gradient(135deg, #1a120b 0%, #120c07 100%)`,
                      }}
                    >
                      <span className="story-play">
                        <i className="bi bi-play-fill" aria-hidden="true" />
                      </span>
                      {v.duration && (
                        <span className="story-duration">{v.duration}</span>
                      )}
                    </div>
                    <div className="story-info">
                      <h3>{v.title}</h3>
                      {v.description && <p>{v.description}</p>}
                      {(v.authorName || v.authorLocation) && (
                        <small className="story-author">
                          {v.authorName}
                          {v.authorName && v.authorLocation && ' · '}
                          {v.authorLocation}
                        </small>
                      )}
                    </div>
                  </button>
                ))}
              </div>
            )}

            <p className="stories-note">
              Individual experiences vary. No particular outcome is guaranteed.
              Testimonials are shared with permission.
            </p>

            <div className="stories-cta">
              <Link to="/book" className="btn-stories-cta">
                Book a discovery call <i className="bi bi-arrow-up-right ms-2" />
              </Link>
            </div>
          </div>
        </section>

        {/* Video Modal */}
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
                {activeVideo.embed?.provider === 'file' ? (
                  <video
                    src={activeVideo.embed.embedUrl}
                    controls
                    autoPlay
                    style={{ width: '100%', height: '100%' }}
                  />
                ) : (
                  <iframe
                    src={activeVideo.embed?.embedUrl}
                    title={activeVideo.title}
                    frameBorder="0"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  />
                )}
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
      </main>
      <Footer />
    </>
  );
}