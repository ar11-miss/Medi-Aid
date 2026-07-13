from pathlib import Path

import chromadb
from sentence_transformers import SentenceTransformer


BASE_DIR = Path(__file__).resolve().parent
CHROMA_DB_DIR = BASE_DIR / "chroma_db"
SCRAPED_DATA_DIR = BASE_DIR / "scraped_data"
COLLECTION_NAME = "medical_devices"
EMBEDDING_MODEL_NAME = "all-MiniLM-L6-v2"

embedding_model = SentenceTransformer(EMBEDDING_MODEL_NAME)
chroma_client = chromadb.PersistentClient(path=str(CHROMA_DB_DIR))


def get_collection(create=False):
    if create:
        return chroma_client.get_or_create_collection(COLLECTION_NAME)
    return chroma_client.get_collection(COLLECTION_NAME)
