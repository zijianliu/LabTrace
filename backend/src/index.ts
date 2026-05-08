import 'dotenv/config';
import express, { Application } from 'express';
import cors from 'cors';
import { errorHandler, notFoundHandler } from './middleware/errorHandler';
import { authService } from './services/authService';

import authRoutes from './routes/authRoutes';
import sampleRoutes from './routes/sampleRoutes';
import testRecordRoutes from './routes/testRecordRoutes';
import reviewRoutes from './routes/reviewRoutes';
import reportRoutes from './routes/reportRoutes';
import aiRoutes from './routes/aiRoutes';

const PORT = process.env.PORT || 3001;

const app: Application = express();

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use('/health', (req, res) => {
  res.json({
    success: true,
    message: 'LabTrace API is running',
    timestamp: new Date().toISOString()
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/samples', sampleRoutes);
app.use('/api/test-records', testRecordRoutes);
app.use('/api/reviews', reviewRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/ai', aiRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

async function initialize() {
  try {
    console.log('Initializing mock users...');
    await authService.initializeMockUsers();
    console.log('Mock users initialized successfully.');
    
    console.log('Available mock users:');
    console.log('  - Admin: username=admin, password=admin123');
    console.log('  - Tester: username=tester1, password=tester123');
    console.log('  - Tester: username=tester2, password=tester123');
    console.log('  - Reviewer: username=reviewer1, password=reviewer123');
  } catch (error) {
    console.error('Failed to initialize mock users:', error);
  }
}

app.listen(PORT, () => {
  console.log(`LabTrace Backend Server is running on port ${PORT}`);
  console.log(`Health check: http://localhost:${PORT}/health`);
  console.log(`API Base URL: http://localhost:${PORT}/api`);
  initialize();
});

export default app;
