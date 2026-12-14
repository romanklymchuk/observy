const axios = require("axios");

async function ensureStation({
  apiUrl,
  stationId,
  stationName,
  locationName,
}) {
  console.log("📡 Creating station...");

  const response = await axios.post(`${apiUrl}/stations`, {
    id: stationId,
    name: stationName,
    locationName,
  }, {
    timeout: 5000,
    maxRedirects: 0,
    headers: { "X-Device-Key": process.env.OBSERVY_DEVICE_KEY },
  });

  console.log(
    `✅ Station ready: ${stationName} (${stationId})`
  );

  return response.data;
}

module.exports = {
  ensureStation,
};