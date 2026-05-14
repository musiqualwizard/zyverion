import { useState } from "react";

export default function ImageLab() {
  const [idea, setIdea] = useState("");
  const [prompts, setPrompts] = useState([]);

  const generateImagePrompts = () => {
    if (!idea.trim()) {
      alert("Enter an idea first.");
      return;
    }

    setPrompts([
      `Vertical ad image, cinematic product shot for ${idea}, premium lighting, modern background, social media marketing style`,
      `Happy customer using ${idea}, realistic lifestyle scene, bright clean visuals, vertical 9:16`,
      `Problem-solution image for ${idea}, dramatic before and after concept, high-converting ad design`,
      `Close-up detail image for ${idea}, professional commercial photography, sharp focus, bold colors`,
      `Final call-to-action image for ${idea}, bold text space, clean background, viral ad style`,
    ]);
  };

  return (
    <div>
      <h1>🖼️ Image Lab</h1>
      <p style={sub}>Generate image prompts for ad scenes without burning video credits.</p>

      <div style={card}>
        <textarea
          value={idea}
          onChange={(e) => setIdea(e.target.value)}
          placeholder="Enter your ad idea..."
          style={textarea}
        />

        <button style={btn} onClick={generateImagePrompts}>
          Generate Image Prompts
        </button>
      </div>

      {prompts.length > 0 && (
        <div style={grid}>
          {prompts.map((prompt, index) => (
            <div key={index} style={card}>
              <h3>Image Prompt {index + 1}</h3>
              <p>{prompt}</p>
              <button style={btn} onClick={() => navigator.clipboard.writeText(prompt)}>
                Copy
              </button>
            </div>
          ))}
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

const grid = {
  display: "grid",
  gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
  gap: 16,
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