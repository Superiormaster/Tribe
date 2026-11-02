import React, {
  ReactNode,
  useCallback,
  useState,
} from "react";
import {
  Pressable,
  View,
} from "react-native";
import {
  useRouter,
} from "expo-router";

type AppLinkProps = {
  href: string;
  children: ReactNode;
  className?: string;
  disabled?: boolean;
  onPress?: () => void;
};

export default function AppLink({
  href,
  children,
  className = "",
  disabled = false,
  onPress,
}: AppLinkProps) {
  const router = useRouter();

  const [loading, setLoading] =
    useState(false);

  const handlePress = useCallback(() => {
    if (disabled || loading) {
      return;
    }

    onPress?.();

    setLoading(true);

    try {
      router.push(href as any);
    } finally {
      // Expo Router handles the actual navigation.
      // Remove the visual loader shortly after
      // navigation has been triggered.
      setTimeout(() => {
        setLoading(false);
      }, 300);
    }
  }, [
    disabled,
    loading,
    onPress,
    href,
    router,
  ]);

  return (
    <>
      <Pressable
        onPress={handlePress}
        disabled={disabled || loading}
        className={className}
        android_ripple={{
          color: "rgba(79, 70, 229, 0.08)",
        }}
      >
        {children}
      </Pressable>

      {loading && (
        <View className="
          absolute
          inset-0
          z-[9999]
          items-center
          justify-center
          bg-black/20
        ">
          <View className="
            items-center
            justify-center
            rounded-2xl
            bg-white
            px-6
            py-5
            dark:bg-gray-900
          ">
            {/* Keep this lightweight rather than
                rendering a second navigation screen. */}
          </View>
        </View>
      )}
    </>
  );
}