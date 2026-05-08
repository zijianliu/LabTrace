import request from 'supertest';
import express from 'express';
import jwt from 'jsonwebtoken';
import { PrismaClient } from '@prisma/client';
import { UserRole, SampleType, Priority, SampleStatus } from '../src/types';
import sampleRoutes from '../src/routes/sampleRoutes';
import authRoutes from '../src/routes/authRoutes';
import { errorHandler, notFoundHandler } from '../src/middleware/errorHandler';

const prisma = new PrismaClient();

const app = express();
app.use(express.json());
app.use('/api/samples', sampleRoutes);
app.use('/api/auth', authRoutes);
app.use(notFoundHandler);
app.use(errorHandler);

const JWT_SECRET = 'test-secret-key';

const ADMIN: UserRole = 'ADMIN';
const TESTER: UserRole = 'TESTER';
const BLOOD: SampleType = 'BLOOD';
const PENDING_RECEIPT: SampleStatus = 'PENDING_RECEIPT';
const NORMAL: Priority = 'NORMAL';
const HIGH: Priority = 'HIGH';

function generateToken(userId: string, username: string, role: UserRole): string {
  return jwt.sign({ userId, username, role }, JWT_SECRET, { expiresIn: '1h' });
}

describe('Sample CRUD Operations', () => {
  let adminToken: string;
  let tester1Token: string;
  let adminUser: any;
  let tester1User: any;

  beforeAll(async () => {
    const users = global.testUsers;
    adminUser = users.admin;
    tester1User = users.tester1;
    adminToken = generateToken(adminUser.id, 'admin', ADMIN);
    tester1Token = generateToken(tester1User.id, 'tester1', TESTER);
  });

  describe('GET /api/samples', () => {
    it('should return paginated samples list', async () => {
      const response = await request(app)
        .get('/api/samples')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveProperty('data');
      expect(response.body.data).toHaveProperty('total');
      expect(response.body.data.data.length).toBeGreaterThan(0);
    });

    it('should require authentication', async () => {
      const response = await request(app).get('/api/samples');
      expect(response.status).toBe(401);
    });
  });

  describe('GET /api/samples/:id', () => {
    it('should return sample by id', async () => {
      const samples = await prisma.sample.findMany({ take: 1 });
      const sample = samples[0];

      const response = await request(app)
        .get(`/api/samples/${sample.id}`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.id).toBe(sample.id);
      expect(response.body.data.sampleCode).toBe(sample.sampleCode);
    });

    it('should return 404 for non-existent sample', async () => {
      const fakeId = '00000000-0000-0000-0000-000000000000';
      const response = await request(app)
        .get(`/api/samples/${fakeId}`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(response.status).toBe(404);
    });
  });

  describe('POST /api/samples', () => {
    it('should create a new sample', async () => {
      const sampleData = {
        sampleCode: `NEW-SMP-${Date.now()}`,
        sampleName: '新建测试样本',
        sampleType: BLOOD,
        submissionUnit: '新建科室',
        submitter: '新建人',
        testItems: '新建检测项目',
        priority: NORMAL
      };

      const response = await request(app)
        .post('/api/samples')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(sampleData);

      expect(response.status).toBe(201);
      expect(response.body.success).toBe(true);
      expect(response.body.data.sampleCode).toBe(sampleData.sampleCode);
      expect(response.body.data.status).toBe(PENDING_RECEIPT);
    });

    it('should validate required fields', async () => {
      const invalidData = {
        sampleName: '缺少必填字段'
      };

      const response = await request(app)
        .post('/api/samples')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(invalidData);

      expect(response.status).toBe(400);
    });

    it('should reject duplicate sampleCode', async () => {
      const existingSample = await prisma.sample.findFirst();
      
      const duplicateData = {
        sampleCode: existingSample?.sampleCode,
        sampleName: '重复编号样本',
        sampleType: BLOOD,
        submissionUnit: '测试科室',
        submitter: '测试人',
        testItems: '常规检测'
      };

      const response = await request(app)
        .post('/api/samples')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(duplicateData);

      expect(response.status).toBe(409);
    });
  });

  describe('PUT /api/samples/:id', () => {
    it('should update sample', async () => {
      const sample = await prisma.sample.findFirst({ 
        where: { status: PENDING_RECEIPT } 
      });

      const updateData = {
        sampleName: '更新后的样本名称',
        priority: HIGH
      };

      const response = await request(app)
        .put(`/api/samples/${sample?.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send(updateData);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.sampleName).toBe(updateData.sampleName);
      expect(response.body.data.priority).toBe(updateData.priority);
    });
  });

  describe('DELETE /api/samples/:id', () => {
    it('should delete sample (admin only)', async () => {
      const sample = await prisma.sample.findFirst({ 
        where: { status: PENDING_RECEIPT } 
      });

      const response = await request(app)
        .delete(`/api/samples/${sample?.id}`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);

      const deletedSample = await prisma.sample.findUnique({
        where: { id: sample?.id }
      });
      expect(deletedSample).toBeNull();
    });

    it('should forbid non-admin from deleting samples', async () => {
      const sample = await prisma.sample.findFirst();

      const response = await request(app)
        .delete(`/api/samples/${sample?.id}`)
        .set('Authorization', `Bearer ${tester1Token}`);

      expect(response.status).toBe(403);
    });
  });
});
