import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { BackButton } from '../ui/BackButton';

export type LayananFstTab = 'sosmed' | 'marketplace' | 'chat' | 'menu';

interface LayananFstHeaderProps {
  activeTab: LayananFstTab;
  onTabChange: (tab: LayananFstTab) => void;
  isLoggedIn: boolean;
  onBack: () => void;
  onNewPost: () => void;
  onSearch: () => void;
  onLogout: () => void;
}

export function LayananFstHeader({
  activeTab,
  onTabChange,
  isLoggedIn,
  onBack,
  onNewPost,
  onSearch,
  onLogout,
}: LayananFstHeaderProps) {
  return (
    <View className="bg-white border-b-2 border-black">
      {/* Top Header Row */}
      <View className="px-3.5 py-2.5 flex-row items-center justify-between">
        {/* Left: Back button + threadzfst Logo */}
        <View className="flex-row items-center gap-2.5">
          <BackButton onPress={onBack} size="md" />

          <View className="flex-row items-center">
            <Text className="text-2xl font-black text-[#1877F2] tracking-tighter">
              threadzfst
            </Text>
          </View>
        </View>

        {/* Right Action Buttons */}
        <View className="flex-row items-center gap-2">
          {isLoggedIn && (
            <>
              <TouchableOpacity
                onPress={onNewPost}
                className="w-10 h-10 rounded-full bg-[#f4f4f0] border-2 border-black items-center justify-center border-b-[3px] border-r-[3px] active:translate-y-0.5"
                activeOpacity={0.8}
              >
                <Feather name="plus" size={22} color="#050505" />
              </TouchableOpacity>

              <TouchableOpacity
                onPress={onSearch}
                className="w-10 h-10 rounded-full bg-[#f4f4f0] border-2 border-black items-center justify-center border-b-[3px] border-r-[3px] active:translate-y-0.5"
                activeOpacity={0.8}
              >
                <Feather name="search" size={20} color="#050505" />
              </TouchableOpacity>

              <TouchableOpacity
                onPress={onLogout}
                className="w-10 h-10 rounded-full bg-[#fee2e2] border-2 border-black items-center justify-center border-b-[3px] border-r-[3px] active:translate-y-0.5"
                activeOpacity={0.8}
              >
                <Feather name="log-out" size={19} color="#dc2626" />
              </TouchableOpacity>
            </>
          )}
        </View>
      </View>

      {/* Connected Sub-Header Navigation Tabs */}
      {isLoggedIn && (
        <View className="flex-row border-t border-black/15">
          {/* Tab 1: Sosmed (Threads) */}
          <TouchableOpacity
            onPress={() => onTabChange('sosmed')}
            className={`flex-1 py-3 items-center justify-center ${
              activeTab === 'sosmed' ? 'border-b-[3px] border-black bg-[#ffde59]/20' : 'bg-white'
            }`}
          >
            <Feather
              name="home"
              size={22}
              color={activeTab === 'sosmed' ? '#000' : '#888'}
            />
          </TouchableOpacity>

          {/* Tab 2: Marketplace */}
          <TouchableOpacity
            onPress={() => onTabChange('marketplace')}
            className={`flex-1 py-3 items-center justify-center ${
              activeTab === 'marketplace' ? 'border-b-[3px] border-black bg-[#ffde59]/20' : 'bg-white'
            }`}
          >
            <Feather
              name="shopping-bag"
              size={22}
              color={activeTab === 'marketplace' ? '#000' : '#888'}
            />
          </TouchableOpacity>

          {/* Tab 3: Chat */}
          <TouchableOpacity
            onPress={() => onTabChange('chat')}
            className={`flex-1 py-3 items-center justify-center ${
              activeTab === 'chat' ? 'border-b-[3px] border-black bg-[#ffde59]/20' : 'bg-white'
            }`}
          >
            <Feather
              name="message-square"
              size={22}
              color={activeTab === 'chat' ? '#000' : '#888'}
            />
          </TouchableOpacity>

          {/* Tab 4: Menu (Hamburger) */}
          <TouchableOpacity
            onPress={() => onTabChange('menu')}
            className={`flex-1 py-3 items-center justify-center ${
              activeTab === 'menu' ? 'border-b-[3px] border-black bg-[#ffde59]/20' : 'bg-white'
            }`}
          >
            <Feather
              name="menu"
              size={22}
              color={activeTab === 'menu' ? '#000' : '#888'}
            />
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}
