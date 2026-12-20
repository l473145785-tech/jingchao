"""Create review images from the real renderer and legal game inputs."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import sys

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT.parent / "镜潮_截图" / "v9.1-验收"
OUT.mkdir(exist_ok=True, parents=True)

def render(page, key, mobile):
    page.screenshot(path=str(OUT / (key + ('-mobile' if mobile else '-pc') + '.png')), animations="disabled")

def preview(b, mobile):
    context = b.new_context(viewport={"width":390,"height":844} if mobile else {"width":1440,"height":900}, is_mobile=mobile, has_touch=mobile, reduced_motion='reduce')
    page = context.new_page()
    page.set_default_timeout(5500)
    page.on('pageerror', lambda e: print("error", e))
    page.on('console', lambda m: print(m.type, m.text[:210]) if m.type == 'error' else None)
    page.goto((ROOT / "index.html").as_uri())
    page.wait_for_selector(".title-screen")
    render(page,"title",mobile)
    def act(k):
        page.locator('button[data-a="' + k + '"]').first.click()
    act('#create')
    render(page,"setup",mobile)
    act('#begin')
    render(page,"preface",mobile)
    act('next')
    render(page,"intro",mobile)
    act('next')
    for i in [0,2,1]:
        page.locator(f'[data-a="flee"][data-v="{i}"]').click()
    page.locator('.hold').click(delay=720)
    for i in range(5):
        act('next')
    act('fight')
    page.locator('.card').first.click()
    render(page,"battle",mobile)
    act('#menu')
    render(page,"menu",mobile)
    context.close()

if __name__ == '__main__':
    with sync_playwright() as pw:
        b=pw.chromium.launch(channel='msedge', headless=True)
        preview(b,True)
        preview(b,False)
        b.close()
        print('ready', OUT)
