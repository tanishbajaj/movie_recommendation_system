import api from './axios';

// All calls go through our own backend which proxies OMDb
// No API key needed on the frontend

export const hasKey = async () => {
  try {
    const { data } = await api.get('/browse/popular?page=1');
    return Array.isArray(data) && data.length > 0;
  } catch {
    return false;
  }
};

export async function getPopular(page = 1) {
  const { data } = await api.get(`/browse/popular?page=${page}`);
  return data.map(withId);
}

export async function getTrending(page = 1) {
  const { data } = await api.get(`/browse/trending?page=${page}`);
  return data.map(withId);
}

export async function getTopRated(page = 1) {
  const { data } = await api.get(`/browse/top-rated?page=${page}`);
  return data.map(withId);
}

export async function searchMovies(query, page = 1) {
  const { data } = await api.get(`/browse/search?q=${encodeURIComponent(query)}&page=${page}`);
  return data.map(withId);
}

export async function discoverByGenre(genreName, page = 1) {
  const { data } = await api.get(`/browse/genre?name=${encodeURIComponent(genreName)}&page=${page}`);
  return data.map(withId);
}

export async function getMovieDetails(imdbId) {
  const { data } = await api.get(`/browse/movie/${imdbId}`);
  return withId(data);
}

export async function getSimilarMovies(genres = []) {
  const { data } = await api.get(`/browse/similar?genres=${encodeURIComponent(genres.join(','))}`);
  return data.map(withId);
}

// Attach a stable _id for React keys using imdbId
function withId(m) {
  return { ...m, _id: `omdb_${m.imdbId}` };
}
