import React from "react";
import {
  View,
  Text,
  StyleSheet,
  ViewStyle,
} from "react-native";
import { Award, Sparkles } from "lucide-react-native";

interface FoundingCreatorBadgeProps {
  size?: "sm" | "md" | "lg";
  showLabel?: boolean;
  style?: ViewStyle;
}

const sizes = {
  sm: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    gap: 4,
    fontSize: 10,
    icon: 12,
    sparkle: 9,
  },
  md: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    gap: 6,
    fontSize: 12,
    icon: 15,
    sparkle: 12,
  },
  lg: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    gap: 8,
    fontSize: 14,
    icon: 19,
    sparkle: 16,
  },
};

export default function FoundingCreatorBadge({
  size = "md",
  showLabel = true,
  style,
}: FoundingCreatorBadgeProps) {
  const selectedSize = sizes[size];

  return (
    <View
      accessible
      accessibilityRole="text"
      accessibilityLabel="Tribe Founding Creator"
      style={[
        styles.container,
        {
          paddingHorizontal: selectedSize.paddingHorizontal,
          paddingVertical: selectedSize.paddingVertical,
          gap: selectedSize.gap,
        },
        style,
      ]}
    >
      <Award
        size={selectedSize.icon}
        color="#FBBF24"
        strokeWidth={2.2}
      />

      {showLabel && (
        <Text
          style={[
            styles.label,
            { fontSize: selectedSize.fontSize },
          ]}
        >
          Founding Creator
        </Text>
      )}

      <Sparkles
        size={selectedSize.sparkle}
        color="#FDE047"
        strokeWidth={2.2}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    borderRadius: 999,
    borderWidth: 1,
    borderColor: "rgba(251, 191, 36, 0.3)",
    backgroundColor: "rgba(245, 158, 11, 0.12)",
  },

  label: {
    color: "#FCD34D",
    fontWeight: "700",
    includeFontPadding: false,
  },
});