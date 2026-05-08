import request from 'supertest';
import express from 'express';
import jwt from 'jsonwebtoken';
import { PrismaClient, UserRole, SampleType, Priority, SampleStatus } from '@prisma/client';
import reviewRoutes from '../src/routes/reviewRoutes';
import sampleRoutes from '../src/routes/sampleRoutes';
import { errorHandler, notFoundHandler } from '../src/middleware/errorHandler';

const prisma = new PrismaClient();

const app = express();
app.use(express.json());
app.use('/api/reviews', reviewRoutes);
app.use('/api/samples', sampleRoutes);
app.use(notFoundHandler);
app.use(errorHandler);

const JWT_SECRET = 'test-secret-key';

function generateToken(userId: string, username: string, role: UserRole): string {
  return jwt.sign({ userId, username, role }, JWT_SECRET, { expiresIn: '1h' });
}

describe('Review Logic Tests', () => {
  let adminToken: string;
  let tester1Token: string;
  let reviewer1Token: string;
  let adminUser: any;
  let tester1User: any;
  let reviewer1User: any;

  beforeAll(async () => {
    const users = global.testUsers;
    adminUser = users.admin;
    tester1User = users.tester1;
    reviewer1User = users.reviewer1;
    adminToken = generateToken(adminUser.id, 'admin', UserRole.ADMIN);
    tester1Token = generateToken(tester1User.id, 'tester1', UserRole.TESTER);
    reviewer1Token = generateToken(reviewer1User.id, 'reviewer1', UserRole.REVIEWER);
  });

  describe('Pending Reviews Endpoint', () => {
    it('should allow REVIEWER to view pending reviews', async () => {
      const response = await request(app)
        .get('/api/reviews/pending')
        .set('Authorization', `Bearer ${reviewer1Token}`);

      expect(response.status).toBe(200);
      expect(Array.isArray(response.body.data)).toBe(true);
    });

    it('should allow ADMIN to view pending reviews', async () => {
      const response = await request(app)
        .get('/api/reviews/pending')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(response.status).toBe(200);
    });

    it('should NOT allow TESTER to view pending reviews', async () => {
      const response = await request(app)
        .get('/api/reviews/pending')
        .set('Authorization', `Bearer ${tester1Token}`);

      expect(response.status).toBe(403);
    });
  });

  describe('Create Review (Pass)', () => {
    it('should allow REVIEWER to pass a review', async () => {
      const sample = await prisma.sample.create({
        data: {
          sampleCode: `REVIEW-PASS-${Date.now()}`,
          sampleName: '待复核通过样本',
          sampleType: SampleType.BLOOD,
          submissionUnit: '测试科室',
          submitter: '测试人',
          testItems: '常规检测',
          status: SampleStatus.PENDING_REVIEW,
          priority: Priority.NORMAL,
          receiverId: tester1User.id,
          responsibleTesterId: tester1User.id,
          receivedAt: new Date()
        }
      });

      const reviewData = {
        sampleId: sample.id,
        isPassed: true,
        reason: '检测结果正常，复核通过'
      };

      const response = await request(app)
        .post('/api/reviews')
        .set('Authorization', `Bearer ${reviewer1Token}`)
        .send(reviewData);

      expect(response.status).toBe(201);
      expect(response.body.success).toBe(true);
      expect(response.body.data.isPassed).toBe(true);

      const updatedSample = await prisma.sample.findUnique({
        where: { id: sample.id }
      });
      expect(updatedSample?.status).toBe(SampleStatus.REPORTED);
    });

    it('should allow ADMIN to pass a review', async () => {
      const sample = await prisma.sample.create({
        data: {
          sampleCode: `REVIEW-PASS-ADMIN-${Date.now()}`,
          sampleName: '管理员复核通过样本',
          sampleType: SampleType.URINE,
          submissionUnit: '测试科室',
          submitter: '测试人',
          testItems: '尿常规',
          status: SampleStatus.PENDING_REVIEW,
          priority: Priority.NORMAL,
          receiverId: tester1User.id,
          responsibleTesterId: tester1User.id,
          receivedAt: new Date()
        }
      });

      const reviewData = {
        sampleId: sample.id,
        isPassed: true
      };

      const response = await request(app)
        .post('/api/reviews')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(reviewData);

      expect(response.status).toBe(201);
    });

    it('should create a report after review is passed', async () => {
      const sample = await prisma.sample.create({
        data: {
          sampleCode: `REVIEW-REPORT-${Date.now()}`,
          sampleName: '复核通过后生成报告样本',
          sampleType: SampleType.BLOOD,
          submissionUnit: '测试科室',
          submitter: '测试人',
          testItems: '常规检测',
          status: SampleStatus.PENDING_REVIEW,
          priority: Priority.NORMAL,
          receiverId: tester1User.id,
          responsibleTesterId: tester1User.id,
          receivedAt: new Date()
        }
      });

      const reviewData = {
        sampleId: sample.id,
        isPassed: true
      };

      await request(app)
        .post('/api/reviews')
        .set('Authorization', `Bearer ${reviewer1Token}`)
        .send(reviewData);

      const report = await prisma.report.findFirst({
        where: { sampleId: sample.id }
      });

      expect(report).not.toBeNull();
      expect(report?.status).toBe('DRAFT');
    });
  });

  describe('Create Review (Reject)', () => {
    it('should allow REVIEWER to reject a review', async () => {
      const sample = await prisma.sample.create({
        data: {
          sampleCode: `REVIEW-REJECT-${Date.now()}`,
          sampleName: '待复核退回样本',
          sampleType: SampleType.BLOOD,
          submissionUnit: '测试科室',
          submitter: '测试人',
          testItems: '常规检测',
          status: SampleStatus.PENDING_REVIEW,
          priority: Priority.NORMAL,
          receiverId: tester1User.id,
          responsibleTesterId: tester1User.id,
          receivedAt: new Date()
        }
      });

      const reviewData = {
        sampleId: sample.id,
        isPassed: false,
        reason: '检测结果异常，需要重新检测'
      };

      const response = await request(app)
        .post('/api/reviews')
        .set('Authorization', `Bearer ${reviewer1Token}`)
        .send(reviewData);

      expect(response.status).toBe(201);
      expect(response.body.success).toBe(true);
      expect(response.body.data.isPassed).toBe(false);
      expect(response.body.data.reason).toBe(reviewData.reason);

      const updatedSample = await prisma.sample.findUnique({
        where: { id: sample.id }
      });
      expect(updatedSample?.status).toBe(SampleStatus.IN_TEST);
    });

    it('should NOT require reason for passing review', async () => {
      const sample = await prisma.sample.create({
        data: {
          sampleCode: `REVIEW-NO-REASON-${Date.now()}`,
          sampleName: '复核无需原因样本',
          sampleType: SampleType.BLOOD,
          submissionUnit: '测试科室',
          submitter: '测试人',
          testItems: '常规检测',
          status: SampleStatus.PENDING_REVIEW,
          priority: Priority.NORMAL,
          receiverId: tester1User.id,
          responsibleTesterId: tester1User.id,
          receivedAt: new Date()
        }
      });

      const reviewData = {
        sampleId: sample.id,
        isPassed: true
      };

      const response = await request(app)
        .post('/api/reviews')
        .set('Authorization', `Bearer ${reviewer1Token}`)
        .send(reviewData);

      expect(response.status).toBe(201);
    });
  });

  describe('Review Permissions', () => {
    it('should NOT allow TESTER to create reviews', async () => {
      const sample = await prisma.sample.findFirst({
        where: { status: SampleStatus.PENDING_REVIEW }
      });

      const reviewData = {
        sampleId: sample?.id,
        isPassed: true
      };

      const response = await request(app)
        .post('/api/reviews')
        .set('Authorization', `Bearer ${tester1Token}`)
        .send(reviewData);

      expect(response.status).toBe(403);
    });

    it('should NOT allow reviewing sample not in PENDING_REVIEW status', async () => {
      const sample = await prisma.sample.findFirst({
        where: { status: SampleStatus.IN_TEST }
      });

      const reviewData = {
        sampleId: sample?.id,
        isPassed: true
      };

      const response = await request(app)
        .post('/api/reviews')
        .set('Authorization', `Bearer ${reviewer1Token}`)
        .send(reviewData);

      expect(response.status).toBe(400);
    });
  });

  describe('Review Records Query', () => {
    it('should get review records by sampleId', async () => {
      const sample = await prisma.sample.create({
        data: {
          sampleCode: `REVIEW-QUERY-${Date.now()}`,
          sampleName: '复核查询样本',
          sampleType: SampleType.BLOOD,
          submissionUnit: '测试科室',
          submitter: '测试人',
          testItems: '常规检测',
          status: SampleStatus.PENDING_REVIEW,
          priority: Priority.NORMAL,
          receiverId: tester1User.id,
          responsibleTesterId: tester1User.id,
          receivedAt: new Date()
        }
      });

      await prisma.reviewRecord.create({
        data: {
          sampleId: sample.id,
          reviewerId: reviewer1User.id,
          isPassed: true
        }
      });

      const response = await request(app)
        .get(`/api/reviews/sample/${sample.id}`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(response.status).toBe(200);
      expect(Array.isArray(response.body.data)).toBe(true);
      expect(response.body.data.length).toBeGreaterThan(0);
    });
  });

  describe('Validation Tests', () => {
    it('should reject review without sampleId', async () => {
      const reviewData = {
        isPassed: true
      };

      const response = await request(app)
        .post('/api/reviews')
        .set('Authorization', `Bearer ${reviewer1Token}`)
        .send(reviewData);

      expect(response.status).toBe(400);
    });

    it('should reject review without isPassed', async () => {
      const sample = await prisma.sample.findFirst({
        where: { status: SampleStatus.PENDING_REVIEW }
      });

      const reviewData = {
        sampleId: sample?.id
      };

      const response = await request(app)
        .post('/api/reviews')
        .set('Authorization', `Bearer ${reviewer1Token}`)
        .send(reviewData);

      expect(response.status).toBe(400);
    });

    it('should reject review with invalid sampleId', async () => {
      const reviewData = {
        sampleId: 'invalid-uuid',
        isPassed: true
      };

      const response = await request(app)
        .post('/api/reviews')
        .set('Authorization', `Bearer ${reviewer1Token}`)
        .send(reviewData);

      expect(response.status).toBe(400);
    });
  });
});
