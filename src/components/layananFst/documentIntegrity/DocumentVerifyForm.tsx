import React, { useState } from 'react';
import { View, Text, TouchableOpacity, ActivityIndicator } from 'react-native';
import { Feather } from '@expo/vector-icons';
import * as DocumentPicker from 'expo-document-picker';

interface DocumentVerifyFormProps {
  onVerify: (
    uri: string,
    name: string
  ) => Promise<{ valid: boolean; message: string; hash?: string }>;
}

export function DocumentVerifyForm({ onVerify }: DocumentVerifyFormProps) {
  const [selectedFile, setSelectedFile] = useState<{ uri: string; name: string } | null>(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{ valid: boolean; message: string; hash?: string } | null>(null);

  const handlePickDocument = async () => {
    try {
      const res = await DocumentPicker.getDocumentAsync({
        type: 'application/pdf',
        copyToCacheDirectory: true,
      });

      if (!res.canceled && res.assets && res.assets.length > 0) {
        const asset = res.assets[0];
        setSelectedFile({
          uri: asset.uri,
          name: asset.name,
        });
        setResult(null);
      }
    } catch (err) {
      console.warn('[DocumentVerifyForm] Gagal memilih dokumen:', err);
    }
  };

  const handleVerify = async () => {
    if (!selectedFile) return;
    try {
      setLoading(true);
      const res = await onVerify(selectedFile.uri, selectedFile.name);
      setResult(res);
    } catch (err: any) {
      setResult({
        valid: false,
        message: err?.message || 'Terjadi kesalahan saat memverifikasi PDF.',
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <View className="bg-white border-2 border-black rounded-xl p-3.5 border-b-[3px] border-r-[3px] gap-3">
      <View className="flex-row items-center gap-2">
        <View className="w-8 h-8 rounded-lg bg-[#c1ff72] border border-black items-center justify-center">
          <Feather name="shield" size={16} color="#000" />
        </View>
        <View className="flex-1">
          <Text className="text-xs font-black uppercase text-black">
            Verifikasi Keaslian PDF
          </Text>
          <Text className="text-[11px] font-medium text-black/60">
            Periksa keabsahan dan integritas hash dokumen PDF
          </Text>
        </View>
      </View>

      {/* Pick File Area */}
      <TouchableOpacity
        activeOpacity={0.8}
        onPress={handlePickDocument}
        className="p-3 border-2 border-dashed border-black rounded-xl bg-slate-50 items-center justify-center gap-1.5"
      >
        <Feather name="upload-cloud" size={24} color="#000" />
        <Text className="text-xs font-black text-black">
          {selectedFile ? selectedFile.name : 'Pilih File PDF untuk Diverifikasi'}
        </Text>
        <Text className="text-[10px] font-bold text-black/50">
          {selectedFile ? 'Ketuk untuk mengganti file' : 'Maksimal ukuran sesuai ketentuan'}
        </Text>
      </TouchableOpacity>

      {/* Submit Button */}
      {selectedFile && (
        <TouchableOpacity
          activeOpacity={0.8}
          onPress={handleVerify}
          disabled={loading}
          className="p-3 bg-black rounded-xl border border-black flex-row items-center justify-center gap-2"
        >
          {loading ? (
            <ActivityIndicator size="small" color="#fff" />
          ) : (
            <>
              <Feather name="check-circle" size={16} color="#fff" />
              <Text className="text-xs font-black uppercase text-white">
                Verifikasi Integritas File
              </Text>
            </>
          )}
        </TouchableOpacity>
      )}

      {/* Verification Result */}
      {result && (
        <View
          className={`p-3 rounded-xl border-2 border-black border-b-[3px] border-r-[3px] gap-1 ${
            result.valid ? 'bg-[#c1ff72]' : 'bg-[#fee2e2]'
          }`}
        >
          <View className="flex-row items-center gap-1.5">
            <Feather
              name={result.valid ? 'check-circle' : 'alert-triangle'}
              size={16}
              color="#000"
            />
            <Text className="text-xs font-black uppercase text-black">
              {result.valid ? 'Dokumen Valid & Asli' : 'Dokumen Tidak Cocok'}
            </Text>
          </View>
          <Text className="text-xs font-medium text-black/80 mt-0.5">
            {result.message}
          </Text>
          {result.hash && (
            <View className="mt-1 bg-white/80 p-1.5 rounded border border-black/10">
              <Text className="text-[9px] font-mono text-black">
                Hash: {result.hash}
              </Text>
            </View>
          )}
        </View>
      )}
    </View>
  );
}
