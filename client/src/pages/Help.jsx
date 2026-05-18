export default function Help() {
  return (
    <div>
      <h1>📘 Help / User Manual</h1>

      <div style={{ background: "#0f172a", padding: 20, borderRadius: 18, border: "1px solid #1e293b" }}>
        <h2>How to use Zyverion Ad Studio</h2>
        <p>1. Go to Ad Studio.</p>
        <p>2. Enter your product, app, or business idea.</p>
        <p>3. Click Generate Free Ad.</p>
        <p>4. Click Create Video Plan.</p>
        <p>5. Add your n8n webhook in Settings.</p>
        <p>6. Click Send to n8n.</p>

        <h2>Free Mode</h2>
        <p>Free Mode creates scripts, scene plans, image placeholders, captions, and video plans without burning AI video credits.</p>

        <h2>Pro Mode Later</h2>
        <p>Pro Mode will connect ElevenLabs, image generation, video generation, lip sync, and final MP4 export.</p>
      </div>
    </div>
  );
}