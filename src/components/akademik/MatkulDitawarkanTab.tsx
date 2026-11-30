import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  FlatList,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  Alert,
  RefreshControl,
  Modal,
} from 'react-native';
import * as SecureStore from 'expo-secure-store';
import { Feather } from '@expo/vector-icons';
import {
  getMatkulDitawarkan,
  getDetailKelasMatkul,
  MatkulDitawarkanResult,
  MatkulDitawarkanItem,
  KelasDetailResult,
} from '../../services/akademik/matkulDitawarkanService';

type SifatFilter = 'ALL' | 'W' | 'P';

export function MatkulDitawarkanContent() {
  const [loading, setLoading] = useState(true);
  const [switchingProdi, setSwitchingProdi] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [data, setData] = useState<MatkulDitawarkanResult | null>(null);
  const [activeProdiId, setActiveProdiId] = useState<string>('');

  // Filters & Accordion
  const [searchQuery, setSearchQuery] = useState('');
  const [sifatFilter, setSifatFilter] = useState<SifatFilter>('ALL');
  const [expandedSemesters, setExpandedSemesters] = useState<Record<string, boolean>>({});

  // Prodi Picker Modal
  const [showProdiModal, setShowProdiModal] = useState(false);
  const [prodiSearch, setProdiSearch] = useState('');

  // Detail Kelas Modal
  const [selectedItem, setSelectedItem] = useState<MatkulDitawarkanItem | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [kelasDetail, setKelasDetail] = useState<KelasDetailResult | null>(null);
  const [detailError, setDetailError] = useState<string | null>(null);

  const loadMatkul = useCallback(
    async (prodiId?: string, opts?: { isRefresh?: boolean; isProdiSwitch?: boolean }) => {
      if (opts?.isRefresh) setRefreshing(true);
      else if (opts?.isProdiSwitch) setSwitchingProdi(true);
      else setLoading(true);

      try {
        const phpSessId =
          (await SecureStore.getItemAsync('akademik_phpSessId')) ||
          (await SecureStore.getItemAsync('phpSessId'));
        if (!phpSessId) throw new Error('Sesi tidak ditemukan.');

        const result = await getMatkulDitawarkan(prodiId || undefined, !!opts?.isRefresh);
        setData(result);
        setActiveProdiId(result.selectedProdiId);

        if (result.packages.length > 0) {
          setExpandedSemesters({ [result.packages[0].semesterKey]: true });
        } else {
          setExpandedSemesters({});
        }
      } catch (e: any) {
        Alert.alert('Gagal', e?.message || 'Tidak dapat memuat matakuliah ditawarkan.');
      } finally {
        setLoading(false);
        setSwitchingProdi(false);
        setRefreshing(false);
      }
    },
    []
  );

  useEffect(() => {
    loadMatkul();
  }, [loadMatkul]);

  const handleSelectProdi = (prodiId: string) => {
    setShowProdiModal(false);
    setProdiSearch('');
    if (prodiId === activeProdiId) return;
    loadMatkul(prodiId, { isProdiSwitch: true });
  };

  const toggleSemester = (semesterKey: string) => {
    setExpandedSemesters(prev => ({ ...prev, [semesterKey]: !prev[semesterKey] }));
  };

  const handleOpenKelasDetail = async (item: MatkulDitawarkanItem) => {
    if (!item.detailUrl) return;
    setSelectedItem(item);
    setKelasDetail(null);
    setDetailError(null);
    setDetailLoading(true);

    try {
      const res = await getDetailKelasMatkul(item.detailUrl);
      setKelasDetail(res);
    } catch (e: any) {
      setDetailError(e?.message || 'Gagal memuat detail kelas.');
    } finally {
      setDetailLoading(false);
    }
  };

  const isFiltering = searchQuery.trim().length > 0 || sifatFilter !== 'ALL';

  const filteredPackages = useMemo(() => {
    if (!data) return [];
    const q = searchQuery.trim().toLowerCase();

    return data.packages
      .map(pkg => {
        const items = pkg.items.filter(item => {
          if (sifatFilter !== 'ALL' && item.sifat !== sifatFilter) return false;
          if (!q) return true;
          return (
            item.matakuliah.toLowerCase().includes(q) ||
            item.kode.toLowerCase().includes(q) ||
            item.dosen.toLowerCase().includes(q) ||
            item.kelas.toLowerCase().includes(q)
          );
        });
        return { ...pkg, items };
      })
      .filter(pkg => pkg.items.length > 0);
  }, [data, searchQuery, sifatFilter]);

  const filteredProdiOptions = useMemo(() => {
    if (!data) return [];
    const q = prodiSearch.trim().toLowerCase();
    if (!q) return data.prodiOptions;
    return data.prodiOptions.filter(p => p.label.toLowerCase().includes(q));
  }, [data, prodiSearch]);

  if (loading) {
    return (
      <View className="flex-1 items-center justify-center py-20">
        <ActivityIndicator size="large" color="#1a1a2e" />
        <Text className="mt-4 font-bold text-black">Memuat Matakuliah Ditawarkan...</Text>
      </View>
    );
  }

  return (
    <View className="flex-1">
      <ScrollView
        className="flex-1"
        contentContainerStyle={{ padding: 16, paddingBottom: 96, gap: 12 }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => loadMatkul(activeProdiId || undefined, { isRefresh: true })}
            tintColor="#ff914d"
            colors={['#ff914d', '#1a1a2e']}
          />
        }
      >
        {/* Header Card: Semester Aktif + Picker Prodi */}
        <View className="rounded-xl border-2 border-black bg-[#1a1a2e] border-b-[6px] border-r-[6px] p-4">
          <View className="flex-row items-center justify-between mb-2">
            <Text className="text-[#ffde59] font-black text-xs uppercase tracking-wider">
              {data?.semesterAktif || 'Semester Aktif'}
            </Text>
            <View className="bg-[#c1ff72] border border-black px-2 py-0.5 rounded-full">
              <Text className="font-black text-black text-[10px]">
                {data?.totalClasses || 0} Kelas
              </Text>
            </View>
          </View>

          <Text className="text-white/70 text-[11px] font-bold mb-1.5">Program Studi</Text>
          <TouchableOpacity
            onPress={() => setShowProdiModal(true)}
            activeOpacity={0.8}
            className="flex-row items-center justify-between bg-white border-2 border-black rounded-lg px-3 py-2.5"
          >
            <Text className="font-black text-black text-xs flex-1 pr-2" numberOfLines={1}>
              {data?.selectedProdiLabel || 'Pilih Program Studi'}
            </Text>
            <Feather name="chevron-down" size={16} color="#000" />
          </TouchableOpacity>
        </View>

        {/* Search & Filter Sifat (W/P) */}
        <View className="gap-2">
          <View className="flex-row items-center bg-white border-2 border-black rounded-xl px-3 py-2 border-b-[4px] border-r-[4px]">
            <Feather name="search" size={16} color="#555" />
            <TextInput
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholder="Cari matkul, kode, dosen, kelas..."
              placeholderTextColor="#888"
              className="flex-1 ml-2 text-xs font-bold text-black py-1"
            />
            {searchQuery.length > 0 && (
              <TouchableOpacity onPress={() => setSearchQuery('')} className="p-1">
                <Feather name="x" size={16} color="#000" />
              </TouchableOpacity>
            )}
          </View>

          <View className="flex-row gap-2">
            {(
              [
                { key: 'ALL', label: 'Semua' },
                { key: 'W', label: 'Wajib (W)' },
                { key: 'P', label: 'Pilihan (P)' },
              ] as const
            ).map(tab => {
              const active = sifatFilter === tab.key;
              return (
                <TouchableOpacity
                  key={tab.key}
                  onPress={() => setSifatFilter(tab.key)}
                  activeOpacity={0.8}
                  className={`px-3 py-1.5 rounded-lg border-2 border-black ${
                    active ? 'bg-[#ff914d]' : 'bg-white'
                  }`}
                >
                  <Text className="font-black text-[11px] text-black uppercase">{tab.label}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* Paket Semester Accordion List */}
        {switchingProdi ? (
          <View className="items-center py-16">
            <ActivityIndicator size="large" color="#1a1a2e" />
            <Text className="mt-3 font-bold text-black text-xs">Mengambil daftar matakuliah...</Text>
          </View>
        ) : filteredPackages.length === 0 ? (
          <View className="items-center py-16 bg-white border-2 border-black rounded-xl border-b-[4px] border-r-[4px]">
            <Feather name="inbox" size={36} color="#999" />
            <Text className="text-black/60 font-black text-sm mt-3">
              Matakuliah tidak ditemukan
            </Text>
          </View>
        ) : (
          filteredPackages.map(pkg => {
            const isExpanded = isFiltering || !!expandedSemesters[pkg.semesterKey];
            return (
              <View key={pkg.semesterKey} className="gap-2.5">
                <TouchableOpacity
                  onPress={() => toggleSemester(pkg.semesterKey)}
                  activeOpacity={0.8}
                  className="flex-row items-center justify-between bg-[#ffde59] border-2 border-black rounded-xl px-4 py-3 border-b-[4px] border-r-[4px]"
                >
                  <View className="flex-row items-center gap-2 flex-1">
                    <Feather name="layers" size={15} color="#000" />
                    <Text className="font-black text-black text-sm uppercase">{pkg.label}</Text>
                    <View className="bg-black px-2 py-0.5 rounded-full">
                      <Text className="text-[#ffde59] font-black text-[10px]">
                        {pkg.items.length}
                      </Text>
                    </View>
                  </View>
                  <Feather name={isExpanded ? 'chevron-up' : 'chevron-down'} size={18} color="#000" />
                </TouchableOpacity>

                {isExpanded && (
                  <View className="gap-2.5">
                    {pkg.items.map(item => (
                      <View
                        key={`${pkg.semesterKey}-${item.no}-${item.kode}-${item.kelas}`}
                        className="rounded-xl border-2 border-black bg-white border-b-[5px] border-r-[5px] p-3.5"
                      >
                        <View className="flex-row justify-between items-start gap-2 mb-1.5">
                          <Text className="font-black text-black text-sm flex-1" numberOfLines={2}>
                            {item.matakuliah}
                          </Text>
                          <View className="flex-row items-center gap-1">
                            <View
                              className={`border border-black px-2 py-0.5 rounded-full ${
                                item.sifat === 'P' ? 'bg-[#70d6ff]' : 'bg-[#c1ff72]'
                              }`}
                            >
                              <Text className="font-black text-black text-[10px]">
                                {item.sifat || '-'}
                              </Text>
                            </View>
                            <View className="bg-[#ffde59] border border-black px-2 py-0.5 rounded-full">
                              <Text className="font-black text-black text-[10px]">
                                {item.sks} SKS
                              </Text>
                            </View>
                          </View>
                        </View>

                        <View className="flex-row items-center gap-2 mb-2">
                          <Text className="text-xs font-bold text-black/60">{item.kode}</Text>
                          <Text className="text-xs text-black/40">•</Text>
                          <Text className="text-xs font-bold text-black/60">
                            Kuota {item.kuota}
                          </Text>
                        </View>

                        <View className="pt-2 border-t border-black/10 flex-row items-center justify-between gap-2">
                          <View className="flex-row items-center gap-1.5 flex-1">
                            <Feather name="user" size={12} color="#555" />
                            <Text className="text-xs font-semibold text-black/75 flex-1" numberOfLines={2}>
                              {item.dosen || '-'}
                            </Text>
                          </View>

                          <TouchableOpacity
                            onPress={() => handleOpenKelasDetail(item)}
                            disabled={!item.detailUrl}
                            activeOpacity={0.8}
                            className="flex-row items-center gap-1 bg-[#1a1a2e] border-2 border-black px-2.5 py-1 rounded-lg"
                          >
                            <Text className="font-black text-[#ffde59] text-xs">{item.kelas}</Text>
                            {item.detailUrl && (
                              <Feather name="arrow-up-right" size={12} color="#ffde59" />
                            )}
                          </TouchableOpacity>
                        </View>
                      </View>
                    ))}
                  </View>
                )}
              </View>
            );
          })
        )}
      </ScrollView>

      {/* Modal Picker Program Studi */}
      <Modal
        visible={showProdiModal}
        animationType="slide"
        transparent
        onRequestClose={() => setShowProdiModal(false)}
      >
        <View className="flex-1 bg-black/50 justify-end">
          <View className="bg-[#f4f4f0] border-t-4 border-black rounded-t-2xl p-4 h-[78%]">
            <View className="flex-row items-center justify-between pb-3 mb-3 border-b-2 border-black/15">
              <Text className="font-black text-black text-base uppercase">
                Pilih Program Studi
              </Text>
              <TouchableOpacity
                onPress={() => setShowProdiModal(false)}
                className="w-9 h-9 rounded-lg border-2 border-black bg-white items-center justify-center"
              >
                <Feather name="x" size={18} color="#000" />
              </TouchableOpacity>
            </View>

            <View className="flex-row items-center bg-white border-2 border-black rounded-xl px-3 py-2 mb-3">
              <Feather name="search" size={16} color="#555" />
              <TextInput
                value={prodiSearch}
                onChangeText={setProdiSearch}
                placeholder="Cari program studi..."
                placeholderTextColor="#888"
                className="flex-1 ml-2 text-xs font-bold text-black py-1"
              />
              {prodiSearch.length > 0 && (
                <TouchableOpacity onPress={() => setProdiSearch('')} className="p-1">
                  <Feather name="x" size={15} color="#000" />
                </TouchableOpacity>
              )}
            </View>

            <FlatList
              data={filteredProdiOptions}
              keyExtractor={item => item.value}
              contentContainerStyle={{ gap: 8, paddingBottom: 24 }}
              renderItem={({ item }) => {
                const isSelected = item.value === activeProdiId;
                return (
                  <TouchableOpacity
                    onPress={() => handleSelectProdi(item.value)}
                    activeOpacity={0.8}
                    className={`p-3 rounded-xl border-2 border-black flex-row items-center justify-between ${
                      isSelected ? 'bg-[#ffde59]' : 'bg-white'
                    }`}
                  >
                    <Text className="font-black text-black text-xs flex-1 pr-2">{item.label}</Text>
                    {isSelected && <Feather name="check" size={16} color="#000" />}
                  </TouchableOpacity>
                );
              }}
            />
          </View>
        </View>
      </Modal>

      {/* Modal Detail Kelas */}
      <Modal
        visible={!!selectedItem}
        animationType="slide"
        transparent
        onRequestClose={() => setSelectedItem(null)}
      >
        <View className="flex-1 bg-black/50 justify-end">
          <View className="bg-[#f4f4f0] border-t-4 border-black rounded-t-2xl p-4 max-h-[82%]">
            <View className="flex-row items-center justify-between pb-3 mb-3 border-b-2 border-black/15">
              <View className="flex-1 pr-3">
                <Text className="font-black text-black text-sm uppercase" numberOfLines={1}>
                  {selectedItem?.matakuliah || 'Detail Kelas'}
                </Text>
                <Text className="text-[11px] font-bold text-black/60">
                  Kelas {selectedItem?.kelas} • {selectedItem?.kode}
                </Text>
              </View>
              <TouchableOpacity
                onPress={() => setSelectedItem(null)}
                className="w-9 h-9 rounded-lg border-2 border-black bg-white items-center justify-center"
              >
                <Feather name="x" size={18} color="#000" />
              </TouchableOpacity>
            </View>

            {detailLoading ? (
              <View className="items-center py-12">
                <ActivityIndicator size="large" color="#1a1a2e" />
                <Text className="mt-3 text-xs font-bold text-black/60">Memuat detail kelas...</Text>
              </View>
            ) : detailError ? (
              <View className="items-center py-10 bg-white border-2 border-black rounded-xl p-4">
                <Feather name="alert-triangle" size={28} color="#dc2626" />
                <Text className="text-xs font-bold text-black/70 text-center mt-2">
                  {detailError}
                </Text>
              </View>
            ) : (
              <ScrollView
                showsVerticalScrollIndicator={false}
                contentContainerStyle={{ gap: 10, paddingBottom: 24 }}
              >
                {kelasDetail?.infoRows && kelasDetail.infoRows.length > 0 && (
                  <View className="bg-white border-2 border-black rounded-xl p-3.5 border-b-[4px] border-r-[4px] gap-2">
                    {kelasDetail.infoRows.map((row, idx) => (
                      <View
                        key={idx}
                        className={`flex-row justify-between gap-3 ${
                          idx > 0 ? 'pt-2 border-t border-black/10' : ''
                        }`}
                      >
                        <Text className="text-xs font-bold text-black/60 w-2/5">{row.label}</Text>
                        <Text className="text-xs font-black text-black flex-1 text-right">
                          {row.value || '-'}
                        </Text>
                      </View>
                    ))}
                  </View>
                )}

                {kelasDetail?.tables.map((tbl, tIdx) => (
                  <View
                    key={tIdx}
                    className="bg-white border-2 border-black rounded-xl p-3.5 border-b-[4px] border-r-[4px] gap-2"
                  >
                    {tbl.rows.map((cells, rIdx) => (
                      <View
                        key={rIdx}
                        className={`gap-1 ${rIdx > 0 ? 'pt-2 border-t border-black/10' : ''}`}
                      >
                        {cells.map((cell, cIdx) => (
                          <View key={cIdx} className="flex-row justify-between gap-2">
                            {tbl.headers[cIdx] ? (
                              <Text className="text-[11px] font-bold text-black/55">
                                {tbl.headers[cIdx]}
                              </Text>
                            ) : null}
                            <Text className="text-xs font-bold text-black flex-1 text-right">
                              {cell || '-'}
                            </Text>
                          </View>
                        ))}
                      </View>
                    ))}
                  </View>
                ))}

                {kelasDetail &&
                  kelasDetail.infoRows.length === 0 &&
                  kelasDetail.tables.length === 0 && (
                    <View className="bg-white border-2 border-black rounded-xl p-5 items-center">
                      <Text className="text-xs font-bold text-black/60">
                        Tidak ada detail tambahan untuk kelas ini.
                      </Text>
                    </View>
                  )}
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>
    </View>
  );
}
