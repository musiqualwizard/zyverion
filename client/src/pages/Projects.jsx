export default function Projects() {
  return (
    <div>
      <h1>📁 Projects</h1>
      <p style={sub}>Saved ads, scripts, prompts, video plans, and exports will live here.</p>

      <div style={card}>
        <h2>No projects saved yet</h2>
        <p>Next we will connect Ad Studio so every generated ad can be saved here.</p>
      </div>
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