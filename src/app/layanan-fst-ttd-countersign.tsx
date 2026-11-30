import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { BackButton } from '../components/ui/BackButton';
import {
  DocumentStampTypeSelector,
  DocumentWidthSlider,
  DocumentPdfPlacer,
} from '../components/layananFst/documentIntegrity';
import {
  fetchCountersignPage,
  submitCountersign,
  submitRejectDocument,
} from '../services/layananFst/layananFstDocumentService';
import {
  DocumentStampType,
  DocumentCountersignData,
} from '../services/layananFst/layananFstDocumentTypes';

export default function LayananFstTtdCountersignScreen() {
  const router = useRouter();
  const { uuid } = useLocalSearchParams<{ uuid: string }>();

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [pageData, setPageData] = useState<DocumentCountersignData | null>(null);

  // Form State
  const [stampType, setStampType] = useState<DocumentStampType>('both');
  const [signatureWidth, setSignatureWidth] = useState(35);
  const [placements, setPlacements] = useState<Record<number, { x: number; y: number }>>({
    1: { x: 50, y: 75 },
  });

  useEffect(() => {
    async function loadData() {
      if (!uuid) return;
      try {
        setLoading(true);
        const data = await fetchCountersignPage(uuid);
        setPageData(data);
      } catch (err: any) {
        Alert.alert(
          'Gagal Memuat',
          err?.message || 'Tidak dapat memuat data pembubuhan countersign.'
        );
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, [uuid]);

  const handleSubmit = async () => {
    if (!uuid || !pageData) return;

    if (Object.keys(placements).length === 0) {
      Alert.alert('Perhatian', 'Harap bubuhkan minimal satu posisi tanda tangan pada dokumen.');
      return;
    }

    try {
      setSubmitting(true);
      await submitCountersign(
        uuid,
        {
          stampType,
          signatureWidth,
          placements,
        },
        pageData.csrfToken
      );

      Alert.alert('Sukses', 'Tanda tangan berhasil dibubuhkan (Countersigned)!', [
        {
          text: 'OK',
          onPress: () => router.back(),
        },
      ]);
    } catch (err: any) {
      Alert.alert(
        'Gagal Membubuhkan TTD',
        err?.message || 'Terjadi kesalahan saat memproses countersign.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleReject = () => {
    if (!uuid || !pageData) return;
    Alert.alert(
      'Tolak Dokumen',
      'Apakah Anda yakin ingin menolak permintaan penandatanganan ini?',
      [
        { text: 'Batal', style: 'cancel' },
        {
          text: 'Ya, Tolak',
          style: 'destructive',
          onPress: async () => {
            try {
              await submitRejectDocument(uuid, pageData.csrfToken);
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
      <View className="px-3.5 py-2.5 bg-white border-b-2 border-black flex-row items-center z-10">
        <View className="flex-row items-center gap-3 flex-1">
          <BackButton onPress={() => router.back()} size="md" />
          <View className="flex-1">
            <Text className="font-black text-black text-base" numberOfLines={1}>
              Bubuhkan TTD (Countersign)
            </Text>
            <Text className="text-[10px] font-bold text-black/50" numberOfLines={1}>
              {pageData?.title || 'Penandatanganan Dokumen'}
            </Text>
          </View>
        </View>
      </View>

      {loading ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color="#000" />
          <Text className="text-xs font-bold text-black/60 mt-3">
            Menyiapkan Pratinjau Dokumen...
          </Text>
        </View>
      ) : pageData ? (
        <ScrollView
          className="flex-1 p-3.5"
          contentContainerStyle={{ gap: 14, paddingBottom: 60 }}
          showsVerticalScrollIndicator={false}
        >
          {/* Tipe Pembubuhan */}
          <DocumentStampTypeSelector
            selected={stampType}
            onChange={setStampType}
          />

          {/* Lebar Tanda Tangan */}
          {stampType !== 'qr' && (
            <DocumentWidthSlider
              value={signatureWidth}
              onChange={setSignatureWidth}
            />
          )}

          {/* PDF Placer */}
          {pageData.pdfUrl ? (
            <DocumentPdfPlacer
              pdfUri={pageData.pdfUrl}
              userTtdUrl={pageData.userTtdUrl}
              signatureWidth={signatureWidth}
              stampType={stampType}
              placements={placements}
              onPlacementsChange={setPlacements}
            />
          ) : (
            <View className="bg-white border-2 border-black rounded-xl p-4 items-center justify-center">
              <Text className="text-xs font-bold text-black/60">
                URL Dokumen PDF tidak ditemukan.
              </Text>
            </View>
          )}

          {/* Submit & Reject Actions */}
          <View className="gap-2.5 mt-2">
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={handleSubmit}
              disabled={submitting}
              className="bg-black border-2 border-black rounded-xl py-3.5 px-4 border-b-[3px] border-r-[3px] flex-row items-center justify-center gap-2"
            >
              {submitting ? (
                <ActivityIndicator size="small" color="#fff" />
              ) : (
                <>
                  <Feather name="check" size={18} color="#fff" />
                  <Text className="text-xs font-black uppercase text-white tracking-wider">
                    Simpan & Bubuhkan Tanda Tangan
                  </Text>
                </>
              )}
            </TouchableOpacity>

            <TouchableOpacity
              activeOpacity={0.8}
              onPress={handleReject}
              className="bg-[#fee2e2] border-2 border-black rounded-xl py-3 px-4 border-b-[3px] border-r-[3px] flex-row items-center justify-center gap-2"
            >
              <Feather name="x-circle" size={16} color="#dc2626" />
              <Text className="text-xs font-black uppercase text-[#dc2626]">
                Tolak Permintaan Ini
              </Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      ) : (
        <View className="flex-1 items-center justify-center p-4">
          <Text className="font-bold text-black/60 text-xs">
            Gagal memuat formulir countersign.
          </Text>
        </View>
      )}
    </SafeAreaView>
  );
}
