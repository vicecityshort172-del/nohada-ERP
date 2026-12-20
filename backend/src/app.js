const express = require('express');
const cors = require('cors');

const authRoutes = require('./routes/auth.routes');
const adminRoutes = require('./routes/admin.routes');
const chatRoutes = require('./routes/chat.routes');
const fxRoutes = require('./routes/fx.routes');
const customsRoutes = require('./routes/customs.routes');
const transportRoutes = require('./routes/transport.routes');
const jobsRoutes = require('./routes/jobs.routes');
const financeRoutes = require('./routes/finance.routes');
const receptionRoutes = require('./routes/reception.routes');
const hrRoutes = require('./routes/hr.routes');
const remindersRoutes = require('./routes/reminders.routes');
const { mountStaticAndHealth } = require('./routes/website.routes');

const app = express();

app.use(cors());
app.use(express.json({ limit: '10mb' }));

// Mount all /api/* feature routers
app.use('/api', authRoutes);
app.use('/api', adminRoutes);
app.use('/api', chatRoutes);
app.use('/api', fxRoutes);
app.use('/api', customsRoutes);
app.use('/api', transportRoutes);
app.use('/api', jobsRoutes);
app.use('/api', financeRoutes);
app.use('/api', receptionRoutes);
app.use('/api', hrRoutes);
app.use('/api', remindersRoutes);

// Mount Website (public-site/), ERP Frontend (frontend/), /health, and catch-all 404
mountStaticAndHealth(app);

module.exports = app;
