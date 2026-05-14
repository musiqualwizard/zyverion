import { useState } from "react";

export default function VoiceLab() {
  const [script, setScript] = useState("");
  const [voicePlan, setVoicePlan] = useState(null);

  const createVoicePlan = () => {
    if (!script.trim()) {
      alert("Paste a script first.");
      return;
    }

    setVoicePlan({
      provider: "ElevenLabs",
      voiceStyle: "Confident, clear, high-energy ad voice",
      speed: "Fast but understandable",
      emotion: "Excited and trustworthy",
      lipSyncReady: true,
      script,
    });
  };

  return (
    <div>
      <h1>🎙️ Voice / ElevenLabs</h1>
      <p style={sub}>Prepare voiceover and lip sync settings.</p>

      <div style={card}>
        <textarea
          value={script}
          onChange={(e) => setScript(e.target.value)}
          placeholder="Paste your ad script here..."
          style={textarea}
        />

        <button style={btn} onClick={createVoicePlan}>
          Create Voice Plan
        </button>
      </div>

      {voicePlan && (
        <div style={card}>
          <h2>Voice Plan</h2>
          <p><strong>Provider:</strong> {voicePlan.provider}</p>
          <p><strong>Style:</strong> {voicePlan.voiceStyle}</p>
          <p><strong>Speed:</strong> {voicePlan.speed}</p>
          <p><strong>Emotion:</strong> {voicePlan.emotion}</p>
          <p><strong>Lip Sync Ready:</strong> Yes</p>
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
  minHeight: 150,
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