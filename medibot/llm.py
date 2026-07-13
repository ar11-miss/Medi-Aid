import os

from dotenv import load_dotenv
from groq import Groq


load_dotenv()

CHAT_MODEL = "llama-3.3-70b-versatile"
groq_client = Groq(api_key=os.getenv("GROQ_API_KEY"))


def complete_chat(messages):
    response = groq_client.chat.completions.create(
        model=CHAT_MODEL,
        messages=messages,
    )
    return response.choices[0].message.content
