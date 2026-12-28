"""Convert the tutor-guide markdown files to PDF next to each source file.

Targets:
  - <service>/SERVICE_GUIDE.md   (one per microservice)
  - REDIS_GUIDE.md
  - ELASTICSEARCH_GUIDE.md
  - KAFKA_GUIDE.md
"""
from __future__ import annotations

import sys
from pathlib import Path

import markdown as md
from xhtml2pdf import pisa

ROOT = Path(__file__).resolve().parent.parent

TARGETS: list[Path] = [
    ROOT / "REDIS_GUIDE.md",
    ROOT / "ELASTICSEARCH_GUIDE.md",
    ROOT / "KAFKA_GUIDE.md",
]
for service in [
    "api-gateway",
    "user-service",
    "product-service",
    "cart-service",
    "order-service",
    "inventory-service",
    "notification-service",
    "search-service",
]:
    TARGETS.append(ROOT / service / "SERVICE_GUIDE.md")

CSS = """
@page { size: A4; margin: 2cm 2cm 2cm 2cm; }
body { font-family: Helvetica, Arial, sans-serif; font-size: 11pt; color: #222; line-height: 1.45; }
h1   { font-size: 22pt; color: #0b3d91; border-bottom: 2px solid #0b3d91; padding-bottom: 4pt; margin-top: 0; }
h2   { font-size: 16pt; color: #0b3d91; margin-top: 18pt; border-bottom: 1px solid #cccccc; padding-bottom: 2pt; }
h3   { font-size: 13pt; color: #333333; margin-top: 14pt; }
h4   { font-size: 11pt; color: #333333; }
p    { margin: 6pt 0; }
ul, ol { margin: 6pt 0 6pt 18pt; }
li   { margin: 2pt 0; }
code { font-family: Consolas, "Courier New", monospace; font-size: 10pt; background: #f2f2f2; padding: 1pt 3pt; border-radius: 2pt; color: #b30000; }
pre  { font-family: Consolas, "Courier New", monospace; font-size: 9.5pt; background: #f4f4f4; border: 1px solid #dddddd; padding: 8pt; border-radius: 3pt; white-space: pre-wrap; word-wrap: break-word; }
pre code { background: transparent; color: #222; padding: 0; }
table { border-collapse: collapse; width: 100%; margin: 8pt 0; font-size: 10pt; }
th, td { border: 1px solid #cccccc; padding: 4pt 6pt; text-align: left; vertical-align: top; }
th { background: #eeeeee; color: #0b3d91; }
blockquote { border-left: 3px solid #0b3d91; padding: 4pt 10pt; margin: 8pt 0; background: #f7f9fd; color: #333; }
hr { border: 0; border-top: 1px solid #cccccc; margin: 12pt 0; }
a  { color: #0b3d91; text-decoration: none; }
"""


def convert(src: Path) -> Path:
    text = src.read_text(encoding="utf-8")
    html_body = md.markdown(
        text,
        extensions=["fenced_code", "tables", "sane_lists", "toc"],
    )
    html = f"""<!DOCTYPE html>
<html><head><meta charset="utf-8"><title>{src.stem}</title>
<style>{CSS}</style></head><body>{html_body}</body></html>"""

    dest = src.with_suffix(".pdf")
    with dest.open("wb") as out:
        result = pisa.CreatePDF(src=html, dest=out, encoding="utf-8")
    if result.err:
        raise RuntimeError(f"pisa reported {result.err} errors converting {src}")
    return dest


def main() -> int:
    missing = [p for p in TARGETS if not p.exists()]
    if missing:
        print("MISSING sources:")
        for m in missing:
            print(f"  - {m}")
        return 1

    for src in TARGETS:
        rel_in = src.relative_to(ROOT)
        try:
            dest = convert(src)
            rel_out = dest.relative_to(ROOT)
            size_kb = dest.stat().st_size / 1024
            print(f"OK  {rel_in}  ->  {rel_out}  ({size_kb:,.1f} KB)")
        except Exception as exc:  # noqa: BLE001
            print(f"ERR {rel_in}: {exc}")
            return 2
    return 0


if __name__ == "__main__":
    sys.exit(main())
