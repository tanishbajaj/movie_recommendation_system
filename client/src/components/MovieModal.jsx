import { useState, useEffect } from 'react';
import api from '../api/axios';
import { getMovieDetails } from '../api/omdb';


export default function MovieModal({ movie: initialMovie, onClose, onLike, onWatchlist, syncMovie }) {
  const [movie, setMovie] = useState(initialMovie);
  const [reviews, setReviews] = useState([]);
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [reviewError, setReviewError] = useState('');
  const [dbMovieId, setDbMovieId] = useState(null);


  useEffect(() => {
    setMovie(initialMovie);
    setReviews([]);
    setDbMovieId(null);

    // Only fetch reviews if it's a real MongoDB ObjectId (24 hex chars)
    const isMongoId = /^[a-f\d]{24}$/i.test(initialMovie._id);
    if (isMongoId) fetchReviews(initialMovie._id);

    // Enrich OMDb movies with full details (director, cast, plot, genres)
    if (initialMovie.imdbId && (!initialMovie.director || !initialMovie.overview)) {
      getMovieDetails(initialMovie.imdbId)
        .then(full => setMovie(prev => ({ ...prev, ...full, liked: prev.liked, inWatchlist: prev.inWatchlist })))
        .catch(() => {});
    }

    const handleKey = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [initialMovie]);

  const fetchReviews = async (id) => {
    try {
      const { data } = await api.get(`/movies/${id}/reviews`);
      setReviews(Array.isArray(data) ? data : []);
    } catch (e) { console.error(e); }
  };

  const submitReview = async () => {
    if (!rating) { setReviewError('Please select a star rating.'); return; }
    if (!comment.trim()) { setReviewError('Please write a comment.'); return; }
    setReviewError('');
    setSubmitting(true);
    try {
      // If this is a TMDB movie, ensure it exists in our MongoDB first
      let mongoId = dbMovieId || movie._id;
      if (movie.imdbId && syncMovie && !dbMovieId) {
        const dbDoc = await syncMovie(movie);
        mongoId = dbDoc._id;
        setDbMovieId(dbDoc._id);
      }
      const { data } = await api.post(`/movies/${mongoId}/reviews`, { rating, comment });
      setReviews(data.reviews || []);
      setRating(0); setComment('');
    } catch (e) {
      setReviewError(e.response?.data?.message || 'Failed to submit review.');
    } finally { setSubmitting(false); }
  };

  const avg = movie.averageRating ? movie.averageRating.toFixed(1) : null;

  return (
    <div className="modal-overlay" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="modal" id="movie-modal">
        <div className="modal-header">
          <span className="modal-title">{movie.title}</span>
          <button id="modal-close" className="modal-close" onClick={onClose}>✕</button>
        </div>
        <div className="modal-body">
          <div className="modal-poster-row">
            {movie.poster ? (
              <img className="modal-poster" src={movie.poster} alt={movie.title} />
            ) : (
              <div className="modal-poster" style={{ display:'flex', alignItems:'center', justifyContent:'center', color:'var(--text3)', border:'1px solid var(--border)', borderRadius:'8px' }}>🎬</div>
            )}
            <div className="modal-meta">
              <div className="modal-movie-title">{movie.title}</div>
              <div className="modal-row"><span>📅</span> <b>{movie.year}</b></div>
              <div className="modal-row"><span>🎬</span> <b>{movie.director}</b></div>
              <div className="modal-row"><span>🌐</span> <b>{movie.language}</b></div>
              <div className="modal-row">
                <span className="star-icon">★</span>
                <b>{avg || 'No reviews yet'}</b>
                {movie.totalReviews > 0 && <span style={{color:'var(--text3)', fontSize:'0.8rem'}}>({movie.totalReviews})</span>}
              </div>
              <div className="genre-tags" style={{ marginTop: '0.5rem' }}>
                {(movie.genres || []).map(g => <span key={g} className="genre-tag">{g}</span>)}
              </div>
              {movie.cast?.length > 0 && (
                <div className="modal-row" style={{ marginTop: '0.5rem', flexWrap: 'wrap', gap: '0.3rem' }}>
                  <span>🎭</span> <span style={{color:'var(--text2)', fontSize:'0.8rem'}}>{movie.cast.slice(0,4).join(', ')}</span>
                </div>
              )}
              {/* Action buttons */}
              <div style={{ display: 'flex', gap: '0.6rem', marginTop: '0.85rem' }}>
                <button
                  id="modal-like-btn"
                  className="btn-sm"
                  style={{ background: movie.liked ? 'var(--star)' : undefined }}
                  onClick={() => { onLike(movie); setMovie(m => ({ ...m, liked: !m.liked })); }}
                >
                  {movie.liked ? '★ Liked' : '☆ Like'}
                </button>
                <button
                  id="modal-watchlist-btn"
                  className="btn-sm"
                  style={{ background: movie.inWatchlist ? '#22c55e' : 'var(--card2)', border: '1px solid var(--border)' }}
                  onClick={() => { onWatchlist(movie); setMovie(m => ({ ...m, inWatchlist: !m.inWatchlist })); }}
                >
                  {movie.inWatchlist ? '✓ In Watchlist' : '+ Watchlist'}
                </button>
              </div>
            </div>
          </div>

          {/* Platforms */}
          {movie.platforms?.length > 0 && (
            <>
              <div className="modal-section-title">Available On</div>
              <div className="genre-tags">
                {movie.platforms.map(p => <span key={p} className="genre-tag">{p}</span>)}
              </div>
            </>
          )}

          {/* Write Review */}
          <div className="modal-section-title">Write a Review</div>
          {reviewError && <div className="error-msg">{reviewError}</div>}
          <div className="review-form">
            <div className="star-select">
              {[1,2,3,4,5].map(n => (
                <button key={n} id={`star-${n}`} onClick={() => setRating(n)}>
                  {n <= rating ? '★' : '☆'}
                </button>
              ))}
            </div>
            <textarea
              id="review-comment"
              className="form-textarea"
              placeholder="Share your thoughts…"
              value={comment}
              onChange={e => setComment(e.target.value)}
            />
            <div>
              <button id="review-submit" className="btn-sm" onClick={submitReview} disabled={submitting}>
                {submitting ? 'Submitting…' : 'Submit Review'}
              </button>
            </div>
          </div>

          {/* Reviews list */}
          {reviews.length > 0 && (
            <>
              <div className="modal-section-title">Reviews ({reviews.length})</div>
              {reviews.map((r, i) => (
                <div key={i} className="review-item">
                  <div className="review-user">
                    {typeof r.user === 'string' ? r.user : 'User'} &nbsp;
                    {'★'.repeat(r.rating)}{'☆'.repeat(5 - r.rating)}
                  </div>
                  <div className="review-comment">{r.comment}</div>
                </div>
              ))}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
