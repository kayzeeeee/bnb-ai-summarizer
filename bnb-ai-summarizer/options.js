// options.js - BNB AI Summarizer

const STATIC_MODELS = {
  groq: [
    "meta-llama/llama-4-scout-17b-16e-instruct",
    "meta-llama/llama-4-maverick-17b-128e-instruct",
    "llama-3.3-70b-versatile",
    "llama-3.1-8b-instant",
    "gemma2-9b-it",
    "deepseek-r1-distill-llama-70b",
    "compound-beta"
  ],
  openrouter: [
    "nvidia/llama-3.1-nemotron-70b-instruct:free",
    "meta-llama/llama-4-scout:free",
    "google/gemma-3-27b-it:free",
    "mistralai/mistral-7b-instruct:free",
    "openai/gpt-4o-mini",
    "openai/gpt-4o",
    "anthropic/claude-3-haiku",
    "anthropic/claude-3.5-sonnet"
  ],
  openai: [
    "gpt-4o",
    "gpt-4o-mini",
    "gpt-4-turbo",
    "gpt-3.5-turbo"
  ],
  anthropic: [
    "claude-opus-4-5",
    "claude-sonnet-4-5",
    "claude-haiku-4-5-20251001"
  ],
  gemini: [
    "gemini-2.0-flash",
    "gemini-2.0-flash-lite",
    "gemini-2.5-pro",
    "gemini-1.5-flash-latest"
  ]
};

const FETCH_CFG = {
  groq:       { url: "https://api.groq.com/openai/v1/models",  auth: "Bearer", parse: d => d.data.map(m => m.id).sort() },
  openrouter: { url: "https://openrouter.ai/api/v1/models",    auth: "Bearer", parse: d => d.data.map(m => m.id).sort() },
  openai:     { url: "https://api.openai.com/v1/models",       auth: "Bearer", parse: d => d.data.map(m => m.id).filter(id => id.startsWith("gpt")).sort() },
  anthropic:  { url: null },
  gemini:     { url: null }
};

function fillSelect(sel, models, current) {
  sel.innerHTML = "";
  models.forEach(m => {
    const o = document.createElement("option");
    o.value = m; o.textContent = m;
    if (m === current) o.selected = true;
    sel.appendChild(o);
  });
}

async function fetchModels(provider, key, sel, statusEl) {
  if (!key) { statusEl.textContent = "Enter API key first."; return; }
  if (!FETCH_CFG[provider]?.url) {
    fillSelect(sel, STATIC_MODELS[provider] || [], "");
    statusEl.textContent = `Loaded ${(STATIC_MODELS[provider]||[]).length} built-in models.`;
    return;
  }
  statusEl.textContent = "Fetching from API...";
  try {
    const res = await fetch(FETCH_CFG[provider].url, {
      headers: { "Authorization": `${FETCH_CFG[provider].auth} ${key}` }
    });
    const data = await res.json();
    const models = FETCH_CFG[provider].parse(data);
    fillSelect(sel, models, "");
    statusEl.textContent = `Fetched ${models.length} models live.`;
  } catch (e) {
    fillSelect(sel, STATIC_MODELS[provider] || [], "");
    statusEl.textContent = "Fetch failed, showing built-in list.";
  }
}

const ALL_KEYS = [
  "primaryProvider","primaryKey","primaryModel","primaryModelManual",
  "secondaryProvider","secondaryKey","secondaryModel","secondaryModelManual",
  "useFallback","showOverlay","showThinking","autoHide","autoHideDuration",
  "overlayPosition","overlayOpacity","chromeNotification","phonePush",
  "visionMode","useCustomPrompt","customPrompt","stealthMode"
];

const DEFAULTS = {
  showOverlay:true, showThinking:true, autoHide:true, phonePush:true, visionMode:true,
  autoHideDuration:12, overlayOpacity:95, overlayPosition:"bottom-right",
  primaryProvider:"groq", secondaryProvider:"groq"
};

chrome.storage.local.get(ALL_KEYS, (data) => {
  // Text inputs
  ["primaryKey","secondaryKey","primaryModelManual","secondaryModelManual","customPrompt"].forEach(id => {
    if (data[id]) document.getElementById(id).value = data[id];
  });
  ["autoHideDuration","overlayOpacity"].forEach(id => {
    if (data[id] !== undefined) document.getElementById(id).value = data[id];
  });
  ["overlayPosition","primaryProvider","secondaryProvider"].forEach(id => {
    if (data[id]) document.getElementById(id).value = data[id];
  });

  // Checkboxes
  ["useFallback","showOverlay","showThinking","autoHide","chromeNotification",
   "phonePush","visionMode","useCustomPrompt","stealthMode"].forEach(id => {
    const el = document.getElementById(id);
    if (!el) return;
    el.checked = data[id] !== undefined ? data[id] : (DEFAULTS[id] || false);
  });

  // Model dropdowns
  const pp = data.primaryProvider || "groq";
  const sp = data.secondaryProvider || "groq";
  fillSelect(document.getElementById("primaryModel"),   STATIC_MODELS[pp]||[], data.primaryModel||"");
  fillSelect(document.getElementById("secondaryModel"), STATIC_MODELS[sp]||[], data.secondaryModel||"");
});

// Provider change updates model list
document.getElementById("primaryProvider").addEventListener("change", e => {
  fillSelect(document.getElementById("primaryModel"), STATIC_MODELS[e.target.value]||[], "");
});
document.getElementById("secondaryProvider").addEventListener("change", e => {
  fillSelect(document.getElementById("secondaryModel"), STATIC_MODELS[e.target.value]||[], "");
});

// Fetch buttons
document.getElementById("fetchPrimary").addEventListener("click", () => {
  fetchModels(
    document.getElementById("primaryProvider").value,
    document.getElementById("primaryKey").value.trim(),
    document.getElementById("primaryModel"),
    document.getElementById("fetchPrimaryStatus")
  );
});
document.getElementById("fetchSecondary").addEventListener("click", () => {
  fetchModels(
    document.getElementById("secondaryProvider").value,
    document.getElementById("secondaryKey").value.trim(),
    document.getElementById("secondaryModel"),
    document.getElementById("fetchSecondaryStatus")
  );
});

// Save
document.getElementById("save").addEventListener("click", () => {
  const key = document.getElementById("primaryKey").value.trim();
  if (!key) { document.getElementById("status").textContent = "Primary API key is required."; return; }

  const primaryModel = document.getElementById("primaryModelManual").value.trim()
    || document.getElementById("primaryModel").value;
  const secondaryModel = document.getElementById("secondaryModelManual").value.trim()
    || document.getElementById("secondaryModel").value;

  const settings = {
    primaryProvider:      document.getElementById("primaryProvider").value,
    primaryKey:           key,
    apiKey:               key, // legacy compat
    primaryModel,
    primaryModelManual:   document.getElementById("primaryModelManual").value.trim(),
    secondaryProvider:    document.getElementById("secondaryProvider").value,
    secondaryKey:         document.getElementById("secondaryKey").value.trim(),
    secondaryModel,
    secondaryModelManual: document.getElementById("secondaryModelManual").value.trim(),
    useFallback:          document.getElementById("useFallback").checked,
    showOverlay:          document.getElementById("showOverlay").checked,
    showThinking:         document.getElementById("showThinking").checked,
    autoHide:             document.getElementById("autoHide").checked,
    autoHideDuration:     parseInt(document.getElementById("autoHideDuration").value)||12,
    overlayPosition:      document.getElementById("overlayPosition").value,
    overlayOpacity:       parseInt(document.getElementById("overlayOpacity").value)||95,
    chromeNotification:   document.getElementById("chromeNotification").checked,
    phonePush:            document.getElementById("phonePush").checked,
    visionMode:           document.getElementById("visionMode").checked,
    useCustomPrompt:      document.getElementById("useCustomPrompt").checked,
    customPrompt:         document.getElementById("customPrompt").value.trim(),
    stealthMode:          document.getElementById("stealthMode").checked
  };

  chrome.storage.local.set(settings, () => {
    document.getElementById("status").textContent = "Saved.";
    setTimeout(() => document.getElementById("status").textContent = "", 2000);
  });
});
