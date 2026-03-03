// PDF Translation API Route with Text Overlay
// Extracts text from PDF, translates it, and creates new PDF with translated text

import pdf from "pdf-parse";
import { PDFDocument, rgb, StandardFonts } from "pdf-lib";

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

    // Extract text and basic layout info from PDF
    const pdfData = await pdf(buffer);
    const extractedText = pdfData.text;

    if (!extractedText.trim()) {
      return res.status(400).json({ error: "No text found in PDF" });
    }

    // For large PDFs, split into chunks for translation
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

    // Create new PDF with translated text
    const pdfDoc = await PDFDocument.create();
    const pages = pdfDoc.addPage([pdfData.info?.width || 612, pdfData.info?.height || 792]);
    const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
    const fontSize = 12;

    // Split translated text into lines and add to PDF
    const lines = translatedText.split("\n").filter((line) => line.trim().length > 0);
    let yPosition = pages.getHeight() - 50;

    lines.forEach((line) => {
      if (yPosition < 50) {
        // Add new page if needed
        const newPage = pdfDoc.addPage([612, 792]);
        yPosition = newPage.getHeight() - 50;
      }

      // Draw white background for text
      pages.drawRectangle({
        x: 50,
        y: yPosition - fontSize,
        width: pages.getWidth() - 100,
        height: fontSize + 4,
        color: rgb(1, 1, 1),
      });

      // Draw translated text
      pages.drawText(line, {
        x: 50,
        y: yPosition,
        size: fontSize,
        font: font,
        color: rgb(0, 0, 0),
      });

      yPosition -= fontSize + 10;
    });

    const pdfBytes = await pdfDoc.save();
    const base64Pdf = Buffer.from(pdfBytes).toString("base64");

    return res.status(200).json({
      originalText: extractedText,
      translatedText: translatedText,
      translatedPdf: base64Pdf,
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

