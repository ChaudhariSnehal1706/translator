import { useState } from "react";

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

export default function TranslatePDF() {
  const [file, setFile] = useState(null);
  const [fileName, setFileName] = useState("");
  const [translatedPdfUrl, setTranslatedPdfUrl] = useState("");
  const [targetLang, setTargetLang] = useState("hi");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [showOriginal, setShowOriginal] = useState(false);

  const handleFileChange = (e) => {
    const selectedFile = e.target.files[0];
    if (!selectedFile) return;

    if (selectedFile.type !== "application/pdf") {
      setError("Please upload a PDF file");
      return;
    }

    setFile(selectedFile);
    setFileName(selectedFile.name);
    setError("");
    setTranslatedPdfUrl("");
  };

  const translatePDF = async () => {
    if (!file) {
      setError("Please upload a PDF file first");
      return;
    }

    setLoading(true);
    setError("");

    try {
      // Read file as ArrayBuffer
      const arrayBuffer = await file.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);
      const base64Buffer = buffer.toString("base64");

      // Send to API for translation and PDF creation
      const response = await fetch("/api/translate-pdf-overlay", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          pdfBuffer: base64Buffer,
          targetLanguage: targetLang,
          fileName: fileName,
        }),
      });

      const data = await response.json();

      if (response.ok) {
        // Convert base64 PDF to blob URL
        const pdfBytes = Uint8Array.from(atob(data.translatedPdf), (c) => c.charCodeAt(0));
        const blob = new Blob([pdfBytes], { type: "application/pdf" });
        const url = URL.createObjectURL(blob);
        setTranslatedPdfUrl(url);
      } else {
        setError(data.error || "Failed to translate PDF");
      }
    } catch (err) {
      setError("Error processing PDF: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = () => {
    if (!translatedPdfUrl) return;

    const link = document.createElement("a");
    link.download = `translated-${fileName}`;
    link.href = translatedPdfUrl;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-indigo-50/30 dark:from-zinc-950 dark:via-zinc-900 dark:to-indigo-950/20 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-zinc-900 dark:text-zinc-100 mb-2">
            PDF Translation
          </h1>
          <p className="text-zinc-600 dark:text-zinc-400">
            Upload a PDF and translate text directly on the PDF
          </p>
        </div>

        <div className="bg-white dark:bg-zinc-900 rounded-2xl shadow-sm border border-zinc-200 dark:border-zinc-700 p-6">
          {/* PDF Upload */}
          <div className="mb-6">
            <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-2">
              Upload PDF File
            </label>
            <input
              type="file"
              accept=".pdf"
              onChange={handleFileChange}
              className="w-full px-4 py-2 border border-zinc-300 dark:border-zinc-700 rounded-lg bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
            {fileName && (
              <p className="text-sm text-zinc-600 dark:text-zinc-400 mt-2">
                Selected: {fileName}
              </p>
            )}
          </div>

          {/* Language Selector */}
          {file && (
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
          {file && (
            <button
              onClick={translatePDF}
              disabled={loading}
              className="w-full py-3 bg-indigo-600 hover:bg-indigo-500 disabled:bg-zinc-400 disabled:cursor-not-allowed text-white font-medium rounded-xl transition-colors mb-6"
            >
              {loading ? "Translating PDF..." : "Translate PDF"}
            </button>
          )}

          {/* PDF Display */}
          {file && (
            <div className="space-y-4">
              {/* Toggle for original/translated */}
              {translatedPdfUrl && (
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

              {/* PDF Viewer */}
              <div className="flex justify-center border border-zinc-300 dark:border-zinc-700 rounded-xl overflow-hidden bg-zinc-100 dark:bg-zinc-800">
                {translatedPdfUrl && !showOriginal ? (
                  <iframe
                    src={translatedPdfUrl}
                    className="w-full h-[800px]"
                    title="Translated PDF"
                  />
                ) : file ? (
                  <iframe
                    src={URL.createObjectURL(file)}
                    className="w-full h-[800px]"
                    title="Original PDF"
                  />
                ) : null}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
