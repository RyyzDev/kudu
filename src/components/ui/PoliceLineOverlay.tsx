import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

interface PoliceLineOverlayProps {
  label?: string;
  badgeText?: string;
}

export function PoliceLineOverlay({
  label = 'SEGERA HADIR',
  badgeText = 'SEDANG DALAM PENGEMBANGAN',
}: PoliceLineOverlayProps) {
  const repeatingText = `⚠️  ${label}  •  ${label}  •  ${label}  •  ${label}  •  ${label}  ⚠️`;

  return (
    <View
      style={StyleSheet.absoluteFill}
      className="items-center justify-center overflow-hidden z-20"
      pointerEvents="none"
    >
      {/* Subtle translucent backdrop */}
      <View style={StyleSheet.absoluteFill} className="bg-white/30" />

      {/* Police Line 1 (Diagonal Top-Left to Bottom-Right) */}
      <View
        style={{
          transform: [{ rotate: '-18deg' }, { scaleX: 1.5 }],
          shadowColor: '#000',
          shadowOffset: { width: 3, height: 3 },
          shadowOpacity: 0.35,
          shadowRadius: 0,
          elevation: 6,
        }}
        className="w-[150%] py-2.5 bg-[#ffde59] border-y-[3px] border-black items-center justify-center my-[-18px]"
      >
        <Text
          numberOfLines={1}
          className="font-black text-black text-xs uppercase tracking-widest text-center"
        >
          {repeatingText}
        </Text>
      </View>

      {/* Police Line 2 (Diagonal Bottom-Left to Top-Right) */}
      <View
        style={{
          transform: [{ rotate: '18deg' }, { scaleX: 1.5 }],
          shadowColor: '#000',
          shadowOffset: { width: 3, height: 3 },
          shadowOpacity: 0.35,
          shadowRadius: 0,
          elevation: 8,
        }}
        className="w-[150%] py-2.5 bg-[#ffde59] border-y-[3px] border-black items-center justify-center my-[-18px]"
      >
        <Text
          numberOfLines={1}
          className="font-black text-black text-xs uppercase tracking-widest text-center"
        >
          {repeatingText}
        </Text>
      </View>

      {/* Center Crossing Badge */}
      <View
        style={{ elevation: 12 }}
        className="mt-3 bg-black border-2 border-black rounded-xl px-5 py-2.5 border-b-[4px] border-r-[4px] items-center"
      >
        <Text className="font-black text-[#ffde59] text-sm uppercase tracking-wider">
          🚧 {label} 🚧
        </Text>
        {badgeText ? (
          <Text className="font-bold text-white text-[10px] uppercase tracking-wide mt-0.5">
            {badgeText}
          </Text>
        ) : null}
      </View>
    </View>
  );
}
