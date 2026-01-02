const STORAGE_KEY = "voice_shortcuts";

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
