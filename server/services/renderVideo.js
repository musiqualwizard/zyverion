const fs = require("fs");
const path = require("path");
const axios = require("axios");
const ffmpeg = require("fluent-ffmpeg");
const ffmpegPath = require("ffmpeg-static");
const say = require("say");

ffmpeg.setFfmpegPath(ffmpegPath);

const EXPORT_DIR = path.join(__dirname, "..", "exports");
const TEMP_DIR = path.join(__dirname, "..", "temp");
const DATA_DIR = path.join(__dirname, "..", "data");
const SETTINGS_PATH = path.join(DATA_DIR, "settings.json");
const MUSIC_DIR = path.join(__dirname, "..", "assets", "music");

function ensureDirs() {
  if (!fs.existsSync(EXPORT_DIR)) fs.mkdirSync(EXPORT_DIR, { recursive: true });
  if (!fs.existsSync(TEMP_DIR)) fs.mkdirSync(TEMP_DIR, { recursive: true });
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
}

function loadSettings() {
  try {
    return JSON.parse(fs.readFileSync(SETTINGS_PATH, "utf8"));
  } catch {
    return {
      elevenLabsApiKey: "",
      elevenLabsVoiceId: "21m00Tcm4TlvDq8ikWAM",
      musicTrack: "",
    };
  }
}

async function downloadFile(url, filePath) {
  const res = await axios.get(url, { responseType: "arraybuffer" });
  fs.writeFileSync(filePath, res.data);
}

function safeText(text) {
  return String(text || "")
    .replace(/\\/g, "\\\\")
    .replace(/:/g, "\\:")
    .replace(/'/g, "\\'")
    .replace(/,/g, "\\,")
    .replace(/\[/g, "\\[")
    .replace(/\]/g, "\\]")
    .replace(/\n/g, " ");
}

function splitCaption(text, maxLength = 42) {
  const words = String(text || "").split(" ");
  const lines = [];
  let current = "";

  for (const word of words) {
    if ((current + " " + word).trim().length > maxLength) {
      lines.push(current.trim());
      current = word;
    } else {
      current = `${current} ${word}`.trim();
    }
  }

  if (current) lines.push(current.trim());

  return lines.slice(0, 3).join("\\n");
}

function makeSlide(imagePath, outPath, caption) {
  return new Promise((resolve, reject) => {
    const captionText = safeText(splitCaption(caption));

    const vf = [
      "scale=1080:1920:force_original_aspect_ratio=increase",
      "crop=1080:1920",
      "drawbox=x=45:y=1325:w=990:h=430:color=black@0.62:t=fill",
      `drawtext=text='${captionText}':fontcolor=white:fontsize=52:line_spacing=14:x=(w-text_w)/2:y=1410:box=1:boxcolor=black@0.18:boxborderw=22`,
      "drawtext=text='Zyverion by Digiscope':fontcolor=white@0.55:fontsize=28:x=60:y=70",
    ].join(",");

    ffmpeg(imagePath)
      .outputOptions(["-vf", vf, "-frames:v", "1"])
      .save(outPath)
      .on("end", resolve)
      .on("error", reject);
  });
}

// ✅ FIXED: no inputOptions(["-loop 1"]) because that caused Windows ffmpeg error
function makeClip(slidePath, clipPath, duration = 5) {
  return new Promise((resolve, reject) => {
    ffmpeg(slidePath)
      .outputOptions([
        "-t",
        String(duration),
        "-r",
        "30",
        "-c:v",
        "libx264",
        "-pix_fmt",
        "yuv420p",
      ])
      .save(clipPath)
      .on("end", resolve)
      .on("error", reject);
  });
}

function concatClips(clips, outPath) {
  return new Promise((resolve, reject) => {
    const listPath = path.join(TEMP_DIR, `list-${Date.now()}.txt`);

    fs.writeFileSync(
      listPath,
      clips.map((clip) => `file '${clip.replace(/\\/g, "/")}'`).join("\n")
    );

    ffmpeg()
      .input(listPath)
      .inputOptions(["-f concat", "-safe 0"])
      .outputOptions(["-c", "copy"])
      .save(outPath)
      .on("end", resolve)
      .on("error", reject);
  });
}

async function makeElevenLabsVoice(script, outPath) {
  const settings = loadSettings();

  if (!settings.elevenLabsApiKey) {
    return makeLocalVoice(script, outPath.replace(".mp3", ".wav"));
  }

  const voiceId = settings.elevenLabsVoiceId || "21m00Tcm4TlvDq8ikWAM";

  const response = await axios({
    method: "POST",
    url: `https://api.elevenlabs.io/v1/text-to-speech/${voiceId}`,
    responseType: "arraybuffer",
    headers: {
      "xi-api-key": settings.elevenLabsApiKey,
      "Content-Type": "application/json",
      Accept: "audio/mpeg",
    },
    data: {
      text: script,
      model_id: "eleven_multilingual_v2",
      voice_settings: {
        stability: 0.42,
        similarity_boost: 0.88,
        style: 0.45,
        use_speaker_boost: true,
      },
    },
  });

  fs.writeFileSync(outPath, response.data);
  return outPath;
}

function makeLocalVoice(script, outPath) {
  return new Promise((resolve, reject) => {
    say.export(script, null, 1.0, outPath, (err) => {
      if (err) reject(err);
      else resolve(outPath);
    });
  });
}

function findMusicTrack() {
  const settings = loadSettings();

  if (settings.musicTrack && fs.existsSync(settings.musicTrack)) {
    return settings.musicTrack;
  }

  if (!fs.existsSync(MUSIC_DIR)) return null;

  const files = fs
    .readdirSync(MUSIC_DIR)
    .filter((file) => /\.(mp3|wav|m4a)$/i.test(file));

  if (!files.length) return null;

  return path.join(MUSIC_DIR, files[0]);
}

function addVoiceAndMusic(videoPath, voicePath, outPath) {
  const musicPath = findMusicTrack();

  return new Promise((resolve, reject) => {
    const command = ffmpeg().input(videoPath).input(voicePath);

    if (musicPath) {
      command.input(musicPath);
      command
        .complexFilter([
          "[1:a]volume=1.0[a1]",
          "[2:a]volume=0.16[a2]",
          "[a1][a2]amix=inputs=2:duration=shortest:dropout_transition=2[aout]",
        ])
        .outputOptions([
          "-map",
          "0:v",
          "-map",
          "[aout]",
          "-c:v",
          "copy",
          "-c:a",
          "aac",
          "-shortest",
        ]);
    } else {
      command.outputOptions(["-c:v", "copy", "-c:a", "aac", "-shortest"]);
    }

    command
      .save(outPath)
      .on("end", resolve)
      .on("error", reject);
  });
}

async function renderProVideo({ images, script }) {
  ensureDirs();

  const settings = loadSettings();
  const id = Date.now();
  const clips = [];

  for (let i = 0; i < images.length; i++) {
    const img = images[i];

    const raw = path.join(TEMP_DIR, `raw-${id}-${i}.png`);
    const slide = path.join(TEMP_DIR, `slide-${id}-${i}.png`);
    const clip = path.join(TEMP_DIR, `clip-${id}-${i}.mp4`);

    await downloadFile(img.imageUrl, raw);
    await makeSlide(raw, slide, img.text || img.scene || `Scene ${i + 1}`);
    await makeClip(slide, clip, img.duration || 5);

    clips.push(clip);
  }

  const silentVideo = path.join(TEMP_DIR, `silent-${id}.mp4`);
  const voicePath = path.join(
    TEMP_DIR,
    settings.elevenLabsApiKey ? `voice-${id}.mp3` : `voice-${id}.wav`
  );

  const finalName = `cinematic-ad-${id}.mp4`;
  const finalPath = path.join(EXPORT_DIR, finalName);

  const voiceScript =
    Array.isArray(script) && script.length
      ? script.join(". ")
      : images.map((img) => img.text || img.scene || "").join(". ");

  await concatClips(clips, silentVideo);
  const finalVoicePath = await makeElevenLabsVoice(voiceScript, voicePath);
  await addVoiceAndMusic(silentVideo, finalVoicePath, finalPath);

  return {
    success: true,
    message: settings.elevenLabsApiKey
      ? "Cinematic ad rendered with ElevenLabs voice, captions, and motion."
      : "Cinematic ad rendered with local fallback voice, captions, and motion.",
    voiceProvider: settings.elevenLabsApiKey ? "ElevenLabs" : "Local computer voice",
    music: findMusicTrack()
      ? "Background music mixed in"
      : "No background music file found",
    downloadUrl: `http://localhost:5000/exports/${finalName}`,
  };
}

module.exports = { renderProVideo };