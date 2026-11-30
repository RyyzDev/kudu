import React from 'react';
import { View, Text, TouchableOpacity, SafeAreaView, Platform, Linking, ScrollView, Alert } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import * as SecureStore from 'expo-secure-store';
import { Feather } from '@expo/vector-icons';

const SUGGESTION_MAILTO = `mailto:fachriakbarkutubi@gmail.com?subject=${encodeURIComponent(
  'Request Fitur New/Update'
)}`;

const services = [
  {
    id: 'akademik',
    label: 'Akademik',
    subtitle: 'e-semesta',
    icon: 'book-open' as const,
    bg: '#ffde59',
  },
  {
    id: 'lms',
    label: 'LMS Moodle',
    subtitle: 'Kuliah & Tugas',
    icon: 'check-square' as const,
    bg: '#70d6ff',
    href: '/lms',
  },
  {
    id: 'eletter',
    label: 'E-Letter',
    subtitle: 'Surat Digital',
    icon: 'mail' as const,
    bg: '#c1ff72',
    href: '/eletter',
  },
  {
    id: 'layanan-fst',
    label: 'Layanan FST',
    subtitle: 'Fakultas Saintek',
    icon: 'cpu' as const,
    bg: '#ff914d',
    href: '/layanan-fst',
  },
];

export default function HomeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const handleAkademikPress = async () => {
    const nim =
      (await SecureStore.getItemAsync('akademik_nim')) || (await SecureStore.getItemAsync('nim'));
    const phpSessId =
      (await SecureStore.getItemAsync('akademik_phpSessId')) || (await SecureStore.getItemAsync('phpSessId'));
    
    // Jika sudah pernah login, langsung ke dashboard Akademik (Venus UI)
    if (nim && phpSessId) {
      router.push('/akademik' as any);
    } else {
      // Jika belum login, arahkan ke halaman Login sesuai OS
      router.push(Platform.OS === 'android' ? '/android/login' : '/ios/login' as any);
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-[#f4f4f0]">
      {/* Header */}
      <View className="px-6 pt-16 pb-4 flex-row items-center justify-between border-b-2 border-black bg-white">
        <View>
          <Text className="text-4xl font-black text-black uppercase tracking-widest">KUDU - KUliah DUlu</Text>
          <Text className="text-xs font-bold text-black uppercase tracking-wider bg-[#ffde59] px-2 mt-1 self-start border border-black">
            biar ga cape pindah pindah web
          </Text>
        </View>
      </View>

      <ScrollView className="flex-1" contentContainerStyle={{ paddingBottom: 16 }} showsVerticalScrollIndicator={false}>
        {/* Grid Tombol Layanan */}
        <View className="px-6 pt-6 gap-4">
          {services.map(svc => (
            <TouchableOpacity
              key={svc.id}
              className="flex-row items-center gap-4 rounded-2xl border-2 border-black border-b-[6px] border-r-[6px] p-5"
              style={{ backgroundColor: svc.bg }}
              onPress={() => {
                if (svc.id === 'akademik') handleAkademikPress();
                else router.push(svc.href as any);
              }}
              activeOpacity={0.8}
            >
              <View className="w-12 h-12 rounded-full bg-black items-center justify-center">
                <Feather name={svc.icon} size={24} color="white" />
              </View>
              <View className="flex-1">
                <Text className="text-xl font-black text-black uppercase tracking-wider">{svc.label}</Text>
                <Text className="text-xs font-bold text-black/70 mt-0.5">{svc.subtitle}</Text>
              </View>
              <Feather name="arrow-right" size={22} color="black" />
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>

      {/* Credits pinned at bottom above Android navigation bar */}
      <View
        className="px-6 pt-3 items-center gap-2.5 bg-[#f4f4f0]"
        style={{ paddingBottom: insets.bottom + 12 }}
      >
        {/* Traktir Kopi (70%) + Kotak Saran (30%) */}
        <View className="flex-row items-stretch gap-2.5 w-full">
          <TouchableOpacity
            onPress={() => Linking.openURL('https://trakteer.id/kyuka_ku/tip')}
            style={{ flex: 7 }}
            className="flex-row items-center justify-center gap-2 bg-[#ff914d] border-2 border-black px-3 py-3 rounded-xl border-b-[4px] border-r-[4px]"
            activeOpacity={0.8}
          >
            <Text className="text-base">☕</Text>
            <View className="flex-shrink">
              <Text className="font-black text-black uppercase tracking-wider text-xs" numberOfLines={1}>
                Traktir Kopi
              </Text>
              <Text className="font-bold text-black/65 text-[10px]" numberOfLines={1}>
                untuk experience lebih baik
              </Text>
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() =>
              Linking.openURL(SUGGESTION_MAILTO).catch(() => {
                Alert.alert(
                  'Aplikasi Email Tidak Ditemukan',
                  'Kirim saran ke fachriakbarkutubi@gmail.com dengan subject "Request Fitur New/Update".'
                );
              })
            }
            style={{ flex: 3 }}
            className="items-center justify-center bg-[#70d6ff] border-2 border-black px-1.5 py-2.5 rounded-xl border-b-[4px] border-r-[4px]"
            activeOpacity={0.8}
          >
            <Feather name="mail" size={16} color="#000" />
            <Text
              className="font-black text-black uppercase text-[10px] mt-0.5 text-center"
              numberOfLines={1}
              adjustsFontSizeToFit
            >
              Kotak Saran
            </Text>
          </TouchableOpacity>
        </View>

        {/* Created by */}
        <TouchableOpacity
          onPress={() => Linking.openURL('https://github.com/RyyzDev/')}
          activeOpacity={0.7}
          className="flex-row items-center gap-1.5"
        >
          <Feather name="github" size={14} color="#555" />
          <Text className="text-xs font-bold text-black/50">created by </Text>
          <Text className="text-xs font-black text-black underline">RyyzDev</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}
