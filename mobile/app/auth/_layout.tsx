import React from "react";
import { StyleSheet, View } from "react-native";
import { Stack } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import { useColorScheme } from "nativewind";

export default function AuthLayout() {
  const { colorScheme } = useColorScheme();

  const isDark = colorScheme === "dark";

  return (
    <View
      style={[
        styles.container,
        isDark
          ? styles.containerDark
          : styles.containerLight,
      ]}
    >
      <LinearGradient
        colors={
          isDark
            ? [
                "#020617",
                "#0F172A",
                "#111827",
              ]
            : [
                "#F3F4F6",
                "#EEF2FF",
                "#E0E7FF",
              ]
        }
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />

      {/* Floating blobs */}
      <View
        style={[
          styles.blob,
          isDark
            ? styles.blobOneDark
            : styles.blobOne,
        ]}
      />

      <View
        style={[
          styles.blob,
          isDark
            ? styles.blobTwoDark
            : styles.blobTwo,
        ]}
      />

      <View
        style={[
          styles.blob,
          isDark
            ? styles.blobThreeDark
            : styles.blobThree,
        ]}
      />

      {/* Auth content */}
      <View style={styles.content}>
        <View
          style={[
            styles.card,
            isDark
              ? styles.cardDark
              : styles.cardLight,
          ]}
        >
          <Stack
            screenOptions={{
              headerShown: false,
              animation: "slide_from_right",
              contentStyle: {
                backgroundColor: "transparent",
              },
            }}
          />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    overflow: "hidden",
  },

  containerLight: {
    backgroundColor: "#F3F4F6",
  },

  containerDark: {
    backgroundColor: "#020617",
  },

  content: {
    flex: 1,
    width: "100%",
    maxWidth: 448,
    alignSelf: "center",
    paddingHorizontal: 12,
  },

  card: {
    flex: 1,
    overflow: "hidden",
    borderRadius: 24,
    borderWidth: 1,
  },

  cardLight: {
    backgroundColor: "rgba(255,255,255,0.70)",
    borderColor: "rgba(255,255,255,0.25)",
  },

  cardDark: {
    backgroundColor: "rgba(15,23,42,0.82)",
    borderColor: "rgba(255,255,255,0.10)",
  },

  blob: {
    position: "absolute",
    borderRadius: 999,
    opacity: 0.25,
  },

  blobOne: {
    width: 220,
    height: 220,
    backgroundColor: "#6366F1",
    top: -70,
    left: -70,
  },

  blobTwo: {
    width: 260,
    height: 260,
    backgroundColor: "#818CF8",
    bottom: -100,
    right: -80,
  },

  blobThree: {
    width: 160,
    height: 160,
    backgroundColor: "#A5B4FC",
    top: "40%",
    right: -70,
  },

  blobOneDark: {
    width: 220,
    height: 220,
    backgroundColor: "#4338CA",
    top: -70,
    left: -70,
    opacity: 0.30,
  },

  blobTwoDark: {
    width: 260,
    height: 260,
    backgroundColor: "#4F46E5",
    bottom: -100,
    right: -80,
    opacity: 0.25,
  },

  blobThreeDark: {
    width: 160,
    height: 160,
    backgroundColor: "#6366F1",
    top: "40%",
    right: -70,
    opacity: 0.20,
  },
});