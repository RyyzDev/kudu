import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ActivityIndicator,
  TextInput,
  Image,
  Alert,
  ScrollView,
  Platform,
  KeyboardAvoidingView,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { BackButton } from '../components/ui/BackButton';
import { createSosmedPost } from '../services/layananFst/layananFstSosmedService';

export default function LayananFstCreateScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{
    csrfToken?: string;
    userName?: string;
    userAvatar?: string;
    userProdi?: string;
  }>();

  const [content, setContent] = useState('');
  const [visibility, setVisibility] = useState<'public' | 'internal'>('public');
  const [selectedImage, setSelectedImage] = useState<{
    uri: string;
    name: string;
    type: string;
  } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const csrfToken = params.csrfToken || '';
  const userName = params.userName || 'Anda';
  const userAvatar =
    params.userAvatar ||
    'https://ui-avatars.com/api/?name=User&background=1877F2&color=fff';
  const userProdi = params.userProdi || 'Fakultas Sains dan Teknologi';

  const handlePickImage = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        quality: 0.8,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        const asset = result.assets[0];
        setSelectedImage({
          uri: asset.uri,
          name: asset.fileName || 'image_' + Date.now() + '.jpg',
          type: asset.mimeType || 'image/jpeg',
        });
      }
    } catch {
      Alert.alert('Gagal', 'Tidak dapat membuka galeri perangkat.');
    }
  };

  const handleRemoveImage = () => {
    setSelectedImage(null);
  };

  const handleSubmit = async () => {
    if (!content.trim() && !selectedImage) {
      Alert.alert('Perhatian', 'Isi utasan atau pilih gambar terlebih dahulu.');
      return;
    }

    setSubmitting(true);
    try {
      await createSosmedPost({
        content: content.trim(),
        visibility,
        csrfToken,
        mediaFiles: selectedImage ? [selectedImage] : undefined,
      });

      Alert.alert('Berhasil! 🚀', 'Postingan Anda berhasil diterbitkan.', [
        {
          text: 'OK',
          onPress: () => router.back(),
        },
      ]);
    } catch (e: any) {
      Alert.alert('Gagal Memposting', e.message || 'Terjadi kesalahan saat memposting.');
    } finally {
      setSubmitting(false);
    }
  };

  const canSubmit = (content.trim().length > 0 || selectedImage !== null) && !submitting;

  return (
    <SafeAreaView edges={['top', 'left', 'right']} className="flex-1 bg-[#f4f4f0]">
      {/* Top Header */}
      <View className="px-3.5 py-2.5 bg-white border-b-2 border-black flex-row items-center justify-between z-10">
        <View className="flex-row items-center gap-2.5">
          <BackButton onPress={() => router.back()} size="md" />
          <Text className="font-black text-black text-base">Buat Utasan</Text>
        </View>

        <TouchableOpacity
          onPress={handleSubmit}
          disabled={!canSubmit}
          className={`px-4 py-2 rounded-lg border-2 border-black border-b-[3px] border-r-[3px] active:translate-y-0.5 ${
            canSubmit ? 'bg-[#ffde59]' : 'bg-slate-200 opacity-60'
          }`}
          activeOpacity={0.8}
        >
          {submitting ? (
            <ActivityIndicator size="small" color="#000" />
          ) : (
            <Text className="font-black text-black text-xs uppercase tracking-wider">
              Posting
            </Text>
          )}
        </TouchableOpacity>
      </View>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          className="flex-1 p-3.5"
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ paddingBottom: Math.max(insets.bottom + 60, 80) }}
        >
          {/* Author info & Visibility Selector */}
          <View className="bg-white border-2 border-black rounded-xl p-3 mb-3 border-b-[3px] border-r-[3px] flex-row items-center justify-between">
            <View className="flex-row items-center gap-2.5 flex-1 pr-2">
              <Image
                source={{ uri: userAvatar }}
                className="w-11 h-11 rounded-full border border-black bg-slate-200"
              />
              <View className="flex-1">
                <Text className="font-black text-black text-sm" numberOfLines={1}>
                  {userName}
                </Text>
                <Text className="text-black/60 text-xs font-semibold" numberOfLines={1}>
                  {userProdi}
                </Text>
              </View>
            </View>

            {/* Visibility Toggle Button */}
            <TouchableOpacity
              onPress={() => setVisibility(prev => (prev === 'public' ? 'internal' : 'public'))}
              className={`px-3 py-1.5 rounded-lg border-2 border-black border-b-[2px] border-r-[2px] flex-row items-center gap-1.5 ${
                visibility === 'public' ? 'bg-[#c1ff72]' : 'bg-[#fed7aa]'
              }`}
              activeOpacity={0.8}
            >
              <Feather
                name={visibility === 'public' ? 'globe' : 'lock'}
                size={13}
                color="black"
              />
              <Text className="font-black text-black text-[11px] uppercase">
                {visibility === 'public' ? 'Publik' : 'Internal'}
              </Text>
            </TouchableOpacity>
          </View>

          {/* Text Input Card */}
          <View className="bg-white border-2 border-black rounded-xl p-3.5 border-b-[3px] border-r-[3px]">
            <TextInput
              value={content}
              onChangeText={setContent}
              placeholder={`Apa yang Anda pikirkan, ${userName.split(' ')[0]}?`}
              placeholderTextColor="#9ca3af"
              multiline
              autoFocus
              textAlignVertical="top"
              className="text-black text-base font-medium min-h-[140px]"
            />

            {/* Selected Image Preview with remove button */}
            {selectedImage && (
              <View className="relative mt-3 rounded-xl overflow-hidden border-2 border-black border-b-[3px] border-r-[3px]">
                <Image
                  source={{ uri: selectedImage.uri }}
                  className="w-full h-64 bg-slate-100"
                  resizeMode="cover"
                />
                <TouchableOpacity
                  onPress={handleRemoveImage}
                  className="absolute top-2.5 right-2.5 w-8 h-8 rounded-full bg-black/80 items-center justify-center border border-white active:scale-95"
                  activeOpacity={0.8}
                >
                  <Feather name="x" size={16} color="white" />
                </TouchableOpacity>
              </View>
            )}
          </View>

          {/* Attachment Toolbar Bar */}
          <View className="bg-white border-2 border-black rounded-xl p-3 mt-3 border-b-[3px] border-r-[3px]">
            <Text className="font-black text-black uppercase text-xs tracking-wider mb-2.5">
              Tambahkan ke Postingan
            </Text>

            <View className="flex-row items-center gap-2">
              <TouchableOpacity
                onPress={handlePickImage}
                className="flex-1 flex-row items-center justify-center gap-2 py-2.5 px-3 bg-[#f4f4f0] border-2 border-black rounded-lg border-b-[3px] border-r-[3px] active:translate-y-0.5"
                activeOpacity={0.8}
              >
                <Feather name="image" size={18} color="#10b981" />
                <Text className="font-black text-black text-xs uppercase">
                  {selectedImage ? 'Ubah Gambar' : 'Foto / Galeri'}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => setVisibility(prev => (prev === 'public' ? 'internal' : 'public'))}
                className="flex-1 flex-row items-center justify-center gap-2 py-2.5 px-3 bg-[#f4f4f0] border-2 border-black rounded-lg border-b-[3px] border-r-[3px] active:translate-y-0.5"
                activeOpacity={0.8}
              >
                <Feather
                  name={visibility === 'public' ? 'globe' : 'lock'}
                  size={17}
                  color={visibility === 'public' ? '#1877F2' : '#f59e0b'}
                />
                <Text className="font-black text-black text-xs uppercase">
                  {visibility === 'public' ? 'Publik' : 'Internal'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
