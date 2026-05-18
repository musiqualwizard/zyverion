import React, { useState, useEffect } from "react";

const API = "http://localhost:5000";

// ── Types ────────────────────────────────────────────────────────

type AnimeType = "Fight Scene" | "Transformation" | "Villain Intro" | "Emotional Moment" | "Training Montage" | "Trailer" | "Final Attack" | "Power Reveal";

type AnimeCharacter = {
  name: string;
  role: string;
  age: string;
  outfit: string;
  hair: string;
  powers: string;
  personality: string;
  referencePrompt: string;
  imageUrl?: string;
};

type AnimeProject = {
  id: string;
  title: string;
  animeStyle: string;
  genre: string;
  worldDescription: string;
  mainCharacters: AnimeCharacter[];
  characterReferencePrompts: string[];
  visualStylePrompt: string;
  episodes: AnimeEpisode[];
  createdAt: string;
  updatedAt: string;
};

type AnimeEpisode = {
  episodeNumber: number;
  title: string;
  logline: string;
  idea: string;
  animeType: string;
  script: string[];
  createdAt: string;
};

type AnimePackage = {
  title: string;
  logline: string;
  episodeConcept: string;
  script: string[];
  scenes: { sceneNumber: number; description: string; action: string; cameraAngle: string; lighting: string }[];
  captions: string[];
  imagePrompts: string[];
  videoPrompts: string[];
  musicVibe: string;
  soundEffects: string[];
};

type AnimeScene = {
  sceneNumber: number;
  text: string;
  imagePrompt: string;
  motionPrompt: string;
  imageUrl?: string;
};

type KlingJob = {
  sceneNumber: number;
  taskId: string;
  status: string;
  videoUrl?: string;
  prompt: string;
};

// ── Constants ────────────────────────────────────────────────────

const ANIME_TYPES: AnimeType[] = ["Fight Scene", "Transformation", "Villain Intro", "Emotional Moment", "Training Montage", "Trailer", "Final Attack", "Power Reveal"];
const ANIME_GENRES = ["shonen", "shojo", "isekai", "mecha", "cyberpunk", "dark fantasy", "psychological", "sports"];

const QUICK_IDEAS = [
  "A young warrior unlocks blue lightning powers and fights a shadow demon in the rain",
  "A quiet kid reveals golden dragon energy in the schoolyard during a bully confrontation",
  "Two brothers with opposite powers clash on a rooftop during a thunderstorm — only one can walk away",
  "A villain steps out of a void portal and freezes the whole city with a single look",
];

const SCENE_STARTERS = [
  "Scene 1 — Opening cinematic shot:",
  "Scene 2 — Hero introduction and emotional close-up:",
  "Scene 3 — Enemy reveal with dramatic power surge:",
  "Scene 4 — First clash with speed lines and impact frames:",
  "Scene 5 — Transformation and energy explosion:",
];

const BLANK_CHAR: Partial<AnimeCharacter> = { name: "", role: "", age: "", outfit: "", hair: "", powers: "", personality: "" };

// ── Component ────────────────────────────────────────────────────

export default function AnimeStudio() {
  // Core input
  const [idea, setIdea] = useState("");
  const [animeType, setAnimeType] = useState<AnimeType>("Fight Scene");
  const [animeStyle, setAnimeStyle] = useState("Modern cinematic shonen anime, glowing energy, dramatic lighting, sharp line art");
  const [genre, setGenre] = useState("shonen");

  // Package result
  const [animePackage, setAnimePackage] = useState<AnimePackage | null>(null);

  // Scenes
  const [scenes, setScenes] = useState<AnimeScene[]>([]);
  const [selectedIndex, setSelectedIndex] = useState(0);

  // Kling
  const [klingJobs, setKlingJobs] = useState<KlingJob[]>([]);

  // Video
  const [renderedVideo, setRenderedVideo] = useState<any>(null);

  // Projects
  const [projects, setProjects] = useState<AnimeProject[]>([]);
  const [currentProject, setCurrentProject] = useState<AnimeProject | null>(null);
  const [showProjects, setShowProjects] = useState(false);
  const [showNewProject, setShowNewProject] = useState(false);
  const [newProjTitle, setNewProjTitle] = useState("");
  const [newProjGenre, setNewProjGenre] = useState("shonen");
  const [newProjWorld, setNewProjWorld] = useState("");
  const [newProjStyle, setNewProjStyle] = useState("");
  const [newProjChars, setNewProjChars] = useState<Partial<AnimeCharacter>[]>([{ ...BLANK_CHAR }]);
  const [addEpisodeIdea, setAddEpisodeIdea] = useState("");
  const [showAddEpisode, setShowAddEpisode] = useState(false);

  // UI
  const [loading, setLoading] = useState(false);
  const [activeStep, setActiveStep] = useState("");
  const [error, setError] = useState("");
  const [savedPlan, setSavedPlan] = useState(false);

  useEffect(() => { fetchProjects(); }, []);

  // ── HTTP helpers ────────────────────────────────────────────────

  async function requestJson(endpoint: string, payload: object) {
    const res = await fetch(`${API}${endpoint}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
    const data = await res.json();
    if (!data.success) throw new Error(data.error || data.message || `Request failed: ${endpoint}`);
    return data;
  }

  async function requestGet(endpoint: string) {
    const res = await fetch(`${API}${endpoint}`);
    const data = await res.json();
    if (!data.success) throw new Error(data.error || `GET failed: ${endpoint}`);
    return data;
  }

  async function requestDelete(endpoint: string) {
    const res = await fetch(`${API}${endpoint}`, { method: "DELETE" });
    const data = await res.json();
    if (!data.success) throw new Error(data.error || `DELETE failed: ${endpoint}`);
    return data;
  }

  function copyText(text: string) { navigator.clipboard.writeText(text || ""); }

  function statusColor(s: string) {
    if (s === "completed" || s === "succeed") return "#22c55e";
    if (s === "failed" || s === "error") return "#f87171";
    if (s === "processing" || s === "running") return "#facc15";
    return "#94a3b8";
  }

  // ── Project actions ────────────────────────────────────────────

  async function fetchProjects() {
    try {
      const data = await requestGet("/api/anime/projects");
      setProjects(data.projects || []);
    } catch {}
  }

  async function createProject() {
    if (!newProjTitle.trim()) { setError("Project title required."); return; }
    setLoading(true); setActiveStep("Creating project..."); setError("");
    try {
      const chars: AnimeCharacter[] = newProjChars
        .filter((c) => c.name?.trim())
        .map((c) => ({
          name: c.name || "",
          role: c.role || "",
          age: c.age || "",
          outfit: c.outfit || "",
          hair: c.hair || "",
          powers: c.powers || "",
          personality: c.personality || "",
          referencePrompt: `Character: ${c.name}, ${c.role}, age ${c.age}. Outfit: ${c.outfit}. Hair: ${c.hair}. Powers: ${c.powers}. Personality: ${c.personality}.`,
        }));

      const data = await requestJson("/api/anime/projects", {
        title: newProjTitle,
        animeStyle: newProjStyle || animeStyle,
        genre: newProjGenre,
        worldDescription: newProjWorld,
        mainCharacters: chars,
        visualStylePrompt: newProjStyle,
      });
      setProjects((prev) => [...prev, data.project]);
      setCurrentProject(data.project);
      setShowNewProject(false);
      setNewProjTitle(""); setNewProjGenre("shonen"); setNewProjWorld(""); setNewProjStyle("");
      setNewProjChars([{ ...BLANK_CHAR }]);
      setAnimeStyle(data.project.animeStyle);
    } catch (err: any) { setError(err.message); }
    finally { setLoading(false); setActiveStep(""); }
  }

  async function deleteProject(id: string) {
    try {
      await requestDelete(`/api/anime/projects/${id}`);
      setProjects((prev) => prev.filter((p) => p.id !== id));
      if (currentProject?.id === id) setCurrentProject(null);
    } catch (err: any) { setError(err.message); }
  }

  async function addEpisode() {
    if (!currentProject) return;
    if (!addEpisodeIdea.trim()) { setError("Enter an episode idea."); return; }
    setLoading(true); setActiveStep("Generating new episode..."); setError("");
    try {
      const data = await requestJson(`/api/anime/project/${currentProject.id}/add-episode`, {
        idea: addEpisodeIdea,
        animeType,
      });
      setCurrentProject(data.project);
      setProjects((prev) => prev.map((p) => p.id === data.project.id ? data.project : p));
      // Load the episode as scenes for generation
      const ep = data.episode;
      if (ep?.scenes?.length) {
        const charRefs = currentProject.characterReferencePrompts;
        const built: AnimeScene[] = ep.scenes.map((s: any, i: number) => ({
          sceneNumber: s.sceneNumber,
          text: s.description,
          imagePrompt: ep.imagePrompts?.[i] || `Vertical 9:16 anime keyframe. Style: ${currentProject.animeStyle}. ${s.description}. ${charRefs.join(" ")}`,
          motionPrompt: ep.videoPrompts?.[i] || `Vertical 9:16 anime video. Style: ${currentProject.animeStyle}. ${s.description}. ${charRefs.join(" ")}`,
        }));
        setScenes(built);
        setSelectedIndex(0);
        setKlingJobs([]);
        setRenderedVideo(null);
      }
      setShowAddEpisode(false);
      setAddEpisodeIdea("");
    } catch (err: any) { setError(err.message); }
    finally { setLoading(false); setActiveStep(""); }
  }

  // ── Generation actions ──────────────────────────────────────────

  async function randomPrompt() {
    setLoading(true); setActiveStep("Generating random prompt..."); setError("");
    try {
      const data = await requestJson("/api/anime/random-prompt", { genre });
      setIdea(data.idea);
    } catch (err: any) { setError(err.message); }
    finally { setLoading(false); setActiveStep(""); }
  }

  async function generatePackage() {
    if (!idea.trim()) { setError("Enter an anime idea first."); return; }
    setLoading(true); setActiveStep("Generating anime package..."); setError("");
    setAnimePackage(null); setSavedPlan(false);
    try {
      const charRefs = currentProject?.characterReferencePrompts || [];
      const data = await requestJson("/api/anime-studio", { idea, animeType, animeStyle, characterRefs: charRefs });
      const pkg: AnimePackage = {
        title: data.title || "Untitled",
        logline: data.logline || "",
        episodeConcept: data.episodeConcept || "",
        script: data.script || [],
        scenes: data.scenes || [],
        captions: data.captions || [],
        imagePrompts: data.imagePrompts || [],
        videoPrompts: data.videoPrompts || [],
        musicVibe: data.musicVibe || "",
        soundEffects: data.soundEffects || [],
      };
      setAnimePackage(pkg);
      // Auto-build scenes from package
      buildScenesFromPackage(pkg);
    } catch (err: any) { setError(err.message); }
    finally { setLoading(false); setActiveStep(""); }
  }

  function buildScenesFromPackage(pkg: AnimePackage) {
    const charRefs = currentProject?.characterReferencePrompts || [];
    const built: AnimeScene[] = (pkg.scenes.length ? pkg.scenes : Array.from({ length: 5 }, (_, i) => ({ sceneNumber: i + 1, description: pkg.script[i] || idea, action: "", cameraAngle: "", lighting: "" }))).map((s, i) => ({
      sceneNumber: s.sceneNumber,
      text: s.description,
      imagePrompt: pkg.imagePrompts[i] || `Vertical 9:16 anime keyframe. Style: ${animeStyle}. ${s.description}. ${charRefs.join(" ")} No text on image.`,
      motionPrompt: pkg.videoPrompts[i] || `Vertical 9:16 anime video. Style: ${animeStyle}. ${s.description}. ${charRefs.join(" ")} Full animation, dynamic camera.`,
    }));
    setScenes(built);
    setSelectedIndex(0);
    setKlingJobs([]);
    setRenderedVideo(null);
  }

  function buildScenesManual() {
    if (!idea.trim()) { setError("Enter an anime idea first."); return; }
    setError(""); setSavedPlan(false);
    const charRefs = currentProject?.characterReferencePrompts || [];
    const charCtx = charRefs.join(" ");
    const built: AnimeScene[] = SCENE_STARTERS.map((starter, i) => {
      const text = `${starter} ${idea}`;
      return {
        sceneNumber: i + 1,
        text,
        imagePrompt: `Vertical 9:16 anime keyframe. Style: ${animeStyle}. ${text}. ${charCtx} Detailed anime art, dramatic lighting, glowing effects, cinematic composition. No text.`,
        motionPrompt: `Vertical 9:16 cinematic anime video clip. ${text}. ${charCtx} Full character movement, cinematic camera, glowing energy, impact frames, speed lines. TikTok/Shorts ready.`,
      };
    });
    setScenes(built);
    setSelectedIndex(0);
    setKlingJobs([]);
    setRenderedVideo(null);
  }

  async function loadImages() {
    if (!scenes.length) { setError("Build scenes first."); return; }
    setLoading(true); setActiveStep("Generating scene images..."); setError("");
    try {
      const charRefs = currentProject?.characterReferencePrompts || [];
      const data = await requestJson("/api/anime/generate-images", {
        scenes: scenes.map((s) => ({ text: s.text, imagePrompt: s.imagePrompt, duration: 5 })),
        animeStyle,
        characterRefs: charRefs,
        visualStylePrompt: currentProject?.visualStylePrompt || "",
      });
      const imgs: any[] = data.images || [];
      setScenes((prev) => prev.map((s, i) => ({ ...s, imageUrl: imgs[i]?.imageUrl || s.imageUrl })));
    } catch (err: any) { setError(err.message); }
    finally { setLoading(false); setActiveStep(""); }
  }

  async function getVideoPrompts() {
    if (!scenes.length) { setError("Build scenes first."); return; }
    setLoading(true); setActiveStep("Generating video prompts..."); setError("");
    try {
      const data = await requestJson("/api/anime/generate-video-clips", {
        scenes: scenes.map((s) => ({ text: s.motionPrompt, duration: 5 })),
        animeStyle,
      });
      const clips: any[] = data.clips || data.scenes || [];
      if (clips.length) {
        setScenes((prev) => prev.map((s, i) => ({
          ...s,
          motionPrompt: clips[i]?.klingPrompt || clips[i]?.videoPrompt || s.motionPrompt,
        })));
      }
    } catch (err: any) { setError(err.message); }
    finally { setLoading(false); setActiveStep(""); }
  }

  async function renderVideo() {
    if (!scenes.length) { setError("Build scenes first."); return; }
    setLoading(true); setActiveStep("Rendering MP4..."); setError("");
    try {
      const data = await requestJson("/api/anime/render-video", {
        scenes: scenes.map((s) => ({ text: s.text, imageUrl: s.imageUrl || "" })),
        title: animePackage?.title || currentProject?.title || "Anime Studio",
        images: scenes.map((s) => ({ imageUrl: s.imageUrl, text: s.text })),
      });
      setRenderedVideo(data);
    } catch (err: any) { setError(err.message); }
    finally { setLoading(false); setActiveStep(""); }
  }

  async function sendSceneToKling() {
    const scene = scenes[selectedIndex];
    if (!scene) { setError("Select a scene first."); return; }
    setLoading(true); setActiveStep(`Sending Scene ${scene.sceneNumber} to Kling...`); setError("");
    try {
      const data = await requestJson("/api/kling/render-scene", {
        klingPrompt: scene.motionPrompt,
        imageUrl: scene.imageUrl || "",
        duration: 5,
        aspectRatio: "9:16",
      });
      const job: KlingJob = {
        sceneNumber: scene.sceneNumber,
        taskId: data.taskId || data.task_id || "pending",
        status: data.status || "submitted",
        videoUrl: data.videoUrl || "",
        prompt: scene.motionPrompt,
      };
      setKlingJobs((prev) => [...prev.filter((j) => j.sceneNumber !== scene.sceneNumber), job]);
    } catch (err: any) { setError(err.message); }
    finally { setLoading(false); setActiveStep(""); }
  }

  async function sendAllToKling() {
    if (!scenes.length) { setError("Build scenes first."); return; }
    setLoading(true); setActiveStep("Sending all scenes to Kling..."); setError("");
    try {
      const data = await requestJson("/api/kling/render-batch", {
        scenes: scenes.map((s) => ({ klingPrompt: s.motionPrompt, imageUrl: s.imageUrl || "", duration: 5 })),
        animeStyle,
      });
      const results: any[] = data.batch?.jobs || data.jobs || [];
      setKlingJobs(scenes.map((s, i) => ({
        sceneNumber: s.sceneNumber,
        taskId: results[i]?.taskId || results[i]?.task_id || `batch-${s.sceneNumber}`,
        status: results[i]?.status || "submitted",
        videoUrl: results[i]?.videoUrl || "",
        prompt: s.motionPrompt,
      })));
    } catch (err: any) { setError(err.message); }
    finally { setLoading(false); setActiveStep(""); }
  }

  async function checkStatus(job: KlingJob) {
    setLoading(true); setActiveStep(`Checking Scene ${job.sceneNumber}...`); setError("");
    try {
      const res = await fetch(`${API}/api/kling/status/${job.taskId}`);
      const data = await res.json();
      setKlingJobs((prev) => prev.map((j) =>
        j.taskId === job.taskId ? { ...j, status: data.status || j.status, videoUrl: data.videoUrl || j.videoUrl } : j
      ));
    } catch (err: any) { setError(err.message); }
    finally { setLoading(false); setActiveStep(""); }
  }

  async function savePlan() {
    if (!scenes.length && !animePackage) { setError("Generate something first."); return; }
    setLoading(true); setActiveStep("Saving plan..."); setError("");
    try {
      await requestJson("/api/anime/export-plan", {
        animeData: { animeType, idea, animeStyle, animePackage, scenes, klingJobs },
      });
      setSavedPlan(true);
    } catch (err: any) { setError(err.message); }
    finally { setLoading(false); setActiveStep(""); }
  }

  const selectedScene = scenes[selectedIndex];
  const charRefs = currentProject?.characterReferencePrompts || [];

  return (
    <div style={page}>
      {/* ── Header ── */}
      <div style={hero}>
        <div>
          <p style={eyebrow}>ANIME STUDIO AI — ZYVERION</p>
          <h1 style={titleStyle}>Cinematic Anime Engine</h1>
          <p style={subtitleStyle}>
            {currentProject
              ? `Project: ${currentProject.title} — ${currentProject.episodes.length} episode${currentProject.episodes.length !== 1 ? "s" : ""}`
              : "Build anime clips with consistent characters, images, and Kling video generation."}
          </p>
        </div>
        <div style={{ display: "flex", gap: 10, flexShrink: 0 }}>
          <button style={ghostBtn} onClick={() => { setShowProjects((v) => !v); fetchProjects(); }}>
            {showProjects ? "Hide Projects" : "Projects"}
          </button>
          {currentProject && (
            <button style={dangerOutlineBtn} onClick={() => setCurrentProject(null)}>
              Close Project
            </button>
          )}
        </div>
      </div>

      {/* ── Projects Panel ── */}
      {showProjects && (
        <div style={card}>
          <div style={sectionHeader}>
            <div>
              <h2 style={{ margin: 0 }}>Saved Projects</h2>
              <p style={muted}>{projects.length} project{projects.length !== 1 ? "s" : ""} saved.</p>
            </div>
            <button style={btn} onClick={() => setShowNewProject((v) => !v)} disabled={loading}>
              {showNewProject ? "Cancel" : "+ New Project"}
            </button>
          </div>

          {/* New Project Form */}
          {showNewProject && (
            <div style={innerCard}>
              <h3 style={{ margin: "0 0 12px", color: "#38bdf8" }}>Create New Project</h3>
              <label style={label}>Title</label>
              <input value={newProjTitle} onChange={(e) => setNewProjTitle(e.target.value)} style={inputStyle} placeholder="My Anime Series" />
              <label style={label}>Genre</label>
              <select value={newProjGenre} onChange={(e) => setNewProjGenre(e.target.value)} style={selectStyle}>
                {ANIME_GENRES.map((g) => <option key={g}>{g}</option>)}
              </select>
              <label style={label}>World Description</label>
              <textarea value={newProjWorld} onChange={(e) => setNewProjWorld(e.target.value)} style={textareaSmall} placeholder="A world where 10% of humans are born with elemental powers..." />
              <label style={label}>Visual Style Prompt</label>
              <textarea value={newProjStyle} onChange={(e) => setNewProjStyle(e.target.value)} style={textareaSmall} placeholder="Modern cinematic shonen, glowing energy auras, sharp line art, dark backgrounds..." />
              <label style={label}>Main Characters</label>
              {newProjChars.map((ch, ci) => (
                <div key={ci} style={charFormRow}>
                  <input placeholder="Name" value={ch.name || ""} onChange={(e) => setNewProjChars((prev) => prev.map((c, i) => i === ci ? { ...c, name: e.target.value } : c))} style={{ ...inputStyle, flex: 1 }} />
                  <input placeholder="Role (hero/villain)" value={ch.role || ""} onChange={(e) => setNewProjChars((prev) => prev.map((c, i) => i === ci ? { ...c, role: e.target.value } : c))} style={{ ...inputStyle, flex: 1 }} />
                  <input placeholder="Powers" value={ch.powers || ""} onChange={(e) => setNewProjChars((prev) => prev.map((c, i) => i === ci ? { ...c, powers: e.target.value } : c))} style={{ ...inputStyle, flex: 2 }} />
                  <input placeholder="Outfit" value={ch.outfit || ""} onChange={(e) => setNewProjChars((prev) => prev.map((c, i) => i === ci ? { ...c, outfit: e.target.value } : c))} style={{ ...inputStyle, flex: 2 }} />
                  <input placeholder="Hair" value={ch.hair || ""} onChange={(e) => setNewProjChars((prev) => prev.map((c, i) => i === ci ? { ...c, hair: e.target.value } : c))} style={{ ...inputStyle, flex: 1 }} />
                  {ci > 0 && (
                    <button style={tinyDangerBtn} onClick={() => setNewProjChars((prev) => prev.filter((_, i) => i !== ci))}>✕</button>
                  )}
                </div>
              ))}
              <button style={ghostBtn} onClick={() => setNewProjChars((prev) => [...prev, { ...BLANK_CHAR }])}>+ Add Character</button>
              <div style={{ marginTop: 14 }}>
                <button style={btn} onClick={createProject} disabled={loading}>Save Project</button>
              </div>
            </div>
          )}

          {/* Project List */}
          {projects.length > 0 ? (
            <div style={{ display: "grid", gap: 10, marginTop: showNewProject ? 14 : 0 }}>
              {projects.map((p) => (
                <div key={p.id} style={{ ...jobRow, ...(currentProject?.id === p.id ? { border: "1px solid rgba(56,189,248,0.4)" } : {}) }}>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <strong style={{ color: "#e2e8f0" }}>{p.title}</strong>
                    <span style={{ color: "#475569", fontSize: 12, marginLeft: 10 }}>{p.genre}</span>
                    <p style={{ ...muted, margin: "2px 0 0", fontSize: 12 }}>
                      {p.episodes.length} episode{p.episodes.length !== 1 ? "s" : ""} · {p.mainCharacters.length} character{p.mainCharacters.length !== 1 ? "s" : ""} · {new Date(p.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                  <div style={{ display: "flex", gap: 8, flexShrink: 0 }}>
                    <button style={smallBtn} onClick={() => { setCurrentProject(p); setAnimeStyle(p.animeStyle); setShowProjects(false); }}>
                      Load
                    </button>
                    <button style={tinyDangerBtn} onClick={() => deleteProject(p.id)}>Delete</button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p style={{ ...muted, marginTop: 10 }}>No projects yet. Create one to save characters and episodes.</p>
          )}
        </div>
      )}

      {/* ── Current Project Card ── */}
      {currentProject && (
        <div style={{ ...card, borderColor: "rgba(56,189,248,0.2)" }}>
          <div style={sectionHeader}>
            <div>
              <h2 style={{ margin: 0, color: "#38bdf8" }}>{currentProject.title}</h2>
              <p style={muted}>{currentProject.genre} · {currentProject.animeStyle.slice(0, 60)}</p>
            </div>
            <button style={goldOutlineBtn} onClick={() => setShowAddEpisode((v) => !v)} disabled={loading}>
              {showAddEpisode ? "Cancel" : "+ Add Episode"}
            </button>
          </div>

          {showAddEpisode && (
            <div style={innerCard}>
              <label style={label}>New Episode Idea</label>
              <textarea value={addEpisodeIdea} onChange={(e) => setAddEpisodeIdea(e.target.value)} style={textareaSmall} placeholder="The hero faces their rival in the final tournament round..." disabled={loading} />
              <button style={btn} onClick={addEpisode} disabled={loading}>Generate Episode</button>
            </div>
          )}

          {/* Character Cards */}
          {currentProject.mainCharacters.length > 0 && (
            <div>
              <p style={{ ...label, marginTop: 12 }}>Characters</p>
              <div style={charGrid}>
                {currentProject.mainCharacters.map((ch, i) => (
                  <div key={i} style={charCard}>
                    <div style={charAvatarBox}>
                      {ch.imageUrl
                        ? <img src={ch.imageUrl} alt={ch.name} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                        : <span style={{ fontSize: 28 }}>⚡</span>}
                    </div>
                    <div style={{ padding: "8px 10px 10px" }}>
                      <strong style={{ color: "#38bdf8", fontSize: 13 }}>{ch.name}</strong>
                      <p style={{ color: "#94a3b8", fontSize: 11, margin: "3px 0 0" }}>{ch.role}</p>
                      {ch.powers && <p style={{ color: "#facc15", fontSize: 11, margin: "3px 0 0" }}>{ch.powers}</p>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Episodes List */}
          {currentProject.episodes.length > 0 && (
            <div style={{ marginTop: 16 }}>
              <p style={{ ...label, marginTop: 0 }}>Episodes</p>
              <div style={{ display: "grid", gap: 8 }}>
                {currentProject.episodes.map((ep) => (
                  <div key={ep.episodeNumber} style={episodeRow}>
                    <span style={{ color: "#38bdf8", fontWeight: 900, fontSize: 13 }}>Ep {ep.episodeNumber}</span>
                    <span style={{ color: "#e2e8f0", fontSize: 13, flex: 1 }}>{ep.title || ep.idea}</span>
                    <span style={{ color: "#475569", fontSize: 11 }}>{new Date(ep.createdAt).toLocaleDateString()}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ── Main Input Card ── */}
      <div style={card}>
        <div style={sectionHeader}>
          <div>
            <h2 style={{ margin: 0 }}>Anime Idea</h2>
            <p style={muted}>Pick a starter, roll a random prompt, or write your own.</p>
          </div>
          <button style={ghostBtn} onClick={() => { setIdea(""); setError(""); }} disabled={loading}>Clear</button>
        </div>

        <div style={quickGrid}>
          {QUICK_IDEAS.map((q, i) => (
            <button key={i} style={quickBtn} onClick={() => setIdea(q)} disabled={loading}>
              {q.length > 62 ? q.slice(0, 60) + "…" : q}
            </button>
          ))}
        </div>

        <div style={{ display: "flex", gap: 10, marginBottom: 14, flexWrap: "wrap" }}>
          <div style={{ flex: 1, minWidth: 140 }}>
            <label style={label}>Anime Type</label>
            <select value={animeType} onChange={(e) => setAnimeType(e.target.value as AnimeType)} style={selectStyle} disabled={loading}>
              {ANIME_TYPES.map((t) => <option key={t}>{t}</option>)}
            </select>
          </div>
          <div style={{ flex: 1, minWidth: 120 }}>
            <label style={label}>Genre</label>
            <select value={genre} onChange={(e) => setGenre(e.target.value)} style={selectStyle} disabled={loading}>
              {ANIME_GENRES.map((g) => <option key={g}>{g}</option>)}
            </select>
          </div>
        </div>

        <label style={label}>Idea</label>
        <textarea
          value={idea}
          onChange={(e) => setIdea(e.target.value)}
          placeholder="A young warrior unlocks blue lightning powers and fights a shadow demon in the rain..."
          style={textarea}
          disabled={loading}
        />

        <label style={label}>Visual Style</label>
        <textarea
          value={animeStyle}
          onChange={(e) => setAnimeStyle(e.target.value)}
          style={textareaSmall}
          disabled={loading}
        />

        {charRefs.length > 0 && (
          <p style={{ ...muted, fontSize: 12, marginBottom: 10 }}>
            🎭 {charRefs.length} character ref{charRefs.length !== 1 ? "s" : ""} from <strong>{currentProject?.title}</strong> will be injected into all prompts.
          </p>
        )}

        <div style={buttonRow}>
          <button style={cyanOutlineBtn} onClick={randomPrompt} disabled={loading}>🎲 Random Prompt</button>
          <button style={btn} onClick={generatePackage} disabled={loading}>⚡ Generate Package</button>
          <button style={goldOutlineBtn} onClick={buildScenesManual} disabled={loading}>Build 5 Scenes</button>

          {scenes.length > 0 && (
            <>
              <button style={purpleBtn} onClick={loadImages} disabled={loading}>🖼️ Generate Images</button>
              <button style={blueBtn} onClick={getVideoPrompts} disabled={loading}>🎥 Video Prompts</button>
              <button style={greenBtn} onClick={renderVideo} disabled={loading}>🎬 Render MP4</button>
              <button style={pinkBtn} onClick={sendSceneToKling} disabled={loading}>
                Send Scene {selectedIndex + 1} to Kling
              </button>
              <button style={orangeBtn} onClick={sendAllToKling} disabled={loading}>Send All to Kling</button>
            </>
          )}

          {(scenes.length > 0 || animePackage) && (
            <button style={ghostBtn} onClick={savePlan} disabled={loading}>
              {savedPlan ? "✓ Saved" : "Save Plan"}
            </button>
          )}
        </div>

        {loading && <p style={working}>Working… {activeStep}</p>}
        {error && <p style={errorStyle}>{error}</p>}
      </div>

      {/* ── Package Output ── */}
      {animePackage && (
        <div style={card}>
          <div style={sectionHeader}>
            <div>
              <h2 style={{ margin: 0 }}>{animePackage.title}</h2>
              <p style={muted}>{animePackage.logline}</p>
            </div>
            <button style={copyBtn} onClick={() => copyText(JSON.stringify(animePackage, null, 2))}>Copy JSON</button>
          </div>

          {animePackage.episodeConcept && (
            <p style={{ color: "#cbd5e1", fontSize: 14, marginBottom: 12 }}>{animePackage.episodeConcept}</p>
          )}

          <div style={scriptBox}>
            {animePackage.script.map((line, i) => (
              <p key={i} style={scriptLine}>
                <span style={numberBadge}>{i + 1}</span>
                {line}
              </p>
            ))}
          </div>

          <div style={{ display: "flex", gap: 10, marginTop: 12, flexWrap: "wrap" }}>
            <details style={{ flex: 1 }}>
              <summary style={summaryStyle}>🎵 Music: {animePackage.musicVibe}</summary>
              <p style={{ color: "#94a3b8", fontSize: 13, marginTop: 6 }}>SFX: {animePackage.soundEffects.join(", ")}</p>
            </details>
            <details style={{ flex: 1 }}>
              <summary style={summaryStyle}>📋 Captions ({animePackage.captions.length})</summary>
              {animePackage.captions.map((c, i) => <p key={i} style={{ color: "#94a3b8", fontSize: 12, margin: "4px 0" }}>{i + 1}. {c}</p>)}
            </details>
          </div>
        </div>
      )}

      {/* ── Scenes Grid ── */}
      {scenes.length > 0 && (
        <div style={card}>
          <div style={sectionHeader}>
            <div>
              <h2 style={{ margin: 0 }}>Scenes</h2>
              <p style={muted}>Click to select. Use "Send Scene" to submit one scene to Kling.</p>
            </div>
            <span style={providerBadge}>{scenes.length} scenes</span>
          </div>

          <div style={sceneGrid}>
            {scenes.map((scene, i) => (
              <div
                key={scene.sceneNumber}
                style={{ ...sceneCard, ...(selectedIndex === i ? sceneCardActive : {}) }}
                onClick={() => setSelectedIndex(i)}
              >
                {scene.imageUrl ? (
                  <img src={scene.imageUrl} alt={`Scene ${scene.sceneNumber}`} style={sceneImage} onError={(e) => { e.currentTarget.style.display = "none"; }} />
                ) : (
                  <div style={sceneImagePlaceholder}>
                    <span style={{ fontSize: 28 }}>🎬</span>
                    <span style={{ color: "#475569", fontSize: 11, marginTop: 4 }}>No image</span>
                  </div>
                )}
                <div style={sceneInfoBox}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 6 }}>
                    <strong style={{ color: selectedIndex === i ? "#facc15" : "#e2e8f0", fontSize: 13 }}>
                      Scene {scene.sceneNumber}
                    </strong>
                    <button style={tinyBtn} onClick={(e) => { e.stopPropagation(); copyText(scene.motionPrompt); }}>Copy</button>
                  </div>
                  <p style={sceneText}>{scene.text.slice(0, 80)}…</p>
                </div>
              </div>
            ))}
          </div>

          {selectedScene && (
            <div style={selectedDetail}>
              <h3 style={{ margin: "0 0 8px", color: "#facc15" }}>Scene {selectedScene.sceneNumber} — Selected</h3>
              <p style={{ color: "#e2e8f0", marginBottom: 10 }}>{selectedScene.text}</p>
              <details style={{ marginTop: 8 }}>
                <summary style={summaryStyle}>Image Prompt</summary>
                <p style={promptText}>{selectedScene.imagePrompt}</p>
              </details>
              <details style={{ marginTop: 8 }}>
                <summary style={summaryStyle}>Motion Prompt</summary>
                <p style={promptText}>{selectedScene.motionPrompt}</p>
              </details>
            </div>
          )}
        </div>
      )}

      {/* ── Rendered Video ── */}
      {renderedVideo && (
        <div style={card}>
          <h2>✅ Anime MP4 Ready</h2>
          <p style={muted}>{renderedVideo.message || "Anime video rendered."}</p>
          {renderedVideo.duration && <p style={{ color: "#38bdf8", fontWeight: 800 }}>Duration: {renderedVideo.duration}s</p>}
          {(renderedVideo.videoUrl || renderedVideo.downloadUrl) && (
            <>
              <video src={renderedVideo.videoUrl || renderedVideo.downloadUrl} controls style={videoStyle} />
              <a href={renderedVideo.downloadUrl || renderedVideo.videoUrl} download style={downloadBtn}>
                ⬇ Download MP4
              </a>
            </>
          )}
        </div>
      )}

      {/* ── Kling Jobs ── */}
      {klingJobs.length > 0 && (
        <div style={card}>
          <div style={sectionHeader}>
            <div>
              <h2 style={{ margin: 0 }}>Kling Jobs</h2>
              <p style={muted}>Poll each job to get the latest status and video link.</p>
            </div>
            <span style={providerBadge}>{klingJobs.length} jobs</span>
          </div>
          <div style={{ display: "grid", gap: 10 }}>
            {klingJobs.map((job) => {
              const color = statusColor(job.status);
              return (
                <div key={job.taskId} style={jobRow}>
                  <div style={{ display: "flex", gap: 10, alignItems: "center", flex: 1, minWidth: 0 }}>
                    <span style={{ ...statusBadge, background: color + "22", color, border: `1px solid ${color}44` }}>
                      {job.status}
                    </span>
                    <span style={{ color: "#e2e8f0", fontWeight: 800, fontSize: 14 }}>Scene {job.sceneNumber}</span>
                    <span style={{ color: "#475569", fontSize: 11, fontFamily: "monospace", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                      {job.taskId}
                    </span>
                  </div>
                  <div style={{ display: "flex", gap: 8, alignItems: "center", flexShrink: 0 }}>
                    {job.videoUrl && (
                      <a href={job.videoUrl} target="_blank" rel="noreferrer" style={watchLink}>Watch</a>
                    )}
                    <button style={smallBtn} onClick={() => checkStatus(job)} disabled={loading}>Check Status</button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

/* ── Styles ─────────────────────────────────────────────────────── */

const page: React.CSSProperties = {
  minHeight: "100vh",
  background: "radial-gradient(circle at top left, rgba(56,189,248,0.12), transparent 28%), linear-gradient(135deg, #020617, #0f172a)",
  color: "white",
  padding: 24,
  fontFamily: "Inter, system-ui, sans-serif",
};

const hero: React.CSSProperties = {
  marginBottom: 28,
  display: "flex",
  justifyContent: "space-between",
  gap: 20,
  alignItems: "flex-start",
};

const eyebrow: React.CSSProperties = {
  color: "#38bdf8", fontSize: 12, letterSpacing: 2, fontWeight: 900, marginBottom: 8, margin: 0,
};

const titleStyle: React.CSSProperties = {
  fontSize: 44, fontWeight: 950, margin: "6px 0 10px",
};

const subtitleStyle: React.CSSProperties = {
  color: "#94a3b8", fontSize: 16, lineHeight: 1.5, margin: 0,
};

const card: React.CSSProperties = {
  background: "rgba(15,23,42,0.95)",
  border: "1px solid rgba(255,255,255,0.08)",
  borderRadius: 24,
  padding: 24,
  marginBottom: 24,
  boxShadow: "0 0 30px rgba(0,0,0,0.35)",
};

const innerCard: React.CSSProperties = {
  background: "#020617",
  border: "1px solid rgba(255,255,255,0.08)",
  borderRadius: 16,
  padding: 18,
  marginBottom: 14,
};

const sectionHeader: React.CSSProperties = {
  display: "flex", justifyContent: "space-between", gap: 14, alignItems: "flex-start", marginBottom: 16,
};

const muted: React.CSSProperties = {
  color: "#94a3b8", fontSize: 14, lineHeight: 1.45, margin: "4px 0 0",
};

const label: React.CSSProperties = {
  display: "block", marginTop: 14, marginBottom: 8, color: "#e2e8f0", fontWeight: 800,
};

const quickGrid: React.CSSProperties = {
  display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 10, margin: "14px 0 18px",
};

const quickBtn: React.CSSProperties = {
  background: "#020617", color: "#e2e8f0", border: "1px solid rgba(56,189,248,0.18)",
  borderRadius: 14, padding: "12px 14px", textAlign: "left", cursor: "pointer", fontWeight: 700, fontSize: 13,
};

const inputStyle: React.CSSProperties = {
  background: "#020617", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 12,
  padding: "10px 14px", color: "white", fontSize: 14, width: "100%", boxSizing: "border-box", marginBottom: 8,
};

const selectStyle: React.CSSProperties = {
  width: "100%", background: "#020617", border: "1px solid rgba(255,255,255,0.1)",
  borderRadius: 14, padding: 14, color: "white", fontSize: 15, marginBottom: 8,
};

const textarea: React.CSSProperties = {
  width: "100%", minHeight: 110, background: "#020617", border: "1px solid rgba(255,255,255,0.1)",
  borderRadius: 16, padding: 16, color: "white", fontSize: 15, marginBottom: 14, boxSizing: "border-box", resize: "vertical",
};

const textareaSmall: React.CSSProperties = {
  width: "100%", minHeight: 72, background: "#020617", border: "1px solid rgba(255,255,255,0.1)",
  borderRadius: 16, padding: 14, color: "white", fontSize: 13, marginBottom: 14, boxSizing: "border-box", resize: "vertical",
};

const buttonRow: React.CSSProperties = { display: "flex", gap: 12, flexWrap: "wrap" };

const btn: React.CSSProperties = {
  background: "#38bdf8", color: "#020617", padding: "14px 20px", borderRadius: 14, border: "none", fontWeight: 900, cursor: "pointer",
};

const goldOutlineBtn: React.CSSProperties = {
  background: "transparent", color: "#facc15", padding: "14px 20px", borderRadius: 14, border: "1px solid #facc15", fontWeight: 900, cursor: "pointer",
};

const cyanOutlineBtn: React.CSSProperties = {
  background: "transparent", color: "#38bdf8", padding: "14px 20px", borderRadius: 14, border: "1px solid rgba(56,189,248,0.5)", fontWeight: 900, cursor: "pointer",
};

const purpleBtn: React.CSSProperties = {
  background: "#8b5cf6", color: "white", padding: "14px 20px", borderRadius: 14, border: "none", fontWeight: 900, cursor: "pointer",
};

const blueBtn: React.CSSProperties = {
  background: "#0ea5e9", color: "#020617", padding: "14px 20px", borderRadius: 14, border: "none", fontWeight: 900, cursor: "pointer",
};

const pinkBtn: React.CSSProperties = {
  background: "linear-gradient(135deg,#ec4899,#f97316)", color: "white", padding: "14px 20px", borderRadius: 14, border: "none", fontWeight: 900, cursor: "pointer",
};

const greenBtn: React.CSSProperties = {
  background: "#22c55e", color: "#020617", padding: "14px 20px", borderRadius: 14, border: "none", fontWeight: 900, cursor: "pointer",
};

const orangeBtn: React.CSSProperties = {
  background: "#f97316", color: "white", padding: "14px 20px", borderRadius: 14, border: "none", fontWeight: 900, cursor: "pointer",
};

const ghostBtn: React.CSSProperties = {
  background: "#020617", color: "#94a3b8", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 12, padding: "10px 14px", cursor: "pointer", fontWeight: 800,
};

const dangerOutlineBtn: React.CSSProperties = {
  background: "transparent", color: "#f87171", border: "1px solid rgba(248,113,113,0.4)", borderRadius: 12, padding: "10px 14px", cursor: "pointer", fontWeight: 800,
};

const copyBtn: React.CSSProperties = {
  background: "#020617", color: "#38bdf8", border: "1px solid rgba(56,189,248,0.22)", borderRadius: 12, padding: "10px 14px", cursor: "pointer", fontWeight: 800,
};

const downloadBtn: React.CSSProperties = {
  display: "inline-block", background: "#facc15", color: "#020617", borderRadius: 12, padding: "12px 20px",
  textDecoration: "none", fontWeight: 900, fontSize: 14, marginTop: 12,
};

const working: React.CSSProperties = { color: "#38bdf8", marginTop: 14, fontWeight: 800 };
const errorStyle: React.CSSProperties = { color: "#f87171", marginTop: 14, fontWeight: 800 };

const providerBadge: React.CSSProperties = {
  background: "#020617", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 999,
  padding: "8px 12px", color: "#38bdf8", fontWeight: 900, fontSize: 12, whiteSpace: "nowrap",
};

const scriptBox: React.CSSProperties = {
  background: "#020617", border: "1px solid rgba(255,255,255,0.06)", borderRadius: 14, padding: "14px 16px",
};

const scriptLine: React.CSSProperties = {
  display: "flex", gap: 12, alignItems: "flex-start", margin: "0 0 10px", color: "#e2e8f0", fontSize: 14, lineHeight: 1.5,
};

const numberBadge: React.CSSProperties = {
  background: "rgba(56,189,248,0.15)", color: "#38bdf8", borderRadius: 8, padding: "2px 8px",
  fontWeight: 900, fontSize: 12, flexShrink: 0, marginTop: 2,
};

const sceneGrid: React.CSSProperties = {
  display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(160px, 1fr))", gap: 14,
};

const sceneCard: React.CSSProperties = {
  background: "#020617", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 16, overflow: "hidden", cursor: "pointer", transition: "border-color 0.15s",
};

const sceneCardActive: React.CSSProperties = {
  border: "1px solid rgba(250,204,21,0.7)", boxShadow: "0 0 18px rgba(250,204,21,0.15)",
};

const sceneImage: React.CSSProperties = {
  width: "100%", aspectRatio: "9 / 16", objectFit: "cover", display: "block", background: "#0f172a",
};

const sceneImagePlaceholder: React.CSSProperties = {
  width: "100%", aspectRatio: "9 / 16", background: "linear-gradient(135deg, #0f172a, #1e293b)",
  display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center",
};

const sceneInfoBox: React.CSSProperties = { padding: "10px 10px 12px" };

const sceneText: React.CSSProperties = {
  color: "#94a3b8", fontSize: 11, lineHeight: 1.4, margin: "6px 0 0",
};

const selectedDetail: React.CSSProperties = {
  marginTop: 20, padding: 18, borderRadius: 16, background: "rgba(250,204,21,0.05)", border: "1px solid rgba(250,204,21,0.18)",
};

const charGrid: React.CSSProperties = {
  display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(140px, 1fr))", gap: 12, marginTop: 8,
};

const charCard: React.CSSProperties = {
  background: "#020617", border: "1px solid rgba(56,189,248,0.18)", borderRadius: 14, overflow: "hidden",
};

const charAvatarBox: React.CSSProperties = {
  width: "100%", height: 100, background: "linear-gradient(135deg, #0f172a, #1e293b)",
  display: "flex", alignItems: "center", justifyContent: "center",
};

const charFormRow: React.CSSProperties = {
  display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 8,
};

const episodeRow: React.CSSProperties = {
  display: "flex", gap: 12, alignItems: "center", padding: "8px 12px",
  background: "#020617", borderRadius: 10, border: "1px solid rgba(255,255,255,0.06)",
};

const videoStyle: React.CSSProperties = {
  width: "100%", maxWidth: 340, display: "block", borderRadius: 14, marginTop: 14, background: "#000",
};

const jobRow: React.CSSProperties = {
  display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12,
  padding: "12px 16px", borderRadius: 14, background: "#020617", border: "1px solid rgba(255,255,255,0.08)",
};

const statusBadge: React.CSSProperties = {
  borderRadius: 999, padding: "5px 10px", fontWeight: 900, fontSize: 11, whiteSpace: "nowrap",
};

const tinyBtn: React.CSSProperties = {
  background: "rgba(255,255,255,0.06)", color: "#94a3b8", border: "1px solid rgba(255,255,255,0.1)",
  borderRadius: 8, padding: "4px 8px", cursor: "pointer", fontWeight: 700, fontSize: 11,
};

const tinyDangerBtn: React.CSSProperties = {
  background: "rgba(248,113,113,0.1)", color: "#f87171", border: "1px solid rgba(248,113,113,0.3)",
  borderRadius: 8, padding: "4px 8px", cursor: "pointer", fontWeight: 700, fontSize: 11,
};

const smallBtn: React.CSSProperties = {
  background: "#111827", color: "#38bdf8", border: "1px solid rgba(56,189,248,0.22)",
  borderRadius: 10, padding: "8px 12px", cursor: "pointer", fontWeight: 800, fontSize: 12,
};

const watchLink: React.CSSProperties = {
  background: "#22c55e", color: "#020617", borderRadius: 10, padding: "8px 12px",
  textDecoration: "none", fontWeight: 900, fontSize: 12,
};

const summaryStyle: React.CSSProperties = {
  cursor: "pointer", color: "#38bdf8", fontWeight: 700, fontSize: 13,
};

const promptText: React.CSSProperties = {
  color: "#94a3b8", fontSize: 12, lineHeight: 1.45, whiteSpace: "pre-wrap", marginTop: 6,
};
