export default function CommandCenter({ setPage }) {
  return (
    <div>
      <h1>🚀 Command Center</h1>
      <p style={{ color: "#94a3b8" }}>
        Private Zyverion AI control room for ads, automation, analytics, and content creation.
      </p>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(230px, 1fr))", gap: 18 }}>
        <div style={card}>
          <h2>⚡ Ad Studio</h2>
          <p>Create free-credit ad plans and send them to n8n.</p>
          <button style={btn} onClick={() => setPage("ads")}>Open</button>
        </div>

        <div style={card}>
          <h2>📊 Analytics</h2>
          <p>Track ads, video plans, API hits, n8n runs, and errors.</p>
          <button style={btn} onClick={() => setPage("analytics")}>Open</button>
        </div>

        <div style={card}>
          <h2>⚙️ Settings</h2>
          <p>Connect n8n webhook and default ad settings.</p>
          <button style={btn} onClick={() => setPage("settings")}>Open</button>
        </div>
      </div>
    </div>
  );
}

const card = {
  background: "#0f172a",
  border: "1px solid #1e293b",
  borderRadius: 18,
  padding: 20,
};

const btn = {
  padding: "10px 14px",
  borderRadius: 12,
  border: "none",
  background: "#facc15",
  fontWeight: "bold",
  cursor: "pointer",
};