import { PrismaClient, ReviewRecord } from '@prisma/client';
import { CreateReviewInput, UserRole, SampleStatus } from '../types';
import { AppError } from '../middleware/errorHandler';

const prisma = new PrismaClient();

const ADMIN: UserRole = 'ADMIN';
const REVIEWER: UserRole = 'REVIEWER';
const PENDING_REVIEW: SampleStatus = 'PENDING_REVIEW';
const REPORTED: SampleStatus = 'REPORTED';
const IN_TEST: SampleStatus = 'IN_TEST';

export const reviewService = {
  async createReview(
    data: CreateReviewInput,
    userId: string,
    userRole: UserRole
  ): Promise<ReviewRecord> {
    if (userRole !== ADMIN && userRole !== REVIEWER) {
      throw new AppError('只有复核人员或管理员可以执行复核操作', 403);
    }

    const sample = await prisma.sample.findUnique({ 
      where: { id: data.sampleId } 
    });

    if (!sample) {
      throw new AppError('样本不存在', 404);
    }

    if (sample.status !== PENDING_REVIEW) {
      throw new AppError(
        `样本当前状态"${sample.status}"不允许执行复核操作`,
        400
      );
    }

    const reviewRecord = await prisma.$transaction(async (tx) => {
      const review = await tx.reviewRecord.create({
        data: {
          sampleId: data.sampleId,
          reviewerId: userId,
          isPassed: data.isPassed,
          reason: data.reason
        },
        include: {
          sample: true,
          reviewer: true
        }
      });

      const newStatus = data.isPassed ? REPORTED : IN_TEST;
      
      await tx.sample.update({
        where: { id: data.sampleId },
        data: { status: newStatus }
      });

      await tx.operationLog.create({
        data: {
          sampleId: data.sampleId,
          operation: data.isPassed ? 'REVIEW_PASSED' : 'REVIEW_REJECTED',
          operatorId: userId,
          fromStatus: PENDING_REVIEW,
          toStatus: newStatus,
          detail: data.isPassed 
            ? '复核通过' 
            : `复核退回，原因: ${data.reason || '未提供'}`
        }
      });

      if (data.isPassed) {
        const reportCode = `RPT-${Date.now()}-${Math.random().toString(36).substring(2, 6).toUpperCase()}`;
        
        await tx.report.create({
          data: {
            reportCode,
            sampleId: data.sampleId,
            status: 'DRAFT',
            generatedById: userId
          }
        });
      }

      return review;
    });

    return reviewRecord;
  },

  async findById(id: string): Promise<ReviewRecord | null> {
    return prisma.reviewRecord.findUnique({
      where: { id },
      include: {
        sample: true,
        reviewer: true
      }
    });
  },

  async findBySampleId(sampleId: string): Promise<ReviewRecord[]> {
    return prisma.reviewRecord.findMany({
      where: { sampleId },
      include: {
        reviewer: true
      },
      orderBy: { createdAt: 'desc' }
    });
  },

  async findPendingReviews(userId: string, userRole: UserRole): Promise<any[]> {
    if (userRole !== ADMIN && userRole !== REVIEWER) {
      throw new AppError('只有复核人员或管理员可以查看待复核样本', 403);
    }

    const samples = await prisma.sample.findMany({
      where: { status: PENDING_REVIEW },
      include: {
        receiver: true,
        responsibleTester: true,
        testRecords: {
          include: { tester: true }
        }
      },
      orderBy: { priority: 'desc' }
    });

    return samples;
  }
};
