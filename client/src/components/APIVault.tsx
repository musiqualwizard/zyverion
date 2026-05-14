import { useEffect, useState } from "react";

type KeyItem = {
  id: number;
  name: string;
  service: string;
  key: string;
  createdAt: string;
};

export default function APIVault() {
  const [keys, setKeys] = useState<KeyItem[]>([]);
  const [name, setName] = useState("");
  const [service, setService] = useState("OpenAI");
  const [key, setKey] = useState("");

  useEffect(() => {
    const saved = localStorage.getItem("vstack_api_keys");
    if (saved) {
      setKeys(JSON.parse(saved));
    }
  }, []);

  const saveKeys = (nextKeys: KeyItem[]) => {
    setKeys(nextKeys);
    localStorage.setItem("vstack_api_keys", JSON.stringify(nextKeys));
  };

  const addKey = () => {
    if (!name || !key) return;

    const newKey: KeyItem = {
      id: Date.now(),
      name,
      service,
      key,
      createdAt: new Date().toLocaleString(),
    };

    saveKeys([newKey, ...keys]);
    setName("");
    setKey("");
  };

  const deleteKey = (id: number) => {
    saveKeys(keys.filter((item) => item.id !== id));
  };

  const maskKey = (value: string) => {
    if (value.length <= 8) return "********";
    return `${value.slice(0, 4)}••••••••${value.slice(-4)}`;
  };

  return (
    <div style={styles.wrap}>
      <h1 style={styles.title}>🔐 API Vault</h1>
      <p style={styles.subtitle}>
        Save API keys locally while we keep building the Firebase multi-user vault.
      </p>

      <div style={styles.box}>
        <input
          placeholder="Key nickname"
          value={name}
          onChange={(e) => setName(e.target.value)}
          style={styles.input}
        />

        <select
          value={service}
          onChange={(e) => setService(e.target.value)}
          style={styles.input}
        >
          <option>OpenAI</option>
          <option>Claude</option>
          <option>Firebase</option>
          <option>ElevenLabs</option>
          <option>Kling</option>
          <option>Vidu</option>
          <option>PixVerse</option>
          <option>n8n</option>
          <option>Other</option>
        </select>

        <input
          placeholder="Paste API key"
          value={key}
          onChange={(e) => setKey(e.target.value)}
          style={styles.input}
        />

        <button onClick={addKey} style={styles.saveBtn}>
          Save Key
        </button>
      </div>

      <div style={styles.list}>
        {keys.length === 0 ? (
          <div style={styles.emptyBox}>
            <h2>No keys saved yet</h2>
            <p>Add your OpenAI, Firebase, video, voice, or automation keys here.</p>
          </div>
        ) : (
          keys.map((item) => (
            <div key={item.id} style={styles.card}>
              <div>
                <span style={styles.badge}>{item.service}</span>
                <h2 style={styles.cardTitle}>{item.name}</h2>
                <p style={styles.keyText}>{maskKey(item.key)}</p>
                <p style={styles.date}>{item.createdAt}</p>
              </div>

              <button onClick={() => deleteKey(item.id)} style={styles.deleteBtn}>
                Delete
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

const styles: { [key: string]: React.CSSProperties } = {
  wrap: { width: "100%" },

  title: { margin: 0, fontSize: 28 },

  subtitle: {
    margin: "6px 0 20px",
    color: "#9ca3af",
  },

  box: {
    border: "1px solid rgba(255,255,255,0.08)",
    borderRadius: 16,
    padding: 16,
    background: "rgba(255,255,255,0.04)",
    display: "grid",
    gridTemplateColumns: "1fr 1fr",
    gap: 10,
    marginBottom: 20,
  },

  input: {
    padding: 12,
    borderRadius: 10,
    border: "none",
    background: "#0f172a",
    color: "#fff",
  },

  saveBtn: {
    padding: "12px 16px",
    borderRadius: 10,
    border: "none",
    background: "linear-gradient(135deg, #14b8a6, #2563eb)",
    color: "#fff",
    fontWeight: 800,
    cursor: "pointer",
  },

  list: {
    display: "flex",
    flexDirection: "column",
    gap: 12,
  },

  emptyBox: {
    border: "1px solid rgba(255,255,255,0.08)",
    borderRadius: 18,
    padding: 22,
    background: "rgba(255,255,255,0.04)",
    color: "#cbd5e1",
  },

  card: {
    border: "1px solid rgba(255,255,255,0.08)",
    borderRadius: 18,
    padding: 16,
    background: "rgba(255,255,255,0.045)",
    display: "flex",
    justifyContent: "space-between",
    gap: 12,
    alignItems: "center",
  },

  badge: {
    display: "inline-block",
    padding: "6px 10px",
    borderRadius: 999,
    background: "rgba(20,184,166,0.16)",
    color: "#99f6e4",
    fontSize: 12,
    fontWeight: 800,
  },

  cardTitle: {
    margin: "10px 0 4px",
    fontSize: 20,
  },

  keyText: {
    margin: 0,
    color: "#cbd5e1",
    letterSpacing: 1,
  },

  date: {
    margin: "6px 0 0",
    color: "#9ca3af",
    fontSize: 12,
  },

  deleteBtn: {
    padding: "9px 12px",
    borderRadius: 10,
    border: "none",
    background: "#dc2626",
    color: "#fff",
    cursor: "pointer",
  },
};