import { useState, useEffect, useCallback } from 'react';
import {
  Table,
  Button,
  Input,
  Select,
  DatePicker,
  Card,
  Space,
  Tag,
  Popconfirm,
  message,
  Modal,
  Form,
  Spin
} from 'antd';
import {
  PlusOutlined,
  SearchOutlined,
  ReloadOutlined,
  EyeOutlined,
  EditOutlined,
  DeleteOutlined,
  RightCircleOutlined
} from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import dayjs, { Dayjs } from 'dayjs';
import {
  sampleApi,
  sampleApi as sampleService,
  authApi
} from '../services/api';
import {
  Sample,
  SampleStatus,
  SampleType,
  Priority,
  SampleStatusLabel,
  SampleTypeLabel,
  PriorityLabel,
  User,
  UserRole
} from '../types';
import { useAuthStore } from '../store/authStore';

const { RangePicker } = DatePicker;
const { Option } = Select;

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

interface StatusTransitionModalProps {
  open: boolean;
  sample: Sample | null;
  onClose: () => void;
  onSuccess: () => void;
  users: User[];
}

function StatusTransitionModal({ open, sample, onClose, onSuccess, users }: StatusTransitionModalProps) {
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const [allowedTransitions, setAllowedTransitions] = useState<string[]>([]);
  const [currentSample, setCurrentSample] = useState<Sample | null>(null);

  useEffect(() => {
    if (sample && open) {
      setCurrentSample(sample);
      loadAllowedTransitions(sample.id);
    }
  }, [sample, open]);

  const loadAllowedTransitions = async (sampleId: string) => {
    try {
      const transitions = await sampleService.getAllowedTransitions(sampleId);
      setAllowedTransitions(transitions);
    } catch (error) {
      console.error('Failed to load transitions:', error);
      setAllowedTransitions([]);
    }
  };

  const handleSubmit = async (values: { newStatus: string; responsibleTesterId?: string }) => {
    if (!currentSample) return;

    setLoading(true);
    try {
      await sampleService.transitionStatus(
        currentSample.id,
        values.newStatus,
        values.responsibleTesterId
      );
      message.success('状态更新成功');
      onClose();
      form.resetFields();
      onSuccess();
    } catch (error: any) {
      message.error(error.response?.data?.message || '状态更新失败');
    } finally {
      setLoading(false);
    }
  };

  const testers = users.filter(u => u.role === UserRole.TESTER);
  const currentStatus = currentSample?.status;
  const showTesterSelect = currentStatus === SampleStatus.PENDING_TEST &&
    allowedTransitions.includes(SampleStatus.IN_TEST);

  return (
    <Modal
      title="状态流转"
      open={open}
      onCancel={onClose}
      footer={null}
      destroyOnClose
    >
      <Form
        form={form}
        layout="vertical"
        onFinish={handleSubmit}
      >
        <Form.Item label="当前状态">
          {currentSample && (
            <Tag color={getStatusColor(currentSample.status)}>
              {SampleStatusLabel[currentSample.status]}
            </Tag>
          )}
        </Form.Item>

        <Form.Item
          name="newStatus"
          label="目标状态"
          rules={[{ required: true, message: '请选择目标状态' }]}
        >
          <Select placeholder="请选择目标状态">
            {allowedTransitions.map(status => (
              <Option key={status} value={status}>
                {SampleStatusLabel[status as SampleStatus]}
              </Option>
            ))}
          </Select>
        </Form.Item>

        {showTesterSelect && (
          <Form.Item
            name="responsibleTesterId"
            label="指定检测人员"
            rules={[{ required: true, message: '请指定检测人员' }]}
          >
            <Select placeholder="请选择检测人员">
              {testers.map(tester => (
                <Option key={tester.id} value={tester.id}>
                  {tester.name} ({tester.username})
                </Option>
              ))}
            </Select>
          </Form.Item>
        )}

        <Form.Item style={{ marginBottom: 0, textAlign: 'right' }}>
          <Space>
            <Button onClick={onClose}>取消</Button>
            <Button type="primary" htmlType="submit" loading={loading}>
              确认
            </Button>
          </Space>
        </Form.Item>
      </Form>
    </Modal>
  );
}

export default function SampleList() {
  const navigate = useNavigate();
  const { user } = useAuthStore();
  
  const [loading, setLoading] = useState(false);
  const [samples, setSamples] = useState<Sample[]>([]);
  const [total, setTotal] = useState(0);
  const [users, setUsers] = useState<User[]>([]);
  const [filters, setFilters] = useState({
    status: undefined as SampleStatus | undefined,
    sampleType: undefined as SampleType | undefined,
    priority: undefined as Priority | undefined,
    search: '',
    expectedCompleteAtFrom: undefined as string | undefined,
    expectedCompleteAtTo: undefined as string | undefined,
    page: 1,
    pageSize: 10
  });

  const [transitionModal, setTransitionModal] = useState<{
    open: boolean;
    sample: Sample | null;
  }>({
    open: false,
    sample: null
  });

  const loadSamples = useCallback(async () => {
    setLoading(true);
    try {
      const result = await sampleService.getAll(filters);
      setSamples(result.data);
      setTotal(result.total);
    } catch (error) {
      message.error('加载样本列表失败');
    } finally {
      setLoading(false);
    }
  }, [filters]);

  const loadUsers = async () => {
    try {
      const result = await authApi.getAllUsers();
      setUsers(result);
    } catch (error) {
      console.error('Failed to load users:', error);
    }
  };

  useEffect(() => {
    loadSamples();
    loadUsers();
  }, [loadSamples]);

  const handleDelete = async (id: string) => {
    try {
      await sampleService.delete(id);
      message.success('删除成功');
      loadSamples();
    } catch (error) {
      message.error('删除失败');
    }
  };

  const handleSearch = () => {
    setFilters(prev => ({ ...prev, page: 1 }));
  };

  const handleReset = () => {
    setFilters({
      status: undefined,
      sampleType: undefined,
      priority: undefined,
      search: '',
      expectedCompleteAtFrom: undefined,
      expectedCompleteAtTo: undefined,
      page: 1,
      pageSize: 10
    });
  };

  const handleDateChange = (dates: [Dayjs | null, Dayjs | null] | null) => {
    if (dates && dates[0] && dates[1]) {
      setFilters(prev => ({
        ...prev,
        expectedCompleteAtFrom: dates[0].format('YYYY-MM-DD'),
        expectedCompleteAtTo: dates[1].format('YYYY-MM-DD')
      }));
    } else {
      setFilters(prev => ({
        ...prev,
        expectedCompleteAtFrom: undefined,
        expectedCompleteAtTo: undefined
      }));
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
      title: '样本类型',
      dataIndex: 'sampleType',
      key: 'sampleType',
      width: 100,
      render: (type: SampleType) => SampleTypeLabel[type]
    },
    {
      title: '送检单位',
      dataIndex: 'submissionUnit',
      key: 'submissionUnit',
      width: 150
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
      title: '预计完成时间',
      dataIndex: 'expectedCompleteAt',
      key: 'expectedCompleteAt',
      width: 150,
      render: (date: string | null) => date ? dayjs(date).format('YYYY-MM-DD') : '-'
    },
    {
      title: '操作',
      key: 'action',
      width: 220,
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
          <Button
            type="link"
            size="small"
            icon={<EditOutlined />}
            onClick={() => navigate(`/samples/${record.id}/edit`)}
          >
            编辑
          </Button>
          <Button
            type="link"
            size="small"
            icon={<RightCircleOutlined />}
            onClick={() => setTransitionModal({ open: true, sample: record })}
          >
            流转
          </Button>
          {user?.role === UserRole.ADMIN && (
            <Popconfirm
              title="确定要删除这个样本吗？"
              onConfirm={() => handleDelete(record.id)}
              okText="确定"
              cancelText="取消"
            >
              <Button type="link" size="small" icon={<DeleteOutlined />} danger>
                删除
              </Button>
            </Popconfirm>
          )}
        </Space>
      )
    }
  ];

  return (
    <div>
      <Card
        title="样本管理"
        extra={
          <Button
            type="primary"
            icon={<PlusOutlined />}
            onClick={() => navigate('/samples/new')}
          >
            新建样本
          </Button>
        }
      >
        <div className="filter-section">
          <div className="filter-row">
            <div className="filter-item">
              <Input
                placeholder="搜索样本编号/名称/送检单位"
                prefix={<SearchOutlined />}
                value={filters.search}
                onChange={e => setFilters(prev => ({ ...prev, search: e.target.value }))}
                onKeyDown={e => e.key === 'Enter' && handleSearch()}
                style={{ width: 280 }}
              />
            </div>
            <div className="filter-item">
              <Select
                placeholder="样本状态"
                allowClear
                value={filters.status}
                onChange={value => setFilters(prev => ({ ...prev, status: value }))}
                style={{ width: 150 }}
              >
                {Object.values(SampleStatus).map(status => (
                  <Option key={status} value={status}>
                    {SampleStatusLabel[status]}
                  </Option>
                ))}
              </Select>
            </div>
            <div className="filter-item">
              <Select
                placeholder="样本类型"
                allowClear
                value={filters.sampleType}
                onChange={value => setFilters(prev => ({ ...prev, sampleType: value }))}
                style={{ width: 120 }}
              >
                {Object.values(SampleType).map(type => (
                  <Option key={type} value={type}>
                    {SampleTypeLabel[type]}
                  </Option>
                ))}
              </Select>
            </div>
            <div className="filter-item">
              <Select
                placeholder="优先级"
                allowClear
                value={filters.priority}
                onChange={value => setFilters(prev => ({ ...prev, priority: value }))}
                style={{ width: 120 }}
              >
                {Object.values(Priority).map(p => (
                  <Option key={p} value={p}>
                    {PriorityLabel[p]}
                  </Option>
                ))}
              </Select>
            </div>
            <div className="filter-item">
              <RangePicker
                placeholder={['预计完成开始', '预计完成结束']}
                onChange={handleDateChange}
              />
            </div>
          </div>
          <div className="filter-actions">
            <Button type="primary" icon={<SearchOutlined />} onClick={handleSearch}>
              搜索
            </Button>
            <Button icon={<ReloadOutlined />} onClick={handleReset}>
              重置
            </Button>
          </div>
        </div>

        <Table
          columns={columns}
          dataSource={samples}
          rowKey="id"
          loading={loading}
          scroll={{ x: 1400 }}
          pagination={{
            current: filters.page,
            pageSize: filters.pageSize,
            total,
            showSizeChanger: true,
            showQuickJumper: true,
            showTotal: (total) => `共 ${total} 条记录`,
            onChange: (page, pageSize) => setFilters(prev => ({ ...prev, page, pageSize }))
          }}
        />
      </Card>

      <StatusTransitionModal
        open={transitionModal.open}
        sample={transitionModal.sample}
        onClose={() => setTransitionModal({ open: false, sample: null })}
        onSuccess={loadSamples}
        users={users}
      />
    </div>
  );
}
