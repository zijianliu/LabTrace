import { PrismaClient, AIInterpretation } from '@prisma/client';
import { AppError } from '../middleware/errorHandler';
import { getAIProvider } from '../providers';
import { AIInterpretationResult, UserRole } from '../types';

const prisma = new PrismaClient();

export const aiService = {
  async interpretSample(
    sampleId: string,
    userId: string,
    userRole: UserRole
  ): Promise<AIInterpretation> {
    const sample = await prisma.sample.findUnique({
      where: { id: sampleId },
      include: {
        testRecords: {
          orderBy: { createdAt: 'asc' }
        }
      }
    });

    if (!sample) {
      throw new AppError('样本不存在', 404);
    }

    if (sample.testRecords.length === 0) {
      throw new AppError('该样本暂无检测记录，无法进行 AI 解读', 400);
    }

    const aiProvider = getAIProvider();
    
    const result = await aiProvider.interpret(sample.testRecords, {
      sampleName: sample.sampleName,
      testItems: sample.testItems
    });

    const aiInterpretation = await prisma.aiInterpretation.create({
      data: {
        sampleId: sampleId,
        resultSummary: result.resultSummary,
        abnormalIndicators: result.abnormalIndicators,
        possibleCauses: result.possibleCauses,
        retestSuggestion: result.retestSuggestion,
        riskLevel: result.riskLevel,
        rawResponse: JSON.stringify(result)
      }
    });

    await prisma.operationLog.create({
      data: {
        sampleId: sampleId,
        operation: 'AI_INTERPRETATION',
        operatorId: userId,
        detail: `执行 AI 解读`
      }
    });

    return aiInterpretation;
  },

  async findBySampleId(sampleId: string): Promise<AIInterpretation[]> {
    return prisma.aiInterpretation.findMany({
      where: { sampleId },
      orderBy: { createdAt: 'desc' }
    });
  },

  async findLatestBySampleId(sampleId: string): Promise<AIInterpretation | null> {
    return prisma.aiInterpretation.findFirst({
      where: { sampleId },
      orderBy: { createdAt: 'desc' }
    });
  }
};
