import { useState } from "react";

export default function ImageGenerator() {
  const [idea, setIdea] = useState("");
  const [style, setStyle] = useState("cinematic");
  const [loading, setLoading] = useState(false);
  const [prompt, setPrompt] = useState("");

  const generatePrompt = async () => {
    if (!idea) return;

    setLoading(true);
    setPrompt("");

    try {
      const res = await fetch("http://localhost:5000/api/image-generator", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ idea, style }),
      });

      const data = await res.json();
      setPrompt(data.prompt);
    } catch (err) {
      setPrompt("Error connecting to Nova Brain.");
    }

    setLoading(false);
  };

  const saveToProjects = async () => {
    if (!prompt) return;

    await fetch("http://localhost:5000/api/projects", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        title: "Image Generator Prompt",
        type: "Image",
        content: prompt,
      }),
    });

    alert("Saved to Projects");
  };

  return (
    <div style={styles.wrap}>
      <h1 style={styles.title}>🖼️ Image Generator</h1>
      <p style={styles.subtitle}>
        Create professional image prompts for ads, app graphics, covers, thumbnails, and branding.
      </p>

      <div style={styles.box}>
        <textarea
          placeholder="Example: A luxury black and gold Play Store app icon for Vision Wizard..."
          value={idea}
          onChange={(e) => setIdea(e.target.value)}
          style={styles.textarea}
        />

        <select
          value={style}
          onChange={(e) => setStyle(e.target.value)}
          style={styles.select}
        >
          <option value="cinematic">Cinematic</option>
          <option value="3D Pixar-style">3D Pixar-style</option>
          <option value="luxury black and gold">Luxury Black & Gold</option>
          <option value="anime">Anime</option>
          <option value="realistic">Realistic</option>
          <option value="viral social media">Viral Social Media</option>
        </select>

        <button onClick={generatePrompt} style={styles.runBtn}>
          {loading ? "Generating..." : "Generate Image Prompt"}
        </button>
      </div>

      {prompt && (
        <div style={styles.resultBox}>
          <h2>Generated Prompt</h2>
          <pre style={styles.pre}>{prompt}</pre>

          <button onClick={saveToProjects} style={styles.saveBtn}>
            Save to Projects
          </button>
        </div>
      )}
    </div>
  );
}

const styles: { [key: string]: React.CSSProperties } = {
  wrap: {
    width: "100%",
  },

  title: {
    margin: 0,
    fontSize: 28,
  },

  subtitle: {
    margin: "6px 0 20px",
    color: "#9ca3af",
    maxWidth: 760,
    lineHeight: 1.5,
  },

  box: {
    border: "1px solid rgba(255,255,255,0.08)",
    borderRadius: 16,
    padding: 16,
    background: "rgba(255,255,255,0.04)",
    display: "flex",
    flexDirection: "column",
    gap: 10,
  },

  textarea: {
    width: "100%",
    height: 140,
    borderRadius: 12,
    border: "none",
    padding: 12,
    background: "#0f172a",
    color: "#fff",
    resize: "vertical",
  },

  select: {
    padding: 12,
    borderRadius: 10,
    border: "none",
    background: "#1e293b",
    color: "#fff",
  },

  runBtn: {
    padding: "12px 16px",
    borderRadius: 10,
    border: "none",
    background: "linear-gradient(135deg, #ec4899, #8b5cf6)",
    color: "#fff",
    fontWeight: 800,
    cursor: "pointer",
  },

  resultBox: {
    marginTop: 20,
    border: "1px solid rgba(255,255,255,0.08)",
    borderRadius: 16,
    padding: 16,
    background: "rgba(255,255,255,0.04)",
  },

  pre: {
    whiteSpace: "pre-wrap",
    background: "#0f172a",
    padding: 12,
    borderRadius: 10,
    color: "#e5e7eb",
  },

  saveBtn: {
    marginTop: 12,
    padding: "10px 14px",
    borderRadius: 10,
    border: "none",
    background: "#22c55e",
    color: "#fff",
    fontWeight: 700,
    cursor: "pointer",
  },
};