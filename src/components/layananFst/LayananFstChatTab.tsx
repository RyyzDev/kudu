import React from 'react';
import { View, Text, TouchableOpacity, ScrollView, Image, Alert } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { PoliceLineOverlay } from '../ui/PoliceLineOverlay';

interface LayananFstChatTabProps {
  onNewChat: () => void;
  contentPaddingBottom: number;
}

export function LayananFstChatTab({ onNewChat, contentPaddingBottom }: LayananFstChatTabProps) {
  const mockChats = [
    {
      id: 1,
      name: 'AFDHAL ANWAR',
      prodi: 'Teknik Informatika',
      lastMessage: 'Halo bro, info github layanan fst udah dapat belum?',
      time: '14:20',
      unread: 1,
    },
    {
      id: 2,
      name: 'Juri Pebrianto, S.Kom., M.Kom',
      prodi: 'Dosen Teknik Informatika',
      lastMessage: 'Silakan dicek kembali draft seminar hasilnya ya.',
      time: 'Kemarin',
      unread: 0,
    },
    {
      id: 3,
      name: 'MUHAMMAD IRFAN ALI',
      prodi: 'Teknik Informatika',
      lastMessage: 'Kuy kumpul di perpus jam 1 siang',
      time: '12 Nov',
      unread: 0,
    },
  ];

  return (
    <View className="flex-1 relative overflow-hidden">
      <ScrollView
        className="flex-1 p-3 opacity-60"
        contentContainerStyle={{ paddingBottom: contentPaddingBottom }}
        showsVerticalScrollIndicator={false}
      >
        {/* Chat Hub Header */}
        <View className="bg-white border-2 border-black rounded-xl p-3 mb-3 border-b-[3px] border-r-[3px]">
          <View className="flex-row items-center justify-between mb-2">
            <Text className="font-black text-black text-sm uppercase">Pesan Langsung FST</Text>
            <TouchableOpacity
              onPress={onNewChat}
              className="bg-[#c1ff72] border border-black px-2.5 py-1 rounded-md flex-row items-center gap-1"
            >
              <Feather name="edit" size={12} color="black" />
              <Text className="font-black text-[10px] uppercase text-black">Chat Baru</Text>
            </TouchableOpacity>
          </View>
          <Text className="text-black/60 text-xs font-semibold">
            Kirim pesan instan antar civitas akademika dan rekan satu program studi di Fakultas Sains & Teknologi.
          </Text>
        </View>

        {/* Conversations List */}
        <Text className="font-black text-black uppercase tracking-wider text-xs mb-2 px-1">
          Percakapan ({mockChats.length})
        </Text>

        <View className="gap-2">
          {mockChats.map(chat => (
            <TouchableOpacity
              key={chat.id}
              activeOpacity={0.8}
              onPress={() =>
                Alert.alert(
                  chat.name,
                  `Ruang obrolan dengan ${chat.name} (${chat.prodi}) akan segera dibuka saat backend chat real-time siap.`
                )
              }
              className="bg-white border-2 border-black rounded-xl p-3 border-b-[3px] border-r-[3px] flex-row items-center gap-3"
            >
              <Image
                source={{
                  uri: `https://ui-avatars.com/api/?name=${encodeURIComponent(
                    chat.name
                  )}&background=1877F2&color=fff`,
                }}
                className="w-12 h-12 rounded-full border border-black bg-slate-200"
              />
              <View className="flex-1">
                <View className="flex-row items-center justify-between">
                  <Text className="font-black text-black text-sm" numberOfLines={1}>
                    {chat.name}
                  </Text>
                  <Text className="text-black/40 text-[10px] font-bold">{chat.time}</Text>
                </View>
                <Text className="text-black/50 text-[10px] font-bold" numberOfLines={1}>
                  {chat.prodi}
                </Text>
                <Text className="text-black font-medium text-xs mt-1" numberOfLines={1}>
                  {chat.lastMessage}
                </Text>
              </View>
              {chat.unread > 0 && (
                <View className="w-5 h-5 rounded-full bg-[#1877F2] items-center justify-center">
                  <Text className="text-white text-[10px] font-black">{chat.unread}</Text>
                </View>
              )}
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>

      {/* Police Line Overlay */}
      <PoliceLineOverlay label="SEGERA HADIR" badgeText="FITUR CHAT SEGERA HADIR" />
    </View>
  );
}
