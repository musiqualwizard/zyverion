function generateScript(idea) {
  return [
    `🔥 Tired of struggling with ${idea}?`,
    `This is the solution you didn’t know you needed.`,
    `Fast. Simple. Powerful.`,
    `Start today and level up instantly.`,
    `👉 Try it now.`
  ];
}

function generateFreeAd(idea) {
  const script = generateScript(idea);

  const scenes = script.map((line, i) => ({
    text: line,
    image: `https://source.unsplash.com/featured/?${encodeURIComponent(idea + " " + i)}`,
    duration: 4
  }));

  return {
    script,
    scenes
  };
}

module.exports = { generateFreeAd };