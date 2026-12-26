#!/usr/bin/env python3
"""Stamp a new version on the game so browsers (especially iPad Safari) load fresh files.

Updates:
  - index.html: ?v=<version> on every local CSS/JS file, and <meta name="app-version">
  - version.json: the version the running game compares itself against
Run automatically by .githooks/pre-commit; safe to run by hand.
"""
import json, re, time, pathlib

root = pathlib.Path(__file__).resolve().parent.parent
version = time.strftime('%Y%m%d-%H%M%S')

index = root / 'index.html'
html = index.read_text()
html = re.sub(r'(href|src)="((?:css|js)/[^"?]+)(\?v=[^"]*)?"', lambda m: f'{m.group(1)}="{m.group(2)}?v={version}"', html)
html = re.sub(r'<meta name="app-version" content="[^"]*">', f'<meta name="app-version" content="{version}">', html)
index.write_text(html)

(root / 'version.json').write_text(json.dumps({'version': version}) + '\n')
print('version', version)
