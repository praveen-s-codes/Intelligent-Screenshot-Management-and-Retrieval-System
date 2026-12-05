export default function handler(req, res) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify({ error: 'Method Not Allowed' }));
    return;
  }

  const payload = JSON.stringify({
    status: 'ok',
    server: 'online',
    frontendDir: 'frontend',
    backendDir: 'backend',
    storageMode: 'client-localStorage-only',
    integrations: {
      databaseConnected: false,
      authBackendConnected: false,
      ocrBackendConnected: false,
      uploadEndpointConfigured: false
    },
    timestamp: new Date().toISOString()
  });

  res.writeHead(200, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store'
  });
  res.end(req.method === 'HEAD' ? undefined : payload);
}
