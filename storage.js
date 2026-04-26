const STORAGE_KEY = "voice_shortcuts";
const SESSION_STORAGE_KEY = "tab_sessions";

/**
 * Get all saved commands
 */
function getCommands(callback) {
  chrome.storage.local.get([STORAGE_KEY], (result) => {
    callback(result[STORAGE_KEY] || {});
  });
}

/**
 * Save a command
 */
function saveCommand(command, url, callback) {
  if (!command || !url) return;

  getCommands((commands) => {
    commands[command.toLowerCase()] = url;

    chrome.storage.local.set(
      { [STORAGE_KEY]: commands },
      () => callback && callback()
    );
  });
}

/**
 * Delete a command
 */
function deleteCommand(command, callback) {
  getCommands((commands) => {
    delete commands[command];

    chrome.storage.local.set(
      { [STORAGE_KEY]: commands },
      () => callback && callback()
    );
  });
}

/**
 * Get all saved sessions
 */
function getSessions(callback) {
  chrome.storage.local.get([SESSION_STORAGE_KEY], (result) => {
    callback(result[SESSION_STORAGE_KEY] || {});
  });
}

/**
 * Get a single session by name
 */
function getSession(sessionName, callback) {
  getSessions((sessions) => {
    const key = sessionName.toLowerCase().replace(/[^a-z0-9]/g, "");
    callback(sessions[key]);
  });
}

/**
 * Save a session of open tabs
 */
function saveSession(sessionName, tabs, callback) {
  if (!sessionName || !Array.isArray(tabs)) return;

  getSessions((sessions) => {
    const key = sessionName.toLowerCase().replace(/[^a-z0-9]/g, "");
    sessions[key] = {
      name: sessionName,
      tabs,
    };

    chrome.storage.local.set(
      { [SESSION_STORAGE_KEY]: sessions },
      () => callback && callback()
    );
  });
}

/**
 * Delete a saved session
 */
function deleteSession(sessionName, callback) {
  getSessions((sessions) => {
    const key = sessionName.toLowerCase().replace(/[^a-z0-9]/g, "");
    delete sessions[key];

    chrome.storage.local.set(
      { [SESSION_STORAGE_KEY]: sessions },
      () => callback && callback()
    );
  });
}
