import type { IncomingMessage, ServerResponse } from 'http';

// Pre-allocated chunk buffer
const CHUNK_SIZE = 64 * 1024; // 64KB
const SHARED_BUFFER = Buffer.alloc(CHUNK_SIZE);
for (let i = 0; i < CHUNK_SIZE; i++) {
  SHARED_BUFFER[i] = (i * 31 + 17) & 0xff;
}

export default function handler(req: IncomingMessage, res: ServerResponse) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Cache-Control, Pragma');
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('Expires', '0');

  if (req.method === 'OPTIONS') {
    res.statusCode = 204;
    res.end();
    return;
  }

  // Parse size from query (default 8MB, max 10MB to stay within Vercel serverless response bounds)
  const url = new URL(req.url || '', `http://${req.headers.host || 'localhost'}`);
  const requestedSize = parseInt(url.searchParams.get('size') || '8', 10);
  const sizeMB = Math.min(Math.max(requestedSize, 1), 10);
  const totalBytes = sizeMB * 1024 * 1024;

  res.statusCode = 200;
  res.setHeader('Content-Type', 'application/octet-stream');
  res.setHeader('Content-Length', totalBytes.toString());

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

      const canWriteMore = res.write(toWrite);
      if (!canWriteMore) {
        res.once('drain', sendNext);
        return;
      }
    }
    if (!isClosed) {
      res.end();
    }
  }

  sendNext();
}
