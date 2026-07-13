from flask import Flask, request, jsonify
from flask_cors import CORS
from sentence_transformers import SentenceTransformer
import chromadb
from groq import Groq
import fitz
import os
import logging
from werkzeug.utils import secure_filename
from dotenv import load_dotenv

load_dotenv()

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

app = Flask(__name__)
CORS(app)

GROQ_MODEL = "llama-3.3-70b-versatile"

if not os.getenv("GROQ_API_KEY"):
    logger.warning("GROQ_API_KEY is not set; requests to the Groq API will fail.")

groq_client = Groq(api_key=os.getenv("GROQ_API_KEY"))
model = SentenceTransformer("all-MiniLM-L6-v2")

client = chromadb.PersistentClient(path="./chroma_db")
try:
    collection = client.get_collection("medical_devices")
except Exception:
    logger.exception(
        "Could not open the 'medical_devices' collection. "
        "Run build_db.py to create the vector database before starting the API."
    )
    raise

UPLOAD_FOLDER = "uploads"
os.makedirs(UPLOAD_FOLDER, exist_ok=True)

@app.route("/health", methods=["GET"])
def health():
    return jsonify({"status": "ok"})

@app.route("/chat", methods=["POST"])
def chat():
    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        return jsonify({"error": "Request body must be valid JSON"}), 400

    user_query = data.get("message", "")
    device = data.get("device", "All Devices")
    history = data.get("history", [])

    if not user_query:
        return jsonify({"error": "No message provided"}), 400

    if not isinstance(history, list):
        return jsonify({"error": "'history' must be a list"}), 400

    try:
        query_embedding = model.encode([user_query]).tolist()
        where = {"device": device} if device != "All Devices" else None
        results = collection.query(
            query_embeddings=query_embedding,
            n_results=5,
            where=where
        )
    except Exception:
        logger.exception("Failed to query the vector database")
        return jsonify({"error": "Failed to search the knowledge base"}), 502

    documents = (results.get("documents") or [[]])
    context = "\n\n".join(documents[0]) if documents else ""

    messages = [
        {
            "role": "system",
            "content": f"You are a helpful medical device assistant. Answer using only this context:\n{context}"
        }
    ]

    for msg in history[-6:]:
        if not isinstance(msg, dict):
            continue
        role = msg.get("role", "user")
        if role == "bot":
            role = "assistant"
        messages.append({
            "role": role,
            "content": msg.get("text", "")
        })

    messages.append({"role": "user", "content": user_query})

    try:
        response = groq_client.chat.completions.create(
            model=GROQ_MODEL,
            messages=messages
        )
    except Exception:
        logger.exception("Groq chat completion failed")
        return jsonify({"error": "The assistant is temporarily unavailable. Please try again."}), 502

    return jsonify({"reply": response.choices[0].message.content})

@app.route("/analyze-report", methods=["POST"])
def analyze_report():
    if "file" not in request.files:
        return jsonify({"error": "No file uploaded"}), 400

    file = request.files["file"]
    if not file.filename:
        return jsonify({"error": "No file selected"}), 400

    filename = secure_filename(file.filename)
    if not filename:
        return jsonify({"error": "Invalid file name"}), 400

    filepath = os.path.join(UPLOAD_FOLDER, filename)

    try:
        file.save(filepath)

        try:
            pdf = fitz.open(filepath)
        except Exception:
            logger.exception("Failed to open uploaded PDF")
            return jsonify({"error": "Could not read the uploaded file as a PDF"}), 400

        try:
            text = ""
            for page in pdf:
                text += page.get_text()
        finally:
            pdf.close()

        if not text.strip():
            return jsonify({"error": "Could not extract text from PDF"}), 400

        try:
            response = groq_client.chat.completions.create(
                model=GROQ_MODEL,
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
        except Exception:
            logger.exception("Groq report analysis failed")
            return jsonify({"error": "The assistant is temporarily unavailable. Please try again."}), 502

        return jsonify({"reply": response.choices[0].message.content})
    finally:
        if os.path.exists(filepath):
            try:
                os.remove(filepath)
            except OSError:
                logger.warning("Could not remove temporary upload: %s", filepath)

if __name__ == "__main__":
    app.run(debug=True, port=5000)
