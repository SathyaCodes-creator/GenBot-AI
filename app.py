
import os
import gradio as gr
from google import genai

# Gemini API configuration
api_key = os.environ.get("GEMINI_API_KEY")

if not api_key:
    raise ValueError("GEMINI_API_KEY is missing!")

client = genai.Client(api_key=api_key)


# Chatbot function
def chat(message, history):

    conversation = ""

    for item in history:
        conversation += f"{item['role']}: {item['content']}\n"

    conversation += f"User: {message}"

    try:
        response = client.models.generate_content(
            model="gemini-3.5-flash-lite",
            contents=conversation
        )

        return response.text or "No response received."

    except Exception as e:
        return f"Something went wrong: {str(e)}"


# Gradio interface
demo = gr.ChatInterface(
    fn=chat,
    title="GenBot AI 🤖",
    description="Your Smart Generative AI Assistant",
    textbox=gr.Textbox(
        placeholder="Ask GenBot anything...",
        container=False
    )
)


# Launch application
demo.launch(
    server_name="0.0.0.0",
    server_port=int(os.environ.get("PORT", 7860))
)
