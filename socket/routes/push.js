// routes/push.js

const express = require("express");

const router =
  express.Router();

const internalAuth =
  require("../servers/internalAuth");

const sendNotificationPush =
  require("../servers/pushNotification");

const sendCallPush =
  require("../servers/pushCall");
  
const sendChatPush =
  require("../servers/pushChat");

const {
  getUserState,
} = require("../servers/presence");


// ======================================
// NORMAL NOTIFICATION
// ======================================

router.use(internalAuth);

router.post(
  "/notification",
  async (req, res) => {

    try {

      const {
        token,
        notification,
        recipientId,
      } = req.body;
  
      if (
        !token ||
        !notification ||
        typeof notification !== "object" ||
        Array.isArray(notification) ||
        !recipientId ||
        !/^[1-9]\d*$/.test(String(recipientId))
      ) {
      
        return res.status(400).json({
          success: false,
          error: "Invalid notification request.",
        });
      }


      const state =
        getUserState(
          recipientId
        );


      console.log(
        "Presence state:",
        state
      );


      if (
        token &&
        (
          state === "background" ||
          state === "offline"
        )
      ) {

        await sendNotificationPush(
          token,
          notification
        );

      } else {

        console.log(
          "Skipping notification push:",
          state
        );
      }


      return res.json({
        success: true,
        state,
      });

    } catch (err) {

      console.error(
        "❌ NODE PUSH ERROR"
      );

      console.error(err);


      return res.status(500).json({
        success: false,
      });
    }
  }
);


// ======================================
// CHAT
// ======================================

router.post(
  "/chat",
  async (req, res) => {

    try {

      const {
        token,
        notification,
      } = req.body;


      if (!token) {

        return res.status(400).json({
          success: false,
          error: "Missing token",
        });
      }


      if (!notification) {

        return res.status(400).json({
          success: false,
          error:
            "Missing notification",
        });
      }


      await sendChatPush(
        token,
        notification
      );


      return res.json({
        success: true,
      });

    } catch (err) {

      console.error(
        "❌ CHAT PUSH ROUTE ERROR"
      );

      console.error(
        err.code
      );

      console.error(
        err.message
      );


      return res.status(500).json({
        success: false,
        error:
          err.message,
      });
    }
  }
);

router.post("/call", async (req, res) => {
  const {
    token,
    call,
    recipientId,
  } = req.body || {};

  if (
  !token ||
  !call ||
  typeof call !== "object" ||
  Array.isArray(call) ||
  call.type !== "incoming_call" ||
  !call.callId ||
  !recipientId ||
  !/^[1-9]\d*$/.test(String(recipientId))
  ) {
    return res.status(400).json({
      success: false,
      error: "Invalid incoming call payload.",
    });
  }
  
  try {
    const state = getUserState(recipientId);
    
    console.log("[CALL PUSH ROUTING]", {
      callId: call.callId,
      recipientId: String(recipientId),
      state,
    });
    
    // Foreground recipients receive the call
    // through Socket.IO and the in-app overlay.
    if (state === "foreground") {
      console.log(
        "[CALL PUSH SKIPPED] Recipient is foreground:",
        recipientId
      );
    
      return res.status(200).json({
        success: true,
        skipped: true,
        reason: "recipient_foreground",
        state,
      });
    }
    
    // Background and offline recipients receive FCM.
    const messageId = await sendCallPush(
      token,
      call
    );
    
    console.log("[CALL PUSH SENT]", {
      callId: call.callId,
      recipientId: String(recipientId),
      state,
      messageId,
    });
    
    return res.status(200).json({
      success: true,
      skipped: false,
      messageId,
      state,
    });
  
  } catch (error) {
    console.error("[CALL PUSH ROUTE ERROR]", {
      callId: call?.callId,
      recipientId,
      code: error?.code,
      message: error?.message,
    });

    if (error?.invalidPushToken) {
      return res.status(410).json({
        success: false,
        error: "Invalid or expired FCM token.",
        code: error.code,
      });
    }

    return res.status(502).json({
      success: false,
      error: "Incoming call push delivery failed.",
      code: error?.code || "push_delivery_failed",
    });
  }
});


module.exports =
  router;