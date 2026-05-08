import request from 'supertest';
import express from 'express';
import jwt from 'jsonwebtoken';
import { PrismaClient, UserRole, SampleType, Priority, SampleStatus } from '@prisma/client';
import sampleRoutes from '../src/routes/sampleRoutes';
import { errorHandler, notFoundHandler } from '../src/middleware/errorHandler';

const prisma = new PrismaClient();

const app = express();
app.use(express.json());
app.use('/api/samples', sampleRoutes);
app.use(notFoundHandler);
app.use(errorHandler);

const JWT_SECRET = 'test-secret-key';

function generateToken(userId: string, username: string, role: UserRole): string {
  return jwt.sign({ userId, username, role }, JWT_SECRET, { expiresIn: '1h' });
}

describe('Sample Filter Logic', () => {
  let adminToken: string;
  let adminUser: any;

  beforeAll(async () => {
    const users = global.testUsers;
    adminUser = users.admin;
    adminToken = generateToken(adminUser.id, 'admin', UserRole.ADMIN);
  });

  describe('Filter by status', () => {
    it('should filter samples by status PENDING_RECEIPT', async () => {
      const response = await request(app)
        .get('/api/samples?status=PENDING_RECEIPT')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      
      const samples = response.body.data.data;
      samples.forEach((sample: any) => {
        expect(sample.status).toBe('PENDING_RECEIPT');
      });
    });

    it('should filter samples by status IN_TEST', async () => {
      const response = await request(app)
        .get('/api/samples?status=IN_TEST')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(response.status).toBe(200);
      
      const samples = response.body.data.data;
      samples.forEach((sample: any) => {
        expect(sample.status).toBe('IN_TEST');
      });
    });
  });

  describe('Filter by sampleType', () => {
    it('should filter samples by sampleType BLOOD', async () => {
      const response = await request(app)
        .get('/api/samples?sampleType=BLOOD')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(response.status).toBe(200);
      
      const samples = response.body.data.data;
      samples.forEach((sample: any) => {
        expect(sample.sampleType).toBe('BLOOD');
      });
    });

    it('should filter samples by sampleType URINE', async () => {
      const response = await request(app)
        .get('/api/samples?sampleType=URINE')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(response.status).toBe(200);
      
      const samples = response.body.data.data;
      samples.forEach((sample: any) => {
        expect(sample.sampleType).toBe('URINE');
      });
    });
  });

  describe('Filter by priority', () => {
    it('should filter samples by priority HIGH', async () => {
      const response = await request(app)
        .get('/api/samples?priority=HIGH')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(response.status).toBe(200);
      
      const samples = response.body.data.data;
      samples.forEach((sample: any) => {
        expect(sample.priority).toBe('HIGH');
      });
    });

    it('should filter samples by priority URGENT', async () => {
      const response = await request(app)
        .get('/api/samples?priority=URGENT')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(response.status).toBe(200);
      
      const samples = response.body.data.data;
      samples.forEach((sample: any) => {
        expect(sample.priority).toBe('URGENT');
      });
    });
  });

  describe('Search functionality', () => {
    it('should search samples by sampleCode', async () => {
      const response = await request(app)
        .get('/api/samples?search=TEST-SMP')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(response.status).toBe(200);
      
      const samples = response.body.data.data;
      expect(samples.length).toBeGreaterThan(0);
    });

    it('should search samples by sampleName', async () => {
      const response = await request(app)
        .get('/api/samples?search=测试样本')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(response.status).toBe(200);
      
      const samples = response.body.data.data;
      expect(samples.length).toBeGreaterThan(0);
    });

    it('should return empty results for non-existent search term', async () => {
      const response = await request(app)
        .get('/api/samples?search=NONEXISTENT123456')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(response.status).toBe(200);
      expect(response.body.data.data.length).toBe(0);
    });
  });

  describe('Pagination', () => {
    it('should return correct page and pageSize', async () => {
      const response = await request(app)
        .get('/api/samples?page=1&pageSize=2')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(response.status).toBe(200);
      expect(response.body.data.page).toBe(1);
      expect(response.body.data.pageSize).toBe(2);
      expect(response.body.data.data.length).toBeLessThanOrEqual(2);
    });

    it('should return correct total and totalPages', async () => {
      const response = await request(app)
        .get('/api/samples?page=1&pageSize=10')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(response.status).toBe(200);
      expect(response.body.data).toHaveProperty('total');
      expect(response.body.data).toHaveProperty('totalPages');
    });
  });

  describe('Combined filters', () => {
    it('should combine status and sampleType filters', async () => {
      const response = await request(app)
        .get('/api/samples?status=PENDING_RECEIPT&sampleType=BLOOD')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(response.status).toBe(200);
      
      const samples = response.body.data.data;
      samples.forEach((sample: any) => {
        expect(sample.status).toBe('PENDING_RECEIPT');
        expect(sample.sampleType).toBe('BLOOD');
      });
    });

    it('should combine search with pagination', async () => {
      const response = await request(app)
        .get('/api/samples?search=TEST&page=1&pageSize=5')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(response.status).toBe(200);
      expect(response.body.data.data.length).toBeLessThanOrEqual(5);
    });
  });

  describe('Invalid filter parameters', () => {
    it('should reject invalid status value', async () => {
      const response = await request(app)
        .get('/api/samples?status=INVALID_STATUS')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(response.status).toBe(400);
    });

    it('should reject invalid sampleType value', async () => {
      const response = await request(app)
        .get('/api/samples?sampleType=INVALID_TYPE')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(response.status).toBe(400);
    });

    it('should reject invalid page number (negative)', async () => {
      const response = await request(app)
        .get('/api/samples?page=-1')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(response.status).toBe(400);
    });

    it('should reject invalid pageSize (too large)', async () => {
      const response = await request(app)
        .get('/api/samples?pageSize=101')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(response.status).toBe(400);
    });
  });
});
