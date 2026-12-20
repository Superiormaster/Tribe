import React, {
useCallback,
useEffect,
useRef,
useState,
} from "react";

import {
ActivityIndicator,
Alert,
Text,
TouchableOpacity,
View,
} from "react-native";

import AsyncStorage from "@react-native-async-storage/async-storage";

import {
useLocalSearchParams,
useRouter,
} from "expo-router";

import IncomingCallDesign from "@/components/calls/IncomingCallDesign";

import { useCallContext } from "@/components/calls/CallContext";
import useCall from "@/hooks/calls/useCall";

import { getCallDetails } from "@/lib/calls/callApi";

import type { Call } from "@/types/call";

// =====================================================
// CONSTANTS
// =====================================================

const PENDING_CALL_KEY = "@tribe/pending_incoming_call";

// =====================================================
// HELPERS
// =====================================================

function isEnabled(value?: string | string[]) {
return value === "1" || value === "true";
}

async function clearPendingCall(callId: number) {
try {
const stored = await AsyncStorage.getItem(
PENDING_CALL_KEY
);

if (!stored) return;

const pendingCall = JSON.parse(stored);

if (
  String(pendingCall.callId) === String(callId)
) {
  await AsyncStorage.removeItem(PENDING_CALL_KEY);
}

} catch (error) {
console.error(
"[IncomingCallScreen] Failed to clear pending call:",
error
);
}
}

// =====================================================
// INCOMING CALL SCREEN
// =====================================================

export default function IncomingCallScreen() {
const router = useRouter();

const {
callId,
autoAnswer,
autoDecline,
} = useLocalSearchParams<{
callId?: string;
autoAnswer?: string;
autoDecline?: string;
}>();

const {
activeCall,
setActiveCall,
callDisplayMetadata,
startMediaConnection,
} = useCallContext();

const {
acceptIncomingCall,
rejectIncomingCall,
isLoading,
} = useCall();

const [call, setCall] = useState<Call | null>(null);
const [isFetching, setIsFetching] = useState(false);
const [actionInProgress, setActionInProgress] =
useState(false);

const actionLock = useRef(false);
const handledAutomaticAction = useRef<string | null>(
null
);

// =====================================================
// NAVIGATION FALLBACK
// =====================================================

const closeScreen = useCallback(() => {
if (router.canGoBack()) {
router.back();
} else {
router.replace("/main/home");
}
}, [router]);

// =====================================================
// LOAD INCOMING CALL
// =====================================================

useEffect(() => {
let mounted = true;

const loadCall = async () => {
  const requestedCallId = callId
    ? Number(callId)
    : null;

  if (
    requestedCallId &&
    activeCall?.id === requestedCallId
  ) {
    setCall(activeCall);
    return;
  }

  if (
    !requestedCallId ||
    !Number.isInteger(requestedCallId) ||
    requestedCallId <= 0
  ) {
    if (mounted) setCall(null);
    return;
  }

  try {
    setIsFetching(true);

    const response = await getCallDetails(
      requestedCallId
    );

    if (!mounted) return;

    if (!response.success || !response.call) {
      setCall(null);
      return;
    }

    setCall(response.call);
    setActiveCall(response.call);

  } catch (error) {
    console.error(
      "[IncomingCallScreen] Failed to load call:",
      error
    );

    if (mounted) {
      setCall(null);
    }
  } finally {
    if (mounted) {
      setIsFetching(false);
    }
  }
};

loadCall();

return () => {
  mounted = false;
};

}, [callId, activeCall, setActiveCall]);

// =====================================================
// ACCEPT CALL
// =====================================================

const handleAccept = useCallback(async () => {
if (
!call ||
!call.is_active ||
actionLock.current ||
isLoading
) {
return;
}

const acceptedCall = call;

actionLock.current = true;
setActionInProgress(true);

try {
  console.log(
    "[IncomingCallScreen] Accepting call:",
    acceptedCall.id
  );

  // 1. Accept through Django.
  const updatedCall = await acceptIncomingCall(acceptedCall);
  
  if (
    !updatedCall.is_active ||
    !["ringing", "ongoing"].includes(updatedCall.status)
  ) {
    throw new Error(
      `Call is no longer active: ${updatedCall.status}`
    );
  }
  
  console.log(
    "[IncomingCallScreen] Call accepted:",
    updatedCall.id,
    updatedCall.status
  );
  
  // 2. Clear notification state.
  await clearPendingCall(updatedCall.id);
  
  // 3. Navigate immediately.
  router.replace({
    pathname: "/call/[callId]",
    params: {
      callId: String(updatedCall.id),
    },
  });
  
  // 4. Start LiveKit independently.
  void startMediaConnection(updatedCall).catch((error) => {
    console.error(
      "[IncomingCallScreen] Media connection failed:",
      error
    );
  });

} catch (error) {
  console.error(
    "[IncomingCallScreen] Failed to accept call:",
    error
  );

  actionLock.current = false;
  setActionInProgress(false);

  Alert.alert(
    "Unable to answer",
    "The call could not be accepted. Please try again."
  );
}

}, [
call,
isLoading,
acceptIncomingCall,
startMediaConnection,
router,
]);

// =====================================================
// REJECT CALL
// =====================================================

const handleReject = useCallback(async () => {
if (
!call ||
actionLock.current ||
isLoading
) {
return;
}

const rejectedCall = call;

actionLock.current = true;
setActionInProgress(true);

try {
  console.log(
    "[IncomingCallScreen] Rejecting call:",
    rejectedCall.id
  );

  // 1. Reject through Django.
  await rejectIncomingCall(rejectedCall.id);

  console.log(
    "[IncomingCallScreen] Call rejected:",
    rejectedCall.id
  );

  // 2. Clear notification state.
  await clearPendingCall(rejectedCall.id);

  // 3. Close incoming screen.
  closeScreen();

} catch (error) {
  console.error(
    "[IncomingCallScreen] Failed to reject call:",
    error
  );

  actionLock.current = false;
  setActionInProgress(false);

  Alert.alert(
    "Unable to decline",
    "The call could not be declined. Please try again."
  );
}

}, [
call,
isLoading,
rejectIncomingCall,
closeScreen,
]);

// =====================================================
// AUTOMATIC INCOMING CALL ACTIONS
// =====================================================

useEffect(() => {
if (
!call ||
!call.is_active ||
isLoading ||
actionInProgress
) {
return;
}

const shouldAnswer = isEnabled(autoAnswer);
const shouldDecline = isEnabled(autoDecline);

if (!shouldAnswer && !shouldDecline) return;

const action = shouldAnswer
  ? "answer"
  : "decline";

const actionKey = `${call.id}:${action}`;

if (
  handledAutomaticAction.current === actionKey
) {
  return;
}

handledAutomaticAction.current = actionKey;

if (shouldAnswer) {
  void handleAccept();
} else {
  void handleReject();
}

}, [
call,
autoAnswer,
autoDecline,
isLoading,
actionInProgress,
handleAccept,
handleReject,
]);

// =====================================================
// LOADING STATE
// =====================================================

if (isFetching) {
return (
<View className="flex-1 items-center justify-center bg-gray-800">
<ActivityIndicator
size="large"
color="#22D3EE"
/>

    <Text className="mt-4 text-sm text-gray-400">
      Loading incoming call...
    </Text>
  </View>
);

}

// =====================================================
// NO CALL FOUND
// =====================================================

if (!call) {
return (
<View className="flex-1 items-center justify-center bg-gray-800 px-6">
<Text className="text-xl font-bold text-white">
No incoming call
</Text>

    <Text className="mt-2 text-center text-sm text-gray-400">
      This call may have ended or is no longer available.
    </Text>

    <TouchableOpacity
      onPress={closeScreen}
      activeOpacity={0.8}
      className="mt-6 rounded-xl bg-gray-700 px-6 py-3"
    >
      <Text className="font-semibold text-cyan-400">
        Go back
      </Text>
    </TouchableOpacity>
  </View>
);

}

// =====================================================
// CALL ALREADY ENDED
// =====================================================

if (!call.is_active) {
return (
<View className="flex-1 items-center justify-center bg-gray-800 px-6">
<Text className="text-xl font-bold text-white">
Call unavailable
</Text>

    <Text className="mt-2 text-center text-sm text-gray-400">
      This call is no longer active.
    </Text>

    <TouchableOpacity
      onPress={closeScreen}
      activeOpacity={0.8}
      className="mt-6 rounded-xl bg-gray-700 px-6 py-3"
    >
      <Text className="font-semibold text-cyan-400">
        Go back
      </Text>
    </TouchableOpacity>
  </View>
);

}

// =====================================================
// CALL INFORMATION
// =====================================================

const isGroupCall = call.call_scope === "group";

const callerName = isGroupCall
? call.community?.name ||
callDisplayMetadata?.name ||
"Community call"
: call.initiator?.username || "Unknown caller";

const callerAvatar = isGroupCall
? call.community?.cover_image_url ||
callDisplayMetadata?.image ||
null
: call.initiator?.avatar || null;

const disabled =
actionInProgress || isLoading;

// =====================================================
// RENDER INCOMING CALL
// =====================================================

return (
<View className="flex-1 bg-gray-950">
<IncomingCallDesign
callerName={callerName}
callerAvatar={callerAvatar}
callType={call.call_type}
callScope={call.call_scope}
disabled={disabled}
onAccept={handleAccept}
onDecline={handleReject}
/>

  {disabled && (
    <View
      pointerEvents="none"
      className="absolute inset-0 z-[60] items-center justify-center bg-gray-950/40"
    >
      <ActivityIndicator
        size="large"
        color="#22D3EE"
      />

      <Text className="mt-3 text-sm font-medium text-white">
        {actionInProgress
          ? "Processing call..."
          : "Please wait..."}
      </Text>
    </View>
  )}
</View>

);
}