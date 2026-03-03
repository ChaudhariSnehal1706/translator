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

export default function TranslateDocument() {
  const [file, setFile] = useState(null);
  const [fileContent, setFileContent] = useState("");
  const [translatedContent, setTranslatedContent] = useState("");
  const [targetLang, setTargetLang] = useState("hi");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [fileName, setFileName] = useState("");

  const handleFileChange = (e) => {
    const selectedFile = e.target.files[0];
    if (!selectedFile) return;

    setFile(selectedFile);
    setFileName(selectedFile.name);
    setError("");

    // Read file content
    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target.result;
      setFileContent(content);
    };
    reader.onerror = () => {
      setError("Error reading file");
    };
    reader.readAsText(selectedFile);
  };

  const handleTranslate = async () => {
    if (!fileContent.trim()) {
      setError("Please upload a file first");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/translate-document", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          content: fileContent,
          targetLanguage: targetLang,
          fileName: fileName,
        }),
      });

      const data = await response.json();

      if (response.ok) {
        setTranslatedContent(data.translatedContent);
      } else {
        setError(data.error || "Translation failed");
      }
    } catch (err) {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = () => {
    const blob = new Blob([translatedContent], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `translated-${fileName}`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-indigo-50/30 dark:from-zinc-950 dark:via-zinc-900 dark:to-indigo-950/20 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-zinc-900 dark:text-zinc-100 mb-2">
            Document Translation
          </h1>
          <p className="text-zinc-600 dark:text-zinc-400">
            Upload and translate documents (.txt files)
          </p>
        </div>

        <div className="bg-white dark:bg-zinc-900 rounded-2xl shadow-sm border border-zinc-200 dark:border-zinc-700 p-6">
          {/* File Upload */}
          <div className="mb-6">
            <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-2">
              Upload Document (.txt file)
            </label>
            <input
              type="file"
              accept=".txt"
              onChange={handleFileChange}
              className="w-full px-4 py-2 border border-zinc-300 dark:border-zinc-700 rounded-xl bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
            {fileName && (
              <p className="text-sm text-zinc-600 dark:text-zinc-400 mt-2">
                Selected: {fileName}
              </p>
            )}
          </div>

          {/* Language Selector */}
          <div className="mb-6">
            <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-2">
              Translate To
            </label>
            <select
              value={targetLang}
              onChange={(e) => setTargetLang(e.target.value)}
              className="w-full px-4 py-2 border border-zinc-300 dark:border-zinc-700 rounded-xl bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              {languages.map((lang) => (
                <option key={lang.code} value={lang.code}>
                  {lang.name}
                </option>
              ))}
            </select>
          </div>

          {/* Error Message */}
          {error && (
            <div className="mb-4 p-3 bg-red-100 dark:bg-red-900/30 border border-red-300 dark:border-red-700 rounded-lg text-red-700 dark:text-red-400 text-sm">
              {error}
            </div>
          )}

          {/* Translate Button */}
          <button
            onClick={handleTranslate}
            disabled={loading || !fileContent.trim()}
            className="w-full py-3 bg-indigo-600 hover:bg-indigo-500 disabled:bg-zinc-400 disabled:cursor-not-allowed text-white font-medium rounded-xl transition-colors mb-6"
          >
            {loading ? "Translating Document..." : "Translate Document"}
          </button>

          {/* Content Display */}
          {fileContent && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
              <div>
                <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-2">
                  Original Document
                </label>
                <textarea
                  value={fileContent}
                  readOnly
                  className="w-full h-64 px-4 py-3 border border-zinc-300 dark:border-zinc-700 rounded-xl bg-zinc-50 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 focus:outline-none resize-none text-sm"
                />
                <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
                  {fileContent.split(/\s+/).length} words
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-2">
                  Translated Document
                </label>
                <textarea
                  value={translatedContent}
                  readOnly
                  className="w-full h-64 px-4 py-3 border border-zinc-300 dark:border-zinc-700 rounded-xl bg-zinc-50 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 focus:outline-none resize-none text-sm"
                />
                {translatedContent && (
                  <div className="flex justify-between items-center mt-1">
                    <p className="text-xs text-zinc-500 dark:text-zinc-400">
                      {translatedContent.split(/\s+/).length} words
                    </p>
                    <button
                      onClick={handleDownload}
                      className="text-xs text-indigo-600 dark:text-indigo-400 hover:underline"
                    >
                      Download
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

