// BNB AI Summarizer - content.js

let capturing = false;
let overlayRef = null;

// ---- Random ID generator for stealth ----
function randId() {
  return '_' + Math.random().toString(36).substr(2, 9);
}

// ---- Middle mouse toggle - swallowed before page sees it ----
document.addEventListener("mousedown", (e) => {
  if (e.button === 1) {
    e.preventDefault();
    e.stopImmediatePropagation();
    capturing = !capturing;
    chrome.runtime.sendMessage({ action: "setCapturing", value: capturing });
    if (capturing) {
      showNudge("Summarizing...");
      // Random delay so timing looks natural
      setTimeout(doCapture, Math.floor(Math.random() * 100) + 50);
    } else {
      showNudge("Done");
      removeOverlay();
    }
  }
}, true); // capture phase - intercepts before page handlers

document.addEventListener("auxclick", (e) => {
  if (e.button === 1) {
    e.preventDefault();
    e.stopImmediatePropagation();
  }
}, true);

// ---- Main capture ----
async function doCapture() {
  const text = getVisibleText();
  if (!text) { showOverlay("No content detected.", "#1a1a1a"); return; }

  const s = await getSettings();

  // Stealth mode - no DOM injection at all
  if (s.stealthMode) {
    chrome.runtime.sendMessage({ action: "askClaude", question: text });
    return;
  }

  if (s.showThinking) showOverlay("Thinking...", "#1a1a1a", s);

  chrome.runtime.sendMessage({ action: "askClaude", question: text }, (res) => {
    if (chrome.runtime.lastError) return;
    if (res && res.answer) {
      if (s.showOverlay !== false) showOverlay(res.answer, "#0a0a0a", s);
      if (s.chromeNotification) chrome.runtime.sendMessage({ action: "showNotif", text: res.answer });
    } else if (res && res.error) {
      if (!s.stealthMode) showOverlay("Error: " + res.error, "#1a0000", s);
    }
  });
}

// ---- Settings loader ----
function getSettings() {
  return new Promise(resolve => {
    chrome.storage.local.get([
      "showOverlay", "overlayPosition", "autoHide", "autoHideDuration",
      "showThinking", "chromeNotification", "overlayOpacity", "stealthMode"
    ], (data) => {
      resolve({
        showOverlay:        data.showOverlay        !== false,
        overlayPosition:    data.overlayPosition    || "bottom-right",
        autoHide:           data.autoHide           !== false,
        autoHideDuration:   data.autoHideDuration   || 12,
        showThinking:       data.showThinking        !== false,
        chromeNotification: data.chromeNotification || false,
        overlayOpacity:     data.overlayOpacity      || 95,
        stealthMode:        data.stealthMode         || false
      });
    });
  });
}

// ---- Visible text extractor ----
function getVisibleText() {
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
    acceptNode(node) {
      const p = node.parentElement;
      if (!p) return NodeFilter.FILTER_REJECT;
      const s = window.getComputedStyle(p);
      if (s.display === "none" || s.visibility === "hidden" || s.opacity === "0") return NodeFilter.FILTER_REJECT;
      const tag = p.tagName.toLowerCase();
      if (["script","style","noscript","meta","link"].includes(tag)) return NodeFilter.FILTER_REJECT;
      const r = p.getBoundingClientRect();
      if (r.bottom < 0 || r.top > window.innerHeight) return NodeFilter.FILTER_REJECT;
      return NodeFilter.FILTER_ACCEPT;
    }
  });
  const chunks = [];
  let node;
  while ((node = walker.nextNode())) {
    const t = node.textContent.trim();
    if (t.length > 1) chunks.push(t);
  }
  return chunks.join(" ").replace(/\s+/g, " ").trim();
}

// ---- Position helper ----
function posCSS(pos) {
  const m = {
    "bottom-right":  "bottom:28px;right:28px;",
    "bottom-left":   "bottom:28px;left:28px;",
    "bottom-center": "bottom:28px;left:50%;transform:translateX(-50%);",
    "top-right":     "top:28px;right:28px;",
    "top-left":      "top:28px;left:28px;",
    "top-center":    "top:28px;left:50%;transform:translateX(-50%);"
  };
  return m[pos] || m["bottom-right"];
}

// ---- Overlay - injected into html element, random ID, no readable attrs ----
function showOverlay(text, bg, s) {
  removeOverlay();
  const pos     = s ? posCSS(s.overlayPosition) : "bottom:28px;right:28px;";
  const opacity = s ? (s.overlayOpacity / 100) : 0.95;
  const id      = randId();

  const el = document.createElement("div");
  // No id, no class, random data attr
  el.setAttribute("data-" + randId(), "1");
  el.style.cssText = `
    position:fixed!important;${pos}
    z-index:2147483647!important;
    max-width:440px;min-width:220px;
    background:rgba(10,10,10,${opacity})!important;
    color:#00ff77!important;
    font-family:monospace!important;
    font-size:14px!important;font-weight:bold!important;
    line-height:1.65!important;
    padding:14px 18px!important;
    border:2px solid #00ff77!important;
    border-radius:6px!important;
    box-shadow:0 0 32px rgba(0,255,119,0.4)!important;
    opacity:0!important;
    transition:opacity 0.3s ease!important;
    pointer-events:none!important;
    white-space:pre-wrap!important;
    word-break:break-word!important;
  `;
  el.textContent = text;

  // Inject into html element, not body
  document.documentElement.appendChild(el);
  overlayRef = el;

  requestAnimationFrame(() => {
    if (el) el.style.setProperty("opacity", "1", "important");
  });

  if (text !== "Thinking..." && s && s.autoHide) {
    const dur = (s.autoHideDuration || 12) * 1000;
    setTimeout(() => {
      if (el) {
        el.style.setProperty("opacity", "0", "important");
        setTimeout(() => { try { el.remove(); } catch(e){} }, 400);
      }
    }, dur);
  }
}

function removeOverlay() {
  if (overlayRef) {
    try { overlayRef.remove(); } catch(e) {}
    overlayRef = null;
  }
}

// ---- Nudge toast ----
function showNudge(msg) {
  const el = document.createElement("div");
  const color = msg === "Summarizing..." ? "#00cc66" : "#666";
  el.setAttribute("data-" + randId(), "1");
  el.style.cssText = `
    position:fixed!important;top:18px;right:18px;
    z-index:2147483647!important;
    background:#0a0a0a!important;color:${color}!important;
    font-family:monospace!important;font-size:11px!important;
    letter-spacing:2px!important;padding:7px 13px!important;
    border:1px solid ${color}!important;border-radius:3px!important;
    opacity:0!important;transition:opacity 0.2s!important;
    pointer-events:none!important;
  `;
  el.textContent = msg;
  document.documentElement.appendChild(el);
  requestAnimationFrame(() => el.style.setProperty("opacity","1","important"));
  setTimeout(() => {
    el.style.setProperty("opacity","0","important");
    setTimeout(() => { try { el.remove(); } catch(e){} }, 300);
  }, 1400);
}

// ---- Sync state from background ----
chrome.runtime.onMessage.addListener((msg) => {
  if (msg.action === "syncState") {
    capturing = msg.capturing;
    if (!capturing) removeOverlay();
  }
});
