import React from 'react';
import { TouchableOpacity, Text, TouchableOpacityProps } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useRouter } from 'expo-router';

export interface BackButtonProps extends TouchableOpacityProps {
  onPress?: () => void;
  label?: string;
  size?: 'sm' | 'md';
}

export function BackButton({
  onPress,
  label,
  size = 'sm',
  className = '',
  ...props
}: BackButtonProps) {
  const router = useRouter();
  const handlePress = onPress || (() => router.back());

  if (label) {
    return (
      <TouchableOpacity
        onPress={handlePress}
        className={`flex-row items-center gap-1.5 border-2 border-black bg-white px-3 py-1.5 rounded-lg border-b-[4px] border-r-[4px] active:translate-y-0.5 ${className}`}
        activeOpacity={0.8}
        {...props}
      >
        <Feather name="arrow-left" size={16} color="black" />
        <Text className="font-black text-black uppercase text-xs">{label}</Text>
      </TouchableOpacity>
    );
  }

  const dimensions = size === 'md' ? 'w-10 h-10' : 'w-8 h-8';
  const iconSize = size === 'md' ? 20 : 16;

  return (
    <TouchableOpacity
      onPress={handlePress}
      className={`items-center justify-center border-2 border-black bg-white ${dimensions} rounded-lg border-b-[3px] border-r-[3px] active:translate-y-0.5 ${className}`}
      activeOpacity={0.8}
      {...props}
    >
      <Feather name="arrow-left" size={iconSize} color="black" />
    </TouchableOpacity>
  );
}
