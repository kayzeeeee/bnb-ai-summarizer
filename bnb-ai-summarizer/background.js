// BNB AI Summarizer - background.js

let capturing = false;

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg.action === "setCapturing") capturing = msg.value;

  if (msg.action === "askClaude") {
    handleRequest(msg, sender, sendResponse);
    return true;
  }

  if (msg.action === "status") sendResponse({ capturing });

  if (msg.action === "showNotif") {
    chrome.notifications.create({
      type: "basic", iconUrl: "icon.png",
      title: "BNB AI Summarizer",
      message: msg.text.slice(0, 300),
      priority: 2
    });
  }
});

// ---- Main handler ----
async function handleRequest(msg, sender, sendResponse) {
  const { question } = msg;

  const s = await chrome.storage.local.get([
    "primaryProvider", "primaryKey", "primaryModel",
    "secondaryProvider", "secondaryKey", "secondaryModel",
    "useFallback", "visionMode", "phonePush",
    "useCustomPrompt", "customPrompt",
    "stealthMode", "chromeNotification"
  ]);

  if (!s.primaryKey) {
    if (sendResponse) sendResponse({ error: "No API key. Open Settings." });
    return;
  }

  // Random delay on API call for stealth
  await sleep(Math.floor(Math.random() * 200) + 80);

  let screenshotData = null;
  if (s.visionMode !== false) {
    try {
      screenshotData = await chrome.tabs.captureVisibleTab(
        sender.tab?.windowId, { format: "jpeg", quality: 75 }
      );
    } catch (e) { console.log("Screenshot skipped:", e.message); }
  }

  const prompt = buildPrompt(s);

  // Try primary
  let answer = null;
  try {
    answer = await callProvider(
      s.primaryProvider, s.primaryKey, s.primaryModel,
      question, screenshotData, prompt
    );
  } catch (e) {
    console.log("Primary failed:", e.message);
    if (s.useFallback && s.secondaryKey) {
      try {
        answer = await callProvider(
          s.secondaryProvider, s.secondaryKey, s.secondaryModel,
          question, screenshotData, prompt
        );
        answer = "[fallback] " + answer;
      } catch (e2) {
        if (sendResponse) sendResponse({ error: "Both models failed: " + e2.message });
        return;
      }
    } else {
      if (sendResponse) sendResponse({ error: e.message });
      return;
    }
  }

  if (sendResponse) sendResponse({ answer });

  // Phone push
  if (s.phonePush !== false) pushToPhone(answer);

  // Stealth mode chrome notif
  if (s.stealthMode && s.chromeNotification) {
    chrome.notifications.create({
      type: "basic", iconUrl: "icon.png",
      title: "BNB AI Summarizer",
      message: answer.slice(0, 300),
      priority: 2
    });
  }
}

// ---- Prompt builder ----
function buildPrompt(s) {
  if (s.useCustomPrompt && s.customPrompt) return s.customPrompt;
  return `You are an expert assessment and quiz assistant. Carefully analyze the screenshot and page text.

There may be ONE or MULTIPLE questions. Answer ALL visible questions.

Questions can appear in any format:
- Multiple choice: A B C D E
- Numbered options: 1 2 3 4 5
- Plain bullet options with no label
- Open text box requiring a typed answer
- True / False or Yes / No
- Rating or scale questions
- Image or diagram based questions

For EACH question respond in EXACTLY this format:
Q: [first few words of the question to identify it]
Answer: [correct option using exact label shown - letter, number, or text] - [one short reason]

Rules:
- Use the exact label format shown (if options are numbered use numbers, if lettered use letters)
- For open text boxes give the exact short text to type
- If question has an image or diagram describe what you see and answer accordingly
- No preamble, no extra explanation, nothing else
- Keep each answer on its own line`;
}

// ---- Provider router ----
async function callProvider(provider, apiKey, model, question, screenshotData, prompt) {
  switch (provider) {
    case "anthropic": return callAnthropic(apiKey, model, question, screenshotData, prompt);
    case "gemini":    return callGemini(apiKey, model, question, screenshotData, prompt);
    default:          return callOpenAICompat(provider, apiKey, model, question, screenshotData, prompt);
  }
}

// ---- OpenAI compatible (Groq, OpenAI, OpenRouter) ----
async function callOpenAICompat(provider, apiKey, model, question, screenshotData, prompt) {
  const URLS = {
    groq:       "https://api.groq.com/openai/v1/chat/completions",
    openai:     "https://api.openai.com/v1/chat/completions",
    openrouter: "https://openrouter.ai/api/v1/chat/completions"
  };
  const url = URLS[provider] || URLS.groq;
  const mdl = model || "meta-llama/llama-4-scout-17b-16e-instruct";

  const content = [];
  if (screenshotData) {
    content.push({ type: "image_url", image_url: { url: screenshotData } });
  }
  content.push({ type: "text", text: `${prompt}\n\nExtracted page text:\n${question}` });

  const headers = {
    "Content-Type": "application/json",
    "Authorization": `Bearer ${apiKey}`
  };
  if (provider === "openrouter") {
    headers["HTTP-Referer"] = "https://github.com";
    headers["X-Title"] = "BNB AI Summarizer";
  }

  const res = await fetch(url, {
    method: "POST", headers,
    body: JSON.stringify({ model: mdl, max_tokens: 500, messages: [{ role: "user", content }] })
  });
  const data = await res.json();
  if (data.error) throw new Error(data.error.message);
  return data.choices?.[0]?.message?.content?.trim() || "No answer";
}

// ---- Anthropic ----
async function callAnthropic(apiKey, model, question, screenshotData, prompt) {
  const mdl = model || "claude-haiku-4-5-20251001";
  const content = [];
  if (screenshotData) {
    const base64 = screenshotData.split(",")[1];
    content.push({ type: "image", source: { type: "base64", media_type: "image/jpeg", data: base64 } });
  }
  content.push({ type: "text", text: `${prompt}\n\nExtracted page text:\n${question}` });

  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": apiKey,
      "anthropic-version": "2023-06-01"
    },
    body: JSON.stringify({ model: mdl, max_tokens: 500, messages: [{ role: "user", content }] })
  });
  const data = await res.json();
  if (data.error) throw new Error(data.error.message);
  return data.content?.[0]?.text?.trim() || "No answer";
}

// ---- Gemini ----
async function callGemini(apiKey, model, question, screenshotData, prompt) {
  const mdl = model || "gemini-2.0-flash";
  const parts = [];
  if (screenshotData) {
    const base64 = screenshotData.split(",")[1];
    parts.push({ inline_data: { mime_type: "image/jpeg", data: base64 } });
  }
  parts.push({ text: `${prompt}\n\nExtracted page text:\n${question}` });

  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${mdl}:generateContent?key=${apiKey}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ contents: [{ parts }] })
    }
  );
  const data = await res.json();
  if (data.error) throw new Error(data.error.message);
  return data.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || "No answer";
}

// ---- KDE Connect push ----
async function pushToPhone(text) {
  try {
    await fetch("http://127.0.0.1:7716/push", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: `text=${encodeURIComponent(text.slice(0, 300))}`
    });
  } catch (e) { /* silently skip */ }
}

function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }
