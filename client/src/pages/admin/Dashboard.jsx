import React, { useEffect, useState } from 'react';
import { adminBookings } from '../../lib/adminApi';
import './Admin.css';

function formatINR(paise) {
  return `₹${(paise / 100).toLocaleString('en-IN')}`;
}

export default function Dashboard() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    adminBookings
      .stats()
      .then(setStats)
      .catch((err) =>
        setError(err.response?.data?.message || 'Failed to load stats.')
      )
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="admin-empty">Loading stats…</div>;
  if (error) return <div className="admin-empty admin-error">{error}</div>;

  const cards = [
    { label: 'Total bookings', value: stats.totalBookings, icon: 'bi-calendar-check', tone: 'gold' },
    { label: 'Paid', value: stats.paidBookings, icon: 'bi-check-circle', tone: 'green' },
    { label: 'Pending', value: stats.pendingBookings, icon: 'bi-hourglass-split', tone: 'amber' },
    { label: 'Failed', value: stats.failedBookings, icon: 'bi-x-circle', tone: 'red' },
  ];

  const maxCount = Math.max(1, ...(stats.last7Days || []).map((d) => d.count));

  return (
    <div className="admin-dashboard">
      <section className="admin-stats-grid">
        {cards.map((c) => (
          <article className={`admin-stat-card tone-${c.tone}`} key={c.label}>
            <i className={`bi ${c.icon}`} aria-hidden="true" />
            <div>
              <p>{c.label}</p>
              <h2>{c.value}</h2>
            </div>
          </article>
        ))}
      </section>

      <section className="admin-revenue-card">
        <div>
          <p>Total revenue (paid)</p>
          <h2>{formatINR(stats.totalRevenuePaise)}</h2>
          <small>From {stats.paidBookings} paid bookings</small>
        </div>
        <i className="bi bi-cash-coin" aria-hidden="true" />
      </section>

      <section className="admin-chart-card">
        <h3>Bookings — last 7 days</h3>
        {stats.last7Days?.length ? (
          <div className="admin-bar-chart">
            {stats.last7Days.map((d) => (
              <div className="admin-bar" key={d._id}>
                <div
                  className="admin-bar-fill"
                  style={{ height: `${(d.count / maxCount) * 100}%` }}
                />
                <span className="admin-bar-count">{d.count}</span>
                <span className="admin-bar-label">{d._id.slice(5)}</span>
              </div>
            ))}
          </div>
        ) : (
          <p className="admin-empty">No bookings in the last 7 days.</p>
        )}
      </section>
    </div>
  );
}