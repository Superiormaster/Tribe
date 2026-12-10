import { registerRootComponent } from "expo";
import { ExpoRoot } from "expo-router";

import {
  Platform,
  Linking,
  AppState,
} from "react-native";

import {
getMessaging,
setBackgroundMessageHandler,
onMessage,
} from "@react-native-firebase/messaging";

import AsyncStorage from "@react-native-async-storage/async-storage";

import RNCallKeep from "react-native-callkeep";
import { registerGlobals } from "@livekit/react-native";
import VoipPushNotification from "react-native-voip-push-notification";

import notifee, {
AndroidCategory,
AndroidImportance,
AndroidVisibility,
EventType,
} from "@notifee/react-native";

// ============================================
// LIVEKIT INITIALIZATION
// ============================================

// Register WebRTC globals once before Expo Router loads.
registerGlobals();

console.log("[LiveKit] WebRTC globals registered");

// ============================================
// CONFIGURATION
// ============================================

const PENDING_CALL_KEY = "@tribe/pending_incoming_call";
const PENDING_CALL_ACTION_KEY =
  "@tribe/pending_incoming_call_action";
const VOIP_TOKEN_KEY = "@tribe/voip_push_token";

const ANDROID_CALL_CHANNEL = "tribe_incoming_calls";

const ANDROID_CALL_TIMEOUT = 60000;

// ============================================
// CALL UUID
// ============================================

function hashString(value, seed) {
let hash = seed;

for (let i = 0; i < value.length; i++) {
hash = Math.imul(hash ^ value.charCodeAt(i), 16777619);
}

return (hash >>> 0).toString(16).padStart(8, "0");
}

function createCallUUID(callId) {
const value = String(callId);

const first = hashString(value, 2166136261);
const second = hashString(value, 2246822519);

return (
`${first}-` +
`${second.slice(0, 4)}-` +
`4${second.slice(4, 7)}-` +
`8${first.slice(0, 3)}-` +
`${first}${second.slice(0, 4)}`
);
}

// ============================================
// CALL DATA NORMALIZATION
// ============================================

function normalizeIncomingCall(payload) {
const data = payload?.data || payload;

if (
!data ||
data.type !== "incoming_call" ||
!data.callId
) {
return null;
}

return {
type: "incoming_call",
callId: String(data.callId),
roomId: String(data.roomId || ""),
callType: data.callType === "video" ? "video" : "audio",
callScope: data.callScope === "group" ? "group" : "private",
callerId: String(data.callerId || ""),
callerName: String(data.callerName || "Tribe user"),
chatId: String(data.chatId || ""),
recipientId: String(data.recipientId || ""),
createdAt: String(data.createdAt || ""),
};
}

// ============================================
// SAVE PENDING CALL
// ============================================

async function savePendingCall(call) {
await AsyncStorage.setItem(
PENDING_CALL_KEY,
JSON.stringify(call)
);
}

// ============================================
// OPEN INCOMING CALL SCREEN
// ============================================

async function openIncomingCallScreen(callId, action = null) {
try {
let query = `callId=${encodeURIComponent(String(callId))}`;

if (action === "answer") {
  query += "&autoAnswer=1";
}

if (action === "decline") {
  query += "&autoDecline=1";
}

await Linking.openURL(
  `mobile://call/incoming?${query}`
);

console.log(
  "[Call] Opening incoming call screen:",
  callId,
  action || "view"
);

} catch (error) {
console.error(
"[Call] Could not open incoming call screen:",
error
);
}
}

// ============================================
// IOS CALLKEEP INITIALIZATION
// ============================================

// Important:
// CallKeep is initialized lazily when an actual incoming
// iOS call arrives. It is NOT initialized on every app launch.

let callKeepReady = null;

const IOS_CALLKEEP_OPTIONS = {
ios: {
appName: "Tribe",
supportsVideo: true,
includesCallsInRecents: true,
maximumCallGroups: 1,
maximumCallsPerCallGroup: 1,
},
};

async function initializeIOSCallKeep() {
if (Platform.OS !== "ios") {
return false;
}

if (callKeepReady) {
return callKeepReady;
}

callKeepReady = (async () => {
try {
await RNCallKeep.setup(IOS_CALLKEEP_OPTIONS);

  RNCallKeep.setAvailable(true);

  console.log("[CallKeep] iOS initialized for incoming call");

  return true;
} catch (error) {
  console.error(
    "[CallKeep] iOS initialization failed:",
    error
  );

  callKeepReady = null;

  return false;
}

})();

return callKeepReady;
}

// ============================================
// IOS: DISPLAY CALLKIT INCOMING CALL
// ============================================

async function displayIOSIncomingCall(call) {
const ready = await initializeIOSCallKeep();

if (!ready) {
return;
}

const callUUID = createCallUUID(call.callId);

try {
await savePendingCall({
...call,
callUUID,
platform: "ios",
});

RNCallKeep.displayIncomingCall(
  callUUID,
  call.callerId || call.callId,
  call.callerName,
  "generic",
  call.callType === "video"
);

console.log(
  "[CallKit] Incoming call displayed:",
  call.callId
);

} catch (error) {
console.error(
"[CallKit] Failed to display incoming call:",
error
);
}
}

// ============================================
// IOS: CALLKEEP EVENTS
// ============================================

function registerIOSCallKeepEvents() {
if (Platform.OS !== "ios") {
return;
}

RNCallKeep.addEventListener(
"answerCall",
async ({ callUUID }) => {
try {
const stored = await AsyncStorage.getItem(
PENDING_CALL_KEY
);

    if (!stored) return;

    const call = JSON.parse(stored);

    if (call.callUUID !== callUUID) return;

    console.log(
      "[CallKit] User answered:",
      call.callId
    );

    await openIncomingCallScreen(
      call.callId,
      "answer"
    );
  } catch (error) {
    console.error(
      "[CallKit] Answer handling failed:",
      error
    );
  }
}

);

RNCallKeep.addEventListener(
"endCall",
async ({ callUUID }) => {
try {
const stored = await AsyncStorage.getItem(
PENDING_CALL_KEY
);

    if (!stored) return;

    const call = JSON.parse(stored);

    if (call.callUUID !== callUUID) return;

    console.log(
      "[CallKit] User ended or declined:",
      call.callId
    );

    await openIncomingCallScreen(
      call.callId,
      "decline"
    );
  } catch (error) {
    console.error(
      "[CallKit] End handling failed:",
      error
    );
  }
}

);
}

// ============================================
// ANDROID: CREATE INCOMING CALL CHANNEL
// ============================================

async function createAndroidCallChannel() {
if (Platform.OS !== "android") {
return null;
}

try {
return await notifee.createChannel({
id: ANDROID_CALL_CHANNEL,
name: "Incoming calls",
description: "Notifications for incoming Tribe calls",
importance: AndroidImportance.HIGH,
vibration: true,
vibrationPattern: [300, 500, 300, 500],
sound: "default",
});
} catch (error) {
console.error(
"[Android Calls] Channel creation failed:",
error
);

return null;

}
}

// ============================================
// ANDROID: DISPLAY INCOMING CALL NOTIFICATION
// ============================================

async function displayAndroidIncomingCall(call) {
try {
await savePendingCall({
...call,
platform: "android",
});

const channelId = await createAndroidCallChannel();

if (!channelId) {
  console.error(
    "[Android Calls] No notification channel available"
  );

  return;
}

const notificationId = `tribe-call-${call.callId}`;

await notifee.displayNotification({
  id: notificationId,

  title: call.callerName,

  body:
    call.callScope === "group"
      ? `Incoming group ${call.callType} call`
      : `Incoming ${call.callType} call`,

  data: {
    ...call,
    notificationId,
  },

  android: {
    channelId,

    category: AndroidCategory.CALL,

    importance: AndroidImportance.HIGH,

    visibility: AndroidVisibility.PUBLIC,

    autoCancel: false,

    ongoing: true,

    timeoutAfter: ANDROID_CALL_TIMEOUT,

    pressAction: {
      id: "default",
      launchActivity: "default",
    },

    fullScreenAction: {
      id: "default",
      launchActivity: "default",
    },

    actions: [
      {
        title: "Decline",
        pressAction: {
          id: "decline",
          launchActivity: "default",
        },
      },
      {
        title: "Answer",
        pressAction: {
          id: "answer",
          launchActivity: "default",
        },
      },
    ],
  },
});

console.log(
  "[Android Calls] Incoming notification displayed:",
  call.callId
);

} catch (error) {
console.error(
"[Android Calls] Notification failed:",
error
);
}
}

// ============================================
// DISPLAY INCOMING CALL BY PLATFORM
// ============================================

async function displayTribeIncomingCall(payload) {
const call = normalizeIncomingCall(payload);

if (!call) {
console.warn(
"[Call] Invalid incoming call payload"
);

return;

}

if (Platform.OS === "ios") {
await displayIOSIncomingCall(call);
return;
}

if (Platform.OS === "android") {
await displayAndroidIncomingCall(call);
return;
}
}

// ============================================
// NOTIFEE: HANDLE NOTIFICATION ACTIONS
// ============================================

async function handleAndroidNotificationEvent(event) {
  try {
    const { type, detail } = event;

    if (
      type !== EventType.ACTION_PRESS &&
      type !== EventType.PRESS
    ) {
      return;
    }

    const notification = detail?.notification;

    if (!notification) return;

    const call = normalizeIncomingCall(notification.data);

    if (!call) return;

    const actionId =
      detail?.pressAction?.id || "default";

    let action = "open";

    if (actionId === "answer") {
      action = "answer";
    } else if (actionId === "decline") {
      action = "decline";
    }

    console.log(
      "[Android Calls] Notification action:",
      action,
      call.callId
    );

    // Preserve the call information.
    await savePendingCall({
      ...call,
      platform: "android",
    });

    // Save the user's selected action separately.
    await AsyncStorage.setItem(
      PENDING_CALL_ACTION_KEY,
      JSON.stringify({
        callId: String(call.callId),
        action,
        timestamp: Date.now(),
      })
    );

    // Remove the notification after interaction.
    if (notification.id) {
      await notifee.cancelNotification(notification.id);
    }

    // If Tribe is already active, open the route directly.
    // For background/cold-start interactions, the startup
    // handler in _layout.tsx will consume the saved action.
    if (AppState.currentState === "active") {
      await openIncomingCallScreen(
        call.callId,
        action === "open" ? null : action
      );
    }

  } catch (error) {
    console.error(
      "[Android Calls] Notification action failed:",
      error
    );
  }
}

// Background notification events must be registered
// at the top level of the entry file.

if (Platform.OS === "android") {
notifee.onBackgroundEvent(
handleAndroidNotificationEvent
);

notifee.onForegroundEvent(
handleAndroidNotificationEvent
);
}

// ============================================
// FIREBASE INITIALIZATION
// ============================================

let messagingInstance = null;

if (Platform.OS !== "web") {
try {
messagingInstance = getMessaging();

console.log("[FCM] Firebase Messaging initialized");

} catch (error) {
console.error(
"[FCM] Firebase initialization failed:",
error
);
}
}

// ============================================
// FIREBASE BACKGROUND HANDLER
// ============================================

if (messagingInstance) {
setBackgroundMessageHandler(
messagingInstance,
async (remoteMessage) => {
try {
console.log(
"[FCM] Background message:",
remoteMessage.messageId
);

    const data = remoteMessage.data;

    if (data?.type !== "incoming_call") {
      return;
    }

    await displayTribeIncomingCall(data);
  } catch (error) {
    console.error(
      "[FCM] Background processing failed:",
      error
    );
  }
}

);
}

// ============================================
// FIREBASE FOREGROUND HANDLER
// ============================================

if (messagingInstance) {
onMessage(
messagingInstance,
async (remoteMessage) => {
try {
console.log(
"[FCM] Foreground message received"
);

    const call = normalizeIncomingCall(
      remoteMessage.data
    );

    if (!call) {
      return;
    }

    if (Platform.OS === "android") {
      await savePendingCall({
        ...call,
        platform: "android",
      });

      // When Tribe is already open, show its own
      // incoming-call screen instead of a system
      // Telecom call interface.

      await openIncomingCallScreen(call.callId);

      return;
    }

    if (Platform.OS === "ios") {
      await displayIOSIncomingCall(call);
    }
  } catch (error) {
    console.error(
      "[FCM] Foreground processing failed:",
      error
    );
  }
}

);
}

// ============================================
// IOS: PUSHKIT REGISTRATION
// ============================================

if (Platform.OS === "ios") {
registerIOSCallKeepEvents();

VoipPushNotification.addEventListener(
"register",
async (token) => {
try {
await AsyncStorage.setItem(
VOIP_TOKEN_KEY,
token
);

    console.log(
      "[PushKit] VoIP token received"
    );
  } catch (error) {
    console.error(
      "[PushKit] Token storage failed:",
      error
    );
  }
}

);

VoipPushNotification.addEventListener(
"notification",
async (notification) => {
try {
console.log(
"[PushKit] Incoming VoIP notification"
);

    await displayTribeIncomingCall(notification);
  } catch (error) {
    console.error(
      "[PushKit] Incoming call processing failed:",
      error
    );
  } finally {
    if (notification?.uuid) {
      VoipPushNotification.onVoipNotificationCompleted(
        notification.uuid
      );
    }
  }
}

);

VoipPushNotification.addEventListener(
"didLoadWithEvents",
async (events) => {
if (!Array.isArray(events)) {
return;
}

  for (const event of events) {
    if (
      event.name ===
      VoipPushNotification.RNVoipPushRemoteNotificationsRegisteredEvent
    ) {
      await AsyncStorage.setItem(
        VOIP_TOKEN_KEY,
        event.data
      );
    }

    if (
      event.name ===
      VoipPushNotification.RNVoipPushRemoteNotificationReceivedEvent
    ) {
      await displayTribeIncomingCall(event.data);

      if (event.data?.uuid) {
        VoipPushNotification.onVoipNotificationCompleted(
          event.data.uuid
        );
      }
    }
  }
}

);

// Register for VoIP pushes.
// CallKeep itself is NOT initialized here.
VoipPushNotification.registerVoipToken();
}

// ============================================
// EXPO ROUTER ENTRY
// ============================================

function App() {
const context = require.context("./app");

return <ExpoRoot context={context} />;
}

registerRootComponent(App);