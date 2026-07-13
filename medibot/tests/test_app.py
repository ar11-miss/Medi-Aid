"""Unit tests for the Flask API defined in ``app.py``.

All heavy collaborators (embedding model, Chroma collection, Groq client and
PyMuPDF) are stubbed in :mod:`conftest`; a couple of tests further monkeypatch
``app`` module globals to exercise validation and happy paths deterministically.
"""

import io
import types

import pytest

import app as app_module


@pytest.fixture
def client():
    app_module.app.config.update(TESTING=True)
    return app_module.app.test_client()


def test_health(client):
    resp = client.get("/health")
    assert resp.status_code == 200
    assert resp.get_json() == {"status": "ok"}


def test_chat_requires_message(client):
    resp = client.post("/chat", json={"message": "", "device": "All Devices"})
    assert resp.status_code == 400
    assert resp.get_json() == {"error": "No message provided"}


def test_chat_happy_path(client):
    resp = client.post("/chat", json={"message": "What is an ECG?"})
    assert resp.status_code == 200
    assert resp.get_json() == {"reply": "fake-reply"}


def test_chat_passes_device_filter(client, monkeypatch):
    captured = {}

    def fake_query(query_embeddings, n_results, where):
        captured["where"] = where
        captured["n_results"] = n_results
        return {"documents": [["context"]]}

    monkeypatch.setattr(app_module.collection, "query", fake_query)

    client.post("/chat", json={"message": "hi", "device": "ventilator"})
    assert captured["where"] == {"device": "ventilator"}
    assert captured["n_results"] == 5

    client.post("/chat", json={"message": "hi", "device": "All Devices"})
    assert captured["where"] is None


def test_chat_maps_bot_history_role_to_assistant(client, monkeypatch):
    captured = {}

    def fake_create(model, messages):
        captured["messages"] = messages
        resp = types.SimpleNamespace()
        resp.choices = [types.SimpleNamespace(message=types.SimpleNamespace(content="ok"))]
        return resp

    monkeypatch.setattr(app_module.groq_client.chat.completions, "create", fake_create)

    history = [{"role": "bot", "text": "earlier answer"}]
    client.post("/chat", json={"message": "follow up", "history": history})

    roles = [m["role"] for m in captured["messages"]]
    assert "assistant" in roles          # "bot" was normalised to "assistant"
    assert "bot" not in roles
    assert captured["messages"][-1] == {"role": "user", "content": "follow up"}


def test_analyze_report_requires_file(client):
    resp = client.post("/analyze-report", data={})
    assert resp.status_code == 400
    assert resp.get_json() == {"error": "No file uploaded"}


def _fake_pdf(text_per_page):
    pages = [types.SimpleNamespace(get_text=lambda t=t: t) for t in text_per_page]

    class _Pdf:
        def __iter__(self):
            return iter(pages)

        def close(self):
            pass

    return _Pdf()


def test_analyze_report_empty_pdf_text(client, monkeypatch):
    monkeypatch.setattr(app_module.fitz, "open", lambda *a, **k: _fake_pdf(["   "]))

    data = {"file": (io.BytesIO(b"%PDF-1.4 fake"), "report.pdf")}
    resp = client.post("/analyze-report", data=data, content_type="multipart/form-data")

    assert resp.status_code == 400
    assert resp.get_json() == {"error": "Could not extract text from PDF"}


def test_analyze_report_happy_path(client, monkeypatch):
    monkeypatch.setattr(
        app_module.fitz, "open", lambda *a, **k: _fake_pdf(["Hemoglobin 13.5 g/dL"])
    )

    data = {"file": (io.BytesIO(b"%PDF-1.4 fake"), "report.pdf")}
    resp = client.post("/analyze-report", data=data, content_type="multipart/form-data")

    assert resp.status_code == 200
    assert resp.get_json() == {"reply": "fake-reply"}
