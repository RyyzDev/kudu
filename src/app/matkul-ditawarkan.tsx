import React from 'react';
import { View, Text, TouchableOpacity, SafeAreaView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { MatkulDitawarkanContent } from '../components/akademik/MatkulDitawarkanTab';

export default function MatkulDitawarkanScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  return (
    <SafeAreaView className="flex-1 bg-[#f4f4f0]">
      {/* Header Bar */}
      <View className="px-4 pt-12 pb-3 flex-row items-center gap-3 border-b-2 border-black bg-white z-20">
        <TouchableOpacity
          onPress={() => router.back()}
          className="flex-row items-center justify-center border-2 border-black bg-white w-10 h-10 rounded-lg border-b-[4px] border-r-[4px]"
          activeOpacity={0.8}
        >
          <Feather name="arrow-left" size={20} color="black" />
        </TouchableOpacity>
        <View className="flex-1">
          <Text className="font-black text-black uppercase text-base" numberOfLines={1}>
            Matakuliah Ditawarkan
          </Text>
          <Text className="text-[11px] font-bold text-black/60 uppercase">
            Informasi Kelas Semester Aktif
          </Text>
        </View>
      </View>

      <MatkulDitawarkanContent />

      {/* Floating Button: Agentic AI War KRS */}
      <TouchableOpacity
        onPress={() => router.push('/agentic-war-krs' as any)}
        activeOpacity={0.85}
        style={{
          position: 'absolute',
          right: 16,
          bottom: Math.max(insets.bottom, 12) + 14,
          zIndex: 30,
          elevation: 10,
        }}
        className="flex-row items-center gap-2 bg-[#1a1a2e] border-2 border-black border-b-[5px] border-r-[5px] rounded-2xl px-4 py-3"
      >
        <View className="w-6 h-6 rounded-full bg-[#ffde59] border border-black items-center justify-center">
          <Feather name="zap" size={13} color="#000" />
        </View>
        <Text className="font-black text-[#ffde59] text-xs uppercase tracking-wider">
          Agentic AI War KRS
        </Text>
      </TouchableOpacity>
    </SafeAreaView>
  );
}
