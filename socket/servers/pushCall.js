const { messaging } = require("./firebase");

const INVALID_TOKEN_CODES = [
  "messaging/invalid-registration-token",
  "messaging/registration-token-not-registered",
];

async function sendCallPush(token, call) {
  if (!token) {
    throw new Error("Missing FCM token.");
  }

  if (
    !call ||
    typeof call !== "object" ||
    call.type !== "incoming_call" ||
    !call.callId
  ) {
    throw new Error("Invalid incoming call payload.");
  }

  // FCM data values must all be strings.
  const data = {};

  for (const [key, value] of Object.entries(call)) {
    if (value !== undefined && value !== null) {
      data[key] = String(value);
    }
  }

  const message = {
    token,

    // Do not add a notification block.
    // Notifee handles displaying the Android call notification.

    data,

    android: {
      priority: "high",
      ttl: 60 * 1000,
    },
  };

  try {
    const id = await messaging.send(message);

    console.log("[FCM] Incoming call push sent:", {
      messageId: id,
      callId: data.callId,
      recipientId: data.recipientId,
    });

    return id;
  } catch (error) {
    console.error("[FCM] Incoming call push failed:", {
      callId: data.callId,
      code: error?.code,
      message: error?.message,
    });

    if (INVALID_TOKEN_CODES.includes(error?.code)) {
      error.invalidPushToken = true;
    }

    throw error;
  }
}

module.exports = sendCallPush;