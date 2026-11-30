import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Alert,
  RefreshControl,
  Share,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { BackButton } from '../components/ui/BackButton';
import { PdfPreviewModal } from '../components/ui/PdfPreviewModal';
import {
  DocumentSignersTable,
  DocumentVersionHistory,
  DocumentAuditTrail,
  DocumentStatusBadge,
} from '../components/layananFst/documentIntegrity';
import {
  fetchDocumentDetail,
  fetchDocumentPdf,
  getDocumentDownloadUrl,
  submitRejectDocument,
} from '../services/layananFst/layananFstDocumentService';
import { DocumentDetail } from '../services/layananFst/layananFstDocumentTypes';

export default function LayananFstTtdDetailScreen() {
  const router = useRouter();
  const { uuid } = useLocalSearchParams<{ uuid: string }>();

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [detail, setDetail] = useState<DocumentDetail | null>(null);
  const [pdfPreview, setPdfPreview] = useState<{
    url: string;
    subtitle: string;
    fallbackFilename: string;
  } | null>(null);

  const loadDetail = useCallback(
    async (force = false) => {
      if (!uuid) return;
      try {
        console.log(`[TTD-Detail] Loading uuid=${uuid} force=${force}`);
        const startMs = Date.now();
        const res = await fetchDocumentDetail(uuid, force);
        console.log(`[TTD-Detail] Loaded OK (${Date.now() - startMs}ms): title=${res.title}, signers=${res.signers.length}, versions=${res.versions.length}`);
        setDetail(res);
      } catch (err: any) {
        console.error(`[TTD-Detail] Load FAILED: ${err?.message}`);
        Alert.alert('Gagal Memuat', err?.message || 'Tidak dapat memuat detail dokumen.');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [uuid]
  );

  useEffect(() => {
    loadDetail(false);
  }, [loadDetail]);

  const onRefresh = () => {
    setRefreshing(true);
    loadDetail(true);
  };

  const handleDownload = (url?: string, version?: number) => {
    const target =
      url || detail?.downloadUrl || (detail ? getDocumentDownloadUrl(detail.uuid) : undefined);
    if (!target) {
      Alert.alert('Info', 'Link unduhan tidak tersedia.');
      return;
    }

    const baseName = (detail?.originalFileName || detail?.title || 'dokumen')
      .replace(/\.pdf$/i, '')
      .replace(/[^a-zA-Z0-9._-]/g, '_');
    const verNum = version ?? detail?.activeVersion ?? 1;

    setPdfPreview({
      url: target,
      subtitle: version ? `VERSI ${version}` : `VERSI AKTIF (v${verNum})`,
      fallbackFilename: `${baseName}_v${verNum}.pdf`,
    });
  };

  const handleShareToken = async () => {
    if (!detail) return;
    try {
      await Share.share({
        message: `Verifikasi Dokumen FST: ${detail.title}\nToken: ${detail.verificationToken}\nUUID: ${detail.publicId}`,
      });
    } catch {}
  };

  const handleReject = () => {
    if (!detail) return;
    Alert.alert(
      'Tolak Dokumen',
      `Apakah Anda yakin ingin menolak dokumen "${detail.title}"?`,
      [
        { text: 'Batal', style: 'cancel' },
        {
          text: 'Ya, Tolak',
          style: 'destructive',
          onPress: async () => {
            try {
              await submitRejectDocument(detail.uuid, detail.csrfToken);
              Alert.alert('Berhasil', 'Dokumen berhasil ditolak.', [
                { text: 'OK', onPress: () => router.back() },
              ]);
            } catch (err: any) {
              Alert.alert('Gagal Menolak', err?.message || 'Gagal menolak dokumen.');
            }
          },
        },
      ]
    );
  };

  return (
    <SafeAreaView edges={['top', 'left', 'right']} className="flex-1 bg-[#f4f4f0]">
      {/* Header */}
      <View className="px-3.5 py-2.5 bg-white border-b-2 border-black flex-row items-center justify-between z-10">
        <View className="flex-row items-center gap-3 flex-1 mr-3">
          <BackButton onPress={() => router.back()} size="md" />
          <View className="flex-1">
            <Text className="font-black text-black text-base" numberOfLines={1}>
              Detail Dokumen
            </Text>
            <Text className="text-[10px] font-bold text-black/50" numberOfLines={1}>
              {detail ? detail.title : 'Memuat data...'}
            </Text>
          </View>
        </View>

        <TouchableOpacity
          onPress={() => loadDetail(true)}
          className="w-10 h-10 rounded-lg border-2 border-black bg-white border-b-[3px] border-r-[3px] items-center justify-center active:translate-y-0.5 shrink-0"
          activeOpacity={0.8}
        >
          <Feather name="rotate-cw" size={18} color="#000" />
        </TouchableOpacity>
      </View>

      {loading ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color="#000" />
          <Text className="text-xs font-bold text-black/60 mt-3">
            Memuat Detail Dokumen...
          </Text>
        </View>
      ) : detail ? (
        <ScrollView
          className="flex-1 p-3.5"
          contentContainerStyle={{ paddingBottom: 60 }}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              colors={['#000']}
            />
          }
        >
          {/* Card 1: Ringkasan Dokumen */}
          <View className="bg-white border-2 border-black rounded-xl p-3.5 border-b-[3px] border-r-[3px] mb-3">
            <View className="flex-row items-center justify-between mb-2">
              <Text className="text-xs font-black uppercase tracking-wider text-black">
                Ringkasan Dokumen
              </Text>
              <DocumentStatusBadge
                statusType={
                  detail.status.toLowerCase().includes('active')
                    ? 'complete'
                    : 'unsigned'
                }
                label={detail.status}
              />
            </View>

            <Text className="font-black text-black text-sm mb-2 leading-5">
              {detail.title}
            </Text>

            <View className="gap-1.5 pt-2 border-t border-black/10">
              <View className="flex-row justify-between">
                <Text className="text-[11px] font-semibold text-black/60">Nama File:</Text>
                <Text className="text-[11px] font-bold text-black flex-1 text-right ml-2" numberOfLines={1}>
                  {detail.originalFileName}
                </Text>
              </View>

              <View className="flex-row justify-between">
                <Text className="text-[11px] font-semibold text-black/60">Versi Aktif:</Text>
                <Text className="text-[11px] font-black text-black">
                  Versi {detail.activeVersion}
                </Text>
              </View>

              {detail.verificationToken ? (
                <View className="flex-row justify-between items-center mt-1 pt-1 border-t border-black/10">
                  <Text className="text-[11px] font-semibold text-black/60">Token Verifikasi:</Text>
                  <TouchableOpacity
                    onPress={handleShareToken}
                    className="flex-row items-center gap-1 bg-slate-100 px-2 py-0.5 rounded border border-black"
                  >
                    <Text className="text-[10px] font-mono font-bold text-black">
                      {detail.verificationToken}
                    </Text>
                    <Feather name="share-2" size={10} color="#000" />
                  </TouchableOpacity>
                </View>
              ) : null}
            </View>
          </View>

          {/* Action Row: Countersign & Download */}
          <View className="flex-row gap-2.5 mb-3">
            {detail.canCountersign && (
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() =>
                  router.push({
                    pathname: '/layanan-fst-ttd-countersign' as any,
                    params: { uuid: detail.uuid },
                  })
                }
                className="flex-1 bg-[#ffde59] border-2 border-black rounded-xl py-3 px-3 border-b-[3px] border-r-[3px] flex-row items-center justify-center gap-2"
              >
                <Feather name="edit-3" size={16} color="#000" />
                <Text className="text-xs font-black uppercase text-black">
                  Bubuhkan TTD
                </Text>
              </TouchableOpacity>
            )}

            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() => handleDownload()}
              className="flex-1 bg-[#c1ff72] border-2 border-black rounded-xl py-3 px-3 border-b-[3px] border-r-[3px] flex-row items-center justify-center gap-2"
            >
              <Feather name="eye" size={16} color="#000" />
              <Text className="text-xs font-black uppercase text-black">
                Lihat / Unduh PDF
              </Text>
            </TouchableOpacity>
          </View>

          {/* Card 2: Pihak Terkait */}
          <DocumentSignersTable signers={detail.signers} />

          {/* Card 3: History Versi */}
          <DocumentVersionHistory
            versions={detail.versions}
            onDownload={handleDownload}
          />

          {/* Card 4: Audit Trail */}
          <DocumentAuditTrail entries={detail.auditTrail} />

          {/* Tolak Button (if not already rejected) */}
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={handleReject}
            className="mt-2 bg-[#fee2e2] border-2 border-black rounded-xl p-3 border-b-[3px] border-r-[3px] flex-row items-center justify-center gap-2"
          >
            <Feather name="x-circle" size={16} color="#dc2626" />
            <Text className="font-black text-xs text-[#dc2626] uppercase">
              Tolak / Batalkan Dokumen Ini
            </Text>
          </TouchableOpacity>
        </ScrollView>
      ) : (
        <View className="flex-1 items-center justify-center p-4">
          <Text className="font-bold text-black/60 text-xs">
            Dokumen tidak ditemukan atau telah dihapus.
          </Text>
        </View>
      )}

      <PdfPreviewModal
        visible={!!pdfPreview}
        requestKey={pdfPreview?.url || null}
        title={detail?.title || 'DOKUMEN FST'}
        subtitle={pdfPreview?.subtitle || 'DOKUMEN TTD FST'}
        loadingText="Mengambil file PDF langsung dari Layanan FST..."
        loadPdf={() => {
          if (!pdfPreview) {
            return Promise.reject(new Error('Link unduhan tidak tersedia.'));
          }
          return fetchDocumentPdf(pdfPreview.url, pdfPreview.fallbackFilename);
        }}
        onClose={() => setPdfPreview(null)}
      />
    </SafeAreaView>
  );
}
