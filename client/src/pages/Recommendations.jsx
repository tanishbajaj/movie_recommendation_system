import { useState, useEffect } from 'react';
import { getSimilarMovies } from '../api/omdb';
import api from '../api/axios';
import Navbar from '../components/Navbar';
import MovieModal from '../components/MovieModal';

export default function Recommendations() {
  const [recs, setRecs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    (async () => {
      try {
        setLoading(true);
        const { data } = await api.get('/movies/liked');
        const likedMovies = data.likedMovies || [];

        if (likedMovies.length === 0) { setRecs([]); setLoading(false); return; }

        // Use genres of liked movies to fetch similar via OMDb
        const allGenres = [...new Set(likedMovies.flatMap(m => m.genres || []))];
        const likedImdbIds = new Set(likedMovies.map(m => m.imdbId).filter(Boolean));

        // Fetch by top genre
        const results = await getSimilarMovies(allGenres.slice(0, 3));
        const filtered = results.filter(m => !likedImdbIds.has(m.imdbId));
        setRecs(filtered.slice(0, 20));
      } catch (e) {
        console.error(e);
      } finally { setLoading(false); }
    })();
  }, []);

  const syncMovie = async (movie) => {
    const { data } = await api.post('/movies/sync', {
      imdbId: movie.imdbId, title: movie.title, year: movie.year,
      genres: movie.genres, language: movie.language, director: movie.director,
      cast: movie.cast, poster: movie.poster, overview: movie.overview,
    });
    return data;
  };

  const toggleLike = async (movie) => {
    try {
      const dbMovie = await syncMovie(movie);
      if (movie.liked) {
        await api.delete('/movies/liked', { data: { movieId: dbMovie._id } });
      } else {
        await api.post('/movies/liked', { movieId: dbMovie._id });
      }
      // Update selected movie state
      setSelected(s => ({ ...s, liked: !s.liked }));
    } catch (e) { console.error(e); }
  };

  const toggleWatchlist = async (movie) => {
    try {
      const dbMovie = await syncMovie(movie);
      if (movie.inWatchlist) {
        await api.delete('/movies/watchlist', { data: { movieId: dbMovie._id } });
      } else {
        await api.post('/movies/watchlist', { movieId: dbMovie._id });
      }
      // Update selected movie state
      setSelected(s => ({ ...s, inWatchlist: !s.inWatchlist }));
    } catch (e) { console.error(e); }
  };

  return (
    <>
      <Navbar />
      <div className="page">
        <h1 className="page-title">Recommendations</h1>
        <p style={{ color: 'var(--text2)', marginBottom: '1.75rem', fontSize: '0.9rem' }}>
          Picked based on genres of movies you've liked.
        </p>

        {loading ? (
          <div className="spinner-wrap"><div className="spinner" /></div>
        ) : recs.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">💡</div>
            <p className="empty-text">Like some movies on the Dashboard to get recommendations.</p>
          </div>
        ) : (
          <div style={{ maxWidth: 780 }}>
            {recs.map((movie, i) => {
              const avg = movie.averageRating ? movie.averageRating.toFixed(1) : null;
              return (
                <div key={movie._id || i} className="rec-card" id={`rec-${movie.imdbId}`}
                  onClick={() => setSelected(movie)} style={{ cursor: 'pointer' }}>
                  {movie.poster
                    ? <img className="rec-poster" src={movie.poster} alt={movie.title} loading="lazy" />
                    : <div className="rec-poster" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text3)', border: '1px solid var(--border)', borderRadius: '8px' }}>🎬</div>}
                  <div className="rec-info">
                    <div className="rec-title">{movie.title}</div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                      <div className="movie-rating" style={{ margin: 0 }}>
                        <span className="star-icon">★</span>{avg || 'No rating'}
                      </div>
                      {movie.year && <span style={{ color: 'var(--text3)', fontSize: '0.8rem' }}>· {movie.year}</span>}
                    </div>
                    <div className="genre-tags" style={{ marginTop: '0.4rem' }}>
                      {(movie.genres || []).slice(0, 3).map(g => <span key={g} className="genre-tag">{g}</span>)}
                    </div>
                    {movie.overview && (
                      <div className="rec-reason">{movie.overview.slice(0, 120)}{movie.overview.length > 120 ? '…' : ''}</div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {selected && (
        <MovieModal movie={selected} onClose={() => setSelected(null)}
          onLike={(m) => toggleLike(m)} onWatchlist={(m) => toggleWatchlist(m)} syncMovie={syncMovie} />
      )}
    </>
  );
}
