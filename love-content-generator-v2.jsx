import { useState, useRef, useEffect } from "react";
import CSVTranslator from "./csv-translator.jsx";

// ─── DATA ────────────────────────────────────────────────────────────────────

const CATEGORIES = [
  { id: "romantic",      label: "Romantic",       emoji: "💕", target: 3000 },
  { id: "good_morning",  label: "Good Morning",   emoji: "☀️", target: 2000 },
  { id: "good_night",    label: "Good Night",     emoji: "🌙", target: 2000 },
  { id: "i_love_you",    label: "I Love You",     emoji: "❤️", target: 1500 },
  { id: "cute",          label: "Cute",           emoji: "🥰", target: 1500 },
  { id: "miss_you",      label: "Miss You",       emoji: "💔", target: 1500 },
  { id: "birthday",      label: "Birthday",       emoji: "🎂", target: 800  },
  { id: "flirty",        label: "Flirty",         emoji: "😏", target: 800  },
  { id: "long_distance", label: "Long Distance",  emoji: "✈️", target: 800  },
  { id: "anniversary",   label: "Anniversary",    emoji: "🥂", target: 500  },
  { id: "apology",       label: "Apology",        emoji: "🙏", target: 500  },
  { id: "thank_you",     label: "Thank You",      emoji: "🌹", target: 500  },
  { id: "deep",          label: "Deep",           emoji: "🌊", target: 500  },
  { id: "sad",           label: "Sad",            emoji: "😢", target: 500  },
  { id: "funny",         label: "Funny",          emoji: "😂", target: 500  },
  { id: "passionate",    label: "Passionate",     emoji: "🔥", target: 500  },
];

const MODELS = [
  {
    id: "deepseek-ai/deepseek-v3-0324",
    label: "DeepSeek V3",
    tag: "BEST QUALITY",
    desc: "Maximum creativity & uniqueness",
    color: "#f0a500",
    costPer1k: 0.02,
  },
  {
    id: "deepseek-ai/deepseek-r1",
    label: "DeepSeek R1",
    tag: "RECOMMENDED",
    desc: "Great quality, fast & efficient",
    color: "#aa55ff",
    costPer1k: 0.01,
  },
  {
    id: "meta/llama-3.3-70b-instruct",
    label: "Llama 3.3 70B",
    tag: "BULK / CHEAP",
    desc: "Fast, cheap, solid for free-tier",
    color: "#33ccaa",
    costPer1k: 0.003,
  },
];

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
];

const STYLE = {
  quote: {
    romantic:      "Timeless, poetic, no direct address. Like a line from a love letter found in an old book.",
    good_morning:  "Warm, hopeful imagery. Sun, light, new beginnings. Short and memorable.",
    good_night:    "Soft, tender, dreamy. Stars, moon, peace. Like a whisper.",
    i_love_you:    "Direct emotional truth. No clichés. Make the reader feel it deep.",
    cute:          "Adorable, sweet, gentle. Could make someone smile instantly.",
    miss_you:      "Ache of longing. Evocative without being dramatic.",
    birthday:      "Celebratory but heartfelt. About the person, not just the day.",
    flirty:        "Playful, teasing, clever. A raised eyebrow in word form.",
    long_distance: "Hopeful despite distance. Love that crosses miles.",
    anniversary:   "About time, growth, enduring love. Retrospective and forward-looking.",
    apology:       "Sincere, vulnerable, not overly dramatic.",
    thank_you:     "Gratitude that feels personal and specific.",
    deep:          "Philosophical, profound. About love as a concept or force.",
    sad:           "Honest heartbreak. Beautiful in its pain.",
    funny:         "Actually funny. Clever wordplay or relatable observation about love.",
    passionate:    "Intense desire. Tasteful but charged with emotion.",
  },
  message: {
    romantic:      "Personal, warm, like texting your partner. Conversational with 1-2 emojis.",
    good_morning:  "Cheerful, energizing. Makes them smile before coffee.",
    good_night:    "Cozy, loving. Perfect last message before sleep.",
    i_love_you:    "Direct, heartfelt, personal. Not generic at all.",
    cute:          "Sweet and charming. Makes them go 'aww'.",
    miss_you:      "Genuine longing. Specific and personal feeling.",
    birthday:      "Celebratory and warm. Include wishes for their day.",
    flirty:        "Playful and teasing. Light and fun, not over the top.",
    long_distance: "Closing the emotional distance. Hopeful and connected.",
    anniversary:   "Reflective and celebratory. Mention the journey together.",
    apology:       "Genuine sorry. Takes responsibility without excuses.",
    thank_you:     "Specific gratitude. For who they are, not just what they do.",
    deep:          "Thoughtful and meaningful. Sparks reflection.",
    sad:           "Honest emotion. Comforting but real.",
    funny:         "Actually makes them laugh. Relatable couple humor.",
    passionate:    "Intense and romantic. Direct about desire and attraction.",
  },
};

const EXAMPLES = {
  quote: {
    romantic:      ["You are my today and all of my tomorrows", "In a sea of people, my eyes will always search for you"],
    good_morning:  ["Every morning with you is a blessing", "You are the reason I wake up smiling"],
    good_night:    ["Sleep tight, you are my sweetest dream", "Goodnight to the one who made today worth living"],
    i_love_you:    ["Loving you was never a choice, it was a necessity", "Every heartbeat is a quiet 'I love you'"],
    cute:          ["You make ordinary moments extraordinary", "My favorite adventure is you"],
    miss_you:      ["Distance means so little when someone means so much", "My heart speaks your name in every silence"],
    birthday:      ["Another year of you — the world's greatest gift", "Years only make you more wonderful"],
    flirty:        ["Is it hot in here or is it just your smile?", "Consider this a formal warning: you're too attractive"],
    long_distance: ["Miles between us, heartbeats in sync", "Far from your arms, never far from my heart"],
    anniversary:   ["A year ago I chose you. I'd choose you again every day", "Time doesn't age what we have — it only deepens it"],
    apology:       ["My pride isn't worth your hurt — I'm sorry", "I'd rather be wrong in your arms than right without you"],
    thank_you:     ["You show me what love looks like every single day", "Because of you, I believe in kindness"],
    deep:          ["Love is not something you find — it's something you build", "Real love doesn't complete you — it expands you"],
    sad:           ["Some loves leave a mark that never fully fades", "I still reach for you in the space where you used to be"],
    funny:         ["You're the WiFi password I'll never forget", "My heart has bad taste — it chose you immediately"],
    passionate:    ["You are the fire I willingly walk into", "Desire has a name, and it sounds like yours"],
  },
  message: {
    romantic:      ["I was thinking about you just now and had to tell you — you're amazing 💕"],
    good_morning:  ["Good morning beautiful! You're the first thought on my mind today ☀️💕"],
    good_night:    ["Goodnight love! Sweet dreams — I hope I'm in them 🌙💕"],
    i_love_you:    ["Just three words that never get old: I love you ❤️"],
    cute:          ["Warning: being this adorable should be illegal. You're under arrest 😂💕"],
    miss_you:      ["Everything reminds me of you today. It's kind of wonderful and kind of painful 😭💕"],
    birthday:      ["Happy birthday to my absolute favorite human! You deserve ALL the good things today 🎂🎉"],
    flirty:        ["Hey, just wanted to remind you that you're dangerously attractive. Carry on 🔥"],
    long_distance: ["Counting down the days until I can hold you again. Miss you like crazy 🥺"],
    anniversary:   ["One year of us! And I'd sign up for a hundred more without hesitation 🥂❤️"],
    apology:       ["I messed up and I hate that I hurt you. Can we fix this? 🙏"],
    thank_you:     ["I don't say it enough — thank you for everything you are ❤️"],
    deep:          ["You make me want to be better. Not for you, but because of you 💭❤️"],
    sad:           ["I'm not okay today and I just miss you more than I can explain 💔"],
    funny:         ["Officially reporting that you've ruined all other humans for me. Thanks a lot 😂❤️"],
    passionate:    ["I think about you in ways that should probably stay between us 🔥"],
  },
};

function buildPrompt(category, contentType, quantity, isPremium, batchIndex = 0, language = "en") {
  const styleGuide = STYLE[contentType][category];
  const exList = (EXAMPLES[contentType][category] || []).map((e, i) => `${i + 1}. "${e}"`).join("\n");
  const premiumNote = isPremium
    ? "PREMIUM tier — push further. More poetic, more unique, more memorable. Avoid anything generic."
    : "FREE tier — high quality but broadly accessible.";
  const batchNote = batchIndex > 0 ? `\nThis is batch #${batchIndex + 1}. Generate COMPLETELY DIFFERENT content from previous batches. No repeated phrases, angles, or structures.` : "";
  const langName = LANGUAGES.find(l => l.code === language)?.label || language;
  const langNote = language !== "en"
    ? `\nLANGUAGE: Write ALL content in ${langName}. Do not use English unless it is a loanword commonly used in ${langName}.`
    : "";

  return `You are generating high-quality content for a love & relationship mobile app database.

TASK: Generate exactly ${quantity} unique ${contentType}s for the "${category}" category.${batchNote}${langNote}

CONTENT TYPE: ${contentType.toUpperCase()}
${contentType === "quote"
  ? "• 5–18 words max\n• Timeless, no emojis\n• Poetic and quotable\n• Vary sentence structures"
  : "• 15–60 words\n• Conversational, like texting\n• 1–2 relevant emojis\n• Warm and direct"}

STYLE FOR ${category.toUpperCase()}: ${styleGuide}

QUALITY RULES:
• Zero clichés — no "you complete me", "better half", "soulmate" overuse
• Every item must have a UNIQUE angle, image, or structure
• Don't start more than 2 items with the same word
• ${premiumNote}
• Write for real humans, not greeting cards
• Vary emotional intensity across the batch

QUALITY EXAMPLES (in English for reference — your output must be in ${langName}):
${exList}

OUTPUT: Return ONLY a valid JSON array. No markdown fences, no explanation, no extra text.
Schema per object: { "content": "...", "content_type": "${contentType}", "category": "${category}", "language": "${language}", "is_premium": ${isPremium} }

Generate ${quantity} items:`;
}

// ─── MAIN COMPONENT ──────────────────────────────────────────────────────────

const API_KEY = import.meta.env.VITE_NVIDIA_API_KEY_1;
const MODEL   = "deepseek-ai/deepseek-v3.2";

export default function App() {
  // Config
  const [selectedCats, setSelectedCats] = useState(["romantic"]);
  const [contentTypes, setContentTypes] = useState(["quote", "message"]);
  const [selectedLanguages, setSelectedLanguages] = useState(["en"]);
  const [batchSize, setBatchSize] = useState(20);
  const [totalTarget, setTotalTarget] = useState(100);
  const [isPremium, setIsPremium] = useState(false);
  const [autoSave, setAutoSave] = useState(false);
  const [filePrefix, setFilePrefix] = useState("Amour-content");
  const [saveFolder, setSaveFolder] = useState("generated");
  const [lastSave, setLastSave] = useState(null);

  // App mode
  const [appMode, setAppMode] = useState("generator"); // "generator" | "translator"

  // State
  const [running, setRunning] = useState(false);
  const [paused, setPaused] = useState(false);
  const [jobs, setJobs] = useState([]); // { cat, type, batchIndex, status, items, error }
  const [allItems, setAllItems] = useState([]);
  const [activeTab, setActiveTab] = useState("live");
  const [copied, setCopied] = useState(false);
  const pauseRef = useRef(false);
  const stopRef = useRef(false);
  const logRef = useRef(null);

  const totalBatches = selectedCats.length * contentTypes.length * selectedLanguages.length * Math.ceil(totalTarget / batchSize);
  const estimatedCost = ((totalBatches * batchSize * 50 / 1000) * 0.02).toFixed(2);
  const completedJobs = jobs.filter(j => j.status === "done");
  const failedJobs = jobs.filter(j => j.status === "error");
  const runningJob = jobs.find(j => j.status === "running");
  const progress = jobs.length > 0 ? Math.round((completedJobs.length / jobs.length) * 100) : 0;

  useEffect(() => {
    if (logRef.current) logRef.current.scrollTop = logRef.current.scrollHeight;
  }, [jobs]);

  function toggleCat(id) {
    setSelectedCats(prev => prev.includes(id) ? prev.filter(c => c !== id) : [...prev, id]);
  }
  function toggleType(t) {
    setContentTypes(prev => prev.includes(t) ? prev.filter(x => x !== t) : [...prev, t]);
  }
  function toggleLang(code) {
    setSelectedLanguages(prev => prev.includes(code) ? prev.filter(l => l !== code) : [...prev, code]);
  }

  async function callAPI(prompt) {
    const res = await fetch("/nvidia-api/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${API_KEY}`,
      },
      body: JSON.stringify({
        model: MODEL,
        max_tokens: 8192,
        temperature: 1,
        top_p: 0.95,
        messages: [
          { role: "system", content: "You are a creative writing assistant. Always respond with valid JSON only. No markdown, no explanation." },
          { role: "user", content: prompt },
        ],
      }),
    });
    const data = await res.json();
    if (data.error) throw new Error(data.error.message);
    const text = data.choices?.[0]?.message?.content || "";
    // Strip markdown fences and any reasoning/preamble before the JSON array
    const stripped = text.replace(/```json|```/g, "").trim();
    const start = stripped.indexOf("[");
    const end = stripped.lastIndexOf("]");
    if (start === -1 || end === -1) throw new Error("No JSON array found in response:\n" + stripped.slice(0, 300));
    const clean = stripped.slice(start, end + 1);
    return JSON.parse(clean);
  }

  async function startGeneration() {
    stopRef.current = false;
    pauseRef.current = false;
    setPaused(false);
    setAllItems([]);

    // Build job queue
    const queue = [];
    for (const cat of selectedCats) {
      for (const type of contentTypes) {
        for (const lang of selectedLanguages) {
          const numBatches = Math.ceil(totalTarget / batchSize);
          for (let b = 0; b < numBatches; b++) {
            const qty = b === numBatches - 1 ? (totalTarget % batchSize || batchSize) : batchSize;
            queue.push({ id: `${cat}-${type}-${lang}-${b}`, cat, type, lang, batchIndex: b, qty, status: "pending", items: [], error: null });
          }
        }
      }
    }

    setJobs(queue);
    setRunning(true);
    setActiveTab("live");

    const accumulated = [];

    for (let i = 0; i < queue.length; i++) {
      if (stopRef.current) break;

      // Wait while paused
      while (pauseRef.current) {
        await new Promise(r => setTimeout(r, 300));
        if (stopRef.current) break;
      }
      if (stopRef.current) break;

      const job = queue[i];

      // Mark running
      setJobs(prev => prev.map(j => j.id === job.id ? { ...j, status: "running" } : j));

      try {
        const prompt = buildPrompt(job.cat, job.type, job.qty, isPremium, job.batchIndex, job.lang);
        const items = await callAPI(prompt);

        accumulated.push(...items);
        setAllItems([...accumulated]);

        // Auto-save after each batch if enabled
        if (autoSave) {
          await saveFiles([...accumulated]);
        }

        setJobs(prev => prev.map(j => j.id === job.id ? { ...j, status: "done", items } : j));
      } catch (err) {
        setJobs(prev => prev.map(j => j.id === job.id ? { ...j, status: "error", error: err.message } : j));
        // continue on error
      }

      // Small delay between calls to be respectful
      await new Promise(r => setTimeout(r, 800));
    }

    // Final save if auto-save wasn't on (manual trigger at end)
    if (!autoSave && accumulated.length > 0) {
      // Don't auto-save if auto-save is off - user can manually save
    }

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

  function toSQL(items) {
    if (!items.length) return "-- No items generated yet";
    const rows = items.map(item => {
      const c = (item.content || "").replace(/'/g, "''");
      return `  ('${c}', '${item.content_type}', '${item.category}', '${item.language}', ${item.is_premium})`;
    });
    return `INSERT INTO love_content (content, content_type, category, language, is_premium)\nVALUES\n${rows.join(",\n")};`;
  }

  function copyOut(text) {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  function saveFiles(items, prefix = filePrefix) {
    if (items.length === 0) return Promise.resolve();
    return fetch("/api/save-files", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ prefix, items, folder: saveFolder }),
    })
      .then(res => res.json())
      .then(data => {
        if (data.success) {
          setLastSave({ count: data.count, time: new Date().toLocaleTimeString() });
        }
        return data;
      })
      .catch(err => console.error("Save error:", err));
  }

  // ── RENDER ────────────────────────────────────────────────────────────────

  const accent = "#aa55ff";

  return (
    <div style={{
      minHeight: "100vh",
      background: "#07080f",
      color: "#ddd8f0",
      fontFamily: "'Palatino Linotype', 'Book Antiqua', Palatino, serif",
    }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,300;0,400;0,600;1,300;1,400&family=JetBrains+Mono:wght@300;400;500&display=swap');
        * { box-sizing: border-box; }
        ::-webkit-scrollbar { width: 4px; }
        ::-webkit-scrollbar-track { background: #0a0b14; }
        ::-webkit-scrollbar-thumb { background: #2a1a4a; border-radius: 2px; }
        .cat-btn:hover { border-color: rgba(255,255,255,0.2) !important; color: #e0d8f8 !important; }
        .ctrl-btn:hover { opacity: 0.85; }
        @keyframes pulse { 0%,100%{opacity:1} 50%{opacity:0.4} }
        @keyframes slideIn { from{opacity:0;transform:translateY(6px)} to{opacity:1;transform:translateY(0)} }
        .job-item { animation: slideIn 0.3s ease; }
      `}</style>

      {/* ── HEADER ── */}
      <div style={{
        background: "linear-gradient(90deg, #0d0a1a 0%, #0a0d1a 100%)",
        borderBottom: "1px solid #1a1530",
        padding: "20px 32px",
        display: "flex", alignItems: "center", justifyContent: "space-between",
      }}>
        <div>
          <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: "10px", letterSpacing: "4px", color: accent, marginBottom: "4px" }}>
            LOVE CONTENT STUDIO v2 · NVIDIA
          </div>
          <h1 style={{ margin: 0, fontFamily: "'Cormorant Garamond', serif", fontSize: "26px", fontWeight: 300, color: "#f0eaff" }}>
            {appMode === "generator" ? <span>Bulk <em>Generation</em> Engine</span> : <span>CSV <em>Translator</em></span>}
          </h1>
        </div>
        <div style={{ display: "flex", gap: "12px", alignItems: "center" }}>
          {/* Mode Switcher */}
          <div style={{
            display: "flex", gap: "2px",
            background: "#0a0b14", border: "1px solid #1a1530", borderRadius: "8px", padding: "3px",
          }}>
            <button onClick={() => setAppMode("generator")} style={{
              background: appMode === "generator" ? `rgba(170,85,255,0.15)` : "transparent",
              border: "none", borderRadius: "6px", padding: "8px 16px", cursor: "pointer",
              color: appMode === "generator" ? "#e0d8ff" : "#554466",
              fontSize: "11px", fontFamily: "'JetBrains Mono', monospace", letterSpacing: "1px",
              transition: "all 0.15s",
            }}>✨ GENERATOR</button>
            <button onClick={() => setAppMode("translator")} style={{
              background: appMode === "translator" ? `rgba(14,165,233,0.15)` : "transparent",
              border: "none", borderRadius: "6px", padding: "8px 16px", cursor: "pointer",
              color: appMode === "translator" ? "#7dd3fc" : "#554466",
              fontSize: "11px", fontFamily: "'JetBrains Mono', monospace", letterSpacing: "1px",
              transition: "all 0.15s",
            }}>🌍 TRANSLATOR</button>
          </div>
          {appMode === "generator" && (
            <div style={{ display: "flex", gap: "20px", fontFamily: "'JetBrains Mono', monospace", fontSize: "11px" }}>
              <div style={{ textAlign: "center" }}>
                <div style={{ color: accent, fontSize: "20px", fontWeight: 500 }}>{allItems.length.toLocaleString()}</div>
                <div style={{ color: "#554466" }}>GENERATED</div>
              </div>
              <div style={{ textAlign: "center" }}>
                <div style={{ color: "#33ccaa", fontSize: "20px", fontWeight: 500 }}>{completedJobs.length}</div>
                <div style={{ color: "#554466" }}>BATCHES DONE</div>
              </div>
              <div style={{ textAlign: "center" }}>
                <div style={{ color: "#f0a500", fontSize: "20px", fontWeight: 500 }}>${estimatedCost}</div>
                <div style={{ color: "#554466" }}>EST. COST</div>
              </div>
            </div>
          )}
        </div>
      </div>

      {appMode === "translator" ? (
        <CSVTranslator />
      ) : (
      <div style={{ display: "grid", gridTemplateColumns: "280px 1fr", minHeight: "calc(100vh - 80px)" }}>

        {/* ── LEFT SIDEBAR ── */}
        <div style={{
          background: "#090a14",
          borderRight: "1px solid #131524",
          padding: "24px 18px",
          overflowY: "auto",
          display: "flex", flexDirection: "column", gap: "24px",
        }}>

          {/* Categories */}
          <div>
            <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: "9px", letterSpacing: "3px", color: "#554466", marginBottom: "10px", display: "flex", justifyContent: "space-between" }}>
              <span>CATEGORIES</span>
              <span style={{ color: accent }}>{selectedCats.length} selected</span>
            </div>
            <div style={{ display: "flex", gap: "6px", marginBottom: "8px" }}>
              <button onClick={() => setSelectedCats(CATEGORIES.map(c => c.id))} style={{ flex: 1, background: "transparent", border: "1px solid #1a1530", borderRadius: "5px", padding: "4px", fontSize: "10px", fontFamily: "'JetBrains Mono', monospace", color: "#665577", cursor: "pointer" }}>ALL</button>
              <button onClick={() => setSelectedCats([])} style={{ flex: 1, background: "transparent", border: "1px solid #1a1530", borderRadius: "5px", padding: "4px", fontSize: "10px", fontFamily: "'JetBrains Mono', monospace", color: "#665577", cursor: "pointer" }}>NONE</button>
            </div>
            {CATEGORIES.map(cat => (
              <button key={cat.id} className="cat-btn" onClick={() => toggleCat(cat.id)} style={{
                display: "flex", alignItems: "center", gap: "8px", width: "100%", marginBottom: "3px",
                background: selectedCats.includes(cat.id) ? "rgba(180,80,220,0.08)" : "transparent",
                border: `1px solid ${selectedCats.includes(cat.id) ? "#6633aa44" : "transparent"}`,
                borderRadius: "5px", padding: "6px 10px", cursor: "pointer",
                color: selectedCats.includes(cat.id) ? "#d0c0f0" : "#665577",
                fontSize: "12px", textAlign: "left", transition: "all 0.12s",
              }}>
                <span style={{ fontSize: "13px" }}>{cat.emoji}</span>
                <span style={{ flex: 1 }}>{cat.label}</span>
                <span style={{ fontSize: "9px", fontFamily: "'JetBrains Mono', monospace", color: "#443355" }}>{cat.target.toLocaleString()}</span>
              </button>
            ))}
          </div>

          {/* Content Types */}
          <div>
            <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: "9px", letterSpacing: "3px", color: "#554466", marginBottom: "10px" }}>CONTENT TYPE</div>
            {["quote", "message"].map(t => (
              <button key={t} onClick={() => toggleType(t)} style={{
                display: "flex", alignItems: "center", gap: "10px", width: "100%", marginBottom: "6px",
                background: contentTypes.includes(t) ? "rgba(180,80,220,0.08)" : "transparent",
                border: `1px solid ${contentTypes.includes(t) ? "#6633aa44" : "#1a1530"}`,
                borderRadius: "7px", padding: "10px 12px", cursor: "pointer",
                color: contentTypes.includes(t) ? "#d0c0f0" : "#665577",
                fontSize: "13px", textAlign: "left", transition: "all 0.15s",
              }}>
                <span>{t === "quote" ? "📜" : "💬"}</span>
                <span style={{ textTransform: "capitalize" }}>{t}</span>
                {contentTypes.includes(t) && <span style={{ marginLeft: "auto", color: accent, fontSize: "12px" }}>✓</span>}
              </button>
            ))}
          </div>

          {/* Languages */}
          <div>
            <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: "9px", letterSpacing: "3px", color: "#554466", marginBottom: "10px", display: "flex", justifyContent: "space-between" }}>
              <span>LANGUAGES</span>
              <span style={{ color: accent }}>{selectedLanguages.length} selected</span>
            </div>
            <div style={{ display: "flex", gap: "6px", marginBottom: "8px" }}>
              <button onClick={() => setSelectedLanguages(LANGUAGES.map(l => l.code))} style={{ flex: 1, background: "transparent", border: "1px solid #1a1530", borderRadius: "5px", padding: "4px", fontSize: "10px", fontFamily: "'JetBrains Mono', monospace", color: "#665577", cursor: "pointer" }}>ALL</button>
              <button onClick={() => setSelectedLanguages(["en"])} style={{ flex: 1, background: "transparent", border: "1px solid #1a1530", borderRadius: "5px", padding: "4px", fontSize: "10px", fontFamily: "'JetBrains Mono', monospace", color: "#665577", cursor: "pointer" }}>EN ONLY</button>
            </div>
            {LANGUAGES.map(lang => (
              <button key={lang.code} className="cat-btn" onClick={() => toggleLang(lang.code)} style={{
                display: "flex", alignItems: "center", gap: "8px", width: "100%", marginBottom: "3px",
                background: selectedLanguages.includes(lang.code) ? "rgba(180,80,220,0.08)" : "transparent",
                border: `1px solid ${selectedLanguages.includes(lang.code) ? "#6633aa44" : "transparent"}`,
                borderRadius: "5px", padding: "6px 10px", cursor: "pointer",
                color: selectedLanguages.includes(lang.code) ? "#d0c0f0" : "#665577",
                fontSize: "12px", textAlign: "left", transition: "all 0.12s",
              }}>
                <span style={{ fontSize: "13px" }}>{lang.flag}</span>
                <span style={{ flex: 1 }}>{lang.label}</span>
                <span style={{ fontSize: "9px", fontFamily: "'JetBrains Mono', monospace", color: "#443355" }}>{lang.code}</span>
              </button>
            ))}
          </div>

          {/* Tier */}
          <div>
            <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: "9px", letterSpacing: "3px", color: "#554466", marginBottom: "10px" }}>TIER</div>
            {[false, true].map(p => (
              <button key={String(p)} onClick={() => setIsPremium(p)} style={{
                display: "flex", alignItems: "center", gap: "10px", width: "100%", marginBottom: "6px",
                background: isPremium === p ? "rgba(180,80,220,0.08)" : "transparent",
                border: `1px solid ${isPremium === p ? "#6633aa44" : "#1a1530"}`,
                borderRadius: "7px", padding: "10px 12px", cursor: "pointer",
                color: isPremium === p ? "#d0c0f0" : "#665577",
                fontSize: "13px", textAlign: "left", transition: "all 0.15s",
              }}>
                {p ? "⭐ Premium" : "🆓 Free Tier"}
                {isPremium === p && <span style={{ marginLeft: "auto", color: accent, fontSize: "12px" }}>✓</span>}
              </button>
            ))}
          </div>

          {/* Auto-Save */}
          <div>
            <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: "9px", letterSpacing: "3px", color: "#554466", marginBottom: "10px" }}>AUTO-SAVE FILES</div>
            <button onClick={() => setAutoSave(!autoSave)} style={{
              display: "flex", alignItems: "center", gap: "10px", width: "100%", marginBottom: "6px",
              background: autoSave ? "rgba(51,204,170,0.08)" : "transparent",
              border: `1px solid ${autoSave ? "#33ccaa44" : "#1a1530"}`,
              borderRadius: "7px", padding: "10px 12px", cursor: "pointer",
              color: autoSave ? "#33ccaa" : "#665577",
              fontSize: "13px", textAlign: "left", transition: "all 0.15s",
            }}>
              {autoSave ? "💾 Auto-Save ON" : "📁 Auto-Save OFF"}
              {autoSave && <span style={{ marginLeft: "auto", color: "#33ccaa", fontSize: "12px" }}>✓</span>}
            </button>
            {autoSave && (
              <div style={{ fontSize: "9px", color: "#554466", marginBottom: "6px", fontFamily: "'JetBrains Mono', monospace" }}>
                Saves .json, .sql, .csv after each batch
              </div>
            )}
            {autoSave && (
              <>
                <input
                  type="text"
                  value={saveFolder}
                  onChange={(e) => setSaveFolder(e.target.value)}
                  placeholder="Folder name"
                  style={{
                    width: "100%",
                    background: "#0a0b14", border: "1px solid #1a1530",
                    borderRadius: "5px", padding: "8px 10px",
                    color: "#d0c0f0", fontSize: "12px",
                    fontFamily: "'JetBrains Mono', monospace",
                  }}
                />
                <input
                  type="text"
                  value={filePrefix}
                  onChange={(e) => setFilePrefix(e.target.value)}
                  placeholder="File prefix"
                  style={{
                    width: "100%", marginTop: "6px",
                    background: "#0a0b14", border: "1px solid #1a1530",
                    borderRadius: "5px", padding: "8px 10px",
                    color: "#d0c0f0", fontSize: "12px",
                    fontFamily: "'JetBrains Mono', monospace",
                  }}
                />
                {lastSave && (
                  <div style={{
                    marginTop: "8px", fontSize: "10px",
                    fontFamily: "'JetBrains Mono', monospace",
                    color: "#33ccaa",
                    lineHeight: "1.5",
                  }}>
                    ✓ {lastSave.count} items saved<br/>
                    <span style={{ color: "#554466" }}>@ {lastSave.time}</span>
                  </div>
                )}
              </>
            )}
          </div>
        </div>

        {/* ── MAIN PANEL ── */}
        <div style={{ padding: "24px 28px", display: "flex", flexDirection: "column", gap: "20px", overflowY: "auto" }}>

          {/* ── BATCH CONFIG ── */}
          <div style={{
            background: "#0d0e1a", border: "1px solid #1a1530", borderRadius: "10px", padding: "20px",
            display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "16px",
          }}>
            <div>
              <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: "9px", letterSpacing: "3px", color: "#554466", marginBottom: "10px" }}>
                ITEMS PER CATEGORY
              </div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
                {[20, 50, 100, 200, 500].map(n => (
                  <button key={n} onClick={() => setTotalTarget(n)} style={{
                    background: totalTarget === n ? `rgba(${hexToRgb(accent)},0.15)` : "transparent",
                    border: `1px solid ${totalTarget === n ? accent + "55" : "#1a1530"}`,
                    borderRadius: "5px", padding: "5px 10px", cursor: "pointer",
                    color: totalTarget === n ? "#f0eaff" : "#665577",
                    fontSize: "12px", fontFamily: "'JetBrains Mono', monospace",
                    transition: "all 0.12s",
                  }}>{n}</button>
                ))}
              </div>
            </div>
            <div>
              <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: "9px", letterSpacing: "3px", color: "#554466", marginBottom: "10px" }}>
                BATCH SIZE (per API call)
              </div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
                {[10, 20, 30].map(n => (
                  <button key={n} onClick={() => setBatchSize(n)} style={{
                    background: batchSize === n ? `rgba(${hexToRgb(accent)},0.15)` : "transparent",
                    border: `1px solid ${batchSize === n ? accent + "55" : "#1a1530"}`,
                    borderRadius: "5px", padding: "5px 10px", cursor: "pointer",
                    color: batchSize === n ? "#f0eaff" : "#665577",
                    fontSize: "12px", fontFamily: "'JetBrains Mono', monospace",
                    transition: "all 0.12s",
                  }}>{n}</button>
                ))}
              </div>
            </div>
            <div>
              <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: "9px", letterSpacing: "3px", color: "#554466", marginBottom: "10px" }}>
                QUEUE SUMMARY
              </div>
              <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: "12px", color: "#887799", lineHeight: "1.8" }}>
                <div>{selectedCats.length} cats × {contentTypes.length} types × {selectedLanguages.length} langs = <span style={{ color: accent }}>{selectedCats.length * contentTypes.length * selectedLanguages.length * totalTarget} items</span></div>
                <div>{totalBatches} API calls · ~${estimatedCost} est.</div>
              </div>
            </div>
          </div>

          {/* ── ACTION BAR ── */}
          <div style={{ display: "flex", gap: "12px", alignItems: "center" }}>
            {!running ? (
              <button className="ctrl-btn" onClick={startGeneration} disabled={selectedCats.length === 0 || contentTypes.length === 0 || selectedLanguages.length === 0} style={{
                background: `linear-gradient(135deg, ${accent}, ${accent}88)`,
                border: "none", borderRadius: "8px", padding: "12px 28px",
                color: "#fff", fontSize: "14px", fontFamily: "'Cormorant Garamond', serif",
                fontStyle: "italic", cursor: "pointer",
                boxShadow: `0 4px 20px ${accent}33`,
                opacity: (selectedCats.length === 0 || selectedLanguages.length === 0) ? 0.4 : 1,
              }}>
                ✨ Start Bulk Generation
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

            {allItems.length > 0 && (
              <div style={{ marginLeft: "auto", display: "flex", gap: "8px" }}>
                <button onClick={() => saveFiles(allItems)} style={{
                  background: "#33ccaa22", border: "1px solid #33ccaa44", borderRadius: "6px",
                  padding: "8px 16px", cursor: "pointer",
                  color: "#33ccaa",
                  fontSize: "11px", fontFamily: "'JetBrains Mono', monospace",
                  transition: "all 0.15s",
                }}>
                  💾 SAVE FILES
                </button>
                {["json", "sql"].map(fmt => (
                  <button key={fmt} onClick={() => copyOut(fmt === "sql" ? toSQL(allItems) : JSON.stringify(allItems, null, 2))} style={{
                    background: "transparent", border: "1px solid #1a1530", borderRadius: "6px",
                    padding: "8px 16px", cursor: "pointer",
                    color: copied ? "#33ccaa" : "#665577",
                    fontSize: "11px", fontFamily: "'JetBrains Mono', monospace",
                    transition: "all 0.15s",
                  }}>
                    {copied ? "✓ COPIED" : `COPY ${fmt.toUpperCase()}`}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* ── PROGRESS BAR ── */}
          {jobs.length > 0 && (
            <div>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "6px", fontFamily: "'JetBrains Mono', monospace", fontSize: "10px", color: "#665577" }}>
                <span>{completedJobs.length} / {jobs.length} batches complete</span>
                <span style={{ color: failedJobs.length > 0 ? "#ff4455" : "#665577" }}>
                  {failedJobs.length > 0 ? `${failedJobs.length} failed` : `${progress}%`}
                </span>
              </div>
              <div style={{ height: "4px", background: "#1a1530", borderRadius: "2px", overflow: "hidden" }}>
                <div style={{
                  height: "100%", borderRadius: "2px",
                  width: `${progress}%`,
                  background: `linear-gradient(90deg, ${accent}, ${accent}88)`,
                  transition: "width 0.4s ease",
                  boxShadow: `0 0 8px ${accent}66`,
                }} />
              </div>
            </div>
          )}

          {/* ── TABS + OUTPUT ── */}
          <div style={{ background: "#0d0e1a", border: "1px solid #1a1530", borderRadius: "10px", overflow: "hidden", flex: 1 }}>
            <div style={{ display: "flex", borderBottom: "1px solid #1a1530" }}>
              {[
                { id: "live", label: `Live Log (${jobs.length})` },
                { id: "preview", label: `Preview (${allItems.length})` },
                { id: "sql", label: "SQL" },
                { id: "json", label: "JSON" },
              ].map(tab => (
                <button key={tab.id} onClick={() => setActiveTab(tab.id)} style={{
                  background: activeTab === tab.id ? `rgba(${hexToRgb(accent)},0.08)` : "transparent",
                  border: "none",
                  borderBottom: activeTab === tab.id ? `2px solid ${accent}` : "2px solid transparent",
                  padding: "11px 18px", cursor: "pointer",
                  color: activeTab === tab.id ? "#e0d8ff" : "#554466",
                  fontSize: "10px", fontFamily: "'JetBrains Mono', monospace", letterSpacing: "2px",
                  transition: "all 0.15s",
                }}>
                  {tab.label.toUpperCase()}
                </button>
              ))}
            </div>

            <div ref={logRef} style={{ padding: "16px", height: "400px", overflowY: "auto" }}>

              {/* LIVE LOG */}
              {activeTab === "live" && (
                <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                  {jobs.length === 0 && (
                    <div style={{ color: "#443355", fontFamily: "'JetBrains Mono', monospace", fontSize: "12px", textAlign: "center", marginTop: "80px" }}>
                      Configure settings and start generation to see live progress
                    </div>
                  )}
                  {jobs.map((job, i) => {
                    const cat = CATEGORIES.find(c => c.id === job.cat);
                    const statusColor = job.status === "done" ? "#33ccaa" : job.status === "error" ? "#ff4455" : job.status === "running" ? accent : "#443355";
                    const icon = job.status === "done" ? "✓" : job.status === "error" ? "✗" : job.status === "running" ? "●" : "○";
                    return (
                      <div key={job.id} className="job-item" style={{
                        display: "flex", gap: "12px", alignItems: "center",
                        padding: "6px 10px", borderRadius: "5px",
                        background: job.status === "running" ? `rgba(${hexToRgb(accent)},0.05)` : "transparent",
                        border: `1px solid ${job.status === "running" ? accent + "22" : "transparent"}`,
                      }}>
                        <span style={{
                          fontFamily: "'JetBrains Mono', monospace", fontSize: "12px",
                          color: statusColor, minWidth: "12px",
                          animation: job.status === "running" ? "pulse 1s infinite" : "none",
                        }}>{icon}</span>
                        <span style={{ fontSize: "13px" }}>{cat?.emoji}</span>
                        <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: "11px", color: "#887799", flex: 1 }}>
                          {job.cat} · {job.type} · {job.lang} · batch {job.batchIndex + 1}
                        </span>
                        {job.status === "done" && (
                          <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: "10px", color: "#33ccaa" }}>
                            +{job.items.length} items
                          </span>
                        )}
                        {job.status === "error" && (
                          <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: "10px", color: "#ff4455" }}>
                            {job.error?.slice(0, 40)}
                          </span>
                        )}
                        {job.status === "running" && (
                          <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: "10px", color: accent }}>
                            generating...
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              {/* PREVIEW */}
              {activeTab === "preview" && (
                <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                  {allItems.length === 0 && (
                    <div style={{ color: "#443355", fontFamily: "'JetBrains Mono', monospace", fontSize: "12px", textAlign: "center", marginTop: "80px" }}>
                      Generated items will appear here
                    </div>
                  )}
                  {allItems.slice(-50).map((item, i) => (
                    <div key={i} style={{
                      background: "rgba(180,80,220,0.04)", border: "1px solid #1e1535",
                      borderRadius: "7px", padding: "12px 14px",
                      display: "flex", gap: "12px",
                    }}>
                      <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: "10px", color: "#443355", minWidth: "28px", paddingTop: "2px" }}>
                        {String(allItems.length - 50 + i + 1).padStart(4, "0")}
                      </span>
                      <div style={{ flex: 1 }}>
                        <p style={{ margin: "0 0 6px", color: "#e0d8f8", fontSize: "13px", lineHeight: "1.6", fontFamily: item.content_type === "quote" ? "'Cormorant Garamond', serif" : "inherit", fontStyle: item.content_type === "quote" ? "italic" : "normal" }}>
                          {item.content}
                        </p>
                        <div style={{ display: "flex", gap: "6px" }}>
                          {[item.content_type, item.category, item.language, item.is_premium ? "⭐ premium" : "free"].map(tag => (
                            <span key={tag} style={{ fontSize: "9px", fontFamily: "'JetBrains Mono', monospace", color: "#554466", background: "#13101e", padding: "2px 7px", borderRadius: "3px" }}>
                              {tag}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>
                  ))}
                  {allItems.length > 50 && (
                    <div style={{ textAlign: "center", fontFamily: "'JetBrains Mono', monospace", fontSize: "10px", color: "#443355" }}>
                      Showing last 50 of {allItems.length} items
                    </div>
                  )}
                </div>
              )}

              {/* SQL */}
              {activeTab === "sql" && (
                <pre style={{ margin: 0, color: "#887799", fontSize: "11px", fontFamily: "'JetBrains Mono', monospace", whiteSpace: "pre-wrap", lineHeight: "1.7" }}>
                  {toSQL(allItems)}
                </pre>
              )}

              {/* JSON */}
              {activeTab === "json" && (
                <pre style={{ margin: 0, color: "#887799", fontSize: "11px", fontFamily: "'JetBrains Mono', monospace", whiteSpace: "pre-wrap", lineHeight: "1.6" }}>
                  {allItems.length > 0 ? JSON.stringify(allItems, null, 2) : "[]"}
                </pre>
              )}
            </div>
          </div>
        </div>
      </div>
      )}
    </div>
  );
}

// ── UTILS ─────────────────────────────────────────────────────────────────────
function hexToRgb(hex) {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `${r},${g},${b}`;
}
