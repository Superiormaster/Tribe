import React from "react";
import {
  Alert,
  Pressable,
  View,
} from "react-native";
import { Download } from "lucide-react-native";
import * as FileSystem from "expo-file-system";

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
      const filename =
        msg.media_url.split("/").pop()?.split("?")[0] || "media";

      const directory = FileSystem.documentDirectory;

      if (!directory) {
        Alert.alert("Download failed", "Storage is unavailable.");
        return;
      }

      const destination = `${directory}${filename}`;

      await FileSystem.downloadAsync(
        msg.media_url,
        destination
      );

      Alert.alert(
        "Download complete",
        "Media has been downloaded successfully."
      );
    } catch (error) {
      console.error("Media download failed:", error);

      Alert.alert(
        "Download failed",
        "Unable to download this media."
      );
    }
  };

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

        {/* Uploading / Sending overlay */}
        {(status === "uploading" || status === "sending") && (
          <View className="absolute inset-0 items-center justify-center bg-black/40">
            <View className="h-8 w-8 rounded-full border-4 border-white border-t-transparent" />
          </View>
        )}

        {/* Download */}
        {status === "download" && (
          <View className="absolute inset-0 items-center justify-center bg-black/45">
            <Pressable
              onPress={handleDownload}
              className="rounded-full bg-black/40 p-3"
            >
              <Download
                size={22}
                color="#ffffff"
              />
            </Pressable>
          </View>
        )}

        {/* Upload progress */}
        {(status === "uploading" || status === "sending") && (
          <View className="absolute bottom-0 left-0 right-0 h-1 bg-white/20">
            <View
              className="h-full bg-indigo-400"
              style={{
                width: `${Math.min(
                  100,
                  Math.max(0, progress ?? 0)
                )}%`,
              }}
            />
          </View>
        )}

        {/* Failed / Pending */}
        {(status === "failed" || status === "pending") && (
          <View className="absolute inset-0 items-center justify-center bg-black/50">
            <Pressable
              onPress={onRetry}
              className="rounded-full bg-black/60 px-3 py-1"
            >
              <View>
                <Text className="text-white">
                  Retry
                </Text>
              </View>
            </Pressable>
          </View>
        )}
      </View>
    </View>
  );
}