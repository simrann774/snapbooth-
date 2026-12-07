import os from 'node:os';
import crypto from 'node:crypto';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

interface SharedStripEntry {
  buffer: Buffer;
  guestName: string;
  createdAt: number;
}

const SHARE_TTL_MS = 15 * 60 * 1000;
const MAX_ENTRIES = 40;
const sharedStrips = new Map<string, SharedStripEntry>();

function pruneExpired(): void {
  const now = Date.now();
  for (const [key, entry] of sharedStrips.entries()) {
    if (now - entry.createdAt > SHARE_TTL_MS) {
      sharedStrips.delete(key);
    }
  }
  while (sharedStrips.size > MAX_ENTRIES) {
    const oldestKey = sharedStrips.keys().next().value;
    if (!oldestKey) break;
    sharedStrips.delete(oldestKey);
  }
}

function getLanIpAddress(): string | null {
  const nets = os.networkInterfaces();
  for (const list of Object.values(nets)) {
    if (!list) continue;
    for (const net of list) {
      if (net.family === 'IPv4' && !net.internal) {
        return net.address;
      }
    }
  }
  return null;
}

function readJsonBody(req: IncomingMessage, maxBytes = 12 * 1024 * 1024): Promise<Record<string, unknown>> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    let total = 0;
    req.on('data', (chunk: Buffer) => {
      total += chunk.length;
      if (total > maxBytes) {
        reject(new Error('Payload too large'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      try {
        const raw = Buffer.concat(chunks).toString('utf8');
        resolve(JSON.parse(raw) as Record<string, unknown>);
      } catch (err) {
        reject(err);
      }
    });
    req.on('error', reject);
  });
}

function attachLocalShareMiddleware(
  middlewares: { use: (handler: (req: IncomingMessage, res: ServerResponse, next: () => void) => void) => void }
): void {
  middlewares.use(async (req, res, next) => {
    const urlPath = (req.url || '').split('?')[0];

    if (urlPath === '/api/local-share' && req.method === 'POST') {
      try {
        pruneExpired();
        const body = await readJsonBody(req);
        const dataUrl = typeof body.imageDataUrl === 'string' ? body.imageDataUrl : '';
        const guestName = typeof body.guestName === 'string' ? body.guestName.slice(0, 60) : 'DevFest Guest';
        const match = dataUrl.match(/^data:image\/png;base64,(.+)$/);
        if (!match) {
          res.statusCode = 400;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ error: 'Invalid PNG payload' }));
          return;
        }

        const id = crypto.randomBytes(5).toString('hex');
        const buffer = Buffer.from(match[1], 'base64');
        sharedStrips.set(id, { buffer, guestName, createdAt: Date.now() });

        const reqHost = req.headers.host || 'localhost:5173';
        const portPart = reqHost.includes(':') ? reqHost.split(':')[1] : '';
        const lanIp = getLanIpAddress();
        const isLoopback = reqHost.startsWith('localhost') || reqHost.startsWith('127.0.0.1');
        const shareOrigin =
          isLoopback && lanIp
            ? `http://${lanIp}${portPart ? `:${portPart}` : ''}`
            : `http://${reqHost}`;

        res.statusCode = 200;
        res.setHeader('Content-Type', 'application/json');
        res.end(
          JSON.stringify({
            id,
            receiveUrl: `${shareOrigin}/?receive=${id}`,
            localUrl: `http://${reqHost}/?receive=${id}`,
          })
        );
      } catch {
        res.statusCode = 400;
        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify({ error: 'Could not prepare local QR handoff' }));
      }
      return;
    }

    if (urlPath.startsWith('/api/local-share/') && req.method === 'GET') {
      pruneExpired();
      const parts = urlPath.replace('/api/local-share/', '').split('/');
      const id = parts[0];
      const action = parts[1];
      const entry = sharedStrips.get(id);

      if (!entry) {
        res.statusCode = 404;
        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify({ error: 'Photo handoff expired or not found' }));
        return;
      }

      if (action === 'image') {
        res.statusCode = 200;
        res.setHeader('Content-Type', 'image/png');
        res.setHeader('Cache-Control', 'no-store');
        res.end(entry.buffer);
        return;
      }

      res.statusCode = 200;
      res.setHeader('Content-Type', 'application/json');
      res.end(
        JSON.stringify({
          id,
          guestName: entry.guestName,
          imageUrl: `/api/local-share/${id}/image`,
        })
      );
      return;
    }

    next();
  });
}

function devfestLocalSharePlugin(): Plugin {
  return {
    name: 'snapbooth-local-qr-handoff',
    configureServer(server) {
      attachLocalShareMiddleware(server.middlewares);
    },
    configurePreviewServer(server) {
      attachLocalShareMiddleware(server.middlewares);
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), devfestLocalSharePlugin()],
});
