// Document Translation API Route
// Handles file uploads and translates document content

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const { content, targetLanguage, sourceLanguage = "auto", fileName } = req.body;

  if (!content || !targetLanguage) {
    return res.status(400).json({ error: "Content and target language are required" });
  }

  // For large documents, split into chunks
  const maxChunkLength = 5000;
  const chunks = [];
  
  for (let i = 0; i < content.length; i += maxChunkLength) {
    chunks.push(content.slice(i, i + maxChunkLength));
  }

  try {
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

    const translatedContent = translatedChunks.join("");

    return res.status(200).json({
      originalContent: content,
      translatedContent: translatedContent,
      sourceLanguage: sourceLanguage,
      targetLanguage: targetLanguage,
      fileName: fileName || "translated-document",
      wordCount: content.split(/\s+/).length,
    });
  } catch (error) {
    return res.status(500).json({
      error: "Document translation failed",
      message: error.message,
    });
  }
}

