import React, { useEffect, useState } from "react";
import Dashboard from "./components/Dashboard";
import Analytics from "./components/Analytics";
import AILab from "./components/AILab";
import BuildLab from "./components/BuildLab";
import ApiVault from "./components/ApiVault";
import AutomationLab from "./components/AutomationLab";
import AdStudio from "./components/AdStudio";
import AnimeStudio from "./components/AnimeStudio";
import Settings from "./components/Settings";

type Page =
  | "dashboard"
  | "analytics"
  | "ailab"
  | "buildlab"
  | "vault"
  | "automation"
  | "adstudio"
  | "anime"
  | "settings";

export default function App() {
  const [page, setPage] =
    useState<Page>("dashboard");

  const renderPage = () => {
    switch (page) {
      case "dashboard":
        return <Dashboard />;

      case "analytics":
        return <Analytics />;

      case "ailab":
        return <AILab />;

      case "buildlab":
        return <BuildLab />;

      case "vault":
        return <ApiVault />;

      case "automation":
        return <AutomationLab />;

      case "adstudio":
        return <AdStudio />;

      case "anime":
        return <AnimeStudio />;

      case "settings":
        return <Settings />;

      default:
        return <Dashboard />;
    }
  };

  return (
    <div style={styles.app}>
      {/* SIDEBAR */}
      <aside style={styles.sidebar}>
        <div>
          <h1 style={styles.logo}>
            ⚡ Zyverion
          </h1>

          <p style={styles.version}>
            Digiscope Edition
          </p>
        </div>

        <nav style={styles.nav}>
          <SidebarBtn
            label="🏠 Dashboard"
            active={page === "dashboard"}
            onClick={() =>
              setPage("dashboard")
            }
          />

          <SidebarBtn
            label="📊 Analytics"
            active={page === "analytics"}
            onClick={() =>
              setPage("analytics")
            }
          />

          <SidebarBtn
            label="🧠 AI Lab"
            active={page === "ailab"}
            onClick={() =>
              setPage("ailab")
            }
          />

          <SidebarBtn
            label="🛠 Build Lab"
            active={page === "buildlab"}
            onClick={() =>
              setPage("buildlab")
            }
          />

          <SidebarBtn
            label="🔐 API Vault"
            active={page === "vault"}
            onClick={() =>
              setPage("vault")
            }
          />

          <SidebarBtn
            label="🤖 Automation"
            active={page === "automation"}
            onClick={() =>
              setPage("automation")
            }
          />

          <SidebarBtn
            label="📢 Ad Studio"
            active={page === "adstudio"}
            onClick={() =>
              setPage("adstudio")
            }
          />

          <SidebarBtn
            label="🎬 Anime Studio"
            active={page === "anime"}
            onClick={() =>
              setPage("anime")
            }
          />

          <SidebarBtn
            label="⚙️ Settings"
            active={page === "settings"}
            onClick={() =>
              setPage("settings")
            }
          />
        </nav>

        <div style={styles.bottom}>
          <div style={styles.online}>
            <span style={styles.dot}></span>
            Nova Brain Online
          </div>
        </div>
      </aside>

      {/* MAIN */}
      <main style={styles.main}>
        {renderPage()}
      </main>
    </div>
  );
}

type SidebarBtnProps = {
  label: string;
  active?: boolean;
  onClick: () => void;
};

function SidebarBtn({
  label,
  active,
  onClick,
}: SidebarBtnProps) {
  return (
    <button
      onClick={onClick}
      style={{
        ...styles.sidebarBtn,
        ...(active
          ? styles.sidebarBtnActive
          : {}),
      }}
    >
      {label}
    </button>
  );
}

const styles: {
  [key: string]: React.CSSProperties;
} = {
  app: {
    display: "flex",
    minHeight: "100vh",
    background:
      "linear-gradient(to bottom right, #020617, #0f172a)",
    color: "white",
    fontFamily:
      "Inter, system-ui, sans-serif",
  },

  sidebar: {
    width: 260,
    padding: 24,
    borderRight:
      "1px solid rgba(255,255,255,0.08)",
    display: "flex",
    flexDirection: "column",
    justifyContent: "space-between",
    background:
      "rgba(255,255,255,0.02)",
    backdropFilter: "blur(10px)",
  },

  logo: {
    margin: 0,
    fontSize: 30,
    fontWeight: 900,
  },

  version: {
    marginTop: 4,
    color: "#94a3b8",
    fontSize: 14,
  },

  nav: {
    display: "flex",
    flexDirection: "column",
    gap: 10,
    marginTop: 30,
  },

  sidebarBtn: {
    padding: "14px 16px",
    borderRadius: 14,
    border:
      "1px solid rgba(255,255,255,0.08)",
    background:
      "rgba(255,255,255,0.03)",
    color: "white",
    textAlign: "left",
    cursor: "pointer",
    fontSize: 15,
    fontWeight: 700,
    transition: "0.2s",
  },

  sidebarBtnActive: {
    background:
      "linear-gradient(to right, #06b6d4, #22c55e)",
    color: "white",
    boxShadow:
      "0 0 20px rgba(6,182,212,0.35)",
  },

  main: {
    flex: 1,
    padding: 28,
    overflowY: "auto",
  },

  bottom: {
    marginTop: 30,
  },

  online: {
    display: "flex",
    alignItems: "center",
    gap: 8,
    color: "#22c55e",
    fontWeight: 700,
    fontSize: 14,
  },

  dot: {
    width: 10,
    height: 10,
    borderRadius: "50%",
    background: "#22c55e",
    boxShadow:
      "0 0 12px #22c55e",
  },
};