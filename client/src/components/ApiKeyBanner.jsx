export default function ApiKeyBanner({ noKey }) {
  if (!noKey) return null;
  return (
    <div style={{
      background: 'linear-gradient(90deg, #1e3a5f, #1a2236)',
      borderBottom: '1px solid #f59e0b55',
      padding: '0.65rem 2rem',
      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      gap: '1rem', flexWrap: 'wrap',
    }}>
      <span style={{ fontSize: '0.85rem', color: '#fbbf24' }}>
        ⚠️ <strong>OMDb API key missing.</strong> Movies won't load until you add it.
      </span>
      <span style={{ fontSize: '0.8rem', color: '#94a3b8' }}>
        Get a free key at{' '}
        <a href="http://www.omdbapi.com/apikey.aspx" target="_blank" rel="noreferrer"
          style={{ color: '#60a5fa', textDecoration: 'underline' }}>
          omdbapi.com
        </a>
        {' '}→ add to <code style={{ background: '#0f172a', padding: '0 4px', borderRadius: 4 }}>
          .env
        </code> as{' '}
        <code style={{ background: '#0f172a', padding: '0 4px', borderRadius: 4 }}>
          OMDB_API_KEY=your_key
        </code>
        {' '}→ restart the backend
      </span>
    </div>
  );
}
