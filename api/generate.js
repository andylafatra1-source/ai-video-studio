
module.exports = async (req, res) => {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Méthode non autorisée" });
  }

  const key = process.env.FAL_KEY;

  if (!key) {
    return res.status(500).json({
      error: "La clé FAL_KEY est absente des variables Vercel."
    });
  }

  try {
    const {
      action,
      mode,
      prompt,
      image_url,
      request_id,
      duration = 5,
      aspect_ratio = "9:16"
    } = req.body || {};

    const models = {
      text: "alibaba/wan-3.0/text-to-video",
      image: "alibaba/wan-3.0/image-to-video"
    };

    const model = models[mode];

    if (action === "submit") {
      if (!model) {
        return res.status(400).json({ error: "Mode invalide." });
      }

      if (!prompt || typeof prompt !== "string" || prompt.length > 2000) {
        return res.status(400).json({ error: "Description invalide." });
      }

      const input = {
        prompt,
        duration: Number(duration),
        aspect_ratio,
        resolution: "720p",
        audio: true
      };

      if (mode === "image") {
  if (
    typeof image_url !== "string" ||
    !/^https:\/\//i.test(image_url)
  ) {
    return res.status(400).json({
      error: "Une URL HTTPS publique de l'image est nécessaire."
    });
  }

  input.start_image_url = image_url;
}

      const response = await fetch(
        `https://queue.fal.run/${model}`,
        {
          method: "POST",
          headers: {
            Authorization: `Key ${key}`,
            "Content-Type": "application/json"
          },
          body: JSON.stringify(input)
        }
      );

      const data = await response.json();

      if (!response.ok) {
        return res.status(response.status).json({
          error: data.detail || data.message || "Erreur fal.ai"
        });
      }

      return res.status(200).json(data);
    }

    if (action === "status" || action === "result") {
      if (!model || !/^[a-zA-Z0-9-]+$/.test(request_id || "")) {
        return res.status(400).json({ error: "Requête invalide." });
      }

      const suffix = action === "status"
        ? "/status"
        : "";

      const response = await fetch(
        `https://queue.fal.run/${model}/requests/${request_id}${suffix}`,
        {
          headers: { Authorization: `Key ${key}` }
        }
      );

      const data = await response.json();

      return res.status(response.status).json(data);
    }

    return res.status(400).json({ error: "Action inconnue." });

  } catch (error) {
    return res.status(500).json({
      error: "Erreur du serveur.",
      details: error.message
    });
  }
};
