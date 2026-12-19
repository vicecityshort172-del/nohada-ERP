const express = require('express');
const fs = require('fs');
const path = require('path');

function mountStaticAndHealth(app) {
  const websiteDir = path.join(__dirname, '../../../website');
  const publicSiteFallbackDir = path.join(__dirname, '../../../public-site');
  const websiteAssetsDir = path.join(websiteDir, 'assets');
  const activeWebsiteDir = fs.existsSync(websiteAssetsDir) ? websiteDir : publicSiteFallbackDir;

  const frontendDir = path.join(__dirname, '../../../frontend');

  // Serve Public Client Website (website/ with public-site/ fallback for assets)
  app.use(express.static(websiteDir, { index: false }));
  if (activeWebsiteDir !== websiteDir) {
    app.use(express.static(publicSiteFallbackDir, { index: false }));
  }

  // Serve ERP Frontend static files
  app.use(express.static(frontendDir, { index: false }));

  app.get(['/Login', '/login', '/erp', '/erp/*'], (req, res) => {
    res.sendFile(path.join(frontendDir, 'index.html'));
  });

  app.get('/health', (req, res) => {
    res.status(200).json({
      status: 'OK',
      message: 'Nohada ERP API is healthy and running',
      timestamp: new Date().toISOString()
    });
  });

  app.use((req, res) => {
    if (req.path.startsWith('/api')) {
      return res.status(404).json({ error: 'Endpoint not found' });
    }
    const indexPath = fs.existsSync(path.join(websiteDir, 'index.html'))
      ? path.join(websiteDir, 'index.html')
      : path.join(publicSiteFallbackDir, 'index.html');
    res.sendFile(indexPath);
  });
}

module.exports = { mountStaticAndHealth };
