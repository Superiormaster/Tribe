import { Stack } from "expo-router";
import { View } from "react-native";

export default function ChallengeLayout() {
  return (
    <View className="flex-1 bg-gray-50 dark:bg-gray-900">
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: {
            backgroundColor: "transparent",
            paddingTop: 40,
            paddingBottom: 30,
          },
        }}
      />
    </View>
  );
}