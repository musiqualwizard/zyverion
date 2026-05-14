import { useEffect, useState } from "react";
import axios from "axios";

const API = "http://localhost:5000";

export default function Settings() {
  const [settings, setSettings] = useState({
    appName: "V-Stack LLM",
    company: "Digiscope",

    n8nWebhookUrl: "",
    defaultAdLength: "30",

    elevenLabsApiKey: "",
    elevenLabsVoiceId: "21m00Tcm4TlvDq8ikWAM",

    openaiApiKey: "",
    stabilityApiKey: "",

    runwayApiKey: "",
    klingApiKey: "",
    pikaApiKey: "",

    imageProvider: "openai",
    videoProvider: "placeholder",
  });

  const loadSettings = async () => {
    try {
      const res = await axios.get(`${API}/api/settings`);
      setSettings(res.data.settings);
    } catch (err) {
      console.error(err);
      alert("Error loading settings. Make sure backend is running.");
    }
  };

  const saveSettings = async () => {
    try {
      const cleanSettings = {
        ...settings,
        imageProvider: "openai",
      };

      console.log("Saving settings:", cleanSettings);

      const res = await axios.post(`${API}/api/settings`, cleanSettings);

      setSettings(res.data.settings);

      alert("Settings saved.");

      const check = await axios.get(`${API}/api/settings`);
      setSettings(check.data.settings);
    } catch (err) {
      console.error(err);
      alert("Error saving settings.");
    }
  };

  useEffect(() => {
    loadSettings();
  }, []);

  return (
    <div>
      <h1>⚙️ Pro Settings</h1>
      <p style={sub}>
        Save your API keys here. OpenAI must be saved for real Pro Images.
      </p>

      <div style={card}>
        <h2>🖼️ Image Generation</h2>

        <label>Image Provider</label>
        <select
          value={settings.imageProvider || "openai"}
          onChange={(e) =>
            setSettings({
              ...settings,
              imageProvider: e.target.value,
            })
          }
          style={input}
        >
          <option value="openai">OpenAI (Best Quality)</option>
          <option value="stability">Stability AI</option>
          <option value="placeholder">Placeholder</option>
        </select>

        <label>OpenAI API Key</label>
        <input
          type="password"
          value={settings.openaiApiKey || ""}
          onChange={(e) =>
            setSettings({
              ...settings,
              openaiApiKey: e.target.value,
              imageProvider: "openai",
            })
          }
          placeholder="OPENAI_API_KEY_REMOVED"
          style={input}
        />

        <label>Stability API Key</label>
        <input
          type="password"
          value={settings.stabilityApiKey || ""}
          onChange={(e) =>
            setSettings({
              ...settings,
              stabilityApiKey: e.target.value,
            })
          }
          placeholder="Paste Stability AI key"
          style={input}
        />
      </div>

      <div style={card}>
        <h2>🎙️ Voice / ElevenLabs</h2>

        <label>ElevenLabs API Key</label>
        <input
          type="password"
          value={settings.elevenLabsApiKey || ""}
          onChange={(e) =>
            setSettings({
              ...settings,
              elevenLabsApiKey: e.target.value,
            })
          }
          placeholder="sk_8eeab1d071a6cb12b43ca35d5b40ef9c5a91dcb178dceac4"
          style={input}
        />

        <label>ElevenLabs Voice ID</label>
        <input
          value={settings.elevenLabsVoiceId || ""}
          onChange={(e) =>
            setSettings({
              ...settings,
              elevenLabsVoiceId: e.target.value,
            })
          }
          placeholder="21m00Tcm4TlvDq8ikWAM"
          style={input}
        />
      </div>

      <div style={card}>
        <h2>🔗 n8n Automation</h2>

        <label>n8n Production Webhook URL</label>
        <input
          value={settings.n8nWebhookUrl || ""}
          onChange={(e) =>
            setSettings({
              ...settings,
              n8nWebhookUrl: e.target.value,
            })
          }
          placeholder="Paste your /webhook/ production URL"
          style={input}
        />
      </div>

      <div style={card}>
        <h2>🎥 Video Generation</h2>

        <label>Video Provider</label>
        <select
          value={settings.videoProvider || "placeholder"}
          onChange={(e) =>
            setSettings({
              ...settings,
              videoProvider: e.target.value,
            })
          }
          style={input}
        >
          <option value="placeholder">Placeholder</option>
          <option value="runway">Runway</option>
          <option value="kling">Kling</option>
          <option value="pika">Pika</option>
        </select>

        <label>Runway API Key</label>
        <input
          type="password"
          value={settings.runwayApiKey || ""}
          onChange={(e) =>
            setSettings({
              ...settings,
              runwayApiKey: e.target.value,
            })
          }
          placeholder="Paste Runway API key"
          style={input}
        />

        <label>Kling API Key</label>
        <input
          type="password"
          value={settings.klingApiKey || ""}
          onChange={(e) =>
            setSettings({
              ...settings,
              klingApiKey: e.target.value,
            })
          }
          placeholder="Paste Kling API key"
          style={input}
        />

        <label>Pika API Key</label>
        <input
          type="password"
          value={settings.pikaApiKey || ""}
          onChange={(e) =>
            setSettings({
              ...settings,
              pikaApiKey: e.target.value,
            })
          }
          placeholder="Paste Pika API key"
          style={input}
        />
      </div>

      <div style={card}>
        <h2>⚙️ General</h2>

        <label>Default Ad Length</label>
        <select
          value={settings.defaultAdLength || "30"}
          onChange={(e) =>
            setSettings({
              ...settings,
              defaultAdLength: e.target.value,
            })
          }
          style={input}
        >
          <option value="30">30 seconds</option>
          <option value="60">60 seconds</option>
        </select>
      </div>

      <button style={saveBtn} onClick={saveSettings}>
        💾 Save All Settings
      </button>
    </div>
  );
}

const sub = {
  color: "#94a3b8",
  marginBottom: 20,
};

const card = {
  background: "#0f172a",
  border: "1px solid #1e293b",
  borderRadius: 18,
  padding: 20,
  marginBottom: 20,
};

const input = {
  display: "block",
  width: "100%",
  padding: 12,
  marginTop: 8,
  marginBottom: 16,
  borderRadius: 12,
  background: "#020617",
  color: "white",
  border: "1px solid #334155",
};

const saveBtn = {
  padding: "14px 20px",
  borderRadius: 14,
  border: "none",
  background: "#22c55e",
  color: "white",
  fontWeight: "bold",
  fontSize: 16,
  cursor: "pointer",
};