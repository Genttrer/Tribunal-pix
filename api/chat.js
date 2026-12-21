export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Usa POST" });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(500).json({
      reply: "¡Protesto, Señoría! Falta GEMINI_API_KEY en Vercel.",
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

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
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

    if (!response.ok) {
      return res.status(200).json({
        reply: "¡Protesto, Señoría! La IA no ha podido responder ahora mismo.",
      });
    }

    const reply =
      data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim() ||
      "Me acojo a mi derecho a guardar silencio, Señoría.";

    return res.status(200).json({ reply });
  } catch {
    return res.status(200).json({
      reply: "¡Protesto, Señoría! Se ha caído la conexión con el tribunal.",
    });
  }
}
