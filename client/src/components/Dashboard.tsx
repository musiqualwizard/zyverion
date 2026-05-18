import React from "react";

export default function Dashboard() {
  return (
    <div style={styles.wrap}>
      <h1 style={styles.title}>⚡ Zyverion Command Center</h1>
      <p style={styles.subtitle}>
        Digiscope AI system for ads, anime, automation, apps, and content.
      </p>

      <div style={styles.grid}>
        <Card title="🎬 Anime Studio" text="Create 30-second anime clips with Kling-ready prompts." />
        <Card title="📢 Ad Studio" text="Generate ads, scripts, scenes, images, and videos." />
        <Card title="🧠 AI Lab" text="Run Nova Brain prompts and build creative systems." />
        <Card title="⚙️ Settings" text="Save OpenAI, Kling, ElevenLabs, and n8n keys." />
      </div>
    </div>
  );
}

function Card({ title, text }: { title: string; text: string }) {
  return (
    <div style={styles.card}>
      <h2>{title}</h2>
      <p>{text}</p>
    </div>
  );
}

const styles: { [key: string]: React.CSSProperties } = {
  wrap: { width: "100%", color: "white" },
  title: { margin: 0, fontSize: 34, fontWeight: 900 },
  subtitle: { color: "#94a3b8", marginBottom: 24 },
  grid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
    gap: 18,
  },
  card: {
    padding: 22,
    borderRadius: 20,
    background: "rgba(255,255,255,0.05)",
    border: "1px solid rgba(255,255,255,0.08)",
  },
};