import request from 'supertest';
import express from 'express';
import jwt from 'jsonwebtoken';
import { PrismaClient, UserRole, SampleType, Priority, SampleStatus } from '@prisma/client';
import sampleRoutes from '../src/routes/sampleRoutes';
import { errorHandler, notFoundHandler } from '../src/middleware/errorHandler';
import { canTransition, getAllowedTransitions, STATUS_TRANSITIONS } from '../src/utils/statusFlow';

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

describe('Status Transition Logic', () => {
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

  describe('Unit tests for canTransition', () => {
    describe('From PENDING_RECEIPT', () => {
      it('should allow transition to PENDING_TEST for ADMIN', () => {
        const result = canTransition(
          SampleStatus.PENDING_RECEIPT,
          SampleStatus.PENDING_TEST,
          UserRole.ADMIN
        );
        expect(result).toBe(true);
      });

      it('should allow transition to PENDING_TEST for TESTER', () => {
        const result = canTransition(
          SampleStatus.PENDING_RECEIPT,
          SampleStatus.PENDING_TEST,
          UserRole.TESTER
        );
        expect(result).toBe(true);
      });

      it('should NOT allow transition to PENDING_TEST for REVIEWER', () => {
        const result = canTransition(
          SampleStatus.PENDING_RECEIPT,
          SampleStatus.PENDING_TEST,
          UserRole.REVIEWER
        );
        expect(result).toBe(false);
      });

      it('should allow transition to RETURNED for ADMIN', () => {
        const result = canTransition(
          SampleStatus.PENDING_RECEIPT,
          SampleStatus.RETURNED,
          UserRole.ADMIN
        );
        expect(result).toBe(true);
      });

      it('should NOT allow transition to IN_TEST directly from PENDING_RECEIPT', () => {
        const result = canTransition(
          SampleStatus.PENDING_RECEIPT,
          SampleStatus.IN_TEST,
          UserRole.ADMIN
        );
        expect(result).toBe(false);
      });
    });

    describe('From PENDING_TEST', () => {
      it('should allow transition to IN_TEST for ADMIN', () => {
        const result = canTransition(
          SampleStatus.PENDING_TEST,
          SampleStatus.IN_TEST,
          UserRole.ADMIN
        );
        expect(result).toBe(true);
      });

      it('should allow transition to IN_TEST for TESTER', () => {
        const result = canTransition(
          SampleStatus.PENDING_TEST,
          SampleStatus.IN_TEST,
          UserRole.TESTER
        );
        expect(result).toBe(true);
      });

      it('should allow transition to RETURNED for ADMIN', () => {
        const result = canTransition(
          SampleStatus.PENDING_TEST,
          SampleStatus.RETURNED,
          UserRole.ADMIN
        );
        expect(result).toBe(true);
      });

      it('should NOT allow transition to PENDING_REVIEW from PENDING_TEST', () => {
        const result = canTransition(
          SampleStatus.PENDING_TEST,
          SampleStatus.PENDING_REVIEW,
          UserRole.ADMIN
        );
        expect(result).toBe(false);
      });
    });

    describe('From IN_TEST', () => {
      it('should allow transition to PENDING_REVIEW for ADMIN', () => {
        const result = canTransition(
          SampleStatus.IN_TEST,
          SampleStatus.PENDING_REVIEW,
          UserRole.ADMIN
        );
        expect(result).toBe(true);
      });

      it('should allow transition to PENDING_REVIEW for TESTER', () => {
        const result = canTransition(
          SampleStatus.IN_TEST,
          SampleStatus.PENDING_REVIEW,
          UserRole.TESTER
        );
        expect(result).toBe(true);
      });

      it('should NOT allow transition to REPORTED from IN_TEST', () => {
        const result = canTransition(
          SampleStatus.IN_TEST,
          SampleStatus.REPORTED,
          UserRole.ADMIN
        );
        expect(result).toBe(false);
      });
    });

    describe('From PENDING_REVIEW', () => {
      it('should allow transition to IN_TEST for REVIEWER', () => {
        const result = canTransition(
          SampleStatus.PENDING_REVIEW,
          SampleStatus.IN_TEST,
          UserRole.REVIEWER
        );
        expect(result).toBe(true);
      });

      it('should allow transition to REPORTED for REVIEWER', () => {
        const result = canTransition(
          SampleStatus.PENDING_REVIEW,
          SampleStatus.REPORTED,
          UserRole.REVIEWER
        );
        expect(result).toBe(true);
      });

      it('should NOT allow transition to PENDING_TEST from PENDING_REVIEW', () => {
        const result = canTransition(
          SampleStatus.PENDING_REVIEW,
          SampleStatus.PENDING_TEST,
          UserRole.REVIEWER
        );
        expect(result).toBe(false);
      });
    });

    describe('From REPORTED', () => {
      it('should allow transition to ARCHIVED for ADMIN', () => {
        const result = canTransition(
          SampleStatus.REPORTED,
          SampleStatus.ARCHIVED,
          UserRole.ADMIN
        );
        expect(result).toBe(true);
      });

      it('should allow transition to ARCHIVED for REVIEWER', () => {
        const result = canTransition(
          SampleStatus.REPORTED,
          SampleStatus.ARCHIVED,
          UserRole.REVIEWER
        );
        expect(result).toBe(true);
      });

      it('should NOT allow transition to PENDING_REVIEW from REPORTED', () => {
        const result = canTransition(
          SampleStatus.REPORTED,
          SampleStatus.PENDING_REVIEW,
          UserRole.ADMIN
        );
        expect(result).toBe(false);
      });
    });

    describe('From ARCHIVED', () => {
      it('should allow transition to REPORTED for ADMIN', () => {
        const result = canTransition(
          SampleStatus.ARCHIVED,
          SampleStatus.REPORTED,
          UserRole.ADMIN
        );
        expect(result).toBe(true);
      });

      it('should NOT allow transition to REPORTED for TESTER', () => {
        const result = canTransition(
          SampleStatus.ARCHIVED,
          SampleStatus.REPORTED,
          UserRole.TESTER
        );
        expect(result).toBe(false);
      });
    });

    describe('From RETURNED (terminal state)', () => {
      it('should NOT allow any transition from RETURNED', () => {
        const allStatuses = Object.values(SampleStatus);
        
        for (const toStatus of allStatuses) {
          const result = canTransition(
            SampleStatus.RETURNED,
            toStatus,
            UserRole.ADMIN
          );
          expect(result).toBe(false);
        }
      });
    });
  });

  describe('Unit tests for getAllowedTransitions', () => {
    it('should return correct allowed transitions for ADMIN from PENDING_RECEIPT', () => {
      const transitions = getAllowedTransitions(
        SampleStatus.PENDING_RECEIPT,
        UserRole.ADMIN
      );
      expect(transitions).toContain(SampleStatus.PENDING_TEST);
      expect(transitions).toContain(SampleStatus.RETURNED);
      expect(transitions.length).toBe(2);
    });

    it('should return correct allowed transitions for TESTER from PENDING_RECEIPT', () => {
      const transitions = getAllowedTransitions(
        SampleStatus.PENDING_RECEIPT,
        UserRole.TESTER
      );
      expect(transitions).toContain(SampleStatus.PENDING_TEST);
      expect(transitions).toContain(SampleStatus.RETURNED);
      expect(transitions.length).toBe(2);
    });

    it('should return empty transitions for REVIEWER from PENDING_RECEIPT', () => {
      const transitions = getAllowedTransitions(
        SampleStatus.PENDING_RECEIPT,
        UserRole.REVIEWER
      );
      expect(transitions.length).toBe(0);
    });

    it('should return correct allowed transitions for REVIEWER from PENDING_REVIEW', () => {
      const transitions = getAllowedTransitions(
        SampleStatus.PENDING_REVIEW,
        UserRole.REVIEWER
      );
      expect(transitions).toContain(SampleStatus.IN_TEST);
      expect(transitions).toContain(SampleStatus.REPORTED);
      expect(transitions.length).toBe(2);
    });
  });

  describe('API tests for status transition', () => {
    it('should successfully transition sample from PENDING_RECEIPT to PENDING_TEST', async () => {
      const sample = await prisma.sample.findFirst({
        where: { status: SampleStatus.PENDING_RECEIPT }
      });

      const response = await request(app)
        .post(`/api/samples/${sample?.id}/transition`)
        .set('Authorization', `Bearer ${tester1Token}`)
        .send({ newStatus: SampleStatus.PENDING_TEST });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.status).toBe(SampleStatus.PENDING_TEST);
    });

    it('should reject invalid transition (PENDING_RECEIPT to IN_TEST)', async () => {
      const sample = await prisma.sample.findFirst({
        where: { status: SampleStatus.PENDING_RECEIPT }
      });

      const response = await request(app)
        .post(`/api/samples/${sample?.id}/transition`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ newStatus: SampleStatus.IN_TEST });

      expect(response.status).toBe(403);
    });

    it('should reject transition without permission (REVIEWER cannot receive sample)', async () => {
      const sample = await prisma.sample.findFirst({
        where: { status: SampleStatus.PENDING_RECEIPT }
      });

      const response = await request(app)
        .post(`/api/samples/${sample?.id}/transition`)
        .set('Authorization', `Bearer ${reviewer1Token}`)
        .send({ newStatus: SampleStatus.PENDING_TEST });

      expect(response.status).toBe(403);
    });

    it('should successfully transition sample from IN_TEST to PENDING_REVIEW', async () => {
      const sample = await prisma.sample.findFirst({
        where: { status: SampleStatus.IN_TEST }
      });

      const response = await request(app)
        .post(`/api/samples/${sample?.id}/transition`)
        .set('Authorization', `Bearer ${tester1Token}`)
        .send({ newStatus: SampleStatus.PENDING_REVIEW });

      expect(response.status).toBe(200);
      expect(response.body.data.status).toBe(SampleStatus.PENDING_REVIEW);
    });

    it('should successfully transition sample from PENDING_REVIEW to REPORTED by REVIEWER', async () => {
      const sample = await prisma.sample.findFirst({
        where: { status: SampleStatus.PENDING_REVIEW }
      });

      const response = await request(app)
        .post(`/api/samples/${sample?.id}/transition`)
        .set('Authorization', `Bearer ${reviewer1Token}`)
        .send({ newStatus: SampleStatus.REPORTED });

      expect(response.status).toBe(200);
      expect(response.body.data.status).toBe(SampleStatus.REPORTED);
    });

    it('should successfully transition sample from PENDING_REVIEW back to IN_TEST (reject)', async () => {
      const sample = await prisma.sample.create({
        data: {
          sampleCode: `TEST-RETURN-${Date.now()}`,
          sampleName: '待退回测试样本',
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

      const response = await request(app)
        .post(`/api/samples/${sample.id}/transition`)
        .set('Authorization', `Bearer ${reviewer1Token}`)
        .send({ newStatus: SampleStatus.IN_TEST });

      expect(response.status).toBe(200);
      expect(response.body.data.status).toBe(SampleStatus.IN_TEST);
    });

    it('should GET allowed transitions endpoint', async () => {
      const sample = await prisma.sample.findFirst({
        where: { status: SampleStatus.PENDING_RECEIPT }
      });

      const response = await request(app)
        .get(`/api/samples/${sample?.id}/allowed-transitions`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(Array.isArray(response.body.data)).toBe(true);
    });
  });
});
