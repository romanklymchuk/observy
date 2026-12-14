const fs = require("fs");
const axios = require("axios");
const FormData = require("form-data");

async function uploadEvent({
  apiUrl,
  traceId,
  capturedAt,
  stationId,
  photoPath,
  audioPath,
  temperature,
  humidity,
  durationSec = 8,
}) {
  if (!photoPath && !audioPath) {
    throw new Error(
      "Cannot upload observation without photo or audio"
    );
  }

  if (!process.env.OBSERVY_DEVICE_KEY) {
    throw new Error("OBSERVY_DEVICE_KEY is not configured");
  }

  const form = new FormData();

  form.append("station_id", stationId);
  if (traceId) form.append("observation_id", traceId);
  form.append("captured_at", capturedAt || new Date().toISOString());
  form.append("temperature", String(temperature));
  form.append("humidity", String(humidity));
  form.append("duration_sec", String(durationSec));

  if (photoPath) {
    form.append(
      "photo",
      fs.createReadStream(photoPath)
    );
  }

  if (audioPath) {
    form.append(
      "audio",
      fs.createReadStream(audioPath)
    );
  }

  console.log("⬆ Uploading event...");

  const response = await axios.post(
    `${apiUrl}/events`,
    form,
    {
      headers: {
        ...form.getHeaders(),
        "X-Device-Key": process.env.OBSERVY_DEVICE_KEY,
      },
      timeout: 30000,
      maxRedirects: 0,
    }
  );

  // A proxy may return a successful HTML page instead of an event.
  const event = response.data;
  if (typeof event?.id !== "string" || !event.id ||
      (event.observation_id != null && event.observation_id !== traceId) ||
      (event.station_id != null && event.station_id !== stationId)) {
    throw new Error("Invalid observation acknowledgement");
  }
  console.log("✅ Event uploaded");

  return response.data;
}

module.exports = {
  uploadEvent,
};
