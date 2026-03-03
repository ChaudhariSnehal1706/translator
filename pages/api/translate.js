// Google Translate API Route
// Note: For production, you'll need to set up Google Cloud Translation API
// Get API key from: https://console.cloud.google.com/apis/credentials

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const { text, targetLanguage, sourceLanguage = "auto" } = req.body;

  if (!text || !targetLanguage) {
    return res.status(400).json({ error: "Text and target language are required" });
  }

  // Option 1: Using Google Cloud Translation API (requires API key)
  const API_KEY = process.env.GOOGLE_TRANSLATE_API_KEY;

  if (!API_KEY) {
    // Fallback: Using free Google Translate API (limited)
    // Note: This is a workaround and may have rate limits
    try {
      const response = await fetch(
        `https://translate.googleapis.com/translate_a/single?client=gtx&sl=${sourceLanguage}&tl=${targetLanguage}&dt=t&q=${encodeURIComponent(text)}`
      );
      
      if (!response.ok) {
        throw new Error("Translation failed");
      }

      const data = await response.json();
      const translatedText = data[0]?.map((item) => item[0]).join("") || text;

      return res.status(200).json({
        originalText: text,
        translatedText: translatedText,
        sourceLanguage: sourceLanguage === "auto" ? data[2] : sourceLanguage,
        targetLanguage: targetLanguage,
      });
    } catch (error) {
      return res.status(500).json({
        error: "Translation failed",
        message: error.message,
        note: "Please set GOOGLE_TRANSLATE_API_KEY in your .env file for better reliability",
      });
    }
  }

  // Option 2: Using official Google Cloud Translation API
  try {
    const response = await fetch(
      `https://translation.googleapis.com/language/translate/v2?key=${API_KEY}`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          q: text,
          source: sourceLanguage === "auto" ? undefined : sourceLanguage,
          target: targetLanguage,
          format: "text",
        }),
      }
    );

    if (!response.ok) {
      throw new Error("Translation API request failed");
    }

    const data = await response.json();
    const translatedText = data.data.translations[0].translatedText;
    const detectedLanguage = data.data.translations[0].detectedSourceLanguage;

    return res.status(200).json({
      originalText: text,
      translatedText: translatedText,
      sourceLanguage: sourceLanguage === "auto" ? detectedLanguage : sourceLanguage,
      targetLanguage: targetLanguage,
    });
  } catch (error) {
    return res.status(500).json({
      error: "Translation failed",
      message: error.message,
    });
  }
}

