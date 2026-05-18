type PageKey =
  | "command"
  | "ailab"
  | "buildlab"
  | "projects"
  | "analytics"
  | "vault"
  | "automation"
  | "advideo"
  | "image"
  | "settings";

type Props = {
  setPage: (page: PageKey) => void;
};

export default function AICommandCenter({ setPage }: Props) {
  const cards = [
    {
      title: "AI Lab",
      desc: "Ask Nova for ideas, strategy, copy, scripts, plans, and app help.",
      icon: "🤖",
      page: "ailab" as PageKey,
      glow: "#3b82f6",
    },
    {
      title: "Build Lab",
      desc: "Turn app ideas into full blueprints, features, pages, and launch plans.",
      icon: "🧱",
      page: "buildlab" as PageKey,
      glow: "#a855f7",
    },
    {
      title: "Automation Lab",
      desc: "Create workflows for auto ads, auto content, auto posts, and n8n systems.",
      icon: "⚙️",
      page: "automation" as PageKey,
      glow: "#22c55e",
    },
    {
      title: "Ad Video Generator",
      desc: "Generate scripts, scenes, captions, voiceovers, and ready-to-edit ad plans.",
      icon: "🎬",
      page: "advideo" as PageKey,
      glow: "#f97316",
    },
    {
      title: "Image Generator",
      desc: "Build professional image prompts for ads, app graphics, covers, and branding.",
      icon: "🖼️",
      page: "image" as PageKey,
      glow: "#ec4899",
    },
    {
      title: "Projects",
      desc: "View saved ideas, generated ads, workflows, blueprints, and outputs.",
      icon: "📁",
      page: "projects" as PageKey,
      glow: "#eab308",
    },
    {
      title: "Analytics",
      desc: "Track projects, AI runs, builds, ads, automations, images, and API calls.",
      icon: "📊",
      page: "analytics" as PageKey,
      glow: "#06b6d4",
    },
    {
      title: "API Vault",
      desc: "Store and organize your AI, Firebase, video, image, and automation keys.",
      icon: "🔐",
      page: "vault" as PageKey,
      glow: "#14b8a6",
    },
    {
      title: "Settings",
      desc: "Control Zyverion branding, Nova Brain status, backend info, and system setup.",
      icon: "⚙️",
      page: "settings" as PageKey,
      glow: "#94a3b8",
    },
  ];

  return (
    <div style={styles.wrap}>
      <section style={styles.hero}>
        <div>
          <p style={styles.kicker}>Zyverion Master Build</p>
          <h1 style={styles.heroTitle}>Welcome back, Wizard.</h1>
          <p style={styles.heroText}>
            This is the Digiscope command system for building apps, ads,
            automations, AI tools, and launch-ready projects from one place.
          </p>

          <div style={styles.heroActions}>
            <button onClick={() => setPage("advideo")} style={styles.primaryBtn}>
              Start Ad Generator
            </button>

            <button onClick={() => setPage("automation")} style={styles.secondaryBtn}>
              Build Automation
            </button>
          </div>
        </div>

        <div style={styles.orbBox}>
          <div style={styles.orb}>NOVA</div>
          <p style={styles.orbText}>Brain Online</p>
        </div>
      </section>

      <section style={styles.statsRow}>
        <div style={styles.statCard}>
          <span style={styles.statIcon}>🧠</span>
          <div>
            <h3 style={styles.statNumber}>9</h3>
            <p style={styles.statLabel}>Core Modules</p>
          </div>
        </div>

        <div style={styles.statCard}>
          <span style={styles.statIcon}>⚡</span>
          <div>
            <h3 style={styles.statNumber}>Local</h3>
            <p style={styles.statLabel}>Nova Backend</p>
          </div>
        </div>

        <div style={styles.statCard}>
          <span style={styles.statIcon}>🚀</span>
          <div>
            <h3 style={styles.statNumber}>Phase 4</h3>
            <p style={styles.statLabel}>Upgrade Ready</p>
          </div>
        </div>
      </section>

      <section style={styles.grid}>
        {cards.map((card) => (
          <button
            key={card.title}
            onClick={() => setPage(card.page)}
            style={{
              ...styles.card,
              boxShadow: `0 0 28px ${card.glow}20`,
            }}
          >
            <div
              style={{
                ...styles.iconBubble,
                background: `${card.glow}22`,
                borderColor: `${card.glow}66`,
              }}
            >
              {card.icon}
            </div>

            <h2 style={styles.cardTitle}>{card.title}</h2>
            <p style={styles.cardDesc}>{card.desc}</p>

            <span style={styles.openText}>Open →</span>
          </button>
        ))}
      </section>
    </div>
  );
}

const styles: { [key: string]: React.CSSProperties } = {
  wrap: {
    width: "100%",
  },

  hero: {
    minHeight: 260,
    borderRadius: 28,
    border: "1px solid rgba(255,255,255,0.1)",
    background:
      "linear-gradient(135deg, rgba(37,99,235,0.22), rgba(124,58,237,0.16), rgba(255,255,255,0.05))",
    padding: 28,
    boxSizing: "border-box",
    display: "flex",
    justifyContent: "space-between",
    gap: 24,
    alignItems: "center",
    marginBottom: 22,
    overflow: "hidden",
    position: "relative",
  },

  kicker: {
    margin: 0,
    color: "#93c5fd",
    fontWeight: 800,
    letterSpacing: 1.5,
    textTransform: "uppercase",
    fontSize: 12,
  },

  heroTitle: {
    margin: "10px 0 0",
    fontSize: 44,
    lineHeight: 1,
  },

  heroText: {
    margin: "14px 0 0",
    maxWidth: 720,
    color: "#cbd5e1",
    fontSize: 16,
    lineHeight: 1.6,
  },

  heroActions: {
    display: "flex",
    gap: 12,
    marginTop: 22,
    flexWrap: "wrap",
  },

  primaryBtn: {
    border: "none",
    borderRadius: 14,
    padding: "13px 18px",
    background: "linear-gradient(135deg, #2563eb, #7c3aed)",
    color: "#fff",
    fontWeight: 800,
    cursor: "pointer",
    boxShadow: "0 0 24px rgba(59,130,246,0.35)",
  },

  secondaryBtn: {
    border: "1px solid rgba(255,255,255,0.14)",
    borderRadius: 14,
    padding: "13px 18px",
    background: "rgba(255,255,255,0.07)",
    color: "#fff",
    fontWeight: 800,
    cursor: "pointer",
  },

  orbBox: {
    width: 210,
    height: 210,
    minWidth: 210,
    borderRadius: "50%",
    display: "grid",
    placeItems: "center",
    border: "1px solid rgba(96,165,250,0.35)",
    background:
      "radial-gradient(circle, rgba(96,165,250,0.35), rgba(124,58,237,0.12), transparent 70%)",
    boxShadow: "0 0 70px rgba(96,165,250,0.25)",
    position: "relative",
  },

  orb: {
    width: 130,
    height: 130,
    borderRadius: "50%",
    display: "grid",
    placeItems: "center",
    background: "linear-gradient(135deg, #38bdf8, #8b5cf6)",
    color: "#fff",
    fontWeight: 1000,
    letterSpacing: 2,
    boxShadow: "0 0 35px rgba(56,189,248,0.55)",
  },

  orbText: {
    position: "absolute",
    bottom: 18,
    margin: 0,
    color: "#bfdbfe",
    fontSize: 13,
    fontWeight: 800,
  },

  statsRow: {
    display: "grid",
    gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
    gap: 14,
    marginBottom: 22,
  },

  statCard: {
    border: "1px solid rgba(255,255,255,0.08)",
    borderRadius: 22,
    padding: 18,
    background: "rgba(255,255,255,0.05)",
    display: "flex",
    alignItems: "center",
    gap: 14,
  },

  statIcon: {
    width: 48,
    height: 48,
    borderRadius: 16,
    display: "grid",
    placeItems: "center",
    background: "rgba(255,255,255,0.08)",
    fontSize: 22,
  },

  statNumber: {
    margin: 0,
    fontSize: 22,
  },

  statLabel: {
    margin: "4px 0 0",
    color: "#9ca3af",
    fontSize: 13,
  },

  grid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
    gap: 16,
  },

  card: {
    minHeight: 220,
    textAlign: "left",
    border: "1px solid rgba(255,255,255,0.09)",
    borderRadius: 24,
    padding: 20,
    background: "rgba(255,255,255,0.055)",
    color: "#fff",
    cursor: "pointer",
    transition: "0.2s ease",
  },

  iconBubble: {
    width: 54,
    height: 54,
    borderRadius: 18,
    display: "grid",
    placeItems: "center",
    border: "1px solid",
    fontSize: 25,
    marginBottom: 16,
  },

  cardTitle: {
    margin: 0,
    fontSize: 21,
  },

  cardDesc: {
    margin: "10px 0 0",
    color: "#cbd5e1",
    lineHeight: 1.55,
    fontSize: 14,
  },

  openText: {
    display: "inline-block",
    marginTop: 18,
    color: "#93c5fd",
    fontWeight: 900,
  },
};