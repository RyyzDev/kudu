import React from 'react';
import { View, Text, TouchableOpacity, ScrollView, Image, Alert, Linking } from 'react-native';
import { useRouter } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { SosmedUserProfile } from '../../services/layananFst/layananFstTypes';

interface LayananFstMenuTabProps {
  currentUser?: SosmedUserProfile;
  onLogout: () => void;
  contentPaddingBottom: number;
}

export function LayananFstMenuTab({
  currentUser,
  onLogout,
  contentPaddingBottom,
}: LayananFstMenuTabProps) {
  const router = useRouter();

  const serviceItems = [
    {
      icon: 'file-text',
      title: 'Pembubuhan TTD',
      badge: 'Surat & TTD',
      badgeColor: '#c1ff72',
      desc: 'Verifikasi integritas dokumen dan tanda tangan digital QR Code fakultas.',
      url: 'https://layanan-fst.uinjakarta.id/document-integrity',
      nativeRoute: '/layanan-fst-ttd',
    },
    {
      icon: 'award',
      title: 'Kegiatan Luar',
      badge: 'Kemahasiswaan',
      badgeColor: '#ffde59',
      desc: 'Pengajuan & pelaporan magang, MBKM, dan kegiatan eksternal mahasiswa.',
      url: 'https://layanan-fst.uinjakarta.id/pages/kegiatan-luar',
    },
    {
      icon: 'settings',
      title: 'Pengaturan Akun',
      badge: 'Akun & Profil',
      badgeColor: '#93c5fd',
      desc: 'Ubah profil, kata sandi, face authentication, dan preferensi akun.',
      url: 'https://layanan-fst.uinjakarta.id/setting',
    },
    {
      icon: 'check-square',
      title: 'Cek Similarity Proposal',
      badge: 'Daftar Ujian',
      badgeColor: '#fca5a5',
      desc: 'Cek plagiarisme Turnitin untuk proposal skripsi sebelum seminar.',
      url: 'https://layanan-fst.uinjakarta.id/pages/seminar_proposal/daftar/similarity-check',
    },
    {
      icon: 'calendar',
      title: 'Jadwal Ruang & Seminar',
      badge: 'Jadwal',
      badgeColor: '#e9d5ff',
      desc: 'Informasi penggunaan ruang lab, kelas, dan jadwal sidang tugas akhir.',
      url: 'https://layanan-fst.uinjakarta.id/pages/jadwal-ruang',
    },
    {
      icon: 'book-open',
      title: 'Bimbingan Skripsi',
      badge: 'Monitoring',
      badgeColor: '#fed7aa',
      desc: 'Monitoring logbook bimbingan tugas akhir dengan dosen pembimbing.',
      url: 'https://layanan-fst.uinjakarta.id/pages/monitoring/bimbingan_skripsi',
    },
  ];

  return (
    <ScrollView
      className="flex-1 p-3"
      contentContainerStyle={{ paddingBottom: contentPaddingBottom }}
      showsVerticalScrollIndicator={false}
    >
      {/* User Profile Card */}
      {currentUser ? (
        <View className="bg-white border-2 border-black rounded-xl p-3.5 mb-3 border-b-[3px] border-r-[3px] flex-row items-center gap-3">
          <Image
            source={{ uri: currentUser.avatar }}
            className="w-12 h-12 rounded-full border-2 border-black bg-slate-200"
          />
          <View className="flex-1">
            <Text className="font-black text-black text-sm" numberOfLines={1}>
              {currentUser.name}
            </Text>
            <Text className="text-black/60 text-xs font-bold" numberOfLines={1}>
              {currentUser.username} • {currentUser.prodi}
            </Text>
            <View className="flex-row items-center gap-2 mt-1">
              <Text className="text-xs font-black text-black">
                {currentUser.postsCount} <Text className="text-black/50 font-normal">Post</Text>
              </Text>
              <Text className="text-xs text-black/30">•</Text>
              <Text className="text-xs font-black text-black">
                {currentUser.followersCount} <Text className="text-black/50 font-normal">Pengikut</Text>
              </Text>
            </View>
          </View>
        </View>
      ) : null}

      {/* Section Title */}
      <View className="flex-row items-center justify-between mb-2.5 px-1">
        <Text className="font-black text-black uppercase tracking-wider text-xs">
          Layanan Akademik & Administrasi FST
        </Text>
        <Text className="text-black/40 text-[10px] font-bold uppercase">
          {serviceItems.length} Layanan
        </Text>
      </View>

      {/* Service Cards Grid */}
      <View className="gap-2.5">
        {serviceItems.map((svc, idx) => (
          <TouchableOpacity
            key={idx}
            activeOpacity={0.8}
            onPress={() => {
              if (svc.nativeRoute) {
                router.push(svc.nativeRoute as any);
                return;
              }
              Alert.alert(
                svc.title,
                `${svc.desc}\n\nBuka halaman web ${svc.url}?`,
                [
                  { text: 'Batal', style: 'cancel' },
                  { text: 'Buka Web', onPress: () => Linking.openURL(svc.url) },
                ]
              );
            }}
            className="bg-white border-2 border-black rounded-xl p-3.5 border-b-[3px] border-r-[3px]"
          >
            <View className="flex-row items-start justify-between">
              <View className="flex-row items-center gap-2.5 flex-1">
                <View className="w-9 h-9 rounded-lg bg-black items-center justify-center">
                  <Feather name={svc.icon as any} size={18} color="white" />
                </View>
                <View className="flex-1">
                  <View
                    style={{ backgroundColor: svc.badgeColor }}
                    className="border border-black px-1.5 py-0.2 rounded self-start mb-1"
                  >
                    <Text className="text-[9px] font-black uppercase text-black">{svc.badge}</Text>
                  </View>
                  <Text className="font-black text-black text-sm">{svc.title}</Text>
                </View>
              </View>
              <Feather name={svc.nativeRoute ? "arrow-right" : "arrow-up-right"} size={18} color="#000" />
            </View>
            <Text className="text-black/60 text-xs font-medium mt-2 leading-4">{svc.desc}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Logout Card */}
      <TouchableOpacity
        onPress={onLogout}
        activeOpacity={0.8}
        className="mt-4 bg-[#fee2e2] border-2 border-black rounded-xl p-3.5 border-b-[3px] border-r-[3px] flex-row items-center justify-center gap-2"
      >
        <Feather name="log-out" size={16} color="#dc2626" />
        <Text className="font-black text-sm text-[#dc2626] uppercase">
          Keluar dari Layanan FST
        </Text>
      </TouchableOpacity>
    </ScrollView>
  );
}
