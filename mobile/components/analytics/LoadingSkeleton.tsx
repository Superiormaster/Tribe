import React from "react";
import { View } from "react-native";

interface LoadingSkeletonProps {
  cards?: number;
}

function Skeleton({
  className = "",
}: {
  className?: string;
}) {
  return (
    <View
      className={`
        rounded-2xl
        bg-gray-300
        dark:bg-gray-800
        ${className}
      `}
    />
  );
}

export default function LoadingSkeleton({
  cards = 8,
}: LoadingSkeletonProps) {
  return (
    <View className="gap-6">
      {/* Chart */}
      <View
        className="
          rounded-3xl
          border
          border-indigo-200
          bg-white
          p-6
          dark:border-white/10
          dark:bg-gray-900/70
        "
      >
        <Skeleton className="mb-6 h-6 w-40" />

        <Skeleton className="h-72 w-full rounded-2xl" />
      </View>

      {/* Metric Cards */}
      <View className="flex-row flex-wrap gap-4">
        {Array.from({ length: cards }).map((_, index) => (
          <View
            key={index}
            className="
              w-[47%]
              rounded-3xl
              border
              border-indigo-200
              bg-white
              p-5
              dark:border-white/10
              dark:bg-gray-900/70
            "
          >
            <Skeleton className="mb-4 h-4 w-24" />

            <Skeleton className="mb-4 h-9 w-28" />

            <Skeleton className="h-3 w-16" />
          </View>
        ))}
      </View>

      {/* Top Posts */}
      <View
        className="
          rounded-3xl
          border
          border-indigo-200
          bg-white
          p-6
          dark:border-white/10
          dark:bg-gray-900/70
        "
      >
        <Skeleton className="mb-6 h-6 w-36" />

        <View className="gap-4">
          {Array.from({ length: 5 }).map((_, index) => (
            <View
              key={index}
              className="flex-row items-center gap-4"
            >
              <Skeleton className="h-16 w-16 rounded-xl" />

              <View className="flex-1 gap-3">
                <Skeleton className="h-4 w-3/4" />

                <Skeleton className="h-3 w-1/2" />
              </View>

              <Skeleton className="h-8 w-14 rounded-lg" />
            </View>
          ))}
        </View>
      </View>

      {/* Audience */}
      <View
        className="
          rounded-3xl
          border
          border-indigo-200
          bg-white
          p-6
          dark:border-white/10
          dark:bg-gray-900/70
        "
      >
        <Skeleton className="mb-6 h-6 w-40" />

        <View className="gap-5">
          {Array.from({ length: 4 }).map((_, index) => (
            <Skeleton
              key={index}
              className="h-12 rounded-xl"
            />
          ))}
        </View>
      </View>
    </View>
  );
}