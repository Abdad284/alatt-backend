const express = require('express');
const cors = require('cors');
require('dotenv').config();

const dashboardRoutes = require('./routes/dashboardRoutes');
const interventionRoutes = require('./routes/interventionRoutes');
const networkRoutes = require('./routes/networkRoutes');
const ussdRoutes = require('./routes/ussdRoutes');
const extraRoutes = require('./routes/extraRoutes');
const authRoutes = require('./routes/authRoutes'); // <-- Added

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Registered Endpoints
app.use('/api/auth', authRoutes); // <-- Added (/api/auth/register, /api/auth/login)
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/interventions', interventionRoutes);
app.use('/api/network', networkRoutes);
app.use('/api/ussd', ussdRoutes);
app.use('/api/services', extraRoutes);

app.get('/api/health', (req, res) => {
  res.json({ status: 'ALAT AgentPro Backend is live', timestamp: new Date().toISOString() });
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});