"""Shared pytest fixtures and lightweight stubs for heavy dependencies.

The application modules (``app.py``, ``build_db.py``, ``scraper.py``) import a
number of heavy, network- or GPU-bound third-party packages at import time
(``sentence_transformers``, ``chromadb``, ``groq``, ``fitz``, ``selenium`` and
``webdriver_manager``).  Installing and initialising those packages is neither
necessary nor desirable for fast, deterministic unit tests, so we register
minimal stand-ins in ``sys.modules`` before the modules under test are
imported.  Only the surface actually touched by the code is faked.
"""

import os
import sys
import types

MEDIBOT_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if MEDIBOT_DIR not in sys.path:
    sys.path.insert(0, MEDIBOT_DIR)


def _install_stub(name, module):
    """Register *module* under *name* only when the real one is absent."""
    if name not in sys.modules:
        sys.modules[name] = module


# --- sentence_transformers -------------------------------------------------
class _FakeEmbeddings(list):
    """A list that also exposes ``.tolist()`` like a numpy array would."""

    def tolist(self):
        return list(self)


class _FakeSentenceTransformer:
    def __init__(self, *args, **kwargs):
        pass

    def encode(self, texts, *args, **kwargs):
        # Return one deterministic 3-d "embedding" per input text.
        return _FakeEmbeddings([[0.1, 0.2, 0.3] for _ in texts])


_st = types.ModuleType("sentence_transformers")
_st.SentenceTransformer = _FakeSentenceTransformer
_install_stub("sentence_transformers", _st)


# --- chromadb --------------------------------------------------------------
class _FakeCollection:
    def __init__(self):
        self.added = []

    def query(self, *args, **kwargs):
        return {"documents": [["ctx-a", "ctx-b"]]}

    def add(self, **kwargs):
        self.added.append(kwargs)


class _FakeClient:
    def __init__(self, *args, **kwargs):
        self._collection = _FakeCollection()

    def get_collection(self, *args, **kwargs):
        return self._collection

    def get_or_create_collection(self, *args, **kwargs):
        return self._collection


_chroma = types.ModuleType("chromadb")
_chroma.PersistentClient = _FakeClient
_install_stub("chromadb", _chroma)


# --- groq ------------------------------------------------------------------
class _FakeMessage:
    content = "fake-reply"


class _FakeChoice:
    message = _FakeMessage()


class _FakeCompletions:
    def create(self, *args, **kwargs):
        resp = types.SimpleNamespace()
        resp.choices = [_FakeChoice()]
        return resp


class _FakeChat:
    completions = _FakeCompletions()


class _FakeGroq:
    def __init__(self, *args, **kwargs):
        self.chat = _FakeChat()


_groq = types.ModuleType("groq")
_groq.Groq = _FakeGroq
_install_stub("groq", _groq)


# --- fitz (PyMuPDF) --------------------------------------------------------
_fitz = types.ModuleType("fitz")
_fitz.open = lambda *a, **k: None  # overridden per-test via monkeypatch
_install_stub("fitz", _fitz)


# --- selenium + webdriver_manager -----------------------------------------
_selenium = types.ModuleType("selenium")
_webdriver = types.ModuleType("selenium.webdriver")
_webdriver.Chrome = lambda *a, **k: None
_chrome_service = types.ModuleType("selenium.webdriver.chrome.service")
_chrome_service.Service = lambda *a, **k: None
_chrome_options = types.ModuleType("selenium.webdriver.chrome.options")
_chrome_options.Options = type("Options", (), {"add_argument": lambda self, *a: None})
_common_by = types.ModuleType("selenium.webdriver.common.by")
_common_by.By = types.SimpleNamespace(TAG_NAME="tag name")
_support_ui = types.ModuleType("selenium.webdriver.support.ui")
_support_ui.WebDriverWait = lambda *a, **k: types.SimpleNamespace(until=lambda *aa, **kk: None)
_support_ec = types.ModuleType("selenium.webdriver.support.expected_conditions")
_support_ec.presence_of_element_located = lambda *a, **k: None

_install_stub("selenium", _selenium)
_install_stub("selenium.webdriver", _webdriver)
_install_stub("selenium.webdriver.chrome", types.ModuleType("selenium.webdriver.chrome"))
_install_stub("selenium.webdriver.chrome.service", _chrome_service)
_install_stub("selenium.webdriver.chrome.options", _chrome_options)
_install_stub("selenium.webdriver.common", types.ModuleType("selenium.webdriver.common"))
_install_stub("selenium.webdriver.common.by", _common_by)
_install_stub("selenium.webdriver.support", types.ModuleType("selenium.webdriver.support"))
_install_stub("selenium.webdriver.support.ui", _support_ui)
_install_stub("selenium.webdriver.support.expected_conditions", _support_ec)

_wdm = types.ModuleType("webdriver_manager")
_wdm_chrome = types.ModuleType("webdriver_manager.chrome")
_wdm_chrome.ChromeDriverManager = type(
    "ChromeDriverManager", (), {"install": lambda self: "/fake/chromedriver"}
)
_install_stub("webdriver_manager", _wdm)
_install_stub("webdriver_manager.chrome", _wdm_chrome)
