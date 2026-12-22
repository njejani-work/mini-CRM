import fs from 'node:fs';
import path from 'node:path';
import express, { type Express } from 'express';

// In production one container serves both the API and the built React app, so the browser
// sees a single origin: the session cookie and CSRF work exactly as in development, where
// Vite's proxy does the same job. In development this folder does not exist and nothing happens.
const webDist = path.resolve(import.meta.dirname, '../../web/dist');

export function serveWebApp(app: Express) {
  if (!fs.existsSync(path.join(webDist, 'index.html'))) return;

  // Built files have a content hash in their names (index-3fa9c1.js): safe to cache for a year
  app.use(
    '/assets',
    express.static(path.join(webDist, 'assets'), { immutable: true, maxAge: '1y' }),
  );
  app.use(express.static(webDist, { index: false }));

  // Any other address that is not the API is a page of the React app: send index.html and let
  // the router pick the screen. no-cache, so a new deploy is picked up on the next visit.
  app.get(/^\/(?!api(\/|$)).*/, (_req, res) => {
    res.set('Cache-Control', 'no-cache');
    res.sendFile(path.join(webDist, 'index.html'));
  });
}
