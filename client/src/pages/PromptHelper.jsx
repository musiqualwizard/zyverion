import { useState } from "react";

export default function PromptHelper() {
  const [idea, setIdea] = useState("");
  const [prompt, setPrompt] = useState("");

  const buildPrompt = () => {
    if (!idea.trim()) {
      alert("Enter an idea first.");
      return;
    }

    setPrompt(
`Create a high-converting 30-second vertical video ad for this idea:

"${idea}"

Include:
- A strong 3-second hook
- 5 short scenes
- Scene-by-scene visuals
- Voiceover lines
- On-screen captions
- Background music vibe
- Call-to-action
- TikTok/Reels/Shorts format`
    );
  };

  return (
    <div>
      <h1>✍️ Prompt Helper</h1>
      <p style={sub}>Turn simple ideas into pro prompts for ads, images, videos, and apps.</p>

      <div style={card}>
        <textarea
          value={idea}
          onChange={(e) => setIdea(e.target.value)}
          placeholder="Example: A smart business card app for entrepreneurs..."
          style={textarea}
        />

        <button style={btn} onClick={buildPrompt}>
          Build Prompt
        </button>
      </div>

      {prompt && (
        <div style={card}>
          <h2>Generated Prompt</h2>
          <pre style={pre}>{prompt}</pre>
          <button style={btn} onClick={() => navigator.clipboard.writeText(prompt)}>
            Copy Prompt
          </button>
        </div>
      )}
    </div>
  );
}

const sub = { color: "#94a3b8" };

const card = {
  background: "#0f172a",
  border: "1px solid #1e293b",
  borderRadius: 18,
  padding: 20,
  marginTop: 20,
};

const textarea = {
  width: "100%",
  minHeight: 120,
  padding: 14,
  borderRadius: 14,
  border: "1px solid #334155",
  background: "#020617",
  color: "white",
  fontSize: 16,
};

const btn = {
  marginTop: 12,
  padding: "12px 16px",
  borderRadius: 12,
  border: "none",
  background: "#facc15",
  color: "#020617",
  fontWeight: "bold",
  cursor: "pointer",
};

const pre = {
  whiteSpace: "pre-wrap",
  background: "#020617",
  padding: 15,
  borderRadius: 12,
};