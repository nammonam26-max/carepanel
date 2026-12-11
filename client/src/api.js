import axios from 'axios';

// Same-origin by default ("/api"); set VITE_API_BASE_URL only if the API is on another domain.
export const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api';
const TOKEN_KEY = 'carepanel_token';

export const getToken = () => { try { return sessionStorage.getItem(TOKEN_KEY); } catch { return null; } };
export const setToken = (t) => { try { t ? sessionStorage.setItem(TOKEN_KEY, t) : sessionStorage.removeItem(TOKEN_KEY); } catch {} };

const api = axios.create({ baseURL: API_BASE });
api.interceptors.request.use(cfg => {
  const t = getToken();
  if (t) cfg.headers.Authorization = `Bearer ${t}`;
  return cfg;
});
api.interceptors.response.use(r => r, err => {
  if (err.response?.status === 401 && !err.config.url.includes('/auth/login')) {
    setToken(null);
    window.dispatchEvent(new Event('carepanel:logout'));
  }
  return Promise.reject(err);
});
export default api;

export const errMsg = (e, fallback) => e?.response?.data?.message || fallback;
