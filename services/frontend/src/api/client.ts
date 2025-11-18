import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8000/api';

export const apiClient = axios.create({
  baseURL: `${API_BASE_URL}`,
  headers: {
    'Content-Type': 'application/json',
  },
});

export const wsUrl =
  import.meta.env.VITE_WS_URL ??
  API_BASE_URL.replace('http', 'ws').replace('/api', '') + '/ws/alerts';
