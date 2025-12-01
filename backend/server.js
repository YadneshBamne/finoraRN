require('dotenv').config();
const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const plaidRoutes = require('./routes/plaid');
const agentRoutes = require('./routes/agents');
const db = require('./utils/db');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

// Request logging
app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} - ${req.method} ${req.path}`);
  next();
});

// Health check
app.get('/', (req, res) => {
  res.json({
    status: 'ok',
    message: 'Financial Coach AI Backend',
    version: '1.0.0',
    timestamp: new Date().toISOString(),
  });
});

// Routes
app.use('/api/plaid', plaidRoutes);
app.use('/api/agents', agentRoutes);

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('Error:', err);
  res.status(500).json({
    success: false,
    error: err.message || 'Internal server error',
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    error: 'Route not found',
  });
});

// Initialize database and start server
async function startServer() {
  try {
    await db.init();
    console.log('Database initialized');

    app.listen(PORT, () => {
      console.log(`
╔════════════════════════════════════════╗
║   Financial Coach AI Backend          ║
║   Server running on port ${PORT}        ║
║   Environment: ${process.env.NODE_ENV || 'development'}           ║
╚════════════════════════════════════════╝

Available endpoints:
- GET  /
- POST /api/plaid/create_link_token
- POST /api/plaid/exchange_public_token
- GET  /api/plaid/accounts/:userId
- GET  /api/plaid/transactions/:userId
- GET  /api/plaid/status/:userId
- POST /api/agents/analyze/:userId
- GET  /api/agents/spending/:userId
- GET  /api/agents/risks/:userId
- POST /api/agents/savings/:userId
- GET  /api/agents/anomalies/:userId
      `);
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
}

startServer();

module.exports = app;
