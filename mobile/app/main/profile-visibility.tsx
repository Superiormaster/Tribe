import {
  useEffect,
  useState,
} from "react";

import {
  Eye,
  Check,
} from "lucide-react-native";

import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";

import { apiRequest } from "@/utils/api";
import Skeleton from "@/components/Skeleton";

export default function ProfileVisibilityPage() {
  const [visibility, setVisibility] =
    useState("public");

  const [loading, setLoading] =
    useState(true);

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    try {
      const data = await apiRequest(
        "api/users/privacy-settings/",
      );

      setVisibility(
        data.profile_visibility,
      );
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const updateVisibility = async (
    value: string,
  ) => {
    try {
      setVisibility(value);

      await apiRequest(
        "api/users/privacy-settings/",
        {
          method: "PATCH",
          data: {
            profile_visibility: value,
          },
        },
      );
    } catch (error) {
      console.error(error);
    }
  };

  const options = [
    {
      value: "public",
      title: "Public",
      description:
        "Anyone can view your profile.",
    },
    {
      value: "private",
      title: "Private",
      description:
        "Only approved connections can view your profile.",
    },
  ];

  if (loading) {
    return (
      <View className="flex-1 bg-white p-4 dark:bg-gray-900">
        <Skeleton />
      </View>
    );
  }

  return (
    <View className="flex-1 bg-white dark:bg-gray-900">
      <ScrollView
        className="flex-1"
        contentContainerStyle={{
          paddingTop: 20,
          paddingBottom: 40,
        }}
        showsVerticalScrollIndicator={false}
      >
        <View className="mx-auto w-full max-w-2xl p-4">
          {/* Header */}

          <View className="mb-8">
            <Text className="text-3xl font-bold text-gray-700 dark:text-gray-300">
              Profile Visibility
            </Text>

            <Text className="mt-2 text-gray-500 dark:text-gray-400">
              Choose who can view your profile.
            </Text>
          </View>

          {/* Options */}

          <View className="gap-3">
            {options.map((option) => {
              const selected =
                visibility === option.value;

              return (
                <Pressable
                  key={option.value}
                  onPress={() =>
                    updateVisibility(
                      option.value,
                    )
                  }
                  className={`w-full rounded-xl border p-4 active:opacity-80 ${
                    selected
                      ? "border-indigo-600 bg-indigo-50 dark:bg-indigo-950"
                      : "border-gray-300 bg-white dark:border-gray-700 dark:bg-gray-900"
                  }`}
                >
                  <View className="flex-row items-start gap-3">
                    <View className="pt-0.5">
                      <Eye
                        size={22}
                        color={
                          selected
                            ? "#4f46e5"
                            : "#6b7280"
                        }
                      />
                    </View>

                    <View className="flex-1">
                      <View className="flex-row items-center justify-between">
                        <Text
                          className={`font-semibold ${
                            selected
                              ? "text-indigo-700 dark:text-indigo-300"
                              : "text-gray-800 dark:text-gray-200"
                          }`}
                        >
                          {option.title}
                        </Text>

                        {selected && (
                          <View className="h-6 w-6 items-center justify-center rounded-full bg-indigo-600">
                            <Check
                              size={14}
                              color="#ffffff"
                              strokeWidth={3}
                            />
                          </View>
                        )}
                      </View>

                      <Text className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                        {option.description}
                      </Text>
                    </View>
                  </View>
                </Pressable>
              );
            })}
          </View>
        </View>
      </ScrollView>
    </View>
  );
}