"""Unit tests for ``build_db.chunk_text``.

``build_db`` runs an ingestion loop at import time that reads the
``scraped_data`` directory relative to the current working directory, so the
module is imported from within :data:`conftest.MEDIBOT_DIR`.
"""

import os

import pytest

from conftest import MEDIBOT_DIR


@pytest.fixture(scope="module")
def build_db():
    prev_cwd = os.getcwd()
    os.chdir(MEDIBOT_DIR)
    try:
        import build_db  # imported lazily so stubs + cwd are in place
        yield build_db
    finally:
        os.chdir(prev_cwd)


def test_chunk_text_empty_string(build_db):
    assert build_db.chunk_text("") == []


def test_chunk_text_whitespace_only(build_db):
    assert build_db.chunk_text("   \n\t  ") == []


def test_chunk_text_fewer_words_than_chunk_size(build_db):
    text = "one two three"
    assert build_db.chunk_text(text) == ["one two three"]


def test_chunk_text_splits_into_overlapping_chunks(build_db):
    words = [f"w{i}" for i in range(250)]
    text = " ".join(words)
    chunks = build_db.chunk_text(text, chunk_size=100, overlap=20)

    # step size is chunk_size - overlap = 80, so starts at 0, 80, 160, 240
    assert len(chunks) == 4
    assert chunks[0].split() == words[0:100]
    assert chunks[1].split() == words[80:180]
    # consecutive chunks overlap by exactly `overlap` words
    assert chunks[0].split()[-20:] == chunks[1].split()[:20]


def test_chunk_text_last_chunk_holds_remainder(build_db):
    words = [f"w{i}" for i in range(250)]
    chunks = build_db.chunk_text(" ".join(words), chunk_size=100, overlap=20)
    assert chunks[-1].split() == words[240:250]


def test_chunk_text_custom_parameters(build_db):
    words = [f"w{i}" for i in range(10)]
    chunks = build_db.chunk_text(" ".join(words), chunk_size=5, overlap=0)
    assert len(chunks) == 2
    assert chunks[0].split() == words[0:5]
    assert chunks[1].split() == words[5:10]


def test_chunk_text_no_empty_chunks(build_db):
    chunks = build_db.chunk_text(" ".join(["word"] * 500))
    assert all(chunk.strip() for chunk in chunks)
