import React, { useState } from 'react';
import { View, Text, TouchableOpacity, ScrollView, TextInput, Alert } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { PoliceLineOverlay } from '../ui/PoliceLineOverlay';

interface LayananFstMarketplaceTabProps {
  onChatSeller: (sellerName: string) => void;
  contentPaddingBottom: number;
}

export function LayananFstMarketplaceTab({
  onChatSeller,
  contentPaddingBottom,
}: LayananFstMarketplaceTabProps) {
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('Semua');

  const categories = ['Semua', 'Buku Kuliah', 'Alat Lab', 'Gadget', 'Catatan/Diktat'];
  const mockItems = [
    {
      id: 1,
      title: 'Kalkulus Purcell Edisi 9 (Original)',
      price: 'Rp 85.000',
      seller: 'Rian Pratama',
      prodi: 'Matematika',
      condition: 'Bekas Baik',
    },
    {
      id: 2,
      title: 'Jas Lab FST Putih Ukuran L',
      price: 'Rp 60.000',
      seller: 'Siti Aminah',
      prodi: 'Kimia',
      condition: 'Seperti Baru',
    },
    {
      id: 3,
      title: 'Modul Praktikum Algoritma & Struktur Data',
      price: 'Rp 25.000',
      seller: 'Farhan Maulana',
      prodi: 'Teknik Informatika',
      condition: 'Bagus',
    },
    {
      id: 4,
      title: 'Arduino Uno Starter Kit Lengkap Sensor',
      price: 'Rp 140.000',
      seller: 'Bayu Wicaksono',
      prodi: 'Fisika',
      condition: 'Normal',
    },
  ];

  const filteredItems = mockItems.filter(item =>
    item.title.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <View className="flex-1 relative overflow-hidden">
      <ScrollView
        className="flex-1 p-3 opacity-60"
        contentContainerStyle={{ paddingBottom: contentPaddingBottom }}
        showsVerticalScrollIndicator={false}
      >
        {/* Marketplace Search & Filter Bar */}
        <View className="bg-white border-2 border-black rounded-xl p-3 mb-3 border-b-[3px] border-r-[3px]">
          <View className="flex-row items-center bg-[#f4f4f0] border border-black rounded-lg px-3 py-2">
            <Feather name="search" size={16} color="#000" />
            <TextInput
              value={search}
              onChangeText={setSearch}
              placeholder="Cari buku, jas lab, modul, alat..."
              placeholderTextColor="#888"
              className="flex-1 ml-2 text-xs font-bold text-black"
            />
          </View>

          <ScrollView horizontal showsHorizontalScrollIndicator={false} className="flex-row gap-2 mt-2.5">
            {categories.map((cat, idx) => (
              <TouchableOpacity
                key={idx}
                onPress={() => setSelectedCategory(cat)}
                className={`px-3 py-1.5 rounded-full border border-black ${
                  selectedCategory === cat ? 'bg-[#ffde59]' : 'bg-[#f4f4f0]'
                }`}
              >
                <Text className="text-[11px] font-black text-black">{cat}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        {/* Sell Banner */}
        <View className="bg-[#ffde59] border-2 border-black rounded-xl p-3.5 mb-3 border-b-[3px] border-r-[3px] flex-row items-center justify-between">
          <View className="flex-1 mr-2">
            <Text className="font-black text-black text-sm uppercase">Punya Barang Bekas Kuliah?</Text>
            <Text className="text-black/70 text-xs font-semibold mt-0.5">
              Jual ke sesama mahasiswa FST dengan mudah dan aman.
            </Text>
          </View>
          <TouchableOpacity
            onPress={() =>
              Alert.alert('Marketplace FST', 'Formulir pasang barang jual beli akan segera terintegrasi penuh.')
            }
            className="bg-black px-3.5 py-2 rounded-lg"
          >
            <Text className="text-white font-black text-xs uppercase">Jual</Text>
          </TouchableOpacity>
        </View>

        {/* Items List */}
        <Text className="font-black text-black uppercase tracking-wider text-xs mb-2 px-1">
          Barang Terbaru ({filteredItems.length})
        </Text>

        <View className="gap-2.5">
          {filteredItems.map(item => (
            <View
              key={item.id}
              className="bg-white border-2 border-black rounded-xl p-3 border-b-[3px] border-r-[3px]"
            >
              <View className="flex-row items-start justify-between">
                <View className="flex-1 pr-2">
                  <View className="bg-[#c1ff72] border border-black px-1.5 py-0.2 rounded self-start mb-1">
                    <Text className="text-[9px] font-black uppercase text-black">{item.condition}</Text>
                  </View>
                  <Text className="font-black text-black text-sm">{item.title}</Text>
                  <Text className="text-[#1877F2] font-black text-base mt-1">{item.price}</Text>
                  <Text className="text-black/60 text-xs font-semibold mt-0.5">
                    Penjual: {item.seller} • {item.prodi}
                  </Text>
                </View>
                <TouchableOpacity
                  onPress={() =>
                    Alert.alert(
                      'Hubungi Penjual',
                      `Kirim pesan chat ke ${item.seller} untuk membeli ${item.title}?`,
                      [
                        { text: 'Batal', style: 'cancel' },
                        { text: 'Kirim Pesan', onPress: () => onChatSeller(item.seller) },
                      ]
                    )
                  }
                  className="bg-[#f4f4f0] border border-black px-3 py-1.5 rounded-lg border-b-[2px] border-r-[2px] self-end"
                >
                  <Text className="font-black text-black text-xs uppercase">Chat</Text>
                </TouchableOpacity>
              </View>
            </View>
          ))}
        </View>
      </ScrollView>

      {/* Police Line Overlay */}
      <PoliceLineOverlay label="SEGERA HADIR" badgeText="MARKETPLACE FST SEGERA HADIR" />
    </View>
  );
}
