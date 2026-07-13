
import os
import chromadb
from sentence_transformers import SentenceTransformer

model = SentenceTransformer("all-MiniLM-L6-v2")
client = chromadb.PersistentClient(path="./chroma_db")
collection = client.get_or_create_collection("medical_devices")

def chunk_text(text, chunk_size=100, overlap=20):
    words = text.split()
    chunks = []
    for i in range(0, len(words), chunk_size - overlap):
        chunk = " ".join(words[i:i + chunk_size])
        if chunk:
            chunks.append(chunk)
    return chunks

# read all scraped .txt files
scraped_folder = "scraped_data"
if not os.path.isdir(scraped_folder):
    raise SystemExit(
        f"Folder '{scraped_folder}' not found. Run scraper.py first to generate the scraped data."
    )

failures = []
for filename in os.listdir(scraped_folder):
    if filename.endswith(".txt"):
        device_name = filename.replace(".txt", "")
        try:
            with open(f"{scraped_folder}/{filename}", "r", encoding="utf-8") as f:
                text = f.read()

            if not text.strip():
                print(f"⚠ Skipping {device_name} — empty file")
                continue

            chunks = chunk_text(text)
            embeddings = model.encode(chunks).tolist()
            ids = [f"{device_name}_{i}" for i in range(len(chunks))]
            metadatas = [{"device": device_name} for _ in chunks]

            collection.add(
                documents=chunks,
                embeddings=embeddings,
                ids=ids,
                metadatas=metadatas
            )
            print(f"✓ {device_name} — {len(chunks)} chunks stored")
        except Exception as e:
            print(f"✗ Failed to process {device_name}: {e}")
            failures.append(device_name)

if failures:
    print(f"\n⚠ {len(failures)} device(s) failed to index: {', '.join(failures)}")

print("\nDone! Vector DB ready in chroma_db/ folder.")