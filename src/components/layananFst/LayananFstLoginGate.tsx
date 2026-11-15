import React from 'react';
import { View, Text, TouchableOpacity, ScrollView } from 'react-native';
import { Feather } from '@expo/vector-icons';

interface LayananFstLoginGateProps {
  onLoginPress: () => void;
}

export function LayananFstLoginGate({ onLoginPress }: LayananFstLoginGateProps) {
  return (
    <ScrollView
      className="flex-1 p-4"
      contentContainerStyle={{ alignItems: 'center', justifyContent: 'center', minHeight: '80%' }}
    >
      <View className="bg-white border-2 border-black rounded-2xl p-6 border-b-[5px] border-r-[5px] w-full max-w-sm items-center">
        <View className="w-16 h-16 rounded-full bg-[#ffde59] border-2 border-black items-center justify-center mb-4">
          <Feather name="shield" size={30} color="#000" />
        </View>

        <Text className="font-black text-black text-xl text-center uppercase tracking-tight">
          Layanan FST
        </Text>
        <Text className="text-black/60 text-xs font-semibold text-center mt-1.5 leading-5">
          Silakan login akun Layanan FST UIN Jakarta Anda untuk mengakses fitur Threads, Marketplace, Chat, dan layanan administrasi akademik.
        </Text>

        <TouchableOpacity
          onPress={onLoginPress}
          className="w-full bg-[#c1ff72] border-2 border-black py-3 rounded-xl flex-row items-center justify-center gap-2 border-b-[4px] border-r-[4px]"
          activeOpacity={0.8}
        >
          <Feather name="log-in" size={16} color="black" />
          <Text className="text-black font-black text-sm uppercase tracking-wider">
            Masuk Sekarang
          </Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}
