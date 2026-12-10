import { ActivityIndicator, View } from "react-native";
import { useLocalSearchParams } from "expo-router";

import CommunitySettingPage from "@/components/CommunitySettingPage";

export default function Page() {
  const params =
    useLocalSearchParams<{ id?: string | string[] }>();

  const id = Array.isArray(params?.id)
    ? params.id[0]
    : params?.id;

  if (!id) {
    return (
      <View className="flex-1 items-center justify-center bg-gray-50 dark:bg-gray-900">
        <ActivityIndicator
          size="small"
          color="#4f46e5"
        />
      </View>
    );
  }

  return (
    <CommunitySettingPage
      communityId={id}
    />
  );
}