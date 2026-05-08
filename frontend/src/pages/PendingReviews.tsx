import { useState, useEffect, useCallback } from 'react';
import {
  Card,
  Table,
  Button,
  Tag,
  Space,
  Modal,
  Form,
  Input,
  message,
  Radio
} from 'antd';
import { EyeOutlined, CheckCircleOutlined, CloseCircleOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import dayjs from 'dayjs';
import { reviewApi, sampleApi } from '../services/api';
import {
  Sample,
  SampleStatus,
  SampleStatusLabel,
  Priority,
  PriorityLabel,
  UserRole
} from '../types';
import { useAuthStore } from '../store/authStore';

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

export default function PendingReviews() {
  const navigate = useNavigate();
  const { user } = useAuthStore();

  const [loading, setLoading] = useState(false);
  const [samples, setSamples] = useState<Sample[]>([]);
  const [reviewModal, setReviewModal] = useState<{
    open: boolean;
    sample: Sample | null;
  }>({
    open: false,
    sample: null
  });

  const loadPendingReviews = useCallback(async () => {
    setLoading(true);
    try {
      const result = await reviewApi.getPending();
      setSamples(result);
    } catch (error) {
      message.error('加载待复核样本失败');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPendingReviews();
  }, [loadPendingReviews]);

  const handleReview = (sample: Sample, isPassed: boolean) => {
    setReviewModal({ open: true, sample });
  };

  const handleSubmitReview = async (values: { isPassed: boolean; reason?: string }) => {
    if (!reviewModal.sample) return;

    try {
      await reviewApi.create({
        sampleId: reviewModal.sample.id,
        isPassed: values.isPassed,
        reason: values.reason
      });

      message.success(values.isPassed ? '复核通过成功' : '复核退回成功');
      setReviewModal({ open: false, sample: null });
      loadPendingReviews();
    } catch (error: any) {
      message.error(error.response?.data?.message || '复核操作失败');
    }
  };

  const columns = [
    {
      title: '样本编号',
      dataIndex: 'sampleCode',
      key: 'sampleCode',
      width: 150
    },
    {
      title: '样本名称',
      dataIndex: 'sampleName',
      key: 'sampleName',
      width: 150
    },
    {
      title: '送检单位',
      dataIndex: 'submissionUnit',
      key: 'submissionUnit',
      width: 180
    },
    {
      title: '送检人',
      dataIndex: 'submitter',
      key: 'submitter',
      width: 100
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      width: 100,
      render: (status: SampleStatus) => (
        <Tag color={getStatusColor(status)}>
          {SampleStatusLabel[status]}
        </Tag>
      )
    },
    {
      title: '优先级',
      dataIndex: 'priority',
      key: 'priority',
      width: 80,
      render: (priority: Priority) => (
        <Tag color={getPriorityColor(priority)}>
          {PriorityLabel[priority]}
        </Tag>
      )
    },
    {
      title: '负责人',
      dataIndex: ['responsibleTester', 'name'],
      key: 'responsibleTester',
      width: 100,
      render: (value: string | undefined, record: Sample) => (
        value || record.responsibleTester?.name || '-'
      )
    },
    {
      title: '创建时间',
      dataIndex: 'createdAt',
      key: 'createdAt',
      width: 150,
      render: (date: string) => dayjs(date).format('YYYY-MM-DD HH:mm')
    },
    {
      title: '操作',
      key: 'action',
      width: 200,
      fixed: 'right',
      render: (_: unknown, record: Sample) => (
        <Space size="small">
          <Button
            type="link"
            size="small"
            icon={<EyeOutlined />}
            onClick={() => navigate(`/samples/${record.id}`)}
          >
            详情
          </Button>
          {(user?.role === UserRole.REVIEWER || user?.role === UserRole.ADMIN) && (
            <>
              <Button
                type="link"
                size="small"
                icon={<CheckCircleOutlined />}
                onClick={() => handleReview(record, true)}
              >
                通过
              </Button>
              <Button
                type="link"
                size="small"
                danger
                icon={<CloseCircleOutlined />}
                onClick={() => handleReview(record, false)}
              >
                退回
              </Button>
            </>
          )}
        </Space>
      )
    }
  ];

  return (
    <div>
      <Card
        title="待复核样本"
        extra={
          <Button
            onClick={loadPendingReviews}
          >
            刷新
          </Button>
        }
      >
        <Table
          columns={columns}
          dataSource={samples}
          rowKey="id"
          loading={loading}
          scroll={{ x: 1200 }}
          pagination={false}
          locale={{
            emptyText: (
              <div className="empty-state">
                <p>暂无待复核样本</p>
              </div>
            )
          }}
        />
      </Card>

      <Modal
        title="复核操作"
        open={reviewModal.open}
        onCancel={() => setReviewModal({ open: false, sample: null })}
        footer={null}
      >
        <Form
          layout="vertical"
          initialValues={{
            isPassed: true
          }}
          onFinish={handleSubmitReview}
        >
          <Form.Item label="当前样本">
            <div>
              {reviewModal.sample && (
                <Space>
                  <Tag>编号: {reviewModal.sample.sampleCode}</Tag>
                  <Tag>名称: {reviewModal.sample.sampleName}</Tag>
                </Space>
              )}
            </div>
          </Form.Item>

          <Form.Item
            name="isPassed"
            label="复核结果"
            rules={[{ required: true, message: '请选择复核结果' }]}
          >
            <Radio.Group>
              <Radio value={true}>
                <CheckCircleOutlined style={{ color: '#52c41a', marginRight: 4 }} />
                复核通过
              </Radio>
              <Radio value={false}>
                <CloseCircleOutlined style={{ color: '#f5222d', marginRight: 4 }} />
                复核退回
              </Radio>
            </Radio.Group>
          </Form.Item>

          <Form.Item
            name="reason"
            label="原因/说明"
            dependencies={['isPassed']}
            rules={[
              ({ getFieldValue }) => ({
                validator(_, value) {
                  if (!getFieldValue('isPassed') && !value) {
                    return Promise.reject(new Error('复核退回时请填写原因'));
                  }
                  return Promise.resolve();
                }
              })
            ]}
          >
            <TextArea
              placeholder="请填写原因或说明（复核退回时必填）"
              rows={4}
            />
          </Form.Item>

          <Form.Item style={{ marginBottom: 0, textAlign: 'right' }}>
            <Space>
              <Button onClick={() => setReviewModal({ open: false, sample: null })}>
                取消
              </Button>
              <Button type="primary" htmlType="submit">
                确认
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
