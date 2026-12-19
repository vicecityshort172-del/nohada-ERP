const express = require('express');
const fs = require('fs');
const path = require('path');

function mountStaticAndHealth(app) {
  const customerWebOutDir = path.join(__dirname, '../../../customer-web/out');
  const customerWebPublicDir = path.join(__dirname, '../../../customer-web/public');
  const frontendOutDir = path.join(__dirname, '../../../frontend/out');

  // Serve Public Customer Website (customer-web/out & customer-web/public)
  if (fs.existsSync(customerWebPublicDir)) {
    app.use(express.static(customerWebPublicDir, { index: false }));
  }
  if (fs.existsSync(customerWebOutDir)) {
    app.use(express.static(customerWebOutDir, { index: false, extensions: ['html'] }));
  }

  // Serve Next.js ERP Frontend static export (frontend/out)
  if (fs.existsSync(frontendOutDir)) {
    app.use(express.static(frontendOutDir, { index: false, extensions: ['html'] }));
  }

  app.get(['/Login', '/login'], (req, res) => {
    const loginHtml = path.join(frontendOutDir, 'login.html');
    if (fs.existsSync(loginHtml)) {
      return res.sendFile(loginHtml);
    }
    return res.status(503).send('ERP frontend not built yet. Run npm run build.');
  });

  app.get(['/erp', '/erp/*'], (req, res) => {
    const dashHtml = path.join(frontendOutDir, 'dashboard.html');
    if (fs.existsSync(dashHtml)) {
      return res.sendFile(dashHtml);
    }
    return res.status(503).send('ERP frontend not built yet. Run npm run build.');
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
    const customerIndex = path.join(customerWebOutDir, 'index.html');
    if (fs.existsSync(customerIndex)) {
      return res.sendFile(customerIndex);
    }
    return res.status(200).send('Customer website is building. Run npm run build.');
  });
}

module.exports = { mountStaticAndHealth };
