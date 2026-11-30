import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { Feather } from '@expo/vector-icons';

interface DocumentWidthSliderProps {
  value: number;
  onChange: (val: number) => void;
  min?: number;
  max?: number;
}

export function DocumentWidthSlider({
  value,
  onChange,
  min = 15,
  max = 70,
}: DocumentWidthSliderProps) {
  const clamp = (v: number) => Math.min(max, Math.max(min, v));

  const presets = [25, 35, 50];

  return (
    <View className="bg-white border-2 border-black rounded-xl p-3 border-b-[3px] border-r-[3px] gap-2">
      <View className="flex-row items-center justify-between">
        <Text className="text-xs font-black uppercase tracking-wider text-black">
          Lebar Tanda Tangan
        </Text>
        <View className="px-2 py-0.5 bg-[#ffde59] border border-black rounded">
          <Text className="text-xs font-black text-black">{value} mm</Text>
        </View>
      </View>

      {/* Adjust Controls */}
      <View className="flex-row items-center justify-between gap-2 mt-1">
        <TouchableOpacity
          activeOpacity={0.8}
          onPress={() => onChange(clamp(value - 5))}
          disabled={value <= min}
          className="w-9 h-9 bg-slate-100 border border-black rounded-lg items-center justify-center disabled:opacity-40"
        >
          <Text className="font-black text-sm text-black">-5</Text>
        </TouchableOpacity>

        <TouchableOpacity
          activeOpacity={0.8}
          onPress={() => onChange(clamp(value - 1))}
          disabled={value <= min}
          className="w-9 h-9 bg-slate-100 border border-black rounded-lg items-center justify-center disabled:opacity-40"
        >
          <Feather name="minus" size={16} color="#000" />
        </TouchableOpacity>

        {/* Visual progress bar */}
        <View className="flex-1 h-3 bg-slate-100 border border-black rounded-full overflow-hidden justify-center px-0.5">
          <View
            style={{ width: `${((value - min) / (max - min)) * 100}%` }}
            className="h-2 bg-[#ffde59] rounded-full border border-black"
          />
        </View>

        <TouchableOpacity
          activeOpacity={0.8}
          onPress={() => onChange(clamp(value + 1))}
          disabled={value >= max}
          className="w-9 h-9 bg-slate-100 border border-black rounded-lg items-center justify-center disabled:opacity-40"
        >
          <Feather name="plus" size={16} color="#000" />
        </TouchableOpacity>

        <TouchableOpacity
          activeOpacity={0.8}
          onPress={() => onChange(clamp(value + 5))}
          disabled={value >= max}
          className="w-9 h-9 bg-slate-100 border border-black rounded-lg items-center justify-center disabled:opacity-40"
        >
          <Text className="font-black text-sm text-black">+5</Text>
        </TouchableOpacity>
      </View>

      {/* Presets */}
      <View className="flex-row items-center gap-2 mt-1">
        <Text className="text-[10px] font-bold text-black/50">Preset:</Text>
        {presets.map(p => (
          <TouchableOpacity
            key={p}
            activeOpacity={0.8}
            onPress={() => onChange(p)}
            className={`px-2 py-0.5 border border-black rounded ${
              value === p ? 'bg-black' : 'bg-slate-100'
            }`}
          >
            <Text
              className={`text-[10px] font-black ${
                value === p ? 'text-white' : 'text-black'
              }`}
            >
              {p}mm
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
}
