import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  FlatList,
  Image,
  RefreshControl,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import {
  SosmedPost,
  SosmedUserProfile,
  SosmedSearchUser,
} from '../../services/layananFst/layananFstTypes';
import { HyperlinkText } from '../ui/HyperlinkText';

interface LayananFstSosmedTabProps {
  posts: SosmedPost[];
  currentUser?: SosmedUserProfile;
  recommendedUsers: SosmedSearchUser[];
  refreshing: boolean;
  feedLoading?: boolean;
  activeFilter: 'all' | 'following';
  onFilterChange: (filter: 'all' | 'following') => void;
  onRefresh: () => void;
  onLike: (post: SosmedPost) => void;
  onShare: (post: SosmedPost) => void;
  onDelete: (post: SosmedPost) => void;
  onToggleFollow: (user: SosmedSearchUser) => void;
  onPostPress: (code: string) => void;
  onNewPostPress: () => void;
  onSeeAllUsers: () => void;
  contentPaddingBottom: number;
}

export function LayananFstSosmedTab({
  posts,
  currentUser,
  recommendedUsers,
  refreshing,
  feedLoading = false,
  activeFilter,
  onFilterChange,
  onRefresh,
  onLike,
  onShare,
  onDelete,
  onToggleFollow,
  onPostPress,
  onNewPostPress,
  onSeeAllUsers,
  contentPaddingBottom,
}: LayananFstSosmedTabProps) {
  const router = useRouter();

  const handleOpenUser = (user: {
    username?: string;
    profileUrl?: string;
    id?: number;
    name: string;
    avatar?: string;
    prodi?: string;
    is_following?: boolean;
  }) => {
    let username = user.username || '';
    if (!username && user.profileUrl) {
      username = user.profileUrl.split('/').pop()?.split('?')[0]?.split('#')[0] || '';
    }
    if (!username && user.name) {
      username = user.name.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '');
    }

    router.push({
      pathname: '/layanan-fst-user',
      params: {
        username,
        userId: user.id ? String(user.id) : undefined,
        initialName: user.name,
        initialAvatar: user.avatar,
        initialProdi: user.prodi,
        initialFollowing: user.is_following ? 'true' : 'false',
      },
    });
  };

  const renderHeader = () => (
    <View>
      {/* Composer Box */}
      <View className="bg-white border-2 border-black rounded-xl p-3.5 mb-2.5 border-b-[3px] border-r-[3px]">
        <View className="flex-row items-center gap-3">
          <Image
            source={{
              uri:
                currentUser?.avatar ||
                'https://ui-avatars.com/api/?name=Mahasiswa+FST&background=1877F2&color=fff',
            }}
            className="w-10 h-10 rounded-full border border-black bg-slate-200"
          />
          <TouchableOpacity
            onPress={onNewPostPress}
            activeOpacity={0.8}
            className="flex-1 bg-[#f4f4f0] border border-black/20 rounded-full px-4 py-2.5 justify-center"
          >
            <Text className="text-black/60 text-sm font-semibold" numberOfLines={1}>
              {currentUser?.name
                ? `Apa yang Anda pikirkan, ${currentUser.name.split(' ')[0]}?`
                : 'Apa yang ingin Anda bagikan hari ini?'}
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Feed Filter Segment: Untuk Anda vs Mengikuti */}
      <View className="flex-row items-center gap-2 mb-2.5">
        <TouchableOpacity
          onPress={() => onFilterChange('all')}
          className={`flex-1 py-2 px-3 rounded-lg border-2 border-black flex-row items-center justify-center gap-1.5 active:translate-y-0.5 ${
            activeFilter === 'all'
              ? 'bg-[#ffde59] border-b-[3px] border-r-[3px]'
              : 'bg-white border-b-2 border-r-2 opacity-80'
          }`}
          activeOpacity={0.8}
        >
          <Feather name="globe" size={14} color="black" />
          <Text className="font-black text-xs uppercase text-black">
            Untuk Anda
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => onFilterChange('following')}
          className={`flex-1 py-2 px-3 rounded-lg border-2 border-black flex-row items-center justify-center gap-1.5 active:translate-y-0.5 ${
            activeFilter === 'following'
              ? 'bg-[#ffde59] border-b-[3px] border-r-[3px]'
              : 'bg-white border-b-2 border-r-2 opacity-80'
          }`}
          activeOpacity={0.8}
        >
          <Feather name="users" size={14} color="black" />
          <Text className="font-black text-xs uppercase text-black">
            Mengikuti
          </Text>
        </TouchableOpacity>
      </View>

      {/* Recommended Follow Carousel (hanya di feed 'Untuk Anda') */}
      {activeFilter === 'all' && recommendedUsers.length > 0 && (
        <View className="bg-white border-2 border-black rounded-xl p-3 mb-2.5 border-b-[3px] border-r-[3px]">
          <View className="flex-row items-center justify-between mb-2.5 px-1">
            <View className="flex-row items-center gap-1.5">
              <Feather name="users" size={15} color="#000" />
              <Text className="font-black text-black uppercase tracking-wider text-xs">
                Orang yang Mungkin Anda Kenal
              </Text>
            </View>
            <TouchableOpacity onPress={onSeeAllUsers}>
              <Text className="text-[#1877F2] font-black text-xs uppercase">Lihat Semua</Text>
            </TouchableOpacity>
          </View>

          <ScrollView horizontal showsHorizontalScrollIndicator={false} className="flex-row gap-2.5">
            {recommendedUsers.map(user => (
              <View
                key={user.id}
                className="bg-[#f4f4f0] border border-black/30 rounded-xl p-2.5 w-32 items-center justify-between"
              >
                <TouchableOpacity
                  onPress={() => handleOpenUser(user)}
                  activeOpacity={0.7}
                  className="items-center w-full"
                >
                  <Image
                    source={{ uri: user.avatar }}
                    className="w-11 h-11 rounded-full border border-black mb-1.5 bg-white"
                  />
                  <Text className="font-black text-black text-xs text-center" numberOfLines={1}>
                    {user.name}
                  </Text>
                  <Text className="text-black/60 text-[10px] font-semibold text-center mb-2" numberOfLines={1}>
                    {user.prodi}
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => onToggleFollow(user)}
                  className={`w-full py-1.5 rounded-lg border border-black items-center ${
                    user.is_following ? 'bg-slate-200' : 'bg-[#c1ff72]'
                  }`}
                  activeOpacity={0.8}
                >
                  <Text className="font-black text-[10px] uppercase text-black">
                    {user.is_following ? 'Mengikuti' : 'Ikuti'}
                  </Text>
                </TouchableOpacity>
              </View>
            ))}
          </ScrollView>
        </View>
      )}
    </View>
  );

  return (
    <FlatList
      data={posts}
      keyExtractor={item => String(item.id || item.code)}
      contentContainerStyle={{
        padding: 8,
        paddingBottom: contentPaddingBottom,
      }}
      ListHeaderComponent={renderHeader}
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={onRefresh}
          colors={['#000']}
          tintColor="#000"
        />
      }
      ListEmptyComponent={
        feedLoading ? (
          <View className="bg-white border-2 border-black rounded-xl p-8 items-center border-b-[3px] border-r-[3px] my-3">
            <ActivityIndicator size="small" color="#000" />
            <Text className="font-black text-black/60 text-xs uppercase mt-3 tracking-wider">
              Memuat postingan...
            </Text>
          </View>
        ) : (
          <View className="bg-white border-2 border-black rounded-xl p-8 items-center border-b-[3px] border-r-[3px] my-3">
            <Feather
              name={activeFilter === 'following' ? 'users' : 'inbox'}
              size={36}
              color="#bbb"
            />
            <Text className="font-black text-black/60 text-sm uppercase mt-2.5 text-center">
              {activeFilter === 'following'
                ? 'Belum ada postingan dari orang yang Anda ikuti'
                : 'Belum ada postingan ditemukan'}
            </Text>
            {activeFilter === 'following' && (
              <TouchableOpacity
                onPress={() => onFilterChange('all')}
                className="mt-3 px-3.5 py-1.5 bg-[#c1ff72] border-2 border-black rounded-lg border-b-[3px] border-r-[3px]"
                activeOpacity={0.8}
              >
                <Text className="font-black text-black text-xs uppercase">
                  Lihat Tab Untuk Anda
                </Text>
              </TouchableOpacity>
            )}
          </View>
        )
      }
      renderItem={({ item }) => (
        <View className="bg-white border-2 border-black rounded-xl mb-3 border-b-[3px] border-r-[3px] overflow-hidden">
          {/* Post Author Header */}
          <View className="p-3.5 pb-2 flex-row items-start justify-between">
            <TouchableOpacity
              onPress={() =>
                handleOpenUser({
                  username: item.author.username,
                  profileUrl: item.author.profileUrl,
                  name: item.author.name,
                  avatar: item.author.avatar,
                  prodi: item.author.prodi,
                })
              }
              activeOpacity={0.8}
              className="flex-row items-center gap-3 flex-1"
            >
              <Image
                source={{ uri: item.author.avatar }}
                className="w-10 h-10 rounded-full border border-black/30 bg-slate-200"
              />
              <View className="flex-1">
                <Text className="font-black text-black text-sm" numberOfLines={1}>
                  {item.author.name}
                </Text>
                <View className="flex-row items-center gap-1.5 mt-0.5 flex-wrap">
                  <Text className="text-black/50 text-xs font-semibold">{item.createdAt}</Text>
                  <Text className="text-black/30 text-xs">•</Text>
                  <Feather name="globe" size={11} color="#65676B" />
                  {item.author.prodi ? (
                    <Text className="text-black/70 text-xs font-bold">
                      • {item.author.prodi}
                    </Text>
                  ) : null}
                </View>
              </View>
            </TouchableOpacity>

            {item.canDelete && (
              <TouchableOpacity
                onPress={() => onDelete(item)}
                className="p-1.5 rounded-full bg-[#f4f4f0]"
              >
                <Feather name="trash-2" size={13} color="#dc2626" />
              </TouchableOpacity>
            )}
          </View>

          {/* Verified Badge */}
          {item.verifiedBadge && (
            <View className="mx-3.5 mb-1.5 bg-[#c1ff72]/40 border border-black/30 px-2 py-0.5 rounded-full flex-row items-center gap-1 self-start">
              <Feather name="shield" size={10} color="black" />
              <Text className="text-[10px] font-black text-black">
                {item.verifiedBadge}
              </Text>
            </View>
          )}

          {/* Content Text */}
          <TouchableOpacity
            onPress={() => onPostPress(item.code || String(item.id))}
            activeOpacity={0.9}
            className="px-3.5 pt-1 pb-2.5"
          >
            <HyperlinkText className="text-black font-normal text-sm leading-6">
              {item.content}
            </HyperlinkText>
          </TouchableOpacity>

          {/* Media Attachments */}
          {item.media.length > 0 && (
            <TouchableOpacity
              onPress={() => onPostPress(item.code || String(item.id))}
              activeOpacity={0.9}
              className="w-full"
            >
              {item.media.map((m, idx) => (
                <View key={idx} className="w-full">
                  {m.type === 'image' ? (
                    <Image
                      source={{ uri: m.url }}
                      className="w-full h-56 bg-slate-100"
                      resizeMode="cover"
                    />
                  ) : (
                    <View className="mx-3.5 mb-2.5 p-2.5 bg-[#f4f4f0] border border-black/20 rounded-lg flex-row items-center gap-2">
                      <Feather name="paperclip" size={14} color="black" />
                      <Text className="text-xs font-bold text-black flex-1" numberOfLines={1}>
                        {m.name || 'Lampiran Berkas'}
                      </Text>
                    </View>
                  )}
                </View>
              ))}
            </TouchableOpacity>
          )}

          {/* Reactions & Comment Count Summary Bar */}
          <View className="px-3.5 py-2 flex-row items-center justify-between border-t border-black/5 mt-1">
            <View className="flex-row items-center gap-1.5">
              <View className="w-4 h-4 rounded-full bg-[#1877F2] items-center justify-center">
                <Feather name="thumbs-up" size={9} color="white" />
              </View>
              <Text className="text-xs font-semibold text-black/60">
                {item.likesCount}
              </Text>
            </View>

            <TouchableOpacity onPress={() => onPostPress(item.code || String(item.id))}>
              <Text className="text-xs font-semibold text-black/60">
                {item.commentsCount} Komentar
              </Text>
            </TouchableOpacity>
          </View>

          {/* 3 Action Buttons */}
          <View className="border-t border-black/10 mx-3 py-1.5 flex-row items-center justify-around">
            <TouchableOpacity
              onPress={() => onLike(item)}
              className="flex-1 py-1.5 flex-row items-center justify-center gap-2"
              activeOpacity={0.7}
            >
              <Feather
                name="thumbs-up"
                size={16}
                color={item.isLiked ? '#1877F2' : '#65676B'}
              />
              <Text
                className={`font-bold text-sm ${
                  item.isLiked ? 'text-[#1877F2]' : 'text-[#65676B]'
                }`}
              >
                Suka
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => onPostPress(item.code || String(item.id))}
              className="flex-1 py-1.5 flex-row items-center justify-center gap-2"
              activeOpacity={0.7}
            >
              <Feather name="message-square" size={16} color="#65676B" />
              <Text className="font-bold text-sm text-[#65676B]">
                Komentar
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => onShare(item)}
              className="flex-1 py-1.5 flex-row items-center justify-center gap-2"
              activeOpacity={0.7}
            >
              <Feather name="share-2" size={16} color="#65676B" />
              <Text className="font-bold text-sm text-[#65676B]">
                Bagikan
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      )}
    />
  );
}
