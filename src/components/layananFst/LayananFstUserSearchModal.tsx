import React, { useState, useEffect } from 'react';
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  ActivityIndicator,
  SafeAreaView,
  TextInput,
  FlatList,
  Image,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { searchSosmedUsers, toggleFollowUser } from '../../services/layananFst/layananFstSosmedService';
import { SosmedSearchUser } from '../../services/layananFst/layananFstTypes';

interface LayananFstUserSearchModalProps {
  visible: boolean;
  csrfToken: string;
  onClose: () => void;
}

export function LayananFstUserSearchModal({
  visible,
  csrfToken,
  onClose,
}: LayananFstUserSearchModalProps) {
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [users, setUsers] = useState<SosmedSearchUser[]>([]);

  useEffect(() => {
    if (!query.trim() || query.trim().length < 2) {
      setUsers([]);
      return;
    }

    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const results = await searchSosmedUsers(query.trim());
        setUsers(results);
      } catch {
        setUsers([]);
      } finally {
        setLoading(false);
      }
    }, 350);

    return () => clearTimeout(timer);
  }, [query]);

  const handleOpenProfile = (item: SosmedSearchUser) => {
    let username = '';
    if (item.profile_url) {
      username = item.profile_url.split('/').pop()?.split('?')[0]?.split('#')[0] || '';
    }
    if (!username && item.handle) {
      username = item.handle.replace(/^@/, '');
    }
    if (!username && item.name) {
      username = item.name.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '');
    }

    onClose();
    router.push({
      pathname: '/layanan-fst-user',
      params: {
        username,
        userId: String(item.id),
        initialName: item.name,
        initialAvatar: item.avatar,
        initialProdi: item.prodi,
        initialFollowing: item.is_following ? 'true' : 'false',
      },
    });
  };

  const handleToggleFollow = async (user: SosmedSearchUser) => {
    try {
      const newStatus = !user.is_following;
      setUsers(prev =>
        prev.map(u => (u.id === user.id ? { ...u, is_following: newStatus } : u))
      );
      await toggleFollowUser(user.id, csrfToken);
    } catch {
      // Revert if error
      setUsers(prev =>
        prev.map(u => (u.id === user.id ? { ...u, is_following: user.is_following } : u))
      );
    }
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <SafeAreaView style={{ flex: 1, backgroundColor: '#f4f4f0' }}>
        {/* Header */}
        <View className="px-4 py-3 bg-white border-b-2 border-black flex-row items-center justify-between">
          <TouchableOpacity
            onPress={onClose}
            className="flex-row items-center gap-1.5 border-2 border-black bg-white px-3 py-1.5 rounded-lg border-b-[3px] border-r-[3px]"
            activeOpacity={0.8}
          >
            <Feather name="arrow-left" size={16} color="black" />
            <Text className="font-black text-black uppercase text-xs">Kembali</Text>
          </TouchableOpacity>

          <Text className="font-black text-black uppercase tracking-wider text-sm">
            Cari Civitas FST
          </Text>

          <View style={{ width: 60 }} />
        </View>

        {/* Search Input Bar */}
        <View className="p-4 bg-white border-b-2 border-black">
          <View className="flex-row items-center bg-[#f4f4f0] border-2 border-black rounded-xl px-3 py-2 border-b-[3px] border-r-[3px]">
            <Feather name="search" size={18} color="#000" />
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder="Ketik Nama, NIM, atau Prodi..."
              placeholderTextColor="#888"
              className="flex-1 ml-2 text-sm font-bold text-black"
              autoFocus
              clearButtonMode="while-editing"
            />
            {loading && <ActivityIndicator size="small" color="#000" />}
          </View>
        </View>

        {/* Results List */}
        <FlatList
          data={users}
          keyExtractor={item => String(item.id)}
          contentContainerStyle={{ padding: 16 }}
          ListEmptyComponent={
            <View className="items-center justify-center py-12">
              <Feather name="users" size={40} color="#bbb" />
              <Text className="font-black text-black/40 text-xs uppercase mt-3 text-center">
                {query.trim().length < 2
                  ? 'Ketik minimal 2 huruf untuk mencari...'
                  : loading
                  ? 'Mencari civitas akademika...'
                  : 'Tidak ada civitas yang cocok'}
              </Text>
            </View>
          }
          renderItem={({ item }) => (
            <View className="bg-white border-2 border-black rounded-xl p-3.5 mb-3 border-b-[3px] border-r-[3px] flex-row items-center justify-between">
              <TouchableOpacity
                onPress={() => handleOpenProfile(item)}
                activeOpacity={0.7}
                className="flex-row items-center gap-3 flex-1 mr-2"
              >
                <Image
                  source={{ uri: item.avatar }}
                  className="w-10 h-10 rounded-full border border-black bg-slate-200"
                />
                <View className="flex-1">
                  <Text className="font-black text-black text-sm" numberOfLines={1}>
                    {item.name}
                  </Text>
                  <Text className="text-black/60 text-xs font-semibold" numberOfLines={1}>
                    {item.prodi}
                  </Text>
                </View>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => handleToggleFollow(item)}
                className={`border-2 border-black px-3.5 py-1.5 rounded-lg border-b-[2px] border-r-[2px] ${
                  item.is_following ? 'bg-slate-200' : 'bg-[#c1ff72]'
                }`}
                activeOpacity={0.8}
              >
                <Text className="font-black text-black text-xs uppercase">
                  {item.is_following ? 'Mengikuti' : 'Ikuti'}
                </Text>
              </TouchableOpacity>
            </View>
          )}
        />
      </SafeAreaView>
    </Modal>
  );
}
