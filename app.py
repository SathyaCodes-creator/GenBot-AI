import os
from flask import Flask, request, jsonify, send_from_directory
from google import genai

app = Flask(__name__, static_folder=None)

api_key = os.environ.get("GEMINI_API_KEY")
client = genai.Client(api_key=api_key) if api_key else None


@app.route("/")
def home():
    return send_from_directory(".", "index.html")


@app.route("/<path:filename>")
def root_files(filename):
    if filename in ("style.css", "script.js"):
        return send_from_directory(".", filename)
    return "File not found", 404


@app.route("/chat", methods=["POST"])
def chat():
    if client is None:
        return jsonify({"reply": "Gemini API key is not configured."}), 500

    data = request.get_json(silent=True) or {}
    message = data.get("message", "").strip()
    language = data.get("language", "English")

    if not message:
        return jsonify({"reply": "Please enter a message."}), 400

    language_instruction = {
        "English": "Reply in clear, simple English.",
        "Tamil": "Reply in simple Tamil.",
        "Hindi": "Reply in clear, simple Hindi.",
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


if __name__ == "__main__":
    app.run(
        host="0.0.0.0",
        port=int(os.environ.get("PORT", 7860))
    )
