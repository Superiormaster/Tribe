import { ActivityIndicator, View } from "react-native";
import { useLocalSearchParams } from "expo-router";

import CommunityInfo from "@/components/community/CommunityInfo";

export default function CommunityInfoPage() {
  const params =
    useLocalSearchParams<{
      id?: string | string[];
    }>();

  const id = Array.isArray(params?.id)
    ? params.id[0]
    : params?.id;
  
  const communityId = Number(id);

  if (!communityId) {
    return (
      <View className="flex-1 items-center justify-center bg-gray-50 dark:bg-gray-900">
        <ActivityIndicator size="small" color="#4f46e5" />
      </View>
    );
  }

  return <CommunityInfo communityId={communityId} />;
}