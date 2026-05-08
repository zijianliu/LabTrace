import { PrismaClient, TestRecord } from '@prisma/client';
import { CreateTestRecordInput, SampleStatus, UserRole } from '../types';
import { canAddTestRecord, canEditTestRecord } from '../utils/statusFlow';
import { AppError } from '../middleware/errorHandler';

const prisma = new PrismaClient();

const ADMIN: UserRole = 'ADMIN';

export const testRecordService = {
  async create(
    data: CreateTestRecordInput,
    userId: string,
    userRole: UserRole
  ): Promise<TestRecord> {
    const sample = await prisma.sample.findUnique({ 
      where: { id: data.sampleId } 
    });

    if (!sample) {
      throw new AppError('样本不存在', 404);
    }

    if (!canAddTestRecord(sample.status as SampleStatus)) {
      throw new AppError(
        `样本当前状态"${sample.status}"不允许添加检测记录`,
        400
      );
    }

    if (userRole !== ADMIN && sample.responsibleTesterId !== userId) {
      throw new AppError('您没有权限为该样本添加检测记录', 403);
    }

    const testRecord = await prisma.testRecord.create({
      data: {
        sampleId: data.sampleId,
        testItem: data.testItem,
        testMethod: data.testMethod,
        testResult: data.testResult,
        testerId: userId,
        remark: data.remark
      },
      include: {
        sample: true,
        tester: true
      }
    });

    await prisma.operationLog.create({
      data: {
        sampleId: data.sampleId,
        operation: 'ADD_TEST_RECORD',
        operatorId: userId,
        detail: `添加检测记录: ${data.testItem}`
      }
    });

    return testRecord;
  },

  async findById(id: string): Promise<TestRecord | null> {
    return prisma.testRecord.findUnique({
      where: { id },
      include: {
        sample: true,
        tester: true
      }
    });
  },

  async findBySampleId(sampleId: string): Promise<TestRecord[]> {
    return prisma.testRecord.findMany({
      where: { sampleId },
      include: {
        tester: true
      },
      orderBy: { createdAt: 'desc' }
    });
  },

  async update(
    id: string,
    data: Partial<CreateTestRecordInput>,
    userId: string,
    userRole: UserRole
  ): Promise<TestRecord> {
    const testRecord = await prisma.testRecord.findUnique({
      where: { id },
      include: { sample: true }
    });

    if (!testRecord) {
      throw new AppError('检测记录不存在', 404);
    }

    if (!canEditTestRecord(testRecord.sample.status as SampleStatus)) {
      throw new AppError(
        `样本当前状态"${testRecord.sample.status}"不允许编辑检测记录`,
        400
      );
    }

    if (userRole !== ADMIN && testRecord.testerId !== userId) {
      throw new AppError('您没有权限编辑该检测记录', 403);
    }

    const updateData: any = {};
    if (data.testItem !== undefined) updateData.testItem = data.testItem;
    if (data.testMethod !== undefined) updateData.testMethod = data.testMethod;
    if (data.testResult !== undefined) updateData.testResult = data.testResult;
    if (data.remark !== undefined) updateData.remark = data.remark;

    const updatedRecord = await prisma.testRecord.update({
      where: { id },
      data: updateData,
      include: {
        sample: true,
        tester: true
      }
    });

    await prisma.operationLog.create({
      data: {
        sampleId: testRecord.sampleId,
        operation: 'UPDATE_TEST_RECORD',
        operatorId: userId,
        detail: `更新检测记录: ${updatedRecord.testItem}`
      }
    });

    return updatedRecord;
  },

  async delete(id: string, userId: string, userRole: UserRole): Promise<void> {
    const testRecord = await prisma.testRecord.findUnique({
      where: { id },
      include: { sample: true }
    });

    if (!testRecord) {
      throw new AppError('检测记录不存在', 404);
    }

    if (!canEditTestRecord(testRecord.sample.status as SampleStatus)) {
      throw new AppError(
        `样本当前状态"${testRecord.sample.status}"不允许删除检测记录`,
        400
      );
    }

    if (userRole !== ADMIN && testRecord.testerId !== userId) {
      throw new AppError('您没有权限删除该检测记录', 403);
    }

    await prisma.testRecord.delete({ where: { id } });

    await prisma.operationLog.create({
      data: {
        sampleId: testRecord.sampleId,
        operation: 'DELETE_TEST_RECORD',
        operatorId: userId,
        detail: `删除检测记录: ${testRecord.testItem}`
      }
    });
  }
};
