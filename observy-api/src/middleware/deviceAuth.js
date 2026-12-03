const crypto = require("node:crypto");

function deviceAuth(req, res, next) {
  const expected = process.env.OBSERVY_DEVICE_KEY;
  const provided = req.get("X-Device-Key");

  if (!expected) {
    return res.status(503).json({
      error: "Device authentication is not configured",
    });
  }

  const expectedBuffer = Buffer.from(expected);
  const providedBuffer = Buffer.from(provided || "");

  if (
    expectedBuffer.length !== providedBuffer.length ||
    !crypto.timingSafeEqual(expectedBuffer, providedBuffer)
  ) {
    return res.status(401).json({
      error: "Unauthorized device",
    });
  }

  next();
}

module.exports = { deviceAuth };
