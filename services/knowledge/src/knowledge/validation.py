"""Data-only YAML, strict validation and redacted diagnostics."""
from __future__ import annotations

import re
import unicodedata
from datetime import date
from urllib.parse import unquote, urlsplit, urlunsplit
import ipaddress

from pydantic import BaseModel, ConfigDict, ValidationError
from ruamel.yaml import YAML
from ruamel.yaml.events import AliasEvent, ScalarEvent


JS_WHITESPACE = " \t\v\f\r\n\u00a0\u1680\u2000\u2001\u2002\u2003\u2004\u2005\u2006\u2007\u2008\u2009\u200a\u2028\u2029\u202f\u205f\u3000\ufeff"


def js_trim(value: str) -> str:
    return value.strip(JS_WHITESPACE)


class SourceError(ValueError):
    """Only controlled messages may cross the CLI boundary."""

    def __init__(self, field: str, message: str, line: int = 1):
        self.field, self.line = field, line
        super().__init__(f"line {line}: {field}: {message}")


def fail(field: str, message: str, line: int = 1):
    raise SourceError(field, message, line) from None


def normalized_source(value: str) -> str:
    return unicodedata.normalize("NFC", value.removeprefix("\ufeff").replace("\r\n", "\n").replace("\r", "\n"))


def read_yaml(source: str, offset: int = 0):
    """Use YAML 1.2 core scalars, never construct timestamps or arbitrary objects."""
    try:
        yaml = YAML(typ="safe", pure=True)
        # Match the actual JS yaml core resolver, rather than ruamel's broader
        # implicit integers (binary/underscores) or timestamp extension.
        from ruamel.yaml.resolver import VersionedResolver
        patterns = {
            "null": r"(?:~|[Nn]ull|NULL)?",
            "bool": r"(?:[Tt]rue|TRUE|[Ff]alse|FALSE)",
            "int": r"(?:0o[0-7]+|[-+]?[0-9]+|0x[0-9a-fA-F]+)",
            "float": r"(?:[-+]?\.(?:inf|Inf|INF)|\.nan|\.NaN|\.NAN|[-+]?(?:\.[0-9]+|[0-9]+(?:\.[0-9]*)?)[eE][-+]?[0-9]+|[-+]?(?:\.[0-9]+|[0-9]+\.[0-9]*))",
        }
        class CoreResolver(VersionedResolver):
            @property
            def versioned_resolver(self):
                rules = [("tag:yaml.org,2002:" + name, re.compile("^" + pattern + "$")) for name, pattern in patterns.items()]
                return {key: rules for key in "~nNtTfF0123456789-+."} | {"": rules}
        yaml.Resolver = CoreResolver
        for event in yaml.parse(source):
            tag = getattr(event, "tag", None)
            allowed = {"tag:yaml.org,2002:" + name for name in (*patterns, "str", "seq", "map", "timestamp")}
            if isinstance(event, AliasEvent) or (tag and tag not in allowed and tag != "!"):
                fail("yaml", "Aliases and unsupported tags are not allowed", offset + event.start_mark.line + 1)
            if isinstance(event, ScalarEvent) and tag:
                name = tag.rsplit(":", 1)[-1]
                if name in patterns and not re.fullmatch(patterns[name], event.value):
                    fail("yaml", "Scalar does not match its explicit core tag", offset + event.start_mark.line + 1)
        # A new parser avoids reusing parse state after the event scan.
        yaml = YAML(typ="safe", pure=True)
        yaml.Resolver = CoreResolver
        yaml.allow_duplicate_keys = False
        return yaml.load(source)
    except SourceError:
        raise
    except Exception as error:
        mark = getattr(error, "problem_mark", None)
        fail("yaml", "Invalid YAML; check syntax, duplicate keys and scalar types", offset + (mark.line if mark else 0) + 1)


class StrictModel(BaseModel):
    model_config = ConfigDict(strict=True, extra="forbid", hide_input_in_errors=True, regex_engine="python-re")


def validate(model, value, field="content", line=1):
    try:
        return model.model_validate(value).model_dump(exclude_unset=True)
    except ValidationError:
        # Neither exception strings, locations (which can include unknown keys),
        # rejected values nor source excerpts enter diagnostics.
        fail(field, "Invalid or prohibited field; check documented fields, types, dates and evidence", line)


def calendar_date(value: str) -> str:
    if not re.fullmatch(r"(?!0000)[0-9]{4}-(0[1-9]|1[0-2])-[0-9]{2}", value):
        raise ValueError("Expected a real calendar date")
    date.fromisoformat(value)
    return value


def _https_url(value: str):
    # WHATWG special-URL preprocessing used by new URL() in the TS reference.
    value = re.sub(r"[\t\r\n]", "", value).strip("".join(chr(i) for i in range(33))).replace("\\", "/")
    if not re.match(r"(?i)^https:", value):
        raise ValueError("Expected HTTPS")
    value = re.sub(r"(?i)^https:/*", "https://", value)
    url = urlsplit(value)
    if url.username or url.password or not url.hostname:
        raise ValueError("Expected an uncredentialed hostname")
    host = unquote(url.hostname, errors="strict").lower()
    if ":" in host:
        host = "[" + ipaddress.IPv6Address(host).compressed + "]"
    else:
        if re.search(r"[\x00-\x20\x7f#%/:<>?@\[\\\]\^|]", host):
            raise ValueError("Forbidden host character")
        host = host.encode("idna").decode()
        # WHATWG accepts abbreviated decimal/octal/hex IPv4 hosts. Canonicalize
        # these too so uniqueness and the WhatsApp deny rule use real hostnames.
        parts = host.removesuffix(".").split(".")
        def number(part):
            if re.fullmatch(r"0[xX][0-9a-fA-F]*", part):
                return int(part[2:] or "0", 16)
            if len(part) > 1 and part.startswith("0"):
                return int(part, 8)
            return int(part, 10)
        if re.fullmatch(r"(?:[0-9]+|0[xX][0-9a-fA-F]*)", parts[-1]):
            if not 1 <= len(parts) <= 4:
                raise ValueError("Invalid IPv4 host")
            numbers = [number(part) for part in parts]
            if any(n > 255 for n in numbers[:-1]) or numbers[-1] >= 256 ** (5 - len(parts)):
                raise ValueError("Invalid IPv4 host")
            integer = numbers[-1] + sum(n * 256 ** (3 - i) for i, n in enumerate(numbers[:-1]))
            host = str(ipaddress.IPv4Address(integer))
    if re.search(r"(^|\.)(wa\.me|whatsapp\.com)$", host):
        raise ValueError("Private contact URL")
    port = url.port
    if port is not None and not 0 <= port <= 65535:
        raise ValueError("Invalid port")
    return url, host, port


def public_url(value: str) -> bool:
    try:
        _https_url(value)
        return True
    except (ValueError, UnicodeError):
        return False


def normalized_url(value: str) -> str:
    url, host, port = _https_url(value)
    path = []
    for segment in (url.path or "/").split("/"):
        dot = re.sub(r"(?i)%2e", ".", segment)
        if dot == "..":
            if len(path) > 1:
                path.pop()
        elif dot != ".":
            path.append(segment)
    if re.sub(r"(?i)%2e", ".", (url.path or "/").split("/")[-1]) in (".", ".."):
        path.append("")
    return urlunsplit(("https", host + (f":{port}" if port not in (None, 443) else ""), "/".join(path), url.query, url.fragment))


PRIVATE_FIELD = re.compile(r'''(?:^|[\s{,])["']?(?:phone|mobile|telephone|whatsapp|fax|cellphone)(?:[-_ ]?number)?["']?\s*:''', re.I)


def safe_destination(value: str, course: bool) -> bool:
    anchor = r"#[a-z][a-z0-9]*(?:-[a-z0-9]+)*" if course else r"#[a-z][a-z0-9-]*"
    return public_url(value) or bool(re.fullmatch(anchor, value)) or bool(re.fullmatch(r"mailto:[^\s?@]+@[^\s?@]+", value))
