export type UserRole = 'ADMIN' | 'TESTER' | 'REVIEWER';
export type SampleStatus = 'PENDING_RECEIPT' | 'PENDING_TEST' | 'IN_TEST' | 'PENDING_REVIEW' | 'REPORTED' | 'ARCHIVED' | 'RETURNED';
export type SampleType = 'BLOOD' | 'URINE' | 'STOOL' | 'TISSUE' | 'SWAB' | 'OTHER';
export type Priority = 'LOW' | 'NORMAL' | 'HIGH' | 'URGENT';
export type ReportStatus = 'DRAFT' | 'PENDING_REVIEW' | 'PUBLISHED' | 'CANCELLED';

export const UserRoleValues: UserRole[] = ['ADMIN', 'TESTER', 'REVIEWER'];
export const SampleStatusValues: SampleStatus[] = ['PENDING_RECEIPT', 'PENDING_TEST', 'IN_TEST', 'PENDING_REVIEW', 'REPORTED', 'ARCHIVED', 'RETURNED'];
export const SampleTypeValues: SampleType[] = ['BLOOD', 'URINE', 'STOOL', 'TISSUE', 'SWAB', 'OTHER'];
export const PriorityValues: Priority[] = ['LOW', 'NORMAL', 'HIGH', 'URGENT'];
export const ReportStatusValues: ReportStatus[] = ['DRAFT', 'PENDING_REVIEW', 'PUBLISHED', 'CANCELLED'];

export function isValidUserRole(value: string): value is UserRole {
  return UserRoleValues.includes(value as UserRole);
}

export function isValidSampleStatus(value: string): value is SampleStatus {
  return SampleStatusValues.includes(value as SampleStatus);
}

export function isValidSampleType(value: string): value is SampleType {
  return SampleTypeValues.includes(value as SampleType);
}

export function isValidPriority(value: string): value is Priority {
  return PriorityValues.includes(value as Priority);
}

export function isValidReportStatus(value: string): value is ReportStatus {
  return ReportStatusValues.includes(value as ReportStatus);
}

export const UserRoleLabel: Record<UserRole, string> = {
  ADMIN: '管理员',
  TESTER: '检测人员',
  REVIEWER: '复核人员'
};

export const SampleStatusLabel: Record<SampleStatus, string> = {
  PENDING_RECEIPT: '待接收',
  PENDING_TEST: '待检测',
  IN_TEST: '检测中',
  PENDING_REVIEW: '待复核',
  REPORTED: '已出报告',
  ARCHIVED: '已归档',
  RETURNED: '已退回'
};

export const SampleTypeLabel: Record<SampleType, string> = {
  BLOOD: '血液',
  URINE: '尿液',
  STOOL: '粪便',
  TISSUE: '组织',
  SWAB: '拭子',
  OTHER: '其他'
};

export const PriorityLabel: Record<Priority, string> = {
  LOW: '低',
  NORMAL: '正常',
  HIGH: '高',
  URGENT: '紧急'
};

export const ReportStatusLabel: Record<ReportStatus, string> = {
  DRAFT: '草稿',
  PENDING_REVIEW: '待复核',
  PUBLISHED: '已发布',
  CANCELLED: '已作废'
};

export interface JWTPayload {
  userId: string;
  username: string;
  role: UserRole;
}

export interface AuthenticatedRequest extends Express.Request {
  user?: JWTPayload;
}

export interface CreateSampleInput {
  sampleCode: string;
  sampleName: string;
  sampleType: SampleType;
  submissionUnit: string;
  submitter: string;
  testItems: string;
  priority?: Priority;
  expectedCompleteAt?: string;
}

export interface UpdateSampleInput {
  sampleName?: string;
  sampleType?: SampleType;
  submissionUnit?: string;
  submitter?: string;
  testItems?: string;
  priority?: Priority;
  expectedCompleteAt?: string;
}

export interface CreateTestRecordInput {
  sampleId: string;
  testItem: string;
  testMethod?: string;
  testResult: string;
  remark?: string;
}

export interface CreateReviewInput {
  sampleId: string;
  isPassed: boolean;
  reason?: string;
}

export interface CreateReportInput {
  sampleId: string;
  conclusion?: string;
  resultSummary?: string;
}

export interface AIInterpretationResult {
  resultSummary: string;
  abnormalIndicators: string;
  possibleCauses: string;
  retestSuggestion: string;
  riskLevel: string;
}

export interface StatusTransition {
  from: SampleStatus;
  to: SampleStatus;
  allowedRoles: UserRole[];
}

export interface PaginatedResult<T> {
  data: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface SampleFilterParams {
  status?: SampleStatus;
  sampleType?: SampleType;
  priority?: Priority;
  testItems?: string;
  submissionUnit?: string;
  expectedCompleteAtFrom?: string;
  expectedCompleteAtTo?: string;
  search?: string;
  page?: number;
  pageSize?: number;
}
