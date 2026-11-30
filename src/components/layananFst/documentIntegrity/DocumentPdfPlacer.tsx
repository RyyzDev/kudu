import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ActivityIndicator,
  PanResponder,
  Image,
  LayoutChangeEvent,
} from 'react-native';
import { WebView, WebViewMessageEvent } from 'react-native-webview';
import { Feather } from '@expo/vector-icons';
import * as FileSystem from 'expo-file-system/legacy';
import { DocumentStampType } from '../../../services/layananFst/layananFstDocumentTypes';

interface DocumentPdfPlacerProps {
  pdfUri: string;
  userTtdUrl?: string;
  signatureWidth?: number;
  stampType?: DocumentStampType;
  placements: Record<number, { x: number; y: number }>;
  onPlacementsChange: (placements: Record<number, { x: number; y: number }>) => void;
}

export function DocumentPdfPlacer({
  pdfUri,
  userTtdUrl,
  signatureWidth = 35,
  stampType = 'both',
  placements,
  onPlacementsChange,
}: DocumentPdfPlacerProps) {
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [base64Data, setBase64Data] = useState<string | null>(null);
  const [loadingPdf, setLoadingPdf] = useState(true);
  const [pdfError, setPdfError] = useState<string | null>(null);
  const [containerLayout, setContainerLayout] = useState({ width: 320, height: 440 });

  const webViewRef = useRef<any>(null);

  // Load PDF file into Base64
  useEffect(() => {
    let isMounted = true;
    async function load() {
      try {
        setLoadingPdf(true);
        setPdfError(null);
        let targetUri = pdfUri;

        if (pdfUri.startsWith('http')) {
          const dest = `${FileSystem.cacheDirectory}pdf_preview_${Date.now()}.pdf`;
          const dl = await FileSystem.downloadAsync(pdfUri, dest);
          targetUri = dl.uri;
        }

        const b64 = await FileSystem.readAsStringAsync(targetUri, { encoding: 'base64' });
        if (isMounted) {
          setBase64Data(b64);
        }
      } catch (err: any) {
        if (isMounted) {
          setPdfError(err?.message || 'Gagal membaca file PDF');
        }
      } finally {
        if (isMounted) {
          setLoadingPdf(false);
        }
      }
    }

    if (pdfUri) {
      load();
    }

    return () => {
      isMounted = false;
    };
  }, [pdfUri]);

  // Current placement on active page
  const currentPlacement = placements[currentPage];
  const isPlacedOnCurrentPage = !!currentPlacement;

  // Marker dimensions (derived from signatureWidth 15-70 mm)
  const markerWidth = useMemo(() => {
    const ratio = signatureWidth / 100;
    return Math.max(80, Math.min(containerLayout.width * 0.85, containerLayout.width * ratio * 1.25));
  }, [signatureWidth, containerLayout.width]);

  const markerHeight = useMemo(() => {
    if (stampType === 'qr') return markerWidth * 0.9;
    if (stampType === 'signature') return markerWidth * 0.55;
    return markerWidth * 0.65;
  }, [markerWidth, stampType]);

  // Drag coordinates in pixels
  const [dragPos, setDragPos] = useState({ x: 50, y: 50 });

  useEffect(() => {
    if (currentPlacement) {
      const px = (currentPlacement.x / 100) * containerLayout.width - markerWidth / 2;
      const py = (currentPlacement.y / 100) * containerLayout.height - markerHeight / 2;
      setDragPos({
        x: Math.max(0, Math.min(containerLayout.width - markerWidth, px)),
        y: Math.max(0, Math.min(containerLayout.height - markerHeight, py)),
      });
    } else {
      setDragPos({
        x: (containerLayout.width - markerWidth) / 2,
        y: (containerLayout.height - markerHeight) / 2,
      });
    }
  }, [currentPlacement, containerLayout, markerWidth, markerHeight]);

  // PanResponder for smooth dragging
  const panStartRef = useRef({ x: 0, y: 0 });
  const currentPosRef = useRef(dragPos);
  currentPosRef.current = dragPos;

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderGrant: () => {
          panStartRef.current = { ...currentPosRef.current };
        },
        onPanResponderMove: (_, gs) => {
          const nx = Math.max(0, Math.min(containerLayout.width - markerWidth, panStartRef.current.x + gs.dx));
          const ny = Math.max(0, Math.min(containerLayout.height - markerHeight, panStartRef.current.y + gs.dy));
          setDragPos({ x: nx, y: ny });
        },
        onPanResponderRelease: () => {
          const cx = currentPosRef.current.x + markerWidth / 2;
          const cy = currentPosRef.current.y + markerHeight / 2;
          const pctX = Math.round(Math.max(0, Math.min(100, (cx / containerLayout.width) * 100)));
          const pctY = Math.round(Math.max(0, Math.min(100, (cy / containerLayout.height) * 100)));
          onPlacementsChange({ ...placements, [currentPage]: { x: pctX, y: pctY } });
        },
      }),
    [containerLayout, markerWidth, markerHeight, currentPage, placements, onPlacementsChange]
  );

  const togglePlacement = () => {
    if (isPlacedOnCurrentPage) {
      const next = { ...placements };
      delete next[currentPage];
      onPlacementsChange(next);
    } else {
      onPlacementsChange({ ...placements, [currentPage]: { x: 60, y: 70 } });
    }
  };

  const goToPage = (page: number) => {
    if (page < 1 || page > totalPages) return;
    setCurrentPage(page);
    webViewRef.current?.injectJavaScript(`renderPage(${page}); true;`);
  };

  const handleMessage = (event: WebViewMessageEvent) => {
    try {
      const d = JSON.parse(event.nativeEvent.data);
      if (d.type === 'PDF_LOADED') {
        if (d.totalPages) setTotalPages(d.totalPages);
        setLoadingPdf(false);
      }
      if (d.type === 'PDF_ERROR') {
        setPdfError(d.error || 'Gagal memuat pratinjau PDF');
        setLoadingPdf(false);
      }
    } catch {}
  };

  // HTML shell using standard atob + Uint8Array pattern
  const pdfHtml = useMemo(() => {
    if (!base64Data) return '';
    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
        <script src="https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js"></script>
        <style>
          * { box-sizing: border-box; margin: 0; padding: 0; }
          body { background: #e2e8f0; display: flex; flex-direction: column; align-items: center; justify-content: flex-start; min-height: 100vh; overflow: hidden; }
          #canvas-container { width: 100%; display: flex; justify-content: center; align-items: flex-start; }
          canvas { width: 100% !important; height: auto !important; display: block; background: white; }
          #status-msg { font-family: -apple-system, sans-serif; font-size: 12px; font-weight: bold; color: #64748b; padding: 24px; text-align: center; }
        </style>
      </head>
      <body>
        <div id="status-msg">Memproses halaman PDF...</div>
        <div id="canvas-container">
          <canvas id="pdf-canvas"></canvas>
        </div>
        <script>
          var pdfDoc = null;
          var curPage = ${currentPage};
          var canvas = document.getElementById('pdf-canvas');
          var ctx = canvas.getContext('2d');
          var statusEl = document.getElementById('status-msg');

          function msg(obj) {
            if (window.ReactNativeWebView) window.ReactNativeWebView.postMessage(JSON.stringify(obj));
          }

          function renderPage(num) {
            if (!pdfDoc || num < 1 || num > pdfDoc.numPages) return;
            curPage = num;
            if (statusEl) statusEl.style.display = 'none';
            pdfDoc.getPage(num).then(function(page) {
              var vw = window.innerWidth;
              var uv = page.getViewport({ scale: 1 });
              var scale = (vw / uv.width) * 1.5;
              var vp = page.getViewport({ scale: scale });
              canvas.width = vp.width;
              canvas.height = vp.height;
              page.render({ canvasContext: ctx, viewport: vp }).promise.then(function() {
                msg({ type: 'PAGE_RENDERED', page: num, totalPages: pdfDoc.numPages });
              });
            });
          }

          try {
            pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
            var raw = atob("${base64Data}");
            var uint8Array = new Uint8Array(raw.length);
            for (var i = 0; i < raw.length; i++) {
              uint8Array[i] = raw.charCodeAt(i);
            }
            pdfjsLib.getDocument({ data: uint8Array }).promise.then(function(pdf) {
              pdfDoc = pdf;
              msg({ type: 'PDF_LOADED', totalPages: pdf.numPages });
              renderPage(curPage);
            }).catch(function(err) {
              if (statusEl) statusEl.textContent = 'Gagal: ' + err.message;
              msg({ type: 'PDF_ERROR', error: err.message });
            });
          } catch(e) {
            if (statusEl) statusEl.textContent = 'Error: ' + e.message;
            msg({ type: 'PDF_ERROR', error: e.message });
          }
        </script>
      </body>
      </html>
    `;
  }, [base64Data]);

  return (
    <View className="bg-white border-2 border-black rounded-xl p-3 border-b-[3px] border-r-[3px] gap-3">
      {/* Top Header: Controls */}
      <View className="flex-row items-center justify-between">
        <View className="flex-row items-center gap-1.5 flex-1 mr-2">
          <Feather name="file-text" size={16} color="#000" />
          <Text className="text-xs font-black uppercase text-black" numberOfLines={1}>
            Pratinjau & Atur Posisi TTD
          </Text>
        </View>

        {/* Page Switcher */}
        <View className="flex-row items-center gap-1 bg-slate-100 border border-black rounded-lg px-2 py-0.5">
          <TouchableOpacity
            onPress={() => goToPage(currentPage - 1)}
            disabled={currentPage <= 1}
            className="p-1 disabled:opacity-30"
          >
            <Feather name="chevron-left" size={14} color="#000" />
          </TouchableOpacity>
          <Text className="text-xs font-black text-black">
            {currentPage} / {totalPages}
          </Text>
          <TouchableOpacity
            onPress={() => goToPage(currentPage + 1)}
            disabled={currentPage >= totalPages}
            className="p-1 disabled:opacity-30"
          >
            <Feather name="chevron-right" size={14} color="#000" />
          </TouchableOpacity>
        </View>
      </View>

      {/* Toggle Sign Button on this page */}
      <TouchableOpacity
        activeOpacity={0.8}
        onPress={togglePlacement}
        className={`p-2.5 rounded-xl border-2 border-black border-b-[3px] border-r-[3px] flex-row items-center justify-center gap-2 ${
          isPlacedOnCurrentPage ? 'bg-[#c1ff72]' : 'bg-[#ffde59]'
        }`}
      >
        <Feather
          name={isPlacedOnCurrentPage ? 'check-circle' : 'plus-circle'}
          size={16}
          color="#000"
        />
        <Text className="text-xs font-black uppercase text-black">
          {isPlacedOnCurrentPage
            ? `TTD Terpasang di Hal. ${currentPage} — Ketuk utk Hapus`
            : `Bubuhkan TTD di Halaman ${currentPage}`}
        </Text>
      </TouchableOpacity>

      {/* PDF View Container with Gestures */}
      <View
        onLayout={(e: LayoutChangeEvent) => {
          const { width, height } = e.nativeEvent.layout;
          if (width > 0 && height > 0) {
            setContainerLayout({ width, height });
          }
        }}
        className="w-full h-[400px] bg-slate-200 border-2 border-black rounded-xl overflow-hidden relative"
      >
        {loadingPdf || !pdfHtml ? (
          <View className="flex-1 items-center justify-center">
            <ActivityIndicator size="small" color="#000" />
            <Text className="text-xs font-bold text-black/60 mt-2">
              Menyiapkan Dokumen PDF...
            </Text>
          </View>
        ) : pdfError ? (
          <View className="flex-1 items-center justify-center p-4">
            <Feather name="alert-triangle" size={24} color="#dc2626" />
            <Text className="text-xs font-bold text-red-600 mt-2 text-center">
              {pdfError}
            </Text>
          </View>
        ) : (
          <WebView
            ref={webViewRef}
            originWhitelist={['*']}
            source={{ html: pdfHtml }}
            onMessage={handleMessage}
            scrollEnabled={false}
            javaScriptEnabled={true}
            domStorageEnabled={true}
            allowFileAccess={true}
            style={{ flex: 1, backgroundColor: '#e2e8f0' }}
          />
        )}

        {/* Draggable Marker Overlay */}
        {isPlacedOnCurrentPage && !loadingPdf && !pdfError && (
          <View
            {...panResponder.panHandlers}
            style={{
              position: 'absolute',
              left: dragPos.x,
              top: dragPos.y,
              width: markerWidth,
              height: markerHeight,
            }}
            className="border-2 border-dashed border-black bg-white/95 rounded-lg p-1.5 items-center justify-center shadow-lg"
          >
            {/* Header pill inside marker */}
            <View className="absolute -top-3 px-1.5 py-0.5 bg-black rounded border border-white">
              <Text className="text-[9px] font-black text-white uppercase">
                Geser Posisi
              </Text>
            </View>

            {/* Stamp Content based on stampType */}
            <View className="flex-1 w-full flex-row items-center justify-center gap-1.5">
              {(stampType === 'both' || stampType === 'signature') && (
                <View className="flex-1 h-full items-center justify-center">
                  {userTtdUrl ? (
                    <Image
                      source={{ uri: userTtdUrl }}
                      style={{ width: '90%', height: '80%' }}
                      resizeMode="contain"
                    />
                  ) : (
                    <Feather name="edit-3" size={18} color="#15803d" />
                  )}
                </View>
              )}

              {(stampType === 'both' || stampType === 'qr') && (
                <View className="w-8 h-8 bg-slate-100 border border-black rounded items-center justify-center">
                  <Feather name="grid" size={16} color="#000" />
                </View>
              )}
            </View>

            {/* Coordinates Badge */}
            <View className="absolute -bottom-2.5 px-1 py-0.5 bg-[#ffde59] border border-black rounded">
              <Text className="text-[8px] font-black text-black">
                X: {currentPlacement.x}% | Y: {currentPlacement.y}%
              </Text>
            </View>
          </View>
        )}
      </View>

      {/* Helper notice */}
      <View className="flex-row items-center gap-1.5 px-1">
        <Feather name="info" size={12} color="#6b7280" />
        <Text className="text-[11px] font-medium text-black/60 leading-4">
          Tahan dan seret kotak tanda tangan ke posisi yang pas pada dokumen.
        </Text>
      </View>
    </View>
  );
}
