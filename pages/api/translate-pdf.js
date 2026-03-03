// PDF Translation API Route
// Extracts text from PDF and translates it

import pdf from "pdf-parse";

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const { pdfBuffer, targetLanguage, sourceLanguage = "auto", fileName } = req.body;

  if (!pdfBuffer || !targetLanguage) {
    return res.status(400).json({ error: "PDF data and target language are required" });
  }

  try {
    // Convert base64 buffer back to Buffer
    const buffer = Buffer.from(pdfBuffer, "base64");

    // Extract text from PDF
    const pdfData = await pdf(buffer);
    const extractedText = pdfData.text;

    if (!extractedText.trim()) {
      return res.status(400).json({ error: "No text found in PDF" });
    }

    // For large PDFs, split into chunks
    const maxChunkLength = 5000;
    const chunks = [];
    
    for (let i = 0; i < extractedText.length; i += maxChunkLength) {
      chunks.push(extractedText.slice(i, i + maxChunkLength));
    }

    // Translate chunks
    const translatedChunks = await Promise.all(
      chunks.map(async (chunk) => {
        const response = await fetch(
          `https://translate.googleapis.com/translate_a/single?client=gtx&sl=${sourceLanguage}&tl=${targetLanguage}&dt=t&q=${encodeURIComponent(chunk)}`
        );

        if (!response.ok) {
          throw new Error("Translation failed");
        }

        const data = await response.json();
        return data[0]?.map((item) => item[0]).join("") || chunk;
      })
    );

    const translatedText = translatedChunks.join("");

    return res.status(200).json({
      originalText: extractedText,
      translatedText: translatedText,
      sourceLanguage: sourceLanguage,
      targetLanguage: targetLanguage,
      fileName: fileName || "translated-document.pdf",
      pageCount: pdfData.numpages,
      wordCount: extractedText.split(/\s+/).length,
    });
  } catch (error) {
    return res.status(500).json({
      error: "PDF translation failed",
      message: error.message,
    });
  }
}

