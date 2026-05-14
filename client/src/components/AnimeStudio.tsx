import React, { useMemo, useState } from "react";

type AnimeType =
  | "Fight Scene"
  | "Transformation"
  | "Villain Intro"
  | "Emotional Moment"
  | "Training Montage"
  | "Trailer"
  | "Final Attack"
  | "Power Reveal";

type AnimeFramePrompt = {
  sceneNumber: number;
  text: string;
  imagePrompt: string;
  motionPrompt: string;
  imageUrl?: string;
  klingResult?: any;
};

const API_BASE = "http://localhost:5000";

const animeTypes: AnimeType[] = [
  "Fight Scene",
  "Transformation",
  "Villain Intro",
  "Emotional Moment",
  "Training Montage",
  "Trailer",
  "Final Attack",
  "Power Reveal",
];

const heroes = [
  "a street kid with blue lightning powers",
  "a quiet student with golden dragon energy",
  "a masked warrior with shadow flames",
  "two brothers with opposite angel powers",
  "a young girl with pink cosmic energy",
  "a fallen prince with solar armor",
  "a rookie fighter with soundwave punches",
  "a runaway hero with glowing wolf spirit energy",
];

const villains = [
  "a shadow demon wearing broken armor",
  "a cold villain who controls black ice",
  "a robotic warlord with glowing purple eyes",
  "a cursed samurai with red spirit flames",
  "a vampire general from another dimension",
  "a giant beast made of smoke and chains",
];

const locations = [
  "on a rooftop during a thunderstorm",
  "inside a destroyed city at midnight",
  "in a neon-lit alley while rain pours down",
  "on a floating battlefield above the clouds",
  "inside an abandoned school gym",
  "in the middle of a burning forest",
];

const powers = [
  "blue lightning exploding from their hands",
  "golden aura forming dragon wings",
  "black and red flames spiraling around them",
  "gravity bending around every punch",
  "glowing runes appearing across their arms",
  "cosmic energy tearing open the sky",
];

const emotions = [
  "rage after protecting someone they love",
  "fear turning into courage",
  "pain from a betrayal",
  "a final stand with no backup",
  "a quiet moment before unleashing power",
  "a heroic comeback after getting knocked down",
];

const cameraStyles = [
  "fast anime cuts, camera shake, impact frames",
  "slow cinematic push-in, dramatic close-ups",
  "wide battle shots, spinning camera",
  "epic trailer pacing, bass hits, flash transitions",
  "close-up facial emotion, sudden power burst, smoke reveal",
];

export default function AnimeStudio() {
  const [animeType, setAnimeType] = useState<AnimeType>("Fight Scene");
  const [idea, setIdea] = useState("");
  const [animeStyle, setAnimeStyle] = useState(
    "Modern cinematic shonen anime, glowing energy, dramatic lighting, sharp line art"
  );

  const [loading, setLoading] = useState(false);
  const [imageLoading, setImageLoading] = useState(false);
  const [klingLoading, setKlingLoading] = useState(false);
  const [fullVideoLoading, setFullVideoLoading] = useState(false);

  const [result, setResult] = useState("");
  const [frames, setFrames] = useState<AnimeFramePrompt[]>([]);
  const [selectedSceneIndex, setSelectedSceneIndex] = useState(0);

  const [status, setStatus] = useState("Ready to create.");
  const [klingOutput, setKlingOutput] = useState<any>(null);
  const [fullVideoOutput, setFullVideoOutput] = useState<any>(null);

  const quickIdeas = useMemo(
    () => [
      "A young warrior unlocks blue lightning powers and fights a shadow demon in the rain.",
      "A quiet kid reveals golden dragon energy in the schoolyard.",
      "Two brothers with opposite powers clash on a rooftop during a thunderstorm.",
      "A villain steps out of a portal and freezes the whole city with dark aura.",
    ],
    []
  );

  const selectedFrame = frames[selectedSceneIndex];

  function randomFrom(list: string[]) {
    return list[Math.floor(Math.random() * list.length)];
  }

  function generateRandomIdea() {
    const hero = randomFrom(heroes);
    const villain = randomFrom(villains);
    const location = randomFrom(locations);
    const power = randomFrom(powers);
    const emotion = randomFrom(emotions);
    const camera = randomFrom(cameraStyles);
    const type = randomFrom(animeTypes);

    const newIdea =
      type +
      ": " +
      hero +
      " faces " +
      villain +
      " " +
      location +
      ". The moment begins with " +
      emotion +
      ", then " +
      power +
      ". " +
      camera;

    setAnimeType(type);
    setIdea(newIdea);
    setStatus("Random anime idea created.");
  }

  async function safeJson(response: Response) {
    const text = await response.text();

    if (text.trim().startsWith("<!DOCTYPE")) {
      throw new Error("Backend returned HTML instead of JSON. Check backend route.");
    }

    try {
      return JSON.parse(text);
    } catch {
      throw new Error(text || "Invalid JSON response.");
    }
  }

  async function generateAnimePackage() {
    if (!idea.trim()) {
      alert("Enter an anime idea.");
      return;
    }

    setLoading(true);
    setStatus("Generating anime package...");

    try {
      const response = await fetch(`${API_BASE}/api/anime-studio`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          idea,
          animeType,
          animeStyle,
        }),
      });

      const data = await safeJson(response);

      if (!data.success && data.error) {
        throw new Error(data.error);
      }

      setResult(data.result || "Anime package created.");
      setStatus("Anime package created successfully.");
    } catch (error: any) {
      setStatus(error.message || "Backend connection failed.");
    } finally {
      setLoading(false);
    }
  }

  function generateFramePrompts() {
    if (!idea.trim()) {
      alert("Enter or generate an anime idea first.");
      return;
    }

    const starters = [
      "Scene 1 opening cinematic shot",
      "Scene 2 hero introduction and emotional close-up",
      "Scene 3 enemy reveal with dramatic power surge",
      "Scene 4 first clash with speed lines and impact frames",
      "Scene 5 transformation and energy explosion",
      "Scene 6 final attack and cliffhanger ending",
    ];

    const generatedFrames = starters.map((starter, index) => {
      const scene = starter + ": " + idea;

      return {
        sceneNumber: index + 1,
        text: scene,
        imagePrompt:
          "Vertical 9:16 anime keyframe, " +
          animeStyle +
          ". " +
          scene +
          ". Detailed anime art, dramatic lighting, glowing effects, cinematic composition.",
        motionPrompt:
          "Create a 5-second vertical 9:16 cinematic anime video clip. " +
          scene +
          ". Full character movement, cinematic camera motion, glowing energy, impact frames, speed lines, smooth anime action. TikTok, YouTube Shorts, and Instagram Reels ready.",
      };
    });

    setFrames(generatedFrames);
    setSelectedSceneIndex(0);
    setStatus("6 anime frames created for a 30-second video.");
  }

  async function generateSceneImages() {
    if (!frames.length) {
      generateFramePrompts();
      setStatus("Frames created. Click Generate Scene Images again.");
      return;
    }

    setImageLoading(true);
    setStatus("Generating scene image previews...");

    try {
      const response = await fetch(`${API_BASE}/api/generate-pro-images`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },

        body: JSON.stringify({
          scenes: frames.map((frame) => ({
            text: frame.imagePrompt,
            duration: 5,
          })),
        }),
      });

      const data = await safeJson(response);

      if (!data.success && data.error) {
        throw new Error(data.error);
      }

      const images = data.images || data.results || [];

      if (!images.length) {
        throw new Error(
          data.message ||
            "No images returned. Your server needs /api/generate-pro-images wired to OpenAI image generation."
        );
      }

      const updatedFrames = frames.map((frame, index) => ({
        ...frame,
        imageUrl:
          images[index]?.imageUrl ||
          images[index]?.url ||
          images[index]?.image ||
          "",
      }));

      setFrames(updatedFrames);
      setStatus("Scene images created. Select any scene to view it.");
    } catch (error: any) {
      setStatus(error.message || "Image generation failed.");
    } finally {
      setImageLoading(false);
    }
  }

  async function generateKlingVideoFromIdea() {
    const frame = selectedFrame;
    const prompt = frame?.motionPrompt || idea;

    if (!prompt.trim()) {
      alert("Select a scene or type an anime idea first.");
      return;
    }

    setKlingLoading(true);
    setStatus("Sending selected 5-second scene to Kling...");

    try {
      const response = await fetch(`${API_BASE}/api/kling/render`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },

        body: JSON.stringify({
          prompt,
          imageUrl: frame?.imageUrl || "",
          duration: 5,
          aspectRatio: "9:16",
        }),
      });

      const data = await safeJson(response);
      setKlingOutput(data);

      if (!data.success) {
        setStatus(data.message || data.error || "Kling returned an error.");
      } else {
        setStatus("Generate Kling Video started for selected scene.");
      }
    } catch (error: any) {
      setStatus(error.message || "Kling video failed.");
    } finally {
      setKlingLoading(false);
    }
  }

  async function generateKlingBatchFromFrames() {
    if (!frames.length) {
      generateFramePrompts();
      setStatus("Frames created. Click Generate Full 30-Second Video again.");
      return;
    }

    setFullVideoLoading(true);
    setStatus("Sending ALL 6 scenes to Kling for a 30-second video...");

    try {
      const response = await fetch(`${API_BASE}/api/kling/render-batch`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },

        body: JSON.stringify({
          scenes: frames.map((frame) => ({
            text: frame.motionPrompt,
            imageUrl: frame.imageUrl || "",
            duration: 5,
          })),
          animeStyle,
          format: "9:16",
          targetDuration: 30,
          platforms: ["TikTok", "YouTube Shorts", "Instagram Reels"],
        }),
      });

      const data = await safeJson(response);
      setFullVideoOutput(data);
      setKlingOutput(data);

      if (!data.success) {
        setStatus(data.message || data.error || "Full 30-second Kling batch failed.");
      } else {
        setStatus("Full 30-second Kling video batch created. Output is below.");
      }
    } catch (error: any) {
      setStatus(error.message || "Full 30-second video failed.");
    } finally {
      setFullVideoLoading(false);
    }
  }

  async function saveAnimePlan() {
    if (!result && frames.length === 0) {
      alert("Generate something first.");
      return;
    }

    setStatus("Saving anime plan...");

    try {
      const response = await fetch(`${API_BASE}/api/anime/export-plan`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },

        body: JSON.stringify({
          animeData: {
            title: "Anime Studio AI Clip",
            animeType,
            idea,
            animeStyle,
            result,
            frames,
            selectedSceneIndex,
            klingOutput,
            fullVideoOutput,
          },
        }),
      });

      const data = await safeJson(response);

      if (!data.success) {
        throw new Error(data.error || "Could not save anime plan.");
      }

      setStatus("Saved to exports folder.");
    } catch (error: any) {
      setStatus(error.message || "Save failed.");
    }
  }

  function copyToClipboard(text: string) {
    navigator.clipboard.writeText(text);
    setStatus("Copied to clipboard.");
  }

  return (
    <div style={styles.page}>
      <div style={styles.topBar}>
        <div>
          <p style={styles.kicker}>ANIME STUDIO AI</p>
          <h1 style={styles.title}>🎬 Cinematic Anime Engine</h1>
          <p style={styles.subtitle}>
            Generate anime ideas, select scenes, create image previews, render one selected scene,
            or send all 6 scenes for a 30-second TikTok/YouTube/Instagram-ready video.
          </p>
        </div>

        <div style={styles.statusCard}>
          <span style={styles.statusDot}></span>
          <span>{status}</span>
        </div>
      </div>

      <div style={styles.card}>
        <h2>Anime Idea</h2>

        <textarea
          value={idea}
          onChange={(e) => setIdea(e.target.value)}
          placeholder="Enter anime idea..."
          style={styles.textarea}
        />

        <label style={styles.label}>Anime Type</label>

        <select
          value={animeType}
          onChange={(e) => setAnimeType(e.target.value as AnimeType)}
          style={styles.input}
        >
          {animeTypes.map((type) => (
            <option key={type}>{type}</option>
          ))}
        </select>

        <label style={styles.label}>Anime Style</label>

        <textarea
          value={animeStyle}
          onChange={(e) => setAnimeStyle(e.target.value)}
          style={styles.textareaSmall}
        />

        <div style={styles.row}>
          <button style={styles.button} onClick={generateRandomIdea}>
            ⚡ Random Idea
          </button>

          <button style={styles.button} onClick={generateAnimePackage}>
            {loading ? "Generating..." : "🧠 Generate Package"}
          </button>

          <button style={styles.button} onClick={generateFramePrompts}>
            🖼 Generate Frames
          </button>

          <button style={styles.imageButton} onClick={generateSceneImages}>
            {imageLoading ? "Creating Images..." : "🌄 Generate Scene Images"}
          </button>

          <button style={styles.klingButton} onClick={generateKlingVideoFromIdea}>
            {klingLoading ? "Rendering..." : "🎥 Generate Kling Video"}
          </button>

          <button style={styles.fullButton} onClick={generateKlingBatchFromFrames}>
            {fullVideoLoading ? "Rendering Full Video..." : "🎬 Generate Full 30-Second Video"}
          </button>

          <button style={styles.saveButton} onClick={saveAnimePlan}>
            💾 Save Plan
          </button>
        </div>
      </div>

      <div style={styles.card}>
        <h2>⚡ Quick Ideas</h2>

        {quickIdeas.map((ideaText) => (
          <button key={ideaText} style={styles.quickButton} onClick={() => setIdea(ideaText)}>
            {ideaText}
          </button>
        ))}
      </div>

      {!!result && (
        <div style={styles.card}>
          <h2>🧠 Anime Package</h2>
          <pre style={styles.pre}>{result}</pre>
        </div>
      )}

      {frames.length > 0 && (
        <div style={styles.card}>
          <h2>🎬 Select A Scene</h2>
          <p style={styles.muted}>
            Click a scene card. Generate Kling Video sends only the selected 5-second scene.
            Generate Full 30-Second Video sends all 6 scenes.
          </p>

          <div style={styles.sceneSelectorGrid}>
            {frames.map((frame, index) => (
              <button
                key={frame.sceneNumber}
                style={{
                  ...styles.sceneSelectorButton,
                  ...(selectedSceneIndex === index ? styles.sceneSelectorActive : {}),
                }}
                onClick={() => {
                  setSelectedSceneIndex(index);
                  setStatus("Selected scene " + frame.sceneNumber + ".");
                }}
              >
                Scene {frame.sceneNumber}
              </button>
            ))}
          </div>
        </div>
      )}

      {selectedFrame && (
        <div style={styles.card}>
          <h2>✅ Selected Scene {selectedFrame.sceneNumber}</h2>

          <div style={styles.selectedPreviewLayout}>
            <div style={styles.selectedImageBox}>
              {selectedFrame.imageUrl ? (
                <img
                  src={selectedFrame.imageUrl}
                  alt={"Scene " + selectedFrame.sceneNumber}
                  style={styles.realImage}
                />
              ) : (
                <div style={styles.previewBox}>
                  <div style={styles.previewGlow}></div>

                  <div style={styles.previewContent}>
                    <span style={styles.previewIcon}>🖼️</span>
                    <p style={styles.previewTitle}>
                      Scene {selectedFrame.sceneNumber} Visual Preview
                    </p>
                    <p style={styles.previewPrompt}>{selectedFrame.imagePrompt}</p>
                  </div>
                </div>
              )}
            </div>

            <div style={styles.selectedInfo}>
              <h3>{selectedFrame.text}</h3>

              <div style={styles.promptBox}>
                <strong>🖼 Image Prompt:</strong>
                <p>{selectedFrame.imagePrompt}</p>
              </div>

              <div style={styles.promptBox}>
                <strong>🎥 Motion Prompt:</strong>
                <p>{selectedFrame.motionPrompt}</p>
              </div>

              <button style={styles.copyButton} onClick={() => copyToClipboard(selectedFrame.motionPrompt)}>
                Copy Selected Motion Prompt
              </button>
            </div>
          </div>
        </div>
      )}

      {frames.length > 0 && (
        <div style={styles.card}>
          <h2>🎬 All Anime Frames</h2>

          <div style={styles.framesGrid}>
            {frames.map((frame, index) => (
              <div
                key={frame.sceneNumber}
                style={{
                  ...styles.frameCard,
                  ...(selectedSceneIndex === index ? styles.frameCardActive : {}),
                }}
                onClick={() => setSelectedSceneIndex(index)}
              >
                <div style={styles.frameHeader}>
                  <h3>🎬 Scene {frame.sceneNumber}</h3>

                  <button
                    style={styles.copyButton}
                    onClick={(e) => {
                      e.stopPropagation();
                      copyToClipboard(frame.motionPrompt);
                    }}
                  >
                    Copy Motion
                  </button>
                </div>

                <p style={styles.sceneText}>{frame.text}</p>

                {frame.imageUrl ? (
                  <img
                    src={frame.imageUrl}
                    alt={"Scene " + frame.sceneNumber}
                    style={styles.realImage}
                  />
                ) : (
                  <div style={styles.previewBox}>
                    <div style={styles.previewGlow}></div>

                    <div style={styles.previewContent}>
                      <span style={styles.previewIcon}>🖼️</span>

                      <p style={styles.previewTitle}>
                        Scene {frame.sceneNumber} Visual Preview
                      </p>

                      <p style={styles.previewPrompt}>{frame.imagePrompt}</p>
                    </div>
                  </div>
                )}

                <div style={styles.promptBox}>
                  <strong>🖼 Image Prompt:</strong>
                  <p>{frame.imagePrompt}</p>
                </div>

                <div style={styles.promptBox}>
                  <strong>🎥 Motion Prompt:</strong>
                  <p>{frame.motionPrompt}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {!!klingOutput && (
        <div style={styles.card}>
          <h2>🎬 Kling Output</h2>
          <pre style={styles.pre}>{JSON.stringify(klingOutput, null, 2)}</pre>
        </div>
      )}

      {!!fullVideoOutput && (
        <div style={styles.card}>
          <h2>📲 Full 30-Second Video Output</h2>
          <p style={styles.muted}>
            Use the returned Kling job/task IDs or download URLs here for your TikTok,
            YouTube Shorts, and Instagram Reels workflow.
          </p>
          <pre style={styles.pre}>{JSON.stringify(fullVideoOutput, null, 2)}</pre>
        </div>
      )}
    </div>
  );
}

const styles: { [key: string]: React.CSSProperties } = {
  page: {
    width: "100%",
    color: "white",
  },

  topBar: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: 16,
    marginBottom: 20,
    flexWrap: "wrap",
  },

  kicker: {
    margin: 0,
    color: "#38bdf8",
    fontWeight: 900,
    letterSpacing: 2,
    fontSize: 12,
  },

  title: {
    fontSize: 34,
    fontWeight: 900,
    margin: "6px 0",
  },

  subtitle: {
    color: "#94a3b8",
    marginBottom: 12,
    maxWidth: 760,
  },

  statusCard: {
    display: "flex",
    alignItems: "center",
    gap: 8,
    padding: "12px 14px",
    borderRadius: 16,
    background: "rgba(14,165,233,0.12)",
    border: "1px solid rgba(56,189,248,0.25)",
    color: "#7dd3fc",
    fontWeight: 800,
  },

  statusDot: {
    width: 10,
    height: 10,
    borderRadius: "50%",
    background: "#22c55e",
    boxShadow: "0 0 12px #22c55e",
  },

  card: {
    border: "1px solid rgba(255,255,255,0.08)",
    borderRadius: 24,
    padding: 20,
    background: "rgba(255,255,255,0.04)",
    marginBottom: 20,
    boxShadow: "0 20px 80px rgba(0,0,0,0.25)",
  },

  label: {
    display: "block",
    marginBottom: 8,
    color: "#cbd5e1",
    fontWeight: 800,
  },

  textarea: {
    width: "100%",
    minHeight: 140,
    borderRadius: 16,
    padding: 16,
    border: "1px solid rgba(255,255,255,0.08)",
    background: "rgba(255,255,255,0.04)",
    color: "white",
    marginBottom: 16,
    fontSize: 16,
    outline: "none",
  },

  textareaSmall: {
    width: "100%",
    minHeight: 90,
    borderRadius: 16,
    padding: 14,
    border: "1px solid rgba(255,255,255,0.08)",
    background: "rgba(255,255,255,0.04)",
    color: "white",
    marginBottom: 16,
    fontSize: 14,
    outline: "none",
  },

  input: {
    width: "100%",
    padding: 14,
    borderRadius: 14,
    marginBottom: 16,
    border: "1px solid rgba(255,255,255,0.08)",
    background: "#020617",
    color: "white",
    outline: "none",
  },

  row: {
    display: "flex",
    flexWrap: "wrap",
    gap: 12,
  },

  button: {
    padding: "12px 18px",
    borderRadius: 14,
    border: "none",
    background: "linear-gradient(135deg,#2563eb,#7c3aed)",
    color: "white",
    fontWeight: 800,
    cursor: "pointer",
  },

  imageButton: {
    padding: "12px 18px",
    borderRadius: 14,
    border: "none",
    background: "linear-gradient(135deg,#0ea5e9,#22c55e)",
    color: "white",
    fontWeight: 900,
    cursor: "pointer",
  },

  klingButton: {
    padding: "12px 18px",
    borderRadius: 14,
    border: "none",
    background: "linear-gradient(135deg,#ec4899,#f97316)",
    color: "white",
    fontWeight: 900,
    cursor: "pointer",
  },

  fullButton: {
    padding: "12px 18px",
    borderRadius: 14,
    border: "none",
    background: "linear-gradient(135deg,#22c55e,#16a34a)",
    color: "white",
    fontWeight: 900,
    cursor: "pointer",
  },

  saveButton: {
    padding: "12px 18px",
    borderRadius: 14,
    border: "none",
    background: "linear-gradient(135deg,#22c55e,#06b6d4)",
    color: "white",
    fontWeight: 900,
    cursor: "pointer",
  },

  quickButton: {
    width: "100%",
    textAlign: "left",
    padding: 14,
    borderRadius: 14,
    marginBottom: 10,
    border: "1px solid rgba(255,255,255,0.08)",
    background: "rgba(255,255,255,0.03)",
    color: "white",
    cursor: "pointer",
  },

  muted: {
    color: "#94a3b8",
  },

  pre: {
    whiteSpace: "pre-wrap",
    lineHeight: 1.5,
    color: "#e2e8f0",
    overflowX: "auto",
  },

  sceneSelectorGrid: {
    display: "flex",
    flexWrap: "wrap",
    gap: 10,
    marginTop: 14,
  },

  sceneSelectorButton: {
    padding: "12px 16px",
    borderRadius: 14,
    border: "1px solid rgba(255,255,255,0.12)",
    background: "rgba(255,255,255,0.04)",
    color: "white",
    cursor: "pointer",
    fontWeight: 800,
  },

  sceneSelectorActive: {
    background: "linear-gradient(135deg,#ec4899,#f97316)",
    boxShadow: "0 0 18px rgba(249,115,22,0.35)",
  },

  selectedPreviewLayout: {
    display: "grid",
    gridTemplateColumns: "minmax(280px, 420px) 1fr",
    gap: 18,
  },

  selectedImageBox: {
    minWidth: 0,
  },

  selectedInfo: {
    minWidth: 0,
  },

  framesGrid: {
    display: "grid",
    gap: 20,
  },

  frameCard: {
    border: "1px solid rgba(255,255,255,0.08)",
    borderRadius: 20,
    padding: 18,
    background: "rgba(255,255,255,0.03)",
    cursor: "pointer",
  },

  frameCardActive: {
    border: "1px solid rgba(249,115,22,0.8)",
    boxShadow: "0 0 24px rgba(249,115,22,0.25)",
  },

  frameHeader: {
    display: "flex",
    justifyContent: "space-between",
    gap: 12,
    alignItems: "center",
    flexWrap: "wrap",
  },

  copyButton: {
    padding: "8px 12px",
    borderRadius: 10,
    border: "1px solid rgba(255,255,255,0.12)",
    background: "rgba(255,255,255,0.04)",
    color: "white",
    cursor: "pointer",
    fontWeight: 700,
  },

  sceneText: {
    color: "#e2e8f0",
  },

  realImage: {
    width: "100%",
    maxHeight: 420,
    objectFit: "cover",
    borderRadius: 18,
    border: "1px solid rgba(56,189,248,0.35)",
    marginTop: 14,
    marginBottom: 14,
    background: "#020617",
  },

  previewBox: {
    position: "relative",
    minHeight: 220,
    borderRadius: 18,
    overflow: "hidden",
    marginTop: 14,
    marginBottom: 14,
    border: "1px solid rgba(56,189,248,0.35)",
    background:
      "radial-gradient(circle at top left, rgba(56,189,248,0.35), transparent 35%), radial-gradient(circle at bottom right, rgba(168,85,247,0.35), transparent 35%), #020617",
  },

  previewGlow: {
    position: "absolute",
    inset: 0,
    background:
      "linear-gradient(135deg, rgba(59,130,246,0.18), rgba(236,72,153,0.12), rgba(34,197,94,0.12))",
  },

  previewContent: {
    position: "relative",
    zIndex: 2,
    padding: 18,
    display: "flex",
    flexDirection: "column",
    justifyContent: "center",
    minHeight: 220,
  },

  previewIcon: {
    fontSize: 42,
  },

  previewTitle: {
    fontWeight: 900,
    fontSize: 18,
    marginTop: 10,
  },

  previewPrompt: {
    color: "#cbd5e1",
    lineHeight: 1.5,
  },

  promptBox: {
    padding: 14,
    borderRadius: 14,
    marginTop: 12,
    background: "rgba(255,255,255,0.04)",
    border: "1px solid rgba(255,255,255,0.06)",
  },
};
