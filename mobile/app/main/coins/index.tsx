import { useRef, useState } from "react";
import {
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";

import { useNavigation } from "@/utils/useNavigation";

import TribeCoinBalanceCard from "@/components/coins/TribeCoinBalanceCard";
import TribeCoinQuickActions from "@/components/coins/TribeCoinQuickActions";
import TribeCoinEarningSources from "@/components/coins/TribeCoinEarningSources";
import TribeCoinRecentTransactions from "@/components/coins/TribeCoinRecentTransactions";
import TribeCoinHowItWorks from "@/components/coins/TribeCoinHowItWorks";
import TribeCoinSpendCard from "@/components/coins/TribeCoinSpendCard";

import { useTribeCoins } from "@/hooks/coins/useTribeCoins";

export default function CoinsPage() {
  const { push } = useNavigation();

  const {
    balance,
    transactions,
    conversionRates,
    loading,
    refresh,
  } = useTribeCoins();

  const [showSpend, setShowSpend] = useState(false);

  const scrollRef = useRef<ScrollView>(null);

  const spendRef = useRef<View>(null);
  const earningSourcesRef = useRef<View>(null);
  const howItWorksRef = useRef<View>(null);

  function scrollToSection(
    sectionRef: React.RefObject<View | null>
  ) {
    sectionRef.current?.measureLayout(
      scrollRef.current as never,
      (_x, y) => {
        scrollRef.current?.scrollTo({
          y: Math.max(0, y - 12),
          animated: true,
        });
      },
      () => {
        // Section may not be mounted or measurable yet.
      }
    );
  }

  function handleInvite() {
    push("/main/referrals");
  }

  function openSpend() {
    setShowSpend(true);

    requestAnimationFrame(() => {
      scrollToSection(spendRef);
    });
  }

  function closeSpend() {
    setShowSpend(false);
  }

  function handleSpend() {
    openSpend();
  }

  function handleEarn() {
    scrollToSection(earningSourcesRef);
  }

  function handleHistory() {
    push("/main/coins/history");
  }

  function handleRewards() {
    push("/main/coins/rewards");
  }

  function handleHowItWorks() {
    scrollToSection(howItWorksRef);
  }

  function handleBuy() {
    push("/main/coins/buy");
  }

  return (
    <ScrollView
      ref={scrollRef}
      className="flex-1 bg-gray-200 dark:bg-[#090909]"
      contentContainerStyle={{
        paddingHorizontal: 16,
        paddingTop: 24,
        paddingBottom: 32,
      }}
      showsVerticalScrollIndicator={false}
    >
      <View className="mx-auto w-full max-w-5xl">
        {/* Header */}
        <View className="mb-6">
          <Text className="text-[10px] font-semibold uppercase tracking-[2px] text-indigo-400">
            Tribe Economy
          </Text>

          <Text className="mt-1 text-xl font-semibold text-gray-700 dark:text-white">
            Tribe Coins
          </Text>

          <Text className="mt-2 max-w-2xl text-xs leading-5 text-gray-600 dark:text-white/35">
            Earn, use and manage your TRBC across the
            Tribe ecosystem.
          </Text>
        </View>

        {/* Balance */}
        <TribeCoinBalanceCard
          balance={balance}
          conversionRates={conversionRates}
          loading={loading}
          refreshing={loading}
          onRefresh={refresh}
          onSpend={handleSpend}
          onWithdraw={() => {
            push("/main/coins/withdraw");
          }}
        />

        {/* Quick actions */}
        <TribeCoinQuickActions
          onEarn={handleEarn}
          onBuy={handleBuy}
          onSpend={handleSpend}
          onHistory={handleHistory}
          onHowItWorks={handleHowItWorks}
          onRewards={handleRewards}
        />

        {/* Invite */}
        <Pressable
          onPress={handleInvite}
          className="mt-4 w-full rounded-xl bg-indigo-600 px-4 py-3 active:opacity-80"
        >
          <Text className="text-center text-sm font-semibold text-white">
            Invite Friends & Earn TRBC
          </Text>
        </Pressable>

        {/* Spend */}
        {showSpend && (
          <View
            ref={spendRef}
            collapsable={false}
            className="mt-5"
          >
            <TribeCoinSpendCard
              balance={balance}
              onClose={closeSpend}
            />
          </View>
        )}

        {/* Earning sources */}
        <View
          ref={earningSourcesRef}
          collapsable={false}
        >
          <TribeCoinEarningSources />
        </View>

        {/* Recent transactions */}
        <View collapsable={false}>
          <TribeCoinRecentTransactions
            transactions={transactions}
            loading={loading}
            onViewAll={handleHistory}
          />
        </View>

        {/* How it works */}
        <View
          ref={howItWorksRef}
          collapsable={false}
        >
          <TribeCoinHowItWorks />
        </View>

        {/* Footer note */}
        <View className="mt-5 pb-8">
          <Text className="text-center text-[10px] leading-5 text-gray-700 dark:text-white/20">
            TRBC is an internal Tribe economy unit.
            Reference values are informational and do
            not guarantee cash redemption.
          </Text>
        </View>
      </View>
    </ScrollView>
  );
}