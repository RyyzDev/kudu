import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { DocumentListItem } from '../../../services/layananFst/layananFstDocumentTypes';
import { DocumentStatusBadge } from './DocumentStatusBadge';

interface DocumentListCardProps {
  item: DocumentListItem;
  onPress: () => void;
  onReject?: () => void;
}

export function DocumentListCard({ item, onPress, onReject }: DocumentListCardProps) {
  return (
    <TouchableOpacity
      activeOpacity={0.8}
      onPress={onPress}
      className="bg-white border-2 border-black rounded-xl p-3.5 border-b-[3px] border-r-[3px] mb-3"
    >
      {/* Top Header: Status & Date */}
      <View className="flex-row items-center justify-between mb-2">
        <DocumentStatusBadge statusType={item.statusType} label={item.statusLabel} />
        <Text className="text-[11px] font-bold text-black/50">{item.createdAt}</Text>
      </View>

      {/* Title */}
      <Text className="font-black text-black text-sm mb-1 leading-5" numberOfLines={2}>
        {item.title}
      </Text>

      {/* Uploader */}
      <View className="flex-row items-center gap-1.5 mb-2.5">
        <Feather name="user" size={12} color="#4b5563" />
        <Text className="text-xs font-semibold text-black/70">
          Oleh: <Text className="font-black text-black">{item.uploaderName}</Text>
        </Text>
      </View>

      {/* Signers list (if any) */}
      {item.signers && item.signers.length > 0 && (
        <View className="mb-3 pt-2 border-t border-black/10">
          <Text className="text-[10px] font-black uppercase text-black/40 mb-1.5">
            Penerima TTD:
          </Text>
          <View className="flex-row flex-wrap gap-1.5">
            {item.signers.map((s, idx) => (
              <View
                key={idx}
                className={`flex-row items-center gap-1 px-2 py-0.5 rounded border border-black ${
                  s.signed ? 'bg-[#c1ff72]' : 'bg-slate-100'
                }`}
              >
                <Feather
                  name={s.signed ? 'check-circle' : 'clock'}
                  size={10}
                  color={s.signed ? '#15803d' : '#64748b'}
                />
                <Text className="text-[10px] font-bold text-black" numberOfLines={1}>
                  {s.name}
                </Text>
              </View>
            ))}
          </View>
        </View>
      )}

      {/* Action Bar */}
      <View className="flex-row items-center justify-end gap-2 pt-2 border-t border-black/10">
        {onReject && item.statusType !== 'rejected' && (
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={e => {
              e.stopPropagation();
              onReject();
            }}
            className="px-2.5 py-1 bg-[#fee2e2] border border-black rounded-lg flex-row items-center gap-1"
          >
            <Feather name="x-circle" size={12} color="#dc2626" />
            <Text className="text-[11px] font-black text-[#dc2626]">Tolak</Text>
          </TouchableOpacity>
        )}

        <TouchableOpacity
          activeOpacity={0.8}
          onPress={onPress}
          className="px-3 py-1 bg-[#ffde59] border border-black rounded-lg flex-row items-center gap-1"
        >
          <Text className="text-[11px] font-black text-black uppercase">Detail</Text>
          <Feather name="arrow-right" size={12} color="#000" />
        </TouchableOpacity>
      </View>
    </TouchableOpacity>
  );
}
