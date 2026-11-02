import { useEffect, useState } from "react";
import {
  Image,
  Text,
  View,
} from "react-native";

import AppLink from "@/components/AppLink";
import { apiRequest } from "@/utils/api";

type User = {
  id: number;
  username: string;
  avatar?: string;
};

export default function MyStarsPage() {
  const [users, setUsers] = useState<User[]>([]);

  useEffect(() => {
    loadStars();
  }, []);

  const loadStars = async () => {
    const data = await apiRequest(
      `api/users/star/starred_me/`
    );

    setUsers(data);
  };

  return (
    <View className="flex-1 bg-white dark:bg-gray-950">
      <View className="w-full max-w-xl self-center px-4 pt-20">
        <Text className="mb-4 text-xl font-bold text-gray-700 dark:text-white">
          ⭐ Stars I received
        </Text>

        <View>
          {users.map((user) => (
            <AppLink
              key={user.id}
              href={`/main/profile/${user.username}`}
              className="mb-3 flex-row items-center rounded-lg border border-indigo-600 p-3 dark:border-gray-200"
            >
              {user.avatar ? (
                <Image
                  source={{ uri: user.avatar }}
                  className="h-10 w-10 rounded-full border border-gray-700 dark:border-gray-200"
                />
              ) : (
                <View className="h-10 w-10 items-center justify-center rounded-full bg-gray-400">
                  <Text className="font-medium text-gray-700 dark:text-white">
                    {user.username
                      .slice(0, 2)
                      .toUpperCase()}
                  </Text>
                </View>
              )}

              <Text className="ml-3 font-medium text-gray-700 dark:text-white">
                {user.username}
              </Text>
            </AppLink>
          ))}
        </View>
      </View>
    </View>
  );
}