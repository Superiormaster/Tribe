import { useEffect, useState } from "react";
import { ActivityIndicator, View } from "react-native";
import { usePathname, useGlobalSearchParams } from "expo-router";

export default function RouteLoader() {
  const pathname = usePathname();
  const searchParams = useGlobalSearchParams();
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setLoading(false);
  }, [pathname, searchParams]);

  if (!loading) {
    return null;
  }

  return (
    <View className="absolute inset-0 items-center justify-center">
      <ActivityIndicator size="small" color="#4f46e5" />
    </View>
  );
}