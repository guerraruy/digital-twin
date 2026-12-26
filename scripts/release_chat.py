"""Public release profiles. No key material or provider calls."""
from pathlib import Path
import json
import re

from hosted_release import require
from knowledge.normalize import content_hash


MODELS = {"gemini": "gemini-3.5-flash-lite", "openai": "gpt-6.1-terra"}
CREDENTIAL = {"gemini": "GEMINI_API_KEY", "openai": "DIGITAL_TWIN_OPENAI_API_KEY"}
LINKS = {"gemini": "https://ai.google.dev/gemini-api/terms",
         "openai": "https://openai.com/policies/privacy-policy/"}


def settings(provider):
    require(provider in MODELS, "Unsupported release chat profile")
    result = {"LLM_PROVIDER": provider, "LLM_CHAT_MODEL": MODELS[provider]}
    if provider == "openai":
        result.update(LLM_SERVICE_TIER="default")
    return result


def pricing(provider, editorial):
    policy = editorial["terraPricing" if provider == "openai" else "pricing"]
    require(policy["version"].startswith(MODELS[provider] + "-"), "Pricing model mismatch")
    return policy


def plan(prior, prior_hash, editorial, requested=None):
    previous = prior["runtime"]["LLM_PROVIDER"]
    provider = requested or previous
    require(previous in MODELS and provider in MODELS, "Invalid release chat selection")
    require(prior["pricing"] == pricing(previous, editorial), "Prior price policy changed")
    return dict(provider=provider, previousProvider=previous, previousReceipt=prior_hash,
                pricingSha256=content_hash(pricing(provider, editorial)))


def validate(profile, *, technical=False):
    require(isinstance(profile, dict) and set(profile) == {
        "provider", "previousProvider", "previousReceipt", "pricingSha256"}
        and profile["provider"] in MODELS and profile["previousProvider"] in MODELS
        and (technical or profile["provider"] == profile["previousProvider"])
        and all(re.fullmatch("[a-f0-9]{64}", profile[k]) for k in ("pricingSha256", "previousReceipt")),
        "A provider transition requires an exact technical review")
    return profile["provider"]


def selected(publication):
    if publication["version"] == 2:
        return publication["candidate"]["content"].get("chatProfile")
    return publication.get("chatProfile")


def verify_receipt(receipt, profile):
    provider = validate(profile, technical=True) if profile is not None else "gemini"
    runtime = receipt["runtime"]
    expected = settings(provider)
    if provider == "openai":
        expected["CHAT_PRIVACY_REVIEWED_PROVIDER"] = provider
    enabled = "true" if receipt["chat"] == "enabled" else "false"
    require(receipt.get("chatProfile") == profile
            and {k: v for k, v in runtime.items()
                 if k.startswith("LLM_") or k == "CHAT_PRIVACY_REVIEWED_PROVIDER"} == expected
            and all(runtime.get(k) == enabled for k in
                    ("CHAT_PRIVACY_REVIEWED", "CHAT_DEPLOYMENT_APPROVED", "CHAT_PROXY_VERIFIED"))
            and receipt["pricing"]["version"].startswith(MODELS[provider] + "-")
            and (profile is None or content_hash(receipt["pricing"]) == profile["pricingSha256"]),
            "Chat profile, approval state or price policy differs from the release")
    if profile and provider != profile["previousProvider"]:
        decision = receipt.get("privacyReview", {})
        require(decision.get("candidateId") == receipt["candidate_id"]
                and re.fullmatch("[a-f0-9]{64}", decision.get("sha256", "")),
                "Missing provider privacy decision in release receipt")
    return provider


def verify_previous(receipt, meta):
    profile = receipt.get("chatProfile")
    previous = meta.get("releaseChat", "gemini")
    require(previous in MODELS and (previous == "gemini" if profile is None else
            previous == profile["previousProvider"] and meta.get("releaseReceipt") == profile["previousReceipt"]),
            "The reviewed rollback provider or receipt changed")
    return previous


def metadata(receipt):
    return {"releaseChat": "openai"} if receipt["runtime"]["LLM_PROVIDER"] == "openai" else {}


def verify_notice(html, provider):
    section = html.partition('id="chat-privacy"')[2].partition('</section>')[0]
    require(all((f'href="{link}"' in section) == (p == provider) for p, link in LINKS.items()),
            "Packaged privacy link differs from the approved provider")


def verify_build(receipt, output):
    provider = verify_receipt(receipt, receipt.get("chatProfile"))
    for folder in (Path(".next"), output / "functions/api/chat.func/.next"):
        env = json.loads((folder / "required-server-files.json").read_bytes())["config"]["env"]
        require(env.get("STATIC_CHAT_PROVIDER") == provider
                and not any(k.endswith(tuple(CREDENTIAL.values())) for k in env),
                "Unexpected Next build profile")
    for locale in ("en-US", "it-IT", "pt-BR"):
        built = Path(f".next/server/app/{locale}.html")
        packaged = output / "functions" / f"{locale}.prerender-fallback.html"
        for page in (built, packaged):
            require(page.is_file() and not page.is_symlink() and page.stat().st_size <= 5_000_000,
                    "Missing localized homepage")
            verify_notice(page.read_text(), provider)
