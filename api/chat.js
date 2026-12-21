export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Usa POST" });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(200).json({
      reply: "Falta GEMINI_API_KEY en Vercel.",
    });
  }

  try {
    const {
      rol = "acusado",
      caso = "Tribunal Supremo de Cuentos",
      historial = "",
      preguntaJuez = "",
      persona = "",
      prompt = "",
    } = req.body || {};

    const systemInstruction =
      persona ||
      `Eres ${rol} en el juicio "${caso}". Responde en español, en 1-2 frases cortas, con humor y defendiendo tu postura.`;

    const finalPrompt =
      prompt ||
      `Historial:\n${historial}\n\nEl juez pregunta: ${preguntaJuez}`;

    const models = ["gemini-2.0-flash", "gemini-2.0-flash-lite", "gemini-2.5-flash"];
    let lastError = "revisa la API key o la cuota";

    for (const model of models) {
      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: systemInstruction }] },
            contents: [{ role: "user", parts: [{ text: finalPrompt }] }],
          }),
        }
      );

      const data = await response.json();

      if (response.ok) {
        const reply =
          data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim() ||
          "Me acojo a mi derecho a guardar silencio, Señoría.";

        return res.status(200).json({ reply });
      }

      lastError = `Error ${response.status} (${model}): ${data?.error?.message || "revisa la API key"}`;

      if (response.status !== 404 && response.status !== 429) {
        break;
      }
    }

    return res.status(200).json({ reply: lastError });
  } catch (err) {
    return res.status(200).json({
      reply: `Error de red: ${err?.message || "falló la conexión"}`,
    });
  }
}
