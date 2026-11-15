import axios from 'axios';
import {
  LAYANAN_FST_BASE_URL,
  DEFAULT_FST_HEADERS,
  getLayananFstCookies,
  appendResponseCookies,
} from './layananFstAuthService';

export const layananFstApi = axios.create({
  baseURL: LAYANAN_FST_BASE_URL,
  headers: { ...DEFAULT_FST_HEADERS },
  withCredentials: false,
});

let _onSessionExpiredHandler: (() => void) | null = null;

export function setOnSessionExpiredHandler(handler: (() => void) | null) {
  _onSessionExpiredHandler = handler;
}

// Request interceptor: sisipkan cookies & XSRF-TOKEN
layananFstApi.interceptors.request.use(config => {
  const cookies = getLayananFstCookies();
  if (cookies) {
    config.headers['Cookie'] = cookies;

    const xsrfMatch = cookies.match(/XSRF-TOKEN=([^;]+)/);
    if (xsrfMatch) {
      config.headers['X-XSRF-TOKEN'] = decodeURIComponent(xsrfMatch[1]);
    }
  }
  return config;
});

// Response interceptor: simpan cookies baru jika ada
layananFstApi.interceptors.response.use(
  response => {
    const setCookie = response.headers['set-cookie'];
    if (setCookie) {
      appendResponseCookies(setCookie);
    }
    return response;
  },
  error => {
    return Promise.reject(error);
  }
);
