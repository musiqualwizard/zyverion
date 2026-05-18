import { useEffect, useState } from "react";

type AnalyticsData = {
  projects: number;
  aiRuns: number;
  builds: number;
  apiCalls: number;
  adsGenerated: number;
  automations: number;
  imagesGenerated: number;
  errors: number;
  history: {
    type: string;
    time: string;
  }[];
};

export default function Analytics() {
  const [data, setData] = useState<AnalyticsData | null>(null);

  const loadAnalytics = async () => {
    try {
      const res = await fetch("http://localhost:5000/api/analytics");
      const json = await res.json();
      setData(json);
    } catch (err) {
      setData(null);
    }
  };

  useEffect(() => {
    loadAnalytics();
  }, []);

  const cards = [
    ["Projects", data?.projects || 0, "📁"],
    ["AI Runs", data?.aiRuns || 0, "🤖"],
    ["Builds", data?.builds || 0, "🧱"],
    ["API Calls", data?.apiCalls || 0, "🔌"],
    ["Ads Generated", data?.adsGenerated || 0, "🎬"],
    ["Automations", data?.automations || 0, "⚙️"],
    ["Images", data?.imagesGenerated || 0, "🖼️"],
    ["Errors", data?.errors || 0, "⚠️"],
  ];

  const maxValue = Math.max(
    1,
    ...cards.map((card) => Number(card[1]))
  );

  return (
    <div style={styles.wrap}>
      <h1 style={styles.title}>📊 Analytics</h1>
      <p style={styles.subtitle}>
        Track Zyverion AI usage across projects, AI runs, builds, ads, automations, images, and API calls.
      </p>

      <button onClick={loadAnalytics} style={styles.refreshBtn}>
        Refresh Analytics
      </button>

      <div style={styles.grid}>
        {cards.map((card) => (
          <div key={card[0]} style={styles.card}>
            <span style={styles.icon}>{card[2]}</span>
            <h2 style={styles.number}>{card[1]}</h2>
            <p style={styles.label}>{card[0]}</p>
          </div>
        ))}
      </div>

      <div style={styles.chartBox}>
        <h2 style={styles.sectionTitle}>Usage Chart</h2>

        {cards.map((card) => {
          const value = Number(card[1]);
          const width = `${Math.max(4, (value / maxValue) * 100)}%`;

          return (
            <div key={card[0]} style={styles.barRow}>
              <div style={styles.barLabel}>{card[0]}</div>

              <div style={styles.barTrack}>
                <div style={{ ...styles.barFill, width }} />
              </div>

              <div style={styles.barNumber}>{value}</div>
            </div>
          );
        })}
      </div>

      <div style={styles.historyBox}>
        <h2 style={styles.sectionTitle}>Recent Activity</h2>

        {!data?.history?.length ? (
          <p style={styles.emptyText}>No activity yet.</p>
        ) : (
          <div style={styles.historyList}>
            {data.history.map((item, index) => (
              <div key={index} style={styles.historyItem}>
                <span style={styles.badge}>{item.type}</span>
                <span style={styles.time}>{item.time}</span>
              </div>
            ))}
          </div>
        )}
      </div>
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
    margin: "6px 0 16px",
    color: "#9ca3af",
    maxWidth: 780,
    lineHeight: 1.5,
  },

  refreshBtn: {
    marginBottom: 16,
    padding: "10px 14px",
    borderRadius: 10,
    border: "none",
    background: "#2563eb",
    color: "#fff",
    fontWeight: 700,
    cursor: "pointer",
  },

  grid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
    gap: 14,
    marginBottom: 20,
  },

  card: {
    border: "1px solid rgba(255,255,255,0.08)",
    borderRadius: 18,
    padding: 16,
    background: "rgba(255,255,255,0.045)",
  },

  icon: {
    fontSize: 24,
  },

  number: {
    margin: "10px 0 0",
    fontSize: 34,
  },

  label: {
    margin: "4px 0 0",
    color: "#9ca3af",
  },

  chartBox: {
    border: "1px solid rgba(255,255,255,0.08)",
    borderRadius: 18,
    padding: 16,
    background: "rgba(255,255,255,0.045)",
    marginBottom: 20,
  },

  sectionTitle: {
    margin: "0 0 14px",
    fontSize: 21,
  },

  barRow: {
    display: "grid",
    gridTemplateColumns: "140px 1fr 40px",
    gap: 10,
    alignItems: "center",
    marginBottom: 12,
  },

  barLabel: {
    color: "#dbeafe",
    fontSize: 14,
  },

  barTrack: {
    height: 12,
    borderRadius: 999,
    background: "rgba(255,255,255,0.08)",
    overflow: "hidden",
  },

  barFill: {
    height: "100%",
    borderRadius: 999,
    background: "linear-gradient(135deg, #2563eb, #7c3aed)",
  },

  barNumber: {
    color: "#cbd5e1",
    fontSize: 13,
    textAlign: "right",
  },

  historyBox: {
    border: "1px solid rgba(255,255,255,0.08)",
    borderRadius: 18,
    padding: 16,
    background: "rgba(255,255,255,0.045)",
  },

  emptyText: {
    color: "#9ca3af",
  },

  historyList: {
    display: "flex",
    flexDirection: "column",
    gap: 10,
  },

  historyItem: {
    display: "flex",
    justifyContent: "space-between",
    gap: 12,
    padding: 12,
    borderRadius: 12,
    background: "#0f172a",
  },

  badge: {
    color: "#bfdbfe",
    fontWeight: 800,
  },

  time: {
    color: "#9ca3af",
    fontSize: 13,
  },
};