import { TestRecord } from '@prisma/client';
import { AIProvider } from './AIProvider';
import { AIInterpretationResult } from '../types';

export class MockAIProvider implements AIProvider {
  name = 'MockAI';

  async interpret(
    testRecords: TestRecord[],
    sampleInfo?: {
      sampleName?: string;
      testItems?: string;
    }
  ): Promise<AIInterpretationResult> {
    await new Promise(resolve => setTimeout(resolve, 1000));

    const hasAbnormal = testRecords.some(record => {
      const resultLower = record.testResult.toLowerCase();
      return resultLower.includes('异常') || 
             resultLower.includes('偏高') || 
             resultLower.includes('偏低') ||
             resultLower.includes('阳性') ||
             resultLower.includes('+');
    });

    const resultSummary = this.generateSummary(testRecords, sampleInfo);
    const abnormalIndicators = hasAbnormal 
      ? this.generateAbnormalIndicators(testRecords)
      : '所有检测指标均在正常范围内。';
    const possibleCauses = hasAbnormal 
      ? this.generatePossibleCauses(testRecords)
      : '检测结果正常，无特殊原因需要分析。';
    const retestSuggestion = hasAbnormal 
      ? this.generateRetestSuggestion(testRecords)
      : '检测结果正常，无需复检。建议定期体检。';
    const riskLevel = hasAbnormal ? '中风险' : '低风险';

    return {
      resultSummary,
      abnormalIndicators,
      possibleCauses,
      retestSuggestion,
      riskLevel
    };
  }

  private generateSummary(
    testRecords: TestRecord[],
    sampleInfo?: { sampleName?: string; testItems?: string }
  ): string {
    const sampleName = sampleInfo?.sampleName || '样本';
    const testCount = testRecords.length;
    const testItems = sampleInfo?.testItems || '常规检测';

    return `针对"${sampleName}"的${testItems}检测，共完成${testCount}项检测记录。检测结果显示整体状况${this.getOverallStatus(testRecords)}。请结合临床症状和其他检查结果综合判断。`;
  }

  private getOverallStatus(testRecords: TestRecord[]): string {
    const hasAbnormal = testRecords.some(record => {
      const resultLower = record.testResult.toLowerCase();
      return resultLower.includes('异常') || 
             resultLower.includes('偏高') || 
             resultLower.includes('偏低') ||
             resultLower.includes('阳性');
    });

    if (hasAbnormal) {
      return '存在异常指标，需要进一步关注';
    }
    return '良好，各项指标基本正常';
  }

  private generateAbnormalIndicators(testRecords: TestRecord[]): string {
    const abnormalRecords = testRecords.filter(record => {
      const resultLower = record.testResult.toLowerCase();
      return resultLower.includes('异常') || 
             resultLower.includes('偏高') || 
             resultLower.includes('偏低') ||
             resultLower.includes('阳性');
    });

    if (abnormalRecords.length === 0) {
      return '无异常指标。';
    }

    const indicators = abnormalRecords.map(record => {
      return `- ${record.testItem}: ${record.testResult}`;
    });

    return `检测发现以下异常指标：\n${indicators.join('\n')}\n\n这些异常指标可能提示潜在的健康问题，建议结合临床症状进一步评估。`;
  }

  private generatePossibleCauses(testRecords: TestRecord[]): string {
    const abnormalRecords = testRecords.filter(record => {
      const resultLower = record.testResult.toLowerCase();
      return resultLower.includes('异常') || 
             resultLower.includes('偏高') || 
             resultLower.includes('偏低') ||
             resultLower.includes('阳性');
    });

    const causes: string[] = [];

    abnormalRecords.forEach(record => {
      const item = record.testItem.toLowerCase();
      
      if (item.includes('血糖') || item.includes('glucose')) {
        causes.push('血糖异常可能与饮食、胰岛素分泌、或糖尿病相关；');
      }
      if (item.includes('血脂') || item.includes('胆固醇') || item.includes('triglyceride')) {
        causes.push('血脂异常可能与饮食习惯、体重、代谢综合征相关；');
      }
      if (item.includes('白细胞') || item.includes('wbc')) {
        causes.push('白细胞异常可能与感染、炎症、或血液系统疾病相关；');
      }
      if (item.includes('红细胞') || item.includes('rbc') || item.includes('血红蛋白')) {
        causes.push('红细胞/血红蛋白异常可能与贫血、失血、或骨髓疾病相关；');
      }
      if (item.includes('肝功能') || item.includes('alt') || item.includes('ast')) {
        causes.push('肝功能指标异常可能与肝脏疾病、药物影响、或酒精摄入相关；');
      }
      if (item.includes('肾功能') || item.includes('肌酐') || item.includes('尿素')) {
        causes.push('肾功能指标异常可能与肾脏疾病、脱水、或尿路梗阻相关；');
      }
    });

    if (causes.length === 0) {
      return '异常指标的具体原因需要结合患者病史、症状和其他检查结果综合判断。可能的原因包括：感染、炎症、代谢异常、器官功能障碍等。建议咨询专业医生进行进一步评估。';
    }

    return `根据检测结果分析，可能的原因包括：\n${causes.join('\n')}\n\n注意：以上分析仅供参考，具体诊断需要结合患者的完整病史、体格检查和其他辅助检查结果。`;
  }

  private generateRetestSuggestion(testRecords: TestRecord[]): string {
    const abnormalRecords = testRecords.filter(record => {
      const resultLower = record.testResult.toLowerCase();
      return resultLower.includes('异常') || 
             resultLower.includes('偏高') || 
             resultLower.includes('偏低') ||
             resultLower.includes('阳性');
    });

    const itemsToRetest = abnormalRecords.map(r => r.testItem).join('、');

    return `建议在1-2周后对以下项目进行复检：${itemsToRetest}。\n\n复检前建议：\n1. 保持正常饮食和作息\n2. 避免剧烈运动\n3. 如正在服用药物，请咨询医生是否需要暂停\n4. 检查前空腹（如需）\n\n请将复检结果与本次结果进行对比，观察指标变化趋势。如指标持续异常，建议及时就医进行进一步检查和诊断。`;
  }
}
