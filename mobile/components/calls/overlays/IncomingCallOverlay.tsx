import React, { useEffect } from "react";

import {
ActivityIndicator,
Image,
Modal,
Pressable,
Text,
View,
StyleSheet,
} from "react-native";

import {
Phone,
PhoneOff,
Video,
} from "lucide-react-native";

import {
CameraView,
useCameraPermissions,
} from "expo-camera";

interface IncomingCallOverlayProps {
visible?: boolean;
callerName: string;
callerAvatar?: string | null;
callType: "audio" | "video";
callScope?: "private" | "group";
subtitle?: string;
disabled?: boolean;
onAccept: () => void;
onReject: () => void;
}

export default function IncomingCallOverlay({
visible = true,
callerName,
callerAvatar,
callType,
callScope = "private",
subtitle,
disabled = false,
onAccept,
onReject,
}: IncomingCallOverlayProps) {
const [cameraPermission, requestCameraPermission] =
useCameraPermissions();

const isGroupCall = callScope === "group";
const isVideoCall = callType === "video";

const initials = callerName
.trim()
.split(/\s+/)
.slice(0, 2)
.map((part) => part.charAt(0))
.join("")
.toUpperCase();

const callLabel = isVideoCall
? "Video call"
: "Audio call";

// Request camera permission only for incoming video calls.
useEffect(() => {
if (!visible || !isVideoCall || !cameraPermission) {
return;
}

if (
  !cameraPermission.granted &&
  cameraPermission.canAskAgain
) {
  requestCameraPermission().catch((error) => {
    console.error(
      "[IncomingCallOverlay] Camera permission error:",
      error
    );
  });
}

}, [
visible,
isVideoCall,
cameraPermission,
requestCameraPermission,
]);

if (!visible) return null;

const showCamera =
isVideoCall && !!cameraPermission?.granted;

return (
<Modal
visible={visible}
animationType="fade"
transparent={false}
statusBarTranslucent
onRequestClose={() => {}}
>
<View className="flex-1 bg-gray-950">

    {/* Local Expo camera preview */}
    {showCamera && (
      <CameraView
        style={StyleSheet.absoluteFillObject}
        facing="front"
        mirror
      />
    )}

    {/* Camera fallback */}
    {isVideoCall && !showCamera && (
      <View
        pointerEvents="none"
        style={StyleSheet.absoluteFillObject}
        className="bg-gray-900"
      />
    )}

    {/* Dark overlay for readable text */}
    <View
      pointerEvents="none"
      style={StyleSheet.absoluteFillObject}
      className={
        isVideoCall
          ? "bg-black/45"
          : "bg-gray-950"
      }
    />

    {/* Interface above camera */}
    <View className="flex-1 items-center justify-between px-7 pb-14 pt-20">

      {/* Header */}
      <View className="w-full flex-row items-center justify-between">

        <View>
          <Text className="text-lg font-bold text-white">
            Tribe
          </Text>

          <Text className="mt-1 text-xs text-gray-300">
            Incoming {callLabel}
          </Text>
        </View>

        <View className="rounded-full border border-cyan-400/30 bg-gray-900/80 px-4 py-2">
          <Text className="text-xs font-semibold text-cyan-400">
            INCOMING
          </Text>
        </View>

      </View>

      {/* Caller or community information */}
      <View className="w-full items-center">

        {callerAvatar ? (
          <Image
            source={{ uri: callerAvatar }}
            className={
              isGroupCall
                ? "h-36 w-52 rounded-2xl border-2 border-white/30"
                : "h-36 w-36 rounded-full border-4 border-white/20"
            }
            resizeMode="cover"
          />
        ) : (
          <View
            className={
              isGroupCall
                ? "h-36 w-52 items-center justify-center rounded-2xl border-2 border-white/20 bg-gray-800/90"
                : "h-36 w-36 items-center justify-center rounded-full border-4 border-white/20 bg-gray-800/90"
            }
          >
            <Text className="text-5xl font-bold text-cyan-400">
              {initials || "?"}
            </Text>
          </View>
        )}

        <Text className="mt-7 text-center text-2xl font-bold text-white">
          {callerName}
        </Text>

        <Text className="mt-3 text-base font-semibold text-cyan-400">
          {subtitle || callLabel}
        </Text>

        <View className="mt-7 flex-row items-center rounded-full border border-white/10 bg-gray-900/70 px-5 py-3">

          <ActivityIndicator
            size="small"
            color="#22d3ee"
          />

          <Text className="ml-3 text-base text-white">
            Calling you...
          </Text>

        </View>

        {isVideoCall && !cameraPermission?.granted && (
          <Text className="mt-4 text-center text-xs text-gray-300">
            Camera preview is unavailable. Check camera permission.
          </Text>
        )}

      </View>

      {/* Accept and decline */}
      <View className="w-full flex-row items-center justify-around">

        {/* Decline */}
        <View className="items-center">

          <Pressable
            onPress={onReject}
            disabled={disabled}
            accessibilityRole="button"
            accessibilityLabel="Decline call"
            className="h-[72px] w-[72px] items-center justify-center rounded-full border-4 border-red-400/30 bg-red-600 disabled:opacity-50"
          >
            {disabled ? (
              <ActivityIndicator color="#ffffff" />
            ) : (
              <PhoneOff size={28} color="#FFFFFF" />
            )}
          </Pressable>

          <Text className="mt-4 text-sm font-medium text-white">
            Decline
          </Text>

        </View>

        {/* Accept */}
        <View className="items-center">

          <Pressable
            onPress={onAccept}
            disabled={disabled}
            accessibilityRole="button"
            accessibilityLabel="Accept call"
            className="h-[72px] w-[72px] items-center justify-center rounded-full border-4 border-emerald-300/30 bg-emerald-500 disabled:opacity-50"
          >
            {disabled ? (
              <ActivityIndicator color="#ffffff" />
            ) : isVideoCall ? (
              <Video size={28} color="#FFFFFF" />
            ) : (
              <Phone size={28} color="#FFFFFF" />
            )}
          </Pressable>

          <Text className="mt-4 text-sm font-medium text-white">
            Accept
          </Text>

        </View>

      </View>

    </View>
  </View>
</Modal>

);
}