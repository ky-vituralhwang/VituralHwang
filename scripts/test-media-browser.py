"""Optional real-browser regression: MEDIA_BROWSER_TEST=1 node scripts/test-media-rsc.cjs.
Requires Python Playwright and Chromium. Intercept the image CDN to deterministically
reproduce a hung request, HTTP error, and normal loads without live network access.
"""
import base64
import sys
import os
from urllib.parse import urlparse, parse_qs
from playwright.sync_api import sync_playwright

PNG = base64.b64decode("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jL1sAAAAASUVORK5CYII=")
with sync_playwright() as playwright:
    browser = playwright.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH"), args=["--no-sandbox"])
    page = browser.new_page(viewport={"width": 1440,"height": 900})
    seen = []
    def serve(route):
        query = parse_qs(urlparse(route.request.url).query)
        seen.append(query)
        if query.get("i") == ["0"] and query.get("q") == ["94"]:
            # Never completes; the UI must switch to the original URL.
            return
        if query.get("i") == ["1"] and query.get("q") == ["90"]:
            route.fulfill(status=503)
            return
        route.fulfill(status=200, content_type="image/png", body=PNG)
    page.route("https://images.prismic.io/**", serve)
    page.goto(sys.argv[1], wait_until="domcontentloaded")
    section=page.locator('section[aria-label="Breakdown"]')
    main=section.locator('img[alt="Slide 0"]')
    main.scroll_into_view_if_needed()
    page.wait_for_function("document.querySelector('section[aria-label=Breakdown] img[alt=\"Slide 0\"]')?.naturalWidth > 0",timeout=30000)
    assert "q=94" not in main.get_attribute("src"), "hung primary did not switch source"
    page.wait_for_function("Array.from(document.querySelectorAll('section[aria-label=Breakdown] img')).every(i=>i.complete&&i.naturalWidth>0)",timeout=30000)
    section.get_by_role("button",name="Next").click()
    page.wait_for_function("document.querySelector('section[aria-label=Breakdown] img[alt=\"Slide 1\"]')?.naturalWidth > 0",timeout=15000)
    nav=page.get_by_role("navigation",name="Project navigation")
    nav.scroll_into_view_if_needed()
    page.wait_for_function("Array.from(document.querySelectorAll('nav[aria-label=\"Project navigation\"] img')).every(i=>i.complete&&i.naturalWidth>0)",timeout=15000)
    assert nav.locator("img").count()==2
    assert all("q=94" in img.get_attribute("src") for img in nav.locator("img").all())
    print("PASS: Chromium: stalled main recovers, 503 thumbnail recovers, next slide loads, both footer images load.")
    browser.close()
