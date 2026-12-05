import http from 'node:http';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const FRONTEND_DIR = path.join(ROOT_DIR, 'frontend');
const PORT = Number(process.env.PORT || 4173);
const HOST = '0.0.0.0';

const isInsideFrontend = (targetPath) => {
  const rel = path.relative(FRONTEND_DIR, targetPath);
  return rel !== '..' && !rel.startsWith(`..${path.sep}`) && !path.isAbsolute(rel);
};

const getLanAddresses = () => {
  const nets = os.networkInterfaces();
  const addresses = [];
  for (const entries of Object.values(nets)) {
    for (const info of entries || []) {
      if (info.family === 'IPv4' && !info.internal) {
        addresses.push(info.address);
      }
    }
  }
  return addresses;
};

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.json': 'application/json; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8'
};

const resolveRequestFile = async (pathname) => {
  const relativePath = pathname === '/' ? '/index.html' : pathname;
  const candidate = path.resolve(FRONTEND_DIR, `.${relativePath}`);

  if (!isInsideFrontend(candidate)) {
    return { status: 403 };
  }

  try {
    const stat = await fs.stat(candidate);
    if (stat.isFile()) {
      return { status: 200, filePath: candidate };
    }
  } catch {
    if (!path.extname(candidate)) {
      const withHtml = `${candidate}.html`;
      if (isInsideFrontend(withHtml)) {
        try {
          const htmlStat = await fs.stat(withHtml);
          if (htmlStat.isFile()) {
            return { status: 200, filePath: withHtml };
          }
        } catch {
          // Fall through to 404
        }
      }
    }
  }

  return { status: 404 };
};

const server = http.createServer(async (req, res) => {
  try {
    const reqUrl = new URL(req.url || '/', `http://localhost:${PORT}`);
    const pathname = decodeURIComponent(reqUrl.pathname);

    if (pathname === '/api/health' && (req.method === 'GET' || req.method === 'HEAD')) {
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
      return;
    }

    const resolved = await resolveRequestFile(pathname);

    if (resolved.status === 403) {
      res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Forbidden');
      return;
    }

    if (resolved.status !== 200 || !resolved.filePath) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Not Found');
      return;
    }

    const fileData = await fs.readFile(resolved.filePath);
    const ext = path.extname(resolved.filePath).toLowerCase();
    res.writeHead(200, {
      'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
      'Cache-Control': 'no-cache'
    });
    res.end(fileData);
  } catch {
    res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Internal Server Error');
  }
});

server.listen(PORT, HOST, () => {
  console.log(`Serving frontend from ${FRONTEND_DIR}`);
  console.log(`Local:   http://localhost:${PORT}`);
  for (const ip of getLanAddresses()) {
    console.log(`Network: http://${ip}:${PORT}`);
  }
});
