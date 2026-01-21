require('dotenv').config();

const express = require('express');
const cors = require('cors');
const path = require('path');

const partiesRouter = require('./routes/parties');
const rsvpsRouter = require('./routes/rsvps');
const sms = require('./services/sms');
const scheduler = require('./services/scheduler');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// API routes
app.use('/api/parties', partiesRouter);
app.use('/api/parties', rsvpsRouter);

// Error handler
app.use((err, req, res, next) => {
  console.error('Error:', err.message);
  res.status(500).json({ error: err.message });
});

// Initialize services
sms.initTwilio();
scheduler.startScheduler();

// Start server
app.listen(PORT, () => {
  console.log(`Party Reminder App running at http://localhost:${PORT}`);
});
