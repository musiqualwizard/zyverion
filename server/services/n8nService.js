async function sendToN8N({ webhookUrl, payload }) {
  if (!webhookUrl) {
    return {
      success: false,
      message: "No n8n webhook URL connected yet.",
    };
  }

  const response = await fetch(webhookUrl, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });

  const data = await response.json().catch(() => ({}));

  return {
    success: true,
    data,
  };
}

module.exports = { sendToN8N };