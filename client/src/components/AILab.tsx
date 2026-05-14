import { useState } from "react";

export default function AILab() {
  const [prompt, setPrompt] = useState("");
  const [mode, setMode] = useState("general");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState("");

  const runAI = async () => {
    if (!prompt) return;

    setLoading(true);
    setResult("");

    try {
      const res = await fetch("http://localhost:5000/api/ai", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ prompt, mode }),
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
        title: "AI Lab Result",
        type: "AI",
        content: result,
      }),
    });

    alert("Saved to Projects");
  };

  return (
    <div style={styles.wrap}>
      <h1 style={styles.title}>🤖 AI Lab</h1>
      <p style={styles.subtitle}>
        Ask Nova anything — ideas, scripts, business plans, app help, content.
      </p>

      <div style={styles.box}>
        <textarea
          placeholder="Type your idea or prompt..."
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          style={styles.textarea}
        />

        <div style={styles.controls}>
          <select
            value={mode}
            onChange={(e) => setMode(e.target.value)}
            style={styles.select}
          >
            <option value="general">General</option>
            <option value="business">Business</option>
            <option value="app">App Builder</option>
            <option value="marketing">Marketing</option>
          </select>

          <button onClick={runAI} style={styles.runBtn}>
            {loading ? "Running..." : "Run AI"}
          </button>
        </div>
      </div>

      {result && (
        <div style={styles.resultBox}>
          <h2>Result</h2>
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
  },

  box: {
    border: "1px solid rgba(255,255,255,0.08)",
    borderRadius: 16,
    padding: 16,
    background: "rgba(255,255,255,0.04)",
  },

  textarea: {
    width: "100%",
    height: 140,
    borderRadius: 12,
    border: "none",
    padding: 12,
    background: "#0f172a",
    color: "#fff",
    marginBottom: 12,
  },

  controls: {
    display: "flex",
    justifyContent: "space-between",
    gap: 10,
  },

  select: {
    padding: 10,
    borderRadius: 10,
    border: "none",
    background: "#1e293b",
    color: "#fff",
  },

  runBtn: {
    padding: "10px 16px",
    borderRadius: 10,
    border: "none",
    background: "#2563eb",
    color: "#fff",
    fontWeight: 700,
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
    marginBottom: 12,
  },

  saveBtn: {
    padding: "10px 14px",
    borderRadius: 10,
    border: "none",
    background: "#22c55e",
    color: "#fff",
    cursor: "pointer",
  },
};