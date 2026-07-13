from vector_store import SCRAPED_DATA_DIR, embedding_model, get_collection

collection = get_collection(create=True)


def chunk_text(text, chunk_size=100, overlap=20):
    words = text.split()
    chunks = []
    for i in range(0, len(words), chunk_size - overlap):
        chunk = " ".join(words[i:i + chunk_size])
        if chunk:
            chunks.append(chunk)
    return chunks


for filepath in SCRAPED_DATA_DIR.glob("*.txt"):
    device_name = filepath.stem
    text = filepath.read_text(encoding="utf-8")

    if not text.strip():
        print(f"⚠ Skipping {device_name} — empty file")
        continue

    chunks = chunk_text(text)
    embeddings = embedding_model.encode(chunks).tolist()
    ids = [f"{device_name}_{i}" for i in range(len(chunks))]
    metadatas = [{"device": device_name} for _ in chunks]

    collection.add(
        documents=chunks,
        embeddings=embeddings,
        ids=ids,
        metadatas=metadatas
    )
    print(f"✓ {device_name} — {len(chunks)} chunks stored")

print("\nDone! Vector DB ready in chroma_db/ folder.")
