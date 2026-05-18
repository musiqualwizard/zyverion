// ================================
// ZYVERION NOVA SERVER — FULL WORKING SERVER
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
const UPLOADS_DIR = path.join(__dirname, "uploads");
const SETTINGS_PATH = path.join(DATA_DIR, "settings.json");
const ANIME_PROJECTS_PATH = path.join(DATA_DIR, "anime-projects.json");

function defaultSettings() {
  return {
    appName: "Zyverion",
    company: "Digiscope",
    product: "Zyverion AI",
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
  if (!fs.existsSync(UPLOADS_DIR)) fs.mkdirSync(UPLOADS_DIR, { recursive: true });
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

function loadAnimeProjects() {
  ensureFolders();
  try {
    if (!fs.existsSync(ANIME_PROJECTS_PATH)) return [];
    return JSON.parse(fs.readFileSync(ANIME_PROJECTS_PATH, "utf8")) || [];
  } catch { return []; }
}

function saveAnimeProjects(projects) {
  ensureFolders();
  fs.writeFileSync(ANIME_PROJECTS_PATH, JSON.stringify(projects, null, 2));
}

ensureFolders();
app.use("/exports", express.static(EXPORT_DIR));
app.use("/uploads", express.static(UPLOADS_DIR));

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

function resolveLocalImagePath(url) {
  if (!url || typeof url !== "string") return null;
  const uploadsPrefix = `http://localhost:${PORT}/uploads/`;
  const exportsPrefix = `http://localhost:${PORT}/exports/`;
  if (url.startsWith(uploadsPrefix)) {
    const p = path.join(UPLOADS_DIR, url.slice(uploadsPrefix.length));
    return fs.existsSync(p) ? p : null;
  }
  if (url.startsWith(exportsPrefix)) {
    const p = path.join(EXPORT_DIR, url.slice(exportsPrefix.length));
    return fs.existsSync(p) ? p : null;
  }
  if (path.isAbsolute(url) && fs.existsSync(url)) return url;
  return null;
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

// ── Brand name extraction ─────────────────────────────────────────
// Words that indicate instructions or generic phrases, not brand names
const GENERIC_STARTERS = new Set([
  "Make", "Create", "Build", "Generate", "Write", "Design", "Develop",
  "Get", "Launch", "Run", "Help", "Give", "Need", "Want", "Do", "I", "We"
]);

function extractBrandName(idea) {
  // 1. Quoted names: "Brand Name" or 'Brand Name'
  const quotedMatch = idea.match(/["']([^"']{2,40})["']/);
  if (quotedMatch) return quotedMatch[1].trim();

  // 2. "called X" or "named X" — most explicit signal
  const calledMatch = idea.match(/\b(?:called|named)\s+([A-Z][a-zA-Z0-9]*(?:\s+[A-Z][a-zA-Z0-9]*){0,3})/);
  if (calledMatch) return calledMatch[1].trim();

  // 3. "for X" where X begins with a capital letter (skip leading articles)
  const forMatch = idea.match(/\bfor\s+([A-Z][a-zA-Z0-9]*(?:\s+[A-Z][a-zA-Z0-9]*){0,3})/);
  if (forMatch) {
    const words = forMatch[1].trim().split(/\s+/);
    while (words.length > 0 && ["A", "An", "The"].includes(words[0])) words.shift();
    if (words.length > 0) return words.join(" ");
  }

  // 4. Capitalized words at start of string — skip generic instruction verbs
  const startMatch = idea.match(/^([A-Z][a-zA-Z0-9]*(?:\s+[A-Z][a-zA-Z0-9]*)*)/);
  if (startMatch) {
    const words = startMatch[1].trim().split(/\s+/);
    while (words.length > 0 && GENERIC_STARTERS.has(words[0])) words.shift();
    if (words.length > 0) return words.join(" ");
  }

  return "Your Brand";
}

// ── Universal brand detection ────────────────────────────────────
function detectBrand(idea) {
  const text = idea.toLowerCase();
  const brandName = extractBrandName(idea);
  const slug = brandName.replace(/\s+/g, "");

  let industry = "business";
  let audience = "people ready for something better";
  let promise = "a better way to get results";
  let tone = "confident and relatable";
  let visualWorld = "modern lifestyle, clean aesthetics, authentic people, natural light";
  let CTA = `Try ${brandName} today.`;
  let hashtags = [`#${slug}`, "#Marketing", "#Trending", "#MustHave"];

  if (/dating|match|single|love|relationship|romance/i.test(text)) {
    industry = "dating app"; audience = "single adults ready for real connection";
    promise = "find real love without the games"; tone = "hopeful, warm, trustworthy";
    visualWorld = "warm home lighting, phone screens glowing, authentic smiles, modern apartments";
    CTA = `Download ${brandName} today.`;
    hashtags = [`#${slug}`, "#Dating", "#FindLove", "#SingleLife", "#RealConnection"];
  } else if (/restaurant|food|\beat\b|dining|cafe|coffee|pizza|burger|cuisine|chef|menu/i.test(text)) {
    industry = "restaurant"; audience = "food lovers and local diners";
    promise = "unforgettable flavor every visit"; tone = "warm, inviting, mouth-watering";
    visualWorld = "close-up food shots, warm restaurant lighting, happy people eating, kitchen energy";
    CTA = `Visit ${brandName} and taste the difference.`;
    hashtags = [`#${slug}`, "#Foodie", "#EatLocal", "#GoodFood", "#Restaurant"];
  } else if (/cloth|fashion|wear|style|outfit|shirt|dress|shoe|sneaker|apparel/i.test(text)) {
    industry = "fashion"; audience = "style-conscious shoppers";
    promise = "look and feel your best every day"; tone = "bold, aspirational, modern";
    visualWorld = "editorial fashion photography, diverse models, lifestyle street shots, clean studio";
    CTA = `Shop ${brandName} and express your style.`;
    hashtags = [`#${slug}`, "#Fashion", "#Style", "#OOTD", "#NewArrival"];
  } else if (/clean|maid|housekeep|janitor|sweep|scrub|laundry|spotless/i.test(text)) {
    industry = "cleaning service"; audience = "homeowners and busy families";
    promise = "a spotless home without the stress"; tone = "reliable, fresh, satisfying";
    visualWorld = "bright clean interiors, before/after contrasts, smiling homeowners, sparkling surfaces";
    CTA = `Book ${brandName} and enjoy a cleaner home.`;
    hashtags = [`#${slug}`, "#CleanHome", "#HouseClean", "#HomeService", "#Spotless"];
  } else if (/mechanic|car|auto|repair|vehicle|engine|oil|tire|garage/i.test(text)) {
    industry = "auto repair"; audience = "car owners who value reliability";
    promise = "your car fixed right the first time"; tone = "trustworthy, skilled, no-nonsense";
    visualWorld = "garage setting, car close-ups, skilled technicians at work, confident mechanics";
    CTA = `Bring your car to ${brandName} today.`;
    hashtags = [`#${slug}`, "#AutoRepair", "#CarCare", "#Mechanic", "#TrustUs"];
  } else if (/real estate|home|house|property|apartment|realty|mortgage|listing/i.test(text)) {
    industry = "real estate"; audience = "home buyers and property seekers";
    promise = "find your perfect home without the stress"; tone = "professional, aspirational, trustworthy";
    visualWorld = "beautiful homes, aerial shots, happy families, modern interiors, keys handed over";
    CTA = `Find your dream home with ${brandName}.`;
    hashtags = [`#${slug}`, "#RealEstate", "#HomeForSale", "#DreamHome", "#Property"];
  } else if (/music|artist|album|song|track|rapper|singer|band|beats|record|mixtape/i.test(text)) {
    industry = "music"; audience = "fans and playlist followers";
    promise = "music that hits different every time"; tone = "hype, authentic, raw energy";
    visualWorld = "concert lighting, studio sessions, street style, performance energy, headphone close-ups";
    CTA = `Stream ${brandName} now.`;
    hashtags = [`#${slug}`, "#NewMusic", "#NowPlaying", "#MusicVideo", "#HipHop"];
  } else if (/beauty|skincare|makeup|glow|skin|hair|cosmetic|serum|lotion|gua sha/i.test(text)) {
    industry = "beauty"; audience = "beauty enthusiasts and skincare lovers";
    promise = "results you can actually see and feel"; tone = "luxurious, empowering, results-focused";
    visualWorld = "glowing skin close-ups, mirror selfies, pastel studio light, before/after transformation";
    CTA = `Get your glow with ${brandName}.`;
    hashtags = [`#${slug}`, "#Skincare", "#GlowUp", "#BeautyTips", "#SelfCare"];
  } else if (/gaming|gamer|\bgame\b|esports|streamer|twitch|discord|\brpg\b|\bfps\b|\bmmo\b/i.test(text)) {
    industry = "gaming"; audience = "gamers and esports fans";
    promise = "the ultimate gaming experience"; tone = "hype, competitive, immersive";
    visualWorld = "RGB lit gaming setup, glowing screens, competitive esports energy, controller close-ups";
    CTA = `Play ${brandName} now.`;
    hashtags = [`#${slug}`, "#Gaming", "#Esports", "#Gamer", "#GamingCommunity"];
  } else if (/anime|manga|otaku|isekai|shonen|shojo|weeb|cosplay/i.test(text)) {
    industry = "anime"; audience = "anime fans and otaku culture enthusiasts";
    promise = "epic stories and unforgettable characters"; tone = "epic, emotional, cinematic";
    visualWorld = "vibrant anime art style, dynamic action poses, expressive characters, dramatic lighting";
    CTA = `Watch ${brandName} now.`;
    hashtags = [`#${slug}`, "#Anime", "#Manga", "#Otaku", "#AnimeCommunity"];
  } else if (/finance|invest|money|wealth|crypto|stock|trading|budget|\bbank\b|loan|insurance/i.test(text)) {
    industry = "finance"; audience = "people ready to take control of their money";
    promise = "financial freedom and smart money decisions"; tone = "confident, clear, trustworthy";
    visualWorld = "clean financial dashboards, professional settings, aspirational lifestyle, money confidence";
    CTA = `Start growing with ${brandName} today.`;
    hashtags = [`#${slug}`, "#Finance", "#Money", "#Invest", "#WealthBuilding"];
  } else if (/fitness|gym|coach|workout|training|weight|muscle|nutrition|diet|transform/i.test(text)) {
    industry = "fitness"; audience = "people ready to transform their body and mindset";
    promise = "the results you have been putting off start today"; tone = "motivational, intense, empowering";
    visualWorld = "gym equipment, transformation shots, outdoor training, sweat and grit close-ups";
    CTA = `Start your transformation with ${brandName}.`;
    hashtags = [`#${slug}`, "#Fitness", "#GymLife", "#Workout", "#BodyTransformation"];
  } else if (/app|software|platform|saas|tech|digital|download|subscribe|tool/i.test(text)) {
    industry = "app / software"; audience = "tech-savvy users and early adopters";
    promise = "the tool that makes everything easier"; tone = "modern, smart, problem-solving";
    visualWorld = "phone UI close-ups, clean desk setups, notification animations, productive lifestyle";
    CTA = `Download ${brandName} and upgrade your workflow.`;
    hashtags = [`#${slug}`, "#App", "#Tech", "#ProductLaunch", "#Innovation"];
  } else if (/event|concert|party|festival|show|ticket|venue|gala|conference|popup/i.test(text)) {
    industry = "events"; audience = "experience-seekers and night-out lovers";
    promise = "an unforgettable night you will talk about forever"; tone = "exciting, energetic, exclusive";
    visualWorld = "venue lighting, crowd energy, stage setup, VIP moments, countdown reveals";
    CTA = `Get your tickets for ${brandName} now.`;
    hashtags = [`#${slug}`, "#Event", "#LiveEvent", "#NightOut", "#FOMO"];
  } else if (/course|ebook|online|learn|teach|program|masterclass|blueprint/i.test(text)) {
    industry = "digital product"; audience = "entrepreneurs and learners ready to level up";
    promise = "knowledge that changes your income and mindset"; tone = "authoritative, inspiring, results-driven";
    visualWorld = "laptop lifestyle, student success shots, digital mockups, testimonial energy";
    CTA = `Get ${brandName} and start winning.`;
    hashtags = [`#${slug}`, "#OnlineCourse", "#DigitalProduct", "#Entrepreneur", "#LevelUp"];
  } else if (/local|shop|store|service|near me|city|neighborhood|small business/i.test(text)) {
    industry = "local business"; audience = "local customers looking for quality nearby";
    promise = "better service than you will find anywhere else in the area"; tone = "friendly, community-focused, proud";
    visualWorld = "storefront shots, happy local customers, staff at work, community feel";
    CTA = `Visit ${brandName} today — your neighborhood needs this.`;
    hashtags = [`#${slug}`, "#LocalBusiness", "#ShopLocal", "#SupportSmall", "#Community"];
  }

  return { brandName, industry, audience, promise, tone, visualWorld, CTA, hashtags };
}

function buildAdOptions(idea, brand) {
  const { brandName, industry, audience, promise, visualWorld, CTA } = brand;
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  return [
    {
      id: "viral",
      title: `🔥 ${brandName} Viral Hook — Fast scroll-stopping launch`,
      angle: "Viral scroll-stopping ad",
      script: [
        `This is not just another ${industry} option.`,
        `${cap(promise)}.`,
        `${brandName} was built for ${audience}.`,
        `Real results. No fluff. No wasted time.`,
        `${CTA}`
      ]
    },
    {
      id: "pain",
      title: `😤 ${brandName} Pain Point — Stop settling for less`,
      angle: "Emotional pain point ad",
      script: [
        `Tired of ${industry} options that never deliver?`,
        `You deserve more than what you have been putting up with.`,
        `${brandName} gives ${audience} exactly what they need.`,
        `No more guessing. No more wasted money.`,
        `${CTA}`
      ]
    },
    {
      id: "emotional",
      title: `❤️ ${brandName} Emotional — Real stories, real impact`,
      angle: "Emotional storytelling ad",
      script: [
        `Everyone deserves ${promise}.`,
        `For ${audience}, that moment finally exists.`,
        `${brandName} makes it real — not just a promise.`,
        `Authentic. Proven. Built for people like you.`,
        `${CTA}`
      ]
    },
    {
      id: "funny",
      title: `😂 ${brandName} Funny — Relatable and shareable`,
      angle: "Funny but still marketable",
      script: [
        `You have tried everything. Nothing worked. Sound familiar?`,
        `${brandName} gets it — because we have been there too.`,
        `Built for ${audience} who are done with the nonsense.`,
        `Finally, something that actually does what it says.`,
        `${CTA}`
      ]
    },
    {
      id: "premium",
      title: `💎 ${brandName} Premium — Luxury brand feel`,
      angle: "Premium aspirational ad",
      script: [
        `${brandName} — built for people who expect more.`,
        `Premium quality. Real results. Zero compromises.`,
        `Designed for ${audience} who value what they invest in.`,
        `The standard has been raised.`,
        `${CTA}`
      ]
    }
  ];
}

// ── Industry visual profiles ─────────────────────────────────────
// Each entry drives image prompts, video prompts, and random variations.
// Keyed by the same industry strings produced by detectBrand().
const INDUSTRY_VISUAL_PROFILES = {
  "dating app": {
    directions: [
      "person checking dating app on phone, warm lamp light, cozy living room",
      "coffee shop first date, two adults laughing over drinks, natural morning light",
      "phone UI close-up, dating app match notification, warm soft glow",
      "happy person smiling at phone, genuine emotion, sunlit kitchen",
      "two adults on a video call, warmth and trust, modern home setting",
      "person dressed up for a first date, confident smile, city backdrop at night",
      "diverse happy singles, clean modern lifestyle aesthetic, premium social ad feel",
      "late night phone moment, phone screen as key light, quiet apartment",
    ],
    cameraStyles: [
      "shallow depth of field, bokeh background, close-up portrait",
      "wide cinematic shot, golden hour lighting, editorial feel",
      "mid-shot, natural indoor window light, warm tones",
      "dramatic low-key lighting, phone screen glow as key light",
    ],
    emotionalTones: ["hopeful and optimistic", "confident and empowered", "vulnerable and authentic", "joyful and relieved"],
    colorPalette: "warm gold, soft white, blush pink, deep navy",
  },
  "auto repair": {
    directions: [
      "mechanic shop interior, cinematic overhead lighting, tools on stainless workbench",
      "close-up of engine bay, gloved hands working with precision, dramatic rim lighting",
      "car on hydraulic lift, LED shop lights, clean professional garage",
      "mechanic walking client through repair, professional and trustworthy interaction",
      "dashboard close-up, diagnostic screen glowing electric blue, modern UI overlay",
      "freshly serviced car exterior, studio-style reflection on hood, gleaming paint",
      "tire change in progress, dynamic low-angle shot, cinematic depth",
      "mechanic holding scan tool, glowing screen in dark bay, expertise close-up",
    ],
    cameraStyles: [
      "low angle wide shot, industrial lighting, cinematic depth of field",
      "close-up with shallow DOF, tools in sharp focus, blurred garage background",
      "tracking shot alongside vehicle, smooth motion, premium commercial feel",
      "overhead engine bay shot, dramatic top-down lighting",
      "medium shot, warm shop lighting, authentic working environment",
    ],
    emotionalTones: ["trustworthy and reliable", "professional and skilled", "confident and precise", "no-nonsense expertise"],
    colorPalette: "electric blue, deep black, chrome silver, industrial orange",
  },
  "restaurant": {
    directions: [
      "extreme close-up of signature dish, steam rising, dramatic food photography lighting",
      "chef plating with precision in open kitchen, motion blur on hands, authentic energy",
      "happy diners at table, warm restaurant ambiance, candlelight glow",
      "overhead food flat lay, colorful fresh ingredients, editorial clean surface",
      "bartender crafting cocktail, backlit bottles, moody bar atmosphere",
      "elegant table setting, premium dinnerware, warm bokeh background",
      "busy kitchen action shot, flames and steam, real culinary energy",
      "outdoor patio dining, golden hour light, lifestyle-editorial feel",
    ],
    cameraStyles: [
      "extreme macro close-up, food in sharp focus, creamy bokeh background",
      "overhead flat lay, clean editorial lighting, top-down composition",
      "mid-shot, warm restaurant candlelight, intimate dining atmosphere",
      "wide cinematic shot, full restaurant ambiance, golden hour",
      "tracking shot following chef, dynamic kitchen movement",
    ],
    emotionalTones: ["warm and inviting", "mouth-watering and indulgent", "joyful and celebratory", "authentic and passionate"],
    colorPalette: "warm amber, deep red, cream white, rich brown",
  },
  "fitness": {
    directions: [
      "athlete mid-workout, sweat drops in sharp focus, dramatic high-contrast gym lighting",
      "transformation shot, powerful authentic before-after energy",
      "outdoor training at sunrise, silhouette against golden sky, motivational",
      "close-up on hands gripping barbell, intense focus, chalk and determination",
      "personal trainer guiding client, professional gym, supportive energy",
      "runner in motion on track, dynamic blur, cinematic sports perspective",
      "healthy meal prep, clean kitchen aesthetic, active lifestyle context",
      "group fitness class, high energy, diverse participants, natural daylight",
    ],
    cameraStyles: [
      "low angle power shot, athlete towering above camera, motivational composition",
      "tracking shot alongside runner, dynamic motion blur, cinematic energy",
      "close-up with sweat detail, dramatic high-contrast lighting",
      "wide gym shot, deep shadows, editorial sports photography style",
      "freeze frame peak action moment, sharp and powerful",
    ],
    emotionalTones: ["motivational and intense", "empowering and transformative", "disciplined and focused", "triumphant and confident"],
    colorPalette: "electric blue, bright white, deep charcoal, neon green",
  },
  "beauty": {
    directions: [
      "glowing skin extreme close-up, dewy texture, soft studio diffused light",
      "mirror moment, authentic beauty routine, pastel bathroom background",
      "product close-up, serum drop on clean skin, macro lens luxury detail",
      "before/after glow transformation, clean editorial side-by-side",
      "elegant hands applying product, silky motion, warm skin tones",
      "beauty product flat lay, marble surface, luxury lifestyle arrangement",
      "confident person with radiant skin, natural window light, authentic joy",
      "morning skincare routine sequence, clean bathroom aesthetic, golden light",
    ],
    cameraStyles: [
      "extreme macro close-up, skin texture in sharp focus, soft diffused lighting",
      "portrait with large softbox, ethereal glow, beauty photography standard",
      "flat lay overhead, marble surface, luxury editorial composition",
      "medium shot, natural window light, authentic lifestyle feel",
      "slow motion product application, silky texture emphasis",
    ],
    emotionalTones: ["luxurious and aspirational", "empowering and confident", "pure and clean", "radiant and transformative"],
    colorPalette: "soft rose gold, clean white, champagne, blush pink",
  },
  "app / software": {
    directions: [
      "futuristic UI floating in air, glowing interface elements, dark tech background",
      "hand holding phone, app UI crisp in focus, modern workspace behind",
      "multiple floating screens, data visualization, premium tech aesthetic",
      "clean minimal desk setup, laptop with glowing dashboard, productive lifestyle",
      "notification close-up, phone screen animation, dramatic studio lighting",
      "problem vs solution split frame, before/after UX transformation moment",
      "creator at work, code and UI visible on screen, ambient blue light",
      "app in lifestyle context, coffee shop, natural morning light, authentic use",
    ],
    cameraStyles: [
      "close-up phone screen, crisp UI detail, bokeh background",
      "wide lifestyle shot, tech in real context, natural ambient light",
      "overhead desk flat lay, minimal and clean composition",
      "dramatic product reveal, dark studio, glowing screen as key light",
      "dynamic angle showing screen and person simultaneously",
    ],
    emotionalTones: ["modern and innovative", "smart and problem-solving", "clean and efficient", "exciting and futuristic"],
    colorPalette: "electric blue, pure white, deep black, neon accent",
  },
  "music": {
    directions: [
      "artist in recording studio, mixing board glowing, atmospheric session lighting",
      "live performance, stage lights cutting through smoke, crowd energy in background",
      "album cover portrait, dramatic artistic lighting, strong visual identity",
      "headphones close-up, sound wave visualization overlay, moody aesthetic",
      "artist on rooftop at night, city lights bokeh below, cinematic mood",
      "street style artist portrait, authentic urban location, editorial energy",
      "behind-the-scenes studio session, raw and intimate creative moment",
      "music video still frame, bold high-concept visual, premium production value",
    ],
    cameraStyles: [
      "dramatic portrait, single key light, low-key shadows",
      "wide stage shot, concert lighting, crowd silhouettes below",
      "tight close-up on artist face, raw emotion and authenticity",
      "cinematic tracking shot, movement and creative energy",
      "editorial street photography, natural urban light, documentary style",
    ],
    emotionalTones: ["raw and authentic", "hype and energetic", "artistic and expressive", "powerful and emotional"],
    colorPalette: "deep purple, neon yellow, matte black, electric teal",
  },
  "real estate": {
    directions: [
      "luxury home exterior, golden hour lighting, manicured landscaping in foreground",
      "modern open-plan interior, bright natural light, premium finishes and materials",
      "keys being handed over, milestone moment, warm natural lifestyle light",
      "drone aerial of neighborhood, professional real estate photography standard",
      "happy family at front door of new home, authentic celebratory emotion",
      "kitchen close-up, marble countertops, lifestyle staging, aspirational detail",
      "master bedroom, elegant design, soft morning light through sheers",
      "home office with city view, premium interior design, natural light",
    ],
    cameraStyles: [
      "wide interior shot, natural window light, architectural photography",
      "exterior drone shot, golden hour, neighborhood context visible",
      "lifestyle portrait, happy client, property framed in background",
      "detail close-up, premium materials and textures in sharp focus",
      "twilight exterior, interior lights glowing warm, aspirational mood",
    ],
    emotionalTones: ["aspirational and warm", "trustworthy and professional", "hopeful and celebratory", "premium and established"],
    colorPalette: "warm white, sage green, natural wood tones, soft gold",
  },
  "cleaning service": {
    directions: [
      "sparkling clean kitchen after service, bright natural light, before-after contrast",
      "professional cleaner at work, satisfied homeowner in bright modern home",
      "gleaming surface close-up, reflection visible, satisfying clean detail",
      "spotless living room, plants and natural light, pristine lifestyle aesthetic",
      "professional cleaning kit arranged cleanly, minimal flat lay composition",
      "happy homeowner relaxing in freshly cleaned space, relieved expression",
      "bathroom tile close-up, perfectly clean grout, sunlight streaming in",
      "fresh folded towels, hotel-quality presentation, bright white tones",
    ],
    cameraStyles: [
      "before/after split frame, dramatic transformation reveal",
      "close-up surface detail, natural light gleam on clean material",
      "wide lifestyle shot, happy client in pristine clean space",
      "overhead flat lay, cleaning tools and products, minimal aesthetic",
      "warm medium shot, professional and friendly staff interaction",
    ],
    emotionalTones: ["fresh and satisfying", "relieved and stress-free", "clean and pure", "professional and trustworthy"],
    colorPalette: "bright white, sky blue, clean light grey, fresh green",
  },
  "fashion": {
    directions: [
      "editorial fashion shot, model in signature look, clean studio or textured backdrop",
      "street style photography, authentic urban setting, real fashion energy",
      "fabric texture close-up, premium material detail, shallow DOF",
      "runway-inspired editorial, dramatic directional lighting, high fashion aesthetic",
      "lifestyle fashion, person wearing outfit in real world, natural context",
      "fashion flat lay, complete outfit on clean minimal surface",
      "diverse model lookbook, natural light, inclusive fashion energy",
      "hero product shot, garment on premium hanger, minimal negative space",
    ],
    cameraStyles: [
      "wide editorial shot, studio or urban backdrop, dramatic lighting",
      "close-up fabric detail, shallow DOF, texture and material emphasis",
      "lifestyle street photography, natural urban ambient light",
      "full-length portrait, clean background, product showcase composition",
      "dynamic movement shot, fabric in motion, energy and style",
    ],
    emotionalTones: ["bold and aspirational", "stylish and confident", "expressive and authentic", "premium and exclusive"],
    colorPalette: "bold primaries, black and white editorial, metallic accents",
  },
  "gaming": {
    directions: [
      "gamer setup close-up, RGB lighting casting colourful shadows, focused player",
      "epic in-game cinematic screenshot style, dramatic landscape, hero character",
      "hands on controller, screen glow reflecting on face, intense competitive focus",
      "streaming setup, ring light and microphone, professional content creator aesthetic",
      "esports tournament scene, large screens and crowd, competitive energy",
      "mobile gaming close-up, game UI visible on phone, lifestyle gaming context",
      "VR headset moment, immersive technology, futuristic neon aesthetic",
      "premium gaming gear flat lay, controller and headset, RGB ambient light",
    ],
    cameraStyles: [
      "dramatic low angle, RGB lighting as key light, cinematic gamer portrait",
      "over-shoulder shot, screen content visible, player fully immersed",
      "close-up on hands and controller, freeze-frame action moment",
      "wide battlestation shot, full setup, ambient coloured lighting",
      "dynamic motion blur, competitive esports action energy",
    ],
    emotionalTones: ["intense and focused", "excited and hype", "competitive and driven", "immersive and escapist"],
    colorPalette: "RGB spectrum, deep black, electric blue, neon green",
  },
  "anime": {
    directions: [
      "dramatic anime-style portrait, character in iconic pose, cinematic lighting",
      "epic action scene still, speed lines, impact frames, dynamic composition",
      "emotional character close-up, expressive eyes, soft lighting, vulnerable moment",
      "scenic wide establishing shot, anime-style environment, atmospheric depth",
      "power-up sequence, energy swirling around character, glowing effects",
      "group shot of main cast, diverse characters, heroic composition",
      "night cityscape with character silhouette, neon reflections below",
      "training montage moment, determination and growth, sunrise backdrop",
    ],
    cameraStyles: [
      "dynamic low angle, character above camera, epic proportions",
      "extreme close-up on expressive eyes, emotional depth",
      "wide panoramic shot, anime environment fully visible, scale emphasis",
      "action tracking shot, speed and motion blur, energy lines",
      "silhouette against dramatic sky, backlit emotional composition",
    ],
    emotionalTones: ["epic and inspiring", "emotionally intense", "hype and powerful", "melancholic and beautiful"],
    colorPalette: "vibrant saturated tones, deep navy, glowing energy colours, cherry blossom pink",
  },
  "finance": {
    directions: [
      "professional at laptop, financial charts on screen, clean modern office",
      "phone with finance app UI, portfolio numbers glowing, minimal desk",
      "confident business person, city skyline visible behind, premium lifestyle",
      "data visualisation close-up, chart insights, clean minimal aesthetic",
      "person celebrating financial milestone, authentic emotion, home setting",
      "premium metal credit or debit card, luxury brand close-up",
      "modern financial office interior, clean architecture, professional lighting",
      "family planning finances together, laptop open, warm home environment",
    ],
    cameraStyles: [
      "wide professional shot, clean office, natural diffused light",
      "close-up phone screen, financial UI in focus, shallow DOF",
      "portrait with city skyline, confident expression, premium aspirational feel",
      "overhead desk flat lay, minimal devices and financial tools",
      "medium lifestyle shot, authentic financial planning moment",
    ],
    emotionalTones: ["confident and secure", "aspirational and successful", "trustworthy and clear", "empowering and smart"],
    colorPalette: "deep navy, gold accent, clean white, emerald green",
  },
  "events": {
    directions: [
      "venue interior, dramatic stage lighting, anticipation before doors open",
      "crowd at peak moment, hands in air, energy and emotion",
      "VIP lounge, premium event styling, exclusive atmosphere",
      "performer on stage, spotlight, crowd silhouettes below",
      "event signage and branding, premium production, editorial detail",
      "attendees connecting, candid social moments, warm event lighting",
      "countdown moment, confetti drop, celebration energy",
      "exterior venue shot at night, lit-up signage, queue of excited attendees",
    ],
    cameraStyles: [
      "wide venue shot, dramatic stage lighting, crowd depth",
      "close-up crowd reaction, authentic emotion, shallow DOF",
      "performer tracking shot, stage energy, motion blur crowd",
      "editorial detail shot, premium event branding and styling",
      "golden hour exterior, venue architecture, aspirational feel",
    ],
    emotionalTones: ["exciting and electric", "exclusive and prestigious", "joyful and celebratory", "energetic and unforgettable"],
    colorPalette: "deep black, gold, spotlight white, vibrant accent",
  },
  "digital product": {
    directions: [
      "laptop lifestyle shot, course or ebook open on screen, aspirational home office",
      "digital product mockup, clean device display, premium branding",
      "entrepreneur at work, focused and inspired, natural window light",
      "student success moment, celebrating a win, authentic positive emotion",
      "phone showing digital product UI, minimal desk, coffee nearby",
      "testimonial vibe, happy customer with product visible, lifestyle context",
      "income or milestone screenshot style, aspiration and proof",
      "clean digital flat lay, devices showing product, minimal aesthetic",
    ],
    cameraStyles: [
      "wide lifestyle shot, product in natural context, ambient light",
      "close-up device screen, product UI in sharp focus, shallow DOF",
      "portrait, entrepreneur or student, product branded background",
      "overhead flat lay, devices and workspace, clean minimal",
      "medium shot, authentic learning or work moment, warm tones",
    ],
    emotionalTones: ["inspiring and aspirational", "empowering and results-driven", "credible and authoritative", "exciting and possibility-focused"],
    colorPalette: "clean white, deep navy, gold accent, brand primary",
  },
  "local business": {
    directions: [
      "welcoming storefront exterior, signage visible, warm natural street light",
      "business owner portrait, authentic location, friendly and approachable",
      "happy customer interaction, real transaction moment, community feel",
      "product or service detail close-up, quality and craftsmanship visible",
      "behind-the-scenes work moment, skill and craft on proud display",
      "neighborhood street view, local context, community pride",
      "team photo at business location, authentic crew, genuine smiles",
      "before/after service reveal, real results, local customer satisfaction",
    ],
    cameraStyles: [
      "wide storefront shot, natural street light, neighborhood context",
      "warm portrait of owner or staff, authentic and approachable",
      "close-up product or service detail, quality emphasis",
      "lifestyle mid-shot, customer and business interaction, natural light",
      "editorial documentary style, real unscripted community energy",
    ],
    emotionalTones: ["friendly and community-focused", "proud and authentic", "reliable and personal", "warm and inviting"],
    colorPalette: "warm earth tones, clean white, local brand accent, natural wood",
  },
  "business": {
    directions: [
      "modern professional at work, clean open-plan office, natural light",
      "team collaboration, authentic business energy, modern workspace",
      "product or service reveal, premium presentation, studio quality",
      "success milestone moment, authentic celebration, real emotion",
      "brand hero shot, product centred, clean minimal backdrop",
      "customer using product in lifestyle context, real-world setting",
      "behind the scenes, business in action, authentic documentary feel",
      "premium lifestyle, aspiration and quality, clean editorial",
    ],
    cameraStyles: [
      "wide cinematic shot, golden hour lighting, editorial feel",
      "shallow depth of field, bokeh background, close-up portrait",
      "overhead lifestyle flat lay, product centred, clean minimal",
      "mid-shot, natural indoor window light, warm tones",
      "dramatic studio lighting, premium product hero shot",
    ],
    emotionalTones: ["confident and capable", "authentic and real", "aspirational and premium", "trustworthy and established"],
    colorPalette: "clean white, deep charcoal, gold accent, brand primary",
  },
};

function getVisualProfile(brand) {
  const industry = brand?.industry || "business";
  return INDUSTRY_VISUAL_PROFILES[industry] || INDUSTRY_VISUAL_PROFILES["business"];
}

function buildImagePrompt(sceneText, index, brand) {
  const brandName = brand?.brandName || "Brand";
  const industry = brand?.industry || "business";
  const profile = getVisualProfile(brand);
  const direction = profile.directions[index % profile.directions.length];
  const camera = profile.cameraStyles[index % profile.cameraStyles.length];
  const emotion = profile.emotionalTones[index % profile.emotionalTones.length];
  return `Vertical 9:16 cinematic marketing image for ${brandName}, a ${industry} brand. Visual direction: ${direction}. Camera: ${camera}. Mood: ${emotion}. Color palette: ${profile.colorPalette}. Context: ${sceneText}. Professional commercial photography, no text on image, TikTok Reels YouTube Shorts format.`;
}

function buildVideoPrompt(sceneText, index, brand) {
  const brandName = brand?.brandName || "Brand";
  const industry = brand?.industry || "business";
  const profile = getVisualProfile(brand);
  const direction = profile.directions[index % profile.directions.length];
  const camera = profile.cameraStyles[index % profile.cameraStyles.length];
  return `Vertical 9:16 cinematic video clip for ${brandName}, a ${industry} brand. Scene: ${sceneText}. Visual direction: ${direction}. Camera: ${camera}. Color palette: ${profile.colorPalette}. Smooth cinematic motion, premium social media commercial quality, TikTok/Reels/Shorts ready.`;
}

function buildRandomImagePrompt(sceneText, index, seed, brand) {
  const brandName = brand?.brandName || "Brand";
  const industry = brand?.industry || "business";
  const profile = getVisualProfile(brand);
  const dir = profile.directions[(index + seed) % profile.directions.length];
  const cam = profile.cameraStyles[(index * 3 + seed) % profile.cameraStyles.length];
  const emo = profile.emotionalTones[(index + seed * 2) % profile.emotionalTones.length];
  return `Vertical 9:16 cinematic marketing image for ${brandName}, a ${industry} brand. Scene ${index + 1}: ${dir}. Camera: ${cam}. Mood: ${emo}. Color palette: ${profile.colorPalette}. Context: ${sceneText}. Realistic, authentic, no text on image, TikTok Reels YouTube Shorts format.`;
}

// ── Anime random prompt tables ────────────────────────────────────
const ANIME_GENRES   = ["shonen", "shojo", "isekai", "mecha", "cyberpunk", "dark fantasy", "psychological thriller", "sports"];
const ANIME_MOODS    = ["epic", "melancholic", "hype", "mysterious", "intense", "hopeful", "dark", "bittersweet"];
const ANIME_FIGHT_TYPES = ["hand-to-hand", "elemental", "sword duel", "energy blast exchange", "tag team", "tournament arc", "street brawl", "final boss battle"];
const ANIME_POWER_TYPES = ["lightning", "fire", "shadow", "water", "time manipulation", "gravity", "void energy", "white light", "blood magic", "wind"];
const ANIME_LOCATIONS   = ["school rooftop", "crumbling city", "tournament arena", "ancient temple", "neon cyberpunk alley", "mountain summit", "flooded ruins", "space station"];
const ANIME_VILLAIN_TYPES = ["betrayed former ally", "ancient sealed god", "corrupt organization leader", "future version of the hero", "demon king", "AI overlord", "fallen mentor"];
const ANIME_EMOTIONAL_HOOKS = ["protecting a loved one at all costs", "proving everyone who doubted them wrong", "avenging a fallen mentor", "accepting a dark power to survive", "breaking a generational curse", "defying destiny", "a final goodbye before the sacrifice", "becoming a monster to save others"];

function buildRandomImagePrompt(sceneText, index, seed, brand) {
  const dir = VISUAL_DIRECTIONS[(index + seed)    % VISUAL_DIRECTIONS.length];
  const cam = CAMERA_STYLES[   (index * 3 + seed) % CAMERA_STYLES.length];
  const emo = EMOTIONAL_TONES[ (index + seed * 2) % EMOTIONAL_TONES.length];
  const brandDesc = brand ? `${brand.brandName}, a ${brand.industry} brand` : "a premium brand";
  const worldDesc = brand?.visualWorld || "modern lifestyle, clean aesthetics, authentic people";
  return `Vertical 9:16 cinematic marketing image for ${brandDesc}. Scene ${index + 1}: ${dir}. Visual world: ${worldDesc}. Emotional tone: ${emo}. Camera: ${cam}. Context: ${sceneText}. Realistic people, authentic emotion, no text on image, TikTok Reels YouTube Shorts ad format.`;
}

async function resolveProImages(scenes, { imageMode = "mixed", referenceImageUrl = "", referenceImages = [], settings, brand } = {}) {
  const seed = Math.floor(Date.now() / 1000) % 97;
  safeLog(`🎨 IMAGE MODE: ${imageMode}  RANDOM SEED: ${seed}`);

  // Build the ordered pool: caller-supplied URLs first, then scan uploads dir
  const callerUrls = referenceImages.length > 0
    ? referenceImages
    : (referenceImageUrl ? [referenceImageUrl] : []);

  const diskFiles = fs.existsSync(UPLOADS_DIR)
    ? fs.readdirSync(UPLOADS_DIR).filter((f) => /\.(jpg|jpeg|png|gif|webp)$/i.test(f))
    : [];

  // Unified pool of concrete image URLs for reference/mixed fallback use
  const refPool = callerUrls.length > 0
    ? callerUrls
    : diskFiles.map((f) => `http://localhost:${PORT}/uploads/${f}`);

  safeLog(`📦 Reference pool: ${refPool.length} image(s) (caller: ${callerUrls.length}, disk: ${diskFiles.length})`);

  const canOpenAI = settings.imageProvider === "openai" && !!settings.openaiApiKey;
  const images = [];

  for (let i = 0; i < scenes.length; i++) {
    const text = sceneToText(scenes[i]);
    const useVariedPrompt = imageMode === "random" || (imageMode === "mixed" && i % 2 !== 0);
    const prompt = useVariedPrompt
      ? buildRandomImagePrompt(text, i, seed, brand)
      : buildImagePrompt(text, i, brand);

    let imageUrl = null;

    if (imageMode === "reference") {
      // rotate through pool → OpenAI → placeholder
      if (refPool.length > 0) {
        imageUrl = refPool[i % refPool.length];
      } else if (canOpenAI) {
        imageUrl = await generateOpenAIImage(prompt, i);
      }
    } else if (imageMode === "random") {
      // OpenAI first, pool only as fallback
      if (canOpenAI) imageUrl = await generateOpenAIImage(prompt, i);
      if (!imageUrl && refPool.length > 0) imageUrl = refPool[i % refPool.length];
    } else {
      // mixed: even scenes = reference pool, odd scenes = OpenAI lifestyle
      if (i % 2 === 0 && refPool.length > 0) {
        imageUrl = refPool[i % refPool.length];
      } else if (canOpenAI) {
        imageUrl = await generateOpenAIImage(prompt, i);
      }
      if (!imageUrl && refPool.length > 0) imageUrl = refPool[i % refPool.length];
    }

    const isOpenAI = !!imageUrl && imageUrl.includes("/exports/");
    const isUpload = !!imageUrl && (imageUrl.includes("/uploads/") || callerUrls.includes(imageUrl));

    if (isUpload)      safeLog(`📁 Scene ${i + 1}: reference[${i % refPool.length}] → ${path.basename(imageUrl)}`);
    else if (isOpenAI) safeLog(`✅ Scene ${i + 1}: OpenAI generated`);
    else               safeLog(`⚠️ Scene ${i + 1}: placeholder fallback`);

    images.push({
      sceneNumber: i + 1,
      text,
      scene: text,
      provider: isUpload ? "uploaded-local" : isOpenAI ? "openai" : "placeholder-safe",
      imageUrl: imageUrl || `https://placehold.co/1080x1920/020617/facc15/png?text=${encodeURIComponent((brand?.brandName || "Brand") + " Scene " + (i + 1))}`,
      prompt,
      imageMode,
      seed,
      note: isUpload  ? "Local uploaded image."
          : isOpenAI  ? "OpenAI generated image."
          :              "Placeholder — add images to server/uploads or set an OpenAI key.",
    });
  }

  return images;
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

function buildCaptionLines(rawText, maxCharsPerLine = 38) {
  const clean = cleanCaptionText(rawText, 300);
  const words = clean.split(/\s+/).filter(Boolean);
  const lines = [];
  let line = "";
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (test.length > maxCharsPerLine && line) {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines.slice(0, 3);
}

function escapeFfmpegText(text) {
  return String(text || "")
    .replace(/\\/g, "\\\\")
    .replace(/:/g, "\\:")
    .replace(/'/g, "\\'")
    .replace(/%/g, "\\%")
    .replace(/,/g, "\\,");
}

async function renderLocalMp4({ adData, titlePrefix = "vstack-zynkro-ad", images = [] }) {
  ensureFolders();

  const exportId = Date.now();
  const workDir = path.join(EXPORT_DIR, `render-${exportId}`);
  fs.mkdirSync(workDir, { recursive: true });

  const outputFile = `${titlePrefix}-${exportId}.mp4`;
  const outputPath = path.join(EXPORT_DIR, outputFile);
  const outputUrl = `http://localhost:${PORT}/exports/${outputFile}`;

  const brandProfile = adData?.brandProfile;
  const overlayBrandName = (brandProfile?.brandName || "Zyverion").toUpperCase();
  const overlayTagline = brandProfile?.industry
    ? `${brandProfile.industry.charAt(0).toUpperCase() + brandProfile.industry.slice(1)} brand`
    : "Premium ad created by Zyverion";
  const overlayCTA = escapeFfmpegText((brandProfile?.CTA || "Learn more today").slice(0, 48).toUpperCase());

  const rawScript = adData?.script?.length
    ? adData.script
    : adData?.scenes?.length
      ? adData.scenes.map(sceneToText)
      : [
          "Your brand. Your story.",
          "Built for the people who need it most.",
          "Real quality. Real results.",
          "Stand out from the competition.",
          "Start today."
        ];

  const script = rawScript.filter(Boolean).slice(0, 5);
  const SCENE_DUR = 6;
  const XFADE_DUR = 0.5;
  const FRAMES = SCENE_DUR * 30; // 180 frames per scene
  const totalDuration = script.length * SCENE_DUR - Math.max(0, script.length - 1) * XFADE_DUR;
  const fontFile = findFontFile();
  const fp = fontFile ? `fontfile=${fontFile.replace(/\\/g, "/")}:` : "";

  safeLog("🎬 CINEMATIC MP4 render started:", outputFile);
  safeLog(`🎞 Scenes: ${script.length}  dur/scene: ${SCENE_DUR}s  xfade: ${XFADE_DUR}s  total: ${totalDuration}s`);
  safeLog(`🔤 Font: ${fontFile || "(none — system fallback)"}`);

  // Scan uploads once
  const uploadedLocalFiles = fs.existsSync(UPLOADS_DIR)
    ? fs.readdirSync(UPLOADS_DIR).filter((f) => /\.(jpg|jpeg|png|gif|webp)$/i.test(f))
    : [];
  safeLog(`📁 uploads: [${uploadedLocalFiles.join(", ") || "none"}]  passed-in images: ${images.length}`);

  // Safe Ken Burns strings — no on/d/random math (Windows FFmpeg compatible)
  const motionStyles = [
    { label: "zoom-in A", filter: "zoompan=z='min(zoom+0.0015,1.08)':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=180:s=1080x1920:fps=30" },
    { label: "zoom-in B", filter: "zoompan=z='min(zoom+0.0012,1.06)':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=180:s=1080x1920:fps=30" },
    { label: "zoom-in C", filter: "zoompan=z='min(zoom+0.0018,1.10)':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=180:s=1080x1920:fps=30" },
    { label: "zoom-in A", filter: "zoompan=z='min(zoom+0.0015,1.08)':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=180:s=1080x1920:fps=30" },
    { label: "zoom-in B", filter: "zoompan=z='min(zoom+0.0012,1.06)':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=180:s=1080x1920:fps=30" },
  ];

  // ── Per-scene render ──────────────────────────────────────────────
  const sceneFiles = [];

  for (let i = 0; i < script.length; i++) {
    const captionLines = buildCaptionLines(script[i]);
    const sceneFile = path.join(workDir, `scene-${String(i + 1).padStart(2, "0")}.mp4`);
    sceneFiles.push(sceneFile);

    // Resolve local image (priority: passed-in images → adData scenes → referenceImages pool → adData reference → uploads fallback)
    const refImagesPool = adData?.referenceImages || [];
    const candidateUrls = [
      images[i]?.imageUrl, images[i]?.image,
      adData?.scenes?.[i]?.imageUrl, adData?.scenes?.[i]?.image,
      refImagesPool.length > 0 ? refImagesPool[i % refImagesPool.length] : null,
      adData?.referenceImageUrl, adData?.uploadedReference?.imageUrl,
    ];
    let localImagePath = candidateUrls.map(resolveLocalImagePath).find(Boolean) || null;
    if (!localImagePath && uploadedLocalFiles.length > 0) {
      const fname = uploadedLocalFiles[i % uploadedLocalFiles.length];
      const fpath = path.join(UPLOADS_DIR, fname);
      if (fs.existsSync(fpath)) localImagePath = fpath;
    }
    if (localImagePath) safeLog(`   ref pool : image ${refImagesPool.length > 0 ? (i % refImagesPool.length) + 1 : "-"} of ${refImagesPool.length || uploadedLocalFiles.length} selected for scene ${i + 1}`);

    const motion = motionStyles[i % motionStyles.length];
    safeLog(`🎞 Scene ${i + 1}/${script.length}`);
    safeLog(`   image   : ${localImagePath ? path.basename(localImagePath) : "(color background)"}`);
    safeLog(`   motion  : ${motion.label}`);
    safeLog(`   caption : [${captionLines.join(" / ")}]`);
    safeLog(`   output  : ${path.basename(sceneFile)}`);

    // Fade: first scene fades in, last scene fades out; middle scenes let xfade handle it
    const fadeIn  = i === 0                    ? `fade=t=in:st=0:d=0.5`                     : null;
    const fadeOut = i === script.length - 1    ? `fade=t=out:st=${SCENE_DUR - 0.5}:d=0.5`   : null;
    const fadeParts = [fadeIn, fadeOut].filter(Boolean);

    // Shared text overlays (both image and color paths)
    const textOverlays = [
      // ── top logo bar ──
      `drawbox=x=0:y=0:w=1080:h=200:color=black@0.58:t=fill`,
      `drawbox=x=80:y=195:w=920:h=3:color=0xfacc15@0.9:t=fill`,
      `drawtext=${fp}text='${escapeFfmpegText(overlayBrandName)}':fontcolor=yellow:fontsize=52:x=(w-text_w)/2:y=72`,
      `drawtext=${fp}text='${escapeFfmpegText(overlayTagline)}':fontcolor=0xd1d5db:fontsize=22:x=(w-text_w)/2:y=138`,
      // ── lower-third caption bar ──
      `drawbox=x=0:y=1590:w=1080:h=330:color=black@0.65:t=fill`,
      ...captionLines.map((line, idx) =>
        `drawtext=${fp}text='${escapeFfmpegText(line)}':fontcolor=white:fontsize=32:x=(w-text_w)/2:y=${1618 + idx * 52}`
      ),
      `drawtext=${fp}text='${overlayCTA}':fontcolor=yellow:fontsize=36:x=(w-text_w)/2:y=1856`,
    ];

    let ffArgs;

    if (localImagePath) {
      const vfParts = [
        `scale=1080:1920:force_original_aspect_ratio=increase`,
        `crop=1080:1920`,
        `setsar=1`,
        motion.filter,
        ...textOverlays,
        ...fadeParts,
      ];

      ffArgs = [
        "-y",
        "-loop", "1", "-framerate", "30",
        "-i", localImagePath,
        "-vf", vfParts.join(","),
        "-t", String(SCENE_DUR),
        "-c:v", "libx264", "-preset", "fast",
        "-pix_fmt", "yuv420p", "-r", "30",
        "-movflags", "+faststart",
        sceneFile,
      ];
      await runFfmpegSafe(ffArgs, `scene ${i + 1} [kenburns]`, 90000);
    } else {
      // Color background fallback
      const color = i % 2 === 0 ? "0x090914" : "0x111827";
      const vfParts = [...textOverlays, ...fadeParts];

      ffArgs = [
        "-y",
        "-f", "lavfi", "-i", `color=c=${color}:s=1080x1920:d=${SCENE_DUR}`,
        "-vf", vfParts.join(","),
        "-c:v", "libx264", "-preset", "fast",
        "-pix_fmt", "yuv420p", "-r", "30",
        "-movflags", "+faststart",
        sceneFile,
      ];
      await runFfmpegSafe(ffArgs, `scene ${i + 1} [color]`, 45000);
    }
  }

  // ── Final pass: xfade dissolve chain ────────────────────────────
  safeLog(`🔗 Final pass: xfade dissolves (${script.length} scenes → ${totalDuration}s)`);

  const finalArgs = ["-y"];
  sceneFiles.forEach((f) => finalArgs.push("-i", f));

  if (script.length === 1) {
    // Single scene — just copy
    finalArgs.push("-c", "copy", "-movflags", "+faststart", outputPath);
    await runFfmpegSafe(finalArgs, "final copy", 30000);
  } else {
    // Build xfade chain: [A][B]xfade=fade:dur:offset[xf1]; [xf1][C]xfade=...[xf2]; ...
    const xfParts = [];
    for (let i = 1; i < script.length; i++) {
      const offset = (i * (SCENE_DUR - XFADE_DUR)).toFixed(2);
      const inA  = i === 1 ? "[0:v]" : `[xf${i - 1}]`;
      const inB  = `[${i}:v]`;
      const out  = i === script.length - 1 ? "[vout]" : `[xf${i}]`;
      xfParts.push(`${inA}${inB}xfade=transition=fade:duration=${XFADE_DUR}:offset=${offset}${out}`);
    }
    safeLog("   xfade chain:", xfParts.join(" ; "));

    finalArgs.push(
      "-filter_complex", xfParts.join(";"),
      "-map", "[vout]",
      "-c:v", "libx264", "-preset", "fast",
      "-pix_fmt", "yuv420p", "-r", "30",
      "-movflags", "+faststart",
      outputPath
    );
    await runFfmpegSafe(finalArgs, "xfade dissolve pass", 180000);
  }

  safeLog(`✅ CINEMATIC MP4 complete: ${outputFile}  (${totalDuration}s)`);
  safeLog(`📂 Output path: ${outputPath}`);

  return {
    success: true,
    message: `✅ ${overlayBrandName} cinematic MP4 created — Ken Burns + xfade dissolves.`,
    downloadUrl: outputUrl,
    videoUrl: outputUrl,
    fileName: outputFile,
    filePath: outputPath,
    duration: totalDuration,
    voiceProvider: "Nova Cinematic Renderer",
    renderMode: "cinematic-kenburns-xfade",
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
  res.json({ success: true, message: "🚀 Zyverion AI Nova Brain running", backend: `http://localhost:${PORT}`, version: loadSettings().version, modules: ["Settings", "Zyverion Ad Studio", "Pro Images", "Safe Real MP4 Download", "Anime Studio AI", "Kling Render Engine", "n8n", "Analytics"] });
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
// UPLOAD REFERENCE IMAGE
// ================================

app.post("/api/upload-reference", (req, res) => {
  try {
    analytics.apiHits++;
    const { fileName, mimeType, base64 } = req.body;
    if (!base64 || !fileName) return res.status(400).json({ success: false, error: "Missing fileName or base64." });

    safeLog("📤 Upload reference image:", fileName, "type:", mimeType);
    if (!fs.existsSync(UPLOADS_DIR)) fs.mkdirSync(UPLOADS_DIR, { recursive: true });

    const ext = path.extname(fileName) || ".jpg";
    const safeName = `ref-${Date.now()}${ext}`;
    const filePath = path.join(UPLOADS_DIR, safeName);

    const b64data = base64.includes(",") ? base64.split(",")[1] : base64;
    fs.writeFileSync(filePath, Buffer.from(b64data, "base64"));

    const imageUrl = `http://localhost:${PORT}/uploads/${safeName}`;
    safeLog("✅ Reference image saved:", filePath);
    safeLog("🔗 Accessible at:", imageUrl);

    res.json({ success: true, imageUrl, referenceImageUrl: imageUrl, fileName: safeName, filePath });
  } catch (err) {
    analytics.errors++;
    safeLog("UPLOAD REFERENCE ERROR:", err.message);
    res.status(500).json({ success: false, error: err.message });
  }
});

app.post("/api/upload-references", (req, res) => {
  try {
    analytics.apiHits++;
    const { files } = req.body; // [{ fileName, mimeType, base64 }, ...]
    if (!Array.isArray(files) || files.length === 0)
      return res.status(400).json({ success: false, error: "Missing files array." });
    if (!fs.existsSync(UPLOADS_DIR)) fs.mkdirSync(UPLOADS_DIR, { recursive: true });

    safeLog(`📤 Uploading ${files.length} reference image(s)`);
    const uploaded = [];
    for (const file of files) {
      const { fileName, base64 } = file;
      if (!base64 || !fileName) continue;
      const ext = path.extname(fileName) || ".jpg";
      const safeName = `ref-${Date.now()}-${Math.random().toString(36).slice(2, 7)}${ext}`;
      const filePath = path.join(UPLOADS_DIR, safeName);
      const b64data = base64.includes(",") ? base64.split(",")[1] : base64;
      fs.writeFileSync(filePath, Buffer.from(b64data, "base64"));
      const imageUrl = `http://localhost:${PORT}/uploads/${safeName}`;
      safeLog(`  ✅ Saved: ${safeName}`);
      uploaded.push({ imageUrl, fileName: safeName, filePath });
    }
    safeLog(`📦 Total uploaded: ${uploaded.length}`);
    res.json({ success: true, images: uploaded, imageUrls: uploaded.map((u) => u.imageUrl) });
  } catch (err) {
    analytics.errors++;
    safeLog("UPLOAD REFERENCES ERROR:", err.message);
    res.status(500).json({ success: false, error: err.message });
  }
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

    const brand = detectBrand(idea);
    const adOptions = buildAdOptions(idea, brand);
    const selected = adOptions.find((option) => option.id === optionId) || pick(adOptions);
    const scenes = buildScenes(selected.script);

    const captions = selected.script.map((line, index) => ({
      sceneNumber: index + 1,
      caption: line,
      onScreenText: line.length > 70 ? `${line.slice(0, 67)}...` : line
    }));

    analytics.adsCreated++;

    res.json({
      success: true,
      idea,
      brand: brand.brandName,
      brandProfile: brand,
      selectedOption: selected,
      adOptions,
      script: selected.script,
      scenes,
      captions,
      hashtags: brand.hashtags,
      cta: brand.CTA
    });
  } catch (err) {
    analytics.errors++;
    res.status(500).json({ success: false, error: err.message });
  }
}

app.post("/api/pro/full-ad", async (req, res) => {
  try {
    analytics.apiHits++;
    const { idea, optionId, referenceImageUrl, referenceImages = [], imageMode = "mixed" } = req.body;
    if (!idea) return res.status(400).json({ success: false, error: "Missing idea." });

    safeLog("🚀 FULL PACKAGE START");
    const settings = loadSettings();

    // Step 1 — detect brand + build ad options
    const brand = detectBrand(idea);
    const adOptions = buildAdOptions(idea, brand);
    const selected = adOptions.find((o) => o.id === optionId) || pick(adOptions);
    safeLog("📋 Brand:", brand.brandName, "| Industry:", brand.industry);
    safeLog("📋 Selected campaign:", selected.id, "—", selected.title);
    safeLog(`🖼️ Reference images received: ${referenceImages.length}`);

    const scenes = buildScenes(selected.script);
    const adData = {
      idea,
      brand: brand.brandName,
      brandProfile: brand,
      selectedOption: selected,
      adOptions,
      script: selected.script,
      scenes,
      referenceImages,
      referenceImageUrl: referenceImageUrl || referenceImages[0] || "",
      uploadedReference: referenceImages.length > 0 ? { imageUrl: referenceImages[0] } : (referenceImageUrl ? { imageUrl: referenceImageUrl } : null),
    };

    // Step 2 — resolve images via shared helper (supports reference | random | mixed)
    const proImages = await resolveProImages(scenes, { imageMode, referenceImageUrl, referenceImages, settings, brand });
    safeLog(`🎬 Images passed to renderer: ${proImages.map((img) => img.provider).join(", ")}`);

    // Step 3 — same as /api/pro/generate-video-clips
    const proVideoClips = scenes.map((scene, index) => ({
      sceneNumber: index + 1,
      text: sceneToText(scene),
      duration: 6,
      videoPrompt: buildVideoPrompt(sceneToText(scene), index, brand),
      provider: settings.videoProvider || "local-mp4",
      status: "ready",
    }));

    // Step 4 — same as /api/render-pro-video: pass images explicitly
    const finalVideo = await renderLocalMp4({
      adData,
      titlePrefix: "zyverion-full-ad",
      images: proImages,
    });
    analytics.videosRendered++;
    safeLog(`📂 Final MP4: ${finalVideo.filePath}`);

    res.json({
      success: true,
      message: `🚀 Full ${brand.brandName} ad package created with downloadable MP4.`,
      adData,
      finalVideo,
      proImages,
      proVideoClips,
    });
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
    const brand = adData.brandProfile || detectBrand(adData.idea || "");

    const videoPlan = {
      exportId,
      brand: brand.brandName,
      brandProfile: brand,
      title: adData.idea || `${brand.brandName} Ad`,
      selectedOption: adData.selectedOption || null,
      format: "vertical",
      size: "1080x1920",
      duration: "30 seconds",
      script: adData.script || [],
      scenes: scenes.map((scene, index) => ({ ...scene, imagePrompt: buildImagePrompt(sceneToText(scene), index, brand), videoPrompt: buildVideoPrompt(sceneToText(scene), index, brand) })),
      captions: adData.captions || [],
      hashtags: adData.hashtags || brand.hashtags,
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
    const { adData, imageMode = "mixed", referenceImageUrl = "", referenceImages = [] } = req.body;
    if (!adData) return res.status(400).json({ success: false, error: "Missing adData." });

    const settings = loadSettings();
    const scenes = adData.scenes?.length ? adData.scenes : buildScenes(adData.script || []);
    const brand = adData.brandProfile || detectBrand(adData.idea || "");
    const mergedRefs = referenceImages.length > 0 ? referenceImages : (adData.referenceImages || []);
    safeLog(`🖼️ Pro images: ${scenes.length} scenes  imageMode: ${imageMode}  refs: ${mergedRefs.length}  brand: ${brand.brandName}`);

    const images = await resolveProImages(scenes, {
      imageMode,
      referenceImageUrl: referenceImageUrl || adData.referenceImageUrl || "",
      referenceImages: mergedRefs,
      settings,
      brand,
    });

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
      return { sceneNumber: index + 1, text, scene: text, provider: "placeholder-safe", imageUrl: `https://placehold.co/1080x1920/020617/facc15/png?text=Scene+${index + 1}`, prompt: buildImagePrompt(text, index, null), note: "Fallback placeholder image." };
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
    const brand = adData.brandProfile || detectBrand(adData.idea || "");
    const clips = scenes.map((scene, index) => {
      const text = sceneToText(scene);
      return { sceneNumber: index + 1, text, duration: scene.duration || 6, videoPrompt: buildVideoPrompt(text, index, brand), provider: loadSettings().videoProvider || "local-mp4", status: "ready" };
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
      scenes: req.body.images?.map((img) => ({ text: img.text || img.scene || img.prompt || "Ad scene", duration: 6 })) || []
    };

    const images = req.body.images || [];
    safeLog(`🎬 render-pro-video: ${images.length} image(s) passed, adData.script: ${(req.body.adData || fallbackAdData)?.script?.length || 0} lines`);
    images.forEach((img, idx) => safeLog(`  img[${idx}]: ${img?.imageUrl || "no url"}`));
    const result = await renderLocalMp4({ adData: req.body.adData || fallbackAdData, titlePrefix: "zynkro-pro-ad", images });
    analytics.videosRendered++;
    res.json({ ...result, message: "🔥 Pro MP4 video ad created and ready to download." });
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
    const response = await openai.chat.completions.create({ model: "gpt-4o-mini", messages: [{ role: "system", content: "You are Nova Brain inside Zyverion." }, { role: "user", content: prompt }], temperature: 0.9 });
    res.json({ success: true, result: response.choices[0].message.content });
  } catch (err) {
    analytics.errors++;
    res.status(500).json({ success: false, error: err.message });
  }
});

app.post("/api/anime-studio", async (req, res) => {
  try {
    analytics.apiHits++;
    const { idea, animeType, animeStyle, characterRefs, projectId } = req.body;
    if (!idea) return res.status(400).json({ success: false, error: "Missing anime idea." });

    const charContext = Array.isArray(characterRefs) && characterRefs.length
      ? `Character references: ${characterRefs.join(" | ")}`
      : "";

    const fallbackPackage = {
      title: "Nova Strike",
      logline: idea,
      episodeConcept: `A ${animeType || "Fight Scene"} episode. ${idea}`,
      script: [
        "The scene opens with an ominous silence.",
        "The hero senses danger — the enemy appears.",
        "Power awakens. The ground shakes.",
        "The clash begins. Speed lines. Impact frames.",
        "The dust clears. A cliffhanger ending."
      ],
      scenes: [
        { sceneNumber: 1, description: "Opening cinematic shot", action: "Pan across the landscape", cameraAngle: "wide establishing shot", lighting: "golden hour" },
        { sceneNumber: 2, description: "Hero senses danger", action: "Close-up of widening eyes", cameraAngle: "extreme close-up", lighting: "high contrast" },
        { sceneNumber: 3, description: "Power awakens", action: "Energy explosion surrounds the hero", cameraAngle: "low angle looking up", lighting: "glowing energy light" },
        { sceneNumber: 4, description: "Main clash begins", action: "Speed lines and impact frames", cameraAngle: "dynamic action tracking", lighting: "dramatic side lighting" },
        { sceneNumber: 5, description: "Aftermath and cliffhanger", action: "Hero stands alone, enemy escapes", cameraAngle: "silhouette shot", lighting: "sunset backlight" }
      ],
      captions: ["The silence before the storm.", "Eyes that see through darkness.", "This power was always yours.", "No holding back now.", "This is not over yet."],
      imagePrompts: Array.from({ length: 5 }, (_, i) => `Vertical 9:16 anime keyframe. Style: ${animeStyle || "modern cinematic shonen anime"}. Scene ${i + 1}: ${idea}. ${charContext} Dramatic lighting, glowing energy, sharp line art. No text.`),
      videoPrompts: Array.from({ length: 5 }, (_, i) => `Vertical 9:16 cinematic anime video clip. Style: ${animeStyle || "modern cinematic shonen anime"}. Scene ${i + 1}: ${idea}. ${charContext} Full animation, dynamic camera, speed lines, smooth motion. TikTok Shorts ready.`),
      musicVibe: "epic orchestral with taiko drums and electric guitar",
      soundEffects: ["impact hit", "energy surge", "dramatic bass drop", "wind whoosh", "shatter glass"]
    };

    let parsed = null;
    let rawResult = "";
    try {
      const openai = getOpenAIClient();
      const response = await openai.chat.completions.create({
        model: "gpt-4o-mini",
        messages: [
          {
            role: "system",
            content: "You are Anime Studio AI. Create cinematic 30-second anime packages for TikTok, Reels, and Shorts. Return ONLY valid JSON — no markdown, no extra text."
          },
          {
            role: "user",
            content: `Create a full 30-second anime clip package in JSON format. Anime Type: ${animeType || "Fight Scene"}. Anime Style: ${animeStyle || "modern cinematic shonen anime"}. Idea: ${idea}. ${charContext} Return JSON with exactly these fields: title (string), logline (string), episodeConcept (string), script (array of 5 strings), scenes (array of 5 objects each with sceneNumber number, description string, action string, cameraAngle string, lighting string), captions (array of 5 strings), imagePrompts (array of 5 vertical 9:16 anime keyframe prompt strings each including the character refs if provided), videoPrompts (array of 5 vertical 9:16 cinematic anime video prompt strings), musicVibe (string), soundEffects (array of 3-5 strings).`
          }
        ],
        temperature: 0.9,
        response_format: { type: "json_object" }
      });
      rawResult = response.choices[0].message.content;
      parsed = JSON.parse(rawResult);
    } catch (gptErr) {
      safeLog("ANIME STUDIO GPT ERROR:", gptErr.message);
      parsed = fallbackPackage;
      rawResult = JSON.stringify(fallbackPackage, null, 2);
    }

    // Ensure all required arrays exist and have 5 entries
    const pkg = {
      title: parsed.title || fallbackPackage.title,
      logline: parsed.logline || fallbackPackage.logline,
      episodeConcept: parsed.episodeConcept || fallbackPackage.episodeConcept,
      script: (parsed.script || fallbackPackage.script).slice(0, 5),
      scenes: (parsed.scenes || fallbackPackage.scenes).slice(0, 5),
      captions: (parsed.captions || fallbackPackage.captions).slice(0, 5),
      imagePrompts: (parsed.imagePrompts || fallbackPackage.imagePrompts).slice(0, 5),
      videoPrompts: (parsed.videoPrompts || fallbackPackage.videoPrompts).slice(0, 5),
      musicVibe: parsed.musicVibe || fallbackPackage.musicVibe,
      soundEffects: parsed.soundEffects || fallbackPackage.soundEffects,
    };

    analytics.animeGenerations++;
    res.json({ success: true, result: rawResult, ...pkg });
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

app.post("/api/anime/generate-images", async (req, res) => {
  try {
    analytics.apiHits++;
    const { scenes, animeStyle, characterRefs, visualStylePrompt } = req.body;
    if (!scenes || !scenes.length) return res.status(400).json({ success: false, error: "Missing scenes." });

    const settings = loadSettings();
    const charContext = Array.isArray(characterRefs) && characterRefs.length
      ? characterRefs.join(" | ")
      : "";
    const styleBase = animeStyle || "modern cinematic shonen anime";
    const vsPrompt = visualStylePrompt || "";

    const uploadedFiles = fs.existsSync(UPLOADS_DIR)
      ? fs.readdirSync(UPLOADS_DIR).filter((f) => /\.(jpg|jpeg|png|gif|webp)$/i.test(f))
      : [];
    const canOpenAI = settings.imageProvider === "openai" && !!settings.openaiApiKey;
    safeLog(`🎌 anime/generate-images: ${scenes.length} scenes  canOpenAI: ${canOpenAI}  charRefs: ${charContext ? "yes" : "no"}`);

    const images = [];
    for (let i = 0; i < scenes.length; i++) {
      const raw = sceneToText(scenes[i]);
      const prompt = scenes[i]?.imagePrompt || `Vertical 9:16 anime keyframe. Style: ${styleBase}. ${vsPrompt ? vsPrompt + "." : ""} Scene: ${raw}. ${charContext ? "Characters: " + charContext + "." : ""} Detailed anime art, dramatic lighting, dynamic pose, glowing energy effects, cinematic composition. No text on image.`;
      let imageUrl = null;

      // Priority: OpenAI first → uploads fallback → placeholder
      if (canOpenAI) {
        imageUrl = await generateOpenAIImage(prompt, i);
        safeLog(`🤖 Anime scene ${i + 1}: OpenAI → ${imageUrl ? "OK" : "FAILED"}`);
      }
      if (!imageUrl && uploadedFiles.length > 0) {
        const fname = uploadedFiles[i % uploadedFiles.length];
        imageUrl = `http://localhost:${PORT}/uploads/${fname}`;
        safeLog(`📁 Anime scene ${i + 1}: uploads fallback → ${fname}`);
      }

      const isOpenAI  = !!imageUrl && imageUrl.includes("/exports/");
      const isUpload  = !!imageUrl && imageUrl.includes("/uploads/");
      images.push({
        sceneNumber: i + 1,
        text: raw,
        imageUrl: imageUrl || `https://placehold.co/1080x1920/020617/38bdf8/png?text=Anime+Scene+${i + 1}`,
        prompt,
        provider: isOpenAI ? "openai" : isUpload ? "uploaded-local" : "placeholder",
      });
    }

    analytics.proImagesCreated += images.length;
    res.json({ success: true, images });
  } catch (err) {
    analytics.errors++;
    safeLog("ANIME GENERATE IMAGES ERROR:", err.message);
    res.status(500).json({ success: false, error: err.message });
  }
});

// ================================
// ANIME PROJECTS + NEW ROUTES
// ================================

app.post("/api/anime/random-prompt", (req, res) => {
  try {
    analytics.apiHits++;
    const g   = req.body.genre        || pick(ANIME_GENRES);
    const m   = req.body.mood         || pick(ANIME_MOODS);
    const ft  = req.body.fightType    || pick(ANIME_FIGHT_TYPES);
    const pt  = req.body.powerType    || pick(ANIME_POWER_TYPES);
    const loc = req.body.location     || pick(ANIME_LOCATIONS);
    const vt  = req.body.villainType  || pick(ANIME_VILLAIN_TYPES);
    const eh  = req.body.emotionalHook || pick(ANIME_EMOTIONAL_HOOKS);

    const idea = `A ${m} ${g} scene. A hero with ${pt} powers confronts a ${vt} in ${loc}. The battle is a ${ft}. The emotional core: ${eh}.`;
    res.json({ success: true, idea, params: { genre: g, mood: m, fightType: ft, powerType: pt, location: loc, villainType: vt, emotionalHook: eh } });
  } catch (err) {
    analytics.errors++;
    res.status(500).json({ success: false, error: err.message });
  }
});

app.get("/api/anime/projects", (req, res) => {
  try {
    analytics.apiHits++;
    res.json({ success: true, projects: loadAnimeProjects() });
  } catch (err) {
    analytics.errors++;
    res.status(500).json({ success: false, error: err.message });
  }
});

app.post("/api/anime/projects", (req, res) => {
  try {
    analytics.apiHits++;
    const { title, animeStyle, genre, worldDescription, mainCharacters, visualStylePrompt } = req.body;
    if (!title) return res.status(400).json({ success: false, error: "Missing title." });

    const projects = loadAnimeProjects();
    const now = new Date().toISOString();
    const chars = mainCharacters || [];
    const project = {
      id: `anime-${Date.now()}`,
      title,
      animeStyle: animeStyle || "modern cinematic shonen anime",
      genre: genre || "shonen",
      worldDescription: worldDescription || "",
      mainCharacters: chars,
      characterReferencePrompts: chars.map((c) => c.referencePrompt).filter(Boolean),
      visualStylePrompt: visualStylePrompt || "",
      episodes: [],
      createdAt: now,
      updatedAt: now,
    };
    projects.push(project);
    saveAnimeProjects(projects);
    safeLog(`📁 Anime project created: ${project.id} "${title}"`);
    res.json({ success: true, project });
  } catch (err) {
    analytics.errors++;
    res.status(500).json({ success: false, error: err.message });
  }
});

app.get("/api/anime/projects/:id", (req, res) => {
  try {
    analytics.apiHits++;
    const project = loadAnimeProjects().find((p) => p.id === req.params.id);
    if (!project) return res.status(404).json({ success: false, error: "Project not found." });
    res.json({ success: true, project });
  } catch (err) {
    analytics.errors++;
    res.status(500).json({ success: false, error: err.message });
  }
});

app.delete("/api/anime/projects/:id", (req, res) => {
  try {
    analytics.apiHits++;
    const all = loadAnimeProjects();
    const filtered = all.filter((p) => p.id !== req.params.id);
    if (filtered.length === all.length) return res.status(404).json({ success: false, error: "Project not found." });
    saveAnimeProjects(filtered);
    res.json({ success: true, message: "Project deleted." });
  } catch (err) {
    analytics.errors++;
    res.status(500).json({ success: false, error: err.message });
  }
});

app.post("/api/anime/project/:id/add-episode", async (req, res) => {
  try {
    analytics.apiHits++;
    const all = loadAnimeProjects();
    const idx = all.findIndex((p) => p.id === req.params.id);
    if (idx === -1) return res.status(404).json({ success: false, error: "Project not found." });

    const project = all[idx];
    const { idea, animeType } = req.body;
    if (!idea) return res.status(400).json({ success: false, error: "Missing episode idea." });

    const charContext = project.characterReferencePrompts.join(" | ");
    const epNum = project.episodes.length + 1;

    let epData = null;
    try {
      const openai = getOpenAIClient();
      const response = await openai.chat.completions.create({
        model: "gpt-4o-mini",
        messages: [
          { role: "system", content: "You are Anime Studio AI. Create a new episode for an ongoing anime series. Keep characters consistent. Return ONLY valid JSON." },
          { role: "user", content: `Series: "${project.title}". Style: ${project.animeStyle}. World: ${project.worldDescription || "anime universe"}. Characters: ${charContext || "original characters"}. New episode ${epNum} idea: ${idea}. Type: ${animeType || "Fight Scene"}. Return JSON with: title, logline, script (5 strings), scenes (5 objects: sceneNumber, description, action, cameraAngle, lighting), imagePrompts (5 strings, each including character refs and style), videoPrompts (5 strings), musicVibe, soundEffects (array).` }
        ],
        temperature: 0.9,
        response_format: { type: "json_object" }
      });
      epData = JSON.parse(response.choices[0].message.content);
    } catch {
      epData = {
        title: `${project.title} — Episode ${epNum}`,
        logline: idea,
        script: Array.from({ length: 5 }, (_, i) => `Scene ${i + 1}: ${idea}`),
        scenes: Array.from({ length: 5 }, (_, i) => ({ sceneNumber: i + 1, description: idea, action: "cinematic action", cameraAngle: "dynamic", lighting: "dramatic" })),
        imagePrompts: Array.from({ length: 5 }, (_, i) => `Vertical 9:16 anime keyframe. Style: ${project.animeStyle}. Scene ${i + 1}: ${idea}. ${charContext}`),
        videoPrompts: Array.from({ length: 5 }, (_, i) => `Vertical 9:16 anime video. Style: ${project.animeStyle}. Scene ${i + 1}: ${idea}. ${charContext}`),
        musicVibe: "epic orchestral",
        soundEffects: ["impact", "energy surge", "dramatic hit"],
      };
    }

    const episode = { episodeNumber: epNum, idea, animeType: animeType || "Fight Scene", ...epData, createdAt: new Date().toISOString() };
    all[idx].episodes.push(episode);
    all[idx].updatedAt = new Date().toISOString();
    saveAnimeProjects(all);

    res.json({ success: true, episode, project: all[idx] });
  } catch (err) {
    analytics.errors++;
    safeLog("ADD EPISODE ERROR:", err.message);
    res.status(500).json({ success: false, error: err.message });
  }
});

app.post("/api/anime/render-video", async (req, res) => {
  try {
    analytics.apiHits++;
    const { scenes, title, images } = req.body;
    if (!scenes || !scenes.length) return res.status(400).json({ success: false, error: "Missing scenes." });

    const adData = {
      script: scenes.map((s) => sceneToText(s)),
      brandProfile: {
        brandName: (title || "ANIME STUDIO").toUpperCase(),
        industry: "anime",
        CTA: "Stream Now",
      },
    };

    const result = await renderLocalMp4({ adData, titlePrefix: "anime", images: images || [] });
    analytics.videosRendered++;
    res.json({ ...result, message: "🎌 Anime MP4 rendered successfully." });
  } catch (err) {
    analytics.errors++;
    safeLog("ANIME RENDER VIDEO ERROR:", err.message);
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
// ZYVERION COMMERCIAL ENGINE
// ================================

function downloadVideoFile(url, destPath) {
  return new Promise((resolve, reject) => {
    const protocol = url.startsWith("https") ? require("https") : require("http");
    const file = fs.createWriteStream(destPath);
    const req = protocol.get(url, (response) => {
      if (response.statusCode !== 200) {
        file.close();
        fs.unlink(destPath, () => {});
        reject(new Error(`Download failed: HTTP ${response.statusCode} for ${path.basename(url)}`));
        return;
      }
      response.pipe(file);
      file.on("finish", () => { file.close(); resolve(); });
      file.on("error", (err) => { file.close(); fs.unlink(destPath, () => {}); reject(err); });
    });
    req.on("error", (err) => { file.close(); fs.unlink(destPath, () => {}); reject(err); });
  });
}

async function pollKlingUntilDone(taskId, maxWaitMs = 300000) {
  const deadline = Date.now() + maxWaitMs;
  while (Date.now() < deadline) {
    const result = await checkKlingStatus(taskId);
    if (result.videoUrl) return result;
    const st = (result.status || "").toLowerCase();
    if (st === "failed" || st === "error") {
      throw new Error(`Kling job failed: ${result.data?.message || result.error || "unknown"}`);
    }
    await new Promise((r) => setTimeout(r, 10000));
  }
  throw new Error(`Kling job ${taskId} timed out after ${maxWaitMs / 1000}s`);
}

async function stitchLocalClips({ clips, adData, workDir, outputPath }) {
  const brandProfile = adData?.brandProfile;
  const overlayBrandName = (brandProfile?.brandName || "Zyverion").toUpperCase();
  const overlayCTA = escapeFfmpegText((brandProfile?.CTA || "Learn more today").slice(0, 48).toUpperCase());
  const fontFile = findFontFile();
  const fp = fontFile ? `fontfile=${fontFile.replace(/\\/g, "/")}:` : "";

  const overlaidPaths = [];
  for (let i = 0; i < clips.length; i++) {
    const { localPath, caption } = clips[i];
    const outPath = path.join(workDir, `overlaid-${String(i + 1).padStart(2, "0")}.mp4`);
    const captionLines = buildCaptionLines(caption || "");

    const vfParts = [
      `drawbox=x=0:y=0:w=1080:h=200:color=black@0.58:t=fill`,
      `drawbox=x=80:y=195:w=920:h=3:color=0xfacc15@0.9:t=fill`,
      `drawtext=${fp}text='${escapeFfmpegText(overlayBrandName)}':fontcolor=yellow:fontsize=52:x=(w-text_w)/2:y=72`,
      `drawbox=x=0:y=1590:w=1080:h=330:color=black@0.65:t=fill`,
      ...captionLines.map((line, idx) =>
        `drawtext=${fp}text='${escapeFfmpegText(line)}':fontcolor=white:fontsize=32:x=(w-text_w)/2:y=${1618 + idx * 52}`
      ),
      `drawtext=${fp}text='${overlayCTA}':fontcolor=yellow:fontsize=36:x=(w-text_w)/2:y=1856`,
    ];

    await runFfmpegSafe([
      "-y", "-i", localPath,
      "-vf", vfParts.join(","),
      "-c:v", "libx264", "-preset", "fast", "-pix_fmt", "yuv420p", "-movflags", "+faststart",
      outPath,
    ], `overlay scene ${i + 1}`, 120000);
    overlaidPaths.push(outPath);
  }

  if (overlaidPaths.length === 1) {
    await runFfmpegSafe(
      ["-y", "-i", overlaidPaths[0], "-c", "copy", "-movflags", "+faststart", outputPath],
      "final copy", 30000
    );
  } else {
    const listPath = path.join(workDir, "concat-list.txt");
    fs.writeFileSync(listPath, overlaidPaths.map((p) => `file '${p.replace(/\\/g, "/")}'`).join("\n"));
    await runFfmpegSafe(
      ["-y", "-f", "concat", "-safe", "0", "-i", listPath, "-c", "copy", "-movflags", "+faststart", outputPath],
      "concat stitch", 120000
    );
  }
}

// POST /api/zyverion/render-commercial
app.post("/api/zyverion/render-commercial", async (req, res) => {
  try {
    analytics.apiHits++;
    const { adData, images = [], renderMode = "slideshow" } = req.body;
    if (!adData) return res.status(400).json({ success: false, error: "Missing adData." });

    safeLog(`🎬 zyverion/render-commercial: mode=${renderMode}`);

    if (renderMode === "slideshow" || renderMode === "cinematic-motion") {
      const result = await renderLocalMp4({ adData, titlePrefix: "zyverion-commercial", images });
      analytics.videosRendered++;
      return res.json({ ...result, renderMode });
    }

    if (renderMode === "kling-motion") {
      const settings = loadSettings();
      const brand = adData.brandProfile || detectBrand(adData.idea || "");
      const scenes = adData.scenes?.length ? adData.scenes : buildScenes(adData.script || []);
      const exportId = Date.now();
      const workDir = path.join(EXPORT_DIR, `render-${exportId}`);
      fs.mkdirSync(workDir, { recursive: true });

      const sceneStatuses = scenes.map((s, i) => ({
        sceneNumber: i + 1,
        text: sceneToText(s),
        status: "pending",
        imageUrl: null,
        taskId: null,
        videoUrl: null,
        localPath: null,
        error: null,
      }));

      const saveStatus = () =>
        fs.writeFileSync(
          path.join(workDir, "render-status.json"),
          JSON.stringify({ exportId, renderMode, sceneStatuses, updatedAt: new Date().toISOString() }, null, 2)
        );
      saveStatus();

      // Step 1 — resolve images (passed-in → OpenAI generate → none)
      const canOpenAI = settings.imageProvider === "openai" && !!settings.openaiApiKey;
      for (let i = 0; i < scenes.length; i++) {
        const passedUrl = images[i]?.imageUrl || images[i]?.image || "";
        const local = resolveLocalImagePath(passedUrl);
        if (local) {
          sceneStatuses[i].imageUrl = `http://localhost:${PORT}/uploads/${path.basename(local)}`;
        } else if (passedUrl) {
          sceneStatuses[i].imageUrl = passedUrl;
        } else if (canOpenAI) {
          sceneStatuses[i].status = "generating-image";
          saveStatus();
          const generated = await generateOpenAIImage(buildImagePrompt(sceneStatuses[i].text, i, brand), i);
          sceneStatuses[i].imageUrl = generated || null;
        }
        sceneStatuses[i].status = sceneStatuses[i].imageUrl ? "image-ready" : "no-image";
        saveStatus();
        safeLog(`🖼 Scene ${i + 1}: ${sceneStatuses[i].status} — ${sceneStatuses[i].imageUrl || "no image"}`);
      }

      // Step 2 — submit Kling jobs
      for (let i = 0; i < scenes.length; i++) {
        sceneStatuses[i].status = "generating-motion";
        saveStatus();
        const prompt = `Cinematic vertical 9:16 commercial video. Brand: ${brand.brandName}. Scene: ${sceneStatuses[i].text}. Smooth camera movement, professional lighting, premium feel.`;
        const job = await submitKlingJob({
          prompt,
          imageUrl: sceneStatuses[i].imageUrl || "",
          duration: 5,
          aspectRatio: "9:16",
          quality: settings.klingQuality || "720p",
          mode: sceneStatuses[i].imageUrl ? "image-to-video" : "text-to-video",
        });
        sceneStatuses[i].taskId = job.taskId || null;
        if (!job.success || !job.taskId) {
          sceneStatuses[i].status = "kling-failed";
          sceneStatuses[i].error = job.message || job.error || "Kling submission failed";
        }
        saveStatus();
        safeLog(`🚀 Scene ${i + 1}: Kling job ${sceneStatuses[i].taskId || "none"} — ${sceneStatuses[i].status}`);
      }

      const submittedScenes = sceneStatuses.filter((s) => s.taskId);
      if (!submittedScenes.length) {
        safeLog("⚠️ No Kling jobs submitted — falling back to cinematic-motion");
        const result = await renderLocalMp4({ adData, titlePrefix: "zyverion-commercial", images });
        analytics.videosRendered++;
        return res.json({ ...result, renderMode: "slideshow-fallback", fallbackReason: sceneStatuses[0]?.error || "Kling credentials missing or all submissions failed.", sceneStatuses });
      }

      // Step 3 — poll all jobs concurrently
      await Promise.allSettled(
        submittedScenes.map(async (s) => {
          try {
            const done = await pollKlingUntilDone(s.taskId, 300000);
            s.videoUrl = done.videoUrl || null;
            s.status = s.videoUrl ? "downloading" : "kling-no-video";
          } catch (err) {
            s.status = "poll-failed";
            s.error = err.message;
          }
          saveStatus();
          safeLog(`🎞 Scene ${s.sceneNumber}: ${s.status} — ${s.videoUrl || s.error || "no url"}`);
        })
      );

      // Step 4 — download clips
      const readyClips = [];
      for (let i = 0; i < sceneStatuses.length; i++) {
        const s = sceneStatuses[i];
        if (!s.videoUrl) continue;
        const clipPath = path.join(workDir, `kling-scene-${String(i + 1).padStart(2, "0")}.mp4`);
        try {
          await downloadVideoFile(s.videoUrl, clipPath);
          s.localPath = clipPath;
          s.status = "downloaded";
          readyClips.push({ localPath: clipPath, caption: s.text });
        } catch (err) {
          s.status = "download-failed";
          s.error = err.message;
        }
        saveStatus();
      }

      if (!readyClips.length) {
        safeLog("⚠️ No clips downloaded — falling back to slideshow");
        const result = await renderLocalMp4({ adData, titlePrefix: "zyverion-commercial", images });
        analytics.videosRendered++;
        return res.json({ ...result, renderMode: "slideshow-fallback", fallbackReason: "No Kling clips available for download.", sceneStatuses });
      }

      // Step 5 — add overlays + stitch
      for (const s of sceneStatuses) if (s.status === "downloaded") s.status = "stitching";
      saveStatus();

      const outputFile = `zyverion-commercial-${exportId}.mp4`;
      const outputPath = path.join(EXPORT_DIR, outputFile);
      await stitchLocalClips({ clips: readyClips, adData, workDir, outputPath });

      for (const s of sceneStatuses) if (s.status === "stitching") s.status = "completed";
      saveStatus();

      analytics.videosRendered++;
      const outputUrl = `http://localhost:${PORT}/exports/${outputFile}`;
      safeLog(`✅ Kling commercial complete: ${outputFile} — ${readyClips.length}/${scenes.length} clips`);

      return res.json({
        success: true,
        renderMode: "kling-motion",
        downloadUrl: outputUrl,
        videoUrl: outputUrl,
        fileName: outputFile,
        duration: readyClips.length * 5,
        message: `✅ Zyverion commercial rendered with ${readyClips.length}/${scenes.length} Kling motion clips.`,
        voiceProvider: "Kling + FFmpeg Stitch",
        sceneStatuses,
      });
    }

    res.status(400).json({ success: false, error: `Unknown renderMode: ${renderMode}. Use slideshow, cinematic-motion, or kling-motion.` });
  } catch (err) {
    analytics.errors++;
    safeLog("RENDER COMMERCIAL ERROR:", err.message);
    res.status(500).json({ success: false, error: err.message });
  }
});

// POST /api/zyverion/render-scene-motion
app.post("/api/zyverion/render-scene-motion", async (req, res) => {
  try {
    analytics.apiHits++;
    const { scene, imageUrl, duration, prompt: customPrompt, brand } = req.body;
    const text = sceneToText(scene || {});
    if (!text && !customPrompt) return res.status(400).json({ success: false, error: "Missing scene text or prompt." });

    const brandName = brand?.brandName || "Zyverion";
    const settings = loadSettings();
    const prompt = customPrompt || `Cinematic vertical 9:16 commercial video. Brand: ${brandName}. Scene: ${text}. Smooth camera movement, professional lighting, premium brand feel.`;
    const result = await submitKlingJob({
      prompt,
      imageUrl,
      duration: duration || 5,
      aspectRatio: "9:16",
      quality: settings.klingQuality || "720p",
      mode: imageUrl ? "image-to-video" : "text-to-video",
    });

    res.json({
      ...result,
      scene: text,
      prompt,
      statusPollUrl: result.taskId ? `http://localhost:${PORT}/api/kling/status/${result.taskId}` : null,
    });
  } catch (err) {
    analytics.errors++;
    safeLog("RENDER SCENE MOTION ERROR:", err.message);
    res.status(500).json({ success: false, error: err.message });
  }
});

// POST /api/zyverion/stitch-scenes
app.post("/api/zyverion/stitch-scenes", async (req, res) => {
  try {
    analytics.apiHits++;
    const { scenes, adData } = req.body;
    if (!scenes?.length) return res.status(400).json({ success: false, error: "Missing scenes array. Each scene needs { videoUrl, caption }." });

    const exportId = Date.now();
    const workDir = path.join(EXPORT_DIR, `render-${exportId}`);
    fs.mkdirSync(workDir, { recursive: true });

    const clips = [];
    for (let i = 0; i < scenes.length; i++) {
      const { videoUrl, caption } = scenes[i];
      if (!videoUrl) { safeLog(`⚠️ stitch-scenes: scene ${i + 1} missing videoUrl — skipping`); continue; }
      const localPath = path.join(workDir, `clip-${String(i + 1).padStart(2, "0")}.mp4`);
      safeLog(`⬇ Downloading clip ${i + 1}: ${videoUrl}`);
      await downloadVideoFile(videoUrl, localPath);
      clips.push({ localPath, caption: caption || "" });
    }

    if (!clips.length) return res.status(400).json({ success: false, error: "No valid video clips to stitch." });

    const outputFile = `zyverion-stitched-${exportId}.mp4`;
    const outputPath = path.join(EXPORT_DIR, outputFile);
    await stitchLocalClips({ clips, adData: adData || {}, workDir, outputPath });

    analytics.videosRendered++;
    const outputUrl = `http://localhost:${PORT}/exports/${outputFile}`;
    safeLog(`✅ Stitch complete: ${outputFile} — ${clips.length} clip(s)`);
    res.json({ success: true, downloadUrl: outputUrl, videoUrl: outputUrl, fileName: outputFile, clipsStitched: clips.length });
  } catch (err) {
    analytics.errors++;
    safeLog("STITCH SCENES ERROR:", err.message);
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

    const response = await fetch(settings.n8nWebhookUrl, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ workflowName, source: "Zyverion AI", payload }) });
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
      "POST /api/zyverion/render-commercial",
      "POST /api/zyverion/render-scene-motion",
      "POST /api/zyverion/stitch-scenes",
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
  console.log(`🚀 Zyverion AI Nova Brain running on http://localhost:${PORT}`);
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
