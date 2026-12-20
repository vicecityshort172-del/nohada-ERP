const express = require('express');
const fs = require('fs');
const path = require('path');

function mountStaticAndHealth(app) {
  const publicSitePath = path.join(__dirname, '../../../public-site');
  const frontendPath = path.join(__dirname, '../../../frontend');

  // 1. Public Customer Website static assets
  app.use('/site-css', express.static(path.join(publicSitePath, 'site-css')));
  app.use('/site-js', express.static(path.join(publicSitePath, 'site-js')));
  app.use('/partners', express.static(path.join(publicSitePath, 'partners')));
  app.use('/partners-shipping', express.static(path.join(publicSitePath, 'partners-shipping')));
  app.use('/assets', express.static(path.join(publicSitePath, 'assets')));
  app.use(express.static(publicSitePath, { index: false }));

  // 2. ERP Staff Frontend static assets (HTML/CSS/JS)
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

  // 4. ERP Staff Portal routes -> frontend/index.html ONLY
  app.get(['/Login', '/login', '/erp', '/erp/*'], (req, res) => {
    res.sendFile(path.join(frontendPath, 'index.html'));
  });

  // 5. Public Customer Website routes -> public-site/index.html
  app.get(['/', '/about', '/services', '/track', '/contact', '/reserve', '/book'], (req, res) => {
    const publicIndex = path.join(publicSitePath, 'index.html');
    const outIndex = path.join(publicSitePath, 'out', 'index.html');
    res.sendFile(fs.existsSync(publicIndex) ? publicIndex : outIndex);
  });

  // 6. Catch-all fallback
  app.use((req, res) => {
    if (req.path.startsWith('/api')) {
      return res.status(404).json({ error: 'Endpoint not found' });
    }
    const publicIndex = path.join(publicSitePath, 'index.html');
    res.sendFile(publicIndex);
  });
}

module.exports = { mountStaticAndHealth };
