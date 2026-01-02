let voiceTabId = null;

/* ================= NORMALIZATION ================= */

function normalize(text) {
  return text
    .toLowerCase()
    .replace(/\s+/g, "") // chat gpt -> chatgpt
    .trim();
}

/* ================= VOICE TAB CONTROL ================= */

async function openVoiceTab() {
  if (voiceTabId) return;

  const tab = await chrome.tabs.create({
    url: chrome.runtime.getURL("voice.html"),
    pinned: true,
    active: false
  });

  voiceTabId = tab.id;
  console.log("🎧 Voice tab opened:", voiceTabId);

  // 🔥 WAIT until tab is fully loaded
  await new Promise((resolve) => {
    const listener = (tabId, info) => {
      if (tabId === voiceTabId && info.status === "complete") {
        chrome.tabs.onUpdated.removeListener(listener);
        resolve();
      }
    };
    chrome.tabs.onUpdated.addListener(listener);
  });
}


async function closeVoiceTab() {
  if (!voiceTabId) return;

  await chrome.tabs.remove(voiceTabId);
  voiceTabId = null;
  console.log("🛑 Voice tab closed");
}

/* ================= COMMAND HANDLING ================= */

function handleCommand(rawText) {
  const text = rawText.toLowerCase();
  console.log("🎙️ Raw voice:", text);

  // SYSTEM COMMANDS
  if (text.includes("stop listening")) {
    chrome.runtime.sendMessage({ type: "STATUS", text: "Stopped" });
    chrome.runtime.sendMessage({ type: "STOP_VOICE" });
    return;
  }

  // OPEN
  if (text.includes("open")) {
    const key = extractKey(text, ["open"]);
    openCommand(key);
    return;
  }

  // SWITCH
  if (text.includes("switch")) {
    const key = extractKey(text, ["switch", "switch to"]);
    switchCommand(key);
    return;
  }

  // CLOSE
  if (text.includes("close")) {
    const key = extractKey(text, ["close"]);
    closeCommand(key);
    return;
  }

  console.log("❌ No command matched");
}

function extractKey(text, triggers) {
  let cleaned = text;

  triggers.forEach((t) => {
    cleaned = cleaned.replace(t, "");
  });

  return cleaned.replace(/\s+/g, "").trim();
}



function openCommand(key) {
  chrome.storage.local.get("voice_shortcuts", (res) => {
    const commands = res.voice_shortcuts || {};
    const url = commands[key];

    if (!url) return;

    chrome.tabs.query({}, (tabs) => {
      const existing = tabs.find(
        (tab) =>
          tab.url &&
          tab.url.toLowerCase().includes(url.replace("https://", "").replace("http://", ""))
      );

      if (existing) {
        chrome.tabs.update(existing.id, { active: true });
        console.log("🔁 Switched to existing tab");
      } else {
        chrome.tabs.create({ url });
        console.log("🆕 Opened new tab");
      }
    });
  });
}

function switchCommand(keyword) {
  chrome.tabs.query({}, (tabs) => {
    const match = tabs.find(
      (tab) =>
        tab.url?.toLowerCase().includes(keyword) ||
        tab.title?.toLowerCase().includes(keyword)
    );

    if (match) {
      chrome.tabs.update(match.id, { active: true });
    }
  });
}

function closeCommand(keyword) {
  chrome.tabs.query({}, (tabs) => {
    const match = tabs.find(
      (tab) =>
        tab.url?.toLowerCase().includes(keyword) ||
        tab.title?.toLowerCase().includes(keyword)
    );

    if (match) {
      chrome.tabs.remove(match.id);
    }
  });
}

/* ================= MESSAGE ROUTER ================= */

chrome.runtime.onMessage.addListener(async (msg) => {
  if (msg.type === "START_VOICE") {
    await openVoiceTab(); // now waits correctly
    chrome.tabs.sendMessage(voiceTabId, { type: "START_VOICE" });
  }

  if (msg.type === "STOP_VOICE") {
    if (voiceTabId) {
      chrome.tabs.sendMessage(voiceTabId, { type: "STOP_VOICE" });
      await chrome.tabs.remove(voiceTabId);
      voiceTabId = null;
      console.log("🛑 Voice tab closed");
    }
  }

  if (msg.type === "VOICE_COMMAND") {
    handleCommand(msg.text);
  }

  if (msg.type === "STATUS") {
    chrome.runtime.sendMessage(msg);
  }
});

chrome.commands.onCommand.addListener((command) => {
  if (command === "open_palette") {
    chrome.action.openPopup();
  }
});


