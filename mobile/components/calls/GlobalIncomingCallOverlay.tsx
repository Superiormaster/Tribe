import React, {
useCallback,
useContext,
useRef,
useState,
useEffect,
} from "react";

import {
Alert,
View,
} from "react-native";

import { usePathname } from "expo-router";
import { useNavigation } from "@/utils/useNavigation";

import { UserContext } from "@/components/UserContext";
import { useCallContext } from "@/components/calls/CallContext";
import useCall from "@/hooks/calls/useCall";

import IncomingCallOverlay from "@/components/calls/overlays/IncomingCallOverlay";

export default function GlobalIncomingCallOverlay() {
const { push } = useNavigation();
const pathname = usePathname();

const userContext = useContext(UserContext);
const currentUserId = Number(userContext?.user?.id);

const {
  activeCall,
  callStatus,
  callDisplayMetadata,
  startMediaConnection,
  incomingCallFallback,
} = useCallContext();

const {
acceptIncomingCall,
rejectIncomingCall,
isLoading,
} = useCall();

const [processing, setProcessing] = useState(false);
const actionLock = useRef(false);

const isExternalIncomingScreen =
  pathname.startsWith("/call/incoming");

const isActiveCallScreen =
  !!activeCall &&
  pathname === `/call/${activeCall.id}`;

// Only show calls initiated by another user.
const isRecipient =
!!activeCall &&
Number(activeCall.initiator?.id) !== currentUserId;

const isIncoming =
!!activeCall &&
activeCall.is_active &&
activeCall.status === "ringing" &&
callStatus === "ringing" &&
isRecipient;

useEffect(() => {
actionLock.current = false;
setProcessing(false);
}, [activeCall?.id]);

const handleAccept = useCallback(async () => {
  if (!activeCall || actionLock.current || isLoading) {
    return;
  }

  const acceptedCall = activeCall;

  actionLock.current = true;
  setProcessing(true);

  try {
    console.log(
      "[INCOMING CALL] Accepting:",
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
    
    push(`/call/${updatedCall.id}`);
    
    void startMediaConnection(updatedCall).catch((error) => {
      console.error(
        "[INCOMING CALL] LiveKit connection failed:",
        error
      );
    });

  } catch (error) {
    console.error(
      "[GlobalIncomingCallOverlay] Accept failed:",
      error
    );

    actionLock.current = false;
    setProcessing(false);

    Alert.alert(
      "Unable to answer",
      "The call could not be accepted. Please try again."
    );
  }
}, [
  activeCall,
  isLoading,
  acceptIncomingCall,
  startMediaConnection,
  push,
]);

const handleDecline = useCallback(async () => {
if (!activeCall || actionLock.current || isLoading) {
return;
}

actionLock.current = true;
setProcessing(true);

try {
  await rejectIncomingCall(activeCall.id);
} catch (error) {
  console.error(
    "[GlobalIncomingCallOverlay] Decline failed:",
    error
  );

  actionLock.current = false;
  setProcessing(false);

  Alert.alert(
    "Unable to decline",
    "The call could not be declined. Please try again."
  );
}

}, [
activeCall,
isLoading,
rejectIncomingCall,
]);

if (
  !isIncoming ||
  isExternalIncomingScreen ||
  isActiveCallScreen
) {
  return null;
}

const isGroupCall =
  activeCall.call_scope === "group";

const callerName = isGroupCall
  ? callDisplayMetadata?.name || "Community call"
  : activeCall.initiator?.username || "Unknown caller";

const callerAvatar = isGroupCall
  ? callDisplayMetadata?.image || null
  : activeCall.initiator?.avatar || null;

const subtitle = isGroupCall
  ? `Community ${activeCall.call_type === "video" ? "video" : "voice"} call`
  : activeCall.call_type === "video"
  ? "Private video call"
  : "Private voice call";

return (
<View
pointerEvents="box-none"
className="absolute inset-0 z-[999]"
>
<IncomingCallOverlay
visible
callerName={callerName}
callerAvatar={callerAvatar}
callType={activeCall.call_type}
callScope={activeCall.call_scope}
subtitle={subtitle}
acceptOnly={incomingCallFallback}
disabled={processing || isLoading}
onAccept={handleAccept}
onReject={handleDecline}
/>
</View>
);
}