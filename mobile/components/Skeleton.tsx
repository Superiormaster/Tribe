import React, {
  useEffect,
  useRef,
} from "react";

import {
  Animated,
  StyleSheet,
  View,
} from "react-native";

type SkeletonProps = {
  onComplete?: () => void;
};

export default function Skeleton({
  onComplete,
}: SkeletonProps) {
  const opacity =
    useRef(
      new Animated.Value(0.5)
    ).current;

  useEffect(() => {
    const animation =
      Animated.loop(
        Animated.sequence([
          Animated.timing(
            opacity,
            {
              toValue: 1,
              duration: 700,
              useNativeDriver: true,
            }
          ),
          Animated.timing(
            opacity,
            {
              toValue: 0.5,
              duration: 700,
              useNativeDriver: true,
            }
          ),
        ])
      );

    animation.start();

    const timer =
      setTimeout(() => {
        onComplete?.();
      }, 1000);

    return () => {
      clearTimeout(timer);
      animation.stop();
    };
  }, [onComplete, opacity]);

  return (
    <Animated.View
      style={[
        styles.container,
        {
          opacity,
        },
      ]}
    >
      {/* Header skeleton */}
      <View
        style={styles.title}
      />

      {/* Cards */}
      <View
        style={styles.grid}
      >
        {Array.from({
          length: 4,
        }).map((_, index) => (
          <View
            key={index}
            style={styles.gridItem}
          />
        ))}
      </View>

      {/* Large skeleton */}
      <View
        style={styles.largeItem}
      />
    </Animated.View>
  );
}

const styles =
  StyleSheet.create({
    container: {
      padding: 24,
      gap: 24,
    },

    title: {
      height: 32,
      width: 192,
      backgroundColor:
        "#374151",
      borderRadius: 6,
    },

    grid: {
      flexDirection:
        "row",
      flexWrap:
        "wrap",
      gap: 12,
    },

    gridItem: {
      height: 96,

      /*
       * 2 columns on mobile,
       * equivalent to sm:grid-cols-2.
       */
      width: "48%",

      backgroundColor:
        "#1f2937",

      borderRadius: 12,
    },

    largeItem: {
      height: 288,
      width: "100%",

      backgroundColor:
        "#1f2937",

      borderRadius: 12,
    },
  });