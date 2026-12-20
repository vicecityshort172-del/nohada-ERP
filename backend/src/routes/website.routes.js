const express = require('express');
const fs = require('fs');
const path = require('path');

function resolveHtml(outPath, legacyPath, candidates) {
  const full = candidates.map((c) => path.join(outPath, c));
  full.push(path.join(legacyPath, 'index.html'));
  return full.find((p) => fs.existsSync(p)) || path.join(legacyPath, 'index.html');
}

function mountStaticAndHealth(app) {
  const publicSitePath = path.join(__dirname, '../../../public-site');
  const publicOutPath = path.join(publicSitePath, 'out');
  const frontendPath = path.join(__dirname, '../../../frontend');
  const frontendOutPath = path.join(frontendPath, 'out');

  // 1. Static assets for Next.js exports (`/_next` falls through cleanly between both apps)
  if (fs.existsSync(publicOutPath)) {
    app.use('/_next', express.static(path.join(publicOutPath, '_next')));
    app.use(express.static(publicOutPath, { index: false }));
  }
  if (fs.existsSync(frontendOutPath)) {
    app.use('/_next', express.static(path.join(frontendOutPath, '_next')));
    app.use(express.static(frontendOutPath, { index: false }));
  }

  // 2. Public Customer Website assets (isolated under public-site/)
  app.use('/site-css', express.static(path.join(publicSitePath, 'site-css')));
  app.use('/site-js', express.static(path.join(publicSitePath, 'site-js')));
  app.use('/partners', express.static(path.join(publicSitePath, 'partners')));
  app.use('/partners-shipping', express.static(path.join(publicSitePath, 'partners-shipping')));
  app.use('/assets', express.static(path.join(publicSitePath, 'assets')));
  app.use(express.static(publicSitePath, { index: false }));

  // 3. ERP Staff Frontend assets (isolated under frontend/)
  app.use('/css', express.static(path.join(frontendPath, 'css')));
  app.use('/js', express.static(path.join(frontendPath, 'js')));
  app.use(express.static(frontendPath, { index: false }));

  // 4. Health check (Railway)
  app.get('/health', (req, res) => {
    res.status(200).json({
      status: 'OK',
      message: 'Nohada ERP API is healthy and running',
      timestamp: new Date().toISOString()
    });
  });

  // 5. ERP Staff Portal routes -> frontend/out/ (fallback: legacy frontend/index.html)
  app.get(['/Login', '/login'], (req, res) => {
    res.sendFile(resolveHtml(frontendOutPath, frontendPath, ['login.html', 'login/index.html', 'index.html']));
  });

  app.get('/erp', (req, res) => {
    res.sendFile(resolveHtml(frontendOutPath, frontendPath, ['erp.html', 'erp/index.html', 'index.html']));
  });

  app.get('/erp/*', (req, res) => {
    const rel = req.path.replace(/^\/+/, '').replace(/\/+$/, '');
    res.sendFile(resolveHtml(frontendOutPath, frontendPath, [`${rel}.html`, `${rel}/index.html`, 'erp.html', 'erp/index.html', 'index.html']));
  });

  // 6. Public Customer Website routes -> public-site/out/ (fallback: legacy public-site/index.html)
  app.get('/', (req, res) => {
    res.sendFile(resolveHtml(publicOutPath, publicSitePath, ['index.html']));
  });

  ['about', 'services', 'track', 'contact', 'reserve'].forEach((page) => {
    app.get(`/${page}`, (req, res) => {
      res.sendFile(resolveHtml(publicOutPath, publicSitePath, [`${page}.html`, `${page}/index.html`, 'index.html']));
    });
  });

  app.get('/book', (req, res) => {
    res.sendFile(resolveHtml(publicOutPath, publicSitePath, ['reserve.html', 'reserve/index.html', 'index.html']));
  });

  // 7. Catch-all fallback
  app.use((req, res) => {
    if (req.path.startsWith('/api')) {
      return res.status(404).json({ error: 'Endpoint not found' });
    }
    res.sendFile(resolveHtml(publicOutPath, publicSitePath, ['index.html']));
  });
}

module.exports = { mountStaticAndHealth };
