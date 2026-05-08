import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

const UserRole = {
  ADMIN: 'ADMIN',
  TESTER: 'TESTER',
  REVIEWER: 'REVIEWER'
} as const;

const SampleType = {
  BLOOD: 'BLOOD',
  URINE: 'URINE',
  STOOL: 'STOOL',
  TISSUE: 'TISSUE',
  SWAB: 'SWAB',
  OTHER: 'OTHER'
} as const;

const Priority = {
  LOW: 'LOW',
  NORMAL: 'NORMAL',
  HIGH: 'HIGH',
  URGENT: 'URGENT'
} as const;

const SampleStatus = {
  PENDING_RECEIPT: 'PENDING_RECEIPT',
  PENDING_TEST: 'PENDING_TEST',
  IN_TEST: 'IN_TEST',
  PENDING_REVIEW: 'PENDING_REVIEW',
  REPORTED: 'REPORTED',
  ARCHIVED: 'ARCHIVED',
  RETURNED: 'RETURNED'
} as const;

async function main() {
  console.log('Seeding database...');

  const hashedAdminPassword = await bcrypt.hash('admin123', 10);
  const hashedTesterPassword = await bcrypt.hash('tester123', 10);
  const hashedReviewerPassword = await bcrypt.hash('reviewer123', 10);

  const admin = await prisma.user.upsert({
    where: { username: 'admin' },
    update: {},
    create: {
      username: 'admin',
      password: hashedAdminPassword,
      role: UserRole.ADMIN,
      name: '系统管理员'
    }
  });

  const tester1 = await prisma.user.upsert({
    where: { username: 'tester1' },
    update: {},
    create: {
      username: 'tester1',
      password: hashedTesterPassword,
      role: UserRole.TESTER,
      name: '检测员张三'
    }
  });

  const tester2 = await prisma.user.upsert({
    where: { username: 'tester2' },
    update: {},
    create: {
      username: 'tester2',
      password: hashedTesterPassword,
      role: UserRole.TESTER,
      name: '检测员李四'
    }
  });

  const reviewer1 = await prisma.user.upsert({
    where: { username: 'reviewer1' },
    update: {},
    create: {
      username: 'reviewer1',
      password: hashedReviewerPassword,
      role: UserRole.REVIEWER,
      name: '复核员王五'
    }
  });

  const samples = [
    {
      sampleCode: 'SMP-2025-00001',
      sampleName: '血常规样本-张三',
      sampleType: SampleType.BLOOD,
      submissionUnit: '内科门诊',
      submitter: '李医生',
      testItems: '血常规全套',
      status: SampleStatus.PENDING_RECEIPT,
      priority: Priority.NORMAL
    },
    {
      sampleCode: 'SMP-2025-00002',
      sampleName: '尿常规样本-李四',
      sampleType: SampleType.URINE,
      submissionUnit: '体检中心',
      submitter: '王护士',
      testItems: '尿常规',
      status: SampleStatus.IN_TEST,
      priority: Priority.HIGH,
      receiverId: tester1.id,
      responsibleTesterId: tester1.id,
      receivedAt: new Date()
    },
    {
      sampleCode: 'SMP-2025-00003',
      sampleName: '血液生化样本-王五',
      sampleType: SampleType.BLOOD,
      submissionUnit: '内分泌科',
      submitter: '赵医生',
      testItems: '血糖、血脂、肝功能',
      status: SampleStatus.PENDING_REVIEW,
      priority: Priority.URGENT,
      receiverId: tester2.id,
      responsibleTesterId: tester2.id,
      receivedAt: new Date(Date.now() - 86400000)
    },
    {
      sampleCode: 'SMP-2025-00004',
      sampleName: '便常规样本-赵六',
      sampleType: SampleType.STOOL,
      submissionUnit: '消化内科',
      submitter: '孙医生',
      testItems: '便常规+潜血',
      status: SampleStatus.REPORTED,
      priority: Priority.NORMAL,
      receiverId: tester1.id,
      responsibleTesterId: tester1.id,
      receivedAt: new Date(Date.now() - 172800000)
    }
  ];

  for (const sampleData of samples) {
    await prisma.sample.upsert({
      where: { sampleCode: sampleData.sampleCode },
      update: {},
      create: sampleData
    });
  }

  console.log('Database seeded successfully.');
  console.log('Created/updated users:');
  console.log('  - Admin: admin / admin123');
  console.log('  - Tester: tester1 / tester123');
  console.log('  - Tester: tester2 / tester123');
  console.log('  - Reviewer: reviewer1 / reviewer123');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
