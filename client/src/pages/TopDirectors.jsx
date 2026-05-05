import { useState, useEffect } from 'react';
import api from '../api/axios';
import Navbar from '../components/Navbar';

export default function TopDirectors() {
  const [directors, setDirectors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    (async () => {
      try {
        const { data } = await api.get('/movies/directors/top');
        setDirectors(data);
      } catch (e) {
        setError('Failed to load directors.');
        console.error(e);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const medals = ['🥇', '🥈', '🥉'];

  return (
    <>
      <Navbar />
      <div className="page">
        <h1 className="page-title">Top Rated Directors</h1>

        {loading ? (
          <div className="spinner-wrap"><div className="spinner" /></div>
        ) : error ? (
          <div className="empty-state">
            <div className="empty-icon">⚠️</div>
            <p className="empty-text" style={{ color: 'var(--danger)' }}>{error}</p>
          </div>
        ) : directors.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon" style={{ fontSize: '3rem' }}>🎬</div>
            <p className="empty-text" style={{ color: 'var(--text2)', fontSize: '1.05rem' }}>
              No director rankings yet.
            </p>
            <p style={{ color: 'var(--text3)', fontSize: '0.85rem', marginTop: '0.5rem' }}>
              Click a movie on the <a href="/dashboard" style={{ color: 'var(--accent)' }}>Dashboard</a> and leave a review to rank directors.
            </p>
          </div>
        ) : (
          <div style={{ maxWidth: 720 }}>
            {directors.map((d, i) => (
              <div key={d._id} className="director-card" id={`director-${i}`}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                  <span style={{ fontSize: '1.4rem' }}>{medals[i] || `#${i + 1}`}</span>
                  <div>
                    <div className="director-name">{d._id}</div>
                    <div className="director-sub">Top Movies</div>
                  </div>
                </div>
                <div className="director-rating-badge">
                  <span className="star-icon">★</span>
                  <span>{d.avgRating?.toFixed(1)}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
