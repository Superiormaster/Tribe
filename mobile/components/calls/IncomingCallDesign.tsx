import React, { useEffect, useState } from "react";

import {
View,
Text,
Image,
Pressable,
ActivityIndicator,
StatusBar,
StyleSheet,
} from "react-native";

import { SafeAreaView } from "react-native-safe-area-context";

import {
CameraView,
useCameraPermissions,
} from "expo-camera";

interface IncomingCallDesignProps {
  callerName: string;
  callerAvatar?: string | null;
  callType: "audio" | "video";
  callScope: "private" | "group";
  disabled?: boolean;

  onAccept: () => void | Promise<void>;
  onDecline: () => void | Promise<void>;
}

export default function IncomingCallDesign({
callerName,
callerAvatar,
callType,
callScope,
disabled = false,
onAccept,
onDecline,
}: IncomingCallDesignProps) {
const [avatarFailed, setAvatarFailed] = useState(false);

const [processing, setProcessing] = useState<
"accept" | "decline" | null

>(null);

const [cameraPermission, requestCameraPermission] =
useCameraPermissions();

const isGroupCall = callScope === "group";
const isVideoCall = callType === "video";

const initials = callerName
.trim()
.split(/\s+/)
.slice(0, 2)
.map((part) => part.charAt(0).toUpperCase())
.join("") || "T";

const subtitle =
isGroupCall
? `Incoming community ${callType} call`
: `Incoming ${callType} call`;

// Reset image fallback when caller/community image changes.
useEffect(() => {
setAvatarFailed(false);
}, [callerAvatar]);

// Request permission for the local camera preview.
useEffect(() => {
if (!isVideoCall || !cameraPermission) return;

if (
  !cameraPermission.granted &&
  cameraPermission.canAskAgain
) {
  requestCameraPermission().catch((error) => {
    console.error(
      "[IncomingCallDesign] Camera permission error:",
      error
    );
  });
}

}, [
isVideoCall,
cameraPermission,
requestCameraPermission,
]);

const handleAction = async (
  action: "accept" | "decline"
) => {
  if (processing || disabled) return;

  setProcessing(action);

  try {
    if (action === "accept") {
      await onAccept();
    } else {
      await onDecline();
    }
  } catch (error) {
    console.error(
      "[IncomingCallDesign] Action failed:",
      error
    );

    setProcessing(null);
  }
};

const showCamera =
isVideoCall && !!cameraPermission?.granted;

return (
<SafeAreaView className="flex-1 bg-gray-950">

  <StatusBar
    barStyle="light-content"
    backgroundColor="#030712"
  />

  <View className="flex-1 bg-gray-950">

    {/* LOCAL EXPO CAMERA PREVIEW */}
    {showCamera && (
      <CameraView
        style={StyleSheet.absoluteFillObject}
        facing="front"
        mirror
      />
    )}

    {/* Video background fallback */}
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

    {/* INTERFACE ABOVE CAMERA */}
    <View className="flex-1 items-center justify-between px-7 py-10">

      {/* TOP SECTION */}
      <View className="items-center">
        <Text className="text-2xl font-extrabold text-white">
          Tribe
        </Text>

        <Text className="mt-3 text-sm font-medium text-cyan-400">
          Incoming call
        </Text>
      </View>

      {/* CALLER / COMMUNITY INFORMATION */}
      <View className="w-full items-center">

        {/* AVATAR OR COMMUNITY COVER */}
        <View
          className={
            isGroupCall
              ? "h-44 w-56 items-center justify-center overflow-hidden rounded-2xl border-4 border-cyan-500/30 bg-gray-900"
              : "h-44 w-44 items-center justify-center overflow-hidden rounded-full border-4 border-cyan-500/30 bg-gray-900"
          }
        >
          {callerAvatar && !avatarFailed ? (
            <Image
              source={{ uri: callerAvatar }}
              className="h-full w-full"
              resizeMode="cover"
              onError={() => setAvatarFailed(true)}
            />
          ) : (
            <View className="h-full w-full items-center justify-center bg-gray-800">
              <Text className="text-5xl font-bold text-cyan-400">
                {initials}
              </Text>
            </View>
          )}
        </View>

        {/* NAME */}
        <Text
          numberOfLines={2}
          className="mt-8 text-center text-3xl font-bold text-white"
        >
          {callerName}
        </Text>

        {/* CALL TYPE */}
        <Text className="mt-3 text-base font-medium text-gray-200">
          {subtitle}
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

      {/* ACCEPT AND DECLINE */}
      <View className="w-full flex-row items-center justify-between px-5">

        {/* DECLINE */}
        <View className="items-center">

          <Pressable
            disabled={disabled || processing !== null}
            onPress={() => handleAction("decline")}
            accessibilityRole="button"
            accessibilityLabel="Decline call"
            className="h-20 w-20 items-center justify-center rounded-full bg-red-600 active:bg-red-700 disabled:opacity-50"
          >
            {processing === "decline" ? (
              <ActivityIndicator color="white" />
            ) : (
              <Text className="text-3xl text-white">
                ✕
              </Text>
            )}
          </Pressable>

          <Text className="mt-3 text-sm font-semibold text-white">
            Decline
          </Text>

        </View>

        {/* ACCEPT */}
        <View className="items-center">

          <Pressable
            disabled={disabled || processing !== null}
            onPress={() => handleAction("accept")}
            accessibilityRole="button"
            accessibilityLabel="Accept call"
            className="h-20 w-20 items-center justify-center rounded-full bg-emerald-500 active:bg-emerald-600 disabled:opacity-50"
          >
            {processing === "accept" ? (
              <ActivityIndicator color="white" />
            ) : (
              <Text className="text-3xl text-white">
                ✓
              </Text>
            )}
          </Pressable>

          <Text className="mt-3 text-sm font-semibold text-white">
            Accept
          </Text>

        </View>

      </View>

      <Text className="text-center text-xs text-gray-300">
        Stay connected with your Tribe.
      </Text>

    </View>
  </View>
</SafeAreaView>

);
}