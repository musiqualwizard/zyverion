const fs = require("fs");
const path = require("path");
const OpenAI = require("openai");

const EXPORT_DIR = path.join(__dirname, "..", "exports");

function ensureExports() {
  if (!fs.existsSync(EXPORT_DIR)) {
    fs.mkdirSync(EXPORT_DIR);
  }
}

async function generateProImages(adData, settings = {}) {
  ensureExports();

  const scenes = adData.scenes || [];
  const apiKey = settings.openaiApiKey || process.env.OPENAI_API_KEY || "";

  console.log("🔥 IMAGE PROVIDER:", settings.imageProvider);
  console.log("🔥 OPENAI KEY LOADED:", apiKey ? "YES" : "NO");

  if (!apiKey) {
    return scenes.map((scene, index) => ({
      sceneNumber: index + 1,
      text: scene.text,
      prompt: "",
      imageUrl: scene.image,
      provider: "placeholder",
      note: "Add OpenAI API key in Settings for real images.",
    }));
  }

  const openai = new OpenAI({ apiKey });
  const results = [];

  for (let i = 0; i < scenes.length; i++) {
    const scene = scenes[i];

    const prompt = `
Create a high-quality vertical 9:16 social media advertisement image.

Scene:
${scene.text}

Style:
Ultra realistic, cinematic lighting, depth of field, 4K quality,
luxury commercial look, vibrant colors, professional marketing,
sharp focus, dramatic shadows, social media ad style.
`;

    const response = await openai.images.generate({
      model: "gpt-image-1",
      prompt,
      size: "1024x1536",
    });

    const imageBase64 =
      response.data[0].b64_json || response.data[0].image_base64;

    if (!imageBase64) {
      throw new Error("OpenAI did not return image base64 data.");
    }

    const fileName = `pro-image-${Date.now()}-${i}.png`;
    const filePath = path.join(EXPORT_DIR, fileName);

    fs.writeFileSync(filePath, Buffer.from(imageBase64, "base64"));

    results.push({
      sceneNumber: i + 1,
      text: scene.text,
      prompt,
      imageUrl: `http://localhost:5000/exports/${fileName}`,
      provider: "openai",
      note: "Real OpenAI image generated.",
    });
  }

  return results;
}

async function generateProVideoClips(adData, settings = {}) {
  const scenes = adData.scenes || [];

  return scenes.map((scene, index) => ({
    sceneNumber: index + 1,
    text: scene.text,
    duration: scene.duration || 5,
    videoPrompt: `
Create a vertical 9:16 cinematic AI video clip.

Scene:
${scene.text}

Style:
Smooth camera movement, commercial quality, premium lighting,
social media ad, clean transitions, ready for TikTok/Reels/Shorts.
`,
    provider: settings.videoProvider || "placeholder",
    status: "video-api-placeholder",
    note: "Connect Runway, Pika, Kling, or another video API next.",
  }));
}

module.exports = {
  generateProImages,
  generateProVideoClips,
};