const axios = require("axios");

async function generateKlingVideo({ prompt, imageUrl }) {
  try {
    const response = await axios.post(
      "https://api.klingai.com/v1/videos/generate",
      {
        prompt,
        image_url: imageUrl,
        duration: 10,
        aspect_ratio: "9:16",
        quality: "high",
      },
      {
        headers: {
          Authorization: `Bearer ${process.env.KLING_API_KEY}`,
          "Content-Type": "application/json",
        },
      }
    );

    return response.data;
  } catch (err) {
    console.error("Kling Error:", err.response?.data || err.message);
    throw err;
  }
}

module.exports = {
  generateKlingVideo,
};