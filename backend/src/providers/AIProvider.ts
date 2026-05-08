import { TestRecord } from '@prisma/client';
import { AIInterpretationResult } from '../types';

export interface AIProvider {
  name: string;
  
  interpret(testRecords: TestRecord[], sampleInfo?: {
    sampleName?: string;
    testItems?: string;
  }): Promise<AIInterpretationResult>;
}

export function parseAIResponse(rawResponse: string): AIInterpretationResult {
  try {
    const parsed = JSON.parse(rawResponse);
    return {
      resultSummary: parsed.resultSummary || parsed.summary || '未找到结果摘要',
      abnormalIndicators: parsed.abnormalIndicators || parsed.abnormal || '无异常指标',
      possibleCauses: parsed.possibleCauses || parsed.causes || '未分析可能原因',
      retestSuggestion: parsed.retestSuggestion || parsed.suggestion || '无需复检',
      riskLevel: parsed.riskLevel || parsed.risk || '低风险'
    };
  } catch {
    return {
      resultSummary: rawResponse.substring(0, 500),
      abnormalIndicators: '解析失败，请检查原始响应',
      possibleCauses: '解析失败，请检查原始响应',
      retestSuggestion: '解析失败，请检查原始响应',
      riskLevel: '未知'
    };
  }
}
