// UI elements
const commandInput = document.getElementById("commandInput");
const urlInput = document.getElementById("urlInput");
const saveBtn = document.getElementById("saveBtn");
const commandList = document.getElementById("commandList");

const startVoiceBtn = document.getElementById("startVoice");
const stopVoiceBtn = document.getElementById("stopVoice");

const statusEl = document.getElementById("status");
const spokenTextEl = document.getElementById("spokenText");

/* 🔹 NEW: manual override input */
const manualCommandInput = document.getElementById("manualCommand");

/* ================= UI HELPERS ================= */

function updateStatus(text) {
  statusEl.textContent = `Status: ${text}`;
}

function updateSpokenText(text) {
  if (spokenTextEl) {
    spokenTextEl.textContent = `Heard: ${text}`;
  }

  /* 🔹 NEW: auto-fill manual input with heard text */
  if (manualCommandInput) {
    manualCommandInput.value = text;
  }
}

/* ================= COMMAND LIST ================= */

function renderCommands() {
  getCommands((commands) => {
    commandList.innerHTML = "";

    Object.keys(commands).forEach((key) => {
      const li = document.createElement("li");
      li.textContent = `${key} → ${commands[key]}`;

      const delBtn = document.createElement("button");
      delBtn.textContent = "Delete";
      delBtn.style.marginLeft = "6px";

      delBtn.onclick = () => {
        deleteCommand(key, renderCommands);
      };

      li.appendChild(delBtn);
      commandList.appendChild(li);
    });
  });
}

/* ================= SAVE COMMAND ================= */

saveBtn.addEventListener("click", () => {
  const command = commandInput.value.trim();
  const url = urlInput.value.trim();

  if (!command || !url) {
    updateStatus("Command or URL missing");
    return;
  }

  const normalized = command
    .toLowerCase()
    .replace("open ", "")
    .replace(/\s+/g, "")
    .trim();

  saveCommand(normalized, url, () => {
    commandInput.value = "";
    urlInput.value = "";
    updateStatus("Command saved");
    renderCommands();
  });
});

/* ================= VOICE BUTTONS ================= */

startVoiceBtn.onclick = () => {
  chrome.runtime.sendMessage({ type: "START_VOICE" });
  updateStatus("Starting voice...");
};

stopVoiceBtn.onclick = () => {
  chrome.runtime.sendMessage({ type: "STOP_VOICE" });
  updateStatus("Stopping...");
};

/* ================= RECEIVE MESSAGES ================= */

chrome.runtime.onMessage.addListener((msg) => {
  if (msg.type === "STATUS") {
    updateStatus(msg.text);
  }

  if (msg.type === "VOICE_COMMAND") {
    updateSpokenText(msg.text);
  }
});

/* ================= 🔹 MANUAL OVERRIDE ================= */

if (manualCommandInput) {
  manualCommandInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      const text = manualCommandInput.value.trim();
      if (!text) return;

      chrome.runtime.sendMessage({
        type: "VOICE_COMMAND",
        text,
      });

      updateStatus("Command sent");
    }
  });
}

/* ================= INIT ================= */

document.addEventListener("DOMContentLoaded", () => {
  renderCommands();
  updateStatus("Idle");
});
