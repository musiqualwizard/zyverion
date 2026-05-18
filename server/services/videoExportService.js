const fs = require("fs");
const path = require("path");

function createVideoPlan(adData) {
  const exportId = Date.now();

  const videoPlan = {
    exportId,
    title: adData.idea || "Zyverion Ad",
    format: "vertical",
    size: "1080x1920",
    duration: "30-60 seconds",
    scenes: adData.scenes || [],
    script: adData.script || [],
    status: "video-plan-created",
    nextStep: "Connect FFmpeg render engine or send this plan to n8n.",
  };

  const exportsDir = path.join(__dirname, "..", "exports");

  if (!fs.existsSync(exportsDir)) {
    fs.mkdirSync(exportsDir);
  }

  fs.writeFileSync(
    path.join(exportsDir, `video-plan-${exportId}.json`),
    JSON.stringify(videoPlan, null, 2)
  );

  return videoPlan;
}

module.exports = { createVideoPlan };