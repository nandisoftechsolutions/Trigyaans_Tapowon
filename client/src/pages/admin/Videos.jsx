import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { adminVideos } from '../../lib/adminApi';
import './Admin.css';

export default function Videos() {
  const navigate = useNavigate();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [deletingId, setDeletingId] = useState(null);

  const load = () => {
    setLoading(true);
    setError('');
    adminVideos
      .list()
      .then((data) => setItems(data.items || []))
      .catch((err) =>
        setError(err.response?.data?.message || 'Failed to load videos.')
      )
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  async function handleDelete(id, title) {
    if (!window.confirm(`Delete video "${title}"? This cannot be undone.`)) {
      return;
    }
    try {
      setDeletingId(id);
      await adminVideos.remove(id);
      setItems((prev) => prev.filter((v) => v._id !== id));
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete video.');
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="admin-videos">
      <div className="admin-videos-toolbar">
        <div>
          <h2 style={{ margin: 0, fontSize: '1.1rem', color: 'var(--ad-ink-soft)' }}>
            {items.length} video{items.length === 1 ? '' : 's'}
          </h2>
          <p style={{ margin: '0.25rem 0 0', fontSize: '0.82rem', color: 'var(--ad-muted)' }}>
            Manage testimonials shown on the public Stories page.
          </p>
        </div>
        <Link to="/admin/videos/new" className="admin-primary-btn">
          <i className="bi bi-plus-lg" aria-hidden="true" />
          Add Video
        </Link>
      </div>

      {loading && <div className="admin-empty">Loading videos…</div>}
      {error && <div className="admin-empty admin-error">{error}</div>}

      {!loading && !error && items.length === 0 && (
        <div className="admin-empty">
          <p>No videos yet.</p>
          <Link to="/admin/videos/new" className="admin-primary-btn" style={{ marginTop: '1rem' }}>
            <i className="bi bi-plus-lg" aria-hidden="true" />
            Add your first video
          </Link>
        </div>
      )}

      {!loading && !error && items.length > 0 && (
        <div className="admin-videos-grid">
          {items.map((v) => (
            <article className="admin-video-card" key={v._id}>
              <div
                className="admin-video-thumb"
                style={{
                  backgroundImage: v.thumbnailUrl
                    ? `url(${v.thumbnailUrl})`
                    : 'linear-gradient(135deg, #1a120b 0%, #120c07 100%)',
                }}
              >
                <i className="bi bi-play-circle" aria-hidden="true" />
                {v.duration && (
                  <span className="admin-video-duration">{v.duration}</span>
                )}
                {!v.isPublished && (
                  <span className="admin-video-draft">DRAFT</span>
                )}
              </div>
              <div className="admin-video-body">
                <h3>{v.title}</h3>
                {v.description && <p>{v.description}</p>}
                <div className="admin-video-meta">
                  <span>Order: {v.order}</span>
                  <span>{v.isPublished ? '🟢 Published' : '⚪ Draft'}</span>
                </div>
              </div>
              <div className="admin-video-actions">
                <button
                  className="admin-icon-btn"
                  onClick={() => navigate(`/admin/videos/${v._id}/edit`)}
                  title="Edit"
                >
                  <i className="bi bi-pencil-square" aria-hidden="true" />
                </button>
                <button
                  className="admin-icon-btn admin-icon-danger"
                  onClick={() => handleDelete(v._id, v.title)}
                  disabled={deletingId === v._id}
                  title="Delete"
                >
                  {deletingId === v._id ? (
                    <span className="spinner-border spinner-border-sm" />
                  ) : (
                    <i className="bi bi-trash" aria-hidden="true" />
                  )}
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}