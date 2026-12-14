const { deviceAuth } = require("./middleware/deviceAuth");
const { classifyImage } = require("./ai/classifier");
const express = require("express");
const station = require("./config/station");
const cors = require("cors");
const multer = require("multer");
const fs = require("fs");
const path = require("path");
const { v4: uuidv4 } = require("uuid");
const { toFeed } = require("./services/feedService");

const {
  saveHeartbeat,
  getStationStatus,
} = require("./services/stationStatusService");
require("dotenv").config();

const app = express();
const PORT = process.env.PORT || 4000;

const DB_PATH = path.join(__dirname, "../data/events.json");

// Global per-route limits for the single-instance Alpha.
function rateLimit(limit) {
  let count = 0;
  let reset = 0;
  return (req, res, next) => {
    const now = Date.now();
    if (now >= reset) {
      count = 0;
      reset = now + 60000;
    }
    if (count >= limit) {
      res.set("Retry-After", String(Math.max(1, Math.ceil((reset - now) / 1000))));
      return res.status(429).json({ error: "Too Many Requests" });
    }
    count++;
    next();
  };
}
const uploadLimit = rateLimit(30);
const heartbeatLimit = rateLimit(60);
const readLimit = rateLimit(120);
// Limit all requests before parsing request bodies, including invalid keys.
const writeLimit = rateLimit(120);
app.disable("x-powered-by");
app.use((req, res, next) => {
  if (req.method === "POST") return writeLimit(req, res, next);
  next();
});

app.use(cors());
app.use(express.json());
app.use("/uploads", readLimit, (req, res, next) => {
  if (!/^\/(photos\/[^/]+\.jpe?g|audio\/[^/]+\.wav)$/i.test(req.path)) {
    return res.sendStatus(404);
  }
  res.setHeader("X-Content-Type-Options", "nosniff");
  next();
}, express.static(path.join(__dirname, "../uploads"), { dotfiles: "deny" }));

fs.mkdirSync(path.join(__dirname, "../data"), { recursive: true });
fs.mkdirSync(path.join(__dirname, "../uploads/photos"), { recursive: true });
fs.mkdirSync(path.join(__dirname, "../uploads/audio"), { recursive: true });

function readEvents() {
  if (!fs.existsSync(DB_PATH)) return [];
  return JSON.parse(fs.readFileSync(DB_PATH, "utf8"));
}

function writeEvents(events) {
  const temporary = DB_PATH + "." + uuidv4() + ".tmp";
  try {
    fs.writeFileSync(temporary, JSON.stringify(events, null, 2));
    fs.renameSync(temporary, DB_PATH);
  } finally {
    fs.rmSync(temporary, { force: true });
  }
}

// Keep unvalidated uploads outside the public media directory.
const staging = path.join(__dirname, "../data/upload-staging");
fs.mkdirSync(staging, { recursive: true, mode: 0o700 });

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, staging),
  filename: (req, file, cb) => cb(null, uuidv4()),
});

function validMedia(file) {
  const data = fs.readFileSync(file.path);
  if (file.fieldname === "photo") {
    return file.mimetype === "image/jpeg" &&
      data.length >= 4 && data[0] === 0xff && data[1] === 0xd8 &&
      data[2] === 0xff && data[data.length - 2] === 0xff &&
      data[data.length - 1] === 0xd9;
  }
  return ["audio/wav", "audio/wave", "audio/x-wav", "audio/vnd.wave"].includes(file.mimetype) &&
    data.length >= 44 && data.toString("ascii", 0, 4) === "RIFF" &&
    data.toString("ascii", 8, 12) === "WAVE" &&
    data.readUInt32LE(4) + 8 === data.length;
}

function publishMedia(file) {
  const photo = file.fieldname === "photo";
  const filename = uuidv4() + (photo ? ".jpeg" : ".wav");
  const destination = path.join(__dirname, "../uploads", photo ? "photos" : "audio", filename);
  fs.copyFileSync(file.path, destination, fs.constants.COPYFILE_EXCL);
  return { ...file, filename, path: destination };
}

const upload = multer({
  storage,
  limits: {
    fileSize: 15 * 1024 * 1024,
    files: 2,
    fields: 20,
    parts: 22,
  },
});

app.get("/health", (req, res) => {
  res.json({ status: "ok", service: "observy-api" });
});

app.post("/stations", deviceAuth, (req, res) => {
  res.status(201).json({
    id: station.id,
    name: req.body.name || station.name,
    locationName: req.body.locationName || station.locationName,
  });
});

app.post(
  "/stations/:stationId/heartbeat",
  heartbeatLimit,
  deviceAuth,
  (req, res) => {
    const {
      stationId,
    } = req.params;

    if (!stationId) {
      return res.status(400).json({
        error:
          "stationId is required",
      });
    }

    const {
      status,
      runtimeState,
      queue,
      components,
    } = req.body || {};

    if (
      !status ||
      typeof status !== "string"
    ) {
      return res.status(400).json({
        error:
          "status is required",
      });
    }

    if (
      queue?.pendingCount !==
        undefined &&
      !Number.isFinite(
        Number(
          queue.pendingCount
        )
      )
    ) {
      return res.status(400).json({
        error:
          "queue.pendingCount must be numeric",
      });
    }

    const saved =
      saveHeartbeat(
        stationId,
        {
          schemaVersion:
            req.body.schemaVersion,

          sentAt:
            req.body.sentAt,

          status,
          runtimeState,
          queue,
          components,
        }
      );

    return res.status(200).json(
      saved
    );
  }
);

app.get(
  "/stations/:stationId/status",
  readLimit,
  (req, res) => {
    const status =
      getStationStatus(
        req.params.stationId
      );

    if (!status) {
      return res.status(404).json({
        error:
          "station status not found",
      });
    }

    return res.json(
      status
    );
  }
);

app.post(
  "/events",
  uploadLimit,
  deviceAuth,
  upload.fields([
    { name: "photo", maxCount: 1 },
    { name: "audio", maxCount: 1 },
  ]),
  async (req, res) => {
    const staged = Object.values(req.files || {}).flat();
    const published = [];
    let committed = false;
    try {
      if (!staged.length) return res.status(400).json({ error: "Media required" });
      if (!staged.every(validMedia)) return res.status(415).json({ error: "Invalid media format" });

      const stationId = req.body.station_id || station.id;
      const observationId = req.body.observation_id;
      if (typeof stationId !== "string" ||
          (observationId !== undefined &&
            (typeof observationId !== "string" || !/^[a-zA-Z0-9_-]{1,128}$/.test(observationId)))) {
        return res.status(400).json({ error: "Invalid station or observation ID" });
      }

      const photo = staged.find(file => file.fieldname === "photo");
      const ai = photo
        ? await classifyImage(photo.path)
        : { species: "Unknown Visitor", confidence: null };

      // Single-process JSON store. Keep lookup through commit synchronous.
      const events = readEvents();
      if (observationId) {
        const prior = events.find(event =>
          event.station_id === stationId && event.observation_id === observationId
        );
        if (prior) return res.status(200).json(prior);
      }

      for (const file of staged) published.push(publishMedia(file));
      const photoFile = published.find(file => file.fieldname === "photo");
      const audioFile = published.find(file => file.fieldname === "audio");

      const event = {
        id: uuidv4(),
        species: ai.species,
        confidence: ai.confidence,
        scientific_name: ai.scientificName,
        family: ai.family,
        station_id: stationId,
        observation_id: observationId,
        captured_at: req.body.captured_at || new Date().toISOString(),
        temperature: req.body.temperature ? Number(req.body.temperature) : null,
        humidity: req.body.humidity ? Number(req.body.humidity) : null,
        photo_url: photoFile ? `/uploads/photos/${photoFile.filename}` : null,
        audio_url: audioFile ? `/uploads/audio/${audioFile.filename}` : null,
        created_at: new Date().toISOString(),
      };

      events.unshift(event);
      writeEvents(events);

      committed = true;
      res.status(201).json(event);
    } finally {
      for (const file of staged) fs.rmSync(file.path, { force: true });
      if (!committed) {
        for (const file of published) fs.rmSync(file.path, { force: true });
      }
    }
  }
);
app.get("/events", readLimit, (req, res) => {
  res.json(readEvents());
});
app.get("/feed", readLimit, (req, res) => {
  const events = readEvents();
  res.json(toFeed(events));
});

// Convert rejected uploads into explicit client errors.
app.use((err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    const tooLarge = err.code === "LIMIT_FILE_SIZE";

    return res.status(tooLarge ? 413 : 400).json({
      error: tooLarge
        ? "Payload Too Large"
        : "Invalid multipart upload",
      code: err.code,
    });
  }

  console.error("Unhandled API error:", err);
  return res.status(500).json({
    error: "Internal Server Error",
  });
});

if (require.main === module) app.listen(PORT, () => {
  console.log(`Observy API running on http://localhost:${PORT}`);
});

module.exports = app;
