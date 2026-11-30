import React, { useEffect, useState } from 'react';
import { View, Text, Modal, TouchableOpacity, Linking } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import { Feather } from '@expo/vector-icons';

const OPEN_COUNT_KEY = 'kudu_app_open_count';
const GITHUB_REPO_URL = 'https://github.com/RyyzDev/kudu';

let _countedThisLaunch = false;

export function GitHubStarModal() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (_countedThisLaunch) return;
    _countedThisLaunch = true;

    (async () => {
      try {
        const raw = await SecureStore.getItemAsync(OPEN_COUNT_KEY);
        const prev = raw ? parseInt(raw, 10) : 0;
        const next = (Number.isFinite(prev) && prev >= 0 ? prev : 0) + 1;
        await SecureStore.setItemAsync(OPEN_COUNT_KEY, String(next));
        if (next % 5 === 0) {
          setVisible(true);
        }
      } catch {
        // Ignore storage error
      }
    })();
  }, []);

  const handleStarPress = () => {
    setVisible(false);
    Linking.openURL(GITHUB_REPO_URL).catch(() => {});
  };

  if (!visible) return null;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={() => setVisible(false)}
    >
      <View className="flex-1 bg-black/55 items-center justify-center px-6">
        <View className="bg-white border-2 border-black rounded-2xl p-5 border-b-[6px] border-r-[6px] w-full max-w-sm">
          {/* Close button */}
          <TouchableOpacity
            onPress={() => setVisible(false)}
            activeOpacity={0.8}
            className="absolute top-3 right-3 w-8 h-8 rounded-lg border-2 border-black bg-[#f4f4f0] items-center justify-center"
          >
            <Feather name="x" size={16} color="#000" />
          </TouchableOpacity>

          {/* Clickable Star Icon */}
          <TouchableOpacity
            onPress={handleStarPress}
            activeOpacity={0.8}
            className="self-center w-16 h-16 rounded-2xl bg-[#ffde59] border-2 border-black border-b-[4px] border-r-[4px] items-center justify-center mt-1 mb-3"
          >
            <Feather name="star" size={32} color="#000" />
          </TouchableOpacity>

          {/* Prompt Text */}
          <Text className="text-lg font-black text-black text-center leading-6">
            plis kasih bintang untuk support gweh!
          </Text>
          <Text className="text-xs font-bold text-black/60 text-center mt-1.5">
            Klik bintang di bawah untuk mampir ke GitHub KUDU
          </Text>

          {/* Clickable 5-Star Row */}
          <TouchableOpacity
            onPress={handleStarPress}
            activeOpacity={0.8}
            className="flex-row items-center justify-center gap-2 my-4 py-2 px-3 bg-[#f4f4f0] rounded-xl border-2 border-black"
          >
            {[0, 1, 2, 3, 4].map(idx => (
              <Text key={idx} className="text-2xl">
                ⭐
              </Text>
            ))}
          </TouchableOpacity>

          {/* Primary CTA */}
          <TouchableOpacity
            onPress={handleStarPress}
            activeOpacity={0.8}
            className="flex-row items-center justify-center gap-2 bg-[#ffde59] border-2 border-black rounded-xl py-3 px-4 border-b-[4px] border-r-[4px]"
          >
            <Feather name="github" size={16} color="#000" />
            <Text className="font-black text-black uppercase tracking-wider text-xs">
              Kasih Bintang di GitHub
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => setVisible(false)}
            activeOpacity={0.7}
            className="mt-3 py-1.5 items-center"
          >
            <Text className="text-xs font-bold text-black/50">Nanti dulu</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}
