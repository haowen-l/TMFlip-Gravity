"""
web_offline/index.html 内の `assets/images/*.png` および `assets/audio/*.{mp3,wav}`
パスを data: URI に置換する。

理由:
- file:// 起点で開いたページから <img src="local.png"> を読むと、その画像は
  WebGL の texImage2D で「tainted」扱いとなり Pixi.js が描画できない。
- 同じく Howler.js の Web Audio モード (`html5:false`) は fetch() を使うが
  file:// → file:// の fetch は CORS でブロックされる。
- data URI は親ページと同一オリジン扱いなので両方の問題を回避できる。

使い方:
    python web_offline/build_embed_images.py

idempotent: 既に data URI 化されている場合はそのまま (何度実行しても OK)。
"""

from __future__ import annotations
import base64
import re
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
HTML = HERE / "index.html"

# index.html 内の IMG / AUDIO オブジェクトに登場するパスを対象にする
IMG_RE = re.compile(r"'(assets/images/([^']+))'")
AUDIO_RE = re.compile(r"'(assets/audio/([^']+))'")

MIME_BY_EXT = {
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".mp3": "audio/mpeg",
    ".wav": "audio/wav",
    ".ogg": "audio/ogg",
}


def encode_file(path: Path) -> str:
    mime = MIME_BY_EXT.get(path.suffix.lower(), "application/octet-stream")
    data = path.read_bytes()
    b64 = base64.b64encode(data).decode("ascii")
    return f"data:{mime};base64,{b64}"


def embed_section(html: str, regex: re.Pattern[str], label: str) -> tuple[str, int, int]:
    found: set[str] = set()
    for match in regex.finditer(html):
        found.add(match.group(1))

    if not found:
        print(f"[{label}] no references found (already embedded?)", file=sys.stderr)
        return html, 0, 0

    encoded: dict[str, str] = {}
    total_bytes = 0
    for rel in sorted(found):
        p = HERE / rel
        if not p.exists():
            print(f"[{label}] missing asset: {rel}", file=sys.stderr)
            continue
        uri = encode_file(p)
        encoded[rel] = uri
        total_bytes += len(uri)
        print(f"  {label} {rel}  ({p.stat().st_size:>9,d} bytes -> {len(uri):>9,d} base64)")

    def repl(m: re.Match[str]) -> str:
        rel = m.group(1)
        uri = encoded.get(rel)
        if uri is None:
            return m.group(0)
        return f"'{uri}'"

    return regex.sub(repl, html), len(encoded), total_bytes


def main() -> int:
    html = HTML.read_text(encoding="utf-8")
    orig_size = len(html.encode("utf-8"))

    html, n_img, b_img = embed_section(html, IMG_RE, "IMG")
    html, n_aud, b_aud = embed_section(html, AUDIO_RE, "AUD")

    HTML.write_text(html, encoding="utf-8")
    new_size = HTML.stat().st_size

    print()
    print(f"Embedded {n_img} images ({b_img:,} bytes), {n_aud} audio ({b_aud:,} bytes)")
    print(f"{HTML.name}: {orig_size:,} -> {new_size:,} bytes")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
