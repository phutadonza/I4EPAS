require('dotenv').config();
const express = require('express');
const cors = require('cors');

const authRoutes = require('./routes/auth');
const organizationRoutes = require('./routes/organizations');
const assessmentRoutes = require('./routes/assessments');
const scoreRoutes = require('./routes/scores');
const priorityRoutes = require('./routes/priority');
const planRoutes = require('./routes/plans');
const masterRoutes = require('./routes/master');
const adminRoutes = require('./routes/admin');
const exportRoutes = require('./routes/export');
const exportPdfRoutes = require('./routes/exportPdf');
const compareRoutes = require('./routes/compare');

const app = express();

app.use(cors());
app.use(express.json());

app.use('/api/auth', authRoutes);
app.use('/api/organizations', organizationRoutes);
app.use('/api/assessments', compareRoutes);
app.use('/api/assessments', assessmentRoutes);
app.use('/api/assessments', scoreRoutes);
app.use('/api/assessments', priorityRoutes);
app.use('/api/assessments', planRoutes);
app.use('/api/master', masterRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/assessments', exportRoutes);
app.use('/api/assessments', exportPdfRoutes);

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});

app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(err.status || 500).json({ error: err.message || 'Internal server error' });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`ID4MAS API running on port ${PORT}`);
});
