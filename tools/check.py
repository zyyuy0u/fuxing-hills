"""Run after npm ci with Python Playwright and Chromium installed."""
from pathlib import Path
import subprocess
import tempfile
from playwright.sync_api import sync_playwright
root = Path(__file__).resolve().parents[1]
with tempfile.TemporaryDirectory() as folder, sync_playwright() as pw:
    bundle = Path(folder) / 'check.js'
    subprocess.run(['node_modules/esbuild/bin/esbuild', 'tools/check.js', '--bundle',
                    '--loader:.webp=dataurl','--loader:.jpg=dataurl', '--outfile='+str(bundle)], cwd=root, check=True)
    browser = pw.chromium.launch(args=['--enable-unsafe-swiftshader'])
    page = browser.new_page(viewport={'width': 740, 'height': 480})
    errors = []
    page.on('pageerror', lambda e: errors.append(e.stack))
    page.add_script_tag(path=bundle)
    assert not errors, errors
    print(page.evaluate('window.testResults'))
    browser.close()
