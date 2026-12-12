import express from 'express';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const START_PORT = Number(process.env.PORT) || 3000;
const HOST = '127.0.0.1'; // local preview only, never exposed to the network

const notFoundPage = path.join(__dirname, '404.html');

const BLOCKED_PREFIXES = [
  '/node_modules',
  '/server.js',
  '/package.json',
  '/package-lock.json',
  '/metadata.json',
  '/scripts',
];

app.use((req, res, next) => {
  const reqPath = req.path.toLowerCase();
  if (
    BLOCKED_PREFIXES.some(
      (prefix) => reqPath === prefix || reqPath.startsWith(`${prefix}/`)
    )
  ) {
    if (fs.existsSync(notFoundPage)) {
      return res.status(404).sendFile(notFoundPage);
    }
    return res.status(404).send('Not Found');
  }
  next();
});

app.use(
  express.static(__dirname, {
    index: 'index.html',
    dotfiles: 'ignore',
  })
);

app.get('/healthz', (_req, res) => res.json({ ok: true, app: 'burntthumbworks.com preview' }));

app.use((_req, res) => {
  if (fs.existsSync(notFoundPage)) {
    return res.status(404).sendFile(notFoundPage);
  }
  res.status(404).send('Not Found');
});

// Take the first free port from START_PORT upward, so the preview runs alongside every other app.
function listenOnFreePort(port, triesLeft = 50) {
  const server = app.listen(port, HOST, () => {
    console.log(`Burnt Thumb Works preview: http://${HOST}:${port}/`);
  });
  server.on('error', (err) => {
    if (err.code === 'EADDRINUSE' && triesLeft > 0) return listenOnFreePort(port + 1, triesLeft - 1);
    throw err;
  });
}
listenOnFreePort(START_PORT);
