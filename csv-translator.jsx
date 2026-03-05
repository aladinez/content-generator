import { useState, useRef, useEffect } from "react";

// ─── CONSTANTS ───────────────────────────────────────────────────────────────

const LANGUAGES = [
  { code: "en", label: "English",    flag: "🇺🇸" },
  { code: "es", label: "Spanish",    flag: "🇪🇸" },
  { code: "fr", label: "French",     flag: "🇫🇷" },
  { code: "pt", label: "Portuguese", flag: "🇧🇷" },
  { code: "ar", label: "Arabic",     flag: "🇸🇦" },
  { code: "hi", label: "Hindi",      flag: "🇮🇳" },
  { code: "it", label: "Italian",    flag: "🇮🇹" },
  { code: "de", label: "German",     flag: "🇩🇪" },
  { code: "tr", label: "Turkish",    flag: "🇹🇷" },
  { code: "id", label: "Indonesian", flag: "🇮🇩" },
  { code: "ja", label: "Japanese",   flag: "🇯🇵" },
  { code: "ko", label: "Korean",     flag: "🇰🇷" },
  { code: "zh", label: "Chinese",    flag: "🇨🇳" },
  { code: "ru", label: "Russian",    flag: "🇷🇺" },
  { code: "nl", label: "Dutch",      flag: "🇳🇱" },
  { code: "pl", label: "Polish",     flag: "🇵🇱" },
  { code: "th", label: "Thai",       flag: "🇹🇭" },
  { code: "vi", label: "Vietnamese", flag: "🇻🇳" },
  { code: "sv", label: "Swedish",    flag: "🇸🇪" },
  { code: "uk", label: "Ukrainian",  flag: "🇺🇦" },
];

const MODELS = [
  {
    id: "deepseek",
    label: "DeepSeek V3.2",
    model: "deepseek-ai/deepseek-v3.2",
    apiKey: import.meta.env.VITE_NVIDIA_API_KEY_1,
  },
  {
    id: "llama",
    label: "Llama 3.3 70B",
    model: "meta/llama-3.3-70b-instruct",
    apiKey: import.meta.env.VITE_NVIDIA_API_KEY_2,
  },
];

// ─── CSV PARSING ─────────────────────────────────────────────────────────────

function parseCSV(text) {
  const lines = text.split("\n").filter(l => l.trim());
  if (lines.length < 2) return { headers: [], rows: [] };

  const headers = parseCSVLine(lines[0]);
  const rows = [];
  for (let i = 1; i < lines.length; i++) {
    const values = parseCSVLine(lines[i]);
    if (values.length === headers.length) {
      const row = {};
      headers.forEach((h, idx) => row[h] = values[idx]);
      rows.push(row);
    }
  }
  return { headers, rows };
}

function parseCSVLine(line) {
  const result = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"') {
        if (i + 1 < line.length && line[i + 1] === '"') {
          current += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        current += ch;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
      } else if (ch === ",") {
        result.push(current.trim());
        current = "";
      } else {
        current += ch;
      }
    }
  }
  result.push(current.trim());
  return result;
}

function rowsToCSV(headers, rows) {
  const csvHeader = headers.join(",");
  const csvRows = rows.map(row => {
    return headers.map(h => {
      const val = row[h] || "";
      // Always wrap content column in double quotes for Supabase import compatibility
      if (h === "content" || val.includes(",") || val.includes('"') || val.includes("\n")) {
        return `"${val.replace(/"/g, '""')}"`;
      }
      return val;
    }).join(",");
  });
  return [csvHeader, ...csvRows].join("\n");
}

// ─── TRANSLATION PROMPT ──────────────────────────────────────────────────────

function buildTranslationPrompt(items, sourceLanguage, targetLanguage, targetLangName) {
  const sourceLangName = LANGUAGES.find(l => l.code === sourceLanguage)?.label || sourceLanguage;

  const itemsList = items.map((item, i) =>
    `${i + 1}. "${item.content}"`
  ).join("\n");

  return `You are an expert translator specializing in emotional and creative content for a love & relationship app.

TASK: Translate the following ${items.length} items from ${sourceLangName} to ${targetLangName}.

CRITICAL TRANSLATION RULES:
• Translate by MEANING and EMOTION, not word-by-word
• Preserve the emotional tone, intensity, and feeling of each piece
• Use natural, idiomatic ${targetLangName} expressions — the result should sound like it was originally written in ${targetLangName}
• Adapt metaphors and cultural references to work naturally in ${targetLangName} culture
• If a metaphor doesn't translate well, replace it with an equivalent ${targetLangName} metaphor that conveys the same emotion
• Preserve emojis exactly as they are
• Keep the same level of formality/informality as the original
• For poetic/quote content: maintain the poetic quality and rhythm in ${targetLangName}
• For casual/message content: keep it conversational and natural in ${targetLangName}
• Do NOT transliterate — use proper ${targetLangName} vocabulary and grammar
• Do NOT add or remove content — translate each item faithfully

ITEMS TO TRANSLATE:
${itemsList}

OUTPUT FORMAT: Return ONLY a valid JSON array of objects. No markdown fences, no explanation.
Each object must have:
- "index": the original item number (1-based)
- "translation": the translated content in ${targetLangName}

Example format:
[{"index": 1, "translation": "translated text here"}, {"index": 2, "translation": "translated text here"}]

Translate all ${items.length} items now:`;
}

// ─── MAIN COMPONENT ──────────────────────────────────────────────────────────

export default function CSVTranslator() {
  // File state
  const [csvData, setCsvData] = useState(null); // { headers, rows }
  const [fileName, setFileName] = useState("");
  const [sourceLanguage, setSourceLanguage] = useState("en");
  const [targetLanguages, setTargetLanguages] = useState([]);
  const [contentColumn, setContentColumn] = useState("content");
  const [languageColumn, setLanguageColumn] = useState("language");
  const [batchSize, setBatchSize] = useState(50);
  const [concurrentBatches, setConcurrentBatches] = useState(3);
  const [saveFolder, setSaveFolder] = useState("translations");
  const [filePrefix, setFilePrefix] = useState("translated");
  const [selectedModel, setSelectedModel] = useState(MODELS[0].id);

  // Translation state
  const [running, setRunning] = useState(false);
  const [paused, setPaused] = useState(false);
  const [jobs, setJobs] = useState([]);
  const [translatedData, setTranslatedData] = useState({}); // { langCode: rows[] }
  const [activeTab, setActiveTab] = useState("log");
  const [previewLang, setPreviewLang] = useState(null);
  const [lastSave, setLastSave] = useState(null);

  // Time tracking
  const [eta, setEta] = useState(null); // { elapsed, remaining, avgPerBatch, startTime }
  const apiTimesRef = useRef([]); // array of ms durations per batch call
  const startTimeRef = useRef(null);

  const pauseRef = useRef(false);
  const stopRef = useRef(false);
  const logRef = useRef(null);
  const fileInputRef = useRef(null);

  const completedJobs = jobs.filter(j => j.status === "done");
  const failedJobs = jobs.filter(j => j.status === "error");
  const progress = jobs.length > 0 ? Math.round((completedJobs.length / jobs.length) * 100) : 0;

  const totalTranslated = Object.values(translatedData).reduce((sum, rows) => sum + rows.length, 0);

  useEffect(() => {
    if (logRef.current) logRef.current.scrollTop = logRef.current.scrollHeight;
  }, [jobs]);

  // ── FILE HANDLING ──────────────────────────────────────────────────────────

  function handleFileUpload(e) {
    const file = e.target.files[0];
    if (!file) return;

    setFileName(file.name);
    const reader = new FileReader();
    reader.onload = (ev) => {
      const text = ev.target.result;
      const parsed = parseCSV(text);
      setCsvData(parsed);

      // Auto-detect content and language columns
      const headers = parsed.headers.map(h => h.toLowerCase());
      if (headers.includes("content")) setContentColumn("content");
      else if (headers.length > 0) setContentColumn(parsed.headers[0]);

      if (headers.includes("language")) setLanguageColumn("language");

      // Auto-set file prefix from filename
      const baseName = file.name.replace(/\.csv$/i, "");
      setFilePrefix(baseName);

      // Try to detect source language from data
      if (parsed.rows.length > 0) {
        const langCol = parsed.headers.find(h => h.toLowerCase() === "language");
        if (langCol && parsed.rows[0][langCol]) {
          setSourceLanguage(parsed.rows[0][langCol]);
        }
      }
    };
    reader.readAsText(file);
  }

  function toggleTargetLang(code) {
    setTargetLanguages(prev =>
      prev.includes(code) ? prev.filter(l => l !== code) : [...prev, code]
    );
  }

  // ── API CALL ──────────────────────────────────────────────────────────────

  async function callAPI(prompt) {
    const modelConfig = MODELS.find(m => m.id === selectedModel) || MODELS[0];
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 110000); // 110s client timeout
    let res;
    try {
      res = await fetch("/nvidia-api/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${modelConfig.apiKey}`,
        },
        signal: controller.signal,
        body: JSON.stringify({
          model: modelConfig.model,
          max_tokens: 8192,
          temperature: 0.3,
          top_p: 0.9,
          messages: [
            {
              role: "system",
              content: "You are an expert translator. Always respond with valid JSON only. No markdown, no explanation. Translate by meaning and emotion, preserving cultural nuance.",
            },
            { role: "user", content: prompt },
          ],
        }),
      });
    } catch (fetchErr) {
      clearTimeout(timeoutId);
      if (fetchErr.name === "AbortError") throw new Error("Request timed out (110s)");
      throw new Error(`Network error: ${fetchErr.message}`);
    }
    clearTimeout(timeoutId);
    if (!res.ok) {
      const errBody = await res.text().catch(() => "");
      throw new Error(`HTTP ${res.status}: ${errBody.slice(0, 200)}`);
    }
    const data = await res.json();
    if (data.error) throw new Error(data.error.message);
    const text = data.choices?.[0]?.message?.content || "";
    // Strip markdown fences, <think> blocks, and any preamble
    let stripped = text
      .replace(/```json|```/g, "")
      .replace(/<think>[\s\S]*?<\/think>/gi, "")
      .trim();
    const start = stripped.indexOf("[");
    const end = stripped.lastIndexOf("]");
    if (start === -1 || end === -1) throw new Error("No JSON array found:\n" + stripped.slice(0, 300));
    let jsonStr = stripped.slice(start, end + 1);
    // Sanitize: remove non-standard whitespace / control chars that break JSON.parse
    jsonStr = jsonStr
      .replace(/[\u00A0\u2000-\u200F\u2028\u2029\u202F\u205F\u3000\uFEFF]/g, " ")
      .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, "");
    return JSON.parse(jsonStr);
  }

  // ── TIME ESTIMATION ────────────────────────────────────────────────────────

  function updateEta(completedCount, totalCount) {
    const times = apiTimesRef.current;
    if (times.length === 0) return;
    const elapsed = Date.now() - startTimeRef.current;
    // Use rolling average of last 10 calls for smoother estimate
    const recent = times.slice(-10);
    const avgPerBatch = recent.reduce((a, b) => a + b, 0) / recent.length;
    // Remaining batches, divided by effective parallelism (langs × concurrent batches)
    const remainingBatches = totalCount - completedCount;
    const effectiveParallelism = Math.min(targetLanguages.length * concurrentBatches, remainingBatches);
    const remaining = effectiveParallelism > 0
      ? (remainingBatches / effectiveParallelism) * avgPerBatch
      : 0;
    setEta({ elapsed, remaining: Math.max(0, remaining), avgPerBatch, startTime: startTimeRef.current });
  }

  function formatTime(ms) {
    if (!ms || ms < 0) return "—";
    const totalSec = Math.ceil(ms / 1000);
    if (totalSec < 60) return `${totalSec}s`;
    const min = Math.floor(totalSec / 60);
    const sec = totalSec % 60;
    if (min < 60) return `${min}m ${sec}s`;
    const hr = Math.floor(min / 60);
    return `${hr}h ${min % 60}m`;
  }

  // ── TRANSLATION LOGIC ─────────────────────────────────────────────────────

  async function processOneBatch(job, rows, accumulated, totalJobs) {
    // Wait while paused
    while (pauseRef.current) {
      await new Promise(r => setTimeout(r, 300));
      if (stopRef.current) return false;
    }
    if (stopRef.current) return false;

    setJobs(prev => prev.map(j => (j.id === job.id ? { ...j, status: "running" } : j)));

    let success = false;
    for (let attempt = 0; attempt < 3 && !success; attempt++) {
      try {
        const batchRows = rows.slice(job.startIdx, job.endIdx);
        const langName = LANGUAGES.find(l => l.code === job.lang)?.label || job.lang;
        const prompt = buildTranslationPrompt(batchRows, sourceLanguage, job.lang, langName);

        const t0 = Date.now();
        const translations = await callAPI(prompt);
        apiTimesRef.current.push(Date.now() - t0);

        // Map translations back to rows
        const translatedRows = batchRows.map((originalRow, idx) => {
          const translation = translations.find(t => t.index === idx + 1);
          const newRow = { ...originalRow };
          newRow[contentColumn] = translation ? translation.translation : originalRow[contentColumn];
          if (languageColumn && csvData.headers.includes(languageColumn)) {
            newRow[languageColumn] = job.lang;
          }
          return newRow;
        });

        accumulated[job.lang].push(...translatedRows);
        setTranslatedData({ ...accumulated });

        // Save this language's file after every batch (incremental save)
        saveLangFile(job.lang, accumulated[job.lang]);

        setJobs(prev => {
          const next = prev.map(j =>
            j.id === job.id ? { ...j, status: "done", translatedCount: translatedRows.length } : j
          );
          const doneCount = next.filter(j => j.status === "done" || j.status === "error").length;
          updateEta(doneCount, totalJobs);
          return next;
        });
        success = true;
      } catch (err) {
        if (attempt < 2) {
          await new Promise(r => setTimeout(r, 1500));
          setJobs(prev =>
            prev.map(j =>
              j.id === job.id ? { ...j, status: "running", error: `Retry ${attempt + 1}/2...` } : j
            )
          );
        } else {
          setJobs(prev => {
            const next = prev.map(j =>
              j.id === job.id ? { ...j, status: "error", error: err.message } : j
            );
            const doneCount = next.filter(j => j.status === "done" || j.status === "error").length;
            updateEta(doneCount, totalJobs);
            return next;
          });
        }
      }
    }
    return success;
  }

  async function processLanguage(lang, langJobs, rows, accumulated, totalJobs) {
    // Process batches for this language, `concurrentBatches` at a time
    for (let i = 0; i < langJobs.length; i += concurrentBatches) {
      if (stopRef.current) break;
      const chunk = langJobs.slice(i, i + concurrentBatches);
      await Promise.all(
        chunk.map(job => processOneBatch(job, rows, accumulated, totalJobs))
      );
      // Small delay between batch groups to avoid rate limits
      if (i + concurrentBatches < langJobs.length) {
        await new Promise(r => setTimeout(r, 300));
      }
    }
  }

  async function startTranslation() {
    if (!csvData || targetLanguages.length === 0) return;

    stopRef.current = false;
    pauseRef.current = false;
    setPaused(false);
    setTranslatedData({});
    setEta(null);
    apiTimesRef.current = [];
    startTimeRef.current = Date.now();

    const rows = csvData.rows;
    const numBatches = Math.ceil(rows.length / batchSize);

    // Build job queue: each language × each batch
    const queue = [];
    const jobsByLang = {};
    for (const lang of targetLanguages) {
      const langInfo = LANGUAGES.find(l => l.code === lang);
      jobsByLang[lang] = [];
      for (let b = 0; b < numBatches; b++) {
        const startIdx = b * batchSize;
        const endIdx = Math.min(startIdx + batchSize, rows.length);
        const job = {
          id: `${lang}-batch-${b}`,
          lang,
          langLabel: langInfo?.label || lang,
          langFlag: langInfo?.flag || "🌐",
          batchIndex: b,
          startIdx,
          endIdx,
          totalBatches: numBatches,
          status: "pending",
          translatedCount: 0,
          error: null,
        };
        queue.push(job);
        jobsByLang[lang].push(job);
      }
    }

    setJobs(queue);
    setRunning(true);
    setActiveTab("log");

    const accumulated = {};
    targetLanguages.forEach(l => (accumulated[l] = []));

    // Run ALL languages in parallel, each language processes its batches concurrently
    await Promise.all(
      targetLanguages.map(lang =>
        processLanguage(lang, jobsByLang[lang], rows, accumulated, queue.length)
      )
    );

    // Final save
    if (Object.keys(accumulated).some(l => accumulated[l].length > 0)) {
      await saveAllTranslations(accumulated);
    }

    // Final ETA update
    const totalElapsed = Date.now() - startTimeRef.current;
    setEta(prev => prev ? { ...prev, elapsed: totalElapsed, remaining: 0 } : null);
    setRunning(false);
  }

  function pauseResume() {
    pauseRef.current = !pauseRef.current;
    setPaused(pauseRef.current);
  }

  function stop() {
    stopRef.current = true;
    pauseRef.current = false;
    setPaused(false);
    setRunning(false);
  }

  // ── SAVE ──────────────────────────────────────────────────────────────────

  async function saveLangFile(lang, rows) {
    if (!rows || rows.length === 0) return;
    const csv = rowsToCSV(csvData.headers, rows);
    try {
      const res = await fetch("/api/save-translation", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          folder: saveFolder,
          fileName: `${filePrefix}-${lang}.csv`,
          content: csv,
        }),
      });
      const result = await res.json();
      if (result.success) {
        setLastSave({
          count: rows.length,
          time: new Date().toLocaleTimeString(),
          languages: [lang],
        });
      }
    } catch (err) {
      console.error(`Save error for ${lang}:`, err);
    }
  }

  async function saveAllTranslations(data = translatedData) {
    const results = [];
    for (const [lang, rows] of Object.entries(data)) {
      if (rows.length === 0) continue;
      const csv = rowsToCSV(csvData.headers, rows);
      try {
        const res = await fetch("/api/save-translation", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            folder: saveFolder,
            fileName: `${filePrefix}-${lang}.csv`,
            content: csv,
          }),
        });
        const result = await res.json();
        results.push({ lang, ...result });
      } catch (err) {
        console.error(`Save error for ${lang}:`, err);
      }
    }
    if (results.length > 0) {
      setLastSave({
        count: results.length,
        time: new Date().toLocaleTimeString(),
        languages: results.map(r => r.lang),
      });
    }
  }

  function downloadCSV(lang) {
    const rows = translatedData[lang];
    if (!rows || rows.length === 0) return;
    const csv = rowsToCSV(csvData.headers, rows);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${filePrefix}-${lang}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  // ── RENDER ────────────────────────────────────────────────────────────────

  const accent = "#0ea5e9";

  return (
    <div style={{ display: "grid", gridTemplateColumns: "280px 1fr", minHeight: "calc(100vh - 80px)" }}>

      {/* ── LEFT SIDEBAR ── */}
      <div style={{
        background: "#090a14",
        borderRight: "1px solid #131524",
        padding: "24px 18px",
        overflowY: "auto",
        display: "flex", flexDirection: "column", gap: "24px",
      }}>

        {/* File Upload */}
        <div>
          <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: "9px", letterSpacing: "3px", color: "#554466", marginBottom: "10px" }}>
            CSV FILE
          </div>
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv"
            onChange={handleFileUpload}
            style={{ display: "none" }}
          />
          <button
            onClick={() => fileInputRef.current?.click()}
            style={{
              width: "100%",
              background: csvData ? "rgba(14,165,233,0.08)" : "rgba(180,80,220,0.04)",
              border: `1px solid ${csvData ? "#0ea5e944" : "#1a1530"}`,
              borderRadius: "7px", padding: "14px 12px", cursor: "pointer",
              color: csvData ? "#7dd3fc" : "#665577",
              fontSize: "13px", textAlign: "center",
              transition: "all 0.15s",
            }}
          >
            {csvData ? `📄 ${fileName}` : "📁 Upload CSV File"}
          </button>
          {csvData && (
            <div style={{
              marginTop: "8px", fontSize: "10px",
              fontFamily: "'JetBrains Mono', monospace",
              color: "#7dd3fc", lineHeight: "1.6",
            }}>
              {csvData.rows.length.toLocaleString()} rows · {csvData.headers.length} columns
              <br />
              <span style={{ color: "#554466" }}>
                Columns: {csvData.headers.join(", ")}
              </span>
            </div>
          )}
        </div>

        {/* Column Mapping */}
        {csvData && (
          <div>
            <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: "9px", letterSpacing: "3px", color: "#554466", marginBottom: "10px" }}>
              COLUMN MAPPING
            </div>
            <div style={{ marginBottom: "8px" }}>
              <label style={{ fontSize: "10px", fontFamily: "'JetBrains Mono', monospace", color: "#887799", display: "block", marginBottom: "4px" }}>
                Content Column (to translate)
              </label>
              <select
                value={contentColumn}
                onChange={e => setContentColumn(e.target.value)}
                style={{
                  width: "100%",
                  background: "#0a0b14", border: "1px solid #1a1530",
                  borderRadius: "5px", padding: "8px 10px",
                  color: "#d0c0f0", fontSize: "12px",
                  fontFamily: "'JetBrains Mono', monospace",
                }}
              >
                {csvData.headers.map(h => (
                  <option key={h} value={h}>{h}</option>
                ))}
              </select>
            </div>
            <div>
              <label style={{ fontSize: "10px", fontFamily: "'JetBrains Mono', monospace", color: "#887799", display: "block", marginBottom: "4px" }}>
                Language Column (to update)
              </label>
              <select
                value={languageColumn}
                onChange={e => setLanguageColumn(e.target.value)}
                style={{
                  width: "100%",
                  background: "#0a0b14", border: "1px solid #1a1530",
                  borderRadius: "5px", padding: "8px 10px",
                  color: "#d0c0f0", fontSize: "12px",
                  fontFamily: "'JetBrains Mono', monospace",
                }}
              >
                <option value="">(none)</option>
                {csvData.headers.map(h => (
                  <option key={h} value={h}>{h}</option>
                ))}
              </select>
            </div>
          </div>
        )}

        {/* Source Language */}
        <div>
          <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: "9px", letterSpacing: "3px", color: "#554466", marginBottom: "10px" }}>
            SOURCE LANGUAGE
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "4px" }}>
            {LANGUAGES.slice(0, 10).map(lang => (
              <button
                key={lang.code}
                onClick={() => setSourceLanguage(lang.code)}
                style={{
                  background: sourceLanguage === lang.code ? "rgba(14,165,233,0.12)" : "transparent",
                  border: `1px solid ${sourceLanguage === lang.code ? "#0ea5e944" : "#1a1530"}`,
                  borderRadius: "5px", padding: "4px 8px", cursor: "pointer",
                  color: sourceLanguage === lang.code ? "#7dd3fc" : "#665577",
                  fontSize: "11px", transition: "all 0.12s",
                }}
              >
                {lang.flag} {lang.code}
              </button>
            ))}
          </div>
        </div>

        {/* Target Languages */}
        <div>
          <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: "9px", letterSpacing: "3px", color: "#554466", marginBottom: "10px", display: "flex", justifyContent: "space-between" }}>
            <span>TARGET LANGUAGES</span>
            <span style={{ color: accent }}>{targetLanguages.length} selected</span>
          </div>
          <div style={{ display: "flex", gap: "6px", marginBottom: "8px" }}>
            <button
              onClick={() => setTargetLanguages(LANGUAGES.filter(l => l.code !== sourceLanguage).map(l => l.code))}
              style={{ flex: 1, background: "transparent", border: "1px solid #1a1530", borderRadius: "5px", padding: "4px", fontSize: "10px", fontFamily: "'JetBrains Mono', monospace", color: "#665577", cursor: "pointer" }}
            >ALL</button>
            <button
              onClick={() => setTargetLanguages([])}
              style={{ flex: 1, background: "transparent", border: "1px solid #1a1530", borderRadius: "5px", padding: "4px", fontSize: "10px", fontFamily: "'JetBrains Mono', monospace", color: "#665577", cursor: "pointer" }}
            >NONE</button>
          </div>
          <div style={{ maxHeight: "260px", overflowY: "auto" }}>
            {LANGUAGES.filter(l => l.code !== sourceLanguage).map(lang => (
              <button
                key={lang.code}
                className="cat-btn"
                onClick={() => toggleTargetLang(lang.code)}
                style={{
                  display: "flex", alignItems: "center", gap: "8px", width: "100%", marginBottom: "3px",
                  background: targetLanguages.includes(lang.code) ? "rgba(14,165,233,0.08)" : "transparent",
                  border: `1px solid ${targetLanguages.includes(lang.code) ? "#0ea5e944" : "transparent"}`,
                  borderRadius: "5px", padding: "6px 10px", cursor: "pointer",
                  color: targetLanguages.includes(lang.code) ? "#7dd3fc" : "#665577",
                  fontSize: "12px", textAlign: "left", transition: "all 0.12s",
                }}
              >
                <span style={{ fontSize: "13px" }}>{lang.flag}</span>
                <span style={{ flex: 1 }}>{lang.label}</span>
                <span style={{ fontSize: "9px", fontFamily: "'JetBrains Mono', monospace", color: "#443355" }}>{lang.code}</span>
                {targetLanguages.includes(lang.code) && (
                  <span style={{ color: accent, fontSize: "12px" }}>✓</span>
                )}
              </button>
            ))}
          </div>
        </div>

        {/* Model Selection */}
        <div>
          <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: "9px", letterSpacing: "3px", color: "#554466", marginBottom: "10px" }}>
            AI MODEL
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
            {MODELS.map(m => (
              <button
                key={m.id}
                onClick={() => setSelectedModel(m.id)}
                disabled={running}
                style={{
                  display: "flex", alignItems: "center", gap: "8px", width: "100%",
                  background: selectedModel === m.id ? "rgba(14,165,233,0.12)" : "transparent",
                  border: `1px solid ${selectedModel === m.id ? "#0ea5e944" : "#1a1530"}`,
                  borderRadius: "5px", padding: "8px 10px", cursor: running ? "not-allowed" : "pointer",
                  color: selectedModel === m.id ? "#7dd3fc" : "#665577",
                  fontSize: "12px", textAlign: "left", transition: "all 0.12s",
                  opacity: running ? 0.5 : 1,
                }}
              >
                <span style={{ fontSize: "11px" }}>{selectedModel === m.id ? "◉" : "○"}</span>
                <span style={{ flex: 1 }}>{m.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Settings */}
        <div>
          <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: "9px", letterSpacing: "3px", color: "#554466", marginBottom: "10px" }}>
            SETTINGS
          </div>
          <div style={{ marginBottom: "8px" }}>
            <label style={{ fontSize: "10px", fontFamily: "'JetBrains Mono', monospace", color: "#887799", display: "block", marginBottom: "4px" }}>
              Batch Size (rows per API call)
            </label>
            <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
              {[15, 25, 50, 75, 100].map(n => (
                <button
                  key={n}
                  onClick={() => setBatchSize(n)}
                  style={{
                    flex: 1,
                    background: batchSize === n ? "rgba(14,165,233,0.15)" : "transparent",
                    border: `1px solid ${batchSize === n ? accent + "55" : "#1a1530"}`,
                    borderRadius: "5px", padding: "5px", cursor: "pointer",
                    color: batchSize === n ? "#f0eaff" : "#665577",
                    fontSize: "11px", fontFamily: "'JetBrains Mono', monospace",
                  }}
                >{n}</button>
              ))}
            </div>
          </div>
          <div style={{ marginBottom: "8px" }}>
            <label style={{ fontSize: "10px", fontFamily: "'JetBrains Mono', monospace", color: "#887799", display: "block", marginBottom: "4px" }}>
              Concurrent Batches (per language)
            </label>
            <div style={{ display: "flex", gap: "6px" }}>
              {[1, 2, 3, 5, 8].map(n => (
                <button
                  key={n}
                  onClick={() => setConcurrentBatches(n)}
                  style={{
                    flex: 1,
                    background: concurrentBatches === n ? "rgba(14,165,233,0.15)" : "transparent",
                    border: `1px solid ${concurrentBatches === n ? accent + "55" : "#1a1530"}`,
                    borderRadius: "5px", padding: "5px", cursor: "pointer",
                    color: concurrentBatches === n ? "#f0eaff" : "#665577",
                    fontSize: "11px", fontFamily: "'JetBrains Mono', monospace",
                  }}
                >{n}</button>
              ))}
            </div>
          </div>
          <input
            type="text"
            value={saveFolder}
            onChange={e => setSaveFolder(e.target.value)}
            placeholder="Save folder"
            style={{
              width: "100%", marginBottom: "6px",
              background: "#0a0b14", border: "1px solid #1a1530",
              borderRadius: "5px", padding: "8px 10px",
              color: "#d0c0f0", fontSize: "12px",
              fontFamily: "'JetBrains Mono', monospace",
            }}
          />
          <input
            type="text"
            value={filePrefix}
            onChange={e => setFilePrefix(e.target.value)}
            placeholder="File prefix"
            style={{
              width: "100%",
              background: "#0a0b14", border: "1px solid #1a1530",
              borderRadius: "5px", padding: "8px 10px",
              color: "#d0c0f0", fontSize: "12px",
              fontFamily: "'JetBrains Mono', monospace",
            }}
          />
        </div>

        {/* Save Status */}
        {lastSave && (
          <div style={{
            fontSize: "10px",
            fontFamily: "'JetBrains Mono', monospace",
            color: "#33ccaa", lineHeight: "1.5",
          }}>
            ✓ Saved {lastSave.count} language files<br />
            <span style={{ color: "#554466" }}>@ {lastSave.time}</span>
          </div>
        )}
      </div>

      {/* ── MAIN PANEL ── */}
      <div style={{ padding: "24px 28px", display: "flex", flexDirection: "column", gap: "20px", overflowY: "auto" }}>

        {/* ── SUMMARY ── */}
        {csvData && (
          <div style={{
            background: "#0d0e1a", border: "1px solid #1a1530", borderRadius: "10px", padding: "20px",
            display: "grid", gridTemplateColumns: "1fr 1fr 1fr 1fr", gap: "16px",
          }}>
            <div>
              <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: "9px", letterSpacing: "3px", color: "#554466", marginBottom: "6px" }}>
                SOURCE ROWS
              </div>
              <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: "22px", color: accent }}>
                {csvData.rows.length.toLocaleString()}
              </div>
            </div>
            <div>
              <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: "9px", letterSpacing: "3px", color: "#554466", marginBottom: "6px" }}>
                TARGET LANGUAGES
              </div>
              <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: "22px", color: "#f0a500" }}>
                {targetLanguages.length}
              </div>
            </div>
            <div>
              <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: "9px", letterSpacing: "3px", color: "#554466", marginBottom: "6px" }}>
                TOTAL API CALLS
              </div>
              <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: "22px", color: "#aa55ff" }}>
                {targetLanguages.length * Math.ceil(csvData.rows.length / batchSize)}
              </div>
            </div>
            <div>
              <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: "9px", letterSpacing: "3px", color: "#554466", marginBottom: "6px" }}>
                TOTAL OUTPUT ROWS
              </div>
              <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: "22px", color: "#33ccaa" }}>
                {(targetLanguages.length * csvData.rows.length).toLocaleString()}
              </div>
            </div>
          </div>
        )}

        {/* ── ACTION BAR ── */}
        <div style={{ display: "flex", gap: "12px", alignItems: "center" }}>
          {!running ? (
            <button
              className="ctrl-btn"
              onClick={startTranslation}
              disabled={!csvData || targetLanguages.length === 0}
              style={{
                background: `linear-gradient(135deg, ${accent}, ${accent}88)`,
                border: "none", borderRadius: "8px", padding: "12px 28px",
                color: "#fff", fontSize: "14px", fontFamily: "'Cormorant Garamond', serif",
                fontStyle: "italic", cursor: "pointer",
                boxShadow: `0 4px 20px ${accent}33`,
                opacity: (!csvData || targetLanguages.length === 0) ? 0.4 : 1,
              }}
            >
              🌍 Start Translation
            </button>
          ) : (
            <>
              <button className="ctrl-btn" onClick={pauseResume} style={{
                background: paused ? "#33ccaa22" : "#f0a50022",
                border: `1px solid ${paused ? "#33ccaa44" : "#f0a50044"}`,
                borderRadius: "8px", padding: "12px 20px",
                color: paused ? "#33ccaa" : "#f0a500",
                fontSize: "13px", fontFamily: "'JetBrains Mono', monospace",
                cursor: "pointer",
              }}>
                {paused ? "▶ RESUME" : "⏸ PAUSE"}
              </button>
              <button className="ctrl-btn" onClick={stop} style={{
                background: "#ff445522", border: "1px solid #ff445544",
                borderRadius: "8px", padding: "12px 20px",
                color: "#ff4455", fontSize: "13px", fontFamily: "'JetBrains Mono', monospace",
                cursor: "pointer",
              }}>
                ■ STOP
              </button>
            </>
          )}

          {totalTranslated > 0 && (
            <div style={{ marginLeft: "auto", display: "flex", gap: "8px", alignItems: "center" }}>
              <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: "11px", color: "#33ccaa" }}>
                {totalTranslated.toLocaleString()} translated
              </span>
              <button
                onClick={() => saveAllTranslations()}
                style={{
                  background: "#33ccaa22", border: "1px solid #33ccaa44", borderRadius: "6px",
                  padding: "8px 16px", cursor: "pointer",
                  color: "#33ccaa",
                  fontSize: "11px", fontFamily: "'JetBrains Mono', monospace",
                }}
              >
                💾 SAVE ALL FILES
              </button>
              {Object.keys(translatedData).map(lang => (
                <button
                  key={lang}
                  onClick={() => downloadCSV(lang)}
                  style={{
                    background: "transparent", border: "1px solid #1a1530", borderRadius: "6px",
                    padding: "8px 12px", cursor: "pointer",
                    color: "#665577",
                    fontSize: "11px", fontFamily: "'JetBrains Mono', monospace",
                  }}
                >
                  ⬇ {lang.toUpperCase()}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* ── PROGRESS BAR + ETA ── */}
        {jobs.length > 0 && (
          <div>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "6px", fontFamily: "'JetBrains Mono', monospace", fontSize: "10px", color: "#665577" }}>
              <span>{completedJobs.length} / {jobs.length} batches complete</span>
              <span style={{ color: failedJobs.length > 0 ? "#ff4455" : "#665577" }}>
                {failedJobs.length > 0 ? `${failedJobs.length} failed` : `${progress}%`}
              </span>
            </div>
            <div style={{ height: "4px", background: "#1a1530", borderRadius: "2px", overflow: "hidden", marginBottom: "8px" }}>
              <div style={{
                height: "100%", borderRadius: "2px",
                width: `${progress}%`,
                background: `linear-gradient(90deg, ${accent}, ${accent}88)`,
                transition: "width 0.4s ease",
                boxShadow: `0 0 8px ${accent}66`,
              }} />
            </div>
            {eta && (
              <div style={{
                display: "grid", gridTemplateColumns: "1fr 1fr 1fr 1fr", gap: "12px",
                background: "#0d0e1a", border: "1px solid #1a1530", borderRadius: "8px",
                padding: "12px 16px",
              }}>
                <div>
                  <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: "8px", letterSpacing: "2px", color: "#554466", marginBottom: "4px" }}>ELAPSED</div>
                  <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: "16px", color: accent }}>{formatTime(eta.elapsed)}</div>
                </div>
                <div>
                  <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: "8px", letterSpacing: "2px", color: "#554466", marginBottom: "4px" }}>ETA REMAINING</div>
                  <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: "16px", color: eta.remaining > 0 ? "#f0a500" : "#33ccaa" }}>{eta.remaining > 0 ? formatTime(eta.remaining) : "Done!"}</div>
                </div>
                <div>
                  <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: "8px", letterSpacing: "2px", color: "#554466", marginBottom: "4px" }}>AVG / BATCH</div>
                  <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: "16px", color: "#aa55ff" }}>{formatTime(eta.avgPerBatch)}</div>
                </div>
                <div>
                  <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: "8px", letterSpacing: "2px", color: "#554466", marginBottom: "4px" }}>PARALLELISM</div>
                  <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: "16px", color: "#33ccaa" }}>{targetLanguages.length} langs × {concurrentBatches} batches</div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ── TABS + OUTPUT ── */}
        <div style={{ background: "#0d0e1a", border: "1px solid #1a1530", borderRadius: "10px", overflow: "hidden", flex: 1 }}>
          <div style={{ display: "flex", borderBottom: "1px solid #1a1530", flexWrap: "wrap" }}>
            {[
              { id: "log", label: `Translation Log (${jobs.length})` },
              { id: "preview", label: `Preview (${totalTranslated})` },
              ...Object.keys(translatedData).map(lang => ({
                id: `lang-${lang}`,
                label: `${LANGUAGES.find(l => l.code === lang)?.flag || "🌐"} ${lang.toUpperCase()} (${translatedData[lang].length})`,
              })),
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => {
                  setActiveTab(tab.id);
                  if (tab.id.startsWith("lang-")) setPreviewLang(tab.id.replace("lang-", ""));
                }}
                style={{
                  background: activeTab === tab.id ? `rgba(14,165,233,0.08)` : "transparent",
                  border: "none",
                  borderBottom: activeTab === tab.id ? `2px solid ${accent}` : "2px solid transparent",
                  padding: "11px 18px", cursor: "pointer",
                  color: activeTab === tab.id ? "#e0d8ff" : "#554466",
                  fontSize: "10px", fontFamily: "'JetBrains Mono', monospace", letterSpacing: "2px",
                  transition: "all 0.15s",
                }}
              >
                {tab.label.toUpperCase()}
              </button>
            ))}
          </div>

          <div ref={logRef} style={{ padding: "16px", height: "400px", overflowY: "auto" }}>

            {/* LOG */}
            {activeTab === "log" && (
              <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                {jobs.length === 0 && (
                  <div style={{
                    color: "#443355", fontFamily: "'JetBrains Mono', monospace", fontSize: "12px",
                    textAlign: "center", marginTop: "80px", lineHeight: "2",
                  }}>
                    {!csvData
                      ? "Upload a CSV file to get started"
                      : targetLanguages.length === 0
                        ? "Select target languages and start translation"
                        : "Ready to start translation"}
                  </div>
                )}
                {jobs.map(job => {
                  const statusColor = job.status === "done" ? "#33ccaa" : job.status === "error" ? "#ff4455" : job.status === "running" ? accent : "#443355";
                  const icon = job.status === "done" ? "✓" : job.status === "error" ? "✗" : job.status === "running" ? "●" : "○";
                  return (
                    <div key={job.id} className="job-item" style={{
                      display: "flex", gap: "12px", alignItems: "center",
                      padding: "6px 10px", borderRadius: "5px",
                      background: job.status === "running" ? `rgba(14,165,233,0.05)` : "transparent",
                      border: `1px solid ${job.status === "running" ? accent + "22" : "transparent"}`,
                    }}>
                      <span style={{
                        fontFamily: "'JetBrains Mono', monospace", fontSize: "12px",
                        color: statusColor, minWidth: "12px",
                        animation: job.status === "running" ? "pulse 1s infinite" : "none",
                      }}>{icon}</span>
                      <span style={{ fontSize: "13px" }}>{job.langFlag}</span>
                      <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: "11px", color: "#887799", flex: 1 }}>
                        {job.langLabel} · batch {job.batchIndex + 1}/{job.totalBatches} · rows {job.startIdx + 1}–{job.endIdx}
                      </span>
                      {job.status === "done" && (
                        <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: "10px", color: "#33ccaa" }}>
                          +{job.translatedCount} rows
                        </span>
                      )}
                      {job.status === "error" && (
                        <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: "10px", color: "#ff4455" }}>
                          {job.error?.slice(0, 40)}
                        </span>
                      )}
                      {job.status === "running" && (
                        <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: "10px", color: accent }}>
                          translating...
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {/* PREVIEW — shows side-by-side original vs translation */}
            {activeTab === "preview" && (
              <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                {totalTranslated === 0 && (
                  <div style={{ color: "#443355", fontFamily: "'JetBrains Mono', monospace", fontSize: "12px", textAlign: "center", marginTop: "80px" }}>
                    Translated content will appear here
                  </div>
                )}
                {Object.entries(translatedData).map(([lang, rows]) => (
                  <div key={lang}>
                    <div style={{
                      fontFamily: "'JetBrains Mono', monospace", fontSize: "10px", letterSpacing: "3px",
                      color: accent, padding: "10px 0 6px", borderBottom: "1px solid #1a1530", marginBottom: "6px",
                    }}>
                      {LANGUAGES.find(l => l.code === lang)?.flag} {LANGUAGES.find(l => l.code === lang)?.label?.toUpperCase()} — {rows.length} ROWS
                    </div>
                    {rows.slice(0, 10).map((row, i) => (
                      <div key={i} style={{
                        display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px",
                        padding: "8px 10px", borderRadius: "5px", marginBottom: "4px",
                        background: "rgba(14,165,233,0.03)", border: "1px solid #1a153022",
                      }}>
                        <div>
                          <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: "9px", color: "#554466", marginBottom: "4px" }}>ORIGINAL</div>
                          <div style={{ fontSize: "12px", color: "#887799", lineHeight: "1.5" }}>
                            {csvData?.rows[i]?.[contentColumn] || "—"}
                          </div>
                        </div>
                        <div>
                          <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: "9px", color: accent, marginBottom: "4px" }}>
                            {lang.toUpperCase()}
                          </div>
                          <div style={{ fontSize: "12px", color: "#d0c0f0", lineHeight: "1.5" }}>
                            {row[contentColumn]}
                          </div>
                        </div>
                      </div>
                    ))}
                    {rows.length > 10 && (
                      <div style={{ textAlign: "center", fontFamily: "'JetBrains Mono', monospace", fontSize: "10px", color: "#443355", padding: "6px" }}>
                        Showing first 10 of {rows.length} rows
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}

            {/* LANGUAGE-SPECIFIC TABS */}
            {activeTab.startsWith("lang-") && previewLang && translatedData[previewLang] && (
              <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                {translatedData[previewLang].slice(0, 50).map((row, i) => (
                  <div key={i} style={{
                    display: "grid", gridTemplateColumns: "40px 1fr 1fr", gap: "10px",
                    padding: "8px 10px", borderRadius: "5px",
                    background: i % 2 === 0 ? "rgba(14,165,233,0.02)" : "transparent",
                  }}>
                    <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: "10px", color: "#443355", paddingTop: "2px" }}>
                      {String(i + 1).padStart(4, "0")}
                    </span>
                    <div style={{ fontSize: "12px", color: "#887799", lineHeight: "1.5" }}>
                      {csvData?.rows[i]?.[contentColumn] || "—"}
                    </div>
                    <div style={{ fontSize: "12px", color: "#d0c0f0", lineHeight: "1.5" }}>
                      {row[contentColumn]}
                    </div>
                  </div>
                ))}
                {translatedData[previewLang].length > 50 && (
                  <div style={{ textAlign: "center", fontFamily: "'JetBrains Mono', monospace", fontSize: "10px", color: "#443355" }}>
                    Showing first 50 of {translatedData[previewLang].length} rows
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
