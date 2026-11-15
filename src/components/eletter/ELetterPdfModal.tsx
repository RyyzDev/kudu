import React, { useEffect, useState, useMemo } from 'react';
import {
  View,
  Text,
  Modal,
  SafeAreaView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { WebView } from 'react-native-webview';
import { Feather } from '@expo/vector-icons';
import { ELetterSurat } from '../../services/eletter/eletterService';
import {
  fetchELetterPdf,
  savePdfToDownloads,
  sharePdfFile,
  DownloadedPdfResult,
} from '../../services/eletter/eletterPdfService';

interface Props {
  visible: boolean;
  surat: ELetterSurat | null;
  onClose: () => void;
}

export function ELetterPdfModal({ visible, surat, onClose }: Props) {
  const [loading, setLoading] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pdfData, setPdfData] = useState<DownloadedPdfResult | null>(null);

  useEffect(() => {
    if (visible && surat && surat.printUrl) {
      loadPdf(surat);
    } else {
      setPdfData(null);
      setError(null);
    }
  }, [visible, surat]);

  const loadPdf = async (item: ELetterSurat) => {
    if (!item.printUrl) return;
    setLoading(true);
    setError(null);

    const fallback = `Surat_${item.jenisSurat.replace(/[^a-zA-Z0-9]/g, '_')}_${item.tanggal.replace(/[^a-zA-Z0-9]/g, '_')}.pdf`;

    try {
      const res = await fetchELetterPdf(item.printUrl, fallback);
      setPdfData(res);
    } catch (err: any) {
      setError(err.message || 'Gagal memuat dokumen surat.');
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = async () => {
    if (!pdfData) return;
    setDownloading(true);
    try {
      await savePdfToDownloads(pdfData.localUri, pdfData.filename);
    } catch (err: any) {
      Alert.alert('Gagal Unduh', err.message || 'Gagal menyimpan ke folder.');
    } finally {
      setDownloading(false);
    }
  };

  const handleShare = async () => {
    if (!pdfData) return;
    setSharing(true);
    try {
      await sharePdfFile(pdfData.localUri, pdfData.filename);
    } catch (err: any) {
      Alert.alert('Gagal Bagikan', err.message || 'Gagal membagikan dokumen.');
    } finally {
      setSharing(false);
    }
  };

  const pdfHtml = useMemo(() => {
    if (!pdfData?.base64) return '';

    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=3.0, user-scalable=yes">
        <script src="https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js"></script>
        <style>
          * { margin: 0; padding: 0; box-sizing: border-box; }
          body {
            background-color: #2b2b2b;
            display: flex;
            flex-direction: column;
            align-items: center;
            padding: 16px 8px;
            min-height: 100vh;
          }
          #container {
            display: flex;
            flex-direction: column;
            align-items: center;
            width: 100%;
            gap: 16px;
          }
          .pdf-page {
            box-shadow: 0 6px 12px rgba(0,0,0,0.4);
            background: white;
            max-width: 100%;
            height: auto !important;
            border-radius: 4px;
          }
          #status-msg {
            color: #ffffff;
            font-family: sans-serif;
            font-size: 14px;
            font-weight: bold;
            margin-top: 40px;
            text-align: center;
          }
        </style>
      </head>
      <body>
        <div id="status-msg">Memproses halaman surat...</div>
        <div id="container"></div>
        <script>
          try {
            pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
            const raw = atob("${pdfData.base64}");
            const uint8Array = new Uint8Array(raw.length);
            for (let i = 0; i < raw.length; i++) {
              uint8Array[i] = raw.charCodeAt(i);
            }

            pdfjsLib.getDocument({ data: uint8Array }).promise.then(async function(pdf) {
              const status = document.getElementById('status-msg');
              const container = document.getElementById('container');
              if (status) status.style.display = 'none';

              for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
                const page = await pdf.getPage(pageNum);
                const scale = 1.5;
                const viewport = page.getViewport({ scale: scale });
                const canvas = document.createElement('canvas');
                canvas.className = 'pdf-page';
                canvas.height = viewport.height;
                canvas.width = viewport.width;
                container.appendChild(canvas);

                const renderContext = {
                  canvasContext: canvas.getContext('2d'),
                  viewport: viewport
                };
                await page.render(renderContext).promise;
              }
            }).catch(function(err) {
              const status = document.getElementById('status-msg');
              if (status) status.innerText = 'Gagal merender dokumen: ' + err.message;
            });
          } catch(e) {
            const status = document.getElementById('status-msg');
            if (status) status.innerText = 'Format data PDF tidak valid.';
          }
        </script>
      </body>
      </html>
    `;
  }, [pdfData?.base64]);

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <SafeAreaView className="flex-1 bg-[#f4f4f0]">
        {/* Header Toolbar */}
        <View className="px-6 pt-12 pb-4 flex-row items-center justify-between border-b-2 border-black bg-white">
          <View className="flex-1 mr-3">
            <Text className="text-xl font-black text-black uppercase tracking-wider" numberOfLines={1}>
              {surat?.jenisSurat || 'DOKUMEN SURAT'}
            </Text>
            <Text className="text-[10px] font-bold text-black uppercase bg-[#ffde59] px-2 py-0.5 mt-1 self-start border border-black">
              {surat?.tanggal ? `TANGGAL: ${surat.tanggal}` : 'SURAT DIGITAL FST'}
            </Text>
          </View>

          <View className="flex-row items-center gap-2">
            {/* Download Button */}
            <TouchableOpacity
              onPress={handleDownload}
              disabled={loading || downloading || !pdfData}
              className={`w-11 h-11 bg-[#c1ff72] border-2 border-black rounded-xl items-center justify-center border-b-[4px] border-r-[4px] ${loading || !pdfData ? 'opacity-50' : ''}`}
              activeOpacity={0.8}
            >
              {downloading ? (
                <ActivityIndicator size="small" color="black" />
              ) : (
                <Feather name="download" size={18} color="black" />
              )}
            </TouchableOpacity>

            {/* Share Button */}
            <TouchableOpacity
              onPress={handleShare}
              disabled={loading || sharing || !pdfData}
              className={`w-11 h-11 bg-[#ffde59] border-2 border-black rounded-xl items-center justify-center border-b-[4px] border-r-[4px] ${loading || !pdfData ? 'opacity-50' : ''}`}
              activeOpacity={0.8}
            >
              {sharing ? (
                <ActivityIndicator size="small" color="black" />
              ) : (
                <Feather name="share-2" size={18} color="black" />
              )}
            </TouchableOpacity>

            {/* Close Button */}
            <TouchableOpacity
              onPress={onClose}
              className="w-11 h-11 bg-white border-2 border-black rounded-xl items-center justify-center border-b-[4px] border-r-[4px]"
              activeOpacity={0.8}
            >
              <Feather name="x" size={20} color="black" />
            </TouchableOpacity>
          </View>
        </View>

        {/* Content Body */}
        <View className="flex-1 bg-[#2b2b2b]">
          {loading && (
            <View className="flex-1 items-center justify-center p-6 bg-[#f4f4f0]">
              <View className="bg-white border-2 border-black rounded-xl p-6 items-center border-b-[4px] border-r-[4px] max-w-xs w-full">
                <ActivityIndicator size="large" color="black" className="mb-4" />
                <Text className="font-black text-black uppercase text-center mb-1">
                  Mengambil Dokumen
                </Text>
                <Text className="text-xs font-bold text-black/60 text-center">
                  Mengunduh PDF resmi langsung dari server E-Letter...
                </Text>
              </View>
            </View>
          )}

          {error && !loading && (
            <View className="flex-1 items-center justify-center p-6 bg-[#f4f4f0]">
              <View className="bg-[#ff4d4d]/10 border-2 border-black rounded-xl p-6 items-center border-b-[4px] border-r-[4px] max-w-xs w-full">
                <Feather name="alert-triangle" size={36} color="#ff4d4d" className="mb-3" />
                <Text className="font-black text-black uppercase text-center mb-1">
                  Gagal Membuka Dokumen
                </Text>
                <Text className="text-xs font-bold text-black/70 text-center mb-4">
                  {error}
                </Text>
                {surat && (
                  <TouchableOpacity
                    onPress={() => loadPdf(surat)}
                    className="bg-black py-2.5 px-5 rounded-lg border-2 border-black"
                  >
                    <Text className="font-black text-white uppercase text-xs">Coba Lagi</Text>
                  </TouchableOpacity>
                )}
              </View>
            </View>
          )}

          {!loading && !error && pdfData && (
            <WebView
              originWhitelist={['*']}
              source={{ html: pdfHtml }}
              javaScriptEnabled={true}
              domStorageEnabled={true}
              scalesPageToFit={true}
              startInLoadingState={true}
              renderLoading={() => (
                <View className="absolute inset-0 items-center justify-center bg-[#2b2b2b]">
                  <ActivityIndicator size="large" color="#c1ff72" />
                </View>
              )}
              className="flex-1"
            />
          )}
        </View>
      </SafeAreaView>
    </Modal>
  );
}
