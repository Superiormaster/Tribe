import React, {
  useCallback,
  useState,
  useRef,
} from "react";

import {
  RefreshControl,
  ScrollView,
  Text,
  View,
} from "react-native";

import {
  useNavigation,
} from "@/utils/useNavigation";

import TribeCoinBalanceCard from "@/components/coins/TribeCoinBalanceCard";
import TribeCoinQuickActions from "@/components/coins/TribeCoinQuickActions";
import TribeCoinEarningSources from "@/components/coins/TribeCoinEarningSources";
import TribeCoinRecentTransactions from "@/components/coins/TribeCoinRecentTransactions";
import TribeCoinHowItWorks from "@/components/coins/TribeCoinHowItWorks";
import TribeCoinSpendCard from "@/components/coins/TribeCoinSpendCard";

import { useTribeCoins } from "@/hooks/coins/useTribeCoins";

export default function CoinsScreen() {
  const { push } =
    useNavigation();

  const {
    balance,
    transactions,
    conversionRates,
    loading,
    spending,
    spendError,
    refresh,
    spend,
    resetSpendError,
  } = useTribeCoins();

  const [showSpend, setShowSpend] =
    useState(false);

  const [refreshing, setRefreshing] =
    useState(false);
  
  const scrollViewRef =
    useRef<ScrollView>(null);
  
  const earningSourcesRef =
    useRef<View>(null);
  
  const howItWorksRef =
    useRef<View>(null);

  const handleRefresh = useCallback(
    async () => {
      setRefreshing(true);

      try {
        await refresh();
      } finally {
        setRefreshing(false);
      }
    },
    [refresh]
  );

  function openSpend() {
    resetSpendError();
    setShowSpend(true);
  }

  function closeSpend() {
    resetSpendError();
    setShowSpend(false);
  }
  
  function scrollToSection(
    sectionRef: React.RefObject<View | null>
  ) {
    sectionRef.current?.measureLayout(
      scrollViewRef.current as any,
      (_x, y) => {
        scrollViewRef.current?.scrollTo({
          y,
          animated: true,
        });
      },
      () => {}
    );
  }

  function handleHistory() {
    push("/main/coins/history");
  }

  function handleRewards() {
    push("/main/coins/rewards");
  }
  
  function handleBuy() {
    push("/main/coins/buy");
  }

  function handleEarn() {
    scrollToSection(earningSourcesRef);
  }
  
  function handleHowItWorks() {
    scrollToSection(howItWorksRef);
  }

  return (
    <View className="flex-1 bg-[#090909]">
      <ScrollView
        ref={scrollViewRef}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor="#818CF8"
          />
        }
        contentContainerStyle={{
          paddingHorizontal: 16,
          paddingTop: 24,
          paddingBottom: 40,
        }}
      >
        <View className="mx-auto w-full max-w-5xl">
          {/* Header */}
          <View className="mb-6">
            <Text className="text-[10px] font-semibold uppercase tracking-[2px] text-indigo-400">
              Tribe Economy
            </Text>

            <Text className="mt-1 text-xl font-semibold text-white">
              Tribe Coins
            </Text>

            <Text className="mt-2 max-w-2xl text-xs leading-5 text-white/35">
              Earn, use and manage your TRBC across the
              Tribe ecosystem.
            </Text>
          </View>

          {/* Balance */}
          <TribeCoinBalanceCard
            balance={balance}
            conversionRates={conversionRates}
            loading={loading}
            refreshing={refreshing}
            onRefresh={handleRefresh}
            onSpend={openSpend}
            onWithdraw={() => {
              // Withdrawal flow will be connected later.
            }}
          />

          {/* Quick actions */}
          <TribeCoinQuickActions
            onEarn={handleEarn}
            onSpend={openSpend}
            onBuy={handleBuy}
            onHistory={handleHistory}
            onHowItWorks={handleHowItWorks}
            onRewards={handleRewards}
          />

          {/* Spend */}
          {showSpend && (
            <View className="mt-5">
              <TribeCoinSpendCard
                balance={balance}
                spending={spending}
                spendError={spendError}
                onSpend={spend}
                onClose={closeSpend}
              />
            </View>
          )}

          {/* Earning sources */}
          <View ref={earningSourcesRef} className="mt-5">
            <TribeCoinEarningSources />
          </View>

          {/* Recent transactions */}
          <TribeCoinRecentTransactions
            transactions={transactions}
            loading={loading}
            onViewAll={handleHistory}
          />

          {/* How it works */}
          <View ref={howItWorksRef} className="mt-5">
            <TribeCoinHowItWorks />
          </View>

          {/* Footer note */}
          <View className="mt-5">
            <Text className="text-center text-[10px] leading-5 text-white/20">
              TRBC is an internal Tribe economy unit.
              Reference values are informational and do
              not guarantee cash redemption.
            </Text>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}