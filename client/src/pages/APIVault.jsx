import { useState } from "react";

export default function APIVault() {
  const [keys, setKeys] = useState({
    openai: "",
    elevenlabs: "",
    imageApi: "",
    videoApi: "",
    n8nWebhook: "",
  });

  const saveKeys = () => {
    localStorage.setItem("vstack_api_vault", JSON.stringify(keys));
    alert("API Vault saved locally for now.");
  };

  return (
    <div>
      <h1>🔐 API Vault</h1>
      <p style={sub}>Store OpenAI, ElevenLabs, image, video, and n8n keys.</p>

      <div style={card}>
        <Input label="OpenAI API Key" value={keys.openai} onChange={(v) => setKeys({ ...keys, openai: v })} />
        <Input label="ElevenLabs API Key" value={keys.elevenlabs} onChange={(v) => setKeys({ ...keys, elevenlabs: v })} />
        <Input label="Image API Key" value={keys.imageApi} onChange={(v) => setKeys({ ...keys, imageApi: v })} />
        <Input label="Video API Key" value={keys.videoApi} onChange={(v) => setKeys({ ...keys, videoApi: v })} />
        <Input label="n8n Webhook URL" value={keys.n8nWebhook} onChange={(v) => setKeys({ ...keys, n8nWebhook: v })} />

        <button style={btn} onClick={saveKeys}>
          Save Vault
        </button>
      </div>
    </div>
  );
}

function Input({ label, value, onChange }) {
  return (
    <div style={{ marginBottom: 16 }}>
      <label>{label}</label>
      <input
        type="password"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={label}
        style={input}
      />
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

const input = {
  display: "block",
  width: "100%",
  padding: 12,
  marginTop: 8,
  borderRadius: 12,
  background: "#020617",
  color: "white",
  border: "1px solid #334155",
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