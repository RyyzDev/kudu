import React, { useRef, useState, useEffect, useCallback, useImperativeHandle, forwardRef } from 'react';
import { View, Text, TouchableOpacity, ActivityIndicator, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { usePathname } from 'expo-router';
import { WebView, WebViewMessageEvent } from 'react-native-webview';
import { Feather } from '@expo/vector-icons';
import { setLayananFstCookies, setLayananFstLoggedIn } from '../../services/layananFst/layananFstAuthService';
import { invalidateSosmedCache, setLayananFstBridge } from '../../services/layananFst/layananFstSosmedService';

export interface LayananFstBridgeRequestOptions {
  method?: string;
  headers?: Record<string, string>;
  body?: string;
  responseType?: 'text' | 'base64';
}

export interface LayananFstBridgeResponse {
  status: number;
  ok: boolean;
  text: string;
  data?: any;
  contentType?: string;
  contentDisposition?: string;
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
  if (window.__fstAuthInterval) {
    clearInterval(window.__fstAuthInterval);
    window.__fstAuthInterval = null;
  }
  function checkAuth() {
    var path = window.location.pathname || '';
    var isAuthedPage = path === '/home' || path.startsWith('/pages') || path === '/dashboard';
    var hasLogoutElement = !!document.querySelector('a[href*="logout"], form[action*="logout"], .user-menu');

    if (isAuthedPage || hasLogoutElement) {
      if (window.__fstAuthInterval) {
        clearInterval(window.__fstAuthInterval);
        window.__fstAuthInterval = null;
      }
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
  window.__fstAuthInterval = setInterval(checkAuth, 600);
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
  const authVisibleRef = useRef(authVisible);
  authVisibleRef.current = authVisible;
  const hasLoadedOnce = useRef(false);
  const queuedScripts = useRef<string[]>([]);

  const pendingRequests = useRef<
    Map<
      string,
      {
        resolve: (val: any) => void;
        reject: (err: any) => void;
      }
    >
  >(new Map());

  const chunkBuffers = useRef<
    Map<
      string,
      {
        chunks: string[];
        total: number;
        status: number;
        ok: boolean;
        contentType?: string;
        contentDisposition?: string;
      }
    >
  >(new Map());

  const flushQueuedScripts = useCallback(() => {
    if (!webViewRef.current || queuedScripts.current.length === 0) return;
    const scripts = queuedScripts.current.splice(0, queuedScripts.current.length);
    for (const s of scripts) {
      try {
        webViewRef.current.injectJavaScript(s);
      } catch (e) {
        console.warn('Failed to flush queued script into FST bridge:', e);
      }
    }
  }, []);

  useEffect(() => {
    if (authVisible) {
      hasHandledSuccess.current = false;
      webViewRef.current?.injectJavaScript(`
        if (!window.location.pathname.includes('/login') && !window.location.pathname.includes('/pages')) {
          window.location.href = 'https://layanan-fst.uinjakarta.id/login';
        }
        true;
      `);
      webViewRef.current?.injectJavaScript(INJECTED_FST_SCRIPT);
    }
  }, [authVisible]);

  const sendScript = (script: string) => {
    try {
      if (!hasLoadedOnce.current || !webViewRef.current) {
        queuedScripts.current.push(script);
        return;
      }
      webViewRef.current.injectJavaScript(script);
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
        const timeoutMs =
          url.includes('/document-integrity') || options?.responseType === 'base64' ? 60000 : 30000;
        const timeout = setTimeout(() => {
          if (pendingRequests.current.has(requestId)) {
            pendingRequests.current.delete(requestId);
            chunkBuffers.current.delete(requestId);
            console.warn(`[FST-BRIDGE] RN timeout after ${timeoutMs}ms for ${url} (id=${requestId})`);
            reject(new Error('Timeout komunikasi ke Layanan FST'));
          }
        }, timeoutMs);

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

        console.log(`[FST-BRIDGE] Injecting request id=${requestId} url=${url} hasWebView=${!!webViewRef.current}`);

        const script = `
          (async function() {
            function sendDebug(msg) {
              if (window.ReactNativeWebView) {
                window.ReactNativeWebView.postMessage(JSON.stringify({
                  type: 'FST_BRIDGE_DEBUG',
                  requestId: ${JSON.stringify(requestId)},
                  message: msg
                }));
              }
            }
            try {
              var t0 = Date.now();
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
              sendDebug('fetch start -> ' + target);
              var res = await fetch(target, init);
              var contentType = res.headers.get('content-type') || '';
              var contentDisposition = res.headers.get('content-disposition') || '';
              sendDebug('fetch status=' + res.status + ' redirected=' + res.redirected + ' ct=' + contentType + ' (' + (Date.now() - t0) + 'ms)');
              var text = '';
              var jsonData = null;

              if (opts.responseType === 'base64' && contentType.toLowerCase().indexOf('text/html') === -1) {
                var blob = await res.blob();
                text = await new Promise(function(resolve, reject) {
                  var reader = new FileReader();
                  reader.onloadend = function() {
                    var result = typeof reader.result === 'string' ? reader.result : '';
                    var commaIdx = result.indexOf(',');
                    resolve(commaIdx !== -1 ? result.slice(commaIdx + 1) : '');
                  };
                  reader.onerror = function() { reject(new Error('Gagal membaca file PDF')); };
                  reader.readAsDataURL(blob);
                });
                sendDebug('res.base64 len=' + (text ? text.length : 0) + ' (' + (Date.now() - t0) + 'ms)');
              } else {
                text = await res.text();
                sendDebug('res.text len=' + (text ? text.length : 0) + ' (' + (Date.now() - t0) + 'ms)');
                try { jsonData = JSON.parse(text); } catch (_) {}

                // Strip bulky share modal options to keep detail HTML compact (~68KB)
                if (text && text.length > 80000) {
                  var startTag = text.indexOf('shareSelectUser');
                  if (startTag !== -1) {
                    var openTag = text.lastIndexOf('<select', startTag);
                    var closeTag = text.indexOf('</select>', startTag);
                    if (openTag !== -1 && closeTag !== -1) {
                      text = text.slice(0, openTag) + '<select id="shareSelectUser"></select>' + text.slice(closeTag + 9);
                      sendDebug('stripped shareSelectUser -> len=' + text.length);
                    }
                  }
                }
              }

              if (window.ReactNativeWebView) {
                var SINGLE_LIMIT = 150000;
                if (text && text.length > SINGLE_LIMIT) {
                  var CHUNK_SIZE = 100000;
                  var total = Math.ceil(text.length / CHUNK_SIZE);
                  sendDebug('sending ' + total + ' chunks...');
                  for (var i = 0; i < total; i++) {
                    window.ReactNativeWebView.postMessage(JSON.stringify({
                      type: 'FST_BRIDGE_CHUNK',
                      requestId: ${JSON.stringify(requestId)},
                      index: i,
                      total: total,
                      chunk: text.slice(i * CHUNK_SIZE, (i + 1) * CHUNK_SIZE),
                      status: res.status,
                      ok: res.ok,
                      contentType: i === 0 ? contentType : undefined,
                      contentDisposition: i === 0 ? contentDisposition : undefined
                    }));
                    if (i + 1 < total) {
                      await new Promise(function(r) { setTimeout(r, 20); });
                    }
                  }
                } else {
                  window.ReactNativeWebView.postMessage(JSON.stringify({
                    type: 'FST_BRIDGE_RESULT',
                    requestId: ${JSON.stringify(requestId)},
                    status: res.status,
                    ok: res.ok,
                    text: text,
                    data: jsonData,
                    contentType: contentType,
                    contentDisposition: contentDisposition
                  }));
                }
              }
            } catch (e) {
              sendDebug('ERROR: ' + e.toString());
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

    if (authVisibleRef.current) {
      invalidateSosmedCache();
      Alert.alert(
        'Login Berhasil! 🎉',
        'Sesi Layanan FST berhasil terhubung ke aplikasi Kudu.'
      );
      onAuthSuccess?.();
    }
  };

  const handleMessage = (event: WebViewMessageEvent) => {
    try {
      const data = JSON.parse(event.nativeEvent.data);
      if (data.type === 'FST_BRIDGE_DEBUG') {
        console.log(`[FST-BRIDGE:${data.requestId}] ${data.message}`);
      } else if (data.type === 'FST_BRIDGE_CHUNK') {
        let entry = chunkBuffers.current.get(data.requestId);
        if (!entry) {
          entry = {
            chunks: new Array(data.total),
            total: data.total,
            status: data.status,
            ok: data.ok,
            contentType: data.contentType,
            contentDisposition: data.contentDisposition,
          };
          chunkBuffers.current.set(data.requestId, entry);
        } else {
          if (data.contentType) entry.contentType = data.contentType;
          if (data.contentDisposition) entry.contentDisposition = data.contentDisposition;
        }
        entry.chunks[data.index] = data.chunk;

        let count = 0;
        for (let i = 0; i < entry.total; i++) {
          if (entry.chunks[i] !== undefined) count++;
        }
        if (count === entry.total) {
          const combined = entry.chunks.join('');
          chunkBuffers.current.delete(data.requestId);
          const handler = pendingRequests.current.get(data.requestId);
          if (handler) {
            handler.resolve({
              status: entry.status,
              ok: entry.ok,
              text: combined,
              contentType: entry.contentType,
              contentDisposition: entry.contentDisposition,
            });
            pendingRequests.current.delete(data.requestId);
          }
        }
      } else if (data.type === 'FST_BRIDGE_RESULT') {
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
              elevation: 9999,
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
        <SafeAreaView edges={['top', 'left', 'right']} style={{ backgroundColor: '#ffffff' }}>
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
            hasLoadedOnce.current = true;
            webViewRef.current?.injectJavaScript(INJECTED_FST_SCRIPT);
            flushQueuedScripts();
          }}
          onError={() => {
            setLoading(false);
            hasLoadedOnce.current = true;
            flushQueuedScripts();
          }}
          onHttpError={() => {
            setLoading(false);
            hasLoadedOnce.current = true;
            flushQueuedScripts();
          }}
          onNavigationStateChange={handleNavigationChange}
          style={{ flex: 1, width: '100%', height: '100%' }}
        />
      </View>
    </View>
  );
});

export interface LayananFstBridgeCallbacks {
  onAuthSuccess?: () => void;
  onSessionExpired?: () => void;
}

type BridgeHostState = {
  mounted: boolean;
  authVisible: boolean;
};

let _globalSyncerRef: LayananFstBackgroundSyncerRef | null = null;
let _hostCallbacks: LayananFstBridgeCallbacks = {};
let _setHostState: React.Dispatch<React.SetStateAction<BridgeHostState>> | null = null;
let _readyResolvers: Array<() => void> = [];

function resolveBridgeReady() {
  if (_readyResolvers.length === 0) return;
  const pending = _readyResolvers.splice(0, _readyResolvers.length);
  pending.forEach(fn => fn());
}

export function activateLayananFstBridge(callbacks?: LayananFstBridgeCallbacks): Promise<void> {
  if (callbacks) {
    _hostCallbacks = callbacks;
  }
  _setHostState?.(prev => (prev.mounted ? prev : { ...prev, mounted: true }));

  if (_globalSyncerRef) {
    return Promise.resolve();
  }
  return new Promise<void>(resolve => {
    const timer = setTimeout(resolve, 3000);
    _readyResolvers.push(() => {
      clearTimeout(timer);
      resolve();
    });
  });
}

export function clearLayananFstBridgeCallbacks(): void {
  _hostCallbacks = {};
}

export function setLayananFstAuthVisible(visible: boolean): void {
  _setHostState?.(prev => ({
    mounted: prev.mounted || visible,
    authVisible: visible,
  }));
}

export function reloadLayananFstBridge(): void {
  _globalSyncerRef?.reload();
}

/**
 * Root-level host mounted outside `<Stack>` in `_layout.tsx` so Android's
 * `react-native-screens` never detaches the WebView from the Window when
 * pushing sub-routes (e.g. layanan-fst-ttd -> layanan-fst-ttd-detail).
 */
export function LayananFstGlobalBridge() {
  const pathname = usePathname();
  const [state, setState] = useState<BridgeHostState>({
    mounted: false,
    authVisible: false,
  });

  useEffect(() => {
    _setHostState = setState;
    return () => {
      if (_setHostState === setState) {
        _setHostState = null;
      }
    };
  }, []);

  const isFstRoute = pathname.startsWith('/layanan-fst');
  useEffect(() => {
    if (isFstRoute) {
      setState(prev => (prev.mounted ? prev : { ...prev, mounted: true }));
    }
  }, [isFstRoute]);

  const setSyncerRef = useCallback((instance: LayananFstBackgroundSyncerRef | null) => {
    _globalSyncerRef = instance;
    setLayananFstBridge(
      instance
        ? {
            request: instance.request,
            uploadPost: instance.uploadPost,
          }
        : null
    );
    if (instance) {
      resolveBridgeReady();
    }
  }, []);

  if (!state.mounted && !isFstRoute) {
    return null;
  }

  return (
    <LayananFstBackgroundSyncer
      ref={setSyncerRef}
      authVisible={state.authVisible}
      onCloseAuth={() => setState(prev => ({ ...prev, authVisible: false }))}
      onAuthSuccess={() => {
        setState(prev => ({ ...prev, authVisible: false }));
        _hostCallbacks.onAuthSuccess?.();
      }}
      onSessionExpired={() => {
        _hostCallbacks.onSessionExpired?.();
      }}
    />
  );
}
