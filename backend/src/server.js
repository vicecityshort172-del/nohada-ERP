const app = require('./app');
const { PORT, HOST } = require('./config/env');
const { DB_PATH, initPostgres, isPgConnected } = require('./config/db');

// Bind HTTP server immediately to pass deployment health checks
app.listen(PORT, HOST, () => {
  console.log('======================================================');
  console.log(`🚀 NOHADA TRADING ERP - BACKEND API RUNNING ON ${HOST}:${PORT}`);
  console.log(`🌐 System URL: http://${HOST}:${PORT}`);
  console.log('📂 Database: Initializing in background...');
  console.log('======================================================');
});

// Run Postgres initialization asynchronously without blocking server startup
initPostgres().then(() => {
  console.log(`📂 Database Status: ${isPgConnected() ? 'PostgreSQL Connected (Railway)' : 'Local File Storage Active (' + DB_PATH + ')'}`);
}).catch(err => {
  console.error('PostgreSQL background init warning:', err.message);
});
