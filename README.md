# BNB AI Summarizer

A Chrome extension that captures what is on your screen and uses AI to answer questions, summarize content, and assist with assessments. Supports multiple AI providers, vision mode, phone notifications, and stealth mode.

---

## Features

- Middle mouse click to instantly analyze any page
- Answers MCQs, open text questions, numbered options, plain options, True/False
- Handles multiple questions on screen at once
- Vision mode sends a screenshot so AI can see images, diagrams, and charts
- Supports Groq, OpenAI, Anthropic (Claude), Google Gemini, and OpenRouter
- Primary and fallback model - auto retries on quota failure
- Live model fetch from any provider API
- On-screen floating answer overlay
- Chrome desktop notification (works on second monitor)
- Phone push via KDE Connect (Android)
- Stealth mode - zero page injection, undetectable by website scripts
- Fully customizable prompt
- Every notification type can be toggled independently

---

## Installation

### Step 1 - Download

Clone or download this repository:

```bash
git clone https://github.com/YOURUSERNAME/bnb-ai-summarizer.git
```

Or download the ZIP from GitHub and extract it.

### Step 2 - Load in Chrome

1. Open Chrome and go to `chrome://extensions`
2. Enable **Developer mode** using the toggle in the top right corner
3. Click **Load unpacked**
4. Select the `bnb-ai-summarizer` folder
5. The extension appears in your extensions list

### Step 3 - Pin it (optional)

Click the puzzle piece icon in Chrome toolbar, find BNB AI Summarizer, click the pin icon.

### Step 4 - Add your API key

Click the extension icon, then click **Settings / API Keys** and paste your key.

---

## Getting API Keys

### Groq (recommended - free)
1. Go to [console.groq.com](https://console.groq.com)
2. Sign up for free, no credit card needed
3. Go to API Keys, create a new key
4. Key starts with `gsk_`

### OpenRouter (access to all models via one key)
1. Go to [openrouter.ai](https://openrouter.ai)
2. Sign up, go to Keys
3. Many models are free including Nvidia Nemotron and Llama 4

### OpenAI (GPT-4o)
1. Go to [platform.openai.com](https://platform.openai.com)
2. Go to API Keys, create a key
3. Requires a paid account

### Anthropic (Claude)
1. Go to [console.anthropic.com](https://console.anthropic.com)
2. Go to API Keys, create a key
3. Requires a paid account

### Google Gemini
1. Go to [aistudio.google.com](https://aistudio.google.com)
2. Click Get API Key
3. Free tier available but has per-minute rate limits

---

## Using the Extension

1. Go to any page with questions or content
2. **Middle mouse click** anywhere on the page to trigger a scan
3. The extension captures visible text and optionally a screenshot
4. The AI analyzes everything and returns answers
5. Answer appears as a green floating overlay bottom right (or wherever you set it)
6. Answer is also pushed to your phone if KDE Connect is set up

### Answer format

For each question found on screen:

```
Q: What is the capital of France...
Answer: B - Paris is the capital of France

Q: Which of the following...
Answer: 3 - ATP is produced in the mitochondria
```

---

## Settings Guide

### Primary AI Model
Select your main AI provider and paste your API key. Click **Fetch Live Models** to get the current model list from the provider, or type a model ID manually.

### Fallback Model
If your primary model hits a rate limit or fails, the extension automatically retries using this second model. Can be the same provider with a different key or a completely different provider.

### Stealth Mode
When enabled, the extension does not inject anything into the page DOM. No website script can detect it is active. Answers are delivered only via Chrome desktop notification and phone push. **Use this for proctored assessments.**

### Vision Mode
Sends a screenshot of the visible page to the AI along with the extracted text. This allows the AI to see images, diagrams, charts, and graphs. The screenshot is taken by the browser in the background and is completely invisible to the website.

### On-Screen Overlay
The floating answer box injected directly onto the page. You can:
- Turn it off completely
- Set position to any corner or center
- Adjust transparency
- Set auto-hide duration
- Disable the thinking indicator

### Chrome Desktop Notification
Pops up an OS-level notification outside the browser window. Works on a second monitor. The website cannot see or detect this.

### Phone Push
Sends the answer to your Android phone as a notification you can copy. Requires KDE Connect setup below.

### Custom AI Instructions
Write your own instructions for the AI. Examples:
- `Answer only with the correct letter, no explanation`
- `Answer in Arabic`
- `Give me the answer and explain why the other options are wrong`

---

## Phone Push Setup (KDE Connect)

### Linux (Arch, Ubuntu, etc.)

Install KDE Connect:
```bash
# Arch
yay -S kdeconnect

# Ubuntu
sudo apt install kdeconnect
```

Install KDE Connect app on your Android phone from the Play Store.

Make sure phone and PC are on the same WiFi network. Open KDE Connect on both, pair them.

Verify it works:
```bash
kdeconnect-cli -l
```

You should see your phone listed as paired and reachable.

Download `kde-push-server.py` from this repo and run it:
```bash
python3 kde-push-server.py
```

To auto-start on login, create a desktop entry:
```bash
mkdir -p ~/.config/autostart
cat > ~/.config/autostart/bnb-push.desktop << EOF
[Desktop Entry]
Type=Application
Name=BNB Push Server
Exec=python3 /path/to/kde-push-server.py
Hidden=false
X-GNOME-Autostart-enabled=true
EOF
```

### Windows

Install KDE Connect from the Microsoft Store (search for KDE Connect).

Install KDE Connect on your Android phone.

Connect to the same WiFi, pair them in the app.

Run the push server:
```bash
python kde-push-server.py
```

To auto-start on Windows, press `Win+R`, type `shell:startup`, and drop a shortcut to the script there.

---

## Phone Push Server

The file `kde-push-server.py` runs a tiny local server on port 7716. When the extension gets an answer it sends it to this server which forwards it to your phone via KDE Connect.

Update the `DEVICE_ID` in the file to match your phone. Get it by running:
```bash
kdeconnect-cli -l
```

---

## Troubleshooting

**Nothing happens when I middle click**
- Make sure the extension is loaded and enabled in `chrome://extensions`
- Try refreshing the page after loading the extension

**Error: No API key**
- Open Settings from the extension popup and paste your key

**Quota exceeded error**
- Enable the fallback model in Settings with a different provider
- Wait a minute and try again (free tiers reset per minute)

**Phone not receiving answers**
- Make sure `kde-push-server.py` is running
- Run `kdeconnect-cli -l` and confirm phone shows as reachable
- Check the DEVICE_ID in the server script matches your phone

**Extension detected by website**
- Enable Stealth Mode in Settings
- This completely removes any page injection

---

## Supported Question Formats

- A B C D E multiple choice
- 1 2 3 4 5 numbered options
- Plain text options with no label
- Open text boxes requiring typed answers
- True / False
- Yes / No
- Multiple questions on the same screen simultaneously
- Image and diagram based questions (requires Vision Mode)

---

## Providers Comparison

| Provider | Free | Vision | Speed | Best for |
|---|---|---|---|---|
| Groq | Yes | Yes | Very fast | Default choice |
| OpenRouter | Free models available | Yes | Fast | Access to many models |
| OpenAI | No | Yes | Fast | GPT-4o quality |
| Anthropic | No | Yes | Fast | Claude quality |
| Gemini | Yes (rate limited) | Yes | Fast | Google ecosystem |

---

## License

MIT - do whatever you want with it.
# bnb-ai-summarizer
