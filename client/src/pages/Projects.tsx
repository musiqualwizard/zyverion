import { useEffect, useState } from "react";

type Project = {
  id: number;
  title: string;
  type: string;
  content: string;
  createdAt: string;
};

export default function Projects() {
  const [projects, setProjects] = useState<Project[]>([]);

  const loadProjects = async () => {
    try {
      const res = await fetch("http://localhost:5000/api/projects");
      const data = await res.json();
      setProjects(data);
    } catch (err) {
      setProjects([]);
    }
  };

  useEffect(() => {
    loadProjects();
  }, []);

  return (
    <div style={styles.wrap}>
      <h1 style={styles.title}>📁 Projects</h1>
      <p style={styles.subtitle}>
        Everything you save from AI Lab, Build Lab, Ads, Images, and Automation shows here.
      </p>

      <button onClick={loadProjects} style={styles.refreshBtn}>
        Refresh Projects
      </button>

      {projects.length === 0 ? (
        <div style={styles.emptyBox}>
          <h2>No saved projects yet</h2>
          <p>Generate something from one of the labs and press Save to Projects.</p>
        </div>
      ) : (
        <div style={styles.grid}>
          {projects.map((project) => (
            <div key={project.id} style={styles.card}>
              <div style={styles.cardTop}>
                <span style={styles.badge}>{project.type}</span>
                <span style={styles.date}>{project.createdAt}</span>
              </div>

              <h2 style={styles.cardTitle}>{project.title}</h2>

              <pre style={styles.content}>{project.content}</pre>
            </div>
          ))}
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
    margin: "6px 0 16px",
    color: "#9ca3af",
    maxWidth: 760,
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

  emptyBox: {
    border: "1px solid rgba(255,255,255,0.08)",
    borderRadius: 18,
    padding: 22,
    background: "rgba(255,255,255,0.04)",
    color: "#cbd5e1",
  },

  grid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))",
    gap: 16,
  },

  card: {
    border: "1px solid rgba(255,255,255,0.08)",
    borderRadius: 18,
    padding: 16,
    background: "rgba(255,255,255,0.045)",
  },

  cardTop: {
    display: "flex",
    justifyContent: "space-between",
    gap: 10,
    alignItems: "center",
    marginBottom: 10,
  },

  badge: {
    padding: "6px 10px",
    borderRadius: 999,
    background: "rgba(59,130,246,0.18)",
    color: "#bfdbfe",
    fontSize: 12,
    fontWeight: 800,
  },

  date: {
    color: "#9ca3af",
    fontSize: 12,
  },

  cardTitle: {
    margin: "0 0 12px",
    fontSize: 20,
  },

  content: {
    whiteSpace: "pre-wrap",
    background: "#0f172a",
    borderRadius: 12,
    padding: 12,
    color: "#e5e7eb",
    maxHeight: 360,
    overflow: "auto",
  },
};