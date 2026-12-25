const chatArea = document.getElementById("chat-messages");
const input = document.getElementById("user-input");
const welcome = document.getElementById("welcome-state");
const micBtn = document.getElementById("mic-btn");
const sendBtn = document.getElementById("send-btn");
const voiceStatus = document.getElementById("voice-status");
const languageSelect = document.getElementById("language-select");
const voiceSelect = document.getElementById("voice-select");
const sidebar = document.getElementById("sidebar");
const menuToggle = document.getElementById("menu-toggle");

let recognition = null;
let listening = false;

function renderBotContent(container, text) {
  if (window.marked && typeof window.marked.parse === "function") {
    container.innerHTML = window.marked.parse(text);
  } else {
    container.textContent = text;
  }
}

function addMessage(text, sender, isLoading = false) {
  if (welcome) {
    welcome.style.display = "none";
  }

  const message = document.createElement("div");
  message.className = `message ${sender}`;

  const content = document.createElement("div");
  content.className = "message-content";
  if (sender === "bot" && !isLoading) {
    renderBotContent(content, text);
  } else {
    content.textContent = text;
  }
  message.appendChild(content);

  if (sender === "bot" && !isLoading) {
    const speakBtn = document.createElement("button");
    speakBtn.type = "button";
    speakBtn.className = "speak-btn";
    speakBtn.textContent = "🔊";
    speakBtn.onclick = () => speakText(text);
    message.appendChild(speakBtn);
  }

  chatArea.appendChild(message);
  chatArea.scrollTop = chatArea.scrollHeight;
  return message;
}

async function sendMessage() {
  const message = input.value.trim();
  if (!message) return;

  addMessage(message, "user");
  input.value = "";
  input.style.height = "auto";

  const loading = addMessage("GenBot is thinking...", "bot", true);

  try {
    const response = await fetch("/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        message,
        language: languageSelect ? languageSelect.value : "English"
      })
    });

    if (!response.ok) {
      throw new Error("Server error: " + response.status);
    }

    const data = await response.json();
    const reply = data.reply || "No response received.";

    const content = loading.querySelector(".message-content");
    renderBotContent(content, reply);

    if (!loading.querySelector(".speak-btn")) {
      const speakBtn = document.createElement("button");
      speakBtn.type = "button";
      speakBtn.className = "speak-btn";
      speakBtn.textContent = "🔊";
      speakBtn.onclick = () => speakText(reply);
      loading.appendChild(speakBtn);
    }
  } catch (error) {
    loading.querySelector(".message-content").textContent =
      "Unable to connect. Please try again.";
    console.error(error);
  }
}

input.addEventListener("keydown", function (event) {
  if (event.key === "Enter" && !event.shiftKey) {
    event.preventDefault();
    sendMessage();
  }
});

input.addEventListener("input", function () {
  input.style.height = "auto";
  input.style.height = Math.min(input.scrollHeight, 120) + "px";
});

sendBtn.addEventListener("click", sendMessage);

document.querySelectorAll(".chip").forEach((chip) => {
  chip.addEventListener("click", () => {
    const prompt = chip.getAttribute("data-prompt") || chip.textContent;
    input.value = prompt;
    sendMessage();
  });
});

function toggleVoice() {
  const SpeechRecognition =
    window.SpeechRecognition || window.webkitSpeechRecognition;

  if (!SpeechRecognition) {
    voiceStatus.textContent =
      "Speech recognition is not supported in this browser.";
    return;
  }

  if (listening && recognition) {
    recognition.stop();
    return;
  }

  recognition = new SpeechRecognition();
  const lang = languageSelect ? languageSelect.value : "English";
  if (lang === "Tamil") recognition.lang = "ta-IN";
  else if (lang === "Hindi") recognition.lang = "hi-IN";
  else recognition.lang = "en-IN";

  recognition.continuous = false;
  recognition.interimResults = true;

  recognition.onstart = () => {
    listening = true;
    micBtn.classList.add("recording");
    voiceStatus.textContent = "Listening...";
  };

  recognition.onresult = (event) => {
    let transcript = "";
    for (let i = event.resultIndex; i < event.results.length; i++) {
      transcript += event.results[i][0].transcript;
    }
    input.value = transcript;
    if (event.results[event.results.length - 1].isFinal) {
      voiceStatus.textContent = "Voice captured!";
    }
  };

  recognition.onerror = (event) => {
    voiceStatus.textContent = "Voice error: " + event.error;
  };

  recognition.onend = () => {
    listening = false;
    micBtn.classList.remove("recording");
  };

  recognition.start();
}

micBtn.addEventListener("click", toggleVoice);

function speakText(text) {
  if (!("speechSynthesis" in window)) {
    voiceStatus.textContent = "Voice output not supported.";
    return;
  }

  speechSynthesis.cancel();
  const cleanText = text.replace(/[#*`_>-]/g, " ");
  const speech = new SpeechSynthesisUtterance(cleanText);
  const voices = speechSynthesis.getVoices();
  const gender = voiceSelect ? voiceSelect.value : "male";
  const lang = languageSelect ? languageSelect.value : "English";

  let prefix = "en";
  if (lang === "Tamil") prefix = "ta";
  else if (lang === "Hindi") prefix = "hi";

  speech.lang = prefix === "ta" ? "ta-IN" : prefix === "hi" ? "hi-IN" : "en-IN";
  const matchingVoice = voices.find((v) => v.lang.toLowerCase().startsWith(prefix));
  if (matchingVoice) speech.voice = matchingVoice;

  speech.pitch = gender === "female" ? 1.15 : 0.85;
  speech.rate = 1;

  speech.onstart = () => {
    voiceStatus.textContent = "GenBot is speaking...";
  };
  speech.onend = () => {
    voiceStatus.textContent = "Ready to listen";
  };

  speechSynthesis.speak(speech);
}

function newChat() {
  Array.from(chatArea.querySelectorAll(".message")).forEach((el) => el.remove());
  if (welcome) welcome.style.display = "flex";
  if ("speechSynthesis" in window) speechSynthesis.cancel();
  voiceStatus.textContent = "Ready to listen";
}

document.getElementById("new-chat-btn").addEventListener("click", newChat);
document.getElementById("nav-new-conv").addEventListener("click", newChat);
document.getElementById("nav-history").addEventListener("click", () => {
  alert("Chat history feature will be added in the next update.");
});

if (menuToggle && sidebar) {
  menuToggle.addEventListener("click", () => {
    sidebar.classList.toggle("open");
  });
}
