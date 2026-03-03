import { useState, useRef } from "react";

const languages = [
  { code: "en", name: "English" },
  { code: "hi", name: "Hindi" },
  { code: "ur", name: "Urdu" },
  { code: "es", name: "Spanish" },
  { code: "fr", name: "French" },
  { code: "de", name: "German" },
  { code: "ar", name: "Arabic" },
  { code: "zh", name: "Chinese" },
  { code: "ja", name: "Japanese" },
  { code: "pt", name: "Portuguese" },
];

export default function TranslateImage() {
  const [image, setImage] = useState(null);
  const [imagePreview, setImagePreview] = useState("");
  const [translatedImageUrl, setTranslatedImageUrl] = useState("");
  const [targetLang, setTargetLang] = useState("hi");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [showOriginal, setShowOriginal] = useState(false);
  const canvasRef = useRef(null);

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setError("Please upload an image file");
      return;
    }

    setImage(file);
    setError("");
    setTranslatedImageUrl("");

    const reader = new FileReader();
    reader.onload = (event) => {
      setImagePreview(event.target.result);
    };
    reader.readAsDataURL(file);
  };

  const translateImage = async () => {
    if (!image) {
      setError("Please upload an image first");
      return;
    }

    setLoading(true);
    setError("");

    try {
      // Step 1: Extract text with bounding boxes using Tesseract
      const { createWorker } = await import("tesseract.js");
      const worker = await createWorker("eng+hin+urd");
      
      const { data } = await worker.recognize(image);
      await worker.terminate();

      if (!data.words || data.words.length === 0) {
        setError("No text found in image. Please try a clearer image.");
        setLoading(false);
        return;
      }

      // Step 2: Filter words with good confidence
      const words = data.words.filter(
        (word) => word.text.trim().length > 0 && word.confidence > 15
      );

      // Step 3: Group words into text blocks for translation (maintain context)
      const textBlocks = [];
      let currentBlock = [];
      let lastWordY = null;
      const lineThreshold = 25; // Increased threshold for better line detection
      const xGapThreshold = 80; // Max horizontal gap

      words.forEach((word) => {
        const wordY = (word.bbox.y0 + word.bbox.y1) / 2;
        const wordX = word.bbox.x0;
        const lastWord = currentBlock[currentBlock.length - 1];

        if (
          lastWordY === null ||
          (Math.abs(wordY - lastWordY) < lineThreshold &&
            (currentBlock.length === 0 ||
              (lastWord && wordX - lastWord.bbox.x1 < xGapThreshold)))
        ) {
          currentBlock.push(word);
        } else {
          if (currentBlock.length > 0) {
            textBlocks.push([...currentBlock]);
          }
          currentBlock = [word];
        }
        lastWordY = wordY;
      });
      if (currentBlock.length > 0) {
        textBlocks.push(currentBlock);
      }

      // Step 4: Translate each text block
      const translatedBlocks = await Promise.all(
        textBlocks.map(async (block) => {
          const originalText = block.map((w) => w.text).join(" ");

          if (!originalText.trim()) {
            return { words: block, translatedText: "" };
          }

          try {
            const translateResponse = await fetch(
              `https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=${targetLang}&dt=t&q=${encodeURIComponent(originalText)}`
            );

            if (!translateResponse.ok) {
              return { words: block, translatedText: originalText };
            }

            const translateData = await translateResponse.json();
            const translatedText =
              translateData[0]?.map((item) => item[0]).join("") || originalText;

            return { words: block, translatedText: translatedText };
          } catch (err) {
            return { words: block, translatedText: originalText };
          }
        })
      );

      // Step 5: Draw image with translated text overlay
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.src = imagePreview;

      await new Promise((resolve, reject) => {
        img.onload = resolve;
        img.onerror = reject;
      });

      const canvas = canvasRef.current;
      if (!canvas) {
        setError("Canvas not available");
        setLoading(false);
        return;
      }

      const ctx = canvas.getContext("2d");
      canvas.width = img.width;
      canvas.height = img.height;

      // Draw original image
      ctx.drawImage(img, 0, 0);

      // Step 6: Process each block and overlay translated text
      translatedBlocks.forEach((block) => {
        if (!block.translatedText || !block.translatedText.trim()) return;

        // Calculate block bounding box
        const minX = Math.min(...block.words.map((w) => w.bbox.x0));
        const maxX = Math.max(...block.words.map((w) => w.bbox.x1));
        const minY = Math.min(...block.words.map((w) => w.bbox.y0));
        const maxY = Math.max(...block.words.map((w) => w.bbox.y1));

        const blockWidth = maxX - minX;
        const blockHeight = maxY - minY;

        // Calculate average font size from original words (more accurate)
        const avgHeight =
          block.words.reduce((sum, w) => sum + (w.bbox.y1 - w.bbox.y0), 0) /
          block.words.length;
        
        // Use original text height as base, with some adjustment
        const fontSize = Math.max(12, Math.min(avgHeight * 1.1, 28));

        // Set font before measuring
        ctx.font = `${fontSize}px Arial, sans-serif`;
        ctx.textBaseline = "alphabetic"; // Better for text positioning
        ctx.textAlign = "left";

        // Measure translated text
        const metrics = ctx.measureText(block.translatedText);
        const textWidth = metrics.width;
        const textHeight = metrics.actualBoundingBoxAscent + metrics.actualBoundingBoxDescent;

        // Calculate padding - use larger padding for better coverage
        const horizontalPadding = 6;
        const verticalPadding = 8; // Increased for ascenders/descenders

        // Calculate box dimensions - ensure it's large enough
        const boxWidth = Math.max(blockWidth, textWidth) + horizontalPadding * 2;
        const boxHeight = Math.max(blockHeight, textHeight * 1.3) + verticalPadding * 2; // Extra space for text

        // Calculate box position - center it on original text area
        const boxX = minX - horizontalPadding;
        const boxY = minY - verticalPadding;

        // Draw white background covering the entire original text area
        ctx.fillStyle = "rgba(255, 255, 255, 0.95)"; // More opaque
        ctx.fillRect(boxX, boxY, boxWidth, boxHeight);

        // Draw translated text - position it properly within the box
        ctx.fillStyle = "#000000";
        
        // Calculate text position - center vertically in the box
        const textX = boxX + horizontalPadding;
        const textY = boxY + verticalPadding + fontSize * 0.8; // Adjust for baseline

        // Handle text wrapping if needed
        if (textWidth > blockWidth * 1.2) {
          // Text is longer, wrap it
          const words = block.translatedText.split(" ");
          let currentLine = "";
          let currentY = textY;
          const maxWidth = blockWidth * 1.1;
          const lineHeight = fontSize * 1.3;

          words.forEach((word) => {
            const testLine = currentLine + (currentLine ? " " : "") + word;
            const testMetrics = ctx.measureText(testLine);

            if (testMetrics.width > maxWidth && currentLine) {
              // Draw current line
              ctx.fillText(currentLine, textX, currentY);
              currentLine = word;
              currentY += lineHeight;

              // Extend white background if needed for new line
              if (currentY + lineHeight <= boxY + boxHeight || currentY < img.height - 10) {
                const extendedHeight = currentY + lineHeight - boxY;
                ctx.fillStyle = "rgba(255, 255, 255, 0.95)";
                ctx.fillRect(boxX, boxY, boxWidth, Math.max(boxHeight, extendedHeight + verticalPadding));
                ctx.fillStyle = "#000000";
              }
            } else {
              currentLine = testLine;
            }
          });

          if (currentLine) {
            ctx.fillText(currentLine, textX, currentY);
          }
        } else {
          // Text fits, draw it centered or left-aligned
          ctx.fillText(block.translatedText, textX, textY);
        }
      });

      // Convert canvas to image
      const translatedImageDataUrl = canvas.toDataURL("image/png");
      setTranslatedImageUrl(translatedImageDataUrl);
      setLoading(false);
    } catch (err) {
      setError("Failed to translate image: " + err.message);
      setLoading(false);
    }
  };

  const handleDownload = () => {
    if (!translatedImageUrl) return;

    const link = document.createElement("a");
    link.download = "translated-image.png";
    link.href = translatedImageUrl;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-indigo-50/30 dark:from-zinc-950 dark:via-zinc-900 dark:to-indigo-950/20 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-zinc-900 dark:text-zinc-100 mb-2">
            Image Translation
          </h1>
          <p className="text-zinc-600 dark:text-zinc-400">
            Upload an image and translate text directly on the image
          </p>
        </div>

        <div className="bg-white dark:bg-zinc-900 rounded-2xl shadow-sm border border-zinc-200 dark:border-zinc-700 p-6">
          {/* Image Upload */}
          <div className="mb-6">
            <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-2">
              Upload Image
            </label>
            <input
              type="file"
              accept="image/*"
              onChange={handleImageChange}
              className="w-full px-4 py-2 border border-zinc-300 dark:border-zinc-700 rounded-lg bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          {/* Language Selector */}
          {imagePreview && (
            <div className="mb-6">
              <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-2">
                Translate To
              </label>
              <select
                value={targetLang}
                onChange={(e) => setTargetLang(e.target.value)}
                className="w-full px-4 py-2 border border-zinc-300 dark:border-zinc-700 rounded-lg bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                {languages.map((lang) => (
                  <option key={lang.code} value={lang.code}>
                    {lang.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Error Message */}
          {error && (
            <div className="mb-4 p-3 bg-red-100 dark:bg-red-900/30 border border-red-300 dark:border-red-700 rounded-lg text-red-700 dark:text-red-400 text-sm">
              {error}
            </div>
          )}

          {/* Translate Button */}
          {imagePreview && (
            <button
              onClick={translateImage}
              disabled={loading}
              className="w-full py-3 bg-indigo-600 hover:bg-indigo-500 disabled:bg-zinc-400 disabled:cursor-not-allowed text-white font-medium rounded-xl transition-colors mb-6"
            >
              {loading ? "Translating Image..." : "Translate Image"}
            </button>
          )}

          {/* Image Display */}
          {imagePreview && (
            <div className="space-y-4">
              {/* Toggle for original/translated */}
              {translatedImageUrl && (
                <div className="flex items-center justify-center gap-4">
                  <label className="flex items-center gap-2 text-sm text-zinc-700 dark:text-zinc-300">
                    <input
                      type="checkbox"
                      checked={showOriginal}
                      onChange={(e) => setShowOriginal(e.target.checked)}
                      className="w-4 h-4"
                    />
                    Show Original
                  </label>
                  <button
                    onClick={handleDownload}
                    className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-sm font-medium transition-colors"
                  >
                    Download Translation
                  </button>
                </div>
              )}

              {/* Image Preview */}
              <div className="flex justify-center">
                {translatedImageUrl && !showOriginal ? (
                  <img
                    src={translatedImageUrl}
                    alt="Translated"
                    className="max-w-full h-auto rounded-xl border border-zinc-300 dark:border-zinc-700 shadow-lg"
                  />
                ) : (
                  <img
                    src={imagePreview}
                    alt="Original"
                    className="max-w-full h-auto rounded-xl border border-zinc-300 dark:border-zinc-700 shadow-lg"
                  />
                )}
              </div>

              {/* Hidden canvas for rendering */}
              <canvas ref={canvasRef} className="hidden" />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
