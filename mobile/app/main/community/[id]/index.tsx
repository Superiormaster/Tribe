import { useEffect, useState } from "react";
import { ActivityIndicator, View } from "react-native";
import { useLocalSearchParams } from "expo-router";

import { apiRequest } from "@/utils/api";
import CommunityPage from "@/components/CommunityPage";

export default function Page() {
  const params =
    useLocalSearchParams<{
      id?: string | string[];
    }>();

  const communityId = Array.isArray(params?.id)
    ? params.id[0]
    : params?.id;

  const [user, setUser] = useState<any>(null);

  useEffect(() => {
    const fetchUser = async () => {
      try {
        const data = await apiRequest("api/users/me/");
        setUser(data);
      } catch (error) {
        console.error("Failed to fetch user:", error);
      }
    };

    fetchUser();
  }, []);

  if (!communityId) {
    return (
      <View className="flex-1 items-center justify-center bg-gray-50 dark:bg-gray-950">
        <ActivityIndicator size="small" color="#4f46e5" />
      </View>
    );
  }

  return (
    <CommunityPage
      communityId={communityId}
      user={user}
    />
  );
}