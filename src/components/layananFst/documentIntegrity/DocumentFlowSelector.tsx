import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { DocumentFlowType } from '../../../services/layananFst/layananFstDocumentTypes';

interface DocumentFlowSelectorProps {
  selected: DocumentFlowType;
  onChange: (flow: DocumentFlowType) => void;
}

export function DocumentFlowSelector({ selected, onChange }: DocumentFlowSelectorProps) {
  const options: { key: DocumentFlowType; title: string; desc: string; icon: any }[] = [
    {
      key: 'direct',
      title: 'Tanda Tangani Sendiri',
      desc: 'Bubuhkan TTD & QR Code mandiri dengan drag posisi tanda tangan.',
      icon: 'edit-3',
    },
    {
      key: 'request',
      title: 'Minta TTD Orang Lain',
      desc: 'Pilih penerima dokumen untuk meminta penandatanganan dari mereka.',
      icon: 'users',
    },
  ];

  return (
    <View className="gap-2.5">
      <Text className="text-xs font-black uppercase tracking-wider text-black">
        Jenis Alur Penandatanganan
      </Text>
      <View className="flex-row gap-2.5">
        {options.map(opt => {
          const isSelected = selected === opt.key;
          return (
            <TouchableOpacity
              key={opt.key}
              activeOpacity={0.8}
              onPress={() => onChange(opt.key)}
              className={`flex-1 p-3 rounded-xl border-2 border-black border-b-[3px] border-r-[3px] ${
                isSelected ? 'bg-[#ffde59]' : 'bg-white'
              }`}
            >
              <View className="flex-row items-center justify-between mb-2">
                <View
                  className={`w-7 h-7 rounded-lg border border-black items-center justify-center ${
                    isSelected ? 'bg-black' : 'bg-slate-100'
                  }`}
                >
                  <Feather
                    name={opt.icon}
                    size={14}
                    color={isSelected ? '#fff' : '#000'}
                  />
                </View>
                {isSelected && (
                  <View className="w-5 h-5 rounded-full bg-black items-center justify-center">
                    <Feather name="check" size={12} color="#fff" />
                  </View>
                )}
              </View>
              <Text className="font-black text-black text-xs mb-1">{opt.title}</Text>
              <Text className="text-[11px] font-medium text-black/70 leading-4">
                {opt.desc}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}
