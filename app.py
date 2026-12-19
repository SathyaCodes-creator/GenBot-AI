
import os
import gradio as gr
from google import genai

api_key = os.environ.get("GEMINI_API_KEY")

client = genai.Client(api_key=api_key)

def chat(message, history):
    conversation = ""

    for item in history:
        conversation += f"{item['role']}: {item['content']}\n"

    conversation += f"User: {message}"

    response = client.models.generate_content(
        model="gemini-3.5-flash-lite",
        contents=conversation
    )

    return response.text

demo = gr.ChatInterface(
    fn=chat,
    title="GenBot AI 🤖",
    description="Your Smart Generative AI Assistant",
    textbox=gr.Textbox(
        placeholder="Ask GenBot anything...",
        container=False
    )
)


demo.launch(
    server_name="0.0.0.0",
    server_port=int(os.environ.get("PORT", 7860))
)
