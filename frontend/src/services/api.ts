import axios from 'axios';
import { useAuthStore } from '../store/authStore';
import {
  Sample,
  TestRecord,
  ReviewRecord,
  Report,
  AIInterpretation,
  User,
  PaginatedResult,
  SampleFilterParams,
  CreateSampleInput,
  UpdateSampleInput,
  CreateTestRecordInput,
  CreateReviewInput,
  CreateReportInput,
  LoginCredentials,
  LoginResult
} from '../types';

const api = axios.create({
  baseURL: '/api',
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json'
  }
});

api.interceptors.request.use(
  (config) => {
    const token = useAuthStore.getState().token;
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      useAuthStore.getState().logout();
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export const authApi = {
  login: async (credentials: LoginCredentials): Promise<LoginResult> => {
    const response = await api.post('/auth/login', credentials);
    return response.data.data;
  },

  getCurrentUser: async (): Promise<User> => {
    const response = await api.get('/auth/me');
    return response.data.data;
  },

  getAllUsers: async (): Promise<User[]> => {
    const response = await api.get('/auth/users');
    return response.data.data;
  }
};

export const sampleApi = {
  getAll: async (params?: SampleFilterParams): Promise<PaginatedResult<Sample>> => {
    const response = await api.get('/samples', { params });
    return response.data.data;
  },

  getById: async (id: string): Promise<Sample> => {
    const response = await api.get(`/samples/${id}`);
    return response.data.data;
  },

  create: async (data: CreateSampleInput): Promise<Sample> => {
    const response = await api.post('/samples', data);
    return response.data.data;
  },

  update: async (id: string, data: UpdateSampleInput): Promise<Sample> => {
    const response = await api.put(`/samples/${id}`, data);
    return response.data.data;
  },

  delete: async (id: string): Promise<void> => {
    await api.delete(`/samples/${id}`);
  },

  transitionStatus: async (id: string, newStatus: string, responsibleTesterId?: string): Promise<Sample> => {
    const response = await api.post(`/samples/${id}/transition`, {
      newStatus,
      responsibleTesterId
    });
    return response.data.data;
  },

  getAllowedTransitions: async (id: string): Promise<string[]> => {
    const response = await api.get(`/samples/${id}/allowed-transitions`);
    return response.data.data;
  }
};

export const testRecordApi = {
  getBySampleId: async (sampleId: string): Promise<TestRecord[]> => {
    const response = await api.get(`/test-records/sample/${sampleId}`);
    return response.data.data;
  },

  getById: async (id: string): Promise<TestRecord> => {
    const response = await api.get(`/test-records/${id}`);
    return response.data.data;
  },

  create: async (data: CreateTestRecordInput): Promise<TestRecord> => {
    const response = await api.post('/test-records', data);
    return response.data.data;
  },

  update: async (id: string, data: Partial<CreateTestRecordInput>): Promise<TestRecord> => {
    const response = await api.put(`/test-records/${id}`, data);
    return response.data.data;
  },

  delete: async (id: string): Promise<void> => {
    await api.delete(`/test-records/${id}`);
  }
};

export const reviewApi = {
  getPending: async (): Promise<Sample[]> => {
    const response = await api.get('/reviews/pending');
    return response.data.data;
  },

  getBySampleId: async (sampleId: string): Promise<ReviewRecord[]> => {
    const response = await api.get(`/reviews/sample/${sampleId}`);
    return response.data.data;
  },

  create: async (data: CreateReviewInput): Promise<ReviewRecord> => {
    const response = await api.post('/reviews', data);
    return response.data.data;
  }
};

export const reportApi = {
  getBySampleId: async (sampleId: string): Promise<Report[]> => {
    const response = await api.get(`/reports/sample/${sampleId}`);
    return response.data.data;
  },

  getById: async (id: string): Promise<Report> => {
    const response = await api.get(`/reports/${id}`);
    return response.data.data;
  },

  create: async (data: CreateReportInput): Promise<Report> => {
    const response = await api.post('/reports', data);
    return response.data.data;
  },

  update: async (id: string, data: Partial<CreateReportInput>): Promise<Report> => {
    const response = await api.put(`/reports/${id}`, data);
    return response.data.data;
  },

  publish: async (id: string): Promise<Report> => {
    const response = await api.post(`/reports/${id}/publish`);
    return response.data.data;
  },

  cancel: async (id: string): Promise<Report> => {
    const response = await api.post(`/reports/${id}/cancel`);
    return response.data.data;
  },

  uploadAttachment: async (reportId: string, file: File): Promise<Report> => {
    const formData = new FormData();
    formData.append('file', file);
    
    const response = await api.post(`/reports/${reportId}/attachment`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data'
      }
    });
    return response.data.data;
  }
};

export const aiApi = {
  interpret: async (sampleId: string): Promise<AIInterpretation> => {
    const response = await api.post('/ai/interpret', { sampleId });
    return response.data.data;
  },

  getBySampleId: async (sampleId: string): Promise<AIInterpretation[]> => {
    const response = await api.get(`/ai/sample/${sampleId}`);
    return response.data.data;
  },

  getLatestBySampleId: async (sampleId: string): Promise<AIInterpretation | null> => {
    const response = await api.get(`/ai/sample/${sampleId}/latest`);
    return response.data.data;
  }
};

export { api };
