import React from 'react';
import { View, Text } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { DocumentDetailSigner } from '../../../services/layananFst/layananFstDocumentTypes';

interface DocumentSignersTableProps {
  signers: DocumentDetailSigner[];
}

export function DocumentSignersTable({ signers }: DocumentSignersTableProps) {
  if (!signers || signers.length === 0) return null;

  return (
    <View className="bg-white border-2 border-black rounded-xl p-3.5 border-b-[3px] border-r-[3px] mb-3">
      <View className="flex-row items-center justify-between mb-3">
        <Text className="text-xs font-black uppercase tracking-wider text-black">
          Pihak Terkait & Status TTE
        </Text>
        <Text className="text-[11px] font-bold text-black/50">
          {signers.length} Orang
        </Text>
      </View>

      <View className="gap-2">
        {signers.map((s, idx) => (
          <View
            key={idx}
            className="p-2.5 rounded-lg border border-black/20 bg-slate-50 flex-row items-center justify-between"
          >
            <View className="flex-1 mr-2">
              <Text className="text-xs font-black text-black" numberOfLines={1}>
                {s.name}
              </Text>
              {s.email ? (
                <Text className="text-[10px] font-medium text-black/60" numberOfLines={1}>
                  {s.email}
                </Text>
              ) : null}
              <Text className="text-[10px] font-bold text-black/40 mt-0.5">
                {s.role}
              </Text>
            </View>

            <View
              className={`px-2 py-0.5 rounded border border-black flex-row items-center gap-1 ${
                s.signed ? 'bg-[#c1ff72]' : 'bg-[#fed7aa]'
              }`}
            >
              <Feather
                name={s.signed ? 'check-circle' : 'clock'}
                size={11}
                color={s.signed ? '#15803d' : '#ea580c'}
              />
              <Text className="text-[10px] font-black text-black">
                {s.status}
              </Text>
            </View>
          </View>
        ))}
      </View>
    </View>
  );
}
