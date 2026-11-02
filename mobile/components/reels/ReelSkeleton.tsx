import { View } from "react-native";

export default function ReelSkeleton() {
  return (
    <View className="absolute inset-0 z-30 flex-1 bg-black">
      {/* Background */}
      <View className="absolute inset-0 bg-neutral-900" />

      {/* Loading Spinner */}
      <View className="absolute inset-0 flex-row items-center justify-center gap-2">
        <View className="h-3 w-3 rounded-full bg-white" />
        <View className="h-3 w-3 rounded-full bg-white" />
        <View className="h-3 w-3 rounded-full bg-white" />
      </View>

      {/* Right Actions */}
      <View className="absolute bottom-28 right-3 flex-col items-center gap-5">
        <View className="h-12 w-12 rounded-full bg-white/10" />
        <View className="h-12 w-12 rounded-full bg-white/10" />
        <View className="h-12 w-12 rounded-full bg-white/10" />
        <View className="h-12 w-12 rounded-full bg-white/10" />
      </View>

      {/* Caption */}
      <View className="absolute bottom-10 left-4 w-2/3">
        <View className="mb-3 h-5 w-32 rounded bg-white/10" />
        <View className="mb-3 h-4 w-full rounded bg-white/10" />
        <View className="h-4 w-3/4 rounded bg-white/10" />
      </View>

      {/* Top Back Button */}
      <View className="absolute left-4 top-4 h-12 w-56 rounded-full bg-white/10" />

      {/* Progress Bar */}
      <View className="absolute bottom-0 left-0 h-1 w-full bg-white/10">
        <View className="h-full w-1/3 bg-white/30" />
      </View>
    </View>
  );
}