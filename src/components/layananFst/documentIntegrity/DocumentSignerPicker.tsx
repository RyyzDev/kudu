import React, { useState, useMemo } from 'react';
import { View, Text, TextInput, TouchableOpacity, FlatList } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { DocumentSignerOption } from '../../../services/layananFst/layananFstDocumentTypes';
import { searchSignerOptions } from '../../../services/layananFst/layananFstDocumentService';

interface DocumentSignerPickerProps {
  options: DocumentSignerOption[];
  selected: number[];
  onChange: (selected: number[]) => void;
}

export function DocumentSignerPicker({
  options,
  selected,
  onChange,
}: DocumentSignerPickerProps) {
  const [query, setQuery] = useState('');

  const filteredOptions = useMemo(() => {
    return searchSignerOptions(query, options);
  }, [query, options]);

  const toggleSelect = (id: number) => {
    if (selected.includes(id)) {
      onChange(selected.filter(item => item !== id));
    } else {
      onChange([...selected, id]);
    }
  };

  const selectedObjects = useMemo(() => {
    const set = new Set(selected);
    return options.filter(opt => set.has(opt.id));
  }, [selected, options]);

  return (
    <View className="gap-2">
      <View className="flex-row items-center justify-between">
        <Text className="text-xs font-black uppercase tracking-wider text-black">
          Pilih Penandatangan / Penerima
        </Text>
        <Text className="text-xs font-bold text-black/60">
          {selected.length} dipilih
        </Text>
      </View>

      {/* Selected Chips */}
      {selectedObjects.length > 0 && (
        <View className="flex-row flex-wrap gap-1.5 p-2 bg-slate-100 rounded-xl border border-black">
          {selectedObjects.map(item => (
            <TouchableOpacity
              key={item.id}
              activeOpacity={0.8}
              onPress={() => toggleSelect(item.id)}
              className="flex-row items-center gap-1 px-2 py-1 bg-[#ffde59] border border-black rounded-lg"
            >
              <Text className="text-[11px] font-black text-black" numberOfLines={1}>
                {item.label.split('-')[0].trim()}
              </Text>
              <Feather name="x" size={12} color="#000" />
            </TouchableOpacity>
          ))}
        </View>
      )}

      {/* Search Bar */}
      <View className="flex-row items-center bg-white border-2 border-black rounded-xl px-3 py-2 border-b-[3px] border-r-[3px]">
        <Feather name="search" size={16} color="#4b5563" />
        <TextInput
          placeholder="Cari nama, NIM, NIP, atau email..."
          placeholderTextColor="#9ca3af"
          value={query}
          onChangeText={setQuery}
          className="flex-1 ml-2 text-xs font-bold text-black p-0"
        />
        {query.length > 0 && (
          <TouchableOpacity onPress={() => setQuery('')}>
            <Feather name="x-circle" size={16} color="#6b7280" />
          </TouchableOpacity>
        )}
      </View>

      {/* Options List */}
      <View className="bg-white border-2 border-black rounded-xl max-h-48 border-b-[3px] border-r-[3px] overflow-hidden">
        {filteredOptions.length === 0 ? (
          <View className="p-4 items-center justify-center">
            <Text className="text-xs font-bold text-black/50">
              {options.length === 0
                ? 'Memuat data pengguna...'
                : 'Tidak ada pengguna ditemukan'}
            </Text>
          </View>
        ) : (
          <FlatList
            data={filteredOptions}
            keyExtractor={item => String(item.id)}
            nestedScrollEnabled
            keyboardShouldPersistTaps="handled"
            renderItem={({ item }) => {
              const isChecked = selected.includes(item.id);
              return (
                <TouchableOpacity
                  activeOpacity={0.7}
                  onPress={() => toggleSelect(item.id)}
                  className={`flex-row items-center justify-between p-2.5 border-b border-black/10 ${
                    isChecked ? 'bg-[#ffde59]/30' : ''
                  }`}
                >
                  <View className="flex-1 mr-2">
                    <Text className="text-xs font-bold text-black" numberOfLines={1}>
                      {item.label}
                    </Text>
                  </View>
                  <View
                    className={`w-5 h-5 rounded border border-black items-center justify-center ${
                      isChecked ? 'bg-black' : 'bg-white'
                    }`}
                  >
                    {isChecked && <Feather name="check" size={12} color="#fff" />}
                  </View>
                </TouchableOpacity>
              );
            }}
          />
        )}
      </View>
    </View>
  );
}
