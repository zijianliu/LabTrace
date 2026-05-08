import { Layout as AntLayout, Menu, Button, Dropdown, Avatar, theme } from 'antd';
import {
  ExperimentOutlined,
  EyeOutlined,
  LogoutOutlined,
  UserOutlined,
  MenuUnfoldOutlined,
  MenuFoldOutlined
} from '@ant-design/icons';
import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';
import { UserRole, UserRoleLabel } from '../types';

const { Header, Sider, Content } = AntLayout;

interface LayoutProps {
  children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const [collapsed, setCollapsed] = useState(false);
  const { user, logout } = useAuthStore();
  const location = useLocation();
  const navigate = useNavigate();

  const {
    token: { colorBgContainer }
  } = theme.useToken();

  const getMenuItems = () => {
    const items = [
      {
        key: '/samples',
        icon: <ExperimentOutlined />,
        label: <Link to="/samples">样本管理</Link>
      }
    ];

    if (user?.role === UserRole.REVIEWER || user?.role === UserRole.ADMIN) {
      items.push({
        key: '/reviews/pending',
        icon: <EyeOutlined />,
        label: <Link to="/reviews/pending">待复核样本</Link>
      });
    }

    return items;
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const userMenuItems = [
    {
      key: 'user-info',
      label: (
        <div>
          <div>用户名: {user?.username}</div>
          <div>角色: {user ? UserRoleLabel[user.role] : ''}</div>
        </div>
      ),
      disabled: true
    },
    {
      type: 'divider' as const
    },
    {
      key: 'logout',
      icon: <LogoutOutlined />,
      label: '退出登录',
      onClick: handleLogout
    }
  ];

  return (
    <AntLayout style={{ minHeight: '100vh' }}>
      <Sider
        trigger={null}
        collapsible
        collapsed={collapsed}
        theme="dark"
      >
        <div
          style={{
            height: 64,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: 'rgba(255, 255, 255, 0.1)'
          }}
        >
          <ExperimentOutlined
            style={{ fontSize: 28, color: 'white' }}
          />
          {!collapsed && (
            <span
              style={{
                color: 'white',
                fontSize: 16,
                fontWeight: 600,
                marginLeft: 12
              }}
            >
              LabTrace
            </span>
          )}
        </div>
        <Menu
          theme="dark"
          mode="inline"
          selectedKeys={[location.pathname]}
          items={getMenuItems()}
        />
      </Sider>
      <AntLayout>
        <Header
          style={{
            padding: '0 24px',
            background: colorBgContainer,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between'
          }}
        >
          <Button
            type="text"
            icon={collapsed ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />}
            onClick={() => setCollapsed(!collapsed)}
            style={{ fontSize: 16, width: 64, height: 64 }}
          />
          <div className="user-info">
            <Dropdown menu={{ items: userMenuItems }} placement="bottomRight">
              <div style={{ display: 'flex', alignItems: 'center', cursor: 'pointer' }}>
                <Avatar icon={<UserOutlined />} style={{ marginRight: 12 }} />
                <span style={{ color: '#333' }}>{user?.name}</span>
              </div>
            </Dropdown>
          </div>
        </Header>
        <Content style={{ margin: 24, padding: 24, background: colorBgContainer, minHeight: 280 }}>
          {children}
        </Content>
      </AntLayout>
    </AntLayout>
  );
}
