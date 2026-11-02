import {
  WifiOff,
  RotateCw,
  Signal,
} from "lucide-react-native";

import { View, Text } from "react-native";

import {
  useNetwork,
} from "@/components/networkConnection/NetworkContext";

export default function ReelNetworkStatus() {
  const {
    isOnline,
    serverReachable,
    reconnecting,
    networkStatus,
  } = useNetwork();

  const offline =
    !isOnline ||
    !serverReachable;

  const reconnectingNow =
    reconnecting;

  const slow =
    networkStatus === "slow" ||
    networkStatus === "poor";

  if (
    !offline &&
    !reconnectingNow &&
    !slow
  ) {
    return null;
  }

  const title =
    reconnectingNow
      ? "Reconnecting…"
      : offline
      ? "You're offline"
      : "Slow connection";

  const subtitle =
    reconnectingNow
      ? "Getting your reels back"
      : offline
      ? "Reels will resume when you're back"
      : "Videos may take a little longer";

  return (
    <View className="absolute left-0 right-0 top-4 z-[100] items-center">
      <View className="flex-row items-center gap-2 rounded-full border border-white/10 bg-black/65 px-3 py-2 shadow-xl">
        {reconnectingNow ? (
          <RotateCw
            size={15}
            color="#ffffff"
          />
        ) : slow ? (
          <Signal
            size={15}
            color="#ffffff"
          />
        ) : (
          <WifiOff
            size={15}
            color="#ffffff"
          />
        )}

        <View>
          <Text className="text-xs font-semibold leading-tight text-white">
            {title}
          </Text>

          <Text className="text-[10px] leading-tight text-white/60">
            {subtitle}
          </Text>
        </View>
      </View>
    </View>
  );
}