import { useState, useEffect } from 'react';
import api from '../api/axios';
import Navbar from '../components/Navbar';
import MovieModal from '../components/MovieModal';

export default function Watchlist() {
  const [movies, setMovies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState(null);

  const loadData = async () => {
    try {
      setLoading(true);
      setError('');
      const { data } = await api.get('/auth/watchlist');
      setMovies(data.watchlist || []);
    } catch (e) {
      setError('Failed to load watchlist.');
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadData(); }, []);

  const toggleLike = async (movie) => {
    try {
      if (movie.liked) {
        await api.delete('/movies/liked', { data: { movieId: movie._id } });
      } else {
        await api.post('/movies/liked', { movieId: movie._id });
      }
      if (selected?._id === movie._id) setSelected(s => ({ ...s, liked: !s.liked }));
    } catch (e) { console.error(e); }
  };

  const toggleWatchlist = async (e, movie) => {
    e?.stopPropagation?.();
    try {
      if (movie.inWatchlist) {
        await api.delete('/movies/watchlist', { data: { movieId: movie._id } });
        setMovies(prev => prev.filter(m => m._id !== movie._id));
      } else {
        await api.post('/movies/watchlist', { movieId: movie._id });
        loadData();
      }
      if (selected?._id === movie._id) setSelected(s => ({ ...s, inWatchlist: !s.inWatchlist }));
    } catch (e) { console.error(e); }
  };

  return (
    <>
      <Navbar />
      <div className="page">
        <h1 className="page-title">My Watchlist</h1>

        {loading ? (
          <div className="spinner-wrap"><div className="spinner" /></div>
        ) : error ? (
          <div className="empty-state">
            <div className="empty-icon">⚠️</div>
            <p className="empty-text" style={{ color: 'var(--danger)' }}>{error}</p>
          </div>
        ) : movies.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon" style={{ fontSize: '3rem' }}>📋</div>
            <p className="empty-text" style={{ color: 'var(--text2)', fontSize: '1.05rem' }}>
              Your watchlist is empty.
            </p>
            <p style={{ color: 'var(--text3)', fontSize: '0.85rem', marginTop: '0.5rem' }}>
              Go to the <a href="/dashboard" style={{ color: 'var(--accent)' }}>Dashboard</a> and click + on a movie.
            </p>
          </div>
        ) : (
          <div className="list-grid">
            {movies.map(movie => (
              <WatchlistCard
                key={movie._id}
                movie={{ ...movie, inWatchlist: true }}
                onClick={() => setSelected({ ...movie, inWatchlist: true })}
                onRemove={toggleWatchlist}
              />
            ))}
          </div>
        )}
      </div>

      {selected && (
        <MovieModal
          movie={selected}
          onClose={() => { setSelected(null); loadData(); }}
          onLike={(m) => toggleLike(m)}
          onWatchlist={(m) => toggleWatchlist(null, m)}
        />
      )}
    </>
  );
}

function WatchlistCard({ movie, onClick, onRemove }) {
  const avg = movie.averageRating ? movie.averageRating.toFixed(1) : null;
  return (
    <div className="movie-card" id={`wl-card-${movie._id}`} onClick={onClick}>
      <div className="movie-poster-wrap">
        {movie.poster
          ? <img className="movie-poster" src={movie.poster} alt={movie.title} loading="lazy" />
          : <div className="no-poster">🎬<span>{movie.title}</span></div>}
        <div className="card-actions">
          <button id={`remove-wl-${movie._id}`} className="icon-btn"
            title="Remove from Watchlist"
            style={{ color: 'var(--danger)', borderColor: 'var(--danger)' }}
            onClick={e => onRemove(e, movie)}>✕</button>
        </div>
      </div>
      <div className="movie-info">
        <div className="movie-title">{movie.title}</div>
        <div className="movie-rating">
          <span className="star-icon">★</span>
          {avg || 'No rating'}
          {movie.year && <span style={{ color: 'var(--text3)', marginLeft: '0.5rem' }}>{movie.year}</span>}
        </div>
        <div className="genre-tags">
          {(movie.genres || []).slice(0, 3).map(g => <span key={g} className="genre-tag">{g}</span>)}
        </div>
      </div>
    </div>
  );
}
