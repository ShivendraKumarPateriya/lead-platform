import axios from 'axios';

let API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000/api/v1';

if (API_URL && !API_URL.includes('/api/v1')) {
  const cleanUrl = API_URL.endsWith('/') ? API_URL.slice(0, -1) : API_URL;
  API_URL = `${cleanUrl}/api/v1`;
}

const client = axios.create({ baseURL: API_URL });

client.interceptors.request.use(config => {
  const token = localStorage.getItem('lp_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

client.interceptors.response.use(
  response => response,
  error => {
    if (error.response?.status === 401) {
      localStorage.removeItem('lp_token');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export default client;

export const authAPI = {
  login: (data) => client.post('/auth/login', data),
  register: (data) => client.post('/auth/register', data),
  me: () => client.get('/auth/me'),
};

export const leadsAPI = {
  capture: (data) => client.post('/leads/capture', data),
  list: (params) => client.get('/leads', { params }),
  get: (id) => client.get(`/leads/${id}`),
  update: (id, data) => client.patch(`/leads/${id}`, data),
  delete: (id) => client.delete(`/leads/${id}`),
};

export const notesAPI = {
  list: (leadId) => client.get(`/leads/${leadId}/notes`),
  create: (leadId, data) => client.post(`/leads/${leadId}/notes`, data),
};

export const activityAPI = {
  list: (leadId) => client.get(`/leads/${leadId}/activity`),
};

export const usersAPI = {
  list: () => client.get('/users'),
  update: (id, data) => client.patch(`/users/${id}`, data),
};
