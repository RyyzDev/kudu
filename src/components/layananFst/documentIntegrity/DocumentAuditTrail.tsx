import React from 'react';
import { View, Text } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { DocumentAuditEntry } from '../../../services/layananFst/layananFstDocumentTypes';

interface DocumentAuditTrailProps {
  entries: DocumentAuditEntry[];
}

export function DocumentAuditTrail({ entries }: DocumentAuditTrailProps) {
  if (!entries || entries.length === 0) return null;

  return (
    <View className="bg-white border-2 border-black rounded-xl p-3.5 border-b-[3px] border-r-[3px] mb-3">
      <View className="flex-row items-center justify-between mb-3">
        <Text className="text-xs font-black uppercase tracking-wider text-black">
          Audit Trail Log
        </Text>
        <Text className="text-[11px] font-bold text-black/50">
          {entries.length} Log
        </Text>
      </View>

      <View className="gap-2">
        {entries.map((item, idx) => (
          <View
            key={idx}
            className="p-2 rounded-lg border border-black/10 bg-slate-50 gap-1"
          >
            <View className="flex-row items-center justify-between">
              <View className="flex-row items-center gap-1.5 flex-1 mr-2">
                <Feather name="activity" size={12} color="#4b5563" />
                <Text className="text-xs font-black text-black" numberOfLines={1}>
                  {item.event}
                </Text>
              </View>
              <Text className="text-[10px] font-bold text-black/40">
                {item.timestamp}
              </Text>
            </View>

            <View className="flex-row items-center justify-between text-[10px]">
              <Text className="text-[10px] font-semibold text-black/70">
                Oleh: <Text className="font-bold text-black">{item.actor}</Text>
              </Text>
              {item.newHash ? (
                <Text className="text-[9px] font-mono text-black/50" numberOfLines={1}>
                  {item.newHash.slice(0, 12)}...
                </Text>
              ) : null}
            </View>
          </View>
        ))}
      </View>
    </View>
  );
}
