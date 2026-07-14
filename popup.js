// UI elements
const commandInput = document.getElementById("commandInput");
const urlInput = document.getElementById("urlInput");
const saveBtn = document.getElementById("saveBtn");
const commandList = document.getElementById("commandList");
const sessionList = document.getElementById("sessionList");
const autocompleteList = document.getElementById("autocompleteList");

const startVoiceBtn = document.getElementById("startVoice");
const stopVoiceBtn = document.getElementById("stopVoice");

const statusEl = document.getElementById("status");
const spokenTextEl = document.getElementById("spokenText");

const manualCommandInput = document.getElementById("manualCommand");
const helpLink = document.getElementById("helpLink");

let savedCommands = {};
let dropdownItems = [];
let selectedDropdownIndex = -1;

/* ================= DEBOUNCE HELPER ================= */
function debounce(fn, delay = 250) {
  let timer;
  return function (...args) {
    clearTimeout(timer);
    timer = setTimeout(() => fn.apply(this, args), delay);
  };
}

/* ================= UI HELPERS ================= */
function updateStatus(text) {
  statusEl.textContent = `Status: ${text}`;
}

function updateSpokenText(text) {
  if (spokenTextEl) {
    spokenTextEl.textContent = `Heard: ${text}`;
  }

  if (manualCommandInput) {
    manualCommandInput.value = text;
    updateSuggestions(text);
  }
}

function normalizeText(value) {
  return value.toLowerCase().trim();
}

function parseCommandText(value) {
  const trimmed = value.trim();
  const [action = "", ...rest] = trimmed.split(/\s+/);
  return {
    action: action.toLowerCase(),
    query: rest.join(" ").trim(),
    raw: trimmed,
  };
}

function hideDropdown() {
  dropdownItems = [];
  selectedDropdownIndex = -1;
  if (autocompleteList) {
    autocompleteList.classList.add("hidden");
    autocompleteList.innerHTML = "";
  }
}

function setDropdownSelection(index) {
  selectedDropdownIndex = Math.max(0, Math.min(index, dropdownItems.length - 1));
  const nodes = autocompleteList.querySelectorAll("li");
  nodes.forEach((node, idx) => {
    node.classList.toggle("highlight", idx === selectedDropdownIndex);
  });
}

function sendManualCommand(text) {
  const trimmed = text.trim();
  if (!trimmed) return;

  chrome.runtime.sendMessage({ type: "VOICE_COMMAND", text: trimmed });
  updateStatus("Command sent");
  hideDropdown();
}

function selectDropdownItem(index) {
  const item = dropdownItems[index];
  if (!item) return;

  manualCommandInput.value = item.value;

  if (item.type === "tab") {
    chrome.tabs.update(item.tabId, { active: true });
    updateStatus(`Switched to tab`);
    hideDropdown();
    return;
  }

  hideDropdown();
  sendManualCommand(item.value);
}

function buildDropdown(items) {
  dropdownItems = items;
  if (!items.length) {
    hideDropdown();
    return;
  }

  autocompleteList.innerHTML = "";
  items.forEach((item, index) => {
    const li = document.createElement("li");
    li.textContent = item.label;

    if (item.subtitle) {
      const small = document.createElement("small");
      small.textContent = item.subtitle;
      li.appendChild(small);
    }

    li.onclick = () => selectDropdownItem(index);
    li.onmousedown = (e) => e.preventDefault();
    autocompleteList.appendChild(li);
  });

  autocompleteList.classList.remove("hidden");
  selectedDropdownIndex = 0;
  setDropdownSelection(0);
}

function renderCommands() {
  getCommands((commands) => {
    savedCommands = commands;
    commandList.innerHTML = "";

    Object.keys(commands).forEach((key) => {
      const li = document.createElement("li");

      const commandInfo = document.createElement("div");
      commandInfo.className = "command-item";

      const keySpan = document.createElement("span");
      keySpan.className = "cmd-key";
      keySpan.textContent = key;

      const urlSpan = document.createElement("span");
      urlSpan.className = "cmd-url";
      urlSpan.textContent = commands[key];

      commandInfo.appendChild(keySpan);
      commandInfo.appendChild(urlSpan);

      const delBtn = document.createElement("button");
      delBtn.textContent = "Delete";
      delBtn.onclick = () => {
        deleteCommand(key, () => {
          renderCommands();
          updateSuggestions(manualCommandInput.value);
        });
      };

      li.appendChild(commandInfo);
      li.appendChild(delBtn);
      commandList.appendChild(li);
    });
  });
}

function renderSessions() {
  getSessions((sessions) => {
    sessionList.innerHTML = "";

    Object.values(sessions).forEach((session) => {
      const li = document.createElement("li");

      const sessionInfo = document.createElement("div");
      sessionInfo.className = "session-item";

      const nameSpan = document.createElement("span");
      nameSpan.textContent = session.name;

      const metaSpan = document.createElement("span");
      metaSpan.className = "session-meta";
      metaSpan.textContent = `${session.tabs.length} tabs`;

      sessionInfo.appendChild(nameSpan);
      sessionInfo.appendChild(metaSpan);

      const restoreBtn = document.createElement("button");
      restoreBtn.textContent = "Restore";
      restoreBtn.onclick = () => {
        sendManualCommand(`restore session ${session.name}`);
      };

      li.appendChild(sessionInfo);
      li.appendChild(restoreBtn);
      sessionList.appendChild(li);
    });
  });
}

function searchSavedCommands(query, action) {
  const lowerQuery = query.toLowerCase();
  const keys = Object.keys(savedCommands || {});
  const matches = keys.filter((key) => key.includes(lowerQuery));

  return matches.slice(0, 20).map((key) => {
    const commandText = ["open", "switch", "close"].includes(action)
      ? `${action} ${key}`
      : `open ${key}`;

    return {
      type: "command",
      label: commandText,
      subtitle: savedCommands[key],
      value: commandText,
    };
  });
}

function searchOpenTabs(query) {
  const lowerQuery = query.toLowerCase();
  chrome.tabs.query({}, (tabs) => {
    const matches = tabs
      .filter((tab) => {
        const title = (tab.title || "").toLowerCase();
        const url = (tab.url || "").toLowerCase();
        return title.includes(lowerQuery) || url.includes(lowerQuery);
      })
      .slice(0, 20);

    const items = matches.map((tab) => ({
      type: "tab",
      label: tab.title || tab.url || "Untitled tab",
      subtitle: tab.url || "",
      tabId: tab.id,
      value: `find ${query}`,
    }));

    buildDropdown(items);
  });
}

function updateSuggestions(value) {
  if (!value) {
    hideDropdown();
    return;
  }

  const { action, query } = parseCommandText(value);

  if (action === "find") {
    if (!query) {
      hideDropdown();
      return;
    }
    searchOpenTabs(query);
    return;
  }

  if (!query && !["open", "switch", "close"].includes(action)) {
    hideDropdown();
    return;
  }

  const suggestionQuery = query || (action && !["open", "switch", "close"].includes(action) ? action : "");
  const items = searchSavedCommands(suggestionQuery, action);
  if (items.length) {
    buildDropdown(items);
  } else {
    hideDropdown();
  }
}

// Debounced wrapper — prevents updateSuggestions (and the chrome.tabs.query
// call inside searchOpenTabs) from firing on every single keystroke.
// Only runs once the user pauses typing for 250ms.
const debouncedUpdateSuggestions = debounce(updateSuggestions, 250);

saveBtn.addEventListener("click", () => {
  const command = commandInput.value.trim();
  const url = urlInput.value.trim();

  if (!command || !url) {
    updateStatus("Command or URL missing");
    return;
  }

  const normalized = command
    .toLowerCase()
    .replace(/^open\s+/i, "")
    .replace(/\s+/g, "")
    .trim();

  saveCommand(normalized, url, () => {
    commandInput.value = "";
    urlInput.value = "";
    updateStatus("Command saved");
    renderCommands();
  });
});

startVoiceBtn.onclick = () => {
  chrome.runtime.sendMessage({ type: "START_VOICE" });
  updateStatus("Starting voice...");
};

stopVoiceBtn.onclick = () => {
  chrome.runtime.sendMessage({ type: "STOP_VOICE" });
  updateStatus("Stopping...");
};

chrome.runtime.onMessage.addListener((msg) => {
  if (msg.type === "STATUS") {
    updateStatus(msg.text);
  }

  if (msg.type === "VOICE_COMMAND") {
    updateSpokenText(msg.text);
  }

  if (msg.type === "SESSION_LIST") {
    renderSessions();
  }
});

if (manualCommandInput) {
  manualCommandInput.addEventListener("input", (e) => {
    debouncedUpdateSuggestions(e.target.value);
  });

  manualCommandInput.addEventListener("keydown", (e) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setDropdownSelection(selectedDropdownIndex + 1);
      return;
    }

    if (e.key === "ArrowUp") {
      e.preventDefault();
      setDropdownSelection(selectedDropdownIndex - 1);
      return;
    }

    if (e.key === "Escape") {
      hideDropdown();
      return;
    }

    if (e.key === "Enter") {
      if (dropdownItems.length) {
        e.preventDefault();
        selectDropdownItem(selectedDropdownIndex >= 0 ? selectedDropdownIndex : 0);
        return;
      }

      const text = manualCommandInput.value.trim();
      if (!text) return;
      sendManualCommand(text);
    }
  });

  manualCommandInput.addEventListener("blur", () => {
    setTimeout(hideDropdown, 150);
  });
}

if (helpLink) {
  helpLink.addEventListener("click", (e) => {
    e.preventDefault();
    chrome.tabs.create({ url: chrome.runtime.getURL("help.html") });
  });
}

document.addEventListener("DOMContentLoaded", () => {
  renderCommands();
  renderSessions();
  updateStatus("Idle");
});
