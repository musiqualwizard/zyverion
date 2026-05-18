import React, { useEffect, useState } from "react";

type SettingsData = {
  company: string;
  product: string;
  assistant: string;
  backend: string;
  version: string;

  openaiApiKey?: string;

  elevenLabsApiKey?: string;
  elevenLabsVoiceId?: string;

  klingApiKey?: string;

  klingAccessKey?: string;
  klingSecretKey?: string;

  klingBaseUrl?: string;

  n8nWebhookUrl?: string;

  imageProvider?: string;
  videoProvider?: string;

  defaultAdLength?: string;
};

const API_BASE = "http://localhost:5000";

export default function Settings() {
  const [saving, setSaving] =
    useState(false);

  const [settings, setSettings] =
    useState<SettingsData>({
      company: "Digiscope",
      product: "Zyverion AI",
      assistant: "Nova",
      backend: "localhost:5000",
      version: "2.0",

      openaiApiKey: "",

      elevenLabsApiKey: "",
      elevenLabsVoiceId:
        "21m00Tcm4TlvDq8ikWAM",

      klingAccessKey: "AkkrmrgFAdLMTNJMG3dTyk4RPQdDnkDg",
      klingSecretKey: "bNMrMkbTpEfL3kfYJfKaNyMQyJJQdEy4",

      klingBaseUrl:
        "https://api.klingai.com",

      n8nWebhookUrl: "",

      imageProvider: "openai",
      videoProvider: "kling",

      defaultAdLength: "30",
    });

  async function loadSettings() {
    try {
      const response = await fetch(
        `${API_BASE}/api/settings`
      );

      const text =
        await response.text();

      if (
        text
          .trim()
          .startsWith("<!DOCTYPE")
      ) {
        throw new Error(
          "Backend returned HTML."
        );
      }

      const data =
        JSON.parse(text);

      const s =
        data.settings || data;

      setSettings({
        company:
          s.company ||
          "Digiscope",

        product:
          s.product ||
          "Zyverion AI",

        assistant:
          s.assistant ||
          "Nova",

        backend:
          s.backend ||
          "localhost:5000",

        version:
          s.version || "2.0",

        openaiApiKey:
          s.openaiApiKey || "",

        elevenLabsApiKey:
          s.elevenLabsApiKey ||
          "",

        elevenLabsVoiceId:
          s.elevenLabsVoiceId ||
          "21m00Tcm4TlvDq8ikWAM",

        klingAccessKey:
          s.klingAccessKey ||
          "AkkrmrgFAdLMTNJMG3dTyk4RPQdDnkDg",

        klingSecretKey:
          s.klingSecretKey ||
          "bNMrMkbTpEfL3kfYJfKaNyMQyJJQdEy4",

        klingBaseUrl:
          s.klingBaseUrl ||
          "https://api.klingai.com",

        n8nWebhookUrl:
          s.n8nWebhookUrl ||
          "",

        imageProvider:
          s.imageProvider ||
          "openai",

        videoProvider:
          s.videoProvider ||
          "kling",

        defaultAdLength:
          s.defaultAdLength ||
          "30",
      });
    } catch (error) {
      console.log(error);
    }
  }

  async function saveSettings() {
    try {
      setSaving(true);

      const response = await fetch(
        `${API_BASE}/api/settings`,
        {
          method: "POST",

          headers: {
            "Content-Type":
              "application/json",
          },

          body: JSON.stringify(
            settings
          ),
        }
      );

      const text =
        await response.text();

      if (
        text
          .trim()
          .startsWith("<!DOCTYPE")
      ) {
        throw new Error(
          "Backend returned HTML."
        );
      }

      const data =
        JSON.parse(text);

      if (data.success) {
        alert(
          "✅ Settings Saved"
        );
      } else {
        alert(
          "❌ Failed to save settings"
        );
      }
    } catch (error: any) {
      alert(
        error.message ||
          "Save failed."
      );
    } finally {
      setSaving(false);
    }
  }

  useEffect(() => {
    loadSettings();
  }, []);

  return (
    <div style={styles.page}>
      <h1 style={styles.title}>
        ⚙️ Zyverion Settings
      </h1>

      <p style={styles.subtitle}>
        Configure Nova Brain,
        OpenAI, Kling, ElevenLabs,
        automation, and providers.
      </p>

      <div style={styles.grid}>
        {/* APP INFO */}
        <div style={styles.card}>
          <h2>🚀 App Info</h2>

          <label style={styles.label}>
            Company
          </label>

          <input
            style={styles.input}
            value={settings.company}
            onChange={(e) =>
              setSettings({
                ...settings,
                company:
                  e.target.value,
              })
            }
          />

          <label style={styles.label}>
            Product
          </label>

          <input
            style={styles.input}
            value={settings.product}
            onChange={(e) =>
              setSettings({
                ...settings,
                product:
                  e.target.value,
              })
            }
          />

          <label style={styles.label}>
            Assistant
          </label>

          <input
            style={styles.input}
            value={settings.assistant}
            onChange={(e) =>
              setSettings({
                ...settings,
                assistant:
                  e.target.value,
              })
            }
          />
        </div>

        {/* OPENAI */}
        <div style={styles.card}>
          <h2>🧠 OpenAI</h2>

          <label style={styles.label}>
            OpenAI API Key
          </label>

          <input
            type="password"
            style={styles.input}
            value={
              settings.openaiApiKey ||
              ""
            }
            onChange={(e) =>
              setSettings({
                ...settings,
                openaiApiKey:
                  e.target.value,
              })
            }
            placeholder="sk-..."
          />

          <label style={styles.label}>
            Image Provider
          </label>

          <select
            style={styles.input}
            value={
              settings.imageProvider
            }
            onChange={(e) =>
              setSettings({
                ...settings,
                imageProvider:
                  e.target.value,
              })
            }
          >
            <option value="openai">
              OpenAI
            </option>
          </select>
        </div>

        {/* KLING */}
        <div style={styles.card}>
          <h2>🎬 Kling AI</h2>

          <label style={styles.label}>
            Kling API Key
          </label>

          <input
            type="password"
            style={styles.input}
            value={
              settings.klingApiKey ||
              ""
            }
            onChange={(e) =>
              setSettings({
                ...settings,
                klingApiKey:
                  e.target.value,
              })
            }
            placeholder="Paste Kling API Key"
          />

          <label style={styles.label}>
            Kling Access Key
          </label>

          <input
            type="password"
            style={styles.input}
            value={
              settings.klingAccessKey ||
              ""
            }
            onChange={(e) =>
              setSettings({
                ...settings,
                klingAccessKey:
                  e.target.value,
              })
            }
            placeholder="AkkrmrgFAdLMTNJMG3dTyk4RPQdDnkDg"
          />

          <label style={styles.label}>
            Kling Secret Key
          </label>

          <input
            type="password"
            style={styles.input}
            value={
              settings.klingSecretKey ||
              ""
            }
            onChange={(e) =>
              setSettings({
                ...settings,
                klingSecretKey:
                  e.target.value,
              })
            }
            placeholder="bNMrMkbTpEfL3kfYJfKaNyMQyJJQdEy4"
          />

          <label style={styles.label}>
            Kling Base URL
          </label>

          <input
            style={styles.input}
            value={
              settings.klingBaseUrl ||
              ""
            }
            onChange={(e) =>
              setSettings({
                ...settings,
                klingBaseUrl:
                  e.target.value,
              })
            }
          />

          <label style={styles.label}>
            Video Provider
          </label>

          <select
            style={styles.input}
            value={
              settings.videoProvider
            }
            onChange={(e) =>
              setSettings({
                ...settings,
                videoProvider:
                  e.target.value,
              })
            }
          >
            <option value="kling">
              Kling
            </option>

            <option value="runway">
              Runway
            </option>

            <option value="pika">
              Pika
            </option>

            <option value="pixverse">
              PixVerse
            </option>
          </select>
        </div>

        {/* ELEVENLABS */}
        <div style={styles.card}>
          <h2>🎤 ElevenLabs</h2>

          <label style={styles.label}>
            ElevenLabs API Key
          </label>

          <input
            type="password"
            style={styles.input}
            value={
              settings.elevenLabsApiKey ||
              ""
            }
            onChange={(e) =>
              setSettings({
                ...settings,
                elevenLabsApiKey:
                  e.target.value,
              })
            }
            placeholder="Paste ElevenLabs API Key"
          />

          <label style={styles.label}>
            Voice ID
          </label>

          <input
            style={styles.input}
            value={
              settings.elevenLabsVoiceId ||
              ""
            }
            onChange={(e) =>
              setSettings({
                ...settings,
                elevenLabsVoiceId:
                  e.target.value,
              })
            }
          />
        </div>

        {/* N8N */}
        <div style={styles.card}>
          <h2>🔗 n8n Automation</h2>

          <label style={styles.label}>
            n8n Webhook URL
          </label>

          <input
            style={styles.input}
            value={
              settings.n8nWebhookUrl ||
              ""
            }
            onChange={(e) =>
              setSettings({
                ...settings,
                n8nWebhookUrl:
                  e.target.value,
              })
            }
            placeholder="https://..."
          />
        </div>

        {/* SYSTEM */}
        <div style={styles.card}>
          <h2>🖥️ System</h2>

          <p>
            <strong>Backend:</strong>{" "}
            {
              settings.backend
            }
          </p>

          <p>
            <strong>Status:</strong>{" "}
            <span
              style={{
                color:
                  "#22c55e",
              }}
            >
              Online
            </span>
          </p>

          <p>
            <strong>Version:</strong>{" "}
            {
              settings.version
            }
          </p>

          <p>
            <strong>
              Default Ad Length:
            </strong>{" "}
            {
              settings.defaultAdLength
            }
            s
          </p>

          <div
            style={
              styles.status
            }
          >
            <span
              style={
                styles.dot
              }
            ></span>

            Nova Brain Connected
          </div>
        </div>
      </div>

      <button
        style={styles.saveBtn}
        onClick={saveSettings}
      >
        {saving
          ? "Saving..."
          : "💾 Save Settings"}
      </button>
    </div>
  );
}

const styles: {
  [key: string]: React.CSSProperties;
} = {
  page: {
    width: "100%",
    color: "white",
  },

  title: {
    margin: 0,
    fontSize: 34,
    fontWeight: 900,
  },

  subtitle: {
    margin:
      "8px 0 24px",
    color: "#94a3b8",
  },

  grid: {
    display: "grid",
    gridTemplateColumns:
      "repeat(auto-fit, minmax(320px, 1fr))",
    gap: 18,
  },

  card: {
    padding: 20,
    borderRadius: 20,
    background:
      "rgba(255,255,255,0.04)",
    border:
      "1px solid rgba(255,255,255,0.08)",
  },

  label: {
    display: "block",
    marginTop: 14,
    marginBottom: 6,
    color: "#cbd5e1",
    fontWeight: 700,
  },

  input: {
    width: "100%",
    padding: 14,
    borderRadius: 14,
    background: "#020617",
    color: "white",
    border:
      "1px solid #334155",
    outline: "none",
  },

  saveBtn: {
    marginTop: 24,
    padding:
      "16px 24px",
    borderRadius: 16,
    border: "none",
    background:
      "linear-gradient(to right, #22c55e, #06b6d4)",
    color: "white",
    fontWeight: 800,
    cursor: "pointer",
    boxShadow:
      "0 0 20px rgba(34,197,94,0.35)",
  },

  status: {
    marginTop: 14,
    display: "flex",
    alignItems: "center",
    gap: 8,
    color: "#22c55e",
    fontWeight: 700,
  },

  dot: {
    width: 10,
    height: 10,
    borderRadius: "50%",
    background:
      "#22c55e",
    boxShadow:
      "0 0 10px #22c55e",
  },
};