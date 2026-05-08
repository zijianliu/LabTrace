export enum UserRole {
  ADMIN = 'ADMIN',
  TESTER = 'TESTER',
  REVIEWER = 'REVIEWER'
}

export enum SampleStatus {
  PENDING_RECEIPT = 'PENDING_RECEIPT',
  PENDING_TEST = 'PENDING_TEST',
  IN_TEST = 'IN_TEST',
  PENDING_REVIEW = 'PENDING_REVIEW',
  REPORTED = 'REPORTED',
  ARCHIVED = 'ARCHIVED',
  RETURNED = 'RETURNED'
}

export enum SampleType {
  BLOOD = 'BLOOD',
  URINE = 'URINE',
  STOOL = 'STOOL',
  TISSUE = 'TISSUE',
  SWAB = 'SWAB',
  OTHER = 'OTHER'
}

export enum Priority {
  LOW = 'LOW',
  NORMAL = 'NORMAL',
  HIGH = 'HIGH',
  URGENT = 'URGENT'
}

export enum ReportStatus {
  DRAFT = 'DRAFT',
  PENDING_REVIEW = 'PENDING_REVIEW',
  PUBLISHED = 'PUBLISHED',
  CANCELLED = 'CANCELLED'
}

export interface User {
  id: string;
  username: string;
  role: UserRole;
  name: string;
  createdAt: string;
  updatedAt: string;
}

export interface Sample {
  id: string;
  sampleCode: string;
  sampleName: string;
  sampleType: SampleType;
  submissionUnit: string;
  submitter: string;
  receiverId: string | null;
  receiver?: User;
  testItems: string;
  status: SampleStatus;
  priority: Priority;
  receivedAt: string | null;
  expectedCompleteAt: string | null;
  responsibleTesterId: string | null;
  responsibleTester?: User;
  createdAt: string;
  updatedAt: string;
  testRecords?: TestRecord[];
  reviewRecords?: ReviewRecord[];
  reports?: Report[];
  aiInterpretations?: AIInterpretation[];
  operationLogs?: OperationLog[];
}

export interface TestRecord {
  id: string;
  sampleId: string;
  testItem: string;
  testMethod: string | null;
  testResult: string;
  testerId: string;
  tester?: User;
  testTime: string;
  remark: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ReviewRecord {
  id: string;
  sampleId: string;
  reviewerId: string;
  reviewer?: User;
  isPassed: boolean;
  reviewTime: string;
  reason: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Report {
  id: string;
  reportCode: string;
  sampleId: string;
  conclusion: string | null;
  resultSummary: string | null;
  reviewComment: string | null;
  status: ReportStatus;
  attachmentPath: string | null;
  attachmentName: string | null;
  generatedAt: string;
  createdAt: string;
  updatedAt: string;
  generatedById: string | null;
  generatedBy?: User;
}

export interface AIInterpretation {
  id: string;
  sampleId: string;
  resultSummary: string;
  abnormalIndicators: string;
  possibleCauses: string;
  retestSuggestion: string;
  riskLevel: string;
  rawResponse: string | null;
  createdAt: string;
}

export interface OperationLog {
  id: string;
  sampleId: string;
  operation: string;
  operatorId: string | null;
  fromStatus: string | null;
  toStatus: string | null;
  detail: string | null;
  createdAt: string;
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

export interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
}

export interface LoginCredentials {
  username: string;
  password: string;
}

export interface LoginResult {
  user: User;
  token: string;
}

export const SampleStatusLabel: Record<SampleStatus, string> = {
  [SampleStatus.PENDING_RECEIPT]: '待接收',
  [SampleStatus.PENDING_TEST]: '待检测',
  [SampleStatus.IN_TEST]: '检测中',
  [SampleStatus.PENDING_REVIEW]: '待复核',
  [SampleStatus.REPORTED]: '已出报告',
  [SampleStatus.ARCHIVED]: '已归档',
  [SampleStatus.RETURNED]: '已退回'
};

export const SampleTypeLabel: Record<SampleType, string> = {
  [SampleType.BLOOD]: '血液',
  [SampleType.URINE]: '尿液',
  [SampleType.STOOL]: '粪便',
  [SampleType.TISSUE]: '组织',
  [SampleType.SWAB]: '拭子',
  [SampleType.OTHER]: '其他'
};

export const PriorityLabel: Record<Priority, string> = {
  [Priority.LOW]: '低',
  [Priority.NORMAL]: '正常',
  [Priority.HIGH]: '高',
  [Priority.URGENT]: '紧急'
};

export const ReportStatusLabel: Record<ReportStatus, string> = {
  [ReportStatus.DRAFT]: '草稿',
  [ReportStatus.PENDING_REVIEW]: '待复核',
  [ReportStatus.PUBLISHED]: '已发布',
  [ReportStatus.CANCELLED]: '已作废'
};

export const UserRoleLabel: Record<UserRole, string> = {
  [UserRole.ADMIN]: '管理员',
  [UserRole.TESTER]: '检测人员',
  [UserRole.REVIEWER]: '复核人员'
};
