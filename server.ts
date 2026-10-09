import express from 'express';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 3000;

// Pre-allocate a 64KB non-compressible reusable buffer for fast, low-CPU streaming
const CHUNK_SIZE = 64 * 1024;
const SHARED_BUFFER = Buffer.alloc(CHUNK_SIZE);
for (let i = 0; i < CHUNK_SIZE; i++) {
  SHARED_BUFFER[i] = (i * 31 + 17) & 0xff;
}

// Global CORS & pre-flight handler
app.use((req, res, next) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Cache-Control, Pragma');
  if (req.method === 'OPTIONS') {
    return res.sendStatus(204);
  }
  next();
});

// Speed test: PING endpoint (ultra-fast, zero overhead)
app.get('/api/speed/ping', (req, res) => {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('Expires', '0');
  res.setHeader('Content-Type', 'application/json');

  res.json({
    status: 'ok',
    serverTime: Date.now(),
  });
});

// Speed test: DOWNLOAD endpoint
// Streams binary payload safely in chunks up to 20MB.
// DOES NOT set massive Content-Lengths that exceed Cloud Run reverse proxy buffer limits (32MB limit).
app.get('/api/speed/download', (req, res) => {
  // Clamp requested size between 1MB and 20MB (default 15MB) to stay safely within proxy limits
  const sizeMB = Math.min(Math.max(parseInt(req.query.size as string, 10) || 15, 1), 20);
  const totalBytes = sizeMB * 1024 * 1024;

  res.setHeader('Content-Type', 'application/octet-stream');
  res.setHeader('Content-Length', totalBytes.toString());
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('Expires', '0');

  let bytesSent = 0;
  let isClosed = false;

  req.on('close', () => {
    isClosed = true;
  });
  res.on('error', () => {
    isClosed = true;
  });

  function sendNext() {
    while (bytesSent < totalBytes && !isClosed) {
      const remaining = totalBytes - bytesSent;
      const chunkSize = remaining < CHUNK_SIZE ? remaining : CHUNK_SIZE;
      const toWrite = chunkSize === CHUNK_SIZE ? SHARED_BUFFER : SHARED_BUFFER.subarray(0, chunkSize);
      bytesSent += chunkSize;

      try {
        const canWriteMore = res.write(toWrite);
        if (!canWriteMore) {
          res.once('drain', sendNext);
          return;
        }
      } catch {
        isClosed = true;
        return;
      }
    }
    if (!isClosed) {
      try {
        res.end();
      } catch {
        // ignore
      }
    }
  }

  sendNext();
});

// Speed test: UPLOAD endpoint
// Streams incoming upload chunks directly without buffering into memory, avoiding memory exhaustion.
app.post('/api/speed/upload', (req, res) => {
  let receivedBytes = 0;

  req.on('data', (chunk) => {
    receivedBytes += chunk.length;
  });

  req.on('end', () => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    res.setHeader('Content-Type', 'application/json');
    res.json({
      status: 'ok',
      receivedBytes,
      serverTimestamp: Date.now(),
    });
  });

  req.on('error', (err) => {
    res.status(500).json({ error: err.message || 'Upload stream error' });
  });
});

// Network info endpoint (real client IP and environment headers)
app.get('/api/network/info', (req, res) => {
  const forwarded = req.headers['x-forwarded-for'];
  const clientIp = typeof forwarded === 'string' ? forwarded.split(',')[0].trim() : req.socket.remoteAddress || '127.0.0.1';

  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
  res.json({
    ip: clientIp,
    userAgent: req.headers['user-agent'] || 'Unknown',
    serverLocation: 'Edge Server (Google Cloud Run)',
    protocol: req.protocol.toUpperCase(),
    httpVersion: req.httpVersion,
    timestamp: Date.now(),
  });
});

async function startServer() {
  const isProduction = process.env.NODE_ENV === 'production';

  if (!isProduction) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.resolve(__dirname, 'dist')));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(__dirname, 'dist', 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`NetPulse server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
