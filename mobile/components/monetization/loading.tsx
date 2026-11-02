import { Loader2 } from "lucide-react-native";
import { ActivityIndicator, Text, View } from "react-native";

function Skeleton({
  className = "",
}: {
  className?: string;
}) {
  return (
    <View
      className={[
        "rounded-xl bg-white/[0.06]",
        className,
      ].join(" ")}
    />
  );
}

function CardSkeleton({
  className = "",
}: {
  className?: string;
}) {
  return (
    <View
      className={[
        "rounded-2xl border border-white/[0.07]",
        "bg-[#121212] p-5",
        className,
      ].join(" ")}
    >
      <Skeleton className="h-9 w-9" />

      <Skeleton className="mt-5 h-3 w-24" />

      <Skeleton className="mt-2 h-6 w-36" />

      <Skeleton className="mt-5 h-2 w-full" />

      <Skeleton className="mt-3 h-2 w-3/4" />
    </View>
  );
}

function RevenueChartSkeleton() {
  const bars = [35, 52, 43, 68, 55, 78, 62, 85, 70, 92, 76, 88];

  return (
    <View className="rounded-2xl border border-white/[0.07] bg-[#121212] p-5">
      <View className="flex-row items-start justify-between gap-4">
        <View>
          <Skeleton className="h-9 w-9" />
          <Skeleton className="mt-4 h-4 w-28" />
          <Skeleton className="mt-2 h-3 w-40" />
        </View>

        <Skeleton className="h-9 w-24" />
      </View>

      <Skeleton className="mt-6 h-8 w-40" />

      <View className="relative mt-7 h-[250px] overflow-hidden">
        <View className="absolute inset-0 justify-between">
          {Array.from({ length: 5 }).map((_, index) => (
            <View
              key={index}
              className="h-px w-full bg-white/[0.045]"
            />
          ))}
        </View>

        <View className="absolute bottom-0 left-0 right-0 flex-row items-end gap-2 px-2">
          {bars.map((height, index) => (
            <View
              key={index}
              className="flex-1 rounded-t-md bg-[#FFD84D]/[0.08]"
              style={{
                height: `${height}%`,
              }}
            />
          ))}
        </View>
      </View>
    </View>
  );
}

function RevenueSourcesSkeleton() {
  return (
    <View className="rounded-2xl border border-white/[0.07] bg-[#121212]">
      <View className="flex-row items-center justify-between border-b border-white/[0.06] p-5">
        <View>
          <Skeleton className="h-9 w-9" />
          <Skeleton className="mt-4 h-4 w-32" />
          <Skeleton className="mt-2 h-3 w-44" />
        </View>

        <Skeleton className="h-5 w-20" />
      </View>

      <View className="gap-5 p-5">
        {Array.from({ length: 5 }).map((_, index) => (
          <View
            key={index}
            className="flex-row items-center gap-3"
          >
            <Skeleton className="h-10 w-10" />

            <View className="min-w-0 flex-1">
              <Skeleton className="h-3 w-24" />
              <Skeleton className="mt-3 h-1.5 w-full" />
            </View>

            <Skeleton className="h-3 w-16" />
          </View>
        ))}
      </View>
    </View>
  );
}

function WalletSkeleton() {
  return (
    <View className="rounded-2xl border border-white/[0.07] bg-[#121212] p-5">
      <View className="flex-row items-center justify-between">
        <View className="flex-row items-center gap-3">
          <Skeleton className="h-11 w-11" />

          <View>
            <Skeleton className="h-3 w-24" />
            <Skeleton className="mt-2 h-3 w-28" />
          </View>
        </View>

        <Skeleton className="h-9 w-9" />
      </View>

      <Skeleton className="mt-7 h-3 w-24" />
      <Skeleton className="mt-2 h-9 w-44" />

      <View className="mt-6 flex-row gap-3">
        <View className="flex-1 rounded-xl bg-white/[0.025] p-3">
          <Skeleton className="h-7 w-7" />
          <Skeleton className="mt-3 h-3 w-16" />
          <Skeleton className="mt-2 h-4 w-24" />
        </View>

        <View className="flex-1 rounded-xl bg-white/[0.025] p-3">
          <Skeleton className="h-7 w-7" />
          <Skeleton className="mt-3 h-3 w-16" />
          <Skeleton className="mt-2 h-4 w-24" />
        </View>
      </View>

      <Skeleton className="mt-5 h-11 w-full" />
    </View>
  );
}

function GoalSkeleton() {
  return (
    <View className="rounded-2xl border border-white/[0.07] bg-[#121212] p-5">
      <View className="flex-row items-center justify-between">
        <View>
          <Skeleton className="h-4 w-28" />
          <Skeleton className="mt-2 h-3 w-40" />
        </View>

        <Skeleton className="h-8 w-8" />
      </View>

      <Skeleton className="mt-6 h-3 w-full" />
      <Skeleton className="mt-3 h-2 w-full" />
      <Skeleton className="mt-2 h-3 w-32" />
    </View>
  );
}

function TopContentSkeleton() {
  return (
    <View className="rounded-2xl border border-white/[0.07] bg-[#121212] p-5">
      <View className="flex-row items-center justify-between">
        <View>
          <Skeleton className="h-4 w-28" />
          <Skeleton className="mt-2 h-3 w-44" />
        </View>

        <Skeleton className="h-8 w-16" />
      </View>

      <View className="mt-5 gap-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <View
            key={index}
            className="flex-row items-center gap-3"
          >
            <Skeleton className="h-12 w-12" />

            <View className="min-w-0 flex-1">
              <Skeleton className="h-3 w-32" />
              <Skeleton className="mt-2 h-2.5 w-24" />
            </View>

            <Skeleton className="h-3 w-16" />
          </View>
        ))}
      </View>
    </View>
  );
}

function AudienceRewardsSkeleton() {
  return (
    <View className="rounded-2xl border border-white/[0.07] bg-[#121212] p-5">
      <View className="flex-row items-center justify-between">
        <View>
          <Skeleton className="h-4 w-36" />
          <Skeleton className="mt-2 h-3 w-56" />
        </View>

        <Skeleton className="h-9 w-20" />
      </View>

      <View className="mt-5 flex-row flex-wrap gap-3">
        {Array.from({ length: 4 }).map((_, index) => (
          <View
            key={index}
            className="w-[48%]"
          >
            <CardSkeleton />
          </View>
        ))}
      </View>
    </View>
  );
}

function TransactionsSkeleton() {
  return (
    <View className="rounded-2xl border border-white/[0.07] bg-[#121212]">
      <View className="flex-row items-center justify-between border-b border-white/[0.06] p-5">
        <View>
          <Skeleton className="h-4 w-28" />
          <Skeleton className="mt-2 h-3 w-44" />
        </View>

        <Skeleton className="h-9 w-24" />
      </View>

      <View className="gap-1 p-3">
        {Array.from({ length: 5 }).map((_, index) => (
          <View
            key={index}
            className="flex-row items-center gap-3 rounded-xl p-3"
          >
            <Skeleton className="h-9 w-9" />

            <View className="min-w-0 flex-1">
              <Skeleton className="h-3 w-32" />
              <Skeleton className="mt-2 h-2.5 w-20" />
            </View>

            <Skeleton className="h-3 w-20" />
            <Skeleton className="h-3 w-16" />
          </View>
        ))}
      </View>
    </View>
  );
}

export default function Loading() {
  return (
    <View className="min-h-screen flex-1 bg-[#0D0D0D]">
      {/* Header skeleton */}
      <View className="border-b border-white/[0.07] bg-[#0D0D0D]">
        <View className="px-4 py-5">
          <View className="gap-5">
            <View className="flex-row items-start gap-3">
              <Skeleton className="h-11 w-11" />

              <View className="min-w-0 flex-1">
                <View className="flex-row items-center gap-2">
                  <Skeleton className="h-6 w-32" />
                  <Skeleton className="h-5 w-16 rounded-full" />
                </View>

                <Skeleton className="mt-2 h-3 w-64" />
              </View>
            </View>

            <View className="flex-row gap-2">
              <Skeleton className="h-11 w-32" />
              <Skeleton className="h-11 w-11" />
              <Skeleton className="h-11 w-11" />
              <Skeleton className="h-11 w-11" />
            </View>
          </View>
        </View>
      </View>

      {/* Main */}
      <View className="px-4 py-5">
        {/* Loading indicator */}
        <View className="mb-5 flex-row items-center gap-2">
          <ActivityIndicator
            size="small"
            color="#FFD84D"
          />

          <Text className="text-xs text-white/30">
            Loading monetization...
          </Text>
        </View>

        {/* Earnings overview */}
        <View className="rounded-2xl border border-white/[0.07] bg-[#121212] p-5">
          <View className="gap-4">
            <View>
              <Skeleton className="h-4 w-36" />
              <Skeleton className="mt-2 h-3 w-52" />
            </View>

            <Skeleton className="h-9 w-28" />
          </View>

          <View className="mt-5 rounded-2xl bg-[#FFD84D]/[0.025] p-5">
            <Skeleton className="h-3 w-24" />
            <Skeleton className="mt-2 h-9 w-44" />
            <Skeleton className="mt-2 h-3 w-52" />
          </View>

          <View className="mt-4 flex-row flex-wrap gap-3">
            {Array.from({ length: 4 }).map((_, index) => (
              <View
                key={index}
                className="w-[48%]"
              >
                <CardSkeleton />
              </View>
            ))}
          </View>

          <Skeleton className="mt-5 h-2 w-full" />
        </View>

        {/* Charts / wallet */}
        <View className="mt-5 gap-5">
          <RevenueChartSkeleton />

          <View className="gap-5">
            <WalletSkeleton />
            <GoalSkeleton />
          </View>
        </View>

        {/* Revenue sources + top content */}
        <View className="mt-5 gap-5">
          <RevenueSourcesSkeleton />
          <TopContentSkeleton />
        </View>

        {/* Audience rewards */}
        <View className="mt-5">
          <AudienceRewardsSkeleton />
        </View>

        {/* Transactions */}
        <View className="mt-5">
          <TransactionsSkeleton />
        </View>
      </View>
    </View>
  );
}