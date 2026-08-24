import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import kenRoutes from './routes/kenRoutes';
import cspRoutes from './routes/cspRoutes';
import { loadDatabase } from './services/databaseService';

// Load environment variables
dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Routes
app.use('/api/ken', kenRoutes);
app.use('/api/csp', cspRoutes);

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Database reload endpoint (for admin use)
app.post('/api/admin/reload-database', (req, res) => {
  try {
    loadDatabase();
    res.json({ success: true, message: 'Database reloaded successfully' });
  } catch (error: any) {
    res.status(500).json({ error: 'Failed to reload database', details: error.message });
  }
});

// Debug endpoint: view loaded CSP profiles
app.get('/api/admin/csp-profiles', (req, res) => {
  const { getAllCSPProfiles } = require('./services/databaseService');
  res.json(getAllCSPProfiles());
});

// Global error handler
app.use((err: Error, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error('Unhandled error:', err);
  res.status(500).json({ error: 'Internal server error. Please try again later.' });
});

// Load database and start server
loadDatabase();

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Backend server running on http://localhost:${PORT}`);
});

export default app;
