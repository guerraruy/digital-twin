---
name: update-cv
description: Prepare an owner-requested portfolio CV or CV translation edit for private review with localized pages, A4 PDFs, and an exact candidate ID. Accepts English, Italian, and Brazilian Portuguese requests.
---

# Update the CV

Read the repository [instructions](../../../AGENTS.md), the [CV locale workflow](../../../README.md#cv-locale-bundles-and-editorial-review), and the [private CV review procedure](../../../README.md#private-cv-revision-review-m2-04).

1. Resolve the requested change against `content/cv.md`. Ask only for essential missing facts or ambiguous intent. Preserve stable IDs and untouched facts. Use only confirmed professional facts and approved contact channels. Keep personal telephone information out of all inputs and outputs.
2. Copy the canonical CV to an owner-only directory outside the checkout. Edit only the affected content. Prepare existing locale field-edit JSON for changed or new target text, including affected SEO fields. For a translation-only change, use just the affected locale's edit file. The private command uses the same offline synchronization as `translate:cv` and preserves unchanged reviewed fields. Let it compute hashes and draft state. Keep canonical inputs and generated bundles in the checkout untouched during review.
3. Run `npm run cv:review -- prepare` with the applicable `--cv`, repeated `--edits` and a short English `--summary`. Use `--manifest` only for an intended CV registration change. Pass `--reuse` with the previous private review directory when available. The command also checks the public PDF set and verifies matching bytes before reuse. Resolve any fallback fields and prepare a complete candidate before asking for approval.
4. Use `npm run cv:review -- status <review-directory>` to verify the exact candidate and PDFs, then `npm run cv:review -- open <review-directory>` to serve the actual loopback previews. Give the owner the candidate ID, the handoff and readable before/after diff, the three local page links and three openable local PDF paths. Summarize translation changes, PDF generation or reuse, and expected corpus impact from the handoff. Preserve the whole snapshot and PDF receipt in owner-only storage for review and resumption.
5. Stop at editorial approval for that exact candidate. If the owner already explicitly approved it, verify the identity and record the actual evidence in the private `decision.json`. Changed material inputs need a new review. Keep release authorization separate and use [publish-content](../publish-content/SKILL.md) only on an explicit publication request. For demonstrations, use `--synthetic` and leave both decisions empty.
