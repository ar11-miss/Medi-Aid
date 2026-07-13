# scraper.py
from selenium import webdriver
from selenium.webdriver.chrome.service import Service
from selenium.webdriver.chrome.options import Options
from selenium.webdriver.common.by import By
from selenium.webdriver.support.ui import WebDriverWait
from selenium.webdriver.support import expected_conditions as EC
from webdriver_manager.chrome import ChromeDriverManager
from bs4 import BeautifulSoup
import time

# ── your 10 device URLs here ──────────────────────────────
DEVICE_URLS = {
    "ventilator":       "https://en.wikipedia.org/wiki/Medical_ventilator",
    "mri_scanner":      "https://en.wikipedia.org/wiki/Magnetic_resonance_imaging",
    "defibrillator":    "https://en.wikipedia.org/wiki/Defibrillation",
    "infusion_pump":    "https://en.wikipedia.org/wiki/Infusion_pump",
    "ecg_monitor":      "https://en.wikipedia.org/wiki/Electrocardiography",
    "xray_machine":     "https://en.wikipedia.org/wiki/X-ray",
    "ultrasound":       "https://en.wikipedia.org/wiki/Medical_ultrasound",
    "dialysis_machine": "https://en.wikipedia.org/wiki/Dialysis",
    "pulse_oximeter":   "https://en.wikipedia.org/wiki/Pulse_oximetry",
    "pacemaker":        "https://en.wikipedia.org/wiki/Artificial_cardiac_pacemaker",
}

def get_driver():
    options = Options()
    options.add_argument("--headless")          # no browser window
    options.add_argument("--no-sandbox")
    options.add_argument("--disable-dev-shm-usage")
    options.add_argument("--window-size=1920,1080")
    options.add_argument(                        # avoid bot detection
        "user-agent=Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
        "AppleWebKit/537.36 Chrome/120.0.0.0 Safari/537.36"
    )
    driver = webdriver.Chrome(
        service=Service(ChromeDriverManager().install()),
        options=options
    )
    return driver

def scrape_device(driver, url):
    driver.get(url)

    # wait until body is loaded (max 10 seconds)
    WebDriverWait(driver, 10).until(
        EC.presence_of_element_located((By.TAG_NAME, "body"))
    )

    # extra wait if JS renders content after load
    time.sleep(5)

    # if content is inside a specific div, wait for that too
    # WebDriverWait(driver, 10).until(
    #     EC.presence_of_element_located((By.CLASS_NAME, "product-description"))
    # )

    soup = BeautifulSoup(driver.page_source, "html.parser")

    # remove junk tags
    for tag in soup(["script", "style", "nav", "footer", "header"]):
        tag.decompose()

    text = soup.get_text(separator=" ", strip=True)
    return text

def scrape_all():
    driver = get_driver()
    all_data = {}
    failures = []

    try:
        for device_name, url in DEVICE_URLS.items():
            print(f"Scraping {device_name}...")
            try:
                text = scrape_device(driver, url)
                all_data[device_name] = text
                print(f"  ✓ Got {len(text.split())} words")
            except Exception as e:
                print(f"  ✗ Failed: {e}")
                all_data[device_name] = ""
                failures.append(device_name)
    finally:
        driver.quit()

    if failures:
        print(f"\n⚠ {len(failures)} device(s) failed to scrape: {', '.join(failures)}")

    return all_data

if __name__ == "__main__":
    data = scrape_all()

    # save to files for inspection
    import os
    os.makedirs("scraped_data", exist_ok=True)
    for name, text in data.items():
        with open(f"scraped_data/{name}.txt", "w", encoding="utf-8") as f:
            f.write(text)
    print("\nDone! Check the scraped_data/ folder.")