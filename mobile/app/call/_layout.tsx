import { Stack } from "expo-router";

export default function CallLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        animation: "slide_from_bottom",
        contentStyle: {
          backgroundColor: "#1f2937",
          paddingTop: 40,
          paddingBottom: 30,
        },
      }}
    >
      <Stack.Screen name="[callId]" />

      <Stack.Screen
        name="incoming"
        options={{
          presentation: "fullScreenModal",
          animation: "fade",
        }}
      />
    </Stack>
  );
}