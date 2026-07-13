"""Unit tests for ``scraper`` — URL catalogue plus HTML/orchestration logic.

Selenium and the webdriver manager are stubbed in :mod:`conftest`, so the
real browser is never launched.  A tiny fake driver supplies ``page_source``.
"""

import pytest

import scraper


class FakeDriver:
    def __init__(self, page_source="", raise_on_get=False):
        self.page_source = page_source
        self.raise_on_get = raise_on_get
        self.visited = []
        self.quit_called = False

    def get(self, url):
        self.visited.append(url)
        if self.raise_on_get:
            raise RuntimeError("navigation failed")

    def quit(self):
        self.quit_called = True


@pytest.fixture(autouse=True)
def _no_sleep(monkeypatch):
    # scrape_device sleeps 5s to wait for JS; skip it in tests.
    monkeypatch.setattr(scraper.time, "sleep", lambda *a, **k: None)


def test_device_urls_catalogue():
    assert len(scraper.DEVICE_URLS) == 10
    assert set(scraper.DEVICE_URLS) == {
        "ventilator", "mri_scanner", "defibrillator", "infusion_pump",
        "ecg_monitor", "xray_machine", "ultrasound", "dialysis_machine",
        "pulse_oximeter", "pacemaker",
    }
    for url in scraper.DEVICE_URLS.values():
        assert url.startswith("https://en.wikipedia.org/wiki/")


def test_scrape_device_extracts_visible_text():
    html = """
    <html><head><style>.x{color:red}</style></head>
    <body>
      <header>site header</header>
      <nav>menu</nav>
      <p>Hello world</p>
      <script>var junk = 1;</script>
      <footer>footer text</footer>
    </body></html>
    """
    driver = FakeDriver(page_source=html)
    text = scraper.scrape_device(driver, "https://example.com")

    assert driver.visited == ["https://example.com"]
    assert "Hello world" in text
    # junk tags are stripped before extracting text
    for junk in ("site header", "menu", "var junk", "footer text", "color:red"):
        assert junk not in text


def test_scrape_device_collapses_whitespace():
    html = "<body><p>alpha</p><p>beta</p></body>"
    text = scraper.scrape_device(FakeDriver(page_source=html), "u")
    assert text == "alpha beta"


def test_scrape_all_collects_every_device(monkeypatch):
    driver = FakeDriver()
    monkeypatch.setattr(scraper, "get_driver", lambda: driver)
    monkeypatch.setattr(scraper, "scrape_device", lambda d, url: f"text::{url}")

    data = scraper.scrape_all()

    assert set(data) == set(scraper.DEVICE_URLS)
    for name, url in scraper.DEVICE_URLS.items():
        assert data[name] == f"text::{url}"
    assert driver.quit_called is True


def test_scrape_all_survives_per_device_failure(monkeypatch):
    driver = FakeDriver()
    monkeypatch.setattr(scraper, "get_driver", lambda: driver)

    def flaky(_driver, url):
        if "ventilator" in url:
            raise RuntimeError("boom")
        return "ok"

    monkeypatch.setattr(scraper, "scrape_device", flaky)

    data = scraper.scrape_all()

    assert data["ventilator"] == ""      # failed device recorded as empty
    assert data["mri_scanner"] == "ok"   # others still scraped
    assert driver.quit_called is True
