import React, { useRef, useState, useEffect, useImperativeHandle, forwardRef } from 'react';
import { View, Text, TouchableOpacity, ActivityIndicator, SafeAreaView, Alert } from 'react-native';
import { WebView, WebViewMessageEvent } from 'react-native-webview';
import { Feather } from '@expo/vector-icons';
import { setLayananFstCookies, setLayananFstLoggedIn } from '../../services/layananFst/layananFstAuthService';
import { invalidateSosmedCache } from '../../services/layananFst/layananFstSosmedService';

export interface LayananFstBridgeRequestOptions {
  method?: string;
  headers?: Record<string, string>;
  body?: string;
}

export interface LayananFstBridgeResponse {
  status: number;
  ok: boolean;
  text: string;
  data?: any;
}

export interface UploadPostParams {
  content: string;
  visibility: string;
  csrfToken: string;
  files: Array<{ name: string; type: string; base64: string }>;
}

export interface LayananFstBackgroundSyncerRef {
  fetchUrl: (url: string) => Promise<string>;
  request: (url: string, options?: LayananFstBridgeRequestOptions) => Promise<LayananFstBridgeResponse>;
  uploadPost: (params: UploadPostParams) => Promise<LayananFstBridgeResponse>;
  reload: () => void;
}

interface LayananFstBackgroundSyncerProps {
  authVisible?: boolean;
  onCloseAuth?: () => void;
  onAuthSuccess?: () => void;
  onSessionExpired?: () => void;
}

const INJECTED_FST_SCRIPT = `
(function() {
  function checkAuth() {
    var path = window.location.pathname || '';
    var isAuthedPage = path === '/home' || path.startsWith('/pages') || path === '/dashboard';
    var hasLogoutElement = !!document.querySelector('a[href*="logout"], form[action*="logout"], .user-menu');

    if (isAuthedPage || hasLogoutElement) {
      if (window.ReactNativeWebView) {
        window.ReactNativeWebView.postMessage(JSON.stringify({
          type: 'FST_AUTH_SUCCESS',
          cookies: document.cookie || '',
          url: window.location.href
        }));
      }
    }
  }

  checkAuth();
  setInterval(checkAuth, 600);
})();
true;
`;

export const LayananFstBackgroundSyncer = forwardRef<
  LayananFstBackgroundSyncerRef,
  LayananFstBackgroundSyncerProps
>(function LayananFstBackgroundSyncer(
  { authVisible = false, onCloseAuth, onAuthSuccess, onSessionExpired },
  ref
) {
  const webViewRef = useRef<any>(null);
  const [loading, setLoading] = useState(false);
  const [currentUrl, setCurrentUrl] = useState('');
  const hasHandledSuccess = useRef(false);

  const pendingRequests = useRef<
    Map<
      string,
      {
        resolve: (val: any) => void;
        reject: (err: any) => void;
      }
    >
  >(new Map());

  useEffect(() => {
    if (authVisible) {
      hasHandledSuccess.current = false;
      webViewRef.current?.injectJavaScript(`
        if (!window.location.pathname.includes('/login') && !window.location.pathname.includes('/pages')) {
          window.location.href = 'https://layanan-fst.uinjakarta.id/login';
        }
        true;
      `);
    }
  }, [authVisible]);

  const sendScript = (script: string) => {
    try {
      webViewRef.current?.injectJavaScript(script);
    } catch (e) {
      console.warn('Failed to inject script into FST bridge:', e);
    }
  };

  useImperativeHandle(ref, () => ({
    reload: () => {
      try {
        webViewRef.current?.reload();
      } catch (_) {}
    },

    fetchUrl: (url: string) => {
      return new Promise<string>((resolve, reject) => {
        const requestId = 'fst_req_' + Math.random().toString(36).substring(2, 9);
        const timeout = setTimeout(() => {
          if (pendingRequests.current.has(requestId)) {
            pendingRequests.current.delete(requestId);
            reject(new Error('Timeout mengambil data dari Layanan FST'));
          }
        }, 10000);

        pendingRequests.current.set(requestId, {
          resolve: (res: LayananFstBridgeResponse) => {
            clearTimeout(timeout);
            resolve(res.text);
          },
          reject: (err: any) => {
            clearTimeout(timeout);
            reject(err);
          },
        });

        const script = `
          (async function() {
            try {
              var target = ${JSON.stringify(url)};
              if (target.startsWith('/')) {
                target = 'https://layanan-fst.uinjakarta.id' + target;
              }
              var res = await fetch(target, {
                credentials: 'include',
                headers: {
                  'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8'
                }
              });
              var text = await res.text();
              var jsonData = null;
              try { jsonData = JSON.parse(text); } catch (_) {}

              if (window.ReactNativeWebView) {
                window.ReactNativeWebView.postMessage(JSON.stringify({
                  type: 'FST_BRIDGE_RESULT',
                  requestId: ${JSON.stringify(requestId)},
                  status: res.status,
                  ok: res.ok,
                  text: text,
                  data: jsonData
                }));
              }
            } catch (e) {
              if (window.ReactNativeWebView) {
                window.ReactNativeWebView.postMessage(JSON.stringify({
                  type: 'FST_BRIDGE_RESULT',
                  requestId: ${JSON.stringify(requestId)},
                  error: e.toString()
                }));
              }
            }
          })();
          true;
        `;

        sendScript(script);
      });
    },

    request: (url: string, options?: LayananFstBridgeRequestOptions) => {
      return new Promise<LayananFstBridgeResponse>((resolve, reject) => {
        const requestId = 'fst_bridge_' + Math.random().toString(36).substring(2, 9);
        const timeout = setTimeout(() => {
          if (pendingRequests.current.has(requestId)) {
            pendingRequests.current.delete(requestId);
            reject(new Error('Timeout komunikasi ke Layanan FST'));
          }
        }, 10000);

        pendingRequests.current.set(requestId, {
          resolve: (res: LayananFstBridgeResponse) => {
            clearTimeout(timeout);
            resolve(res);
          },
          reject: (err: any) => {
            clearTimeout(timeout);
            reject(err);
          },
        });

        const script = `
          (async function() {
            try {
              var target = ${JSON.stringify(url)};
              if (target.startsWith('/')) {
                target = 'https://layanan-fst.uinjakarta.id' + target;
              }
              var opts = ${JSON.stringify(options || {})};
              var headers = opts.headers || {};
              if (!headers['Accept']) {
                headers['Accept'] = 'text/html,application/xhtml+xml,application/xml;q=0.9,application/json,*/*;q=0.8';
              }
              var init = {
                method: opts.method || 'GET',
                credentials: 'include',
                headers: headers
              };
              if (opts.body && opts.method !== 'GET' && opts.method !== 'HEAD') {
                init.body = opts.body;
              }
              var res = await fetch(target, init);
              var text = await res.text();
              var jsonData = null;
              try { jsonData = JSON.parse(text); } catch (_) {}

              if (window.ReactNativeWebView) {
                window.ReactNativeWebView.postMessage(JSON.stringify({
                  type: 'FST_BRIDGE_RESULT',
                  requestId: ${JSON.stringify(requestId)},
                  status: res.status,
                  ok: res.ok,
                  text: text,
                  data: jsonData
                }));
              }
            } catch (e) {
              if (window.ReactNativeWebView) {
                window.ReactNativeWebView.postMessage(JSON.stringify({
                  type: 'FST_BRIDGE_RESULT',
                  requestId: ${JSON.stringify(requestId)},
                  error: e.toString()
                }));
              }
            }
          })();
          true;
        `;

        sendScript(script);
      });
    },

    uploadPost: (params: UploadPostParams) => {
      return new Promise<LayananFstBridgeResponse>((resolve, reject) => {
        const requestId = 'fst_upload_' + Math.random().toString(36).substring(2, 9);
        const timeout = setTimeout(() => {
          if (pendingRequests.current.has(requestId)) {
            pendingRequests.current.delete(requestId);
            reject(new Error('Timeout mengunggah postingan ke Layanan FST'));
          }
        }, 25000);

        pendingRequests.current.set(requestId, {
          resolve: (res: LayananFstBridgeResponse) => {
            clearTimeout(timeout);
            resolve(res);
          },
          reject: (err: any) => {
            clearTimeout(timeout);
            reject(err);
          },
        });

        const script = `
          (async function() {
            try {
              var formData = new FormData();
              formData.append('_token', ${JSON.stringify(params.csrfToken)});
              formData.append('content', ${JSON.stringify(params.content)});
              formData.append('visibility', ${JSON.stringify(params.visibility)});

              var files = ${JSON.stringify(params.files || [])};
              for (var i = 0; i < files.length; i++) {
                var f = files[i];
                var bin = atob(f.base64);
                var arr = new Uint8Array(bin.length);
                for (var j = 0; j < bin.length; j++) {
                  arr[j] = bin.charCodeAt(j);
                }
                var blob = new Blob([arr], { type: f.type || 'image/jpeg' });
                formData.append('media[]', blob, f.name || 'image.jpg');
              }

              var res = await fetch('https://layanan-fst.uinjakarta.id/pages/sosmed/post', {
                method: 'POST',
                credentials: 'include',
                headers: {
                  'X-Requested-With': 'XMLHttpRequest',
                  'X-CSRF-TOKEN': ${JSON.stringify(params.csrfToken)}
                },
                body: formData
              });
              var text = await res.text();
              var jsonData = null;
              try { jsonData = JSON.parse(text); } catch (_) {}

              if (window.ReactNativeWebView) {
                window.ReactNativeWebView.postMessage(JSON.stringify({
                  type: 'FST_BRIDGE_RESULT',
                  requestId: ${JSON.stringify(requestId)},
                  status: res.status,
                  ok: res.ok,
                  text: text,
                  data: jsonData
                }));
              }
            } catch (e) {
              if (window.ReactNativeWebView) {
                window.ReactNativeWebView.postMessage(JSON.stringify({
                  type: 'FST_BRIDGE_RESULT',
                  requestId: ${JSON.stringify(requestId)},
                  error: e.toString()
                }));
              }
            }
          })();
          true;
        `;

        sendScript(script);
      });
    },
  }));

  const handleAuthSuccessInternal = async (cookies: string) => {
    if (hasHandledSuccess.current) return;
    hasHandledSuccess.current = true;

    if (cookies) {
      await setLayananFstCookies(cookies);
    }
    await setLayananFstLoggedIn(true);
    invalidateSosmedCache();

    Alert.alert(
      'Login Berhasil! 🎉',
      'Sesi Layanan FST berhasil terhubung ke aplikasi Kudu.'
    );

    onAuthSuccess?.();
  };

  const handleMessage = (event: WebViewMessageEvent) => {
    try {
      const data = JSON.parse(event.nativeEvent.data);
      if (data.type === 'FST_BRIDGE_RESULT') {
        const handler = pendingRequests.current.get(data.requestId);
        if (handler) {
          if (data.error) {
            handler.reject(new Error(data.error));
          } else {
            handler.resolve(data);
          }
          pendingRequests.current.delete(data.requestId);
        }
      } else if (data.type === 'FST_AUTH_SUCCESS') {
        handleAuthSuccessInternal(data.cookies || '');
      } else if (data.type === 'FST_SESSION_EXPIRED') {
        onSessionExpired?.();
      }
    } catch {
      // Ignore non-JSON
    }
  };

  const handleNavigationChange = (navState: any) => {
    setCurrentUrl(navState.url);

    const isAuthedUrl =
      navState.url.includes('layanan-fst.uinjakarta.id') &&
      !navState.url.includes('/login') &&
      !navState.url.includes('/face-auth') &&
      (navState.url.includes('/home') ||
        navState.url.includes('/pages') ||
        navState.url.includes('/dashboard'));

    if (isAuthedUrl && !hasHandledSuccess.current) {
      webViewRef.current?.injectJavaScript(`
        if (window.ReactNativeWebView) {
          window.ReactNativeWebView.postMessage(JSON.stringify({
            type: 'FST_AUTH_SUCCESS',
            cookies: document.cookie || '',
            url: window.location.href
          }));
        }
        true;
      `);
    }
  };

  return (
    <View
      style={
        authVisible
          ? {
              position: 'absolute',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              zIndex: 9999,
              backgroundColor: '#f4f4f0',
            }
          : {
              position: 'absolute',
              bottom: -200,
              right: -200,
              width: 1,
              height: 1,
              opacity: 0.01,
              zIndex: -1,
            }
      }
      pointerEvents={authVisible ? 'auto' : 'none'}
    >
      {authVisible && (
        <SafeAreaView style={{ backgroundColor: '#ffffff' }}>
          {/* Header Neobrutalism */}
          <View className="px-4 py-3 bg-white border-b-2 border-black flex-row items-center justify-between">
            <View className="flex-1 pr-3">
              <View className="flex-row items-center gap-2">
                <Text className="font-black text-black uppercase tracking-wider text-base">
                  Login Layanan FST
                </Text>
                <View className="bg-[#ffde59] border border-black px-1.5 py-0.5 rounded">
                  <Text className="text-[10px] font-black uppercase text-black">Turnstile</Text>
                </View>
              </View>
              <Text className="text-xs text-black/60 font-bold" numberOfLines={1}>
                {currentUrl.includes('/login')
                  ? 'Selesaikan verifikasi Turnstile & Masuk'
                  : 'Menghubungkan sesi Layanan FST...'}
              </Text>
            </View>

            <TouchableOpacity
              onPress={onCloseAuth}
              className="w-10 h-10 border-2 border-black bg-[#ff4d4d] rounded-lg items-center justify-center border-b-[3px] border-r-[3px]"
              activeOpacity={0.8}
            >
              <Feather name="x" size={20} color="white" />
            </TouchableOpacity>
          </View>

          {/* Progress Bar Loading */}
          {loading && (
            <View className="bg-[#c1ff72] px-4 py-1.5 border-b border-black flex-row items-center justify-center gap-2">
              <ActivityIndicator size="small" color="#000000" />
              <Text className="text-xs font-black text-black uppercase tracking-wider">
                Memuat Halaman Layanan FST...
              </Text>
            </View>
          )}
        </SafeAreaView>
      )}

      {/* SINGLE PERSISTENT WEBVIEW - NEVER UNMOUNTS */}
      <View style={{ flex: 1, width: '100%', height: '100%' }}>
        <WebView
          ref={webViewRef}
          source={{ uri: 'https://layanan-fst.uinjakarta.id/login' }}
          sharedCookiesEnabled={true}
          thirdPartyCookiesEnabled={true}
          domStorageEnabled={true}
          javaScriptEnabled={true}
          mixedContentMode="always"
          setSupportMultipleWindows={false}
          allowsBackForwardNavigationGestures={true}
          originWhitelist={['*']}
          injectedJavaScript={INJECTED_FST_SCRIPT}
          onMessage={handleMessage}
          onLoadStart={() => setLoading(true)}
          onLoadEnd={() => {
            setLoading(false);
            webViewRef.current?.injectJavaScript(INJECTED_FST_SCRIPT);
          }}
          onError={() => setLoading(false)}
          onHttpError={() => setLoading(false)}
          onNavigationStateChange={handleNavigationChange}
          style={{ flex: 1, width: '100%', height: '100%' }}
        />
      </View>
    </View>
  );
});
