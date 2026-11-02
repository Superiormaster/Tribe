import { View, Text } from "react-native";
import { Film } from "lucide-react-native";

export default function NoReels() {
  return (
    <View className="flex-1 w-full items-center justify-center bg-black px-6">
      <View className="w-full max-w-sm items-center">
        <View className="mb-6 h-20 w-20 items-center justify-center rounded-full bg-white/10">
          <Film size={40} color="#ffffff" />
        </View>

        <Text className="text-center text-2xl font-bold text-white">
          No Reels Yet
        </Text>

        <Text className="mt-3 text-center leading-6 text-gray-400">
          There aren't any reels available right now.
          Check back later or be the first to share a reel.
        </Text>
      </View>
    </View>
  );
}