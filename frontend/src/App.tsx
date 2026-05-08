import { ConfigProvider, message } from 'antd';
import zhCN from 'antd/locale/zh_CN';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { useAuthStore } from './store/authStore';
import Login from './pages/Login';
import Layout from './components/Layout';
import SampleList from './pages/SampleList';
import SampleDetail from './pages/SampleDetail';
import SampleForm from './pages/SampleForm';
import PendingReviews from './pages/PendingReviews';
import './index.css';

function App() {
  const { token, isAuthenticated, checkAuth } = useAuthStore();
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const initAuth = async () => {
      if (token) {
        try {
          await checkAuth();
        } catch {
          message.error('登录已过期，请重新登录');
        }
      }
      setLoading(false);
    };

    initAuth();
  }, [token, checkAuth]);

  if (loading) {
    return (
      <div className="loading-container">
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: 24, marginBottom: 16 }}>加载中...</div>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <ConfigProvider locale={zhCN}>
        <BrowserRouter>
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="*" element={<Navigate to="/login" replace />} />
          </Routes>
        </BrowserRouter>
      </ConfigProvider>
    );
  }

  return (
    <ConfigProvider locale={zhCN}>
      <BrowserRouter>
        <Layout>
          <Routes>
            <Route path="/" element={<Navigate to="/samples" replace />} />
            <Route path="/samples" element={<SampleList />} />
            <Route path="/samples/new" element={<SampleForm />} />
            <Route path="/samples/:id/edit" element={<SampleForm />} />
            <Route path="/samples/:id" element={<SampleDetail />} />
            <Route path="/reviews/pending" element={<PendingReviews />} />
            <Route path="*" element={<Navigate to="/samples" replace />} />
          </Routes>
        </Layout>
      </BrowserRouter>
    </ConfigProvider>
  );
}

export default App;
