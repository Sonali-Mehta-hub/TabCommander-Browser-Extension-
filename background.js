importScripts("storage.js");

let voiceTabId = null;

/* ================= NORMALIZATION ================= */
function normalize(text) {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "")
    .trim();
}

function extractKey(text, triggers) {
  let cleaned = text.toLowerCase();

  triggers.forEach((trigger) => {
    cleaned = cleaned.replace(new RegExp(`\\b${trigger}\\b`, "gi"), " ");
  });

  cleaned = cleaned.replace(
    /\b(please|kindly|now|thanks|thank you|could you|can you)\b/gi,
    " "
  );

  cleaned = cleaned.replace(/\s+/g, " ").trim();
  return normalize(cleaned);
}

function extractSessionName(text, trigger) {
  return text
    .replace(new RegExp(`^${trigger}`, "i"), "")
    .trim();
}

function sendStatus(text) {
  chrome.runtime.sendMessage({ type: "STATUS", text });
}

function sendSessionList() {
  chrome.runtime.sendMessage({ type: "SESSION_LIST" });
}

/* ================= VOICE TAB CONTROL ================= */
async function openVoiceTab() {
  if (voiceTabId) return;

  const tab = await chrome.tabs.create({
    url: chrome.runtime.getURL("voice.html"),
    pinned: true,
    active: false,
  });

  voiceTabId = tab.id;
  console.log("🎧 Voice tab opened:", voiceTabId);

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

/* ================= SESSION MANAGEMENT ================= */
function saveCurrentSession(sessionName) {
  const cleanedName = sessionName.trim();
  if (!cleanedName) {
    sendStatus("Session name is required");
    return;
  }

  chrome.tabs.query({}, (tabs) => {
    const payload = tabs
      .filter((tab) => tab.url)
      .map((tab) => ({ url: tab.url, title: tab.title || "" }));

    saveSession(cleanedName, payload, () => {
      sendStatus(`Saved session "${cleanedName}"`);
      sendSessionList();
    });
  });
}

function restoreSession(sessionName) {
  const cleanedName = sessionName.trim();
  if (!cleanedName) {
    sendStatus("Session name is required");
    return;
  }

  getSession(cleanedName, (session) => {
    if (!session || !Array.isArray(session.tabs)) {
      sendStatus(`Session not found: ${cleanedName}`);
      return;
    }

    session.tabs.forEach((tabInfo, index) => {
      chrome.tabs.create({
        url: tabInfo.url,
        active: index === 0,
      });
    });

    sendStatus(`Restored session "${cleanedName}"`);
  });
}

function listSessions() {
  getSessions((sessions) => {
    const names = Object.values(sessions).map((session) => session.name);
    sendSessionList();
    sendStatus(`Saved sessions: ${names.length}`);
  });
}

/* ================= TAB SEARCH ================= */
function findAndSwitchTab(keyword) {
  const normalizedKeyword = normalize(keyword);
  if (!normalizedKeyword) {
    sendStatus("Find keyword is required");
    return;
  }

  chrome.tabs.query({}, (tabs) => {
    const match = tabs.find((tab) => {
      const urlText = normalize(tab.url || "");
      const titleText = normalize(tab.title || "");
      return urlText.includes(normalizedKeyword) || titleText.includes(normalizedKeyword);
    });

    if (match) {
      chrome.tabs.update(match.id, { active: true });
      sendStatus(`Switched to tab: ${match.title || match.url}`);
    } else {
      sendStatus(`No tab found for "${keyword}"`);
    }
  });
}

/* ================= COMMAND HANDLING ================= */
function handleCommand(rawText) {
  const text = rawText.toLowerCase().trim();
  if (!text) return;

  if (text.includes("stop listening")) {
    sendStatus("Stopped");
    chrome.runtime.sendMessage({ type: "STOP_VOICE" });
    return;
  }

  if (text.startsWith("save session ")) {
    const name = extractSessionName(text, "save session");
    saveCurrentSession(name);
    return;
  }

  if (text.startsWith("restore session ")) {
    const name = extractSessionName(text, "restore session");
    restoreSession(name);
    return;
  }

  if (text === "list sessions") {
    listSessions();
    return;
  }

  if (text.startsWith("find ")) {
    const keyword = extractSessionName(text, "find");
    findAndSwitchTab(keyword);
    return;
  }

  if (/\bopen\b/.test(text)) {
    const key = extractKey(text, ["open"]);
    openCommand(key);
    return;
  }

  if (/\bswitch to\b/.test(text) || /\bswitch\b/.test(text)) {
    const key = extractKey(text, ["switch to", "switch"]);
    switchCommand(key);
    return;
  }

  if (/\bclose\b/.test(text)) {
    const key = extractKey(text, ["close"]);
    closeCommand(key);
    return;
  }

  // default fallback: treat bare keyword as an open command
  openCommand(text);
}

function openCommand(key) {
  const normalizedKey = normalize(key);
  if (!normalizedKey) {
    sendStatus("Open command missing a target");
    return;
  }

  chrome.storage.local.get("voice_shortcuts", (res) => {
    const commands = res.voice_shortcuts || {};
    let url = commands[normalizedKey];

    if (!url) {
      const match = Object.entries(commands).find(([savedKey]) =>
        savedKey.includes(normalizedKey)
      );
      url = match?.[1];
    }

    if (!url) {
      sendStatus(`No saved command matched: ${normalizedKey}`);
      return;
    }

    chrome.tabs.query({}, (tabs) => {
      const existing = tabs.find(
        (tab) =>
          tab.url &&
          tab.url.toLowerCase().includes(
            url.replace("https://", "").replace("http://", "")
          )
      );

      if (existing) {
        chrome.tabs.update(existing.id, { active: true });
        sendStatus("Switched to existing tab");
      } else {
        chrome.tabs.create({ url });
        sendStatus("Opened new tab");
      }
    });
  });
}

function switchCommand(keyword) {
  const normalizedKeyword = normalize(keyword);
  if (!normalizedKeyword) {
    sendStatus("Switch keyword is required");
    return;
  }

  chrome.tabs.query({}, (tabs) => {
    const match = tabs.find((tab) => {
      const urlText = normalize(tab.url || "");
      const titleText = normalize(tab.title || "");
      return urlText.includes(normalizedKeyword) || titleText.includes(normalizedKeyword);
    });

    if (match) {
      chrome.tabs.update(match.id, { active: true });
      sendStatus(`Switched to tab: ${match.title || match.url}`);
    } else {
      sendStatus(`No matching tab to switch`);
    }
  });
}

function closeCommand(keyword) {
  const normalizedKeyword = normalize(keyword);
  if (!normalizedKeyword) {
    sendStatus("Close keyword is required");
    return;
  }

  chrome.tabs.query({}, (tabs) => {
    const match = tabs.find((tab) => {
      const urlText = normalize(tab.url || "");
      const titleText = normalize(tab.title || "");
      return urlText.includes(normalizedKeyword) || titleText.includes(normalizedKeyword);
    });

    if (match) {
      chrome.tabs.remove(match.id);
      sendStatus(`Closed tab: ${match.title || match.url}`);
    } else {
      sendStatus(`No matching tab to close`);
    }
  });
}

/* ================= MESSAGE ROUTER ================= */
chrome.runtime.onMessage.addListener(async (msg) => {
  if (msg.type === "START_VOICE") {
    await openVoiceTab();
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


