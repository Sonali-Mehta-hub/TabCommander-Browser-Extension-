live Link :  https://sonali-mehta-hub.github.io/TabCommander-Browser-Extension-/
# 🚀 TabCommander — Browser Command Palette 

![Chrome Extension](https://img.shields.io/badge/Chrome-Extension-blue?logo=google-chrome)
![JavaScript](https://img.shields.io/badge/JavaScript-ES6-yellow?logo=javascript)
![Status](https://img.shields.io/badge/Status-Stable-success)
![Keyboard First](https://img.shields.io/badge/Workflow-Keyboard--First-purple)
![License](https://img.shields.io/badge/License-MIT-green)

---

## 📌 What is TabCommander?

TabCommander is a **keyboard-first browser command palette** that allows users to:

- open websites
- switch to already opened tabs
- close tabs  

using **typed natural language commands**, with **optional voice support**.

This extension is designed for users who:
- prefer keyboard workflows
- work with many browser tabs
- want to avoid mouse clicks and duplicate tabs

---

## ❓ Why This Extension Exists (Practical Problem)

Chrome already provides:
- homepage shortcuts
- bookmarks
- static keyboard shortcuts  

But these **fail in real usage** when:
- the same site opens multiple times
- user wants to *switch* instead of *open*
- workflow requires speed without touching mouse
- user wants **custom personal commands**

TabCommander solves this by **managing tab lifecycle**, not just opening URLs.

---

## 🧠 How It Works (Actual Flow)

### User Perspective
1. Press a keyboard shortcut (`Ctrl + Space`)
2. Command palette opens
3. Type a command like:
  open gpt
4. Press Enter

### System Behavior
- Checks if a matching tab already exists
- If yes → switches to it
- If no → opens a new tab
- No duplicate tabs created

---

## 🖼️ Demo Screenshots (Real Usage)

### 1️⃣ Extension Loaded in Chrome
Shows the extension loaded via Developer Mode and ready to use.

![Extension Loaded](assests/extension_1.png)

---

### 2️⃣ Command Palette UI
The main popup UI where users define commands and control the browser.

![Command Palette UI](assests/extension_2.png)

---

### 3️⃣ Typing a Command (`open gpt`)
User speaking command while it shows listening .  

![Typing Command](assests/extension_3.png)

---

### 4️⃣ Smart Tab Switching (WhatsApp Example)
 opening a new tab, the extension opened WhatsApp tab by typing the command instead of speaking .
 This avoids speech recognition issues.

![Smart Switch](assests/extension_4.png)

---

## ⌨️ Example Commands

Commands are **user-defined**, not hardcoded.
   open gpt
   open youtube
   switch whatsapp
   close youtube

Each command maps to a URL saved locally.

---

## 🧠 Smart Open Logic (Important)

| Scenario | Result |
|--------|--------|
| Tab exists | Switch to tab |
| Tab does not exist | Open new tab |
| Duplicate risk | Prevented |
| Mouse required | No |

This logic is the **core differentiator**.

---

## 🗣️ Voice Support (Optional)

- Voice input is supported
- Not mandatory
- Keyboard input is primary by design

This avoids dependency on speech recognition accuracy.

---

## ⚙️ Installation (Developer Mode)

1. Clone or download this repository
2. Open Chrome → `chrome://extensions`
3. Enable **Developer Mode**
4. Click **Load unpacked**
5. Select the project folder
6. Assign shortcut from `chrome://extensions/shortcuts`

---

## 🛠️ Tech Stack (Used Practically)

- JavaScript (ES6)
- Chrome Extension APIs:
  - `tabs` → manage browser tabs
  - `commands` → keyboard shortcuts
  - `storage` → save user commands
- HTML + CSS (custom dark UI)

---

## 📂 Project Structure

 TabCommander/
├── manifest.json
├── background.js # core command & tab logic
├── popup.html # command palette UI
├── popup.css # dark theme UI
├── popup.js # UI interactions
├── voice.html # voice handler tab
├── voice.js # speech recognition logic
├── storage.js # command persistence
├── icons/
└── screenshots/


---

## 🔐 Privacy & Security

- No external servers
- No analytics
- No user tracking
- All data stored locally in browser

---

## 🚧 Known Limitations

- Voice recognition depends on browser support
- Designed primarily for keyboard-first users

These are **intentional design decisions**, not bugs.

---

## 🌱 Future Improvements

- Command aliases (e.g. `gpt`, `chat`, `ai`)
- Bulk tab actions (close all socials)
- Focus / productivity modes
- Import / export command presets

---

## 👤 Author

**Sonali Kumari**  
B.Tech Student  
Chrome Extensions • Productivity Tools • Frontend Systems

---

## 📜 License

MIT License



