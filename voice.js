let recognition = null;

function startVoice() {
  if (recognition) return;

  const SpeechRecognition =
    window.SpeechRecognition || window.webkitSpeechRecognition;

  if (!SpeechRecognition) {
    chrome.runtime.sendMessage({
      type: "STATUS",
      text: "Speech not supported"
    });
    return;
  }

  recognition = new SpeechRecognition();
  recognition.lang = "en-US";
  recognition.continuous = true;
  recognition.interimResults = false;

  recognition.onstart = () => {
    console.log("🎤 Voice started (tab)");
    chrome.runtime.sendMessage({ type: "STATUS", text: "Listening..." });
  };

  recognition.onresult = (e) => {
    const text = e.results[e.results.length - 1][0].transcript.trim();
    console.log("🗣️ Heard:", text);
    chrome.runtime.sendMessage({ type: "VOICE_COMMAND", text });
  };

  recognition.onerror = (e) => {
    console.warn("🎤 Speech warning:", e.error);
    // ignore transient errors
  };

  recognition.onend = () => {
    recognition.start(); // keep alive
  };

  recognition.start();
}

function stopVoice() {
  if (!recognition) return;
  recognition.onend = null;
  recognition.stop();
  recognition = null;
  chrome.runtime.sendMessage({ type: "STATUS", text: "Stopped" });
}

chrome.runtime.onMessage.addListener((msg) => {
  if (msg.type === "START_VOICE") startVoice();
  if (msg.type === "STOP_VOICE") stopVoice();
});
