import React, { useState, useEffect, useRef, useCallback } from 'react';
import { View, ActivityIndicator, Text, Share, Alert } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter, useFocusEffect } from 'expo-router';

import {
  fetchSosmedFeed,
  toggleLikePost,
  deleteSosmedPost,
  toggleFollowUser,
  invalidateSosmedCache,
  setLayananFstBridge,
} from '../services/layananFst/layananFstSosmedService';
import {
  initLayananFstCookies,
  isLayananFstLoggedIn,
  clearLayananFstCookies,
} from '../services/layananFst/layananFstAuthService';
import {
  SosmedPost,
  SosmedUserProfile,
  SosmedSearchUser,
} from '../services/layananFst/layananFstTypes';

// Modular Components
import { LayananFstHeader, LayananFstTab } from '../components/layananFst/LayananFstHeader';
import { LayananFstSosmedTab } from '../components/layananFst/LayananFstSosmedTab';
import { LayananFstMarketplaceTab } from '../components/layananFst/LayananFstMarketplaceTab';
import { LayananFstChatTab } from '../components/layananFst/LayananFstChatTab';
import { LayananFstMenuTab } from '../components/layananFst/LayananFstMenuTab';
import { LayananFstLoginGate } from '../components/layananFst/LayananFstLoginGate';
import { LayananFstUserSearchModal } from '../components/layananFst/LayananFstUserSearchModal';
import {
  LayananFstBackgroundSyncer,
  LayananFstBackgroundSyncerRef,
} from '../components/layananFst/LayananFstBackgroundSyncer';

export default function LayananFSTScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const syncerRef = useRef<LayananFstBackgroundSyncerRef | null>(null);

  const setSyncerRef = useCallback((instance: LayananFstBackgroundSyncerRef | null) => {
    syncerRef.current = instance;
    setLayananFstBridge(
      instance
        ? {
            request: instance.request,
            uploadPost: instance.uploadPost,
          }
        : null
    );
  }, []);

  const [activeTab, setActiveTab] = useState<LayananFstTab>('sosmed');
  const [sosmedFilter, setSosmedFilter] = useState<'all' | 'following'>('all');
  const [loading, setLoading] = useState(true);
  const [feedLoading, setFeedLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [isLoggedIn, setIsLoggedIn] = useState(false);

  // Feed Data
  const [posts, setPosts] = useState<SosmedPost[]>([]);
  const [currentUser, setCurrentUser] = useState<SosmedUserProfile | undefined>();
  const [recommendedUsers, setRecommendedUsers] = useState<SosmedSearchUser[]>([]);
  const [csrfToken, setCsrfToken] = useState('');

  // Modals
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [showSearchModal, setShowSearchModal] = useState(false);

  useEffect(() => {
    checkAuthAndLoad();
  }, []);

  useFocusEffect(
    useCallback(() => {
      if (isLayananFstLoggedIn()) {
        loadFeed(false, sosmedFilter);
      }
    }, [sosmedFilter])
  );

  const handleOpenCreatePost = () => {
    router.push({
      pathname: '/layanan-fst-create',
      params: {
        csrfToken,
        userName: currentUser?.name || '',
        userAvatar: currentUser?.avatar || '',
        userProdi: currentUser?.prodi || '',
      },
    });
  };

  const checkAuthAndLoad = async () => {
    setLoading(true);
    try {
      await initLayananFstCookies();
      const authed = isLayananFstLoggedIn();
      setIsLoggedIn(authed);
      if (authed) {
        await loadFeed(false, 'all');
      }
    } catch {
      setIsLoggedIn(false);
    } finally {
      setLoading(false);
    }
  };

  const loadFeed = async (forceRefresh = false, filterTab?: 'all' | 'following') => {
    const currentTab = filterTab ?? sosmedFilter;
    if (forceRefresh) {
      setRefreshing(true);
    } else {
      setFeedLoading(true);
    }

    try {
      const res = await fetchSosmedFeed({ forceRefresh, tab: currentTab });
      setPosts(res.posts);
      if (res.currentUser) setCurrentUser(res.currentUser);
      if (res.recommendedUsers?.length) setRecommendedUsers(res.recommendedUsers);
      if (res.csrfToken) setCsrfToken(res.csrfToken);
      setIsLoggedIn(true);
    } catch (e: any) {
      console.warn('Gagal memuat feed:', e.message);
      if (!isLayananFstLoggedIn()) {
        setIsLoggedIn(false);
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
      setFeedLoading(false);
    }
  };

  const handleFilterChange = (filter: 'all' | 'following') => {
    if (filter === sosmedFilter) return;
    setSosmedFilter(filter);
    setPosts([]);
    loadFeed(false, filter);
  };

  const handleLike = async (post: SosmedPost) => {
    try {
      const newLiked = !post.isLiked;
      const newCount = newLiked ? post.likesCount + 1 : Math.max(0, post.likesCount - 1);
      setPosts(prev =>
        prev.map(p => (p.id === post.id ? { ...p, isLiked: newLiked, likesCount: newCount } : p))
      );

      const res = await toggleLikePost(post.id, csrfToken);
      if (res && res.likes_count !== undefined) {
        setPosts(prev =>
          prev.map(p =>
            p.id === post.id ? { ...p, likesCount: res.likes_count!, isLiked: !!res.is_liked } : p
          )
        );
      }
    } catch {
      loadFeed(false);
    }
  };

  const handleShare = async (post: SosmedPost) => {
    try {
      await Share.share({
        message: `${post.content}\n\n${post.shareUrl}`,
      });
    } catch {
      // User cancelled
    }
  };

  const handleDelete = (post: SosmedPost) => {
    if (!post.deleteUrl) return;
    Alert.alert('Hapus Utasan', 'Apakah Anda yakin ingin menghapus postingan ini?', [
      { text: 'Batal', style: 'cancel' },
      {
        text: 'Hapus',
        style: 'destructive',
        onPress: async () => {
          try {
            await deleteSosmedPost(post.deleteUrl!, csrfToken);
            setPosts(prev => prev.filter(p => p.id !== post.id));
            Alert.alert('Berhasil', 'Postingan telah dihapus.');
          } catch {
            Alert.alert('Gagal', 'Tidak dapat menghapus postingan.');
          }
        },
      },
    ]);
  };

  const handleToggleFollow = async (user: SosmedSearchUser) => {
    try {
      const newStatus = !user.is_following;
      setRecommendedUsers(prev =>
        prev.map(u => (u.id === user.id ? { ...u, is_following: newStatus } : u))
      );
      await toggleFollowUser(user.id, csrfToken);
    } catch {
      setRecommendedUsers(prev =>
        prev.map(u => (u.id === user.id ? { ...u, is_following: user.is_following } : u))
      );
    }
  };

  const handleLogout = () => {
    Alert.alert('Keluar dari Layanan FST?', 'Sesi akun pada perangkat ini akan dihapus.', [
      { text: 'Batal', style: 'cancel' },
      {
        text: 'Keluar',
        style: 'destructive',
        onPress: async () => {
          await clearLayananFstCookies();
          invalidateSosmedCache();
          setIsLoggedIn(false);
          setPosts([]);
          setCurrentUser(undefined);
          syncerRef.current?.reload();
        },
      },
    ]);
  };

  const contentPaddingBottom = Math.max(insets.bottom + 24, 40);

  return (
    <SafeAreaView edges={['top', 'left', 'right']} className="flex-1 bg-[#f4f4f0]">
      {/* Persistent Top Header & Service Tabs */}
      <LayananFstHeader
        activeTab={activeTab}
        onTabChange={setActiveTab}
        isLoggedIn={isLoggedIn}
        onBack={() => router.back()}
        onNewPost={handleOpenCreatePost}
        onSearch={() => setShowSearchModal(true)}
        onLogout={handleLogout}
      />

      {/* Main Content Area */}
      {loading ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="small" color="#000" />
          <Text className="font-bold text-black/60 text-xs uppercase mt-3 tracking-wider">
            Menghubungkan ke Layanan FST...
          </Text>
        </View>
      ) : !isLoggedIn ? (
        /* Login Gate when not authenticated */
        <LayananFstLoginGate onLoginPress={() => setShowAuthModal(true)} />
      ) : activeTab === 'marketplace' ? (
        /* Tab 2: Marketplace */
        <LayananFstMarketplaceTab
          onChatSeller={() => setActiveTab('chat')}
          contentPaddingBottom={contentPaddingBottom}
        />
      ) : activeTab === 'chat' ? (
        /* Tab 3: Chat */
        <LayananFstChatTab
          onNewChat={() => setShowSearchModal(true)}
          contentPaddingBottom={contentPaddingBottom}
        />
      ) : activeTab === 'menu' ? (
        /* Tab 4: Menu Hub */
        <LayananFstMenuTab
          currentUser={currentUser}
          onLogout={handleLogout}
          contentPaddingBottom={contentPaddingBottom}
        />
      ) : (
        /* Tab 1: Sosmed (Threads) Feed */
        <LayananFstSosmedTab
          posts={posts}
          currentUser={currentUser}
          recommendedUsers={recommendedUsers}
          refreshing={refreshing}
          feedLoading={feedLoading}
          activeFilter={sosmedFilter}
          onFilterChange={handleFilterChange}
          onRefresh={() => loadFeed(true, sosmedFilter)}
          onLike={handleLike}
          onShare={handleShare}
          onDelete={handleDelete}
          onToggleFollow={handleToggleFollow}
          onPostPress={code => router.push({ pathname: '/layanan-fst-post', params: { code } })}
          onNewPostPress={handleOpenCreatePost}
          onSeeAllUsers={() => setShowSearchModal(true)}
          contentPaddingBottom={contentPaddingBottom}
        />
      )}

      {/* Persistent WebView syncer & Auth overlay */}
      <LayananFstBackgroundSyncer
        ref={setSyncerRef}
        authVisible={showAuthModal}
        onCloseAuth={() => setShowAuthModal(false)}
        onAuthSuccess={() => {
          setIsLoggedIn(true);
          setShowAuthModal(false);
          loadFeed(true);
        }}
        onSessionExpired={() => {
          setIsLoggedIn(false);
        }}
      />

      <LayananFstUserSearchModal
        visible={showSearchModal}
        csrfToken={csrfToken}
        onClose={() => setShowSearchModal(false)}
      />
    </SafeAreaView>
  );
}
