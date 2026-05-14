import { useEffect, useState } from "react";
import axios from "axios";

const API = "http://localhost:5000";

export default function Analytics() {
  const [data, setData] = useState(null);

  const loadAnalytics = async () => {
    const res = await axios.get(`${API}/api/analytics`);
    setData(res.data.analytics);
  };

  useEffect(() => {
    loadAnalytics();
  }, []);

  const box = {
    background: "#0f172a",
    border: "1px solid #1e293b",
    borderRadius: 18,
    padding: 20,
  };

  return (
    <div>
      <h1>📊 Analytics</h1>

      <button
        onClick={loadAnalytics}
        style={{
          padding: "10px 14px",
          borderRadius: 12,
          border: "none",
          background: "#facc15",
          fontWeight: "bold",
          cursor: "pointer",
          marginBottom: 20,
        }}
      >
        Refresh
      </button>

      {data && (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 16 }}>
          <div style={box}><h2>{data.adsCreated}</h2><p>Ads Created</p></div>
          <div style={box}><h2>{data.videosPlanned}</h2><p>Videos Planned</p></div>
          <div style={box}><h2>{data.n8nRuns}</h2><p>n8n Runs</p></div>
          <div style={box}><h2>{data.aiCalls}</h2><p>AI Calls</p></div>
          <div style={box}><h2>{data.apiHits}</h2><p>API Hits</p></div>
          <div style={box}><h2>{data.errors}</h2><p>Errors</p></div>
        </div>
      )}
    </div>
  );
}