// API-only server - redirect root to health check
export default function Home() {
  return (
    <div style={{ padding: '20px', fontFamily: 'system-ui' }}>
      <h1>FarmSight Backend API</h1>
      <p>API server is running. Use /api endpoints.</p>
    </div>
  );
}

