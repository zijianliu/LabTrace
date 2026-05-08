import { PrismaClient, Report } from '@prisma/client';
import { CreateReportInput, UserRole, SampleStatus, ReportStatus } from '../types';
import { AppError } from '../middleware/errorHandler';
import { validateFile } from '../utils/fileUpload';

const prisma = new PrismaClient();

const ADMIN: UserRole = 'ADMIN';
const REVIEWER: UserRole = 'REVIEWER';
const REPORTED: SampleStatus = 'REPORTED';
const ARCHIVED: SampleStatus = 'ARCHIVED';
const DRAFT: ReportStatus = 'DRAFT';
const PENDING_REVIEW: ReportStatus = 'PENDING_REVIEW';
const PUBLISHED: ReportStatus = 'PUBLISHED';
const CANCELLED: ReportStatus = 'CANCELLED';

export const reportService = {
  async create(
    data: CreateReportInput,
    userId: string,
    userRole: UserRole
  ): Promise<Report> {
    const sample = await prisma.sample.findUnique({ 
      where: { id: data.sampleId } 
    });

    if (!sample) {
      throw new AppError('样本不存在', 404);
    }

    if (sample.status !== REPORTED && sample.status !== ARCHIVED) {
      throw new AppError(
        `样本当前状态"${sample.status}"不允许创建报告`,
        400
      );
    }

    const existingReport = await prisma.report.findFirst({
      where: { sampleId: data.sampleId }
    });

    if (existingReport) {
      throw new AppError('该样本已有报告，如需更新请使用更新接口', 409);
    }

    const reportCode = `RPT-${Date.now()}-${Math.random().toString(36).substring(2, 6).toUpperCase()}`;

    const report = await prisma.report.create({
      data: {
        reportCode,
        sampleId: data.sampleId,
        conclusion: data.conclusion,
        resultSummary: data.resultSummary,
        status: DRAFT,
        generatedById: userId
      },
      include: {
        sample: true,
        generatedBy: true
      }
    });

    await prisma.operationLog.create({
      data: {
        sampleId: data.sampleId,
        operation: 'CREATE_REPORT',
        operatorId: userId,
        detail: `创建报告: ${reportCode}`
      }
    });

    return report;
  },

  async findById(id: string): Promise<Report | null> {
    return prisma.report.findUnique({
      where: { id },
      include: {
        sample: true,
        generatedBy: true
      }
    });
  },

  async findBySampleId(sampleId: string): Promise<Report[]> {
    return prisma.report.findMany({
      where: { sampleId },
      include: {
        generatedBy: true
      },
      orderBy: { createdAt: 'desc' }
    });
  },

  async update(
    id: string,
    data: Partial<CreateReportInput>,
    userId: string,
    userRole: UserRole
  ): Promise<Report> {
    const report = await prisma.report.findUnique({
      where: { id },
      include: { sample: true }
    });

    if (!report) {
      throw new AppError('报告不存在', 404);
    }

    if (report.status === PUBLISHED || report.status === CANCELLED) {
      throw new AppError('已发布或已作废的报告无法更新', 400);
    }

    const updateData: any = {};
    if (data.conclusion !== undefined) updateData.conclusion = data.conclusion;
    if (data.resultSummary !== undefined) updateData.resultSummary = data.resultSummary;

    const updatedReport = await prisma.report.update({
      where: { id },
      data: updateData,
      include: {
        sample: true,
        generatedBy: true
      }
    });

    await prisma.operationLog.create({
      data: {
        sampleId: report.sampleId,
        operation: 'UPDATE_REPORT',
        operatorId: userId,
        detail: `更新报告: ${report.reportCode}`
      }
    });

    return updatedReport;
  },

  async publish(
    id: string,
    userId: string,
    userRole: UserRole
  ): Promise<Report> {
    if (userRole !== ADMIN && userRole !== REVIEWER) {
      throw new AppError('只有复核人员或管理员可以发布报告', 403);
    }

    const report = await prisma.report.findUnique({
      where: { id }
    });

    if (!report) {
      throw new AppError('报告不存在', 404);
    }

    if (report.status !== DRAFT && report.status !== PENDING_REVIEW) {
      throw new AppError('只有草稿或待复核状态的报告可以发布', 400);
    }

    const updatedReport = await prisma.report.update({
      where: { id },
      data: { status: PUBLISHED },
      include: {
        sample: true,
        generatedBy: true
      }
    });

    await prisma.operationLog.create({
      data: {
        sampleId: report.sampleId,
        operation: 'PUBLISH_REPORT',
        operatorId: userId,
        detail: `发布报告: ${report.reportCode}`
      }
    });

    return updatedReport;
  },

  async cancel(
    id: string,
    userId: string,
    userRole: UserRole
  ): Promise<Report> {
    if (userRole !== ADMIN) {
      throw new AppError('只有管理员可以作废报告', 403);
    }

    const report = await prisma.report.findUnique({
      where: { id }
    });

    if (!report) {
      throw new AppError('报告不存在', 404);
    }

    if (report.status === CANCELLED) {
      throw new AppError('报告已作废', 400);
    }

    const updatedReport = await prisma.report.update({
      where: { id },
      data: { status: CANCELLED },
      include: {
        sample: true,
        generatedBy: true
      }
    });

    await prisma.operationLog.create({
      data: {
        sampleId: report.sampleId,
        operation: 'CANCEL_REPORT',
        operatorId: userId,
        detail: `作废报告: ${report.reportCode}`
      }
    });

    return updatedReport;
  },

  async uploadAttachment(
    reportId: string,
    file: Express.Multer.File,
    userId: string,
    userRole: UserRole
  ): Promise<Report> {
    const validation = validateFile(file);
    if (!validation.valid) {
      throw new AppError(validation.error || '文件验证失败', 400);
    }

    const report = await prisma.report.findUnique({
      where: { id: reportId }
    });

    if (!report) {
      throw new AppError('报告不存在', 404);
    }

    if (report.status === PUBLISHED || report.status === CANCELLED) {
      throw new AppError('已发布或已作废的报告无法上传附件', 400);
    }

    const updatedReport = await prisma.report.update({
      where: { id: reportId },
      data: {
        attachmentPath: file.path,
        attachmentName: file.originalname
      },
      include: {
        sample: true,
        generatedBy: true
      }
    });

    await prisma.operationLog.create({
      data: {
        sampleId: report.sampleId,
        operation: 'UPLOAD_REPORT_ATTACHMENT',
        operatorId: userId,
        detail: `上传报告附件: ${file.originalname}`
      }
    });

    return updatedReport;
  }
};
