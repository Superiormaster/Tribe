const express = require("express");

const router = express.Router();

const internalAuth =
  require("../servers/internalAuth");

const {
  USER_ROOM,
} = require("../servers/rooms");


router.use(internalAuth);


// ==========================================
// SUPPORTED CALL EVENTS
// ==========================================

const SUPPORTED_CALL_EVENTS = new Set([
  "call:incoming",
  "call:ringing",
  "call:accepted",
  "call:rejected",
  "call:busy",
  "call:cancelled",
  "call:missed",
  "call:ended",
  "call:participant_joined",
  "call:participant_left",
  "call:participant_removed",
  "call:reconnecting",
  "call:reconnected",
  "call:media_state",
  "call:error",
]);


// ==========================================
// VALIDATE USER IDS
// ==========================================

function validateRecipients(userIds) {

  if (
    !Array.isArray(userIds) ||
    userIds.length === 0 ||
    userIds.length > 200
  ) {
    return null;
  }


  const recipients = [];


  for (const id of userIds) {

    const value = String(id);

    if (!/^[1-9]\d*$/.test(value)) {
      return null;
    }

    const numericId = Number(value);

    if (!Number.isSafeInteger(numericId)) {
      return null;
    }

    recipients.push(value);

  }


  return [
    ...new Set(recipients),
  ];

}


// ==========================================
// DISPATCH CALL EVENT
// ==========================================

router.post(
  "/calls/event",
  (req, res) => {

    try {

      const {
        event,
        userIds,
        payload,
      } = req.body || {};


      if (
        typeof event !== "string" ||
        !SUPPORTED_CALL_EVENTS.has(event)
      ) {

        return res.status(400).json({
          success: false,
          error: "Unsupported call event.",
        });

      }


      const recipients =
        validateRecipients(userIds);


      if (!recipients) {

        return res.status(400).json({
          success: false,
          error: "Invalid recipient list.",
        });

      }


      if (
        !payload ||
        typeof payload !== "object" ||
        Array.isArray(payload)
      ) {

        return res.status(400).json({
          success: false,
          error: "Invalid event payload.",
        });

      }


      const io = req.app.get("io");


      if (!io) {

        return res.status(503).json({
          success: false,
          error: "Socket.IO is unavailable.",
        });

      }


      for (const userId of recipients) {

        io.to(
          USER_ROOM(userId)
        ).emit(
          event,
          payload
        );

      }


      return res.json({
        success: true,
        event,
        deliveredTo: recipients.length,
      });


    } catch (error) {

      console.error(
        "CALL SIGNALING ERROR:",
        error.message
      );


      return res.status(500).json({
        success: false,
        error: "Call event dispatch failed.",
      });

    }

  }
);


module.exports = router;