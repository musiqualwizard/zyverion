import { useState } from "react";

export default function AdVideoGenerator() {
  const [product, setProduct] = useState("");
  const [audience, setAudience] = useState("");
  const [platform, setPlatform] = useState("TikTok");
  const [style, setStyle] = useState("cinematic");
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<any>(null);

  const generateAd = async () => {
    if (!product) return;

    setLoading(true);
    setData(null);

    try {
      const res = await fetch("http://localhost:5000/api/ad-video", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ product, audience, platform, style }),
      });

      const json = await res.json();
      setData(json);
    } catch (err) {
      setData({ error: "Error connecting to Nova Brain." });
    }

    setLoading(false);
  };

  const saveToProjects = async () => {
    if (!data) return;

    await fetch("http://localhost:5000/api/projects", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        title: data.title || "Ad Video Plan",
        type: "Ad Video",
        content: JSON.stringify(data, null, 2),
      }),
    });

    alert("Saved to Projects");
  };

  return (
    <div style={styles.wrap}>
      <h1 style={styles.title}>🎬 Ad Video Generator</h1>
      <p style={styles.subtitle}>
        Generate scripts, scenes, image prompts, video prompts, captions, and
        voiceover for ready-to-edit ads.
      </p>

      <div style={styles.box}>
        <input
          placeholder="Product / App / Brand name"
          value={product}
          onChange={(e) => setProduct(e.target.value)}
          style={styles.input}
        />

        <input
          placeholder="Target audience"
          value={audience}
          onChange={(e) => setAudience(e.target.value)}
          style={styles.input}
        />

        <div style={styles.row}>
          <select
            value={platform}
            onChange={(e) => setPlatform(e.target.value)}
            style={styles.select}
          >
            <option>TikTok</option>
            <option>Instagram Reels</option>
            <option>YouTube Shorts</option>
            <option>Facebook Ads</option>
          </select>

          <select
            value={style}
            onChange={(e) => setStyle(e.target.value)}
            style={styles.select}
          >
            <option value="cinematic">Cinematic</option>
            <option value="funny">Funny</option>
            <option value="luxury">Luxury</option>
            <option value="viral">Viral</option>
            <option value="emotional">Emotional</option>
          </select>
        </div>

        <button onClick={generateAd} style={styles.runBtn}>
          {loading ? "Generating..." : "Generate Ad Video Plan"}
        </button>
      </div>

      {data && (
        <div style={styles.resultBox}>
          {data.error ? (
            <p>{data.error}</p>
          ) : (
            <>
              <h2>{data.title}</h2>

              <h3>Script</h3>
              <pre style={styles.pre}>{data.script}</pre>

              <h3>Scenes</h3>
              {data.scenes?.map((scene: any) => (
                <div key={scene.scene} style={styles.sceneCard}>
                  <h4>Scene {scene.scene}</h4>
                  <p><strong>Visual:</strong> {scene.visual}</p>
                  <p><strong>Text:</strong> {scene.text}</p>
                  <p><strong>Prompt:</strong> {scene.prompt}</p>
                </div>
              ))}

              <h3>Voiceover</h3>
              <pre style={styles.pre}>{data.voiceover}</pre>

              <h3>Captions</h3>
              <ul>
                {data.captions?.map((cap: string, index: number) => (
                  <li key={index}>{cap}</li>
                ))}
              </ul>

              <button onClick={saveToProjects} style={styles.saveBtn}>
                Save to Projects
              </button>
            </>
          )}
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

  input: {
    padding: 12,
    borderRadius: 10,
    border: "none",
    background: "#0f172a",
    color: "#fff",
  },

  row: {
    display: "grid",
    gridTemplateColumns: "1fr 1fr",
    gap: 10,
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
    background: "linear-gradient(135deg, #f97316, #ec4899)",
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

  sceneCard: {
    border: "1px solid rgba(255,255,255,0.08)",
    borderRadius: 12,
    padding: 12,
    marginBottom: 10,
    background: "rgba(255,255,255,0.04)",
  },

  saveBtn: {
    marginTop: 14,
    padding: "10px 14px",
    borderRadius: 10,
    border: "none",
    background: "#22c55e",
    color: "#fff",
    fontWeight: 700,
    cursor: "pointer",
  },
};