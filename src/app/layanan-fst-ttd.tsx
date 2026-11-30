import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ActivityIndicator,
  FlatList,
  RefreshControl,
  Alert,
  Modal,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { BackButton } from '../components/ui/BackButton';
import {
  DocumentFilterTabs,
  DocumentListCard,
  DocumentVerifyForm,
} from '../components/layananFst/documentIntegrity';
import {
  fetchDocumentList,
  submitRejectDocument,
  submitVerifyPdf,
  invalidateDocumentCache,
} from '../services/layananFst/layananFstDocumentService';
import {
  DocumentFilter,
  DocumentListItem,
} from '../services/layananFst/layananFstDocumentTypes';

export default function LayananFstTtdScreen() {
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [documents, setDocuments] = useState<DocumentListItem[]>([]);
  const [activeFilter, setActiveFilter] = useState<DocumentFilter>('all');
  const [filterCounts, setFilterCounts] = useState<Record<DocumentFilter, number>>({
    all: 0,
    need_my_sign: 0,
    unsigned: 0,
    complete: 0,
  });
  const [csrfToken, setCsrfToken] = useState('');
  const [showVerifyModal, setShowVerifyModal] = useState(false);

  const loadDocuments = useCallback(async (force = false) => {
    try {
      if (force) {
        invalidateDocumentCache();
      }
      const data = await fetchDocumentList(force);
      setDocuments(data.documents);
      setFilterCounts(data.filterCounts);
      setCsrfToken(data.csrfToken);
    } catch (err: any) {
      Alert.alert('Gagal Memuat', err?.message || 'Tidak dapat memuat daftar dokumen.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadDocuments(false);
  }, [loadDocuments]);

  const onRefresh = () => {
    setRefreshing(true);
    loadDocuments(true);
  };

  // Filtered documents
  const filteredDocs = documents.filter(doc => {
    if (activeFilter === 'all') return true;
    if (activeFilter === 'complete') return doc.statusType === 'complete';
    if (activeFilter === 'unsigned') return doc.statusType === 'unsigned';
    if (activeFilter === 'need_my_sign') return doc.filterCategory === 'need_my_sign';
    return true;
  });

  const handleReject = (doc: DocumentListItem) => {
    Alert.alert(
      'Tolak Dokumen',
      `Apakah Anda yakin ingin menolak dokumen "${doc.title}"?`,
      [
        { text: 'Batal', style: 'cancel' },
        {
          text: 'Ya, Tolak',
          style: 'destructive',
          onPress: async () => {
            try {
              await submitRejectDocument(doc.uuid, csrfToken);
              Alert.alert('Berhasil', 'Dokumen berhasil ditolak.');
              loadDocuments(true);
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
        <View className="flex-row items-center gap-3">
          <BackButton onPress={() => router.back()} size="md" />
          <View>
            <Text className="font-black text-black text-base">Pembubuhan TTD</Text>
            <Text className="text-[10px] font-bold text-black/50">
              Integritas & Tanda Tangan Dokumen FST
            </Text>
          </View>
        </View>

        <TouchableOpacity
          onPress={() => loadDocuments(true)}
          className="w-10 h-10 rounded-lg border-2 border-black bg-white border-b-[3px] border-r-[3px] items-center justify-center active:translate-y-0.5"
          activeOpacity={0.8}
        >
          <Feather name="rotate-cw" size={18} color="#000" />
        </TouchableOpacity>
      </View>

      {/* Top Action Buttons: Upload & Verify */}
      <View className="flex-row gap-2.5 p-3 bg-white border-b-2 border-black">
        <TouchableOpacity
          activeOpacity={0.8}
          onPress={() => router.push('/layanan-fst-ttd-create' as any)}
          className="flex-1 bg-[#ffde59] border-2 border-black rounded-xl py-2.5 px-3 border-b-[3px] border-r-[3px] flex-row items-center justify-center gap-2"
        >
          <Feather name="upload" size={16} color="#000" />
          <Text className="text-xs font-black uppercase text-black">
            Upload Dokumen
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          activeOpacity={0.8}
          onPress={() => setShowVerifyModal(true)}
          className="flex-1 bg-[#c1ff72] border-2 border-black rounded-xl py-2.5 px-3 border-b-[3px] border-r-[3px] flex-row items-center justify-center gap-2"
        >
          <Feather name="shield" size={16} color="#000" />
          <Text className="text-xs font-black uppercase text-black">
            Verifikasi PDF
          </Text>
        </TouchableOpacity>
      </View>

      {/* Filter Tabs */}
      <DocumentFilterTabs
        activeFilter={activeFilter}
        counts={filterCounts}
        onFilterChange={setActiveFilter}
      />

      {/* Content List */}
      {loading ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color="#000" />
          <Text className="text-xs font-bold text-black/60 mt-3">
            Memuat Dokumen Integritas...
          </Text>
        </View>
      ) : (
        <FlatList
          data={filteredDocs}
          keyExtractor={item => item.uuid}
          contentContainerStyle={{ padding: 12, paddingBottom: 40 }}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              colors={['#000']}
            />
          }
          renderItem={({ item }) => (
            <DocumentListCard
              item={item}
              onPress={() =>
                router.push({
                  pathname: '/layanan-fst-ttd-detail' as any,
                  params: { uuid: item.uuid },
                })
              }
              onReject={() => handleReject(item)}
            />
          )}
          ListEmptyComponent={
            <View className="bg-white border-2 border-black rounded-xl p-6 border-b-[3px] border-r-[3px] items-center justify-center mt-4">
              <View className="w-12 h-12 rounded-full bg-slate-100 border border-black items-center justify-center mb-3">
                <Feather name="inbox" size={24} color="#6b7280" />
              </View>
              <Text className="font-black text-black text-sm mb-1">
                Tidak Ada Dokumen
              </Text>
              <Text className="text-xs font-medium text-black/60 text-center">
                Belum ada dokumen pada kategori ini.
              </Text>
            </View>
          }
        />
      )}

      {/* Modal Verifikasi PDF */}
      <Modal
        visible={showVerifyModal}
        animationType="slide"
        transparent
        onRequestClose={() => setShowVerifyModal(false)}
      >
        <View className="flex-1 bg-black/50 justify-end">
          <View className="bg-[#f4f4f0] border-t-2 border-black rounded-t-2xl p-4 max-h-[85%]">
            <View className="flex-row items-center justify-between pb-3 mb-2 border-b border-black/10">
              <Text className="font-black text-black text-sm uppercase">
                Verifikasi Integritas Dokumen
              </Text>
              <TouchableOpacity
                onPress={() => setShowVerifyModal(false)}
                className="w-8 h-8 rounded-full border border-black bg-white items-center justify-center"
              >
                <Feather name="x" size={16} color="#000" />
              </TouchableOpacity>
            </View>

            <DocumentVerifyForm
              onVerify={async (uri, name) => {
                return await submitVerifyPdf(uri, name, csrfToken);
              }}
            />
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}
