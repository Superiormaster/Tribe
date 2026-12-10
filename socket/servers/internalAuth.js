const crypto = require("crypto");


module.exports = function internalAuth(
  req,
  res,
  next
) {

  const expectedSecret = (
    process.env.NODE_INTERNAL_SECRET || ""
  ).trim();

  const providedSecret =
    req.get("X-Tribe-Internal-Secret") || "";


  if (!expectedSecret) {

    console.error(
      "NODE_INTERNAL_SECRET is not configured."
    );

    return res.status(503).json({
      success: false,
      error: "Internal authentication unavailable.",
    });
  }


  if (!providedSecret) {

    return res.status(401).json({
      success: false,
      error: "Missing internal authentication.",
    });
  }


  const expectedBuffer =
    Buffer.from(expectedSecret);

  const providedBuffer =
    Buffer.from(providedSecret);


  if (
    expectedBuffer.length !==
    providedBuffer.length
  ) {

    return res.status(401).json({
      success: false,
      error: "Invalid internal authentication.",
    });
  }


  const valid =
    crypto.timingSafeEqual(
      expectedBuffer,
      providedBuffer
    );


  if (!valid) {

    return res.status(401).json({
      success: false,
      error: "Invalid internal authentication.",
    });
  }


  next();
};