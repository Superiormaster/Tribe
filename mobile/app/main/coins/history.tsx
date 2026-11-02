import React from "react";
import { ScrollView, View } from "react-native";
import {
  useNavigation,
} from "@/utils/useNavigation";
import TribeCoinHistory from "@/components/coins/TribeCoinHistory";
import { useTribeCoins } from "@/hooks/coins/useTribeCoins";

export default function TribeCoinHistoryScreen() {
  const { back } =
    useNavigation();

  const {
    transactions,
    loading,
    refresh,
  } = useTribeCoins();

  return (
    <View className="flex-1 bg-[#090909]">
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingHorizontal: 16,
          paddingTop: 24,
          paddingBottom: 40,
          flexGrow: 1,
        }}
      >
        <TribeCoinHistory
          transactions={transactions}
          loading={loading}
          refreshing={loading}
          onRefresh={refresh}
          onBack={back}
        />
      </ScrollView>
    </View>
  );
}