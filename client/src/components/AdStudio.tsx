import { useState } from "react";

const API = "http://localhost:5000";

const quickIdeas = [
  "Zynkro dating app for single parents who are tired of wasting time on people who do not understand parenting",
  "Nova Bites restaurant serving authentic street food with bold flavors locals are obsessed with",
  "FlexForge fitness coaching app that helps busy professionals get in shape with 20-minute daily workouts",
  "LuxSkin beauty brand with a gua sha serum that gives real glowing results in 14 days",
  "HomeShine cleaning service that makes your home spotless so you never have to stress about it again",
  "BeatDrop music artist dropping a new hip hop EP with raw energy and authentic street storytelling",
];

const campaignAngles = [
  { id: "", label: "🎲 Random Best Angle" },
  { id: "viral", label: "🔥 Viral Hook" },
  { id: "pain", label: "😤 Pain Point" },
  { id: "emotional", label: "❤️ Emotional Story" },
  { id: "funny", label: "😂 Funny Social" },
  { id: "premium", label: "💎 Premium Brand" },
];

export default function AdStudio() {
  const [idea, setIdea] = useState(quickIdeas[0]);
  const [optionId, setOptionId] = useState("");
  const [loading, setLoading] = useState(false);
  const [activeStep, setActiveStep] = useState("");
  const [adData, setAdData] = useState(null);
  const [videoPlan, setVideoPlan] = useState(null);
  const [proImages, setProImages] = useState(null);
  const [proClips, setProClips] = useState(null);
  const [renderedVideo, setRenderedVideo] = useState(null);
  const [fullPackage, setFullPackage] = useState(null);
  const [referenceImages, setReferenceImages] = useState<any[]>([]);
  const [dragOver, setDragOver] = useState(false);
  const [imageMode, setImageMode] = useState("mixed");
  const [renderMode, setRenderMode] = useState<"slideshow" | "cinematic-motion" | "kling-motion">("slideshow");
  const [sceneStatuses, setSceneStatuses] = useState<any[] | null>(null);
  const [error, setError] = useState("");

  function resetOutputs() {
    setRenderedVideo(null);
    setProImages(null);
    setProClips(null);
    setVideoPlan(null);
    setFullPackage(null);
  }

  async function requestJson(endpoint, payload) {
    const res = await fetch(`${API}${endpoint}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    const data = await res.json();

    if (!data.success) {
      throw new Error(data.error || data.message || `Request failed: ${endpoint}`);
    }

    return data;
  }


  function fileToBase64(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }

  async function uploadReferenceFiles(fileList: FileList | File[]) {
    const files = Array.from(fileList).filter((f) => f.type.startsWith("image/"));
    if (!files.length) return;

    try {
      setLoading(true);
      setActiveStep(`Uploading ${files.length} image${files.length > 1 ? "s" : ""}...`);
      setError("");

      const encoded = await Promise.all(
        files.map(async (f) => ({ fileName: f.name, mimeType: f.type, base64: await fileToBase64(f) }))
      );

      const data = await requestJson("/api/upload-references", { files: encoded });

      const newUploads = data.images.map((img: any) => ({
        imageUrl: img.imageUrl,
        fileName: img.fileName,
      }));

      setReferenceImages((prev) => {
        const merged = [...prev, ...newUploads];
        if (adData) {
          setAdData({
            ...adData,
            referenceImages: merged.map((r) => r.imageUrl),
            referenceImageUrl: merged[0]?.imageUrl || "",
          });
        }
        return merged;
      });
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
      setActiveStep("");
    }
  }

  function removeReferenceImage(index: number) {
    setReferenceImages((prev) => {
      const next = prev.filter((_, i) => i !== index);
      if (adData) {
        setAdData({
          ...adData,
          referenceImages: next.map((r) => r.imageUrl),
          referenceImageUrl: next[0]?.imageUrl || "",
        });
      }
      return next;
    });
  }

  async function generateAd() {
    try {
      if (!idea.trim()) throw new Error("Type an ad idea first.");

      setLoading(true);
      setActiveStep("Generating ad campaign...");
      setError("");
      resetOutputs();

      const refUrls = referenceImages.map((r) => r.imageUrl);
      const data = await requestJson("/api/generate-ad", {
        idea,
        optionId: optionId || undefined,
        referenceImages: refUrls,
        referenceImageUrl: refUrls[0] || "",
      });

      setAdData({
        ...data,
        referenceImages: refUrls,
        referenceImageUrl: refUrls[0] || data.referenceImageUrl || "",
      });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
      setActiveStep("");
    }
  }

  async function createVideoPlan() {
    try {
      if (!adData) throw new Error("Generate an ad first.");

      setLoading(true);
      setActiveStep("Creating video plan...");
      setError("");

      const data = await requestJson("/api/export/video-plan", { adData });
      setVideoPlan(data.videoPlan);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
      setActiveStep("");
    }
  }

  async function generateProImages() {
    try {
      if (!adData) throw new Error("Generate an ad first.");

      setLoading(true);
      setActiveStep("Generating pro image prompts/assets...");
      setError("");

      const refUrls = referenceImages.map((r) => r.imageUrl);
      const data = await requestJson("/api/pro/generate-images", {
        adData: {
          ...adData,
          referenceImages: refUrls.length > 0 ? refUrls : (adData.referenceImages || []),
          referenceImageUrl: refUrls[0] || adData.referenceImageUrl || "",
        },
        referenceImages: refUrls,
        referenceImageUrl: refUrls[0] || adData.referenceImageUrl || "",
        imageMode,
      });
      setProImages(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
      setActiveStep("");
    }
  }

  async function generateProClips() {
    try {
      if (!adData) throw new Error("Generate an ad first.");

      setLoading(true);
      setActiveStep("Generating Kling/video clip prompts...");
      setError("");

      const data = await requestJson("/api/pro/generate-video-clips", { adData });
      setProClips(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
      setActiveStep("");
    }
  }

  async function renderProVideo() {
    try {
      if (!adData) throw new Error("Generate an ad first.");

      setLoading(true);
      setActiveStep("Rendering downloadable MP4...");
      setError("");

      const refUrls = referenceImages.map((r) => r.imageUrl);
      const data = await requestJson("/api/render-pro-video", {
        adData: {
          ...adData,
          referenceImages: refUrls.length > 0 ? refUrls : (adData.referenceImages || []),
          referenceImageUrl: refUrls[0] || adData.referenceImageUrl || "",
        },
        images: proImages?.images || [],
        script: adData?.script || [],
      });

      setRenderedVideo(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
      setActiveStep("");
    }
  }

  async function generateFullPackage() {
    try {
      if (!idea.trim()) throw new Error("Type an ad idea first.");

      setLoading(true);
      setActiveStep("Creating full ad package...");
      setError("");
      resetOutputs();

      const refUrls = referenceImages.map((r) => r.imageUrl);
      const data = await requestJson("/api/pro/full-ad", {
        idea,
        optionId: optionId || undefined,
        referenceImages: refUrls,
        referenceImageUrl: refUrls[0] || "",
        imageMode,
      });

      setFullPackage(data);
      setAdData(data.adData);
      setRenderedVideo(data.finalVideo);
      setProImages({ success: true, provider: "package", images: data.proImages || [] });
      setProClips({ success: true, provider: "package", clips: data.proVideoClips || [] });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
      setActiveStep("");
    }
  }

  async function renderCommercial() {
    try {
      if (!adData) throw new Error("Generate an ad first.");
      setLoading(true);
      setActiveStep(
        renderMode === "kling-motion"
          ? "Submitting to Kling — this takes 2–5 min per scene..."
          : "Rendering commercial..."
      );
      setError("");
      setSceneStatuses(null);

      const refUrls = referenceImages.map((r) => r.imageUrl);
      const data = await requestJson("/api/zyverion/render-commercial", {
        adData: {
          ...adData,
          referenceImages: refUrls.length > 0 ? refUrls : (adData.referenceImages || []),
          referenceImageUrl: refUrls[0] || adData.referenceImageUrl || "",
        },
        images: proImages?.images || [],
        renderMode,
      });

      setRenderedVideo(data);
      if (data.sceneStatuses) setSceneStatuses(data.sceneStatuses);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
      setActiveStep("");
    }
  }

  function copyText(text) {
    navigator.clipboard.writeText(text || "");
  }

  const scriptText = adData?.script?.join("\n") || "";
  const selectedTitle = adData?.selectedOption?.title || "Ad Campaign";
  const selectedAngle = adData?.selectedOption?.angle || "Campaign angle";

  return (
    <div style={page}>
      <div style={hero}>
        <div>
          <p style={eyebrow}>DIGISCOPE • ZYVERION MARKETING ENGINE</p>
          <h1 style={title}>🎬 Zyverion Ad Studio</h1>
          <p style={subtitle}>
            Create ads for any business — dating apps, restaurants, fitness, beauty, music, local shops, and more.
          </p>
        </div>

        <div style={heroBadge}>
          <strong>Goal</strong>
          <span>Script → Scenes → Prompts → MP4</span>
        </div>
      </div>

      <div style={card}>
        <div style={sectionHeader}>
          <div>
            <h2>Create Ad Campaign</h2>
            <p style={muted}>Pick a starter or type your own idea, choose an angle, then generate your ad.</p>
          </div>
          <button style={ghostBtn} onClick={() => setIdea("")}>Clear</button>
        </div>

        <div style={quickGrid}>
          {quickIdeas.map((item, index) => (
            <button key={index} style={quickBtn} onClick={() => setIdea(item)}>
              {item.split(" ").slice(0, 2).join(" ")}
            </button>
          ))}
        </div>



        <div
          style={{
            ...uploadPanel,
            flexDirection: "column",
            border: dragOver ? "2px dashed #06b6d4" : "2px dashed rgba(255,255,255,0.12)",
            borderRadius: 14,
            padding: 20,
            background: dragOver ? "rgba(6,182,212,0.07)" : "rgba(255,255,255,0.02)",
            transition: "all 0.2s",
          }}
          onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragOver(false);
            if (e.dataTransfer.files.length) uploadReferenceFiles(e.dataTransfer.files);
          }}
        >
          <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 16 }}>
            <div style={{ flex: 1 }}>
              <h3 style={{ marginTop: 0 }}>📤 Reference Images</h3>
              <p style={muted}>
                Upload logos, product photos, or brand mockups — drag &amp; drop or multi-select.
                Images rotate across scenes.
              </p>
              <label style={{
                display: "inline-block",
                padding: "10px 18px",
                background: "linear-gradient(to right, #06b6d4, #3b82f6)",
                borderRadius: 10,
                cursor: loading ? "not-allowed" : "pointer",
                fontWeight: 700,
                fontSize: 14,
                opacity: loading ? 0.5 : 1,
              }}>
                {referenceImages.length > 0 ? `＋ Add More Images` : `Choose Images`}
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  style={{ display: "none" }}
                  disabled={loading}
                  onChange={(e) => e.target.files && uploadReferenceFiles(e.target.files)}
                />
              </label>
              {referenceImages.length > 0 && (
                <span style={{ marginLeft: 12, color: "#22c55e", fontWeight: 700, fontSize: 14 }}>
                  ✅ {referenceImages.length} image{referenceImages.length > 1 ? "s" : ""} ready
                </span>
              )}
            </div>
          </div>

          {referenceImages.length > 0 && (
            <div style={{ display: "flex", flexWrap: "wrap", gap: 10, marginTop: 14 }}>
              {referenceImages.map((img, idx) => (
                <div key={idx} style={{ position: "relative" }}>
                  <img
                    src={img.imageUrl}
                    alt={img.fileName}
                    title={img.fileName}
                    style={{
                      width: 80,
                      height: 80,
                      objectFit: "cover",
                      borderRadius: 10,
                      border: "2px solid rgba(255,255,255,0.15)",
                    }}
                  />
                  <button
                    onClick={() => removeReferenceImage(idx)}
                    title="Remove"
                    style={{
                      position: "absolute",
                      top: -6,
                      right: -6,
                      width: 20,
                      height: 20,
                      borderRadius: "50%",
                      background: "#ef4444",
                      border: "none",
                      color: "white",
                      cursor: "pointer",
                      fontSize: 11,
                      fontWeight: 900,
                      lineHeight: "20px",
                      padding: 0,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    ×
                  </button>
                  <div style={{ fontSize: 10, color: "#94a3b8", textAlign: "center", marginTop: 3, maxWidth: 80, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                    [{idx + 1}]
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <label style={label}>Campaign Angle</label>
        <select value={optionId} onChange={(e) => setOptionId(e.target.value)} style={select}>
          {campaignAngles.map((angle) => (
            <option key={angle.id} value={angle.id}>
              {angle.label}
            </option>
          ))}
        </select>

        <label style={label}>Ad Idea</label>
        <textarea
          value={idea}
          onChange={(e) => setIdea(e.target.value)}
          placeholder="Example: BrandName is a [type of business] that [what it does and who it helps]..."
          style={textarea}
        />

        <label style={label}>Image Mode</label>
        <div style={modePicker}>
          {(["reference", "mixed", "random"] as const).map((m) => (
            <button
              key={m}
              style={m === imageMode ? modeActive : modeBtn}
              onClick={() => setImageMode(m)}
              disabled={loading}
            >
              {m === "reference" ? "📸 Reference" : m === "mixed" ? "🔀 Mixed" : "🎲 Random"}
            </button>
          ))}
        </div>
        <p style={modeMuted}>
          {imageMode === "reference"
            ? "Uses your uploaded brand images for every scene."
            : imageMode === "random"
            ? "Generates fresh OpenAI images per scene. Falls back to uploads if no key."
            : "Alternates: brand upload for even scenes, fresh OpenAI lifestyle for odd scenes."}
        </p>

        <label style={label}>Render Mode</label>
        <div style={modePicker}>
          {(["slideshow", "cinematic-motion", "kling-motion"] as const).map((m) => (
            <button
              key={m}
              style={m === renderMode ? modeActive : modeBtn}
              onClick={() => setRenderMode(m)}
              disabled={loading}
            >
              {m === "slideshow" ? "📽 Slideshow" : m === "cinematic-motion" ? "🎞 Cinematic" : "🚀 Kling Motion"}
            </button>
          ))}
        </div>
        <p style={modeMuted}>
          {renderMode === "slideshow"
            ? "Ken Burns zoom on images. Fast. Works without Kling keys."
            : renderMode === "cinematic-motion"
            ? "Enhanced Ken Burns with xfade dissolves. Premium look, no Kling needed."
            : "Real Kling-generated motion clips stitched together. Requires Kling API keys. Takes 2–5 min."}
        </p>

        <div style={buttonRow}>
          <button style={btn} onClick={generateAd} disabled={loading}>
            ⚡ Generate Ad
          </button>

          <button style={goldOutlineBtn} onClick={generateFullPackage} disabled={loading}>
            🚀 Full Package + MP4
          </button>

          {adData && (
            <>
              <button style={purpleBtn} onClick={createVideoPlan} disabled={loading}>
                📋 Video Plan
              </button>

              <button style={purpleBtn} onClick={generateProImages} disabled={loading}>
                🖼️ Pro Images
              </button>

              <button style={blueBtn} onClick={generateProClips} disabled={loading}>
                🎥 Video Prompts
              </button>

              <button style={greenBtn} onClick={renderProVideo} disabled={loading}>
                🎬 Render MP4
              </button>

              <button style={cinemaBtn} onClick={renderCommercial} disabled={loading}>
                🚀 Render Commercial
              </button>
            </>
          )}
        </div>

        {loading && <p style={working}>Working... {activeStep}</p>}
        {error && <p style={errorStyle}>⚠️ {error}</p>}
      </div>

      {adData && (
        <div style={card}>
          <div style={sectionHeader}>
            <div>
              <h2>📝 Generated Script</h2>
              <p style={muted}>
                {selectedTitle} — {selectedAngle}
              </p>
            </div>
            <button style={copyBtn} onClick={() => copyText(scriptText)}>
              Copy Script
            </button>
          </div>

          <div style={scriptBox}>
            {adData.script?.map((line, index) => (
              <p key={index} style={scriptLine}>
                <span style={numberBadge}>{index + 1}</span>
                {line}
              </p>
            ))}
          </div>

          {adData.adOptions?.length > 0 && (
            <div style={optionStrip}>
              {adData.adOptions.map((option) => (
                <button
                  key={option.id}
                  style={option.id === adData.selectedOption?.id ? activeOption : optionPill}
                  onClick={() => {
                    setOptionId(option.id);
                    setIdea(adData.idea || idea);
                  }}
                  title="Select this angle, then generate again"
                >
                  {option.title}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {videoPlan && (
        <div style={card}>
          <h2>📋 Video Plan</h2>
          <div style={statsRow}>
            <span style={stat}>Format: {videoPlan.format}</span>
            <span style={stat}>Size: {videoPlan.size}</span>
            <span style={stat}>Duration: {videoPlan.duration}</span>
          </div>
          <pre style={pre}>{JSON.stringify(videoPlan, null, 2)}</pre>
        </div>
      )}

      {proImages && (
        <div style={card}>
          <div style={sectionHeader}>
            <div>
              <h2>🖼️ Pro Image Assets</h2>
              <p style={muted}>Use these prompts in OpenAI image generation, Kling image-to-video, or other tools.</p>
            </div>
            <span style={providerBadge}>{proImages.provider || "provider"}</span>
          </div>

          <div style={grid}>
            {proImages.images?.map((img, index) => (
              <div key={index} style={miniCard}>
                <h3>Image {index + 1}</h3>

                <div style={imageBox}>
                  {img.imageUrl ? (
                    <img
                      src={img.imageUrl}
                      alt={`Pro ad image ${index + 1}`}
                      style={imageStyle}
                      onError={(e) => {
                        e.currentTarget.style.display = "none";
                      }}
                    />
                  ) : (
                    <div style={imagePlaceholder}>1080 × 1920</div>
                  )}
                </div>

                <p style={smallCaption}>{img.text || img.scene || "Generated pro ad image"}</p>

                <div style={miniActions}>
                  <button style={smallBtn} onClick={() => copyText(img.prompt)}>Copy Prompt</button>
                  {img.imageUrl && (
                    <a href={img.imageUrl} target="_blank" rel="noreferrer" style={smallLink}>
                      Open
                    </a>
                  )}
                </div>

                <details style={detailsBox}>
                  <summary style={summaryStyle}>View Prompt</summary>
                  <p style={promptText}>{img.prompt}</p>
                </details>
              </div>
            ))}
          </div>
        </div>
      )}

      {proClips && (
        <div style={card}>
          <div style={sectionHeader}>
            <div>
              <h2>🎥 Video / Kling Prompts</h2>
              <p style={muted}>These are the motion prompts for cinematic clips.</p>
            </div>
            <span style={providerBadge}>{proClips.provider || "video"}</span>
          </div>

          <div style={grid}>
            {proClips.clips?.map((clip, index) => (
              <div key={index} style={miniCard}>
                <h3>Clip {index + 1}</h3>
                <p style={smallCaption}>{clip.text}</p>
                <p style={muted}>Duration: {clip.duration || 6}s</p>

                <button style={smallBtn} onClick={() => copyText(clip.videoPrompt || clip.klingPrompt)}>
                  Copy Video Prompt
                </button>

                <details style={detailsBox}>
                  <summary style={summaryStyle}>View Motion Prompt</summary>
                  <p style={promptText}>{clip.videoPrompt || clip.klingPrompt}</p>
                </details>
              </div>
            ))}
          </div>
        </div>
      )}

      {renderedVideo && (
        <div style={card}>
          <h2>✅ Final Video Ready</h2>

          <p style={subtitle}>
            {renderedVideo.message || "MP4 video generated successfully."}
          </p>

          <div style={statsRow}>
            {renderedVideo.duration && <span style={stat}>Duration: {renderedVideo.duration}s</span>}
            <span style={stat}>Voice: {renderedVideo.voiceProvider || "Renderer"}</span>
          </div>

          {(renderedVideo.videoUrl || renderedVideo.downloadUrl) && (
            <video
              src={renderedVideo.videoUrl || renderedVideo.downloadUrl}
              controls
              style={videoStyle}
            />
          )}

          <div style={buttonRow}>
            {renderedVideo.downloadUrl && (
              <a href={renderedVideo.downloadUrl} download="zynkro-ad.mp4" style={downloadBtn}>
                ⬇ Download MP4
              </a>
            )}

            {renderedVideo.videoUrl && (
              <a href={renderedVideo.videoUrl} target="_blank" rel="noreferrer" style={openBtn}>
                ▶ Open Video
              </a>
            )}
          </div>
        </div>
      )}

      {sceneStatuses && (
        <div style={card}>
          <h2>🎞 Scene Render Status</h2>
          <p style={muted}>Per-scene progress for the last commercial render.</p>
          <div style={sceneStatusGrid}>
            {sceneStatuses.map((s, i) => (
              <div key={i} style={{ ...sceneStatusCard, borderColor: statusColor(s.status) }}>
                <div style={sceneStatusNum}>Scene {s.sceneNumber}</div>
                <div style={{ ...sceneStatusBadge, background: statusColor(s.status) }}>{s.status}</div>
                <p style={sceneStatusText}>{(s.text || "").slice(0, 80)}</p>
                {s.error && <p style={sceneStatusError}>⚠️ {s.error}</p>}
                {s.videoUrl && (
                  <a href={s.videoUrl} target="_blank" rel="noreferrer" style={smallLink}>▶ Clip</a>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {fullPackage && (
        <div style={card}>
          <h2>🚀 Full Zynkro Package</h2>
          <p style={muted}>{fullPackage.message}</p>
          <pre style={pre}>{JSON.stringify(fullPackage, null, 2)}</pre>
        </div>
      )}
    </div>
  );
}


const uploadPanel = {
  display: "grid",
  gridTemplateColumns: "minmax(0, 1fr) 160px",
  gap: 16,
  alignItems: "center",
  marginTop: 18,
  marginBottom: 18,
  padding: 16,
  borderRadius: 18,
  border: "1px solid rgba(250,204,21,0.22)",
  background: "rgba(250,204,21,0.05)",
};

const fileInput = {
  marginTop: 10,
  color: "#e5e7eb",
};

const successText = {
  color: "#22c55e",
  fontWeight: 800,
  marginTop: 10,
};

const referencePreviewBox = {
  width: 150,
  height: 150,
  borderRadius: 18,
  overflow: "hidden",
  border: "1px solid rgba(255,255,255,0.12)",
  background: "#020617",
};

const referencePreview = {
  width: "100%",
  height: "100%",
  objectFit: "cover",
  display: "block",
};

const page = {
  minHeight: "100vh",
  background: "radial-gradient(circle at top left, rgba(250,204,21,0.16), transparent 28%), linear-gradient(135deg, #020617, #0f172a)",
  color: "white",
  padding: 24,
  fontFamily: "Inter, system-ui, sans-serif",
};

const hero = {
  marginBottom: 28,
  display: "flex",
  justifyContent: "space-between",
  gap: 20,
  alignItems: "flex-start",
};

const eyebrow = {
  color: "#facc15",
  fontSize: 12,
  letterSpacing: 2,
  fontWeight: 900,
  marginBottom: 8,
};

const title = {
  fontSize: 44,
  fontWeight: 950,
  margin: "0 0 10px",
};

const subtitle = {
  color: "#94a3b8",
  fontSize: 16,
  lineHeight: 1.5,
};

const heroBadge = {
  minWidth: 210,
  background: "rgba(2,6,23,0.7)",
  border: "1px solid rgba(250,204,21,0.25)",
  borderRadius: 18,
  padding: 16,
  display: "grid",
  gap: 6,
  color: "#e2e8f0",
};

const card = {
  background: "rgba(15,23,42,0.95)",
  border: "1px solid rgba(255,255,255,0.08)",
  borderRadius: 24,
  padding: 24,
  marginBottom: 24,
  boxShadow: "0 0 30px rgba(0,0,0,0.35)",
};

const sectionHeader = {
  display: "flex",
  justifyContent: "space-between",
  gap: 14,
  alignItems: "flex-start",
  marginBottom: 16,
};

const muted = {
  color: "#94a3b8",
  fontSize: 14,
  lineHeight: 1.45,
};

const quickGrid = {
  display: "grid",
  gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
  gap: 10,
  margin: "14px 0 18px",
};

const quickBtn = {
  background: "#020617",
  color: "#e2e8f0",
  border: "1px solid rgba(250,204,21,0.2)",
  borderRadius: 14,
  padding: "12px 14px",
  textAlign: "left",
  cursor: "pointer",
  fontWeight: 700,
};

const label = {
  display: "block",
  marginTop: 14,
  marginBottom: 8,
  color: "#e2e8f0",
  fontWeight: 800,
};

const select = {
  width: "100%",
  background: "#020617",
  border: "1px solid rgba(255,255,255,0.1)",
  borderRadius: 14,
  padding: 14,
  color: "white",
  fontSize: 15,
  marginBottom: 8,
};

const textarea = {
  width: "100%",
  minHeight: 130,
  background: "#020617",
  border: "1px solid rgba(255,255,255,0.1)",
  borderRadius: 16,
  padding: 18,
  color: "white",
  fontSize: 16,
  marginBottom: 18,
  boxSizing: "border-box",
};

const buttonRow = {
  display: "flex",
  gap: 14,
  flexWrap: "wrap",
};

const btn = {
  background: "#facc15",
  color: "#020617",
  padding: "14px 20px",
  borderRadius: 14,
  border: "none",
  fontWeight: 900,
  cursor: "pointer",
};

const goldOutlineBtn = {
  background: "transparent",
  color: "#facc15",
  padding: "14px 20px",
  borderRadius: 14,
  border: "1px solid #facc15",
  fontWeight: 900,
  cursor: "pointer",
};

const purpleBtn = {
  background: "#8b5cf6",
  color: "white",
  padding: "14px 20px",
  borderRadius: 14,
  border: "none",
  fontWeight: 900,
  cursor: "pointer",
};

const blueBtn = {
  background: "#38bdf8",
  color: "#020617",
  padding: "14px 20px",
  borderRadius: 14,
  border: "none",
  fontWeight: 900,
  cursor: "pointer",
};

const greenBtn = {
  background: "#22c55e",
  color: "#020617",
  padding: "14px 20px",
  borderRadius: 14,
  border: "none",
  fontWeight: 900,
  cursor: "pointer",
};

const ghostBtn = {
  background: "#020617",
  color: "#94a3b8",
  border: "1px solid rgba(255,255,255,0.08)",
  borderRadius: 12,
  padding: "10px 14px",
  cursor: "pointer",
  fontWeight: 800,
};

const copyBtn = {
  ...ghostBtn,
  color: "#facc15",
};

const downloadBtn = {
  background: "#22c55e",
  color: "#020617",
  padding: "14px 20px",
  borderRadius: 14,
  textDecoration: "none",
  fontWeight: 900,
};

const openBtn = {
  background: "#020617",
  color: "#facc15",
  padding: "14px 20px",
  borderRadius: 14,
  textDecoration: "none",
  fontWeight: 900,
  border: "1px solid rgba(250,204,21,0.25)",
};

const working = {
  color: "#facc15",
  marginTop: 14,
  fontWeight: 800,
};

const errorStyle = {
  color: "#f87171",
  marginTop: 14,
  fontWeight: 800,
};

const scriptBox = {
  marginTop: 18,
  display: "grid",
  gap: 12,
};

const scriptLine = {
  color: "#e2e8f0",
  lineHeight: 1.5,
  background: "#020617",
  border: "1px solid rgba(255,255,255,0.06)",
  borderRadius: 14,
  padding: 14,
  margin: 0,
  display: "flex",
  gap: 12,
  alignItems: "flex-start",
};

const numberBadge = {
  background: "#facc15",
  color: "#020617",
  borderRadius: 999,
  minWidth: 26,
  height: 26,
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  fontWeight: 900,
};

const optionStrip = {
  display: "flex",
  gap: 10,
  flexWrap: "wrap",
  marginTop: 18,
};

const optionPill = {
  background: "#020617",
  color: "#94a3b8",
  border: "1px solid rgba(255,255,255,0.08)",
  borderRadius: 999,
  padding: "10px 13px",
  cursor: "pointer",
  fontWeight: 800,
};

const activeOption = {
  ...optionPill,
  color: "#020617",
  background: "#facc15",
};

const providerBadge = {
  background: "#020617",
  border: "1px solid rgba(255,255,255,0.08)",
  borderRadius: 999,
  padding: "8px 12px",
  color: "#facc15",
  fontWeight: 900,
  fontSize: 12,
};

const statsRow = {
  display: "flex",
  gap: 10,
  flexWrap: "wrap",
  margin: "12px 0 14px",
};

const stat = {
  background: "#020617",
  border: "1px solid rgba(255,255,255,0.08)",
  borderRadius: 999,
  padding: "9px 12px",
  color: "#e2e8f0",
  fontSize: 13,
  fontWeight: 800,
};

const grid = {
  display: "grid",
  gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
  gap: 18,
  marginTop: 18,
};

const miniCard = {
  background: "#020617",
  borderRadius: 18,
  padding: 16,
  border: "1px solid rgba(255,255,255,0.08)",
};

const imageBox = {
  width: "100%",
  aspectRatio: "9 / 16",
  borderRadius: 14,
  overflow: "hidden",
  background: "linear-gradient(135deg, #1e293b, #020617)",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
};

const imageStyle = {
  width: "100%",
  height: "100%",
  objectFit: "cover",
  display: "block",
};

const imagePlaceholder = {
  color: "#64748b",
  fontSize: 16,
  fontWeight: "bold",
};

const smallCaption = {
  color: "#e5e7eb",
  fontSize: 13,
  lineHeight: 1.45,
  marginTop: 10,
};

const miniActions = {
  display: "flex",
  gap: 10,
  marginTop: 10,
  alignItems: "center",
};

const smallBtn = {
  background: "#111827",
  color: "#facc15",
  border: "1px solid rgba(250,204,21,0.22)",
  borderRadius: 10,
  padding: "9px 10px",
  cursor: "pointer",
  fontWeight: 800,
  fontSize: 12,
};

const smallLink = {
  color: "#38bdf8",
  textDecoration: "none",
  fontWeight: 800,
  fontSize: 12,
};

const detailsBox = {
  marginTop: 8,
  fontSize: 12,
};

const summaryStyle = {
  cursor: "pointer",
  color: "#facc15",
  fontWeight: "bold",
};

const promptText = {
  color: "#94a3b8",
  fontSize: 12,
  lineHeight: 1.4,
  whiteSpace: "pre-wrap",
};

const pre = {
  whiteSpace: "pre-wrap",
  background: "#020617",
  color: "#cbd5e1",
  border: "1px solid rgba(255,255,255,0.08)",
  padding: 14,
  borderRadius: 14,
  overflowX: "auto",
  maxHeight: 360,
};

const videoStyle = {
  width: "100%",
  maxHeight: 720,
  borderRadius: 20,
  marginTop: 20,
  background: "#000",
};

const modePicker = {
  display: "flex",
  gap: 10,
  marginTop: 6,
  marginBottom: 6,
};

const modeBtn = {
  flex: 1,
  padding: "11px 10px",
  borderRadius: 12,
  border: "1px solid rgba(255,255,255,0.1)",
  background: "#020617",
  color: "#94a3b8",
  fontWeight: 800,
  cursor: "pointer",
  fontSize: 13,
};

const modeActive = {
  ...modeBtn,
  background: "rgba(250,204,21,0.12)",
  border: "1px solid rgba(250,204,21,0.55)",
  color: "#facc15",
};

const modeMuted = {
  color: "#64748b",
  fontSize: 12,
  margin: "4px 0 16px",
  lineHeight: 1.4,
};

const cinemaBtn = {
  background: "linear-gradient(135deg, #7c3aed, #4f46e5)",
  color: "white",
  border: "none",
  borderRadius: 14,
  padding: "14px 18px",
  cursor: "pointer",
  fontWeight: 900,
  fontSize: 15,
};

function statusColor(status: string) {
  if (status === "completed") return "#22c55e";
  if (status === "stitching" || status === "downloading") return "#f97316";
  if (status === "generating-motion" || status === "image-ready") return "#a855f7";
  if (status === "generating-image") return "#3b82f6";
  if (status.includes("fail") || status.includes("error") || status === "poll-failed") return "#ef4444";
  return "#64748b";
}

const sceneStatusGrid = {
  display: "grid",
  gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))",
  gap: 12,
  marginTop: 14,
};

const sceneStatusCard = {
  padding: 14,
  borderRadius: 14,
  border: "1px solid",
  background: "rgba(2,6,23,0.6)",
};

const sceneStatusNum = {
  fontSize: 11,
  color: "#94a3b8",
  marginBottom: 4,
};

const sceneStatusBadge = {
  display: "inline-block",
  padding: "2px 10px",
  borderRadius: 999,
  fontSize: 11,
  fontWeight: 700,
  color: "white",
  marginBottom: 8,
};

const sceneStatusText = {
  fontSize: 12,
  color: "#e2e8f0",
  margin: "4px 0 0",
  lineHeight: 1.4,
};

const sceneStatusError = {
  fontSize: 11,
  color: "#f87171",
  marginTop: 4,
};
