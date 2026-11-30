import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { DocumentStampType } from '../../../services/layananFst/layananFstDocumentTypes';

interface DocumentStampTypeSelectorProps {
  selected: DocumentStampType;
  onChange: (type: DocumentStampType) => void;
}

export function DocumentStampTypeSelector({
  selected,
  onChange,
}: DocumentStampTypeSelectorProps) {
  const options: { key: DocumentStampType; title: string; icon: any }[] = [
    { key: 'both', title: 'TTD & QR', icon: 'layers' },
    { key: 'signature', title: 'Hanya TTD', icon: 'edit-2' },
    { key: 'qr', title: 'Hanya QR', icon: 'grid' },
  ];

  return (
    <View className="gap-2">
      <Text className="text-xs font-black uppercase tracking-wider text-black">
        Tipe Pembubuhan
      </Text>
      <View className="flex-row gap-2">
        {options.map(opt => {
          const isSelected = selected === opt.key;
          return (
            <TouchableOpacity
              key={opt.key}
              activeOpacity={0.8}
              onPress={() => onChange(opt.key)}
              className={`flex-1 py-2.5 px-2 rounded-xl border-2 border-black border-b-[3px] border-r-[3px] items-center gap-1.5 ${
                isSelected ? 'bg-[#c1ff72]' : 'bg-white'
              }`}
            >
              <Feather name={opt.icon} size={16} color="#000" />
              <Text className="font-black text-black text-xs text-center">
                {opt.title}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}
