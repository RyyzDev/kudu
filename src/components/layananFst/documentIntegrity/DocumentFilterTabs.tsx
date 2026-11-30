import React from 'react';
import { View, Text, TouchableOpacity, ScrollView } from 'react-native';
import { DocumentFilter } from '../../../services/layananFst/layananFstDocumentTypes';

interface DocumentFilterTabsProps {
  activeFilter: DocumentFilter;
  counts: Record<DocumentFilter, number>;
  onFilterChange: (filter: DocumentFilter) => void;
}

const TABS: { key: DocumentFilter; label: string }[] = [
  { key: 'all', label: 'Semua' },
  { key: 'need_my_sign', label: 'Butuh TTD Saya' },
  { key: 'unsigned', label: 'Belum TTD' },
  { key: 'complete', label: 'Selesai' },
];

export function DocumentFilterTabs({
  activeFilter,
  counts,
  onFilterChange,
}: DocumentFilterTabsProps) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      className="py-2.5 px-3 flex-grow-0"
      contentContainerStyle={{ gap: 8 }}
    >
      {TABS.map(tab => {
        const isActive = activeFilter === tab.key;
        const count = counts[tab.key] || 0;

        return (
          <TouchableOpacity
            key={tab.key}
            activeOpacity={0.8}
            onPress={() => onFilterChange(tab.key)}
            className={`px-3.5 py-1.5 rounded-xl border-2 border-black border-b-[3px] border-r-[3px] flex-row items-center gap-2 ${
              isActive ? 'bg-black' : 'bg-white'
            }`}
          >
            <Text
              className={`text-xs font-black uppercase tracking-wider ${
                isActive ? 'text-white' : 'text-black'
              }`}
            >
              {tab.label}
            </Text>
            {count > 0 && (
              <View
                className={`px-1.5 py-0.2 rounded-full border border-black ${
                  isActive ? 'bg-[#ffde59]' : 'bg-slate-200'
                }`}
              >
                <Text className="text-[10px] font-black text-black">
                  {count}
                </Text>
              </View>
            )}
          </TouchableOpacity>
        );
      })}
    </ScrollView>
  );
}
