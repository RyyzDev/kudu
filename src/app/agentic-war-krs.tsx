import React from 'react';
import { View, Text, TouchableOpacity, SafeAreaView, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { PoliceLineOverlay } from '../components/ui/PoliceLineOverlay';

const PREVIEW_FEATURES = [
  {
    icon: 'zap' as const,
    bg: '#ffde59',
    title: 'Auto-Snipe Kelas Real-Time',
    desc: 'Antri & klaim kelas prioritas secara otomatis tepat saat portal KRS dibuka.',
  },
  {
    icon: 'calendar' as const,
    bg: '#70d6ff',
    title: 'Anti Bentrok Jadwal AI',
    desc: 'Susun kombinasi kelas & dosen terbaik tanpa tabrakan jam kuliah.',
  },
  {
    icon: 'shield' as const,
    bg: '#c1ff72',
    title: 'Fallback Kelas Cadangan',
    desc: 'Otomatis pindah ke kelas alternatif jika kuota utama penuh duluan.',
  },
];

export default function AgenticWarKrsScreen() {
  const router = useRouter();

  return (
    <SafeAreaView className="flex-1 bg-[#f4f4f0]">
      {/* Header Bar */}
      <View className="px-4 pt-12 pb-3 flex-row items-center gap-3 border-b-2 border-black bg-white z-30">
        <TouchableOpacity
          onPress={() => router.back()}
          className="flex-row items-center justify-center border-2 border-black bg-white w-10 h-10 rounded-lg border-b-[4px] border-r-[4px]"
          activeOpacity={0.8}
        >
          <Feather name="arrow-left" size={20} color="black" />
        </TouchableOpacity>
        <View className="flex-1">
          <Text className="font-black text-black uppercase text-base" numberOfLines={1}>
            Agentic AI War KRS
          </Text>
          <Text className="text-[11px] font-bold text-black/60 uppercase">
            Asisten Otomasi KRS e-Semesta
          </Text>
        </View>
      </View>

      {/* Body with Preview + PoliceLineOverlay */}
      <View className="flex-1 relative overflow-hidden">
        <ScrollView
          className="flex-1 p-4 opacity-55"
          contentContainerStyle={{ gap: 12, paddingBottom: 40 }}
          showsVerticalScrollIndicator={false}
          scrollEnabled={false}
        >
          {/* Mock Status Banner */}
          <View className="rounded-xl border-2 border-black bg-[#1a1a2e] border-b-[6px] border-r-[6px] p-4">
            <View className="flex-row items-center justify-between mb-2">
              <View className="flex-row items-center gap-2">
                <Feather name="cpu" size={18} color="#ffde59" />
                <Text className="font-black text-[#ffde59] text-sm uppercase">
                  KRS Agent Engine
                </Text>
              </View>
              <View className="bg-[#ff914d] border border-black px-2 py-0.5 rounded-full">
                <Text className="font-black text-black text-[10px] uppercase">Beta Lab</Text>
              </View>
            </View>
            <Text className="text-white/80 text-xs font-semibold leading-5">
              Pilih target matakuliah, tentukan preferensi dosen & jam kuliah, lalu biarkan AI
              menyiapkan strategi War KRS kamu.
            </Text>
          </View>

          {/* Mock Feature Cards */}
          {PREVIEW_FEATURES.map((feat, idx) => (
            <View
              key={idx}
              className="rounded-xl border-2 border-black bg-white border-b-[5px] border-r-[5px] p-4 flex-row items-center gap-3.5"
            >
              <View
                style={{ backgroundColor: feat.bg }}
                className="w-11 h-11 rounded-xl border-2 border-black items-center justify-center"
              >
                <Feather name={feat.icon} size={20} color="#000" />
              </View>
              <View className="flex-1">
                <Text className="font-black text-black text-sm">{feat.title}</Text>
                <Text className="text-xs font-medium text-black/65 mt-0.5 leading-4">
                  {feat.desc}
                </Text>
              </View>
            </View>
          ))}
        </ScrollView>

        <PoliceLineOverlay label="SEGERA HADIR" badgeText="AGENTIC AI WAR KRS" />
      </View>
    </SafeAreaView>
  );
}
