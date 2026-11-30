import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { DocumentVersion } from '../../../services/layananFst/layananFstDocumentTypes';

interface DocumentVersionHistoryProps {
  versions: DocumentVersion[];
  onDownload?: (url: string, version?: number) => void;
}

export function DocumentVersionHistory({
  versions,
  onDownload,
}: DocumentVersionHistoryProps) {
  if (!versions || versions.length === 0) return null;

  return (
    <View className="bg-white border-2 border-black rounded-xl p-3.5 border-b-[3px] border-r-[3px] mb-3">
      <View className="flex-row items-center justify-between mb-3">
        <Text className="text-xs font-black uppercase tracking-wider text-black">
          History Versi & Integritas
        </Text>
        <Text className="text-[11px] font-bold text-black/50">
          {versions.length} Versi
        </Text>
      </View>

      <View className="gap-2.5">
        {versions.map((v, idx) => (
          <View
            key={idx}
            className="p-2.5 rounded-lg border border-black/20 bg-slate-50 gap-2"
          >
            <View className="flex-row items-center justify-between">
              <View className="flex-row items-center gap-1.5">
                <View className="px-1.5 py-0.2 bg-black rounded">
                  <Text className="text-[10px] font-black text-white">
                    v{v.version}
                  </Text>
                </View>
                <View className="px-1.5 py-0.2 bg-[#ffde59] border border-black rounded">
                  <Text className="text-[9px] font-black uppercase text-black">
                    {v.action}
                  </Text>
                </View>
                <Text className="text-[10px] font-bold text-black/50">
                  {v.fileSize}
                </Text>
              </View>

              {onDownload && (
                <TouchableOpacity
                  activeOpacity={0.8}
                  onPress={() => onDownload(v.downloadUrl, v.version)}
                  className="px-2 py-0.5 bg-white border border-black rounded flex-row items-center gap-1"
                >
                  <Feather name="eye" size={11} color="#000" />
                  <Text className="text-[10px] font-black text-black">Lihat PDF</Text>
                </TouchableOpacity>
              )}
            </View>

            {/* Hash SHA-256 */}
            <View className="bg-slate-200/70 p-1.5 rounded border border-black/10">
              <Text className="text-[9px] font-mono text-black/80" numberOfLines={1}>
                SHA-256: {v.hash}
              </Text>
            </View>
          </View>
        ))}
      </View>
    </View>
  );
}
