import { PrismaClient, UserRole, SampleType, Priority, SampleStatus } from '@prisma/client';
import { MockAIProvider } from '../src/providers/MockAIProvider';
import { aiService } from '../src/services/aiService';

const prisma = new PrismaClient();

describe('AI Interpretation Logic Tests', () => {
  let adminUser: any;
  let tester1User: any;

  beforeAll(async () => {
    const users = global.testUsers;
    adminUser = users.admin;
    tester1User = users.tester1;
  });

  describe('MockAIProvider Unit Tests', () => {
    let mockAI: MockAIProvider;

    beforeEach(() => {
      mockAI = new MockAIProvider();
    });

    it('should have correct provider name', () => {
      expect(mockAI.name).toBe('MockAI');
    });

    it('should return structured interpretation result', async () => {
      const testRecords = [
        {
          id: '1',
          sampleId: 'sample-1',
          testItem: '白细胞计数',
          testMethod: '流式细胞术',
          testResult: '正常',
          testerId: 'tester-1',
          testTime: new Date(),
          remark: '',
          createdAt: new Date(),
          updatedAt: new Date()
        }
      ];

      const result = await mockAI.interpret(testRecords, {
        sampleName: '测试样本',
        testItems: '常规检测'
      });

      expect(result).toHaveProperty('resultSummary');
      expect(result).toHaveProperty('abnormalIndicators');
      expect(result).toHaveProperty('possibleCauses');
      expect(result).toHaveProperty('retestSuggestion');
      expect(result).toHaveProperty('riskLevel');

      expect(typeof result.resultSummary).toBe('string');
      expect(typeof result.abnormalIndicators).toBe('string');
      expect(typeof result.possibleCauses).toBe('string');
      expect(typeof result.retestSuggestion).toBe('string');
      expect(typeof result.riskLevel).toBe('string');
    });

    it('should detect abnormal results and mark as high risk', async () => {
      const testRecords = [
        {
          id: '1',
          sampleId: 'sample-1',
          testItem: '血糖',
          testMethod: '葡萄糖氧化酶法',
          testResult: '偏高',
          testerId: 'tester-1',
          testTime: new Date(),
          remark: '',
          createdAt: new Date(),
          updatedAt: new Date()
        }
      ];

      const result = await mockAI.interpret(testRecords);

      expect(result.riskLevel).toBe('中风险');
      expect(result.abnormalIndicators).not.toBe('所有检测指标均在正常范围内。');
    });

    it('should mark normal results as low risk', async () => {
      const testRecords = [
        {
          id: '1',
          sampleId: 'sample-1',
          testItem: '白细胞计数',
          testMethod: '流式细胞术',
          testResult: '5.0 x 10^9/L',
          testerId: 'tester-1',
          testTime: new Date(),
          remark: '',
          createdAt: new Date(),
          updatedAt: new Date()
        }
      ];

      const result = await mockAI.interpret(testRecords);

      expect(result.riskLevel).toBe('低风险');
    });

    it('should include sample information in summary', async () => {
      const testRecords = [
        {
          id: '1',
          sampleId: 'sample-1',
          testItem: '血红蛋白',
          testMethod: '比色法',
          testResult: '145 g/L',
          testerId: 'tester-1',
          testTime: new Date(),
          remark: '',
          createdAt: new Date(),
          updatedAt: new Date()
        }
      ];

      const result = await mockAI.interpret(testRecords, {
        sampleName: '张三血常规',
        testItems: '血常规检测'
      });

      expect(result.resultSummary).toContain('张三血常规');
      expect(result.resultSummary).toContain('血常规检测');
    });

    it('should handle keyword-based abnormal detection', async () => {
      const abnormalKeywords = ['异常', '偏高', '偏低', '阳性', '+'];
      
      for (const keyword of abnormalKeywords) {
        const testRecords = [
          {
            id: '1',
            sampleId: 'sample-1',
            testItem: '测试项目',
            testMethod: '测试方法',
            testResult: `结果${keyword}`,
            testerId: 'tester-1',
            testTime: new Date(),
            remark: '',
            createdAt: new Date(),
            updatedAt: new Date()
          }
        ];

        const result = await mockAI.interpret(testRecords);
        expect(result.riskLevel).toBe('中风险');
      }
    });

    it('should handle multiple test records', async () => {
      const testRecords = [
        {
          id: '1',
          sampleId: 'sample-1',
          testItem: '白细胞计数',
          testMethod: '流式细胞术',
          testResult: '正常',
          testerId: 'tester-1',
          testTime: new Date(),
          remark: '',
          createdAt: new Date(),
          updatedAt: new Date()
        },
        {
          id: '2',
          sampleId: 'sample-1',
          testItem: '红细胞计数',
          testMethod: '流式细胞术',
          testResult: '正常',
          testerId: 'tester-1',
          testTime: new Date(),
          remark: '',
          createdAt: new Date(),
          updatedAt: new Date()
        },
        {
          id: '3',
          sampleId: 'sample-1',
          testItem: '血糖',
          testMethod: '葡萄糖氧化酶法',
          testResult: '偏高',
          testerId: 'tester-1',
          testTime: new Date(),
          remark: '',
          createdAt: new Date(),
          updatedAt: new Date()
        }
      ];

      const result = await mockAI.interpret(testRecords);

      expect(result.riskLevel).toBe('中风险');
      expect(result.abnormalIndicators).toContain('血糖');
    });
  });

  describe('aiService Integration Tests', () => {
    it('should save AI interpretation to database', async () => {
      const sample = await prisma.sample.create({
        data: {
          sampleCode: `AI-TEST-${Date.now()}`,
          sampleName: 'AI解读测试样本',
          sampleType: SampleType.BLOOD,
          submissionUnit: '测试科室',
          submitter: '测试人',
          testItems: '常规检测',
          status: SampleStatus.IN_TEST,
          priority: Priority.NORMAL,
          receiverId: tester1User.id,
          responsibleTesterId: tester1User.id,
          receivedAt: new Date()
        }
      });

      await prisma.testRecord.create({
        data: {
          sampleId: sample.id,
          testItem: '白细胞计数',
          testMethod: '流式细胞术',
          testResult: '正常',
          testerId: tester1User.id
        }
      });

      const interpretation = await aiService.interpretSample(
        sample.id,
        adminUser.id,
        UserRole.ADMIN
      );

      expect(interpretation).not.toBeNull();
      expect(interpretation.sampleId).toBe(sample.id);
      expect(interpretation.resultSummary).toBeDefined();
      expect(interpretation.riskLevel).toBeDefined();
      expect(interpretation.rawResponse).toBeDefined();

      const savedInterpretation = await prisma.aiInterpretation.findUnique({
        where: { id: interpretation.id }
      });

      expect(savedInterpretation).not.toBeNull();
    });

    it('should reject interpretation for sample without test records', async () => {
      const sample = await prisma.sample.create({
        data: {
          sampleCode: `AI-NO-TEST-${Date.now()}`,
          sampleName: '无检测记录样本',
          sampleType: SampleType.BLOOD,
          submissionUnit: '测试科室',
          submitter: '测试人',
          testItems: '常规检测',
          status: SampleStatus.IN_TEST,
          priority: Priority.NORMAL,
          receiverId: tester1User.id,
          responsibleTesterId: tester1User.id,
          receivedAt: new Date()
        }
      });

      await expect(
        aiService.interpretSample(
          sample.id,
          adminUser.id,
          UserRole.ADMIN
        )
      ).rejects.toThrow();
    });

    it('should find interpretations by sampleId', async () => {
      const sample = await prisma.sample.create({
        data: {
          sampleCode: `AI-FIND-${Date.now()}`,
          sampleName: 'AI查询测试样本',
          sampleType: SampleType.BLOOD,
          submissionUnit: '测试科室',
          submitter: '测试人',
          testItems: '常规检测',
          status: SampleStatus.IN_TEST,
          priority: Priority.NORMAL,
          receiverId: tester1User.id,
          responsibleTesterId: tester1User.id,
          receivedAt: new Date()
        }
      });

      await prisma.testRecord.create({
        data: {
          sampleId: sample.id,
          testItem: '血红蛋白',
          testMethod: '比色法',
          testResult: '正常',
          testerId: tester1User.id
        }
      });

      await aiService.interpretSample(
        sample.id,
        adminUser.id,
        UserRole.ADMIN
      );

      const interpretations = await aiService.findBySampleId(sample.id);

      expect(Array.isArray(interpretations)).toBe(true);
      expect(interpretations.length).toBeGreaterThan(0);
    });

    it('should find latest interpretation', async () => {
      const sample = await prisma.sample.create({
        data: {
          sampleCode: `AI-LATEST-${Date.now()}`,
          sampleName: 'AI最新解读测试样本',
          sampleType: SampleType.BLOOD,
          submissionUnit: '测试科室',
          submitter: '测试人',
          testItems: '常规检测',
          status: SampleStatus.IN_TEST,
          priority: Priority.NORMAL,
          receiverId: tester1User.id,
          responsibleTesterId: tester1User.id,
          receivedAt: new Date()
        }
      });

      await prisma.testRecord.create({
        data: {
          sampleId: sample.id,
          testItem: '红细胞计数',
          testMethod: '流式细胞术',
          testResult: '正常',
          testerId: tester1User.id
        }
      });

      const latest = await aiService.findLatestBySampleId(sample.id);
      expect(latest).toBeNull();

      await aiService.interpretSample(
        sample.id,
        adminUser.id,
        UserRole.ADMIN
      );

      const interpretation = await aiService.findLatestBySampleId(sample.id);
      expect(interpretation).not.toBeNull();
    });
  });

  describe('Operation Log Tests', () => {
    it('should create operation log after AI interpretation', async () => {
      const sample = await prisma.sample.create({
        data: {
          sampleCode: `AI-LOG-${Date.now()}`,
          sampleName: 'AI日志测试样本',
          sampleType: SampleType.BLOOD,
          submissionUnit: '测试科室',
          submitter: '测试人',
          testItems: '常规检测',
          status: SampleStatus.IN_TEST,
          priority: Priority.NORMAL,
          receiverId: tester1User.id,
          responsibleTesterId: tester1User.id,
          receivedAt: new Date()
        }
      });

      await prisma.testRecord.create({
        data: {
          sampleId: sample.id,
          testItem: '白细胞计数',
          testMethod: '流式细胞术',
          testResult: '正常',
          testerId: tester1User.id
        }
      });

      await aiService.interpretSample(
        sample.id,
        adminUser.id,
        UserRole.ADMIN
      );

      const log = await prisma.operationLog.findFirst({
        where: {
          sampleId: sample.id,
          operation: 'AI_INTERPRETATION'
        }
      });

      expect(log).not.toBeNull();
      expect(log?.operatorId).toBe(adminUser.id);
    });
  });
});
