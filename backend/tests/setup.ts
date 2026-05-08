import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { UserRole, SampleType, Priority, SampleStatus } from '../src/types';

const prisma = new PrismaClient({
  datasources: {
    db: {
      url: process.env.DATABASE_URL || 'file:./test.db'
    }
  }
});

const ADMIN: UserRole = 'ADMIN';
const TESTER: UserRole = 'TESTER';
const REVIEWER: UserRole = 'REVIEWER';
const BLOOD: SampleType = 'BLOOD';
const URINE: SampleType = 'URINE';
const PENDING_RECEIPT: SampleStatus = 'PENDING_RECEIPT';
const IN_TEST: SampleStatus = 'IN_TEST';
const PENDING_REVIEW: SampleStatus = 'PENDING_REVIEW';
const NORMAL: Priority = 'NORMAL';
const HIGH: Priority = 'HIGH';
const URGENT: Priority = 'URGENT';

beforeAll(async () => {
  process.env.DATABASE_URL = process.env.DATABASE_URL || 'file:./test.db';
  process.env.NODE_ENV = 'test';
  process.env.JWT_SECRET = 'test-secret-key';
});

beforeEach(async () => {
  await clearDatabase();
  await seedTestData();
});

afterAll(async () => {
  await prisma.$disconnect();
});

async function clearDatabase() {
  const tablenames = await prisma.$queryRaw<Array<{ name: string }>>`
    SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'
  `;

  for (const { name } of tablenames) {
    await prisma.$executeRawUnsafe(`DELETE FROM "${name}"`);
  }
}

async function seedTestData() {
  const hashedPassword = await bcrypt.hash('password123', 10);

  const admin = await prisma.user.create({
    data: {
      username: 'admin',
      password: hashedPassword,
      role: ADMIN,
      name: '系统管理员'
    }
  });

  const tester1 = await prisma.user.create({
    data: {
      username: 'tester1',
      password: hashedPassword,
      role: TESTER,
      name: '检测员张三'
    }
  });

  const tester2 = await prisma.user.create({
    data: {
      username: 'tester2',
      password: hashedPassword,
      role: TESTER,
      name: '检测员李四'
    }
  });

  const reviewer1 = await prisma.user.create({
    data: {
      username: 'reviewer1',
      password: hashedPassword,
      role: REVIEWER,
      name: '复核员王五'
    }
  });

  await prisma.sample.create({
    data: {
      sampleCode: 'TEST-SMP-001',
      sampleName: '测试样本1',
      sampleType: BLOOD,
      submissionUnit: '测试科室',
      submitter: '测试人',
      testItems: '常规检测',
      status: PENDING_RECEIPT,
      priority: NORMAL
    }
  });

  await prisma.sample.create({
    data: {
      sampleCode: 'TEST-SMP-002',
      sampleName: '测试样本2',
      sampleType: URINE,
      submissionUnit: '另一科室',
      submitter: '另一个人',
      testItems: '尿常规',
      status: IN_TEST,
      priority: HIGH,
      receiverId: tester1.id,
      responsibleTesterId: tester1.id,
      receivedAt: new Date()
    }
  });

  await prisma.sample.create({
    data: {
      sampleCode: 'TEST-SMP-003',
      sampleName: '测试样本3',
      sampleType: BLOOD,
      submissionUnit: '内分泌科',
      submitter: '医生A',
      testItems: '血糖检测',
      status: PENDING_REVIEW,
      priority: URGENT,
      receiverId: tester2.id,
      responsibleTesterId: tester2.id,
      receivedAt: new Date()
    }
  });

  global.testUsers = {
    admin,
    tester1,
    tester2,
    reviewer1
  };
}

export { prisma };
