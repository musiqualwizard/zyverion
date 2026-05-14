import { useState } from "react";

export default function AutomationLab() {
  const [task, setTask] = useState("");
  const [goal, setGoal] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState("");

  const runAutomation = async () => {
    if (!task) return;

    setLoading(true);
    setResult("");

    try {
      const res = await fetch("http://localhost:5000/api/automation", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ task, goal }),
      });

      const data = await res.json();
      setResult(data.workflow);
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
        title: "Automation Workflow",
        type: "Automation",
        content: result,
      }),
    });

    alert("Saved to Projects");
  };

  return (
    <div style={styles.wrap}>
      <h1 style={styles.title}>⚙️ Automation Lab</h1>
      <p style={styles.subtitle}>
        Build automation workflows for content, ads, posting, and full systems.
      </p>

      <div style={styles.box}>
        <input
          placeholder="Task (example: Generate TikTok ads daily)"
          value={task}
          onChange={(e) => setTask(e.target.value)}
          style={styles.input}
        />

        <input
          placeholder="Goal (example: Grow brand + get sales)"
          value={goal}
          onChange={(e) => setGoal(e.target.value)}
          style={styles.input}
        />

        <button onClick={runAutomation} style={styles.runBtn}>
          {loading ? "Building..." : "Generate Automation"}
        </button>
      </div>

      {result && (
        <div style={styles.resultBox}>
          <h2>Workflow</h2>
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

  runBtn: {
    padding: "11px 16px",
    borderRadius: 10,
    border: "none",
    background: "linear-gradient(135deg, #22c55e, #06b6d4)",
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
  },

  saveBtn: {
    marginTop: 10,
    padding: "10px 14px",
    borderRadius: 10,
    border: "none",
    background: "#22c55e",
    color: "#fff",
    cursor: "pointer",
  },
};