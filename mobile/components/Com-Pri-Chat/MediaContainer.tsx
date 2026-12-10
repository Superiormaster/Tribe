import React from "react";

import {
  ActivityIndicator,
  Alert,
  Pressable,
  View,
  Text,
} from "react-native";

import { Download, RefreshCw } from "lucide-react-native";

import * as FileSystem from "expo-file-system/legacy";

type Props = {
  children: React.ReactNode;
  msg: any;

  status?: string;
  progress?: number;

  fixedAspect?: boolean;

  onRetry?: () => void;
};

export default function MediaContainer({
  children,
  msg,
  status,
  progress,
  fixedAspect = true,
  onRetry,
}: Props) {
  const handleDownload = async () => {
    if (!msg?.media_url) return;

    try {
      const mediaUrl = Array.isArray(msg.media_url)
        ? msg.media_url[0]
        : msg.media_url;

      if (!mediaUrl) return;

      const filename =
        mediaUrl.split("/").pop()?.split("?")[0] ||
        "media";

      const directory =
        FileSystem.documentDirectory;

      if (!directory) {
        Alert.alert(
          "Download failed",
          "Storage is unavailable."
        );
        return;
      }

      await FileSystem.downloadAsync(
        mediaUrl,
        `${directory}${filename}`
      );

      Alert.alert(
        "Download complete",
        "Media has been downloaded successfully."
      );
    } catch (error) {
      console.error(
        "Media download failed:",
        error
      );

      Alert.alert(
        "Download failed",
        "Unable to download this media."
      );
    }
  };

  const isUploading =
    status === "uploading" ||
    status === "sending";

  const isFailed =
    status === "failed" ||
    status === "pending";

  // Supports either 0–1 or 0–100 progress values.
  const rawProgress = Number(progress);

  const hasProgress =
    Number.isFinite(rawProgress) &&
    rawProgress >= 0;

  const percentage = hasProgress
    ? Math.round(
        Math.min(
          100,
          Math.max(
            0,
            rawProgress <= 1
              ? rawProgress * 100
              : rawProgress
          )
        )
      )
    : null;

  return (
    <View
      className={`
        relative mb-2 w-full overflow-hidden rounded-2xl bg-black/10
        ${
          fixedAspect
            ? "max-w-[320px] min-w-[220px]"
            : "max-w-[180px] min-w-[150px]"
        }
      `}
    >
      <View
        className={`
          relative w-full overflow-hidden
          ${fixedAspect ? "aspect-[4/5]" : ""}
        `}
      >
        {children}

        {/* UPLOAD OVERLAY */}
        {isUploading && (
          <View
            pointerEvents="none"
            className="
              absolute
              inset-0
              items-center
              justify-center
              bg-black/40
            "
          >
            {/* CENTER LOADER */}
            <View className="h-14 w-14 items-center justify-center rounded-full bg-black/60">
              <ActivityIndicator
                size="large"
                color="#ffffff"
              />
            </View>

            <Text className="mt-2 text-xs font-medium text-white">
              {status === "uploading"
                ? "Uploading..."
                : "Sending..."}
            </Text>

            {/* EDGE PERCENTAGE */}
            {percentage !== null && (
              <View
                className="
                  absolute
                  bottom-3
                  right-3
                  rounded-full
                  border
                  border-white/20
                  bg-black/80
                  px-3
                  py-1.5
                "
              >
                <Text className="text-xs font-bold text-white">
                  {percentage}%
                </Text>
              </View>
            )}
          </View>
        )}

        {/* DOWNLOAD */}
        {status === "download" && (
          <View className="absolute inset-0 items-center justify-center bg-black/45">
            <Pressable
              onPress={handleDownload}
              className="rounded-full bg-black/60 p-3"
            >
              <Download
                size={22}
                color="#ffffff"
              />
            </Pressable>
          </View>
        )}

        {/* FAILED / PENDING */}
        {isFailed && (
          <View className="absolute inset-0 items-center justify-center bg-black/50">
            <Pressable
              onPress={onRetry}
              disabled={!onRetry}
              className="
                flex-row
                items-center
                gap-2
                rounded-full
                bg-black/75
                px-4
                py-2.5
                active:opacity-70
              "
            >
              <RefreshCw
                size={16}
                color="#ffffff"
              />

              <Text className="font-medium text-white">
                Retry
              </Text>
            </Pressable>
          </View>
        )}
      </View>
    </View>
  );
}