
import os
from flask import Flask, request, jsonify, send_from_directory
from google import genai

app = Flask(__name__, static_folder=None)

# Gemini API setup
api_key = os.environ.get("GEMINI_API_KEY")
client = genai.Client(api_key=api_key) if api_key else None


# Open website
@app.route("/")
def home():
    return send_from_directory(".", "index.html")


# Load CSS and JavaScript files from project root
@app.route("/static/<path:filename>")
def static_files(filename):
    if filename not in ["style.css", "script.js"]:
        return "File not found", 404

    return send_from_directory(".", filename)


# Gemini chatbot API
@app.route("/chat", methods=["POST"])
def chat():
    if client is None:
        return jsonify({"reply": "Gemini API key is not configured."}), 500

    data = request.get_json(silent=True) or {}
    message = data.get("message", "").strip()
    language = data.get("language", "en")

    if not message:
        return jsonify({"reply": "Please enter a message."}), 400

    language_instruction = {
        "en": "Reply in clear, simple English.",
        "ta": "Reply in simple Tamil.",
        "tanglish": "Reply in natural Tanglish (Tamil written using English letters)."
    }.get(language, "Reply in clear, simple English.")

    prompt = f"""
You are GenBot AI, a helpful and friendly AI assistant.

Instructions:
- {language_instruction}
- Give clear and understandable answers.
- Use headings or bullet points when useful.
- If you do not know something, say so honestly.

User message:
{message}
"""

    try:
        response = client.models.generate_content(
            model="gemini-3.5-flash-lite",
            contents=prompt
        )

        return jsonify({
            "reply": response.text or "I could not generate a response."
        })

    except Exception as error:
        print("Gemini error:", error)
        return jsonify({
            "reply": "Sorry, something went wrong. Please try again."
        }), 500


# Start Flask server
if __name__ == "__main__":
    app.run(
        host="0.0.0.0",
        port=int(os.environ.get("PORT", 7860))
    )
