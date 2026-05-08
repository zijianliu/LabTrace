import { PrismaClient, Sample } from '@prisma/client';
import { 
  CreateSampleInput, 
  UpdateSampleInput, 
  PaginatedResult, 
  SampleFilterParams, 
  SampleStatus, 
  UserRole, 
  Priority, 
  SampleType 
} from '../types';
import { canTransition, getAllowedTransitions } from '../utils/statusFlow';
import { AppError } from '../middleware/errorHandler';

const prisma = new PrismaClient();

const PENDING_RECEIPT: SampleStatus = 'PENDING_RECEIPT';
const PENDING_TEST: SampleStatus = 'PENDING_TEST';
const IN_TEST: SampleStatus = 'IN_TEST';
const NORMAL: Priority = 'NORMAL';
const ADMIN: UserRole = 'ADMIN';
const TESTER: UserRole = 'TESTER';

export const sampleService = {
  async create(data: CreateSampleInput, userId: string): Promise<Sample> {
    const existingSample = await prisma.sample.findUnique({
      where: { sampleCode: data.sampleCode }
    });

    if (existingSample) {
      throw new AppError('样本编号已存在', 409);
    }

    const sample = await prisma.sample.create({
      data: {
        sampleCode: data.sampleCode,
        sampleName: data.sampleName,
        sampleType: data.sampleType,
        submissionUnit: data.submissionUnit,
        submitter: data.submitter,
        testItems: data.testItems,
        priority: data.priority || NORMAL,
        expectedCompleteAt: data.expectedCompleteAt ? new Date(data.expectedCompleteAt) : null,
        status: PENDING_RECEIPT
      },
      include: {
        receiver: true,
        responsibleTester: true
      }
    });

    await prisma.operationLog.create({
      data: {
        sampleId: sample.id,
        operation: 'CREATE_SAMPLE',
        operatorId: userId,
        detail: `创建样本: ${sample.sampleCode}`
      }
    });

    return sample;
  },

  async findById(id: string): Promise<Sample | null> {
    return prisma.sample.findUnique({
      where: { id },
      include: {
        receiver: true,
        responsibleTester: true,
        testRecords: {
          include: {
            tester: true
          },
          orderBy: { createdAt: 'desc' }
        },
        reviewRecords: {
          include: {
            reviewer: true
          },
          orderBy: { createdAt: 'desc' }
        },
        reports: {
          include: {
            generatedBy: true
          },
          orderBy: { createdAt: 'desc' }
        },
        aiInterpretations: {
          orderBy: { createdAt: 'desc' }
        },
        operationLogs: {
          orderBy: { createdAt: 'desc' }
        }
      }
    });
  },

  async findAll(params: SampleFilterParams): Promise<PaginatedResult<Sample>> {
    const page = params.page || 1;
    const pageSize = params.pageSize || 10;
    const skip = (page - 1) * pageSize;

    const where: any = {};

    if (params.status) {
      where.status = params.status;
    }
    if (params.sampleType) {
      where.sampleType = params.sampleType;
    }
    if (params.priority) {
      where.priority = params.priority;
    }
    if (params.testItems) {
      where.testItems = { contains: params.testItems };
    }
    if (params.submissionUnit) {
      where.submissionUnit = { contains: params.submissionUnit };
    }
    if (params.expectedCompleteAtFrom || params.expectedCompleteAtTo) {
      where.expectedCompleteAt = {};
      if (params.expectedCompleteAtFrom) {
        where.expectedCompleteAt.gte = new Date(params.expectedCompleteAtFrom);
      }
      if (params.expectedCompleteAtTo) {
        where.expectedCompleteAt.lte = new Date(params.expectedCompleteAtTo);
      }
    }
    if (params.search) {
      where.OR = [
        { sampleCode: { contains: params.search } },
        { sampleName: { contains: params.search } },
        { submissionUnit: { contains: params.search } },
        { submitter: { contains: params.search } }
      ];
    }

    const [total, samples] = await Promise.all([
      prisma.sample.count({ where }),
      prisma.sample.findMany({
        where,
        skip,
        take: pageSize,
        include: {
          receiver: true,
          responsibleTester: true
        },
        orderBy: { createdAt: 'desc' }
      })
    ]);

    return {
      data: samples,
      total,
      page,
      pageSize,
      totalPages: Math.ceil(total / pageSize)
    };
  },

  async update(id: string, data: UpdateSampleInput, userId: string): Promise<Sample> {
    const sample = await prisma.sample.findUnique({ where: { id } });
    
    if (!sample) {
      throw new AppError('样本不存在', 404);
    }

    const updateData: any = {};
    if (data.sampleName !== undefined) updateData.sampleName = data.sampleName;
    if (data.sampleType !== undefined) updateData.sampleType = data.sampleType;
    if (data.submissionUnit !== undefined) updateData.submissionUnit = data.submissionUnit;
    if (data.submitter !== undefined) updateData.submitter = data.submitter;
    if (data.testItems !== undefined) updateData.testItems = data.testItems;
    if (data.priority !== undefined) updateData.priority = data.priority;
    if (data.expectedCompleteAt !== undefined) {
      updateData.expectedCompleteAt = data.expectedCompleteAt ? new Date(data.expectedCompleteAt) : null;
    }

    const updatedSample = await prisma.sample.update({
      where: { id },
      data: updateData,
      include: {
        receiver: true,
        responsibleTester: true
      }
    });

    await prisma.operationLog.create({
      data: {
        sampleId: id,
        operation: 'UPDATE_SAMPLE',
        operatorId: userId,
        detail: '更新样本信息'
      }
    });

    return updatedSample;
  },

  async delete(id: string, userId: string): Promise<void> {
    const sample = await prisma.sample.findUnique({ where: { id } });
    
    if (!sample) {
      throw new AppError('样本不存在', 404);
    }

    await prisma.sample.delete({ where: { id } });

    await prisma.operationLog.create({
      data: {
        sampleId: id,
        operation: 'DELETE_SAMPLE',
        operatorId: userId,
        detail: `删除样本: ${sample.sampleCode}`
      }
    });
  },

  async transitionStatus(
    sampleId: string,
    newStatus: SampleStatus,
    userId: string,
    userRole: UserRole,
    responsibleTesterId?: string
  ): Promise<Sample> {
    const sample = await prisma.sample.findUnique({ where: { id: sampleId } });
    
    if (!sample) {
      throw new AppError('样本不存在', 404);
    }

    if (!canTransition(sample.status as SampleStatus, newStatus, userRole)) {
      throw new AppError(
        `无法从状态"${sample.status}"转换到状态"${newStatus}"，或您没有权限执行此操作`,
        403
      );
    }

    const updateData: any = { status: newStatus };

    if (newStatus === PENDING_TEST && sample.status === PENDING_RECEIPT) {
      updateData.receiverId = userId;
      updateData.receivedAt = new Date();
    }

    if (newStatus === IN_TEST && responsibleTesterId) {
      updateData.responsibleTesterId = responsibleTesterId;
    }

    const updatedSample = await prisma.sample.update({
      where: { id: sampleId },
      data: updateData,
      include: {
        receiver: true,
        responsibleTester: true
      }
    });

    await prisma.operationLog.create({
      data: {
        sampleId: sampleId,
        operation: 'STATUS_TRANSITION',
        operatorId: userId,
        fromStatus: sample.status,
        toStatus: newStatus,
        detail: `状态从 ${sample.status} 变更为 ${newStatus}`
      }
    });

    return updatedSample;
  },

  async getAllowedTransitionsForUser(
    sampleId: string,
    userRole: UserRole
  ): Promise<SampleStatus[]> {
    const sample = await prisma.sample.findUnique({ where: { id: sampleId } });
    
    if (!sample) {
      throw new AppError('样本不存在', 404);
    }

    return getAllowedTransitions(sample.status as SampleStatus, userRole);
  },

  async canEditSample(sampleId: string, userId: string, userRole: UserRole): Promise<boolean> {
    if (userRole === ADMIN) {
      return true;
    }

    const sample = await prisma.sample.findUnique({ where: { id: sampleId } });
    
    if (!sample) {
      return false;
    }

    if (userRole === TESTER && sample.responsibleTesterId === userId) {
      return true;
    }

    return false;
  }
};
