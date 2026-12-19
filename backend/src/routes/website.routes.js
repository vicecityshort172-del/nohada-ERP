const express = require('express');
const fs = require('fs');
const path = require('path');

function mountStaticAndHealth(app) {
  const customerWebDir = path.join(__dirname, '../../../customer-web');
  const customerWebOutDir = path.join(customerWebDir, 'out');
  const customerWebPublicDir = path.join(customerWebDir, 'public');
  const activeCustomerDir = fs.existsSync(path.join(customerWebOutDir, 'index.html'))
    ? customerWebOutDir
    : customerWebDir;

  const frontendDir = path.join(__dirname, '../../../frontend');
  const frontendOutDir = path.join(frontendDir, 'out');
  const activeErpDir = fs.existsSync(path.join(frontendOutDir, 'index.html'))
    ? frontendOutDir
    : frontendDir;

  // Serve Public Customer Website (customer-web/out or customer-web/public)
  app.use(express.static(activeCustomerDir, { index: false }));
  if (fs.existsSync(customerWebPublicDir)) {
    app.use(express.static(customerWebPublicDir, { index: false }));
  }

  // Serve ERP Frontend static files (frontend/)
  app.use(express.static(activeErpDir, { index: false }));

  app.get(['/Login', '/login', '/erp', '/erp/*'], (req, res) => {
    res.sendFile(path.join(activeErpDir, 'index.html'));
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
    res.sendFile(path.join(activeCustomerDir, 'index.html'));
  });
}

module.exports = { mountStaticAndHealth };
