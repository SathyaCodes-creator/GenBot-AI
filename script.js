
const chatArea = document.getElementById("chatArea");
const messages = document.getElementById("messages");
const input = document.getElementById("userInput");
const welcome = document.getElementById("welcome");
const micBtn = document.getElementById("micBtn");
const voiceStatus = document.getElementById("voiceStatus");

let recognition = null;
let listening = false;

// Display messages
function addMessage(text, sender) {
    welcome.style.display = "none";

    const message = document.createElement("div");
    message.className = `message ${sender}`;

    const content = document.createElement("div");
    content.className = "message-content";
    content.textContent = text;

    message.appendChild(content);

    if (sender === "bot") {
        const speakBtn = document.createElement("button");
        speakBtn.className = "speak-btn";
        speakBtn.textContent = "🔊";
        speakBtn.onclick = () => speakText(text);
        message.appendChild(speakBtn);
    }

    messages.appendChild(message);
    chatArea.scrollTop = chatArea.scrollHeight;

    return message;
}

// Send message to backend
async function sendMessage() {
    const message = input.value.trim();

    if (!message) return;

    addMessage(message, "user");
    input.value = "";

    const loading = addMessage("GenBot is thinking...", "bot");

    try {
        const response = await fetch("/chat", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                message: message,
                language: document.getElementById("language").value
            })
        });

        if (!response.ok) {
            throw new Error("Server error: " + response.status);
        }

        const data = await response.json();

        loading.querySelector(".message-content").textContent =
            data.reply || "No response received.";

        const speakBtn = document.createElement("button");
        speakBtn.className = "speak-btn";
        speakBtn.textContent = "🔊";
        speakBtn.onclick = () => speakText(data.reply);
        loading.appendChild(speakBtn);

    } catch (error) {
        loading.querySelector(".message-content").textContent =
            "Unable to connect. Please try again.";
        console.error(error);
    }
}

// Enter key to send
input.addEventListener("keydown", function(event) {
    if (event.key === "Enter" && !event.shiftKey) {
        event.preventDefault();
        sendMessage();
    }
});

// Suggested questions
function suggest(question) {
    input.value = question;
    sendMessage();
}

// Voice input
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

    const language = document.getElementById("language").value;

    recognition.lang =
        language === "ta" ? "ta-IN" : "en-IN";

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

// Voice output
function speakText(text) {
    if (!("speechSynthesis" in window)) {
        voiceStatus.textContent = "Voice output not supported.";
        return;
    }

    speechSynthesis.cancel();

    const speech = new SpeechSynthesisUtterance(text);

    const voices = speechSynthesis.getVoices();
    const gender = document.getElementById("voiceGender").value;
    const language = document.getElementById("language").value;

    speech.lang = language === "ta" ? "ta-IN" : "en-IN";

    let matchingVoice = voices.find(voice => {
        return voice.lang.toLowerCase().startsWith(
            language === "ta" ? "ta" : "en"
        );
    });

    if (matchingVoice) {
        speech.voice = matchingVoice;
    }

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

// New conversation
function newChat() {
    messages.innerHTML = "";
    welcome.style.display = "block";
    speechSynthesis.cancel();
    voiceStatus.textContent = "Ready to listen";
}

// Chat history placeholder
function showHistory() {
    alert("Chat history feature will be added in the next update.");
}
