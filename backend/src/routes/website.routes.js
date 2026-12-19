const express = require('express');
const path = require('path');

function mountStaticAndHealth(app) {
  const publicSitePath = path.join(__dirname, '../../../public-site');
  const frontendPath = path.join(__dirname, '../../../frontend');

  app.use(express.static(publicSitePath, { index: false }));
  app.use(express.static(frontendPath, { index: false }));

  app.get(['/Login', '/login', '/erp', '/erp/*'], (req, res) => {
    res.sendFile(path.join(frontendPath, 'index.html'));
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
    res.sendFile(path.join(publicSitePath, 'index.html'));
  });
}

module.exports = { mountStaticAndHealth };
