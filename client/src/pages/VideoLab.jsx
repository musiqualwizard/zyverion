import { useState } from "react";

export default function VideoLab() {
  const [idea, setIdea] = useState("");
  const [plan, setPlan] = useState(null);

  const createPlan = () => {
    if (!idea.trim()) {
      alert("Enter an idea first.");
      return;
    }

    setPlan({
      title: idea,
      format: "Vertical 9:16",
      length: "30 seconds",
      scenes: [
        "Hook: Show the problem fast",
        "Scene 2: Introduce the solution",
        "Scene 3: Show main benefit",
        "Scene 4: Show proof/result",
        "Scene 5: Strong call-to-action",
      ],
    });
  };

  return (
    <div>
      <h1>🎥 Video Lab</h1>
      <p style={sub}>Build 30–60 second video ad plans before rendering.</p>

      <div style={card}>
        <textarea
          value={idea}
          onChange={(e) => setIdea(e.target.value)}
          placeholder="Example: Vision Wizard coloring app..."
          style={textarea}
        />

        <button style={btn} onClick={createPlan}>
          Create Video Plan
        </button>
      </div>

      {plan && (
        <div style={card}>
          <h2>{plan.title}</h2>
          <p><strong>Format:</strong> {plan.format}</p>
          <p><strong>Length:</strong> {plan.length}</p>

          {plan.scenes.map((scene, index) => (
            <p key={index}>{index + 1}. {scene}</p>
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