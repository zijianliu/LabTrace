import { useState, useEffect } from 'react';
import {
  Card,
  Form,
  Input,
  Select,
  DatePicker,
  Button,
  message,
  Space
} from 'antd';
import { ArrowLeftOutlined, SaveOutlined } from '@ant-design/icons';
import { useNavigate, useParams } from 'react-router-dom';
import dayjs from 'dayjs';
import { sampleApi as sampleService } from '../services/api';
import {
  SampleType,
  Priority,
  SampleTypeLabel,
  PriorityLabel,
  CreateSampleInput
} from '../types';

const { Option } = Select;
const { TextArea } = Input;

export default function SampleForm() {
  const [form] = Form.useForm();
  const navigate = useNavigate();
  const { id } = useParams();
  const isEdit = !!id;
  
  const [loading, setLoading] = useState(false);
  const [submitLoading, setSubmitLoading] = useState(false);

  useEffect(() => {
    if (isEdit && id) {
      loadSample(id);
    }
  }, [isEdit, id]);

  const loadSample = async (sampleId: string) => {
    setLoading(true);
    try {
      const sample = await sampleService.getById(sampleId);
      form.setFieldsValue({
        sampleCode: sample.sampleCode,
        sampleName: sample.sampleName,
        sampleType: sample.sampleType,
        submissionUnit: sample.submissionUnit,
        submitter: sample.submitter,
        testItems: sample.testItems,
        priority: sample.priority,
        expectedCompleteAt: sample.expectedCompleteAt ? dayjs(sample.expectedCompleteAt) : null
      });
    } catch (error) {
      message.error('加载样本信息失败');
      navigate('/samples');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (values: CreateSampleInput & { expectedCompleteAt: dayjs.Dayjs | null }) => {
    setSubmitLoading(true);
    try {
      const data: CreateSampleInput = {
        sampleCode: values.sampleCode,
        sampleName: values.sampleName,
        sampleType: values.sampleType,
        submissionUnit: values.submissionUnit,
        submitter: values.submitter,
        testItems: values.testItems,
        priority: values.priority,
        expectedCompleteAt: values.expectedCompleteAt?.toISOString()
      };

      if (isEdit && id) {
        await sampleService.update(id, data);
        message.success('更新成功');
      } else {
        await sampleService.create(data);
        message.success('创建成功');
      }
      navigate('/samples');
    } catch (error: any) {
      message.error(error.response?.data?.message || '操作失败');
    } finally {
      setSubmitLoading(false);
    }
  };

  if (loading) {
    return (
      <Card>
        <div className="loading-container">
          <div>加载中...</div>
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
            {isEdit ? '编辑样本' : '新建样本'}
          </Space>
        }
      >
        <Form
          form={form}
          layout="vertical"
          onFinish={handleSubmit}
          initialValues={{
            priority: Priority.NORMAL
          }}
        >
          <Form.Item
            name="sampleCode"
            label="样本编号"
            rules={[
              { required: true, message: '请输入样本编号' },
              { max: 50, message: '样本编号不能超过50个字符' }
            ]}
          >
            <Input placeholder="请输入样本编号" disabled={isEdit} />
          </Form.Item>

          <Form.Item
            name="sampleName"
            label="样本名称"
            rules={[
              { required: true, message: '请输入样本名称' },
              { max: 100, message: '样本名称不能超过100个字符' }
            ]}
          >
            <Input placeholder="请输入样本名称" />
          </Form.Item>

          <Form.Item
            name="sampleType"
            label="样本类型"
            rules={[{ required: true, message: '请选择样本类型' }]}
          >
            <Select placeholder="请选择样本类型">
              {Object.values(SampleType).map(type => (
                <Option key={type} value={type}>
                  {SampleTypeLabel[type]}
                </Option>
              ))}
            </Select>
          </Form.Item>

          <Form.Item
            name="submissionUnit"
            label="送检单位"
            rules={[
              { required: true, message: '请输入送检单位' },
              { max: 100, message: '送检单位不能超过100个字符' }
            ]}
          >
            <Input placeholder="请输入送检单位" />
          </Form.Item>

          <Form.Item
            name="submitter"
            label="送检人"
            rules={[
              { required: true, message: '请输入送检人' },
              { max: 50, message: '送检人不能超过50个字符' }
            ]}
          >
            <Input placeholder="请输入送检人" />
          </Form.Item>

          <Form.Item
            name="testItems"
            label="检测项目"
            rules={[
              { required: true, message: '请输入检测项目' },
              { max: 500, message: '检测项目不能超过500个字符' }
            ]}
          >
            <TextArea
              placeholder="请输入检测项目，多个项目用逗号分隔"
              rows={3}
            />
          </Form.Item>

          <Form.Item
            name="priority"
            label="优先级"
            rules={[{ required: true, message: '请选择优先级' }]}
          >
            <Select placeholder="请选择优先级">
              {Object.values(Priority).map(p => (
                <Option key={p} value={p}>
                  {PriorityLabel[p]}
                </Option>
              ))}
            </Select>
          </Form.Item>

          <Form.Item
            name="expectedCompleteAt"
            label="预计完成时间"
          >
            <DatePicker
              showTime
              style={{ width: '100%' }}
              placeholder="请选择预计完成时间"
            />
          </Form.Item>

          <Form.Item style={{ marginBottom: 0, textAlign: 'right' }}>
            <Space>
              <Button onClick={() => navigate('/samples')}>
                取消
              </Button>
              <Button
                type="primary"
                htmlType="submit"
                icon={<SaveOutlined />}
                loading={submitLoading}
              >
                {isEdit ? '保存' : '创建'}
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Card>
    </div>
  );
}
