import React, {
  useContext,
  useEffect,
  useState,
} from "react";
import {
  DeviceEventEmitter,
  Pressable,
  Text,
  View,
} from "react-native";
import { useNavigation } from "@/utils/useNavigation";
import {
  Home,
  MessageSquare,
  Users,
  User,
  Video,
} from "lucide-react-native";
import { usePathname } from "expo-router";

import { UserContext } from "@/components/UserContext";
import { apiRequest } from "@/utils/api";

export default function BottomNav() {
  const pathname = usePathname();
  const { push } = useNavigation();

  const { user } = useContext(UserContext) || {};

  const [messageCount, setMessageCount] = useState(0);

  const navItems = [
    {
      name: "Home",
      path: "/main/home",
      icon: Home,
    },
    {
      name: "Messages",
      path: "/main/messages",
      icon: MessageSquare,
    },
    {
      name: "Communities",
      path: "/main/tribe",
      icon: Users,
    },
    {
      name: "Reels",
      path: "/main/reels",
      icon: Video,
    },
  ];

  const profileActive =
    pathname.startsWith("/main/profile");

  const loadMessageCount = async () => {
    if (!user?.id) {
      setMessageCount(0);
      return;
    }

    try {
      const data = await apiRequest(
        "api/chats/unread-count/"
      );

      setMessageCount(
        Number(data?.count ?? 0)
      );
    } catch (error) {
      console.error(
        "Failed to load unread message count:",
        error
      );
    }
  };

  useEffect(() => {
    loadMessageCount();
  }, [user?.id]);

  useEffect(() => {
    const subscription = DeviceEventEmitter.addListener(
      "chat-unread-update",
      () => {
        loadMessageCount();
      }
    );

    return () => {
      subscription.remove();
    };
  }, [user?.id]);

  const navigate = (path: string) => {
    push(path as any);
  };

  return (
    <View className="
      absolute
      bottom-0
      left-0
      right-0
      h-16
      bg-white
      dark:bg-gray-900
      border-t
      border-gray-200
      dark:border-gray-700
      flex-row
      justify-around
      items-center
      z-40
    ">
      {navItems.map(
        ({
          name,
          path,
          icon: Icon,
        }) => {
          const active =
            pathname === path;

          return (
            <Pressable
              key={name}
              onPress={() => navigate(path)}
              accessibilityRole="button"
              accessibilityLabel={name}
              className="
                flex-1
                h-full
                items-center
                justify-center
                relative
              "
            >
              <View className="relative items-center justify-center">
                <Icon
                  size={24}
                  color={
                    active
                      ? "#4f46e5"
                      : "#6b7280"
                  }
                />

                {name === "Messages" &&
                  messageCount > 0 && (
                    <View className="
                      absolute
                      -top-2
                      -right-3
                      min-w-5
                      h-5
                      px-1
                      rounded-full
                      bg-red-500
                      items-center
                      justify-center
                    ">
                      <Text className="
                        text-white
                        text-[10px]
                        font-semibold
                      ">
                        {messageCount > 99
                          ? "99+"
                          : messageCount}
                      </Text>
                    </View>
                  )}
              </View>

              <Text
                className={`
                  text-xs
                  mt-1
                  ${
                    active
                      ? "text-indigo-600"
                      : "text-gray-500"
                  }
                `}
              >
                {name}
              </Text>
            </Pressable>
          );
        }
      )}

      {/* Profile */}
      {user && (
        <Pressable
          onPress={() =>
            navigate(
              `/main/profile/${user.username}`
            )
          }
          accessibilityRole="button"
          accessibilityLabel="Profile"
          className="
            flex-1
            h-full
            items-center
            justify-center
          "
        >
          <User
            size={24}
            color={
              profileActive
                ? "#4f46e5"
                : "#6b7280"
            }
          />

          <Text
            className={`
              text-xs
              mt-1
              ${
                profileActive
                  ? "text-indigo-600"
                  : "text-gray-500"
              }
            `}
          >
            Profile
          </Text>
        </Pressable>
      )}
    </View>
  );
}