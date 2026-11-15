import * as SecureStore from 'expo-secure-store';
import { updateCookies } from '../../utils/cookieUtils';

export const LAYANAN_FST_BASE_URL = 'https://layanan-fst.uinjakarta.id';
const STORAGE_KEY_COOKIES = 'layanan_fst_cookies';
const STORAGE_KEY_CONNECTED = 'layanan_fst_is_connected';

export const DEFAULT_FST_HEADERS: Record<string, string> = {
  'User-Agent':
    'Mozilla/5.0 (Linux; Android 14; Mobile) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36',
  Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8',
  'Accept-Language': 'id,en-US;q=0.9,en;q=0.8',
};

let _layananFstCookies: string = '';
let _isLoggedIn: boolean = false;

export async function initLayananFstCookies(): Promise<string> {
  try {
    const [storedCookies, storedConnected] = await Promise.all([
      SecureStore.getItemAsync(STORAGE_KEY_COOKIES),
      SecureStore.getItemAsync(STORAGE_KEY_CONNECTED),
    ]);

    _layananFstCookies = storedCookies || '';
    _isLoggedIn = storedConnected === 'true';
  } catch {
    _layananFstCookies = '';
    _isLoggedIn = false;
  }
  return _layananFstCookies;
}

export function getLayananFstCookies(): string {
  return _layananFstCookies;
}

export function isLayananFstLoggedIn(): boolean {
  return _isLoggedIn;
}

export async function setLayananFstLoggedIn(connected: boolean): Promise<void> {
  _isLoggedIn = connected;
  try {
    if (connected) {
      await SecureStore.setItemAsync(STORAGE_KEY_CONNECTED, 'true');
    } else {
      await SecureStore.deleteItemAsync(STORAGE_KEY_CONNECTED);
    }
  } catch (e) {
    console.warn('[FST-AUTH] Failed to persist connection state:', e);
  }
}

export async function setLayananFstCookies(cookies: string): Promise<void> {
  _layananFstCookies = cookies;
  try {
    await SecureStore.setItemAsync(STORAGE_KEY_COOKIES, cookies);
  } catch (e) {
    console.warn('[FST-AUTH] Failed to persist cookies:', e);
  }
}

export async function clearLayananFstCookies(): Promise<void> {
  _layananFstCookies = '';
  _isLoggedIn = false;
  try {
    await Promise.all([
      SecureStore.deleteItemAsync(STORAGE_KEY_COOKIES),
      SecureStore.deleteItemAsync(STORAGE_KEY_CONNECTED),
    ]);
  } catch (e) {
    console.warn('[FST-AUTH] Failed to delete credentials:', e);
  }
}

export function appendResponseCookies(setCookieHeaders: string[] | string | undefined): void {
  if (!setCookieHeaders) return;
  const arr = Array.isArray(setCookieHeaders) ? setCookieHeaders : [setCookieHeaders];
  _layananFstCookies = updateCookies(_layananFstCookies, arr);
  setLayananFstCookies(_layananFstCookies).catch(() => {});
}
