"""Local frontend/browser smoke checks. Run with Vite preview on port 4189."""
from playwright.sync_api import sync_playwright
import os
from pathlib import Path
base=os.environ.get("LEETSHIELD_TEST_URL","http://127.0.0.1:4189")
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH"),headless=True,args=["--no-sandbox"])
 page=browser.new_page(viewport={"width":1440,"height":960})
 failures=[]
 page.on("pageerror",lambda e: failures.append(str(e)))
 page.goto(base)
 page.get_by_role("link",name="Try interactive demo").click()
 page.get_by_role("heading",name="Overview").wait_for()
 assert "/demo" in page.url
 page.get_by_role("link",name="Similarity lab").click()
 page.get_by_role("button",name="Compare code").click()
 assert page.get_by_text("100%",exact=True).is_visible()
 assert page.get_by_text("EXACT DUPLICATE",exact=True).is_visible()
 page.get_by_role("button",name="Python indentation").click()
 page.get_by_role("button",name="Compare code").click()
 assert not page.get_by_text("100%",exact=True).is_visible()
 page.get_by_role("link",name="Exit demo").click()
 page.get_by_role("button",name="Log In").first.wait_for()
 assert page.evaluate("localStorage.getItem('leetshield_token')") is None
 page.goto(base+"/privacy")
 page.get_by_role("heading",name="Privacy policy",exact=True).wait_for()
 page.set_viewport_size({"width":390,"height":844})
 page.goto(base+"/demo")
 page.get_by_role("heading",name="Overview").wait_for()
 assert page.evaluate("document.documentElement.scrollWidth <= innerWidth + 1")
 page.get_by_role("link",name="Similarity lab").click()
 page.get_by_role("button",name="Compare code").click()
 assert page.get_by_text("100%",exact=True).is_visible()
 assert page.evaluate("document.documentElement.scrollWidth <= innerWidth + 1")
 assert not failures,failures
 browser.close()
print("PASS: public demo, exact comparison, indentation sensitivity, no account token, privacy page, mobile layout")
