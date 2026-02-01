import axios from 'axios';

const API_BASE_URL = 'http://localhost:3000/api/v1';

const axiosInstance = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json'
  }
});

// Add API key to requests
axiosInstance.interceptors.request.use((config) => {
  const apiKey = localStorage.getItem('cms_api_key');
  if (apiKey) {
    config.headers['X-API-Key'] = apiKey;
  }
  return config;
});

export default axiosInstance;
