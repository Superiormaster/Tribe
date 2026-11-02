import React from "react";

import {
ActivityIndicator,
Pressable,
ScrollView,
Text,
View,
} from "react-native";

import PremiumPostCard from "@/components/premium/PremiumPostCard";
import type { PremiumPost } from "@/lib/premium/types";

interface PremiumContentListProps {
posts: PremiumPost[];
loading?: boolean;
error?: string | null;
emptyMessage?: string;
onPostPress?: (post: PremiumPost) => void;
}

function LoadingContent() {
return (
<View className="gap-4">
{[0, 1, 2].map((item) => (
<View
key={item}
className="overflow-hidden rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900"
>
<View className="h-48 animate-pulse bg-gray-200 dark:bg-gray-800" />

      <View className="gap-3 p-4">
        <View className="h-4 w-32 rounded bg-gray-200 dark:bg-gray-800" />

        <View className="h-4 w-full rounded bg-gray-200 dark:bg-gray-800" />

        <View className="h-4 w-3/4 rounded bg-gray-200 dark:bg-gray-800" />
      </View>
    </View>
  ))}
</View>

);
}

export default function PremiumContentList({
posts,
loading = false,
error = null,
emptyMessage = "No premium content available yet.",
onPostPress,
}: PremiumContentListProps) {
if (loading) {
return <LoadingContent />;
}

if (error) {
return (
<View className="rounded-2xl border border-red-200 bg-red-50 p-5 dark:border-red-900/50 dark:bg-red-950/30">
<Text className="text-sm leading-5 text-red-700 dark:text-red-400">
{error}
</Text>
</View>
);
}

if (posts.length === 0) {
return (
<View className="rounded-2xl border border-gray-200 bg-white p-8 dark:border-gray-800 dark:bg-gray-900">
<Text className="text-center text-sm text-gray-500 dark:text-gray-400">
{emptyMessage}
</Text>
</View>
);
}

return (
<View className="gap-4">
{posts.map((post, index) => (
<PremiumPostCard
key={post.id}
post={post}
position={index}
onPress={onPostPress}
/>
))}
</View>
);
}