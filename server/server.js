// ================================
// V-STACK NOVA SERVER — FULL WORKING SERVER
// Zynkro AdStudio + Settings + OpenAI + Kling + n8n + Analytics
// Pro Images + SAFE REAL MP4 Download Renderer
// ================================

const express = require("express");
const cors = require("cors");
const fs = require("fs");
const path = require("path");
const jwt = require("jsonwebtoken");
const OpenAI = require("openai");
const ffmpeg = require("fluent-ffmpeg");
const ffmpegStatic = require("ffmpeg-static");
const { spawn } = require("child_process");

const app = express();
const PORT = 5000;

if (ffmpegStatic) ffmpeg.setFfmpegPath(ffmpegStatic);

app.use(cors());
app.use(express.json({ limit: "100mb" }));
app.use(express.urlencoded({ extended: true, limit: "100mb" }));

// ================================
// FOLDERS / SETTINGS
// ================================

const DATA_DIR = path.join(__dirname, "data");
const EXPORT_DIR = path.join(__dirname, "exports");
const SETTINGS_PATH = path.join(DATA_DIR, "settings.json");

function defaultSettings() {
  return {
    appName: "V-Stack LLM",
    company: "Digiscope",
    product: "V-Stack LLM",
    assistant: "Nova",
    backend: "localhost:5000",
    version: "8.1-zynkro-safe-render",

    openaiApiKey: "",

    elevenLabsApiKey: "",
    elevenLabsVoiceId: "21m00Tcm4TlvDq8ikWAM",

    n8nWebhookUrl: "",

    imageProvider: "openai",
    videoProvider: "local-mp4",
    defaultAdLength: "30",

    klingAccessKey: "",
    klingSecretKey: "",
    klingBaseUrl: "https://api.klingai.com",
    klingGeneratePath: "/v1/videos/text2video",
    klingImageGeneratePath: "/v1/videos/image2video",
    klingStatusPath: "/v1/videos/{taskId}",
    klingModel: "kling-v1",
    klingImageModel: "kling-v1",
    klingQuality: "720p",
    klingAspectRatio: "9:16",
    klingDuration: 5
  };
}

function ensureFolders() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(EXPORT_DIR)) fs.mkdirSync(EXPORT_DIR, { recursive: true });
  if (!fs.existsSync(SETTINGS_PATH)) {
    fs.writeFileSync(SETTINGS_PATH, JSON.stringify(defaultSettings(), null, 2));
  }
}

function loadSettings() {
  ensureFolders();
  try {
    const saved = JSON.parse(fs.readFileSync(SETTINGS_PATH, "utf8"));
    return { ...defaultSettings(), ...saved };
  } catch {
    return defaultSettings();
  }
}

function saveSettings(settings) {
  ensureFolders();
  fs.writeFileSync(SETTINGS_PATH, JSON.stringify({ ...defaultSettings(), ...settings }, null, 2));
}

ensureFolders();
app.use("/exports", express.static(EXPORT_DIR));

// ================================
// ANALYTICS
// ================================

let analytics = {
  apiHits: 0,
  adsCreated: 0,
  animeGenerations: 0,
  videoPlansCreated: 0,
  imagePromptsCreated: 0,
  proImagesCreated: 0,
  proVideoClipsCreated: 0,
  videosRendered: 0,
  klingJobsCreated: 0,
  klingStatusChecks: 0,
  n8nRuns: 0,
  errors: 0
};

// ================================
// HELPERS
// ================================

function safeLog(...args) {
  console.log(new Date().toLocaleTimeString(), ...args);
}

function sceneToText(scene) {
  if (typeof scene === "string") return scene;
  return scene?.text || scene?.scene || scene?.caption || scene?.prompt || "";
}

function pick(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function normalizeUrl(baseUrl, endpointPath) {
  const base = String(baseUrl || "").replace(/\/$/, "");
  const endpoint = String(endpointPath || "").startsWith("/") ? endpointPath : `/${endpointPath}`;
  return `${base}${endpoint}`;
}

function getOpenAIClient() {
  const settings = loadSettings();
  if (!settings.openaiApiKey) throw new Error("OpenAI key missing. Add it in Settings.");
  return new OpenAI({ apiKey: settings.openaiApiKey });
}

function cleanText(text) {
  return String(text || "")
    .replace(/[\r\n]+/g, " ")
    .replace(/["']/g, "")
    .replace(/:/g, " - ")
    .replace(/[\[\]{}]/g, "")
    .trim();
}

function wrapText(text, max = 32) {
  const words = cleanText(text).split(/\s+/).filter(Boolean);
  const lines = [];
  let line = "";
  for (const word of words) {
    const test = `${line} ${word}`.trim();
    if (test.length > max && line) {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines.slice(0, 4).join("\\n");
}

function ffmpegEscape(text) {
  return String(text || "")
    .replace(/\\/g, "\\\\")
    .replace(/'/g, "\\'")
    .replace(/:/g, "\\:")
    .replace(/,/g, "\\,")
    .replace(/%/g, "\\%");
}

function findFontFile() {
  const possibleFonts = [
    "C:\\Windows\\Fonts\\arial.ttf",
    "C:\\Windows\\Fonts\\segoeui.ttf",
    "C:\\Windows\\Fonts\\calibri.ttf",
    "/System/Library/Fonts/Supplemental/Arial.ttf",
    "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"
  ];
  return possibleFonts.find((f) => fs.existsSync(f)) || "";
}

function buildScenes(script) {
  return script.map((line, index) => ({
    sceneNumber: index + 1,
    text: line,
    duration: 6,
    image: ""
  }));
}

function buildZynkroAdOptions(idea) {
  return [
    {
      id: "viral",
      title: "🔥 Zynkro Viral Hook — Fast TikTok/Reels launch ad",
      angle: "Fast scroll-stopping launch ad",
      script: [
        "Dating as a single parent is not the same as regular dating.",
        "You need someone who understands your time, your kids, and your peace.",
        "Zynkro helps single parents meet people who actually get real life.",
        "Real profiles, better matches, messaging, and video calls in one place.",
        "Zynkro — real connection for single parents. Download and start today."
      ]
    },
    {
      id: "pain",
      title: "😤 Zynkro Pain Point — Tired of unserious dating",
      angle: "Emotional pain point ad",
      script: [
        "Tired of dating apps where nobody understands your life as a parent?",
        "You should not have to explain your schedule, your priorities, or your peace.",
        "Zynkro was built for single parents who want real connection, not games.",
        "Meet better matches, chat safely, and use video calls before wasting time.",
        "Try Zynkro today — dating that finally understands single parents."
      ]
    },
    {
      id: "premium",
      title: "💎 Zynkro Premium — Luxury brand ad",
      angle: "Premium, modern, trustworthy",
      script: [
        "Single parents deserve a dating app that feels safe, modern, and real.",
        "Zynkro brings premium profiles, smarter matching, and better conversations together.",
        "Built for people balancing love, family, time, and real responsibility.",
        "Message, connect, and video call with confidence before meeting in person.",
        "Zynkro — a better way for single parents to find something real."
      ]
    },
    {
      id: "safety",
      title: "🛡️ Zynkro Safety First — Trust-focused ad",
      angle: "Safety, control, confidence",
      script: [
        "When you are a parent, safety matters more than anything.",
        "Zynkro gives single parents a better way to connect with confidence.",
        "Real profiles, messaging, and video calls help you know who you are talking to.",
        "Less guessing. More control. Better conversations before you meet.",
        "Join Zynkro — dating for single parents with safety first."
      ]
    },
    {
      id: "funny",
      title: "😂 Zynkro Funny — Relatable parent dating ad",
      angle: "Funny but still marketable",
      script: [
        "Dating with kids is a whole different sport.",
        "One minute you are flirting, the next minute somebody needs fruit snacks.",
        "Zynkro gets it — because single parents need dating that fits real life.",
        "Find people who understand schedules, kids, peace, and grown-up intentions.",
        "Zynkro — because your love life deserves more than random chaos."
      ]
    }
  ];
}

function buildZynkroImagePrompt(sceneText, index) {
  const sceneStyles = [
    "a stylish single mother sitting on a couch at night holding her phone, soft city lights through the window",
    "a responsible single father checking a dating app while making dinner in a modern apartment kitchen",
    "a premium dating app match notification glowing on a phone screen, luxury black and gold UI vibes",
    "two single parents smiling during a safe video call on their phones, warm authentic lighting",
    "modern app logo style end card with diverse single parents smiling, premium social media advertisement"
  ];

  return `Vertical 9:16 cinematic marketing image for Zynkro, a premium dating app for single parents. Scene ${index + 1}: ${sceneStyles[index % sceneStyles.length]}. Caption concept: ${sceneText}. Modern luxury dating app commercial, realistic people, emotional warmth, safe trustworthy feeling, premium black gold and deep blue color palette, shallow depth of field, professional lighting, TikTok Reels YouTube Shorts ad, no text on image.`;
}

function buildZynkroVideoPrompt(sceneText, index) {
  return `Create a vertical 9:16 cinematic video clip for a Zynkro dating app ad. Scene ${index + 1}: ${sceneText}. Smooth camera push-in, emotional realistic acting, phone screen glow, premium modern dating app vibe, warm lighting, clean transitions, subtle motion, social media commercial quality, TikTok/Reels/Shorts ready.`;
}

async function generateOpenAIImage(prompt, index) {
  const settings = loadSettings();
  if (!settings.openaiApiKey) return null;

  try {
    const openai = getOpenAIClient();
    const image = await openai.images.generate({
      model: "gpt-image-1",
      prompt,
      size: "1024x1536"
    });

    const b64 = image?.data?.[0]?.b64_json;
    if (!b64) return null;

    const fileName = `zynkro-scene-${Date.now()}-${index + 1}.png`;
    const filePath = path.join(EXPORT_DIR, fileName);
    fs.writeFileSync(filePath, Buffer.from(b64, "base64"));
    return `http://localhost:${PORT}/exports/${fileName}`;
  } catch (err) {
    safeLog("OPENAI IMAGE ERROR:", err.message);
    return null;
  }
}

// ================================
// SAFE MP4 RENDERER
// ================================
// This renderer avoids the old hanging filter chain. It creates one small PNG per
// scene, then asks FFmpeg to stitch those PNGs into a vertical MP4.

function svgToDataUri(svg) {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

function createSceneSvg({ line, index, total, title }) {
  const bgColors = ["#07111f", "#111827", "#0f172a", "#141020", "#081c24"];
  const bg = bgColors[index % bgColors.length];
  const safeLine = wrapText(line, 29);

  const escapedLines = safeLine
    .split("\\n")
    .map((l, i) => `<tspan x="540" dy="${i === 0 ? 0 : 72}">${escapeHtml(l)}</tspan>`)
    .join("");

  return `
<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1920" viewBox="0 0 1080 1920">
  <defs>
    <radialGradient id="g" cx="50%" cy="35%" r="70%">
      <stop offset="0%" stop-color="#1d4ed8" stop-opacity="0.95" />
      <stop offset="45%" stop-color="#0f766e" stop-opacity="0.75" />
      <stop offset="100%" stop-color="${bg}" stop-opacity="1" />
    </radialGradient>
    <linearGradient id="gold" x1="0" x2="1">
      <stop offset="0" stop-color="#facc15" />
      <stop offset="1" stop-color="#f97316" />
    </linearGradient>
    <filter id="shadow"><feDropShadow dx="0" dy="12" stdDeviation="16" flood-color="#000" flood-opacity="0.55"/></filter>
  </defs>
  <rect width="1080" height="1920" fill="url(#g)" />
  <circle cx="180" cy="280" r="170" fill="#facc15" opacity="0.09" />
  <circle cx="920" cy="1560" r="260" fill="#22c55e" opacity="0.08" />
  <rect x="66" y="92" width="948" height="1728" rx="54" fill="#020617" opacity="0.33" stroke="#ffffff" stroke-opacity="0.10" />
  <text x="540" y="170" text-anchor="middle" font-family="Arial, Segoe UI, sans-serif" font-weight="900" font-size="54" fill="url(#gold)">ZYNKRO</text>
  <text x="540" y="222" text-anchor="middle" font-family="Arial, Segoe UI, sans-serif" font-size="26" fill="#e5e7eb">Dating for single parents</text>
  <rect x="96" y="570" width="888" height="540" rx="42" fill="#020617" opacity="0.74" filter="url(#shadow)" />
  <text x="540" y="742" text-anchor="middle" font-family="Arial, Segoe UI, sans-serif" font-weight="900" font-size="56" fill="#ffffff">${escapedLines}</text>
  <text x="540" y="1230" text-anchor="middle" font-family="Arial, Segoe UI, sans-serif" font-weight="800" font-size="34" fill="#facc15">Scene ${index + 1} / ${total}</text>
  <rect x="155" y="1430" width="770" height="88" rx="44" fill="#facc15" opacity="0.95" />
  <text x="540" y="1487" text-anchor="middle" font-family="Arial, Segoe UI, sans-serif" font-weight="900" font-size="34" fill="#020617">DOWNLOAD • MATCH • CONNECT</text>
  <text x="540" y="1698" text-anchor="middle" font-family="Arial, Segoe UI, sans-serif" font-size="30" fill="#cbd5e1">${escapeHtml(title || "Premium dating app for real connection")}</text>
</svg>`;
}

function escapeHtml(text) {
  return String(text || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}


function cleanCaptionText(text, maxLen = 150) {
  return String(text || "")
    .replace(/[\r\n]+/g, " ")
    .replace(/[^a-zA-Z0-9 .,!?$%&()\-]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, maxLen);
}

function escapeDrawTextValue(text) {
  return cleanCaptionText(text)
    .replace(/\\/g, "\\\\")
    .replace(/:/g, "\\:")
    .replace(/'/g, "\\'")
    .replace(/%/g, "\\%")
    .replace(/,/g, "\\,");
}

function runFfmpegSafe(args, label, timeoutMs = 60000) {
  return new Promise((resolve, reject) => {
    if (!ffmpegStatic) {
      reject(new Error("ffmpeg-static path missing. Run: npm install ffmpeg-static fluent-ffmpeg"));
      return;
    }

    safeLog(`🎞 FFmpeg ${label} started`);
    safeLog(`${ffmpegStatic} ${args.join(" ")}`);

    const child = spawn(ffmpegStatic, args, {
      windowsHide: true,
      stdio: ["ignore", "ignore", "pipe"]
    });

    let stderr = "";
    const timer = setTimeout(() => {
      try { child.kill("SIGKILL"); } catch {}
      reject(new Error(`FFmpeg ${label} timed out after ${Math.round(timeoutMs / 1000)} seconds. Last output: ${stderr.slice(-1200)}`));
    }, timeoutMs);

    child.stderr.on("data", (data) => {
      const line = data.toString();
      stderr += line;
      if (line.includes("Error") || line.includes("frame=") || line.includes("time=")) {
        safeLog("FFMPEG:", line.trim().slice(-500));
      }
    });

    child.on("error", (err) => {
      clearTimeout(timer);
      reject(err);
    });

    child.on("close", (code) => {
      clearTimeout(timer);
      if (code === 0) {
        safeLog(`✅ FFmpeg ${label} finished`);
        resolve();
      } else {
        reject(new Error(`FFmpeg ${label} failed with code ${code}. ${stderr.slice(-1600)}`));
      }
    });
  });
}

async function renderLocalMp4({ adData, titlePrefix = "vstack-zynkro-ad" }) {
  ensureFolders();

  const exportId = Date.now();
  const workDir = path.join(EXPORT_DIR, `render-${exportId}`);
  fs.mkdirSync(workDir, { recursive: true });

  const outputFile = `${titlePrefix}-${exportId}.mp4`;
  const outputPath = path.join(EXPORT_DIR, outputFile);
  const outputUrl = `http://localhost:${PORT}/exports/${outputFile}`;

  const rawScript = adData?.script?.length
    ? adData.script
    : adData?.scenes?.length
      ? adData.scenes.map(sceneToText)
      : [
          "Dating as a single parent is different.",
          "Zynkro helps you meet people who understand real life.",
          "Message, match, and video call with confidence.",
          "Real profiles. Better connections. Safer dating.",
          "Download Zynkro and start today."
        ];

  const script = rawScript.filter(Boolean).slice(0, 5);
  const durationPerScene = 6;
  const totalDuration = script.length * durationPerScene;
  const title = cleanCaptionText(adData?.selectedOption?.title || adData?.idea || "Zynkro Ad", 70);
  const fontFile = findFontFile();

  safeLog("🎬 SAFE MP4 render started:", outputFile);
  safeLog("🎞 Scenes:", script.length, "Duration:", totalDuration);

  const sceneFiles = [];

  for (let i = 0; i < script.length; i++) {
    const caption = escapeDrawTextValue(script[i]);
    const sceneFile = path.join(workDir, `scene-${String(i + 1).padStart(2, "0")}.mp4`);
    sceneFiles.push(sceneFile);

    const vfParts = [
      "drawbox=x=0:y=0:w=1080:h=1920:color=black@0.10:t=fill",
      "drawbox=x=70:y=610:w=940:h=520:color=black@0.62:t=fill",
      `drawtext=${fontFile ? `fontfile=${fontFile.replace(/\\/g, "/")}:` : ""}text='ZYNKRO':fontcolor=yellow:fontsize=70:x=(w-text_w)/2:y=135`,
      `drawtext=${fontFile ? `fontfile=${fontFile.replace(/\\/g, "/")}:` : ""}text='Dating for single parents':fontcolor=white:fontsize=34:x=(w-text_w)/2:y=220`,
      `drawtext=${fontFile ? `fontfile=${fontFile.replace(/\\/g, "/")}:` : ""}text='${caption}':fontcolor=white:fontsize=46:x=(w-text_w)/2:y=760:box=1:boxcolor=black@0.0:line_spacing=12`,
      `drawtext=${fontFile ? `fontfile=${fontFile.replace(/\\/g, "/")}:` : ""}text='Scene ${i + 1} of ${script.length}':fontcolor=yellow:fontsize=34:x=(w-text_w)/2:y=1215`,
      `drawtext=${fontFile ? `fontfile=${fontFile.replace(/\\/g, "/")}:` : ""}text='DOWNLOAD  MATCH  CONNECT':fontcolor=white:fontsize=38:x=(w-text_w)/2:y=1700`
    ];

    const color = i % 2 === 0 ? "0x090914" : "0x111827";

    await runFfmpegSafe([
      "-y",
      "-f", "lavfi",
      "-i", `color=c=${color}:s=1080x1920:d=${durationPerScene}`,
      "-vf", vfParts.join(","),
      "-c:v", "libx264",
      "-pix_fmt", "yuv420p",
      "-r", "30",
      "-movflags", "+faststart",
      sceneFile
    ], `scene ${i + 1}`, 45000);
  }

  const concatList = path.join(workDir, "concat.txt");
  fs.writeFileSync(
    concatList,
    sceneFiles.map((file) => `file '${file.replace(/\\/g, "/").replace(/'/g, "'\\''")}'`).join("\n"),
    "utf8"
  );

  await runFfmpegSafe([
    "-y",
    "-f", "concat",
    "-safe", "0",
    "-i", concatList,
    "-c", "copy",
    "-movflags", "+faststart",
    outputPath
  ], "concat final", 45000);

  safeLog("✅ SAFE MP4 render complete:", outputFile);

  return {
    success: true,
    message: "✅ Zynkro MP4 video ad created with safe renderer.",
    downloadUrl: outputUrl,
    videoUrl: outputUrl,
    fileName: outputFile,
    filePath: outputPath,
    duration: totalDuration,
    voiceProvider: "Nova Safe FFmpeg Renderer",
    renderMode: "safe-color-caption-mp4"
  };
}

// ================================
// KLING HELPERS
// ================================

function buildKlingJwt(settings) {
  const now = Math.floor(Date.now() / 1000);
  return jwt.sign(
    { iss: settings.klingAccessKey, exp: now + 1800, nbf: now - 5 },
    settings.klingSecretKey,
    { algorithm: "HS256" }
  );
}

function buildKlingHeaders(settings) {
  return {
    "Content-Type": "application/json",
    Authorization: `Bearer ${buildKlingJwt(settings)}`
  };
}

function buildKlingPayload({ prompt, imageUrl, duration, aspectRatio, quality, mode }) {
  const settings = loadSettings();
  const isImageMode = Boolean(imageUrl) || mode === "image-to-video";
  const payload = {
    model: isImageMode ? settings.klingImageModel || "kling-v1" : settings.klingModel || "kling-v1",
    prompt,
    duration: Number(duration || settings.klingDuration || 5),
    aspect_ratio: aspectRatio || settings.klingAspectRatio || "9:16",
    quality: quality || settings.klingQuality || "720p"
  };
  if (imageUrl) {
    payload.image = imageUrl;
    payload.image_url = imageUrl;
  }
  return payload;
}

function extractKlingTaskId(data) {
  return data?.task_id || data?.taskId || data?.id || data?.data?.task_id || data?.data?.taskId || data?.data?.id || null;
}

function extractKlingVideoUrl(data) {
  const possible = [
    data?.video_url,
    data?.videoUrl,
    data?.url,
    data?.output_url,
    data?.data?.video_url,
    data?.data?.videoUrl,
    data?.data?.url,
    data?.data?.output_url,
    data?.data?.result?.video_url,
    data?.data?.result?.videoUrl
  ];
  return possible.find(Boolean) || null;
}

async function submitKlingJob({ prompt, imageUrl, duration, aspectRatio, quality, mode }) {
  const settings = loadSettings();

  if (!settings.klingAccessKey || !settings.klingSecretKey) {
    return {
      success: false,
      provider: "kling",
      status: "missing-credentials",
      message: "Kling Access Key or Secret Key missing in Settings.",
      prompt,
      imageUrl: imageUrl || null,
      payloadPreview: buildKlingPayload({ prompt, imageUrl, duration, aspectRatio, quality, mode })
    };
  }

  const isImageMode = Boolean(imageUrl) || mode === "image-to-video";
  const url = normalizeUrl(
    settings.klingBaseUrl || "https://api.klingai.com",
    isImageMode ? settings.klingImageGeneratePath || "/v1/videos/image2video" : settings.klingGeneratePath || "/v1/videos/text2video"
  );

  const payload = buildKlingPayload({ prompt, imageUrl, duration, aspectRatio, quality, mode });
  const response = await fetch(url, { method: "POST", headers: buildKlingHeaders(settings), body: JSON.stringify(payload) });
  const text = await response.text();
  let data = {};
  try { data = JSON.parse(text); } catch { data = { raw: text }; }

  if (!response.ok) {
    return { success: false, provider: "kling", status: "submit-failed", httpStatus: response.status, error: data?.error || data?.message || data?.raw || "Kling request failed.", data, payload, url };
  }

  analytics.klingJobsCreated++;
  const taskId = extractKlingTaskId(data);

  return { success: true, provider: "kling", status: "submitted", taskId, videoUrl: extractKlingVideoUrl(data), data, payload, url, message: taskId ? "Kling job submitted. Use /api/kling/status/:taskId to poll." : "Kling job submitted. No taskId found in response; check raw data." };
}

async function checkKlingStatus(taskId) {
  const settings = loadSettings();
  if (!settings.klingAccessKey || !settings.klingSecretKey) return { success: false, provider: "kling", status: "missing-credentials", message: "Kling Access Key or Secret Key missing in Settings." };
  if (!taskId) return { success: false, provider: "kling", status: "missing-task-id", message: "Missing Kling taskId." };

  const statusPath = (settings.klingStatusPath || "/v1/videos/{taskId}").replace("{taskId}", encodeURIComponent(taskId));
  const url = normalizeUrl(settings.klingBaseUrl || "https://api.klingai.com", statusPath);
  const response = await fetch(url, { method: "GET", headers: buildKlingHeaders(settings) });
  const text = await response.text();
  let data = {};
  try { data = JSON.parse(text); } catch { data = { raw: text }; }
  analytics.klingStatusChecks++;

  if (!response.ok) return { success: false, provider: "kling", status: "status-failed", httpStatus: response.status, error: data?.error || data?.message || data?.raw || "Kling status request failed.", data, url };
  return { success: true, provider: "kling", taskId, status: data?.status || data?.data?.status || "unknown", videoUrl: extractKlingVideoUrl(data), data, url };
}

// ================================
// ROOT / SETTINGS
// ================================

app.get("/", (req, res) => {
  analytics.apiHits++;
  res.json({ success: true, message: "🚀 V-Stack Nova Brain running", backend: `http://localhost:${PORT}`, version: loadSettings().version, modules: ["Settings", "Zynkro Ad Studio", "Pro Images", "Safe Real MP4 Download", "Anime Studio AI", "Kling Render Engine", "n8n", "Analytics"] });
});

app.get("/api/settings", (req, res) => {
  analytics.apiHits++;
  res.json({ success: true, settings: loadSettings() });
});

app.post("/api/settings", (req, res) => {
  analytics.apiHits++;
  const updated = { ...loadSettings(), ...req.body };
  saveSettings(updated);
  res.json({ success: true, settings: updated });
});

// ================================
// ADS — ZYNKRO
// ================================

app.post("/api/free-ad", (req, res) => {
  handleGenerateAd(req, res);
});

app.post("/api/generate-ad", (req, res) => {
  handleGenerateAd(req, res);
});

function handleGenerateAd(req, res) {
  try {
    analytics.apiHits++;
    const { idea, optionId } = req.body;
    if (!idea) return res.status(400).json({ success: false, error: "Missing idea." });

    const adOptions = buildZynkroAdOptions(idea);
    const selected = adOptions.find((option) => option.id === optionId) || pick(adOptions);
    const scenes = buildScenes(selected.script);

    const captions = selected.script.map((line, index) => ({
      sceneNumber: index + 1,
      caption: line,
      onScreenText: line.length > 70 ? `${line.slice(0, 67)}...` : line
    }));

    const hashtags = ["#Zynkro", "#SingleParents", "#DatingApp", "#SingleParentDating", "#RealConnection", "#DatingWithKids"];

    analytics.adsCreated++;

    res.json({
      success: true,
      idea,
      brand: "Zynkro",
      selectedOption: selected,
      adOptions,
      script: selected.script,
      scenes,
      captions,
      hashtags,
      cta: "Download Zynkro and start meeting people who understand real life."
    });
  } catch (err) {
    analytics.errors++;
    res.status(500).json({ success: false, error: err.message });
  }
}

app.post("/api/pro/full-ad", async (req, res) => {
  try {
    analytics.apiHits++;
    const { idea, optionId } = req.body;
    if (!idea) return res.status(400).json({ success: false, error: "Missing idea." });

    safeLog("🚀 Full package requested");
    const adOptions = buildZynkroAdOptions(idea);
    const selected = adOptions.find((o) => o.id === optionId) || pick(adOptions);
    const scenes = buildScenes(selected.script);
    const adData = { idea, brand: "Zynkro", selectedOption: selected, script: selected.script, scenes };

    const proImages = scenes.map((scene, index) => ({
      sceneNumber: index + 1,
      text: scene.text,
      scene: scene.text,
      imageUrl: "https://placehold.co/1080x1920/020617/facc15/png?text=Zynkro+Scene",
      provider: "placeholder-safe",
      prompt: buildZynkroImagePrompt(scene.text, index)
    }));

    const proVideoClips = scenes.map((scene, index) => ({
      sceneNumber: index + 1,
      text: scene.text,
      duration: 6,
      videoPrompt: buildZynkroVideoPrompt(scene.text, index),
      provider: loadSettings().videoProvider || "local-mp4",
      status: "ready"
    }));

    const finalVideo = await renderLocalMp4({ adData, titlePrefix: "zynkro-full-ad" });
    analytics.videosRendered++;

    res.json({ success: true, message: "🚀 Full Zynkro ad package created with downloadable MP4.", adData, finalVideo, proImages, proVideoClips });
  } catch (err) {
    analytics.errors++;
    safeLog("FULL AD ERROR:", err.message);
    res.status(500).json({ success: false, error: err.message });
  }
});

// ================================
// VIDEO PLAN / IMAGE PROMPTS / PRO ASSETS
// ================================

app.post("/api/export/video-plan", (req, res) => {
  try {
    analytics.apiHits++;
    const { adData } = req.body;
    if (!adData) return res.status(400).json({ success: false, error: "Missing adData." });

    const exportId = Date.now();
    const scenes = adData.scenes?.length ? adData.scenes : buildScenes(adData.script || []);

    const videoPlan = {
      exportId,
      brand: "Zynkro",
      title: adData.idea || "Zynkro Ad",
      selectedOption: adData.selectedOption || null,
      format: "vertical",
      size: "1080x1920",
      duration: "30 seconds",
      script: adData.script || [],
      scenes: scenes.map((scene, index) => ({ ...scene, imagePrompt: buildZynkroImagePrompt(sceneToText(scene), index), videoPrompt: buildZynkroVideoPrompt(sceneToText(scene), index) })),
      captions: adData.captions || [],
      hashtags: adData.hashtags || ["#Zynkro", "#SingleParents", "#DatingApp"],
      status: "video-plan-created"
    };

    fs.writeFileSync(path.join(EXPORT_DIR, `video-plan-${exportId}.json`), JSON.stringify(videoPlan, null, 2));
    analytics.videoPlansCreated++;
    res.json({ success: true, videoPlan, downloadUrl: `http://localhost:${PORT}/exports/video-plan-${exportId}.json` });
  } catch (err) {
    analytics.errors++;
    res.status(500).json({ success: false, error: err.message });
  }
});

app.post("/api/pro/generate-images", async (req, res) => {
  try {
    analytics.apiHits++;
    const { adData } = req.body;
    if (!adData) return res.status(400).json({ success: false, error: "Missing adData." });

    const settings = loadSettings();
    const scenes = adData.scenes?.length ? adData.scenes : buildScenes(adData.script || []);
    safeLog("🖼️ Generating Zynkro image prompts/assets:", scenes.length);

    const images = [];
    for (let i = 0; i < scenes.length; i++) {
      const text = sceneToText(scenes[i]);
      const prompt = buildZynkroImagePrompt(text, i);
      let imageUrl = null;

      if (settings.imageProvider === "openai" && settings.openaiApiKey) {
        imageUrl = await generateOpenAIImage(prompt, i);
      }

      images.push({
        sceneNumber: i + 1,
        text,
        scene: text,
        provider: imageUrl ? "openai" : "placeholder-safe",
        imageUrl: imageUrl || `https://placehold.co/1080x1920/020617/facc15/png?text=Zynkro+Scene+${i + 1}`,
        prompt,
        note: imageUrl ? "Real OpenAI image generated." : "Placeholder image. Add OpenAI key and set imageProvider=openai for real image generation."
      });
    }

    analytics.proImagesCreated += images.length;
    res.json({ success: true, provider: settings.imageProvider || "placeholder-safe", images });
  } catch (err) {
    analytics.errors++;
    safeLog("PRO IMAGE ERROR:", err.message);
    res.status(500).json({ success: false, error: err.message });
  }
});

app.post("/api/generate-pro-images", async (req, res) => {
  try {
    analytics.apiHits++;
    const { scenes } = req.body;
    if (!scenes || !scenes.length) return res.status(400).json({ success: false, error: "Missing scenes." });

    const images = scenes.map((scene, index) => {
      const text = sceneToText(scene);
      return { sceneNumber: index + 1, text, scene: text, provider: "placeholder-safe", imageUrl: `https://placehold.co/1080x1920/020617/facc15/png?text=Zynkro+Scene+${index + 1}`, prompt: buildZynkroImagePrompt(text, index), note: "Fallback placeholder image." };
    });

    analytics.proImagesCreated += images.length;
    res.json({ success: true, provider: "placeholder-safe", images });
  } catch (err) {
    analytics.errors++;
    res.status(500).json({ success: false, error: err.message });
  }
});

app.post("/api/pro/generate-video-clips", (req, res) => {
  try {
    analytics.apiHits++;
    const { adData } = req.body;
    if (!adData) return res.status(400).json({ success: false, error: "Missing adData." });

    const scenes = adData.scenes?.length ? adData.scenes : buildScenes(adData.script || []);
    const clips = scenes.map((scene, index) => {
      const text = sceneToText(scene);
      return { sceneNumber: index + 1, text, duration: scene.duration || 6, videoPrompt: buildZynkroVideoPrompt(text, index), provider: loadSettings().videoProvider || "local-mp4", status: "ready" };
    });

    analytics.proVideoClipsCreated += clips.length;
    res.json({ success: true, provider: loadSettings().videoProvider || "local-mp4", clips });
  } catch (err) {
    analytics.errors++;
    res.status(500).json({ success: false, error: err.message });
  }
});

// ================================
// MP4 RENDER ROUTES
// ================================

app.post("/api/render-video", async (req, res) => {
  try {
    analytics.apiHits++;
    const result = await renderLocalMp4({ adData: req.body.adData, titlePrefix: "zynkro-free-ad" });
    analytics.videosRendered++;
    res.json(result);
  } catch (err) {
    analytics.errors++;
    safeLog("RENDER VIDEO ERROR:", err.message);
    res.status(500).json({ success: false, error: err.message, message: "MP4 render failed. Make sure ffmpeg-static and fluent-ffmpeg are installed." });
  }
});

app.post("/api/render-pro-video", async (req, res) => {
  try {
    analytics.apiHits++;
    const fallbackAdData = {
      script: req.body.script || [],
      scenes: req.body.images?.map((img) => ({ text: img.text || img.scene || img.prompt || "Generated Zynkro ad scene", duration: 6 })) || []
    };

    const result = await renderLocalMp4({ adData: req.body.adData || fallbackAdData, titlePrefix: "zynkro-pro-ad" });
    analytics.videosRendered++;
    res.json({ ...result, message: "🔥 Zynkro Pro MP4 video ad created and ready to download." });
  } catch (err) {
    analytics.errors++;
    safeLog("RENDER PRO VIDEO ERROR:", err.message);
    res.status(500).json({ success: false, error: err.message, message: "Pro MP4 render failed. Make sure ffmpeg-static and fluent-ffmpeg are installed." });
  }
});

// ================================
// AI / ANIME
// ================================

app.post("/api/ai", async (req, res) => {
  try {
    analytics.apiHits++;
    const { prompt } = req.body;
    if (!prompt) return res.status(400).json({ success: false, error: "Missing prompt." });

    const openai = getOpenAIClient();
    const response = await openai.chat.completions.create({ model: "gpt-4o-mini", messages: [{ role: "system", content: "You are Nova Brain inside V-Stack." }, { role: "user", content: prompt }], temperature: 0.9 });
    res.json({ success: true, result: response.choices[0].message.content });
  } catch (err) {
    analytics.errors++;
    res.status(500).json({ success: false, error: err.message });
  }
});

app.post("/api/anime-studio", async (req, res) => {
  try {
    analytics.apiHits++;
    const { idea, animeType, animeStyle } = req.body;
    if (!idea) return res.status(400).json({ success: false, error: "Missing anime idea." });

    let result = "";
    try {
      const openai = getOpenAIClient();
      const response = await openai.chat.completions.create({
        model: "gpt-4o-mini",
        messages: [
          { role: "system", content: "You are Anime Studio AI. Create cinematic 30-second anime packages for TikTok, Reels, and Shorts." },
          { role: "user", content: `Create a full 30-second anime clip package. Anime Type: ${animeType || "Fight Scene"}. Anime Style: ${animeStyle || "modern cinematic shonen anime"}. Idea: ${idea}. Return title, logline, 30-second script, 5-scene breakdown, character notes, camera directions, Kling prompts, captions, SFX, music vibe, export notes.` }
        ],
        temperature: 1
      });
      result = response.choices[0].message.content;
    } catch {
      result = `🎬 Anime Title: Nova Strike\n\nIdea: ${idea}\n\nScene 1 opening cinematic. Scene 2 threat appears. Scene 3 power awakens. Scene 4 main clash. Scene 5 cliffhanger. Vertical 9:16, 30 seconds.`;
    }

    analytics.animeGenerations++;
    res.json({ success: true, result });
  } catch (err) {
    analytics.errors++;
    res.status(500).json({ success: false, error: err.message });
  }
});

app.post("/api/anime/export-plan", (req, res) => {
  try {
    analytics.apiHits++;
    const { animeData } = req.body;
    if (!animeData) return res.status(400).json({ success: false, error: "Missing animeData." });
    const exportId = Date.now();
    const animePlan = { exportId, type: "anime-studio-plan", title: animeData.title || "Anime Studio Clip", format: "vertical", size: "1080x1920", duration: "30 seconds", animeData, status: "anime-plan-created", createdAt: new Date().toISOString() };
    fs.writeFileSync(path.join(EXPORT_DIR, `anime-plan-${exportId}.json`), JSON.stringify(animePlan, null, 2));
    res.json({ success: true, animePlan, downloadUrl: `http://localhost:${PORT}/exports/anime-plan-${exportId}.json` });
  } catch (err) {
    analytics.errors++;
    res.status(500).json({ success: false, error: err.message });
  }
});

app.post("/api/anime/generate-image-prompts", (req, res) => {
  try {
    analytics.apiHits++;
    const { scenes, animeStyle } = req.body;
    if (!scenes || !scenes.length) return res.status(400).json({ success: false, error: "Missing scenes." });
    const prompts = scenes.map((scene, index) => ({ sceneNumber: index + 1, text: sceneToText(scene), prompt: `Create a vertical 9:16 anime keyframe. Scene: ${sceneToText(scene)}. Style: ${animeStyle || "modern cinematic shonen anime"}. High detail, dramatic lighting, dynamic pose.` }));
    analytics.imagePromptsCreated += prompts.length;
    res.json({ success: true, prompts });
  } catch (err) {
    analytics.errors++;
    res.status(500).json({ success: false, error: err.message });
  }
});

app.post("/api/anime/generate-video-clips", (req, res) => {
  try {
    analytics.apiHits++;
    const { scenes, animeStyle } = req.body;
    if (!scenes || !scenes.length) return res.status(400).json({ success: false, error: "Missing scenes." });
    const clips = scenes.map((scene, index) => ({ sceneNumber: index + 1, text: sceneToText(scene), duration: scene.duration || 5, klingPrompt: `Create a vertical 9:16 anime video clip. Scene: ${sceneToText(scene)}. Motion: full animation, dynamic camera, energy effects. Style: ${animeStyle || "modern shonen anime"}.`, provider: loadSettings().videoProvider || "kling", status: "kling-ready" }));
    res.json({ success: true, provider: loadSettings().videoProvider || "kling", clips });
  } catch (err) {
    analytics.errors++;
    res.status(500).json({ success: false, error: err.message });
  }
});

// ================================
// KLING ROUTES
// ================================

app.post("/api/kling/render", async (req, res) => {
  try {
    analytics.apiHits++;
    const { prompt, imageUrl, duration, aspectRatio, quality, mode } = req.body;
    if (!prompt) return res.status(400).json({ success: false, error: "Missing prompt." });
    res.json(await submitKlingJob({ prompt, imageUrl, duration, aspectRatio, quality, mode }));
  } catch (err) {
    analytics.errors++;
    safeLog("KLING RENDER ERROR:", err.message);
    res.status(500).json({ success: false, error: err.message });
  }
});

app.post("/api/kling/render-scene", async (req, res) => {
  try {
    analytics.apiHits++;
    const { scene, animeStyle, imageUrl, duration } = req.body;
    const text = sceneToText(scene);
    if (!text) return res.status(400).json({ success: false, error: "Missing scene text." });
    const prompt = `Create a vertical 9:16 cinematic anime video clip. Scene: ${text}. Motion: Full character animation, dynamic camera, dramatic lighting, speed lines, smooth motion. Style: ${animeStyle || "modern cinematic shonen anime"}.`;
    const result = await submitKlingJob({ prompt, imageUrl, duration: duration || 5, aspectRatio: "9:16", quality: loadSettings().klingQuality || "720p", mode: imageUrl ? "image-to-video" : "text-to-video" });
    res.json({ ...result, scene: text, klingPrompt: prompt });
  } catch (err) {
    analytics.errors++;
    safeLog("KLING SCENE ERROR:", err.message);
    res.status(500).json({ success: false, error: err.message });
  }
});

app.post("/api/kling/render-batch", async (req, res) => {
  try {
    analytics.apiHits++;
    const { scenes, animeStyle } = req.body;
    if (!scenes || !scenes.length) return res.status(400).json({ success: false, error: "Missing scenes." });
    const jobs = [];
    for (let i = 0; i < scenes.length; i++) {
      const scene = scenes[i];
      const text = sceneToText(scene);
      const prompt = scene.klingPrompt || scene.videoPrompt || `Create a vertical 9:16 cinematic video clip. Scene: ${text}. Motion: cinematic camera, smooth movement. Style: ${animeStyle || "modern cinematic"}.`;
      const result = await submitKlingJob({ prompt, imageUrl: scene.imageUrl || scene.image || "", duration: scene.duration || 5, aspectRatio: "9:16", quality: loadSettings().klingQuality || "720p", mode: scene.imageUrl || scene.image ? "image-to-video" : "text-to-video" });
      jobs.push({ sceneNumber: i + 1, text, prompt, ...result });
    }
    const exportId = Date.now();
    const batch = { exportId, provider: "kling", status: "batch-submitted", jobs, createdAt: new Date().toISOString() };
    fs.writeFileSync(path.join(EXPORT_DIR, `kling-batch-${exportId}.json`), JSON.stringify(batch, null, 2));
    res.json({ success: true, batch, downloadUrl: `http://localhost:${PORT}/exports/kling-batch-${exportId}.json` });
  } catch (err) {
    analytics.errors++;
    safeLog("KLING BATCH ERROR:", err.message);
    res.status(500).json({ success: false, error: err.message });
  }
});

app.get("/api/kling/status/:taskId", async (req, res) => {
  try {
    analytics.apiHits++;
    res.json(await checkKlingStatus(req.params.taskId));
  } catch (err) {
    analytics.errors++;
    safeLog("KLING STATUS ERROR:", err.message);
    res.status(500).json({ success: false, error: err.message });
  }
});

app.post("/api/anime/kling-render", async (req, res) => {
  try {
    analytics.apiHits++;
    const { scenes, animeStyle } = req.body;
    if (!scenes || !scenes.length) return res.status(400).json({ success: false, error: "Missing scenes." });
    const jobs = [];
    for (let i = 0; i < scenes.length; i++) {
      const text = sceneToText(scenes[i]);
      const prompt = `Create a vertical 9:16 anime video clip for a 30-second short. Scene ${i + 1}: ${text}. Motion: full animation, camera movement, lighting, impact frames. Style: ${animeStyle || "modern cinematic shonen anime"}.`;
      const result = await submitKlingJob({ prompt, imageUrl: scenes[i].imageUrl || scenes[i].image || "", duration: scenes[i].duration || 5, aspectRatio: "9:16", quality: loadSettings().klingQuality || "720p", mode: scenes[i].imageUrl || scenes[i].image ? "image-to-video" : "text-to-video" });
      jobs.push({ sceneNumber: i + 1, text, klingPrompt: prompt, ...result });
    }
    res.json({ success: true, provider: "kling", jobs, message: "Anime scenes submitted to Kling or prepared if credentials are missing." });
  } catch (err) {
    analytics.errors++;
    safeLog("ANIME KLING ERROR:", err.message);
    res.status(500).json({ success: false, error: err.message });
  }
});

// ================================
// N8N / ANALYTICS / HELP
// ================================

app.post("/api/n8n/run", async (req, res) => {
  try {
    analytics.apiHits++;
    const settings = loadSettings();
    const { workflowName, payload } = req.body;
    if (!settings.n8nWebhookUrl) return res.json({ success: false, workflowName, n8n: { success: false, message: "No n8n webhook URL saved in Settings." } });

    const response = await fetch(settings.n8nWebhookUrl, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ workflowName, source: "V-Stack LLM", payload }) });
    const text = await response.text();
    let data = {};
    try { data = JSON.parse(text); } catch { data = { raw: text }; }
    analytics.n8nRuns++;
    res.json({ success: true, workflowName, n8n: { success: true, data } });
  } catch (err) {
    analytics.errors++;
    res.status(500).json({ success: false, error: err.message });
  }
});

app.get("/api/analytics", (req, res) => {
  analytics.apiHits++;
  res.json({ success: true, analytics });
});

app.get("/api/help", (req, res) => {
  analytics.apiHits++;
  res.json({
    success: true,
    manual: [
      "GET /",
      "GET /api/settings",
      "POST /api/settings",
      "POST /api/ai",
      "POST /api/anime-studio",
      "POST /api/anime/export-plan",
      "POST /api/anime/generate-image-prompts",
      "POST /api/anime/generate-video-clips",
      "POST /api/kling/render",
      "POST /api/kling/render-scene",
      "POST /api/kling/render-batch",
      "GET /api/kling/status/:taskId",
      "POST /api/anime/kling-render",
      "POST /api/free-ad",
      "POST /api/generate-ad",
      "POST /api/export/video-plan",
      "POST /api/pro/generate-images",
      "POST /api/generate-pro-images",
      "POST /api/pro/generate-video-clips",
      "POST /api/render-video",
      "POST /api/render-pro-video",
      "POST /api/pro/full-ad",
      "POST /api/n8n/run",
      "GET /api/analytics",
      "GET /api/help"
    ]
  });
});

// ================================
// SERVER START
// ================================

app.listen(PORT, () => {
  const settings = loadSettings();
  console.log(`🚀 V-Stack Nova Brain running on http://localhost:${PORT}`);
  console.log("🧠 IMAGE PROVIDER:", settings.imageProvider);
  console.log("🎬 VIDEO PROVIDER:", settings.videoProvider);
  console.log("🔑 OPENAI KEY LOADED:", settings.openaiApiKey ? "YES" : "NO");
  console.log("🔥 Anime Studio AI wired in");
  console.log("🖼️ Pro Images route wired in");
  console.log("🎥 Kling Render Engine wired in");
  console.log("⬇️ SAFE REAL MP4 Download routes wired in");
  console.log("🎞️ FFmpeg loaded:", ffmpegStatic ? "YES" : "NO");
  console.log("🔑 KLING ACCESS KEY:", settings.klingAccessKey ? "YES" : "NO");
  console.log("🔐 KLING SECRET KEY:", settings.klingSecretKey ? "YES" : "NO");
});
