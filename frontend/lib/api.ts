import axios from 'axios';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add request interceptor to add auth token
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Auth endpoints
export const auth = {
  register: (data: any) => api.post('/register', data),
  login: (data: { username: string; password: string }) => {
    const formData = new FormData();
    formData.append('username', data.username);
    formData.append('password', data.password);
    return api.post('/token', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
  },
  getCurrentUser: () => api.get('/users/me'),
};

// Chat endpoints
export const chat = {
  sendMessage: (data: any) => api.post('/chat', data),
  getHistory: (sessionId: string) => api.get(`/chat/history/${sessionId}`),
  getSessions: () => api.get('/chat/sessions'),
};

// Appointment endpoints
export const appointments = {
  book: (data: any) => api.post('/appointments', data),
  getAll: () => api.get('/appointments'),
  update: (id: number, data: any) => api.put(`/appointments/${id}`, data),
  cancel: (id: number) => api.delete(`/chat/cancel-appointment/${id}`),
};

// Doctor endpoints
export const doctors = {
  list: () => api.get("/doctors"),
  search: (query: string, specialization: string) => 
    api.get("/search/doctors", { params: { query, specialization } }),
  getById: (id: number) => api.get(`/doctors/${id}`)
};

// Dashboard endpoints
export const dashboard = {
  getDoctorStats: () => api.get('/dashboard/doctor/stats'),
  getPatientStats: () => api.get('/dashboard/patient/stats'),
};

export default api; 