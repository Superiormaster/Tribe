import { Text, View } from "react-native";
import { useLocalSearchParams } from "expo-router";

import CommunityChat from "@/components/CommunityChat";

export default function Page() {
  const params =
    useLocalSearchParams<{
      id?: string | string[];
    }>();

  const id = Array.isArray(params?.id)
    ? params.id[0]
    : params?.id;

  const communityId = Number(id);

  if (Number.isNaN(communityId)) {
    return (
      <View className="flex-1 items-center justify-center bg-gray-50 dark:bg-gray-950">
        <Text className="text-base text-gray-600 dark:text-gray-300">
          Invalid community ID
        </Text>
      </View>
    );
  }

  return <CommunityChat communityId={communityId} />;
}