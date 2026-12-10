"use client";

import {
  useNavigation,
} from "@/utils/useNavigation";

import TribeCoinHistory from "@/components/coins/TribeCoinHistory";
import { useTribeCoins } from "@/hooks/coins/useTribeCoins";

export default function Page() {
  const { back } = useNavigation();

  const {
    transactions,
    loading,
    refresh,

    transactionsPage,
    transactionsTotalPages,
    transactionsCount,

    transactionsHasNext,
    transactionsHasPrevious,

    setTransactionsPage,
  } = useTribeCoins();

  return (
    <main className="min-h-screen bg-gray-50 px-4 py-6 text-gray-700 dark:bg-[#090909] dark:text-white sm:px-6 lg:px-8">

      <TribeCoinHistory
        transactions={transactions}
        loading={loading}
        refreshing={loading}
        onRefresh={refresh}
        onBack={back}

        currentPage={transactionsPage}
        totalPages={transactionsTotalPages}
        totalTransactions={transactionsCount}

        hasNextPage={transactionsHasNext}
        hasPreviousPage={transactionsHasPrevious}

        onPageChange={setTransactionsPage}
      />

    </main>
  );
}