const express = require('express');
const path = require('path');

function mountStaticAndHealth(app) {
  const publicSitePath = path.join(__dirname, '../../../public-site');
  const frontendPath = path.join(__dirname, '../../../frontend');

  // 1. Public Customer Website static assets (strictly isolated under public-site/)
  app.use('/site-css', express.static(path.join(publicSitePath, 'site-css')));
  app.use('/site-js', express.static(path.join(publicSitePath, 'site-js')));
  app.use('/partners', express.static(path.join(publicSitePath, 'partners')));
  app.use('/partners-shipping', express.static(path.join(publicSitePath, 'partners-shipping')));
  app.use('/assets', express.static(path.join(publicSitePath, 'assets')));
  app.use(express.static(publicSitePath, { index: false }));

  // 2. ERP Staff Frontend static assets (strictly isolated under frontend/)
  app.use('/css', express.static(path.join(frontendPath, 'css')));
  app.use('/js', express.static(path.join(frontendPath, 'js')));
  app.use(express.static(frontendPath, { index: false }));

  // 3. Health check (Railway)
  app.get('/health', (req, res) => {
    res.status(200).json({
      status: 'OK',
      message: 'Nohada ERP API is healthy and running',
      timestamp: new Date().toISOString()
    });
  });

  // 4. ERP Staff Portal routes (Login & ERP Dashboard) -> frontend/ ONLY
  app.get(['/Login', '/login', '/erp', '/erp/*'], (req, res) => {
    res.sendFile(path.join(frontendPath, 'index.html'));
  });

  // 5. Public Customer Website routes -> public-site/ ONLY (NO ERP, NO Login)
  app.get(['/', '/about', '/services', '/track', '/contact', '/reserve', '/book'], (req, res) => {
    res.sendFile(path.join(publicSitePath, 'index.html'));
  });

  // 6. Catch-all fallback
  app.use((req, res) => {
    if (req.path.startsWith('/api')) {
      return res.status(404).json({ error: 'Endpoint not found' });
    }
    res.sendFile(path.join(publicSitePath, 'index.html'));
  });
}

module.exports = { mountStaticAndHealth };
