import request from 'supertest';
import express from 'express';
import jwt from 'jsonwebtoken';
import { PrismaClient, UserRole, SampleType, Priority, SampleStatus } from '@prisma/client';
import sampleRoutes from '../src/routes/sampleRoutes';
import testRecordRoutes from '../src/routes/testRecordRoutes';
import { errorHandler, notFoundHandler } from '../src/middleware/errorHandler';
import { sampleService } from '../src/services/sampleService';

const prisma = new PrismaClient();

const app = express();
app.use(express.json());
app.use('/api/samples', sampleRoutes);
app.use('/api/test-records', testRecordRoutes);
app.use(notFoundHandler);
app.use(errorHandler);

const JWT_SECRET = 'test-secret-key';

function generateToken(userId: string, username: string, role: UserRole): string {
  return jwt.sign({ userId, username, role }, JWT_SECRET, { expiresIn: '1h' });
}

describe('Permission Logic Tests', () => {
  let adminToken: string;
  let tester1Token: string;
  let tester2Token: string;
  let reviewer1Token: string;
  let adminUser: any;
  let tester1User: any;
  let tester2User: any;
  let reviewer1User: any;

  beforeAll(async () => {
    const users = global.testUsers;
    adminUser = users.admin;
    tester1User = users.tester1;
    tester2User = users.tester2;
    reviewer1User = users.reviewer1;
    adminToken = generateToken(adminUser.id, 'admin', UserRole.ADMIN);
    tester1Token = generateToken(tester1User.id, 'tester1', UserRole.TESTER);
    tester2Token = generateToken(tester2User.id, 'tester2', UserRole.TESTER);
    reviewer1Token = generateToken(reviewer1User.id, 'reviewer1', UserRole.REVIEWER);
  });

  describe('Test Record Permissions', () => {
    describe('Adding test records', () => {
      it('should allow responsible tester to add test records to their assigned sample', async () => {
        const sample = await prisma.sample.findFirst({
          where: { 
            status: SampleStatus.IN_TEST,
            responsibleTesterId: tester1User.id
          }
        });

        const testRecordData = {
          sampleId: sample?.id,
          testItem: '白细胞计数',
          testMethod: '流式细胞术',
          testResult: '5.5 x 10^9/L',
          remark: '在正常范围内'
        };

        const response = await request(app)
          .post('/api/test-records')
          .set('Authorization', `Bearer ${tester1Token}`)
          .send(testRecordData);

        expect(response.status).toBe(201);
        expect(response.body.success).toBe(true);
      });

      it('should NOT allow tester to add test records to sample assigned to another tester', async () => {
        const sample = await prisma.sample.findFirst({
          where: { 
            status: SampleStatus.IN_TEST,
            responsibleTesterId: tester1User.id
          }
        });

        const testRecordData = {
          sampleId: sample?.id,
          testItem: '红细胞计数',
          testMethod: '流式细胞术',
          testResult: '4.8 x 10^12/L'
        };

        const response = await request(app)
          .post('/api/test-records')
          .set('Authorization', `Bearer ${tester2Token}`)
          .send(testRecordData);

        expect(response.status).toBe(403);
      });

      it('should allow ADMIN to add test records to any sample', async () => {
        const sample = await prisma.sample.findFirst({
          where: { 
            status: SampleStatus.IN_TEST,
            responsibleTesterId: tester1User.id
          }
        });

        const testRecordData = {
          sampleId: sample?.id,
          testItem: '血红蛋白',
          testMethod: '比色法',
          testResult: '145 g/L'
        };

        const response = await request(app)
          .post('/api/test-records')
          .set('Authorization', `Bearer ${adminToken}`)
          .send(testRecordData);

        expect(response.status).toBe(201);
      });

      it('should NOT allow adding test records to sample not in IN_TEST or PENDING_REVIEW', async () => {
        const sample = await prisma.sample.findFirst({
          where: { status: SampleStatus.PENDING_RECEIPT }
        });

        const testRecordData = {
          sampleId: sample?.id,
          testItem: '测试项目',
          testResult: '测试结果'
        };

        const response = await request(app)
          .post('/api/test-records')
          .set('Authorization', `Bearer ${adminToken}`)
          .send(testRecordData);

        expect(response.status).toBe(400);
      });
    });

    describe('Editing test records', () => {
      it('should allow tester to edit their own test records', async () => {
        const sample = await prisma.sample.findFirst({
          where: { 
            status: SampleStatus.IN_TEST,
            responsibleTesterId: tester1User.id
          }
        });

        const testRecord = await prisma.testRecord.create({
          data: {
            sampleId: sample!.id,
            testItem: '待编辑测试',
            testResult: '待编辑结果',
            testerId: tester1User.id
          }
        });

        const updateData = {
          testResult: '已更新的结果',
          remark: '已更新备注'
        };

        const response = await request(app)
          .put(`/api/test-records/${testRecord.id}`)
          .set('Authorization', `Bearer ${tester1Token}`)
          .send(updateData);

        expect(response.status).toBe(200);
        expect(response.body.data.testResult).toBe(updateData.testResult);
      });

      it('should NOT allow tester to edit test records created by another tester', async () => {
        const sample = await prisma.sample.findFirst({
          where: { 
            status: SampleStatus.IN_TEST,
            responsibleTesterId: tester1User.id
          }
        });

        const testRecord = await prisma.testRecord.create({
          data: {
            sampleId: sample!.id,
            testItem: '其他测试',
            testResult: '其他结果',
            testerId: tester1User.id
          }
        });

        const updateData = {
          testResult: '尝试更新结果'
        };

        const response = await request(app)
          .put(`/api/test-records/${testRecord.id}`)
          .set('Authorization', `Bearer ${tester2Token}`)
          .send(updateData);

        expect(response.status).toBe(403);
      });

      it('should NOT allow editing test records when sample is in PENDING_REVIEW', async () => {
        const sample = await prisma.sample.findFirst({
          where: { status: SampleStatus.PENDING_REVIEW }
        });

        const testRecord = await prisma.testRecord.create({
          data: {
            sampleId: sample!.id,
            testItem: '测试项目',
            testResult: '测试结果',
            testerId: tester2User.id
          }
        });

        const updateData = {
          testResult: '尝试更新'
        };

        const response = await request(app)
          .put(`/api/test-records/${testRecord.id}`)
          .set('Authorization', `Bearer ${tester2Token}`)
          .send(updateData);

        expect(response.status).toBe(400);
      });
    });

    describe('Deleting test records', () => {
      it('should allow tester to delete their own test records', async () => {
        const sample = await prisma.sample.findFirst({
          where: { 
            status: SampleStatus.IN_TEST,
            responsibleTesterId: tester1User.id
          }
        });

        const testRecord = await prisma.testRecord.create({
          data: {
            sampleId: sample!.id,
            testItem: '待删除测试',
            testResult: '待删除结果',
            testerId: tester1User.id
          }
        });

        const response = await request(app)
          .delete(`/api/test-records/${testRecord.id}`)
          .set('Authorization', `Bearer ${tester1Token}`);

        expect(response.status).toBe(200);
      });

      it('should NOT allow tester to delete test records created by another tester', async () => {
        const sample = await prisma.sample.findFirst({
          where: { 
            status: SampleStatus.IN_TEST,
            responsibleTesterId: tester1User.id
          }
        });

        const testRecord = await prisma.testRecord.create({
          data: {
            sampleId: sample!.id,
            testItem: '其他测试',
            testResult: '其他结果',
            testerId: tester1User.id
          }
        });

        const response = await request(app)
          .delete(`/api/test-records/${testRecord.id}`)
          .set('Authorization', `Bearer ${tester2Token}`);

        expect(response.status).toBe(403);
      });
    });
  });

  describe('Sample Editing Permissions', () => {
    it('should allow ADMIN to edit any sample', async () => {
      const sample = await prisma.sample.findFirst({
        where: { status: SampleStatus.PENDING_RECEIPT }
      });

      const updateData = {
        sampleName: '管理员更新的样本名称'
      };

      const response = await request(app)
        .put(`/api/samples/${sample?.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send(updateData);

      expect(response.status).toBe(200);
      expect(response.body.data.sampleName).toBe(updateData.sampleName);
    });

    it('should allow responsible tester to edit their assigned sample', async () => {
      const sample = await prisma.sample.findFirst({
        where: { 
          status: SampleStatus.IN_TEST,
          responsibleTesterId: tester1User.id
        }
      });

      const updateData = {
        sampleName: '检测员更新的样本名称'
      };

      const response = await request(app)
        .put(`/api/samples/${sample?.id}`)
        .set('Authorization', `Bearer ${tester1Token}`)
        .send(updateData);

      expect(response.status).toBe(200);
    });

    it('should NOT allow tester to edit sample not assigned to them', async () => {
      const sample = await prisma.sample.findFirst({
        where: { 
          status: SampleStatus.IN_TEST,
          responsibleTesterId: tester1User.id
        }
      });

      const updateData = {
        sampleName: '尝试更新'
      };

      const response = await request(app)
        .put(`/api/samples/${sample?.id}`)
        .set('Authorization', `Bearer ${tester2Token}`)
        .send(updateData);

      expect(response.status).toBe(403);
    });
  });

  describe('Sample Deletion Permissions', () => {
    it('should allow ADMIN to delete samples', async () => {
      const sample = await prisma.sample.create({
        data: {
          sampleCode: `DEL-TEST-${Date.now()}`,
          sampleName: '待删除测试样本',
          sampleType: SampleType.BLOOD,
          submissionUnit: '测试科室',
          submitter: '测试人',
          testItems: '常规检测',
          status: SampleStatus.PENDING_RECEIPT,
          priority: Priority.NORMAL
        }
      });

      const response = await request(app)
        .delete(`/api/samples/${sample.id}`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(response.status).toBe(200);
    });

    it('should NOT allow TESTER to delete samples', async () => {
      const sample = await prisma.sample.findFirst({
        where: { status: SampleStatus.PENDING_RECEIPT }
      });

      const response = await request(app)
        .delete(`/api/samples/${sample?.id}`)
        .set('Authorization', `Bearer ${tester1Token}`);

      expect(response.status).toBe(403);
    });

    it('should NOT allow REVIEWER to delete samples', async () => {
      const sample = await prisma.sample.findFirst({
        where: { status: SampleStatus.PENDING_RECEIPT }
      });

      const response = await request(app)
        .delete(`/api/samples/${sample?.id}`)
        .set('Authorization', `Bearer ${reviewer1Token}`);

      expect(response.status).toBe(403);
    });
  });

  describe('User Management Permissions', () => {
    it('should allow ADMIN to view all users', async () => {
      const response = await request(app)
        .get('/api/auth/users')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(response.status).toBe(200);
      expect(Array.isArray(response.body.data)).toBe(true);
    });

    it('should NOT allow TESTER to view all users', async () => {
      const response = await request(app)
        .get('/api/auth/users')
        .set('Authorization', `Bearer ${tester1Token}`);

      expect(response.status).toBe(403);
    });
  });

  describe('canEditSample Service Unit Tests', () => {
    it('should return true for ADMIN editing any sample', async () => {
      const sample = await prisma.sample.findFirst();
      
      const result = await sampleService.canEditSample(
        sample!.id,
        adminUser.id,
        UserRole.ADMIN
      );

      expect(result).toBe(true);
    });

    it('should return true for responsible TESTER editing their sample', async () => {
      const sample = await prisma.sample.findFirst({
        where: { responsibleTesterId: tester1User.id }
      });
      
      const result = await sampleService.canEditSample(
        sample!.id,
        tester1User.id,
        UserRole.TESTER
      );

      expect(result).toBe(true);
    });

    it('should return false for TESTER editing sample assigned to another tester', async () => {
      const sample = await prisma.sample.findFirst({
        where: { responsibleTesterId: tester1User.id }
      });
      
      const result = await sampleService.canEditSample(
        sample!.id,
        tester2User.id,
        UserRole.TESTER
      );

      expect(result).toBe(false);
    });

    it('should return false for non-existent sample', async () => {
      const fakeId = '00000000-0000-0000-0000-000000000000';
      
      const result = await sampleService.canEditSample(
        fakeId,
        adminUser.id,
        UserRole.ADMIN
      );

      expect(result).toBe(false);
    });
  });
});
