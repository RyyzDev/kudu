import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import * as DocumentPicker from 'expo-document-picker';
import { BackButton } from '../components/ui/BackButton';
import {
  DocumentFlowSelector,
  DocumentStampTypeSelector,
  DocumentWidthSlider,
  DocumentSignerPicker,
  DocumentPdfPlacer,
} from '../components/layananFst/documentIntegrity';
import {
  fetchDocumentCreatePage,
  submitDocumentCreate,
} from '../services/layananFst/layananFstDocumentService';
import {
  DocumentFlowType,
  DocumentStampType,
  DocumentSignerOption,
} from '../services/layananFst/layananFstDocumentTypes';

export default function LayananFstTtdCreateScreen() {
  const router = useRouter();

  const [pageLoading, setPageLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  // Form State
  const [title, setTitle] = useState('');
  const [selectedPdf, setSelectedPdf] = useState<{ uri: string; name: string } | null>(null);
  const [flowType, setFlowType] = useState<DocumentFlowType>('direct');
  const [stampType, setStampType] = useState<DocumentStampType>('both');
  const [signatureWidth, setSignatureWidth] = useState(35);
  const [targetSignerIds, setTargetSignerIds] = useState<number[]>([]);
  const [placements, setPlacements] = useState<Record<number, { x: number; y: number }>>({
    1: { x: 50, y: 75 },
  });

  // Server Data
  const [csrfToken, setCsrfToken] = useState('');
  const [signerOptions, setSignerOptions] = useState<DocumentSignerOption[]>([]);
  const [userTtdUrl, setUserTtdUrl] = useState('');

  useEffect(() => {
    async function loadCreateData() {
      try {
        setPageLoading(true);
        const data = await fetchDocumentCreatePage();
        setCsrfToken(data.csrfToken);
        setSignerOptions(data.signerOptions);
        setUserTtdUrl(data.userTtdUrl);
      } catch (err: any) {
        Alert.alert(
          'Gagal Memuat Formulir',
          err?.message || 'Tidak dapat memuat data pembubuhan dokumen.'
        );
      } finally {
        setPageLoading(false);
      }
    }
    loadCreateData();
  }, []);

  const handlePickDocument = async () => {
    try {
      const res = await DocumentPicker.getDocumentAsync({
        type: 'application/pdf',
        copyToCacheDirectory: true,
      });

      if (!res.canceled && res.assets && res.assets.length > 0) {
        const asset = res.assets[0];
        setSelectedPdf({
          uri: asset.uri,
          name: asset.name,
        });
      }
    } catch (err) {
      console.warn('[LayananFstTtdCreate] Gagal memilih dokumen:', err);
    }
  };

  const handleSubmit = async () => {
    if (!title.trim()) {
      Alert.alert('Perhatian', 'Harap isi judul dokumen terlebih dahulu.');
      return;
    }

    if (!selectedPdf) {
      Alert.alert('Perhatian', 'Harap pilih dokumen PDF yang akan diunggah.');
      return;
    }

    if (flowType === 'request' && targetSignerIds.length === 0) {
      Alert.alert('Perhatian', 'Harap pilih setidaknya satu penerima / penandatangan.');
      return;
    }

    if (flowType === 'direct' && Object.keys(placements).length === 0) {
      Alert.alert('Perhatian', 'Harap letakkan minimal satu posisi tanda tangan pada dokumen.');
      return;
    }

    try {
      setSubmitting(true);
      await submitDocumentCreate(
        {
          title: title.trim(),
          pdfUri: selectedPdf.uri,
          pdfName: selectedPdf.name,
          flowType,
          stampType: flowType === 'direct' ? stampType : undefined,
          signatureWidth: flowType === 'direct' ? signatureWidth : undefined,
          targetSignerUserIds: flowType === 'request' ? targetSignerIds : undefined,
          placements: flowType === 'direct' ? placements : undefined,
        },
        csrfToken
      );

      Alert.alert('Sukses', 'Dokumen berhasil diunggah!', [
        {
          text: 'OK',
          onPress: () => router.back(),
        },
      ]);
    } catch (err: any) {
      Alert.alert('Gagal Mengunggah', err?.message || 'Terjadi kesalahan saat memproses dokumen.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView edges={['top', 'left', 'right']} className="flex-1 bg-[#f4f4f0]">
      {/* Header */}
      <View className="px-3.5 py-2.5 bg-white border-b-2 border-black flex-row items-center justify-between z-10">
        <View className="flex-row items-center gap-3">
          <BackButton onPress={() => router.back()} size="md" />
          <View>
            <Text className="font-black text-black text-base">Upload Dokumen Baru</Text>
            <Text className="text-[10px] font-bold text-black/50">
              Formulir Integritas & TTD
            </Text>
          </View>
        </View>
      </View>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        {pageLoading ? (
          <View className="flex-1 items-center justify-center">
            <ActivityIndicator size="large" color="#000" />
            <Text className="text-xs font-bold text-black/60 mt-3">
              Menyiapkan Formulir...
            </Text>
          </View>
        ) : (
          <ScrollView
            className="flex-1 p-3.5"
            contentContainerStyle={{ gap: 14, paddingBottom: 60 }}
            showsVerticalScrollIndicator={false}
          >
            {/* 1. Judul Dokumen */}
            <View className="gap-1.5">
              <Text className="text-xs font-black uppercase tracking-wider text-black">
                Judul Dokumen <Text className="text-red-500">*</Text>
              </Text>
              <View className="bg-white border-2 border-black rounded-xl px-3 py-2.5 border-b-[3px] border-r-[3px]">
                <TextInput
                  placeholder="Contoh: Surat Rekomendasi Magang FST..."
                  placeholderTextColor="#9ca3af"
                  value={title}
                  onChangeText={setTitle}
                  className="text-xs font-bold text-black p-0"
                />
              </View>
            </View>

            {/* 2. Upload Dokumen PDF */}
            <View className="gap-1.5">
              <Text className="text-xs font-black uppercase tracking-wider text-black">
                File Dokumen PDF <Text className="text-red-500">*</Text>
              </Text>
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={handlePickDocument}
                className={`p-3.5 border-2 rounded-xl border-b-[3px] border-r-[3px] flex-row items-center justify-between ${
                  selectedPdf ? 'bg-[#c1ff72] border-black' : 'bg-white border-dashed border-black'
                }`}
              >
                <View className="flex-row items-center gap-2.5 flex-1 mr-2">
                  <View className="w-9 h-9 rounded-lg bg-black items-center justify-center">
                    <Feather name="file-text" size={18} color="#fff" />
                  </View>
                  <View className="flex-1">
                    <Text className="text-xs font-black text-black" numberOfLines={1}>
                      {selectedPdf ? selectedPdf.name : 'Pilih File PDF'}
                    </Text>
                    <Text className="text-[10px] font-bold text-black/60">
                      {selectedPdf ? 'Ketuk untuk mengganti file' : 'Format PDF maksimal 10MB'}
                    </Text>
                  </View>
                </View>
                <Feather
                  name={selectedPdf ? 'check' : 'chevron-right'}
                  size={18}
                  color="#000"
                />
              </TouchableOpacity>
            </View>

            {/* 3. Jenis Alur */}
            <DocumentFlowSelector selected={flowType} onChange={setFlowType} />

            {/* 4A. Alur: Tanda Tangani Sendiri (direct) */}
            {flowType === 'direct' && (
              <>
                <DocumentStampTypeSelector
                  selected={stampType}
                  onChange={setStampType}
                />

                {stampType !== 'qr' && (
                  <DocumentWidthSlider
                    value={signatureWidth}
                    onChange={setSignatureWidth}
                  />
                )}

                {selectedPdf ? (
                  <DocumentPdfPlacer
                    pdfUri={selectedPdf.uri}
                    userTtdUrl={userTtdUrl}
                    signatureWidth={signatureWidth}
                    stampType={stampType}
                    placements={placements}
                    onPlacementsChange={setPlacements}
                  />
                ) : (
                  <View className="bg-white border-2 border-black rounded-xl p-4 border-b-[3px] border-r-[3px] items-center justify-center gap-2.5">
                    <View className="w-12 h-12 rounded-xl bg-slate-100 border border-black items-center justify-center">
                      <Feather name="file-text" size={24} color="#000" />
                    </View>
                    <Text className="text-xs font-black uppercase tracking-wider text-black text-center">
                      Posisi & Penempatan Tanda Tangan
                    </Text>
                    <Text className="text-[11px] font-medium text-black/60 text-center leading-4 px-2">
                      Pilih berkas dokumen PDF di atas terlebih dahulu untuk menampilkan pratinjau halaman dan mengatur posisi geser tanda tangan.
                    </Text>
                    <TouchableOpacity
                      activeOpacity={0.8}
                      onPress={handlePickDocument}
                      className="mt-1 px-4 py-2 bg-[#ffde59] border border-black rounded-xl flex-row items-center gap-2"
                    >
                      <Feather name="upload-cloud" size={14} color="#000" />
                      <Text className="text-xs font-black uppercase text-black">
                        Pilih File PDF Sekarang
                      </Text>
                    </TouchableOpacity>
                  </View>
                )}
              </>
            )}

            {/* 4B. Alur: Minta TTD Orang Lain (request) */}
            {flowType === 'request' && (
              <DocumentSignerPicker
                options={signerOptions}
                selected={targetSignerIds}
                onChange={setTargetSignerIds}
              />
            )}

            {/* Submit Button */}
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={handleSubmit}
              disabled={submitting}
              className="mt-2 bg-black border-2 border-black rounded-xl py-3.5 px-4 border-b-[3px] border-r-[3px] flex-row items-center justify-center gap-2"
            >
              {submitting ? (
                <ActivityIndicator size="small" color="#fff" />
              ) : (
                <>
                  <Feather name="check" size={18} color="#fff" />
                  <Text className="text-xs font-black uppercase text-white tracking-wider">
                    {flowType === 'direct'
                      ? 'Simpan & Bubuhkan Tanda Tangan'
                      : 'Kirim Permintaan Tanda Tangan'}
                  </Text>
                </>
              )}
            </TouchableOpacity>
          </ScrollView>
        )}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
