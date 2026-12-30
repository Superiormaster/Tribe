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
import {
  API_URL,
  getValidAccessToken,
} from "@/utils/api";
import VoipPushNotification from "react-native-voip-push-notification";

import notifee, {
AndroidCategory,
AndroidImportance,
AndroidVisibility,
EventType,
} from "@notifee/react-native";


// ============================================
// TRIBE CENTRAL DIAGNOSTICS SYSTEM
// ============================================

const DIAGNOSTICS_KEY = "@tribe/diagnostics";

const DIAGNOSTICS_MAX_EVENTS = 50;
const DIAGNOSTICS_MAX_UPLOAD = 10;

const DIAGNOSTICS_ENDPOINT =
  "api/diagnostics/mobile/";

let diagnosticQueue = [];

let diagnosticsReady = false;
let diagnosticsInitializing = null;
let diagnosticsSaving = Promise.resolve();
let diagnosticsUploading = false;

let lastUploadAttempt = 0;

const diagnosticInfo = {
  platform: Platform.OS,
  app_version: "unknown",
  build_variant:
    process.env.APP_VARIANT === "testing"
      ? "testing"
      : process.env.APP_VARIANT === "production"
        ? "production"
        : __DEV__
          ? "development"
          : "unknown",
  startup_stage: "ENTRY_STARTED",
  device_model: "unknown",
  os_version: String(Platform.Version || "unknown"),
};

function getDiagnosticsBaseURL() {
  if (!API_URL) {
    return null;
  }

  return API_URL.endsWith("/")
    ? API_URL
    : `${API_URL}/`;
}

// --------------------------------------------
// ERROR NORMALIZATION
// --------------------------------------------

function normalizeDiagnosticError(error) {
  if (error instanceof Error) {
    return {
      message: error.message || error.name || "Unknown error",
      stack: error.stack || "",
    };
  }

  if (typeof error === "string") {
    return {
      message: error,
      stack: "",
    };
  }

  try {
    return {
      message: JSON.stringify(error) || "Unknown error",
      stack: error?.stack || "",
    };
  } catch {
    return {
      message: String(error),
      stack: "",
    };
  }
}

// --------------------------------------------
// ERROR TYPE NORMALIZATION
// --------------------------------------------

function normalizeErrorType(type) {
  const allowed = [
    "JAVASCRIPT_ERROR",
    "UNHANDLED_PROMISE",
    "STARTUP",
    "REACT_ERROR",
    "NETWORK_ERROR",
    "NATIVE_ERROR",
    "MANUAL_REPORT",
    "UNKNOWN",
  ];

  return allowed.includes(type)
    ? type
    : "UNKNOWN";
}

// --------------------------------------------
// PERSIST DIAGNOSTICS
// --------------------------------------------

async function persistDiagnosticQueue() {
  try {
    await AsyncStorage.setItem(
      DIAGNOSTICS_KEY,
      JSON.stringify(diagnosticQueue)
    );
  } catch {
    // Never allow diagnostics storage failures
    // to crash the application.
  }
}

// --------------------------------------------
// CREATE DIAGNOSTIC REPORT
// --------------------------------------------

async function saveDiagnostic(event = {}) {
  const normalized = normalizeDiagnosticError(
    event.error || event.message || "Unknown error"
  );

  const entry = {
    id: `${Date.now()}-${Math.random()
      .toString(36)
      .slice(2, 10)}`,

    timestamp: new Date().toISOString(),

    ...diagnosticInfo,

    error_type: normalizeErrorType(
      event.error_type || event.type
    ),

    message: String(
      event.message || normalized.message
    ).slice(0, 2000),

    stack_trace: String(
      event.stack_trace ||
      event.stack ||
      normalized.stack ||
      ""
    ).slice(0, 12000),

    is_fatal: Boolean(
      event.is_fatal || event.fatal
    ),

    extra_data: {
      ...(event.extra_data || {}),
      ...(event.stage
        ? { stage: event.stage }
        : {}),
    },
  };

  // Wait for initialization so an early error
  // cannot be overwritten by the stored queue.
  if (diagnosticsInitializing) {
    await diagnosticsInitializing;
  }

  // Serialize writes to prevent concurrent
  // reports from overwriting each other.
  diagnosticsSaving = diagnosticsSaving.then(
    async () => {
      diagnosticQueue.push(entry);

      diagnosticQueue = diagnosticQueue.slice(
        -DIAGNOSTICS_MAX_EVENTS
      );

      await persistDiagnosticQueue();
    }
  );

  await diagnosticsSaving;

  // Upload asynchronously when possible.
  flushDiagnosticQueue();

  return entry;
}

// ============================================
// AUTOMATIC CONSOLE ERROR CAPTURE
// ============================================

const originalConsoleError = console.error;

let consoleErrorCaptureEnabled = true;

console.error = (...args) => {
  // Preserve normal development logging.
  originalConsoleError.apply(console, args);

  if (!consoleErrorCaptureEnabled) {
    return;
  }

  try {
    const errors = args.filter(
      (item) => item instanceof Error
    );

    const message = args
      .map((item) => {
        if (item instanceof Error) {
          return item.message;
        }

        if (typeof item === "string") {
          return item;
        }

        try {
          return JSON.stringify(item);
        } catch {
          return String(item);
        }
      })
      .join(" ")
      .slice(0, 2000);

    const stack = errors
      .map((error) => error.stack || "")
      .filter(Boolean)
      .join("\n");

    // Ignore empty reports.
    if (!message.trim()) {
      return;
    }

    saveDiagnostic({
      error_type: "JAVASCRIPT_ERROR",

      message,

      stack_trace: stack,

      is_fatal: false,

      extra_data: {
        source: "console.error",
        captured_arguments: args.length,
      },
    }).catch(() => {});
    
  } catch {
    // Diagnostics must never interfere
    // with normal application execution.
  }
};

// --------------------------------------------
// UPLOAD DIAGNOSTICS TO DJANGO
// --------------------------------------------

async function flushDiagnosticQueue() {
  if (
    !diagnosticsReady ||
    diagnosticsUploading ||
    diagnosticQueue.length === 0
  ) {
    return;
  }

  // Avoid repeated requests during temporary failures.
  if (Date.now() - lastUploadAttempt < 5000) {
    return;
  }

  const baseURL = getDiagnosticsBaseURL();

  if (!baseURL) {
    return;
  }

  diagnosticsUploading = true;
  lastUploadAttempt = Date.now();

  try {
    const token = await getValidAccessToken();

    if (!token) {
      return;
    }

    const batch = diagnosticQueue.slice(
      0,
      DIAGNOSTICS_MAX_UPLOAD
    );

    for (const entry of batch) {
      const response = await fetch(
        `${baseURL}${DIAGNOSTICS_ENDPOINT}`,
        {
          method: "POST",

          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },

          body: JSON.stringify({
            error_type: entry.error_type,
            message: entry.message,
            stack_trace: entry.stack_trace,

            platform: entry.platform,
            app_version: entry.app_version,
            build_variant: entry.build_variant,

            device_model: entry.device_model,
            os_version: entry.os_version,

            startup_stage: entry.startup_stage,

            is_fatal: entry.is_fatal,

            extra_data: {
              ...entry.extra_data,
              diagnostic_id: entry.id,
              occurred_at: entry.timestamp,
            },

            occurred_at: entry.timestamp,
          }),
        }
      );

      if (response.status === 401) {
        // Authentication may not be ready or the
        // token may have expired. Retain the report.
        break;
      }

      if (!response.ok) {
        // Retain failed reports for another attempt.
        break;
      }

      // Remove only the successfully uploaded report.
      diagnosticQueue = diagnosticQueue.filter(
        (item) => item.id !== entry.id
      );

      await persistDiagnosticQueue();
    }

  } catch {
    // Network failure: reports remain locally stored.
  } finally {
    diagnosticsUploading = false;
  }
}

// --------------------------------------------
// INITIALIZE DIAGNOSTICS
// --------------------------------------------

async function initializeDiagnostics() {
  try {
    const stored = await AsyncStorage.getItem(
      DIAGNOSTICS_KEY
    );

    if (stored) {
      const parsed = JSON.parse(stored);

      diagnosticQueue = Array.isArray(parsed)
        ? parsed.slice(-DIAGNOSTICS_MAX_EVENTS)
        : [];
    }

  } catch (error) {
    console.error(
      "[Diagnostics] Queue initialization failed:",
      error
    );

    diagnosticQueue = [];

  } finally {
    // Mark ready regardless of storage success.
    diagnosticsReady = true;
  }
}

// Initialize storage independently.
// Do not call saveDiagnostic() inside this function.
diagnosticsInitializing = initializeDiagnostics();

// Once initialization finishes, record startup
// and attempt to upload previously stored reports.
diagnosticsInitializing.then(() => {
  saveDiagnostic({
    error_type: "STARTUP",
    message: "Diagnostic system initialized",
  });

  flushDiagnosticQueue();
});

// --------------------------------------------
// STARTUP STAGE TRACKING
// --------------------------------------------

function markStartupStage(stage) {
  diagnosticInfo.startup_stage = stage;

  saveDiagnostic({
    error_type: "STARTUP",
    message: `Startup reached: ${stage}`,
    stage,
  });
}

// --------------------------------------------
// PUBLIC DIAGNOSTICS INTERFACE
// --------------------------------------------

// Other parts of Tribe can use this interface
// without importing index.js.

globalThis.__tribeReportDiagnostic = (
  event
) => {
  return saveDiagnostic(event);
};

globalThis.__tribeFlushDiagnostics = () => {
  return flushDiagnosticQueue();
};

// --------------------------------------------
// GLOBAL JAVASCRIPT ERROR HANDLER
// --------------------------------------------

const originalGlobalHandler =
  global.ErrorUtils?.getGlobalHandler?.();

if (global.ErrorUtils?.setGlobalHandler) {
  global.ErrorUtils.setGlobalHandler(
    (error, isFatal) => {
      saveDiagnostic({
        error_type: "JAVASCRIPT_ERROR",
        message: error?.message || String(error),
        stack_trace: error?.stack || "",
        is_fatal: Boolean(isFatal),
      });

      // Preserve React Native's original error handling.
      if (originalGlobalHandler) {
        originalGlobalHandler(error, isFatal);
      }
    }
  );
}

// --------------------------------------------
// UNHANDLED PROMISE REJECTIONS
// --------------------------------------------

if (
  typeof globalThis.onunhandledrejection !== "undefined"
) {
  globalThis.onunhandledrejection = (event) => {
    const error = event?.reason;

    saveDiagnostic({
      error_type: "UNHANDLED_PROMISE",
      message: error?.message || String(error),
      stack_trace: error?.stack || "",
    });
  };
}

// --------------------------------------------
// RETRY WHEN APP RETURNS TO FOREGROUND
// --------------------------------------------

AppState.addEventListener("change", (state) => {
  if (state === "active") {
    flushDiagnosticQueue();
  }
});

// --------------------------------------------
// START DIAGNOSTICS
// --------------------------------------------

markStartupStage("ENTRY_STARTED");


// ============================================
// LIVEKIT INITIALIZATION
// ============================================

// Register WebRTC globals once before Expo Router loads.
registerGlobals();
markStartupStage("LIVEKIT_INITIALIZED");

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
      console.log(
        "[FCM] Tribe is foregrounded. Incoming call will be handled by the in-app call flow:",
        call.callId
      );
    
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


markStartupStage("FIREBASE_INITIALIZED");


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
  markStartupStage("EXPO_ROUTER_STARTING");

  const context = require.context("./app");

  return <ExpoRoot context={context} />;
}

registerRootComponent(App);