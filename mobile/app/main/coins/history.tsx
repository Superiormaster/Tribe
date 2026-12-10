import { View } from "react-native";

import { useNavigation } from "@/utils/useNavigation";

import TribeCoinHistory from "@/components/coins/TribeCoinHistory";

import { useTribeCoins } from "@/hooks/coins/useTribeCoins";

export default function TribeCoinHistoryPage() {
  const { back } = useNavigation();

  const {
    transactions,
    loading,
    refresh,

    transactionsPage,
    transactionsCount,
    transactionsPageSize,
    transactionsTotalPages,
    transactionsHasNext,
    transactionsHasPrevious,

    setTransactionsPage,
  } = useTribeCoins();

  return (
    <View className="flex-1 bg-gray-50 px-4 py-6 dark:bg-[#090909]">
      <TribeCoinHistory
        transactions={transactions}
        loading={loading}
        refreshing={loading}
        onRefresh={refresh}
        onBack={back}

        currentPage={transactionsPage}
        totalPages={transactionsTotalPages}
        totalTransactions={transactionsCount}
        pageSize={transactionsPageSize}

        hasNextPage={transactionsHasNext}
        hasPreviousPage={transactionsHasPrevious}

        onPageChange={setTransactionsPage}
      />
    </View>
  );
}