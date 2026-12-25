#!/usr/bin/env python3
"""给 index.html 里的本地 js / css 加上内容指纹（?v=…），文件一变网址就变，手机不会新旧混用。"""
import hashlib, pathlib, re

root = pathlib.Path(__file__).resolve().parents[2]
page = root / 'index.html'

def stamp(m):
    attr, path = m.group(1), m.group(2)
    return f'{attr}="{path}?v={hashlib.sha1((root / path).read_bytes()).hexdigest()[:8]}"'

html = page.read_text(encoding='utf-8')
new = re.sub(r'\b(src|href)="(?!https?:)([^"?#]+\.(?:js|css))(?:\?v=\w*)?"', stamp, html)
if new != html:
    page.write_text(new, encoding='utf-8')
