// Image Translation API Route
// Extracts text from image using OCR and translates it

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const { imageData, targetLanguage, sourceLanguage = "auto" } = req.body;

  if (!imageData || !targetLanguage) {
    return res.status(400).json({ error: "Image data and target language are required" });
  }

  try {
    // Note: For production, you should use Google Cloud Vision API for better OCR
    // This is a simplified version that expects text to be extracted on client side
    // For server-side OCR, you would need to:
    // 1. Install @google-cloud/vision
    // 2. Use Vision API to extract text
    // 3. Then translate the extracted text

    // For now, we'll assume text is extracted on client side using Tesseract.js
    // and we just need to translate it
    const extractedText = imageData.extractedText || "";

    if (!extractedText.trim()) {
      return res.status(400).json({ error: "No text found in image" });
    }

    // Translate the extracted text
    const translateResponse = await fetch(
      `https://translate.googleapis.com/translate_a/single?client=gtx&sl=${sourceLanguage}&tl=${targetLanguage}&dt=t&q=${encodeURIComponent(extractedText)}`
    );

    if (!translateResponse.ok) {
      throw new Error("Translation failed");
    }

    const translateData = await translateResponse.json();
    const translatedText = translateData[0]?.map((item) => item[0]).join("") || extractedText;

    return res.status(200).json({
      originalText: extractedText,
      translatedText: translatedText,
      sourceLanguage: sourceLanguage === "auto" ? translateData[2] : sourceLanguage,
      targetLanguage: targetLanguage,
    });
  } catch (error) {
    return res.status(500).json({
      error: "Image translation failed",
      message: error.message,
    });
  }
}

