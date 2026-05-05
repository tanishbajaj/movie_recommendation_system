import { useState, useEffect, useCallback, useRef } from 'react';
import { getPopular, getTrending, getTopRated, searchMovies, discoverByGenre } from '../api/omdb';
import api from '../api/axios';
import Navbar from '../components/Navbar';
import ApiKeyBanner from '../components/ApiKeyBanner';
import MovieModal from '../components/MovieModal';

const GENRES = [
  'All', 'Action', 'Adventure', 'Animation', 'Comedy', 'Crime',
  'Drama', 'Family', 'Fantasy', 'History', 'Horror', 'Music',
  'Mystery', 'Romance', 'Sci-Fi', 'Thriller', 'War', 'Western',
];

const TABS = [
  { key: 'popular',   label: '🔥 Popular'   },
  { key: 'trending',  label: '📈 Trending'  },
  { key: 'top_rated', label: '⭐ Top Rated' },
];

export default function Dashboard() {
  const [movies, setMovies]         = useState([]);
  const [likedIds, setLikedIds]     = useState(new Set());
  const [watchIds, setWatchIds]     = useState(new Set());
  const [search, setSearch]         = useState('');
  const [genre, setGenre]           = useState('All');
  const [tab, setTab]               = useState('popular');
  const [loading, setLoading]       = useState(true);
  const [page, setPage]             = useState(1);
  const [hasMore, setHasMore]       = useState(true);
  const [selected, setSelected]     = useState(null);
  const [noKey, setNoKey]           = useState(false);
  const searchActive = useRef(false);

  // Load user's liked / watchlist imdbIds on mount
  useEffect(() => {
    (async () => {
      try {
        const [likedRes, wlRes] = await Promise.all([
          api.get('/movies/liked'),
          api.get('/auth/watchlist'),
        ]);
        setLikedIds(new Set(likedRes.data.likedMovies?.map(m => m.imdbId).filter(Boolean)));
        setWatchIds(new Set(wlRes.data.watchlist?.map(m => m.imdbId).filter(Boolean)));
      } catch (_) {}
    })();
  }, []);

  const fetchMovies = useCallback(async (reset = true) => {
    try {
      setLoading(true);
      const p = reset ? 1 : page;
      let results = [];

      if (search.trim()) {
        results = await searchMovies(search, p);
      } else if (genre !== 'All') {
        results = await discoverByGenre(genre, p);
      } else {
        if (tab === 'trending')  results = await getTrending(p);
        else if (tab === 'top_rated') results = await getTopRated(p);
        else results = await getPopular(p);
      }

      if (reset && results.length === 0) setNoKey(true);
      else setNoKey(false);

      results = results.map(m => ({
        ...m,
        liked: likedIds.has(m.imdbId),
        inWatchlist: watchIds.has(m.imdbId),
      }));

      setMovies(prev => reset ? results : [...prev, ...results]);
      setPage(reset ? 2 : p + 1);
      setHasMore(results.length >= 8);
    } catch (e) {
      console.error(e);
      setNoKey(true);
    } finally { setLoading(false); }
  }, [search, genre, tab, page, likedIds, watchIds]);

  useEffect(() => { fetchMovies(true); }, [tab, genre]);

  useEffect(() => {
    if (!searchActive.current) return;
    const t = setTimeout(() => fetchMovies(true), 400);
    return () => clearTimeout(t);
  }, [search]);

  const handleGenre = (g) => { setSearch(''); searchActive.current = false; setGenre(g); setTab('popular'); };
  const handleTab   = (t) => { setSearch(''); searchActive.current = false; setGenre('All'); setTab(t); };

  // Sync to MongoDB and return _id
  const syncMovie = async (movie) => {
    const { data } = await api.post('/movies/sync', {
      imdbId: movie.imdbId,
      title: movie.title, year: movie.year,
      genres: movie.genres, language: movie.language,
      director: movie.director, cast: movie.cast,
      poster: movie.poster, backdrop: movie.backdrop,
      overview: movie.overview, popularity: movie.popularity,
    });
    return data;
  };

  const toggleLike = async (e, movie) => {
    e?.stopPropagation?.();
    try {
      const dbMovie = await syncMovie(movie);
      if (movie.liked) {
        await api.delete('/movies/liked', { data: { movieId: dbMovie._id } });
        setLikedIds(prev => { const n = new Set(prev); n.delete(movie.imdbId); return n; });
      } else {
        await api.post('/movies/liked', { movieId: dbMovie._id });
        setLikedIds(prev => new Set([...prev, movie.imdbId]));
      }
      setMovies(prev => prev.map(m => m._id === movie._id ? { ...m, liked: !m.liked } : m));
      if (selected?._id === movie._id) setSelected(s => ({ ...s, liked: !s.liked }));
    } catch (e) { console.error(e); }
  };

  const toggleWatchlist = async (e, movie) => {
    e?.stopPropagation?.();
    try {
      const dbMovie = await syncMovie(movie);
      if (movie.inWatchlist) {
        await api.delete('/movies/watchlist', { data: { movieId: dbMovie._id } });
        setWatchIds(prev => { const n = new Set(prev); n.delete(movie.imdbId); return n; });
      } else {
        await api.post('/movies/watchlist', { movieId: dbMovie._id });
        setWatchIds(prev => new Set([...prev, movie.imdbId]));
      }
      setMovies(prev => prev.map(m => m._id === movie._id ? { ...m, inWatchlist: !m.inWatchlist } : m));
      if (selected?._id === movie._id) setSelected(s => ({ ...s, inWatchlist: !s.inWatchlist }));
    } catch (e) { console.error(e); }
  };

  return (
    <>
      <ApiKeyBanner noKey={noKey} />
      <Navbar />
      <div className="page">
        <h1 className="page-title">Movie Dashboard</h1>

        {/* Tabs */}
        {genre === 'All' && !search && (
          <div className="tab-bar">
            {TABS.map(t => (
              <button key={t.key} id={`tab-${t.key}`}
                className={`tab-btn${tab === t.key ? ' active' : ''}`}
                onClick={() => handleTab(t.key)}>{t.label}</button>
            ))}
          </div>
        )}

        {/* Search */}
        <div className="search-wrap">
          <span className="search-icon">🔍</span>
          <input id="search-input" className="search-input"
            placeholder="Search movies by title..."
            value={search}
            onChange={e => { setSearch(e.target.value); searchActive.current = true; }}
          />
          {search && (
            <button style={{ background: 'none', color: 'var(--text3)', fontSize: '1rem', padding: '0 0.5rem' }}
              onClick={() => { setSearch(''); searchActive.current = false; fetchMovies(true); }}>✕</button>
          )}
        </div>

        {/* Genre filter */}
        <div className="genre-bar">
          {GENRES.map(g => (
            <button key={g} id={`genre-${g.toLowerCase()}`}
              className={`genre-btn${genre === g ? ' active' : ''}`}
              onClick={() => handleGenre(g)}>{g}</button>
          ))}
        </div>

        {/* Content */}
        {loading && movies.length === 0 ? (
          <div className="spinner-wrap"><div className="spinner" /></div>
        ) : movies.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">🎬</div>
            <p className="empty-text">
              {noKey ? 'Add your OMDb API key to the backend .env to load movies.' : 'No movies found.'}
            </p>
          </div>
        ) : (
          <>
            <div className="movies-grid">
              {movies.map(movie => (
                <MovieCard key={movie._id} movie={movie}
                  onClick={() => setSelected(movie)}
                  onLike={toggleLike} onWatchlist={toggleWatchlist} />
              ))}
            </div>
            {hasMore && (
              <div style={{ textAlign: 'center', marginTop: '2rem' }}>
                <button id="load-more" className="btn-sm"
                  style={{ padding: '0.65rem 2.5rem', fontSize: '0.9rem' }}
                  onClick={() => fetchMovies(false)} disabled={loading}>
                  {loading ? 'Loading…' : 'Load More'}
                </button>
              </div>
            )}
          </>
        )}
      </div>

      {selected && (
        <MovieModal movie={selected} onClose={() => setSelected(null)}
          onLike={m => toggleLike(null, m)}
          onWatchlist={m => toggleWatchlist(null, m)}
          syncMovie={syncMovie} />
      )}
    </>
  );
}

function MovieCard({ movie, onClick, onLike, onWatchlist }) {
  const avg = movie.averageRating ? movie.averageRating.toFixed(1) : null;
  return (
    <div className="movie-card" id={`movie-${movie.imdbId}`} onClick={onClick}>
      <div className="movie-poster-wrap">
        {movie.poster
          ? <img className="movie-poster" src={movie.poster} alt={movie.title} loading="lazy" />
          : <div className="no-poster">🎬<span>{movie.title}</span></div>}
        <div className="card-actions">
          <button id={`like-${movie.imdbId}`} className={`icon-btn${movie.liked ? ' liked' : ''}`}
            title={movie.liked ? 'Unlike' : 'Like'} onClick={e => onLike(e, movie)}>★</button>
          <button id={`wl-${movie.imdbId}`} className={`icon-btn${movie.inWatchlist ? ' watchlisted' : ''}`}
            title={movie.inWatchlist ? 'Remove from Watchlist' : 'Add to Watchlist'}
            onClick={e => onWatchlist(e, movie)}>+</button>
        </div>
        {movie.overview && (
          <div className="movie-overlay">
            <p className="movie-overview">{movie.overview}</p>
          </div>
        )}
      </div>
      <div className="movie-info">
        <div className="movie-title">{movie.title}</div>
        <div className="movie-rating">
          <span className="star-icon">★</span>
          {avg || 'No rating'}
          {movie.year && <span style={{ color: 'var(--text3)', marginLeft: '0.5rem' }}>{movie.year}</span>}
        </div>
        <div className="genre-tags">
          {(movie.genres || []).slice(0, 3).map(g => (
            <span key={g} className="genre-tag">{g}</span>
          ))}
        </div>
      </div>
    </div>
  );
}
