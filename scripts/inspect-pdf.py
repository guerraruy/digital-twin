"""Offline inspection only; never renders, rewrites, downloads or logs PDF text."""

import json
import re
import sys
import unicodedata
from pathlib import Path

import pypdf


class PdfCheckError(Exception):
    """Only fixed, public-safe diagnostics may use this exception."""


def normalized(text):
    return re.sub(r"\s+", " ", unicodedata.normalize("NFKC", text)).strip()


def inspect(request):
    if pypdf.__version__ != "6.21.1":
        raise PdfCheckError("Unsupported PDF inspection dependency")
    path = Path(request["path"])
    if path.is_symlink() or not path.is_file() or not 0 < path.stat().st_size <= 20 * 1024 * 1024:
        raise PdfCheckError("Invalid PDF file")
    data = path.read_bytes()
    if not data.startswith(b"%PDF-") or not data.rstrip().endswith(b"%%EOF"):
        raise PdfCheckError("Incomplete PDF structure")
    reader = pypdf.PdfReader(path, strict=True)
    if reader.is_encrypted or not 0 < len(reader.pages) <= 100:
        raise PdfCheckError("Unsupported PDF structure")
    root = reader.trailer["/Root"]
    if any(key in root for key in ["/OpenAction", "/AA", "/AcroForm"]):
        raise PdfCheckError("Prohibited PDF action or form")
    names = root.get("/Names", {})
    if "/JavaScript" in names or "/EmbeddedFiles" in names:
        raise PdfCheckError("Prohibited embedded PDF content")
    text = []
    uris = set()
    fonts = set()
    dimensions = []
    allowed = set(request["allowedUris"])
    for page in reader.pages:
        width, height = float(page.mediabox.width), float(page.mediabox.height)
        if abs(width - 595.276) > 1 or abs(height - 841.89) > 1 or page.rotation % 360:
            raise PdfCheckError("Expected portrait A4 page")
        if list(page.cropbox) != list(page.mediabox):
            raise PdfCheckError("Unexpected PDF crop")
        dimensions.append([width, height])
        text.append(page.extract_text() or "")
        if "/AA" in page:
            raise PdfCheckError("Prohibited page action")
        for reference in page.get("/Annots", []):
            annotation = reference.get_object()
            if annotation.get("/Subtype") != "/Link" or "/AA" in annotation:
                raise PdfCheckError("Unexpected PDF annotation")
            action = annotation.get("/A")
            if action is not None:
                action = action.get_object()
                if action.get("/S") != "/URI" or set(action) - {"/Type", "/S", "/URI"}:
                    raise PdfCheckError("Prohibited annotation action")
                if action.get("/Type", "/Action") != "/Action":
                    raise PdfCheckError("Prohibited annotation action type")
                uri = str(action.get("/URI", ""))
                if uri not in allowed:
                    raise PdfCheckError("Unapproved PDF URI annotation")
                uris.add(uri)
        resources = page.get("/Resources", {}).get_object()
        font_dictionary = resources.get("/Font", {})
        if hasattr(font_dictionary, "get_object"):
            font_dictionary = font_dictionary.get_object()
        for ref in font_dictionary.values():
            font = ref.get_object()
            fonts.add(str(font.get("/BaseFont", font.get("/Subtype", "unnamed"))))
    combined = normalized(" ".join(text))
    if "\ufffd" in combined:
        raise PdfCheckError("Invalid extracted glyph")
    for index, marker in enumerate(request["expectedText"]):
        # PDF text extraction may insert spaces inside kerned words or omit
        # spaces at wrapped lines. Input approval and DOM checks remain separate.
        if re.sub(r"\s+", "", normalized(marker)) not in re.sub(r"\s+", "", combined):
            raise PdfCheckError(f"Expected approved localized text missing at marker {index}")
    if not set(request["requiredUris"]).issubset(uris):
        raise PdfCheckError("Required public contact annotation missing")
    if re.search(r"\b(?:tel|sms):|\+\d[\d ().-]{7,}\d", combined, re.I):
        raise PdfCheckError("Prohibited contact pattern")
    return {"pageCount": len(reader.pages), "dimensions": dimensions, "fontNames": sorted(fonts)}


if __name__ == "__main__":
    try:
        print(json.dumps(inspect(json.load(sys.stdin))))
    except PdfCheckError as error:
        print(f"PDF inspection failed: {error}", file=sys.stderr)
        sys.exit(1)
    except Exception:
        # Parser exceptions may contain input bytes, paths or extracted content.
        print("PDF inspection failed: invalid structure, dimensions, content or contacts", file=sys.stderr)
        sys.exit(1)
