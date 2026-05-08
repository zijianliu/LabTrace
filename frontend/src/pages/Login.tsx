import { Form, Input, Button, Card, message } from 'antd';
import { UserOutlined, LockOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';

interface LoginFormValues {
  username: string;
  password: string;
}

export default function Login() {
  const [form] = Form.useForm<LoginFormValues>();
  const navigate = useNavigate();
  const { login } = useAuthStore();

  const handleSubmit = async (values: LoginFormValues) => {
    try {
      await login(values);
      message.success('登录成功');
      navigate('/samples');
    } catch (error: any) {
      const errorMessage = error.response?.data?.message || '登录失败，请检查用户名和密码';
      message.error(errorMessage);
    }
  };

  return (
    <div className="login-container">
      <div className="login-box">
        <div style={{ textAlign: 'center', marginBottom: 32 }}>
          <div
            style={{
              fontSize: 48,
              marginBottom: 16,
              color: '#1890ff'
            }}
          >
            🧪
          </div>
          <h1 className="login-title">LabTrace</h1>
          <p className="login-subtitle">实验室样本检测与报告管理系统</p>
        </div>

        <Form
          form={form}
          onFinish={handleSubmit}
          size="large"
        >
          <Form.Item
            name="username"
            rules={[{ required: true, message: '请输入用户名' }]}
          >
            <Input
              prefix={<UserOutlined />}
              placeholder="用户名"
            />
          </Form.Item>

          <Form.Item
            name="password"
            rules={[{ required: true, message: '请输入密码' }]}
          >
            <Input.Password
              prefix={<LockOutlined />}
              placeholder="密码"
            />
          </Form.Item>

          <Form.Item style={{ marginBottom: 0 }}>
            <Button
              type="primary"
              htmlType="submit"
              block
              size="large"
            >
              登录
            </Button>
          </Form.Item>
        </Form>

        <div className="login-hint">
          <div className="login-hint-title">测试账号：</div>
          <ul className="login-hint-list">
            <li>管理员: admin / admin123</li>
            <li>检测人员1: tester1 / tester123</li>
            <li>检测人员2: tester2 / tester123</li>
            <li>复核人员: reviewer1 / reviewer123</li>
          </ul>
        </div>
      </div>
    </div>
  );
}
