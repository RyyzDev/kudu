import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ActivityIndicator,
  FlatList,
  Image,
  Alert,
  Share,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { BackButton } from '../components/ui/BackButton';
import { HyperlinkText } from '../components/ui/HyperlinkText';
import {
  fetchUserProfile,
  toggleFollowUser,
  toggleLikePost,
} from '../services/layananFst/layananFstSosmedService';
import {
  SosmedUserProfileDetail,
  SosmedPost,
} from '../services/layananFst/layananFstTypes';

export default function LayananFstUserScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{
    username: string;
    userId?: string;
    initialName?: string;
    initialAvatar?: string;
    initialProdi?: string;
    initialFollowing?: string;
  }>();

  const rawUsername = params.username || '';
  const cleanUsername = rawUsername.trim().toLowerCase().replace(/^@/, '');

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [profile, setProfile] = useState<SosmedUserProfileDetail | null>(null);

  const [userId, setUserId] = useState<number | undefined>(
    params.userId ? Number(params.userId) : undefined
  );
  const [isFollowing, setIsFollowing] = useState<boolean>(
    params.initialFollowing === 'true'
  );
  const [followersCount, setFollowersCount] = useState<number>(0);
  const [followLoading, setFollowLoading] = useState(false);

  const displayName = profile?.name || params.initialName || cleanUsername;
  const displayAvatar =
    profile?.avatar ||
    params.initialAvatar ||
    `https://ui-avatars.com/api/?name=${encodeURIComponent(displayName)}&background=1e3a8a&color=fff&size=128`;
  const displayProdi = profile?.prodi || params.initialProdi || 'Civitas FST';
  const displayRole = profile?.role || 'Mahasiswa / Civitas';
  const displayHandle = profile?.handle || `@${cleanUsername}`;

  const loadData = useCallback(
    async (forceRefresh = false) => {
      if (!cleanUsername) return;
      if (!forceRefresh) setLoading(true);
      else setRefreshing(true);

      try {
        const data = await fetchUserProfile(cleanUsername, forceRefresh);
        setProfile(data);
        if (data.id) setUserId(data.id);
        if (data.isFollowing !== undefined) setIsFollowing(data.isFollowing);
        setFollowersCount(data.followersCount);
      } catch (err: any) {
        Alert.alert(
          'Gagal Memuat Profil',
          err.message || 'Tidak dapat memuat profil pengguna.'
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [cleanUsername]
  );

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleToggleFollow = async () => {
    const targetId = userId || profile?.id;
    if (!targetId) {
      Alert.alert(
        'Perhatian',
        'ID civitas tidak ditemukan untuk mengubah status mengikuti.'
      );
      return;
    }

    const previousStatus = isFollowing;
    const previousCount = followersCount;
    const newStatus = !previousStatus;
    const newCount = Math.max(0, previousCount + (newStatus ? 1 : -1));

    setIsFollowing(newStatus);
    setFollowersCount(newCount);
    setFollowLoading(true);

    try {
      const res = await toggleFollowUser(targetId, profile?.csrfToken || '');
      if (res.is_following !== undefined) {
        setIsFollowing(res.is_following);
      }
    } catch {
      // Revert if error
      setIsFollowing(previousStatus);
      setFollowersCount(previousCount);
      Alert.alert('Gagal', 'Terjadi kesalahan saat mengubah status ikuti.');
    } finally {
      setFollowLoading(false);
    }
  };

  const handleLikePost = async (targetPost: SosmedPost) => {
    if (!profile) return;
    const prevLiked = targetPost.isLiked;
    const prevCount = targetPost.likesCount;
    const newLiked = !prevLiked;
    const newCount = newLiked ? prevCount + 1 : Math.max(0, prevCount - 1);

    setProfile(prev => {
      if (!prev) return null;
      return {
        ...prev,
        posts: prev.posts.map(p =>
          p.id === targetPost.id
            ? { ...p, isLiked: newLiked, likesCount: newCount }
            : p
        ),
      };
    });

    try {
      await toggleLikePost(targetPost.id, profile.csrfToken);
    } catch {
      setProfile(prev => {
        if (!prev) return null;
        return {
          ...prev,
          posts: prev.posts.map(p =>
            p.id === targetPost.id
              ? { ...p, isLiked: prevLiked, likesCount: prevCount }
              : p
          ),
        };
      });
    }
  };

  const handleShareProfile = async () => {
    try {
      await Share.share({
        message: `Lihat profil ${displayName} (${displayHandle}) di Sosmed Layanan FST:\nhttps://layanan-fst.uinjakarta.id/public/sosmed/user/${cleanUsername}`,
      });
    } catch {
      // ignored
    }
  };

  const renderHeader = () => (
    <View className="mb-4">
      {/* Profile Card */}
      <View className="bg-white border-2 border-black rounded-xl p-5 border-b-[4px] border-r-[4px] items-center">
        {/* Avatar */}
        <View className="relative mb-3">
          <Image
            source={{ uri: displayAvatar }}
            className="w-24 h-24 rounded-full border-2 border-black bg-slate-200"
          />
        </View>

        {/* Name & Handle */}
        <Text className="font-black text-black text-xl text-center" numberOfLines={2}>
          {displayName}
        </Text>
        <Text className="text-black/60 font-bold text-xs text-center mt-0.5 mb-3">
          {displayHandle}
        </Text>

        {/* Badges */}
        <View className="flex-row items-center justify-center flex-wrap gap-2 mb-4">
          <View className="bg-[#ffde59] border-2 border-black px-3 py-1 rounded-full flex-row items-center gap-1.5 border-b-[2px] border-r-[2px]">
            <Feather name="book-open" size={12} color="#000" />
            <Text className="font-black text-black text-xs">{displayProdi}</Text>
          </View>

          {displayRole ? (
            <View className="bg-[#f4f4f0] border-2 border-black px-3 py-1 rounded-full flex-row items-center gap-1.5 border-b-[2px] border-r-[2px]">
              <Feather name="user" size={12} color="#000" />
              <Text className="font-bold text-black text-xs">{displayRole}</Text>
            </View>
          ) : null}
        </View>

        {/* Stats Grid */}
        <View className="flex-row items-center w-full gap-2.5 my-1">
          <View className="flex-1 bg-[#f4f4f0] border-2 border-black rounded-xl py-2.5 px-1 items-center border-b-[3px] border-r-[3px]">
            <Text className="font-black text-black text-lg">
              {profile?.postsCount ?? profile?.posts.length ?? 0}
            </Text>
            <Text className="font-bold text-black/60 text-[10px] uppercase">
              Postingan
            </Text>
          </View>

          <View className="flex-1 bg-[#f4f4f0] border-2 border-black rounded-xl py-2.5 px-1 items-center border-b-[3px] border-r-[3px]">
            <Text className="font-black text-[#1877F2] text-lg">
              {followersCount}
            </Text>
            <Text className="font-bold text-black/60 text-[10px] uppercase">
              Pengikut
            </Text>
          </View>

          <View className="flex-1 bg-[#f4f4f0] border-2 border-black rounded-xl py-2.5 px-1 items-center border-b-[3px] border-r-[3px]">
            <Text className="font-black text-[#1877F2] text-lg">
              {profile?.followingCount ?? 0}
            </Text>
            <Text className="font-bold text-black/60 text-[10px] uppercase">
              Mengikuti
            </Text>
          </View>
        </View>

        {/* Follow / Share Button CTA */}
        <View className="flex-row items-center w-full gap-2.5 mt-4">
          {(userId || profile?.id) && (
            <TouchableOpacity
              onPress={handleToggleFollow}
              disabled={followLoading}
              activeOpacity={0.8}
              className={`flex-1 py-2.5 rounded-xl border-2 border-black items-center border-b-[3px] border-r-[3px] flex-row justify-center gap-2 ${
                isFollowing ? 'bg-slate-200' : 'bg-[#c1ff72]'
              }`}
            >
              <Feather
                name={isFollowing ? 'user-check' : 'user-plus'}
                size={16}
                color="#000"
              />
              <Text className="font-black text-black uppercase text-xs">
                {isFollowing ? 'Mengikuti' : 'Ikuti'}
              </Text>
            </TouchableOpacity>
          )}

          <TouchableOpacity
            onPress={handleShareProfile}
            activeOpacity={0.8}
            className="w-11 h-11 bg-white border-2 border-black rounded-xl items-center justify-center border-b-[3px] border-r-[3px]"
          >
            <Feather name="share-2" size={18} color="#000" />
          </TouchableOpacity>
        </View>
      </View>

      {/* Section Title */}
      <View className="flex-row items-center justify-between mt-5 mb-2 px-1">
        <View className="flex-row items-center gap-2">
          <Feather name="grid" size={15} color="#000" />
          <Text className="font-black text-black uppercase tracking-wider text-xs">
            Postingan ({profile?.posts.length ?? 0})
          </Text>
        </View>
      </View>
    </View>
  );

  return (
    <SafeAreaView edges={['top', 'left', 'right']} className="flex-1 bg-[#f4f4f0]">
      {/* Neobrutalist Header */}
      <View className="px-3.5 py-2.5 bg-white border-b-2 border-black flex-row items-center justify-between z-10">
        <View className="flex-row items-center gap-3">
          <BackButton onPress={() => router.back()} size="md" />
          <Text className="font-black text-black text-base">Profil Civitas</Text>
        </View>

        <TouchableOpacity
          onPress={() => loadData(true)}
          className="w-10 h-10 rounded-lg border-2 border-black bg-white border-b-[3px] border-r-[3px] items-center justify-center active:translate-y-0.5"
          activeOpacity={0.8}
        >
          <Feather name="rotate-cw" size={18} color="#000" />
        </TouchableOpacity>
      </View>

      {loading && !profile ? (
        <View className="flex-1 items-center justify-center p-8">
          <ActivityIndicator size="large" color="#000" />
          <Text className="font-black text-black/60 text-xs uppercase mt-3 tracking-wider">
            Memuat profil civitas...
          </Text>
        </View>
      ) : (
        <FlatList
          data={profile?.posts || []}
          keyExtractor={item => String(item.id || item.code)}
          contentContainerStyle={{ padding: 12, paddingBottom: 40 }}
          ListHeaderComponent={renderHeader}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => loadData(true)}
              colors={['#000']}
              tintColor="#000"
            />
          }
          ListEmptyComponent={
            <View className="bg-white border-2 border-black rounded-xl p-8 items-center border-b-[3px] border-r-[3px] my-2">
              <Feather name="inbox" size={36} color="#bbb" />
              <Text className="font-black text-black/60 text-xs uppercase mt-3 text-center">
                Belum ada postingan publik dari pengguna ini
              </Text>
            </View>
          }
          renderItem={({ item }) => (
            <View className="bg-white border-2 border-black rounded-xl mb-3 border-b-[3px] border-r-[3px] overflow-hidden">
              {/* Post Author / Meta */}
              <View className="p-3.5 pb-2 flex-row items-center justify-between">
                <View className="flex-row items-center gap-3 flex-1">
                  <Image
                    source={{ uri: displayAvatar }}
                    className="w-9 h-9 rounded-full border border-black/30 bg-slate-200"
                  />
                  <View className="flex-1">
                    <Text className="font-black text-black text-sm" numberOfLines={1}>
                      {displayName}
                    </Text>
                    <View className="flex-row items-center gap-1.5 mt-0.5">
                      <Text className="text-black/50 text-xs font-semibold">
                        {item.createdAt}
                      </Text>
                      <Text className="text-black/30 text-xs">•</Text>
                      <Feather name="globe" size={11} color="#65676B" />
                    </View>
                  </View>
                </View>
              </View>

              {/* Post Content */}
              <TouchableOpacity
                onPress={() =>
                  router.push({
                    pathname: '/layanan-fst-post',
                    params: { code: item.code || String(item.id) },
                  })
                }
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
                  onPress={() =>
                    router.push({
                      pathname: '/layanan-fst-post',
                      params: { code: item.code || String(item.id) },
                    })
                  }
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
                          <Text
                            className="text-xs font-bold text-black flex-1"
                            numberOfLines={1}
                          >
                            {m.name || 'Lampiran Berkas'}
                          </Text>
                        </View>
                      )}
                    </View>
                  ))}
                </TouchableOpacity>
              )}

              {/* Action Bar (Like & Comment) */}
              <View className="px-3.5 py-2.5 border-t border-black/10 flex-row items-center gap-2 bg-[#fbfbf9]">
                <TouchableOpacity
                  onPress={() => handleLikePost(item)}
                  activeOpacity={0.7}
                  className={`flex-row items-center gap-1.5 px-3 py-1.5 rounded-lg border border-black/30 ${
                    item.isLiked ? 'bg-[#ffde59]' : 'bg-white'
                  }`}
                >
                  <Feather
                    name="heart"
                    size={14}
                    color={item.isLiked ? '#dc2626' : '#000'}
                  />
                  <Text className="font-black text-black text-xs">
                    {item.likesCount} Suka
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={() =>
                    router.push({
                      pathname: '/layanan-fst-post',
                      params: { code: item.code || String(item.id) },
                    })
                  }
                  activeOpacity={0.7}
                  className="flex-row items-center gap-1.5 px-3 py-1.5 rounded-lg border border-black/30 bg-white"
                >
                  <Feather name="message-square" size={14} color="#000" />
                  <Text className="font-black text-black text-xs">
                    {item.commentsCount} Komentar
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          )}
        />
      )}
    </SafeAreaView>
  );
}
