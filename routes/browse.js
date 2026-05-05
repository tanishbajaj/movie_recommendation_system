const express = require('express');
const axios = require('axios');
const router = express.Router();

const OMDB_KEY = process.env.OMDB_API_KEY;
const OMDB_BASE = 'http://www.omdbapi.com/';

// Popular search terms per tab
const POPULAR_TERMS = ['avengers', 'batman', 'spider-man', 'inception', 'interstellar', 'matrix'];
const TRENDING_TERMS = ['2024', '2023'];
const TOP_RATED_IDS = [
  'tt0111161', // Shawshank Redemption
  'tt0068646', // The Godfather
  'tt0071562', // The Godfather II
  'tt0468569', // The Dark Knight
  'tt0050083', // 12 Angry Men
  'tt0108052', // Schindler's List
  'tt0167260', // Return of the King
  'tt0110912', // Pulp Fiction
  'tt0060196', // The Good, Bad and Ugly
  'tt0137523', // Fight Club
  'tt0109830', // Forrest Gump
  'tt1375666', // Inception
  'tt0167261', // The Two Towers
  'tt0080684', // The Empire Strikes Back
  'tt0133093', // The Matrix
  'tt0099685', // Goodfellas
  'tt0073486', // One Flew Over the Cuckoo's Nest
  'tt0047478', // Seven Samurai
  'tt0317248', // City of God
  'tt0114369', // Se7en
];

// Normalise OMDb movie object
function normalise(m) {
  const imdbRating = parseFloat(m.imdbRating) || 0;
  return {
    imdbId: m.imdbID,
    title: m.Title,
    year: parseInt(m.Year) || null,
    genres: m.Genre ? m.Genre.split(', ') : [],
    language: m.Language ? m.Language.split(',')[0].trim() : 'English',
    director: m.Director && m.Director !== 'N/A' ? m.Director : '',
    cast: m.Actors && m.Actors !== 'N/A' ? m.Actors.split(', ') : [],
    platforms: [],
    poster: m.Poster && m.Poster !== 'N/A' ? m.Poster : null,
    backdrop: null,
    overview: m.Plot && m.Plot !== 'N/A' ? m.Plot : '',
    averageRating: parseFloat((imdbRating / 2).toFixed(1)),
    totalReviews: 0,
    popularity: 0,
    runtime: m.Runtime && m.Runtime !== 'N/A' ? m.Runtime : null,
    rated: m.Rated && m.Rated !== 'N/A' ? m.Rated : null,
  };
}

// Search helper
async function omdbSearch(term, page = 1, type = 'movie') {
  if (!OMDB_KEY) return [];
  const { data } = await axios.get(OMDB_BASE, {
    params: { apikey: OMDB_KEY, s: term, type, page },
  });
  if (data.Response === 'False' || !data.Search) return [];
  return data.Search;
}

// Full details by IMDb ID
async function omdbDetail(imdbId) {
  if (!OMDB_KEY) return null;
  const { data } = await axios.get(OMDB_BASE, {
    params: { apikey: OMDB_KEY, i: imdbId, plot: 'short' },
  });
  if (data.Response === 'False') return null;
  return data;
}

// GET /api/browse/popular?page=1
router.get('/popular', async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const term = POPULAR_TERMS[(page - 1) % POPULAR_TERMS.length];
    const results = await omdbSearch(term, 1);
    res.json(results.map(m => ({ ...normalise(m), genres: [], overview: '' })));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/browse/trending?page=1
router.get('/trending', async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const year = page === 1 ? '2024' : '2023';
    const results = await omdbSearch(year, 1);
    res.json(results.map(m => ({ ...normalise(m), genres: [], overview: '' })));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/browse/top-rated?page=1
router.get('/top-rated', async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const start = (page - 1) * 10;
    const ids = TOP_RATED_IDS.slice(start, start + 10);
    const details = await Promise.allSettled(ids.map(id => omdbDetail(id)));
    const movies = details
      .filter(r => r.status === 'fulfilled' && r.value)
      .map(r => normalise(r.value));
    res.json(movies);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/browse/search?q=batman&page=1
router.get('/search', async (req, res) => {
  try {
    const { q, page = 1 } = req.query;
    if (!q) return res.json([]);
    const results = await omdbSearch(q, page);
    res.json(results.map(m => ({ ...normalise(m), genres: [], overview: '' })));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/browse/genre?name=Action&page=1
router.get('/genre', async (req, res) => {
  try {
    const { name, page = 1 } = req.query;
    if (!name) return res.json([]);
    const results = await omdbSearch(name, page);
    res.json(results.map(m => ({ ...normalise(m), genres: [], overview: '' })));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/browse/movie/:imdbId  — full details
router.get('/movie/:imdbId', async (req, res) => {
  try {
    const data = await omdbDetail(req.params.imdbId);
    if (!data) return res.status(404).json({ message: 'Not found' });
    res.json(normalise(data));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/browse/similar?genres=Action,Drama  — search by genre name
router.get('/similar', async (req, res) => {
  try {
    const { genres } = req.query;
    if (!genres) return res.json([]);
    const genreList = genres.split(',').filter(Boolean);
    const term = genreList[0] || 'drama';
    const results = await omdbSearch(term, 1);
    res.json(results.map(m => ({ ...normalise(m), genres: [], overview: '' })));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
