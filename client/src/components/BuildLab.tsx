import { useState } from "react";

export default function BuildLab() {
  const [idea, setIdea] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState("");

  const generateBuild = async () => {
    if (!idea) return;

    setLoading(true);
    setResult("");

    try {
      const res = await fetch("http://localhost:5000/api/build", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ idea }),
      });

      const data = await res.json();
      setResult(data.result);
    } catch (err) {
      setResult("Error connecting to Nova Brain.");
    }

    setLoading(false);
  };

  const saveToProjects = async () => {
    if (!result) return;

    await fetch("http://localhost:5000/api/projects", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        title: "Build Lab Blueprint",
        type: "Build",
        content: result,
      }),
    });

    alert("Saved to Projects");
  };

  return (
    <div style={styles.wrap}>
      <h1 style={styles.title}>🧱 Build Lab</h1>
      <p style={styles.subtitle}>
        Turn your app idea into a blueprint with pages, features, backend needs,
        database needs, and launch plan.
      </p>

      <div style={styles.box}>
        <textarea
          placeholder="Example: Build me a social media ad generator for Zyverion..."
          value={idea}
          onChange={(e) => setIdea(e.target.value)}
          style={styles.textarea}
        />

        <button onClick={generateBuild} style={styles.runBtn}>
          {loading ? "Building..." : "Generate Blueprint"}
        </button>
      </div>

      {result && (
        <div style={styles.resultBox}>
          <h2>Generated Blueprint</h2>
          <pre style={styles.result}>{result}</pre>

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
  },

  textarea: {
    width: "100%",
    height: 160,
    borderRadius: 12,
    border: "none",
    padding: 12,
    background: "#0f172a",
    color: "#fff",
    marginBottom: 12,
    resize: "vertical",
  },

  runBtn: {
    padding: "11px 16px",
    borderRadius: 10,
    border: "none",
    background: "linear-gradient(135deg, #7c3aed, #2563eb)",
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

  result: {
    whiteSpace: "pre-wrap",
    color: "#e5e7eb",
    lineHeight: 1.5,
  },

  saveBtn: {
    padding: "10px 14px",
    borderRadius: 10,
    border: "none",
    background: "#22c55e",
    color: "#fff",
    fontWeight: 700,
    cursor: "pointer",
  },
};