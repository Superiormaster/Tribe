import React, {
useCallback,
useContext,
useEffect,
useRef,
useState,
} from "react";

import {
ActivityIndicator,
Image,
Modal,
Pressable,
Text,
View,
StyleSheet,
} from "react-native";

import { CameraView, useCameraPermissions } from "expo-camera";
import { useAudioPlayer } from "expo-audio";

import { usePathname } from "expo-router";
import { useNavigation } from "@/utils/useNavigation";

import { UserContext } from "@/components/UserContext";
import { useCallContext } from "@/components/calls/CallContext";
import useCall from "@/hooks/calls/useCall";

export default function GlobalOutgoingCallOverlay() {
const pathname = usePathname();
const userContext = useContext(UserContext);
const { replace } = useNavigation();

const currentUserId = Number(userContext?.user?.id);
const outgoingRingtonePlayer = useAudioPlayer(
  require("../../assets/sounds/tribe-outgoing-ringtone.wav")
);

const {
  activeCall,
  callDisplayMetadata,
  startMediaConnection,

  pendingOutgoingCall,
  cancelPendingOutgoingCall,
} = useCallContext();

const { cancelOutgoingCall } = useCall();

const [minimized, setMinimized] = useState(false);
const [ending, setEnding] = useState(false);

const [cameraPermission, requestCameraPermission] =
useCameraPermissions();

const navigatingRef = useRef(false);
const mountedRef = useRef(true);
const cameraRequestCallIdRef = useRef<number | null>(null);

useEffect(() => {
mountedRef.current = true;

return () => {
  mountedRef.current = false;
};

}, []);

// ---------------------------------------------------
// OUTGOING CALL STATE
// ---------------------------------------------------

const isOutgoing =
  !!activeCall &&
  Number(activeCall.initiator?.id) === currentUserId;

const call = isOutgoing ? activeCall : null;

const isPending = !!pendingOutgoingCall && !call;

// Use the actual call data once Django returns it.
const isGroupCall = call
  ? call.call_scope === "group"
  : pendingOutgoingCall?.callScope === "group";

const displayName = call
  ? (
      isGroupCall
        ? callDisplayMetadata?.name || "Community call"
        : call.participants?.find(
            (participant) =>
              Number(participant.user?.id) !== currentUserId
          )?.user?.username || "Unknown user"
    )
  : pendingOutgoingCall?.displayMetadata?.name ||
    (isGroupCall ? "Community call" : "Unknown user");

const displayImage = call
  ? (
      isGroupCall
        ? callDisplayMetadata?.image || null
        : call.participants?.find(
            (participant) =>
              Number(participant.user?.id) !== currentUserId
          )?.user?.avatar || null
    )
  : pendingOutgoingCall?.displayMetadata?.image || null;

const callType =
  call?.call_type ??
  pendingOutgoingCall?.callType ??
  "audio";

const isVideoCall = callType === "video";

const isRinging =
  !!call &&
  call.status === "ringing" &&
  call.is_active;

const shouldDisplay =
  isPending || isRinging;
  
// =====================================================
// OUTGOING RINGBACK TONE
// =====================================================

useEffect(() => {
  try {
    outgoingRingtonePlayer.loop = true;
    outgoingRingtonePlayer.volume = 0.65;

    if (shouldDisplay && !ending) {
      outgoingRingtonePlayer.play();
    } else {
      outgoingRingtonePlayer.pause();

      void outgoingRingtonePlayer
        .seekTo(0)
        .catch((error) => {
          console.warn(
            "[OutgoingCallOverlay] Ringtone reset failed:",
            error
          );
        });
    }
  } catch (error) {
    console.warn(
      "[OutgoingCallOverlay] Ringtone playback error:",
      error
    );
  }

  // IMPORTANT:
  // useAudioPlayer manages the native player's lifecycle.
  // Do not manually pause or reset it during cleanup.
}, [
  shouldDisplay,
  ending,
  outgoingRingtonePlayer,
]);

// Reset local UI when the active call changes.
useEffect(() => {
  setMinimized(false);
  setEnding(false);

  navigatingRef.current = false;

  cameraRequestCallIdRef.current = null;
}, [
  call?.id,
  pendingOutgoingCall?.chatId,
]);

// Request camera permission for outgoing video calls.
// This is only for the local preview.
useEffect(() => {
  if (
    !call ||
    !shouldDisplay ||
    !isVideoCall ||
    minimized ||
    !cameraPermission
  ) {
    return;
  }

if (cameraPermission.granted) {
  return;
}

if (cameraRequestCallIdRef.current === call.id) {
  return;
}

cameraRequestCallIdRef.current = call.id;

requestCameraPermission().catch((error) => {
  console.error(
    "[OutgoingCall] Camera permission error:",
    error
  );
});

}, [
  call?.id,
  shouldDisplay,
  isVideoCall,
  minimized,
  cameraPermission,
  requestCameraPermission,
]);

// =====================================================
// ENTER CALL AFTER ACCEPTANCE
// =====================================================

useEffect(() => {
  if (!call || !call.is_active) {
    return;
  }

  if (call.status !== "ongoing") {
    return;
  }

  if (navigatingRef.current) {
    return;
  }

  navigatingRef.current = true;

  console.log(
    "[OutgoingCall] Call accepted:",
    call.id
  );

  // Navigate immediately.
  setMinimized(false);

  replace(`/call/${call.id}`);

  console.log(
    "[OutgoingCall] Navigating to call screen:",
    call.id
  );

  // Establish media independently.
  void startMediaConnection(call).catch(
    (error) => {
      console.error(
        "[OutgoingCall] Media connection failed:",
        error
      );
    }
  );

}, [
  call?.id,
  call?.status,
  call?.is_active,
  startMediaConnection,
  replace,
]);

const handleMinimize = useCallback(() => {
setMinimized(true);
}, []);

const handleRestore = useCallback(() => {
setMinimized(false);
}, []);

const handleEndCall = useCallback(async () => {
  if (ending) return;

  // No backend call ID yet.
  // Hide the modal and let startCall cancel
  // the backend call when its response arrives.
  if (isPending) {
    setEnding(true);

    cancelPendingOutgoingCall();

    return;
  }

  if (!call) return;

  try {
    setEnding(true);

    await cancelOutgoingCall(call.id);

    setMinimized(false);

  } catch (error) {
    console.error(
      "[OutgoingCall] Unable to cancel call:",
      error
    );

    setEnding(false);
  }
}, [
  ending,
  isPending,
  call?.id,
  cancelPendingOutgoingCall,
  cancelOutgoingCall,
]);

// Do not display the outgoing interface after acceptance,
// when the call is inactive, or when another user initiated it.
if (
  !shouldDisplay ||
  (call && (
    !call.is_active ||
    !isOutgoing ||
    pathname === `/call/${call.id}`
  ))
) {
  return null;
}

// Minimized floating bubble.
if (minimized) {
return (
<View
pointerEvents="box-none"
className="absolute bottom-24 right-4 z-[9999]"
>
<Pressable
onPress={handleRestore}
className="h-[66px] w-[66px] items-center justify-center overflow-hidden rounded-full border-2 border-cyan-400 bg-gray-900 shadow-2xl"
>
{displayImage ? (
<Image
source={{ uri: displayImage }}
className="h-full w-full"
resizeMode="cover"
/>
) : (
<View className="h-full w-full items-center justify-center bg-gray-800">
<Text className="text-2xl text-cyan-400">
{isVideoCall ? "▣" : "☎"}
</Text>
</View>
)}

      <View className="absolute -bottom-1 -right-1 h-5 w-5 items-center justify-center rounded-full border border-gray-900 bg-emerald-500">
        <View className="h-2 w-2 rounded-full bg-white" />
      </View>
    </Pressable>
  </View>
);

}

const showCamera =
isVideoCall && !!cameraPermission?.granted;

return (
<Modal
visible
animationType="fade"
transparent={false}
statusBarTranslucent
onRequestClose={handleMinimize}
>
<View className="flex-1 bg-gray-950">

    {/* LOCAL EXPO CAMERA BACKGROUND */}
    {showCamera && (
      <CameraView
        style={StyleSheet.absoluteFillObject}
        facing="front"
        mirror
      />
    )}

    {/* Camera background fallback */}
    {isVideoCall && !showCamera && (
      <View
        pointerEvents="none"
        style={StyleSheet.absoluteFillObject}
        className="bg-gray-900"
      />
    )}

    {/* Dark overlay keeps text readable over camera */}
    <View
      pointerEvents="none"
      style={StyleSheet.absoluteFillObject}
      className={
        isVideoCall
          ? "bg-black/45"
          : "bg-gray-950"
      }
    />

    {/* UI ABOVE CAMERA */}
    <View className="flex-1 items-center justify-between px-7 pb-12 pt-20">

      {/* Header */}
      <View className="w-full flex-row items-center justify-between">

        <View>
          <Text className="text-lg font-bold text-white">
            Tribe
          </Text>

          <Text className="mt-1 text-xs text-gray-300">
            Outgoing call
          </Text>
        </View>

        <Pressable
          onPress={handleMinimize}
          className="rounded-full border border-white/10 bg-gray-900/80 px-4 py-3"
        >
          <Text className="text-sm font-semibold text-cyan-400">
            Minimize
          </Text>
        </Pressable>

      </View>

      {/* Recipient / Community information */}
      <View className="w-full items-center">

        {displayImage ? (
          <Image
            source={{ uri: displayImage }}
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
              {displayName.charAt(0).toUpperCase()}
            </Text>
          </View>
        )}

        <Text className="mt-7 text-center text-2xl font-bold text-white">
          {displayName}
        </Text>

        <Text className="mt-3 text-base font-semibold text-cyan-400">
          {isVideoCall ? "Video call" : "Audio call"}
        </Text>

        <View className="mt-7 flex-row items-center rounded-full border border-white/10 bg-gray-900/70 px-5 py-3">

          <ActivityIndicator
            size="small"
            color="#22d3ee"
          />

          <Text className="ml-3 text-base text-white">
            {isPending ? "Connecting..." : "Ringing..."}
          </Text>

        </View>

        <Text className="mt-4 text-center text-sm text-gray-200">
          {isPending
            ? "Preparing your call..."
            : "Waiting for the other person to answer"}
        </Text>

        {isVideoCall && !cameraPermission?.granted && (
          <Text className="mt-4 text-center text-xs text-gray-300">
            Camera preview is unavailable. Check camera permission.
          </Text>
        )}

      </View>

      {/* End call */}
      <View className="items-center">

        <Pressable
          onPress={handleEndCall}
          disabled={ending}
          className="h-[72px] w-[72px] items-center justify-center rounded-full border-4 border-red-400/30 bg-red-600"
        >
          {ending ? (
            <ActivityIndicator color="#ffffff" />
          ) : (
            <Text className="text-3xl text-white">
              ✕
            </Text>
          )}
        </Pressable>

        <Text className="mt-4 text-sm font-medium text-white">
          End call
        </Text>

      </View>

    </View>
  </View>
</Modal>

);
}