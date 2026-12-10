import React, {
ReactNode,
useCallback,
} from "react";

import {
Pressable,
Text,
} from "react-native";

import {
useRouter,
} from "expo-router";

type AppLinkProps = {
  href: string;
  children: ReactNode;
  className?: string;
  accessibilityLabel?: string;
  title?: string;
  "aria-label"?: string;
  disabled?: boolean;
  onPress?: () => void;
  prefetch?: boolean;
};

export default function AppLink({
  href,
  children,
  className = "",
  accessibilityLabel,
  title,
  "aria-label": ariaLabel,
  disabled = false,
  onPress,
}: AppLinkProps) {
  const router = useRouter();

  const handlePress = useCallback(() => {
    if (disabled) return;

    onPress?.();

    router.push(href as any);
  }, [
    disabled,
    onPress,
    href,
    router,
  ]);

  return (
    <Pressable
      onPress={handlePress}
      disabled={disabled}
      className={className}
      accessibilityLabel={
        accessibilityLabel ?? ariaLabel ?? title
      }
      android_ripple={{
        color: "rgba(79, 70, 229, 0.08)",
      }}
    >
      {typeof children === "string" ||
      typeof children === "number" ? (
        <Text>{children}</Text>
      ) : (
        children
      )}
    </Pressable>
  );
}