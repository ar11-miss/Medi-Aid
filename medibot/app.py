from flask import Flask, request, jsonify
from flask_cors import CORS
from sentence_transformers import SentenceTransformer
import chromadb
from groq import Groq
import fitz
import os
from functools import wraps
from werkzeug.utils import secure_filename
from dotenv import load_dotenv

load_dotenv()

# ── Configuration (driven by environment variables) ──────────────────────
DEBUG = os.getenv("FLASK_DEBUG", "false").lower() in ("1", "true", "yes")
# Comma-separated list of origins allowed to call this API.
ALLOWED_ORIGINS = [
    o.strip()
    for o in os.getenv(
        "ALLOWED_ORIGINS", "http://localhost:5173,http://localhost:3000"
    ).split(",")
    if o.strip()
]
MAX_UPLOAD_MB = int(os.getenv("MAX_UPLOAD_MB", "10"))
MAX_MESSAGE_CHARS = int(os.getenv("MAX_MESSAGE_CHARS", "4000"))
# When true, every request must carry a valid Firebase ID token.
REQUIRE_AUTH = os.getenv("REQUIRE_AUTH", "false").lower() in ("1", "true", "yes")

GROQ_API_KEY = os.getenv("GROQ_API_KEY")
if not GROQ_API_KEY:
    raise RuntimeError(
        "GROQ_API_KEY is not set. Create a .env file with GROQ_API_KEY=<your key>."
    )

app = Flask(__name__)
# Restrict CORS to the known frontend origins instead of allowing every site.
CORS(app, origins=ALLOWED_ORIGINS)
# Reject oversized uploads before they are read into memory / written to disk.
app.config["MAX_CONTENT_LENGTH"] = MAX_UPLOAD_MB * 1024 * 1024

groq_client = Groq(api_key=GROQ_API_KEY)
model = SentenceTransformer("all-MiniLM-L6-v2")
client = chromadb.PersistentClient(path="./chroma_db")
collection = client.get_collection("medical_devices")

UPLOAD_FOLDER = "uploads"
os.makedirs(UPLOAD_FOLDER, exist_ok=True)

# ── Optional Firebase authentication ─────────────────────────────────────
# When REQUIRE_AUTH is enabled the backend verifies the Firebase ID token
# sent by the frontend (Authorization: Bearer <token>). This closes the hole
# where anyone on the network could call /chat and /analyze-report directly
# and burn the Groq API quota. It is opt-in so local development keeps working
# without service-account credentials.
_firebase_ready = False
if REQUIRE_AUTH:
    import firebase_admin
    from firebase_admin import auth as firebase_auth, credentials

    if not firebase_admin._apps:
        cred_path = os.getenv("GOOGLE_APPLICATION_CREDENTIALS")
        cred = credentials.Certificate(cred_path) if cred_path else credentials.ApplicationDefault()
        firebase_admin.initialize_app(cred)
    _firebase_ready = True


def require_auth(view):
    @wraps(view)
    def wrapper(*args, **kwargs):
        if not REQUIRE_AUTH:
            return view(*args, **kwargs)
        header = request.headers.get("Authorization", "")
        if not header.startswith("Bearer "):
            return jsonify({"error": "Missing or invalid Authorization header"}), 401
        token = header.split(" ", 1)[1]
        try:
            request.firebase_user = firebase_auth.verify_id_token(token)
        except Exception:
            return jsonify({"error": "Invalid or expired authentication token"}), 401
        return view(*args, **kwargs)

    return wrapper


@app.errorhandler(413)
def too_large(_):
    return jsonify({"error": f"File too large. Max size is {MAX_UPLOAD_MB} MB."}), 413


@app.route("/health", methods=["GET"])
def health():
    return jsonify({"status": "ok"})


@app.route("/chat", methods=["POST"])
@require_auth
def chat():
    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        return jsonify({"error": "Invalid JSON body"}), 400

    user_query = data.get("message", "")
    device = data.get("device", "All Devices")
    history = data.get("history", [])

    if not isinstance(user_query, str) or not user_query.strip():
        return jsonify({"error": "No message provided"}), 400
    if len(user_query) > MAX_MESSAGE_CHARS:
        return jsonify({"error": "Message is too long"}), 400
    if not isinstance(device, str):
        return jsonify({"error": "Invalid device"}), 400
    if not isinstance(history, list):
        history = []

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
        if not isinstance(msg, dict):
            continue
        role = msg.get("role", "user")
        if role == "bot":
            role = "assistant"
        if role not in ("user", "assistant"):
            role = "user"
        text = msg.get("text", "")
        if not isinstance(text, str):
            continue
        messages.append({"role": role, "content": text[:MAX_MESSAGE_CHARS]})

    messages.append({"role": "user", "content": user_query})

    response = groq_client.chat.completions.create(
        model="llama-3.3-70b-versatile",
        messages=messages
    )

    return jsonify({"reply": response.choices[0].message.content})


@app.route("/analyze-report", methods=["POST"])
@require_auth
def analyze_report():
    if "file" not in request.files:
        return jsonify({"error": "No file uploaded"}), 400

    file = request.files["file"]
    filename = secure_filename(file.filename or "")
    if not filename:
        return jsonify({"error": "Invalid file name"}), 400
    if not filename.lower().endswith(".pdf"):
        return jsonify({"error": "Only PDF files are supported"}), 400

    filepath = os.path.join(UPLOAD_FOLDER, filename)
    file.save(filepath)

    try:
        pdf = fitz.open(filepath)
        text = ""
        for page in pdf:
            text += page.get_text()
        pdf.close()
    except Exception:
        return jsonify({"error": "Could not read the uploaded PDF"}), 400
    finally:
        if os.path.exists(filepath):
            os.remove(filepath)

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
    app.run(debug=DEBUG, port=5000)
