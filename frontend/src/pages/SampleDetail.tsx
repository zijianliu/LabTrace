import { useState, useEffect, useCallback } from 'react';
import {
  Card,
  Descriptions,
  Tabs,
  Table,
  Button,
  Modal,
  Form,
  Input,
  DatePicker,
  message,
  Tag,
  Space,
  Select,
  Popconfirm,
  Upload,
  Divider,
  Timeline
} from 'antd';
import {
  ArrowLeftOutlined,
  PlusOutlined,
  EditOutlined,
  DeleteOutlined,
  EyeOutlined,
  RobotOutlined,
  UploadOutlined,
  FileTextOutlined,
  CheckCircleOutlined,
  CloseCircleOutlined
} from '@ant-design/icons';
import { useNavigate, useParams } from 'react-router-dom';
import dayjs from 'dayjs';
import {
  sampleApi,
  testRecordApi,
  reviewApi,
  reportApi,
  aiApi
} from '../services/api';
import {
  Sample,
  TestRecord,
  ReviewRecord,
  Report,
  AIInterpretation,
  OperationLog,
  SampleStatus,
  SampleType,
  Priority,
  SampleStatusLabel,
  SampleTypeLabel,
  PriorityLabel,
  ReportStatus,
  ReportStatusLabel,
  UserRole
} from '../types';
import { useAuthStore } from '../store/authStore';

const { TabPane } = Tabs;
const { Option } = Select;
const { TextArea } = Input;

const getStatusColor = (status: SampleStatus): string => {
  const colorMap: Record<SampleStatus, string> = {
    [SampleStatus.PENDING_RECEIPT]: 'blue',
    [SampleStatus.PENDING_TEST]: 'orange',
    [SampleStatus.IN_TEST]: 'green',
    [SampleStatus.PENDING_REVIEW]: 'red',
    [SampleStatus.REPORTED]: 'purple',
    [SampleStatus.ARCHIVED]: 'default',
    [SampleStatus.RETURNED]: 'warning'
  };
  return colorMap[status] || 'default';
};

const getPriorityColor = (priority: Priority): string => {
  const colorMap: Record<Priority, string> = {
    [Priority.LOW]: 'default',
    [Priority.NORMAL]: 'blue',
    [Priority.HIGH]: 'orange',
    [Priority.URGENT]: 'red'
  };
  return colorMap[priority] || 'default';
};

const getReportStatusColor = (status: ReportStatus): string => {
  const colorMap: Record<ReportStatus, string> = {
    [ReportStatus.DRAFT]: 'default',
    [ReportStatus.PENDING_REVIEW]: 'orange',
    [ReportStatus.PUBLISHED]: 'green',
    [ReportStatus.CANCELLED]: 'red'
  };
  return colorMap[status] || 'default';
};

export default function SampleDetail() {
  const navigate = useNavigate();
  const { id } = useParams();
  const { user } = useAuthStore();

  const [loading, setLoading] = useState(false);
  const [sample, setSample] = useState<Sample | null>(null);
  const [testRecords, setTestRecords] = useState<TestRecord[]>([]);
  const [reviewRecords, setReviewRecords] = useState<ReviewRecord[]>([]);
  const [reports, setReports] = useState<Report[]>([]);
  const [aiInterpretation, setAiInterpretation] = useState<AIInterpretation | null>(null);
  const [operationLogs, setOperationLogs] = useState<OperationLog[]>([]);

  const [testRecordModal, setTestRecordModal] = useState<{
    open: boolean;
    record: TestRecord | null;
  }>({
    open: false,
    record: null
  });

  const [reportModal, setReportModal] = useState<{
    open: boolean;
    report: Report | null;
  }>({
    open: false,
    report: null
  });

  const [aiLoading, setAiLoading] = useState(false);

  const loadSampleData = useCallback(async () => {
    if (!id) return;

    setLoading(true);
    try {
      const [
        sampleData,
        testRecordsData,
        reviewRecordsData,
        reportsData,
        aiData,
        logsData
      ] = await Promise.all([
        sampleApi.getById(id),
        testRecordApi.getBySampleId(id),
        reviewApi.getBySampleId(id),
        reportApi.getBySampleId(id),
        aiApi.getLatestBySampleId(id),
        fetchOperationLogs(id)
      ]);

      setSample(sampleData);
      setTestRecords(testRecordsData);
      setReviewRecords(reviewRecordsData);
      setReports(reportsData);
      setAiInterpretation(aiData);
      setOperationLogs(logsData);
    } catch (error) {
      message.error('加载样本详情失败');
    } finally {
      setLoading(false);
    }
  }, [id]);

  const fetchOperationLogs = async (sampleId: string): Promise<OperationLog[]> => {
    try {
      const response = await fetch(`/api/samples/${sampleId}/logs`);
      const data = await response.json();
      return data.data || [];
    } catch {
      return [];
    }
  };

  useEffect(() => {
    if (id) {
      loadSampleData();
    }
  }, [id, loadSampleData]);

  const handleAddTestRecord = () => {
    setTestRecordModal({ open: true, record: null });
  };

  const handleEditTestRecord = (record: TestRecord) => {
    setTestRecordModal({ open: true, record });
  };

  const handleDeleteTestRecord = async (recordId: string) => {
    try {
      await testRecordApi.delete(recordId);
      message.success('删除成功');
      loadSampleData();
    } catch (error) {
      message.error('删除失败');
    }
  };

  const handleSubmitTestRecord = async (values: any) => {
    if (!id) return;

    const data = {
      sampleId: id,
      testItem: values.testItem,
      testMethod: values.testMethod,
      testResult: values.testResult,
      remark: values.remark
    };

    try {
      if (testRecordModal.record) {
        await testRecordApi.update(testRecordModal.record.id, data);
        message.success('更新成功');
      } else {
        await testRecordApi.create(data);
        message.success('创建成功');
      }
      setTestRecordModal({ open: false, record: null });
      loadSampleData();
    } catch (error: any) {
      message.error(error.response?.data?.message || '操作失败');
    }
  };

  const handleCreateReport = () => {
    setReportModal({ open: true, report: null });
  };

  const handleSubmitReport = async (values: any) => {
    if (!id) return;

    try {
      if (reportModal.report) {
        await reportApi.update(reportModal.report.id, values);
        message.success('更新成功');
      } else {
        await reportApi.create({
          sampleId: id,
          conclusion: values.conclusion,
          resultSummary: values.resultSummary
        });
        message.success('创建成功');
      }
      setReportModal({ open: false, report: null });
      loadSampleData();
    } catch (error: any) {
      message.error(error.response?.data?.message || '操作失败');
    }
  };

  const handleUploadReportAttachment = async (reportId: string, file: File) => {
    try {
      await reportApi.uploadAttachment(reportId, file);
      message.success('上传成功');
      loadSampleData();
    } catch (error: any) {
      message.error(error.response?.data?.message || '上传失败');
    }
  };

  const handlePublishReport = async (reportId: string) => {
    try {
      await reportApi.publish(reportId);
      message.success('发布成功');
      loadSampleData();
    } catch (error: any) {
      message.error(error.response?.data?.message || '发布失败');
    }
  };

  const handleCancelReport = async (reportId: string) => {
    try {
      await reportApi.cancel(reportId);
      message.success('作废成功');
      loadSampleData();
    } catch (error: any) {
      message.error(error.response?.data?.message || '作废失败');
    }
  };

  const handleAIInterpretation = async () => {
    if (!id) return;

    setAiLoading(true);
    try {
      const result = await aiApi.interpret(id);
      setAiInterpretation(result);
      message.success('AI 解读完成');
    } catch (error: any) {
      message.error(error.response?.data?.message || 'AI 解读失败');
    } finally {
      setAiLoading(false);
    }
  };

  const canEditTestRecord = (record: TestRecord): boolean => {
    if (!user) return false;
    if (user.role === UserRole.ADMIN) return true;
    if (user.role === UserRole.TESTER && record.testerId === user.id) return true;
    return false;
  };

  const canAddTestRecord = (): boolean => {
    if (!sample || !user) return false;
    if (user.role === UserRole.ADMIN) return true;
    if (user.role === UserRole.TESTER &&
      (sample.status === SampleStatus.IN_TEST || sample.status === SampleStatus.PENDING_TEST) &&
      sample.responsibleTesterId === user.id) {
      return true;
    }
    return false;
  };

  const testRecordColumns = [
    {
      title: '检测项目',
      dataIndex: 'testItem',
      key: 'testItem'
    },
    {
      title: '检测方法',
      dataIndex: 'testMethod',
      key: 'testMethod',
      render: (value: string | null) => value || '-'
    },
    {
      title: '检测结果',
      dataIndex: 'testResult',
      key: 'testResult'
    },
    {
      title: '检测人员',
      dataIndex: ['tester', 'name'],
      key: 'tester',
      render: (value: string, record: TestRecord) => value || record.tester?.name || '-'
    },
    {
      title: '检测时间',
      dataIndex: 'testTime',
      key: 'testTime',
      render: (date: string) => dayjs(date).format('YYYY-MM-DD HH:mm')
    },
    {
      title: '备注',
      dataIndex: 'remark',
      key: 'remark',
      render: (value: string | null) => value || '-'
    },
    {
      title: '操作',
      key: 'action',
      render: (_: unknown, record: TestRecord) => (
        <Space>
          {canEditTestRecord(record) && (
            <>
              <Button
                type="link"
                size="small"
                icon={<EditOutlined />}
                onClick={() => handleEditTestRecord(record)}
              >
                编辑
              </Button>
              <Popconfirm
                title="确定要删除这条检测记录吗？"
                onConfirm={() => handleDeleteTestRecord(record.id)}
                okText="确定"
                cancelText="取消"
              >
                <Button type="link" size="small" icon={<DeleteOutlined />} danger>
                  删除
                </Button>
              </Popconfirm>
            </>
          )}
        </Space>
      )
    }
  ];

  const reportColumns = [
    {
      title: '报告编号',
      dataIndex: 'reportCode',
      key: 'reportCode'
    },
    {
      title: '检测结论',
      dataIndex: 'conclusion',
      key: 'conclusion',
      render: (value: string | null) => value || '-'
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      render: (status: ReportStatus) => (
        <Tag color={getReportStatusColor(status)}>
          {ReportStatusLabel[status]}
        </Tag>
      )
    },
    {
      title: '附件',
      key: 'attachment',
      render: (_: unknown, record: Report) => (
        record.attachmentName ? (
          <Button type="link" size="small" icon={<FileTextOutlined />}>
            {record.attachmentName}
          </Button>
        ) : (
          <Upload
            accept=".pdf"
            showUploadList={false}
            beforeUpload={(file) => {
              handleUploadReportAttachment(record.id, file);
              return false;
            }}
          >
            <Button type="link" size="small" icon={<UploadOutlined />}>
              上传PDF
            </Button>
          </Upload>
        )
      )
    },
    {
      title: '生成时间',
      dataIndex: 'generatedAt',
      key: 'generatedAt',
      render: (date: string) => dayjs(date).format('YYYY-MM-DD HH:mm')
    },
    {
      title: '操作',
      key: 'action',
      render: (_: unknown, record: Report) => (
        <Space>
          {record.status === ReportStatus.DRAFT && (
            <Popconfirm
              title="确定要发布这份报告吗？"
              onConfirm={() => handlePublishReport(record.id)}
              okText="确定"
              cancelText="取消"
            >
              <Button type="link" size="small" icon={<CheckCircleOutlined />}>
                发布
              </Button>
            </Popconfirm>
          )}
          {record.status === ReportStatus.DRAFT && (
            <Popconfirm
              title="确定要作废这份报告吗？"
              onConfirm={() => handleCancelReport(record.id)}
              okText="确定"
              cancelText="取消"
            >
              <Button type="link" size="small" danger icon={<CloseCircleOutlined />}>
                作废
              </Button>
            </Popconfirm>
          )}
        </Space>
      )
    }
  ];

  if (loading) {
    return (
      <Card>
        <div className="loading-container">
          <div>加载中...</div>
        </div>
      </Card>
    );
  }

  if (!sample) {
    return (
      <Card>
        <div className="empty-state">
          <p>样本不存在或已被删除</p>
          <Button type="primary" onClick={() => navigate('/samples')}>
            返回列表
          </Button>
        </div>
      </Card>
    );
  }

  return (
    <div>
      <Card
        title={
          <Space>
            <Button
              type="text"
              icon={<ArrowLeftOutlined />}
              onClick={() => navigate('/samples')}
            />
            样本详情
          </Space>
        }
        extra={
          <Space>
            {user?.role === UserRole.ADMIN && (
              <Button
                icon={<EditOutlined />}
                onClick={() => navigate(`/samples/${sample.id}/edit`)}
              >
                编辑样本
              </Button>
            )}
            {sample.status === SampleStatus.IN_TEST && user?.role === UserRole.TESTER && (
              <Button
                type="primary"
                icon={<PlusOutlined />}
                onClick={handleAddTestRecord}
              >
                添加检测记录
              </Button>
            )}
            {sample.status === SampleStatus.REPORTED && (
              <Button
                icon={<FileTextOutlined />}
                onClick={handleCreateReport}
              >
                生成报告
              </Button>
            )}
            {sample.status === SampleStatus.IN_TEST && (
              <Button
                type="primary"
                icon={<RobotOutlined />}
                onClick={handleAIInterpretation}
                loading={aiLoading}
              >
                AI 解读
              </Button>
            )}
          </Space>
        }
      >
        <Descriptions bordered column={2}>
          <Descriptions.Item label="样本编号">{sample.sampleCode}</Descriptions.Item>
          <Descriptions.Item label="样本名称">{sample.sampleName}</Descriptions.Item>
          <Descriptions.Item label="样本类型">{SampleTypeLabel[sample.sampleType]}</Descriptions.Item>
          <Descriptions.Item label="送检单位">{sample.submissionUnit}</Descriptions.Item>
          <Descriptions.Item label="送检人">{sample.submitter}</Descriptions.Item>
          <Descriptions.Item label="接收人">{sample.receiver?.name || '-'}</Descriptions.Item>
          <Descriptions.Item label="检测项目">{sample.testItems}</Descriptions.Item>
          <Descriptions.Item label="负责人">{sample.responsibleTester?.name || '-'}</Descriptions.Item>
          <Descriptions.Item label="状态">
            <Tag color={getStatusColor(sample.status)}>
              {SampleStatusLabel[sample.status]}
            </Tag>
          </Descriptions.Item>
          <Descriptions.Item label="优先级">
            <Tag color={getPriorityColor(sample.priority)}>
              {PriorityLabel[sample.priority]}
            </Tag>
          </Descriptions.Item>
          <Descriptions.Item label="接收时间">
            {sample.receivedAt ? dayjs(sample.receivedAt).format('YYYY-MM-DD HH:mm') : '-'}
          </Descriptions.Item>
          <Descriptions.Item label="预计完成时间">
            {sample.expectedCompleteAt ? dayjs(sample.expectedCompleteAt).format('YYYY-MM-DD HH:mm') : '-'}
          </Descriptions.Item>
          <Descriptions.Item label="创建时间" span={2}>
            {dayjs(sample.createdAt).format('YYYY-MM-DD HH:mm')}
          </Descriptions.Item>
        </Descriptions>
      </Card>

      <Card style={{ marginTop: 16 }}>
        <Tabs defaultActiveKey="testRecords">
          <TabPane tab="检测记录" key="testRecords">
            <Table
              columns={testRecordColumns}
              dataSource={testRecords}
              rowKey="id"
              pagination={false}
              locale={{
                emptyText: (
                  <div className="empty-state">
                    <p>暂无检测记录</p>
                    {canAddTestRecord() && (
                      <Button type="primary" icon={<PlusOutlined />} onClick={handleAddTestRecord}>
                        添加检测记录
                      </Button>
                    )}
                  </div>
                )
              }}
            />
          </TabPane>

          <TabPane tab="复核记录" key="reviewRecords">
            <Timeline>
              {reviewRecords.length === 0 ? (
                <div className="empty-state">
                  <p>暂无复核记录</p>
                </div>
              ) : (
                reviewRecords.map(record => (
                  <Timeline.Item
                    key={record.id}
                    color={record.isPassed ? 'green' : 'red'}
                  >
                    <p>
                      <strong>{record.isPassed ? '复核通过' : '复核退回'}</strong>
                    </p>
                    <p>复核人: {record.reviewer?.name || '-'}</p>
                    <p>时间: {dayjs(record.reviewTime).format('YYYY-MM-DD HH:mm')}</p>
                    {record.reason && (
                      <p style={{ color: '#f5222d' }}>原因: {record.reason}</p>
                    )}
                  </Timeline.Item>
                ))
              )}
            </Timeline>
          </TabPane>

          <TabPane tab="检测报告" key="reports">
            {user?.role === UserRole.ADMIN && reports.length === 0 && sample.status === SampleStatus.REPORTED && (
              <div style={{ marginBottom: 16 }}>
                <Button type="primary" icon={<PlusOutlined />} onClick={handleCreateReport}>
                  生成报告
                </Button>
              </div>
            )}
            <Table
              columns={reportColumns}
              dataSource={reports}
              rowKey="id"
              pagination={false}
              locale={{
                emptyText: (
                  <div className="empty-state">
                    <p>暂无报告</p>
                  </div>
                )
              }}
            />
          </TabPane>

          <TabPane tab="AI 解读" key="ai">
            {aiInterpretation ? (
              <div className="ai-interpretation-card">
                <div className="ai-interpretation-title">
                  <RobotOutlined />
                  AI 解读结果
                  <span style={{ fontSize: 12, marginLeft: 8, opacity: 0.8 }}>
                    生成时间: {dayjs(aiInterpretation.createdAt).format('YYYY-MM-DD HH:mm')}
                  </span>
                </div>

                <div className="ai-section">
                  <div className="ai-section-label">风险等级</div>
                  <div className="ai-section-value">
                    <span className={`risk-tag risk-${aiInterpretation.riskLevel.toLowerCase()}`}>
                      {aiInterpretation.riskLevel}
                    </span>
                  </div>
                </div>

                <div className="ai-section">
                  <div className="ai-section-label">检测结果摘要</div>
                  <div className="ai-section-value">{aiInterpretation.resultSummary}</div>
                </div>

                <div className="ai-section">
                  <div className="ai-section-label">异常指标提示</div>
                  <div className="ai-section-value">{aiInterpretation.abnormalIndicators}</div>
                </div>

                <div className="ai-section">
                  <div className="ai-section-label">可能原因分析</div>
                  <div className="ai-section-value">{aiInterpretation.possibleCauses}</div>
                </div>

                <div className="ai-section">
                  <div className="ai-section-label">复检建议</div>
                  <div className="ai-section-value">{aiInterpretation.retestSuggestion}</div>
                </div>
              </div>
            ) : (
              <div className="empty-state">
                <p>暂无 AI 解读结果</p>
                {sample.status === SampleStatus.IN_TEST && testRecords.length > 0 && (
                  <Button
                    type="primary"
                    icon={<RobotOutlined />}
                    onClick={handleAIInterpretation}
                    loading={aiLoading}
                  >
                    开始 AI 解读
                  </Button>
                )}
              </div>
            )}
          </TabPane>

          <TabPane tab="操作日志" key="logs">
            {operationLogs.length === 0 ? (
              <div className="empty-state">
                <p>暂无操作日志</p>
              </div>
            ) : (
              <Timeline>
                {operationLogs.map(log => (
                  <Timeline.Item key={log.id}>
                    <div className="operation-log-item">
                      <div className="operation-time">
                        {dayjs(log.createdAt).format('YYYY-MM-DD HH:mm')}
                      </div>
                      <div className="operation-content">
                        <div className="operation-type">{log.operation}</div>
                        {log.fromStatus && log.toStatus && (
                          <div className="operation-detail">
                            状态变更: {SampleStatusLabel[log.fromStatus as SampleStatus] || log.fromStatus} → {SampleStatusLabel[log.toStatus as SampleStatus] || log.toStatus}
                          </div>
                        )}
                        {log.detail && (
                          <div className="operation-detail">详情: {log.detail}</div>
                        )}
                      </div>
                    </div>
                  </Timeline.Item>
                ))}
              </Timeline>
            )}
          </TabPane>
        </Tabs>
      </Card>

      <Modal
        title={testRecordModal.record ? '编辑检测记录' : '添加检测记录'}
        open={testRecordModal.open}
        onCancel={() => setTestRecordModal({ open: false, record: null })}
        footer={null}
      >
        <Form
          layout="vertical"
          initialValues={
            testRecordModal.record
              ? {
                  testItem: testRecordModal.record.testItem,
                  testMethod: testRecordModal.record.testMethod || undefined,
                  testResult: testRecordModal.record.testResult,
                  testTime: testRecordModal.record.testTime ? dayjs(testRecordModal.record.testTime) : dayjs(),
                  remark: testRecordModal.record.remark || undefined
                }
              : {
                  testTime: dayjs()
                }
          }
          onFinish={handleSubmitTestRecord}
        >
          <Form.Item
            name="testItem"
            label="检测项目"
            rules={[{ required: true, message: '请输入检测项目' }]}
          >
            <Input placeholder="请输入检测项目" />
          </Form.Item>

          <Form.Item
            name="testMethod"
            label="检测方法"
          >
            <Input placeholder="请输入检测方法（可选）" />
          </Form.Item>

          <Form.Item
            name="testResult"
            label="检测结果"
            rules={[{ required: true, message: '请输入检测结果' }]}
          >
            <TextArea
              placeholder="请输入检测结果"
              rows={3}
            />
          </Form.Item>

          <Form.Item
            name="testTime"
            label="检测时间"
            rules={[{ required: true, message: '请选择检测时间' }]}
          >
            <DatePicker
              showTime
              style={{ width: '100%' }}
            />
          </Form.Item>

          <Form.Item
            name="remark"
            label="备注"
          >
            <TextArea
              placeholder="请输入备注（可选）"
              rows={2}
            />
          </Form.Item>

          <Form.Item style={{ marginBottom: 0, textAlign: 'right' }}>
            <Space>
              <Button onClick={() => setTestRecordModal({ open: false, record: null })}>
                取消
              </Button>
              <Button type="primary" htmlType="submit">
                保存
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        title={reportModal.report ? '编辑报告' : '生成报告'}
        open={reportModal.open}
        onCancel={() => setReportModal({ open: false, report: null })}
        footer={null}
      >
        <Form
          layout="vertical"
          initialValues={
            reportModal.report
              ? {
                  conclusion: reportModal.report.conclusion || undefined,
                  resultSummary: reportModal.report.resultSummary || undefined
                }
              : {}
          }
          onFinish={handleSubmitReport}
        >
          <Form.Item
            name="conclusion"
            label="检测结论"
          >
            <TextArea
              placeholder="请输入检测结论"
              rows={3}
            />
          </Form.Item>

          <Form.Item
            name="resultSummary"
            label="检测结果摘要"
          >
            <TextArea
              placeholder="请输入检测结果摘要"
              rows={4}
            />
          </Form.Item>

          <Form.Item style={{ marginBottom: 0, textAlign: 'right' }}>
            <Space>
              <Button onClick={() => setReportModal({ open: false, report: null })}>
                取消
              </Button>
              <Button type="primary" htmlType="submit">
                {reportModal.report ? '保存' : '生成'}
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
