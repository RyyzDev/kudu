import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ActivityIndicator,
  ScrollView,
  TextInput,
  Image,
  Alert,
  Share,
  Platform,
  KeyboardAvoidingView,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { BackButton } from '../components/ui/BackButton';
import { HyperlinkText } from '../components/ui/HyperlinkText';
import {
  fetchPostDetail,
  createSosmedReply,
  toggleLikePost,
  deleteSosmedPost,
  deleteSosmedReply,
} from '../services/layananFst/layananFstSosmedService';
import { SosmedPost, SosmedComment } from '../services/layananFst/layananFstTypes';

export default function LayananFstPostScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { code } = useLocalSearchParams<{ code: string }>();

  const [loading, setLoading] = useState(true);
  const [post, setPost] = useState<SosmedPost | null>(null);
  const [comments, setComments] = useState<SosmedComment[]>([]);
  const [csrfToken, setCsrfToken] = useState('');
  const [replyText, setReplyText] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (code && typeof code === 'string' && code.trim() !== '') {
      loadDetail(code.trim());
    } else {
      Alert.alert('Gagal Memuat', 'Kode postingan tidak valid.');
    }
  }, [code]);

  const loadDetail = async (postCode: string) => {
    setLoading(true);
    try {
      const res = await fetchPostDetail(postCode);
      setPost(res.post);
      setComments(res.comments);
      setCsrfToken(res.csrfToken);
    } catch (e: any) {
      Alert.alert('Gagal Memuat', e.message || 'Tidak dapat mengambil detail utasan');
    } finally {
      setLoading(false);
    }
  };

  const handleLike = async () => {
    if (!post) return;
    try {
      const newLiked = !post.isLiked;
      const newCount = newLiked ? post.likesCount + 1 : Math.max(0, post.likesCount - 1);
      setPost({ ...post, isLiked: newLiked, likesCount: newCount });

      const res = await toggleLikePost(post.id, csrfToken);
      if (res && res.likes_count !== undefined) {
        setPost(prev => (prev ? { ...prev, likesCount: res.likes_count!, isLiked: !!res.is_liked } : null));
      }
    } catch {
      if (code) loadDetail(code);
    }
  };

  const handleShare = async () => {
    if (!post) return;
    try {
      await Share.share({
        message: `${post.content}\n\n${post.shareUrl}`,
      });
    } catch {
      // User cancelled
    }
  };

  const handleDeletePost = () => {
    if (!post || !post.deleteUrl) return;
    Alert.alert('Hapus Postingan', 'Apakah Anda yakin ingin menghapus postingan ini?', [
      { text: 'Batal', style: 'cancel' },
      {
        text: 'Hapus',
        style: 'destructive',
        onPress: async () => {
          try {
            await deleteSosmedPost(post.deleteUrl!, csrfToken);
            Alert.alert('Berhasil', 'Postingan berhasil dihapus.');
            router.back();
          } catch {
            Alert.alert('Gagal', 'Terjadi kesalahan saat menghapus postingan.');
          }
        },
      },
    ]);
  };

  const handleDeleteReply = (comment: SosmedComment) => {
    if (!comment.deleteUrl) return;
    Alert.alert('Hapus Komentar', 'Hapus komentar ini?', [
      { text: 'Batal', style: 'cancel' },
      {
        text: 'Hapus',
        style: 'destructive',
        onPress: async () => {
          try {
            await deleteSosmedReply(comment.deleteUrl!, csrfToken);
            setComments(prev => prev.filter(c => c.id !== comment.id));
            if (post) {
              setPost({ ...post, commentsCount: Math.max(0, post.commentsCount - 1) });
            }
          } catch {
            Alert.alert('Gagal', 'Tidak dapat menghapus komentar.');
          }
        },
      },
    ]);
  };

  const handleSendReply = async () => {
    if (!replyText.trim() || !post) return;
    setSubmitting(true);
    try {
      await createSosmedReply({
        parentId: post.id,
        content: replyText.trim(),
        csrfToken,
      });
      setReplyText('');
      if (code) await loadDetail(code);
    } catch (e: any) {
      Alert.alert('Gagal Mengirim', e.message || 'Gagal mengirimkan komentar.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView edges={['top', 'left', 'right']} className="flex-1 bg-[#f4f4f0]">
      {/* Enlarged Neobrutalist Detail Header */}
      <View className="px-3.5 py-2.5 bg-white border-b-2 border-black flex-row items-center justify-between z-10">
        <View className="flex-row items-center gap-3">
          <BackButton onPress={() => router.back()} size="md" />

          <Text className="font-black text-black text-base">
            Detail Postingan
          </Text>
        </View>

        <TouchableOpacity
          onPress={() => code && loadDetail(code)}
          className="w-10 h-10 rounded-lg border-2 border-black bg-white border-b-[3px] border-r-[3px] items-center justify-center active:translate-y-0.5"
          activeOpacity={0.8}
        >
          <Feather name="rotate-cw" size={18} color="#000" />
        </TouchableOpacity>
      </View>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        {loading ? (
          <View className="flex-1 items-center justify-center">
            <ActivityIndicator size="small" color="#000" />
            <Text className="font-bold text-black/60 text-xs uppercase mt-2.5 tracking-wider">
              Memuat Postingan...
            </Text>
          </View>
        ) : post ? (
          <View className="flex-1">
            <ScrollView
              className="flex-1"
              contentContainerStyle={{ padding: 8, paddingBottom: 24 }}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              {/* Main Post Card */}
              <View className="bg-white border-2 border-black rounded-xl p-3 border-b-[3px] border-r-[3px] mb-2.5">
                {/* Author Info */}
                <View className="flex-row items-start justify-between">
                  <TouchableOpacity
                    onPress={() => {
                      let username = post.author.username || '';
                      if (!username && post.author.profileUrl) {
                        username = post.author.profileUrl.split('/').pop()?.split('?')[0]?.split('#')[0] || '';
                      }
                      if (!username && post.author.name) {
                        username = post.author.name.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '');
                      }
                      router.push({
                        pathname: '/layanan-fst-user',
                        params: {
                          username,
                          initialName: post.author.name,
                          initialAvatar: post.author.avatar,
                          initialProdi: post.author.prodi,
                        },
                      });
                    }}
                    activeOpacity={0.7}
                    className="flex-row items-center gap-2.5 flex-1"
                  >
                    <Image
                      source={{ uri: post.author.avatar }}
                      className="w-10 h-10 rounded-full border border-black/30 bg-slate-200"
                    />
                    <View className="flex-1">
                      <Text className="font-black text-black text-base" numberOfLines={1}>
                        {post.author.name}
                      </Text>
                      <View className="flex-row items-center gap-1.5 mt-0.5 flex-wrap">
                        <Text className="text-black/50 text-xs font-semibold">{post.createdAt}</Text>
                        <Text className="text-black/30 text-xs">•</Text>
                        <Feather name="globe" size={11} color="#65676B" />
                        {post.author.prodi ? (
                          <Text className="text-black/70 text-xs font-bold">
                            • {post.author.prodi}
                          </Text>
                        ) : null}
                      </View>
                    </View>
                  </TouchableOpacity>

                  {post.canDelete && (
                    <TouchableOpacity
                      onPress={handleDeletePost}
                      className="p-1.5 rounded-full bg-[#f0f2f5]"
                    >
                      <Feather name="trash-2" size={13} color="#dc2626" />
                    </TouchableOpacity>
                  )}
                </View>

                {/* Content */}
                <HyperlinkText className="text-black font-normal text-sm leading-6 mt-2.5">
                  {post.content}
                </HyperlinkText>

                {/* Media Attachments */}
                {post.media.length > 0 && (
                  <View className="mt-2.5 gap-2">
                    {post.media.map((m, idx) => (
                      <View key={idx} className="w-full">
                        {m.type === 'image' ? (
                          <Image
                            source={{ uri: m.url }}
                            className="w-full h-52 bg-slate-100 rounded-lg"
                            resizeMode="cover"
                          />
                        ) : (
                          <View className="p-2 bg-[#f0f2f5] border border-black/20 rounded-md flex-row items-center gap-1.5">
                            <Feather name="paperclip" size={13} color="black" />
                            <Text className="text-[11px] font-bold text-black flex-1" numberOfLines={1}>
                              {m.name || 'Lampiran Berkas'}
                            </Text>
                          </View>
                        )}
                      </View>
                    ))}
                  </View>
                )}

                {/* Metrics Bar */}
                <View className="px-1 py-1.5 flex-row items-center justify-between border-t border-black/5 mt-2">
                  <View className="flex-row items-center gap-1">
                    <View className="w-4 h-4 rounded-full bg-[#1877F2] items-center justify-center">
                      <Feather name="thumbs-up" size={9} color="white" />
                    </View>
                    <Text className="text-[11px] font-semibold text-black/60">
                      {post.likesCount}
                    </Text>
                  </View>

                  <Text className="text-[11px] font-semibold text-black/60">
                    {post.commentsCount} Komentar
                  </Text>
                </View>

                {/* Facebook Action Buttons */}
                <View className="border-t border-black/10 pt-1 flex-row items-center justify-around">
                  <TouchableOpacity
                    onPress={handleLike}
                    className="flex-1 py-1.5 flex-row items-center justify-center gap-1.5"
                    activeOpacity={0.7}
                  >
                    <Feather
                      name="thumbs-up"
                      size={14}
                      color={post.isLiked ? '#1877F2' : '#65676B'}
                    />
                    <Text
                      className={`font-bold text-xs ${
                        post.isLiked ? 'text-[#1877F2]' : 'text-[#65676B]'
                      }`}
                    >
                      Suka
                    </Text>
                  </TouchableOpacity>

                  <View className="flex-1 py-1.5 flex-row items-center justify-center gap-1.5">
                    <Feather name="message-square" size={14} color="#1877F2" />
                    <Text className="font-bold text-xs text-[#1877F2]">
                      Komentar
                    </Text>
                  </View>

                  <TouchableOpacity
                    onPress={handleShare}
                    className="flex-1 py-1.5 flex-row items-center justify-center gap-1.5"
                    activeOpacity={0.7}
                  >
                    <Feather name="share-2" size={14} color="#65676B" />
                    <Text className="font-bold text-xs text-[#65676B]">
                      Bagikan
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>

              {/* Comments Header */}
              <View className="px-1 py-1 mb-1">
                <Text className="font-black text-black/70 text-[11px] uppercase tracking-wider">
                  Komentar ({comments.length})
                </Text>
              </View>

              {/* Comments List (Facebook Bubble Style) */}
              {comments.length === 0 ? (
                <View className="bg-white border-2 border-black rounded-xl p-5 items-center border-b-[3px] border-r-[3px] mb-3">
                  <Feather name="message-circle" size={24} color="#bbb" />
                  <Text className="font-semibold text-black/40 text-[11px] mt-1.5 text-center">
                    Belum ada komentar. Tulis komentar pertama!
                  </Text>
                </View>
              ) : (
                comments.map((comment, idx) => (
                  <View key={comment.id || idx} className="flex-row items-start gap-2 mb-2.5">
                    <Image
                      source={{ uri: comment.author.avatar }}
                      className="w-8 h-8 rounded-full border border-black/30 bg-slate-200 mt-0.5"
                    />
                    <View className="flex-1">
                      <View className="bg-white border border-black/20 rounded-2xl px-3 py-2 border-b-[2px] border-r-[2px]">
                        <View className="flex-row items-center justify-between">
                          <Text className="font-black text-black text-sm" numberOfLines={1}>
                            {comment.author.name}
                          </Text>
                          {comment.canDelete && (
                            <TouchableOpacity
                              onPress={() => handleDeleteReply(comment)}
                              className="p-0.5"
                            >
                              <Feather name="trash-2" size={12} color="#dc2626" />
                            </TouchableOpacity>
                          )}
                        </View>
                        <HyperlinkText className="text-black font-normal text-sm mt-1 leading-5">
                          {comment.content}
                        </HyperlinkText>
                      </View>
                      <Text className="text-black/50 text-[10px] font-semibold ml-2.5 mt-0.5">
                        {comment.createdAt}
                      </Text>
                    </View>
                  </View>
                ))
              )}
            </ScrollView>

            {/* Neobrutalist Bottom Comment Composer */}
            <View
              style={{ paddingBottom: Math.max(insets.bottom, 8) }}
              className="p-3 bg-white border-t-2 border-black flex-row items-center gap-2"
            >
              <TextInput
                value={replyText}
                onChangeText={setReplyText}
                placeholder="Tulis komentar..."
                placeholderTextColor="#888"
                className="flex-1 bg-[#f4f4f0] border-2 border-black rounded-lg px-3.5 py-2 text-sm font-medium text-black border-b-[2px] border-r-[2px]"
                multiline
                maxLength={500}
              />
              <TouchableOpacity
                onPress={handleSendReply}
                disabled={submitting || !replyText.trim()}
                className={`w-10 h-10 rounded-lg border-2 border-black items-center justify-center border-b-[3px] border-r-[3px] active:translate-y-0.5 ${
                  replyText.trim() ? 'bg-[#ffde59]' : 'bg-slate-200 opacity-60'
                }`}
                activeOpacity={0.8}
              >
                {submitting ? (
                  <ActivityIndicator size="small" color="#000" />
                ) : (
                  <Feather
                    name="send"
                    size={16}
                    color="black"
                  />
                )}
              </TouchableOpacity>
            </View>
          </View>
        ) : null}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
