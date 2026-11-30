import React from 'react';
import { View, Text } from 'react-native';

interface DocumentStatusBadgeProps {
  statusType: 'complete' | 'unsigned' | 'rejected';
  label: string;
}

export function DocumentStatusBadge({ statusType, label }: DocumentStatusBadgeProps) {
  let bgColor = 'bg-[#c1ff72]'; // complete = green
  let textColor = 'text-black';

  if (statusType === 'unsigned') {
    bgColor = 'bg-[#93c5fd]'; // unsigned = soft blue
    textColor = 'text-black';
  } else if (statusType === 'rejected') {
    bgColor = 'bg-[#fca5a5]'; // rejected = soft red
    textColor = 'text-black';
  }

  return (
    <View
      className={`px-2 py-0.5 rounded border border-black border-b-2 border-r-2 self-start ${bgColor}`}
    >
      <Text className={`text-[10px] font-black uppercase tracking-wider ${textColor}`}>
        {label}
      </Text>
    </View>
  );
}
