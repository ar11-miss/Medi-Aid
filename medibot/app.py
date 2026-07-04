from flask import Flask, request, jsonify
from flask_cors import CORS
from sentence_transformers import SentenceTransformer
import chromadb
from groq import Groq
import fitz
import os
from werkzeug.utils import secure_filename
from dotenv import load_dotenv

load_dotenv()

app = Flask(__name__)
CORS(app)

groq_client = Groq(api_key=os.getenv("GROQ_API_KEY"))
model = SentenceTransformer("all-MiniLM-L6-v2")
client = chromadb.PersistentClient(path="./chroma_db")
collection = client.get_collection("medical_devices")

UPLOAD_FOLDER = "uploads"
os.makedirs(UPLOAD_FOLDER, exist_ok=True)

@app.route("/health", methods=["GET"])
def health():
    return jsonify({"status": "ok"})

@app.route("/chat", methods=["POST"])
def chat():
    data = request.json
    user_query = data.get("message", "")
    device = data.get("device", "All Devices")
    history = data.get("history", [])

    if not user_query:
        return jsonify({"error": "No message provided"}), 400

    query_embedding = model.encode([user_query]).tolist()
    where = {"device": device} if device != "All Devices" else None
    results = collection.query(
        query_embeddings=query_embedding,
        n_results=5,
        where=where
    )
    context = "\n\n".join(results["documents"][0])

    messages = [
        {
            "role": "system",
            "content": f"You are a helpful medical device assistant. Answer using only this context:\n{context}"
        }
    ]

    for msg in history[-6:]:
        role = msg.get("role", "user")
        if role == "bot":
            role = "assistant"
        messages.append({
            "role": role,
            "content": msg.get("text", "")
        })

    messages.append({"role": "user", "content": user_query})

    response = groq_client.chat.completions.create(
        model="llama-3.3-70b-versatile",
        messages=messages
    )

    return jsonify({"reply": response.choices[0].message.content})

@app.route("/analyze-report", methods=["POST"])
def analyze_report():
    if "file" not in request.files:
        return jsonify({"error": "No file uploaded"}), 400

    file = request.files["file"]
    filename = secure_filename(file.filename)
    filepath = os.path.join(UPLOAD_FOLDER, filename)
    file.save(filepath)

    pdf = fitz.open(filepath)
    text = ""
    for page in pdf:
        text += page.get_text()
    pdf.close()

    if not text.strip():
        return jsonify({"error": "Could not extract text from PDF"}), 400

    response = groq_client.chat.completions.create(
        model="llama-3.3-70b-versatile",
        messages=[
            {
                "role": "system",
                "content": """You are a helpful medical assistant. 
Analyze the medical report and explain:
1. What the report is about
2. Key findings in simple language
3. Any values that are abnormal (if any)
4. General advice (always recommend consulting a doctor)
Keep it clear and easy to understand."""
            },
            {
                "role": "user",
                "content": f"Please analyze this medical report:\n\n{text[:3000]}"
            }
        ]
    )

    return jsonify({"reply": response.choices[0].message.content})

if __name__ == "__main__":
    app.run(debug=True, port=5000)