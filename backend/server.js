const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const path = require('path');
const fs = require('fs');
require('dotenv').config();

const { initializeDatabase } = require('./db/database');
const settingsRoutes = require('./routes/settings');
const jiraRoutes = require('./routes/jira');
const templatesRoutes = require('./routes/templates');
const testplanRoutes = require('./routes/testplan');

const app = express();
const PORT = process.env.PORT || 3001;

// Create necessary directories
['data', 'uploads/templates', '.tmp'].forEach(dir => {
  const fullPath = path.join(__dirname, dir);
  if (!fs.existsSync(fullPath)) fs.mkdirSync(fullPath, { recursive: true });
});

initializeDatabase();

app.use(cors({ origin: ['http://localhost:3000', 'http://localhost:5173'] }));
app.use(morgan('dev'));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

app.use('/api/settings', settingsRoutes);
app.use('/api/jira', jiraRoutes);
app.use('/api/templates', templatesRoutes);
app.use('/api/testplan', testplanRoutes);

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(err.status || 500).json({ error: err.message || 'Internal server error' });
});

app.listen(PORT, () => {
  console.log(`\n🚀 Test Plan Agent backend running at http://localhost:${PORT}\n`);
});
